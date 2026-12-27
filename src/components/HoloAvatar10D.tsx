import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Activity,
  Camera,
  Dumbbell,
} from 'lucide-react';
import { createHumanRig } from '../three/humanRig';
import { createGymEquipment } from '../three/equipment';
import { applyExercisePose } from '../three/exercisePoses';
import type { MuscleGroupId, PoseKey } from '../data/exercises3d';
import { getStoredThemeId, getThemeOption, SiteThemeId } from '../lib/themes';

type DemoMode =
  | 'hero_idle'
  | 'biceps_curl'
  | 'lateral_raise'
  | 'squats'
  | 'push_ups'
  | 'front_raise';

type CamPreset = 'hero' | 'close' | 'side' | 'rear' | 'top';

const DEMO_OPTIONS: { id: DemoMode; label: string; pose?: PoseKey; muscles: MuscleGroupId[] }[] = [
  { id: 'hero_idle', label: 'Hero 360°', muscles: ['chest', 'abs', 'quads'] },
  { id: 'biceps_curl', label: 'Curl', pose: 'biceps_curl', muscles: ['biceps', 'forearms'] },
  { id: 'lateral_raise', label: 'Lat Raise', pose: 'lateral_raise', muscles: ['side_delt', 'front_delt'] },
  { id: 'squats', label: 'Squats', pose: 'squats', muscles: ['quads', 'glutes', 'hamstrings'] },
  { id: 'push_ups', label: 'Push-Ups', pose: 'push_ups', muscles: ['chest', 'triceps', 'abs'] },
  { id: 'front_raise', label: 'Front Raise', pose: 'front_raise', muscles: ['front_delt'] },
];

const ANATOMY_CHIPS: { id: MuscleGroupId; label: string; hint: string }[] = [
  { id: 'chest', label: 'Chest', hint: 'Pectoralis Major' },
  { id: 'abs', label: 'Core', hint: 'Rectus Abdominis' },
  { id: 'side_delt', label: 'Shoulders', hint: 'Deltoid Complex' },
  { id: 'biceps', label: 'Biceps', hint: 'Biceps Brachii' },
  { id: 'triceps', label: 'Triceps', hint: 'Triceps Brachii' },
  { id: 'lats', label: 'Back', hint: 'Latissimus Dorsi' },
  { id: 'quads', label: 'Quads', hint: 'Quadriceps' },
  { id: 'glutes', label: 'Glutes', hint: 'Gluteus Maximus' },
  { id: 'calves', label: 'Calves', hint: 'Gastrocnemius' },
];

const CAMERA_PRESETS: Record<CamPreset, { pos: THREE.Vector3; target: THREE.Vector3 }> = {
  hero: { pos: new THREE.Vector3(0.45, 1.48, 3.65), target: new THREE.Vector3(0, 1.02, 0) },
  close: { pos: new THREE.Vector3(0.35, 1.38, 2.05), target: new THREE.Vector3(0, 1.24, 0) },
  side: { pos: new THREE.Vector3(3.3, 1.35, 0.25), target: new THREE.Vector3(0, 0.98, 0) },
  rear: { pos: new THREE.Vector3(-0.3, 1.42, -3.5), target: new THREE.Vector3(0, 1.02, 0) },
  top: { pos: new THREE.Vector3(0.3, 3.35, 2.1), target: new THREE.Vector3(0, 0.85, 0) },
};

// Reusable math objects outside render loop
const _camGoal = new THREE.Vector3();
const _targetGoal = new THREE.Vector3();
const _colorA = new THREE.Color();
const _colorB = new THREE.Color();

interface HoloAvatar10DProps {
  onOpenFullTrainer?: () => void;
}

