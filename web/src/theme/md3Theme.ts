import {
  Blend,
  Hct,
  MaterialDynamicColors,
  SchemeNeutral,
  SchemeTonalSpot,
  TonalPalette,
  argbFromHex,
  hexFromArgb,
  type DynamicScheme,
} from '@material/material-color-utilities'

export type ThemeMode = 'dark' | 'light'
export type ThemePresetId = 'neutral' | 'slate' | 'sage' | 'stone' | 'custom'

export interface ThemePresetMeta {
  id: Exclude<ThemePresetId, 'custom'>
  name: string
  subtitle: string
  seed: string
}

export const THEME_PRESETS: ThemePresetMeta[] = [
  {
    id: 'neutral',
    name: '石墨雾灰',
    subtitle: '默认 · 温润低饱和中性灰',
    seed: '#68707A',
  },
  {
    id: 'slate',
    name: '雾蓝灰',
    subtitle: '柔和冷灰蓝',
    seed: '#556E88',
  },
  {
    id: 'sage',
    name: '鼠尾草灰',
    subtitle: '柔和护眼绿灰',
    seed: '#526F63',
  },
  {
    id: 'stone',
    name: '暖岩灰',
    subtitle: '温和暖砂石调',
    seed: '#7D6E62',
  },
]

export const DEFAULT_THEME_PRESET: ThemePresetId = 'neutral'
export const DEFAULT_CUSTOM_SEED = '#607D8B'

const mdc = new MaterialDynamicColors()

export function normalizeHex(input: string, fallback = DEFAULT_CUSTOM_SEED): string {
  const cleaned = input.trim().replace(/^#/, '')
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`
  }
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const expanded = cleaned
      .split('')
      .map((c) => c + c)
      .join('')
    return `#${expanded.toUpperCase()}`
  }
  return fallback
}

function createScheme(
  mode: ThemeMode,
  preset: ThemePresetId,
  customSeed: string,
  wallpaperSeed?: string | null,
): DynamicScheme {
  const isDark = mode === 'dark'
  if (wallpaperSeed) {
    const hex = normalizeHex(wallpaperSeed, '#68707A')
    return new SchemeTonalSpot(Hct.fromInt(argbFromHex(hex)), isDark, 0, '2025')
  }
  if (preset === 'custom') {
    const hex = normalizeHex(customSeed, DEFAULT_CUSTOM_SEED)
    return new SchemeTonalSpot(Hct.fromInt(argbFromHex(hex)), isDark, 0, '2025')
  }
  const meta = THEME_PRESETS.find((p) => p.id === preset) ?? THEME_PRESETS[0]
  // SchemeNeutral keeps surfaces organically tinted & avoids stark #000/#FFF monochrome flatness
  return new SchemeNeutral(Hct.fromInt(argbFromHex(meta.seed)), isDark, 0, '2025')
}

