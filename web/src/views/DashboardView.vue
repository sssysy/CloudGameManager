<script setup lang="ts">
import { computed, ref } from 'vue'
import { apiRequest, withTokenQuery } from '../api/client'
import { notify, refreshOverview, store } from '../stores/manager'
import StatusBadge from '../components/StatusBadge.vue'
import MdIcon from '../components/md3/MdIcon.vue'
import MdButton from '../components/md3/MdButton.vue'
import MdProgressBar from '../components/md3/MdProgressBar.vue'

const busyGame = ref<string | null>(null)

const installedGames = computed(() => store.catalog.filter((g) => g.installed))

const repoLinks = [
  {
    name: 'CloudGameUID',
    role: '插件仓库',
    url: 'https://github.com/Neroliu/CloudGameUID',
  },
  {
    name: 'CloudGameManager',
    role: '后端仓库',
    url: 'https://github.com/Neroliu/CloudGameManager',
  },
]

const toolchainItems = computed(() => {
  const tools = store.systemInfo?.tools
  return [
    {
      label: 'Git',
      ok: Boolean(tools?.git),
      detail: tools?.git ? '就绪' : '缺失',
      critical: true,
    },
    {
      label: 'git-lfs',
      ok: Boolean(tools?.git_lfs),
      detail: tools?.git_lfs ? '就绪' : '未装',
      critical: false,
    },
    {
      label: 'uv',
      ok: Boolean(tools?.uv),
      detail: tools?.uv ? '就绪' : 'pip 回退',
      critical: false,
    },
    {
      label: 'Chromium',
      ok: Boolean(tools?.browser),
      detail: tools?.browser ? '就绪' : '缺失',
      critical: true,
    },
    {
      label: 'chromedriver',
      ok: Boolean(tools?.chromedriver),
      detail: tools?.chromedriver ? '就绪' : '未装',
      critical: false,
    },
    {
      label: 'dotnet',
      ok: Boolean(tools?.dotnet),
      detail: tools?.dotnet ? '就绪' : '预构建',
      critical: false,
    },
  ]
})

const activeChannelSummary = computed(() => {
  const parts: string[] = []
  if (store.browserStatus?.lease) {
    parts.push(`任务 ${store.browserStatus.lease.game_id}/${store.browserStatus.lease.account_tag}`)
  }
  if (store.browserStatus?.pools?.login?.lease) {
    parts.push(`登录 ${store.browserStatus.pools.login.lease.game_id}/${store.browserStatus.pools.login.lease.account_tag}`)
  }
  if ((store.nativeStatus?.active_lease_count ?? 0) > 0) {
    parts.push(`协议云 ${store.nativeStatus?.active_lease_count} 租约`)
  }
  return parts.length > 0 ? parts.join(' · ') : '当前无活跃租约'
})

function processTone(state: string): 'ok' | 'warn' | 'err' | 'muted' {
  if (state === 'running') return 'ok'
  if (state === 'starting') return 'warn'
  if (state === 'error') return 'err'
  return 'muted'
}

function processLabel(state: string): string {
  const map: Record<string, string> = {
    running: '运行中',
    starting: '启动中',
    stopped: '已停止',
    error: '异常',
    not_installed: '未安装',
  }
  return map[state] || state
}

async function controlGame(gameId: string, action: 'start' | 'stop' | 'restart') {
  busyGame.value = gameId
  try {
    const res = await apiRequest(`/api/manager/games/${encodeURIComponent(gameId)}/${action}`, { method: 'POST' })
    notify(res.message || `${gameId} ${action} 成功`, 'success')
    await refreshOverview(true)
  } catch (err) {
    notify(err instanceof Error ? err.message : String(err), 'error')
  } finally {
    busyGame.value = null
  }
}

function openNativeConsole(url: string) {
  window.open(withTokenQuery(url), '_blank', 'noopener')
}
</script>

