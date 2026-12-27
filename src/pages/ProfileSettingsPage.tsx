import { useEffect, useState } from 'react';
import { Download, Trash2, LogOut, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  ActivityLevel,
  BudgetLevel,
  DietPreference,
  ExperienceLevel,
  FitnessGoal,
  UnitSystem,
} from '../types';

export function ProfileSettingsPage() {
  const {
    profile,
    user,
    saveProfile,
    syncLeaderboardEntry,
    exportAllDataJson,
    deleteAllUserData,
    logout,
    showToast,
  } = useApp();

  const [form, setForm] = useState({
    displayName: '',
    goal: 'muscle_building' as FitnessGoal,
    experienceLevel: 'intermediate' as ExperienceLevel,
    dietPreference: 'non_vegetarian' as DietPreference,
    allergies: '',
    budget: 'moderate' as BudgetLevel,
    activityLevel: 'moderate' as ActivityLevel,
    equipment: '',
    heightCm: '175',
    targetWeightKg: '72',
    dailyCalorieTarget: '2400',
    dailyProteinTarget: '140',
    dailyWaterTargetL: '3.2',
    unitSystem: 'metric' as UnitSystem,
    sharePublicProfile: false,
    shareOnLeaderboard: false,
    rememberGoalsForJarvis: true,
    jarvisNotes: '',
  });
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setForm({
      displayName: profile.displayName || '',
      goal: profile.goal,
      experienceLevel: profile.experienceLevel || 'intermediate',
      dietPreference: profile.dietPreference,
      allergies: profile.allergies || '',
      budget: profile.budget || 'moderate',
      activityLevel: profile.activityLevel || 'moderate',
      equipment: profile.equipment || '',
      heightCm: profile.heightCm ? String(profile.heightCm) : '',
      targetWeightKg: profile.targetWeightKg ? String(profile.targetWeightKg) : '',
      dailyCalorieTarget: profile.dailyCalorieTarget ? String(profile.dailyCalorieTarget) : '2400',
      dailyProteinTarget: profile.dailyProteinTarget ? String(profile.dailyProteinTarget) : '140',
      dailyWaterTargetL: profile.dailyWaterTargetL ? String(profile.dailyWaterTargetL) : '3.2',
      unitSystem: profile.unitSystem,
      sharePublicProfile: profile.sharePublicProfile,
      shareOnLeaderboard: profile.shareOnLeaderboard,
      rememberGoalsForJarvis: profile.rememberGoalsForJarvis,
      jarvisNotes: profile.jarvisNotes || '',
    });
  }, [profile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveProfile({
      displayName: form.displayName.trim() || 'Athlete',
      goal: form.goal,
      experienceLevel: form.experienceLevel,
      dietPreference: form.dietPreference,
      allergies: form.allergies,
      budget: form.budget,
      activityLevel: form.activityLevel,
      equipment: form.equipment,
      heightCm: form.heightCm ? Number(form.heightCm) : undefined,
      targetWeightKg: form.targetWeightKg ? Number(form.targetWeightKg) : undefined,
      dailyCalorieTarget: form.dailyCalorieTarget ? Number(form.dailyCalorieTarget) : 2400,
      dailyProteinTarget: form.dailyProteinTarget ? Number(form.dailyProteinTarget) : 140,
      dailyWaterTargetL: form.dailyWaterTargetL ? Number(form.dailyWaterTargetL) : 3.2,
      unitSystem: form.unitSystem,
      sharePublicProfile: form.sharePublicProfile,
      shareOnLeaderboard: form.shareOnLeaderboard,
      rememberGoalsForJarvis: form.rememberGoalsForJarvis,
      jarvisNotes: form.jarvisNotes,
    });
    await syncLeaderboardEntry();
  };

  const handleExport = () => {
    const json = exportAllDataJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `one-piece-body-os-export.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Personal data exported as JSON.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white tracking-tight">
            Profile & Settings
          </h1>
          <p className="text-sm text-zinc-400">
            Account preferences, JARVIS memory, privacy controls, and data management
          </p>
        </div>
        <button
          onClick={() => void logout()}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-zinc-700 text-xs text-zinc-200 hover:border-emerald-500/40 cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>

      <form onSubmit={handleSave} className="glass-panel rounded-2xl p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <label className="space-y-1">
            <span className="text-zinc-400">Display Name</span>
            <input type="text" value={form.displayName} onChange={(e) => setForm((p) => ({ ...p, displayName: e.target.value }))} className="w-full rounded-lg bg-black/50 border border-emerald-500/20 px-3 py-2 text-sm text-white" />
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Account Email (Private)</span>
            <input type="text" disabled value={user?.email || ''} className="w-full rounded-lg bg-black/30 border border-zinc-800 px-3 py-2 text-sm text-zinc-500" />
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Primary Goal</span>
            <select value={form.goal} onChange={(e) => setForm((p) => ({ ...p, goal: e.target.value as FitnessGoal }))} className="w-full rounded-lg bg-black/50 border border-emerald-500/20 px-3 py-2 text-sm text-white">
              <option value="muscle_building">Muscle Building</option>
              <option value="fat_loss">Fat Loss</option>
              <option value="recomposition">Body Recomposition</option>
              <option value="martial_performance">Martial Arts Performance</option>
              <option value="general_wellness">General Wellness</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Experience Level</span>
            <select value={form.experienceLevel} onChange={(e) => setForm((p) => ({ ...p, experienceLevel: e.target.value as ExperienceLevel }))} className="w-full rounded-lg bg-black/50 border border-emerald-500/20 px-3 py-2 text-sm text-white">
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Diet Preference</span>
            <select value={form.dietPreference} onChange={(e) => setForm((p) => ({ ...p, dietPreference: e.target.value as DietPreference }))} className="w-full rounded-lg bg-black/50 border border-emerald-500/20 px-3 py-2 text-sm text-white">
              <option value="non_vegetarian">Non-Vegetarian</option>
              <option value="vegetarian">Vegetarian</option>
              <option value="eggetarian">Eggetarian</option>
              <option value="vegan">Vegan</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Budget</span>
            <select value={form.budget} onChange={(e) => setForm((p) => ({ ...p, budget: e.target.value as BudgetLevel }))} className="w-full rounded-lg bg-black/50 border border-emerald-500/20 px-3 py-2 text-sm text-white">
              <option value="budget">Budget-friendly</option>
              <option value="moderate">Moderate</option>
              <option value="flexible">Flexible</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Activity Level</span>
            <select value={form.activityLevel} onChange={(e) => setForm((p) => ({ ...p, activityLevel: e.target.value as ActivityLevel }))} className="w-full rounded-lg bg-black/50 border border-emerald-500/20 px-3 py-2 text-sm text-white">
              <option value="sedentary">Sedentary</option>
              <option value="light">Light</option>
              <option value="moderate">Moderate</option>
              <option value="active">Active</option>
              <option value="athlete">Athlete</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Height (cm)</span>
            <input type="number" value={form.heightCm} onChange={(e) => setForm((p) => ({ ...p, heightCm: e.target.value }))} className="w-full rounded-lg bg-black/50 border border-emerald-500/20 px-3 py-2 text-sm text-white tabular-nums" />
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Target Weight (kg)</span>
            <input type="number" value={form.targetWeightKg} onChange={(e) => setForm((p) => ({ ...p, targetWeightKg: e.target.value }))} className="w-full rounded-lg bg-black/50 border border-emerald-500/20 px-3 py-2 text-sm text-white tabular-nums" />
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Daily Calorie Target (kcal)</span>
            <input type="number" value={form.dailyCalorieTarget} onChange={(e) => setForm((p) => ({ ...p, dailyCalorieTarget: e.target.value }))} className="w-full rounded-lg bg-black/50 border border-emerald-500/20 px-3 py-2 text-sm text-white tabular-nums" />
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Daily Protein Target (g)</span>
            <input type="number" value={form.dailyProteinTarget} onChange={(e) => setForm((p) => ({ ...p, dailyProteinTarget: e.target.value }))} className="w-full rounded-lg bg-black/50 border border-emerald-500/20 px-3 py-2 text-sm text-white tabular-nums" />
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Daily Water Target (L)</span>
            <input type="number" step="0.1" value={form.dailyWaterTargetL} onChange={(e) => setForm((p) => ({ ...p, dailyWaterTargetL: e.target.value }))} className="w-full rounded-lg bg-black/50 border border-emerald-500/20 px-3 py-2 text-sm text-white tabular-nums" />
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <label className="space-y-1">
            <span className="text-zinc-400">Food Allergies / Exclusions</span>
            <input type="text" value={form.allergies} onChange={(e) => setForm((p) => ({ ...p, allergies: e.target.value }))} placeholder="e.g. peanuts, lactose" className="w-full rounded-lg bg-black/50 border border-emerald-500/20 px-3 py-2 text-sm text-white" />
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Available Equipment</span>
            <input type="text" value={form.equipment} onChange={(e) => setForm((p) => ({ ...p, equipment: e.target.value }))} placeholder="e.g. full gym, dumbbells, pull-up bar" className="w-full rounded-lg bg-black/50 border border-emerald-500/20 px-3 py-2 text-sm text-white" />
          </label>
        </div>

        <label className="block space-y-1 text-xs">
          <span className="text-zinc-400">Approved Notes for JARVIS Memory</span>
          <textarea
            value={form.jarvisNotes}
            onChange={(e) => setForm((p) => ({ ...p, jarvisNotes: e.target.value }))}
            rows={3}
            placeholder="e.g. Prefer morning workouts, focus on shoulder stability, avoid heavy squats on BJJ days..."
            className="w-full rounded-lg bg-black/50 border border-emerald-500/20 px-3 py-2 text-sm text-white resize-none"
          />
        </label>

        {/* Privacy & Memory Toggles */}
        <div className="space-y-3 pt-3 border-t border-emerald-500/15">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            Privacy & AI Memory
          </div>
          {[
            ['rememberGoalsForJarvis', 'Allow JARVIS to use my goals and logged records for personalization'],
            ['sharePublicProfile', 'Opt in to display my crew profile name in community'],
            ['shareOnLeaderboard', 'Opt in to share my workout & martial arts points on the crew leaderboard'],
          ].map(([key, label]) => (
            <label key={key} className="flex items-center gap-3 text-sm text-zinc-200 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form[key as keyof typeof form])}
                onChange={(e) => setForm((p) => ({ ...p, [key]: e.target.checked }))}
                className="w-4 h-4 accent-emerald-500"
              />
              {label}
            </label>
          ))}
        </div>

        <button
          type="submit"
          className="px-6 py-2.5 rounded-xl bg-emerald-500 text-black text-sm font-semibold hover:bg-emerald-400 cursor-pointer"
        >
          Save Settings
        </button>
      </form>

      {/* Data Export & Account Deletion */}
      <div className="glass-panel rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-lg font-semibold text-white">Data Portability & Deletion</h2>
        <div className="flex flex-wrap gap-3">
          <button
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-200 text-xs font-semibold hover:bg-emerald-500/20 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export My Data (JSON)
          </button>

          {!confirmDelete ? (
            <button
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-red-500/30 bg-red-500/10 text-red-200 text-xs font-semibold hover:bg-red-500/20 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              Delete All My Data
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => void deleteAllUserData()}
                className="px-4 py-2.5 rounded-xl bg-red-600 text-white text-xs font-semibold hover:bg-red-500 cursor-pointer"
              >
                Confirm Permanent Delete
              </button>
              <button
                onClick={() => setConfirmDelete(false)}
                className="px-3 py-2.5 rounded-xl border border-zinc-700 text-xs text-zinc-300 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
