<script setup lang="ts">
import { reactive, ref } from 'vue'
import { apiRequest, withTokenQuery } from '../api/client'
import { notify, openJobDrawer, refreshAll, store } from '../stores/manager'
import type { GameView, JobRecord } from '../types'
import StatusBadge from '../components/StatusBadge.vue'
import MdIcon from '../components/md3/MdIcon.vue'
import MdButton from '../components/md3/MdButton.vue'
import MdDialog from '../components/md3/MdDialog.vue'
import MdSwitch from '../components/md3/MdSwitch.vue'
import MdSelect from '../components/md3/MdSelect.vue'
import MdSegmentedGroup from '../components/md3/MdSegmentedGroup.vue'

interface GameDisplayMeta {
  title: string
  tags: string[]
}

const GAME_DISPLAY_META: Record<string, GameDisplayMeta> = {
  okww: {
    title: '鸣潮 (OK-WW)',
    tags: ['鸣潮', 'Wuthering Waves', 'OKWW'],
  },
  m7a: {
    title: '崩坏：星穹铁道 (March7th)',
    tags: ['崩坏：星穹铁道', 'Honkai: Star Rail', 'M7A'],
  },
  okef: {
    title: '明日方舟：终末地 (OK-EF)',
    tags: ['明日方舟：终末地', 'Arknights: Endfield', 'OKEF'],
  },
  oknte: {
    title: '异环 (OK-NTE)',
    tags: ['异环', 'Neverness to Everness', 'OKNTE'],
  },
  bgi: {
    title: '原神 (BetterGI)',
    tags: ['原神', 'Genshin Impact', 'BetterGI'],
  },
}

const installModeOptions = [
  { value: 'git', label: 'Git 仓库安装', icon: 'cloud_download' },
  { value: 'local', label: '本地目录关联', icon: 'folder_open' },
]

const browserModeOptions = [
  { value: 'cdp', label: 'CDP 共享浏览器', description: '多项目复用同一浏览器，省内存（推荐）' },
  { value: 'exclusive', label: '独占模式', description: '由子项目自行拉起独立浏览器' },
]

const transportModeOptions = [
  { value: 'browser', label: '浏览器模式', description: '通用兼容模式（默认）' },
  { value: 'native', label: '原生协议云', description: '低内存实验性模式' },
]

const installModalGame = ref<GameView | null>(null)
const configModalGame = ref<GameView | null>(null)
const uninstallTarget = ref<GameView | null>(null)
const keepDataOnUninstall = ref(true)
const installTabSlide = ref<'md-slide-left' | 'md-slide-right'>('md-slide-left')

function switchInstallMode(val: string) {
  const next = val as 'git' | 'local'
  if (next === installForm.install_mode) return
  installTabSlide.value = next === 'local' ? 'md-slide-left' : 'md-slide-right'
  installForm.install_mode = next
}

const installForm = reactive({
  install_mode: 'git' as 'git' | 'local',
  repo_url: '',
  branch: 'main',
  local_source_path: '',
  port: 15074,
  browser_mode: 'cdp' as 'cdp' | 'exclusive',
  transport_mode: 'browser' as 'browser' | 'native',
  auto_start: false,
  auto_wake: true,
  skip_deps: false,
  reinstall: false,
})

const configForm = reactive({
  port: 15074,
  repo_url: '',
  branch: 'main',
  browser_mode: 'cdp' as 'cdp' | 'exclusive',
  transport_mode: 'browser' as 'browser' | 'native',
  auto_start: false,
  auto_restart: false,
  auto_wake: true,
  extra_env_text: '',
})

function gameTitle(game: GameView): string {
  const mapped = GAME_DISPLAY_META[game.spec.id]
  if (mapped) return mapped.title
  const zh = game.spec.game_name.split('(')[0].trim()
  const shortName = game.spec.name.replace(/\s*Headless$/i, '').trim()
  return zh ? `${zh} (${shortName})` : shortName
}

