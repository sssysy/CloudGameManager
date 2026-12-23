<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { apiRequest, withTokenQuery } from '../api/client'
import { notify, refreshOverview, store } from '../stores/manager'
import StatusBadge from '../components/StatusBadge.vue'
import MdIcon from '../components/md3/MdIcon.vue'
import MdButton from '../components/md3/MdButton.vue'
import MdDialog from '../components/md3/MdDialog.vue'
import MdSelect from '../components/md3/MdSelect.vue'
import MdSegmentedGroup from '../components/md3/MdSegmentedGroup.vue'

const showEnqueueModal = ref(false)
const kindSlide = ref<'md-slide-left' | 'md-slide-right'>('md-slide-left')
let es: EventSource | null = null

const installedGames = computed(() => store.catalog.filter((g) => g.installed))

const gameSelectOptions = computed(() => {
  if (installedGames.value.length === 0) {
    return [{ value: 'okww', label: 'okww（未安装）' }]
  }
  return installedGames.value.map((g) => ({
    value: g.spec.id,
    label: `${g.spec.name} (${g.spec.id})`,
  }))
})

const kindOptions = [
  { value: 'run_tasks', label: '多任务 / 每日' },
  { value: 'single_task', label: '单任务' },
  { value: 'login_session', label: '登录会话' },
]

function switchEnqueueKind(val: string) {
  const next = val as 'run_tasks' | 'single_task' | 'login_session'
  if (next === enqueueForm.kind) return
  const prevIdx = kindOptions.findIndex((o) => o.value === enqueueForm.kind)
  const nextIdx = kindOptions.findIndex((o) => o.value === next)
  kindSlide.value = nextIdx >= prevIdx ? 'md-slide-left' : 'md-slide-right'
  enqueueForm.kind = next
}

const DEFAULT_TASK_BY_GAME: Record<string, string> = {
  okww: 'DailyTask',
  m7a: 'main',
  okef: 'DailyTask',
  oknte: 'DailyRoutineTask',
  bgi: 'one_dragon',
}

const enqueueForm = reactive({
  game_id: 'okww',
  kind: 'run_tasks' as 'run_tasks' | 'single_task' | 'login_session',
  account_tag: 'default',
  tasks_text: 'DailyTask',
  priority: 0,
  timeout_sec: 1800,
})

watch(
  () => enqueueForm.game_id,
  (gid, prev) => {
    const prevDef = DEFAULT_TASK_BY_GAME[prev || ''] || 'DailyTask'
    if (!enqueueForm.tasks_text.trim() || enqueueForm.tasks_text.trim() === prevDef) {
      enqueueForm.tasks_text = DEFAULT_TASK_BY_GAME[gid] || 'main'
    }
  },
)

function openEnqueueModal() {
  if (installedGames.value.length > 0 && !installedGames.value.some((g) => g.spec.id === enqueueForm.game_id)) {
    enqueueForm.game_id = installedGames.value[0].spec.id
    enqueueForm.tasks_text = DEFAULT_TASK_BY_GAME[enqueueForm.game_id] || 'main'
  }
  showEnqueueModal.value = true
}

function statusTone(st: string): 'ok' | 'warn' | 'err' | 'info' | 'muted' {
  if (st === 'completed') return 'ok'
  if (st === 'running' || st === 'preparing') return 'info'
  if (st === 'queued') return 'warn'
  if (st === 'failed' || st === 'timeout') return 'err'
  return 'muted'
}

async function submitEnqueue() {
  const payload: Record<string, unknown> = {}
  if (enqueueForm.kind === 'run_tasks') {
    payload.tasks = enqueueForm.tasks_text
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  } else if (enqueueForm.kind === 'single_task') {
    payload.task = enqueueForm.tasks_text.trim() || DEFAULT_TASK_BY_GAME[enqueueForm.game_id] || 'DailyTask'
  }
  try {
    const res = await apiRequest('/api/queue/tasks', {
      method: 'POST',
      body: {
        game_id: enqueueForm.game_id,
        kind: enqueueForm.kind,
        account_tag: enqueueForm.account_tag,
        payload,
        source: 'webui',
        priority: enqueueForm.priority,
        timeout_sec: enqueueForm.timeout_sec,
      },
    })
    showEnqueueModal.value = false
    notify(res.message || '任务已入队', 'success')
    await refreshOverview(true)
  } catch (err) {
    notify(err instanceof Error ? err.message : String(err), 'error')
  }
}

