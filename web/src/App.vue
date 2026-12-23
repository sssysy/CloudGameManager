<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue'
import {
  applyTheme,
  refreshAll,
  refreshOverview,
  store,
  syncActiveTheme,
  toggleNavExpanded,
  verifyAndSaveToken,
  type NavTab,
} from './stores/manager'
import DashboardView from './views/DashboardView.vue'
import CatalogView from './views/CatalogView.vue'
import QueueView from './views/QueueView.vue'
import BrowserView from './views/BrowserView.vue'
import LogsView from './views/LogsView.vue'
import GatewaySettingsView from './views/GatewaySettingsView.vue'
import JobDrawer from './components/JobDrawer.vue'
import MdIcon from './components/md3/MdIcon.vue'
import MdButton from './components/md3/MdButton.vue'
import MdDialog from './components/md3/MdDialog.vue'

interface NavItem {
  id: NavTab
  label: string
  shortLabel: string
  icon: string
}

const navItems: NavItem[] = [
  { id: 'dashboard', label: '总览仪表盘', shortLabel: '总览', icon: 'dashboard' },
  { id: 'catalog', label: '游戏商店', shortLabel: '商店', icon: 'storefront' },
  { id: 'queue', label: '任务队列', shortLabel: '队列', icon: 'playlist_play' },
  { id: 'browser', label: '运行通道', shortLabel: '通道', icon: 'hub' },
  { id: 'logs', label: '日志中心', shortLabel: '日志', icon: 'terminal' },
  { id: 'settings', label: '设置', shortLabel: '设置', icon: 'tune' },
]

let pollTimer: number | null = null

const activeNav = computed(
  () => navItems.find((i) => i.id === store.activeTab) ?? navItems[0],
)

const totalQueueCount = computed(
  () =>
    (store.queue.current ? 1 : 0) +
    store.queue.waiting_count +
    (store.queue.login_current ? 1 : 0) +
    (store.queue.login_waiting_count || 0),
)

function toggleTheme() {
  applyTheme(store.theme === 'dark' ? 'light' : 'dark')
}

async function submitToken() {
  await verifyAndSaveToken(store.tokenInput)
}

function toastIcon(kind: 'success' | 'error' | 'info'): string {
  if (kind === 'success') return 'check_circle'
  if (kind === 'error') return 'error'
  return 'info'
}

function toastIconColor(kind: 'success' | 'error' | 'info'): string {
  if (kind === 'success') return 'var(--md-sys-color-ok-solid)'
  if (kind === 'error') return 'var(--md-sys-color-error)'
  return 'var(--md-sys-color-info-solid)'
}

onMounted(() => {
  syncActiveTheme()
  refreshAll()
  pollTimer = window.setInterval(() => {
    if (store.authenticated) refreshOverview(true)
  }, 6000)
})

onBeforeUnmount(() => {
  if (pollTimer !== null) clearInterval(pollTimer)
})
</script>

