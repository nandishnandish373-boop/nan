import * as THREE from 'three';
import type { PoseKey } from '../data/exercises3d';
import type { HumanRig } from './humanRig';
import type { GymEquipment } from './equipment';

export type BreathPhase = 'inhale' | 'exhale' | 'hold';

export interface MovementArrowSpec {
  start: THREE.Vector3;
  mid: THREE.Vector3;
  end: THREE.Vector3;
  color: number;
}

export interface PoseResult {
  breath: BreathPhase;
  breathAmount01: number; // 0 = exhaled, 1 = inhaled
  arrows: MovementArrowSpec[];
  barbellFollowHands?: boolean;
  barbellOffset?: THREE.Vector3;
}

// Smooth sinusoidal cycle 0 -> 1 -> 0 over phase01 in [0, 1)
const wave = (p: number) => 0.5 - 0.5 * Math.cos(p * Math.PI * 2);
// Smooth lerp helper
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

// Reusable vector objects to avoid per-frame allocations
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _v4 = new THREE.Vector3();
const _v5 = new THREE.Vector3();
const _v6 = new THREE.Vector3();
const _barOffset = new THREE.Vector3();
const _posL = new THREE.Vector3();
const _posR = new THREE.Vector3();

function arrow(
  x1: number, y1: number, z1: number,
  xm: number, ym: number, zm: number,
  x2: number, y2: number, z2: number,
  color = 0x34d399
): MovementArrowSpec {
  return {
    start: new THREE.Vector3(x1, y1, z1),
    mid: new THREE.Vector3(xm, ym, zm),
    end: new THREE.Vector3(x2, y2, z2),
    color,
  };
}

