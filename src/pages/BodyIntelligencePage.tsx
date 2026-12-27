import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Plus, BrainCircuit, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BodyAnalysisReport, todayDateStr } from '../types';
import { analyzeBodyWithJarvis } from '../lib/api';

type RangeKey = 'daily' | 'weekly' | 'monthly' | 'yearly';

export function BodyIntelligencePage() {
  const { bodyLogs, mealLogs, workouts, profile, addBodyLog } = useApp();
  const [range, setRange] = useState<RangeKey>('weekly');
  const [showForm, setShowForm] = useState(false);
  const [report, setReport] = useState<BodyAnalysisReport | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const [form, setForm] = useState({
    date: todayDateStr(),
    heightCm: profile?.heightCm ? String(profile.heightCm) : '',
    weightKg: '',
    bodyFatPct: '',
    muscleMassKg: '',
    waistCm: '',
    chestCm: '',
    armCm: '',
    legCm: '',
    restingHr: '',
    sleepHours: '',
    steps: '',
    caloriesBurned: '',
    hydrationL: '',
    workoutPerformance: '',
  });

  const latest = bodyLogs[0];
  const heightM = ((latest?.heightCm ?? profile?.heightCm) || 0) / 100;
  const bmi =
    latest?.weightKg && heightM > 0
      ? Number((latest.weightKg / (heightM * heightM)).toFixed(1))
      : null;

  const filteredLogs = useMemo(() => {
    const now = Date.now();
    const maxDays =
      range === 'daily' ? 1 : range === 'weekly' ? 7 : range === 'monthly' ? 31 : 365;
    return [...bodyLogs]
      .filter((b) => {
        const dt = new Date(b.date).getTime();
        return Number.isNaN(dt) || (now - dt) / 86400000 <= maxDays;
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [bodyLogs, range]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = (v: string) => (v.trim() === '' ? undefined : Number(v));
    await addBodyLog({
      date: form.date,
      heightCm: num(form.heightCm),
      weightKg: num(form.weightKg),
      bodyFatPct: num(form.bodyFatPct),
      muscleMassKg: num(form.muscleMassKg),
      waistCm: num(form.waistCm),
      chestCm: num(form.chestCm),
      armCm: num(form.armCm),
      legCm: num(form.legCm),
      restingHr: num(form.restingHr),
      sleepHours: num(form.sleepHours),
      steps: num(form.steps),
      caloriesBurned: num(form.caloriesBurned),
      hydrationL: num(form.hydrationL),
      workoutPerformance: num(form.workoutPerformance),
      source: 'manual',
    });
    setShowForm(false);
    setForm((prev) => ({
      ...prev,
      weightKg: '',
      bodyFatPct: '',
      muscleMassKg: '',
      waistCm: '',
      chestCm: '',
      armCm: '',
      legCm: '',
      restingHr: '',
      sleepHours: '',
      steps: '',
      caloriesBurned: '',
      hydrationL: '',
      workoutPerformance: '',
    }));
  };

  const runAiAnalysis = async () => {
    setAnalyzing(true);
    setAnalysisError(null);
    try {
      const snapshot = {
        profile: {
          goal: profile?.goal,
          dietPreference: profile?.dietPreference,
          dailyCalorieTarget: profile?.dailyCalorieTarget,
          dailyProteinTarget: profile?.dailyProteinTarget,
          dailyWaterTargetL: profile?.dailyWaterTargetL,
        },
        recentBodyLogs: bodyLogs.slice(0, 14),
        recentMealsCount: mealLogs.slice(0, 20).map((m) => ({
          date: m.date,
          cal: m.calories,
          proteinG: m.proteinG,
          fiberG: m.fiberG,
        })),
        recentWorkouts: workouts.slice(0, 12).map((w) => ({
          date: w.date,
          title: w.title,
          durationMin: w.durationMin,
          intensity: w.intensity,
        })),
      };
      const res = await analyzeBodyWithJarvis(snapshot);
      setReport(res);
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'Body analysis failed.');
    } finally {
      setAnalyzing(false);
    }
  };

  const statItems = [
    { label: 'Height', val: latest?.heightCm ?? profile?.heightCm, unit: 'cm' },
    { label: 'Weight', val: latest?.weightKg, unit: 'kg' },
    { label: 'BMI (Calculated)', val: bmi, unit: '' },
    { label: 'Body Fat', val: latest?.bodyFatPct, unit: '%' },
    { label: 'Muscle Mass', val: latest?.muscleMassKg, unit: 'kg' },
    { label: 'Waist', val: latest?.waistCm, unit: 'cm' },
    { label: 'Chest', val: latest?.chestCm, unit: 'cm' },
    { label: 'Arm', val: latest?.armCm, unit: 'cm' },
    { label: 'Leg', val: latest?.legCm, unit: 'cm' },
    { label: 'Resting HR', val: latest?.restingHr, unit: 'bpm' },
    { label: 'Sleep', val: latest?.sleepHours, unit: 'h' },
    { label: 'Steps', val: latest?.steps, unit: '' },
    { label: 'Calories Burned', val: latest?.caloriesBurned, unit: 'kcal' },
    { label: 'Hydration', val: latest?.hydrationL, unit: 'L' },
    { label: 'Performance', val: latest?.workoutPerformance, unit: '/100' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white tracking-tight">
            Body Intelligence
          </h1>
          <p className="text-sm text-zinc-400">
            Track measurements, vitals, and weekly trends with JARVIS analysis
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setShowForm((s) => !s)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Log Measurements
          </button>
          <button
            onClick={runAiAnalysis}
            disabled={analyzing}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 text-emerald-200 text-xs font-semibold hover:bg-emerald-500/20 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            <BrainCircuit className="w-4 h-4" />
            {analyzing ? 'Analyzing...' : 'Run JARVIS Analysis'}
          </button>
        </div>
      </div>

      {/* Manual Entry Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="glass-panel rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-lg font-semibold text-white">New Manual Entry</h2>
          <p className="text-xs text-zinc-400">Leave any field blank if you did not measure it today.</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {[
              ['date', 'Date', 'date'],
              ['heightCm', 'Height (cm)', 'number'],
              ['weightKg', 'Weight (kg)', 'number'],
              ['bodyFatPct', 'Body Fat (%)', 'number'],
              ['muscleMassKg', 'Muscle (kg)', 'number'],
              ['waistCm', 'Waist (cm)', 'number'],
              ['chestCm', 'Chest (cm)', 'number'],
              ['armCm', 'Arm (cm)', 'number'],
              ['legCm', 'Leg (cm)', 'number'],
              ['restingHr', 'Resting HR (bpm)', 'number'],
              ['sleepHours', 'Sleep (h)', 'number'],
              ['steps', 'Steps', 'number'],
              ['caloriesBurned', 'Active kcal', 'number'],
              ['hydrationL', 'Hydration (L)', 'number'],
              ['workoutPerformance', 'Performance (0-100)', 'number'],
            ].map(([key, label, type]) => (
              <label key={key} className="space-y-1 text-xs">
                <span className="text-zinc-400">{label}</span>
                <input
                  type={type}
                  step="any"
                  value={form[key as keyof typeof form]}
                  onChange={(e) => setForm((prev) => ({ ...prev, [key]: e.target.value }))}
                  className="w-full rounded-lg bg-black/50 border border-emerald-500/20 px-3 py-2 text-sm text-white outline-none focus:border-emerald-400 tabular-nums"
                />
              </label>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 rounded-lg border border-zinc-700 text-xs text-zinc-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-lg bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 cursor-pointer"
            >
              Save Log
            </button>
          </div>
        </form>
      )}

      {/* Measurements Grid */}
      <div className="glass-panel rounded-2xl p-5">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {statItems.map((item) => (
            <div key={item.label} className="border-b border-emerald-500/10 pb-3">
              <p className="text-xs text-zinc-400">{item.label}</p>
              <p className="font-mono text-xl font-semibold text-white tabular-nums mt-0.5">
                {item.val !== undefined && item.val !== null ? item.val : '—'}
                {item.val !== undefined && item.val !== null && item.unit && (
                  <span className="text-xs text-emerald-400 font-sans ml-1">{item.unit}</span>
                )}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Range Filter + Charts */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h2 className="font-display text-lg font-semibold text-white">Progress Trends</h2>
        <div className="flex items-center p-1 rounded-xl bg-black/50 border border-emerald-500/20">
          {(['daily', 'weekly', 'monthly', 'yearly'] as RangeKey[]).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer transition-colors ${
                range === r ? 'bg-emerald-500 text-black' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {filteredLogs.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center space-y-2">
          <p className="text-sm text-zinc-300">No measurements recorded for this period yet.</p>
          <p className="text-xs text-zinc-500">Log your first entry manually or import wearable data in ONE PIECE CONNECT.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-white">Weight & Muscle Trend (kg)</h3>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={filteredLogs} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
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
                  <Area type="monotone" dataKey="weightKg" name="Weight (kg)" stroke="#10b981" fill="rgba(16,185,129,0.18)" />
                  <Area type="monotone" dataKey="muscleMassKg" name="Muscle (kg)" stroke="#6ee7b7" fill="rgba(110,231,183,0.08)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="glass-panel rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-semibold text-white">Resting Heart Rate & Sleep</h3>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={filteredLogs} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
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
                  <Line type="monotone" dataKey="restingHr" name="Resting HR (bpm)" stroke="#34d399" strokeWidth={2} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="sleepHours" name="Sleep (h)" stroke="#fbbf24" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* JARVIS Body Intelligence Report */}
      {analysisError && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-xs text-red-200">
          {analysisError}
        </div>
      )}

      {report && (
        <div className="glass-panel rounded-2xl p-6 space-y-5">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-semibold text-white">
              JARVIS Body Intelligence Report
            </h2>
            <p className="text-sm text-zinc-300 leading-relaxed">{report.summary}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2 border-t border-emerald-500/15">
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                What Is Working
              </h3>
              <ul className="space-y-1.5 text-sm text-zinc-200 list-disc pl-5">
                {report.whatIsWorking.map((x, i) => <li key={i}>{x}</li>)}
              </ul>
            </div>
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                Needs Improvement
              </h3>
              <ul className="space-y-1.5 text-sm text-zinc-200 list-disc pl-5">
                {report.needsImprovement.map((x, i) => <li key={i}>{x}</li>)}
              </ul>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-emerald-500/10 text-sm">
            <div>
              <p className="text-xs text-zinc-400 mb-1">Recovery Patterns</p>
              <p className="text-zinc-200">{report.recoveryAssessment}</p>
            </div>
            <div>
              <p className="text-xs text-zinc-400 mb-1">Nutrition Pattern</p>
              <p className="text-zinc-200">{report.nutritionPattern}</p>
            </div>
            <div>
              <p className="text-xs text-zinc-400 mb-1">Weekly Comparison</p>
              <p className="text-zinc-200">{report.weeklyComparison}</p>
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-emerald-500/10">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Practical Action Plan
            </h3>
            <ul className="space-y-1.5 text-sm text-zinc-200 list-disc pl-5">
              {report.actionPlan.map((x, i) => <li key={i}>{x}</li>)}
            </ul>
          </div>

          <div className="flex items-start gap-2 rounded-xl bg-black/40 border border-zinc-800 p-3 text-xs text-zinc-400">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-zinc-500" />
            <span>{report.disclaimer}</span>
          </div>
        </div>
      )}

      <p className="text-xs text-zinc-500">
        Disclaimer: Logged measurements and calculated metrics such as BMI are informational wellness indicators, not medical diagnoses.
      </p>
    </div>
  );
}
