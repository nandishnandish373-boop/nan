import 'dotenv/config';
import express, { Request, Response } from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { WebSocketServer, WebSocket } from 'ws';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Shared Gemini client (Interactions API)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Dedicated v1beta client for TTS & Audio Transcription
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

// Dedicated v1beta client for Gemini Live real-time voice
const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const JARVIS_BASE_INSTRUCTION = `You are JARVIS, the intelligent personal AI body assistant inside ONE PIECE – Grand Line Ultimate Body OS.
Your role is to assist the user across their full lifestyle: muscle building, fat loss, daily nutrition (including Indian vegetarian and non-vegetarian foods), gym & home workouts, 10 martial arts disciplines, sleep & recovery, hydration, skincare, rest days, fatigue management, supplements education, and body progress tracking.

Safety and honesty rules:
- Explain recommendations in clear, simple, encouraging language.
- Never diagnose diseases, prescribe medical treatments, promise guaranteed transformations, or suggest stopping prescribed medication.
- Always treat consumer wearable numbers and photo-based calorie counts as estimates, not medical or laboratory measurements.
- Avoid extreme diets or unsafe calorie restrictions.
- For martial arts contact techniques and sparring, remind users to train under qualified coaching and use protective gear.
- When user context (goals, body logs, diet, workouts, recovery, preferences) is provided, tailor every recommendation directly to it. Do not invent measurements that were not provided.`;

function requireApiKey(res: Response): boolean {
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server. Please add it in Settings > Secrets.',
    });
    return false;
  }
  return true;
}

function formatErrorMessage(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'API key error from Gemini. Please verify your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Gemini API rate limit or quota reached. Please wait a moment and try again.',
    };
  }
  return { status: 500, message: raw || 'Upstream AI service error.' };
}