<template>
  <div class="flex min-h-screen">
    <!-- Desktop Collapsible MD3 Navigation Rail -->
    <aside
      class="md-nav-rail hidden md:flex sticky top-0 h-screen shrink-0 flex-col py-4 px-3 select-none"
      :class="store.navExpanded ? 'w-[268px]' : 'w-[84px]'"
      style="background-color: var(--md-sys-color-surface-container-low)"
    >
      <!-- Rail Header -->
      <div
        class="flex items-center gap-2.5 pb-4"
        :class="store.navExpanded ? 'justify-between px-1.5' : 'flex-col justify-center'"
      >
        <button
          type="button"
          class="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
          @click="store.activeTab = 'dashboard'"
        >
          <div
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
            style="
              background-color: var(--md-sys-color-primary);
              color: var(--md-sys-color-on-primary);
            "
          >
            <MdIcon name="cloud" :size="22" filled :weight="500" />
          </div>
          <div v-if="store.navExpanded" class="min-w-0">
            <div class="truncate text-[13px] font-bold tracking-tight">CloudGameManager</div>
            <div class="mt-1">
              <span
                class="inline-flex items-center rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums"
                style="
                  background-color: var(--md-sys-color-surface-container-high);
                  color: var(--md-sys-color-on-surface-variant);
                "
              >
                v{{ store.systemInfo?.version || '0.1.0' }}
              </span>
            </div>
          </div>
        </button>

        <MdButton
          variant="text"
          size="sm"
          :icon="store.navExpanded ? 'menu_open' : 'menu'"
          icon-only
          :title="store.navExpanded ? '折叠导航栏' : '展开导航栏'"
          :aria-label="store.navExpanded ? '折叠导航栏' : '展开导航栏'"
          @click="toggleNavExpanded"
        />
      </div>

      <!-- Rail Destinations -->
      <nav class="mt-2 flex-1 flex flex-col gap-1.5" aria-label="主导航">
        <button
          v-for="item in navItems"
          :key="item.id"
          type="button"
          class="md-rail-item cursor-pointer"
          :class="[
            store.activeTab === item.id ? 'is-active' : '',
            store.navExpanded ? 'is-expanded' : 'is-collapsed',
          ]"
          :title="!store.navExpanded ? item.label : undefined"
          @click="store.activeTab = item.id"
        >
          <span class="md-rail-pill md-state-layer">
            <MdIcon
              :name="item.icon"
              :size="22"
              :filled="store.activeTab === item.id"
              :weight="store.activeTab === item.id ? 600 : 400"
            />
            <span
              v-if="store.navExpanded"
              class="truncate text-[13px]"
              :class="store.activeTab === item.id ? 'font-semibold' : 'font-medium'"
            >
              {{ item.label }}
            </span>
            <span
              v-if="item.id === 'queue' && totalQueueCount > 0 && store.navExpanded"
              class="ml-auto rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums"
              style="
                background-color: var(--md-sys-color-primary);
                color: var(--md-sys-color-on-primary);
              "
            >
              {{ totalQueueCount }}
            </span>
            <span
              v-if="item.id === 'queue' && totalQueueCount > 0 && !store.navExpanded"
              class="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 font-mono text-[10px] font-semibold tabular-nums"
              style="
                background-color: var(--md-sys-color-primary);
                color: var(--md-sys-color-on-primary);
              "
            >
              {{ totalQueueCount }}
            </span>
          </span>

          <span
            v-if="!store.navExpanded"
            class="mt-1 text-[11px] leading-tight"
            :class="store.activeTab === item.id ? 'font-semibold' : 'md-muted'"
          >
            {{ item.shortLabel }}
          </span>
        </button>
      </nav>
    </aside>

    <!-- Main Column -->
    <div class="flex flex-1 flex-col min-w-0">
      <!-- MD3 Top App Bar -->
      <header
        class="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8"
        style="
          background-color: color-mix(in srgb, var(--md-sys-color-surface) 88%, transparent);
          backdrop-filter: blur(12px);
        "
      >
        <div class="flex items-center gap-2.5 min-w-0">
          <div
            class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl md:hidden"
            style="
              background-color: var(--md-sys-color-primary);
              color: var(--md-sys-color-on-primary);
            "
          >
            <MdIcon name="cloud" :size="18" filled />
          </div>
          <div class="flex items-center gap-2 min-w-0">
            <h1 class="md-headline-sm truncate !text-lg sm:!text-[1.35rem]">
              {{ activeNav.label }}
            </h1>
            <span
              class="inline-flex items-center rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums md:hidden"
              style="
                background-color: var(--md-sys-color-surface-container-high);
                color: var(--md-sys-color-on-surface-variant);
              "
            >
              v{{ store.systemInfo?.version || '0.1.0' }}
            </span>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <MdButton
            v-if="store.updateStatus?.update_available"
            variant="warn-tonal"
            size="sm"
            icon="upgrade"
            title="发现新版本，前往设置更新"
            @click="store.activeTab = 'settings'"
          >
            <span class="hidden sm:inline">发现新版本</span>
          </MdButton>

          <MdButton
            variant="tonal"
            size="sm"
            icon="refresh"
            :icon-spin="store.loading"
            @click="refreshAll"
          >
            <span class="hidden sm:inline">刷新</span>
          </MdButton>

          <MdButton
            variant="tonal"
            size="sm"
            :icon="store.theme === 'dark' ? 'light_mode' : 'dark_mode'"
            icon-only
            :title="store.theme === 'dark' ? '切换浅色主题' : '切换深色主题'"
            :aria-label="store.theme === 'dark' ? '切换浅色主题' : '切换深色主题'"
            @click="toggleTheme"
          />
        </div>
      </header>

      <!-- Main Workspace -->
      <main class="mx-auto w-full max-w-7xl flex-1 px-4 pt-2 pb-24 sm:px-6 lg:px-8 md:pb-8">
        <DashboardView v-if="store.activeTab === 'dashboard'" />
        <CatalogView v-else-if="store.activeTab === 'catalog'" />
        <QueueView v-else-if="store.activeTab === 'queue'" />
        <BrowserView v-else-if="store.activeTab === 'browser'" />
        <LogsView v-else-if="store.activeTab === 'logs'" />
        <GatewaySettingsView v-else-if="store.activeTab === 'settings'" />
      </main>
    </div>

    <!-- Mobile MD3 Bottom Navigation Bar -->
    <nav
      class="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 px-1 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] md:hidden"
      style="
        background-color: var(--md-sys-color-surface-container);
        border-top: 1px solid var(--md-sys-color-outline-variant);
      "
      aria-label="移动端主导航"
    >
      <button
        v-for="item in navItems"
        :key="item.id"
        type="button"
        class="flex flex-col items-center justify-center gap-1 py-0.5 cursor-pointer"
        @click="store.activeTab = item.id"
      >
        <span
          class="md-bottom-pill relative flex h-8 w-12 items-center justify-center rounded-full"
          :class="store.activeTab === item.id ? 'is-active' : ''"
        >
          <MdIcon
            :name="item.icon"
            :size="20"
            :filled="store.activeTab === item.id"
            :weight="store.activeTab === item.id ? 600 : 400"
          />
          <span
            v-if="item.id === 'queue' && totalQueueCount > 0"
            class="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 font-mono text-[9px] font-bold tabular-nums"
            style="
              background-color: var(--md-sys-color-primary);
              color: var(--md-sys-color-on-primary);
            "
          >
            {{ totalQueueCount }}
          </span>
        </span>
        <span
          class="text-[10px] leading-none"
          :class="store.activeTab === item.id ? 'font-semibold' : 'md-muted'"
          :style="store.activeTab === item.id ? { color: 'var(--md-sys-color-on-surface)' } : undefined"
        >
          {{ item.shortLabel }}
        </span>
      </button>
    </nav>

    <!-- Live Install Job Side Sheet -->
    <JobDrawer />

    <!-- Token Auth MD3 Dialog -->
    <MdDialog
      :open="store.authModalOpen"
      title="访问令牌"
      subtitle="输入服务端 CGM_ACCESS_TOKEN，未开启鉴权可留空。"
      icon="key"
      max-width-class="max-w-sm"
      :closeable="store.authenticated"
      @close="store.authModalOpen = false"
    >
      <div>
        <label class="md-field-label">令牌</label>
        <input
          v-model="store.tokenInput"
          type="password"
          placeholder="输入访问令牌..."
          class="md-input"
          @keyup.enter="submitToken"
        />
      </div>

      <template #actions>
        <MdButton
          v-if="store.authenticated"
          variant="text"
          @click="store.authModalOpen = false"
        >
          关闭
        </MdButton>
        <MdButton variant="filled" icon="verified_user" @click="submitToken">
          验证并保存
        </MdButton>
      </template>
    </MdDialog>

    <!-- MD3 Snackbar Notifications -->
    <div class="pointer-events-none fixed bottom-24 right-4 z-50 flex flex-col gap-2 max-w-sm md:bottom-6 md:right-6">
      <TransitionGroup name="md-snackbar">
        <div
          v-for="t in store.toasts"
          :key="t.id"
          class="pointer-events-auto flex items-center gap-2.5 rounded-2xl px-4 py-3 text-xs font-medium shadow-xl"
          style="
            background-color: var(--md-sys-color-inverse-surface);
            color: var(--md-sys-color-inverse-on-surface);
          "
        >
          <MdIcon
            :name="toastIcon(t.kind)"
            :size="18"
            filled
            :style="{ color: toastIconColor(t.kind) }"
          />
          <span class="leading-snug">{{ t.text }}</span>
        </div>
      </TransitionGroup>
    </div>
  </div>
