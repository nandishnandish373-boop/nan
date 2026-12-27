import { useEffect, useRef } from 'react';
import { getStoredThemeId, getThemeOption, SiteThemeId } from '../lib/themes';

interface Particle8D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  isSecondary: boolean;
  alpha: number;
  phase: number;
  freq: number;
}

interface TrailNode {
  x: number;
  y: number;
  life: number;
  size: number;
  vx: number;
  vy: number;
  isSecondary: boolean;
}

interface PulseRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

/**
 * Interactive 8D spatial particle field & dual-accent cyber crosshair reticle.
 * Dynamically adapts its primary/secondary colors to the active website theme.
 */
export function ParticleCursorField() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isCoarsePointer =
      typeof window !== 'undefined' &&
      window.matchMedia('(pointer: coarse)').matches;

    let activeTheme = getThemeOption(getStoredThemeId());
    let rgb1 = activeTheme.accentRgb;
    let rgb2 = activeTheme.accent2Rgb;

    const onThemeChange = (e: Event) => {
      const id = (e as CustomEvent<SiteThemeId>).detail;
      activeTheme = getThemeOption(id);
      rgb1 = activeTheme.accentRgb;
      rgb2 = activeTheme.accent2Rgb;
    };
    window.addEventListener('onepiece-theme-change', onThemeChange);

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const particleCount = width < 768 ? 58 : 116;
    const particles: Particle8D[] = Array.from({ length: particleCount }, (_, i) => ({
      x: (Math.random() - 0.5) * 1.95,
      y: (Math.random() - 0.5) * 1.95,
      z: Math.random() * 1.5 + 0.3,
      vx: (Math.random() - 0.5) * 0.0006,
      vy: (Math.random() - 0.5) * 0.0005 - 0.00018,
      vz: (Math.random() - 0.5) * 0.00068,
      size: Math.random() * 2.2 + 0.9,
      isSecondary: i % 3 === 0,
      alpha: Math.random() * 0.58 + 0.25,
      phase: Math.random() * Math.PI * 2,
      freq: 0.7 + Math.random() * 1.1,
    }));

    const trail: TrailNode[] = [];
    const pulses: PulseRing[] = [];

    const pointer = {
      x: width * 0.5,
      y: height * 0.5,
      tx: width * 0.5,
      ty: height * 0.5,
      active: false,
      pressed: false,
      rx: 0,
      ry: 0,
      rz: 0,
      zOffset: 0,
      targetZOffset: 0,
    };

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const dx = e.clientX - pointer.tx;
      const dy = e.clientY - pointer.ty;
      pointer.tx = e.clientX;
      pointer.ty = e.clientY;
      pointer.active = true;

      if (!prefersReduced && (Math.abs(dx) > 1.2 || Math.abs(dy) > 1.2)) {
        const spawnCount = Math.min(3, Math.ceil(Math.hypot(dx, dy) / 14));
        for (let i = 0; i < spawnCount; i++) {
          trail.push({
            x: e.clientX + (Math.random() - 0.5) * 6,
            y: e.clientY + (Math.random() - 0.5) * 6,
            vx: -dx * 0.04 + (Math.random() - 0.5) * 0.9,
            vy: -dy * 0.04 + (Math.random() - 0.5) * 0.9,
            life: 1,
            size: Math.random() * 2.5 + 1.1,
            isSecondary: Math.random() > 0.55,
          });
        }
        if (trail.length > 96) trail.splice(0, trail.length - 96);
      }
    };

    const handleDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      pointer.pressed = true;
      pointer.active = true;
      if (prefersReduced) return;
      pulses.push({
        x: e.clientX,
        y: e.clientY,
        radius: 8,
        maxRadius: 108,
        alpha: 0.95,
      });
      for (let i = 0; i < 16; i++) {
        const angle = (Math.PI * 2 * i) / 16 + Math.random() * 0.25;
        const speed = Math.random() * 3.1 + 1.4;
        trail.push({
          x: e.clientX,
          y: e.clientY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 1,
          size: Math.random() * 2.5 + 1.2,
          isSecondary: i % 2 === 0,
        });
      }
    };

    const handleUp = () => {
      pointer.pressed = false;
    };

    const handleLeave = () => {
      pointer.active = false;
    };

    const handleScroll = () => {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      pointer.targetZOffset = (window.scrollY / maxScroll) * 0.42;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerdown', handleDown, { passive: true });
    window.addEventListener('pointerup', handleUp, { passive: true });
    window.addEventListener('pointerleave', handleLeave);
    window.addEventListener('scroll', handleScroll, { passive: true });

    let rafId = 0;
    let tick = 0;

    const render = () => {
      tick += 0.016;
      ctx.clearRect(0, 0, width, height);

      const prevX = pointer.x;
      const prevY = pointer.y;
      pointer.x += (pointer.tx - pointer.x) * 0.2;
      pointer.y += (pointer.ty - pointer.y) * 0.2;
      const smoothVx = pointer.x - prevX;
      const smoothVy = pointer.y - prevY;
      const speed = Math.hypot(smoothVx, smoothVy);

      const nx = (pointer.x / Math.max(1, width) - 0.5) * 2;
      const ny = (pointer.y / Math.max(1, height) - 0.5) * 2;
      pointer.ry += (nx * 0.3 - pointer.ry) * 0.06;
      pointer.rx += (-ny * 0.24 - pointer.rx) * 0.06;
      pointer.rz += (smoothVx * 0.01 - pointer.rz) * 0.08;
      pointer.zOffset += (pointer.targetZOffset - pointer.zOffset) * 0.06;

      const cosY = Math.cos(pointer.ry);
      const sinY = Math.sin(pointer.ry);
      const cosX = Math.cos(pointer.rx);
      const sinX = Math.sin(pointer.rx);
      const cosZ = Math.cos(pointer.rz);
      const sinZ = Math.sin(pointer.rz);

      const projected: Array<{
        sx: number;
        sy: number;
        scale: number;
        alpha: number;
        isSecondary: boolean;
        size: number;
      }> = [];

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!prefersReduced) {
          p.x += p.vx;
          p.y += p.vy;
          p.z += p.vz;

          if (p.x > 1.08) p.x = -1.08;
          if (p.x < -1.08) p.x = 1.08;
          if (p.y > 1.08) p.y = -1.08;
          if (p.y < -1.08) p.y = 1.08;
          if (p.z > 1.9) p.z = 0.28;
          if (p.z < 0.28) p.z = 1.9;
        }

        // 8D harmonic wave modulation along Z
        const waveZ = Math.sin(tick * p.freq + p.phase) * 0.09;
        const x1 = p.x * cosY - (p.z - 1 + waveZ) * sinY;
        const z1 = p.x * sinY + (p.z - 1 + waveZ) * cosY;
        const y2 = p.y * cosX - z1 * sinX;
        const z2 = p.y * sinX + z1 * cosX;
        const x3 = x1 * cosZ - y2 * sinZ;
        const y3 = x1 * sinZ + y2 * cosZ;

        const depth = Math.max(0.28, z2 + 1.45 - pointer.zOffset);
        const perspective = 1.18 / depth;
        const sx = width * 0.5 + x3 * width * 0.56 * perspective;
        const sy = height * 0.5 + y3 * height * 0.56 * perspective;

        if (sx < -40 || sx > width + 40 || sy < -40 || sy > height + 40) continue;

        const twinkle = 0.78 + 0.22 * Math.sin(tick * 2.2 + p.phase);
        const alpha = Math.min(0.88, p.alpha * perspective * 0.7 * twinkle);
        projected.push({ sx, sy, scale: perspective, alpha, isSecondary: p.isSecondary, size: p.size });
      }

      // Constellation links using dual theme colors
      ctx.lineWidth = 0.75;
      for (let i = 0; i < projected.length; i++) {
        const a = projected[i];
        for (let j = i + 1; j < projected.length; j++) {
          const b = projected[j];
          const dx = a.sx - b.sx;
          const dy = a.sy - b.sy;
          const distSq = dx * dx + dy * dy;
          if (distSq < 12000) {
            const dist = Math.sqrt(distSq);
            const lineAlpha = (1 - dist / 109) * 0.16;
            const c = a.isSecondary || b.isSecondary ? rgb2 : rgb1;
            ctx.strokeStyle = `rgba(${c}, ${lineAlpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(a.sx, a.sy);
            ctx.lineTo(b.sx, b.sy);
            ctx.stroke();
          }
        }
      }

      // Dual-color vortex halo + magnetic tether beams to cursor
      if (!isCoarsePointer && pointer.active) {
        const cursorGlow = ctx.createRadialGradient(pointer.x, pointer.y, 0, pointer.x, pointer.y, 195);
        cursorGlow.addColorStop(0, `rgba(${rgb1}, 0.16)`);
        cursorGlow.addColorStop(0.5, `rgba(${rgb2}, 0.08)`);
        cursorGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = cursorGlow;
        ctx.beginPath();
        ctx.arc(pointer.x, pointer.y, 195, 0, Math.PI * 2);
        ctx.fill();

        let links = 0;
        for (let i = 0; i < projected.length && links < 11; i++) {
          const pt = projected[i];
          const d = Math.hypot(pt.sx - pointer.x, pt.sy - pointer.y);
          if (d < 175) {
            links++;
            const tetherAlpha = (1 - d / 175) * 0.45;
            const c = pt.isSecondary ? rgb2 : rgb1;
            ctx.strokeStyle = `rgba(${c}, ${tetherAlpha.toFixed(3)})`;
            ctx.lineWidth = 0.9;
            ctx.beginPath();
            ctx.moveTo(pointer.x, pointer.y);
            ctx.lineTo(pt.sx, pt.sy);
            ctx.stroke();
          }
        }
      }

      // Draw particles
      for (let i = 0; i < projected.length; i++) {
        const pt = projected[i];
        const r = Math.max(0.75, pt.size * pt.scale * 0.92);
        const c = pt.isSecondary ? rgb2 : rgb1;
        ctx.fillStyle = `rgba(${c}, ${pt.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, r, 0, Math.PI * 2);
        ctx.fill();

        if (r > 1.75) {
          ctx.fillStyle = `rgba(${c}, ${(pt.alpha * 0.25).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(pt.sx, pt.sy, r * 2.9, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Trail nodes
      for (let i = trail.length - 1; i >= 0; i--) {
        const t = trail[i];
        t.x += t.vx;
        t.y += t.vy;
        t.vx *= 0.94;
        t.vy *= 0.94;
        t.life -= 0.028;
        if (t.life <= 0) {
          trail.splice(i, 1);
          continue;
        }
        const c = t.isSecondary ? rgb2 : rgb1;
        ctx.fillStyle = `rgba(${c}, ${(t.life * 0.78).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(t.x, t.y, t.size * t.life, 0, Math.PI * 2);
        ctx.fill();
      }

      // Dual-color click shockwaves
      for (let i = pulses.length - 1; i >= 0; i--) {
        const ring = pulses[i];
        ring.radius += (ring.maxRadius - ring.radius) * 0.12 + 1.2;
        ring.alpha -= 0.03;
        if (ring.alpha <= 0) {
          pulses.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = `rgba(${rgb1}, ${ring.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(${rgb2}, ${(ring.alpha * 0.65).toFixed(3)})`;
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.arc(ring.x, ring.y, ring.radius * 0.66, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 8D Dual-Hue Orbital Crosshair Reticle
      if (!isCoarsePointer && pointer.active && !prefersReduced) {
        const baseR = pointer.pressed ? 14 : 22 + Math.min(11, speed * 0.35);
        const angle = tick * 1.25 + pointer.rz * 3.2;

        ctx.save();
        ctx.translate(pointer.x, pointer.y);

        // Outer primary segmented ring
        ctx.rotate(angle);
        ctx.strokeStyle = `rgba(${rgb1}, 0.8)`;
        ctx.lineWidth = 1.35;
        for (let seg = 0; seg < 4; seg++) {
          const start = (Math.PI / 2) * seg + 0.18;
          const end = (Math.PI / 2) * seg + 0.9;
          ctx.beginPath();
          ctx.arc(0, 0, baseR, start, end);
          ctx.stroke();
        }

        // Elliptical tilted 8D orbital gyro ring (secondary accent)
        ctx.rotate(-angle * 1.9);
        ctx.strokeStyle = `rgba(${rgb2}, 0.62)`;
        ctx.lineWidth = 1.05;
        ctx.beginPath();
        ctx.ellipse(0, 0, baseR * 1.18, baseR * 0.48, tick * 0.8, 0, Math.PI * 2);
        ctx.stroke();

        // Inner counter-rotating arc ring
        ctx.strokeStyle = `rgba(${rgb1}, 0.48)`;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(0, 0, baseR * 0.54, 0.3, Math.PI - 0.3);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, 0, baseR * 0.54, Math.PI + 0.3, Math.PI * 2 - 0.3);
        ctx.stroke();
        ctx.restore();

        // Cardinal crosshair ticks + glowing diamond core
        ctx.save();
        ctx.translate(pointer.x, pointer.y);
        ctx.strokeStyle = `rgba(${rgb1}, 0.92)`;
        ctx.lineWidth = 1.15;
        const innerGap = 7;
        const outerTick = baseR + 8;
        ctx.beginPath();
        ctx.moveTo(-outerTick, 0);
        ctx.lineTo(-innerGap, 0);
        ctx.moveTo(innerGap, 0);
        ctx.lineTo(outerTick, 0);
        ctx.moveTo(0, -outerTick);
        ctx.lineTo(0, -innerGap);
        ctx.moveTo(0, innerGap);
        ctx.lineTo(0, outerTick);
        ctx.stroke();

        ctx.fillStyle = `rgb(${rgb1})`;
        ctx.beginPath();
        ctx.moveTo(0, -3.2);
        ctx.lineTo(3.2, 0);
        ctx.lineTo(0, 3.2);
        ctx.lineTo(-3.2, 0);
        ctx.closePath();
        ctx.fill();

        ctx.font = '600 9px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = `rgba(${rgb2}, 0.72)`;
        ctx.fillText(
          `8D ${Math.round(pointer.x)}·${Math.round(pointer.y)} Δ${(pointer.ry * 10).toFixed(1)}`,
          baseR + 11,
          -baseR + 4,
        );
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('onepiece-theme-change', onThemeChange);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerdown', handleDown);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointerleave', handleLeave);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40"
    />
  );
}