async function stopCurrent(pool: 'task' | 'login' | 'all' = 'task') {
  try {
    const res = await apiRequest('/api/queue/stop-current', { method: 'POST', body: { pool } })
    notify(res.message, 'info')
    await refreshOverview(true)
  } catch (err) {
    notify(err instanceof Error ? err.message : String(err), 'error')
  }
}

async function completeLogin(taskId: string) {
  try {
    const res = await apiRequest(`/api/queue/tasks/${encodeURIComponent(taskId)}/complete`, { method: 'POST', body: {} })
    notify(res.message, 'success')
    await refreshOverview(true)
  } catch (err) {
    notify(err instanceof Error ? err.message : String(err), 'error')
  }
}

async function cancelTask(taskId: string) {
  try {
    const res = await apiRequest(`/api/queue/tasks/${encodeURIComponent(taskId)}/cancel`, { method: 'POST', body: {} })
    notify(res.message, 'info')
    await refreshOverview(true)
  } catch (err) {
    notify(err instanceof Error ? err.message : String(err), 'error')
  }
}

async function clearWaiting(pool: 'task' | 'login' | 'all' = 'task') {
  try {
    const res = await apiRequest('/api/queue/clear', { method: 'POST', body: { pool } })
    notify(res.message, 'info')
    await refreshOverview(true)
  } catch (err) {
    notify(err instanceof Error ? err.message : String(err), 'error')
  }
}

onMounted(() => {
  es = new EventSource(withTokenQuery('/api/queue/events/stream'))
  es.onmessage = () => {
    refreshOverview(true)
  }
})

onBeforeUnmount(() => {
  if (es) {
    es.close()
    es = null
  }
})
</script>

