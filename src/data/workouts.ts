export interface ExerciseTemplate {
  name: string;
  muscle: string;
  sets: number;
  reps: string;
  restSec: number;
  alternative: string;
  safetyCue: string;
  equipment: 'gym' | 'home';
}

export interface WorkoutProgram {
  id: string;
  name: string;
  goal: 'Muscle Building' | 'Fat Loss' | 'Strength' | 'Hypertrophy';
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  split: 'Push / Pull / Legs' | 'Upper / Lower' | 'Full Body';
  location: 'gym' | 'home';
  durationMin: number;
  schedule: string;
  exercises: ExerciseTemplate[];
}

export const WORKOUT_PROGRAMS: WorkoutProgram[] = [
  {
    id: 'ppl_push',
    name: 'Push Power & Hypertrophy',
    goal: 'Hypertrophy',
    level: 'Intermediate',
    split: 'Push / Pull / Legs',
    location: 'gym',
    durationMin: 55,
    schedule: 'Mon / Thu',
    exercises: [
      { name: 'Barbell Bench Press', muscle: 'Chest', sets: 4, reps: '6-8', restSec: 120, alternative: 'Dumbbell Floor Press', safetyCue: 'Retract shoulder blades and avoid bouncing bar off sternum.', equipment: 'gym' },
      { name: 'Incline Dumbbell Press', muscle: 'Upper Chest', sets: 3, reps: '8-12', restSec: 90, alternative: 'Incline Push-Ups', safetyCue: 'Keep elbows at roughly 45 degrees from torso.', equipment: 'gym' },
      { name: 'Overhead Dumbbell Press', muscle: 'Shoulders', sets: 3, reps: '8-10', restSec: 90, alternative: 'Pike Push-Ups', safetyCue: 'Brace core to prevent excessive lower-back arch.', equipment: 'gym' },
      { name: 'Cable Lateral Raises', muscle: 'Side Delts', sets: 3, reps: '12-15', restSec: 60, alternative: 'Water-Bottle Lateral Raises', safetyCue: 'Control tempo; lead slightly with elbows.', equipment: 'gym' },
      { name: 'Triceps Rope Pushdown', muscle: 'Triceps', sets: 3, reps: '12-15', restSec: 60, alternative: 'Diamond Push-Ups', safetyCue: 'Keep upper arms pinned close to ribs.', equipment: 'gym' },
    ],
  },
  {
    id: 'ppl_pull',
    name: 'Pull Strength & Back Width',
    goal: 'Muscle Building',
    level: 'Intermediate',
    split: 'Push / Pull / Legs',
    location: 'gym',
    durationMin: 55,
    schedule: 'Tue / Fri',
    exercises: [
      { name: 'Weighted Pull-Ups / Lat Pulldown', muscle: 'Lats', sets: 4, reps: '6-10', restSec: 120, alternative: 'Band-Assisted Pull-Ups', safetyCue: 'Initiate by depressing shoulders down and back.', equipment: 'gym' },
      { name: 'Chest-Supported Dumbbell Row', muscle: 'Mid Back', sets: 4, reps: '8-12', restSec: 90, alternative: 'Inverted Table Row', safetyCue: 'Pause briefly at peak squeeze without shrugging.', equipment: 'gym' },
      { name: 'Seated Cable Face Pulls', muscle: 'Rear Delts', sets: 3, reps: '12-15', restSec: 60, alternative: 'Band Pull-Aparts', safetyCue: 'Pull toward forehead with thumbs rotated back.', equipment: 'gym' },
      { name: 'Dumbbell Hammer Curls', muscle: 'Biceps / Forearms', sets: 3, reps: '10-12', restSec: 60, alternative: 'Backpack Curls', safetyCue: 'Avoid swinging hips for momentum.', equipment: 'gym' },
    ],
  },
  {
    id: 'ppl_legs',
    name: 'Legs Strength & Athletic Drive',
    goal: 'Strength',
    level: 'Intermediate',
    split: 'Push / Pull / Legs',
    location: 'gym',
    durationMin: 60,
    schedule: 'Wed / Sat',
    exercises: [
      { name: 'Back Squat / Goblet Squat', muscle: 'Quads / Glutes', sets: 4, reps: '6-8', restSec: 150, alternative: 'Bulgarian Split Squat', safetyCue: 'Keep chest proud and knees tracking over toes.', equipment: 'gym' },
      { name: 'Romanian Deadlift (RDL)', muscle: 'Hamstrings', sets: 3, reps: '8-10', restSec: 120, alternative: 'Single-Leg Glute Bridge', safetyCue: 'Hinge hips back with neutral spine and bar close to shins.', equipment: 'gym' },
      { name: 'Walking Lunges', muscle: 'Quads / Balance', sets: 3, reps: '12/leg', restSec: 90, alternative: 'Reverse Lunges', safetyCue: 'Light rear-knee kiss and smooth vertical drive.', equipment: 'gym' },
      { name: 'Standing Calf Raises', muscle: 'Calves', sets: 4, reps: '12-15', restSec: 60, alternative: 'Single-Leg Stair Calf Raise', safetyCue: 'Pause at full stretch and full peak contraction.', equipment: 'gym' },
    ],
  },
  {
    id: 'home_fullbody',
    name: 'Home Full-Body Foundation',
    goal: 'Fat Loss',
    level: 'Beginner',
    split: 'Full Body',
    location: 'home',
    durationMin: 35,
    schedule: 'Mon / Wed / Fri',
    exercises: [
      { name: 'Tempo Push-Ups', muscle: 'Chest / Arms', sets: 3, reps: '8-15', restSec: 60, alternative: 'Incline Wall/Chair Push-Ups', safetyCue: 'Keep body straight like a plank throughout.', equipment: 'home' },
      { name: 'Bodyweight Squats', muscle: 'Legs', sets: 4, reps: '15-20', restSec: 60, alternative: 'Box Squats to Chair', safetyCue: 'Weight evenly distributed across mid-foot and heel.', equipment: 'home' },
      { name: 'Towel / Doorway Rows', muscle: 'Back', sets: 3, reps: '10-12', restSec: 60, alternative: 'Backpack Bent-Over Row', safetyCue: 'Confirm anchor point is completely sturdy before leaning.', equipment: 'home' },
      { name: 'Reverse Lunges', muscle: 'Glutes / Quads', sets: 3, reps: '10/leg', restSec: 60, alternative: 'Supported Split Squats', safetyCue: 'Maintain upright torso and soft landing.', equipment: 'home' },
      { name: 'Forearm Plank Hold', muscle: 'Core', sets: 3, reps: '30-60s', restSec: 45, alternative: 'Knee Plank Hold', safetyCue: 'Squeeze glutes gently and keep neck neutral.', equipment: 'home' },
    ],
  },
  {
    id: 'upper_lower_upper',
    name: 'Upper/Lower Athletic Conditioning',
    goal: 'Muscle Building',
    level: 'Advanced',
    split: 'Upper / Lower',
    location: 'gym',
    durationMin: 60,
    schedule: 'Mon / Thu',
    exercises: [
      { name: 'Weighted Dips', muscle: 'Chest / Triceps', sets: 4, reps: '6-10', restSec: 120, alternative: 'Parallel Bar Assisted Dips', safetyCue: 'Stop descent when shoulders reach elbow level.', equipment: 'gym' },
      { name: 'Pendlay / Barbell Row', muscle: 'Back', sets: 4, reps: '6-8', restSec: 120, alternative: 'One-Arm Dumbbell Row', safetyCue: 'Maintain rigid braced torso with zero rounding.', equipment: 'gym' },
      { name: 'Standing Military Press', muscle: 'Shoulders', sets: 3, reps: '6-8', restSec: 120, alternative: 'Seated Dumbbell Press', safetyCue: 'Squeeze glutes and push head gently through at lockout.', equipment: 'gym' },
      { name: 'Weighted Chin-Ups', muscle: 'Lats / Biceps', sets: 3, reps: '6-10', restSec: 90, alternative: 'Neutral-Grip Lat Pulldown', safetyCue: 'Full dead-hang control on each rep.', equipment: 'gym' },
    ],
  },
];
