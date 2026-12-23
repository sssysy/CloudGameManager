# MD3 Expressive Refactor Verification & Audit Checklist

Run every verification step before concluding any UI refactoring pass in `web/`.

## 1. Type-Check & Production Build

Run from `web/`:
```powershell
cd D:\EPL\CloudGameManager\web
npm run type-check
npm run build
```

Expected results:
- `vue-tsc --noEmit` exits with code `0` and zero TypeScript errors.
- `vite build` succeeds and emits hashed JS, CSS, and locally bundled font/icon assets (`.woff2`) into `cloudgame_manager/static/`.

## 2. Offline & Hardcoded-Style Audits

Verify zero external CDN links and zero leftover dark-only hardcoded classes:

```powershell
# 1. Confirm no external CDN URLs in web/index.html or web/src/
Select-String -Path "web\index.html","web\src\**\*" -Pattern "fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr|unpkg\.com"

# 2. Confirm no leftover hardcoded dark/sky legacy utility classes outside terminal
Select-String -Path "web\src\**\*.vue","web\src\style.css" -Pattern "bg-black/20|bg-black/25|bg-\[#060911\]|bg-\[#05080f\]|divide-white/5|hover:bg-white/|text-sky-|bg-sky-|border-sky-|text-slate-950|accent-sky-"
```

Expected results:
- Check #1 returns **0 matches** (100% offline-ready for Docker/LAN deployments).
- Check #2 returns **0 matches** across all views and components (the terminal canvas uses `--md-sys-color-terminal-*` CSS tokens instead of raw hex utilities).

## 3. Functional Preservation Audit

Confirm none of the following contracts were altered:
- All API calls still route through `apiRequest()` and `withTokenQuery()` in `web/src/api/client.ts`.
- All SSE streams (`QueueView`, `LogTerminal`) still open and clean up `EventSource` in `onBeforeUnmount`.
- Polling in `App.vue` (6s overview refresh) and `JobDrawer.vue` (1.5s job poll + restart reconnect watcher) remain intact.
- Native `<input type="checkbox">` elements are replaced by `MdSwitch` while preserving exact `v-model` boolean bindings.

## 4. Visual & Interactive Verification Matrix

When a dev or preview server is running, inspect:
- [ ] **Default Neutral Grey (Dark & Light)**: Surfaces form a clear 5-tier tonal hierarchy with readable contrast and zero muddy borders.
- [ ] **Harmonious Presets + Custom Seed Color**: Switching `中性灰`, `雾蓝灰`, `鼠尾草灰`, `暖岩灰`, and picking a custom color in `GatewaySettingsView` updates all views immediately and persists across page reloads.
- [ ] **Shape Morphing & Spring Motion**: Buttons smoothly morph corner radius on press; switches animate thumb size & check icon; dialogs and `JobDrawer` enter smoothly.
- [ ] **Material Symbols Rounded**: All icons render crisply offline; active Navigation Rail/Bar icons morph smoothly from outlined (`FILL 0`) to filled (`FILL 1`).
- [ ] **Responsive Breakpoints**:
  - Desktop (`>= 1280px`): Expandable/collapsible Navigation Rail + multi-column Bento grids.
  - Tablet (`768px–1024px`): Collapsed Navigation Rail + 2-column grids.
  - Mobile (`390px`): Fixed MD3 Bottom Navigation Bar, no horizontal overflow, content padded above bottom bar, Snackbars positioned above bottom bar.
- [ ] **Terminal Readability**: `LogTerminal` and Proxy Probe output stay legible on the soft charcoal terminal canvas in both Dark and Light modes.
