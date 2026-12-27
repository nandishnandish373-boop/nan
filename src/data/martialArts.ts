export interface MartialDiscipline {
  id: string;
  name: string;
  origin: string;
  focus: string;
  summary: string;
  defaultDurationMin: number;
  difficultyLabel: string;
  weeklySchedule: string[];
  conditioning: string[];
  techniques: {
    name: string;
    tier: 'Beginner' | 'Intermediate' | 'Advanced';
    cue: string;
  }[];
  safetyWarning: string;
}

export const MARTIAL_DISCIPLINES: MartialDiscipline[] = [
  {
    id: 'boxing',
    name: 'Boxing',
    origin: 'England',
    focus: 'Footwork, head movement, and crisp hand combinations',
    summary: 'Develop rhythmic footwork, defensive slips, timing, and high-output punching stamina.',
    defaultDurationMin: 45,
    difficultyLabel: 'Beginner to Advanced',
    weeklySchedule: ['Mon: Stance, jab & footwork', 'Wed: Heavy bag combinations', 'Fri: Defense, slips & jump rope'],
    conditioning: ['3x3 min jump rope', 'Shadowboxing intervals (4x3 min)', 'Core rotational medicine ball throws'],
    techniques: [
      { name: 'Orthodox / Southpaw Stance & Balance', tier: 'Beginner', cue: 'Weight centered 50/50, chin tucked, elbows guarding ribs.' },
      { name: 'Jab-Cross (1-2) Combo', tier: 'Beginner', cue: 'Extend shoulder to jaw, snap straight back to guard.' },
      { name: 'Lead Hook & Pivot', tier: 'Intermediate', cue: 'Rotate hips and lead foot together; keep rear hand pinned.' },
      { name: 'Slip-Roll-Counter', tier: 'Advanced', cue: 'Bend at knees and waist, stay off the centerline before firing.' },
    ],
    safetyWarning: 'Always wrap hands and wear proper gloves on heavy bags. Live sparring should only be done with headgear, mouthguard, and a qualified coach.',
  },
  {
    id: 'kickboxing',
    name: 'Kickboxing',
    origin: 'Japan / International',
    focus: 'Integrated punching combinations and explosive kicks',
    summary: 'Combine crisp boxing hands with low, body, and high kicks for full-body striking agility.',
    defaultDurationMin: 55,
    difficultyLabel: 'Beginner to Advanced',
    weeklySchedule: ['Tue: Boxing-to-low-kick chains', 'Thu: Pad work & kick balance', 'Sat: Conditioning rounds'],
    conditioning: ['High-knee alternating kick drills', 'Burpee-to-check intervals', 'Hip flexor & hamstring mobility'],
    techniques: [
      { name: 'Basic Teep / Front Push Kick', tier: 'Beginner', cue: 'Chamber knee high and drive ball of foot straight through.' },
      { name: '1-2-Low Kick', tier: 'Beginner', cue: 'Step slightly offline with lead foot as rear shin turns over.' },
      { name: 'Switch Kick', tier: 'Intermediate', cue: 'Compact foot switch without telegraphing shoulders.' },
      { name: 'Check-to-Return Counter', tier: 'Advanced', cue: 'Absorb kick on upper shin and immediately fire back.' },
    ],
    safetyWarning: 'Use shin guards during partner drills and warm up hips thoroughly before throwing high kicks. Train contact sparring only under supervision.',
  },
  {
    id: 'muay_thai',
    name: 'Muay Thai',
    origin: 'Thailand',
    focus: 'Art of eight limbs: punches, kicks, elbows, and knees',
    summary: 'Build devastating balance, clinch durability, rotational hip power, and mental composure.',
    defaultDurationMin: 60,
    difficultyLabel: 'Intermediate to Advanced',
    weeklySchedule: ['Mon: Eight-limb shadowboxing', 'Wed: Pad rounds & knees', 'Fri: Clinch balance & bag work'],
    conditioning: ['5x3 min Thai pad intervals', 'Plank knee-drives', '100 controlled alternating skip knees'],
    techniques: [
      { name: 'Thai Stance & Rhythm March', tier: 'Beginner', cue: 'Tall posture with light lead leg ready to check.' },
      { name: 'Roundhouse Kick (Shin)', tier: 'Beginner', cue: 'Pivot standing foot and swing hips like a whip.' },
      { name: 'Horizontal & Diagonal Elbow', tier: 'Intermediate', cue: 'Protect opposite side of chin and generate torque from hips.' },
      { name: 'Plum Clinch & Off-Balancing', tier: 'Advanced', cue: 'Control posture with forearms tight and frames active.' },
    ],
    safetyWarning: 'Never throw unprotected elbows or knees at a partner. Supervised coaching and full protective pads are mandatory for sparring.',
  },
  {
    id: 'bjj',
    name: 'Brazilian Jiu-Jitsu',
    origin: 'Brazil',
    focus: 'Leverage, positional control, sweeps, and submissions',
    summary: 'Master ground-based problem solving using biomechanics, framing, and patient escapes.',
    defaultDurationMin: 75,
    difficultyLabel: 'Beginner to Advanced',
    weeklySchedule: ['Mon: Guard retention & shrimping', 'Wed: Passing & side control', 'Fri: Positional sparring drills'],
    conditioning: ['Hip escape (shrimp) flow', 'Technical stand-ups', 'Isometric grip & core stability holds'],
    techniques: [
      { name: 'Closed Guard Posture & Frames', tier: 'Beginner', cue: 'Keep elbows tight and deny opponent inside space.' },
      { name: 'Bridge & Roll Escape (Upa)', tier: 'Beginner', cue: 'Trap one arm and foot on the same side before bridging.' },
      { name: 'Scissor Sweep', tier: 'Intermediate', cue: 'Break posture diagonally before loading hips.' },
      { name: 'Guard Passing Chain', tier: 'Advanced', cue: 'Link toreando movement with pressure knee-cut.' },
    ],
    safetyWarning: 'Tap early and often to protect joints and neck. Practice submissions slowly with a certified instructor present.',
  },
  {
    id: 'wrestling',
    name: 'Wrestling',
    origin: 'Global / Olympic',
    focus: 'Takedowns, explosive level changes, and scrambles',
    summary: 'Forge relentless athleticism, hip pressure, takedown defense, and total-body strength.',
    defaultDurationMin: 60,
    difficultyLabel: 'Intermediate to Advanced',
    weeklySchedule: ['Tue: Stance, motion & penetration step', 'Thu: Takedown setups & defense', 'Sat: Chain wrestling cardio'],
    conditioning: ['Sprawl-to-shot repeats', 'Stance motion drills (5 min)', 'Neck-safe isometric bridge progressions'],
    techniques: [
      { name: 'Athletic Stance & Motion', tier: 'Beginner', cue: 'Hips back, head up, elbows inside protecting legs.' },
      { name: 'Sprawl Defense', tier: 'Beginner', cue: 'Drive hips sharply to mat and crossface smoothly.' },
      { name: 'Double-Leg Takedown', tier: 'Intermediate', cue: 'Change level first, keep back straight, drive head to hip.' },
      { name: 'Single-Leg Finish Chain', tier: 'Advanced', cue: 'Transition seamlessly between run-the-pipe and trip.' },
    ],
    safetyWarning: 'Use proper wrestling mats for takedowns. Learn breakfalls and neck-safe mechanics with an experienced coach.',
  },
  {
    id: 'judo',
    name: 'Judo',
    origin: 'Japan',
    focus: 'Off-balancing (kuzushi), throws, sweeps, and pins',
    summary: 'Harness an opponent’s momentum using clean footwork, timing, and efficient throws.',
    defaultDurationMin: 60,
    difficultyLabel: 'Beginner to Advanced',
    weeklySchedule: ['Mon: Breakfalls (ukemi) & footwork', 'Wed: Entry drills (uchi-komi)', 'Fri: Grip fighting & throws'],
    conditioning: ['Towel pull-ups for grip endurance', 'Band-assisted entry speed drills', 'Hip mobility & balance flows'],
    techniques: [
      { name: 'Ukemi (Safe Breakfalls)', tier: 'Beginner', cue: 'Tuck chin tightly and slap mat wide to disperse impact.' },
      { name: 'O-Goshi (Major Hip Throw)', tier: 'Beginner', cue: 'Pull partner onto your hips before rotating knees up.' },
      { name: 'Osoto Gari (Major Outer Reap)', tier: 'Intermediate', cue: 'Load weight onto partner’s heel before reaping through.' },
      { name: 'Seoi Nage Entry Chain', tier: 'Advanced', cue: 'Deep knee bend and crisp sleeve pull off-balance.' },
    ],
    safetyWarning: 'Never practice throws without sprung/padded mats and solid ukemi breakfall proficiency under a qualified instructor.',
  },
  {
    id: 'karate',
    name: 'Karate',
    origin: 'Okinawa, Japan',
    focus: 'Linear power, kata forms, timing, and discipline',
    summary: 'Build crisp kinetic alignment, explosive distance management, breath control, and focus.',
    defaultDurationMin: 55,
    difficultyLabel: 'Beginner to Advanced',
    weeklySchedule: ['Mon: Kihon basics & stances', 'Wed: Kata precision & bunkai', 'Fri: Point-sparring footwork'],
    conditioning: ['Deep stance holding drills', 'Explosive lunge-step bursts', 'Core kime breath-contraction sets'],
    techniques: [
      { name: 'Zenkutsu-dachi (Front Stance)', tier: 'Beginner', cue: 'Front knee over ankle, rear leg locked straight, hips square.' },
      { name: 'Oi-Zuki / Gyaku-Zuki', tier: 'Beginner', cue: 'Drive strike from rear hip rotation and ground reaction.' },
      { name: 'Mae Geri & Yoko Geri', tier: 'Intermediate', cue: 'Sharp knee snap and controlled chamber return.' },
      { name: 'Kata Timing & Rhythm Flow', tier: 'Advanced', cue: 'Alternate relaxed transition speed with decisive tension.' },
    ],
    safetyWarning: 'Control strike power during partner drills and avoid locking joints forcefully during hyper-extension kicks.',
  },
  {
    id: 'taekwondo',
    name: 'Taekwondo',
    origin: 'Korea',
    focus: 'Dynamic kicks, speed, flexibility, and aerial footwork',
    summary: 'Sharpen lightning-fast leg dexterity, balance control, and multi-angle kicking chains.',
    defaultDurationMin: 55,
    difficultyLabel: 'Beginner to Advanced',
    weeklySchedule: ['Tue: Dynamic leg flexibility & chambers', 'Thu: Spinning kicks & target pads', 'Sat: Footwork bounce & combos'],
    conditioning: ['Active split & hip-opener series', 'Plyometric bounce agility', 'Slow eccentric leg holds'],
    techniques: [
      { name: 'Ap Chagi (Snap Front Kick)', tier: 'Beginner', cue: 'Fast knee elevation and crisp ankle snap.' },
      { name: 'Dollyo Chagi (Round Kick)', tier: 'Beginner', cue: 'Pivot base foot cleanly to protect knee meniscus.' },
      { name: 'Yeop Chagi (Side Kick)', tier: 'Intermediate', cue: 'Chamber sideways and drive blade of heel horizontally.' },
      { name: 'Back Kick (Dwi Chagi)', tier: 'Advanced', cue: 'Look over kicking shoulder before extending straight back.' },
    ],
    safetyWarning: 'Always pivot the standing foot to prevent knee twisting. Wear chest/head guards during contact practice.',
  },
  {
    id: 'mma',
    name: 'MMA',
    origin: 'International',
    focus: 'Blended striking, cage wrestling, and ground transitions',
    summary: 'Connect boxing, kicks, takedowns, wall control, and grappling into one seamless game.',
    defaultDurationMin: 65,
    difficultyLabel: 'Intermediate to Advanced',
    weeklySchedule: ['Mon: Striking-to-takedown transitions', 'Wed: Cage control & wall wrestling', 'Fri: Ground transitions & cardio'],
    conditioning: ['5x5 min mixed circuit intervals', 'Sled/sprawl metabolic waves', 'Rotational power & grip stamina'],
    techniques: [
      { name: 'Range Management (3 Ranges)', tier: 'Beginner', cue: 'Identify kicking, boxing, and clinch boundaries smoothly.' },
      { name: 'Jab-to-Level-Change Feint', tier: 'Intermediate', cue: 'Blend high hand threats with low hip level changes.' },
      { name: 'Underhook Wall Recovery', tier: 'Intermediate', cue: 'Win inside position and keep head tucked under opponent chin.' },
      { name: 'Scramble to Top Control', tier: 'Advanced', cue: 'Stay heavy with hips while clearing frames cleanly.' },
    ],
    safetyWarning: 'MMA integrates high-impact disciplines. Train transitions under experienced coaches with appropriate gloves, shin guards, and mats.',
  },
  {
    id: 'kung_fu',
    name: 'Kung Fu',
    origin: 'China',
    focus: 'Fluid stances, circular redirection, balance, and forms',
    summary: 'Cultivate whole-body coordination, tendon resilience, breath harmony, and expressive movement.',
    defaultDurationMin: 55,
    difficultyLabel: 'Beginner to Advanced',
    weeklySchedule: ['Mon: Horse stance & silk-reeling', 'Wed: Forms & spiral power drills', 'Fri: Partner sensitivity & mobility'],
    conditioning: ['Horse stance (Ma Bu) timed holds', 'Flowing squat-to-lunge transitions', 'Slow diaphragmatic breath conditioning'],
    techniques: [
      { name: 'Ma Bu (Horse Stance) Alignment', tier: 'Beginner', cue: 'Sink tailbone straight, knees tracking toes, spine tall.' },
      { name: 'Bow Stance & Palm Strike', tier: 'Beginner', cue: 'Connect rear heel push through waist into relaxed palm.' },
      { name: 'Circular Block & Deflection', tier: 'Intermediate', cue: 'Meet incoming force tangentially rather than head-on.' },
      { name: 'Continuous Chain Form', tier: 'Advanced', cue: 'Maintain unbroken momentum and grounded footwork.' },
    ],
    safetyWarning: 'Build deep stances gradually to protect knees and ankles. Guided instruction is recommended for partner drills.',
  },
];