function gameTags(game: GameView): string[] {
  const mapped = GAME_DISPLAY_META[game.spec.id]
  if (mapped) return mapped.tags
  return game.spec.tags.slice(0, 3)
}

function gameRepoUrl(game: GameView): string {
  const raw = game.spec.docs_url || game.instance?.repo_url || game.spec.default_repo_url || ''
  return raw.replace(/\.git$/i, '')
}

function openInstallModal(game: GameView, reinstall = false) {
  installModalGame.value = game
  installForm.install_mode = game.instance?.install_mode || 'git'
  installForm.repo_url = game.instance?.repo_url || game.spec.default_repo_url
  installForm.branch = game.instance?.branch || game.spec.default_branch
  installForm.local_source_path = game.instance?.local_source_path || ''
  installForm.port = game.instance?.port || game.spec.default_port
  installForm.browser_mode = game.instance?.browser_mode || 'cdp'
  installForm.transport_mode = game.instance?.transport_mode || 'browser'
  installForm.auto_start = game.instance?.auto_start || false
  installForm.auto_wake = game.instance?.auto_wake ?? true
  installForm.skip_deps = false
  installForm.reinstall = reinstall
}

async function submitInstall() {
  if (!installModalGame.value) return
  const gid = installModalGame.value.spec.id
  const endpoint = installForm.reinstall
    ? `/api/manager/games/${encodeURIComponent(gid)}/reinstall`
    : `/api/manager/games/${encodeURIComponent(gid)}/install`
  try {
    const res = await apiRequest<JobRecord>(endpoint, {
      method: 'POST',
      body: { ...installForm },
    })
    installModalGame.value = null
    openJobDrawer(res.data)
    notify(`已启动 ${gid} 安装任务`, 'info')
  } catch (err) {
    notify(err instanceof Error ? err.message : String(err), 'error')
  }
}

async function triggerUpdate(game: GameView) {
  try {
    const res = await apiRequest<JobRecord>(`/api/manager/games/${encodeURIComponent(game.spec.id)}/update`, {
      method: 'POST',
      body: {},
    })
    openJobDrawer(res.data)
    notify(`已启动 ${game.spec.id} 更新任务`, 'info')
  } catch (err) {
    notify(err instanceof Error ? err.message : String(err), 'error')
  }
}

async function confirmUninstall() {
  if (!uninstallTarget.value) return
  const gid = uninstallTarget.value.spec.id
  try {
    const res = await apiRequest<JobRecord>(
      `/api/manager/games/${encodeURIComponent(gid)}?keep_data=${keepDataOnUninstall.value}`,
      { method: 'DELETE' },
    )
    uninstallTarget.value = null
    openJobDrawer(res.data)
    notify(`已启动 ${gid} 卸载任务`, 'info')
  } catch (err) {
    notify(err instanceof Error ? err.message : String(err), 'error')
  }
}

function openConfigModal(game: GameView) {
  if (!game.instance) return
  configModalGame.value = game
  configForm.port = game.instance.port
  configForm.repo_url = game.instance.repo_url || game.spec.default_repo_url
  configForm.branch = game.instance.branch
  configForm.browser_mode = game.instance.browser_mode
  configForm.transport_mode = game.instance.transport_mode || 'browser'
  configForm.auto_start = game.instance.auto_start
  configForm.auto_restart = game.instance.auto_restart
  configForm.auto_wake = game.instance.auto_wake
  configForm.extra_env_text = Object.entries(game.instance.extra_env || {})
    .map(([k, v]) => `${k}=${v}`)
    .join('\n')
}

