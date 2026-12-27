import { useState } from 'react';
import { ShieldCheck, Mic, Activity, Flame } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AmbientOcean } from './AmbientOcean';

export function AuthGate() {
  const { signInWithGoogle, authError } = useApp();
  const [signingIn, setSigningIn] = useState(false);

  const handleSignIn = async () => {
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="relative min-h-screen flex items-center justify-center px-6 py-12 overflow-hidden">
      <AmbientOcean />
      <div className="relative z-10 max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
          <p className="text-xs font-medium tracking-[0.2em] uppercase text-emerald-400">
            Grand Line Ultimate Body OS
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.08] [text-wrap:balance]">
            Your body, nutrition, martial arts, and recovery in one AI operating system.
          </h1>
          <p className="text-base text-zinc-400 max-w-xl leading-relaxed">
            Built on the Grand Line Fitness foundation and upgraded with JARVIS conversational and real-time voice coaching, Indian food intelligence, 10 martial arts disciplines, wearable sync architecture, and isolated cloud persistence.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-emerald-500/15">
            <div className="space-y-1.5 pt-3">
              <Mic className="w-4 h-4 text-emerald-400" />
              <p className="text-sm font-medium text-white">JARVIS Live Voice</p>
              <p className="text-xs text-zinc-400">Real-time speech, food photo analysis, and context memory.</p>
            </div>
            <div className="space-y-1.5 pt-3">
              <Activity className="w-4 h-4 text-emerald-400" />
              <p className="text-sm font-medium text-white">Whole Body Data</p>
              <p className="text-xs text-zinc-400">Biometrics, recovery trends, and Bluetooth HR sync.</p>
            </div>
            <div className="space-y-1.5 pt-3">
              <Flame className="w-4 h-4 text-emerald-400" />
              <p className="text-sm font-medium text-white">10 Disciplines</p>
              <p className="text-xs text-zinc-400">Structured skill paths, gym plans, and daily skincare.</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 flex items-center">
          <div className="w-full glass-panel rounded-2xl p-8 space-y-6">
            <div className="space-y-2">
              <div className="font-display text-2xl font-bold tracking-[0.14em] text-white">
                ONE PIECE
              </div>
              <p className="text-sm text-zinc-400">
                Sign in with your Google account to isolate and sync your personal body OS records.
              </p>
            </div>

            {authError && (
              <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-200">
                {authError}
              </div>
            )}

            <button
              onClick={handleSignIn}
              disabled={signingIn}
              className="w-full min-h-[48px] flex items-center justify-center gap-3 rounded-xl bg-emerald-500 text-black font-semibold text-sm hover:bg-emerald-400 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="currentColor" d="M21.35 11.1h-9.18v2.73h5.51c-.24 1.27-.96 2.34-2.04 3.06v2.54h3.3c1.93-1.78 3.04-4.4 3.04-7.5 0-.72-.06-1.4-.18-2.07z" />
                <path fill="currentColor" d="M12.17 21c2.75 0 5.06-.91 6.75-2.47l-3.3-2.54c-.91.61-2.08.97-3.45.97-2.65 0-4.9-1.79-5.7-4.2H3.06v2.62C4.74 18.72 8.18 21 12.17 21z" />
                <path fill="currentColor" d="M6.47 12.76a5.98 5.98 0 0 1 0-3.82V6.32H3.06a9.84 9.84 0 0 0 0 8.86l3.41-2.42z" />
                <path fill="currentColor" d="M12.17 5.04c1.5 0 2.84.52 3.9 1.53l2.92-2.92C17.22 1.98 14.92 1 12.17 1 8.18 1 4.74 3.28 3.06 6.32l3.41 2.62c.8-2.41 3.05-4.2 5.7-4.2z" />
              </svg>
              {signingIn ? 'Signing in...' : 'Continue with Google'}
            </button>

            <div className="flex items-start gap-2.5 pt-2 border-t border-emerald-500/10 text-xs text-zinc-400">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <span>
                Your measurements, nutrition logs, workouts, and JARVIS chats are private to your account and never shared unless you opt in.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
