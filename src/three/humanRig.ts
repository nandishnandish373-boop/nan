import * as THREE from 'three';
import type { MuscleGroupId } from '../data/exercises3d';

export interface HumanRig {
  root: THREE.Group;
  pelvis: THREE.Group;
  spineLower: THREE.Group;
  spineUpper: THREE.Group;
  chestBreath: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;
  shoulderL: THREE.Group;
  shoulderR: THREE.Group;
  elbowL: THREE.Group;
  elbowR: THREE.Group;
  handL: THREE.Group;
  handR: THREE.Group;
  gripL: THREE.Object3D;
  gripR: THREE.Object3D;
  hipL: THREE.Group;
  hipR: THREE.Group;
  kneeL: THREE.Group;
  kneeR: THREE.Group;
  ankleL: THREE.Group;
  ankleR: THREE.Group;
  resetPose: () => void;
  setMuscleHighlight: (
    primary: MuscleGroupId[],
    secondary: MuscleGroupId[],
    enabled: boolean,
    pulse01: number
  ) => void;
  setBreathScale: (amount01: number) => void;
  dispose: () => void;
}

interface MuscleMaterialEntry {
  material: THREE.MeshStandardMaterial;
  baseColor: THREE.Color;
  baseRoughness: number;
  baseMetalness: number;
}

