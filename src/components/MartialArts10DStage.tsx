import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Play,
  Pause,
  RotateCcw,
  Camera,
  ChevronDown,
  ChevronUp,
  Swords,
  Wind,
} from 'lucide-react';
import { createHumanRig } from '../three/humanRig';
import { applyMartialPose, getJointWorldPos, getMartialPoseMeta } from '../three/martialPoses';
import { getStoredThemeId, getThemeOption, SiteThemeId } from '../lib/themes';

type DojoCamPreset = 'dojo' | 'close' | 'side' | 'rear' | 'top';

const CAM_PRESETS: Record<DojoCamPreset, { pos: THREE.Vector3; target: THREE.Vector3 }> = {
  dojo: { pos: new THREE.Vector3(1.15, 1.52, 3.35), target: new THREE.Vector3(0, 0.96, 0) },
  close: { pos: new THREE.Vector3(0.55, 1.38, 2.05), target: new THREE.Vector3(0, 1.12, 0) },
  side: { pos: new THREE.Vector3(3.15, 1.25, 0.35), target: new THREE.Vector3(0, 0.92, 0) },
  rear: { pos: new THREE.Vector3(-0.75, 1.42, -3.15), target: new THREE.Vector3(0, 0.96, 0) },
  top: { pos: new THREE.Vector3(0.4, 3.35, 2.0), target: new THREE.Vector3(0, 0.8, 0) },
};

const _jointPos = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _targetGoal = new THREE.Vector3();
const _c1 = new THREE.Color();
const _c2 = new THREE.Color();

interface MartialArts10DStageProps {
  disciplineId: string;
  disciplineName: string;
  techniqueName: string;
  techniqueCue: string;
  techniqueTier: string;
}

