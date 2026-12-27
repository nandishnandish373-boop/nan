import React, { useEffect, useRef } from 'react';

export type DepthMode = 'off' | 'subtle' | 'hyper';

interface Spatial8DCardProps {
  children: React.ReactNode;
  className?: string;
  /** Depth mode controlling pitch, yaw, roll, shift, and specular sheen */
  depthMode?: DepthMode;
  /** Ambient harmonic phase offset (radians) so cards float independently */
  phaseOffset?: number;
  /** Optional click handler if used as an interactive tile */
  onClick?: () => void;
  /** Optional accessible label when clickable */
  ariaLabel?: string;
  /** Extra tilt multiplier (default 1) */
  intensity?: number;
  /** Tag type for semantic structure */
  as?: 'div' | 'section' | 'aside' | 'button';
}

/**
 * 8D Spatial HUD Container:
 * Reacts across 8 visual axes (X shift, Y shift, Z lift, Pitch, Yaw, Roll inertia,
 * dual-accent specular light sweep, and autonomous harmonic breathing phase).
 */
export function Spatial8DCard({
  children,
  className = '',
  depthMode = 'hyper',
  phaseOffset = 0,
  onClick,
  ariaLabel,
  intensity = 1,
  as = 'div',
}: Spatial8DCardProps) {
  const outerRef = useRef<HTMLElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const glareRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    const glare = glareRef.current;
    if (!outer || !inner) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isCoarse =
      typeof window !== 'undefined' &&
      window.matchMedia('(pointer: coarse)').matches;

    if (depthMode === 'off' || prefersReduced) {
      inner.style.transform = '';
      if (glare) glare.style.opacity = '0';
      return;
    }

    const mult = (depthMode === 'hyper' ? 1 : 0.45) * intensity;
    const maxTilt = 10.5 * mult;
    const maxShift = 7 * mult;
    const floatAmp = 2.6 * mult;

    let hovering = false;
    let targetRx = 0;
    let targetRy = 0;
    let targetRz = 0;
    let targetTx = 0;
    let targetTy = 0;
    let targetTz = 0;
    let targetGx = 50;
    let targetGy = 50;
    let prevNx = 0;

    let rx = 0;
    let ry = 0;
    let rz = 0;
    let tx = 0;
    let ty = 0;
    let tz = 0;
    let gx = 50;
    let gy = 50;
    let glareOpacity = 0.08;
    let targetGlare = 0.08;

    const onMove = (e: PointerEvent) => {
      if (isCoarse || e.pointerType === 'touch') return;
      const rect = outer.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      const velX = Math.max(-1, Math.min(1, (nx - prevNx) * 8));
      prevNx = nx;

      hovering = true;
      targetRy = nx * maxTilt;
      targetRx = -ny * maxTilt;
      targetRz = velX * 1.45 * mult;
      targetTx = nx * maxShift;
      targetTy = ny * maxShift;
      targetTz = 14 * mult;
      targetGx = ((nx + 1) / 2) * 100;
      targetGy = ((ny + 1) / 2) * 100;
      targetGlare = depthMode === 'hyper' ? 0.55 : 0.28;
    };

    const onLeave = () => {
      hovering = false;
      targetRx = 0;
      targetRy = 0;
      targetRz = 0;
      targetTx = 0;
      targetTy = 0;
      targetTz = 0;
      targetGlare = 0.08;
    };

    outer.addEventListener('pointermove', onMove, { passive: true });
    outer.addEventListener('pointerleave', onLeave);

    let rafId = 0;
    const start = performance.now();

    const frame = (now: number) => {
      const t = (now - start) * 0.0011 + phaseOffset;

      // Subtle autonomous harmonic 8D breathing when idle
      const idleRx = hovering ? 0 : Math.sin(t * 0.9) * 1.4 * mult;
      const idleRy = hovering ? 0 : Math.cos(t * 0.7) * 1.9 * mult;
      const idleTy = hovering ? 0 : Math.sin(t * 1.15) * floatAmp;
      const idleTz = hovering ? 0 : (Math.sin(t * 0.6) * 0.5 + 0.5) * 4 * mult;

      rx += (targetRx + idleRx - rx) * 0.11;
      ry += (targetRy + idleRy - ry) * 0.11;
      rz += (targetRz - rz) * 0.12;
      tx += (targetTx - tx) * 0.11;
      ty += (targetTy + idleTy - ty) * 0.11;
      tz += (targetTz + idleTz - tz) * 0.11;
      gx += (targetGx - gx) * 0.14;
      gy += (targetGy - gy) * 0.14;
      glareOpacity += (targetGlare - glareOpacity) * 0.1;

      inner.style.transform = `perspective(1050px) translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, ${tz.toFixed(2)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotateZ(${rz.toFixed(2)}deg)`;

      if (glare) {
        glare.style.opacity = glareOpacity.toFixed(3);
        glare.style.background = `radial-gradient(circle 280px at ${gx.toFixed(1)}% ${gy.toFixed(1)}%, rgba(var(--accent-rgb), 0.28), rgba(var(--accent-2-rgb), 0.12) 45%, transparent 74%)`;
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      outer.removeEventListener('pointermove', onMove);
      outer.removeEventListener('pointerleave', onLeave);
    };
  }, [depthMode, intensity, phaseOffset]);

  const setRef = (node: HTMLElement | null) => {
    outerRef.current = node;
  };

  const innerContent = (
    <div
      ref={innerRef}
      className="relative h-full w-full will-change-transform [transform-style:preserve-3d]"
    >
      <div className={`relative h-full w-full overflow-hidden ${className}`}>
        {/* 8D Specular Dual-Accent Light Sweep */}
        <div
          ref={glareRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-200 mix-blend-screen"
          style={{ opacity: 0.08 }}
        />
        <div className="relative z-20 h-full w-full">{children}</div>
      </div>
    </div>
  );

  if (as === 'button') {
    return (
      <button
        ref={setRef}
        type="button"
        onClick={onClick}
        aria-label={ariaLabel}
        className="block h-full w-full text-left [perspective:1100px] cursor-pointer"
      >
        {innerContent}
      </button>
    );
  }

  if (as === 'section') {
    return (
      <section ref={setRef} className="h-full w-full [perspective:1100px]">
        {innerContent}
      </section>
    );
  }

  if (as === 'aside') {
    return (
      <aside ref={setRef} className="h-full w-full [perspective:1100px]">
        {innerContent}
      </aside>
    );
  }

  return (
    <div
      ref={setRef}
      onClick={onClick}
      className={`h-full w-full [perspective:1100px] ${onClick ? 'cursor-pointer' : ''}`}
    >
      {innerContent}
    </div>
  );
}
