# MD3 Expressive Component Primitives & View Blueprints

## 1. Reusable MD3 Primitives (`web/src/components/md3/`)

Keep primitives lean, strongly typed with Vue 3 `<script setup lang="ts">`, and zero external UI-library bloat.

### `MdIcon.vue`
- Props: `name: string`, `filled?: boolean`, `weight?: number`, `size?: number` (default `20`), `spin?: boolean`.
- Renders `<span class="material-symbols-rounded md-symbol" aria-hidden="true">{{ name }}</span>` with inline CSS variables `--icon-fill`, `--icon-wght`, `--icon-opsz`, and `font-size`.

### `MdButton.vue`
- Props: `variant?: 'filled' | 'tonal' | 'outlined' | 'text' | 'success' | 'danger' | 'danger-tonal' | 'warn-tonal'`, `size?: 'sm' | 'md' | 'lg'`, `icon?: string`, `iconFilled?: boolean`, `loading?: boolean`, `disabled?: boolean`, `type?: 'button' | 'submit'`.
- Visual behavior:
  - Full-pill default (`rounded-full`), morphs to `rounded-[12px]` on `:active` via spatial spring.
  - Uses MD3 State Layer (`::before` overlay with `currentColor` at `8%` hover, `12%` focus/active) instead of harsh border glow.
  - `filled` uses `--md-sys-color-primary` + `--md-sys-color-on-primary`.
  - `tonal` uses `--md-sys-color-secondary-container` + `--md-sys-color-on-secondary-container`.
  - `outlined` uses transparent background + `1px solid var(--md-sys-color-outline)`.

### `MdSwitch.vue`
- Replaces **all** native `<input type="checkbox">` elements across `CatalogView` and `GatewaySettingsView`.
- Props: `modelValue: boolean`, `label?: string`, `description?: string`, `disabled?: boolean`.
- Authentic MD3 Expressive anatomy:
  - Track: `52px × 32px`, `rounded-full`; unchecked uses `surfaceContainerHighest` + `2px` `outline` border; checked uses `primary`.
  - Thumb: morphs from `16px` (`outline` fill, subtle `close` or blank) to `24px` (`onPrimary` fill with `check` Material Symbol inside), expanding slightly (`28px`) during `:active` press with spatial spring physics.

### `MdSegmentedGroup.vue`
- Connected MD3 Expressive Button Group for mutually exclusive selections (e.g., Git vs Local install mode, Task Pool vs Login Pool screenshot selector, Log channel selector).
- Uses `gap-[3px]` connected pill geometry: outer segments have `9999px` outer corners and `6px` inner corners; the selected item fills with `secondaryContainer` / `primaryContainer`, shows a leading `check` icon or filled symbol, and morphs smoothly to rounded pill/squircle.

### `MdDialog.vue`
- Props: `open: boolean`, `title: string`, `icon?: string`, `maxWidthClass?: string`, `danger?: boolean`, `closeable?: boolean`.
- Renders via `<Teleport to="body">` with `<Transition>` spring scale (`0.94 → 1`) + scrim fade, `rounded-[28px]`, `surfaceContainerHigh` background, generous `24px` padding, clear header + body slot + right-aligned action footer slot. Closes on `Escape` key or scrim click when `closeable` is true.

### `MdProgressBar.vue`
- Props: `value: number` (0–100), `tone?: 'primary' | 'ok' | 'err' | 'warn'`, `indeterminate?: boolean`, `wavy?: boolean`.
- Authentic MD3 Expressive linear progress bar: rounded `8px` pill track (`surfaceContainerHighest`) with small stop-indicator dot at trailing end, active rounded bar with smooth spring width transition, and optional subtle animated SVG sine-wave stroke when `wavy && active` (used in `JobDrawer` during live install/update jobs).

### Upgraded Shared Components
- **`StatusBadge.vue`**: Tonal MD3 pill (`rounded-full`, borderless or ultra-subtle tonal container) using the harmonized status tokens (`ok`, `warn`, `err`, `info`, `muted`), optional expressive pulsing dot, and optional leading `MdIcon`.
- **`LogTerminal.vue`**:
  - Filter toolbar uses MD3 filled rounded search input (`rounded-full` pill search bar), MD3 level filter chips/select, and tonal pause/clear icon-text buttons + live SSE connection pill.
  - Log stream container uses `rounded-[20px]` soft charcoal canvas (`--md-sys-color-terminal-bg`) with custom slim scrollbar and crisp `JetBrains Mono Variable` typography.
