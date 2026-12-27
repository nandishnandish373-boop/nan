import type {
  BodyAnalysisReport,
  FoodAnalysisResult,
  GeneratedDietPlan,
  GeneratedWorkoutPlan,
} from '../types';

async function postJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : `Request failed (${res.status})`);
  }
  return data as T;
}

export async function askJarvisChat(payload: {
  message: string;
  history: { role: string; text: string }[];
  userContext: string;
  imageBase64?: string;
  imageMimeType?: string;
  topic?: string;
}): Promise<string> {
  const res = await postJson<{ reply: string }>('/api/jarvis/chat', payload);
  return res.reply;
}

export async function analyzeBodyWithJarvis(snapshot: Record<string, unknown>): Promise<BodyAnalysisReport> {
  const res = await postJson<{ report: BodyAnalysisReport }>('/api/jarvis/analyze-body', { snapshot });
  return res.report;
}

export async function analyzeFoodWithJarvis(payload: {
  imageBase64?: string;
  imageMimeType?: string;
  description?: string;
  userGoal?: string;
}): Promise<FoodAnalysisResult> {
  const res = await postJson<{ analysis: FoodAnalysisResult }>('/api/jarvis/food-analyze', payload);
  return res.analysis;
}

export async function generateDietPlan(payload: {
  profile: Record<string, unknown>;
  mode: 'daily' | 'weekly';
  extraRequest?: string;
}): Promise<GeneratedDietPlan> {
  const res = await postJson<{ plan: GeneratedDietPlan }>('/api/jarvis/diet-plan', payload);
  return res.plan;
}

export async function generateWorkoutPlan(payload: {
  goal: string;
  level: string;
  location: string;
  split: string;
  durationMin: number;
  equipment: string;
  recoveryNote: string;
}): Promise<GeneratedWorkoutPlan> {
  const res = await postJson<{ workout: GeneratedWorkoutPlan }>('/api/jarvis/workout-plan', payload);
  return res.workout;
}

export async function synthesizeJarvisSpeech(text: string, voice = 'Charon'): Promise<{ audioBase64: string; mimeType: string }> {
  return postJson('/api/jarvis/tts', { text, voice });
}

export async function transcribeAudioClip(audioBase64: string, mimeType: string): Promise<string> {
  const res = await postJson<{ transcript: string }>('/api/jarvis/transcribe', { audioBase64, mimeType });
  return res.transcript;
}

export interface TrainerCommandResult {
  reply: string;
  exerciseId: string;
  categoryFilter: string;
  cameraView: string;
  playbackState: string;
  speed: number;
  slowMotion: string;
  muscleHighlight: string;
}

export async function sendTrainerCommand(payload: {
  command: string;
  currentExerciseId: string;
  exercises: { id: string; name: string; category: string }[];
}): Promise<TrainerCommandResult> {
  const res = await postJson<{ result: TrainerCommandResult }>('/api/jarvis/trainer-command', payload);
  return res.result;
}

export interface PairingSessionCreated {
  sessionId: string;
  token: string;
  pairUrl: string;
  expiresAt: number;
}

export interface PairingSessionStatus {
  sessionId: string;
  status: 'pending' | 'approved' | 'expired' | 'revoked';
  deviceName: string | null;
  platform: string | null;
  expiresAt: number;
  lastSyncAt: string | null;
  pendingRecordsCount: number;
}

export interface HealthConnectRecord {
  date: string;
  steps?: number;
  heartRate?: number;
  sleepHours?: number;
  activeCalories?: number;
  distanceKm?: number;
  workoutMinutes?: number;
  weightKg?: number;
  source: string;
  syncedAt: string;
}

export async function createPairingSession(uid: string, displayName: string): Promise<PairingSessionCreated> {
  return postJson('/api/connect/pair/create', { uid, displayName });
}

export async function getPairingSessionStatus(sessionId: string, uid: string): Promise<PairingSessionStatus> {
  const res = await fetch(
    `/api/connect/pair/status?sessionId=${encodeURIComponent(sessionId)}&uid=${encodeURIComponent(uid)}`
  );
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : `Status check failed (${res.status})`);
  }
  return data as PairingSessionStatus;
}

export async function approvePairingSession(payload: {
  sessionId: string;
  token: string;
  deviceName: string;
  platform?: string;
}): Promise<{ approved: boolean; sessionId: string; syncKey: string; deviceName: string; platform: string }> {
  return postJson('/api/connect/pair/approve', payload);
}

export async function revokePairingSession(sessionId: string, uid: string): Promise<{ revoked: boolean }> {
  return postJson('/api/connect/pair/revoke', { sessionId, uid });
}

export async function pullHealthConnectRecords(
  sessionId: string,
  uid: string
): Promise<{ records: HealthConnectRecord[]; lastSyncAt: string | null }> {
  return postJson('/api/connect/health-connect/pull', { sessionId, uid });
}

export interface ConnectCommandResult {
  reply: string;
  action:
    | 'none'
    | 'scan_ble'
    | 'disconnect_ble'
    | 'create_qr'
    | 'sync_phone'
    | 'focus_hr'
    | 'focus_steps'
    | 'focus_sleep'
    | 'focus_recovery';
}

export async function sendConnectCommand(payload: {
  command: string;
  snapshot: Record<string, unknown>;
}): Promise<ConnectCommandResult> {
  const res = await postJson<{ result: ConnectCommandResult }>('/api/jarvis/connect-command', payload);
  return res.result;
}


