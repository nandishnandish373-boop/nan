export type SiteThemeId =
  | 'full_black'
  | 'black_white'
  | 'black_red'
  | 'black_yellow'
  | 'black_orange'
  | 'black_pink'
  | 'black_blue'
  | 'black_green'
  | 'aqua_prism'
  | 'nova'
  | 'crimson'
  | 'gold'
  | 'stealth_lime'
  | 'abyss_rose'
  | 'violet'
  | 'volcanic'
  | 'emerald'
  | 'bronze'
  | 'sakura'
  | 'frost';

export interface SiteThemeOption {
  id: SiteThemeId;
  name: string;
  swatchPrimary: string;
  swatchSecondary: string;
  swatchTertiary: string;
  heroFilter: string;
  accentHex: string;
  accent2Hex: string;
  accentRgb: string;
  accent2Rgb: string;
  bgHex: string;
}

export const SITE_THEMES: SiteThemeOption[] = [
  {
    id: 'full_black',
    name: 'Full Black',
    swatchPrimary: '#0a0a0a',
    swatchSecondary: '#3f3f46',
    swatchTertiary: '#f4f4f5',
    heroFilter: 'grayscale(1) contrast(1.18) brightness(0.95)',
    accentHex: '#e4e4e7',
    accent2Hex: '#52525b',
    accentRgb: '228, 228, 231',
    accent2Rgb: '82, 82, 91',
    bgHex: '#000000',
  },
  {
    id: 'black_white',
    name: 'Black + White',
    swatchPrimary: '#ffffff',
    swatchSecondary: '#d4d4d8',
    swatchTertiary: '#09090b',
    heroFilter: 'grayscale(1) contrast(1.25) brightness(1.1)',
    accentHex: '#ffffff',
    accent2Hex: '#d4d4d8',
    accentRgb: '255, 255, 255',
    accent2Rgb: '212, 212, 216',
    bgHex: '#000000',
  },
  {
    id: 'black_red',
    name: 'Black + Red',
    swatchPrimary: '#ff1744',
    swatchSecondary: '#ff5252',
    swatchTertiary: '#140004',
    heroFilter: 'hue-rotate(172deg) saturate(1.65) contrast(1.15)',
    accentHex: '#ff1744',
    accent2Hex: '#ff5252',
    accentRgb: '255, 23, 68',
    accent2Rgb: '255, 82, 82',
    bgHex: '#000000',
  },
  {
    id: 'black_yellow',
    name: 'Black + Yellow',
    swatchPrimary: '#ffe600',
    swatchSecondary: '#facc15',
    swatchTertiary: '#141414',
    heroFilter: 'hue-rotate(-140deg) saturate(1.55) brightness(1.08) contrast(1.12)',
    accentHex: '#ffe600',
    accent2Hex: '#facc15',
    accentRgb: '255, 230, 0',
    accent2Rgb: '250, 204, 21',
    bgHex: '#000000',
  },
  {
    id: 'black_orange',
    name: 'Black + Orange',
    swatchPrimary: '#ff6d00',
    swatchSecondary: '#ff9e40',
    swatchTertiary: '#140800',
    heroFilter: 'hue-rotate(202deg) saturate(1.6) brightness(1.06)',
    accentHex: '#ff6d00',
    accent2Hex: '#ff9e40',
    accentRgb: '255, 109, 0',
    accent2Rgb: '255, 158, 64',
    bgHex: '#000000',
  },
  {
    id: 'black_pink',
    name: 'Black + Pink',
    swatchPrimary: '#ff2ca8',
    swatchSecondary: '#ff80cd',
    swatchTertiary: '#14000d',
    heroFilter: 'hue-rotate(140deg) saturate(1.55) contrast(1.1)',
    accentHex: '#ff2ca8',
    accent2Hex: '#ff80cd',
    accentRgb: '255, 44, 168',
    accent2Rgb: '255, 128, 205',
    bgHex: '#000000',
  },
  {
    id: 'black_blue',
    name: 'Black + Blue',
    swatchPrimary: '#0088ff',
    swatchSecondary: '#38bdf8',
    swatchTertiary: '#000b18',
    heroFilter: 'hue-rotate(38deg) saturate(1.5) contrast(1.12)',
    accentHex: '#0088ff',
    accent2Hex: '#38bdf8',
    accentRgb: '0, 136, 255',
    accent2Rgb: '56, 189, 248',
    bgHex: '#000000',
  },
  {
    id: 'black_green',
    name: 'Black + Green',
    swatchPrimary: '#00ff41',
    swatchSecondary: '#4ade80',
    swatchTertiary: '#001406',
    heroFilter: 'hue-rotate(-58deg) saturate(1.5) brightness(1.05)',
    accentHex: '#00ff41',
    accent2Hex: '#4ade80',
    accentRgb: '0, 255, 65',
    accent2Rgb: '74, 222, 128',
    bgHex: '#000000',
  },
  {
    id: 'aqua_prism',
    name: 'Aqua Prism',
    swatchPrimary: '#00f0ff',
    swatchSecondary: '#00ffa6',
    swatchTertiary: '#8b5cf6',
    heroFilter: 'hue-rotate(0deg) saturate(1.2) contrast(1.06)',
    accentHex: '#00f0ff',
    accent2Hex: '#8b5cf6',
    accentRgb: '0, 240, 255',
    accent2Rgb: '139, 92, 246',
    bgHex: '#020406',
  },
  {
    id: 'crimson',
    name: 'Obsidian Ember',
    swatchPrimary: '#ff2e5f',
    swatchSecondary: '#ff7b29',
    swatchTertiary: '#fbbf24',
    heroFilter: 'hue-rotate(164deg) saturate(1.42) contrast(1.1)',
    accentHex: '#ff2e5f',
    accent2Hex: '#ff7b29',
    accentRgb: '255, 46, 95',
    accent2Rgb: '255, 123, 41',
    bgHex: '#060204',
  },
  {
    id: 'gold',
    name: 'Midnight Gold',
    swatchPrimary: '#fbbf24',
    swatchSecondary: '#f59e0b',
    swatchTertiary: '#fffbeb',
    heroFilter: 'hue-rotate(228deg) saturate(1.35) brightness(1.08)',
    accentHex: '#fbbf24',
    accent2Hex: '#f97316',
    accentRgb: '251, 191, 36',
    accent2Rgb: '249, 115, 22',
    bgHex: '#050402',
  },
  {
    id: 'stealth_lime',
    name: 'Stealth Neon',
    swatchPrimary: '#a3e635',
    swatchSecondary: '#06b6d4',
    swatchTertiary: '#22c55e',
    heroFilter: 'hue-rotate(-72deg) saturate(1.3) brightness(1.05)',
    accentHex: '#a3e635',
    accent2Hex: '#06b6d4',
    accentRgb: '163, 230, 53',
    accent2Rgb: '6, 182, 212',
    bgHex: '#020503',
  },
  {
    id: 'nova',
    name: 'Cyber Nova',
    swatchPrimary: '#00e5ff',
    swatchSecondary: '#a855f7',
    swatchTertiary: '#ec4899',
    heroFilter: 'hue-rotate(20deg) saturate(1.3) contrast(1.08)',
    accentHex: '#00e5ff',
    accent2Hex: '#a855f7',
    accentRgb: '0, 229, 255',
    accent2Rgb: '168, 85, 247',
    bgHex: '#020309',
  },
  {
    id: 'abyss_rose',
    name: 'Abyss Rose',
    swatchPrimary: '#f43f8e',
    swatchSecondary: '#818cf8',
    swatchTertiary: '#38bdf8',
    heroFilter: 'hue-rotate(138deg) saturate(1.35) contrast(1.08)',
    accentHex: '#f43f8e',
    accent2Hex: '#818cf8',
    accentRgb: '244, 63, 142',
    accent2Rgb: '129, 140, 248',
    bgHex: '#050208',
  },
  {
    id: 'violet',
    name: 'Ultraviolet',
    swatchPrimary: '#c084fc',
    swatchSecondary: '#f43f8e',
    swatchTertiary: '#38bdf8',
    heroFilter: 'hue-rotate(96deg) saturate(1.36) contrast(1.06)',
    accentHex: '#c084fc',
    accent2Hex: '#f43f8e',
    accentRgb: '192, 132, 252',
    accent2Rgb: '244, 63, 142',
    bgHex: '#040208',
  },
  {
    id: 'volcanic',
    name: 'Volcanic Blue',
    swatchPrimary: '#3b82f6',
    swatchSecondary: '#fb7185',
    swatchTertiary: '#60a5fa',
    heroFilter: 'hue-rotate(48deg) saturate(1.35) contrast(1.08)',
    accentHex: '#3b82f6',
    accent2Hex: '#fb7185',
    accentRgb: '59, 130, 246',
    accent2Rgb: '251, 113, 133',
    bgHex: '#020409',
  },
  {
    id: 'emerald',
    name: 'Emerald Core',
    swatchPrimary: '#00f5a8',
    swatchSecondary: '#2dd4bf',
    swatchTertiary: '#6ee7b7',
    heroFilter: 'hue-rotate(-24deg) saturate(1.12)',
    accentHex: '#00f5a8',
    accent2Hex: '#2dd4bf',
    accentRgb: '0, 245, 168',
    accent2Rgb: '45, 212, 191',
    bgHex: '#020505',
  },
  {
    id: 'bronze',
    name: 'Royal Bronze',
    swatchPrimary: '#f97316',
    swatchSecondary: '#eab308',
    swatchTertiary: '#fde68a',
    heroFilter: 'hue-rotate(205deg) saturate(1.35) brightness(1.06)',
    accentHex: '#f97316',
    accent2Hex: '#eab308',
    accentRgb: '249, 115, 22',
    accent2Rgb: '234, 179, 8',
    bgHex: '#060301',
  },
  {
    id: 'sakura',
    name: 'Sakura Night',
    swatchPrimary: '#f9a8d4',
    swatchSecondary: '#7dd3fc',
    swatchTertiary: '#e9d5ff',
    heroFilter: 'hue-rotate(124deg) saturate(0.95) brightness(1.12)',
    accentHex: '#f9a8d4',
    accent2Hex: '#7dd3fc',
    accentRgb: '249, 168, 212',
    accent2Rgb: '125, 211, 252',
    bgHex: '#040308',
  },
  {
    id: 'frost',
    name: 'Frost Titanium',
    swatchPrimary: '#7dd3fc',
    swatchSecondary: '#e2e8f0',
    swatchTertiary: '#38bdf8',
    heroFilter: 'hue-rotate(18deg) saturate(0.45) brightness(1.16)',
    accentHex: '#7dd3fc',
    accent2Hex: '#cbd5e1',
    accentRgb: '125, 211, 252',
    accent2Rgb: '203, 213, 225',
    bgHex: '#020407',
  },
];

const STORAGE_KEY = 'onepiece_site_theme_v4';
export const DEFAULT_THEME_ID: SiteThemeId = 'full_black';

export function getStoredThemeId(): SiteThemeId {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY) as SiteThemeId | null;
    if (raw && SITE_THEMES.some((t) => t.id === raw)) return raw;
  } catch {
    // Ignore storage failures
  }
  return DEFAULT_THEME_ID;
}

export function getThemeOption(id: SiteThemeId): SiteThemeOption {
  return SITE_THEMES.find((t) => t.id === id) ?? SITE_THEMES[0];
}

export function applySiteTheme(id: SiteThemeId): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-theme', id);
  try {
    window.localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // Ignore storage failures
  }
  window.dispatchEvent(new CustomEvent('onepiece-theme-change', { detail: id }));
}
