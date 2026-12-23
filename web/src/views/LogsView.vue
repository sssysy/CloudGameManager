<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { apiRequest, withTokenQuery } from '../api/client'
import { notify, store } from '../stores/manager'
import type { LogFileItem } from '../types'
import LogTerminal from '../components/LogTerminal.vue'
import MdIcon from '../components/md3/MdIcon.vue'
import MdButton from '../components/md3/MdButton.vue'

const selectedChannel = ref('manager')
const logFiles = ref<LogFileItem[]>([])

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

onMounted(loadFiles)
</script>

<template>
  <div class="space-y-6">
    <!-- Channel Filter Chips + Live Terminal -->
    <div class="md-card p-5 space-y-4">
      <div class="flex flex-wrap gap-2">
        <button
          v-for="ch in channels"
          :key="ch.id"
          type="button"
          class="md-filter-chip md-state-layer inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium cursor-pointer"
          :class="selectedChannel === ch.id ? 'is-selected' : ''"
          @click="selectedChannel = ch.id"
        >
          <MdIcon
            :name="selectedChannel === ch.id ? 'check' : ch.icon"
            :size="16"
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
.md-filter-chip {
  border-radius: var(--md-sys-shape-corner-full);
  background-color: var(--md-sys-color-surface-container-high);
  color: var(--md-sys-color-on-surface-variant);
  transition:
    border-radius var(--md-sys-motion-spring-fast-spatial-duration) var(--md-sys-motion-spring-fast-spatial),
    background-color var(--md-sys-motion-spring-fast-effects-duration) var(--md-sys-motion-spring-fast-effects),
    color var(--md-sys-motion-spring-fast-effects-duration) var(--md-sys-motion-spring-fast-effects),
    transform var(--md-sys-motion-spring-fast-spatial-duration) var(--md-sys-motion-spring-fast-spatial);
}

.md-filter-chip.is-selected {
  border-radius: 12px;
  background-color: var(--md-sys-color-secondary-container);
  color: var(--md-sys-color-on-secondary-container);
  font-weight: 600;
}

.md-filter-chip:active {
  transform: scale(0.97);
}
</style>
