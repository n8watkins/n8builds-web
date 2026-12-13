/**
 * Scribe's color themes as CSS variables for the demo: the six preset palettes
 * value for value from the app (native/ui/kit/theme.slint, which copies
 * app/src/App.css), and the custom theme stepped off its five core colors as
 * the app does (app/src/lib/customTheme.ts). The demo sets them on its root;
 * every rule in scribe-demo.css reads them.
 */

export type ThemeName = 'midnight' | 'ocean' | 'slate' | 'emerald' | 'violet' | 'daylight' | 'custom'

export interface CustomColors {
  background: string
  surface: string
  accent: string
  text: string
  textMuted: string
}

export interface Palette {
  bg: string
  bgElevated: string
  sidebarBg: string
  cardTop: string
  cardBottom: string
  glow1: string
  glow2: string
  border: string
  /** `--scribe-surface-rgb`: "r, g, b", given an alpha at each use. */
  surfaceRgb: string
  surfaceSolid: string
  surfaceStrong: string
  surfaceSunken: string
  surfaceRaised: string
  surfaceKbd: string
  accent: string
  accentStrong: string
  accentBright: string
  accentOn: string
  accentSoft: string
  accentGlow: string
  accentRing: string
  text: string
  textSecondary: string
  textMuted: string
  textFaint: string
  danger: string
  success: string
  warning: string
  light: boolean
}

const DARK_SURFACES = {
  surfaceRgb: '7, 11, 20',
  surfaceSolid: '#111827',
  surfaceStrong: '#1e293b',
  surfaceSunken: '#0b1220',
  surfaceRaised: '#0b1322',
  surfaceKbd: '#070b14',
}
const DARK_STATUS = { danger: '#fca5a5', success: '#86efac', warning: '#fcd34d', light: false }

