import { useEffect, useState } from 'react';
import { Timer, Play, Pause, RotateCcw, Plus, Trash2, Sparkles, Box, ClipboardList } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { WORKOUT_PROGRAMS, WorkoutProgram } from '../data/workouts';
import { GeneratedWorkoutPlan, todayDateStr } from '../types';
import { generateWorkoutPlan } from '../lib/api';
import { ExerciseTrainer3D } from '../components/ExerciseTrainer3D';

export function WorkoutPage() {
  const { profile, workouts, bodyLogs, addWorkoutLog, deleteWorkoutLog, showToast } = useApp();
  const [viewMode, setViewMode] = useState<'trainer3d' | 'planner'>('trainer3d');
  const [locationFilter, setLocationFilter] = useState<'all' | 'gym' | 'home'>('all');
  const [selectedProgram, setSelectedProgram] = useState<WorkoutProgram>(WORKOUT_PROGRAMS[0]);

  // Live Rest Timer
  const [timerSec, setTimerSec] = useState(90);
  const [remaining, setRemaining] = useState(90);
  const [running, setRunning] = useState(false);

  // Quick Session Logger
  const [logTitle, setLogTitle] = useState(WORKOUT_PROGRAMS[0].name);
  const [logSplit, setLogSplit] = useState<string>(WORKOUT_PROGRAMS[0].split);
  const [logLocation, setLogLocation] = useState<'gym' | 'home' | 'outdoor'>(WORKOUT_PROGRAMS[0].location);
  const [logDuration, setLogDuration] = useState(String(WORKOUT_PROGRAMS[0].durationMin));
  const [logIntensity, setLogIntensity] = useState('7');
  const [logNotes, setLogNotes] = useState('');
  const [exerciseRows, setExerciseRows] = useState<
    { name: string; sets: string; reps: string; weightKg: string }[]
  >([
    { name: WORKOUT_PROGRAMS[0].exercises[0].name, sets: '4', reps: '8', weightKg: '60' },
  ]);

  // AI Workout Generator
  const [aiWorkout, setAiWorkout] = useState<GeneratedWorkoutPlan | null>(null);
  const [generating, setGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          setRunning(false);
          showToast('Rest timer complete — ready for next set.');
          return timerSec;
        }
        return r - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, timerSec, showToast]);

  const filteredPrograms = WORKOUT_PROGRAMS.filter(
    (p) => locationFilter === 'all' || p.location === locationFilter
  );

  const loadProgramIntoLogger = (prog: WorkoutProgram) => {
    setSelectedProgram(prog);
    setLogTitle(prog.name);
    setLogSplit(prog.split);
    setLogLocation(prog.location);
    setLogDuration(String(prog.durationMin));
    setExerciseRows(
      prog.exercises.map((ex) => ({
        name: ex.name,
        sets: String(ex.sets),
        reps: ex.reps,
        weightKg: prog.location === 'home' ? '0' : '40',
      }))
    );
    showToast(`Loaded ${prog.name} into session logger.`);
  };

  const handleLogWorkout = async (e: React.FormEvent) => {
    e.preventDefault();
    const computedVolume = exerciseRows.reduce((sum, row) => {
      const s = Number(row.sets) || 0;
      const r = parseInt(row.reps, 10) || 0;
      const w = Number(row.weightKg) || 0;
      return sum + s * r * w;
    }, 0);
    await addWorkoutLog({
      date: todayDateStr(),
      title: logTitle.trim() || 'Training Session',
      split: logSplit,
      location: logLocation,
      durationMin: Number(logDuration) || 45,
      intensity: Number(logIntensity) || 7,
      totalVolumeKg: computedVolume,
      exercisesSummary: exerciseRows
        .filter((r) => r.name.trim())
        .map((r) => `${r.name.trim()} (${r.sets}x${r.reps}${Number(r.weightKg) > 0 ? ` @ ${r.weightKg}kg` : ''})`),
      notes: logNotes.trim() || undefined,
    });
    setLogNotes('');
  };

  const handleGenerateAiWorkout = async () => {
    setGenerating(true);
    setGenError(null);
    try {
      const latest = bodyLogs[0];
      const recNote = latest
        ? `Sleep ${latest.sleepHours ?? 'n/a'}h, Fatigue ${latest.fatigueScore ?? 'n/a'}/10, Soreness ${latest.sorenessScore ?? 'n/a'}/10`
        : 'No recent recovery log';
      const w = await generateWorkoutPlan({
        goal: profile?.goal ?? 'muscle_building',
        level: profile?.experienceLevel ?? 'intermediate',
        location: locationFilter === 'all' ? 'gym' : locationFilter,
        split: selectedProgram.split,
        durationMin: Number(logDuration) || 50,
        equipment: profile?.equipment || 'Standard gym / bodyweight',
        recoveryNote: recNote,
      });
      setAiWorkout(w);
      showToast('JARVIS workout generated.');
    } catch (err) {
      setGenError(err instanceof Error ? err.message : 'Failed to generate workout.');
    } finally {
      setGenerating(false);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white tracking-tight">
            Workout & 3D Exercise Trainer
          </h1>
          <p className="text-sm text-zinc-400">
            Interactive 3D biomechanics trainer, muscle-targeting guide, programs, live rest timer, and AI session generator
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center p-0.5 rounded-xl bg-black/55 border border-emerald-500/25">
            <button
              type="button"
              onClick={() => setViewMode('trainer3d')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                viewMode === 'trainer3d'
                  ? 'bg-emerald-500 text-black font-semibold'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
              3D Motion Trainer
            </button>
            <button
              type="button"
              onClick={() => setViewMode('planner')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                viewMode === 'planner'
                  ? 'bg-emerald-500 text-black font-semibold'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" />
              Programs & Logger
            </button>
          </div>

          {viewMode === 'planner' && (
            <button
              onClick={() => void handleGenerateAiWorkout()}
              disabled={generating}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              {generating ? 'Generating...' : 'Generate AI Workout'}
            </button>
          )}
        </div>
      </div>

      {viewMode === 'trainer3d' ? (
        <ExerciseTrainer3D />
      ) : (
        <>

      {/* Live Rest Timer + Program Filters */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 glass-panel rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center gap-2">
            <Timer className="w-4 h-4 text-emerald-400" />
            <h2 className="font-display text-base font-semibold text-white">Live Rest Timer</h2>
          </div>
          <p className="font-mono text-5xl font-semibold text-white text-center tabular-nums py-2">
            {formatTimer(remaining)}
          </p>
          <div className="flex justify-center gap-2">
            {[45, 60, 90, 120].map((sec) => (
              <button
                key={sec}
                onClick={() => {
                  setRunning(false);
                  setTimerSec(sec);
                  setRemaining(sec);
                }}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono cursor-pointer border ${
                  timerSec === sec
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                    : 'border-zinc-700 text-zinc-400'
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setRunning((r) => !r)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 cursor-pointer"
            >
              {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              {running ? 'Pause' : 'Start'}
            </button>
            <button
              onClick={() => {
                setRunning(false);
                setRemaining(timerSec);
              }}
              className="px-4 py-2.5 rounded-xl border border-zinc-700 text-zinc-300 text-xs hover:border-emerald-500/40 cursor-pointer"
              aria-label="Reset timer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-8 glass-panel rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="font-display text-lg font-semibold text-white">Training Programs</h2>
            <div className="flex items-center p-0.5 rounded-lg bg-black/50 border border-emerald-500/20">
              {(['all', 'gym', 'home'] as const).map((loc) => (
                <button
                  key={loc}
                  onClick={() => setLocationFilter(loc)}
                  className={`px-3 py-1 rounded-md text-xs capitalize cursor-pointer ${
                    locationFilter === loc ? 'bg-emerald-500 text-black font-medium' : 'text-zinc-400'
                  }`}
                >
                  {loc}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filteredPrograms.map((prog) => (
              <div
                key={prog.id}
                className={`rounded-xl p-4 border transition-colors ${
                  selectedProgram.id === prog.id
                    ? 'bg-emerald-500/10 border-emerald-400/50'
                    : 'bg-black/35 border-emerald-500/12'
                }`}
              >
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-white">{prog.name}</p>
                  <p className="text-xs text-zinc-400">
                    {prog.goal} · {prog.level} · {prog.split}
                  </p>
                  <p className="text-xs text-zinc-500 tabular-nums">
                    {prog.location} · {prog.schedule} · {prog.durationMin} min
                  </p>
                </div>
                <button
                  onClick={() => loadProgramIntoLogger(prog)}
                  className="mt-3 w-full py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-200 text-xs font-medium hover:bg-emerald-500/25 cursor-pointer"
                >
                  Load into Logger
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Generated AI Workout */}
      {genError && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-200">
          {genError}
        </div>
      )}
      {aiWorkout && (
        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-semibold text-white">{aiWorkout.title}</h2>
              <p className="text-xs text-zinc-400">
                {aiWorkout.splitLabel} · {aiWorkout.estimatedMinutes} min
              </p>
            </div>
          </div>
          <p className="text-xs text-zinc-300">Warm-up: {aiWorkout.warmup}</p>
          <div className="divide-y divide-emerald-500/10">
            {aiWorkout.exercises.map((ex, i) => (
              <div key={i} className="py-3 grid grid-cols-1 md:grid-cols-12 gap-2 text-xs">
                <span className="md:col-span-4 font-semibold text-white text-sm">{ex.name}</span>
                <span className="md:col-span-2 font-mono text-emerald-300 tabular-nums">
                  {ex.sets} × {ex.reps} · {ex.restSec}s rest
                </span>
                <span className="md:col-span-3 text-zinc-400">Alt: {ex.alternative}</span>
                <span className="md:col-span-3 text-zinc-500">{ex.safetyCue}</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-zinc-400">Cooldown: {aiWorkout.cooldown}</p>
        </div>
      )}

      {/* Selected Program Details + Session Logger */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 glass-panel rounded-2xl p-5 space-y-3">
          <h3 className="font-display text-base font-semibold text-white">
            {selectedProgram.name} — Form & Alternatives
          </h3>
          <div className="divide-y divide-emerald-500/10">
            {selectedProgram.exercises.map((ex) => (
              <div key={ex.name} className="py-3 space-y-1 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="text-sm font-medium text-white">{ex.name}</span>
                  <span className="font-mono text-emerald-300 tabular-nums">{ex.sets}×{ex.reps}</span>
                </div>
                <p className="text-zinc-400">Alternative: {ex.alternative}</p>
                <p className="text-zinc-500">Safety: {ex.safetyCue}</p>
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={handleLogWorkout} className="lg:col-span-7 glass-panel rounded-2xl p-6 space-y-4">
          <h3 className="font-display text-base font-semibold text-white">Log Completed Session</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              value={logTitle}
              onChange={(e) => setLogTitle(e.target.value)}
              placeholder="Workout title"
              className="sm:col-span-2 rounded-lg bg-black/50 border border-emerald-500/20 px-3 py-2 text-sm text-white outline-none focus:border-emerald-400"
            />
            <select
              value={logLocation}
              onChange={(e) => setLogLocation(e.target.value as 'gym' | 'home' | 'outdoor')}
              className="rounded-lg bg-black/50 border border-emerald-500/20 px-3 py-2 text-sm text-white outline-none"
            >
              <option value="gym">Gym</option>
              <option value="home">Home</option>
              <option value="outdoor">Outdoor</option>
            </select>
            <input
              type="number"
              min={1}
              value={logDuration}
              onChange={(e) => setLogDuration(e.target.value)}
              placeholder="Minutes"
              className="rounded-lg bg-black/50 border border-emerald-500/20 px-3 py-2 text-sm text-white outline-none tabular-nums"
            />
          </div>

          <div className="space-y-2">
            {exerciseRows.map((row, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <input
                  type="text"
                  value={row.name}
                  onChange={(e) =>
                    setExerciseRows((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, name: e.target.value } : r))
                    )
                  }
                  placeholder="Exercise"
                  className="col-span-5 rounded-lg bg-black/50 border border-emerald-500/20 px-2.5 py-1.5 text-xs text-white"
                />
                <input
                  type="number"
                  value={row.sets}
                  onChange={(e) =>
                    setExerciseRows((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, sets: e.target.value } : r))
                    )
                  }
                  placeholder="Sets"
                  className="col-span-2 rounded-lg bg-black/50 border border-emerald-500/20 px-2 py-1.5 text-xs text-white tabular-nums"
                />
                <input
                  type="text"
                  value={row.reps}
                  onChange={(e) =>
                    setExerciseRows((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, reps: e.target.value } : r))
                    )
                  }
                  placeholder="Reps"
                  className="col-span-2 rounded-lg bg-black/50 border border-emerald-500/20 px-2 py-1.5 text-xs text-white tabular-nums"
                />
                <input
                  type="number"
                  value={row.weightKg}
                  onChange={(e) =>
                    setExerciseRows((prev) =>
                      prev.map((r, i) => (i === idx ? { ...r, weightKg: e.target.value } : r))
                    )
                  }
                  placeholder="kg"
                  className="col-span-2 rounded-lg bg-black/50 border border-emerald-500/20 px-2 py-1.5 text-xs text-white tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => setExerciseRows((prev) => prev.filter((_, i) => i !== idx))}
                  className="col-span-1 flex justify-center text-zinc-500 hover:text-red-300 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                setExerciseRows((prev) => [...prev, { name: '', sets: '3', reps: '10', weightKg: '0' }])
              }
              className="inline-flex items-center gap-1 text-xs text-emerald-400 hover:text-emerald-300 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add exercise row
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="text-xs text-zinc-400 space-y-1">
              <span>Intensity (1–10)</span>
              <input
                type="number"
                min={1}
                max={10}
                value={logIntensity}
                onChange={(e) => setLogIntensity(e.target.value)}
                className="w-full rounded-lg bg-black/50 border border-emerald-500/20 px-3 py-2 text-sm text-white tabular-nums"
              />
            </label>
            <label className="text-xs text-zinc-400 space-y-1">
              <span>Notes / PRs</span>
              <input
                type="text"
                value={logNotes}
                onChange={(e) => setLogNotes(e.target.value)}
                placeholder="Felt strong on top set..."
                className="w-full rounded-lg bg-black/50 border border-emerald-500/20 px-3 py-2 text-sm text-white"
              />
            </label>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-emerald-500 text-black text-sm font-semibold hover:bg-emerald-400 cursor-pointer"
          >
            Save Workout Session
          </button>
        </form>
      </div>

      {/* History */}
      <div className="glass-panel rounded-2xl p-6 space-y-3">
        <h2 className="font-display text-lg font-semibold text-white">Workout History ({workouts.length})</h2>
        {workouts.length === 0 ? (
          <p className="text-xs text-zinc-400">No workouts saved yet.</p>
        ) : (
          <div className="divide-y divide-emerald-500/10">
            {workouts.map((w) => (
              <div key={w.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5 min-w-0">
                  <p className="text-sm font-semibold text-white">{w.title}</p>
                  <p className="text-xs text-zinc-400 tabular-nums">
                    {w.date} · {w.split} · {w.location} · {w.durationMin} min · Intensity {w.intensity}/10
                    {w.totalVolumeKg ? ` · Volume ${Math.round(w.totalVolumeKg)} kg` : ''}
                  </p>
                  {w.exercisesSummary.length > 0 && (
                    <p className="text-xs text-zinc-500 truncate">{w.exercisesSummary.join(' · ')}</p>
                  )}
                </div>
                {w.id && (
                  <button
                    onClick={() => void deleteWorkoutLog(w.id!)}
                    className="p-2 text-zinc-500 hover:text-red-300 cursor-pointer self-start"
                    aria-label="Delete workout"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
        </>
      )}
    </div>
  );
}