- **`JobDrawer.vue`**:
  - Right-aligned MD3 Side Sheet (`rounded-l-[28px]`, `surfaceContainerLow` background, spring slide-in transition from right).
  - Features header with status badge, `MdProgressBar` with `wavy` mode while running, tonal reconnect/error callout banners, and embedded `LogTerminal`.

---

## 2. App Shell & Adaptive Navigation (`web/src/App.vue`)

### Desktop Layout (`>= md`)
- **Collapsible MD3 Navigation Rail**:
  - Collapsed width `84px` / Expanded width `248px` (user preference persisted in `localStorage` key `cgm_nav_expanded`, default expanded on `>= lg` or toggleable via menu button at top of rail).
  - Surface: `--md-sys-color-surface-container-low` (no harsh right border; subtle tonal separation from `--md-sys-color-surface` canvas).
  - Top: Brand icon container (`rounded-[16px]` tonal primaryContainer badge with `cloud` / `sports_esports` symbol) + expand/collapse toggle.
  - Nav Items:
    - Collapsed: centered `56px × 32px` pill indicator (`secondaryContainer`) around icon + `11px` label below.
    - Expanded: full-width `rounded-full` pill (`h-12 px-4`), icon morphs `FILL: 0 → 1` and `wght: 400 → 600` when active, queue badge rendered as MD3 tonal counter pill on the right.
  - Bottom footer: compact version & runtime (`Docker` / `Host`) tonal pill.
- **Top App Bar**:
  - Sticky, borderless translucent/tonal surface (`surface` / `surfaceContainerLow` on scroll), height `64px`.
  - Left: Emphasized page title (`md-headline-sm`) on desktop; brand + title on mobile.
  - Right action cluster:
    - Update-available tonal pill (`warn-tonal`, clickable to jump to Settings)
    - Refresh tonal icon/label button (rotates while `store.loading`)
    - Token auth button (`key` icon)
    - Light / Dark theme toggle button (`light_mode` / `dark_mode` icon with subtle spin/morph)

### Mobile Layout (`< md`)
- **MD3 Bottom Navigation Bar** (`fixed bottom-0 inset-x-0 z-40`, `surfaceContainer`, `pb-[env(safe-area-inset-bottom)]`):
  - Displays all 6 destinations cleanly (icon in `56px × 32px` active pill indicator + concise label `总览` / `商店` / `队列` / `浏览器` / `日志` / `设置`, queue count badge dot).
  - `<main>` includes bottom padding (`pb-24 md:pb-8`) so content never hides behind the bottom bar.

### Snackbar Notifications (`store.toasts`)
- Positioned above mobile bottom bar (`bottom-24 md:bottom-6 right-4 md:right-6`).
- Uses MD3 Snackbar anatomy (`rounded-[16px]`, `inverseSurface` / harmonized tonal accent leading icon, spring enter/leave via `<TransitionGroup>`).

---

## 3. View-by-View Refactoring Blueprint

### `DashboardView.vue` (总览仪表盘)
- **Top KPI Bento Grid** (`grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4`):
  - 4 expressive `rounded-[24px]` `surfaceContainerLow` cards with top-right `40px × 40px` tonal icon badge (`rounded-[14px]`), large `md-display-metric` tabular numbers, and mini resource progress bars for CPU & Memory.
  - Interactive cards (Browser, Games, Queue) have subtle lift + surface elevation shift (`surfaceContainerLow → surfaceContainer`) on hover.
- **Update Available Callout**: Tonal `warn` banner (`rounded-[20px]`) with clear action button.
- **Toolchain Detection Strip**: `surfaceContainerLow` `rounded-[20px]` bar displaying each tool (`Git`, `git-lfs`, `uv`, `Chromium`, `chromedriver`, `dotnet`) as compact MD3 Assist Chips with clear ready/missing icons + data directory path.
- **Installed Services Grid**: `rounded-[24px]` cards with nested `surfaceContainerLowest` `rounded-[16px]` 3-column metric strip (`PID`, `内存占用`, `转发前缀`), commit SHA pill, and pill action buttons (`启动`/`停止`, `重启`, `原生控制台`).

### `CatalogView.vue` (游戏商店)
- Section header with emphasized title & subtitle.
- **Game Cards** (`rounded-[24px]`, `surfaceContainerLow`):
  - Clear visual hierarchy: title + status/job/protocol badges, game subtitle pill, relaxed description, MD3 Assist Chip tags (`surfaceContainerHigh`, `rounded-full`), installed metadata well (`surfaceContainerLowest`, `rounded-[16px]`), and bottom action bar (Primary `安装` / `查看实时进度` or `启动`/`停止` + tonal `更新`/`重装`/`配置`/`原生控制台` + subtle text `卸载`).
