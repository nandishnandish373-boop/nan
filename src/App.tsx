import { useEffect, useMemo, useState } from 'react';
import {
  Home,
  Mic,
  Activity,
  Utensils,
  Dumbbell,
  Swords,
  Moon,
  Sparkles,
  Watch,
  Users,
  Settings,
  Menu,
  X,
  Wifi,
  Bluetooth,
  RefreshCw,
  Crown,
  ChevronDown,
  Scan,
  BarChart3,
} from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthGate } from './components/AuthGate';
import { AmbientOcean } from './components/AmbientOcean';
import { ParticleCursorField } from './components/ParticleCursorField';
import { ThemeColorBar } from './components/ThemeColorBar';
import {
  applySiteTheme,
  getStoredThemeId,
  getThemeOption,
  SiteThemeId,
} from './lib/themes';
import { HomePage } from './pages/HomePage';
import { JarvisPage } from './pages/JarvisPage';
import { BodyIntelligencePage } from './pages/BodyIntelligencePage';
import { DietNutritionPage } from './pages/DietNutritionPage';
import { WorkoutPage } from './pages/WorkoutPage';
import { MartialArtsPage } from './pages/MartialArtsPage';
import { RecoveryPage } from './pages/RecoveryPage';
import { SkincarePage } from './pages/SkincarePage';
import { ConnectPage } from './pages/ConnectPage';
import { CommunityPage } from './pages/CommunityPage';
import { ProfileSettingsPage } from './pages/ProfileSettingsPage';
import { formatGoalLabel, NavPageId } from './types';