<template>
  <div class="space-y-6">
    <!-- Top KPI Bento Grid -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <!-- Environment Card -->
      <div class="md-card p-5 flex flex-col justify-between gap-4">
        <div class="flex items-start justify-between gap-2">
          <div>
            <span class="md-label-md md-muted">运行环境</span>
            <div class="mt-1.5 flex items-baseline gap-2">
              <span class="md-display-metric !text-xl">
                {{ store.systemInfo?.running_in_docker ? 'Docker 容器' : '本机宿主' }}
              </span>
            </div>
          </div>
          <div
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
            style="
              background-color: var(--md-sys-color-secondary-container);
              color: var(--md-sys-color-on-secondary-container);
            "
          >
            <MdIcon :name="store.systemInfo?.running_in_docker ? 'deployed_code' : 'dns'" :size="20" filled />
          </div>
        </div>

        <div class="space-y-2">
          <div class="space-y-1">
            <div class="flex items-center justify-between text-[11px] md-muted tabular-nums">
              <span class="inline-flex items-center gap-1">
                <MdIcon name="memory" :size="14" /> CPU
              </span>
              <span class="font-mono font-medium">{{ store.systemInfo?.resources.cpu_percent ?? 0 }}%</span>
            </div>
            <MdProgressBar :value="store.systemInfo?.resources.cpu_percent ?? 0" :height="5" />
          </div>
          <div class="space-y-1">
            <div class="flex items-center justify-between text-[11px] md-muted tabular-nums">
              <span class="inline-flex items-center gap-1">
                <MdIcon name="storage" :size="14" /> 内存
              </span>
              <span class="font-mono font-medium">{{ store.systemInfo?.resources.memory_percent ?? 0 }}%</span>
            </div>
            <MdProgressBar :value="store.systemInfo?.resources.memory_percent ?? 0" :height="5" />
          </div>
        </div>
      </div>

      <!-- Unified Runtime Channels Card (Browser + Native Protocol) -->
      <div class="md-card-interactive p-5 flex flex-col justify-between gap-3" @click="store.activeTab = 'browser'">
        <div class="flex items-start justify-between gap-2">
          <span class="md-label-md md-muted">运行通道</span>
          <div
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
            style="
              background-color: var(--md-sys-color-ok-container);
              color: var(--md-sys-color-on-ok-container);
            "
          >
            <MdIcon name="hub" :size="20" filled />
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-1.5">
          <StatusBadge
            :tone="store.browserStatus?.running ? 'ok' : 'muted'"
            :pulse="Boolean(store.browserStatus?.running)"
            :label="`任务浏览器 ${store.browserStatus?.running ? '活跃' : '休眠'}`"
          />
          <StatusBadge
            :tone="store.browserStatus?.pools?.login?.running ? 'info' : 'muted'"
            :pulse="Boolean(store.browserStatus?.pools?.login?.running)"
            :label="`登录浏览器 ${store.browserStatus?.pools?.login?.running ? '活跃' : '休眠'}`"
          />
          <StatusBadge
            :tone="store.nativeStatus?.running ? 'ok' : 'muted'"
            :pulse="Boolean(store.nativeStatus?.running)"
            :label="`协议云 ${store.nativeStatus?.running ? '活跃' : (store.nativeStatus?.available ? '待命' : '未装')}`"
          />
        </div>

        <p class="truncate text-xs md-muted">
          {{ activeChannelSummary }}
        </p>
      </div>

      <!-- Cloud Game Engines Card -->
      <div class="md-card-interactive p-5 flex flex-col justify-between gap-3" @click="store.activeTab = 'catalog'">
        <div class="flex items-start justify-between gap-2">
          <span class="md-label-md md-muted">云游戏引擎</span>
          <div
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
            style="
              background-color: var(--md-sys-color-primary-container);
              color: var(--md-sys-color-on-primary-container);
            "
          >
            <MdIcon name="sports_esports" :size="20" filled />
          </div>
        </div>

        <div class="flex items-baseline gap-2">
          <span class="md-display-metric">{{ store.systemInfo?.running_count ?? 0 }}</span>
          <span class="text-xs md-muted tabular-nums">
            / {{ store.systemInfo?.installed_count ?? 0 }} 已安装
          </span>
        </div>

        <div class="text-xs md-muted">运行中 / 已安装</div>
      </div>

      <!-- Task Queue Card -->
      <div class="md-card-interactive p-5 flex flex-col justify-between gap-3" @click="store.activeTab = 'queue'">
        <div class="flex items-start justify-between gap-2">
          <span class="md-label-md md-muted">任务队列</span>
          <div
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
            style="
              background-color: var(--md-sys-color-warn-container);
              color: var(--md-sys-color-on-warn-container);
            "
          >
            <MdIcon name="playlist_play" :size="22" filled />
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-1.5">
          <StatusBadge
            :tone="store.queue.current ? 'info' : 'muted'"
            :pulse="Boolean(store.queue.current)"
            :label="store.queue.current ? '任务执行中' : '任务空闲'"
          />
          <StatusBadge
            :tone="store.queue.login_current ? 'warn' : 'muted'"
            :pulse="Boolean(store.queue.login_current)"
            :label="store.queue.login_current ? '登录会话中' : '登录空闲'"
          />
        </div>

        <p class="truncate text-xs md-muted tabular-nums">
          排队：任务 {{ store.queue.waiting_count }} · 登录 {{ store.queue.login_waiting_count ?? 0 }}
        </p>
      </div>
    </div>

    <!-- Self-update available banner -->
    <div
      v-if="store.updateStatus?.update_available"
      class="flex flex-wrap items-center justify-between gap-3 rounded-[22px] px-5 py-3.5 text-xs"
      style="
        background-color: var(--md-sys-color-warn-container);
        color: var(--md-sys-color-on-warn-container);
      "
    >
      <div class="flex items-center gap-2.5 min-w-0">
        <MdIcon name="upgrade" :size="20" filled />
        <span>
          发现新版本 <span class="font-mono font-semibold">{{ store.updateStatus.remote_sha.slice(0, 7) }}</span>
        </span>
      </div>
      <MdButton variant="filled" size="sm" icon="arrow_forward" @click="store.activeTab = 'settings'">
        前往更新
      </MdButton>
    </div>

    <!-- Toolchain Detection Chips -->
    <div class="md-card px-5 py-4 space-y-3">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="md-label-md md-muted inline-flex items-center gap-1.5">
          <MdIcon name="construction" :size="16" /> 环境依赖
        </span>
        <span class="font-mono text-[11px] md-muted truncate">
          {{ store.systemInfo?.data_dir || '-' }}
        </span>
      </div>

      <div class="flex flex-wrap gap-2">
        <span
          v-for="tool in toolchainItems"
          :key="tool.label"
          class="md-chip"
        >
          <MdIcon
            :name="tool.ok ? 'check_circle' : 'cancel'"
            :size="15"
            filled
            :style="{
              color: tool.ok
                ? 'var(--md-sys-color-ok-solid)'
                : tool.critical
                  ? 'var(--md-sys-color-error)'
                  : 'var(--md-sys-color-warn-solid)',
            }"
          />
          <span class="font-medium" style="color: var(--md-sys-color-on-surface)">{{ tool.label }}</span>
          <span class="opacity-80">{{ tool.detail }}</span>
        </span>
      </div>
    </div>

    <!-- Installed Games Section -->
    <div class="space-y-4">
      <div class="flex items-center justify-between gap-2">
        <h2 class="md-title-md">已安装的云游戏服务</h2>
        <MdButton variant="text" size="sm" icon="storefront" @click="store.activeTab = 'catalog'">
          游戏商店
        </MdButton>
      </div>

      <div v-if="installedGames.length === 0" class="md-card p-10 text-center">
        <div
          class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl"
          style="
            background-color: var(--md-sys-color-surface-container-high);
            color: var(--md-sys-color-on-surface-variant);
          "
        >
          <MdIcon name="sports_esports" :size="24" />
        </div>
        <p class="mt-3.5 md-title-md">尚未安装云游戏服务</p>
        <div class="mt-4">
          <MdButton variant="filled" icon="storefront" @click="store.activeTab = 'catalog'">
            打开游戏商店
          </MdButton>
        </div>
      </div>

      <div v-else class="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div
          v-for="item in installedGames"
          :key="item.spec.id"
          class="md-card flex flex-col justify-between gap-4 p-5"
        >
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2">
                <h3 class="md-title-md">{{ item.spec.name }}</h3>
                <StatusBadge
                  :tone="processTone(item.process.state)"
                  :pulse="item.process.running"
                  :label="processLabel(item.process.state)"
                />
              </div>
              <p class="mt-1 text-xs md-muted">
                {{ item.spec.game_name }} · :{{ item.instance?.port }} · {{ item.instance?.transport_mode === 'native' ? '协议云' : item.instance?.browser_mode?.toUpperCase() }}
              </p>
            </div>
            <span
              v-if="item.instance?.commit_sha"
              class="md-chip font-mono text-[11px] shrink-0"
            >
              #{{ item.instance.commit_sha }}
            </span>
          </div>

          <div class="md-well grid grid-cols-3 gap-3 p-3.5 text-xs">
            <div>
              <span class="md-label-sm md-muted">PID</span>
              <div class="mt-0.5 font-mono font-semibold tabular-nums">{{ item.process.pid ?? '-' }}</div>
            </div>
            <div>
              <span class="md-label-sm md-muted">内存</span>
              <div class="mt-0.5 font-mono font-semibold tabular-nums">{{ item.process.memory_mb }} MB</div>
            </div>
            <div class="min-w-0">
              <span class="md-label-sm md-muted">代理前缀</span>
              <div class="mt-0.5 truncate font-mono font-medium" style="color: var(--md-sys-color-primary)">
                {{ item.gateway_prefix }}
              </div>
            </div>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <MdButton
              v-if="!item.process.running"
              variant="success"
              size="sm"
              icon="play_arrow"
              icon-filled
              :loading="busyGame === item.spec.id"
              @click="controlGame(item.spec.id, 'start')"
            >
              启动
            </MdButton>
            <MdButton
              v-else
              variant="danger-tonal"
              size="sm"
              icon="stop"
              icon-filled
              :loading="busyGame === item.spec.id"
              @click="controlGame(item.spec.id, 'stop')"
            >
              停止
            </MdButton>
            <MdButton
              variant="tonal"
              size="sm"
              icon="restart_alt"
              :disabled="busyGame === item.spec.id"
              @click="controlGame(item.spec.id, 'restart')"
            >
              重启
            </MdButton>
            <MdButton
              v-if="item.process.running && item.webui_proxy_url"
              variant="outlined"
              size="sm"
              icon="open_in_new"
              class="ml-auto"
              @click="openNativeConsole(item.webui_proxy_url)"
            >
              原生控制台
            </MdButton>
          </div>
        </div>
      </div>
    </div>

    <!-- GitHub Project Links -->
    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <a
        v-for="repo in repoLinks"
        :key="repo.url"
        :href="repo.url"
        target="_blank"
        rel="noopener noreferrer"
        class="md-card-interactive md-state-layer flex items-center justify-between gap-4 p-5 no-underline"
      >
        <div class="flex items-center gap-4 min-w-0">
          <div
            class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
            style="
              background-color: var(--md-sys-color-surface-container-highest);
              color: var(--md-sys-color-on-surface);
            "
          >
            <svg viewBox="0 0 24 24" class="h-6 w-6 fill-current" aria-hidden="true">
              <path
                d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"
              />
            </svg>
          </div>
          <div class="min-w-0">
            <div class="md-title-md truncate">{{ repo.name }}</div>
            <div class="mt-0.5 text-xs md-muted">{{ repo.role }}</div>
          </div>
        </div>
        <MdIcon name="open_in_new" :size="18" class="md-muted shrink-0" />
      </a>
    </div>
  </div>
</template>