export const PRESETS: Record<Exclude<ThemeName, 'custom'>, Palette> = {
  midnight: {
    bg: '#070b14',
    bgElevated: '#0d1320',
    sidebarBg: 'rgba(13, 19, 32, 0.86)',
    cardTop: 'rgba(23, 32, 51, 0.82)',
    cardBottom: 'rgba(13, 19, 32, 0.92)',
    glow1: 'rgba(34, 211, 238, 0.11)',
    glow2: 'rgba(139, 92, 246, 0.1)',
    border: 'rgba(148, 163, 184, 0.18)',
    ...DARK_SURFACES,
    accent: '#22d3ee',
    accentStrong: '#38bdf8',
    accentBright: '#67e8f9',
    accentOn: '#06111f',
    accentSoft: 'rgba(34, 211, 238, 0.24)',
    accentGlow: 'rgba(34, 211, 238, 0.08)',
    accentRing: 'rgba(34, 211, 238, 0.12)',
    text: '#f8fafc',
    textSecondary: '#cbd5e1',
    textMuted: '#94a3b8',
    textFaint: '#7e8ea4',
    ...DARK_STATUS,
  },
  ocean: {
    bg: '#04141c',
    bgElevated: '#0a2230',
    sidebarBg: 'rgba(10, 34, 48, 0.88)',
    cardTop: 'rgba(15, 48, 66, 0.82)',
    cardBottom: 'rgba(8, 28, 40, 0.92)',
    glow1: 'rgba(45, 212, 191, 0.14)',
    glow2: 'rgba(56, 189, 248, 0.12)',
    border: 'rgba(125, 211, 252, 0.2)',
    ...DARK_SURFACES,
    accent: '#2dd4bf',
    accentStrong: '#38bdf8',
    accentBright: '#5eead4',
    accentOn: '#042029',
    accentSoft: 'rgba(45, 212, 191, 0.26)',
    accentGlow: 'rgba(45, 212, 191, 0.1)',
    accentRing: 'rgba(45, 212, 191, 0.14)',
    text: '#ecfeff',
    textSecondary: '#bae6fd',
    textMuted: '#7dd3fc',
    textFaint: '#67a4c2',
    ...DARK_STATUS,
  },
  slate: {
    bg: '#0b0e14',
    bgElevated: '#151a23',
    sidebarBg: 'rgba(21, 26, 35, 0.9)',
    cardTop: 'rgba(33, 40, 54, 0.82)',
    cardBottom: 'rgba(18, 23, 31, 0.92)',
    glow1: 'rgba(129, 140, 248, 0.1)',
    glow2: 'rgba(148, 163, 184, 0.08)',
    border: 'rgba(148, 163, 184, 0.2)',
    ...DARK_SURFACES,
    accent: '#818cf8',
    accentStrong: '#a5b4fc',
    accentBright: '#c7d2fe',
    accentOn: '#0d1020',
    accentSoft: 'rgba(129, 140, 248, 0.26)',
    accentGlow: 'rgba(129, 140, 248, 0.1)',
    accentRing: 'rgba(129, 140, 248, 0.14)',
    text: '#f1f5f9',
    textSecondary: '#cbd5e1',
    textMuted: '#94a3b8',
    textFaint: '#8695aa',
    ...DARK_STATUS,
  },
  emerald: {
    bg: '#05140d',
    bgElevated: '#0a2117',
    sidebarBg: 'rgba(8, 32, 22, 0.88)',
    cardTop: 'rgba(13, 48, 33, 0.82)',
    cardBottom: 'rgba(7, 28, 19, 0.92)',
    glow1: 'rgba(52, 211, 153, 0.14)',
    glow2: 'rgba(16, 185, 129, 0.1)',
    border: 'rgba(110, 231, 183, 0.2)',
    ...DARK_SURFACES,
    accent: '#10b981',
    accentStrong: '#34d399',
    accentBright: '#6ee7b7',
    accentOn: '#03130c',
    accentSoft: 'rgba(16, 185, 129, 0.26)',
    accentGlow: 'rgba(16, 185, 129, 0.1)',
    accentRing: 'rgba(16, 185, 129, 0.14)',
    text: '#ecfdf5',
    textSecondary: '#bbf7d0',
    textMuted: '#86c5a3',
    textFaint: '#6fa087',
    ...DARK_STATUS,
  },
  violet: {
    bg: '#0c0a1a',
    bgElevated: '#181233',
    sidebarBg: 'rgba(24, 18, 51, 0.9)',
    cardTop: 'rgba(40, 30, 74, 0.82)',
    cardBottom: 'rgba(20, 15, 40, 0.92)',
    glow1: 'rgba(167, 139, 250, 0.14)',
    glow2: 'rgba(217, 70, 239, 0.1)',
    border: 'rgba(196, 181, 253, 0.2)',
    ...DARK_SURFACES,
    accent: '#8b5cf6',
    accentStrong: '#a78bfa',
    accentBright: '#c4b5fd',
    accentOn: '#100b20',
    accentSoft: 'rgba(167, 139, 250, 0.26)',
    accentGlow: 'rgba(167, 139, 250, 0.1)',
    accentRing: 'rgba(167, 139, 250, 0.14)',
    text: '#f5f3ff',
    textSecondary: '#ddd6fe',
    textMuted: '#a99fce',
    textFaint: '#968bbd',
    ...DARK_STATUS,
  },
  // Pewter, the light theme, stored as "daylight" as the app stores it.
  daylight: {
    bg: '#d6dadf',
    bgElevated: '#e8ebef',
    sidebarBg: 'rgba(232, 235, 239, 0.92)',
    cardTop: 'rgba(255, 255, 255, 0.7)',
    cardBottom: 'rgba(232, 235, 239, 0.9)',
    glow1: 'rgba(7, 89, 133, 0.06)',
    glow2: 'rgba(71, 85, 105, 0.05)',
    border: 'rgba(31, 41, 55, 0.14)',
    surfaceRgb: '214, 218, 223',
    surfaceSolid: '#cdd2d8',
    surfaceStrong: '#9aa3ad',
    surfaceSunken: '#ccd1d7',
    surfaceRaised: '#eef1f4',
    surfaceKbd: '#e2e6ea',
    accent: '#075985',
    accentStrong: '#0c4a6e',
    accentBright: '#0369a1',
    accentOn: '#f8fafc',
    accentSoft: 'rgba(7, 89, 133, 0.18)',
    accentGlow: 'rgba(7, 89, 133, 0.08)',
    accentRing: 'rgba(7, 89, 133, 0.16)',
    text: '#1f2937',
    textSecondary: '#374151',
    textMuted: '#4b5563',
    textFaint: '#525c6a',
    danger: '#991b1b',
    success: '#166534',
    warning: '#92400e',
    light: true,
  },
}

/** The theme cards, in the app's order, with its names, lines and palette strips. */
export const THEME_CARDS: { key: ThemeName; name: string; line: string; swatches?: string[] }[] = [
  { key: 'midnight', name: 'Midnight', line: 'Deep navy, cyan accent', swatches: ['#070b14', '#0d1320', '#22d3ee', '#38bdf8', '#f8fafc'] },
  { key: 'ocean', name: 'Ocean', line: 'Deep teal, sky-blue accent', swatches: ['#04141c', '#0a2230', '#2dd4bf', '#38bdf8', '#ecfeff'] },
  { key: 'slate', name: 'Slate', line: 'Graphite, indigo accent', swatches: ['#0b0e14', '#151a23', '#818cf8', '#a5b4fc', '#f1f5f9'] },
  { key: 'emerald', name: 'Emerald', line: 'Forest, green accent', swatches: ['#05140d', '#0a2117', '#10b981', '#34d399', '#ecfdf5'] },
  { key: 'violet', name: 'Violet', line: 'Plum, purple accent', swatches: ['#0c0a1a', '#181233', '#a78bfa', '#c084fc', '#f5f3ff'] },
  { key: 'daylight', name: 'Pewter', line: 'Light, soft gray', swatches: ['#d6dadf', '#e8ebef', '#075985', '#0c4a6e', '#1f2937'] },
  { key: 'custom', name: 'Custom', line: 'Your own colors' },
]

