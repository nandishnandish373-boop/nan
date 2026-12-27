import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Play,
  Pause,
  RotateCcw,
  Turtle,
  Eye,
  Compass,
  MoveRight,
  ChevronDown,
  ChevronUp,
  Sparkles,
  Mic,
  MicOff,
  Send,
  Dumbbell,
  CheckCircle2,
  Timer,
  AlertTriangle,
  ShieldCheck,
  Wind,
  Trophy,
  Plus,
  Minus,
  StepForward,
} from 'lucide-react';
import {
  EXERCISES_3D,
  FEATURED_EXERCISE_IDS,
  MUSCLE_LABELS,
  findExerciseById,
  type Exercise3D,
  type ExerciseCategory,
} from '../data/exercises3d';
import { createHumanRig } from '../three/humanRig';
import { createGymEquipment } from '../three/equipment';
import { applyExercisePose, type BreathPhase } from '../three/exercisePoses';
import { askJarvisChat, sendTrainerCommand, transcribeAudioClip } from '../lib/api';
import { useApp } from '../context/AppContext';
import { todayDateStr } from '../types';

type CameraPreset = 'front' | 'side' | 'rear' | 'angle';
type PlaybackMode = 'normal' | 'slow' | 'step';
type SpeedValue = 0.5 | 1 | 1.5 | 2;

const CATEGORY_TABS: { id: ExerciseCategory | 'all'; label: string }[] = [
  { id: 'featured', label: 'Featured 6' },
  { id: 'all', label: 'All 29' },
  { id: 'chest', label: 'Chest' },
  { id: 'back', label: 'Back' },
  { id: 'shoulders', label: 'Shoulders' },
  { id: 'arms', label: 'Arms' },
  { id: 'legs', label: 'Legs' },
  { id: 'core', label: 'Core' },
];

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  front: { pos: [0, 1.38, 3.25], target: [0, 0.92, 0] },
  side: { pos: [3.25, 1.28, 0.15], target: [0, 0.88, 0] },
  rear: { pos: [0, 1.42, -3.25], target: [0, 0.92, 0] },
  angle: { pos: [2.45, 1.72, 2.35], target: [0, 0.84, 0] },
};

const QUICK_COMMANDS = [
  'Show chest exercises',
  'Demonstrate lateral raise',
  'Slow down animation',
  'Show side view',
  'Pause animation',
  'Show squat',
];

function createStudioFloorTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#091012';
  ctx.fillRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(size / 2, size / 2, 40, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(16, 185, 129, 0.16)');
  grad.addColorStop(0.5, 'rgba(16, 185, 129, 0.05)');
  grad.addColorStop(1, 'rgba(7, 12, 13, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle concentric rings
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.16)';
  ctx.lineWidth = 2;
  for (const r of [120, 230, 340, 450]) {
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Subtle axis ticks
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.08)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, size / 2);
  ctx.lineTo(size, size / 2);
  ctx.moveTo(size / 2, 0);
  ctx.lineTo(size / 2, size);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildArrowGroup(specs: ReturnType<typeof applyExercisePose>['arrows']): {
  group: THREE.Group;
  dispose: () => void;
} {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  for (const s of specs) {
    const curve = new THREE.QuadraticBezierCurve3(s.start, s.mid, s.end);
    const tubeGeo = new THREE.TubeGeometry(curve, 20, 0.011, 8, false);
    const mat = new THREE.MeshBasicMaterial({
      color: s.color,
      transparent: true,
      opacity: 0.78,
    });
    geos.push(tubeGeo);
    mats.push(mat);
    group.add(new THREE.Mesh(tubeGeo, mat));

    // Arrowhead cone at end oriented along tangent
    const tangent = curve.getTangent(1).normalize();
    const coneGeo = new THREE.ConeGeometry(0.032, 0.085, 10);
    geos.push(coneGeo);
    const cone = new THREE.Mesh(coneGeo, mat);
    cone.position.copy(s.end);
    cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);
    group.add(cone);

    // Start marker dot
    const dotGeo = new THREE.SphereGeometry(0.022, 10, 10);
    geos.push(dotGeo);
    const dot = new THREE.Mesh(dotGeo, mat);
    dot.position.copy(s.start);
    group.add(dot);
  }

  return {
    group,
    dispose: () => {
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
    },
  };
}

