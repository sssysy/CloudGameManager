<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { apiRequest, withTokenQuery } from '../api/client'
import { notify, refreshBrowserProfiles, refreshOverview, store } from '../stores/manager'
import StatusBadge from '../components/StatusBadge.vue'
import MdIcon from '../components/md3/MdIcon.vue'
import MdButton from '../components/md3/MdButton.vue'
import MdSegmentedGroup from '../components/md3/MdSegmentedGroup.vue'

type PoolName = 'task' | 'login'

const busyPool = ref<string | null>(null)
const busyNative = ref(false)
const selectedShotPool = ref<PoolName>('task')
const screenshotUrl = ref('')
const autoRefreshShot = ref(false)
let shotTimer: number | null = null

const taskPool = computed(() => store.browserStatus?.pools?.task || store.browserStatus || null)
const loginPool = computed(() => store.browserStatus?.pools?.login || null)
const anyBrowserRunning = computed(() => Boolean(taskPool.value?.running || loginPool.value?.running))

const shotPoolOptions = computed(() => [
  {
    value: 'task',
    label: `任务浏览器 :${store.browserStatus?.cdp_port ?? 9222}`,
    icon: 'web',
  },
  {
    value: 'login',
    label: `登录浏览器 :${store.browserStatus?.login_cdp_port ?? 9223}`,
    icon: 'passkey',
  },
])

const selectedPoolStatus = computed(() =>
  selectedShotPool.value === 'login' ? loginPool.value : taskPool.value,
)

async function browserAction(pool: PoolName | 'all', action: 'start' | 'stop' | 'restart', force = false) {
  busyPool.value = pool
  try {
    const res = await apiRequest(`/api/browser/${action}`, {
      method: 'POST',
      body: { pool, force },
    })
    notify(res.message, 'success')
    await refreshOverview(true)
    await refreshBrowserProfiles(true)
  } catch (err) {
    notify(err instanceof Error ? err.message : String(err), 'error')
  } finally {
    busyPool.value = null
  }
}

async function nativeAction(action: 'start' | 'stop' | 'restart', force = false) {
  busyNative.value = true
  try {
    const res = await apiRequest(`/api/native/${action}`, {
      method: 'POST',
      body: action === 'start' ? {} : { force },
    })
    notify(res.message, 'success')
    await refreshOverview(true)
  } catch (err) {
    notify(err instanceof Error ? err.message : String(err), 'error')
  } finally {
    busyNative.value = false
  }
}

function captureShot() {
  screenshotUrl.value = withTokenQuery(
    `/api/browser/screenshot?pool=${encodeURIComponent(selectedShotPool.value)}&t=${Date.now()}`,
  )
}

function switchShotPool(pool: string) {
  selectedShotPool.value = pool === 'login' ? 'login' : 'task'
  screenshotUrl.value = ''
  if (autoRefreshShot.value) {
    captureShot()
  }
}

function toggleAutoShot() {
  autoRefreshShot.value = !autoRefreshShot.value
  if (shotTimer !== null) {
    clearInterval(shotTimer)
    shotTimer = null
  }
  if (autoRefreshShot.value) {
    captureShot()
    shotTimer = window.setInterval(captureShot, 2500)
  }
}

async function deleteProfile(gameId: string, accountTag: string) {
  try {
    const res = await apiRequest(
      `/api/browser/profiles/${encodeURIComponent(gameId)}/${encodeURIComponent(accountTag)}`,
      { method: 'DELETE' },
    )
    notify(res.message, 'success')
    await refreshBrowserProfiles(true)
  } catch (err) {
    notify(err instanceof Error ? err.message : String(err), 'error')
  }
}

onMounted(() => {
  refreshBrowserProfiles(true)
})

onBeforeUnmount(() => {
  if (shotTimer !== null) clearInterval(shotTimer)
})
</script>

