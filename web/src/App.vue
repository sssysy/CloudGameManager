<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch, type Component } from 'vue'
import {
  applyTheme,
  initWallpaper,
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
  component: Component
}

const navItems: NavItem[] = [
  { id: 'dashboard', label: '总览仪表盘', shortLabel: '总览', icon: 'dashboard', component: DashboardView },
  { id: 'catalog', label: '游戏商店', shortLabel: '商店', icon: 'storefront', component: CatalogView },
  { id: 'queue', label: '任务队列', shortLabel: '队列', icon: 'playlist_play', component: QueueView },
  { id: 'browser', label: '运行通道', shortLabel: '通道', icon: 'hub', component: BrowserView },
  { id: 'logs', label: '日志中心', shortLabel: '日志', icon: 'terminal', component: LogsView },
  { id: 'settings', label: '设置', shortLabel: '设置', icon: 'tune', component: GatewaySettingsView },
]

let pollTimer: number | null = null
let resizeObserver: ResizeObserver | null = null

const pageTransitionName = ref<'md-page-forward' | 'md-page-backward'>('md-page-forward')
const collapseProgress = ref(0)
let scrollRaf: number | null = null

const COLLAPSE_SCROLL_RANGE = 64
const COLLAPSE_OFFSET_Y = 26

const headerBackdropStyle = computed(() => {
  const raw = collapseProgress.value
  // Map [0.08 .. 1] -> [0 .. 1] with smoothstep so backdrop breathes in & dissolves out with zero snap
  const t = Math.max(0, Math.min(1, (raw - 0.08) / 0.92))
  const ease = t * t * (3 - 2 * t)
  if (ease <= 0.001) {
    return {
      backgroundColor: 'transparent',
      backdropFilter: 'none',
      WebkitBackdropFilter: 'none',
    }
  }
  const blur = (ease * 24).toFixed(2)
  const saturate = Math.round(100 + ease * 75)
  const alpha = (ease * 48).toFixed(1)
  return {
    backgroundColor: `color-mix(in srgb, var(--md-sys-color-acrylic-base) ${alpha}%, transparent)`,
    backdropFilter: `blur(${blur}px) saturate(${saturate}%)`,
    WebkitBackdropFilter: `blur(${blur}px) saturate(${saturate}%)`,
  }
})

const headerTitleStyle = computed(() => {
  const p = collapseProgress.value
  const y = (1 - p) * COLLAPSE_OFFSET_Y
  const scale = 1 - p * 0.32
  return {
    transform: `translate3d(0, ${y}px, 0) scale(${scale})`,
    transformOrigin: 'left center',
  }
})

const headerActionsStyle = computed(() => {
  const p = collapseProgress.value
  const y = (1 - p) * COLLAPSE_OFFSET_Y
  return {
    transform: `translate3d(0, ${y}px, 0)`,
  }
})

function updateScrollCollapse() {
  scrollRaf = null
  const y = window.scrollY || document.documentElement.scrollTop || 0
  collapseProgress.value = Math.max(0, Math.min(1, y / COLLAPSE_SCROLL_RANGE))
}

function onWindowScroll() {
  if (scrollRaf !== null) return
  scrollRaf = requestAnimationFrame(updateScrollCollapse)
}

const railNavRef = ref<HTMLElement | null>(null)
const mobileNavRef = ref<HTMLElement | null>(null)
const railPillEls = new Map<NavTab, HTMLElement>()
const mobilePillEls = new Map<NavTab, HTMLElement>()

const railIndicator = reactive({
  x: 0,
  y: 0,
  width: 0,
  height: 0,
  visible: false,
  animated: false,
})

const mobileIndicator = reactive({
  x: 0,
  y: 0,
  width: 0,
  height: 0,
  visible: false,
  animated: false,
})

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

function setRailPillRef(id: NavTab, el: unknown) {
  if (el instanceof HTMLElement) {
    railPillEls.set(id, el)
  } else {
    railPillEls.delete(id)
  }
}

function setMobilePillRef(id: NavTab, el: unknown) {
  if (el instanceof HTMLElement) {
    mobilePillEls.set(id, el)
  } else {
    mobilePillEls.delete(id)
  }
}

function measureIndicators(enableAnimation = true) {
  const activeId = store.activeTab

  if (railNavRef.value) {
    const pill = railPillEls.get(activeId)
    if (pill) {
      const navRect = railNavRef.value.getBoundingClientRect()
      const pillRect = pill.getBoundingClientRect()
      if (pillRect.width > 0 && pillRect.height > 0) {
        railIndicator.x = pillRect.left - navRect.left
        railIndicator.y = pillRect.top - navRect.top
        railIndicator.width = pillRect.width
        railIndicator.height = pillRect.height
        railIndicator.visible = true
        if (enableAnimation && !railIndicator.animated) {
          requestAnimationFrame(() => {
            railIndicator.animated = true
          })
        }
      }
    }
  }

  if (mobileNavRef.value) {
    const pill = mobilePillEls.get(activeId)
    if (pill) {
      const navRect = mobileNavRef.value.getBoundingClientRect()
      const pillRect = pill.getBoundingClientRect()
      if (pillRect.width > 0 && pillRect.height > 0) {
        mobileIndicator.x = pillRect.left - navRect.left
        mobileIndicator.y = pillRect.top - navRect.top
        mobileIndicator.width = pillRect.width
        mobileIndicator.height = pillRect.height
        mobileIndicator.visible = true
        if (enableAnimation && !mobileIndicator.animated) {
          requestAnimationFrame(() => {
            mobileIndicator.animated = true
          })
        }
      }
    }
  }
}