export function ExerciseTrainer3D() {
  const { workouts, addWorkoutLog, buildJarvisContext, showToast } = useApp();

  const [categoryFilter, setCategoryFilter] = useState<string>('featured');
  const [selectedId, setSelectedId] = useState<string>(FEATURED_EXERCISE_IDS[0]);
  const selectedExercise: Exercise3D = useMemo(() => findExerciseById(selectedId), [selectedId]);

  // Playback & View Controls
  const [playing, setPlaying] = useState(true);
  const [playbackMode, setPlaybackMode] = useState<PlaybackMode>('normal');
  const [speed, setSpeed] = useState<SpeedValue>(1);
  const [stepPhase, setStepPhase] = useState(0); // 0..1 when scrubbing
  const [cameraView, setCameraView] = useState<CameraPreset>('angle');
  const [autoRotate, setAutoRotate] = useState(false);
  const [muscleHighlight, setMuscleHighlight] = useState(true);
  const [showArrows, setShowArrows] = useState(true);
  const [dockExpanded, setDockExpanded] = useState(true);
  const [breathPhase, setBreathPhase] = useState<BreathPhase>('exhale');
  const [webglError, setWebglError] = useState<string | null>(null);

  // JARVIS AI Trainer Controller
  const [cmdInput, setCmdInput] = useState('');
  const [cmdLoading, setCmdLoading] = useState(false);
  const [trainerReply, setTrainerReply] = useState<string | null>(null);
  const [recording, setRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // Ask JARVIS about selected exercise
  const [exQaOpen, setExQaOpen] = useState(false);
  const [exQuestion, setExQuestion] = useState('');
  const [exAnswer, setExAnswer] = useState<string | null>(null);
  const [exQaLoading, setExQaLoading] = useState(false);

  // Interactive Workout Mode
  const [workoutMode, setWorkoutMode] = useState(false);
  const [setCount, setSetCount] = useState(3);
  const [completedSets, setCompletedSets] = useState<{ reps: number; weightKg: number; done: boolean }[]>([
    { reps: 10, weightKg: 10, done: false },
    { reps: 10, weightKg: 10, done: false },
    { reps: 10, weightKg: 10, done: false },
  ]);
  const [activeRepCount, setActiveRepCount] = useState(0);
  const [activeWeightKg, setActiveWeightKg] = useState(10);
  const [restRemaining, setRestRemaining] = useState(0);
  const [restActive, setRestActive] = useState(false);
  const [workoutSavedMsg, setWorkoutSavedMsg] = useState<string | null>(null);

  // Sync workout rows when changing exercise
  useEffect(() => {
    const sets = selectedExercise.recommendedSets;
    const defaultReps = parseInt(selectedExercise.recommendedReps, 10) || 10;
    setSetCount(sets);
    setCompletedSets(Array.from({ length: sets }, () => ({ reps: defaultReps, weightKg: 10, done: false })));
    setActiveRepCount(0);
    setRestActive(false);
    setRestRemaining(0);
    setWorkoutSavedMsg(null);
    setExAnswer(null);
    setCameraView(selectedExercise.defaultCamera);
  }, [selectedExercise]);

  // Live rest timer inside workout mode
  useEffect(() => {
    if (!restActive) return;
    const id = window.setInterval(() => {
      setRestRemaining((r) => {
        if (r <= 1) {
          setRestActive(false);
          showToast('Rest complete — ready for next set.');
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [restActive, showToast]);

  // Personal record lookup from Firestore workouts
  const personalRecord = useMemo(() => {
    const needle = selectedExercise.name.toLowerCase();
    let bestWeight = 0;
    let bestDate = '';
    for (const w of workouts) {
      for (const line of w.exercisesSummary) {
        if (line.toLowerCase().includes(needle)) {
          const match = line.match(/@\s*([\d.]+)\s*kg/i);
          if (match) {
            const val = Number(match[1]);
            if (val > bestWeight) {
              bestWeight = val;
              bestDate = w.date;
            }
          }
        }
      }
    }
    return bestWeight > 0 ? { weightKg: bestWeight, date: bestDate } : null;
  }, [workouts, selectedExercise.name]);

  // Filtered library list
  const visibleExercises = useMemo(() => {
    if (categoryFilter === 'featured') {
      return FEATURED_EXERCISE_IDS.map((id) => findExerciseById(id));
    }
    if (categoryFilter === 'all') {
      return EXERCISES_3D;
    }
    return EXERCISES_3D.filter((e) => e.category === categoryFilter);
  }, [categoryFilter]);

  // Refs synced to Three.js loop (zero React teardown!)
  const mountRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({
    exercise: selectedExercise,
    playing,
    playbackMode,
    speed,
    stepPhase,
    autoRotate,
    muscleHighlight,
    showArrows,
  });
  stateRef.current = {
    exercise: selectedExercise,
    playing,
    playbackMode,
    speed,
    stepPhase,
    autoRotate,
    muscleHighlight,
    showArrows,
  };

  const phaseRef = useRef(0);
  const cameraGoalRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3; active: boolean }>({
    pos: new THREE.Vector3(...CAMERA_PRESETS.angle.pos),
    target: new THREE.Vector3(...CAMERA_PRESETS.angle.target),
    active: false,
  });
  const rebuildArrowsRef = useRef<((ex: Exercise3D) => void) | null>(null);

  // Trigger camera transition when camera preset changes
  useEffect(() => {
    const preset = CAMERA_PRESETS[cameraView];
    const isFloor =
      selectedExercise.equipment === 'dumbbells_mat' ||
      selectedExercise.equipment === 'mat' ||
      selectedExercise.equipment === 'barbell_bench' ||
      selectedExercise.equipment === 'dumbbells_bench';
    const targetY = isFloor ? 0.56 : 0.94;
    cameraGoalRef.current.pos.set(preset.pos[0], isFloor ? Math.max(1.05, preset.pos[1] - 0.16) : preset.pos[1], preset.pos[2]);
    cameraGoalRef.current.target.set(preset.target[0], targetY, preset.target[2]);
    cameraGoalRef.current.active = true;
  }, [cameraView, selectedExercise]);

  // Trigger arrow & phase refresh when exercise changes
  useEffect(() => {
    phaseRef.current = 0;
    setStepPhase(0);
    if (rebuildArrowsRef.current) {
      rebuildArrowsRef.current(selectedExercise);
    }
  }, [selectedExercise]);

  // === THREE.JS VIEWPORT LIFECYCLE ===
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      // Detect software WebGL cleanly via renderer info string
      const testCanvas = document.createElement('canvas');
      const testGl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
      if (!testGl) {
        setWebglError('WebGL is not available on this device/browser.');
        return;
      }
      const debugExt = testGl.getExtension('WEBGL_debug_renderer_info');
      const rendererStr = debugExt ? String(testGl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL)) : '';
      const isSoftwareGl = /SwiftShader|llvmpipe|Software|Basic Render|WARP/i.test(rendererStr);

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: isSoftwareGl ? 'low-power' : 'high-performance',
      });
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(container.clientWidth, container.clientHeight);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.shadowMap.enabled = !isSoftwareGl;
      if (!isSoftwareGl) {
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      }
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x070c0d);
      scene.fog = new THREE.FogExp2(0x070c0d, 0.088);

      // Realistic PBR environment reflections
      const pmrem = new THREE.PMREMGenerator(renderer);
      const envScene = new RoomEnvironment();
      const envRT = pmrem.fromScene(envScene, 0.04);
      scene.environment = envRT.texture;
      envScene.dispose();
      pmrem.dispose();

      const camera = new THREE.PerspectiveCamera(
        38,
        Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight),
        0.1,
        50
      );
      camera.position.set(...CAMERA_PRESETS.angle.pos);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.minDistance = 1.65;
      controls.maxDistance = 6.2;
      controls.maxPolarAngle = Math.PI * 0.495;
      controls.target.set(0, 0.72, 0);
      controls.update();

      // Immediately release preset camera glide when user drags or zooms
      controls.addEventListener('start', () => {
        cameraGoalRef.current.active = false;
      });

      // Studio 3-point lighting (identical intensities on GPU & software GL)
      const hemi = new THREE.HemisphereLight(0xd7f4eb, 0x0e181b, 1.05);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.35);
      keyLight.position.set(3.4, 5.2, 3.6);
      if (!isSoftwareGl) {
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(2048, 2048);
        keyLight.shadow.camera.near = 0.5;
        keyLight.shadow.camera.far = 14;
        keyLight.shadow.camera.left = -2.4;
        keyLight.shadow.camera.right = 2.4;
        keyLight.shadow.camera.top = 2.8;
        keyLight.shadow.camera.bottom = -1.6;
        keyLight.shadow.bias = -0.0005;
        keyLight.shadow.normalBias = 0.025;
      }
      scene.add(keyLight);

      const fillLight = new THREE.DirectionalLight(0x9bd7ff, 0.75);
      fillLight.position.set(-3.2, 2.4, 1.6);
      scene.add(fillLight);

      const rimLight = new THREE.DirectionalLight(0x10b981, 1.45);
      rimLight.position.set(-1.6, 2.8, -3.5);
      scene.add(rimLight);

      // Studio Floor Disc
      const floorTex = createStudioFloorTexture();
      const floorGeo = new THREE.CircleGeometry(7.5, 64);
      const floorMat = new THREE.MeshStandardMaterial({
        map: floorTex,
        roughness: 0.9,
        metalness: 0.08,
      });
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = 0;
      floor.receiveShadow = true;
      scene.add(floor);

      // Build Human Athlete Rig & Gym Equipment
      const rig = createHumanRig();
      scene.add(rig.root);

      const equipment = createGymEquipment(rig);
      scene.add(equipment.sceneGroup);

      // Dynamic movement direction arrows container
      const arrowsContainer = new THREE.Group();
      scene.add(arrowsContainer);
      let arrowCleanup: (() => void) | null = null;

      const rebuildArrows = (ex: Exercise3D) => {
        if (arrowCleanup) {
          arrowCleanup();
          arrowCleanup = null;
        }
        while (arrowsContainer.children.length > 0) {
          arrowsContainer.remove(arrowsContainer.children[0]);
        }
        equipment.configureFor(ex.equipment);
        const poseInfo = applyExercisePose(rig, equipment, ex.poseKey, 0);
        const built = buildArrowGroup(poseInfo.arrows);
        arrowsContainer.add(built.group);
        arrowCleanup = built.dispose;
      };
      rebuildArrowsRef.current = rebuildArrows;
      rebuildArrows(stateRef.current.exercise);

      // Handle responsive resizing
      const resizeObserver = new ResizeObserver(() => {
        if (!container || !renderer) return;
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      });
      resizeObserver.observe(container);

      // Handle software GL pacing safely via gl.fenceSync
      const gl = renderer.getContext();
      let disposed = false;
      let rafId = 0;
      let timeoutId = 0;
      let lastTime = performance.now();
      let lastBreath: BreathPhase = 'exhale';
      let lastStepSync = 0;

      const afterDraw = (cb: FrameRequestCallback) => {
        if (!isSoftwareGl) {
          rafId = requestAnimationFrame(cb);
          return;
        }
        const gl2 = gl as WebGL2RenderingContext;
        if (typeof gl2.fenceSync === 'function') {
          const sync = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl2.flush();
          let settled = false;
          const poll = () => {
            if (disposed || settled) return;
            const status = sync ? gl2.clientWaitSync(sync, 0, 0) : gl2.ALREADY_SIGNALED;
            if (status === gl2.ALREADY_SIGNALED || status === gl2.CONDITION_SATISFIED) {
              settled = true;
              if (sync) gl2.deleteSync(sync);
              rafId = requestAnimationFrame(cb);
            } else {
              timeoutId = window.setTimeout(poll, 16);
            }
          };
          timeoutId = window.setTimeout(() => {
            if (disposed || settled) return;
            settled = true;
            if (sync) gl2.deleteSync(sync);
            rafId = requestAnimationFrame(cb);
          }, 80);
          poll();
        } else {
          timeoutId = window.setTimeout(() => {
            if (!disposed) rafId = requestAnimationFrame(cb);
          }, 80);
        }
      };

      const renderFrame = (now: number) => {
        if (disposed || !renderer) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;

        const st = stateRef.current;
        const effectiveSpeed = st.playbackMode === 'slow' ? st.speed * 0.4 : st.speed;

        if (st.playbackMode === 'step') {
          phaseRef.current = st.stepPhase;
        } else if (st.playing) {
          phaseRef.current = (phaseRef.current + (dt * effectiveSpeed) / st.exercise.cycleDurationSec) % 1;
        }

        // Evaluate articulated 3D pose & equipment sync
        const poseInfo = applyExercisePose(rig, equipment, st.exercise.poseKey, phaseRef.current);

        // Smooth educational muscle highlight pulse
        const pulse = 0.5 + 0.5 * Math.sin(phaseRef.current * Math.PI * 2);
        rig.setMuscleHighlight(st.exercise.primaryMuscles, st.exercise.secondaryMuscles, st.muscleHighlight, pulse);

        // Show/hide curved movement arrows
        arrowsContainer.visible = st.showArrows;

        // Smoothly glide camera when user picks a view preset
        if (cameraGoalRef.current.active) {
          camera.position.lerp(cameraGoalRef.current.pos, Math.min(1, dt * 6));
          controls.target.lerp(cameraGoalRef.current.target, Math.min(1, dt * 6));
          if (camera.position.distanceTo(cameraGoalRef.current.pos) < 0.018) {
            cameraGoalRef.current.active = false;
          }
        }

        controls.autoRotate = st.autoRotate;
        controls.autoRotateSpeed = 1.65;
        controls.update();

        // Sync breathing label & scrubber sparingly so React never churns every frame
        if (poseInfo.breath !== lastBreath) {
          lastBreath = poseInfo.breath;
          setBreathPhase(poseInfo.breath);
        }
        if (st.playbackMode !== 'step' && now - lastStepSync > 120) {
          lastStepSync = now;
          setStepPhase(phaseRef.current);
        }

        renderer.render(scene, camera);
        afterDraw(renderFrame);
      };

      rafId = requestAnimationFrame(renderFrame);

      return () => {
        disposed = true;
        cancelAnimationFrame(rafId);
        window.clearTimeout(timeoutId);
        resizeObserver.disconnect();
        controls.dispose();
        if (arrowCleanup) arrowCleanup();
        floorGeo.dispose();
        floorMat.dispose();
        floorTex.dispose();
        rig.dispose();
        equipment.dispose();
        envRT.dispose();
        renderer?.dispose();
        rebuildArrowsRef.current = null;
      };
    } catch (err) {
      renderer?.dispose();
      setWebglError(err instanceof Error ? err.message : 'Unable to initialize 3D viewport.');
    }
  }, []);

  // === JARVIS VOICE / TEXT TRAINER CONTROLLER ===
  const executeTrainerCommand = async (rawCommand: string) => {
    const cmd = rawCommand.trim();
    if (!cmd) return;
    setCmdLoading(true);
    setCmdInput('');
    try {
      const res = await sendTrainerCommand({
        command: cmd,
        currentExerciseId: selectedExercise.id,
        exercises: EXERCISES_3D.map((e) => ({ id: e.id, name: e.name, category: e.category })),
      });
      setTrainerReply(res.reply);

      if (res.categoryFilter && ['featured', 'all', 'chest', 'back', 'shoulders', 'arms', 'legs', 'core'].includes(res.categoryFilter)) {
        setCategoryFilter(res.categoryFilter);
      }
      if (res.exerciseId && EXERCISES_3D.some((e) => e.id === res.exerciseId)) {
        setSelectedId(res.exerciseId);
      }
      if (res.cameraView && ['front', 'side', 'rear', 'angle'].includes(res.cameraView)) {
        setCameraView(res.cameraView as CameraPreset);
      }
      if (res.playbackState === 'pause') {
        setPlaying(false);
      } else if (res.playbackState === 'play') {
        setPlaying(true);
        if (playbackMode === 'step') setPlaybackMode('normal');
      } else if (res.playbackState === 'restart') {
        phaseRef.current = 0;
        setStepPhase(0);
        setPlaying(true);
      }
      if (res.speed && [0.5, 1, 1.5, 2].includes(res.speed)) {
        setSpeed(res.speed as SpeedValue);
      }
      if (res.slowMotion === 'on') {
        setPlaybackMode('slow');
      } else if (res.slowMotion === 'off') {
        setPlaybackMode('normal');
      }
      if (res.muscleHighlight === 'on') {
        setMuscleHighlight(true);
      } else if (res.muscleHighlight === 'off') {
        setMuscleHighlight(false);
      }
    } catch (err) {
      setTrainerReply(err instanceof Error ? err.message : 'Unable to process trainer command.');
    } finally {
      setCmdLoading(false);
    }
  };

  const toggleVoiceCommand = async () => {
    if (recording && recorderRef.current) {
      recorderRef.current.stop();
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onload = async () => {
          const base64 = String(reader.result || '').split(',')[1] || '';
          if (!base64) return;
          setCmdLoading(true);
          try {
            const transcript = await transcribeAudioClip(base64, blob.type || 'audio/webm');
            if (transcript) {
              await executeTrainerCommand(transcript);
            } else {
              setTrainerReply('No voice command detected. Please try again.');
            }
          } catch (e) {
            setTrainerReply(e instanceof Error ? e.message : 'Transcription failed.');
          } finally {
            setCmdLoading(false);
          }
        };
        reader.readAsDataURL(blob);
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      showToast('Listening for voice command...');
    } catch {
      showToast('Microphone permission denied or unavailable.');
    }
  };

  const handleAskJarvisAboutExercise = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = exQuestion.trim() || `Give me 3 concise form tips and a progression plan for ${selectedExercise.name}.`;
    setExQaLoading(true);
    try {
      const reply = await askJarvisChat({
        message: `Regarding the exercise "${selectedExercise.name}" (targets: ${selectedExercise.targetMuscleNames.join(', ')}; equipment: ${selectedExercise.equipmentLabel}): ${q}`,
        history: [],
        userContext: buildJarvisContext(),
        topic: 'exercise_form',
      });
      setExAnswer(reply);
    } catch (err) {
      setExAnswer(err instanceof Error ? err.message : 'JARVIS could not respond.');
    } finally {
      setExQaLoading(false);
    }
  };

  const completeCurrentSet = () => {
    const nextIdx = completedSets.findIndex((s) => !s.done);
    if (nextIdx === -1) return;
    const repsToSave = activeRepCount > 0 ? activeRepCount : completedSets[nextIdx].reps;
    setCompletedSets((prev) =>
      prev.map((s, i) => (i === nextIdx ? { reps: repsToSave, weightKg: activeWeightKg, done: true } : s))
    );
    setActiveRepCount(0);
    setRestRemaining(selectedExercise.restSeconds);
    setRestActive(true);
    showToast(`Set ${nextIdx + 1} completed — ${selectedExercise.restSeconds}s rest started.`);
  };

  const saveCompletedExerciseToHistory = async () => {
    const doneSets = completedSets.filter((s) => s.done);
    if (doneSets.length === 0) {
      showToast('Complete at least one set before saving.');
      return;
    }
    const totalVolume = doneSets.reduce((sum, s) => sum + s.reps * s.weightKg, 0);
    const avgReps = Math.round(doneSets.reduce((sum, s) => sum + s.reps, 0) / doneSets.length);
    const maxWeight = Math.max(...doneSets.map((s) => s.weightKg));
    await addWorkoutLog({
      date: todayDateStr(),
      title: `${selectedExercise.name} Session`,
      split: selectedExercise.category.charAt(0).toUpperCase() + selectedExercise.category.slice(1),
      location: selectedExercise.equipment === 'mat' || selectedExercise.equipment === 'dumbbells_mat' ? 'home' : 'gym',
      durationMin: Math.max(5, Math.round((doneSets.length * (selectedExercise.restSeconds + 40)) / 60)),
      intensity: 7,
      totalVolumeKg: totalVolume,
      exercisesSummary: [
        `${selectedExercise.name} (${doneSets.length}x${avgReps}${maxWeight > 0 ? ` @ ${maxWeight}kg` : ''})`,
      ],
      notes: 'Logged from 3D Motion Trainer (manual rep entry).',
    });
    setWorkoutSavedMsg(
      `Saved ${doneSets.length} sets (${Math.round(totalVolume)} kg total volume) to your Workout History.`
    );
  };

  const formatTimer = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;

  return (
    <div className="space-y-5">
      {/* JARVIS AI Personal Trainer Command Bar */}
      <div className="glass-panel rounded-2xl p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-2.5">
          <div className="flex-1 flex items-center gap-2 rounded-xl bg-black/55 border border-emerald-500/25 px-3 py-2">
            <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
            <input
              type="text"
              value={cmdInput}
              onChange={(e) => setCmdInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  void executeTrainerCommand(cmdInput);
                }
              }}
              placeholder='Ask JARVIS to control 3D trainer: "Show side view", "Slow down", "Demonstrate lateral raise"...'
              className="flex-1 bg-transparent text-xs sm:text-sm text-white outline-none placeholder:text-zinc-500"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => void toggleVoiceCommand()}
              className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border cursor-pointer whitespace-nowrap ${
                recording
                  ? 'bg-red-500/20 border-red-400 text-red-200'
                  : 'bg-black/45 border-emerald-500/25 text-zinc-200 hover:border-emerald-400'
              }`}
              title="Voice Command"
            >
              {recording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-emerald-400" />}
              {recording ? 'Stop' : 'Voice'}
            </button>
            <button
              type="button"
              disabled={cmdLoading || !cmdInput.trim()}
              onClick={() => void executeTrainerCommand(cmdInput)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 disabled:opacity-45 cursor-pointer whitespace-nowrap"
            >
              <Send className="w-3.5 h-3.5" />
              {cmdLoading ? 'Running...' : 'Command'}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {QUICK_COMMANDS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => void executeTrainerCommand(q)}
              className="px-2.5 py-1 rounded-lg text-[11px] bg-black/40 border border-emerald-500/15 text-zinc-300 hover:border-emerald-400/50 hover:text-emerald-200 cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>

        {trainerReply && (
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-3.5 py-2.5 text-xs text-emerald-100 leading-relaxed">
            <span className="font-semibold text-emerald-300 mr-1.5">JARVIS:</span>
            {trainerReply}
          </div>
        )}
      </div>

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {CATEGORY_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setCategoryFilter(tab.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer border transition-colors ${
              categoryFilter === tab.id
                ? 'bg-emerald-500 text-black border-emerald-400 font-semibold'
                : 'bg-black/40 text-zinc-300 border-emerald-500/15 hover:border-emerald-500/40'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Main 3D Viewport + Side Info Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* 3D Viewport Column */}
        <div className="xl:col-span-8 space-y-4">
          <div className="relative rounded-2xl overflow-hidden border border-emerald-500/25 bg-[#070c0d] aspect-[16/10] sm:aspect-[16/10] min-h-[380px] sm:min-h-[480px]">
            {webglError ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center space-y-3">
                <Dumbbell className="w-10 h-10 text-emerald-400" />
                <p className="font-display text-lg font-semibold text-white">3D Viewport Unavailable</p>
                <p className="text-xs text-zinc-400 max-w-md">{webglError}</p>
                <p className="text-xs text-zinc-500 max-w-md">
                  All exercise instructions, breathing cues, muscle targets, and workout logging remain available in the panel.
                </p>
              </div>
            ) : (
              <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
            )}

            {/* Minimal Top-Left Corner Readout (NO backdrop-filter over WebGL!) */}
            <div
              className="pointer-events-none absolute top-3 left-3 rounded-xl px-3.5 py-2 border border-emerald-500/25"
              style={{ backgroundColor: 'rgba(7, 12, 13, 0.88)' }}
            >
              <p className="font-display text-sm sm:text-base font-semibold text-white leading-tight">
                {selectedExercise.name}
              </p>
              <p className="text-[11px] text-emerald-300 mt-0.5 tabular-nums flex items-center gap-1.5">
                <Wind className="w-3 h-3" />
                {breathPhase === 'exhale' ? 'EXHALE · Drive / Contract' : 'INHALE · Lower / Control'}
              </p>
            </div>

            {/* Minimal Top-Right Camera Angle Pill */}
            <div
              className="pointer-events-none absolute top-3 right-3 rounded-lg px-2.5 py-1.5 border border-emerald-500/20 text-[10px] font-mono uppercase tracking-wider text-zinc-300"
              style={{ backgroundColor: 'rgba(7, 12, 13, 0.85)' }}
            >
              {cameraView} · {playbackMode === 'slow' ? `${(speed * 0.4).toFixed(1)}x` : `${speed}x`}
            </div>

            {/* Collapsible Bottom Control Dock (NO backdrop-filter over WebGL!) */}
            <div className="absolute bottom-3 left-3 right-3 flex flex-col items-center pointer-events-none">
              <div
                className="pointer-events-auto w-full max-w-3xl rounded-2xl border border-emerald-500/25 overflow-hidden"
                style={{ backgroundColor: 'rgba(7, 12, 13, 0.92)' }}
              >
                {/* Header bar of dock */}
                <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-emerald-500/15">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        setPlaybackMode((m) => (m === 'step' ? 'normal' : m));
                        setPlaying((p) => !p);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 cursor-pointer"
                    >
                      {playing && playbackMode !== 'step' ? (
                        <Pause className="w-3.5 h-3.5" />
                      ) : (
                        <Play className="w-3.5 h-3.5" />
                      )}
                      {playing && playbackMode !== 'step' ? 'Pause' : 'Play'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        phaseRef.current = 0;
                        setStepPhase(0);
                        setPlaying(true);
                        if (playbackMode === 'step') setPlaybackMode('normal');
                      }}
                      className="p-1.5 rounded-lg border border-zinc-700 text-zinc-200 hover:border-emerald-400 cursor-pointer"
                      title="Restart Animation"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPlaybackMode((m) => (m === 'slow' ? 'normal' : 'slow'))}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border cursor-pointer ${
                        playbackMode === 'slow'
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                          : 'border-zinc-700 text-zinc-300 hover:border-emerald-500/40'
                      }`}
                    >
                      <Turtle className="w-3.5 h-3.5" />
                      Slow-Mo
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPlaying(false);
                        setPlaybackMode((m) => (m === 'step' ? 'normal' : 'step'));
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border cursor-pointer ${
                        playbackMode === 'step'
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                          : 'border-zinc-700 text-zinc-300 hover:border-emerald-500/40'
                      }`}
                    >
                      <StepForward className="w-3.5 h-3.5" />
                      Step
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDockExpanded((v) => !v)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] text-zinc-400 hover:text-white cursor-pointer"
                  >
                    {dockExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
                    <span className="hidden sm:inline">{dockExpanded ? 'Hide' : 'Controls'}</span>
                  </button>
                </div>

                {dockExpanded && (
                  <div className="px-3 py-2.5 space-y-2.5">
                    {/* Step-by-step scrubber */}
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono text-zinc-400 uppercase w-12 shrink-0">
                        {Math.round(stepPhase * 100)}%
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={1}
                        step={0.01}
                        value={stepPhase}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setPlaybackMode('step');
                          setPlaying(false);
                          setStepPhase(v);
                          phaseRef.current = v;
                        }}
                        className="flex-1 accent-emerald-400 cursor-pointer"
                        aria-label="Step-by-step exercise phase scrubber"
                      />
                      <div className="hidden sm:flex gap-1">
                        {[
                          { label: 'Start', v: 0 },
                          { label: 'Mid', v: 0.25 },
                          { label: 'Peak', v: 0.5 },
                          { label: 'Return', v: 0.78 },
                        ].map((pt) => (
                          <button
                            key={pt.label}
                            type="button"
                            onClick={() => {
                              setPlaybackMode('step');
                              setPlaying(false);
                              setStepPhase(pt.v);
                              phaseRef.current = pt.v;
                            }}
                            className="px-2 py-0.5 rounded bg-black/60 border border-zinc-700 text-[10px] text-zinc-300 hover:border-emerald-400 cursor-pointer"
                          >
                            {pt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Speed + Camera + Overlays Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {/* Speed Buttons */}
                      <div className="flex items-center gap-1">
                        {([0.5, 1, 1.5, 2] as SpeedValue[]).map((sp) => (
                          <button
                            key={sp}
                            type="button"
                            onClick={() => setSpeed(sp)}
                            className={`px-2 py-1 rounded text-[11px] font-mono cursor-pointer border ${
                              speed === sp
                                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                                : 'border-zinc-700/80 text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            {sp}x
                          </button>
                        ))}
                      </div>

                      {/* Camera Presets */}
                      <div className="flex items-center gap-1">
                        {(['front', 'side', 'rear', 'angle'] as CameraPreset[]).map((cam) => (
                          <button
                            key={cam}
                            type="button"
                            onClick={() => setCameraView(cam)}
                            className={`px-2.5 py-1 rounded text-[11px] capitalize cursor-pointer border ${
                              cameraView === cam
                                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                                : 'border-zinc-700/80 text-zinc-400 hover:text-zinc-200'
                            }`}
                          >
                            {cam}
                          </button>
                        ))}
                      </div>

                      {/* Toggles */}
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setAutoRotate((v) => !v)}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] border cursor-pointer ${
                            autoRotate
                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                              : 'border-zinc-700/80 text-zinc-400'
                          }`}
                          title="Auto-rotate 3D model"
                        >
                          <Compass className="w-3 h-3" />
                          Rotate
                        </button>
                        <button
                          type="button"
                          onClick={() => setMuscleHighlight((v) => !v)}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] border cursor-pointer ${
                            muscleHighlight
                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                              : 'border-zinc-700/80 text-zinc-400'
                          }`}
                          title="Toggle muscle highlight"
                        >
                          <Eye className="w-3 h-3" />
                          Muscles
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowArrows((v) => !v)}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] border cursor-pointer ${
                            showArrows
                              ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                              : 'border-zinc-700/80 text-zinc-400'
                          }`}
                          title="Toggle movement arrows"
                        >
                          <MoveRight className="w-3 h-3" />
                          Arrows
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Interactive Exercise Library Grid */}
          <div className="glass-panel rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h3 className="font-display text-sm font-semibold text-white">
                Exercise Library ({visibleExercises.length})
              </h3>
              <p className="text-[11px] text-zinc-400">
                Procedural articulated 3D rig · drag to orbit · scroll to zoom
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {visibleExercises.map((ex) => {
                const active = ex.id === selectedExercise.id;
                return (
                  <button
                    key={ex.id}
                    type="button"
                    onClick={() => setSelectedId(ex.id)}
                    className={`text-left rounded-xl p-3 border transition-colors cursor-pointer ${
                      active
                        ? 'bg-emerald-500/15 border-emerald-400/70'
                        : 'bg-black/40 border-emerald-500/12 hover:border-emerald-500/40'
                    }`}
                  >
                    <p className="text-xs font-semibold text-white leading-snug">{ex.name}</p>
                    <p className="text-[11px] text-zinc-400 mt-0.5 capitalize">
                      {ex.category} · {ex.difficulty} · {ex.recommendedSets}×{ex.recommendedReps}
                    </p>
                    <p className="text-[10px] text-emerald-300/90 mt-1 truncate">
                      {ex.targetMuscleNames.join(', ')}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Info + Interactive Workout Column */}
        <div className="xl:col-span-4 space-y-4">
          {/* Exercise Information & Muscle Targeting Card */}
          <div className="glass-panel rounded-2xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-wider text-emerald-400">
                  {selectedExercise.category} · {selectedExercise.difficulty}
                </p>
                <h2 className="font-display text-xl font-bold text-white leading-tight mt-0.5">
                  {selectedExercise.name}
                </h2>
                <p className="text-xs text-zinc-400 mt-1">{selectedExercise.equipmentLabel}</p>
              </div>
              {personalRecord && (
                <div className="text-right shrink-0">
                  <p className="text-[10px] font-mono text-emerald-300 inline-flex items-center gap-1">
                    <Trophy className="w-3 h-3" /> PR
                  </p>
                  <p className="text-sm font-mono font-semibold text-white tabular-nums">
                    {personalRecord.weightKg} kg
                  </p>
                  <p className="text-[10px] text-zinc-500">{personalRecord.date}</p>
                </div>
              )}
            </div>

            {/* Recommended Prescription */}
            <div className="grid grid-cols-3 gap-2 pt-1">
              <div className="rounded-xl bg-black/45 border border-emerald-500/15 p-2.5 text-center">
                <p className="text-[10px] text-zinc-500 uppercase">Sets</p>
                <p className="font-mono text-sm font-semibold text-white tabular-nums">
                  {selectedExercise.recommendedSets}
                </p>
              </div>
              <div className="rounded-xl bg-black/45 border border-emerald-500/15 p-2.5 text-center">
                <p className="text-[10px] text-zinc-500 uppercase">Reps</p>
                <p className="font-mono text-sm font-semibold text-white tabular-nums">
                  {selectedExercise.recommendedReps}
                </p>
              </div>
              <div className="rounded-xl bg-black/45 border border-emerald-500/15 p-2.5 text-center">
                <p className="text-[10px] text-zinc-500 uppercase">Rest</p>
                <p className="font-mono text-sm font-semibold text-white tabular-nums">
                  {selectedExercise.restSeconds}s
                </p>
              </div>
            </div>

            {/* Muscle Highlight Legend */}
            <div className="space-y-2 pt-1 border-t border-emerald-500/10">
              <div className="space-y-1">
                <p className="text-[11px] font-semibold text-emerald-300">Primary Target Muscles</p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedExercise.primaryMuscles.map((m) => (
                    <span
                      key={m}
                      className="text-[11px] text-emerald-100 bg-emerald-500/20 border border-emerald-400/40 rounded-md px-2 py-0.5"
                    >
                      {MUSCLE_LABELS[m]}
                    </span>
                  ))}
                </div>
              </div>
              {selectedExercise.secondaryMuscles.length > 0 && (
                <div className="space-y-1">
                  <p className="text-[11px] font-semibold text-teal-300">Secondary Muscles</p>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedExercise.secondaryMuscles.map((m) => (
                      <span
                        key={m}
                        className="text-[11px] text-teal-100 bg-teal-500/15 border border-teal-400/30 rounded-md px-2 py-0.5"
                      >
                        {MUSCLE_LABELS[m]}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <p className="text-[10px] text-zinc-500 italic leading-snug">
                Educational muscle-targeting illustration only — highlights indicate approximate target areas, not measured muscle activation.
              </p>
            </div>

            {/* Switch between Form Guide and Interactive Workout Mode */}
            <div className="flex items-center p-0.5 rounded-xl bg-black/50 border border-emerald-500/20">
              <button
                type="button"
                onClick={() => setWorkoutMode(false)}
                className={`flex-1 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  !workoutMode ? 'bg-emerald-500 text-black font-semibold' : 'text-zinc-400'
                }`}
              >
                Form & Guide
              </button>
              <button
                type="button"
                onClick={() => setWorkoutMode(true)}
                className={`flex-1 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  workoutMode ? 'bg-emerald-500 text-black font-semibold' : 'text-zinc-400'
                }`}
              >
                Workout Mode
              </button>
            </div>

            {!workoutMode ? (
              <div className="space-y-3 text-xs">
                <div>
                  <p className="font-semibold text-white mb-1">Starting Position</p>
                  <p className="text-zinc-300 leading-relaxed">{selectedExercise.startingPosition}</p>
                </div>

                <div>
                  <p className="font-semibold text-white mb-1">Correct Technique</p>
                  <ol className="space-y-1 text-zinc-300 list-decimal list-inside leading-relaxed">
                    {selectedExercise.technique.map((step, idx) => (
                      <li key={idx}>{step}</li>
                    ))}
                  </ol>
                </div>

                <div className="rounded-xl bg-black/40 border border-emerald-500/15 p-3 space-y-1">
                  <p className="font-semibold text-emerald-300 flex items-center gap-1.5">
                    <Wind className="w-3.5 h-3.5" /> Breathing Technique
                  </p>
                  <p className="text-zinc-300">
                    <span className="text-zinc-400 font-medium">Inhale:</span> {selectedExercise.breathingInhale}
                  </p>
                  <p className="text-zinc-300">
                    <span className="text-zinc-400 font-medium">Exhale:</span> {selectedExercise.breathingExhale}
                  </p>
                </div>

                <div>
                  <p className="font-semibold text-amber-300 flex items-center gap-1.5 mb-1">
                    <AlertTriangle className="w-3.5 h-3.5" /> Common Mistakes
                  </p>
                  <ul className="space-y-1 text-zinc-400 list-disc list-inside">
                    {selectedExercise.commonMistakes.map((m, idx) => (
                      <li key={idx}>{m}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <p className="font-semibold text-emerald-300 flex items-center gap-1.5 mb-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> Safety Tips
                  </p>
                  <ul className="space-y-1 text-zinc-400 list-disc list-inside">
                    {selectedExercise.safetyTips.map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>

                {/* Ask JARVIS About This Exercise */}
                <div className="pt-2 border-t border-emerald-500/10 space-y-2">
                  <button
                    type="button"
                    onClick={() => setExQaOpen((v) => !v)}
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-xs font-semibold hover:bg-emerald-500/25 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    Ask JARVIS About This Exercise
                  </button>

                  {exQaOpen && (
                    <form onSubmit={handleAskJarvisAboutExercise} className="space-y-2">
                      <input
                        type="text"
                        value={exQuestion}
                        onChange={(e) => setExQuestion(e.target.value)}
                        placeholder="e.g. How do I protect my shoulders here?"
                        className="w-full rounded-lg bg-black/55 border border-emerald-500/20 px-3 py-2 text-xs text-white outline-none focus:border-emerald-400"
                      />
                      <button
                        type="submit"
                        disabled={exQaLoading}
                        className="w-full py-2 rounded-lg bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
                      >
                        {exQaLoading ? 'Asking JARVIS...' : 'Get Coaching Answer'}
                      </button>
                      {exAnswer && (
                        <div className="rounded-xl bg-black/55 border border-emerald-500/20 p-3 text-xs text-zinc-200 leading-relaxed whitespace-pre-wrap">
                          {exAnswer}
                        </div>
                      )}
                    </form>
                  )}
                </div>
              </div>
            ) : (
              /* Interactive Workout Mode */
              <div className="space-y-3 text-xs">
                <p className="text-[11px] text-zinc-400 leading-snug">
                  Manual rep counter — log each rep as you train. This does not use automatic camera or sensor rep counting.
                </p>

                {/* Manual Rep Counter & Weight */}
                <div className="rounded-xl bg-black/50 border border-emerald-500/20 p-3.5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-zinc-400 font-medium">Current Rep Count</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveRepCount((c) => Math.max(0, c - 1))}
                        className="p-1.5 rounded-lg border border-zinc-700 text-zinc-200 hover:border-emerald-400 cursor-pointer"
                        aria-label="Decrease reps"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-mono text-2xl font-bold text-white tabular-nums w-10 text-center">
                        {activeRepCount}
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveRepCount((c) => c + 1)}
                        className="p-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
                        aria-label="Increase reps"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-zinc-400 font-medium">Load (kg)</span>
                    <input
                      type="number"
                      min={0}
                      step={0.5}
                      value={activeWeightKg}
                      onChange={(e) => setActiveWeightKg(Math.max(0, Number(e.target.value) || 0))}
                      className="w-24 rounded-lg bg-black/60 border border-emerald-500/25 px-2.5 py-1.5 text-right font-mono text-sm text-white tabular-nums outline-none"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={completeCurrentSet}
                    disabled={completedSets.every((s) => s.done)}
                    className="w-full py-2 rounded-xl bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 disabled:opacity-40 cursor-pointer"
                  >
                    Complete Next Set & Start Rest
                  </button>
                </div>

                {/* Live Rest Timer */}
                {restRemaining > 0 && (
                  <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/35 px-3.5 py-2.5 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-emerald-200 font-medium">
                      <Timer className="w-4 h-4" /> Rest Timer
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-lg font-bold text-white tabular-nums">
                        {formatTimer(restRemaining)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setRestActive(false);
                          setRestRemaining(0);
                        }}
                        className="text-[11px] text-zinc-300 hover:text-white underline cursor-pointer"
                      >
                        Skip
                      </button>
                    </div>
                  </div>
                )}

                {/* Sets Checklist */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">
                      Progress: {completedSets.filter((s) => s.done).length} / {setCount} sets
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSetCount((n) => n + 1);
                        const defaultReps = parseInt(selectedExercise.recommendedReps, 10) || 10;
                        setCompletedSets((prev) => [...prev, { reps: defaultReps, weightKg: activeWeightKg, done: false }]);
                      }}
                      className="text-[11px] text-emerald-400 hover:text-emerald-300 cursor-pointer"
                    >
                      + Add set
                    </button>
                  </div>

                  {completedSets.map((s, idx) => (
                    <div
                      key={idx}
                      className={`flex items-center justify-between px-3 py-2 rounded-lg border ${
                        s.done
                          ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-100'
                          : 'bg-black/40 border-zinc-800 text-zinc-400'
                      }`}
                    >
                      <span className="font-medium inline-flex items-center gap-1.5">
                        <CheckCircle2 className={`w-3.5 h-3.5 ${s.done ? 'text-emerald-400' : 'text-zinc-600'}`} />
                        Set {idx + 1}
                      </span>
                      <span className="font-mono tabular-nums">
                        {s.reps} reps {s.weightKg > 0 ? `@ ${s.weightKg} kg` : '(bodyweight)'}
                      </span>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => void saveCompletedExerciseToHistory()}
                  className="w-full py-2.5 rounded-xl bg-black/60 border border-emerald-400/60 text-emerald-200 text-xs font-semibold hover:bg-emerald-500/20 cursor-pointer"
                >
                  Save Completed Workout to History
                </button>

                {workoutSavedMsg && (
                  <p className="text-[11px] text-emerald-300 leading-snug">{workoutSavedMsg}</p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
