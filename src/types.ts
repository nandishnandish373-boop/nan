export type NavPageId =
  | 'home'
  | 'jarvis'
  | 'body'
  | 'diet'
  | 'workout'
  | 'martial'
  | 'recovery'
  | 'skincare'
  | 'connect'
  | 'community'
  | 'profile';

export type FitnessGoal =
  | 'muscle_building'
  | 'fat_loss'
  | 'recomposition'
  | 'martial_performance'
  | 'general_wellness';

export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';
export type DietPreference = 'vegetarian' | 'non_vegetarian' | 'eggetarian' | 'vegan';
export type BudgetLevel = 'budget' | 'moderate' | 'flexible';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'athlete';
export type UnitSystem = 'metric' | 'imperial';

export interface UserProfile {
  uid: string;
  displayName: string;
  email?: string;
  goal: FitnessGoal;
  experienceLevel?: ExperienceLevel;
  dietPreference: DietPreference;
  allergies?: string;
  budget?: BudgetLevel;
  activityLevel?: ActivityLevel;
  equipment?: string;
  heightCm?: number;
  targetWeightKg?: number;
  dailyCalorieTarget?: number;
  dailyProteinTarget?: number;
  dailyWaterTargetL?: number;
  unitSystem: UnitSystem;
  sharePublicProfile: boolean;
  shareOnLeaderboard: boolean;
  rememberGoalsForJarvis: boolean;
  jarvisNotes?: string;
  skincareReminderMorning?: string;
  skincareReminderNight?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BodyLog {
  id?: string;
  uid: string;
  date: string;
  heightCm?: number;
  weightKg?: number;
  bodyFatPct?: number;
  muscleMassKg?: number;
  waistCm?: number;
  chestCm?: number;
  armCm?: number;
  legCm?: number;
  restingHr?: number;
  sleepHours?: number;
  sleepConsistencyScore?: number;
  steps?: number;
  caloriesBurned?: number;
  hydrationL?: number;
  fatigueScore?: number;
  sorenessScore?: number;
  workoutPerformance?: number;
  source: 'manual' | 'wearable_import' | 'bluetooth_hr';
  createdAt?: unknown;
}

export interface MealLog {
  id?: string;
  uid: string;
  date: string;
  slot: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  name: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  isVeg: boolean;
  servingNote?: string;
  createdAt?: unknown;
}

export interface WorkoutLog {
  id?: string;
  uid: string;
  date: string;
  title: string;
  split: string;
  location: 'gym' | 'home' | 'outdoor';
  durationMin: number;
  intensity: number;
  totalVolumeKg?: number;
  exercisesSummary: string[];
  notes?: string;
  createdAt?: unknown;
}

export interface MartialProgress {
  uid: string;
  disciplineId: string;
  enrolled: boolean;
  level: number;
  sessionsCount: number;
  totalMinutes: number;
  completedTechniques: string[];
  lastPracticed?: string;
  notes?: string;
  updatedAt?: unknown;
}

export interface SkincareLog {
  id?: string;
  uid: string;
  date: string;
  period: 'morning' | 'night';
  completedSteps: string[];
  skinFeeling?: string;
  productNotes?: string;
  updatedAt?: unknown;
}

export interface JarvisMessage {
  id?: string;
  uid: string;
  role: 'user' | 'assistant';
  text: string;
  topic: string;
  hasImage: boolean;
  createdAt?: unknown;
}

export interface ConnectedDevice {
  id?: string;
  uid: string;
  provider: string;
  label: string;
  status: 'connected' | 'disconnected' | 'requires_native_app' | 'sync_error';
  lastSyncAt?: string;
  lastSummary?: string;
  updatedAt?: unknown;
}

export interface UserChallenge {
  uid: string;
  challengeId: string;
  title: string;
  progress: number;
  target: number;
  completed: boolean;
  updatedAt?: unknown;
}

export interface CommunityPost {
  id?: string;
  authorId: string;
  authorName: string;
  authorInitial: string;
  category: 'workout' | 'martial_arts' | 'nutrition' | 'recovery' | 'skincare' | 'milestone';
  text: string;
  likesCount: number;
  createdAt?: unknown;
}

export interface LeaderboardEntry {
  uid: string;
  displayName: string;
  initial: string;
  workoutsCount: number;
  martialSessions: number;
  streakDays: number;
  points: number;
  updatedAt?: unknown;
}

export interface BodyAnalysisReport {
  summary: string;
  whatIsWorking: string[];
  needsImprovement: string[];
  recoveryAssessment: string;
  nutritionPattern: string;
  weeklyComparison: string;
  actionPlan: string[];
  disclaimer: string;
}

export interface FoodAnalysisResult {
  mealName: string;
  isVeg: boolean;
  estimatedCalories: number;
  calorieRange: string;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  detectedItems: string[];
  uncertaintyNote: string;
  suggestion: string;
}

export interface GeneratedDietPlan {
  title: string;
  dailyCalorieTarget: number;
  macroSplit: string;
  meals: {
    slot: string;
    name: string;
    calories: number;
    proteinG: number;
    carbsG: number;
    fatG: number;
    fiberG: number;
    substitution: string;
  }[];
  groceryList: string[];
  coachNote: string;
}

export interface GeneratedWorkoutPlan {
  title: string;
  splitLabel: string;
  estimatedMinutes: number;
  warmup: string;
  exercises: {
    name: string;
    sets: number;
    reps: string;
    restSec: number;
    alternative: string;
    safetyCue: string;
  }[];
  cooldown: string;
}

export function todayDateStr(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatGoalLabel(goal: FitnessGoal): string {
  const map: Record<FitnessGoal, string> = {
    muscle_building: 'Muscle Building',
    fat_loss: 'Fat Loss',
    recomposition: 'Body Recomposition',
    martial_performance: 'Martial Performance',
    general_wellness: 'General Wellness',
  };
  return map[goal] ?? goal;
}
