import * as THREE from 'three';
import type { EquipmentType } from '../data/exercises3d';
import type { HumanRig } from './humanRig';

export interface GymEquipment {
  sceneGroup: THREE.Group;
  dumbbellL: THREE.Group;
  dumbbellR: THREE.Group;
  barbell: THREE.Group;
  mat: THREE.Group;
  benchFlat: THREE.Group;
  benchIncline: THREE.Group;
  pullupFrame: THREE.Group;
  cableRig: THREE.Group;
  cableLineL: THREE.Line;
  cableLineR: THREE.Line;
  cableOriginL: THREE.Vector3;
  cableOriginR: THREE.Vector3;
  legPress: THREE.Group;
  legPressSled: THREE.Group;
  configureFor: (type: EquipmentType) => void;
  updateCables: (targetL: THREE.Vector3, targetR: THREE.Vector3) => void;
  dispose: () => void;
}

export function createGymEquipment(rig: HumanRig): GymEquipment {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const makeMesh = (geo: THREE.BufferGeometry, mat: THREE.Material, cast = true) => {
    const m = new THREE.Mesh(trackGeo(geo), mat);
    m.castShadow = cast;
    m.receiveShadow = true;
    return m;
  };

  const sceneGroup = new THREE.Group();
  sceneGroup.name = 'gym_equipment';

  // PBR Materials
  const steelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x2a3137, roughness: 0.36, metalness: 0.85 })
  );
  const chromeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.2, metalness: 0.94 })
  );
  const rubberMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x111518, roughness: 0.88, metalness: 0.08 })
  );
  const padMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x161c20, roughness: 0.72, metalness: 0.06 })
  );
  const emeraldTrim = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      roughness: 0.42,
      metalness: 0.3,
      emissive: 0x064e3b,
      emissiveIntensity: 0.4,
    })
  );
  const matSurface = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x0f1a19, roughness: 0.92, metalness: 0.02 })
  );
  const cableMat = trackMat(
    new THREE.LineBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.85 })
  );

  // Helper: build hex dumbbell oriented along local X axis (handle runs along X)
  function buildDumbbell(name: string): THREE.Group {
    const g = new THREE.Group();
    g.name = name;
    const handle = makeMesh(new THREE.CylinderGeometry(0.016, 0.016, 0.16, 14), chromeMat);
    handle.rotation.z = Math.PI / 2;
    g.add(handle);

    for (const side of [-1, 1]) {
      const hex = makeMesh(new THREE.CylinderGeometry(0.064, 0.064, 0.072, 6), rubberMat);
      hex.rotation.z = Math.PI / 2;
      hex.position.x = side * 0.105;
      g.add(hex);

      const cap = makeMesh(new THREE.CylinderGeometry(0.042, 0.042, 0.008, 6), emeraldTrim);
      cap.rotation.z = Math.PI / 2;
      cap.position.x = side * 0.143;
      g.add(cap);
    }
    return g;
  }

  const dumbbellL = buildDumbbell('dumbbell_L');
  const dumbbellR = buildDumbbell('dumbbell_R');
  rig.gripL.add(dumbbellL);
  rig.gripR.add(dumbbellR);

  // Exercise Mat grounded flush on y = 0 (thickness 0.024 -> top at y = 0.024)
  const mat = new THREE.Group();
  mat.name = 'exercise_mat';
  const matBody = makeMesh(new THREE.BoxGeometry(0.92, 0.024, 1.98), matSurface, false);
  matBody.position.set(0, 0.012, 0.04);
  mat.add(matBody);
  const matBorder = makeMesh(new THREE.BoxGeometry(0.94, 0.008, 2.0), emeraldTrim, false);
  matBorder.position.set(0, 0.004, 0.04);
  mat.add(matBorder);
  sceneGroup.add(mat);

  // Flat Weight Bench (pad top at y = 0.45)
  const benchFlat = new THREE.Group();
  benchFlat.name = 'bench_flat';
  const fPad = makeMesh(new THREE.BoxGeometry(0.32, 0.065, 1.24), padMat);
  fPad.position.set(0, 0.42, -0.15);
  benchFlat.add(fPad);
  const fFrame = makeMesh(new THREE.BoxGeometry(0.08, 0.06, 1.04), steelMat);
  fFrame.position.set(0, 0.36, -0.15);
  benchFlat.add(fFrame);
  for (const pz of [-0.62, 0.32]) {
    const leg = makeMesh(new THREE.BoxGeometry(0.07, 0.35, 0.07), steelMat);
    leg.position.set(0, 0.175, pz);
    benchFlat.add(leg);
    const foot = makeMesh(new THREE.BoxGeometry(0.46, 0.036, 0.09), steelMat);
    foot.position.set(0, 0.018, pz);
    benchFlat.add(foot);
  }
  sceneGroup.add(benchFlat);

  // Incline Weight Bench (30 deg backrest angled toward -Z)
  const benchIncline = new THREE.Group();
  benchIncline.name = 'bench_incline';
  const incSeat = makeMesh(new THREE.BoxGeometry(0.32, 0.065, 0.42), padMat);
  incSeat.position.set(0, 0.42, 0.14);
  incSeat.rotation.x = -0.12;
  benchIncline.add(incSeat);
  const incBack = makeMesh(new THREE.BoxGeometry(0.32, 0.065, 0.86), padMat);
  incBack.position.set(0, 0.65, -0.4);
  incBack.rotation.x = 0.62;
  benchIncline.add(incBack);
  const incSpine = makeMesh(new THREE.BoxGeometry(0.08, 0.06, 1.02), steelMat);
  incSpine.position.set(0, 0.25, -0.15);
  benchIncline.add(incSpine);
  for (const pz of [-0.6, 0.32]) {
    const leg = makeMesh(new THREE.BoxGeometry(0.07, 0.25, 0.07), steelMat);
    leg.position.set(0, 0.125, pz);
    benchIncline.add(leg);
    const foot = makeMesh(new THREE.BoxGeometry(0.46, 0.036, 0.09), steelMat);
    foot.position.set(0, 0.018, pz);
    benchIncline.add(foot);
  }
  sceneGroup.add(benchIncline);

  // Barbell (world positioned per exercise pose)
  const barbell = new THREE.Group();
  barbell.name = 'barbell';
  const barShaft = makeMesh(new THREE.CylinderGeometry(0.016, 0.016, 2.08, 16), chromeMat);
  barShaft.rotation.z = Math.PI / 2;
  barbell.add(barShaft);
  for (const side of [-1, 1]) {
    const collar = makeMesh(new THREE.CylinderGeometry(0.03, 0.03, 0.045, 14), chromeMat);
    collar.rotation.z = Math.PI / 2;
    collar.position.x = side * 0.66;
    barbell.add(collar);

    const plateLg = makeMesh(new THREE.CylinderGeometry(0.21, 0.21, 0.046, 24), rubberMat);
    plateLg.rotation.z = Math.PI / 2;
    plateLg.position.x = side * 0.72;
    barbell.add(plateLg);

    const ring = makeMesh(new THREE.TorusGeometry(0.145, 0.008, 8, 24), emeraldTrim);
    ring.rotation.y = Math.PI / 2;
    ring.position.x = side * 0.745;
    barbell.add(ring);

    const plateSm = makeMesh(new THREE.CylinderGeometry(0.14, 0.14, 0.034, 22), rubberMat);
    plateSm.rotation.z = Math.PI / 2;
    plateSm.position.x = side * 0.78;
    barbell.add(plateSm);
  }
  sceneGroup.add(barbell);

  // Pull-Up Gantry Frame (bar at y = 2.28)
  const pullupFrame = new THREE.Group();
  pullupFrame.name = 'pullup_frame';
  for (const side of [-1, 1]) {
    const post = makeMesh(new THREE.BoxGeometry(0.075, 2.34, 0.075), steelMat);
    post.position.set(side * 0.72, 1.17, 0);
    pullupFrame.add(post);

    const baseFoot = makeMesh(new THREE.BoxGeometry(0.09, 0.045, 0.96), steelMat);
    baseFoot.position.set(side * 0.72, 0.022, 0);
    pullupFrame.add(baseFoot);
  }
  const topBar = makeMesh(new THREE.CylinderGeometry(0.022, 0.022, 1.54, 16), chromeMat);
  topBar.rotation.z = Math.PI / 2;
  topBar.position.set(0, 2.28, 0);
  pullupFrame.add(topBar);
  const topCross = makeMesh(new THREE.BoxGeometry(1.52, 0.06, 0.06), steelMat);
  topCross.position.set(0, 2.34, -0.09);
  pullupFrame.add(topCross);
  sceneGroup.add(pullupFrame);

  // Cable Station + dynamic tension lines
  const cableRig = new THREE.Group();
  cableRig.name = 'cable_rig';
  for (const side of [-1, 1]) {
    const col = makeMesh(new THREE.BoxGeometry(0.16, 2.25, 0.24), steelMat);
    col.position.set(side * 1.12, 1.125, -0.25);
    cableRig.add(col);
    const colBase = makeMesh(new THREE.BoxGeometry(0.32, 0.04, 0.65), steelMat);
    colBase.position.set(side * 1.12, 0.02, -0.2);
    cableRig.add(colBase);
    const pulley = makeMesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 18), emeraldTrim);
    pulley.rotation.z = Math.PI / 2;
    pulley.position.set(side * 0.98, 1.65, -0.15);
    cableRig.add(pulley);
  }
  const cableBeam = makeMesh(new THREE.BoxGeometry(2.4, 0.09, 0.14), steelMat);
  cableBeam.position.set(0, 2.25, -0.25);
  cableRig.add(cableBeam);

  // Dynamic cable lines (pre-allocated Float32Arrays, zero per-frame allocations)
  const cablePosL = new Float32Array(6);
  const cableGeoL = trackGeo(new THREE.BufferGeometry());
  cableGeoL.setAttribute('position', new THREE.BufferAttribute(cablePosL, 3));
  const cableLineL = new THREE.Line(cableGeoL, cableMat);
  cableLineL.frustumCulled = false;
  cableRig.add(cableLineL);

  const cablePosR = new Float32Array(6);
  const cableGeoR = trackGeo(new THREE.BufferGeometry());
  cableGeoR.setAttribute('position', new THREE.BufferAttribute(cablePosR, 3));
  const cableLineR = new THREE.Line(cableGeoR, cableMat);
  cableLineR.frustumCulled = false;
  cableRig.add(cableLineR);
  sceneGroup.add(cableRig);

  const cableOriginL = new THREE.Vector3(0.98, 1.65, -0.15);
  const cableOriginR = new THREE.Vector3(-0.98, 1.65, -0.15);

  // Leg Press Machine
  const legPress = new THREE.Group();
  legPress.name = 'leg_press';
  const lpBase = makeMesh(new THREE.BoxGeometry(0.76, 0.08, 1.8), steelMat);
  lpBase.position.set(0, 0.04, 0.0);
  legPress.add(lpBase);

  const lpSeat = makeMesh(new THREE.BoxGeometry(0.46, 0.075, 0.44), padMat);
  lpSeat.position.set(0, 0.44, -0.35);
  legPress.add(lpSeat);

  const lpBack = makeMesh(new THREE.BoxGeometry(0.46, 0.08, 0.72), padMat);
  lpBack.position.set(0, 0.72, -0.74);
  lpBack.rotation.x = 0.85;
  legPress.add(lpBack);

  // Angled guide rails
  for (const side of [-1, 1]) {
    const rail = makeMesh(new THREE.CylinderGeometry(0.025, 0.025, 1.65, 12), chromeMat);
    rail.position.set(side * 0.28, 0.94, 0.35);
    rail.rotation.x = Math.PI * 0.28;
    legPress.add(rail);
  }

  const legPressSled = new THREE.Group();
  legPressSled.name = 'leg_press_sled';
  const sledPlate = makeMesh(new THREE.BoxGeometry(0.66, 0.46, 0.06), steelMat);
  sledPlate.rotation.x = -0.68;
  legPressSled.add(sledPlate);
  const sledEdge = makeMesh(new THREE.BoxGeometry(0.68, 0.025, 0.08), emeraldTrim);
  sledEdge.position.set(0, 0.17, -0.14);
  sledEdge.rotation.x = -0.68;
  legPressSled.add(sledEdge);
  for (const side of [-1, 1]) {
    const wt = makeMesh(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 22), rubberMat);
    wt.rotation.z = Math.PI / 2;
    wt.position.set(side * 0.41, 0.05, 0.1);
    legPressSled.add(wt);
  }
  legPressSled.position.set(0, 1.0, 0.38);
  legPress.add(legPressSled);
  sceneGroup.add(legPress);

  const configureFor = (type: EquipmentType) => {
    const showDB =
      type === 'dumbbells' ||
      type === 'dumbbells_mat' ||
      type === 'dumbbells_bench' ||
      type === 'dumbbells_incline';
    dumbbellL.visible = showDB;
    dumbbellR.visible = showDB;
    mat.visible = type === 'mat' || type === 'dumbbells_mat';
    benchFlat.visible = type === 'barbell_bench' || type === 'dumbbells_bench';
    benchIncline.visible = type === 'dumbbells_incline';
    barbell.visible = type === 'barbell_bench' || type === 'barbell';
    pullupFrame.visible = type === 'pullup_bar';
    cableRig.visible = type === 'cable_high' || type === 'cable_row' || type === 'cable_fly';
    legPress.visible = type === 'leg_press';

    if (type === 'cable_high') {
      cableOriginL.set(0.24, 2.15, -0.12);
      cableOriginR.set(-0.24, 2.15, -0.12);
    } else if (type === 'cable_row') {
      cableOriginL.set(0.08, 0.56, 1.15);
      cableOriginR.set(-0.08, 0.56, 1.15);
    } else {
      cableOriginL.set(0.98, 1.65, -0.15);
      cableOriginR.set(-0.98, 1.65, -0.15);
    }
  };

  const updateCables = (targetL: THREE.Vector3, targetR: THREE.Vector3) => {
    if (!cableRig.visible) return;
    cablePosL[0] = cableOriginL.x;
    cablePosL[1] = cableOriginL.y;
    cablePosL[2] = cableOriginL.z;
    cablePosL[3] = targetL.x;
    cablePosL[4] = targetL.y;
    cablePosL[5] = targetL.z;
    cableGeoL.attributes.position.needsUpdate = true;

    cablePosR[0] = cableOriginR.x;
    cablePosR[1] = cableOriginR.y;
    cablePosR[2] = cableOriginR.z;
    cablePosR[3] = targetR.x;
    cablePosR[4] = targetR.y;
    cablePosR[5] = targetR.z;
    cableGeoR.attributes.position.needsUpdate = true;
  };

  const dispose = () => {
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
  };

  return {
    sceneGroup,
    dumbbellL,
    dumbbellR,
    barbell,
    mat,
    benchFlat,
    benchIncline,
    pullupFrame,
    cableRig,
    cableLineL,
    cableLineR,
    cableOriginL,
    cableOriginR,
    legPress,
    legPressSled,
    configureFor,
    updateCables,
    dispose,
  };
}
