---
name: md3-expressive-ui
description: >-
  Material Design 3 Expressive (MD3 Expressive) frontend architecture and refactoring guide
  for CloudGameManager (Vue 3 + TypeScript + Tailwind CSS v4). Use when refactoring, styling,
  or adding views and components under web/ to ensure harmonious neutral-first dynamic theming,
  balanced expressive shapes and spring motion physics, adaptive Navigation Rail/Bar layout,
  offline-bundled Material Symbols Rounded icons, and first-class Light/Dark mode parity.
---

# CloudGameManager · MD3 Expressive UI Skill

This skill defines the design system, token architecture, component primitives, and implementation workflow for building and refactoring the `CloudGameManager` WebUI (`web/`) in authentic **Material Design 3 Expressive** style.

## Core Design Pillars

1. **Harmonious Neutral-First Dynamic Color**
   - Default palette is **Neutral Monochrome (高级中性灰)** — calm, layered grayscale tonal surfaces (`surfaceContainerLowest` → `surfaceContainerHighest`) with crisp high-contrast ink and gentle semantic status containers (`ok`, `warn`, `info`, `err`).
   - Built-in low-chroma harmonious presets: **中性灰 (Neutral)**, **雾蓝灰 (Mist Slate)**, **鼠尾草灰 (Sage Grey)**, and **暖岩灰 (Warm Stone)** — plus a **custom Seed Color picker** inside `GatewaySettingsView` so users can customize the accent hue at runtime.
   - Equal first-class polish for **Dark** (default) and **Light** modes. Only the log/code terminal canvas retains a dedicated soft charcoal surface across both modes for readability.
2. **Balanced MD3 Expressive (均衡表现力)**
   - **Tonal Hierarchy Over Borders**: Separate layers using MD3's 5-tier `surfaceContainer*` tokens rather than heavy `1px` borders or neon glows.
   - **Shape & Shape Morphing**: Generous container radii (`20px–28px`), full-pill primary actions and active indicators (`9999px`), subtle press/selected **shape morphing** (pill `9999px` → squircle `12px` on press/toggle), and **Expressive Grouped Containers** (large outer corners `20px`, tight inner corners `6px` with `2px` gaps).
   - **Physics-Based Spring Motion**: Use MD3 Expressive spatial and effects spring timing tokens (`linear()` with cubic-bezier fallback) and respect `prefers-reduced-motion`.
3. **Adaptive Navigation & Comfortable Density**
   - **Desktop (`>= md`)**: Collapsible/expandable **MD3 Navigation Rail** with pill active indicator and variable icon fill morph (`FILL: 0 → 1`).
   - **Mobile (`< md`)**: **MD3 Bottom Navigation Bar** with pill active indicator and safe-area padding.
   - Comfortable breathing room, clear visual grouping, and `tabular-nums` alignment for all live metrics.
4. **100% Offline-First Bundled Typography & Icons**
   - Target deployments include Docker, LAN, and restricted networks. **Never** load fonts or icons from external CDNs (no Google Fonts `<link>`).
   - Bundle **Material Symbols Rounded** (`material-symbols`) and variable typography (`@fontsource-variable/*`) directly via npm/Vite into `cloudgame_manager/static`, with graceful CJK system fallbacks.
5. **Concise User-First Copy**
   - Avoid developer-jargon filler paragraphs and verbose technical subtitles. Every heading, badge, and label should be scannable and directly useful to end users.
6. **Strict Behavioral Preservation**
   - Refactor presentation and UX only. Preserve every REST endpoint, SSE stream, `withTokenQuery` usage, request payload schema, polling interval, and business rule in `web/src/api/` and `web/src/stores/manager.ts`.

## Reference Manuals (Read Before Editing)

Load the detailed specification files as needed during implementation:

