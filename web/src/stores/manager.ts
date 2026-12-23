import { reactive } from 'vue'
import { apiRequest, getStoredToken, setStoredToken, UnauthorizedError } from '../api/client'
import {
  applyMd3Theme,
  DEFAULT_CUSTOM_SEED,
  DEFAULT_THEME_PRESET,
  normalizeHex,
  type ThemeMode,
  type ThemePresetId,
} from '../theme/md3Theme'
import {
  clearWallpaperBlob,
  loadWallpaperBlob,
  saveWallpaperBlob,
} from '../theme/wallpaperStore'
import { extractSeedColorFromBlob } from '../theme/wallpaperColor'
import type {
  BrowserProfile,
  BrowserStatus,
  GameView,
  JobRecord,
  ManagerSettings,
  NativeHubStatus,
  QueueSnapshot,
  SelfUpdateStatus,
  SystemInfo,
} from '../types'

export type NavTab = 'dashboard' | 'catalog' | 'queue' | 'browser' | 'logs' | 'settings'

export interface ToastItem {
  id: number
  kind: 'success' | 'error' | 'info'
  text: string
}

const VALID_PRESETS: ThemePresetId[] = ['neutral', 'slate', 'sage', 'stone', 'custom']

function loadStoredThemeMode(): ThemeMode {
  const raw = localStorage.getItem('cgm_theme')
  return raw === 'light' ? 'light' : 'dark'
}

function loadStoredThemePreset(): ThemePresetId {
  const raw = localStorage.getItem('cgm_theme_preset') as ThemePresetId | null
  return raw && VALID_PRESETS.includes(raw) ? raw : DEFAULT_THEME_PRESET
}

function loadStoredThemeSeed(): string {
  const raw = localStorage.getItem('cgm_theme_seed')
  return raw ? normalizeHex(raw, DEFAULT_CUSTOM_SEED) : DEFAULT_CUSTOM_SEED
}

function loadStoredNavExpanded(): boolean {
  const raw = localStorage.getItem('cgm_nav_expanded')
  if (raw === '0') return false
  if (raw === '1') return true
  return typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
}

function loadStoredNumber(key: string, fallback: number, min: number, max: number): number {
  const raw = localStorage.getItem(key)
  if (raw === null) return fallback
  const n = Number(raw)
  if (!Number.isFinite(n)) return fallback
  return Math.max(min, Math.min(max, n))
}

function loadStoredBool(key: string, fallback: boolean): boolean {
  const raw = localStorage.getItem(key)
  if (raw === '0') return false
  if (raw === '1') return true
  return fallback
}

let toastSeq = 1

export const store = reactive({
  activeTab: 'dashboard' as NavTab,
  theme: loadStoredThemeMode(),
  themePreset: loadStoredThemePreset(),
  themeSeed: loadStoredThemeSeed(),
  wallpaperUrl: '',
  wallpaperName: localStorage.getItem('cgm_bg_name') || '',
  wallpaperSeed: localStorage.getItem('cgm_bg_seed') || '',
  wallpaperAutoColor: loadStoredBool('cgm_bg_auto_color', true),
  wallpaperBlur: loadStoredNumber('cgm_bg_blur', 8, 0, 32),
  wallpaperOpacity: loadStoredNumber('cgm_bg_opacity', 65, 0, 100),
  navExpanded: loadStoredNavExpanded(),
  authModalOpen: false,
  authenticated: true,
  tokenInput: getStoredToken(),

  loading: false,
  systemInfo: null as SystemInfo | null,
  catalog: [] as GameView[],
  browserStatus: null as BrowserStatus | null,
  nativeStatus: null as NativeHubStatus | null,
  browserProfiles: [] as BrowserProfile[],
  queue: {
    current: null,
    waiting: [],
    waiting_count: 0,
    history: [],
  } as QueueSnapshot,
  settings: null as ManagerSettings | null,
  updateStatus: null as SelfUpdateStatus | null,

  activeJobDrawer: null as JobRecord | null,
  toasts: [] as ToastItem[],
})