async function saveConfig() {
  if (!configModalGame.value) return
  const gid = configModalGame.value.spec.id
  const extra_env: Record<string, string> = {}
  for (const line of configForm.extra_env_text.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq > 0) {
      extra_env[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim()
    }
  }
  try {
    const res = await apiRequest(`/api/manager/games/${encodeURIComponent(gid)}/config`, {
      method: 'PUT',
      body: {
        port: configForm.port,
        repo_url: configForm.repo_url.trim(),
        branch: configForm.branch.trim(),
        browser_mode: configForm.browser_mode,
        transport_mode: configForm.transport_mode,
        auto_start: configForm.auto_start,
        auto_restart: configForm.auto_restart,
        auto_wake: configForm.auto_wake,
        extra_env,
      },
    })
    configModalGame.value = null
    notify(res.message || '配置已保存', 'success')
    await refreshAll()
  } catch (err) {
    notify(err instanceof Error ? err.message : String(err), 'error')
  }
}

async function toggleProcess(game: GameView) {
  const action = game.process.running ? 'stop' : 'start'
  try {
    const res = await apiRequest(`/api/manager/games/${encodeURIComponent(game.spec.id)}/${action}`, { method: 'POST' })
    notify(res.message, 'success')
    await refreshAll()
  } catch (err) {
    notify(err instanceof Error ? err.message : String(err), 'error')
  }
}

function openNativeConsole(url: string) {
  window.open(withTokenQuery(url), '_blank', 'noopener')
}
</script>

