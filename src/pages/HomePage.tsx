import { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  Tooltip,
  XAxis,
} from 'recharts';
import {
  Heart,
  Footprints,
  Flame,
  Moon,
  Bluetooth,
  Smartphone,
  Watch,
  ChevronRight,
  Mic,
  RefreshCw,
  Dumbbell,
  Play,
  Utensils,
  ShieldPlus,
  Swords,
  BarChart3,
  Droplets,
  Sparkles,
  Users,
  Box,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { todayDateStr } from '../types';
import { RingProgress } from '../components/RingProgress';
import { DepthMode, Spatial8DCard } from '../components/Spatial8DCard';
import { HoloAvatar10D } from '../components/HoloAvatar10D';
import { JarvisHoloOrb } from '../components/JarvisHoloOrb';
import { MARTIAL_DISCIPLINES } from '../data/martialArts';
import { MORNING_SKINCARE_STEPS } from '../data/challenges';
import { askJarvisChat } from '../lib/api';
import { getStoredThemeId, getThemeOption, SiteThemeId } from '../lib/themes';

function MiniSparkline({ data, color, id }: { data: { v: number }[]; color: string; id: string }) {
  const safeData = data.length >= 2 ? data : [{ v: 0 }, { v: 0 }, { v: 0 }];
  return (
    <div className="h-10 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={safeData} margin={{ top: 2, right: 0, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.5} />
              <stop offset="100%" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <Area
            type="monotone"
            dataKey="v"
            stroke={color}
            strokeWidth={2}
            fill={`url(#${id})`}
            dot={false}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function BodySilhouetteSvg() {
  return (
    <svg
      viewBox="0 0 80 150"
      className="w-16 h-28 shrink-0"
      style={{ filter: 'drop-shadow(0 0 14px rgba(var(--accent-rgb), 0.56))' }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="bodyWireDynamic10" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" style={{ stopColor: 'var(--accent-bright)' }} />
          <stop offset="52%" style={{ stopColor: 'var(--accent)' }} />
          <stop offset="100%" style={{ stopColor: 'var(--accent-2)' }} />
        </linearGradient>
      </defs>
      <circle
        cx="40"
        cy="18"
        r="9"
        style={{ fill: 'rgba(var(--accent-rgb), 0.16)' }}
        stroke="url(#bodyWireDynamic10)"
        strokeWidth="1.6"
      />
      <path
        d="M24 35 C24 31 32 29 40 29 C48 29 56 31 56 35 L60 72 L53 74 L50 48 L48 80 L52 138 L43 138 L40 94 L37 138 L28 138 L32 80 L30 48 L27 74 L20 72 Z"
        style={{ fill: 'rgba(var(--accent-rgb), 0.15)' }}
        stroke="url(#bodyWireDynamic10)"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <line x1="40" y1="30" x2="40" y2="90" style={{ stroke: 'rgba(var(--accent-2-rgb), 0.65)' }} strokeDasharray="3 3" strokeWidth="1" />
      <line x1="27" y1="49" x2="53" y2="49" style={{ stroke: 'rgba(var(--accent-rgb), 0.55)' }} strokeWidth="0.9" />
      <line x1="31" y1="67" x2="49" y2="67" style={{ stroke: 'rgba(var(--accent-2-rgb), 0.55)' }} strokeWidth="0.9" />
      <ellipse cx="40" cy="142" rx="22" ry="3.5" style={{ fill: 'rgba(var(--accent-rgb), 0.34)' }} />
    </svg>
  );
}

export function HomePage() {
  const {
    profile,
    bodyLogs,
    mealLogs,
    workouts,
    martialMap,
    skincareLogs,
    devices,
    communityPosts,
    leaderboard,
    setActivePage,
    quickAddWater,
    buildJarvisContext,
    showToast,
  } = useApp();

  const [aiBrief, setAiBrief] = useState<string>('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [depthMode, setDepthMode] = useState<DepthMode>('hyper');
  const [themeId, setThemeId] = useState<SiteThemeId>(() => getStoredThemeId());

  useEffect(() => {
    const onTheme = (e: Event) => {
      setThemeId((e as CustomEvent<SiteThemeId>).detail);
    };
    window.addEventListener('onepiece-theme-change', onTheme);
    return () => window.removeEventListener('onepiece-theme-change', onTheme);
  }, []);

  const theme = getThemeOption(themeId);

  const today = todayDateStr();
  const latestBody = bodyLogs[0];
  const todayBody = bodyLogs.find((b) => b.date === today) ?? latestBody;
  const todayMeals = mealLogs.filter((m) => m.date === today);

  const waterToday = todayBody?.hydrationL ?? 0;
  const waterGoal = profile?.dailyWaterTargetL ?? 3.2;
  const caloriesLoggedToday = Math.round(todayMeals.reduce((s, m) => s + m.calories, 0));
  const proteinToday = Math.round(todayMeals.reduce((s, m) => s + m.proteinG, 0));
  const firstName = (profile?.displayName || 'Athlete').split(' ')[0];

  const chronologicalBody = useMemo(
    () => [...bodyLogs].reverse().slice(-10),
    [bodyLogs],
  );
  const hrSeries = chronologicalBody
    .filter((b) => b.restingHr !== undefined && b.restingHr > 0)
    .map((b) => ({ v: b.restingHr as number }));
  const sleepSeries = chronologicalBody
    .filter((b) => b.sleepHours !== undefined && b.sleepHours > 0)
    .map((b) => ({ v: b.sleepHours as number }));

  const stepsCount = latestBody?.steps ?? null;
  const stepsPct = stepsCount !== null ? Math.min(100, Math.round((stepsCount / 10000) * 100)) : 0;

  const calDisplay =
    todayBody?.caloriesBurned !== undefined
      ? { value: todayBody.caloriesBurned.toLocaleString(), sub: 'Kcal Burned', raw: todayBody.caloriesBurned }
      : caloriesLoggedToday > 0
        ? { value: caloriesLoggedToday.toLocaleString(), sub: 'Kcal Logged', raw: caloriesLoggedToday }
        : { value: '--', sub: 'Kcal', raw: 0 };
  const calGoal = profile?.dailyCalorieTarget ?? 2400;
  const calPct = calDisplay.raw > 0 ? Math.min(100, Math.round((calDisplay.raw / calGoal) * 100)) : 0;

  const weeklyActivity = useMemo(() => {
    const days: { label: string; date: string; minutes: number; count: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-US', { weekday: 'short' });
      const dayWorkouts = workouts.filter((w) => w.date === iso);
      const minutes = dayWorkouts.reduce((sum, w) => sum + w.durationMin, 0);
      days.push({ label, date: iso, minutes, count: dayWorkouts.length });
    }
    return days;
  }, [workouts]);

  const weeklyWorkoutCount = weeklyActivity.reduce((s, d) => s + d.count, 0);
  const weeklyGoalTarget = 6;
  const weeklyGoalPct = Math.min(100, Math.round((weeklyWorkoutCount / weeklyGoalTarget) * 100));

  const heightCm = latestBody?.heightCm ?? profile?.heightCm;
  const weightKg = latestBody?.weightKg;
  const bmi =
    heightCm && weightKg && heightCm > 0
      ? Number((weightKg / Math.pow(heightCm / 100, 2)).toFixed(1))
      : null;

  const connectedDevices = devices.filter((d) => d.status === 'connected');
  const displayDevices = connectedDevices.length > 0 ? connectedDevices : devices;

  const morningSkinToday = skincareLogs.find((s) => s.date === today && s.period === 'morning');
  const enrolledMartial = MARTIAL_DISCIPLINES.filter((d) => martialMap[d.id]?.enrolled);

  const handleRefreshBrief = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const reply = await askJarvisChat({
        message:
          'Give me a punchy 2-sentence daily check-in based only on my logged data: one highlight or honest observation, and one practical next step for today.',
        history: [],
        userContext: buildJarvisContext(),
        topic: 'daily_brief',
      });
      setAiBrief(reply);
      showToast('JARVIS brief updated.');
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to reach JARVIS right now.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-4 cyber-8d-stage">
      {/* Compact Welcome & 10D Depth Controls Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/45 bg-black/65 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-200">
            <Box className="w-3.5 h-3.5 text-emerald-300" />
            10D Hologram Arena
          </div>
          <span className="text-xs text-zinc-300">
            Welcome back, <strong className="text-white">{firstName}</strong>
            <span className="mx-1.5 text-zinc-600">·</span>
            <span className="text-emerald-300/90 tabular-nums">
              {waterToday.toFixed(1)}L / {waterGoal}L water
            </span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => void quickAddWater(0.25)}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/18 border border-emerald-400/45 text-emerald-100 text-[10px] font-semibold hover:bg-emerald-500/28 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Droplets className="w-3 h-3" />
            +250 ml
          </button>
          <div
            role="group"
            aria-label="Dashboard 10D depth mode"
            className="inline-flex items-center rounded-full border border-emerald-400/35 bg-black/65 p-0.5 text-[10px] font-semibold"
          >
            {(['hyper', 'subtle', 'off'] as DepthMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setDepthMode(mode)}
                className={`px-2.5 py-0.5 rounded-full transition-all cursor-pointer ${
                  depthMode === mode
                    ? 'cyber-btn-glow text-black font-bold'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {mode === 'hyper' ? '10D Max' : mode === 'subtle' ? 'Soft' : 'Flat'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* =====================================================================
          3-COLUMN 10D HOLOGRAM ARENA (Matches Provided Futuristic HUD Image)
          Left: Live Vitals / Daily Activity / Calories
          Center: Real 360° Interactive 3D Human Avatar + Orbiting Rings
          Right: Sleep Quality / Device Connect / Voice-Reactive JARVIS AI
          ===================================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* LEFT FLOATING STACK */}
        <div className="xl:col-span-3 flex flex-col gap-3.5 justify-between">
          <Spatial8DCard
            as="button"
            depthMode={depthMode}
            phaseOffset={0.3}
            onClick={() => setActivePage('body')}
            className="cyber-panel p-4 flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold tracking-[0.12em] uppercase text-emerald-200">
                Live Vitals
              </span>
              <span className="text-[10px] font-mono text-zinc-400">Resting HR</span>
            </div>
            <div className="flex items-center gap-3">
              <div
                className="w-11 h-11 rounded-full border border-emerald-300/50 bg-emerald-400/15 flex items-center justify-center shrink-0"
                style={{ boxShadow: `0 0 18px rgba(var(--accent-rgb), 0.25)` }}
              >
                <Heart className="w-5 h-5 text-emerald-300" />
              </div>
              <div className="min-w-0">
                <div className="font-display text-3xl font-bold text-white tabular-nums leading-none">
                  {latestBody?.restingHr ?? '--'}
                </div>
                <span className="text-[11px] text-emerald-200/80">BPM</span>
              </div>
            </div>
            <MiniSparkline data={hrSeries} color={theme.accentHex} id="hudHrSpark" />
          </Spatial8DCard>

          <Spatial8DCard
            as="button"
            depthMode={depthMode}
            phaseOffset={1.2}
            onClick={() => setActivePage('body')}
            className="cyber-panel p-4 flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold tracking-[0.12em] uppercase text-emerald-200">
                Daily Activity
              </span>
              <span className="text-[10px] font-mono text-emerald-300 tabular-nums">
                {stepsCount !== null ? `${stepsPct}% goal` : 'Unlogged'}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div
                className="w-11 h-11 rounded-full border border-teal-300/45 bg-teal-400/15 flex items-center justify-center shrink-0"
                style={{ boxShadow: `0 0 18px rgba(var(--accent-2-rgb), 0.25)` }}
              >
                <Footprints className="w-5 h-5 text-teal-300" />
              </div>
              <div className="min-w-0">
                <div className="font-display text-3xl font-bold text-white tabular-nums leading-none">
                  {stepsCount !== null ? stepsCount.toLocaleString() : '--'}
                </div>
                <span className="text-[11px] text-emerald-200/80">Steps</span>
              </div>
            </div>
            <div className="h-2 w-full rounded-full bg-black/70 border border-white/10 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${stepsPct}%`,
                  background: `linear-gradient(90deg, var(--accent) 0%, var(--accent-2) 100%)`,
                  boxShadow: `0 0 12px ${theme.accentHex}`,
                }}
              />
            </div>
          </Spatial8DCard>

          <Spatial8DCard
            as="button"
            depthMode={depthMode}
            phaseOffset={2.1}
            onClick={() => setActivePage('diet')}
            className="cyber-panel p-4 flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold tracking-[0.12em] uppercase text-emerald-200">
                Calories
              </span>
              <span className="text-[10px] font-mono text-amber-300 tabular-nums">
                {calDisplay.raw > 0 ? `${calPct}% of ${calGoal}` : 'Log meal / watch'}
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full border border-amber-400/50 bg-amber-500/15 flex items-center justify-center shrink-0">
                <Flame className="w-5 h-5 text-amber-400" />
              </div>
              <div className="min-w-0">
                <div className="font-display text-3xl font-bold text-white tabular-nums leading-none">
                  {calDisplay.value}
                </div>
                <span className="text-[11px] text-emerald-200/80">{calDisplay.sub}</span>
              </div>
            </div>
            <div className="h-2 w-full rounded-full bg-black/70 border border-white/10 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${calPct}%`,
                  background: 'linear-gradient(90deg, #f59e0b 0%, #fb7185 100%)',
                }}
              />
            </div>
          </Spatial8DCard>
        </div>

        {/* CENTER 10D 360° HOLOGRAM AVATAR STAGE */}
        <section className="xl:col-span-6 relative rounded-2xl border border-emerald-400/35 overflow-hidden bg-black/55 shadow-[0_0_48px_rgba(var(--accent-rgb),0.12)]">
          {/* Subtle atmospheric backdrop derived from user-provided HUD image (heavily feathered, zero baked text) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 cyber-hero-mask opacity-30 transition-[filter] duration-500"
            style={{ filter: theme.heroFilter }}
          >
            <img
              src="/assets/aistudio/One_Piece_Futuristic_Fitness_HUD_7ab6b4eb.png"
              alt=""
              className="w-full h-full object-cover scale-[1.55] object-[50%_38%]"
            />
          </div>

          <HoloAvatar10D onOpenFullTrainer={() => setActivePage('workout')} />
        </section>

        {/* RIGHT FLOATING STACK */}
        <div className="xl:col-span-3 flex flex-col gap-3.5 justify-between">
          <Spatial8DCard
            as="button"
            depthMode={depthMode}
            phaseOffset={0.8}
            onClick={() => setActivePage('recovery')}
            className="cyber-panel p-4 flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold tracking-[0.12em] uppercase text-emerald-200">
                Sleep Quality
              </span>
              <span className="text-[10px] font-mono text-zinc-400">Latest Log</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full border border-teal-300/45 bg-teal-400/15 flex items-center justify-center shrink-0">
                <Moon className="w-5 h-5 text-teal-300" />
              </div>
              <div className="min-w-0">
                <div className="font-display text-3xl font-bold text-white tabular-nums leading-none">
                  {latestBody?.sleepHours !== undefined ? `${latestBody.sleepHours}h` : '--'}
                </div>
                <span className="text-[11px] text-emerald-200/80">Duration</span>
              </div>
            </div>
            <MiniSparkline data={sleepSeries} color={theme.accent2Hex} id="hudSleepSpark" />
          </Spatial8DCard>

          <Spatial8DCard
            depthMode={depthMode}
            phaseOffset={1.7}
            className="cyber-panel p-4 flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold tracking-[0.12em] uppercase text-emerald-200">
                Device Connect
              </span>
              <span
                className={`text-[10px] font-semibold ${
                  connectedDevices.length > 0 ? 'text-emerald-300' : 'text-zinc-400'
                }`}
              >
                {connectedDevices.length > 0 ? `${connectedDevices.length} Linked` : 'Standby'}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2.5">
              <div className="min-w-0 flex-1 space-y-2 text-[11px]">
                {displayDevices.length === 0 ? (
                  <>
                    <div className="flex items-center gap-2">
                      <Smartphone className="w-4 h-4 text-teal-300 shrink-0" />
                      <span className="text-zinc-200 truncate">Android Phone</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Watch className="w-4 h-4 text-emerald-300 shrink-0" />
                      <span className="text-zinc-400 truncate">No watch linked</span>
                    </div>
                  </>
                ) : (
                  displayDevices.slice(0, 2).map((dev) => (
                    <div key={dev.id ?? dev.label} className="flex items-center gap-2">
                      {dev.provider.toLowerCase().includes('phone') ||
                      dev.provider.toLowerCase().includes('android') ||
                      dev.provider.toLowerCase().includes('health') ? (
                        <Smartphone className="w-4 h-4 text-teal-300 shrink-0" />
                      ) : (
                        <Watch className="w-4 h-4 text-emerald-300 shrink-0" />
                      )}
                      <span className="text-white font-medium truncate">{dev.label}</span>
                    </div>
                  ))
                )}
              </div>
              <button
                type="button"
                onClick={() => setActivePage('connect')}
                aria-label="Open Bluetooth and Smartwatch Connect"
                className="w-12 h-12 rounded-full border border-emerald-400/50 bg-emerald-400/12 flex items-center justify-center shrink-0 cursor-pointer hover:bg-emerald-400/24 transition-colors"
                style={{ boxShadow: `0 0 18px rgba(var(--accent-rgb), 0.28)` }}
              >
                <Bluetooth className="w-6 h-6 text-emerald-200" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setActivePage('connect')}
              className="w-full inline-flex items-center justify-center gap-1 py-1.5 rounded-lg border border-emerald-400/45 bg-emerald-500/12 text-emerald-100 text-[11px] font-semibold hover:bg-emerald-500/24 cursor-pointer transition-colors"
            >
              Manage Devices
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </Spatial8DCard>

          <Spatial8DCard
            depthMode={depthMode}
            phaseOffset={2.6}
            className="cyber-panel p-4 flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold tracking-[0.12em] uppercase text-emerald-200">
                JARVIS AI
              </span>
              <button
                type="button"
                onClick={() => void handleRefreshBrief()}
                disabled={aiLoading}
                className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-300 hover:text-white disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`w-3 h-3 ${aiLoading ? 'animate-spin' : ''}`} />
                {aiBrief ? 'Refresh' : 'Brief'}
              </button>
            </div>

            <div className="flex items-center gap-3">
              <JarvisHoloOrb size={86} onOpenJarvis={() => setActivePage('jarvis')} />
              <div className="min-w-0 flex-1 space-y-2">
                <p className="text-[11px] text-emerald-100/90 leading-snug line-clamp-3">
                  {aiError ? (
                    <span className="text-red-300">{aiError}</span>
                  ) : aiBrief ? (
                    aiBrief
                  ) : (
                    <>Ready, {firstName}. Tap Mic React for voice hologram or speak now.</>
                  )}
                </p>
                <button
                  type="button"
                  onClick={() => setActivePage('jarvis')}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full cyber-btn-glow text-black text-[10px] font-bold cursor-pointer"
                >
                  <Mic className="w-3 h-3" />
                  Tap to Speak
                </button>
              </div>
            </div>
          </Spatial8DCard>
        </div>
      </div>

      {/* BOTTOM FLOATING HUD ROW: Your Progress | Quick Access | Body Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-3">
          <Spatial8DCard
            depthMode={depthMode}
            phaseOffset={0.9}
            className="cyber-panel p-4 flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-xs font-bold uppercase tracking-[0.12em] text-emerald-200">
                Your Progress
              </h3>
              <span className="text-[11px] font-mono text-emerald-300 tabular-nums">
                {weeklyWorkoutCount}/{weeklyGoalTarget}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <RingProgress
                value={weeklyGoalPct}
                max={100}
                size={80}
                label=""
                valueText={`${weeklyGoalPct}%`}
                sublabel="Weekly"
              />
              <div className="flex-1 h-20 min-w-0">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weeklyActivity} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
                    <XAxis dataKey="label" stroke={theme.accentHex} fontSize={9} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{
                        background: '#050814',
                        border: `1px solid ${theme.accentHex}`,
                        borderRadius: '8px',
                        fontSize: '11px',
                        color: '#ecfeff',
                      }}
                    />
                    <Bar dataKey="minutes" name="Minutes" fill={theme.accentHex} radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </Spatial8DCard>
        </div>

        <div className="lg:col-span-6">
          <Spatial8DCard
            depthMode={depthMode}
            phaseOffset={1.8}
            intensity={0.6}
            className="cyber-panel p-4 flex flex-col justify-between gap-2.5"
          >
            <h3 className="font-display text-xs font-bold tracking-[0.16em] uppercase text-center text-emerald-200">
              Quick Access
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
              {[
                { id: 'workout' as const, title: 'Workout', sub: 'Start Training', icon: Dumbbell },
                { id: 'workout' as const, title: '3D Trainer', sub: 'Explore Form', icon: Play },
                { id: 'diet' as const, title: 'Diet Plan', sub: 'Eat Smart', icon: Utensils },
                { id: 'recovery' as const, title: 'Recovery', sub: 'Rest & Heal', icon: ShieldPlus },
                { id: 'martial' as const, title: 'Martial Arts', sub: 'Train Hard', icon: Swords },
                { id: 'body' as const, title: 'Analytics', sub: 'Track Stats', icon: BarChart3 },
              ].map(({ id, title, sub, icon: Icon }) => (
                <button
                  key={title}
                  onClick={() => setActivePage(id)}
                  className="cyber-tile p-2.5 flex flex-col items-center text-center gap-1 cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-emerald-400/15 border border-emerald-300/40 flex items-center justify-center">
                    <Icon className="w-4 h-4 text-emerald-300" />
                  </div>
                  <span className="text-[11px] font-bold text-white leading-tight">{title}</span>
                  <span className="text-[9px] text-emerald-200/75 leading-tight">{sub}</span>
                </button>
              ))}
            </div>
          </Spatial8DCard>
        </div>

        <div className="lg:col-span-3">
          <Spatial8DCard
            depthMode={depthMode}
            phaseOffset={2.7}
            className="cyber-panel p-4 flex items-center justify-between gap-3"
          >
            <BodySilhouetteSvg />
            <div className="flex-1 min-w-0 space-y-1.5">
              <h3 className="font-display text-xs font-bold uppercase tracking-[0.12em] text-emerald-200">
                Body Stats
              </h3>
              <div className="space-y-1 text-xs tabular-nums">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-zinc-400">Weight</span>
                  <span className="font-bold text-white">{weightKg !== undefined ? `${weightKg} kg` : '--'}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-zinc-400">Body Fat</span>
                  <span className="font-bold text-white">
                    {latestBody?.bodyFatPct !== undefined ? `${latestBody.bodyFatPct}%` : '--'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-zinc-400">Muscle</span>
                  <span className="font-bold text-white">
                    {latestBody?.muscleMassKg !== undefined ? `${latestBody.muscleMassKg} kg` : '--'}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-zinc-400">BMI</span>
                  <span className="font-bold text-emerald-300">{bmi !== null ? bmi : '--'}</span>
                </div>
              </div>
            </div>
          </Spatial8DCard>
        </div>
      </div>

      {/* BELOW-THE-FOLD: Live Daily Summary Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <Spatial8DCard depthMode={depthMode} phaseOffset={0.4} intensity={0.55} className="cyber-panel-sm p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xs font-bold uppercase tracking-wide text-white flex items-center gap-1.5">
              <Dumbbell className="w-3.5 h-3.5 text-emerald-300" />
              Recent Training
            </h3>
            <button onClick={() => setActivePage('workout')} className="text-[11px] text-emerald-300 cursor-pointer">
              Open
            </button>
          </div>
          {workouts.length === 0 ? (
            <p className="text-xs text-zinc-400">No workouts logged yet. Start above or in 3D Trainer.</p>
          ) : (
            <div className="space-y-1">
              {workouts.slice(0, 3).map((w) => (
                <div key={w.id} className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-zinc-200 truncate">{w.title}</span>
                  <span className="font-mono text-emerald-300 tabular-nums shrink-0">{w.durationMin}m</span>
                </div>
              ))}
            </div>
          )}
        </Spatial8DCard>

        <Spatial8DCard depthMode={depthMode} phaseOffset={1.2} intensity={0.55} className="cyber-panel-sm p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xs font-bold uppercase tracking-wide text-white flex items-center gap-1.5">
              <Swords className="w-3.5 h-3.5 text-emerald-300" />
              Martial Arts
            </h3>
            <button onClick={() => setActivePage('martial')} className="text-[11px] text-emerald-300 cursor-pointer">
              Dojo
            </button>
          </div>
          {enrolledMartial.length === 0 ? (
            <p className="text-xs text-zinc-400">Enroll in any of 10 disciplines to track mastery.</p>
          ) : (
            <div className="space-y-1.5">
              {enrolledMartial.slice(0, 3).map((d) => {
                const lvl = martialMap[d.id]?.level ?? 1;
                return (
                  <div key={d.id} className="space-y-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-zinc-200">{d.name}</span>
                      <span className="font-mono text-emerald-300">Lv.{lvl}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-black/70 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${lvl * 20}%`,
                          background: 'linear-gradient(90deg, var(--accent) 0%, var(--accent-2) 100%)',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Spatial8DCard>

        <Spatial8DCard depthMode={depthMode} phaseOffset={2.0} intensity={0.55} className="cyber-panel-sm p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xs font-bold uppercase tracking-wide text-white flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-300" />
              Morning Skincare
            </h3>
            <button onClick={() => setActivePage('skincare')} className="text-[11px] text-emerald-300 cursor-pointer">
              Track
            </button>
          </div>
          <div className="space-y-1 text-xs">
            <p className="text-emerald-200/80 tabular-nums">
              {morningSkinToday?.completedSteps.length ?? 0}/{MORNING_SKINCARE_STEPS.length} AM · Protein: {proteinToday}g
            </p>
            {MORNING_SKINCARE_STEPS.slice(0, 2).map((step) => {
              const done = morningSkinToday?.completedSteps.includes(step) ?? false;
              return (
                <div key={step} className="flex justify-between gap-2">
                  <span className={done ? 'text-emerald-200' : 'text-zinc-400'}>{step}</span>
                  <span className={done ? 'text-emerald-300 font-semibold' : 'text-zinc-500'}>
                    {done ? 'Done' : 'Pending'}
                  </span>
                </div>
              );
            })}
          </div>
        </Spatial8DCard>

        <Spatial8DCard depthMode={depthMode} phaseOffset={2.8} intensity={0.55} className="cyber-panel-sm p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-xs font-bold uppercase tracking-wide text-white flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-emerald-300" />
              Crew Feed
            </h3>
            <button onClick={() => setActivePage('community')} className="text-[11px] text-emerald-300 cursor-pointer">
              All
            </button>
          </div>
          {communityPosts.length === 0 ? (
            <p className="text-xs text-zinc-400">
              No crew posts yet{leaderboard.length > 0 ? ` · ${leaderboard.length} on board` : ''}.
            </p>
          ) : (
            <div className="space-y-1">
              {communityPosts.slice(0, 2).map((post) => (
                <div key={post.id} className="text-xs">
                  <span className="font-semibold text-white">{post.authorName}: </span>
                  <span className="text-zinc-400 line-clamp-1">{post.text}</span>
                </div>
              ))}
            </div>
          )}
        </Spatial8DCard>
      </div>
    </div>
  );
}