// Pre-built static arrow sets per exercise for zero per-frame allocations
const ARROW_SETS: Partial<Record<PoseKey, MovementArrowSpec[]>> = {
  dumbbell_floor_press: [
    arrow(0.32, 0.34, -0.18, 0.28, 0.56, -0.18, 0.16, 0.72, -0.18),
    arrow(-0.32, 0.34, -0.18, -0.28, 0.56, -0.18, -0.16, 0.72, -0.18),
  ],
  bent_over_row: [
    arrow(0.24, 0.62, 0.38, 0.28, 0.8, 0.28, 0.28, 0.98, 0.15),
    arrow(-0.24, 0.62, 0.38, -0.28, 0.8, 0.28, -0.28, 0.98, 0.15),
  ],
  dumbbell_chest_fly: [
    arrow(0.62, 0.26, -0.18, 0.48, 0.56, -0.18, 0.16, 0.72, -0.18),
    arrow(-0.62, 0.26, -0.18, -0.48, 0.56, -0.18, -0.16, 0.72, -0.18),
  ],
  lying_triceps_ext: [
    arrow(0.22, 0.36, -0.48, 0.22, 0.66, -0.42, 0.22, 0.76, -0.18),
    arrow(-0.22, 0.36, -0.48, -0.22, 0.66, -0.42, -0.22, 0.76, -0.18),
  ],
  lateral_raise: [
    arrow(0.34, 0.92, 0.04, 0.62, 1.15, 0.08, 0.76, 1.44, 0.12),
    arrow(-0.34, 0.92, 0.04, -0.62, 1.15, 0.08, -0.76, 1.44, 0.12),
  ],
  biceps_curl: [
    arrow(0.26, 0.88, 0.06, 0.26, 1.14, 0.34, 0.24, 1.38, 0.18),
    arrow(-0.26, 0.88, 0.06, -0.26, 1.14, 0.34, -0.24, 1.38, 0.18),
  ],
  bench_press: [
    arrow(0.32, 0.74, -0.22, 0.32, 0.95, -0.22, 0.32, 1.16, -0.22),
    arrow(-0.32, 0.74, -0.22, -0.32, 0.95, -0.22, -0.32, 1.16, -0.22),
  ],
  incline_db_press: [
    arrow(0.3, 0.92, -0.05, 0.26, 1.18, -0.06, 0.16, 1.38, -0.06),
    arrow(-0.3, 0.92, -0.05, -0.26, 1.18, -0.06, -0.16, 1.38, -0.06),
  ],
  push_ups: [
    arrow(0.0, 0.26, 0.42, 0.0, 0.46, 0.42, 0.0, 0.66, 0.42),
  ],
  cable_fly: [
    arrow(0.7, 1.32, 0.08, 0.5, 1.28, 0.38, 0.14, 1.24, 0.52),
    arrow(-0.7, 1.32, 0.08, -0.5, 1.28, 0.38, -0.14, 1.24, 0.52),
  ],
  pull_ups: [
    arrow(0.0, 1.56, 0.22, 0.0, 1.82, 0.22, 0.0, 2.08, 0.22),
  ],
  lat_pulldown: [
    arrow(0.42, 1.98, 0.05, 0.4, 1.66, 0.08, 0.36, 1.32, 0.12),
    arrow(-0.42, 1.98, 0.05, -0.4, 1.66, 0.08, -0.36, 1.32, 0.12),
  ],
  seated_cable_row: [
    arrow(0.18, 0.9, 0.65, 0.18, 0.9, 0.4, 0.18, 0.9, 0.16),
    arrow(-0.18, 0.9, 0.65, -0.18, 0.9, 0.4, -0.18, 0.9, 0.16),
  ],
  one_arm_row: [
    arrow(0.28, 0.48, 0.24, 0.3, 0.72, 0.12, 0.3, 0.92, -0.02),
  ],
  shoulder_press: [
    arrow(0.32, 1.48, 0.06, 0.28, 1.72, 0.05, 0.18, 1.94, 0.02),
    arrow(-0.32, 1.48, 0.06, -0.28, 1.72, 0.05, -0.18, 1.94, 0.02),
  ],
  front_raise: [
    arrow(0.22, 0.9, 0.16, 0.22, 1.18, 0.42, 0.22, 1.42, 0.56),
    arrow(-0.22, 0.9, 0.16, -0.22, 1.18, 0.42, -0.22, 1.42, 0.56),
  ],
  rear_delt_fly: [
    arrow(0.22, 0.64, 0.4, 0.52, 0.88, 0.34, 0.72, 1.16, 0.24),
    arrow(-0.22, 0.64, 0.4, -0.52, 0.88, 0.34, -0.72, 1.16, 0.24),
  ],
  hammer_curl: [
    arrow(0.26, 0.88, 0.08, 0.26, 1.14, 0.32, 0.24, 1.38, 0.18),
    arrow(-0.26, 0.88, 0.08, -0.26, 1.14, 0.32, -0.24, 1.38, 0.18),
  ],
  triceps_pushdown: [
    arrow(0.18, 1.32, 0.28, 0.2, 1.12, 0.24, 0.22, 0.9, 0.14),
    arrow(-0.18, 1.32, 0.28, -0.2, 1.12, 0.24, -0.22, 0.9, 0.14),
  ],
  overhead_triceps: [
    arrow(0.18, 1.56, -0.18, 0.18, 1.82, -0.12, 0.18, 2.0, -0.02),
    arrow(-0.18, 1.56, -0.18, -0.18, 1.82, -0.12, -0.18, 2.0, -0.02),
  ],
  squats: [
    arrow(0.0, 0.66, -0.35, 0.0, 0.88, -0.28, 0.0, 1.12, -0.18),
  ],
  lunges: [
    arrow(0.0, 0.68, 0.22, 0.0, 0.88, 0.12, 0.0, 1.05, 0.0),
  ],
  leg_press: [
    arrow(0.0, 0.86, 0.18, 0.0, 1.05, 0.36, 0.0, 1.24, 0.54),
  ],
  romanian_deadlift: [
    arrow(0.0, 0.52, 0.32, 0.0, 0.78, 0.26, 0.0, 1.02, 0.12),
  ],
  calf_raises: [
    arrow(0.28, 0.14, 0.05, 0.3, 0.26, 0.05, 0.28, 0.38, 0.05),
    arrow(-0.28, 0.14, 0.05, -0.3, 0.26, 0.05, -0.28, 0.38, 0.05),
  ],
  plank: [
    arrow(0.0, 0.64, 0.0, 0.0, 0.68, 0.0, 0.0, 0.64, 0.0, 0x2dd4bf),
  ],
  crunches: [
    arrow(0.0, 0.26, -0.32, 0.0, 0.44, -0.18, 0.0, 0.54, -0.02),
  ],
  leg_raises: [
    arrow(0.0, 0.16, 0.86, 0.0, 0.56, 0.68, 0.0, 0.92, 0.16),
  ],
  russian_twists: [
    arrow(-0.34, 0.66, 0.38, 0.0, 0.68, 0.46, 0.34, 0.66, 0.38),
  ],
};

function setSupineMatBase(rig: HumanRig) {
  rig.pelvis.position.set(0, 0.135, 0.18);
  rig.pelvis.rotation.set(-Math.PI / 2, 0, 0);
  // Bent knees with feet flat on mat
  rig.hipL.rotation.set(-0.98, 0.1, 0.08);
  rig.hipR.rotation.set(-0.98, -0.1, -0.08);
  rig.kneeL.rotation.set(2.14, 0, 0);
  rig.kneeR.rotation.set(2.14, 0, 0);
  rig.ankleL.rotation.set(-1.12, 0, 0);
  rig.ankleR.rotation.set(-1.12, 0, 0);
  rig.head.rotation.set(0.08, 0, 0);
}

