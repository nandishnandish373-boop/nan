import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Moon, HeartPulse, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { todayDateStr } from '../types';
import { askJarvisChat } from '../lib/api';

export function RecoveryPage() {
  const { bodyLogs, workouts, addBodyLog, buildJarvisContext } = useApp();
  const [sleepHours, setSleepHours] = useState('7.5');
  const [sleepConsistency, setSleepConsistency] = useState('80');
  const [restingHr, setRestingHr] = useState('60');
  const [fatigueScore, setFatigueScore] = useState('4');
  const [sorenessScore, setSorenessScore] = useState('3');
  const [hydrationL, setHydrationL] = useState('2.8');

  const [advice, setAdvice] = useState('');
  const [loadingAdvice, setLoadingAdvice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const chartData = useMemo(
    () =>
      [...bodyLogs]
        .filter((b) => b.sleepHours !== undefined || b.fatigueScore !== undefined || b.restingHr !== undefined)
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(-14),
    [bodyLogs]
  );

  const recentWorkouts7d = useMemo(() => {
    const now = Date.now();
    return workouts.filter((w) => (now - new Date(w.date).getTime()) / 86400000 <= 7);
  }, [workouts]);

  const avgIntensity = recentWorkouts7d.length
    ? (recentWorkouts7d.reduce((s, w) => s + w.intensity, 0) / recentWorkouts7d.length).toFixed(1)
    : '—';

  const handleSaveCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    await addBodyLog({
      date: todayDateStr(),
      sleepHours: Number(sleepHours) || undefined,
      sleepConsistencyScore: Number(sleepConsistency) || undefined,
      restingHr: Number(restingHr) || undefined,
      fatigueScore: Number(fatigueScore) || undefined,
      sorenessScore: Number(sorenessScore) || undefined,
      hydrationL: Number(hydrationL) || undefined,
      source: 'manual',
    });
  };

  const handleAskRecovery = async () => {
    setLoadingAdvice(true);
    setError(null);
    try {
      const reply = await askJarvisChat({
        message:
          'Analyze my recent sleep duration, consistency, resting heart rate, fatigue, muscle soreness, hydration, and past 7-day workout load. Tell me clearly whether I should train hard, train light, or take a rest day today.',
        history: [],
        userContext: buildJarvisContext(),
        topic: 'recovery',
      });
      setAdvice(reply);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to analyze recovery right now.');
    } finally {
      setLoadingAdvice(false);
    }
  };

  const latest = bodyLogs[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white tracking-tight">
            Recovery & Sleep Intelligence
          </h1>
          <p className="text-sm text-zinc-400">
            Monitor fatigue, soreness, sleep consistency, resting heart rate, and weekly load
          </p>
        </div>
        <button
          onClick={() => void handleAskRecovery()}
          disabled={loadingAdvice}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 disabled:opacity-50 cursor-pointer whitespace-nowrap"
        >
          <Sparkles className="w-4 h-4" />
          {loadingAdvice ? 'Analyzing...' : 'Ask JARVIS About Recovery'}
        </button>
      </div>

      {/* KPI Strip */}
      <div className="glass-panel rounded-2xl p-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <div>
          <p className="text-xs text-zinc-400">Last Sleep</p>
          <p className="font-mono text-xl font-semibold text-white tabular-nums">
            {latest?.sleepHours ?? '—'}
            {latest?.sleepHours !== undefined && <span className="text-xs text-emerald-400 font-sans"> h</span>}
          </p>
        </div>
        <div>
          <p className="text-xs text-zinc-400">Consistency</p>
          <p className="font-mono text-xl font-semibold text-white tabular-nums">
            {latest?.sleepConsistencyScore ?? '—'}
            {latest?.sleepConsistencyScore !== undefined && <span className="text-xs text-emerald-400 font-sans">%</span>}
          </p>
        </div>
        <div>
          <p className="text-xs text-zinc-400">Resting HR</p>
          <p className="font-mono text-xl font-semibold text-white tabular-nums">
            {latest?.restingHr ?? '—'}
            {latest?.restingHr !== undefined && <span className="text-xs text-emerald-400 font-sans"> bpm</span>}
          </p>
        </div>
        <div>
          <p className="text-xs text-zinc-400">Workouts (7d)</p>
          <p className="font-mono text-xl font-semibold text-white tabular-nums">{recentWorkouts7d.length}</p>
        </div>
        <div>
          <p className="text-xs text-zinc-400">Avg Intensity</p>
          <p className="font-mono text-xl font-semibold text-white tabular-nums">{avgIntensity}</p>
        </div>
        <div>
          <p className="text-xs text-zinc-400">Fatigue / Sore</p>
          <p className="font-mono text-xl font-semibold text-amber-300 tabular-nums">
            {latest?.fatigueScore ?? '—'} / {latest?.sorenessScore ?? '—'}
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">{error}</div>
      )}
      {advice && (
        <div className="glass-panel rounded-2xl p-6 space-y-2">
          <h2 className="font-display text-lg font-semibold text-white">JARVIS Recovery Guidance</h2>
          <p className="text-sm text-zinc-200 leading-relaxed whitespace-pre-wrap">{advice}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form onSubmit={handleSaveCheckIn} className="lg:col-span-5 glass-panel rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Moon className="w-4 h-4 text-emerald-400" />
            <h2 className="font-display text-base font-semibold text-white">Daily Recovery Check-In</h2>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-zinc-400">Sleep duration (h)</span>
              <input type="number" step="0.1" min={0} max={24} value={sleepHours} onChange={(e) => setSleepHours(e.target.value)} className="w-full rounded-lg bg-black/50 border border-emerald-500/20 px-3 py-2 text-sm text-white tabular-nums" />
            </label>
            <label className="space-y-1">
              <span className="text-zinc-400">Consistency (0–100)</span>
              <input type="number" min={0} max={100} value={sleepConsistency} onChange={(e) => setSleepConsistency(e.target.value)} className="w-full rounded-lg bg-black/50 border border-emerald-500/20 px-3 py-2 text-sm text-white tabular-nums" />
            </label>
            <label className="space-y-1">
              <span className="text-zinc-400">Resting HR (bpm)</span>
              <input type="number" min={30} max={200} value={restingHr} onChange={(e) => setRestingHr(e.target.value)} className="w-full rounded-lg bg-black/50 border border-emerald-500/20 px-3 py-2 text-sm text-white tabular-nums" />
            </label>
            <label className="space-y-1">
              <span className="text-zinc-400">Hydration (L)</span>
              <input type="number" step="0.1" min={0} max={15} value={hydrationL} onChange={(e) => setHydrationL(e.target.value)} className="w-full rounded-lg bg-black/50 border border-emerald-500/20 px-3 py-2 text-sm text-white tabular-nums" />
            </label>
            <label className="space-y-1">
              <span className="text-zinc-400">Fatigue (1–10)</span>
              <input type="number" min={1} max={10} value={fatigueScore} onChange={(e) => setFatigueScore(e.target.value)} className="w-full rounded-lg bg-black/50 border border-emerald-500/20 px-3 py-2 text-sm text-white tabular-nums" />
            </label>
            <label className="space-y-1">
              <span className="text-zinc-400">Muscle soreness (1–10)</span>
              <input type="number" min={1} max={10} value={sorenessScore} onChange={(e) => setSorenessScore(e.target.value)} className="w-full rounded-lg bg-black/50 border border-emerald-500/20 px-3 py-2 text-sm text-white tabular-nums" />
            </label>
          </div>
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-emerald-500 text-black text-sm font-semibold hover:bg-emerald-400 cursor-pointer"
          >
            Save Recovery Check-In
          </button>
        </form>

        <div className="lg:col-span-7 glass-panel rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2">
            <HeartPulse className="w-4 h-4 text-emerald-400" />
            <h2 className="font-display text-base font-semibold text-white">Sleep & Fatigue Trends</h2>
          </div>
          {chartData.length === 0 ? (
            <p className="text-xs text-zinc-400 py-12 text-center">
              Save your first recovery check-in to plot trends here.
            </p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(52,211,153,0.08)" vertical={false} />
                  <XAxis dataKey="date" stroke="#71717a" fontSize={11} />
                  <YAxis stroke="#71717a" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      background: '#0d1412',
                      border: '1px solid rgba(52,211,153,0.25)',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                  <Line type="monotone" dataKey="sleepHours" name="Sleep (h)" stroke="#10b981" strokeWidth={2} />
                  <Line type="monotone" dataKey="fatigueScore" name="Fatigue (1-10)" stroke="#fbbf24" strokeWidth={2} />
                  <Line type="monotone" dataKey="sorenessScore" name="Soreness (1-10)" stroke="#f87171" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <p className="text-xs text-zinc-500">
        Note: Consumer wearable sleep and heart-rate values are lifestyle estimates, not clinical or medical measurements.
      </p>
    </div>
  );
}