watch(
  () => store.activeTab,
  (nextTab, prevTab) => {
    const prevIdx = navItems.findIndex((i) => i.id === prevTab)
    const nextIdx = navItems.findIndex((i) => i.id === nextTab)
    if (prevIdx !== -1 && nextIdx !== -1) {
      pageTransitionName.value = nextIdx >= prevIdx ? 'md-page-forward' : 'md-page-backward'
    }
    window.scrollTo({ top: 0, behavior: 'auto' })
    updateScrollCollapse()
    nextTick(() => measureIndicators(true))
  },
)

watch(
  () => store.navExpanded,
  () => {
    nextTick(() => measureIndicators(true))
    window.setTimeout(() => measureIndicators(true), 260)
  },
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

function onWindowResize() {
  measureIndicators(true)
}

onMounted(() => {
  syncActiveTheme()
  initWallpaper()
  refreshAll()
  nextTick(() => {
    measureIndicators(true)
  })

  resizeObserver = new ResizeObserver(() => measureIndicators(true))
  if (railNavRef.value) resizeObserver.observe(railNavRef.value)
  if (mobileNavRef.value) resizeObserver.observe(mobileNavRef.value)
  window.addEventListener('resize', onWindowResize)
  window.addEventListener('scroll', onWindowScroll, { passive: true })
  updateScrollCollapse()

  pollTimer = window.setInterval(() => {
    if (store.authenticated) refreshOverview(true)
  }, 6000)
})

onBeforeUnmount(() => {
  if (pollTimer !== null) clearInterval(pollTimer)
  if (scrollRaf !== null) cancelAnimationFrame(scrollRaf)
  if (resizeObserver) resizeObserver.disconnect()
  window.removeEventListener('resize', onWindowResize)
  window.removeEventListener('scroll', onWindowScroll)
})
</script>

<template>
  <div class="relative min-h-screen">
    <!-- Fixed Custom Wallpaper Layer -->
    <div
      class="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      style="background-color: var(--md-sys-color-surface)"
      aria-hidden="true"
    >
      <img
        v-if="store.wallpaperUrl"
        :src="store.wallpaperUrl"
        alt=""
        class="h-full w-full object-cover transition-[opacity,filter] duration-200"
        :style="{
          filter: `blur(${store.wallpaperBlur}px)`,
          transform: 'scale(1.06)',
          opacity: store.wallpaperOpacity / 100,
        }"
      />
    </div>

    <div class="relative z-10 flex min-h-screen">
      <!-- Desktop Collapsible MD3 Acrylic Navigation Rail -->
      <aside
        class="md-nav-rail md-acrylic-rail hidden md:flex sticky top-0 h-screen shrink-0 flex-col py-4 px-3 select-none"
        :class="store.navExpanded ? 'w-[268px]' : 'w-[84px]'"
        @transitionend="measureIndicators(true)"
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

        <!-- Rail Destinations with Sliding Spring Pill Indicator -->
        <nav ref="railNavRef" class="relative mt-2 flex-1 flex flex-col gap-1.5" aria-label="主导航">
          <div
            v-if="railIndicator.visible"
            aria-hidden="true"
            class="md-sliding-indicator pointer-events-none absolute top-0 left-0 z-0 rounded-full"
            :class="{ 'is-animated': railIndicator.animated }"
            :style="{
              transform: `translate3d(${railIndicator.x}px, ${railIndicator.y}px, 0)`,
              width: `${railIndicator.width}px`,
              height: `${railIndicator.height}px`,
            }"
          />

          <button
            v-for="item in navItems"
            :key="item.id"
            type="button"
            class="md-rail-item relative z-10 cursor-pointer"
            :class="[
              store.activeTab === item.id ? 'is-active' : '',
              store.navExpanded ? 'is-expanded' : 'is-collapsed',
            ]"
            :title="!store.navExpanded ? item.label : undefined"
            @click="store.activeTab = item.id"
          >
            <span
              :ref="(el) => setRailPillRef(item.id, el)"
              class="md-rail-pill md-state-layer"
            >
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
        <!-- MD3 Collapsing Large Top App Bar -->
        <header class="pointer-events-none sticky top-0 z-30 h-16">
          <!-- Frosted Acrylic Backdrop (continuously interpolates blur & alpha from 0 so enter/exit never snaps) -->
          <div
            aria-hidden="true"
            class="absolute inset-0"
            :style="headerBackdropStyle"
          />

          <div class="relative mx-auto flex h-full w-full max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <div
              class="pointer-events-auto flex items-center gap-2.5 min-w-0 will-change-transform"
              :style="headerTitleStyle"
            >
              <div
                class="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl md:hidden"
                style="
                  background-color: var(--md-sys-color-primary);
                  color: var(--md-sys-color-on-primary);
                "
              >
                <MdIcon name="cloud" :size="18" filled />
              </div>
              <div class="flex items-center gap-2.5 min-w-0">
                <h1
                  class="truncate text-[26px] sm:text-[30px] font-bold tracking-[-0.03em] leading-none"
                  style="color: var(--md-sys-color-on-surface)"
                >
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

            <div
              class="pointer-events-auto flex items-center gap-2 shrink-0 will-change-transform"
              :style="headerActionsStyle"
            >
              <MdButton
                v-if="store.updateStatus?.update_available"
                variant="warn-tonal"
                size="sm"
                icon="upgrade"
                title="发现新版本，前往设置更新"
                :style="collapseProgress < 0.5 ? { boxShadow: 'var(--md-sys-acrylic-shadow)' } : undefined"
                @click="store.activeTab = 'settings'"
              >
                <span class="hidden sm:inline">发现新版本</span>
              </MdButton>

              <MdButton
                variant="tonal"
                size="sm"
                :icon="store.theme === 'dark' ? 'light_mode' : 'dark_mode'"
                icon-only
                :title="store.theme === 'dark' ? '切换浅色主题' : '切换深色主题'"
                :aria-label="store.theme === 'dark' ? '切换浅色主题' : '切换深色主题'"
                :style="collapseProgress < 0.5 ? { boxShadow: 'var(--md-sys-acrylic-shadow)' } : undefined"
                @click="toggleTheme"
              />
            </div>
          </div>
        </header>

        <!-- Main Workspace with Directional M3E Enter/Leave Transitions -->
        <main class="mx-auto w-full max-w-7xl flex-1 px-4 pt-10 pb-24 sm:px-6 lg:px-8 md:pb-8">
          <Transition :name="pageTransitionName" mode="out-in" :duration="{ enter: 540, leave: 140 }">
            <component :is="activeNav.component" :key="store.activeTab" />
          </Transition>
        </main>
      </div>

      <!-- Mobile MD3 Acrylic Bottom Navigation Bar with Sliding Pill -->
      <nav
        ref="mobileNavRef"
        class="md-acrylic-bar fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 px-1 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] md:hidden"
        aria-label="移动端主导航"
      >
        <div
          v-if="mobileIndicator.visible"
          aria-hidden="true"
          class="md-sliding-indicator pointer-events-none absolute top-0 left-0 z-0 rounded-full"
          :class="{ 'is-animated': mobileIndicator.animated }"
          :style="{
            transform: `translate3d(${mobileIndicator.x}px, ${mobileIndicator.y}px, 0)`,
            width: `${mobileIndicator.width}px`,
            height: `${mobileIndicator.height}px`,
          }"
        />

        <button
          v-for="item in navItems"
          :key="item.id"
          type="button"
          class="relative z-10 flex flex-col items-center justify-center gap-1 py-0.5 cursor-pointer"
          @click="store.activeTab = item.id"
        >
          <span
            :ref="(el) => setMobilePillRef(item.id, el)"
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
  </div>