function safeJsonParse<T>(text: string | undefined, fallback: T): T {
  if (!text) return fallback;
  const cleaned = text
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    return fallback;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));
  app.use((_req: Request, res: Response, next) => {
    res.setHeader('Permissions-Policy', 'bluetooth=(self), microphone=(self), camera=(self)');
    next();
  });

  // Health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'one-piece-body-os' });
  });

  // 1. JARVIS Conversational AI (Text + Multimodal Food/Progress Image)
  app.post('/api/jarvis/chat', async (req: Request, res: Response) => {
    if (!requireApiKey(res)) return;
    try {
      const {
        message,
        history = [],
        userContext = '',
        imageBase64,
        imageMimeType,
        topic = 'general',
      } = req.body ?? {};

      if (typeof message !== 'string' || !message.trim()) {
        res.status(400).json({ error: 'Message is required.' });
        return;
      }

      const historyText = Array.isArray(history)
        ? history
            .slice(-10)
            .map((h: { role?: string; text?: string }) =>
              `${h.role === 'assistant' ? 'JARVIS' : 'User'}: ${String(h.text ?? '').slice(0, 800)}`
            )
            .join('\n')
        : '';

      const contextualPrompt = [
        userContext ? `USER PROFILE & LOGGED CONTEXT:\n${String(userContext).slice(0, 4000)}` : '',
        topic && topic !== 'general' ? `FOCUS TOPIC: ${String(topic)}` : '',
        historyText ? `RECENT CONVERSATION:\n${historyText}` : '',
        `CURRENT USER MESSAGE:\n${message.trim()}`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const input =
        imageBase64 && typeof imageBase64 === 'string'
          ? [
              {
                type: 'image' as const,
                mime_type: typeof imageMimeType === 'string' ? imageMimeType : 'image/jpeg',
                data: imageBase64,
              },
              {
                type: 'text' as const,
                text: `${contextualPrompt}\n\nNote: Carefully analyze the attached image. If it is food, estimate calories and macros clearly and explain uncertainty. If it is a workout or body-progress photo, give respectful, constructive coaching observations without medical diagnoses.`,
              },
            ]
          : contextualPrompt;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: JARVIS_BASE_INSTRUCTION,
        input,
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'JARVIS returned an empty response.' });
        return;
      }

      res.json({ reply });
    } catch (err) {
      const { status, message } = formatErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // 2. JARVIS Body Intelligence Analysis
  app.post('/api/jarvis/analyze-body', async (req: Request, res: Response) => {
    if (!requireApiKey(res)) return;
    try {
      const { snapshot } = req.body ?? {};
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: JARVIS_BASE_INSTRUCTION,
        input: `Perform a structured weekly body intelligence analysis using only the provided logged data (never invent missing measurements). Return strictly valid JSON.\n\nDATA SNAPSHOT:\n${JSON.stringify(snapshot ?? {}).slice(0, 6000)}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: { type: 'string' },
              whatIsWorking: { type: 'array', items: { type: 'string' } },
              needsImprovement: { type: 'array', items: { type: 'string' } },
              recoveryAssessment: { type: 'string' },
              nutritionPattern: { type: 'string' },
              weeklyComparison: { type: 'string' },
              actionPlan: { type: 'array', items: { type: 'string' } },
              disclaimer: { type: 'string' },
            },
            required: [
              'summary',
              'whatIsWorking',
              'needsImprovement',
              'recoveryAssessment',
              'nutritionPattern',
              'weeklyComparison',
              'actionPlan',
              'disclaimer',
            ],
          },
        },
      });

      const parsed = safeJsonParse(interaction.output_text, null);
      if (!parsed) {
        res.status(502).json({ error: 'Failed to parse body analysis response.' });
        return;
      }
      res.json({ report: parsed });
    } catch (err) {
      const { status, message } = formatErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // 3. Food Image Recognition & Calorie Estimation
  app.post('/api/jarvis/food-analyze', async (req: Request, res: Response) => {
    if (!requireApiKey(res)) return;
    try {
      const { imageBase64, imageMimeType, description = '', userGoal = '' } = req.body ?? {};
      if (!imageBase64 && !description.trim()) {
        res.status(400).json({ error: 'Please provide a food image or meal description.' });
        return;
      }

      const prompt = `Estimate nutritional breakdown for this meal${description ? `: ${description}` : ''}. ${userGoal ? `User goal: ${userGoal}.` : ''} Always explain portion uncertainty clearly and give realistic ranges. Return JSON.`;
      const input = imageBase64
        ? [
            {
              type: 'image' as const,
              mime_type: typeof imageMimeType === 'string' ? imageMimeType : 'image/jpeg',
              data: imageBase64,
            },
            { type: 'text' as const, text: prompt },
          ]
        : prompt;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: JARVIS_BASE_INSTRUCTION,
        input,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              mealName: { type: 'string' },
              isVeg: { type: 'boolean' },
              estimatedCalories: { type: 'number' },
              calorieRange: { type: 'string' },
              proteinG: { type: 'number' },
              carbsG: { type: 'number' },
              fatG: { type: 'number' },
              fiberG: { type: 'number' },
              detectedItems: { type: 'array', items: { type: 'string' } },
              uncertaintyNote: { type: 'string' },
              suggestion: { type: 'string' },
            },
            required: [
              'mealName',
              'isVeg',
              'estimatedCalories',
              'calorieRange',
              'proteinG',
              'carbsG',
              'fatG',
              'fiberG',
              'detectedItems',
              'uncertaintyNote',
              'suggestion',
            ],
          },
        },
      });

      const parsed = safeJsonParse(interaction.output_text, null);
      if (!parsed) {
        res.status(502).json({ error: 'Failed to parse nutrition estimate.' });
        return;
      }
      res.json({ analysis: parsed });
    } catch (err) {
      const { status, message } = formatErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // 4. Personalized Diet Plan & Grocery List
  app.post('/api/jarvis/diet-plan', async (req: Request, res: Response) => {
    if (!requireApiKey(res)) return;
    try {
      const { profile = {}, mode = 'daily', extraRequest = '' } = req.body ?? {};
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: JARVIS_BASE_INSTRUCTION,
        input: `Create a safe, realistic ${mode === 'weekly' ? '7-day overview' : 'daily'} Indian-friendly nutrition plan tailored to this profile: ${JSON.stringify(profile)}. ${extraRequest ? `Additional request: ${extraRequest}` : ''} Avoid extreme calorie deficits. Include practical substitutions and grocery list items.`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              dailyCalorieTarget: { type: 'number' },
              macroSplit: { type: 'string' },
              meals: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    slot: { type: 'string' },
                    name: { type: 'string' },
                    calories: { type: 'number' },
                    proteinG: { type: 'number' },
                    carbsG: { type: 'number' },
                    fatG: { type: 'number' },
                    fiberG: { type: 'number' },
                    substitution: { type: 'string' },
                  },
                  required: ['slot', 'name', 'calories', 'proteinG', 'carbsG', 'fatG', 'fiberG', 'substitution'],
                },
              },
              groceryList: { type: 'array', items: { type: 'string' } },
              coachNote: { type: 'string' },
            },
            required: ['title', 'dailyCalorieTarget', 'macroSplit', 'meals', 'groceryList', 'coachNote'],
          },
        },
      });

      const parsed = safeJsonParse(interaction.output_text, null);
      if (!parsed) {
        res.status(502).json({ error: 'Failed to parse generated diet plan.' });
        return;
      }
      res.json({ plan: parsed });
    } catch (err) {
      const { status, message } = formatErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // 5. Personalized Workout Generator
  app.post('/api/jarvis/workout-plan', async (req: Request, res: Response) => {
    if (!requireApiKey(res)) return;
    try {
      const {
        goal = 'muscle_building',
        level = 'intermediate',
        location = 'gym',
        split = 'push_pull_legs',
        durationMin = 50,
        equipment = 'Full gym',
        recoveryNote = '',
      } = req.body ?? {};

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: JARVIS_BASE_INSTRUCTION,
        input: `Generate a safe, structured workout session. Goal: ${goal}. Level: ${level}. Location: ${location}. Split: ${split}. Duration: ${durationMin} min. Equipment: ${equipment}. Recovery context: ${recoveryNote || 'normal'}. Include exercise alternatives and safety cues.`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              splitLabel: { type: 'string' },
              estimatedMinutes: { type: 'number' },
              warmup: { type: 'string' },
              exercises: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    name: { type: 'string' },
                    sets: { type: 'number' },
                    reps: { type: 'string' },
                    restSec: { type: 'number' },
                    alternative: { type: 'string' },
                    safetyCue: { type: 'string' },
                  },
                  required: ['name', 'sets', 'reps', 'restSec', 'alternative', 'safetyCue'],
                },
              },
              cooldown: { type: 'string' },
            },
            required: ['title', 'splitLabel', 'estimatedMinutes', 'warmup', 'exercises', 'cooldown'],
          },
        },
      });

      const parsed = safeJsonParse(interaction.output_text, null);
      if (!parsed) {
        res.status(502).json({ error: 'Failed to parse generated workout plan.' });
        return;
      }
      res.json({ workout: parsed });
    } catch (err) {
      const { status, message } = formatErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // 6. Natural Text-to-Speech via gemini-3.8-flash-lite-tts (Unary WAV)
  app.post('/api/jarvis/tts', async (req: Request, res: Response) => {
    if (!requireApiKey(res)) return;
    try {
      const { text, voice = 'Charon' } = req.body ?? {};
      if (typeof text !== 'string' || !text.trim()) {
        res.status(400).json({ error: 'Text is required for speech generation.' });
        return;
      }

      const trimmed = text.trim().slice(0, 1200);
      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text: trimmed,
            annotations: [
              {
                type: 'speech_metadata',
                style: 'Calm, confident, intelligent personal fitness coach',
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [{ language: 'en-US', voice: String(voice) }],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: 'No audio returned by TTS model.' });
        return;
      }

      res.json({ audioBase64: audio.data, mimeType: audio.mime_type || 'audio/wav' });
    } catch (err) {
      const { status, message } = formatErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // 7. Audio Transcription via gemini-3.5-transcribe
  app.post('/api/jarvis/transcribe', async (req: Request, res: Response) => {
    if (!requireApiKey(res)) return;
    try {
      const { audioBase64, mimeType = 'audio/webm' } = req.body ?? {};
      if (typeof audioBase64 !== 'string' || !audioBase64) {
        res.status(400).json({ error: 'Audio data is required.' });
        return;
      }

      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          {
            type: 'audio',
            data: audioBase64,
            mime_type: String(mimeType),
          },
          {
            type: 'text',
            text: 'Transcribe this spoken user command cleanly with no extra commentary.',
          },
        ],
        store: false,
      });

      res.json({ transcript: interaction.output_text?.trim() || '' });
    } catch (err) {
      const { status, message } = formatErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // 8. JARVIS 3D Exercise Trainer Command Controller
  app.post('/api/jarvis/trainer-command', async (req: Request, res: Response) => {
    if (!requireApiKey(res)) return;
    try {
      const { command, currentExerciseId = '', exercises = [] } = req.body ?? {};
      if (typeof command !== 'string' || !command.trim()) {
        res.status(400).json({ error: 'Command is required.' });
        return;
      }

      const catalogList = Array.isArray(exercises)
        ? exercises.map((e: { id?: string; name?: string; category?: string }) => `${e.id}: ${e.name} (${e.category})`).join('\n')
        : '';

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: `${JARVIS_BASE_INSTRUCTION}\nYou control the 3D Exercise Motion Trainer UI. Map the user's request to structured UI actions while giving a helpful, crisp coaching reply.`,
        input: `USER COMMAND: ${command.trim()}\nCURRENT EXERCISE ID: ${currentExerciseId}\nAVAILABLE EXERCISES:\n${catalogList}\n\nReturn strictly valid JSON controlling the 3D trainer. Only set action fields that the user asked to change (use empty string "" or 0 or null when unchanged).`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              reply: { type: 'string' },
              exerciseId: { type: 'string' },
              categoryFilter: { type: 'string' },
              cameraView: { type: 'string' },
              playbackState: { type: 'string' },
              speed: { type: 'number' },
              slowMotion: { type: 'string' },
              muscleHighlight: { type: 'string' },
            },
            required: ['reply', 'exerciseId', 'categoryFilter', 'cameraView', 'playbackState', 'speed', 'slowMotion', 'muscleHighlight'],
          },
        },
      });

      const parsed = safeJsonParse(interaction.output_text, null);
      if (!parsed) {
        res.status(502).json({ error: 'Failed to parse trainer command response.' });
        return;
      }
      res.json({ result: parsed });
    } catch (err) {
      const { status, message } = formatErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // === ONE PIECE CONNECT: Secure Expiring QR Pairing & Health Connect Bridge ===
  interface HealthSyncRecord {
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

  interface PairingSession {
    sessionId: string;
    tokenHash: string;
    syncKeyHash: string | null;
    uid: string;
    displayName: string;
    status: 'pending' | 'approved' | 'expired' | 'revoked';
    deviceName: string | null;
    platform: string | null;
    createdAt: number;
    expiresAt: number;
    lastSyncAt: string | null;
    pendingRecords: HealthSyncRecord[];
  }

  const pairingSessions = new Map<string, PairingSession>();
  const sha256 = (val: string) => crypto.createHash('sha256').update(val).digest('hex');
  const timingSafeEqualHex = (a: string, b: string) => {
    const ba = Buffer.from(a, 'hex');
    const bb = Buffer.from(b, 'hex');
    if (ba.length !== bb.length) return false;
    return crypto.timingSafeEqual(ba, bb);
  };
  const cleanupExpiredSessions = () => {
    const now = Date.now();
    for (const [id, s] of pairingSessions.entries()) {
      if (s.status === 'pending' && now > s.expiresAt) {
        s.status = 'expired';
      }
      if (now > s.createdAt + 24 * 60 * 60 * 1000) {
        pairingSessions.delete(id);
      }
    }
  };

  // 9. Create temporary QR pairing token (5-minute TTL)
  app.post('/api/connect/pair/create', (req: Request, res: Response) => {
    cleanupExpiredSessions();
    const { uid, displayName } = req.body ?? {};
    if (typeof uid !== 'string' || !uid.trim()) {
      res.status(401).json({ error: 'Authenticated user ID is required.' });
      return;
    }
    const sessionId = `op_${crypto.randomBytes(8).toString('hex')}`;
    const token = crypto.randomBytes(24).toString('base64url');
    const now = Date.now();
    const expiresAt = now + 5 * 60 * 1000;

    pairingSessions.set(sessionId, {
      sessionId,
      tokenHash: sha256(token),
      syncKeyHash: null,
      uid: uid.slice(0, 128),
      displayName: typeof displayName === 'string' ? displayName.slice(0, 80) : 'Athlete',
      status: 'pending',
      deviceName: null,
      platform: null,
      createdAt: now,
      expiresAt,
      lastSyncAt: null,
      pendingRecords: [],
    });

    const hostUrl =
      process.env.APP_URL ||
      `${req.headers['x-forwarded-proto'] || req.protocol}://${req.headers.host}`;
    const pairUrl = `${hostUrl.replace(/\/$/, '')}/?pairSession=${encodeURIComponent(sessionId)}&pairToken=${encodeURIComponent(token)}`;

    res.json({
      sessionId,
      token,
      pairUrl,
      expiresAt,
    });
  });

  // 10. Poll pairing status (read-only metadata, never leaks token/syncKey)
  app.get('/api/connect/pair/status', (req: Request, res: Response) => {
    cleanupExpiredSessions();
    const sessionId = String(req.query.sessionId || '');
    const uid = String(req.query.uid || '');
    const s = pairingSessions.get(sessionId);
    if (!s || (uid && s.uid !== uid)) {
      res.status(404).json({ error: 'Pairing session not found or expired.' });
      return;
    }
    res.json({
      sessionId: s.sessionId,
      status: s.status,
      deviceName: s.deviceName,
      platform: s.platform,
      expiresAt: s.expiresAt,
      lastSyncAt: s.lastSyncAt,
      pendingRecordsCount: s.pendingRecords.length,
    });
  });

  // 11. Approve pairing from scanned Android phone / companion app
  app.post('/api/connect/pair/approve', (req: Request, res: Response) => {
    cleanupExpiredSessions();
    const { sessionId, token, deviceName = 'Android Phone', platform = 'android' } = req.body ?? {};
    if (typeof sessionId !== 'string' || typeof token !== 'string') {
      res.status(400).json({ error: 'sessionId and token are required.' });
      return;
    }
    const s = pairingSessions.get(sessionId);
    if (!s) {
      res.status(404).json({ error: 'Pairing session not found.' });
      return;
    }
    if (s.status !== 'pending' || Date.now() > s.expiresAt) {
      s.status = s.status === 'pending' ? 'expired' : s.status;
      res.status(410).json({ error: `Pairing session is ${s.status}. Generate a new QR code.` });
      return;
    }
    if (!timingSafeEqualHex(sha256(token), s.tokenHash)) {
      res.status(403).json({ error: 'Invalid pairing token.' });
      return;
    }
    const syncKey = crypto.randomBytes(24).toString('base64url');
    s.syncKeyHash = sha256(syncKey);
    s.status = 'approved';
    s.deviceName = String(deviceName).slice(0, 80);
    s.platform = String(platform).slice(0, 40);
    s.lastSyncAt = new Date().toISOString();

    res.json({
      approved: true,
      sessionId: s.sessionId,
      syncKey,
      deviceName: s.deviceName,
      platform: s.platform,
    });
  });

  // 12. Revoke pairing session / disconnect phone
  app.post('/api/connect/pair/revoke', (req: Request, res: Response) => {
    const { sessionId, uid } = req.body ?? {};
    const s = pairingSessions.get(String(sessionId || ''));
    if (!s || (uid && s.uid !== uid)) {
      res.status(404).json({ error: 'Session not found.' });
      return;
    }
    s.status = 'revoked';
    s.syncKeyHash = null;
    s.pendingRecords = [];
    res.json({ revoked: true });
  });

  // 13. Receive authorized Health Connect records from Android companion app
  app.post('/api/connect/health-connect/sync', (req: Request, res: Response) => {
    const { sessionId, syncKey, records = [] } = req.body ?? {};
    const s = pairingSessions.get(String(sessionId || ''));
    if (!s || s.status !== 'approved' || !s.syncKeyHash || typeof syncKey !== 'string') {
      res.status(401).json({ error: 'Valid approved pairing session and syncKey required.' });
      return;
    }
    if (!timingSafeEqualHex(sha256(syncKey), s.syncKeyHash)) {
      res.status(403).json({ error: 'Invalid syncKey.' });
      return;
    }
    const nowIso = new Date().toISOString();
    const list = Array.isArray(records) ? records.slice(0, 30) : [];
    const accepted: HealthSyncRecord[] = [];
    for (const r of list) {
      if (!r || typeof r !== 'object') continue;
      const dateStr =
        typeof r.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.date)
          ? r.date
          : nowIso.slice(0, 10);
      const clean: HealthSyncRecord = {
        date: dateStr,
        source: typeof r.source === 'string' ? r.source.slice(0, 60) : 'health_connect',
        syncedAt: nowIso,
      };
      if (Number.isFinite(Number(r.steps)) && Number(r.steps) >= 0) clean.steps = Math.round(Number(r.steps));
      if (Number.isFinite(Number(r.heartRate)) && Number(r.heartRate) >= 30 && Number(r.heartRate) <= 220) {
        clean.heartRate = Math.round(Number(r.heartRate));
      }
      if (Number.isFinite(Number(r.sleepHours)) && Number(r.sleepHours) >= 0 && Number(r.sleepHours) <= 24) {
        clean.sleepHours = Number(Number(r.sleepHours).toFixed(2));
      }
      if (Number.isFinite(Number(r.activeCalories)) && Number(r.activeCalories) >= 0) {
        clean.activeCalories = Math.round(Number(r.activeCalories));
      }
      if (Number.isFinite(Number(r.distanceKm)) && Number(r.distanceKm) >= 0) {
        clean.distanceKm = Number(Number(r.distanceKm).toFixed(2));
      }
      if (Number.isFinite(Number(r.workoutMinutes)) && Number(r.workoutMinutes) >= 0) {
        clean.workoutMinutes = Math.round(Number(r.workoutMinutes));
      }
      if (Number.isFinite(Number(r.weightKg)) && Number(r.weightKg) >= 20 && Number(r.weightKg) <= 300) {
        clean.weightKg = Number(Number(r.weightKg).toFixed(1));
      }
      accepted.push(clean);
    }
    s.pendingRecords.push(...accepted);
    if (s.pendingRecords.length > 60) s.pendingRecords = s.pendingRecords.slice(-60);
    s.lastSyncAt = nowIso;
    res.json({ accepted: accepted.length, lastSyncAt: nowIso });
  });

  // 14. Pull queued Health Connect records into web dashboard (clears pulled queue)
  app.post('/api/connect/health-connect/pull', (req: Request, res: Response) => {
    const { sessionId, uid } = req.body ?? {};
    const s = pairingSessions.get(String(sessionId || ''));
    if (!s || s.uid !== uid) {
      res.status(404).json({ error: 'Pairing session not found.' });
      return;
    }
    const pulled = s.pendingRecords;
    s.pendingRecords = [];
    res.json({ records: pulled, lastSyncAt: s.lastSyncAt });
  });

  // 15. JARVIS Connect AI Voice/Text Command Controller
  app.post('/api/jarvis/connect-command', async (req: Request, res: Response) => {
    if (!requireApiKey(res)) return;
    try {
      const { command, snapshot = {} } = req.body ?? {};
      if (typeof command !== 'string' || !command.trim()) {
        res.status(400).json({ error: 'Command is required.' });
        return;
      }

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        system_instruction: `${JARVIS_BASE_INSTRUCTION}\nYou control the ONE PIECE CONNECT device hub. NEVER invent heart rate, steps, sleep, battery, or connection status—only read values present in the snapshot. If a device is not connected or a metric is null, clearly say it is not available yet.`,
        input: `USER COMMAND: ${command.trim()}\nAUTHORIZED DEVICE & HEALTH SNAPSHOT:\n${JSON.stringify(snapshot).slice(0, 4500)}\n\nReturn strictly valid JSON with "reply" (crisp grounded coaching answer) and "action" (one of: "none", "scan_ble", "disconnect_ble", "create_qr", "sync_phone", "focus_hr", "focus_steps", "focus_sleep", "focus_recovery").`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              reply: { type: 'string' },
              action: { type: 'string' },
            },
            required: ['reply', 'action'],
          },
        },
      });

      const parsed = safeJsonParse(interaction.output_text, null);
      if (!parsed) {
        res.status(502).json({ error: 'Failed to parse JARVIS Connect response.' });
        return;
      }
      res.json({ result: parsed });
    } catch (err) {
      const { status, message } = formatErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // Vite dev middleware or static dist serving
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  const server = http.createServer(app);

  // WebSocket bridge for real-time JARVIS Voice via gemini-4-live
  const wss = new WebSocketServer({ server, path: '/api/jarvis/live' });

  wss.on('connection', async (clientWs: WebSocket) => {
    if (!process.env.GEMINI_API_KEY) {
      clientWs.send(
        JSON.stringify({
          type: 'error',
          error: 'GEMINI_API_KEY is missing on the server.',
        })
      );
      clientWs.close();
      return;
    }

    let liveSession: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    let closed = false;

    const sendSafe = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    try {
      liveSession = await liveAi.live.connect({
        model: 'gemini-4-live',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Charon' } },
          },
          inputAudioTranscription: {},
          outputAudioTranscription: {},
          systemInstruction: `${JARVIS_BASE_INSTRUCTION}\nRespond concisely and naturally for live voice conversation (2–4 crisp sentences unless asked for detail).`,
        },
        callbacks: {
          onopen: () => {
            sendSafe({ type: 'ready' });
          },
          onmessage: (message: LiveServerMessage) => {
            const content = message.serverContent;
            if (content?.inputTranscription?.text) {
              sendSafe({ type: 'inputTranscript', text: content.inputTranscription.text });
            }
            if (content?.outputTranscription?.text) {
              sendSafe({ type: 'outputTranscript', text: content.outputTranscription.text });
            }
            for (const part of content?.modelTurn?.parts ?? []) {
              if (part.inlineData?.data) {
                sendSafe({ type: 'audio', data: part.inlineData.data });
              }
            }
            if (content?.interrupted) {
              sendSafe({ type: 'interrupted' });
            }
            if (content?.turnComplete) {
              sendSafe({ type: 'turnComplete' });
            }
          },
          onerror: (err: unknown) => {
            sendSafe({
              type: 'error',
              error: err instanceof Error ? err.message : 'Live voice session error.',
            });
          },
          onclose: () => {
            if (!closed) {
              sendSafe({ type: 'closed' });
            }
          },
        },
      });
    } catch (err) {
      sendSafe({
        type: 'error',
        error: err instanceof Error ? err.message : 'Failed to connect to Gemini Live.',
      });
      clientWs.close();
      return;
    }

    clientWs.on('message', (raw) => {
      if (!liveSession) return;
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          audio?: string;
          text?: string;
          context?: string;
        };
        if (msg.type === 'audio' && msg.audio) {
          liveSession.sendRealtimeInput({
            audio: { data: msg.audio, mimeType: 'audio/pcm;rate=16000' },
          });
        } else if (msg.type === 'text' && msg.text) {
          liveSession.sendRealtimeInput({ text: msg.text });
        } else if (msg.type === 'context' && msg.context) {
          liveSession.sendContextUpdate({
            systemInstruction: `${JARVIS_BASE_INSTRUCTION}\n\nCURRENT USER CONTEXT:\n${msg.context.slice(0, 2500)}\nRespond concisely and naturally for live voice conversation.`,
          });
        }
      } catch {
        // Ignore malformed frame
      }
    });

    clientWs.on('close', () => {
      closed = true;
      try {
        liveSession?.close();
      } catch {
        // Ignore close error
      }
    });
  });

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`ONE PIECE – Grand Line Ultimate Body OS listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
