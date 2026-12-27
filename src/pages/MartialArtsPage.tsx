import { useRef, useState } from 'react';
import { ShieldAlert, Check, Plus, Play, ChevronLeft, ChevronRight, Swords } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MARTIAL_DISCIPLINES, MartialDiscipline } from '../data/martialArts';
import { MartialArts10DStage } from '../components/MartialArts10DStage';
import { todayDateStr } from '../types';

export function MartialArtsPage() {
  const { martialMap, saveMartialProgress } = useApp();
  const [selectedId, setSelectedId] = useState<string>(MARTIAL_DISCIPLINES[0].id);
  const [selectedTechIdx, setSelectedTechIdx] = useState<number>(0);
  const [sessionMinutes, setSessionMinutes] = useState('45');
  const stageSectionRef = useRef<HTMLDivElement | null>(null);

  const selected: MartialDiscipline =
    MARTIAL_DISCIPLINES.find((d) => d.id === selectedId) ?? MARTIAL_DISCIPLINES[0];
  const activeTech = selected.techniques[selectedTechIdx] ?? selected.techniques[0];
  const progress = martialMap[selected.id];
  const enrolled = progress?.enrolled ?? false;
  const level = progress?.level ?? 1;
  const completedTechs = progress?.completedTechniques ?? [];

  const handleSelectTech = (idx: number, scroll = false) => {
    const count = selected.techniques.length;
    const normalized = ((idx % count) + count) % count;
    setSelectedTechIdx(normalized);
    if (scroll) {
      stageSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleToggleEnroll = async (disciplineId: string) => {
    const cur = martialMap[disciplineId];
    await saveMartialProgress(disciplineId, { enrolled: !(cur?.enrolled ?? false) });
  };

  const handleToggleTechnique = async (techName: string) => {
    const exists = completedTechs.includes(techName);
    const next = exists
      ? completedTechs.filter((t) => t !== techName)
      : [...completedTechs, techName];
    const autoLevel = Math.min(5, Math.max(1, 1 + next.length));
    await saveMartialProgress(selected.id, {
      enrolled: true,
      completedTechniques: next,
      level: Math.max(level, autoLevel),
    });
  };

  const handleLogPractice = async () => {
    const mins = Math.max(5, Math.min(240, Number(sessionMinutes) || selected.defaultDurationMin));
    await saveMartialProgress(selected.id, {
      enrolled: true,
      sessionsCount: (progress?.sessionsCount ?? 0) + 1,
      totalMinutes: (progress?.totalMinutes ?? 0) + mins,
      lastPracticed: todayDateStr(),
    });
  };

  const handleLevelChange = async (newLevel: number) => {
    await saveMartialProgress(selected.id, { enrolled: true, level: newLevel });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-white tracking-tight">
            Ten Martial Arts Disciplines
          </h1>
          <p className="text-sm text-zinc-400">
            Training plans, technique libraries, skill progression, and conditioning for every fighting style
          </p>
        </div>
      </div>

      {/* Discipline Selector Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {MARTIAL_DISCIPLINES.map((d) => {
          const p = martialMap[d.id];
          const isSelected = d.id === selected.id;
          return (
            <button
              key={d.id}
              onClick={() => {
                setSelectedId(d.id);
                setSelectedTechIdx(0);
                setSessionMinutes(String(d.defaultDurationMin));
              }}
              className={`rounded-xl p-3.5 text-left border transition-colors cursor-pointer space-y-1 ${
                isSelected
                  ? 'bg-emerald-500/15 border-emerald-400/60'
                  : 'glass-panel glass-panel-hover'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-sm font-semibold text-white truncate">{d.name}</span>
              </div>
              <p className="text-[11px] text-zinc-400 truncate">{d.origin}</p>
              <div className="pt-1 flex items-center justify-between text-[11px] font-mono tabular-nums">
                <span className={p?.enrolled ? 'text-emerald-400' : 'text-zinc-500'}>
                  {p?.enrolled ? 'Enrolled' : 'Available'}
                </span>
                <span className="text-zinc-400">L{p?.level ?? 1}/5</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Discipline Detail */}
      <div className="glass-panel rounded-2xl p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs text-emerald-400 font-medium">
              {selected.origin} · {selected.difficultyLabel}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              {selected.name}
            </h2>
            <p className="text-sm text-zinc-300">{selected.summary}</p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              onClick={() => void handleToggleEnroll(selected.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                enrolled
                  ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200'
                  : 'bg-emerald-500 text-black hover:bg-emerald-400'
              }`}
            >
              {enrolled ? 'Enrolled (Leave)' : 'Enroll in Discipline'}
            </button>
          </div>
        </div>

        {/* 10D Interactive Fighting Technique Guide */}
        <div ref={stageSectionRef} className="space-y-3 pt-4 border-t border-emerald-500/15">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Swords className="w-4 h-4 text-emerald-400" />
              <h3 className="font-display text-sm sm:text-base font-semibold text-white">
                10D Fighting Technique Guide
              </h3>
              <span className="text-[11px] font-mono text-zinc-400 tabular-nums">
                {selectedTechIdx + 1}/{selected.techniques.length}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleSelectTech(selectedTechIdx - 1)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-black/50 border border-emerald-500/20 text-xs text-zinc-200 hover:border-emerald-400/60 hover:text-white cursor-pointer transition-colors"
                aria-label="Previous technique"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Prev
              </button>
              <button
                type="button"
                onClick={() => handleSelectTech(selectedTechIdx + 1)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-black/50 border border-emerald-500/20 text-xs text-zinc-200 hover:border-emerald-400/60 hover:text-white cursor-pointer transition-colors"
                aria-label="Next technique"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <MartialArts10DStage
            disciplineId={selected.id}
            disciplineName={selected.name}
            techniqueName={activeTech.name}
            techniqueCue={activeTech.cue}
            techniqueTier={activeTech.tier}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {selected.techniques.map((tech, idx) => {
              const isActive = idx === selectedTechIdx;
              const isDone = completedTechs.includes(tech.name);
              return (
                <button
                  key={tech.name}
                  type="button"
                  onClick={() => handleSelectTech(idx)}
                  className={`rounded-xl px-3 py-2.5 text-left border transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-emerald-500/15 border-emerald-400/70'
                      : 'bg-black/40 border-emerald-500/15 hover:border-emerald-400/40'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-emerald-400 tabular-nums">
                      0{idx + 1} · {tech.tier}
                    </span>
                    {isDone && <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                  </div>
                  <p className="text-xs font-semibold text-white truncate mt-0.5">{tech.name}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Stats + Practice Logger */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-4 border-t border-emerald-500/15 items-end">
          <div className="md:col-span-2">
            <p className="text-xs text-zinc-400">Sessions</p>
            <p className="font-mono text-2xl font-semibold text-white tabular-nums">
              {progress?.sessionsCount ?? 0}
            </p>
          </div>
          <div className="md:col-span-2">
            <p className="text-xs text-zinc-400">Total Time</p>
            <p className="font-mono text-2xl font-semibold text-white tabular-nums">
              {progress?.totalMinutes ?? 0}
              <span className="text-xs text-zinc-500 font-sans ml-1">min</span>
            </p>
          </div>
          <div className="md:col-span-4 space-y-1.5">
            <p className="text-xs text-zinc-400">Skill Level ({level}/5)</p>
            <div className="flex gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  onClick={() => void handleLevelChange(n)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-mono cursor-pointer border ${
                    n <= level
                      ? 'bg-emerald-500/25 border-emerald-400 text-emerald-100'
                      : 'bg-black/40 border-zinc-800 text-zinc-500'
                  }`}
                >
                  L{n}
                </button>
              ))}
            </div>
          </div>
          <div className="md:col-span-4 flex items-center gap-2">
            <input
              type="number"
              min={5}
              max={240}
              value={sessionMinutes}
              onChange={(e) => setSessionMinutes(e.target.value)}
              className="w-24 rounded-xl bg-black/50 border border-emerald-500/20 px-3 py-2 text-sm text-white tabular-nums"
              aria-label="Session minutes"
            />
            <button
              onClick={() => void handleLogPractice()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-emerald-500 text-black text-xs font-semibold hover:bg-emerald-400 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Log Session
            </button>
          </div>
        </div>

        {/* Techniques Library */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4 border-t border-emerald-500/15">
          <div className="lg:col-span-7 space-y-3">
            <h3 className="font-display text-base font-semibold text-white">Technique Library</h3>
            <div className="divide-y divide-emerald-500/10">
              {selected.techniques.map((tech, idx) => {
                const done = completedTechs.includes(tech.name);
                const isActive = idx === selectedTechIdx;
                return (
                  <div
                    key={tech.name}
                    className={`py-3 flex items-start justify-between gap-3 transition-colors ${
                      isActive ? 'bg-emerald-500/5 -mx-2 px-2 rounded-lg' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => void handleToggleTechnique(tech.name)}
                      className="flex-1 flex items-start gap-3 text-left cursor-pointer group min-w-0"
                    >
                      <span
                        className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          done
                            ? 'bg-emerald-500 border-emerald-400 text-black'
                            : 'border-zinc-700 group-hover:border-emerald-400'
                        }`}
                      >
                        {done && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <div className="space-y-0.5 min-w-0">
                        <p className="text-sm font-medium text-white">
                          {tech.name}{' '}
                          <span className="text-xs font-normal text-emerald-400 ml-1">· {tech.tier}</span>
                        </p>
                        <p className="text-xs text-zinc-400">{tech.cue}</p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectTech(idx, true)}
                      className={`shrink-0 mt-0.5 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                        isActive
                          ? 'bg-emerald-500 text-black border-emerald-400'
                          : 'bg-black/50 text-emerald-300 border-emerald-500/30 hover:border-emerald-400/70'
                      }`}
                    >
                      <Play className="w-3 h-3" />
                      {isActive ? 'Viewing' : 'Watch 10D'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="space-y-2">
              <h3 className="font-display text-base font-semibold text-white">Weekly Practice Schedule</h3>
              <ul className="space-y-1.5 text-xs text-zinc-300">
                {selected.weeklySchedule.map((s) => (
                  <li key={s} className="py-1.5 border-b border-emerald-500/10">{s}</li>
                ))}
              </ul>
            </div>
            <div className="space-y-2">
              <h3 className="font-display text-base font-semibold text-white">Conditioning Drills</h3>
              <ul className="space-y-1.5 text-xs text-zinc-300 list-disc pl-4">
                {selected.conditioning.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Safety Warning */}
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3 text-xs text-amber-100">
          <ShieldAlert className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
          <span>
            <strong>Safety notice:</strong> {selected.safetyWarning}
          </span>
        </div>
      </div>
    </div>
  );
}