<template>
  <div class="space-y-6">
    <!-- Top Section Header + Global Stop -->
    <div class="md-card flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
      <h2 class="md-title-md">运行通道状态</h2>
      <MdButton
        v-if="anyBrowserRunning"
        variant="danger-tonal"
        size="sm"
        icon="stop"
        icon-filled
        :disabled="busyPool !== null"
        @click="browserAction('all', 'stop', false)"
      >
        停止全部浏览器
      </MdButton>
    </div>

    <!-- 3-Column Unified Channel Grid (Task Browser / Login Browser / Native Protocol) -->
    <div class="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <!-- Task Browser -->
      <div class="md-card p-5 flex flex-col justify-between gap-4">
        <div class="flex items-start justify-between gap-2">
          <div class="flex items-center gap-2.5">
            <div
              class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
              style="
                background-color: var(--md-sys-color-ok-container);
                color: var(--md-sys-color-on-ok-container);
              "
            >
              <MdIcon name="web" :size="19" filled />
            </div>
            <div>
              <div class="md-title-sm">任务浏览器</div>
              <div class="font-mono text-[11px] md-muted">CDP :{{ taskPool?.cdp_port ?? 9222 }}</div>
            </div>
          </div>
          <StatusBadge
            :tone="taskPool?.running ? 'ok' : 'muted'"
            :pulse="Boolean(taskPool?.running)"
            :label="taskPool?.running ? '运行中' : '休眠'"
          />
        </div>

        <div class="md-well grid grid-cols-2 gap-3 p-3.5 text-xs">
          <div class="min-w-0">
            <span class="md-label-sm md-muted">占用</span>
            <div class="mt-0.5 truncate font-mono font-medium">
              {{ taskPool?.lease ? `${taskPool.lease.game_id}/${taskPool.lease.account_tag}` : '空闲' }}
            </div>
          </div>
          <div>
            <span class="md-label-sm md-muted">内存</span>
            <div class="mt-0.5 font-mono font-medium tabular-nums">{{ taskPool?.memory_mb ?? 0 }} MB</div>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-1.5">
          <MdButton
            v-if="!taskPool?.running"
            variant="success"
            size="sm"
            icon="play_arrow"
            icon-filled
            :disabled="busyPool !== null"
            @click="browserAction('task', 'start')"
          >
            启动
          </MdButton>
          <template v-else>
            <MdButton
              variant="tonal"
              size="sm"
              icon="restart_alt"
              :disabled="busyPool !== null"
              @click="browserAction('task', 'restart')"
            >
              重启
            </MdButton>
            <MdButton
              variant="danger-tonal"
              size="sm"
              icon="stop"
              icon-filled
              :disabled="busyPool !== null"
              @click="browserAction('task', 'stop', false)"
            >
              停止
            </MdButton>
            <MdButton
              v-if="taskPool?.lease"
              variant="danger"
              size="sm"
              icon="gpp_maybe"
              :disabled="busyPool !== null"
              @click="browserAction('task', 'stop', true)"
            >
              强停
            </MdButton>
          </template>
        </div>
      </div>

      <!-- Login Browser -->
      <div class="md-card p-5 flex flex-col justify-between gap-4">
        <div class="flex items-start justify-between gap-2">
          <div class="flex items-center gap-2.5">
            <div
              class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
              style="
                background-color: var(--md-sys-color-info-container);
                color: var(--md-sys-color-on-info-container);
              "
            >
              <MdIcon name="passkey" :size="19" filled />
            </div>
            <div>
              <div class="md-title-sm">登录浏览器</div>
              <div class="font-mono text-[11px] md-muted">CDP :{{ loginPool?.cdp_port ?? store.browserStatus?.login_cdp_port ?? 9223 }}</div>
            </div>
          </div>
          <StatusBadge
            :tone="loginPool?.running ? 'info' : 'muted'"
            :pulse="Boolean(loginPool?.running)"
            :label="loginPool?.running ? '运行中' : '休眠'"
          />
        </div>

        <div class="md-well grid grid-cols-2 gap-3 p-3.5 text-xs">
          <div class="min-w-0">
            <span class="md-label-sm md-muted">占用</span>
            <div class="mt-0.5 truncate font-mono font-medium">
              {{ loginPool?.lease ? `${loginPool.lease.game_id}/${loginPool.lease.account_tag}` : '空闲' }}
            </div>
          </div>
          <div>
            <span class="md-label-sm md-muted">内存</span>
            <div class="mt-0.5 font-mono font-medium tabular-nums">{{ loginPool?.memory_mb ?? 0 }} MB</div>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-1.5">
          <MdButton
            v-if="!loginPool?.running"
            variant="success"
            size="sm"
            icon="play_arrow"
            icon-filled
            :disabled="busyPool !== null"
            @click="browserAction('login', 'start')"
          >
            启动
          </MdButton>
          <template v-else>
            <MdButton
              variant="tonal"
              size="sm"
              icon="restart_alt"
              :disabled="busyPool !== null"
              @click="browserAction('login', 'restart')"
            >
              重启
            </MdButton>
            <MdButton
              variant="danger-tonal"
              size="sm"
              icon="stop"
              icon-filled
              :disabled="busyPool !== null"
              @click="browserAction('login', 'stop', false)"
            >
              停止
            </MdButton>
            <MdButton
              v-if="loginPool?.lease"
              variant="danger"
              size="sm"
              icon="gpp_maybe"
              :disabled="busyPool !== null"
              @click="browserAction('login', 'stop', true)"
            >
              强停
            </MdButton>
          </template>
        </div>
      </div>

      <!-- Native Protocol Stream -->
      <div class="md-card p-5 flex flex-col justify-between gap-4">
        <div class="flex items-start justify-between gap-2">
          <div class="flex items-center gap-2.5">
            <div
              class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
              style="
                background-color: var(--md-sys-color-primary-container);
                color: var(--md-sys-color-on-primary-container);
              "
            >
              <MdIcon name="bolt" :size="19" filled />
            </div>
            <div>
              <div class="md-title-sm">原生协议云</div>
              <div class="font-mono text-[11px] md-muted">
                :{{ store.nativeStatus?.port ?? 9225 }}
                <template v-if="store.nativeStatus?.protocols?.length">
                  · {{ store.nativeStatus.protocols.join('/') }}
                </template>
              </div>
            </div>
          </div>
          <StatusBadge
            :tone="store.nativeStatus?.running ? 'ok' : (store.nativeStatus?.available ? 'muted' : 'warn')"
            :pulse="Boolean(store.nativeStatus?.running)"
            :label="store.nativeStatus?.running ? '运行中' : (store.nativeStatus?.available ? '待命' : '未安装')"
          />
        </div>

        <div class="md-well grid grid-cols-2 gap-3 p-3.5 text-xs">
          <div class="min-w-0">
            <span class="md-label-sm md-muted">会话</span>
            <div class="mt-0.5 font-mono font-medium tabular-nums">
              {{ store.nativeStatus?.active_lease_count ?? 0 }} 租约 / {{ store.nativeStatus?.sidecar_active_sessions ?? 0 }} 流
            </div>
          </div>
          <div>
            <span class="md-label-sm md-muted">内存</span>
            <div class="mt-0.5 font-mono font-medium tabular-nums">{{ store.nativeStatus?.memory_mb ?? 0 }} MB</div>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-1.5">
          <MdButton
            v-if="!store.nativeStatus?.running"
            variant="success"
            size="sm"
            icon="play_arrow"
            icon-filled
            :disabled="busyNative || !store.nativeStatus?.available"
            @click="nativeAction('start')"
          >
            启动
          </MdButton>
          <template v-else>
            <MdButton
              variant="tonal"
              size="sm"
              icon="restart_alt"
              :disabled="busyNative"
              @click="nativeAction('restart', false)"
            >
              重启
            </MdButton>
            <MdButton
              variant="danger-tonal"
              size="sm"
              icon="stop"
              icon-filled
              :disabled="busyNative"
              @click="nativeAction('stop', false)"
            >
              停止
            </MdButton>
            <MdButton
              v-if="(store.nativeStatus?.active_lease_count ?? 0) > 0"
              variant="danger"
              size="sm"
              icon="gpp_maybe"
              :disabled="busyNative"
              @click="nativeAction('stop', true)"
            >
              强停
            </MdButton>
          </template>
        </div>
      </div>
    </div>

    <!-- Live CDP Screen Preview -->
    <div class="md-card p-5 flex flex-col gap-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-3">
          <h3 class="md-title-sm">浏览器实时画面</h3>
          <MdSegmentedGroup
            :model-value="selectedShotPool"
            :options="shotPoolOptions"
            size="sm"
            @update:model-value="switchShotPool"
          />
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <MdButton
            variant="tonal"
            size="sm"
            icon="photo_camera"
            :disabled="!selectedPoolStatus?.running"
            @click="captureShot"
          >
            截屏
          </MdButton>
          <MdButton
            :variant="autoRefreshShot ? 'filled' : 'outlined'"
            size="sm"
            :icon="autoRefreshShot ? 'pause_circle' : 'autorenew'"
            :disabled="!selectedPoolStatus?.running"
            @click="toggleAutoShot"
          >
            {{ autoRefreshShot ? '停止刷新' : '自动刷新' }}
          </MdButton>
        </div>
      </div>

      <div class="md-terminal-surface flex aspect-video w-full max-h-[400px] items-center justify-center overflow-hidden">
        <img
          v-if="screenshotUrl && selectedPoolStatus?.running"
          :src="screenshotUrl"
          alt="CDP screenshot"
          class="h-full w-full object-contain"
        />
        <div
          v-else
          class="flex flex-col items-center gap-2 text-center text-xs"
          style="color: var(--md-sys-color-terminal-muted)"
        >
          <MdIcon name="screenshot_monitor" :size="30" class="opacity-60" />
          <span>
            {{ selectedPoolStatus?.running ? '点击「截屏」查看当前画面' : '当前通道未运行' }}
          </span>
        </div>
      </div>
    </div>

    <!-- Account Profiles -->
    <div class="md-card p-5 space-y-3">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <MdIcon name="folder_shared" :size="20" class="md-muted" />
          <h3 class="md-title-sm">账号登录态</h3>
        </div>
        <MdButton variant="text" size="sm" icon="refresh" @click="refreshBrowserProfiles(false)">
          刷新
        </MdButton>
      </div>

      <div v-if="store.browserProfiles.length === 0" class="py-3 text-xs md-muted">
        暂无本地登录态
      </div>
      <div v-else class="md-group-stack">
        <div
          v-for="p in store.browserProfiles"
          :key="`${p.game_id}/${p.account_tag}`"
          class="md-group-item flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs"
        >
          <div class="flex items-center gap-3 min-w-0">
            <span class="font-semibold">{{ p.game_id }}</span>
            <span class="font-mono md-muted">{{ p.account_tag }}</span>
            <StatusBadge
              :tone="p.active ? (p.active_pool === 'login' ? 'info' : 'ok') : 'muted'"
              :pulse="p.active"
              :label="p.active ? `使用中 (${p.active_pool || 'task'})` : '已保存'"
            />
          </div>
          <div class="flex items-center gap-3">
            <span class="font-mono md-muted tabular-nums">{{ p.size_mb }} MB</span>
            <MdButton
              variant="text"
              size="sm"
              icon="delete"
              class="!text-[var(--md-sys-color-error)]"
              @click="deleteProfile(p.game_id, p.account_tag)"
            >
              清除
            </MdButton>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
