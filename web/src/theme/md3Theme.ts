import {
  Hct,
  MaterialDynamicColors,
  SchemeMonochrome,
  SchemeNeutral,
  SchemeTonalSpot,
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
  variant: 'monochrome' | 'neutral'
}

export const THEME_PRESETS: ThemePresetMeta[] = [
  {
    id: 'neutral',
    name: '高级中性灰',
    subtitle: '默认 · 纯净黑白灰层次',
    seed: '#757575',
    variant: 'monochrome',
  },
  {
    id: 'slate',
    name: '雾蓝灰',
    subtitle: '低饱和冷灰蓝控制台',
    seed: '#5B6F84',
    variant: 'neutral',
  },
  {
    id: 'sage',
    name: '鼠尾草灰',
    subtitle: '温和柔和护眼绿灰',
    seed: '#586E65',
    variant: 'neutral',
  },
  {
    id: 'stone',
    name: '暖岩灰',
    subtitle: 'Pixel 质感暖砂石调',
    seed: '#7A6E65',
    variant: 'neutral',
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

function createScheme(mode: ThemeMode, preset: ThemePresetId, customSeed: string): DynamicScheme {
  const isDark = mode === 'dark'
  if (preset === 'neutral') {
    return new SchemeMonochrome(Hct.fromInt(argbFromHex('#757575')), isDark, 0, '2025')
  }
  if (preset === 'custom') {
    const hex = normalizeHex(customSeed, DEFAULT_CUSTOM_SEED)
    return new SchemeTonalSpot(Hct.fromInt(argbFromHex(hex)), isDark, 0, '2025')
  }
  const meta = THEME_PRESETS.find((p) => p.id === preset) ?? THEME_PRESETS[0]
  return new SchemeNeutral(Hct.fromInt(argbFromHex(meta.seed)), isDark, 0, '2025')
}

export function buildMd3Tokens(
  mode: ThemeMode,
  preset: ThemePresetId,
  customSeed: string,
): Record<string, string> {
  const scheme = createScheme(mode, preset, customSeed)
  const isDark = mode === 'dark'

  const tokenMap: Record<string, string> = {
    '--md-sys-color-primary': hexFromArgb(mdc.primary().getArgb(scheme)),
    '--md-sys-color-on-primary': hexFromArgb(mdc.onPrimary().getArgb(scheme)),
    '--md-sys-color-primary-container': hexFromArgb(mdc.primaryContainer().getArgb(scheme)),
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
    '--md-sys-color-surface-container-low': hexFromArgb(mdc.surfaceContainerLow().getArgb(scheme)),
    '--md-sys-color-surface-container': hexFromArgb(mdc.surfaceContainer().getArgb(scheme)),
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

    // Harmonized semantic status tokens (soft tonal containers for both modes)
    '--md-sys-color-ok-container': isDark ? '#193529' : '#DFF4E8',
    '--md-sys-color-on-ok-container': isDark ? '#9CE2BE' : '#124D33',
    '--md-sys-color-ok-solid': isDark ? '#58BE8F' : '#1E7E53',
    '--md-sys-color-on-ok-solid': isDark ? '#0B2418' : '#FFFFFF',

    '--md-sys-color-warn-container': isDark ? '#3B2E14' : '#FBF0D9',
    '--md-sys-color-on-warn-container': isDark ? '#F5CE82' : '#5E420A',
    '--md-sys-color-warn-solid': isDark ? '#E3B04B' : '#A8720C',

    '--md-sys-color-info-container': isDark ? '#1B3144' : '#E1EFFA',
    '--md-sys-color-on-info-container': isDark ? '#A2CEF5' : '#154166',
    '--md-sys-color-info-solid': isDark ? '#68ACE0' : '#2A6EA6',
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

export function applyMd3Theme(mode: ThemeMode, preset: ThemePresetId, customSeed: string): void {
  const root = document.documentElement
  const tokens = buildMd3Tokens(mode, preset, customSeed)
  for (const [key, value] of Object.entries(tokens)) {
    root.style.setProperty(key, value)
  }
  root.classList.toggle('light', mode === 'light')
  root.classList.toggle('dark', mode === 'dark')
  root.dataset.themeMode = mode
  root.dataset.themePreset = preset
  root.style.colorScheme = mode
}