function setSupineBenchBase(rig: HumanRig) {
  rig.pelvis.position.set(0, 0.555, 0.18);
  rig.pelvis.rotation.set(-Math.PI / 2, 0, 0);
  rig.spineLower.rotation.set(-0.04, 0, 0);
  rig.hipL.rotation.set(0.12, 0.16, 0.12);
  rig.hipR.rotation.set(0.12, -0.16, -0.12);
  rig.kneeL.rotation.set(1.48, 0, 0);
  rig.kneeR.rotation.set(1.48, 0, 0);
  rig.ankleL.rotation.set(-0.02, 0, 0);
  rig.ankleR.rotation.set(-0.02, 0, 0);
}

function setHingeBase(rig: HumanRig, torsoLean = 0.85, hipDrop = 0.05) {
  rig.pelvis.position.set(0, 0.92 - hipDrop, -0.06);
  rig.pelvis.rotation.set(torsoLean, 0, 0);
  rig.spineLower.rotation.set(0.06, 0, 0);
  rig.spineUpper.rotation.set(0.05, 0, 0);
  rig.neck.rotation.set(-torsoLean * 0.55, 0, 0);
  rig.hipL.rotation.set(-torsoLean - 0.25, 0, 0.05);
  rig.hipR.rotation.set(-torsoLean - 0.25, 0, -0.05);
  rig.kneeL.rotation.set(0.45, 0, 0);
  rig.kneeR.rotation.set(0.45, 0, 0);
  rig.ankleL.rotation.set(-0.2, 0, 0);
  rig.ankleR.rotation.set(-0.2, 0, 0);
}

