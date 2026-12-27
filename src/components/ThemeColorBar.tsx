import { useEffect, useRef, useState } from 'react';
import { Palette, Check } from 'lucide-react';
import { getThemeOption, SITE_THEMES, SiteThemeId } from '../lib/themes';

interface ThemeColorBarProps {
  themeId: SiteThemeId;
  onChange: (id: SiteThemeId) => void;
  compact?: boolean;
}

export function ThemeColorBar({ themeId, onChange, compact = false }: ThemeColorBarProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const active = getThemeOption(themeId);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', onOutside);
    return () => window.removeEventListener('mousedown', onOutside);
  }, [open]);

  // Show top 6 quick orbs inline + expandable full 12-palette mixed-color gallery
  const quickThemes = SITE_THEMES.slice(0, compact ? 5 : 6);

  return (
    <div ref={containerRef} className="relative">
      <div
        role="group"
        aria-label="Website color theme"
        className={`inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-black/75 ${
          compact ? 'px-2 py-1' : 'px-2.5 py-1.5'
        }`}
      >
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          title={`Open all ${SITE_THEMES.length} aesthetic color palettes`}
          aria-expanded={open}
          className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-200 hover:text-white cursor-pointer pr-0.5"
        >
          <Palette className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
          {!compact && <span className="hidden 2xl:inline">12</span>}
        </button>

        {quickThemes.map((t) => {
          const isSelected = themeId === t.id;
          return (
            <button
              key={t.id}
              type="button"
              title={`${t.name} theme`}
              aria-label={`Switch website theme to ${t.name}`}
              aria-pressed={isSelected}
              onClick={() => onChange(t.id)}
              className={`relative rounded-full transition-all cursor-pointer shrink-0 ${
                compact ? 'w-3.5 h-3.5' : 'w-4 h-4'
              } ${
                isSelected
                  ? 'scale-125 ring-2 ring-white/95 ring-offset-1 ring-offset-black'
                  : 'opacity-80 hover:opacity-100 hover:scale-110'
              }`}
              style={{
                background: `conic-gradient(from 40deg, ${t.swatchPrimary}, ${t.swatchSecondary}, ${t.swatchTertiary}, ${t.swatchPrimary})`,
                boxShadow: isSelected ? `0 0 12px ${t.swatchPrimary}` : undefined,
              }}
            />
          );
        })}

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="text-[10px] font-mono text-emerald-300/85 hover:text-white px-1 cursor-pointer"
          aria-label="More themes"
        >
          +{SITE_THEMES.length - quickThemes.length}
        </button>
      </div>

      {/* Expandable Aesthetic Black + Mixed Color Picker */}
      {open && (
        <div
          className="fixed sm:absolute right-3 sm:right-0 top-16 sm:top-full sm:mt-2 w-[calc(100vw-1.5rem)] max-w-[360px] max-h-[calc(100vh-5.5rem)] overflow-y-auto cyber-panel-sm p-3.5 z-50 space-y-2.5"
          style={{ background: 'rgba(3, 4, 6, 0.97)' }}
        >
          <div className="flex items-center justify-between border-b border-emerald-400/20 pb-2">
            <div>
              <p className="text-xs font-bold text-white tracking-wide">Aesthetic Black Themes</p>
              <p className="text-[10px] text-emerald-300/80">Active: {active.name}</p>
            </div>
            <span className="text-[10px] font-mono text-zinc-400">{SITE_THEMES.length} Mixed</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {SITE_THEMES.map((t) => {
              const isSelected = themeId === t.id;
              return (
                <button
                  key={`pick-${t.id}`}
                  type="button"
                  onClick={() => {
                    onChange(t.id);
                    setOpen(false);
                  }}
                  className={`flex items-center gap-2 p-2 rounded-lg border text-left transition-all cursor-pointer ${
                    isSelected
                      ? 'border-white/75 bg-white/10'
                      : 'border-white/10 bg-black/60 hover:border-emerald-400/55 hover:bg-white/[0.06]'
                  }`}
                >
                  <span
                    className="w-6 h-6 rounded-full shrink-0 border border-white/25 flex items-center justify-center"
                    style={{
                      background: `conic-gradient(from 30deg, ${t.swatchPrimary}, ${t.swatchSecondary}, ${t.swatchTertiary}, ${t.swatchPrimary})`,
                      boxShadow: `0 0 10px ${t.swatchPrimary}66`,
                    }}
                  >
                    {isSelected && (
                      <Check
                        className={`w-3.5 h-3.5 drop-shadow ${
                          t.id === 'full_black' || t.id === 'black_red' || t.id === 'black_blue'
                            ? 'text-white'
                            : 'text-black'
                        }`}
                      />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[11px] font-semibold text-white leading-tight whitespace-nowrap">
                      {t.name}
                    </span>
                    <span className="flex items-center gap-1 mt-1">
                      <span className="w-2.5 h-1 rounded-full border border-white/20" style={{ background: t.swatchPrimary }} />
                      <span className="w-2.5 h-1 rounded-full border border-white/20" style={{ background: t.swatchSecondary }} />
                      <span className="w-2.5 h-1 rounded-full border border-white/20" style={{ background: t.swatchTertiary }} />
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
