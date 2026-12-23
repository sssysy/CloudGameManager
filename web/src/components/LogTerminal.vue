<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { withTokenQuery } from '../api/client'
import type { LogEntry } from '../types'
import MdIcon from './md3/MdIcon.vue'
import MdButton from './md3/MdButton.vue'
import MdSelect from './md3/MdSelect.vue'
import StatusBadge from './StatusBadge.vue'

const props = withDefaults(
  defineProps<{
    streamUrl: string
    heightClass?: string
    showFilters?: boolean
    maxLines?: number
  }>(),
  {
    heightClass: 'h-[420px]',
    showFilters: true,
    maxLines: 800,
  },
)

const entries = ref<LogEntry[]>([])
const connected = ref(false)
const autoScroll = ref(true)
const levelFilter = ref('ALL')
const keyword = ref('')
const boxRef = ref<HTMLElement | null>(null)
let es: EventSource | null = null

const levelOptions = [
  { value: 'ALL', label: '全部级别' },
  { value: 'DEBUG', label: 'DEBUG' },
  { value: 'INFO', label: 'INFO' },
  { value: 'WARNING', label: 'WARNING' },
  { value: 'ERROR', label: 'ERROR' },
]

const filteredEntries = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  const lvl = levelFilter.value
  return entries.value.filter((e) => {
    if (lvl !== 'ALL' && e.level.toUpperCase() !== lvl) return false
    if (kw && !e.message.toLowerCase().includes(kw) && !e.logger.toLowerCase().includes(kw)) return false
    return true
  })
})

function levelStyle(level: string): string {
  switch (level.toUpperCase()) {
    case 'ERROR':
    case 'CRITICAL':
      return 'var(--md-sys-color-terminal-error)'
    case 'WARNING':
      return 'var(--md-sys-color-terminal-warn)'
    case 'DEBUG':
      return 'var(--md-sys-color-terminal-debug)'
    default:
      return 'var(--md-sys-color-terminal-info)'
  }
}

function formatTs(ts: string): string {
  if (!ts) return ''
  const tIdx = ts.indexOf('T')
  return tIdx !== -1 ? ts.slice(tIdx + 1, tIdx + 13) : ts
}

function scrollToBottom() {
  if (!autoScroll.value || !boxRef.value) return
  nextTick(() => {
    if (boxRef.value) {
      boxRef.value.scrollTop = boxRef.value.scrollHeight
    }
  })
}

function connect() {
  disconnect()
  entries.value = []
  if (!props.streamUrl) return
  const url = withTokenQuery(props.streamUrl)
  es = new EventSource(url)
  es.onopen = () => {
    connected.value = true
  }
  es.onerror = () => {
    connected.value = false
  }
  es.onmessage = (evt) => {
    try {
      const parsed = JSON.parse(evt.data) as LogEntry
      entries.value.push(parsed)
      if (entries.value.length > props.maxLines) {
        entries.value.splice(0, entries.value.length - props.maxLines)
      }
      scrollToBottom()
    } catch {
      // ignore malformed lines
    }
  }
}

function disconnect() {
  if (es) {
    es.close()
    es = null
  }
  connected.value = false
}

watch(() => props.streamUrl, connect)
onMounted(connect)
onBeforeUnmount(disconnect)
</script>

<template>
  <div class="flex flex-col gap-3">
    <div v-if="showFilters" class="flex flex-wrap items-center gap-2">
      <div class="relative flex-1 min-w-[200px]">
        <MdIcon
          name="search"
          :size="18"
          class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 md-muted"
        />
        <input
          v-model="keyword"
          placeholder="搜索日志..."
          class="md-input !rounded-full !pl-10 !py-2 text-xs"
        />
      </div>

      <div class="w-32 shrink-0">
        <MdSelect v-model="levelFilter" :options="levelOptions" size="sm" pill />
      </div>

      <MdButton
        variant="tonal"
        size="sm"
        :icon="autoScroll ? 'pause' : 'play_arrow'"
        @click="autoScroll = !autoScroll"
      >
        {{ autoScroll ? '暂停' : '跟踪' }}
      </MdButton>

      <MdButton
        variant="outlined"
        size="sm"
        icon="delete_sweep"
        @click="entries = []"
      >
        清屏
      </MdButton>

      <div class="ml-auto">
        <StatusBadge
          :tone="connected ? 'ok' : 'warn'"
          :pulse="connected"
          :label="connected ? '实时连接' : '重连中'"
        />
      </div>
    </div>

    <div
      ref="boxRef"
      class="md-terminal-surface overflow-y-auto p-3.5 font-mono text-xs leading-relaxed"
      :class="heightClass"
    >
      <div
        v-if="filteredEntries.length === 0"
        class="flex flex-col items-center justify-center gap-2 py-14 text-center"
        style="color: var(--md-sys-color-terminal-muted)"
      >
        <MdIcon name="terminal" :size="28" class="opacity-60" />
        <span>暂无日志输出</span>
      </div>
      <div
        v-for="(item, idx) in filteredEntries"
        :key="idx"
        class="md-terminal-row flex gap-2.5 rounded-md px-1.5 py-0.5 whitespace-pre-wrap break-all"
      >
        <span class="shrink-0 tabular-nums" style="color: var(--md-sys-color-terminal-muted)">
          {{ formatTs(item.ts) }}
        </span>
        <span
          class="w-16 shrink-0 font-semibold"
          :style="{ color: levelStyle(item.level) }"
        >
          {{ item.level }}
        </span>
        <span class="flex-1">{{ item.message }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.md-terminal-row:hover {
  background-color: var(--md-sys-color-terminal-row-hover);
}
</style>