/* ---------- the custom theme (customTheme.ts) ---------- */

type Rgb = { r: number; g: number; b: number }
const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)))

export function parseHex(hex: string): Rgb {
  const h = hex.trim().replace(/^#/, '')
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return { r: 0, g: 0, b: 0 }
  return { r: parseInt(full.slice(0, 2), 16), g: parseInt(full.slice(2, 4), 16), b: parseInt(full.slice(4, 6), 16) }
}
const toHex = ({ r, g, b }: Rgb) => `#${[r, g, b].map((n) => clamp(n).toString(16).padStart(2, '0')).join('')}`
const rgba = (hex: string, a: number) => {
  const { r, g, b } = parseHex(hex)
  return `rgba(${r}, ${g}, ${b}, ${a})`
}
export const lighten = (hex: string, amt: number) => {
  const { r, g, b } = parseHex(hex)
  return toHex({ r: r + (255 - r) * amt, g: g + (255 - g) * amt, b: b + (255 - b) * amt })
}
export const darken = (hex: string, amt: number) => {
  const { r, g, b } = parseHex(hex)
  return toHex({ r: r * (1 - amt), g: g * (1 - amt), b: b * (1 - amt) })
}
export const mix = (a: string, b: string, t: number) => {
  const ca = parseHex(a)
  const cb = parseHex(b)
  return toHex({ r: ca.r + (cb.r - ca.r) * t, g: ca.g + (cb.g - ca.g) * t, b: ca.b + (cb.b - ca.b) * t })
}
const linear = (c: number) => {
  const s = c / 255
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
}
export const luminance = (hex: string) => {
  const { r, g, b } = parseHex(hex)
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
}

/** `deriveCustomThemeVars`: the five core colors used directly, the rest stepped off them. */
export function customPalette(c: CustomColors): Palette {
  const { r, g, b } = parseHex(c.background)
  return {
    bg: c.background,
    bgElevated: c.surface,
    sidebarBg: rgba(c.surface, 0.9),
    cardTop: rgba(lighten(c.surface, 0.06), 0.82),
    cardBottom: rgba(c.background, 0.92),
    glow1: rgba(c.accent, 0.12),
    glow2: rgba(c.accent, 0.08),
    border: rgba(c.text, 0.18),
    surfaceRgb: `${r}, ${g}, ${b}`,
    surfaceSolid: lighten(c.surface, 0.02),
    surfaceStrong: lighten(c.surface, 0.08),
    surfaceSunken: darken(c.surface, 0.04),
    surfaceRaised: darken(c.surface, 0.02),
    surfaceKbd: darken(c.background, 0.02),
    accent: c.accent,
    accentStrong: lighten(c.accent, 0.1),
    accentBright: lighten(c.accent, 0.2),
    accentOn: luminance(c.accent) > 0.5 ? darken(c.background, 0.05) : '#f8fafc',
    accentSoft: rgba(c.accent, 0.26),
    accentGlow: rgba(c.accent, 0.1),
    accentRing: rgba(c.accent, 0.14),
    text: c.text,
    textSecondary: mix(c.text, c.textMuted, 0.5),
    textMuted: c.textMuted,
    textFaint: mix(c.textMuted, c.background, 0.2),
    ...DARK_STATUS,
  }
}

export const paletteOf = (name: ThemeName, custom: CustomColors): Palette => (name === 'custom' ? customPalette(custom) : PRESETS[name])

/** The palette as the CSS variables scribe-demo.css reads. */
export function themeVars(p: Palette): Record<string, string> {
  return {
    '--s-bg': p.bg,
    '--s-bg-elevated': p.bgElevated,
    '--s-sidebar-bg': p.sidebarBg,
    '--s-card-top': p.cardTop,
    '--s-card-bottom': p.cardBottom,
    '--s-glow-1': p.glow1,
    '--s-glow-2': p.glow2,
    '--s-border': p.border,
    '--s-surface-rgb': p.surfaceRgb,
    '--s-surface-solid': p.surfaceSolid,
    '--s-surface-strong': p.surfaceStrong,
    '--s-surface-sunken': p.surfaceSunken,
    '--s-surface-raised': p.surfaceRaised,
    '--s-surface-kbd': p.surfaceKbd,
    '--s-accent': p.accent,
    '--s-accent-strong': p.accentStrong,
    '--s-accent-bright': p.accentBright,
    '--s-accent-on': p.accentOn,
    '--s-accent-soft': p.accentSoft,
    '--s-accent-glow': p.accentGlow,
    '--s-accent-ring': p.accentRing,
    '--s-text': p.text,
    '--s-text-secondary': p.textSecondary,
    '--s-text-muted': p.textMuted,
    '--s-text-faint': p.textFaint,
    '--s-danger': p.danger,
    '--s-success': p.success,
    '--s-warning': p.warning,
    'colorScheme': p.light ? 'light' : 'dark',
  }
}