export function syncActiveTheme() {
  const dynamicSeed =
    store.wallpaperUrl && store.wallpaperAutoColor && store.wallpaperSeed
      ? store.wallpaperSeed
      : null
  applyMd3Theme(store.theme, store.themePreset, store.themeSeed, dynamicSeed)
}

export function applyTheme(theme: ThemeMode) {
  store.theme = theme
  localStorage.setItem('cgm_theme', theme)
  syncActiveTheme()
}

export function applyThemePreset(preset: ThemePresetId) {
  store.themePreset = preset
  localStorage.setItem('cgm_theme_preset', preset)
  // Manually selecting a preset pauses wallpaper auto-color so user's choice takes effect immediately
  if (store.wallpaperAutoColor && store.wallpaperUrl) {
    store.wallpaperAutoColor = false
    localStorage.setItem('cgm_bg_auto_color', '0')
  }
  syncActiveTheme()
}

export function applyCustomThemeSeed(seedHex: string) {
  const normalized = normalizeHex(seedHex, store.themeSeed)
  store.themeSeed = normalized
  store.themePreset = 'custom'
  localStorage.setItem('cgm_theme_seed', normalized)
  localStorage.setItem('cgm_theme_preset', 'custom')
  if (store.wallpaperAutoColor && store.wallpaperUrl) {
    store.wallpaperAutoColor = false
    localStorage.setItem('cgm_bg_auto_color', '0')
  }
  syncActiveTheme()
}

export function resetThemeToDefault() {
  store.themePreset = DEFAULT_THEME_PRESET
  localStorage.setItem('cgm_theme_preset', DEFAULT_THEME_PRESET)
  if (store.wallpaperAutoColor && store.wallpaperUrl) {
    store.wallpaperAutoColor = false
    localStorage.setItem('cgm_bg_auto_color', '0')
  }
  syncActiveTheme()
}

export function setWallpaperAutoColor(enabled: boolean) {
  store.wallpaperAutoColor = enabled
  localStorage.setItem('cgm_bg_auto_color', enabled ? '1' : '0')
  syncActiveTheme()
}

export async function initWallpaper() {
  const blob = await loadWallpaperBlob()
  if (blob) {
    if (store.wallpaperUrl) URL.revokeObjectURL(store.wallpaperUrl)
    store.wallpaperUrl = URL.createObjectURL(blob)
    if (!store.wallpaperSeed) {
      const seed = await extractSeedColorFromBlob(blob)
      store.wallpaperSeed = seed
      localStorage.setItem('cgm_bg_seed', seed)
    }
    syncActiveTheme()
  }
}

export async function setWallpaperFile(file: File) {
  if (!file.type.startsWith('image/')) {
    notify('请选择图片文件', 'error')
    return
  }
  try {
    await saveWallpaperBlob(file)
    if (store.wallpaperUrl) URL.revokeObjectURL(store.wallpaperUrl)
    store.wallpaperUrl = URL.createObjectURL(file)
    store.wallpaperName = file.name
    localStorage.setItem('cgm_bg_name', file.name)

    const extracted = await extractSeedColorFromBlob(file)
    store.wallpaperSeed = extracted
    localStorage.setItem('cgm_bg_seed', extracted)
    store.wallpaperAutoColor = true
    localStorage.setItem('cgm_bg_auto_color', '1')
    syncActiveTheme()

    notify('背景已应用并自动匹配主题色', 'success')
  } catch {
    notify('保存背景图片失败', 'error')
  }
}