export function MartialArts10DStage({
  disciplineId,
  disciplineName,
  techniqueName,
  techniqueCue,
  techniqueTier,
}: MartialArts10DStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState<number>(1);
  const [phaseUi, setPhaseUi] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);
  const [camPreset, setCamPreset] = useState<DojoCamPreset>('dojo');
  const [dockOpen, setDockOpen] = useState(true);

  const meta = getMartialPoseMeta(disciplineId, techniqueName);

  const techRef = useRef({ disciplineId, techniqueName });
  const playingRef = useRef(playing);
  const speedRef = useRef(speed);
  const phaseRef = useRef(0);
  const autoRotateRef = useRef(autoRotate);
  const camTransitionRef = useRef<{ active: boolean; pos: THREE.Vector3; target: THREE.Vector3 }>({
    active: false,
    pos: CAM_PRESETS.dojo.pos.clone(),
    target: CAM_PRESETS.dojo.target.clone(),
  });

  useEffect(() => {
    techRef.current = { disciplineId, techniqueName };
    phaseRef.current = 0;
    setPhaseUi(0);
  }, [disciplineId, techniqueName]);

  useEffect(() => { playingRef.current = playing; }, [playing]);
  useEffect(() => { speedRef.current = speed; }, [speed]);
  useEffect(() => { autoRotateRef.current = autoRotate; }, [autoRotate]);

  const jumpCamera = (preset: DojoCamPreset) => {
    setCamPreset(preset);
    const p = CAM_PRESETS[preset];
    camTransitionRef.current = { active: true, pos: p.pos.clone(), target: p.target.clone() };
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const w = Math.max(260, container.clientWidth);
    const h = Math.max(360, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x000000, 0.08);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 40);
    camera.position.copy(CAM_PRESETS.dojo.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(CAM_PRESETS.dojo.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 1.5;
    controls.maxDistance = 6.2;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.autoRotate = !isSoftwareGl && autoRotateRef.current;
    controls.autoRotateSpeed = 0.9;
    controls.addEventListener('start', () => {
      camTransitionRef.current.active = false;
    });

    // Balanced studio + dual theme rim lighting
    scene.add(new THREE.HemisphereLight(0xf4f4f5, 0x09090b, 1.05));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(2.8, 4.6, 3.0);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.left = -2.2;
      keyLight.shadow.camera.right = 2.2;
      keyLight.shadow.camera.top = 2.6;
      keyLight.shadow.camera.bottom = -0.6;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rim1 = new THREE.PointLight(0xe4e4e7, 9, 10, 1.6);
    rim1.position.set(-2.3, 2.0, -1.8);
    scene.add(rim1);

    const rim2 = new THREE.PointLight(0x52525b, 8, 10, 1.6);
    rim2.position.set(2.3, 1.5, -1.5);
    scene.add(rim2);

    // Real articulated human rig
    const rig = createHumanRig();
    scene.add(rig.root);

    // Octagonal 10D Hologram Dojo Mat Platform (flush y <= 0)
    const octGeo = new THREE.CylinderGeometry(1.52, 1.66, 0.1, 8);
    const octMat = new THREE.MeshStandardMaterial({ color: 0x08080a, metalness: 0.85, roughness: 0.28 });
    const oct = new THREE.Mesh(octGeo, octMat);
    oct.position.y = -0.05;
    oct.receiveShadow = true;
    scene.add(oct);

    const floorRingGeo = new THREE.TorusGeometry(1.36, 0.016, 12, 8);
    const floorRingMat = new THREE.MeshBasicMaterial({ color: 0xe4e4e7, transparent: true, opacity: 0.85 });
    const floorRing = new THREE.Mesh(floorRingGeo, floorRingMat);
    floorRing.rotation.x = Math.PI / 2;
    floorRing.rotation.z = Math.PI / 8;
    floorRing.position.y = 0.008;
    scene.add(floorRing);

    const innerRingGeo = new THREE.TorusGeometry(0.92, 0.008, 10, 64);
    const innerRingMat = new THREE.MeshBasicMaterial({ color: 0x71717a, transparent: true, opacity: 0.72 });
    const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
    innerRing.rotation.x = Math.PI / 2;
    innerRing.position.y = 0.005;
    scene.add(innerRing);

    // 4 Orbiting holographic combat rings
    const holoRings: { mesh: THREE.Mesh; speed: number; baseY: number }[] = [];
    const ringGeos: THREE.BufferGeometry[] = [];
    const ringMats: THREE.MeshBasicMaterial[] = [];
    const ringSpecs = [
      { r: 1.05, y: 0.88, rx: Math.PI / 2 + 0.18, rz: 0.2, speed: 0.6 },
      { r: 1.24, y: 1.22, rx: Math.PI / 2 - 0.25, rz: -0.32, speed: -0.46 },
      { r: 0.86, y: 1.54, rx: Math.PI / 2 + 0.28, rz: -0.1, speed: 0.8 },
      { r: 1.4, y: 0.45, rx: Math.PI / 2 + 0.06, rz: 0.15, speed: -0.35 },
    ];
    for (let i = 0; i < ringSpecs.length; i++) {
      const s = ringSpecs[i];
      const g = new THREE.TorusGeometry(s.r, 0.006, 8, 72);
      const m = new THREE.MeshBasicMaterial({
        color: i % 2 === 1 ? 0x71717a : 0xe4e4e7,
        transparent: true,
        opacity: 0.48,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      ringGeos.push(g);
      ringMats.push(m);
      const mesh = new THREE.Mesh(g, m);
      mesh.position.y = s.y;
      mesh.rotation.set(s.rx, 0, s.rz);
      scene.add(mesh);
      holoRings.push({ mesh, speed: s.speed, baseY: s.y });
    }

    // Dynamic strike energy ribbon trail following active attacking limb!
    const TRAIL_LEN = 22;
    const trailCoords = new Float32Array(TRAIL_LEN * 3);
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailCoords, 3));
    const trailMat = new THREE.LineBasicMaterial({
      color: 0xe4e4e7,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
    });
    const trailLine = new THREE.Line(trailGeo, trailMat);
    scene.add(trailLine);

    // Expanding Impact Shockwave Burst Ring at strike apex
    const shockGeo = new THREE.TorusGeometry(0.16, 0.015, 10, 40);
    const shockMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const shockMesh = new THREE.Mesh(shockGeo, shockMat);
    scene.add(shockMesh);

    // 180 Ambient Rising Dojo Particles
    const pCount = 180;
    const pPos = new Float32Array(pCount * 3);
    const pAng = new Float32Array(pCount);
    const pRad = new Float32Array(pCount);
    const pSpd = new Float32Array(pCount);
    for (let i = 0; i < pCount; i++) {
      pAng[i] = Math.random() * Math.PI * 2;
      pRad[i] = 0.72 + Math.random() * 1.15;
      pSpd[i] = 0.28 + Math.random() * 0.45;
      pPos[i * 3] = Math.cos(pAng[i]) * pRad[i];
      pPos[i * 3 + 1] = Math.random() * 2.2;
      pPos[i * 3 + 2] = Math.sin(pAng[i]) * pRad[i];
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xe4e4e7,
      size: 0.032,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    scene.add(new THREE.Points(pGeo, pMat));

    // Sync live theme colors (works with Full Black + all 20 themes!)
    const syncColors = (id: SiteThemeId) => {
      const t = getThemeOption(id);
      _c1.set(t.accentHex);
      _c2.set(t.accent2Hex);
      rim1.color.copy(_c1);
      rim2.color.copy(_c2);
      floorRingMat.color.copy(_c1);
      innerRingMat.color.copy(_c2);
      trailMat.color.copy(_c1);
      shockMat.color.copy(_c1);
      pMat.color.copy(_c1);
      ringMats.forEach((m, i) => m.color.copy(i % 2 === 1 ? _c2 : _c1));
    };
    syncColors(getStoredThemeId());
    const onTheme = (e: Event) => syncColors((e as CustomEvent<SiteThemeId>).detail);
    window.addEventListener('onepiece-theme-change', onTheme);

    const onResize = () => {
      const nw = Math.max(260, container.clientWidth);
      const nh = Math.max(360, container.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    const resizeObs = new ResizeObserver(onResize);
    resizeObs.observe(container);

    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let uiTimer = 0;
    let lastTech = '';

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) frameId = window.setTimeout(poll, 5);
        else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) * 0.001));
      lastTime = now;

      const { disciplineId: curDisc, techniqueName: curTech } = techRef.current;
      const poseMeta = getMartialPoseMeta(curDisc, curTech);

      if (curTech !== lastTech) {
        lastTech = curTech;
        // Reset trail cleanly when switching technique
        getJointWorldPos(rig, poseMeta.strikeJoint, _jointPos);
        const ta = trailGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < TRAIL_LEN; i++) ta.setXYZ(i, _jointPos.x, _jointPos.y, _jointPos.z);
        ta.needsUpdate = true;
      }

      if (playingRef.current) {
        phaseRef.current = (phaseRef.current + (dt * speedRef.current) / poseMeta.durationSec) % 1;
      }
      const p = phaseRef.current;

      applyMartialPose(rig, curDisc, curTech, p);

      const pulse = 0.5 + 0.5 * Math.sin(p * Math.PI * 2);
      rig.setMuscleHighlight(poseMeta.muscles, poseMeta.secondary, true, pulse);

      // Update strike energy trail
      getJointWorldPos(rig, poseMeta.strikeJoint, _jointPos);
      const tAttr = trailGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = TRAIL_LEN - 1; i > 0; i--) {
        tAttr.setXYZ(i, tAttr.getX(i - 1), tAttr.getY(i - 1), tAttr.getZ(i - 1));
      }
      tAttr.setXYZ(0, _jointPos.x, _jointPos.y, _jointPos.z);
      tAttr.needsUpdate = true;

      // Impact shockwave burst at strike apex window
      const [impStart, impEnd] = poseMeta.impactWindow;
      if (p >= impStart && p <= impEnd) {
        const local = (p - impStart) / Math.max(0.01, impEnd - impStart);
        shockMesh.position.copy(_jointPos);
        shockMesh.lookAt(camera.position);
        const sc = 0.8 + local * 2.6;
        shockMesh.scale.set(sc, sc, 1);
        shockMat.opacity = (1 - local) * 0.85;
      } else {
        shockMat.opacity = 0;
      }

      // Orbit rings & particles
      for (let i = 0; i < holoRings.length; i++) {
        holoRings[i].mesh.rotation.z += holoRings[i].speed * dt;
        holoRings[i].mesh.position.y = holoRings[i].baseY + Math.sin(now * 0.0014 + i) * 0.04;
      }
      const pAttr = pGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < pCount; i++) {
        pAng[i] += pSpd[i] * dt;
        let py = pAttr.getY(i) + dt * 0.34;
        if (py > 2.25) py = 0.05;
        pAttr.setXYZ(i, Math.cos(pAng[i]) * pRad[i], py, Math.sin(pAng[i]) * pRad[i]);
      }
      pAttr.needsUpdate = true;

      // Camera presets damping
      controls.autoRotate = !isSoftwareGl && autoRotateRef.current;
      if (camTransitionRef.current.active) {
        _camGoal.copy(camTransitionRef.current.pos);
        _targetGoal.copy(camTransitionRef.current.target);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoal.x, 4.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoal.y, 4.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoal.z, 4.5, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetGoal.x, 4.5, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetGoal.y, 4.5, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetGoal.z, 4.5, dt);
        if (camera.position.distanceTo(_camGoal) < 0.03) camTransitionRef.current.active = false;
      }

      controls.update();
      renderer.render(scene, camera);

      uiTimer += dt;
      if (uiTimer > 0.08) {
        uiTimer = 0;
        setPhaseUi(p);
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = window.requestAnimationFrame(tick);
    };

    if (!isSoftwareGl) renderer.compile(scene, camera);
    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('onepiece-theme-change', onTheme);
      resizeObs.disconnect();
      controls.dispose();
      rig.dispose();
      octGeo.dispose(); octMat.dispose();
      floorRingGeo.dispose(); floorRingMat.dispose();
      innerRingGeo.dispose(); innerRingMat.dispose();
      ringGeos.forEach((g) => g.dispose());
      ringMats.forEach((m) => m.dispose());
      trailGeo.dispose(); trailMat.dispose();
      shockGeo.dispose(); shockMat.dispose();
      pGeo.dispose(); pMat.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, []);

  const stepIndex = Math.min(3, Math.floor(phaseUi * 4));

  return (
    <div className="cyber-panel rounded-2xl overflow-hidden relative h-[480px] sm:h-[520px] flex flex-col justify-between bg-black/75">
      {/* Top minimal spec header */}
      <div className="pointer-events-none relative z-20 flex flex-wrap items-start justify-between gap-2 p-3.5">
        <div className="rounded-xl border border-emerald-400/35 bg-black/80 px-3.5 py-2 max-w-md space-y-0.5">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-300">
            <Swords className="w-3.5 h-3.5" />
            <span>10D Combat Guide · {disciplineName} · {techniqueTier}</span>
          </div>
          <p className="font-display text-sm sm:text-base font-bold text-white leading-tight">
            {techniqueName}
          </p>
          <p className="text-[11px] text-zinc-300 leading-snug">{techniqueCue}</p>
        </div>

        <div className="pointer-events-auto flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-black/80 px-3 py-1 text-[10px] text-emerald-200">
            <Wind className="w-3 h-3 text-emerald-300" />
            <span>Phase: <strong className="text-white">{meta.phaseLabels[stepIndex]}</strong></span>
          </div>
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold cursor-pointer ${
              autoRotate
                ? 'border-emerald-300/75 bg-emerald-500/20 text-white'
                : 'border-white/20 bg-black/80 text-zinc-300 hover:text-white'
            }`}
          >
            <RotateCcw className="w-3 h-3" />
            {autoRotate ? '360° On' : '360° Off'}
          </button>
        </div>
      </div>

      {/* Isolated 3D WebGL Mount */}
      <div
        ref={mountRef}
        className="absolute inset-0 z-10 cursor-grab active:cursor-grabbing"
        aria-label={`Interactive 10D 3D demonstration of ${techniqueName}`}
      />

      {/* Collapsible Bottom Dock */}
      <div className="relative z-20 flex flex-col items-center pb-2.5 px-3">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="inline-flex items-center gap-1 rounded-t-lg border border-b-0 border-emerald-400/35 bg-black/85 px-3 py-0.5 text-[10px] font-semibold text-emerald-200 hover:text-white cursor-pointer"
        >
          {dockOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
          <span>{dockOpen ? 'Hide Controls' : 'Show Controls'}</span>
        </button>

        {dockOpen && (
          <div className="w-full max-w-[760px] rounded-xl border border-emerald-400/40 bg-[#050507]/95 p-2.5 space-y-2 shadow-[0_10px_28px_rgba(0,0,0,0.85)]">
            {/* Step Progress & Scrub Slider */}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setPlaying((v) => !v)}
                aria-label={playing ? 'Pause animation' : 'Play animation'}
                className="w-7 h-7 rounded-full cyber-btn-glow text-black flex items-center justify-center shrink-0 cursor-pointer"
              >
                {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
              </button>

              <input
                type="range"
                min={0}
                max={0.99}
                step={0.01}
                value={phaseUi}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setPlaying(false);
                  phaseRef.current = val;
                  setPhaseUi(val);
                }}
                aria-label="Scrub technique animation phase"
                className="flex-1 accent-emerald-400 cursor-pointer h-1.5"
              />

              <div className="flex items-center gap-1">
                {[
                  { label: '0.4x', val: 0.4 },
                  { label: '1x', val: 1 },
                  { label: '1.4x', val: 1.4 },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => {
                      setSpeed(opt.val);
                      setPlaying(true);
                    }}
                    className={`px-2 py-0.5 rounded text-[10px] font-mono cursor-pointer ${
                      speed === opt.val
                        ? 'bg-emerald-400/30 text-white border border-emerald-300/60'
                        : 'text-zinc-400 hover:text-white border border-white/10'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 4-Step Phase Timeline + Camera Presets */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10">
              <div className="flex flex-wrap items-center gap-1">
                {meta.phaseLabels.map((lbl, idx) => (
                  <button
                    key={lbl}
                    type="button"
                    onClick={() => {
                      const targetPhase = idx * 0.25 + 0.12;
                      setPlaying(false);
                      phaseRef.current = targetPhase;
                      setPhaseUi(targetPhase);
                    }}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                      stepIndex === idx
                        ? 'bg-emerald-400/25 text-white border border-emerald-300/70'
                        : 'text-zinc-400 hover:text-emerald-200'
                    }`}
                  >
                    {idx + 1}. {lbl}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1">
                <Camera className="w-3 h-3 text-emerald-300 mr-0.5" />
                {(['dojo', 'close', 'side', 'rear', 'top'] as DojoCamPreset[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => jumpCamera(p)}
                    className={`px-1.5 py-0.5 rounded text-[9px] font-semibold capitalize cursor-pointer ${
                      camPreset === p
                        ? 'bg-teal-400/30 text-white border border-teal-300/60'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <p className="text-[10px] text-emerald-200/80 text-center">
              <strong>Breathing:</strong> {meta.breathTip}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
