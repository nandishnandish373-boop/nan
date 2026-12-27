import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff } from 'lucide-react';
import { getStoredThemeId, getThemeOption, SiteThemeId } from '../lib/themes';

interface JarvisHoloOrbProps {
  onOpenJarvis: () => void;
  size?: number;
}

/**
 * Voice-reactive JARVIS hologram canvas.
 * Supports optional live microphone waveform reactivity with Web Audio API
 * and displays an animated dual-accent hologram core when mic is idle.
 */
export function JarvisHoloOrb({ onOpenJarvis, size = 96 }: JarvisHoloOrbProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [micActive, setMicActive] = useState(false);
  const levelRef = useRef(0);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const stopMic = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setMicActive(false);
    levelRef.current = 0;
  };

  const toggleMic = async () => {
    if (micActive) {
      stopMic();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      streamRef.current = stream;
      audioCtxRef.current = ctx;
      setMicActive(true);

      const sample = () => {
        if (!streamRef.current) return;
        analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        levelRef.current = Math.min(1, sum / (data.length * 140));
        window.requestAnimationFrame(sample);
      };
      sample();
    } catch {
      onOpenJarvis();
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let theme = getThemeOption(getStoredThemeId());
    const onTheme = (e: Event) => {
      theme = getThemeOption((e as CustomEvent<SiteThemeId>).detail);
    };
    window.addEventListener('onepiece-theme-change', onTheme);

    let rafId = 0;
    let t = 0;
    const cx = size / 2;
    const cy = size / 2;

    const draw = () => {
      t += 0.032;
      ctx.clearRect(0, 0, size, size);

      const voiceAmp = levelRef.current > 0.02
        ? levelRef.current
        : 0.14 + 0.1 * Math.sin(t * 1.9);

      // Core aura glow
      const aura = ctx.createRadialGradient(cx, cy, 4, cx, cy, size * 0.48);
      aura.addColorStop(0, `rgba(${theme.accentRgb}, ${0.42 + voiceAmp * 0.35})`);
      aura.addColorStop(0.55, `rgba(${theme.accent2Rgb}, 0.22)`);
      aura.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.48, 0, Math.PI * 2);
      ctx.fill();

      // Voice-reactive radial wave ring (28 bars around sphere)
      const bars = 28;
      const baseR = size * 0.31;
      for (let i = 0; i < bars; i++) {
        const ang = (Math.PI * 2 * i) / bars + t * 0.35;
        const ripple = Math.sin(ang * 4 + t * 3.5) * 0.5 + 0.5;
        const len = 3 + voiceAmp * 14 * (0.4 + ripple * 0.8);
        const x1 = cx + Math.cos(ang) * baseR;
        const y1 = cy + Math.sin(ang) * baseR;
        const x2 = cx + Math.cos(ang) * (baseR + len);
        const y2 = cy + Math.sin(ang) * (baseR + len);
        ctx.strokeStyle = i % 2 === 0 ? `rgb(${theme.accentRgb})` : `rgb(${theme.accent2Rgb})`;
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }

      // Orbiting gyro ring
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.6);
      ctx.strokeStyle = `rgba(${theme.accent2Rgb}, 0.72)`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(0, 0, baseR * 1.12, baseR * 0.42, 0.3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      // Hologram helmet silhouette
      ctx.save();
      ctx.translate(cx, cy);
      ctx.fillStyle = 'rgba(4, 8, 16, 0.88)';
      ctx.strokeStyle = `rgb(${theme.accentRgb})`;
      ctx.lineWidth = 1.7;
      ctx.beginPath();
      ctx.arc(0, -1, size * 0.19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Glowing visor bar scaled by voice amplitude
      ctx.fillStyle = `rgba(${theme.accentRgb}, ${0.85 + voiceAmp * 0.15})`;
      const visorH = 4.2 + voiceAmp * 3.2;
      ctx.fillRect(-size * 0.12, -visorH / 2 - 1, size * 0.24, visorH);
      ctx.restore();

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('onepiece-theme-change', onTheme);
      stopMic();
    };
  }, [size]);

  return (
    <div className="relative shrink-0 flex flex-col items-center gap-1">
      <button
        type="button"
        onClick={onOpenJarvis}
        aria-label="Open JARVIS voice assistant"
        className="relative rounded-full cursor-pointer group"
        style={{ width: size, height: size }}
      >
        <canvas ref={canvasRef} style={{ width: size, height: size }} />
      </button>
      <button
        type="button"
        onClick={() => void toggleMic()}
        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-semibold cursor-pointer transition-colors ${
          micActive
            ? 'border-emerald-300 bg-emerald-400/25 text-white'
            : 'border-white/20 bg-black/70 text-zinc-300 hover:text-white'
        }`}
      >
        {micActive ? <Mic className="w-2.5 h-2.5" /> : <MicOff className="w-2.5 h-2.5" />}
        <span>{micActive ? 'Live Mic' : 'Mic React'}</span>
      </button>
    </div>
  );
}
