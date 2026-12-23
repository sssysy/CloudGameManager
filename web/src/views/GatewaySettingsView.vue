<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { apiRequest } from '../api/client'
import {
  applyCustomThemeSeed,
  applyTheme,
  applyThemePreset,
  clearWallpaper,
  notify,
  openJobDrawer,
  refreshSettings,
  refreshUpdateStatus,
  resetThemeToDefault,
  setWallpaperAutoColor,
  setWallpaperBlur,
  setWallpaperFile,
  setWallpaperOpacity,
  store,
  verifyAndSaveToken,
} from '../stores/manager'
import {
  getPresetPreviewColors,
  normalizeHex,
  THEME_PRESETS,
  type ThemeMode,
} from '../theme/md3Theme'
import type { JobRecord, ManagerSettings, SelfUpdateStatus } from '../types'
import StatusBadge from '../components/StatusBadge.vue'
import MdIcon from '../components/md3/MdIcon.vue'
import MdButton from '../components/md3/MdButton.vue'
import MdSwitch from '../components/md3/MdSwitch.vue'
import MdSlider from '../components/md3/MdSlider.vue'
import MdSegmentedGroup from '../components/md3/MdSegmentedGroup.vue'

const saving = ref(false)
const verifyingToken = ref(false)
const checkingUpdate = ref(false)
const applyingUpdate = ref(false)
const rollingBack = ref(false)
const restarting = ref(false)
const copiedKey = ref('')
const showGatewayTools = ref(false)
const probeGameId = ref('okww')
const probePath = ref('/api/health')
const probeResult = ref('')
const probing = ref(false)
const customHexInput = ref(store.themeSeed)
const wallpaperInputRef = ref<HTMLInputElement | null>(null)

function triggerWallpaperUpload() {
  wallpaperInputRef.value?.click()
}

async function onWallpaperFileSelected(evt: Event) {
  const input = evt.target as HTMLInputElement
  const file = input.files?.[0]
  if (file) {
    await setWallpaperFile(file)
  }
  input.value = ''
}

watch(
  () => store.themeSeed,
  (val) => {
    customHexInput.value = val
  },
)

const themeModeOptions = [
  { value: 'dark', label: '深色', icon: 'dark_mode' },
  { value: 'light', label: '浅色', icon: 'light_mode' },
]

const presetSwatches = computed(() =>
  THEME_PRESETS.map((preset) => ({
    ...preset,
    preview: getPresetPreviewColors(store.theme, preset.id),
  })),
)

const isWallpaperTintActive = computed(
  () => Boolean(store.wallpaperUrl && store.wallpaperAutoColor && store.wallpaperSeed),
)

const customPreview = computed(() =>
  getPresetPreviewColors(store.theme, 'custom', store.themeSeed),
)

const form = reactive<ManagerSettings>({
  pypi_index_url: '',
  git_mirror_prefix: '',
  http_proxy: '',
  https_proxy: '',
  browser_path: '',
  browser_headless: true,
  browser_mute_audio: true,
  browser_cdp_port: 9222,
  login_browser_cdp_port: 9223,
  native_sidecar_port: 9225,
  native_sidecar_idle_timeout_minutes: 10,
  browser_idle_timeout_sec: 300,
  browser_window_width: 1280,
  browser_window_height: 720,
  browser_extra_args: [],
  default_task_timeout_sec: 1800,
  default_login_ttl_sec: 300,
  auto_wake_on_proxy: false,
  self_update_repo_url: 'https://github.com/Neroliu/CloudGameManager.git',
  self_update_branch: 'main',
  self_update_auto_check: true,
  self_update_check_time: '04:00',
  self_update_auto_apply: false,
  self_update_webui_url: '',
})

const origin = window.location.origin

function onColorPickerInput(evt: Event) {
  const val = (evt.target as HTMLInputElement).value
  customHexInput.value = val.toUpperCase()
  applyCustomThemeSeed(val)
}

function applyHexInput() {
  const normalized = normalizeHex(customHexInput.value, store.themeSeed)
  customHexInput.value = normalized
  applyCustomThemeSeed(normalized)
}

async function submitToken() {
  verifyingToken.value = true
  try {
    await verifyAndSaveToken(store.tokenInput)
  } finally {
    verifyingToken.value = false
  }
}

