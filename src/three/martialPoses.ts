import * as THREE from 'three';
import type { MuscleGroupId } from '../data/exercises3d';
import type { HumanRig } from './humanRig';

export type MartialStrikePoint =
  | 'handL'
  | 'handR'
  | 'elbowL'
  | 'elbowR'
  | 'kneeL'
  | 'kneeR'
  | 'ankleL'
  | 'ankleR'
  | 'head'
  | 'pelvis';

export interface MartialPoseMeta {
  muscles: MuscleGroupId[];
  secondary: MuscleGroupId[];
  strikeJoint: MartialStrikePoint;
  phaseLabels: [string, string, string, string];
  impactWindow: [number, number]; // phase01 range where impact wave peaks
  durationSec: number;
  breathTip: string;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
// Smooth attack-hold-return envelope peaking at p=0.5
const strikeWave = (p: number) => {
  const s = Math.sin(p * Math.PI);
  return Math.pow(Math.max(0, s), 1.35);
};
// Crisp double pulse for 1-2 combinations
const subPulse = (p: number, start: number, end: number) => {
  if (p < start || p > end) return 0;
  const local = (p - start) / Math.max(0.001, end - start);
  return Math.sin(local * Math.PI);
};

/** Neutral orthodox athletic fighting guard base */
function setFightingGuard(rig: HumanRig, width = 0.22, hipYaw = 0.42, crouch = 0.05) {
  rig.pelvis.position.set(0, 0.94 - crouch, 0);
  rig.pelvis.rotation.set(0.08, hipYaw, 0);
  rig.spineLower.rotation.set(0.06, -hipYaw * 0.25, 0);
  rig.spineUpper.rotation.set(0.08, -hipYaw * 0.2, 0);
  rig.neck.rotation.set(-0.04, -hipYaw * 0.35, 0);
  rig.head.rotation.set(0.08, 0, 0);

  // Guard arms high protecting chin & ribs
  rig.shoulderL.rotation.set(-0.98, 0.14, 0.32);
  rig.elbowL.rotation.set(-2.1, 0, 0);
  rig.shoulderR.rotation.set(-0.88, -0.18, -0.34);
  rig.elbowR.rotation.set(-2.22, 0, 0);

  // Staggered athletic footwork
  rig.hipL.rotation.set(-0.26, 0.08, 0.08);
  rig.kneeL.rotation.set(0.32, 0, 0);
  rig.ankleL.rotation.set(-0.1, 0, 0);

  rig.hipR.rotation.set(0.22, -0.12, -width * 0.35);
  rig.kneeR.rotation.set(0.28, 0, 0);
  rig.ankleR.rotation.set(-0.28, 0, 0);
}

/** High athletic standing stance for kicks */
function setKickPivotBase(rig: HumanRig, kickingRight: boolean, pivotAngle: number, t: number) {
  rig.pelvis.position.set(0, lerp(0.94, 0.96, t), 0);
  rig.pelvis.rotation.set(lerp(0.08, kickingRight ? -0.14 : -0.14, t), lerp(0.42, pivotAngle, t), lerp(0, kickingRight ? -0.22 : 0.22, t));
  rig.shoulderL.rotation.set(-0.9, 0.15, 0.35);
  rig.elbowL.rotation.set(-2.0, 0, 0);
  rig.shoulderR.rotation.set(-0.9, -0.15, -0.35);
  rig.elbowR.rotation.set(-2.0, 0, 0);
}

/** Grounded supine grappling guard base */
function setGroundGuardBase(rig: HumanRig) {
  rig.pelvis.position.set(0, 0.14, 0.12);
  rig.pelvis.rotation.set(-Math.PI / 2, 0, 0);
  rig.spineLower.rotation.set(0.22, 0, 0);
  rig.spineUpper.rotation.set(0.28, 0, 0);
  rig.head.rotation.set(0.22, 0, 0);
  rig.hipL.rotation.set(-1.32, 0.22, 0.18);
  rig.kneeL.rotation.set(1.55, 0, 0);
  rig.hipR.rotation.set(-1.32, -0.22, -0.18);
  rig.kneeR.rotation.set(1.55, 0, 0);
  rig.shoulderL.rotation.set(-0.95, 0.15, 0.35);
  rig.elbowL.rotation.set(-1.65, 0, 0);
  rig.shoulderR.rotation.set(-0.95, -0.15, -0.35);
  rig.elbowR.rotation.set(-1.65, 0, 0);
}

const DEFAULT_META: MartialPoseMeta = {
  muscles: ['side_delt', 'abs', 'quads'],
  secondary: ['glutes', 'forearms', 'calves'],
  strikeJoint: 'handL',
  phaseLabels: ['Guard', 'Load / Chamber', 'Execute / Peak', 'Recover'],
  impactWindow: [0.42, 0.6],
  durationSec: 2.3,
  breathTip: 'Sharp exhale on strike apex, calm nasal inhale on guard reset.',
};

export function getMartialPoseMeta(disciplineId: string, techniqueName: string): MartialPoseMeta {
  const key = `${disciplineId}:${techniqueName}`.toLowerCase();

  if (key.includes('jab-cross')) {
    return {
      muscles: ['front_delt', 'triceps', 'abs'],
      secondary: ['chest', 'obliques', 'calves'],
      strikeJoint: 'handR',
      phaseLabels: ['High Guard', 'Lead Jab', 'Rear Cross', 'Snap Back'],
      impactWindow: [0.48, 0.7],
      durationSec: 2.2,
      breathTip: 'Double short exhale ("tsh-tsh") as jab and cross snap out.',
    };
  }
  if (key.includes('hook')) {
    return {
      muscles: ['chest', 'obliques', 'front_delt'],
      secondary: ['biceps', 'glutes', 'calves'],
      strikeJoint: 'handL',
      phaseLabels: ['Tight Guard', 'Hip Load', 'Hook Arc & Pivot', 'Reset Guard'],
      impactWindow: [0.4, 0.62],
      durationSec: 2.2,
      breathTip: 'Pivot lead heel and exhale sharply as shoulder turns across.',
    };
  }
  if (key.includes('slip-roll')) {
    return {
      muscles: ['obliques', 'abs', 'quads'],
      secondary: ['front_delt', 'triceps', 'calves'],
      strikeJoint: 'handR',
      phaseLabels: ['Guard', 'Slip & Bob', 'Roll Under', 'Counter Cross'],
      impactWindow: [0.65, 0.85],
      durationSec: 2.7,
      breathTip: 'Stay relaxed under the slip, fire exhale on the counter punch.',
    };
  }
  if (key.includes('teep') || key.includes('front push') || key.includes('ap chagi') || key.includes('mae geri')) {
    return {
      muscles: ['quads', 'abs', 'glutes'],
      secondary: ['calves', 'hamstrings'],
      strikeJoint: 'ankleR',
      phaseLabels: ['Balanced Stance', 'High Chamber', 'Snap / Thrust', 'Chamber Return'],
      impactWindow: [0.4, 0.62],
      durationSec: 2.3,
      breathTip: 'Exhale forcefully driving hips through the target line.',
    };
  }
  if (key.includes('roundhouse') || key.includes('dollyo') || key.includes('low kick') || key.includes('switch kick')) {
    return {
      muscles: ['obliques', 'quads', 'glutes'],
      secondary: ['calves', 'hamstrings', 'abs'],
      strikeJoint: 'ankleR',
      phaseLabels: ['Stance / Switch', 'Pivot & Turn', 'Whip Impact', 'Retract Safe'],
      impactWindow: [0.42, 0.66],
      durationSec: 2.5,
      breathTip: 'Turn hips over completely and exhale loud at shin contact.',
    };
  }
  if (key.includes('side kick') || key.includes('yeop') || key.includes('back kick') || key.includes('dwi')) {
    return {
      muscles: ['glutes', 'quads', 'obliques'],
      secondary: ['hamstrings', 'calves', 'upper_back'],
      strikeJoint: 'ankleR',
      phaseLabels: ['Look & Turn', 'Side Chamber', 'Heel Blade Drive', 'Recenter'],
      impactWindow: [0.42, 0.65],
      durationSec: 2.6,
      breathTip: 'Spotting your target over the shoulder drives accuracy and balance.',
    };
  }
  if (key.includes('elbow')) {
    return {
      muscles: ['obliques', 'lats', 'front_delt'],
      secondary: ['biceps', 'abs', 'chest'],
      strikeJoint: 'elbowR',
      phaseLabels: ['Guard Tight', 'Rotate Frame', 'Slash Elbow', 'Cover Chin'],
      impactWindow: [0.4, 0.62],
      durationSec: 2.1,
      breathTip: 'Keep non-striking hand glued to temple while torso whips.',
    };
  }
  if (key.includes('clinch') || key.includes('underhook')) {
    return {
      muscles: ['lats', 'upper_back', 'forearms'],
      secondary: ['biceps', 'abs', 'quads'],
      strikeJoint: 'kneeR',
      phaseLabels: ['Frame Entry', 'Inside Grip', 'Off-Balance Knee', 'Reset Control'],
      impactWindow: [0.45, 0.68],
      durationSec: 2.6,
      breathTip: 'Heavy downward forearm tension paired with explosive knee drive.',
    };
  }
  if (key.includes('guard') || key.includes('upa') || key.includes('scissor sweep') || key.includes('passing')) {
    return {
      muscles: ['abs', 'glutes', 'quads'],
      secondary: ['hamstrings', 'forearms', 'obliques'],
      strikeJoint: 'pelvis',
      phaseLabels: ['Closed Frame', 'Trap & Load', 'Hip Bridge / Sweep', 'Control Base'],
      impactWindow: [0.4, 0.64],
      durationSec: 2.9,
      breathTip: 'Keep elbows tight to ribs and exhale while driving hips upward.',
    };
  }
  if (key.includes('sprawl')) {
    return {
      muscles: ['abs', 'glutes', 'lats'],
      secondary: ['chest', 'quads', 'front_delt'],
      strikeJoint: 'pelvis',
      phaseLabels: ['Low Stance', 'Shoot Feet Back', 'Heavy Hip Drop', 'Recover Up'],
      impactWindow: [0.38, 0.65],
      durationSec: 2.5,
      breathTip: 'Snap hips flat toward mat while keeping chest heavy.',
    };
  }
  if (key.includes('double-leg') || key.includes('single-leg') || key.includes('scramble') || key.includes('level-change')) {
    return {
      muscles: ['quads', 'glutes', 'upper_back'],
      secondary: ['abs', 'hamstrings', 'forearms'],
      strikeJoint: 'handL',
      phaseLabels: ['Stance', 'Level Change', 'Penetrate & Drive', 'Finish High'],
      impactWindow: [0.42, 0.68],
      durationSec: 2.6,
      breathTip: 'Head up, spine flat, drive explosively off the rear toes.',
    };
  }
  if (key.includes('o-goshi') || key.includes('osoto') || key.includes('seoi') || key.includes('ukemi')) {
    return {
      muscles: ['lats', 'glutes', 'obliques'],
      secondary: ['quads', 'upper_back', 'forearms'],
      strikeJoint: 'handL',
      phaseLabels: ['Kuzushi Pull', 'Entry Fit', 'Throw / Reap', 'Finish Safe'],
      impactWindow: [0.44, 0.68],
      durationSec: 2.8,
      breathTip: 'Break balance first before turning hips under center of mass.',
    };
  }
  if (key.includes('ma bu') || key.includes('horse stance') || key.includes('zenkutsu')) {
    return {
      muscles: ['quads', 'glutes', 'abs'],
      secondary: ['calves', 'hamstrings'],
      strikeJoint: 'handR',
      phaseLabels: ['Center', 'Sink Hips', 'Rooted Hold', 'Rise Tall'],
      impactWindow: [0.35, 0.65],
      durationSec: 3.1,
      breathTip: 'Slow, deep diaphragmatic breathing while knees track outward.',
    };
  }
  if (key.includes('palm') || key.includes('zuki') || key.includes('kata') || key.includes('chain form') || key.includes('circular block')) {
    return {
      muscles: ['chest', 'front_delt', 'obliques'],
      secondary: ['quads', 'lats', 'forearms'],
      strikeJoint: 'handR',
      phaseLabels: ['Chamber', 'Coil Waist', 'Drive Strike', 'Flow Transition'],
      impactWindow: [0.42, 0.62],
      durationSec: 2.4,
      breathTip: 'Connect rear heel push seamlessly through hip rotation into palm/fist.',
    };
  }
  if (key.includes('check')) {
    return {
      muscles: ['quads', 'abs', 'calves'],
      secondary: ['glutes', 'front_delt'],
      strikeJoint: 'kneeL',
      phaseLabels: ['Guard', 'Shin Check Block', 'Plant Foot', 'Return Counter'],
      impactWindow: [0.22, 0.42],
      durationSec: 2.5,
      breathTip: 'Lift knee straight toward elbow to shield ribs cleanly.',
    };
  }
  if (key.includes('stance') || key.includes('range')) {
    return {
      muscles: ['calves', 'quads', 'abs'],
      secondary: ['front_delt', 'side_delt'],
      strikeJoint: 'handL',
      phaseLabels: ['Ready Guard', 'Shift Forward', 'Angle Step', 'Center Balance'],
      impactWindow: [0.45, 0.58],
      durationSec: 2.8,
      breathTip: 'Light bounce on balls of feet, chin tucked behind lead shoulder.',
    };
  }

  return DEFAULT_META;
}

/**
 * Applies smooth, anatomically expressive 3D fighting technique choreography
 * onto the shared articulated HumanRig for every technique in all 10 disciplines.
 */
export function applyMartialPose(
  rig: HumanRig,
  disciplineId: string,
  techniqueName: string,
  phase01: number,
): MartialPoseMeta {
  rig.resetPose();
  const p = clamp01(phase01);
  const w = strikeWave(p);
  const key = `${disciplineId}:${techniqueName}`.toLowerCase();
  const meta = getMartialPoseMeta(disciplineId, techniqueName);

  // --- 1. BOXING ---
  if (key.includes('orthodox / southpaw')) {
    const sway = Math.sin(p * Math.PI * 2);
    const bounce = Math.abs(Math.sin(p * Math.PI * 2)) * 0.035;
    setFightingGuard(rig, 0.24, 0.42 + sway * 0.14, bounce);
    rig.root.position.set(sway * 0.12, 0, Math.sin(p * Math.PI * 4) * 0.05);
  } else if (key.includes('jab-cross')) {
    const jab = subPulse(p, 0.08, 0.44);
    const cross = subPulse(p, 0.4, 0.84);
    setFightingGuard(rig, 0.24, 0.42 - cross * 0.72 + jab * 0.18, 0.05);
    rig.spineUpper.rotation.y = jab * -0.22 + cross * -0.45;
    // Lead Jab (Left)
    rig.shoulderL.rotation.set(lerp(-0.98, -1.56, jab), 0.1, lerp(0.32, 0.04, jab));
    rig.elbowL.rotation.set(lerp(-2.1, -0.06, jab), 0, 0);
    // Rear Cross (Right)
    rig.shoulderR.rotation.set(lerp(-0.88, -1.58, cross), -0.1, lerp(-0.34, -0.04, cross));
    rig.elbowR.rotation.set(lerp(-2.22, -0.06, cross), 0, 0);
    rig.ankleR.rotation.x = lerp(-0.28, -0.68, cross);
    rig.root.position.z = jab * 0.08 + cross * 0.14;
  } else if (key.includes('hook')) {
    const hook = strikeWave(p);
    setFightingGuard(rig, 0.25, lerp(0.45, -0.58, hook), 0.06);
    rig.spineUpper.rotation.y = lerp(0, -0.55, hook);
    // Lead horizontal hook sweep
    rig.shoulderL.rotation.set(lerp(-0.98, -1.48, hook), lerp(0.14, 1.15, hook), lerp(0.32, 1.25, hook));
    rig.elbowL.rotation.set(lerp(-2.1, -1.52, hook), 0, 0);
    // Rear hand glued to jaw
    rig.shoulderR.rotation.set(-1.12, -0.16, -0.28);
    rig.elbowR.rotation.set(-2.35, 0, 0);
    rig.ankleL.rotation.y = hook * -0.45;
  } else if (key.includes('slip-roll')) {
    const slip = subPulse(p, 0.05, 0.5);
    const counter = subPulse(p, 0.52, 0.92);
    const dip = subPulse(p, 0.18, 0.62);
    setFightingGuard(rig, 0.25, 0.42 - slip * 0.35 - counter * 0.65, 0.05 + dip * 0.24);
    rig.spineLower.rotation.z = Math.sin(p * Math.PI * 2) * 0.26;
    rig.spineLower.rotation.x = dip * 0.35;
    rig.kneeL.rotation.x = 0.34 + dip * 0.68;
    rig.kneeR.rotation.x = 0.32 + dip * 0.62;
    rig.hipL.rotation.x = -0.26 - dip * 0.52;
    rig.hipR.rotation.x = 0.22 - dip * 0.42;
    // Counter rear cross
    rig.shoulderR.rotation.set(lerp(-0.98, -1.58, counter), -0.1, lerp(-0.34, -0.05, counter));
    rig.elbowR.rotation.set(lerp(-2.22, -0.08, counter), 0, 0);
  }
  // --- 2. KICKBOXING / TAEKWONDO / KARATE FRONT KICKS ---
  else if (key.includes('teep') || key.includes('front push') || key.includes('ap chagi') || key.includes('mae geri')) {
    const chamber = subPulse(p, 0.08, 0.45);
    const kick = subPulse(p, 0.28, 0.78);
    setFightingGuard(rig, 0.22, lerp(0.4, 0.05, kick), 0.02);
    rig.pelvis.rotation.x = lerp(0.08, -0.22, kick);
    rig.hipR.rotation.set(lerp(0.2, -1.68, Math.max(chamber, kick)), 0, -0.06);
    rig.kneeR.rotation.set(lerp(0.28, 1.95, chamber * (1 - kick * 0.85)) + lerp(0, 0.08, kick), 0, 0);
    rig.ankleR.rotation.x = lerp(-0.2, 0.35, kick);
    // Standing leg strong
    rig.hipL.rotation.set(-0.08, 0, 0.06);
    rig.kneeL.rotation.set(0.12, 0, 0);
  } else if (key.includes('1-2-low kick')) {
    const jab = subPulse(p, 0.04, 0.32);
    const cross = subPulse(p, 0.26, 0.54);
    const kick = subPulse(p, 0.52, 0.94);
    setFightingGuard(rig, 0.24, 0.42 - cross * 0.55 - kick * 1.15, 0.04);
    rig.shoulderL.rotation.set(lerp(-0.98, -1.56, jab), 0.1, 0.28);
    rig.elbowL.rotation.set(lerp(-2.1, -0.08, jab), 0, 0);
    rig.shoulderR.rotation.set(lerp(-0.88, -1.58, cross), -0.1, lerp(-0.34, 0.45, kick));
    rig.elbowR.rotation.set(lerp(-2.22, -0.08, cross), 0, 0);
    // Rear shin whips low
    rig.hipR.rotation.set(lerp(0.2, -1.05, kick), lerp(0, -0.65, kick), lerp(-0.08, -0.78, kick));
    rig.kneeR.rotation.set(lerp(0.28, 0.25, kick), 0, 0);
    rig.pelvis.rotation.z = kick * 0.16;
  } else if (key.includes('switch kick') || key.includes('roundhouse') || key.includes('dollyo')) {
    const turn = strikeWave(p);
    setKickPivotBase(rig, true, lerp(0.4, -1.22, turn), turn);
    rig.hipR.rotation.set(lerp(0.18, -1.42, turn), lerp(0, -0.58, turn), lerp(-0.08, -0.88, turn));
    rig.kneeR.rotation.set(lerp(0.28, 0.12, turn), 0, 0);
    rig.ankleR.rotation.x = lerp(-0.18, 0.42, turn);
    // Whipping arm counterbalance
    rig.shoulderR.rotation.set(lerp(-0.9, 0.35, turn), 0, lerp(-0.35, -1.1, turn));
    rig.elbowR.rotation.set(lerp(-2.0, -0.45, turn), 0, 0);
    rig.hipL.rotation.set(-0.05, lerp(0, 0.65, turn), 0.1);
    rig.kneeL.rotation.set(0.08, 0, 0);
    rig.pelvis.position.y = 0.95 + (key.includes('switch') ? subPulse(p, 0.05, 0.28) * 0.12 : 0);
  } else if (key.includes('check-to-return')) {
    const check = subPulse(p, 0.06, 0.48);
    const ret = subPulse(p, 0.5, 0.94);
    setFightingGuard(rig, 0.22, 0.42 - ret * 1.1, 0.02);
    // Lift lead shin check
    rig.hipL.rotation.set(lerp(-0.24, -1.45, check), lerp(0, 0.35, check), 0.16);
    rig.kneeL.rotation.set(lerp(0.32, 1.85, check), 0, 0);
    // Immediate rear kick counter
    rig.hipR.rotation.set(lerp(0.2, -1.25, ret), 0, lerp(-0.08, -0.78, ret));
    rig.kneeR.rotation.set(lerp(0.28, 0.18, ret), 0, 0);
  }
  // --- 3. MUAY THAI ---
  else if (key.includes('thai stance')) {
    const march = Math.sin(p * Math.PI * 2);
    setFightingGuard(rig, 0.2, 0.24, 0.02);
    rig.shoulderL.rotation.set(-1.18, 0.15, 0.38);
    rig.shoulderR.rotation.set(-1.18, -0.15, -0.38);
    rig.hipL.rotation.set(-0.18 - Math.max(0, march) * 0.38, 0, 0.08);
    rig.kneeL.rotation.set(0.22 + Math.max(0, march) * 0.55, 0, 0);
    rig.hipR.rotation.set(-0.18 - Math.max(0, -march) * 0.38, 0, -0.08);
    rig.kneeR.rotation.set(0.22 + Math.max(0, -march) * 0.55, 0, 0);
  } else if (key.includes('elbow')) {
    const slash = strikeWave(p);
    setFightingGuard(rig, 0.22, lerp(0.38, -0.68, slash), 0.05);
    rig.spineUpper.rotation.y = lerp(0, -0.62, slash);
    // Sharp horizontal/diagonal rear elbow slash
    rig.shoulderR.rotation.set(lerp(-1.05, -1.62, slash), lerp(-0.2, -0.85, slash), lerp(-0.35, -1.28, slash));
    rig.elbowR.rotation.set(lerp(-2.2, -2.55, slash), 0, 0);
    // Left guard locked tight to temple
    rig.shoulderL.rotation.set(-1.25, 0.22, 0.25);
    rig.elbowL.rotation.set(-2.45, 0, 0);
  } else if (key.includes('clinch') || key.includes('underhook')) {
    const knee = subPulse(p, 0.32, 0.82);
    setFightingGuard(rig, 0.22, 0.1, 0.06);
    rig.pelvis.rotation.x = lerp(0.14, -0.18, knee);
    // Plum / underhook control frames forward
    rig.shoulderL.rotation.set(lerp(-1.35, -0.85, knee), 0.25, 0.28);
    rig.elbowL.rotation.set(-1.55, 0, 0);
    rig.shoulderR.rotation.set(lerp(-1.35, -0.85, knee), -0.25, -0.28);
    rig.elbowR.rotation.set(-1.55, 0, 0);
    // Spear knee drive
    rig.hipR.rotation.set(lerp(0.12, -1.78, knee), 0, -0.05);
    rig.kneeR.rotation.set(lerp(0.24, 2.25, knee), 0, 0);
    rig.ankleR.rotation.x = 0.45 * knee;
  }
  // --- 4. BJJ ---
  else if (key.includes('closed guard')) {
    setGroundGuardBase(rig);
    const frame = Math.sin(p * Math.PI * 2) * 0.5 + 0.5;
    rig.hipL.rotation.x = lerp(-1.32, -1.62, frame);
    rig.hipR.rotation.x = lerp(-1.32, -1.62, frame);
    rig.shoulderL.rotation.set(lerp(-0.95, -1.25, frame), 0.18, 0.28);
    rig.shoulderR.rotation.set(lerp(-0.95, -1.25, frame), -0.18, -0.28);
  } else if (key.includes('upa') || key.includes('bridge')) {
    setGroundGuardBase(rig);
    const bridge = strikeWave(p);
    rig.pelvis.position.set(0, lerp(0.14, 0.46, bridge), 0.12);
    rig.pelvis.rotation.set(-Math.PI / 2 - bridge * 0.32, 0, bridge * 0.45);
    rig.spineUpper.rotation.set(0.12 - bridge * 0.42, 0, bridge * 0.5);
    rig.kneeL.rotation.x = 2.05;
    rig.kneeR.rotation.x = 2.05;
    rig.hipL.rotation.x = lerp(-1.32, -0.82, bridge);
    rig.hipR.rotation.x = lerp(-1.32, -0.82, bridge);
  } else if (key.includes('scissor sweep')) {
    setGroundGuardBase(rig);
    const sw = strikeWave(p);
    rig.pelvis.rotation.z = sw * 0.65;
    rig.hipL.rotation.set(lerp(-1.32, -1.78, sw), 0.45 * sw, 0.25);
    rig.kneeL.rotation.set(lerp(1.55, 0.92, sw), 0, 0);
    rig.hipR.rotation.set(lerp(-1.32, -0.45, sw), -0.25, -0.25);
    rig.kneeR.rotation.set(lerp(1.55, 0.22, sw), 0, 0);
  } else if (key.includes('guard passing')) {
    const pass = strikeWave(p);
    rig.pelvis.position.set(lerp(0, 0.22, pass), lerp(0.66, 0.52, pass), lerp(0, 0.18, pass));
    rig.pelvis.rotation.set(lerp(0.65, 0.85, pass), lerp(0, -0.45, pass), 0);
    rig.hipL.rotation.set(-1.35, 0.25, 0.18);
    rig.kneeL.rotation.set(1.55, 0, 0);
    rig.hipR.rotation.set(-0.65, -0.25, -0.18);
    rig.kneeR.rotation.set(1.35, 0, 0);
    rig.shoulderL.rotation.set(-1.25, 0.2, 0.25);
    rig.shoulderR.rotation.set(-1.25, -0.2, -0.25);
    rig.elbowL.rotation.set(-0.85, 0, 0);
    rig.elbowR.rotation.set(-0.85, 0, 0);
  }
  // --- 5. WRESTLING & MMA ---
  else if (key.includes('sprawl')) {
    const sp = strikeWave(p);
    rig.pelvis.position.set(0, lerp(0.74, 0.28, sp), lerp(0, -0.24, sp));
    rig.pelvis.rotation.set(lerp(0.45, 1.48, sp), 0, 0);
    rig.neck.rotation.x = lerp(-0.35, -0.95, sp);
    rig.hipL.rotation.set(lerp(-0.95, -0.15, sp), 0, 0.22);
    rig.hipR.rotation.set(lerp(-0.95, -0.15, sp), 0, -0.22);
    rig.kneeL.rotation.set(lerp(1.15, 0.12, sp), 0, 0);
    rig.kneeR.rotation.set(lerp(1.15, 0.12, sp), 0, 0);
    rig.shoulderL.rotation.set(lerp(-0.85, -1.45, sp), 0, 0.28);
    rig.shoulderR.rotation.set(lerp(-0.85, -1.45, sp), 0, -0.28);
    rig.elbowL.rotation.set(lerp(-1.5, -0.25, sp), 0, 0);
    rig.elbowR.rotation.set(lerp(-1.5, -0.25, sp), 0, 0);
  } else if (key.includes('double-leg') || key.includes('single-leg') || key.includes('scramble') || key.includes('level-change')) {
    const shot = strikeWave(p);
    rig.pelvis.position.set(0, lerp(0.84, 0.48, shot), lerp(-0.18, 0.34, shot));
    rig.pelvis.rotation.set(lerp(0.32, 0.85, shot), 0, 0);
    rig.neck.rotation.x = lerp(-0.2, -0.7, shot);
    // Lead penetration knee drive
    rig.hipL.rotation.set(lerp(-0.45, -1.65, shot), 0, 0.14);
    rig.kneeL.rotation.set(lerp(0.55, 1.85, shot), 0, 0);
    rig.hipR.rotation.set(lerp(0.1, -0.35, shot), 0, -0.14);
    rig.kneeR.rotation.set(lerp(0.45, 1.25, shot), 0, 0);
    // Scooping arms shooting forward
    rig.shoulderL.rotation.set(lerp(-0.8, -1.55, shot), 0.18, 0.22);
    rig.shoulderR.rotation.set(lerp(-0.8, -1.55, shot), -0.18, -0.22);
    rig.elbowL.rotation.set(lerp(-1.6, -0.55, shot), 0, 0);
    rig.elbowR.rotation.set(lerp(-1.6, -0.55, shot), 0, 0);
  } else if (key.includes('athletic stance') || key.includes('range')) {
    const motion = Math.sin(p * Math.PI * 2);
    setFightingGuard(rig, 0.28, 0.25, 0.18);
    rig.pelvis.rotation.x = 0.45;
    rig.neck.rotation.x = -0.35;
    rig.hipL.rotation.x = -0.78;
    rig.hipR.rotation.x = -0.78;
    rig.kneeL.rotation.x = 0.82;
    rig.kneeR.rotation.x = 0.82;
    rig.root.position.set(motion * 0.16, 0, Math.cos(p * Math.PI * 2) * 0.08);
  }
  // --- 6. JUDO ---
  else if (key.includes('ukemi')) {
    const fall = strikeWave(p);
    rig.pelvis.position.set(0, lerp(0.82, 0.16, fall), 0);
    rig.pelvis.rotation.set(lerp(0.2, -Math.PI / 2, fall), 0, 0);
    rig.neck.rotation.x = 0.55 * fall;
    rig.hipL.rotation.set(lerp(-0.35, -0.95, fall), 0, 0.1);
    rig.hipR.rotation.set(lerp(-0.35, -0.95, fall), 0, -0.1);
    rig.kneeL.rotation.x = lerp(0.45, 0.95, fall);
    rig.kneeR.rotation.x = lerp(0.45, 0.95, fall);
    // Wide mat slap arms
    rig.shoulderL.rotation.set(-0.25, 0, lerp(0.25, 1.15, fall));
    rig.shoulderR.rotation.set(-0.25, 0, lerp(-0.25, -1.15, fall));
    rig.elbowL.rotation.set(-0.15, 0, 0);
    rig.elbowR.rotation.set(-0.15, 0, 0);
  } else if (key.includes('o-goshi') || key.includes('seoi')) {
    const turn = strikeWave(p);
    rig.pelvis.position.set(0, lerp(0.92, 0.64, turn), 0);
    rig.pelvis.rotation.set(lerp(0.1, 0.82, turn), lerp(0, Math.PI * 0.95, turn), 0);
    rig.hipL.rotation.set(lerp(-0.22, -1.35, turn), 0, 0.12);
    rig.hipR.rotation.set(lerp(-0.22, -1.35, turn), 0, -0.12);
    rig.kneeL.rotation.set(lerp(0.24, 1.38, turn), 0, 0);
    rig.kneeR.rotation.set(lerp(0.24, 1.38, turn), 0, 0);
    rig.shoulderL.rotation.set(lerp(-0.85, -1.68, turn), 0.2, 0.25);
    rig.shoulderR.rotation.set(lerp(-0.85, -1.68, turn), -0.2, -0.25);
    rig.elbowL.rotation.set(-1.35, 0, 0);
    rig.elbowR.rotation.set(-1.35, 0, 0);
  } else if (key.includes('osoto')) {
    const reap = strikeWave(p);
    rig.pelvis.position.set(0, 0.94, reap * 0.14);
    rig.pelvis.rotation.set(lerp(0.1, 0.35, reap), -0.25, 0);
    rig.hipR.rotation.set(lerp(0.15, -1.35, reap) + subPulse(p, 0.55, 0.95) * 1.4, 0, -0.08);
    rig.kneeR.rotation.set(0.12, 0, 0);
    rig.shoulderL.rotation.set(-1.25, 0.18, 0.22);
    rig.shoulderR.rotation.set(-1.35, -0.2, -0.35);
    rig.elbowL.rotation.set(-0.95, 0, 0);
    rig.elbowR.rotation.set(-0.85, 0, 0);
  }
  // --- 7. TAEKWONDO SIDE & BACK KICKS ---
  else if (key.includes('side kick') || key.includes('yeop') || key.includes('back kick') || key.includes('dwi')) {
    const isBack = key.includes('back kick') || key.includes('dwi');
    const kick = strikeWave(p);
    rig.pelvis.position.set(0, 0.95, 0);
    rig.pelvis.rotation.set(lerp(0.08, isBack ? 0.55 : -0.1, kick), lerp(0.35, isBack ? Math.PI : -Math.PI / 2, kick), lerp(0, isBack ? 0 : -0.78, kick));
    rig.head.rotation.y = isBack ? 1.1 * kick : -0.95 * kick;
    rig.hipR.rotation.set(lerp(0.18, isBack ? 0.88 : -0.32, kick), 0, lerp(-0.08, isBack ? -0.1 : -1.25, kick));
    rig.kneeR.rotation.set(lerp(0.25, 0.08, kick), 0, 0);
    rig.shoulderL.rotation.set(-0.9, 0.2, 0.3);
    rig.shoulderR.rotation.set(-0.9, -0.2, -0.3);
    rig.elbowL.rotation.set(-2.05, 0, 0);
    rig.elbowR.rotation.set(-2.05, 0, 0);
  }
  // --- 8. KARATE & KUNG FU STANCES / STRIKES / FORMS ---
  else if (key.includes('ma bu') || key.includes('horse stance')) {
    const sink = 0.65 + 0.35 * strikeWave(p);
    rig.pelvis.position.set(0, lerp(0.92, 0.62, sink), 0);
    rig.pelvis.rotation.set(0.06, 0, 0);
    rig.hipL.rotation.set(lerp(-0.1, -0.95, sink), 0, lerp(0.12, 0.68, sink));
    rig.hipR.rotation.set(lerp(-0.1, -0.95, sink), 0, lerp(-0.12, -0.68, sink));
    rig.kneeL.rotation.set(lerp(0.12, 1.38, sink), 0, 0);
    rig.kneeR.rotation.set(lerp(0.12, 1.38, sink), 0, 0);
    rig.shoulderL.rotation.set(-0.35, 0.15, 0.32);
    rig.elbowL.rotation.set(-2.15, 0, 0);
    rig.shoulderR.rotation.set(-0.35, -0.15, -0.32);
    rig.elbowR.rotation.set(-2.15, 0, 0);
  } else if (key.includes('zenkutsu') || key.includes('palm') || key.includes('zuki')) {
    const drive = strikeWave(p);
    rig.pelvis.position.set(0, lerp(0.88, 0.72, drive), drive * 0.18);
    rig.pelvis.rotation.set(0.06, lerp(0.28, -0.38, drive), 0);
    // Deep front bow stance
    rig.hipL.rotation.set(lerp(-0.45, -1.02, drive), 0.08, 0.12);
    rig.kneeL.rotation.set(lerp(0.42, 0.98, drive), 0, 0);
    rig.hipR.rotation.set(lerp(0.28, 0.58, drive), -0.08, -0.12);
    rig.kneeR.rotation.set(0.08, 0, 0);
    // Rear reverse punch / palm thrust
    rig.shoulderR.rotation.set(lerp(0.22, -1.55, drive), 0, lerp(-0.28, -0.06, drive));
    rig.elbowR.rotation.set(lerp(-2.2, -0.06, drive), 0, 0);
    // Lead hand pulls cleanly to chamber hip
    rig.shoulderL.rotation.set(lerp(-1.25, 0.35, drive), 0, 0.25);
    rig.elbowL.rotation.set(-2.18, 0, 0);
  } else if (key.includes('circular block') || key.includes('kata') || key.includes('chain form')) {
    const flow = Math.sin(p * Math.PI * 2);
    const arc = Math.cos(p * Math.PI * 2);
    rig.pelvis.position.set(flow * 0.1, 0.8, arc * 0.08);
    rig.pelvis.rotation.set(0.06, flow * 0.58, 0);
    rig.hipL.rotation.set(-0.45 + flow * 0.28, 0.1, 0.24);
    rig.kneeL.rotation.set(0.62, 0, 0);
    rig.hipR.rotation.set(-0.45 - flow * 0.28, -0.1, -0.24);
    rig.kneeR.rotation.set(0.62, 0, 0);
    // Sweeping circular silk-reeling arms
    rig.shoulderL.rotation.set(-1.15 + arc * 0.55, flow * 0.5, 0.45 + flow * 0.35);
    rig.elbowL.rotation.set(-1.25 + arc * 0.35, 0, 0);
    rig.shoulderR.rotation.set(-1.15 - arc * 0.55, flow * 0.5, -0.45 + flow * 0.35);
    rig.elbowR.rotation.set(-1.25 - arc * 0.35, 0, 0);
  } else {
    setFightingGuard(rig);
    rig.shoulderL.rotation.x -= w * 0.45;
    rig.elbowL.rotation.x = lerp(-2.1, -0.35, w);
  }

  // Natural athletic breathing + matrix refresh
  rig.setBreathScale(0.35 + 0.55 * w);
  rig.root.updateMatrixWorld(true);
  return meta;
}

export function getJointWorldPos(rig: HumanRig, joint: MartialStrikePoint, target: THREE.Vector3): THREE.Vector3 {
  switch (joint) {
    case 'handL': return rig.handL.getWorldPosition(target);
    case 'handR': return rig.handR.getWorldPosition(target);
    case 'elbowL': return rig.elbowL.getWorldPosition(target);
    case 'elbowR': return rig.elbowR.getWorldPosition(target);
    case 'kneeL': return rig.kneeL.getWorldPosition(target);
    case 'kneeR': return rig.kneeR.getWorldPosition(target);
    case 'ankleL': return rig.ankleL.getWorldPosition(target);
    case 'ankleR': return rig.ankleR.getWorldPosition(target);
    case 'head': return rig.head.getWorldPosition(target);
    case 'pelvis': return rig.pelvis.getWorldPosition(target);
  }
}