export function createHumanRig(): HumanRig {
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

  // Base realistic athletic materials
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xb98a68,
      roughness: 0.56,
      metalness: 0.04,
    })
  );

  const jointSkinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa67858,
      roughness: 0.62,
      metalness: 0.04,
    })
  );

  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x16191d,
      roughness: 0.85,
      metalness: 0.05,
    })
  );

  const compressionDarkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x181f24,
      roughness: 0.72,
      metalness: 0.08,
    })
  );

  const shortsTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x10b981,
      roughness: 0.45,
      metalness: 0.25,
      emissive: 0x052e20,
      emissiveIntensity: 0.35,
    })
  );

  const shoeUpperMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x15191d,
      roughness: 0.68,
      metalness: 0.1,
    })
  );

  const shoeSoleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd1d5db,
      roughness: 0.82,
      metalness: 0.02,
    })
  );

  // Per-muscle dedicated materials for crisp educational highlighting
  const muscleMap = new Map<MuscleGroupId, MuscleMaterialEntry>();
  const muscleIds: MuscleGroupId[] = [
    'chest',
    'lats',
    'upper_back',
    'front_delt',
    'side_delt',
    'rear_delt',
    'biceps',
    'triceps',
    'forearms',
    'abs',
    'obliques',
    'glutes',
    'quads',
    'hamstrings',
    'calves',
  ];

  // Athletic mannequin look: subtle dark-slate compression suit on upper/lower body
  // where muscle overlays glow emerald (primary) and soft teal (secondary)
  const suitMuscleIds = new Set<MuscleGroupId>(['chest', 'lats', 'upper_back', 'abs', 'obliques', 'glutes', 'quads', 'hamstrings']);

  for (const id of muscleIds) {
    const isSuit = suitMuscleIds.has(id);
    const baseHex = isSuit ? 0x26313a : 0xb58665;
    const baseRoughness = isSuit ? 0.52 : 0.54;
    const baseMetalness = isSuit ? 0.14 : 0.05;
    const mat = trackMat(
      new THREE.MeshStandardMaterial({
        color: baseHex,
        roughness: baseRoughness,
        metalness: baseMetalness,
        emissive: 0x000000,
        emissiveIntensity: 0,
      })
    );
    muscleMap.set(id, {
      material: mat,
      baseColor: new THREE.Color(baseHex),
      baseRoughness,
      baseMetalness,
    });
  }

  const getMuscleMat = (id: MuscleGroupId) => muscleMap.get(id)!.material;

  const enableShadow = (m: THREE.Mesh) => {
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };

  const makeMesh = (geo: THREE.BufferGeometry, mat: THREE.Material) =>
    enableShadow(new THREE.Mesh(trackGeo(geo), mat));

  // Shared reusable geometries where exact dimensions repeat
  const unitSphere = trackGeo(new THREE.SphereGeometry(1, 20, 16));
  const unitCapsule = trackGeo(new THREE.CapsuleGeometry(1, 1, 10, 18));

  const root = new THREE.Group();
  root.name = 'athlete_root';

  // Pelvis (world height 0.96 in neutral standing pose)
  const pelvis = new THREE.Group();
  pelvis.name = 'pelvis';
  pelvis.position.set(0, 0.96, 0);
  root.add(pelvis);

  // Pelvis core shorts
  const pelvisCore = enableShadow(new THREE.Mesh(unitSphere, compressionDarkMat));
  pelvisCore.scale.set(0.162, 0.095, 0.118);
  pelvisCore.position.set(0, -0.01, 0);
  pelvis.add(pelvisCore);

  // Waistband emerald trim
  const waistBand = makeMesh(new THREE.TorusGeometry(0.132, 0.011, 10, 28), shortsTrimMat);
  waistBand.rotation.x = Math.PI / 2;
  waistBand.scale.set(1.16, 0.86, 1);
  waistBand.position.set(0, 0.055, 0);
  pelvis.add(waistBand);

  // Glutes (pair of sculpted rear hemispheres)
  for (const side of [-1, 1]) {
    const glute = enableShadow(new THREE.Mesh(unitSphere, getMuscleMat('glutes')));
    glute.scale.set(0.088, 0.095, 0.088);
    glute.position.set(side * 0.072, -0.025, -0.052);
    pelvis.add(glute);
  }

  // Spine Lower (waist -> ribcage base)
  const spineLower = new THREE.Group();
  spineLower.name = 'spine_lower';
  spineLower.position.set(0, 0.075, 0);
  pelvis.add(spineLower);

  const abdomenCore = makeMesh(new THREE.CylinderGeometry(0.136, 0.145, 0.21, 20), compressionDarkMat);
  abdomenCore.scale.set(1.06, 1, 0.78);
  abdomenCore.position.set(0, 0.095, 0);
  spineLower.add(abdomenCore);

  // Sculpted Rectus Abdominis (6-pack segments)
  for (let row = 0; row < 3; row++) {
    for (const side of [-1, 1]) {
      const ab = enableShadow(new THREE.Mesh(unitSphere, getMuscleMat('abs')));
      const width = row === 2 ? 0.044 : 0.048;
      ab.scale.set(width, 0.032, 0.024);
      ab.position.set(side * 0.042, 0.145 - row * 0.056, 0.095 - row * 0.004);
      spineLower.add(ab);
    }
  }

  // Obliques (left/right side wraps)
  for (const side of [-1, 1]) {
    const oblique = enableShadow(new THREE.Mesh(unitCapsule, getMuscleMat('obliques')));
    oblique.scale.set(0.038, 0.09, 0.068);
    oblique.position.set(side * 0.125, 0.095, 0.02);
    oblique.rotation.z = side * 0.1;
    spineLower.add(oblique);
  }

  // Spine Upper (ribcage & torso)
  const spineUpper = new THREE.Group();
  spineUpper.name = 'spine_upper';
  spineUpper.position.set(0, 0.18, 0);
  spineLower.add(spineUpper);

  // Subtle breathing expansion container on chest/ribcage
  const chestBreath = new THREE.Group();
  chestBreath.name = 'chest_breath';
  spineUpper.add(chestBreath);

  // Ribcage lathe profile for athletic V-taper
  const torsoPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.132, 0.02),
    new THREE.Vector2(0.155, 0.1),
    new THREE.Vector2(0.178, 0.2),
    new THREE.Vector2(0.172, 0.25),
    new THREE.Vector2(0.09, 0.275),
    new THREE.Vector2(0.0, 0.28),
  ];
  const torsoCore = makeMesh(new THREE.LatheGeometry(torsoPts, 24), compressionDarkMat);
  torsoCore.scale.set(1.06, 1, 0.72);
  torsoCore.position.set(0, -0.02, 0);
  chestBreath.add(torsoCore);

  // Pectoralis Major (left & right sculpted chest plates)
  for (const side of [-1, 1]) {
    const pec = enableShadow(new THREE.Mesh(unitSphere, getMuscleMat('chest')));
    pec.scale.set(0.092, 0.068, 0.056);
    pec.position.set(side * 0.078, 0.165, 0.088);
    pec.rotation.y = side * -0.22;
    pec.rotation.z = side * -0.08;
    chestBreath.add(pec);
  }

  // Latissimus Dorsi (V-taper wings)
  for (const side of [-1, 1]) {
    const lat = enableShadow(new THREE.Mesh(unitSphere, getMuscleMat('lats')));
    lat.scale.set(0.076, 0.125, 0.056);
    lat.position.set(side * 0.128, 0.115, -0.055);
    lat.rotation.z = side * -0.26;
    lat.rotation.y = side * 0.24;
    chestBreath.add(lat);
  }

  // Upper Back (Trapezius + Rhomboids)
  const trapCenter = enableShadow(new THREE.Mesh(unitSphere, getMuscleMat('upper_back')));
  trapCenter.scale.set(0.115, 0.065, 0.052);
  trapCenter.position.set(0, 0.24, -0.048);
  chestBreath.add(trapCenter);

  for (const side of [-1, 1]) {
    const rhomboid = enableShadow(new THREE.Mesh(unitSphere, getMuscleMat('upper_back')));
    rhomboid.scale.set(0.068, 0.092, 0.048);
    rhomboid.position.set(side * 0.065, 0.165, -0.088);
    rhomboid.rotation.z = side * 0.18;
    chestBreath.add(rhomboid);
  }

  // Neck & Head
  const neck = new THREE.Group();
  neck.name = 'neck';
  neck.position.set(0, 0.265, 0.0);
  spineUpper.add(neck);

  const neckMesh = makeMesh(new THREE.CylinderGeometry(0.052, 0.06, 0.11, 18), skinMat);
  neckMesh.position.set(0, 0.055, 0);
  neck.add(neckMesh);

  const head = new THREE.Group();
  head.name = 'head';
  head.position.set(0, 0.115, 0.01);
  neck.add(head);

  const cranium = enableShadow(new THREE.Mesh(unitSphere, skinMat));
  cranium.scale.set(0.094, 0.114, 0.106);
  cranium.position.set(0, 0.095, 0);
  head.add(cranium);

  // Subtle athletic jaw taper
  const jaw = enableShadow(new THREE.Mesh(unitSphere, skinMat));
  jaw.scale.set(0.068, 0.062, 0.072);
  jaw.position.set(0, 0.032, 0.025);
  head.add(jaw);

  // Nose bridge for clear facing orientation
  const nose = makeMesh(new THREE.ConeGeometry(0.016, 0.042, 8), jointSkinMat);
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, 0.076, 0.106);
  head.add(nose);

  // Sculpted cropped athletic hair cap
  const hairCap = enableShadow(new THREE.Mesh(unitSphere, hairMat));
  hairCap.scale.set(0.098, 0.092, 0.11);
  hairCap.position.set(0, 0.128, -0.014);
  head.add(hairCap);

  // Minimalist athletic visor/brow band for futuristic ONE PIECE aesthetic
  const browBand = makeMesh(new THREE.BoxGeometry(0.145, 0.016, 0.032), shortsTrimMat);
  browBand.position.set(0, 0.108, 0.092);
  head.add(browBand);

  // Ears
  for (const side of [-1, 1]) {
    const ear = enableShadow(new THREE.Mesh(unitSphere, jointSkinMat));
    ear.scale.set(0.016, 0.028, 0.02);
    ear.position.set(side * 0.092, 0.088, 0);
    head.add(ear);
  }

  // Arms Builder (side = +1 left, -1 right)
  function buildArm(side: 1 | -1) {
    const shoulder = new THREE.Group();
    shoulder.name = side === 1 ? 'shoulder_L' : 'shoulder_R';
    shoulder.position.set(side * 0.215, 0.21, 0);
    spineUpper.add(shoulder);

    // Joint base sphere
    const shoulderCore = enableShadow(new THREE.Mesh(unitSphere, jointSkinMat));
    shoulderCore.scale.set(0.056, 0.056, 0.056);
    shoulder.add(shoulderCore);

    // Deltoid 3-head sculpted caps (Anterior, Lateral, Posterior)
    const frontDelt = enableShadow(new THREE.Mesh(unitSphere, getMuscleMat('front_delt')));
    frontDelt.scale.set(0.044, 0.056, 0.042);
    frontDelt.position.set(side * 0.012, -0.004, 0.042);
    shoulder.add(frontDelt);

    const sideDelt = enableShadow(new THREE.Mesh(unitSphere, getMuscleMat('side_delt')));
    sideDelt.scale.set(0.048, 0.068, 0.052);
    sideDelt.position.set(side * 0.032, -0.014, 0.0);
    shoulder.add(sideDelt);

    const rearDelt = enableShadow(new THREE.Mesh(unitSphere, getMuscleMat('rear_delt')));
    rearDelt.scale.set(0.044, 0.054, 0.042);
    rearDelt.position.set(side * 0.012, -0.004, -0.042);
    shoulder.add(rearDelt);

    // Upper arm shaft
    const upperArmCore = makeMesh(new THREE.CylinderGeometry(0.047, 0.04, 0.26, 16), skinMat);
    upperArmCore.position.set(0, -0.15, 0);
    shoulder.add(upperArmCore);

    // Biceps belly (front)
    const biceps = enableShadow(new THREE.Mesh(unitCapsule, getMuscleMat('biceps')));
    biceps.scale.set(0.038, 0.072, 0.038);
    biceps.position.set(0, -0.155, 0.025);
    shoulder.add(biceps);

    // Triceps horseshoe (back)
    const triceps = enableShadow(new THREE.Mesh(unitCapsule, getMuscleMat('triceps')));
    triceps.scale.set(0.038, 0.082, 0.04);
    triceps.position.set(side * 0.006, -0.145, -0.026);
    shoulder.add(triceps);

    // Elbow pivot
    const elbow = new THREE.Group();
    elbow.name = side === 1 ? 'elbow_L' : 'elbow_R';
    elbow.position.set(0, -0.29, 0);
    shoulder.add(elbow);

    const elbowCap = enableShadow(new THREE.Mesh(unitSphere, jointSkinMat));
    elbowCap.scale.set(0.04, 0.04, 0.04);
    elbow.add(elbowCap);

    // Forearm tapered + forearm muscle highlight
    const forearm = makeMesh(new THREE.CylinderGeometry(0.04, 0.029, 0.25, 16), getMuscleMat('forearms'));
    forearm.position.set(0, -0.13, 0);
    elbow.add(forearm);

    // Hand pivot
    const hand = new THREE.Group();
    hand.name = side === 1 ? 'hand_L' : 'hand_R';
    hand.position.set(0, -0.265, 0);
    elbow.add(hand);

    // Wrist wrap emerald accent
    const wristBand = makeMesh(new THREE.CylinderGeometry(0.032, 0.032, 0.024, 16), compressionDarkMat);
    wristBand.position.set(0, 0.005, 0);
    hand.add(wristBand);

    // Palm + closed fingers grip
    const palm = makeMesh(new THREE.BoxGeometry(0.038, 0.072, 0.068), skinMat);
    palm.position.set(0, -0.042, 0.0);
    hand.add(palm);

    const fingers = makeMesh(new THREE.BoxGeometry(0.042, 0.038, 0.056), jointSkinMat);
    fingers.position.set(side * -0.012, -0.066, 0.006);
    hand.add(fingers);

    // Equipment attachment socket positioned at center of closed fist
    const grip = new THREE.Object3D();
    grip.name = side === 1 ? 'grip_L' : 'grip_R';
    grip.position.set(0, -0.055, 0.012);
    hand.add(grip);

    return { shoulder, elbow, hand, grip };
  }

  const armL = buildArm(1);
  const armR = buildArm(-1);

  // Legs Builder (side = +1 left, -1 right)
  function buildLeg(side: 1 | -1) {
    const hip = new THREE.Group();
    hip.name = side === 1 ? 'hip_L' : 'hip_R';
    hip.position.set(side * 0.105, -0.025, 0);
    pelvis.add(hip);

    // Upper thigh shorts sleeve
    const shortLeg = makeMesh(new THREE.CylinderGeometry(0.082, 0.076, 0.19, 18), compressionDarkMat);
    shortLeg.position.set(0, -0.1, 0);
    hip.add(shortLeg);

    // Thigh core
    const thighCore = makeMesh(new THREE.CylinderGeometry(0.072, 0.056, 0.41, 18), skinMat);
    thighCore.position.set(0, -0.22, 0);
    hip.add(thighCore);

    // Quadriceps sweep (front)
    const quad = enableShadow(new THREE.Mesh(unitCapsule, getMuscleMat('quads')));
    quad.scale.set(0.064, 0.115, 0.054);
    quad.position.set(side * 0.006, -0.215, 0.032);
    hip.add(quad);

    // Hamstrings (back)
    const ham = enableShadow(new THREE.Mesh(unitCapsule, getMuscleMat('hamstrings')));
    ham.scale.set(0.06, 0.112, 0.052);
    ham.position.set(side * 0.002, -0.215, -0.034);
    hip.add(ham);

    // Knee pivot
    const knee = new THREE.Group();
    knee.name = side === 1 ? 'knee_L' : 'knee_R';
    knee.position.set(0, -0.44, 0);
    hip.add(knee);

    const kneeCap = enableShadow(new THREE.Mesh(unitSphere, jointSkinMat));
    kneeCap.scale.set(0.054, 0.054, 0.056);
    knee.add(kneeCap);

    // Shin core
    const shin = makeMesh(new THREE.CylinderGeometry(0.052, 0.038, 0.39, 18), skinMat);
    shin.position.set(0, -0.2, 0);
    knee.add(shin);

    // Calf gastrocnemius
    const calf = enableShadow(new THREE.Mesh(unitSphere, getMuscleMat('calves')));
    calf.scale.set(0.052, 0.115, 0.055);
    calf.position.set(0, -0.145, -0.03);
    knee.add(calf);

    // Ankle & Shoe pivot (sole sits at y = -0.075 in ankle frame -> world y = 0.00!)
    const ankle = new THREE.Group();
    ankle.name = side === 1 ? 'ankle_L' : 'ankle_R';
    ankle.position.set(0, -0.42, 0);
    knee.add(ankle);

    // Sock cuff
    const sock = makeMesh(new THREE.CylinderGeometry(0.042, 0.04, 0.065, 16), compressionDarkMat);
    sock.position.set(0, 0.025, 0);
    ankle.add(sock);

    // Athletic shoe upper
    const shoeBody = makeMesh(new THREE.BoxGeometry(0.092, 0.062, 0.21), shoeUpperMat);
    shoeBody.position.set(0, -0.03, 0.048);
    ankle.add(shoeBody);

    // Rounded toe box
    const toe = enableShadow(new THREE.Mesh(unitSphere, shoeUpperMat));
    toe.scale.set(0.046, 0.03, 0.058);
    toe.position.set(0, -0.032, 0.14);
    ankle.add(toe);

    // Clean flat rubber sole grounded at y = -0.075
    const sole = makeMesh(new THREE.BoxGeometry(0.098, 0.022, 0.252), shoeSoleMat);
    sole.position.set(0, -0.064, 0.056);
    ankle.add(sole);

    // Subtle emerald heel stripe
    const heelStripe = makeMesh(new THREE.BoxGeometry(0.1, 0.012, 0.068), shortsTrimMat);
    heelStripe.position.set(0, -0.044, -0.025);
    ankle.add(heelStripe);

    return { hip, knee, ankle };
  }

  const legL = buildLeg(1);
  const legR = buildLeg(-1);

  const primaryColor = new THREE.Color(0x10b981);
  const primaryEmissive = new THREE.Color(0x059669);
  const secondaryColor = new THREE.Color(0x2dd4bf);
  const secondaryEmissive = new THREE.Color(0x0d9488);
  const blackColor = new THREE.Color(0x000000);

  const allPivots = [
    pelvis,
    spineLower,
    spineUpper,
    chestBreath,
    neck,
    head,
    armL.shoulder,
    armR.shoulder,
    armL.elbow,
    armR.elbow,
    armL.hand,
    armR.hand,
    legL.hip,
    legR.hip,
    legL.knee,
    legR.knee,
    legL.ankle,
    legR.ankle,
  ];

  const resetPose = () => {
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    for (const p of allPivots) {
      p.rotation.set(0, 0, 0);
    }
    pelvis.position.set(0, 0.96, 0);
    chestBreath.scale.set(1, 1, 1);
  };

  const setMuscleHighlight = (
    primary: MuscleGroupId[],
    secondary: MuscleGroupId[],
    enabled: boolean,
    pulse01: number
  ) => {
    const pSet = new Set(primary);
    const sSet = new Set(secondary);
    const pulseBoost = 0.85 + 0.35 * pulse01;

    for (const [id, entry] of muscleMap.entries()) {
      const m = entry.material;
      if (!enabled) {
        m.color.copy(entry.baseColor);
        m.emissive.copy(blackColor);
        m.emissiveIntensity = 0;
        m.roughness = entry.baseRoughness;
        m.metalness = entry.baseMetalness;
      } else if (pSet.has(id)) {
        m.color.copy(primaryColor);
        m.emissive.copy(primaryEmissive);
        m.emissiveIntensity = 0.95 * pulseBoost;
        m.roughness = 0.34;
        m.metalness = 0.16;
      } else if (sSet.has(id)) {
        m.color.copy(secondaryColor);
        m.emissive.copy(secondaryEmissive);
        m.emissiveIntensity = 0.42 * pulseBoost;
        m.roughness = 0.42;
        m.metalness = 0.12;
      } else {
        m.color.copy(entry.baseColor);
        m.emissive.copy(blackColor);
        m.emissiveIntensity = 0;
        m.roughness = entry.baseRoughness;
        m.metalness = entry.baseMetalness;
      }
    }
  };

  const setBreathScale = (amount01: number) => {
    const s = 1 + 0.032 * Math.max(0, Math.min(1, amount01));
    chestBreath.scale.set(s, 1 + 0.01 * amount01, s * 1.015);
  };

  const dispose = () => {
    for (const g of geometries) g.dispose();
    for (const m of materials) m.dispose();
  };

  return {
    root,
    pelvis,
    spineLower,
    spineUpper,
    chestBreath,
    neck,
    head,
    shoulderL: armL.shoulder,
    shoulderR: armR.shoulder,
    elbowL: armL.elbow,
    elbowR: armR.elbow,
    handL: armL.hand,
    handR: armR.hand,
    gripL: armL.grip,
    gripR: armR.grip,
    hipL: legL.hip,
    hipR: legR.hip,
    kneeL: legL.knee,
    kneeR: legR.knee,
    ankleL: legL.ankle,
    ankleR: legR.ankle,
    resetPose,
    setMuscleHighlight,
    setBreathScale,
    dispose,
  };
}