- **3 Modals (`Install`, `Config`, `Uninstall`)**: Rebuilt with `MdDialog`, `MdSegmentedGroup` for Git/Local mode, MD3 filled/outlined inputs (`rounded-[14px]`), and `MdSwitch` replacing all checkboxes.

### `QueueView.vue` (任务队列)
- Header with emphasized title + action cluster (`清空全部等待` danger-tonal, `手动入队测试` filled pill with `+` icon).
- **Dual Queue Panels** (Task Pool & Login Pool) in `rounded-[24px]` `surfaceContainerLow` cards:
  - Active slot rendered in an elevated `surfaceContainer` `rounded-[18px]` card with clear 2×2 metadata grid and contextual controls (`强停任务`, `完成登录`, `中止`).
  - Waiting queue items rendered as **Expressive Grouped Cards** (`gap-[3px]`, outer `18px` / inner `6px` corners) with tonal `#position` badge and cancel icon button.
- **Execution History Card**: `rounded-[24px]` surface with clean responsive table (`outlineVariant` hairlines, no `divide-white/5`, `tabular-nums` timestamps, `StatusBadge`).
- **Enqueue Modal**: Rebuilt with `MdDialog`.

### `BrowserView.vue` (共享浏览器)
- Header with title + `停止全部浏览器` danger-tonal button.
- **Dual Pool Cards** (`Task Pool` & `Login Pool`): `rounded-[24px]` cards with structured key-value rows using `surfaceContainerLowest` inner wells and tonal Start/Restart/Stop/Force-Stop controls.
- **NativeStreamHub (`cgm-webrtc`) Card**: Consistent `rounded-[24px]` architecture with availability & running badges, 3-column spec grid, and active leases nested card.
- **Live CDP Screenshot Panel**:
  - Uses `MdSegmentedGroup` to switch between `任务池` and `登录池`.
  - Tonal `截取一帧` and toggleable `自动刷新画面` pill buttons.
  - `rounded-[18px]` soft-charcoal viewport frame with clean empty state illustration icon.
- **Persistent Profiles Table**: Clean MD3 data table inside `rounded-[24px]` card with refresh text button and danger-tonal clear action.

### `LogsView.vue` (日志中心)
- Channel switcher built as **MD3 Filter Chips** (`rounded-full` pills that morph to `rounded-[10px]` / tonal filled with leading `check` icon when selected) above `LogTerminal`.
- **Disk Log Files Card**: `rounded-[24px]` card with header icon badge, refresh tonal button, and clean MD3 file table with pill download actions.

### `GatewaySettingsView.vue` (网关与设置)
- **NEW — 外观与主题色设置（Appearance & Theme）Card** (`rounded-[24px]`, placed prominently in Settings):
  - **明暗模式**：`MdSegmentedGroup` switching Dark / Light.
  - **和谐主题色预设**：Interactive MD3 color swatch pills for **高级中性灰（默认）**, **雾蓝灰**, **鼠尾草灰**, **暖岩灰** — each swatch shows a mini 3-tone MD3 color preview circle (`primary` + `primaryContainer` + `surfaceContainerHigh`) and check mark when active.
  - **自定义主题色**：Native `<input type="color">` wrapped in a tactile MD3 swatch button + hex input (`#RRGGBB`) + `恢复默认灰` tonal reset button, applying changes live without reload.
- **Unified HTTP Gateway Card**: 3 Expressive Endpoint Cards (`surfaceContainer` `rounded-[16px]`) with copy button morphing `content_copy → check`, plus Proxy Probe tester with soft-charcoal JSON `<pre>`.
- **Version & Self-Update Card**: Status badges, pill action bar (`检查更新`, `立即更新并重启`, `回滚`, `重启服务`), 4-col version strip, tonal warning/error alerts, and commit summary list.
- **Global System Settings Form**: Organized into **Expressive Grouped Sections** (镜像与代理 / BrowserHub / NativeStreamHub / 自更新策略), using MD3 `MdSwitch` for every boolean flag (`browser_headless`, `browser_mute_audio`, `auto_wake_on_proxy`, `self_update_auto_check`, `self_update_auto_apply`) and a prominent filled `保存设置` button.