<template>
  <div class="space-y-5">
    <div class="grid grid-cols-1 gap-4 xl:grid-cols-2">
      <div v-for="game in store.catalog" :key="game.spec.id" class="md-card flex flex-col justify-between gap-4 p-5">
        <div class="space-y-3">
          <div>
            <div class="flex flex-wrap items-center gap-2">
              <h3 class="md-title-md">{{ gameTitle(game) }}</h3>
              <StatusBadge
                v-if="game.active_job"
                tone="info"
                pulse
                :label="`${game.active_job.action} ${game.active_job.progress}%`"
              />
              <StatusBadge
                v-else-if="game.installed"
                :tone="game.process.running ? 'ok' : 'muted'"
                :pulse="game.process.running"
                :label="game.process.running ? '运行中' : '已停止'"
              />
              <StatusBadge v-else tone="muted" label="未安装" />
              <StatusBadge
                v-if="game.installed && game.instance?.transport_mode === 'native'"
                tone="info"
                icon="bolt"
                label="协议云"
              />
            </div>

            <a
              v-if="gameRepoUrl(game)"
              :href="gameRepoUrl(game)"
              target="_blank"
              rel="noopener noreferrer"
              class="mt-2 inline-flex max-w-full items-center gap-1.5 text-xs font-mono hover:underline"
              style="color: var(--md-sys-color-on-surface-variant)"
            >
              <MdIcon name="link" :size="15" />
              <span class="truncate">{{ gameRepoUrl(game) }}</span>
              <MdIcon name="open_in_new" :size="13" />
            </a>
          </div>

          <div class="flex flex-wrap gap-1.5">
            <span v-for="tag in gameTags(game)" :key="tag" class="md-chip !text-[11px] !py-0.5">
              {{ tag }}
            </span>
          </div>

          <div
            v-if="game.installed && game.instance"
            class="md-well grid grid-cols-2 gap-3 p-3.5 text-xs sm:grid-cols-4"
          >
            <div>
              <span class="md-label-sm md-muted">来源</span>
              <div class="mt-0.5 font-medium">
                {{ game.instance.install_mode === 'local' ? '本地目录' : 'Git' }}
              </div>
            </div>
            <div>
              <span class="md-label-sm md-muted">端口</span>
              <div class="mt-0.5 font-mono tabular-nums">:{{ game.instance.port }}</div>
            </div>
            <div>
              <span class="md-label-sm md-muted">提交</span>
              <div class="mt-0.5 font-mono truncate">{{ game.instance.commit_sha || '-' }}</div>
            </div>
            <div>
              <span class="md-label-sm md-muted">模式</span>
              <div class="mt-0.5 font-mono uppercase">
                {{ game.instance.transport_mode === 'native' ? 'NATIVE' : game.instance.browser_mode }}
              </div>
            </div>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2 pt-1">
          <template v-if="game.active_job">
            <MdButton variant="filled" size="sm" icon="terminal" @click="openJobDrawer(game.active_job)">
              查看进度
            </MdButton>
          </template>
          <template v-else-if="!game.installed">
            <MdButton variant="filled" size="sm" icon="download" @click="openInstallModal(game, false)">
              安装
            </MdButton>
          </template>
          <template v-else>
            <MdButton
              :variant="game.process.running ? 'danger-tonal' : 'success'"
              size="sm"
              :icon="game.process.running ? 'stop' : 'play_arrow'"
              icon-filled
              @click="toggleProcess(game)"
            >
              {{ game.process.running ? '停止' : '启动' }}
            </MdButton>
            <MdButton variant="tonal" size="sm" icon="sync" @click="triggerUpdate(game)">
              更新
            </MdButton>
            <MdButton variant="outlined" size="sm" @click="openInstallModal(game, true)">
              重装
            </MdButton>
            <MdButton variant="outlined" size="sm" icon="tune" @click="openConfigModal(game)">
              配置
            </MdButton>
            <MdButton
              v-if="game.process.running && game.webui_proxy_url"
              variant="tonal"
              size="sm"
              icon="open_in_new"
              @click="openNativeConsole(game.webui_proxy_url)"
            >
              控制台
            </MdButton>
            <MdButton
              variant="text"
              size="sm"
              icon="delete"
              class="ml-auto !text-[var(--md-sys-color-error)]"
              @click="uninstallTarget = game"
            >
              卸载
            </MdButton>
          </template>
        </div>
      </div>
    </div>

    <!-- Install / Reinstall Dialog -->
    <MdDialog
      :open="Boolean(installModalGame)"
      :title="`${installForm.reinstall ? '重装' : '安装'} ${installModalGame ? gameTitle(installModalGame) : ''}`"
      icon="download"
      @close="installModalGame = null"
    >
      <MdSegmentedGroup
        :model-value="installForm.install_mode"
        :options="installModeOptions"
        full-width
        @update:model-value="switchInstallMode"
      />

      <div class="md-slide-viewport">
        <Transition :name="installTabSlide" mode="out-in">
          <div v-if="installForm.install_mode === 'git'" key="git" class="space-y-3">
            <div>
              <label class="md-field-label">Git 仓库地址</label>
              <input v-model="installForm.repo_url" class="md-input font-mono text-xs" />
            </div>
            <div>
              <label class="md-field-label">分支</label>
              <input v-model="installForm.branch" class="md-input font-mono text-xs" />
            </div>
          </div>
          <div v-else key="local" class="space-y-3">
            <div>
              <label class="md-field-label">本地源码路径</label>
              <input
                v-model="installForm.local_source_path"
                placeholder="/path/to/repo"
                class="md-input font-mono text-xs"
              />
            </div>
          </div>
        </Transition>
      </div>

      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label class="md-field-label">内部端口</label>
          <input v-model.number="installForm.port" type="number" class="md-input font-mono tabular-nums text-xs" />
        </div>
        <div>
          <label class="md-field-label">浏览器模式</label>
          <MdSelect
            :model-value="installForm.browser_mode"
            :options="browserModeOptions"
            @update:model-value="(val) => (installForm.browser_mode = val as 'cdp' | 'exclusive')"
          />
        </div>
      </div>

      <div>
        <label class="md-field-label">传输模式</label>
        <MdSelect
          :model-value="installForm.transport_mode"
          :options="transportModeOptions"
          @update:model-value="(val) => (installForm.transport_mode = val as 'browser' | 'native')"
        />
      </div>

      <div class="md-group-stack">
        <div class="md-group-item px-4 py-3">
          <MdSwitch v-model="installForm.auto_start" label="开机自动启动" class="w-full" />
        </div>
        <div class="md-group-item px-4 py-3">
          <MdSwitch v-model="installForm.auto_wake" label="任务自动唤醒" class="w-full" />
        </div>
        <div class="md-group-item px-4 py-3">
          <MdSwitch v-model="installForm.skip_deps" label="跳过依赖安装" class="w-full" />
        </div>
      </div>

      <template #actions>
        <MdButton variant="text" @click="installModalGame = null">取消</MdButton>
        <MdButton variant="filled" icon="download" @click="submitInstall">
          开始{{ installForm.reinstall ? '重装' : '安装' }}
        </MdButton>
      </template>
    </MdDialog>

    <!-- Instance Config Dialog -->
    <MdDialog
      :open="Boolean(configModalGame)"
      :title="`配置 · ${configModalGame ? gameTitle(configModalGame) : ''}`"
      icon="tune"
      @close="configModalGame = null"
    >
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label class="md-field-label">内部端口</label>
          <input v-model.number="configForm.port" type="number" class="md-input font-mono tabular-nums text-xs" />
        </div>
        <div>
          <label class="md-field-label">浏览器模式</label>
          <MdSelect
            :model-value="configForm.browser_mode"
            :options="browserModeOptions"
            @update:model-value="(val) => (configForm.browser_mode = val as 'cdp' | 'exclusive')"
          />
        </div>
      </div>

      <div>
        <label class="md-field-label">传输模式</label>
        <MdSelect
          :model-value="configForm.transport_mode"
          :options="transportModeOptions"
          @update:model-value="(val) => (configForm.transport_mode = val as 'browser' | 'native')"
        />
      </div>

      <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div class="sm:col-span-2">
          <label class="md-field-label">Git 仓库地址</label>
          <input v-model="configForm.repo_url" class="md-input font-mono text-xs" />
        </div>
        <div>
          <label class="md-field-label">分支</label>
          <input v-model="configForm.branch" class="md-input font-mono text-xs" />
        </div>
      </div>

      <div class="md-group-stack">
        <div class="md-group-item px-4 py-3">
          <MdSwitch v-model="configForm.auto_start" label="开机自启" class="w-full" />
        </div>
        <div class="md-group-item px-4 py-3">
          <MdSwitch v-model="configForm.auto_restart" label="崩溃自动拉起" class="w-full" />
        </div>
        <div class="md-group-item px-4 py-3">
          <MdSwitch v-model="configForm.auto_wake" label="任务自动唤醒" class="w-full" />
        </div>
      </div>

      <div>
        <label class="md-field-label">额外环境变量（每行 KEY=VALUE）</label>
        <textarea
          v-model="configForm.extra_env_text"
          rows="4"
          placeholder="KEY=VALUE"
          class="md-input font-mono text-xs"
        />
      </div>

      <template #actions>
        <MdButton variant="text" @click="configModalGame = null">取消</MdButton>
        <MdButton variant="filled" icon="save" @click="saveConfig">保存</MdButton>
      </template>
    </MdDialog>

    <!-- Uninstall Confirm Dialog -->
    <MdDialog
      :open="Boolean(uninstallTarget)"
      :title="`卸载 ${uninstallTarget ? gameTitle(uninstallTarget) : ''}？`"
      icon="delete_forever"
      max-width-class="max-w-md"
      danger
      @close="uninstallTarget = null"
    >
      <div class="md-tonal-panel p-4">
        <MdSwitch
          v-model="keepDataOnUninstall"
          label="保留配置、日志与登录态"
          class="w-full"
        />
      </div>

      <template #actions>
        <MdButton variant="text" @click="uninstallTarget = null">取消</MdButton>
        <MdButton variant="danger" icon="delete" @click="confirmUninstall">确认卸载</MdButton>
      </template>
    </MdDialog>
  </div>
</template>