- **Color Engine, Tokens, Motion, Shapes & Fonts**: [references/tokens-and-theming.md](./references/tokens-and-theming.md)
- **MD3 Primitives & View-by-View Blueprint**: [references/components-and-views.md](./references/components-and-views.md)
- **Verification & Audit Checklist**: [references/verification-checklist.md](./references/verification-checklist.md)

## Execution Workflow

Follow these phases in order when executing a full refactor or adding major UI surfaces:

### Phase 1 — Offline Dependencies & Theme Engine
1. Read [references/tokens-and-theming.md](./references/tokens-and-theming.md).
2. Install local npm dependencies in `web/`:
   - `@material/material-color-utilities` (official MD3 HCT dynamic tonal palette generator)
   - `material-symbols` (locally bundled Material Symbols Rounded variable icon font)
   - `@fontsource-variable/roboto-flex` (or `@fontsource-variable/plus-jakarta-sans`) and `@fontsource-variable/jetbrains-mono`
3. Create `web/src/theme/md3Theme.ts` implementing:
   - `neutral` (default monochrome), `slate`, `sage`, `stone`, and `custom` seed schemes;
   - Runtime CSS variable injection (`--md-sys-color-*`) for both `dark` and `light`;
   - `localStorage` persistence (`cgm_theme`, `cgm_theme_preset`, `cgm_theme_seed`).
4. Extend `web/src/stores/manager.ts` with reactive theme preset/seed state while keeping `store.theme` and `applyTheme()` backward-compatible.
5. Rewrite `web/src/style.css` and `web/src/main.ts` to import bundled fonts/icons and define all MD3 Expressive CSS tokens (color, surface tiers, spring motion, shape scale, emphasized typography, state layers, terminal surface).

### Phase 2 — Reusable MD3 Expressive Primitives
1. Read [references/components-and-views.md](./references/components-and-views.md).
2. Create composable MD3 primitives under `web/src/components/md3/`:
   - `MdIcon.vue` — Material Symbols Rounded with animated `FILL` / `wght` axes
   - `MdButton.vue` — `filled`, `tonal`, `outlined`, `text`, `danger`, `success` variants with shape morphing & state layer
   - `MdSwitch.vue` — MD3 expressive toggle switch with inner icon morph (replaces all native checkboxes)
   - `MdSelect.vue` — Custom MD3 Expressive dropdown menu teleported to `body` with spring popover & active check icon (replaces all native `<select>` controls)
   - `MdSegmentedGroup.vue` — Connected button group with active corner morphing
   - `MdDialog.vue` — `28px` rounded modal with scrim, spring transition, and ESC/backdrop dismiss
   - `MdProgressBar.vue` — MD3 Expressive linear/wavy progress bar
3. Upgrade existing shared components:
   - `web/src/components/StatusBadge.vue`
   - `web/src/components/LogTerminal.vue`
   - `web/src/components/JobDrawer.vue`

### Phase 3 — Shell & Views Refactor
1. Refactor `web/src/App.vue` into the MD3 Adaptive Navigation Rail (desktop) + Bottom Navigation Bar (mobile) + clean Top App Bar + MD3 Snackbar notifications + MD3 Auth Dialog.
2. Refactor all 6 views following the view blueprints in [references/components-and-views.md](./references/components-and-views.md):
   - `web/src/views/DashboardView.vue`
   - `web/src/views/CatalogView.vue`
   - `web/src/views/QueueView.vue`
   - `web/src/views/BrowserView.vue`
   - `web/src/views/LogsView.vue`
   - `web/src/views/GatewaySettingsView.vue` (including the new **外观与主题色** customization section)

### Phase 4 — Verification & Quality Gate
1. Follow every check in [references/verification-checklist.md](./references/verification-checklist.md):
   - Run `npm run type-check` and `npm run build` in `web/` (verifying clean output to `cloudgame_manager/static`).
   - Run the hardcoded-color and external-CDN grep audit.
   - Verify Light mode, Dark mode, all 4 presets + custom seed color, collapsed/expanded Navigation Rail, and mobile Bottom Navigation Bar.