interface NavEntry {
  id: NavPageId;
  key: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const TOP_NAV_ITEMS: NavEntry[] = [
  { id: 'home', key: 'home', label: 'Dashboard', shortLabel: 'Dashboard', icon: Home },
  { id: 'workout', key: 'trainer', label: '3D Trainer', shortLabel: '3D Trainer', icon: Scan },
  { id: 'martial', key: 'martial', label: 'Martial Arts', shortLabel: 'Martial Arts', icon: Swords },
  { id: 'diet', key: 'diet', label: 'Nutrition', shortLabel: 'Nutrition', icon: Utensils },
  { id: 'body', key: 'body', label: 'Body Intelligence', shortLabel: 'Body Intel', icon: Activity },
  { id: 'recovery', key: 'recovery', label: 'Recovery', shortLabel: 'Recovery', icon: Moon },
  { id: 'skincare', key: 'skincare', label: 'Skincare', shortLabel: 'Skincare', icon: Sparkles },
  { id: 'connect', key: 'connect', label: 'Connect', shortLabel: 'Connect', icon: Watch },
  { id: 'community', key: 'community', label: 'Community', shortLabel: 'Community', icon: Users },
  { id: 'profile', key: 'profile', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

const SIDE_NAV_ITEMS: NavEntry[] = [
  { id: 'home', key: 's-home', label: 'Dashboard', shortLabel: 'Dashboard', icon: Home },
  { id: 'jarvis', key: 's-jarvis', label: 'JARVIS AI', shortLabel: 'JARVIS AI', icon: Mic },
  { id: 'workout', key: 's-workout', label: '3D Trainer', shortLabel: '3D Trainer', icon: Dumbbell },
  { id: 'martial', key: 's-martial', label: 'Martial Arts', shortLabel: 'Martial Arts', icon: Swords },
  { id: 'diet', key: 's-diet', label: 'Nutrition', shortLabel: 'Nutrition', icon: Utensils },
  { id: 'recovery', key: 's-recovery', label: 'Recovery', shortLabel: 'Recovery', icon: Moon },
  { id: 'skincare', key: 's-skincare', label: 'Skincare', shortLabel: 'Skincare', icon: Sparkles },
  { id: 'body', key: 's-analytics', label: 'Analytics', shortLabel: 'Analytics', icon: BarChart3 },
  { id: 'connect', key: 's-connect', label: 'Connect', shortLabel: 'Connect', icon: Watch },
  { id: 'profile', key: 's-profile', label: 'Settings', shortLabel: 'Settings', icon: Settings },
];

function OnePieceEmblem({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="opCrown" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fde68a" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
        <linearGradient id="opHex" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" style={{ stopColor: 'var(--accent)' }} />
          <stop offset="100%" style={{ stopColor: 'var(--accent-2)' }} />
        </linearGradient>
      </defs>
      <polygon
        points="32,4 56,18 56,46 32,60 8,46 8,18"
        style={{ fill: 'var(--bg-base)' }}
        stroke="url(#opHex)"
        strokeWidth="2.6"
      />
      <path d="M18,22 L23,13 L32,19 L41,13 L46,22 L43,26 L21,26 Z" fill="url(#opCrown)" />
      <circle cx="32" cy="36" r="11" fill="#ecfeff" />
      <rect x="26" y="42" width="12" height="5" rx="2" fill="#ecfeff" />
      <circle cx="28" cy="35" r="2.7" fill="#050814" />
      <circle cx="36" cy="35" r="2.7" fill="#050814" />
      <path d="M29,40 L35,40" stroke="#050814" strokeWidth="1.6" strokeLinecap="round" />
      <path
        d="M16,44 L23,39 M48,44 L41,39 M16,29 L23,33 M48,29 L41,33"
        style={{ stroke: 'var(--accent)' }}
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function BodyOSShell() {
  const {
    user,
    authReady,
    dataLoading,
    activePage,
    setActivePage,
    profile,
    workouts,
    devices,
    toastMessage,
    refreshAllData,
    showToast,
  } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [siteTheme, setSiteTheme] = useState<SiteThemeId>(() => getStoredThemeId());

  useEffect(() => {
    applySiteTheme(siteTheme);
  }, [siteTheme]);

  const handleThemeSelect = (next: SiteThemeId) => {
    setSiteTheme(next);
    applySiteTheme(next);
    const meta = getThemeOption(next);
    showToast(`Website theme: ${meta.name}`);
  };

  // Real last-7-day workout bar chart for sidebar "Stronger Than Yesterday" widget
  const miniBars = useMemo(() => {
    const out: { iso: string; mins: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const mins = workouts
        .filter((w) => w.date === iso)
        .reduce((s, w) => s + w.durationMin, 0);
      out.push({ iso, mins });
    }
    return out;
  }, [workouts]);

  const maxMiniBar = Math.max(1, ...miniBars.map((b) => b.mins));
  const connectedCount = devices.filter((d) => d.status === 'connected').length;
  const bluetoothSupported =
    typeof navigator !== 'undefined' && typeof (navigator as Navigator & { bluetooth?: unknown }).bluetooth !== 'undefined';

  if (!authReady) {
    return (
      <div
        className="min-h-screen flex items-center justify-center text-emerald-300 text-sm"
        style={{ backgroundColor: 'var(--bg-base)' }}
      >
        Loading ONE PIECE Body OS...
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <ParticleCursorField />
        <AuthGate />
      </>
    );
  }

  const navigate = (page: NavPageId) => {
    setActivePage(page);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSync = async () => {
    await refreshAllData();
    showToast('Cloud data synced.');
  };

  const renderPage = () => {
    switch (activePage) {
      case 'home': return <HomePage />;
      case 'jarvis': return <JarvisPage />;
      case 'body': return <BodyIntelligencePage />;
      case 'diet': return <DietNutritionPage />;
      case 'workout': return <WorkoutPage />;
      case 'martial': return <MartialArtsPage />;
      case 'recovery': return <RecoveryPage />;
      case 'skincare': return <SkincarePage />;
      case 'connect': return <ConnectPage />;
      case 'community': return <CommunityPage />;
      case 'profile': return <ProfileSettingsPage />;
    }
  };

  const displayName = profile?.displayName || user.displayName || 'Athlete';
  const avatarInitial = displayName.charAt(0).toUpperCase();
  const goalSubtitle = profile ? formatGoalLabel(profile.goal) : 'Grand Line Athlete';

  return (
    <div
      className="relative min-h-screen flex flex-col text-emerald-50 transition-colors duration-300"
      style={{ backgroundColor: 'var(--bg-base)' }}
    >
      <AmbientOcean />
      <ParticleCursorField />

      {/* Top Cyber Horizontal Bar */}
      <header className="sticky top-0 z-30 h-16 px-3 sm:px-5 border-b theme-header-bar flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0 shrink-0">
          <button
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
            className="lg:hidden p-2 -ml-1 text-emerald-300 hover:text-white cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
          <button
            onClick={() => navigate('home')}
            className="flex items-center gap-2.5 text-left cursor-pointer group"
          >
            <OnePieceEmblem className="w-9 h-9 shrink-0 group-hover:scale-105 transition-transform" />
            <div className="leading-none">
              <span className="block font-display text-lg sm:text-xl font-black italic tracking-[0.06em] cyber-title-gradient">
                ONE PIECE
              </span>
              <span className="hidden sm:block text-[9px] tracking-[0.14em] uppercase text-emerald-300/75 mt-0.5">
                Grand Line 10D Body OS
              </span>
            </div>
          </button>
        </div>

        {/* Center Desktop Icon Tabs */}
        <nav
          className="hidden xl:flex items-center gap-1 overflow-x-auto no-scrollbar py-1"
          aria-label="Primary navigation"
        >
          {TOP_NAV_ITEMS.map(({ id, key, shortLabel, icon: Icon }) => {
            const active = activePage === id;
            return (
              <button
                key={key}
                onClick={() => navigate(id)}
                className={`flex flex-col items-center justify-center min-w-[62px] px-2 py-1.5 text-[10px] font-medium transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'cyber-nav-active text-white'
                    : 'text-zinc-400 hover:text-emerald-200 border border-transparent hover:bg-emerald-500/[0.08] rounded-lg'
                }`}
              >
                <Icon className={`w-4 h-4 mb-0.5 ${active ? 'text-emerald-300' : 'text-zinc-400'}`} />
                <span>{shortLabel}</span>
              </button>
            );
          })}
        </nav>

        {/* Right Color Switcher + Profile Chip */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden md:flex">
            <ThemeColorBar themeId={siteTheme} onChange={handleThemeSelect} />
          </div>
          <button
            onClick={() => navigate('profile')}
            className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-full border border-emerald-400/35 hover:border-emerald-300/75 transition-colors cursor-pointer bg-black/45"
          >
            <div
              className="w-8 h-8 rounded-full border border-white/40 text-white text-xs font-bold flex items-center justify-center shrink-0"
              style={{
                background: 'linear-gradient(135deg, var(--accent) 0%, var(--accent-2) 100%)',
              }}
            >
              {avatarInitial}
            </div>
            <div className="hidden sm:block text-left leading-tight min-w-0 max-w-[112px]">
              <p className="text-xs font-semibold text-white truncate">{displayName}</p>
              <p className="text-[10px] text-emerald-300/80 truncate">{goalSubtitle}</p>
            </div>
            <ChevronDown className="hidden sm:block w-3.5 h-3.5 text-emerald-300/70" />
          </button>
        </div>
      </header>

      {/* Body Layout: Slim Left Rail + Main Viewport */}
      <div className="relative z-10 flex-1 flex min-w-0">
        {/* Desktop Slim Left Cyber Rail */}
        <aside className="hidden lg:flex lg:flex-col w-52 shrink-0 sticky top-16 h-[calc(100vh-4rem-2.75rem)] border-r theme-header-bar p-3 gap-3 justify-between">
          <nav className="cyber-panel-sm p-2 space-y-0.5 overflow-y-auto" aria-label="Sidebar shortcuts">
            {SIDE_NAV_ITEMS.map(({ id, key, label, icon: Icon }) => {
              const active = activePage === id;
              return (
                <button
                  key={key}
                  onClick={() => navigate(id)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'cyber-nav-active text-white'
                      : 'text-zinc-400 hover:text-emerald-200 hover:bg-emerald-500/[0.08] rounded-md border border-transparent'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-emerald-300' : 'text-zinc-400'}`} />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Mini Momentum Card (Strictly Real Workout Minutes) */}
          <div className="cyber-panel-sm p-3.5 space-y-2.5 shrink-0">
            <div className="flex flex-col items-center text-center gap-1">
              <Crown className="w-5 h-5 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.55)]" />
              <p className="text-[11px] font-bold tracking-wide text-emerald-100 leading-tight">
                Stronger<br />Than Yesterday
              </p>
            </div>
            <div className="h-12 flex items-end justify-between gap-1 px-0.5">
              {miniBars.map((bar, idx) => {
                const pct = workouts.length === 0 ? 12 : Math.max(10, Math.round((bar.mins / maxMiniBar) * 100));
                return (
                  <div
                    key={bar.iso}
                    title={`${bar.iso}: ${bar.mins} min`}
                    className="flex-1 rounded-t-sm transition-all"
                    style={{
                      height: `${pct}%`,
                      background:
                        bar.mins > 0
                          ? idx === miniBars.length - 1
                            ? 'linear-gradient(180deg, var(--accent) 0%, var(--accent-2) 100%)'
                            : 'rgba(var(--accent-rgb), 0.72)'
                          : 'rgba(var(--accent-rgb), 0.14)',
                      boxShadow:
                        bar.mins > 0 && idx === miniBars.length - 1
                          ? '0 0 10px rgba(var(--accent-rgb), 0.65)'
                          : undefined,
                    }}
                  />
                );
              })}
            </div>
            <p className="text-[10px] text-center text-emerald-300/70 tabular-nums">
              {workouts.length > 0 ? `${workouts.length} sessions logged` : 'Log a workout to build'}
            </p>
          </div>
        </aside>

        {/* Mobile Slide-Out Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/80"
              onClick={() => setMobileOpen(false)}
            />
            <aside
              className="relative w-72 max-w-[82vw] h-full border-r border-emerald-400/25 p-5 flex flex-col z-10"
              style={{ backgroundColor: 'var(--bg-base)' }}
            >
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                  <OnePieceEmblem className="w-8 h-8" />
                  <span className="font-display text-lg font-black italic tracking-[0.06em] cyber-title-gradient">
                    ONE PIECE
                  </span>
                </div>
                <button
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close navigation"
                  className="p-2 text-zinc-400 hover:text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="mb-4 space-y-1.5">
                <p className="text-[10px] uppercase tracking-[0.14em] text-emerald-300/75 px-1">
                  Website Color Theme
                </p>
                <ThemeColorBar themeId={siteTheme} onChange={handleThemeSelect} />
              </div>
              <nav className="flex-1 space-y-1 overflow-y-auto">
                {SIDE_NAV_ITEMS.map(({ id, key, label, icon: Icon }) => {
                  const active = activePage === id;
                  return (
                    <button
                      key={`mob-${key}`}
                      onClick={() => navigate(id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium cursor-pointer ${
                        active
                          ? 'cyber-nav-active text-white'
                          : 'text-zinc-400 hover:text-white border border-transparent rounded-lg'
                      }`}
                    >
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-emerald-300' : 'text-zinc-500'}`} />
                      <span className="truncate">{label}</span>
                    </button>
                  );
                })}
                <button
                  onClick={() => navigate('community')}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium cursor-pointer ${
                    activePage === 'community'
                      ? 'cyber-nav-active text-white'
                      : 'text-zinc-400 hover:text-white border border-transparent rounded-lg'
                  }`}
                >
                  <Users className="w-4 h-4 shrink-0" />
                  <span className="truncate">Community</span>
                </button>
              </nav>
            </aside>
          </div>
        )}

        {/* Main Workspace Canvas with smooth 10D section transitions */}
        <main className="flex-1 min-w-0 w-full max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-6 py-4 sm:py-5 pb-16">
          <div key={activePage} className="page-enter-10d">
            {renderPage()}
          </div>
        </main>
      </div>

      {/* Bottom Cyber HUD Status Bar */}
      <footer className="sticky bottom-0 z-30 h-11 px-3 sm:px-5 border-t theme-header-bar flex items-center justify-between gap-3 text-[11px]">
        <div className="flex items-center gap-2.5 text-emerald-200/80 whitespace-nowrap">
          <span className="font-display font-bold tracking-[0.12em] text-white">ONE PIECE</span>
          <span className="text-emerald-500/40">|</span>
          <span className="font-mono text-[10px] text-emerald-300/80">
            {getThemeOption(siteTheme).name}
          </span>
        </div>

        <div className="md:hidden">
          <ThemeColorBar themeId={siteTheme} onChange={handleThemeSelect} compact />
        </div>

        <p className="hidden md:block text-xs text-emerald-200/75 italic tracking-wide truncate">
          &ldquo;Discipline today, freedom tomorrow.&rdquo;
        </p>

        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          <button
            onClick={() => navigate('connect')}
            className="hidden sm:inline-flex items-center gap-1.5 text-emerald-200/85 hover:text-emerald-300 cursor-pointer whitespace-nowrap"
          >
            <Wifi className={`w-3.5 h-3.5 ${connectedCount > 0 ? 'text-emerald-300' : 'text-zinc-400'}`} />
            <span>{connectedCount > 0 ? `${connectedCount} Linked` : 'No Watch Linked'}</span>
          </button>
          <button
            onClick={() => navigate('connect')}
            className="hidden sm:inline-flex items-center gap-1.5 text-emerald-200/85 hover:text-emerald-300 cursor-pointer whitespace-nowrap"
          >
            <Bluetooth className={`w-3.5 h-3.5 ${bluetoothSupported ? 'text-emerald-300' : 'text-zinc-400'}`} />
            <span>{bluetoothSupported ? 'Bluetooth API Ready' : 'Check Connect'}</span>
          </button>
          <button
            onClick={() => void handleSync()}
            disabled={dataLoading}
            className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full cyber-btn-glow text-black text-xs font-bold disabled:opacity-60 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${dataLoading ? 'animate-spin' : ''}`} />
            <span>{dataLoading ? 'Syncing' : 'Live Sync'}</span>
          </button>
        </div>
      </footer>

      {/* Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-14 right-4 z-50 max-w-sm cyber-panel-sm px-4 py-2.5 text-xs text-emerald-100"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <BodyOSShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