</template>

<style scoped>
.md-nav-rail {
  transition: width var(--md-sys-motion-spring-default-spatial-duration) var(--md-sys-motion-spring-default-spatial);
}

.md-sliding-indicator {
  background-color: var(--md-sys-color-secondary-container);
  will-change: transform, width, height;
}

.md-sliding-indicator.is-animated {
  transition:
    transform var(--md-sys-motion-spring-expressive-spatial-duration) var(--md-sys-motion-spring-expressive-spatial),
    width var(--md-sys-motion-spring-default-spatial-duration) var(--md-sys-motion-spring-default-spatial),
    height var(--md-sys-motion-spring-default-spatial-duration) var(--md-sys-motion-spring-default-spatial),
    background-color var(--md-sys-motion-spring-default-effects-duration) var(--md-sys-motion-spring-default-effects);
}

.md-rail-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  color: var(--md-sys-color-on-surface-variant);
  transition: color var(--md-sys-motion-spring-default-effects-duration) var(--md-sys-motion-spring-default-effects);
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

.md-rail-item:active .md-rail-pill {
  transform: scale(0.97);
}

.md-bottom-pill {
  color: var(--md-sys-color-on-surface-variant);
  transition:
    color var(--md-sys-motion-spring-default-effects-duration) var(--md-sys-motion-spring-default-effects),
    transform var(--md-sys-motion-spring-fast-spatial-duration) var(--md-sys-motion-spring-fast-spatial);
}

.md-bottom-pill.is-active {
  color: var(--md-sys-color-on-secondary-container);
}
</style>