export async function clearWallpaper() {
  await clearWallpaperBlob()
  if (store.wallpaperUrl) {
    URL.revokeObjectURL(store.wallpaperUrl)
    store.wallpaperUrl = ''
  }
  store.wallpaperName = ''
  store.wallpaperSeed = ''
  localStorage.removeItem('cgm_bg_name')
  localStorage.removeItem('cgm_bg_seed')
  syncActiveTheme()
  notify('已清除自定义背景', 'info')
}

export function setWallpaperBlur(blur: number) {
  const clamped = Math.max(0, Math.min(32, Math.round(blur)))
  store.wallpaperBlur = clamped
  localStorage.setItem('cgm_bg_blur', String(clamped))
}

export function setWallpaperOpacity(opacity: number) {
  const clamped = Math.max(0, Math.min(100, Math.round(opacity)))
  store.wallpaperOpacity = clamped
  localStorage.setItem('cgm_bg_opacity', String(clamped))
}

export function toggleNavExpanded() {
  store.navExpanded = !store.navExpanded
  localStorage.setItem('cgm_nav_expanded', store.navExpanded ? '1' : '0')
}

export function notify(text: string, kind: 'success' | 'error' | 'info' = 'info') {
  const id = toastSeq++
  store.toasts.push({ id, kind, text })
  setTimeout(() => {
    const idx = store.toasts.findIndex((t) => t.id === id)
    if (idx !== -1) store.toasts.splice(idx, 1)
  }, 4200)
}

function handleErr(err: unknown, silent = false) {
  if (err instanceof UnauthorizedError) {
    store.authenticated = false
    store.authModalOpen = true
    return
  }
  if (!silent) {
    notify(err instanceof Error ? err.message : String(err), 'error')
  }
}

export async function verifyAndSaveToken(token: string): Promise<boolean> {
  try {
    setStoredToken(token)
    await apiRequest('/api/auth', { method: 'POST', body: { token } })
    store.authenticated = true
    store.authModalOpen = false
    store.tokenInput = token
    notify('鉴权通过', 'success')
    await refreshAll()
    return true
  } catch (err) {
    setStoredToken('')
    store.authenticated = false
    notify(err instanceof Error ? err.message : '访问令牌无效', 'error')
    return false
  }
}

export async function refreshOverview(silent = true) {
  try {
    const [sysRes, catRes, brRes, nativeRes, qRes] = await Promise.all([
      apiRequest<SystemInfo>('/api/manager/system-info'),
      apiRequest<GameView[]>('/api/manager/catalog'),
      apiRequest<BrowserStatus>('/api/browser/status'),
      apiRequest<NativeHubStatus>('/api/native/status'),
      apiRequest<QueueSnapshot>('/api/queue?history_limit=30'),
    ])
    store.systemInfo = sysRes.data
    store.catalog = catRes.data
    store.browserStatus = brRes.data
    store.nativeStatus = nativeRes.data
    store.queue = qRes.data
    store.authenticated = true
  } catch (err) {
    handleErr(err, silent)
  }
}

export async function refreshBrowserProfiles(silent = true) {
  try {
    const res = await apiRequest<BrowserProfile[]>('/api/browser/profiles')
    store.browserProfiles = res.data
  } catch (err) {
    handleErr(err, silent)
  }
}

export async function refreshSettings(silent = true) {
  try {
    const res = await apiRequest<ManagerSettings>('/api/manager/settings')
    store.settings = res.data
  } catch (err) {
    handleErr(err, silent)
  }
}

export async function refreshUpdateStatus(silent = true) {
  try {
    const res = await apiRequest<SelfUpdateStatus>('/api/manager/update/status')
    store.updateStatus = res.data
  } catch (err) {
    handleErr(err, silent)
  }
}

export async function refreshAll() {
  store.loading = true
  try {
    await Promise.all([
      refreshOverview(false),
      refreshBrowserProfiles(true),
      refreshSettings(true),
      refreshUpdateStatus(true),
    ])
  } finally {
    store.loading = false
  }
}

export function openJobDrawer(job: JobRecord) {
  store.activeJobDrawer = job
}