<template>
  <div class="space-y-6">
    <div class="md-card flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
      <h2 class="md-title-md">当前队列</h2>
      <div class="flex flex-wrap items-center gap-2">
        <MdButton
          v-if="store.queue.waiting_count > 0 || (store.queue.login_waiting_count || 0) > 0"
          variant="danger-tonal"
          size="sm"
          icon="delete_sweep"
          @click="clearWaiting('all')"
        >
          清空全部等待
        </MdButton>
        <MdButton variant="filled" size="sm" icon="add" @click="openEnqueueModal">
          手动入队
        </MdButton>
      </div>
    </div>

    <!-- Dual Active + Waiting Panels -->
    <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <!-- Task Queue Panel -->
      <div class="md-card p-5 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <MdIcon name="play_lesson" :size="20" filled style="color: var(--md-sys-color-primary)" />
            <h3 class="md-title-sm">游戏任务队列</h3>
          </div>
          <div class="flex items-center gap-2">
            <MdButton
              v-if="store.queue.waiting_count > 0"
              variant="text"
              size="sm"
              class="!text-[var(--md-sys-color-error)]"
              @click="clearWaiting('task')"
            >
              清空等待
            </MdButton>
            <MdButton
              v-if="store.queue.current"
              variant="danger-tonal"
              size="sm"
              icon="stop_circle"
              @click="stopCurrent('task')"
            >
              强停
            </MdButton>
          </div>
        </div>

        <div v-if="!store.queue.current" class="md-well p-6 text-center text-xs md-muted">
          当前空闲
        </div>
        <div v-else class="md-tonal-panel grid grid-cols-2 gap-3.5 p-4 text-xs">
          <div>
            <span class="md-label-sm md-muted">Task ID</span>
            <div class="mt-0.5 font-mono font-medium truncate">
              {{ store.queue.current.task_id }} ({{ store.queue.current.source }})
            </div>
          </div>
          <div>
            <span class="md-label-sm md-muted">游戏 / 账号</span>
            <div class="mt-0.5 font-medium">
              {{ store.queue.current.game_id }} / {{ store.queue.current.account_tag }}
            </div>
          </div>
          <div>
            <span class="md-label-sm md-muted">状态</span>
            <div class="mt-1">
              <StatusBadge :tone="statusTone(store.queue.current.status)" pulse :label="store.queue.current.status" />
            </div>
          </div>
          <div>
            <span class="md-label-sm md-muted">租约</span>
            <div class="mt-0.5 font-mono truncate" style="color: var(--md-sys-color-primary)">
              {{ store.queue.current.lease_id || '申请中...' }}
            </div>
          </div>
        </div>

        <div class="space-y-2.5">
          <div class="md-label-md md-muted tabular-nums">
            等待中（{{ store.queue.waiting_count }}）
          </div>
          <div v-if="store.queue.waiting.length === 0" class="text-xs md-muted">
            暂无排队任务
          </div>
          <div v-else class="md-group-stack">
            <div
              v-for="t in store.queue.waiting"
              :key="t.task_id"
              class="md-group-item flex items-center justify-between gap-2 px-4 py-3 text-xs"
            >
              <div class="flex items-center gap-3 min-w-0">
                <span
                  class="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full px-1.5 font-mono text-[11px] font-semibold tabular-nums"
                  style="
                    background-color: var(--md-sys-color-secondary-container);
                    color: var(--md-sys-color-on-secondary-container);
                  "
                >
                  #{{ t.position }}
                </span>
                <div class="min-w-0">
                  <div class="font-medium truncate">{{ t.game_id }} · {{ t.kind }}（{{ t.account_tag }}）</div>
                  <div class="text-[11px] md-muted font-mono truncate">
                    {{ t.task_id }} · 优先级 {{ t.priority }}
                  </div>
                </div>
              </div>
              <MdButton
                variant="text"
                size="sm"
                class="!text-[var(--md-sys-color-error)]"
                @click="cancelTask(t.task_id)"
              >
                取消
              </MdButton>
            </div>
          </div>
        </div>
      </div>

      <!-- Login Queue Panel -->
      <div class="md-card p-5 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <MdIcon name="passkey" :size="20" filled style="color: var(--md-sys-color-warn-solid)" />
            <h3 class="md-title-sm">登录会话队列</h3>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <MdButton
              v-if="(store.queue.login_waiting_count || 0) > 0"
              variant="text"
              size="sm"
              class="!text-[var(--md-sys-color-error)]"
              @click="clearWaiting('login')"
            >
              清空等待
            </MdButton>
            <MdButton
              v-if="store.queue.login_current"
              variant="success"
              size="sm"
              icon="check_circle"
              @click="completeLogin(store.queue.login_current.task_id)"
            >
              完成登录
            </MdButton>
            <MdButton
              v-if="store.queue.login_current"
              variant="danger-tonal"
              size="sm"
              icon="stop_circle"
              @click="stopCurrent('login')"
            >
              中止
            </MdButton>
          </div>
        </div>

        <div v-if="!store.queue.login_current" class="md-well p-6 text-center text-xs md-muted">
          当前空闲
        </div>
        <div v-else class="md-tonal-panel grid grid-cols-2 gap-3.5 p-4 text-xs">
          <div>
            <span class="md-label-sm md-muted">Session ID</span>
            <div class="mt-0.5 font-mono font-medium truncate">
              {{ store.queue.login_current.task_id }} ({{ store.queue.login_current.source }})
            </div>
          </div>
          <div>
            <span class="md-label-sm md-muted">游戏 / 账号</span>
            <div class="mt-0.5 font-medium">
              {{ store.queue.login_current.game_id }} / {{ store.queue.login_current.account_tag }}
            </div>
          </div>
          <div>
            <span class="md-label-sm md-muted">状态</span>
            <div class="mt-1">
              <StatusBadge :tone="statusTone(store.queue.login_current.status)" pulse :label="store.queue.login_current.status" />
            </div>
          </div>
          <div>
            <span class="md-label-sm md-muted">租约</span>
            <div class="mt-0.5 font-mono truncate" style="color: var(--md-sys-color-warn-solid)">
              {{ store.queue.login_current.lease_id || '申请中...' }}
            </div>
          </div>
        </div>

        <div class="space-y-2.5">
          <div class="md-label-md md-muted tabular-nums">
            等待中（{{ store.queue.login_waiting_count ?? 0 }}）
          </div>
          <div
            v-if="!store.queue.login_waiting || store.queue.login_waiting.length === 0"
            class="text-xs md-muted"
          >
            暂无排队会话
          </div>
          <div v-else class="md-group-stack">
            <div
              v-for="t in store.queue.login_waiting"
              :key="t.task_id"
              class="md-group-item flex items-center justify-between gap-2 px-4 py-3 text-xs"
            >
              <div class="flex items-center gap-3 min-w-0">
                <span
                  class="flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full px-1.5 font-mono text-[11px] font-semibold tabular-nums"
                  style="
                    background-color: var(--md-sys-color-warn-container);
                    color: var(--md-sys-color-on-warn-container);
                  "
                >
                  #{{ t.position }}
                </span>
                <div class="min-w-0">
                  <div class="font-medium truncate">{{ t.game_id }} · 登录（{{ t.account_tag }}）</div>
                  <div class="text-[11px] md-muted font-mono truncate">
                    {{ t.task_id }} · 优先级 {{ t.priority }}
                  </div>
                </div>
              </div>
              <MdButton
                variant="text"
                size="sm"
                class="!text-[var(--md-sys-color-error)]"
                @click="cancelTask(t.task_id)"
              >
                取消
              </MdButton>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Execution History -->
    <div class="md-card p-5 space-y-3">
      <div class="flex items-center gap-2">
        <MdIcon name="history" :size="20" class="md-muted" />
        <h3 class="md-title-sm">执行历史</h3>
      </div>

      <div v-if="store.queue.history.length === 0" class="text-xs md-muted py-4">
        暂无历史记录
      </div>
      <div v-else class="overflow-x-auto">
        <table class="md-table">
          <thead>
            <tr>
              <th>Task ID</th>
              <th>游戏 / 账号</th>
              <th>类型</th>
              <th>状态</th>
              <th>完成时间</th>
              <th>结果</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="h in store.queue.history" :key="h.task_id">
              <td class="font-mono text-xs">{{ h.task_id }}</td>
              <td>{{ h.game_id }} / {{ h.account_tag }}</td>
              <td>{{ h.kind }}</td>
              <td>
                <StatusBadge :tone="statusTone(h.status)" :label="h.status" />
              </td>
              <td class="font-mono text-xs md-muted tabular-nums">{{ h.finished_at || '-' }}</td>
              <td class="max-w-xs truncate text-xs md-muted">{{ h.error || '完成' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Enqueue Dialog -->
    <MdDialog
      :open="showEnqueueModal"
      title="手动提交任务"
      icon="playlist_add"
      max-width-class="max-w-md"
      @close="showEnqueueModal = false"
    >
      <div>
        <label class="md-field-label">目标游戏</label>
        <MdSelect v-model="enqueueForm.game_id" :options="gameSelectOptions" />
      </div>

      <div>
        <label class="md-field-label">任务类型</label>
        <MdSegmentedGroup
          :model-value="enqueueForm.kind"
          :options="kindOptions"
          size="sm"
          full-width
          @update:model-value="switchEnqueueKind"
        />
      </div>

      <div class="md-slide-viewport">
        <Transition :name="kindSlide" mode="out-in">
          <div :key="enqueueForm.kind" class="space-y-3">
            <div>
              <label class="md-field-label">账号标签</label>
              <input v-model="enqueueForm.account_tag" class="md-input font-mono text-xs" />
            </div>

            <div v-if="enqueueForm.kind !== 'login_session'">
              <label class="md-field-label">
                {{ enqueueForm.kind === 'single_task' ? '单任务名称' : '任务列表（逗号分隔）' }}
              </label>
              <input
                v-model="enqueueForm.tasks_text"
                :placeholder="DEFAULT_TASK_BY_GAME[enqueueForm.game_id] || 'main'"
                class="md-input font-mono text-xs"
              />
            </div>
          </div>
        </Transition>
      </div>

      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="md-field-label">优先级</label>
          <input v-model.number="enqueueForm.priority" type="number" class="md-input font-mono tabular-nums" />
        </div>
        <div>
          <label class="md-field-label">超时（秒）</label>
          <input v-model.number="enqueueForm.timeout_sec" type="number" class="md-input font-mono tabular-nums" />
        </div>
      </div>

      <template #actions>
        <MdButton variant="text" @click="showEnqueueModal = false">取消</MdButton>
        <MdButton variant="filled" icon="send" @click="submitEnqueue">提交</MdButton>
      </template>
    </MdDialog>
  </div>
</template>