function syncFromStore() {
  if (!store.settings) return
  Object.assign(form, store.settings)
}

async function saveSettings() {
  saving.value = true
  try {
    const res = await apiRequest<ManagerSettings>('/api/manager/settings', {
      method: 'PUT',
      body: { ...form },
    })
    store.settings = res.data
    notify(res.message || '设置已保存', 'success')
    await refreshUpdateStatus(true)
  } catch (err) {
    notify(err instanceof Error ? err.message : String(err), 'error')
  } finally {
    saving.value = false
  }
}

function waitForRestartReload() {
  let sawDown = false
  let ticks = 0
  const id = window.setInterval(async () => {
    ticks += 1
    try {
      const res = await fetch('/api/health', { cache: 'no-store' })
      if (res.ok && (sawDown || ticks >= 4)) {
        clearInterval(id)
        window.location.reload()
      }
    } catch {
      sawDown = true
    }
    if (ticks > 90) clearInterval(id)
  }, 1500)
}

async function checkSelfUpdate() {
  checkingUpdate.value = true
  try {
    const res = await apiRequest<SelfUpdateStatus>('/api/manager/update/check', { method: 'POST', body: {} })
    store.updateStatus = res.data
    notify(res.message || '检查完成', res.data.update_available ? 'info' : 'success')
  } catch (err) {
    notify(err instanceof Error ? err.message : String(err), 'error')
  } finally {
    checkingUpdate.value = false
  }
}

async function applySelfUpdate() {
  applyingUpdate.value = true
  try {
    const res = await apiRequest<JobRecord>('/api/manager/update/apply', {
      method: 'POST',
      body: { restart: true, force: false, update_webui: true },
    })
    openJobDrawer(res.data)
    notify(res.message || '已启动更新任务', 'info')
  } catch (err) {
    notify(err instanceof Error ? err.message : String(err), 'error')
  } finally {
    applyingUpdate.value = false
  }
}

async function rollbackSelfUpdate() {
  if (!window.confirm('确认回滚并重启服务吗？')) return
  rollingBack.value = true
  try {
    const res = await apiRequest<SelfUpdateStatus>('/api/manager/update/rollback', {
      method: 'POST',
      body: { restart: true, force: false },
    })
    store.updateStatus = res.data
    notify(res.message || '已触发回滚，等待重启...', 'info')
    waitForRestartReload()
  } catch (err) {
    notify(err instanceof Error ? err.message : String(err), 'error')
  } finally {
    rollingBack.value = false
  }
}

async function restartManager() {
  if (!window.confirm('确认重启服务吗？')) return
  restarting.value = true
  try {
    const res = await apiRequest('/api/manager/restart', { method: 'POST', body: { force: false } })
    notify(res.message || '正在重启...', 'info')
    waitForRestartReload()
  } catch (err) {
    notify(err instanceof Error ? err.message : String(err), 'error')
  } finally {
    restarting.value = false
  }
}

async function copyText(key: string, text: string) {
  try {
    await navigator.clipboard.writeText(text)
    copiedKey.value = key
    setTimeout(() => {
      if (copiedKey.value === key) copiedKey.value = ''
    }, 1500)
  } catch {
    notify('复制失败', 'error')
  }
}

async function runProxyProbe() {
  probing.value = true
  probeResult.value = ''
  try {
    const cleanPath = probePath.value.startsWith('/') ? probePath.value : `/${probePath.value}`
    const res = await apiRequest(`/api/games/${encodeURIComponent(probeGameId.value)}${cleanPath}`)
    probeResult.value = JSON.stringify(res, null, 2)
  } catch (err) {
    probeResult.value = err instanceof Error ? err.message : String(err)
  } finally {
    probing.value = false
  }
}

onMounted(async () => {
  await Promise.all([refreshSettings(true), refreshUpdateStatus(true)])
  syncFromStore()
})
</script>

