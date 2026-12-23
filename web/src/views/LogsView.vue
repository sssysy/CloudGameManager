<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { apiRequest, withTokenQuery } from '../api/client'
import { notify, store } from '../stores/manager'
import type { LogFileItem } from '../types'
import LogTerminal from '../components/LogTerminal.vue'
import MdIcon from '../components/md3/MdIcon.vue'
import MdButton from '../components/md3/MdButton.vue'

const selectedChannel = ref('manager')
const logFiles = ref<LogFileItem[]>([])

const channelWrapRef = ref<HTMLElement | null>(null)
const channelBtnEls = new Map<string, HTMLElement>()
let resizeObserver: ResizeObserver | null = null

const indicator = reactive({
  x: 0,
  y: 0,
  width: 0,
  height: 0,
  visible: false,
  animated: false,
})

const channels = computed(() => {
  const base = [
    { id: 'manager', label: 'Manager', icon: 'dns' },
    { id: 'browser', label: '运行通道', icon: 'hub' },
    { id: 'queue', label: '任务队列', icon: 'playlist_play' },
  ]
  for (const g of store.catalog) {
    if (g.installed) {
      base.push({ id: `game:${g.spec.id}`, label: g.spec.id.toUpperCase(), icon: 'sports_esports' })
    }
  }
  return base
})

const streamUrl = computed(() => `/api/logs/${encodeURIComponent(selectedChannel.value)}/stream`)

function setChannelBtnRef(id: string, el: unknown) {
  if (el instanceof HTMLElement) {
    channelBtnEls.set(id, el)
  } else {
    channelBtnEls.delete(id)
  }
}

function measureIndicator() {
  if (!channelWrapRef.value) return
  const btn = channelBtnEls.get(selectedChannel.value)
  if (!btn) return
  const wrapRect = channelWrapRef.value.getBoundingClientRect()
  const btnRect = btn.getBoundingClientRect()
  if (btnRect.width > 0 && btnRect.height > 0) {
    indicator.x = btnRect.left - wrapRect.left
    indicator.y = btnRect.top - wrapRect.top
    indicator.width = btnRect.width
    indicator.height = btnRect.height
    indicator.visible = true
    if (!indicator.animated) {
      requestAnimationFrame(() => {
        indicator.animated = true
      })
    }
  }
}

watch(
  () => [selectedChannel.value, channels.value.length],
  () => nextTick(measureIndicator),
)

async function loadFiles() {
  try {
    const res = await apiRequest<LogFileItem[]>('/api/logs/files')
    logFiles.value = res.data
  } catch (err) {
    notify(err instanceof Error ? err.message : String(err), 'error')
  }
}

function downloadFile(relPath: string) {
  window.open(withTokenQuery(`/api/logs/files/${encodeURI(relPath)}`), '_blank', 'noopener')
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

onMounted(() => {
  loadFiles()
  nextTick(measureIndicator)
  resizeObserver = new ResizeObserver(measureIndicator)
  if (channelWrapRef.value) resizeObserver.observe(channelWrapRef.value)
})

onBeforeUnmount(() => {
  if (resizeObserver) resizeObserver.disconnect()
})
</script>

<template>
  <div class="space-y-6">
    <!-- Sliding Channel Switcher + Live Terminal -->
    <div class="md-card p-5 space-y-4">
      <div
        ref="channelWrapRef"
        class="md-channel-track relative inline-flex max-w-full flex-wrap items-center gap-1 p-1"
        role="tablist"
      >
        <div
          v-if="indicator.visible"
          aria-hidden="true"
          class="md-channel-indicator pointer-events-none absolute top-0 left-0 z-0 rounded-full"
          :class="{ 'is-animated': indicator.animated }"
          :style="{
            transform: `translate3d(${indicator.x}px, ${indicator.y}px, 0)`,
            width: `${indicator.width}px`,
            height: `${indicator.height}px`,
          }"
        />

        <button
          v-for="ch in channels"
          :key="ch.id"
          :ref="(el) => setChannelBtnRef(ch.id, el)"
          type="button"
          role="tab"
          :aria-selected="selectedChannel === ch.id"
          class="md-channel-tab relative z-10 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium cursor-pointer"
          :class="selectedChannel === ch.id ? 'is-selected' : ''"
          @click="selectedChannel = ch.id"
        >
          <MdIcon
            :name="ch.icon"
            :size="16"
            :filled="selectedChannel === ch.id"
            :weight="selectedChannel === ch.id ? 600 : 400"
          />
          <span>{{ ch.label }}</span>
        </button>
      </div>

      <LogTerminal :stream-url="streamUrl" height-class="h-[460px]" />
    </div>

    <!-- Disk Log Files -->
    <div class="md-card p-5 space-y-3">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <MdIcon name="description" :size="20" style="color: var(--md-sys-color-primary)" />
          <h3 class="md-title-sm">日志文件</h3>
        </div>
        <MdButton variant="tonal" size="sm" icon="refresh" @click="loadFiles">
          刷新
        </MdButton>
      </div>

      <div v-if="logFiles.length === 0" class="py-3 text-xs md-muted">
        暂无日志文件
      </div>
      <div v-else class="overflow-x-auto">
        <table class="md-table">
          <thead>
            <tr>
              <th>文件</th>
              <th>大小</th>
              <th>更新时间</th>
              <th class="text-right">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="f in logFiles" :key="f.path">
              <td class="font-mono text-xs">{{ f.path }}</td>
              <td class="font-mono text-xs md-muted tabular-nums">{{ formatSize(f.size) }}</td>
              <td class="font-mono text-xs md-muted tabular-nums">{{ f.modified_at }}</td>
              <td class="text-right">
                <MdButton variant="tonal" size="sm" icon="download" @click="downloadFile(f.path)">
                  下载
                </MdButton>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<style scoped>
.md-channel-track {
  border-radius: 22px;
  background-color: var(--md-sys-control-bg);
}

.md-channel-indicator {
  background-color: var(--md-sys-control-selected-pill);
  box-shadow: var(--md-sys-control-selected-shadow);
  will-change: transform, width, height;
}

.md-channel-indicator.is-animated {
  transition:
    transform var(--md-sys-motion-spring-expressive-spatial-duration) var(--md-sys-motion-spring-expressive-spatial),
    width var(--md-sys-motion-spring-expressive-spatial-duration) var(--md-sys-motion-spring-expressive-spatial),
    height var(--md-sys-motion-spring-expressive-spatial-duration) var(--md-sys-motion-spring-expressive-spatial),
    background-color var(--md-sys-motion-spring-default-effects-duration) var(--md-sys-motion-spring-default-effects);
}

.md-channel-tab {
  color: var(--md-sys-color-on-surface-variant);
  transition:
    color var(--md-sys-motion-spring-default-effects-duration) var(--md-sys-motion-spring-default-effects),
    transform var(--md-sys-motion-spring-fast-spatial-duration) var(--md-sys-motion-spring-fast-spatial);
}

.md-channel-tab.is-selected {
  color: var(--md-sys-color-on-surface);
  font-weight: 600;
}

.md-channel-tab:active {
  transform: scale(0.97);
}
</style>
