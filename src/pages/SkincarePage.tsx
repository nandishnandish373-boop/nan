import { useState } from 'react';
import { Check, Sparkles, Bell } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MORNING_SKINCARE_STEPS, NIGHT_SKINCARE_STEPS } from '../data/challenges';
import { todayDateStr } from '../types';
import { askJarvisChat } from '../lib/api';

export function SkincarePage() {
  const { skincareLogs, profile, saveSkincareLog, saveProfile, buildJarvisContext } = useApp();
  const today = todayDateStr();

  const morningLog = skincareLogs.find((s) => s.date === today && s.period === 'morning');
  const nightLog = skincareLogs.find((s) => s.date === today && s.period === 'night');

  const [skinFeeling, setSkinFeeling] = useState(morningLog?.skinFeeling || '');
  const [productNotes, setProductNotes] = useState(morningLog?.productNotes || '');
  const [question, setQuestion] = useState('');
  const [aiReply, setAiReply] = useState('');
  const [asking, setAsking] = useState(false);

  const toggleStep = async (period: 'morning' | 'night', step: string) => {
    const existing = period === 'morning' ? morningLog : nightLog;
    const currentSteps = existing?.completedSteps ?? [];
    const nextSteps = currentSteps.includes(step)
      ? currentSteps.filter((s) => s !== step)
      : [...currentSteps, step];
    await saveSkincareLog({
      date: today,
      period,
      completedSteps: nextSteps,
      skinFeeling,
      productNotes,
    });
  };

  const handleSaveJournal = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveSkincareLog({
      date: today,
      period: 'morning',
      completedSteps: morningLog?.completedSteps ?? [],
      skinFeeling,
      productNotes,
    });
  };

  const handleAskSkincare = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    setAsking(true);
    try {
      const reply = await askJarvisChat({
        message: `General skincare question (non-medical educational advice only): ${question}`,
        history: [],
        userContext: buildJarvisContext(),
        topic: 'skincare',
      });
      setAiReply(reply);
    } finally {
      setAsking(false);
    }
  };

  const streakDays = new Set(
    skincareLogs.filter((l) => l.completedSteps.length > 0).map((l) => l.date)
  ).size;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white tracking-tight">
            Skincare & Personal Care
          </h1>
          <p className="text-sm text-zinc-400">
            Morning and night habits, reminders, product notes, and skin progress journal
          </p>
        </div>
        <div className="text-xs font-mono text-emerald-400 tabular-nums">
          Logged days: {streakDays}
        </div>
      </div>

      {/* AM & PM Checklists */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {[
          { period: 'morning' as const, title: 'Morning Routine', steps: MORNING_SKINCARE_STEPS, log: morningLog },
          { period: 'night' as const, title: 'Night Routine', steps: NIGHT_SKINCARE_STEPS, log: nightLog },
        ].map((section) => (
          <div key={section.period} className="glass-panel rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-white">{section.title}</h2>
              <span className="font-mono text-xs text-emerald-400 tabular-nums">
                {section.log?.completedSteps.length ?? 0}/{section.steps.length}
              </span>
            </div>
            <div className="divide-y divide-emerald-500/10">
              {section.steps.map((step) => {
                const done = section.log?.completedSteps.includes(step) ?? false;
                return (
                  <button
                    key={step}
                    onClick={() => void toggleStep(section.period, step)}
                    className="w-full py-3 flex items-center gap-3 text-left cursor-pointer group"
                  >
                    <span
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        done
                          ? 'bg-emerald-500 border-emerald-400 text-black'
                          : 'border-zinc-700 group-hover:border-emerald-400'
                      }`}
                    >
                      {done && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <span className={`text-sm ${done ? 'text-emerald-200 line-through decoration-emerald-500/50' : 'text-zinc-200'}`}>
                      {step}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Reminders + Journal */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 glass-panel rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-emerald-400" />
            <h2 className="font-display text-base font-semibold text-white">Daily Reminder Schedule</h2>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-zinc-400">Morning time</span>
              <input
                type="time"
                defaultValue={profile?.skincareReminderMorning || '07:30'}
                onBlur={(e) => void saveProfile({ skincareReminderMorning: e.target.value })}
                className="w-full rounded-lg bg-black/50 border border-emerald-500/20 px-3 py-2 text-sm text-white"
              />
            </label>
            <label className="space-y-1">
              <span className="text-zinc-400">Night time</span>
              <input
                type="time"
                defaultValue={profile?.skincareReminderNight || '22:00'}
                onBlur={(e) => void saveProfile({ skincareReminderNight: e.target.value })}
                className="w-full rounded-lg bg-black/50 border border-emerald-500/20 px-3 py-2 text-sm text-white"
              />
            </label>
          </div>
          <p className="text-xs text-zinc-500">
            Reminder times save directly to your account profile for routine planning.
          </p>
        </div>

        <form onSubmit={handleSaveJournal} className="lg:col-span-7 glass-panel rounded-2xl p-6 space-y-3">
          <h2 className="font-display text-base font-semibold text-white">Skin Progress Journal ({today})</h2>
          <input
            type="text"
            value={skinFeeling}
            onChange={(e) => setSkinFeeling(e.target.value)}
            placeholder="How does your skin feel today? (e.g. balanced, slightly dry after training)"
            className="w-full rounded-lg bg-black/50 border border-emerald-500/20 px-3 py-2 text-sm text-white outline-none focus:border-emerald-400"
          />
          <textarea
            value={productNotes}
            onChange={(e) => setProductNotes(e.target.value)}
            placeholder="Products used or reaction notes..."
            rows={3}
            className="w-full rounded-lg bg-black/50 border border-emerald-500/20 px-3 py-2 text-sm text-white outline-none focus:border-emerald-400 resize-none"
          />
          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 cursor-pointer"
          >
            Save Journal Entry
          </button>
        </form>
      </div>

      {/* Ask JARVIS */}
      <form onSubmit={handleAskSkincare} className="glass-panel rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          <h2 className="font-display text-base font-semibold text-white">Ask JARVIS About Skincare</h2>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask about post-workout cleansing, sunscreen reapplication, moisturizer pairing..."
            className="flex-1 rounded-xl bg-black/50 border border-emerald-500/20 px-4 py-2.5 text-sm text-white outline-none focus:border-emerald-400"
          />
          <button
            type="submit"
            disabled={asking || !question.trim()}
            className="px-5 py-2.5 rounded-xl bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 disabled:opacity-50 cursor-pointer shrink-0"
          >
            {asking ? 'Asking...' : 'Ask'}
          </button>
        </div>
        {aiReply && (
          <p className="text-sm text-zinc-200 leading-relaxed whitespace-pre-wrap rounded-xl bg-black/40 border border-emerald-500/15 p-4">
            {aiReply}
          </p>
        )}
        <p className="text-xs text-zinc-500">
          For persistent acne, rashes, or medical skin concerns, consult a qualified dermatologist.
        </p>
      </form>
    </div>
  );
}