export function applyExercisePose(
  rig: HumanRig,
  equipment: GymEquipment,
  poseKey: PoseKey,
  phase01: number
): PoseResult {
  rig.resetPose();
  const w = wave(phase01);
  // Concentric (exertion) typically happens on first half of wave rising 0 -> 1
  const concentric = phase01 < 0.5;
  let breath: BreathPhase = concentric ? 'exhale' : 'inhale';
  let breathAmount01 = concentric ? 1 - phase01 * 2 : (phase01 - 0.5) * 2;
  let barbellFollowHands = false;

  switch (poseKey) {
    // 1. DUMBBELL FLOOR PRESS (Featured)
    case 'dumbbell_floor_press': {
      setSupineMatBase(rig);
      // w=0 bottom (elbows near floor), w=1 top (pressed straight up)
      rig.shoulderL.rotation.set(lerp(-1.45, -1.52, w), 0.12, lerp(0.85, 0.12, w));
      rig.shoulderR.rotation.set(lerp(-1.45, -1.52, w), -0.12, lerp(-0.85, -0.12, w));
      rig.elbowL.rotation.set(lerp(-1.55, -0.08, w), 0, 0);
      rig.elbowR.rotation.set(lerp(-1.55, -0.08, w), 0, 0);
      rig.handL.rotation.set(0, 0, lerp(-0.25, 0, w));
      rig.handR.rotation.set(0, 0, lerp(0.25, 0, w));
      break;
    }

    // 2. BENT-OVER DUMBBELL ROW (Featured)
    case 'bent_over_row': {
      setHingeBase(rig, 0.88, 0.04);
      // Arms hang vertically downward from tilted torso (counter-rotate by -0.88)
      // w=0 stretched down, w=1 rowed up to hips
      rig.shoulderL.rotation.set(lerp(-0.92, 0.12, w), 0, 0.12);
      rig.shoulderR.rotation.set(lerp(-0.92, 0.12, w), 0, -0.12);
      rig.elbowL.rotation.set(lerp(-0.1, -1.65, w), 0, 0);
      rig.elbowR.rotation.set(lerp(-0.1, -1.65, w), 0, 0);
      rig.handL.rotation.set(0, 1.57, 0);
      rig.handR.rotation.set(0, -1.57, 0);
      break;
    }

    // 3. DUMBBELL CHEST FLY (Featured)
    case 'dumbbell_chest_fly': {
      setSupineMatBase(rig);
      // w=0 arms wide open, w=1 arms hugged straight above sternum
      rig.shoulderL.rotation.set(lerp(-0.08, -1.48, w), 0, lerp(1.38, 0.18, w));
      rig.shoulderR.rotation.set(lerp(-0.08, -1.48, w), 0, lerp(-1.38, -0.18, w));
      rig.elbowL.rotation.set(-0.32, 0, 0);
      rig.elbowR.rotation.set(-0.32, 0, 0);
      rig.handL.rotation.set(0, 1.57, 0);
      rig.handR.rotation.set(0, -1.57, 0);
      break;
    }

    // 4. LYING DUMBBELL TRICEPS EXTENSION (Featured)
    case 'lying_triceps_ext': {
      setSupineMatBase(rig);
      // Upper arms frozen vertical (-1.58 rad pointing straight up to ceiling)
      rig.shoulderL.rotation.set(-1.62, 0, 0.08);
      rig.shoulderR.rotation.set(-1.62, 0, -0.08);
      // w=0 bent near temples, w=1 straight locked up
      rig.elbowL.rotation.set(lerp(-1.92, -0.08, w), 0, 0);
      rig.elbowR.rotation.set(lerp(-1.92, -0.08, w), 0, 0);
      rig.handL.rotation.set(0, 1.57, 0);
      rig.handR.rotation.set(0, -1.57, 0);
      break;
    }

    // 5. DUMBBELL LATERAL RAISE (Featured)
    case 'lateral_raise': {
      rig.pelvis.position.set(0, 0.96, 0);
      rig.hipL.rotation.set(0, 0, 0.05);
      rig.hipR.rotation.set(0, 0, -0.05);
      // Slight scapular plane forward tilt
      rig.shoulderL.rotation.set(-0.18, 0, lerp(0.14, 1.52, w));
      rig.shoulderR.rotation.set(-0.18, 0, lerp(-0.14, -1.52, w));
      rig.elbowL.rotation.set(-0.24, 0, 0);
      rig.elbowR.rotation.set(-0.24, 0, 0);
      rig.handL.rotation.set(0, 1.57, 0);
      rig.handR.rotation.set(0, -1.57, 0);
      break;
    }

    // 6. DUMBBELL BICEPS CURL (Featured)
    case 'biceps_curl': {
      rig.pelvis.position.set(0, 0.96, 0);
      rig.hipL.rotation.set(0, 0, 0.04);
      rig.hipR.rotation.set(0, 0, -0.04);
      rig.shoulderL.rotation.set(lerp(0.02, -0.1, w), 0, 0.14);
      rig.shoulderR.rotation.set(lerp(0.02, -0.1, w), 0, -0.14);
      rig.elbowL.rotation.set(lerp(-0.12, -2.18, w), 0, 0);
      rig.elbowR.rotation.set(lerp(-0.12, -2.18, w), 0, 0);
      break;
    }

    // CHEST
    case 'bench_press': {
      setSupineBenchBase(rig);
      rig.shoulderL.rotation.set(lerp(-1.25, -1.55, w), 0, lerp(0.95, 0.35, w));
      rig.shoulderR.rotation.set(lerp(-1.25, -1.55, w), 0, lerp(-0.95, -0.35, w));
      rig.elbowL.rotation.set(lerp(-1.52, -0.08, w), 0, 0);
      rig.elbowR.rotation.set(lerp(-1.52, -0.08, w), 0, 0);
      barbellFollowHands = true;
      _barOffset.set(0, 0.02, 0);
      break;
    }

    case 'incline_db_press': {
      rig.pelvis.position.set(0, 0.5, 0.08);
      rig.pelvis.rotation.set(-0.95, 0, 0);
      rig.spineUpper.rotation.set(0.05, 0, 0);
      rig.neck.rotation.set(0.32, 0, 0);
      rig.hipL.rotation.set(-0.55, 0.16, 0.12);
      rig.hipR.rotation.set(-0.55, -0.16, -0.12);
      rig.kneeL.rotation.set(1.45, 0, 0);
      rig.kneeR.rotation.set(1.45, 0, 0);
      rig.shoulderL.rotation.set(lerp(-1.65, -2.15, w), 0, lerp(0.88, 0.18, w));
      rig.shoulderR.rotation.set(lerp(-1.65, -2.15, w), 0, lerp(-0.88, -0.18, w));
      rig.elbowL.rotation.set(lerp(-1.55, -0.1, w), 0, 0);
      rig.elbowR.rotation.set(lerp(-1.55, -0.1, w), 0, 0);
      break;
    }

    case 'push_ups': {
      // Prone body facing downward, head pointing +Z, feet at -Z
      const bodyTilt = lerp(0.06, 0.34, w);
      rig.pelvis.position.set(0, lerp(0.28, 0.58, w), -0.1);
      rig.pelvis.rotation.set(Math.PI / 2 - bodyTilt, 0, 0);
      rig.neck.rotation.set(-0.55, 0, 0);
      rig.ankleL.rotation.set(-1.1, 0, 0);
      rig.ankleR.rotation.set(-1.1, 0, 0);
      // Arms push down toward floor
      rig.shoulderL.rotation.set(lerp(-0.95, -1.55 + bodyTilt, w), 0, lerp(0.75, 0.25, w));
      rig.shoulderR.rotation.set(lerp(-0.95, -1.55 + bodyTilt, w), 0, lerp(-0.75, -0.25, w));
      rig.elbowL.rotation.set(lerp(-1.45, -0.05, w), 0, 0);
      rig.elbowR.rotation.set(lerp(-1.45, -0.05, w), 0, 0);
      rig.handL.rotation.set(1.4, 0, 0);
      rig.handR.rotation.set(1.4, 0, 0);
      break;
    }

    case 'cable_fly': {
      rig.pelvis.position.set(0, 0.94, 0.14);
      rig.pelvis.rotation.set(0.14, 0, 0);
      rig.hipL.rotation.set(-0.32, 0, 0.08);
      rig.kneeL.rotation.set(0.22, 0, 0);
      rig.hipR.rotation.set(0.26, 0, -0.08);
      rig.kneeR.rotation.set(0.22, 0, 0);
      rig.shoulderL.rotation.set(-1.42, 0, lerp(1.18, 0.18, w));
      rig.shoulderR.rotation.set(-1.42, 0, lerp(-1.18, -0.18, w));
      rig.elbowL.rotation.set(-0.35, 0, 0);
      rig.elbowR.rotation.set(-0.35, 0, 0);
      break;
    }

    // BACK
    case 'pull_ups': {
      // Athlete hangs directly below pull-up bar (y = 2.28)
      const pelvisY = lerp(1.25, 1.66, w);
      rig.pelvis.position.set(0, pelvisY, 0);
      rig.spineUpper.rotation.set(lerp(-0.04, -0.18, w), 0, 0);
      rig.shoulderL.rotation.set(lerp(-2.98, -1.95, w), 0, lerp(0.28, 0.72, w));
      rig.shoulderR.rotation.set(lerp(-2.98, -1.95, w), 0, lerp(-0.28, -0.72, w));
      rig.elbowL.rotation.set(lerp(-0.12, -1.82, w), 0, 0);
      rig.elbowR.rotation.set(lerp(-0.12, -1.82, w), 0, 0);
      // Slight athletic leg tuck
      rig.kneeL.rotation.set(0.32, 0, 0);
      rig.kneeR.rotation.set(0.32, 0, 0);
      break;
    }

    case 'lat_pulldown': {
      rig.pelvis.position.set(0, 0.56, 0);
      rig.pelvis.rotation.set(-0.16, 0, 0);
      rig.hipL.rotation.set(-1.4, 0.15, 0.12);
      rig.hipR.rotation.set(-1.4, -0.15, -0.12);
      rig.kneeL.rotation.set(1.55, 0, 0);
      rig.kneeR.rotation.set(1.55, 0, 0);
      rig.shoulderL.rotation.set(lerp(-2.95, -1.6, w), 0, lerp(0.38, 0.85, w));
      rig.shoulderR.rotation.set(lerp(-2.95, -1.6, w), 0, lerp(-0.38, -0.85, w));
      rig.elbowL.rotation.set(lerp(-0.1, -1.7, w), 0, 0);
      rig.elbowR.rotation.set(lerp(-0.1, -1.7, w), 0, 0);
      break;
    }

    case 'seated_cable_row': {
      rig.pelvis.position.set(0, 0.42, -0.18);
      rig.pelvis.rotation.set(lerp(0.12, -0.08, w), 0, 0);
      rig.hipL.rotation.set(-1.42, 0, 0.08);
      rig.hipR.rotation.set(-1.42, 0, -0.08);
      rig.kneeL.rotation.set(0.32, 0, 0);
      rig.kneeR.rotation.set(0.32, 0, 0);
      rig.shoulderL.rotation.set(lerp(-1.42, 0.12, w), 0, 0.14);
      rig.shoulderR.rotation.set(lerp(-1.42, 0.12, w), 0, -0.14);
      rig.elbowL.rotation.set(lerp(-0.18, -1.75, w), 0, 0);
      rig.elbowR.rotation.set(lerp(-0.18, -1.75, w), 0, 0);
      break;
    }

    case 'one_arm_row': {
      // Brace right hand/knee on flat bench, row left arm
      rig.pelvis.position.set(0.14, 0.86, 0.16);
      rig.pelvis.rotation.set(1.38, 0, 0);
      rig.neck.rotation.set(-0.7, 0, 0);
      // Right leg kneeling on bench
      rig.hipR.rotation.set(-1.35, 0, -0.05);
      rig.kneeR.rotation.set(1.5, 0, 0);
      // Left leg planted on floor
      rig.hipL.rotation.set(-1.12, 0, 0.18);
      rig.kneeL.rotation.set(0.12, 0, 0);
      rig.ankleL.rotation.set(-0.36, 0, 0);
      // Right arm bracing straight down on bench
      rig.shoulderR.rotation.set(-1.42, 0, -0.1);
      rig.elbowR.rotation.set(-0.08, 0, 0);
      // Left arm rows dumbbell
      rig.shoulderL.rotation.set(lerp(-1.4, -0.3, w), 0, 0.15);
      rig.elbowL.rotation.set(lerp(-0.12, -1.72, w), 0, 0);
      rig.handL.rotation.set(0, 1.57, 0);
      break;
    }

    // SHOULDERS
    case 'shoulder_press': {
      rig.pelvis.position.set(0, 0.96, 0);
      rig.shoulderL.rotation.set(lerp(-1.65, -2.92, w), 0, lerp(0.95, 0.2, w));
      rig.shoulderR.rotation.set(lerp(-1.65, -2.92, w), 0, lerp(-0.95, -0.2, w));
      rig.elbowL.rotation.set(lerp(-1.55, -0.08, w), 0, 0);
      rig.elbowR.rotation.set(lerp(-1.55, -0.08, w), 0, 0);
      break;
    }

    case 'front_raise': {
      rig.pelvis.position.set(0, 0.96, 0);
      rig.shoulderL.rotation.set(lerp(-0.08, -1.56, w), 0, 0.08);
      rig.shoulderR.rotation.set(lerp(-0.08, -1.56, w), 0, -0.08);
      rig.elbowL.rotation.set(-0.18, 0, 0);
      rig.elbowR.rotation.set(-0.18, 0, 0);
      break;
    }

    case 'rear_delt_fly': {
      setHingeBase(rig, 0.95, 0.05);
      rig.shoulderL.rotation.set(lerp(-0.95, -0.95, w), 0, lerp(0.18, 1.5, w));
      rig.shoulderR.rotation.set(lerp(-0.95, -0.95, w), 0, lerp(-0.18, -1.5, w));
      rig.elbowL.rotation.set(-0.28, 0, 0);
      rig.elbowR.rotation.set(-0.28, 0, 0);
      rig.handL.rotation.set(0, 1.57, 0);
      rig.handR.rotation.set(0, -1.57, 0);
      break;
    }

    // ARMS
    case 'hammer_curl': {
      rig.pelvis.position.set(0, 0.96, 0);
      rig.shoulderL.rotation.set(0, 0, 0.14);
      rig.shoulderR.rotation.set(0, 0, -0.14);
      rig.elbowL.rotation.set(lerp(-0.14, -2.1, w), 0, 0);
      rig.elbowR.rotation.set(lerp(-0.14, -2.1, w), 0, 0);
      rig.handL.rotation.set(0, 1.57, 0);
      rig.handR.rotation.set(0, -1.57, 0);
      break;
    }

    case 'triceps_pushdown': {
      rig.pelvis.position.set(0, 0.95, 0.25);
      rig.pelvis.rotation.set(0.16, 0, 0);
      rig.hipL.rotation.set(-0.16, 0, 0.06);
      rig.hipR.rotation.set(-0.16, 0, -0.06);
      rig.shoulderL.rotation.set(-0.12, 0, 0.12);
      rig.shoulderR.rotation.set(-0.12, 0, -0.12);
      // w=0 elbow bent 90 deg, w=1 locked straight down
      rig.elbowL.rotation.set(lerp(-1.82, -0.1, w), 0, 0);
      rig.elbowR.rotation.set(lerp(-1.82, -0.1, w), 0, 0);
      break;
    }

    case 'overhead_triceps': {
      rig.pelvis.position.set(0, 0.96, 0);
      rig.shoulderL.rotation.set(-2.98, 0, 0.16);
      rig.shoulderR.rotation.set(-2.98, 0, -0.16);
      // w=0 bent behind neck, w=1 extended straight overhead
      rig.elbowL.rotation.set(lerp(-2.05, -0.08, w), 0, 0);
      rig.elbowR.rotation.set(lerp(-2.05, -0.08, w), 0, 0);
      break;
    }

    // LEGS
    case 'squats': {
      // w=0 bottom squat, w=1 standing tall
      const depth = 1 - w;
      const hipY = lerp(0.96, 0.56, depth);
      const kneeBend = lerp(0.06, 1.85, depth);
      const hipBend = lerp(0.04, 1.38, depth);
      const torsoLean = lerp(0.04, 0.42, depth);
      rig.pelvis.position.set(0, hipY, lerp(0, -0.16, depth));
      rig.pelvis.rotation.set(torsoLean, 0, 0);
      rig.neck.rotation.set(-torsoLean * 0.65, 0, 0);
      rig.hipL.rotation.set(-hipBend - torsoLean * 0.5, 0.18, 0.12);
      rig.hipR.rotation.set(-hipBend - torsoLean * 0.5, -0.18, -0.12);
      rig.kneeL.rotation.set(kneeBend, 0, 0);
      rig.kneeR.rotation.set(kneeBend, 0, 0);
      rig.ankleL.rotation.set(-kneeBend * 0.34, 0, 0);
      rig.ankleR.rotation.set(-kneeBend * 0.34, 0, 0);
      // Arms holding barbell across upper traps
      rig.shoulderL.rotation.set(-1.35, 0.2, 1.1);
      rig.shoulderR.rotation.set(-1.35, -0.2, -1.1);
      rig.elbowL.rotation.set(-1.85, 0, 0);
      rig.elbowR.rotation.set(-1.85, 0, 0);
      barbellFollowHands = true;
      _barOffset.set(0, 0.04, -0.08);
      break;
    }

    case 'lunges': {
      const drop = 1 - w;
      rig.pelvis.position.set(0, lerp(0.94, 0.62, drop), 0);
      // Front leg (left) steps forward
      rig.hipL.rotation.set(lerp(-0.22, -1.42, drop), 0, 0.06);
      rig.kneeL.rotation.set(lerp(0.24, 1.48, drop), 0, 0);
      rig.ankleL.rotation.set(lerp(-0.04, -0.08, drop), 0, 0);
      // Back leg (right) drops knee near floor
      rig.hipR.rotation.set(lerp(0.2, 0.18, drop), 0, -0.06);
      rig.kneeR.rotation.set(lerp(0.2, 1.52, drop), 0, 0);
      rig.ankleR.rotation.set(lerp(-0.2, -0.9, drop), 0, 0);
      // Dumbbells hanging straight by sides
      rig.shoulderL.rotation.set(0.05, 0, 0.12);
      rig.shoulderR.rotation.set(0.05, 0, -0.12);
      rig.handL.rotation.set(0, 1.57, 0);
      rig.handR.rotation.set(0, -1.57, 0);
      break;
    }

    case 'leg_press': {
      // Athlete seated in leg press facing +Z angled up
      rig.pelvis.position.set(0, 0.5, -0.34);
      rig.pelvis.rotation.set(-0.72, 0, 0);
      rig.neck.rotation.set(0.24, 0, 0);
      const kneeExt = 1 - w; // 0 = pressed straight, 1 = bent 90 deg
      rig.hipL.rotation.set(lerp(-0.98, -1.42, kneeExt), 0.08, 0.08);
      rig.hipR.rotation.set(lerp(-0.98, -1.42, kneeExt), -0.08, -0.08);
      rig.kneeL.rotation.set(lerp(0.24, 1.55, kneeExt), 0, 0);
      rig.kneeR.rotation.set(lerp(0.24, 1.55, kneeExt), 0, 0);
      rig.ankleL.rotation.set(-0.15, 0, 0);
      rig.ankleR.rotation.set(-0.15, 0, 0);
      // Arms gripping side handles
      rig.shoulderL.rotation.set(0.18, 0, 0.35);
      rig.shoulderR.rotation.set(0.18, 0, -0.35);
      rig.elbowL.rotation.set(-1.1, 0, 0);
      rig.elbowR.rotation.set(-1.1, 0, 0);
      // Move leg press sled in sync with feet
      equipment.legPressSled.position.set(0, lerp(1.16, 0.92, kneeExt), lerp(0.54, 0.24, kneeExt));
      break;
    }

    case 'romanian_deadlift': {
      // w=0 bottom hinge, w=1 standing tall
      const hinge = 1 - w;
      setHingeBase(rig, lerp(0.04, 1.15, hinge), lerp(-0.04, 0.04, hinge));
      rig.kneeL.rotation.set(lerp(0.06, 0.22, hinge), 0, 0);
      rig.kneeR.rotation.set(lerp(0.06, 0.22, hinge), 0, 0);
      rig.shoulderL.rotation.set(lerp(0.04, -1.16, hinge), 0, 0.1);
      rig.shoulderR.rotation.set(lerp(0.04, -1.16, hinge), 0, -0.1);
      rig.elbowL.rotation.set(-0.04, 0, 0);
      rig.elbowR.rotation.set(-0.04, 0, 0);
      barbellFollowHands = true;
      _barOffset.set(0, -0.02, 0.04);
      break;
    }

    case 'calf_raises': {
      rig.pelvis.position.set(0, lerp(0.96, 1.07, w), 0);
      rig.ankleL.rotation.set(lerp(0, 0.56, w), 0, 0);
      rig.ankleR.rotation.set(lerp(0, 0.56, w), 0, 0);
      rig.shoulderL.rotation.set(0, 0, 0.12);
      rig.shoulderR.rotation.set(0, 0, -0.12);
      rig.handL.rotation.set(0, 1.57, 0);
      rig.handR.rotation.set(0, -1.57, 0);
      break;
    }

    // CORE
    case 'plank': {
      // Static isometric hold with calm rhythmic breathing
      rig.pelvis.position.set(0, 0.34, -0.12);
      rig.pelvis.rotation.set(Math.PI / 2 - 0.04, 0, 0);
      rig.neck.rotation.set(-0.35, 0, 0);
      rig.shoulderL.rotation.set(-1.55, 0, 0.14);
      rig.shoulderR.rotation.set(-1.55, 0, -0.14);
      rig.elbowL.rotation.set(-1.52, 0, 0);
      rig.elbowR.rotation.set(-1.52, 0, 0);
      rig.ankleL.rotation.set(-1.1, 0, 0);
      rig.ankleR.rotation.set(-1.1, 0, 0);
      breath = phase01 < 0.5 ? 'inhale' : 'exhale';
      breathAmount01 = w;
      break;
    }

    case 'crunches': {
      setSupineMatBase(rig);
      // Curl upper spine upward toward knees
      rig.spineLower.rotation.set(lerp(0, 0.42, w), 0, 0);
      rig.spineUpper.rotation.set(lerp(0, 0.52, w), 0, 0);
      rig.neck.rotation.set(lerp(0.08, 0.25, w), 0, 0);
      rig.shoulderL.rotation.set(-1.15, 0, 1.05);
      rig.shoulderR.rotation.set(-1.15, 0, -1.05);
      rig.elbowL.rotation.set(-2.15, 0, 0);
      rig.elbowR.rotation.set(-2.15, 0, 0);
      break;
    }

    case 'leg_raises': {
      setSupineMatBase(rig);
      // Legs lift straight together from near floor to vertical
      rig.hipL.rotation.set(lerp(-0.18, -1.52, w), 0, 0.04);
      rig.hipR.rotation.set(lerp(-0.18, -1.52, w), 0, -0.04);
      rig.kneeL.rotation.set(0.08, 0, 0);
      rig.kneeR.rotation.set(0.08, 0, 0);
      rig.ankleL.rotation.set(0, 0, 0);
      rig.ankleR.rotation.set(0, 0, 0);
      // Arms flat on mat
      rig.shoulderL.rotation.set(0.0, 0, 0.28);
      rig.shoulderR.rotation.set(0.0, 0, -0.28);
      break;
    }

    case 'russian_twists': {
      const twist = Math.sin(phase01 * Math.PI * 2) * 0.78;
      rig.pelvis.position.set(0, 0.14, -0.02);
      rig.pelvis.rotation.set(-0.68, 0, 0);
      rig.spineLower.rotation.set(0.18, twist * 0.55, 0);
      rig.spineUpper.rotation.set(0.16, twist * 0.55, 0);
      rig.hipL.rotation.set(-1.25, 0, 0.08);
      rig.hipR.rotation.set(-1.25, 0, -0.08);
      rig.kneeL.rotation.set(1.52, 0, 0);
      rig.kneeR.rotation.set(1.52, 0, 0);
      rig.ankleL.rotation.set(-0.2, 0, 0);
      rig.ankleR.rotation.set(-0.2, 0, 0);
      rig.shoulderL.rotation.set(-1.12, 0, 0.12);
      rig.shoulderR.rotation.set(-1.12, 0, -0.12);
      rig.elbowL.rotation.set(-1.15, 0, 0);
      rig.elbowR.rotation.set(-1.15, 0, 0);
      breath = Math.abs(Math.cos(phase01 * Math.PI * 2)) > 0.5 ? 'exhale' : 'inhale';
      break;
    }
  }

  // Apply subtle breathing ribcage expansion
  rig.setBreathScale(breathAmount01);

  // Sync world matrices so hand sockets give exact coordinates for barbell/cables
  rig.root.updateMatrixWorld(true);
  rig.gripL.getWorldPosition(_posL);
  rig.gripR.getWorldPosition(_posR);

  if (barbellFollowHands && equipment.barbell.visible) {
    _v1.addVectors(_posL, _posR).multiplyScalar(0.5).add(_barOffset);
    equipment.barbell.position.copy(_v1);
    equipment.barbell.rotation.set(0, 0, 0);
  }

  if (equipment.cableRig.visible) {
    equipment.updateCables(_posL, _posR);
  }

  // Reuse cached arrow definitions (no GC churn)
  void _v2; void _v3; void _v4; void _v5; void _v6;
  return {
    breath,
    breathAmount01,
    arrows: ARROW_SETS[poseKey] ?? [],
    barbellFollowHands,
  };
}
