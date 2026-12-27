export interface ChallengeDefinition {
  id: string;
  title: string;
  category: 'workout' | 'martial_arts' | 'hydration' | 'recovery' | 'skincare';
  description: string;
  target: number;
  unit: string;
}

export const COMMUNITY_CHALLENGES: ChallengeDefinition[] = [
  { id: 'workouts_12', title: 'Grand Line Strength Month', category: 'workout', description: 'Complete 12 strength or home workout sessions this month.', target: 12, unit: 'sessions' },
  { id: 'martial_10', title: 'Ten Disciplines Flow', category: 'martial_arts', description: 'Log 10 martial arts practice sessions across any discipline.', target: 10, unit: 'sessions' },
  { id: 'hydration_7', title: '7-Day Hydration Streak', category: 'hydration', description: 'Meet your daily water target for 7 consecutive days.', target: 7, unit: 'days' },
  { id: 'sleep_7', title: 'Recovery First Week', category: 'recovery', description: 'Log 7 nights of restorative sleep (7h+ target).', target: 7, unit: 'nights' },
  { id: 'skincare_14', title: 'Consistent Care Routine', category: 'skincare', description: 'Check off morning or night skincare routines 14 times.', target: 14, unit: 'routines' },
];

export const MORNING_SKINCARE_STEPS = [
  'Gentle Face Wash',
  'Hydrating Toner / Essence',
  'Vitamin C or Antioxidant Serum',
  'Lightweight Moisturizer',
  'Broad-Spectrum Sunscreen (SPF 30–50+)',
];

export const NIGHT_SKINCARE_STEPS = [
  'Cleanser (Double cleanse if wearing heavy SPF)',
  'Soothing Toner',
  'Targeted Treatment / Niacinamide',
  'Barrier Repair Moisturizer',
  'Lip Balm',
];