</template>

<style scoped>
.md-nav-rail {
  transition: width var(--md-sys-motion-spring-default-spatial-duration) var(--md-sys-motion-spring-default-spatial);
}

.md-rail-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  color: var(--md-sys-color-on-surface-variant);
}

.md-rail-item.is-active {
  color: var(--md-sys-color-on-secondary-container);
}

.md-rail-pill {
  position: relative;
  display: flex;
  align-items: center;
  border-radius: var(--md-sys-shape-corner-full);
  transition:
    background-color var(--md-sys-motion-spring-default-effects-duration) var(--md-sys-motion-spring-default-effects),
    color var(--md-sys-motion-spring-default-effects-duration) var(--md-sys-motion-spring-default-effects),
    border-radius var(--md-sys-motion-spring-fast-spatial-duration) var(--md-sys-motion-spring-fast-spatial),
    transform var(--md-sys-motion-spring-fast-spatial-duration) var(--md-sys-motion-spring-fast-spatial);
}

.md-rail-item.is-collapsed .md-rail-pill {
  width: 56px;
  height: 32px;
  justify-content: center;
}

.md-rail-item.is-expanded .md-rail-pill {
  width: 100%;
  height: 46px;
  padding: 0 16px;
  gap: 12px;
  justify-content: flex-start;
}

.md-rail-item.is-active .md-rail-pill {
  background-color: var(--md-sys-color-secondary-container);
  color: var(--md-sys-color-on-secondary-container);
}

.md-rail-item:active .md-rail-pill {
  border-radius: 14px;
  transform: scale(0.97);
}

.md-bottom-pill {
  color: var(--md-sys-color-on-surface-variant);
  transition:
    background-color var(--md-sys-motion-spring-default-effects-duration) var(--md-sys-motion-spring-default-effects),
    color var(--md-sys-motion-spring-default-effects-duration) var(--md-sys-motion-spring-default-effects),
    transform var(--md-sys-motion-spring-fast-spatial-duration) var(--md-sys-motion-spring-fast-spatial);
}

.md-bottom-pill.is-active {
  background-color: var(--md-sys-color-secondary-container);
  color: var(--md-sys-color-on-secondary-container);
}
</style>