export function buildMd3Tokens(
  mode: ThemeMode,
  preset: ThemePresetId,
  customSeed: string,
  wallpaperSeed?: string | null,
): Record<string, string> {
  const scheme = createScheme(mode, preset, customSeed, wallpaperSeed)
  const isDark = mode === 'dark'

  const surfaceContainerLow = hexFromArgb(mdc.surfaceContainerLow().getArgb(scheme))
  const surfaceContainer = hexFromArgb(mdc.surfaceContainer().getArgb(scheme))
  const primaryContainer = hexFromArgb(mdc.primaryContainer().getArgb(scheme))

  // Harmonize semantic status palettes toward the active theme / wallpaper source color (authentic MD3 Blend.harmonize)
  const sourceArgb = scheme.sourceColorArgb
  const okPalette = TonalPalette.fromInt(Blend.harmonize(argbFromHex('#3D8B68'), sourceArgb))
  const warnPalette = TonalPalette.fromInt(Blend.harmonize(argbFromHex('#B88428'), sourceArgb))
  const infoPalette = TonalPalette.fromInt(Blend.harmonize(argbFromHex('#3D78A8'), sourceArgb))

  const tokenMap: Record<string, string> = {
    '--md-sys-color-primary': hexFromArgb(mdc.primary().getArgb(scheme)),
    '--md-sys-color-on-primary': hexFromArgb(mdc.onPrimary().getArgb(scheme)),
    '--md-sys-color-primary-container': primaryContainer,
    '--md-sys-color-on-primary-container': hexFromArgb(mdc.onPrimaryContainer().getArgb(scheme)),
    '--md-sys-color-secondary': hexFromArgb(mdc.secondary().getArgb(scheme)),
    '--md-sys-color-on-secondary': hexFromArgb(mdc.onSecondary().getArgb(scheme)),
    '--md-sys-color-secondary-container': hexFromArgb(mdc.secondaryContainer().getArgb(scheme)),
    '--md-sys-color-on-secondary-container': hexFromArgb(mdc.onSecondaryContainer().getArgb(scheme)),
    '--md-sys-color-tertiary': hexFromArgb(mdc.tertiary().getArgb(scheme)),
    '--md-sys-color-on-tertiary': hexFromArgb(mdc.onTertiary().getArgb(scheme)),
    '--md-sys-color-tertiary-container': hexFromArgb(mdc.tertiaryContainer().getArgb(scheme)),
    '--md-sys-color-on-tertiary-container': hexFromArgb(mdc.onTertiaryContainer().getArgb(scheme)),
    '--md-sys-color-error': hexFromArgb(mdc.error().getArgb(scheme)),
    '--md-sys-color-on-error': hexFromArgb(mdc.onError().getArgb(scheme)),
    '--md-sys-color-error-container': hexFromArgb(mdc.errorContainer().getArgb(scheme)),
    '--md-sys-color-on-error-container': hexFromArgb(mdc.onErrorContainer().getArgb(scheme)),
    '--md-sys-color-surface': hexFromArgb(mdc.surface().getArgb(scheme)),
    '--md-sys-color-surface-dim': hexFromArgb(mdc.surfaceDim().getArgb(scheme)),
    '--md-sys-color-surface-bright': hexFromArgb(mdc.surfaceBright().getArgb(scheme)),
    '--md-sys-color-surface-container-lowest': hexFromArgb(mdc.surfaceContainerLowest().getArgb(scheme)),
    '--md-sys-color-surface-container-low': surfaceContainerLow,
    '--md-sys-color-surface-container': surfaceContainer,
    '--md-sys-color-surface-container-high': hexFromArgb(mdc.surfaceContainerHigh().getArgb(scheme)),
    '--md-sys-color-surface-container-highest': hexFromArgb(mdc.surfaceContainerHighest().getArgb(scheme)),
    '--md-sys-color-on-surface': hexFromArgb(mdc.onSurface().getArgb(scheme)),
    '--md-sys-color-on-surface-variant': hexFromArgb(mdc.onSurfaceVariant().getArgb(scheme)),
    '--md-sys-color-outline': hexFromArgb(mdc.outline().getArgb(scheme)),
    '--md-sys-color-outline-variant': hexFromArgb(mdc.outlineVariant().getArgb(scheme)),
    '--md-sys-color-inverse-surface': hexFromArgb(mdc.inverseSurface().getArgb(scheme)),
    '--md-sys-color-inverse-on-surface': hexFromArgb(mdc.inverseOnSurface().getArgb(scheme)),
    '--md-sys-color-inverse-primary': hexFromArgb(mdc.inversePrimary().getArgb(scheme)),
    '--md-sys-color-scrim': hexFromArgb(mdc.scrim().getArgb(scheme)),

    // Tinted acrylic base (subtle ambient hue blend so glass never looks chalky white or dead black)
    '--md-sys-color-acrylic-base': isDark
      ? `color-mix(in srgb, ${surfaceContainerLow} 92%, ${primaryContainer} 8%)`
      : `color-mix(in srgb, ${surfaceContainerLow} 90%, ${primaryContainer} 10%)`,
    '--md-sys-color-acrylic-hover': isDark
      ? `color-mix(in srgb, ${surfaceContainer} 88%, ${primaryContainer} 12%)`
      : `color-mix(in srgb, ${surfaceContainer} 86%, ${primaryContainer} 14%)`,

    // Harmonized semantic status tokens (softly shifted toward active theme / wallpaper hue)
    '--md-sys-color-ok-container': hexFromArgb(okPalette.tone(isDark ? 24 : 91)),
    '--md-sys-color-on-ok-container': hexFromArgb(okPalette.tone(isDark ? 88 : 22)),
    '--md-sys-color-ok-solid': hexFromArgb(okPalette.tone(isDark ? 72 : 42)),
    '--md-sys-color-on-ok-solid': hexFromArgb(okPalette.tone(isDark ? 14 : 99)),

    '--md-sys-color-warn-container': hexFromArgb(warnPalette.tone(isDark ? 24 : 92)),
    '--md-sys-color-on-warn-container': hexFromArgb(warnPalette.tone(isDark ? 88 : 24)),
    '--md-sys-color-warn-solid': hexFromArgb(warnPalette.tone(isDark ? 76 : 46)),

    '--md-sys-color-info-container': hexFromArgb(infoPalette.tone(isDark ? 24 : 92)),
    '--md-sys-color-on-info-container': hexFromArgb(infoPalette.tone(isDark ? 88 : 22)),
    '--md-sys-color-info-solid': hexFromArgb(infoPalette.tone(isDark ? 74 : 44)),
  }

  return tokenMap
}

export function getPresetPreviewColors(
  mode: ThemeMode,
  preset: ThemePresetId,
  customSeed = DEFAULT_CUSTOM_SEED,
): { primary: string; container: string; surface: string } {
  const scheme = createScheme(mode, preset, customSeed)
  return {
    primary: hexFromArgb(mdc.primary().getArgb(scheme)),
    container: hexFromArgb(mdc.primaryContainer().getArgb(scheme)),
    surface: hexFromArgb(mdc.surfaceContainerHighest().getArgb(scheme)),
  }
}

export function applyMd3Theme(
  mode: ThemeMode,
  preset: ThemePresetId,
  customSeed: string,
  wallpaperSeed?: string | null,
): void {
  const root = document.documentElement
  const tokens = buildMd3Tokens(mode, preset, customSeed, wallpaperSeed)
  for (const [key, value] of Object.entries(tokens)) {
    root.style.setProperty(key, value)
  }
  root.classList.toggle('light', mode === 'light')
  root.classList.toggle('dark', mode === 'dark')
  root.dataset.themeMode = mode
  root.dataset.themePreset = wallpaperSeed ? 'wallpaper' : preset
  root.style.colorScheme = mode
}
