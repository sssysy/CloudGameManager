<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { apiRequest } from '../api/client'
import { refreshAll, store } from '../stores/manager'
import type { JobRecord } from '../types'
import LogTerminal from './LogTerminal.vue'
import StatusBadge from './StatusBadge.vue'
import MdIcon from './md3/MdIcon.vue'
import MdButton from './md3/MdButton.vue'
import MdProgressBar from './md3/MdProgressBar.vue'

const job = ref<JobRecord | null>(null)
const waitingReconnect = ref(false)
let timer: number | null = null
let reconnectTimer: number | null = null

const streamUrl = computed(() =>
  job.value ? `/api/manager/jobs/${encodeURIComponent(job.value.job_id)}/logs/stream` : '',
)

const tone = computed(() => {
  if (!job.value) return 'muted'
  if (job.value.status === 'succeeded') return 'ok'
  if (job.value.status === 'failed') return 'err'
  return 'info'
})

const progressTone = computed<'primary' | 'ok' | 'err'>(() => {
  if (!job.value) return 'primary'
  if (job.value.status === 'succeeded') return 'ok'
  if (job.value.status === 'failed') return 'err'
  return 'primary'
})

const isRunning = computed(
  () => job.value?.status === 'running' || job.value?.status === 'pending',
)

function startRestartReconnectWatcher() {
  if (reconnectTimer !== null) return
  waitingReconnect.value = true
  let sawDown = false
  let ticks = 0
  reconnectTimer = window.setInterval(async () => {
    ticks += 1
    try {
      const res = await fetch('/api/health', { cache: 'no-store' })
      if (res.ok && (sawDown || ticks >= 4)) {
        stopReconnectWatcher()
        window.location.reload()
      }
    } catch {
      sawDown = true
    }
    if (ticks > 90) {
      stopReconnectWatcher()
    }
  }, 1500)
}

function stopReconnectWatcher() {
  if (reconnectTimer !== null) {
    clearInterval(reconnectTimer)
    reconnectTimer = null
  }
  waitingReconnect.value = false
}

async function pollJob() {
  if (!job.value) return
  try {
    const res = await apiRequest<JobRecord>(`/api/manager/jobs/${encodeURIComponent(job.value.job_id)}`)
    job.value = res.data
    if (res.data.status === 'succeeded' || res.data.status === 'failed' || res.data.status === 'cancelled') {
      stopPolling()
      if (res.data.action === 'self_update' && res.data.status === 'succeeded') {
        startRestartReconnectWatcher()
      } else {
        await refreshAll()
      }
    }
  } catch {
    if (job.value?.action === 'self_update') {
      stopPolling()
      startRestartReconnectWatcher()
    } else {
      stopPolling()
    }
  }
}

function stopPolling() {
  if (timer !== null) {
    clearInterval(timer)
    timer = null
  }
}

watch(
  () => store.activeJobDrawer,
  (next) => {
    stopPolling()
    stopReconnectWatcher()
    job.value = next ? { ...next } : null
    if (next && (next.status === 'pending' || next.status === 'running')) {
      timer = window.setInterval(pollJob, 1500)
    }
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  stopPolling()
  stopReconnectWatcher()
})

function close() {
  stopPolling()
  stopReconnectWatcher()
  store.activeJobDrawer = null
}
</script>

<template>
  <Teleport to="body">
    <Transition name="md-drawer">
      <div
        v-if="job"
        class="fixed inset-0 z-50 flex justify-end"
        style="background-color: color-mix(in srgb, var(--md-sys-color-scrim) 34%, transparent); backdrop-filter: blur(6px)"
        @click.self="close"
      >
        <aside
          class="md-drawer-panel flex h-full w-full max-w-2xl flex-col gap-4 p-6 shadow-2xl"
          style="
            background-color: color-mix(in srgb, var(--md-sys-color-acrylic-base) 66%, transparent);
            backdrop-filter: blur(32px) saturate(190%);
            -webkit-backdrop-filter: blur(32px) saturate(190%);
            box-shadow: var(--md-sys-acrylic-shadow);
            border-top-left-radius: var(--md-sys-shape-corner-2xl);
            border-bottom-left-radius: var(--md-sys-shape-corner-2xl);
          "
        >
          <div class="flex items-start justify-between gap-3">
            <div class="min-w-0">
              <div class="flex flex-wrap items-center gap-2.5">
                <h3 class="md-title-md">
                  {{ job.game_id }} · {{ job.action.toUpperCase() }}
                </h3>
                <StatusBadge :tone="tone" :pulse="job.status === 'running'" :label="job.status" />
              </div>
              <p class="mt-1 text-xs md-muted font-mono truncate">
                Job ID: {{ job.job_id }} · 阶段：{{ job.stage }}
              </p>
            </div>
            <MdButton variant="tonal" size="sm" icon="close" icon-only aria-label="关闭任务抽屉" @click="close" />
          </div>

          <div class="md-tonal-panel p-4 space-y-2.5">
            <div class="flex items-center justify-between text-xs">
              <span class="inline-flex items-center gap-1.5 font-medium">
                <MdIcon
                  v-if="isRunning"
                  name="progress_activity"
                  :size="16"
                  spin
                  style="color: var(--md-sys-color-primary)"
                />
                <MdIcon
                  v-else-if="job.status === 'succeeded'"
                  name="check_circle"
                  :size="16"
                  filled
                  style="color: var(--md-sys-color-ok-solid)"
                />
                <MdIcon
                  v-else
                  name="error"
                  :size="16"
                  filled
                  style="color: var(--md-sys-color-error)"
                />
                <span>{{ job.stage }}</span>
              </span>
              <span class="font-mono font-semibold tabular-nums">{{ job.progress }}%</span>
            </div>

            <MdProgressBar :value="job.progress" :tone="progressTone" :wavy="isRunning" :height="8" />
          </div>

          <div
            v-if="waitingReconnect"
            class="flex items-center gap-2.5 rounded-2xl px-4 py-3 text-xs font-medium"
            style="
              background-color: var(--md-sys-color-info-container);
              color: var(--md-sys-color-on-info-container);
            "
          >
            <MdIcon name="progress_activity" :size="18" spin />
            <span>CloudGameManager 正在优雅重启，等待服务恢复后将自动刷新页面...</span>
          </div>

          <div
            v-if="job.error"
            class="flex items-start gap-2.5 rounded-2xl px-4 py-3 text-xs font-medium"
            style="
              background-color: var(--md-sys-color-error-container);
              color: var(--md-sys-color-on-error-container);
            "
          >
            <MdIcon name="warning" :size="18" filled class="mt-0.5" />
            <span class="break-all">{{ job.error }}</span>
          </div>

          <div class="flex-1 min-h-0">
            <LogTerminal :stream-url="streamUrl" height-class="h-[calc(100vh-300px)]" />
          </div>
        </aside>
      </div>
    </Transition>
  </Teleport>
</template>