export function HoloAvatar10D({ onOpenFullTrainer }: HoloAvatar10DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [demoMode, setDemoMode] = useState<DemoMode>('hero_idle');
  const [activeMuscle, setActiveMuscle] = useState<MuscleGroupId | 'all'>('all');
  const [autoRotate, setAutoRotate] = useState(true);
  const [camPreset, setCamPreset] = useState<CamPreset>('hero');
  const [dockExpanded, setDockExpanded] = useState(true);
  const [activeHint, setActiveHint] = useState<string>('Full Body Hologram Scan');

  const demoRef = useRef<DemoMode>(demoMode);
  const muscleRef = useRef<MuscleGroupId | 'all'>(activeMuscle);
  const autoRotateRef = useRef(autoRotate);
  const camTransitionRef = useRef<{ active: boolean; pos: THREE.Vector3; target: THREE.Vector3 }>({
    active: false,
    pos: CAMERA_PRESETS.hero.pos.clone(),
    target: CAMERA_PRESETS.hero.target.clone(),
  });

  useEffect(() => {
    demoRef.current = demoMode;
    const item = DEMO_OPTIONS.find((d) => d.id === demoMode);
    if (item && demoMode !== 'hero_idle') {
      setActiveHint(`${item.label} · Live 3D Form`);
    } else if (activeMuscle === 'all') {
      setActiveHint('Full Body Hologram Scan');
    }
  }, [demoMode, activeMuscle]);

  useEffect(() => {
    muscleRef.current = activeMuscle;
    if (activeMuscle === 'all') {
      const item = DEMO_OPTIONS.find((d) => d.id === demoMode);
      setActiveHint(item && demoMode !== 'hero_idle' ? `${item.label} · Live 3D Form` : 'Full Body Hologram Scan');
    } else {
      const info = ANATOMY_CHIPS.find((c) => c.id === activeMuscle);
      if (info) setActiveHint(`${info.label} · ${info.hint}`);
    }
  }, [activeMuscle, demoMode]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  const jumpCamera = (preset: CamPreset) => {
    setCamPreset(preset);
    const p = CAMERA_PRESETS[preset];
    camTransitionRef.current = {
      active: true,
      pos: p.pos.clone(),
      target: p.target.clone(),
    };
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

    const width = Math.max(240, container.clientWidth);
    const height = Math.max(320, container.clientHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x020408, 0.085);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 40);
    camera.position.copy(CAMERA_PRESETS.hero.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(CAMERA_PRESETS.hero.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 1.65;
    controls.maxDistance = 6.2;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.autoRotate = !isSoftwareGl && autoRotateRef.current;
    controls.autoRotateSpeed = 1.25;
    controls.addEventListener('start', () => {
      camTransitionRef.current.active = false;
    });

    // Studio warm/cool + dual-accent theme lighting
    const hemi = new THREE.HemisphereLight(0xa5f3fc, 0x09061a, 1.1);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xf8fafc, 2.1);
    keyLight.position.set(2.8, 4.5, 3.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 12;
      keyLight.shadow.camera.left = -2.2;
      keyLight.shadow.camera.right = 2.2;
      keyLight.shadow.camera.top = 2.6;
      keyLight.shadow.camera.bottom = -0.6;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight1 = new THREE.PointLight(0x00f0ff, 9, 10, 1.6);
    rimLight1.position.set(-2.2, 2.2, -1.8);
    scene.add(rimLight1);

    const rimLight2 = new THREE.PointLight(0x8b5cf6, 8.5, 10, 1.6);
    rimLight2.position.set(2.2, 1.6, -1.6);
    scene.add(rimLight2);

    const underGlow = new THREE.PointLight(0x00f0ff, 4.8, 5, 1.8);
    underGlow.position.set(0, 0.25, 0.4);
    scene.add(underGlow);

    // Real articulated human rig + gym equipment
    const rig = createHumanRig();
    const equipment = createGymEquipment(rig);
    scene.add(rig.root);
    scene.add(equipment.sceneGroup);

    // Multi-tier cyber holographic pedestal sitting flush beneath athlete feet (y <= 0)
    const pedestalGroup = new THREE.Group();
    const pedBaseGeo = new THREE.CylinderGeometry(1.18, 1.32, 0.1, 48);
    const pedBaseMat = new THREE.MeshStandardMaterial({
      color: 0x060b12,
      metalness: 0.85,
      roughness: 0.28,
    });
    const pedBase = new THREE.Mesh(pedBaseGeo, pedBaseMat);
    pedBase.position.y = -0.05;
    pedBase.receiveShadow = true;
    pedestalGroup.add(pedBase);

    const pedGlowRingGeo = new THREE.TorusGeometry(1.02, 0.018, 14, 72);
    const pedGlowRingMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.9,
    });
    const pedGlowRing = new THREE.Mesh(pedGlowRingGeo, pedGlowRingMat);
    pedGlowRing.rotation.x = Math.PI / 2;
    pedGlowRing.position.y = 0.008;
    pedestalGroup.add(pedGlowRing);

    const pedOuterRingGeo = new THREE.TorusGeometry(1.24, 0.01, 10, 72);
    const pedOuterRingMat = new THREE.MeshBasicMaterial({
      color: 0x8b5cf6,
      transparent: true,
      opacity: 0.72,
    });
    const pedOuterRing = new THREE.Mesh(pedOuterRingGeo, pedOuterRingMat);
    pedOuterRing.rotation.x = Math.PI / 2;
    pedOuterRing.position.y = 0.005;
    pedestalGroup.add(pedOuterRing);

    // Soft radial pedestal core disc
    const discCanvas = document.createElement('canvas');
    discCanvas.width = 256;
    discCanvas.height = 256;
    const dctx = discCanvas.getContext('2d');
    if (dctx) {
      const grad = dctx.createRadialGradient(128, 128, 10, 128, 128, 120);
      grad.addColorStop(0, 'rgba(255,255,255,0.65)');
      grad.addColorStop(0.45, 'rgba(255,255,255,0.18)');
      grad.addColorStop(0.78, 'rgba(255,255,255,0.06)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      dctx.fillStyle = grad;
      dctx.fillRect(0, 0, 256, 256);
    }
    const discTex = new THREE.CanvasTexture(discCanvas);
    discTex.colorSpace = THREE.SRGBColorSpace;
    const discGeo = new THREE.CircleGeometry(1.06, 48);
    const discMat = new THREE.MeshBasicMaterial({
      map: discTex,
      color: 0x00f0ff,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const discMesh = new THREE.Mesh(discGeo, discMat);
    discMesh.rotation.x = -Math.PI / 2;
    discMesh.position.y = 0.003;
    pedestalGroup.add(discMesh);
    scene.add(pedestalGroup);

    // 5 Multiple Orbiting Holographic Rings around the body
    const holoRings: { mesh: THREE.Mesh; speedY: number; speedX: number; baseY: number }[] = [];
    const ringConfigs = [
      { r: 0.88, tube: 0.009, y: 0.82, rx: Math.PI / 2 + 0.16, rz: 0.25, speedY: 0.55, speedX: 0.14, secondary: false },
      { r: 1.04, tube: 0.008, y: 1.15, rx: Math.PI / 2 - 0.22, rz: -0.32, speedY: -0.42, speedX: 0.12, secondary: true },
      { r: 0.72, tube: 0.007, y: 1.48, rx: Math.PI / 2 + 0.3, rz: -0.1, speedY: 0.72, speedX: -0.15, secondary: false },
      { r: 1.18, tube: 0.006, y: 0.52, rx: Math.PI / 2 + 0.08, rz: 0.18, speedY: -0.35, speedX: 0.08, secondary: true },
      { r: 0.96, tube: 0.006, y: 1.04, rx: Math.PI / 2 - 0.65, rz: 0.55, speedY: 0.38, speedX: 0.22, secondary: false },
    ];
    const ringGeos: THREE.BufferGeometry[] = [];
    const ringMats: THREE.MeshBasicMaterial[] = [];

    for (const rc of ringConfigs) {
      const geo = new THREE.TorusGeometry(rc.r, rc.tube, 10, 72);
      const mat = new THREE.MeshBasicMaterial({
        color: rc.secondary ? 0x8b5cf6 : 0x00f0ff,
        transparent: true,
        opacity: rc.secondary ? 0.55 : 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      ringGeos.push(geo);
      ringMats.push(mat);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = rc.y;
      mesh.rotation.set(rc.rx, 0, rc.rz);
      scene.add(mesh);
      holoRings.push({ mesh, speedY: rc.speedY, speedX: rc.speedX, baseY: rc.y });
    }

    // 3 Rising Energy Wave Rings sweeping bottom-to-top
    const energyWaves: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }[] = [];
    const waveGeo = new THREE.TorusGeometry(0.92, 0.012, 8, 64);
    for (let i = 0; i < 3; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0x00f0ff : 0x8b5cf6,
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(waveGeo, mat);
      mesh.rotation.x = Math.PI / 2;
      scene.add(mesh);
      energyWaves.push({ mesh, mat, phase: i / 3 });
    }

    // 220 Rising Glowing Vortex Particles
    const particleCount = 220;
    const pPositions = new Float32Array(particleCount * 3);
    const pAngles = new Float32Array(particleCount);
    const pRadii = new Float32Array(particleCount);
    const pSpeeds = new Float32Array(particleCount);
    for (let i = 0; i < particleCount; i++) {
      const ang = Math.random() * Math.PI * 2;
      const rad = 0.65 + Math.random() * 1.15;
      pAngles[i] = ang;
      pRadii[i] = rad;
      pSpeeds[i] = 0.25 + Math.random() * 0.45;
      pPositions[i * 3] = Math.cos(ang) * rad;
      pPositions[i * 3 + 1] = Math.random() * 2.25;
      pPositions[i * 3 + 2] = Math.sin(ang) * rad;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0x00f0ff,
      size: 0.036,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    // Theme tint updater
    const syncThemeColors = (themeId: SiteThemeId) => {
      const t = getThemeOption(themeId);
      _colorA.set(t.accentHex);
      _colorB.set(t.accent2Hex);
      rimLight1.color.copy(_colorA);
      rimLight2.color.copy(_colorB);
      underGlow.color.copy(_colorA);
      pedGlowRingMat.color.copy(_colorA);
      pedOuterRingMat.color.copy(_colorB);
      discMat.color.copy(_colorA);
      pMat.color.copy(_colorA);
      ringMats.forEach((m, idx) => m.color.copy(idx % 2 === 1 ? _colorB : _colorA));
      energyWaves.forEach((w, idx) => w.mat.color.copy(idx % 2 === 1 ? _colorB : _colorA));
    };
    syncThemeColors(getStoredThemeId());

    const onTheme = (e: Event) => {
      syncThemeColors((e as CustomEvent<SiteThemeId>).detail);
    };
    window.addEventListener('onepiece-theme-change', onTheme);

    // Pointer-based subtle 3D parallax (only when user isn't orbiting)
    let ptrX = 0;
    let ptrY = 0;
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      ptrX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      ptrY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    };
    container.addEventListener('pointermove', onPointerMove, { passive: true });

    // Resize observer
    const onResize = () => {
      const w = Math.max(240, container.clientWidth);
      const h = Math.max(320, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObs = new ResizeObserver(onResize);
    resizeObs.observe(container);

    // Animation loop (with Three.js skill fenceSync pacing on software WebGL)
    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let lastPoseMode: DemoMode | null = null;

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
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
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
      elapsed += dt;

      // Sync autoRotate toggle cleanly
      controls.autoRotate = !isSoftwareGl && autoRotateRef.current;

      // Update demo animation & equipment
      const mode = demoRef.current;
      const opt = DEMO_OPTIONS.find((d) => d.id === mode) ?? DEMO_OPTIONS[0];

      if (mode !== lastPoseMode) {
        lastPoseMode = mode;
        if (mode === 'hero_idle') equipment.configureFor('bodyweight');
        else if (mode === 'push_ups') equipment.configureFor('bodyweight');
        else if (mode === 'squats') equipment.configureFor('barbell');
        else equipment.configureFor('dumbbells');
      }

      if (mode === 'hero_idle') {
        rig.resetPose();
        // Confident heroic breathing stance
        const breath = 0.5 + 0.5 * Math.sin(elapsed * 2.1);
        rig.shoulderL.rotation.set(-0.04, 0, 0.2);
        rig.shoulderR.rotation.set(-0.04, 0, -0.2);
        rig.elbowL.rotation.set(-0.22, 0, 0);
        rig.elbowR.rotation.set(-0.22, 0, 0);
        rig.hipL.rotation.set(0, -0.08, 0.08);
        rig.hipR.rotation.set(0, 0.08, -0.08);
        rig.head.rotation.y = Math.sin(elapsed * 0.7) * 0.14 + ptrX * 0.18;
        rig.head.rotation.x = Math.sin(elapsed * 0.55) * 0.05 + ptrY * 0.08;
        rig.setBreathScale(breath);
      } else if (opt.pose) {
        const phase = (elapsed / 2.8) % 1;
        applyExercisePose(rig, equipment, opt.pose, phase);
      }

      // Highlight muscles on real 3D rig
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 3.8);
      const selected = muscleRef.current;
      if (selected === 'all') {
        rig.setMuscleHighlight(opt.muscles, [], true, pulse);
      } else {
        rig.setMuscleHighlight([selected], opt.muscles.filter((m) => m !== selected), true, pulse);
      }

      // Animate 5 holographic orbital rings
      for (let i = 0; i < holoRings.length; i++) {
        const r = holoRings[i];
        r.mesh.rotation.z += r.speedY * dt;
        r.mesh.position.y = r.baseY + Math.sin(elapsed * 1.4 + i) * 0.045;
      }

      // Animate 3 rising energy scan waves
      for (let i = 0; i < energyWaves.length; i++) {
        const w = energyWaves[i];
        w.phase = (w.phase + dt * 0.28) % 1;
        const y = 0.04 + w.phase * 1.95;
        const scale = 1.0 - w.phase * 0.24 + Math.sin(w.phase * Math.PI) * 0.14;
        w.mesh.position.y = y;
        w.mesh.scale.set(scale, scale, 1);
        w.mat.opacity = Math.sin(w.phase * Math.PI) * 0.58;
      }

      // Animate spiral rising vortex particles
      const attr = pGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < particleCount; i++) {
        pAngles[i] += pSpeeds[i] * dt;
        let py = attr.getY(i) + dt * (0.28 + pSpeeds[i] * 0.35);
        if (py > 2.3) py = 0.04;
        const r = pRadii[i] * (0.94 + 0.08 * Math.sin(elapsed * 1.2 + i));
        attr.setXYZ(i, Math.cos(pAngles[i]) * r, py, Math.sin(pAngles[i]) * r);
      }
      attr.needsUpdate = true;

      // Cinematic camera preset damping
      if (camTransitionRef.current.active) {
        _camGoal.copy(camTransitionRef.current.pos);
        _targetGoal.copy(camTransitionRef.current.target);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoal.x, 4.2, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoal.y, 4.2, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoal.z, 4.2, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetGoal.x, 4.2, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetGoal.y, 4.2, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetGoal.z, 4.2, dt);
        if (camera.position.distanceTo(_camGoal) < 0.03) {
          camTransitionRef.current.active = false;
        }
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = window.requestAnimationFrame(tick);
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }
    tick();

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('onepiece-theme-change', onTheme);
      container.removeEventListener('pointermove', onPointerMove);
      resizeObs.disconnect();
      controls.dispose();
      equipment.dispose();
      rig.dispose();
      pedBaseGeo.dispose();
      pedBaseMat.dispose();
      pedGlowRingGeo.dispose();
      pedGlowRingMat.dispose();
      pedOuterRingGeo.dispose();
      pedOuterRingMat.dispose();
      discGeo.dispose();
      discMat.dispose();
      discTex.dispose();
      ringGeos.forEach((g) => g.dispose());
      ringMats.forEach((m) => m.dispose());
      waveGeo.dispose();
      energyWaves.forEach((w) => w.mat.dispose());
      pGeo.dispose();
      pMat.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative h-full w-full min-h-[430px] lg:min-h-[500px] flex flex-col justify-between">
      {/* Top minimal anatomy readout (static indicator, zero occlusion) */}
      <div className="pointer-events-none relative z-20 flex items-center justify-between gap-2 px-3 pt-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-black/70 px-3 py-1 text-[11px] font-semibold text-emerald-100">
          <Activity className="w-3.5 h-3.5 text-emerald-300" />
          <span className="truncate">{activeHint}</span>
        </div>

        <button
          type="button"
          onClick={() => setAutoRotate((v) => !v)}
          className={`pointer-events-auto inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold cursor-pointer transition-colors ${
            autoRotate
              ? 'border-emerald-300/70 bg-emerald-500/20 text-white'
              : 'border-white/20 bg-black/70 text-zinc-300 hover:text-white'
          }`}
        >
          <RotateCcw className="w-3 h-3" />
          <span>{autoRotate ? '360° On' : '360° Off'}</span>
        </button>
      </div>

      {/* Dedicated WebGL Mount Container (isolated from React HUD controls) */}
      <div
        ref={mountRef}
        className="absolute inset-0 z-10 cursor-grab active:cursor-grabbing"
        aria-label="Interactive 360 degree 3D human avatar hologram"
      />

      {/* Collapsible Bottom Control Dock (Zero Viewport Occlusion) */}
      <div className="relative z-20 flex flex-col items-center pb-1.5 px-2">
        <button
          type="button"
          onClick={() => setDockExpanded((v) => !v)}
          className="inline-flex items-center gap-1 rounded-t-lg border border-b-0 border-emerald-400/35 bg-black/80 px-3 py-0.5 text-[10px] font-semibold text-emerald-200 hover:text-white cursor-pointer"
        >
          {dockExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
          <span>{dockExpanded ? 'Hide 10D Controls' : 'Show 10D Controls'}</span>
        </button>

        {dockExpanded && (
          <div className="w-full max-w-[640px] rounded-xl border border-emerald-400/40 bg-[#03070d]/92 p-2 space-y-1.5 shadow-[0_8px_28px_rgba(0,0,0,0.75)]">
            {/* Row 1: Live Animated Workout Demos */}
            <div className="flex flex-wrap items-center justify-center gap-1">
              {DEMO_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setDemoMode(opt.id);
                    setActiveMuscle('all');
                  }}
                  className={`px-2 py-1 rounded-md text-[10px] font-semibold transition-all cursor-pointer ${
                    demoMode === opt.id
                      ? 'cyber-btn-glow text-black font-bold'
                      : 'bg-white/[0.05] text-zinc-300 hover:text-white border border-white/10'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
              {onOpenFullTrainer && (
                <button
                  type="button"
                  onClick={onOpenFullTrainer}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-semibold text-emerald-300 border border-emerald-400/35 hover:bg-emerald-500/15 cursor-pointer"
                >
                  <Dumbbell className="w-3 h-3" />
                  All 29
                </button>
              )}
            </div>

            {/* Row 2: Anatomy Highlights + Camera Presets */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-white/10">
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => setActiveMuscle('all')}
                  className={`px-1.5 py-0.5 rounded text-[9px] font-semibold cursor-pointer ${
                    activeMuscle === 'all'
                      ? 'bg-emerald-400/25 text-white border border-emerald-300/60'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  All
                </button>
                {ANATOMY_CHIPS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setActiveMuscle(m.id)}
                    className={`px-1.5 py-0.5 rounded text-[9px] font-semibold cursor-pointer transition-colors ${
                      activeMuscle === m.id
                        ? 'bg-emerald-400/30 text-white border border-emerald-300/70'
                        : 'text-zinc-400 hover:text-emerald-200'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1">
                <Camera className="w-3 h-3 text-emerald-300 mr-0.5" />
                {(['hero', 'close', 'side', 'rear', 'top'] as CamPreset[]).map((p) => (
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
          </div>
        )}
      </div>
    </div>
  );
}