<template>
  <div class="space-y-6">
    <!-- 1. Appearance & Theme -->
    <div class="md-card p-5 space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <div
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
            style="
              background-color: var(--md-sys-color-primary-container);
              color: var(--md-sys-color-on-primary-container);
            "
          >
            <MdIcon name="palette" :size="20" filled />
          </div>
          <h2 class="md-title-md">外观与主题色</h2>
        </div>

        <MdSegmentedGroup
          :model-value="store.theme"
          :options="themeModeOptions"
          size="sm"
          @update:model-value="(val) => applyTheme(val as ThemeMode)"
        />
      </div>

      <!-- Harmonious Presets Grid -->
      <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <button
          v-for="preset in presetSwatches"
          :key="preset.id"
          type="button"
          class="md-theme-tile md-state-layer flex items-center gap-3 p-3.5 text-left cursor-pointer"
          :class="!isWallpaperTintActive && store.themePreset === preset.id ? 'is-selected' : ''"
          @click="applyThemePreset(preset.id)"
        >
          <span
            class="relative flex h-9 w-9 shrink-0 overflow-hidden rounded-full"
            style="border: 1.5px solid var(--md-sys-color-outline-variant)"
          >
            <span class="h-full w-1/2" :style="{ backgroundColor: preset.preview.primary }" />
            <span class="flex h-full w-1/2 flex-col">
              <span class="h-1/2 w-full" :style="{ backgroundColor: preset.preview.container }" />
              <span class="h-1/2 w-full" :style="{ backgroundColor: preset.preview.surface }" />
            </span>
          </span>
          <div class="min-w-0 flex-1 flex items-center justify-between gap-1">
            <span class="text-xs font-semibold truncate">{{ preset.name }}</span>
            <MdIcon
              v-if="!isWallpaperTintActive && store.themePreset === preset.id"
              name="check_circle"
              :size="16"
              filled
              style="color: var(--md-sys-color-primary)"
            />
          </div>
        </button>
      </div>

      <!-- Custom Seed Color Picker -->
      <div class="md-tonal-panel flex flex-wrap items-center justify-between gap-3 p-3.5">
        <div class="flex items-center gap-3">
          <label
            class="relative flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full"
            style="border: 2px solid var(--md-sys-color-outline)"
            title="选择自定义主题色"
          >
            <input
              type="color"
              :value="store.themeSeed"
              class="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              @input="onColorPickerInput"
            />
            <span class="h-full w-1/2" :style="{ backgroundColor: customPreview.primary }" />
            <span class="flex h-full w-1/2 flex-col">
              <span class="h-1/2 w-full" :style="{ backgroundColor: customPreview.container }" />
              <span class="h-1/2 w-full" :style="{ backgroundColor: customPreview.surface }" />
            </span>
          </label>
          <div class="flex items-center gap-2 text-xs font-semibold">
            <span>自定义主题色</span>
            <StatusBadge
              v-if="!isWallpaperTintActive && store.themePreset === 'custom'"
              tone="info"
              icon="colorize"
              label="生效中"
            />
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <input
            v-model="customHexInput"
            maxlength="7"
            placeholder="#607D8B"
            class="md-input !w-28 !py-1.5 font-mono text-xs uppercase"
            @keyup.enter="applyHexInput"
            @blur="applyHexInput"
          />
          <MdButton variant="tonal" size="sm" icon="colorize" @click="applyHexInput">
            应用
          </MdButton>
          <MdButton
            v-if="store.themePreset !== 'neutral'"
            variant="text"
            size="sm"
            icon="restart_alt"
            @click="resetThemeToDefault"
          >
            恢复默认灰
          </MdButton>
        </div>
      </div>

      <!-- Custom Wallpaper + Blur & Opacity Sliders -->
      <div class="md-tonal-panel p-4 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-3 min-w-0">
            <div
              class="flex h-10 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl"
              style="background-color: var(--md-sys-color-surface-container-highest)"
            >
              <img
                v-if="store.wallpaperUrl"
                :src="store.wallpaperUrl"
                alt="当前背景预览"
                class="h-full w-full object-cover"
              />
              <MdIcon v-else name="wallpaper" :size="20" class="md-muted" />
            </div>
            <div class="min-w-0">
              <div class="text-xs font-semibold">自定义背景</div>
              <div class="mt-0.5 truncate text-[11px] md-muted">
                {{ store.wallpaperUrl ? (store.wallpaperName || '已应用自定义图片') : '未设置背景图片' }}
              </div>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <input
              ref="wallpaperInputRef"
              type="file"
              accept="image/*"
              class="hidden"
              @change="onWallpaperFileSelected"
            />
            <MdButton variant="tonal" size="sm" icon="upload" @click="triggerWallpaperUpload">
              上传背景
            </MdButton>
            <MdButton
              v-if="store.wallpaperUrl"
              variant="text"
              size="sm"
              icon="delete"
              class="!text-[var(--md-sys-color-error)]"
              @click="clearWallpaper"
            >
              清除
            </MdButton>
          </div>
        </div>

        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <MdSlider
            :model-value="store.wallpaperBlur"
            :min="0"
            :max="32"
            :step="1"
            label="背景模糊度"
            unit=" px"
            :disabled="!store.wallpaperUrl"
            @update:model-value="setWallpaperBlur"
          />
          <MdSlider
            :model-value="store.wallpaperOpacity"
            :min="0"
            :max="100"
            :step="1"
            label="背景不透明度"
            unit="%"
            :disabled="!store.wallpaperUrl"
            @update:model-value="setWallpaperOpacity"
          />
        </div>

        <div
          v-if="store.wallpaperUrl"
          class="md-well flex items-center justify-between gap-3 px-4 py-3"
        >
          <div class="flex items-center gap-2.5 min-w-0">
            <span
              v-if="store.wallpaperSeed"
              class="h-4 w-4 shrink-0 rounded-full"
              :style="{ backgroundColor: store.wallpaperSeed }"
            />
            <span class="text-xs font-medium">跟随背景自动取色</span>
            <span v-if="store.wallpaperSeed" class="font-mono text-[11px] md-muted">
              {{ store.wallpaperSeed }}
            </span>
          </div>
          <MdSwitch
            :model-value="store.wallpaperAutoColor"
            @update:model-value="setWallpaperAutoColor"
          />
        </div>
      </div>
    </div>

    <!-- 2. Access Token (moved from top header) -->
    <div class="md-card p-5 space-y-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2.5">
          <MdIcon name="key" :size="20" style="color: var(--md-sys-color-primary)" />
          <h2 class="md-title-md">访问令牌</h2>
          <StatusBadge
            :tone="store.authenticated ? 'ok' : 'warn'"
            :label="store.authenticated ? '已验证' : '未验证'"
          />
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <input
          v-model="store.tokenInput"
          type="password"
          placeholder="CGM_ACCESS_TOKEN（未启用鉴权可留空）"
          class="md-input flex-1 min-w-[220px] text-xs"
          @keyup.enter="submitToken"
        />
        <MdButton variant="filled" size="sm" icon="verified_user" :loading="verifyingToken" @click="submitToken">
          验证并保存
        </MdButton>
      </div>
    </div>

    <!-- 3. Global System Settings -->
    <div class="md-card p-5 space-y-6">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <h2 class="md-title-md">全局系统设置</h2>
        <MdButton variant="filled" icon="save" :loading="saving" @click="saveSettings">
          保存设置
        </MdButton>
      </div>

      <!-- Mirror & Proxy -->
      <div class="space-y-3">
        <h3 class="md-label-md uppercase tracking-wider md-muted">镜像与代理</h3>
        <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label class="md-field-label">PyPI 镜像源</label>
            <input v-model="form.pypi_index_url" class="md-input text-xs" placeholder="https://pypi.tuna.tsinghua.edu.cn/simple" />
          </div>
          <div>
            <label class="md-field-label">GitHub 镜像前缀</label>
            <input v-model="form.git_mirror_prefix" class="md-input text-xs" placeholder="https://ghfast.top/" />
          </div>
          <div>
            <label class="md-field-label">HTTP 代理</label>
            <input v-model="form.http_proxy" class="md-input font-mono text-xs" placeholder="http://127.0.0.1:7890" />
          </div>
          <div>
            <label class="md-field-label">HTTPS 代理</label>
            <input v-model="form.https_proxy" class="md-input font-mono text-xs" placeholder="http://127.0.0.1:7890" />
          </div>
        </div>
      </div>

      <!-- Runtime Channels (Browser + Native) -->
      <div class="space-y-4 pt-5" style="border-top: 1px solid var(--md-sys-color-outline-variant)">
        <h3 class="md-label-md uppercase tracking-wider md-muted">运行通道与超时</h3>
        <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div class="md:col-span-2">
            <label class="md-field-label">Chromium 路径</label>
            <input v-model="form.browser_path" class="md-input font-mono text-xs" placeholder="/usr/bin/chromium" />
          </div>
          <div>
            <label class="md-field-label">任务浏览器端口</label>
            <input v-model.number="form.browser_cdp_port" type="number" class="md-input font-mono tabular-nums text-xs" />
          </div>
          <div>
            <label class="md-field-label">登录浏览器端口</label>
            <input v-model.number="form.login_browser_cdp_port" type="number" class="md-input font-mono tabular-nums text-xs" />
          </div>
          <div>
            <label class="md-field-label">浏览器空闲关闭（秒，0 常驻）</label>
            <input v-model.number="form.browser_idle_timeout_sec" type="number" class="md-input font-mono tabular-nums text-xs" />
          </div>
          <div>
            <label class="md-field-label">默认任务超时（秒）</label>
            <input v-model.number="form.default_task_timeout_sec" type="number" class="md-input font-mono tabular-nums text-xs" />
          </div>
          <div>
            <label class="md-field-label">登录会话 TTL（秒）</label>
            <input v-model.number="form.default_login_ttl_sec" type="number" class="md-input font-mono tabular-nums text-xs" />
          </div>
          <div>
            <label class="md-field-label">窗口宽度（px）</label>
            <input v-model.number="form.browser_window_width" type="number" class="md-input font-mono tabular-nums text-xs" />
          </div>
          <div>
            <label class="md-field-label">窗口高度（px）</label>
            <input v-model.number="form.browser_window_height" type="number" class="md-input font-mono tabular-nums text-xs" />
          </div>
          <div>
            <label class="md-field-label">协议云端口</label>
            <input v-model.number="form.native_sidecar_port" type="number" class="md-input font-mono tabular-nums text-xs" />
          </div>
          <div>
            <label class="md-field-label">协议云空闲关闭（分钟，0 常驻）</label>
            <input v-model.number="form.native_sidecar_idle_timeout_minutes" type="number" min="0" class="md-input font-mono tabular-nums text-xs" />
          </div>
        </div>

        <div class="md-group-stack">
          <div class="md-group-item px-4 py-3">
            <MdSwitch v-model="form.browser_headless" label="无头模式（Headless）" class="w-full" />
          </div>
          <div class="md-group-item px-4 py-3">
            <MdSwitch v-model="form.browser_mute_audio" label="浏览器静音" class="w-full" />
          </div>
          <div class="md-group-item px-4 py-3">
            <MdSwitch v-model="form.auto_wake_on_proxy" label="代理请求自动唤醒子进程" class="w-full" />
          </div>
        </div>
      </div>
    </div>

    <!-- 4. Version & Self-Update (moved below Global Settings, includes Self-Update strategy) -->
    <div class="md-card p-5 space-y-5">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-2">
          <h2 class="md-title-md">版本与自更新</h2>
          <StatusBadge
            v-if="store.updateStatus?.update_available"
            tone="warn"
            pulse
            label="有新版本"
          />
          <StatusBadge
            v-else-if="store.updateStatus"
            tone="ok"
            :label="store.updateStatus.running_from_overlay ? '自更新层' : (store.updateStatus.mode === 'docker_overlay' ? '镜像内置' : '本地 Git')"
          />
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <MdButton
            variant="tonal"
            size="sm"
            icon="refresh"
            :icon-spin="checkingUpdate"
            :disabled="checkingUpdate"
            @click="checkSelfUpdate"
          >
            检查更新
          </MdButton>
          <MdButton
            variant="filled"
            size="sm"
            icon="upgrade"
            :loading="applyingUpdate"
            @click="applySelfUpdate"
          >
            立即更新
          </MdButton>
          <MdButton
            v-if="store.updateStatus?.rollback_available || store.updateStatus?.running_from_overlay"
            variant="warn-tonal"
            size="sm"
            icon="history"
            :loading="rollingBack"
            @click="rollbackSelfUpdate"
          >
            回滚
          </MdButton>
          <MdButton
            variant="danger-tonal"
            size="sm"
            icon="power_settings_new"
            :loading="restarting"
            @click="restartManager"
          >
            重启服务
          </MdButton>
        </div>
      </div>

      <div class="md-well grid grid-cols-2 gap-3.5 p-4 text-xs sm:grid-cols-4">
        <div>
          <span class="md-label-sm md-muted">当前版本</span>
          <div class="mt-0.5 font-mono font-medium">
            v{{ store.updateStatus?.current_version || store.systemInfo?.version || '-' }}
            <span style="color: var(--md-sys-color-primary)">
              ({{ store.updateStatus?.current_sha ? store.updateStatus.current_sha.slice(0, 7) : 'unknown' }})
            </span>
          </div>
        </div>
        <div>
          <span class="md-label-sm md-muted">远程最新</span>
          <div class="mt-0.5 font-mono font-medium">
            {{ store.updateStatus?.remote_sha ? store.updateStatus.remote_sha.slice(0, 7) : '未检查' }}
          </div>
        </div>
        <div>
          <span class="md-label-sm md-muted">上次检查</span>
          <div class="mt-0.5 font-mono md-muted tabular-nums">{{ store.updateStatus?.last_checked_at || '-' }}</div>
        </div>
        <div>
          <span class="md-label-sm md-muted">下次检查</span>
          <div class="mt-0.5 font-mono md-muted tabular-nums">
            {{ store.updateStatus?.auto_check ? (store.updateStatus?.next_check_at || form.self_update_check_time) : '已关闭' }}
          </div>
        </div>
      </div>

      <div
        v-if="store.updateStatus?.rollback_reason"
        class="rounded-2xl px-4 py-3 text-xs font-medium"
        style="
          background-color: var(--md-sys-color-warn-container);
          color: var(--md-sys-color-on-warn-container);
        "
      >
        回滚记录：{{ store.updateStatus.rollback_reason }}
      </div>
      <div
        v-if="store.updateStatus?.last_error"
        class="rounded-2xl px-4 py-3 text-xs font-medium"
        style="
          background-color: var(--md-sys-color-error-container);
          color: var(--md-sys-color-on-error-container);
        "
      >
        更新错误：{{ store.updateStatus.last_error }}
      </div>

      <div
        v-if="store.updateStatus?.commits && store.updateStatus.commits.length > 0"
        class="md-tonal-panel p-4 space-y-2 text-xs"
      >
        <div class="md-label-md md-muted">待更新提交</div>
        <ul class="space-y-1.5 font-mono text-[11px]">
          <li v-for="c in store.updateStatus.commits" :key="c.sha" class="flex items-baseline gap-2.5">
            <span class="shrink-0 font-semibold" style="color: var(--md-sys-color-primary)">
              {{ c.sha.slice(0, 7) }}
            </span>
            <span class="truncate">{{ c.message }}</span>
          </li>
        </ul>
      </div>

      <!-- Merged Self-Update Strategy -->
      <div class="space-y-4 pt-4" style="border-top: 1px solid var(--md-sys-color-outline-variant)">
        <div class="flex items-center justify-between gap-2">
          <h3 class="md-label-md uppercase tracking-wider md-muted">自更新策略</h3>
          <MdButton variant="tonal" size="sm" icon="save" :loading="saving" @click="saveSettings">
            保存策略
          </MdButton>
        </div>

        <div class="md-group-stack">
          <div class="md-group-item px-4 py-3">
            <MdSwitch v-model="form.self_update_auto_check" label="每日自动检查更新" class="w-full" />
          </div>
          <div class="md-group-item px-4 py-3">
            <MdSwitch v-model="form.self_update_auto_apply" label="空闲时自动应用更新并重启" class="w-full" />
          </div>
        </div>

        <div class="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label class="md-field-label">检查时间（HH:MM）</label>
            <input v-model="form.self_update_check_time" class="md-input font-mono text-xs" placeholder="04:00" />
          </div>
          <div>
            <label class="md-field-label">更新分支</label>
            <input v-model="form.self_update_branch" class="md-input font-mono text-xs" placeholder="main" />
          </div>
          <div>
            <label class="md-field-label">Git 仓库</label>
            <input v-model="form.self_update_repo_url" class="md-input font-mono text-xs" />
          </div>
          <div class="md:col-span-3">
            <label class="md-field-label">预构建 WebUI 包地址（留空使用默认 Release）</label>
            <input
              v-model="form.self_update_webui_url"
              class="md-input font-mono text-xs"
              placeholder="留空自动使用 GitHub Release webui-latest"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- 5. Collapsible Gateway Debug Section (collapsed by default) -->
    <div class="md-card overflow-hidden">
      <button
        type="button"
        class="md-state-layer flex w-full items-center justify-between gap-3 p-5 text-left cursor-pointer"
        @click="showGatewayTools = !showGatewayTools"
      >
        <div class="flex items-center gap-2.5">
          <MdIcon name="api" :size="20" class="md-muted" />
          <span class="md-title-sm">HTTP 网关与接口调试</span>
        </div>
        <MdIcon
          name="expand_more"
          :size="20"
          class="md-muted transition-transform duration-200"
          :class="showGatewayTools ? 'rotate-180' : ''"
        />
      </button>

      <div
        v-if="showGatewayTools"
        class="px-5 pb-5 space-y-4 pt-1"
        style="border-top: 1px solid var(--md-sys-color-outline-variant)"
      >
        <div class="grid grid-cols-1 gap-3 pt-3 md:grid-cols-3 text-xs">
          <div class="md-tonal-panel p-3.5 space-y-1">
            <div class="flex items-center justify-between md-muted">
              <span>游戏清单</span>
              <MdButton
                variant="text"
                size="sm"
                :icon="copiedKey === 'gw' ? 'check' : 'content_copy'"
                icon-only
                @click="copyText('gw', `${origin}/api/gateway/games`)"
              />
            </div>
            <div class="truncate font-mono" style="color: var(--md-sys-color-primary)">
              GET {{ origin }}/api/gateway/games
            </div>
          </div>

          <div class="md-tonal-panel p-3.5 space-y-1">
            <div class="flex items-center justify-between md-muted">
              <span>任务入队</span>
              <MdButton
                variant="text"
                size="sm"
                :icon="copiedKey === 'q' ? 'check' : 'content_copy'"
                icon-only
                @click="copyText('q', `${origin}/api/queue/tasks`)"
              />
            </div>
            <div class="truncate font-mono" style="color: var(--md-sys-color-primary)">
              POST {{ origin }}/api/queue/tasks
            </div>
          </div>

          <div class="md-tonal-panel p-3.5 space-y-1">
            <div class="flex items-center justify-between md-muted">
              <span>子服务转发</span>
              <MdButton
                variant="text"
                size="sm"
                :icon="copiedKey === 'okww' ? 'check' : 'content_copy'"
                icon-only
                @click="copyText('okww', `${origin}/api/games/okww`)"
              />
            </div>
            <div class="truncate font-mono" style="color: var(--md-sys-color-primary)">
              ALL {{ origin }}/api/games/okww/*
            </div>
          </div>
        </div>

        <div class="md-well p-4 space-y-3">
          <div class="md-label-md">转发连通性测试</div>
          <div class="flex flex-wrap items-center gap-2">
            <input v-model="probeGameId" class="md-input !w-32 font-mono text-xs" placeholder="okww" />
            <input v-model="probePath" class="md-input flex-1 min-w-[200px] font-mono text-xs" placeholder="/api/health" />
            <MdButton variant="filled" size="sm" icon="send" :loading="probing" @click="runProxyProbe">
              测试
            </MdButton>
          </div>
          <pre
            v-if="probeResult"
            class="md-terminal-surface max-h-52 overflow-auto p-3.5 font-mono text-xs leading-relaxed"
          >{{ probeResult }}</pre>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.md-theme-tile {
  border-radius: 18px;
  background-color: var(--md-sys-control-bg);
  transition:
    border-radius var(--md-sys-motion-spring-fast-spatial-duration) var(--md-sys-motion-spring-fast-spatial),
    background-color var(--md-sys-motion-spring-default-effects-duration) var(--md-sys-motion-spring-default-effects),
    box-shadow var(--md-sys-motion-spring-default-effects-duration) var(--md-sys-motion-spring-default-effects),
    transform var(--md-sys-motion-spring-fast-spatial-duration) var(--md-sys-motion-spring-fast-spatial);
}

.md-theme-tile.is-selected {
  background-color: var(--md-sys-control-selected-pill);
  color: var(--md-sys-color-on-surface);
  box-shadow: var(--md-sys-control-selected-shadow);
  border-radius: 22px;
}

.md-theme-tile:active {
  transform: scale(0.98);
}
</style>
