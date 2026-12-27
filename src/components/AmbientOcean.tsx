export function AmbientOcean() {
  return (
    <div
      className="fixed inset-0 pointer-events-none overflow-hidden z-0 transition-colors duration-500"
      style={{ backgroundColor: 'var(--bg-base)' }}
      aria-hidden="true"
    >
      {/* Dynamic dual-accent cyber grid */}
      <div className="absolute inset-0 ocean-grid-bg opacity-70" />

      {/* Dual-accent atmospheric cosmic core glows */}
      <div
        className="absolute top-[6%] left-1/2 -translate-x-1/2 w-[820px] h-[540px] rounded-full blur-[135px] animate-prism-orbit"
        style={{ backgroundColor: 'rgba(var(--accent-rgb), 0.16)' }}
      />
      <div
        className="absolute -top-24 left-[12%] w-[480px] h-[440px] rounded-full blur-[125px]"
        style={{ backgroundColor: 'rgba(var(--accent-2-rgb), 0.14)' }}
      />
      <div
        className="absolute bottom-[-8%] right-[10%] w-[540px] h-[480px] rounded-full blur-[125px]"
        style={{ backgroundColor: 'rgba(var(--accent-2-rgb), 0.13)' }}
      />

      {/* Orbital 8D dimensional rings */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[720px] h-[720px] rounded-full border cyber-ring-spin"
        style={{ borderColor: 'rgba(var(--accent-rgb), 0.12)' }}
      >
        <div
          className="absolute inset-10 rounded-full border border-dashed"
          style={{ borderColor: 'rgba(var(--accent-2-rgb), 0.14)' }}
        />
      </div>
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full border cyber-ring-spin-reverse"
        style={{ borderColor: 'rgba(var(--accent-2-rgb), 0.11)' }}
      />

      {/* Perspective horizon grid floor */}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[180%] h-72 cyber-grid-floor opacity-38 [mask-image:linear-gradient(to_top,#000_10%,transparent_90%)]" />

      {/* Subtle Grand Line waves along bottom edge */}
      <div className="absolute bottom-0 left-0 w-[200%] h-32 opacity-30 animate-wave-slow">
        <svg viewBox="0 0 1440 160" className="w-full h-full" preserveAspectRatio="none">
          <path
            d="M0,104 C240,145 480,45 720,104 C960,152 1200,48 1440,104 L1440,160 L0,160 Z"
            style={{ fill: 'rgba(var(--accent-rgb), 0.11)' }}
          />
        </svg>
      </div>
      <div className="absolute bottom-0 left-0 w-[200%] h-24 opacity-26 animate-wave-reverse">
        <svg viewBox="0 0 1440 160" className="w-full h-full" preserveAspectRatio="none">
          <path
            d="M0,118 C320,62 640,148 960,108 C1200,72 1320,126 1440,118 L1440,160 L0,160 Z"
            style={{ fill: 'rgba(var(--accent-2-rgb), 0.12)' }}
          />
        </svg>
      </div>
    </div>
  );
}
