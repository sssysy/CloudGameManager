# MD3 Expressive Tokens, Dynamic Color Engine & Typography

## 1. Dynamic Color Architecture (`web/src/theme/md3Theme.ts`)

Use `@material/material-color-utilities` to generate authentic, WCAG-compliant Material Design 3 tonal palettes completely offline in the browser.

### Theme State & Persistence
| Setting | `localStorage` Key | Default | Values |
| :--- | :--- | :--- | :--- |
| Color Mode | `cgm_theme` | `'dark'` | `'dark' \| 'light'` |
| Theme Preset | `cgm_theme_preset` | `'neutral'` | `'neutral' \| 'slate' \| 'sage' \| 'stone' \| 'custom'` |
| Custom Seed Hex | `cgm_theme_seed` | `'#607D8B'` | Any valid `#RRGGBB` string |

### Built-In Harmonious Presets
| Preset ID | Display Name | Generator Variant | Seed Hex | Character |
| :--- | :--- | :--- | :--- | :--- |
| `neutral` | 高级中性灰（默认） | `SchemeMonochrome` | `#757575` | Pure Google Monochrome; calm grayscale tonal hierarchy, zero visual noise |
| `slate` | 雾蓝灰 | `SchemeNeutral` / low-chroma `SchemeTonalSpot` | `#5B6F84` | Cool misty slate-blue, refined console feel |
| `sage` | 鼠尾草灰 | `SchemeNeutral` / low-chroma `SchemeTonalSpot` | `#586E65` | Organic muted sage, comfortable for long monitoring |
| `stone` | 暖岩灰 | `SchemeNeutral` / low-chroma `SchemeTonalSpot` | `#7A6E65` | Warm Pixel stone/oat undertone |
| `custom` | 自定义主题色 | `SchemeTonalSpot` | User-picked `#RRGGBB` | Full MD3 dynamic palette from any user seed color |

> **Design Note**: For `slate`, `sage`, and `stone`, prefer `SchemeNeutral` (or `SchemeTonalSpot` with gentle chroma) so surfaces stay calm and harmonious while `primary` / `primaryContainer` / `secondaryContainer` provide clear yet restrained visual accents. For `custom`, use `SchemeTonalSpot` so the user's chosen color feels genuinely expressive.

### Core MD3 System Color Tokens (`--md-sys-color-*`)

Inject all of the following tokens dynamically on `document.documentElement.style`:

- **Accent Roles**:
  - `--md-sys-color-primary`, `--md-sys-color-on-primary`
  - `--md-sys-color-primary-container`, `--md-sys-color-on-primary-container`
  - `--md-sys-color-secondary`, `--md-sys-color-on-secondary`
  - `--md-sys-color-secondary-container`, `--md-sys-color-on-secondary-container`
  - `--md-sys-color-tertiary`, `--md-sys-color-on-tertiary`
  - `--md-sys-color-tertiary-container`, `--md-sys-color-on-tertiary-container`
- **5-Tier Surface Hierarchy (Critical for MD3 Expressive)**:
  - `--md-sys-color-surface` (page canvas / navigation chrome)
  - `--md-sys-color-surface-dim`
  - `--md-sys-color-surface-container-lowest` (deep recessed wells / inner metric strips)
  - `--md-sys-color-surface-container-low` (primary cards & rail background)
  - `--md-sys-color-surface-container` (default interactive containers & inputs)
  - `--md-sys-color-surface-container-high` (dialogs, side sheets, elevated chips)
  - `--md-sys-color-surface-container-highest` (filled inputs, hover/active nested badges, progress tracks)
- **Ink & Structural Tokens**:
  - `--md-sys-color-on-surface` (primary text)
  - `--md-sys-color-on-surface-variant` (secondary/muted text & inactive icons)
  - `--md-sys-color-outline` (input borders, switch tracks, outlined buttons)
  - `--md-sys-color-outline-variant` (subtle hairlines & table row dividers)
  - `--md-sys-color-inverse-surface`, `--md-sys-color-inverse-on-surface`, `--md-sys-color-inverse-primary` (MD3 Snackbars)
  - `--md-sys-color-scrim` (modal backdrop base)
- **Error Roles**:
  - `--md-sys-color-error`, `--md-sys-color-on-error`
  - `--md-sys-color-error-container`, `--md-sys-color-on-error-container`

### Harmonious Semantic Status Tokens (Harmonized to MD3 Tonal Style)
Because `neutral` monochrome has grayscale primary/secondary roles, status indicators (`StatusBadge`, action buttons like Start/Stop, update banners) use dedicated harmonized tonal tokens that stay soft and accessible in both Light and Dark mode:

| Semantic Role | Dark Mode (`container` / `on-container` / `solid`) | Light Mode (`container` / `on-container` / `solid`) |
| :--- | :--- | :--- |
| **Success (`ok`)** | `#193529` / `#8FD8B5` / `#4CAF82` | `#DFF4E8` / `#134E34` / `#1E7E53` |
| **Warning (`warn`)** | `#3B2E14` / `#F2CA7E` / `#E0A943` | `#FBF0D9` / `#5E420A` / `#A8720C` |
| **Info (`info`)** | `#1B3144` / `#99C9F2` / `#5A9FD4` | `#E1EFFA` / `#154166` / `#2A6EA6` |
| **Danger (`err`)** | Uses `--md-sys-color-error-container` / `--md-sys-color-on-error-container` / `--md-sys-color-error` | Same MD3 error tokens |
| **Muted (`muted`)** | `--md-sys-color-surface-container-highest` / `--md-sys-color-on-surface-variant` | Same MD3 neutral container tokens |

### Dedicated Soft Charcoal Terminal Tokens
Used **only** for `LogTerminal.vue` log stream canvas and `GatewaySettingsView.vue` raw JSON proxy probe `<pre>` (fixed across Light & Dark modes for log readability, never harsh `#000000`):
- `--md-sys-color-terminal-bg: #16181c`
- `--md-sys-color-terminal-border: rgba(255, 255, 255, 0.08)`
- `--md-sys-color-terminal-text: #e2e5ea`
- `--md-sys-color-terminal-muted: #8b929e`
- `--md-sys-color-terminal-row-hover: rgba(255, 255, 255, 0.04)`
- Log level inks: `INFO` `#8abef0`, `WARNING` `#f0c674`, `ERROR`/`CRITICAL` `#f29b9b`, `DEBUG` `#9aa1ad`

---

## 2. MD3 Expressive Motion Physics

Balanced Expressive motion uses physics-inspired spring curves (`linear()` CSS easing with graceful fallback):

```css
:root {
  /* Spatial Springs (position, size, border-radius morphing, drawer/dialog entrance) */
  --md-sys-motion-spring-fast-spatial: linear(
    0, 0.356 8%, 0.752 19%, 0.968 31%, 1.028 43%, 1.014 58%, 1.001 78%, 1
  );
  --md-sys-motion-spring-fast-spatial-duration: 320ms;

  --md-sys-motion-spring-default-spatial: linear(
    0, 0.258 7%, 0.635 16%, 0.896 27%, 1.015 39%, 1.024 51%, 1.007 67%, 1
  );
  --md-sys-motion-spring-default-spatial-duration: 460ms;

  /* Effects Springs (color, opacity, state layers, icon FILL morph — no overshoot) */
  --md-sys-motion-spring-fast-effects: cubic-bezier(0.31, 0.94, 0.34, 1);
  --md-sys-motion-spring-fast-effects-duration: 160ms;

  --md-sys-motion-spring-default-effects: cubic-bezier(0.34, 0.88, 0.34, 1);
  --md-sys-motion-spring-default-effects-duration: 240ms;
}
```

Always include:
```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

---

## 3. MD3 Expressive Shape Scale & Morphing

| Token | Value | Usage |
| :--- | :--- | :--- |
| `--md-sys-shape-corner-xs` | `6px` | Inner corners of Expressive Grouped Cards, compact badges |
| `--md-sys-shape-corner-sm` | `10px` | Pressed squircle target for small buttons, inline code chips |
| `--md-sys-shape-corner-md` | `14px` | Input fields, pressed squircle target for standard buttons, metric wells |
| `--md-sys-shape-corner-lg` | `20px` | Standard cards, grouped card outer corners, segmented containers |
| `--md-sys-shape-corner-xl` | `24px` | Primary feature panels, side sheet leading edge (`JobDrawer`) |
| `--md-sys-shape-corner-2xl` | `28px` | Modal dialogs (`MdDialog`) |
| `--md-sys-shape-corner-full` | `9999px` | Pill buttons, nav active indicator, switches, status badges, filter chips |

### Balanced Shape Morphing Rules
1. **Button Press Morph**: Pill buttons (`border-radius: 9999px`) smoothly morph to `12px` (`--md-sys-shape-corner-md` / `sm`) on `:active` using `--md-sys-motion-spring-fast-spatial`.
2. **Selected Chip / Segment Morph**: Unselected connected segments use subtle inner corners (`6px`) and outer pill corners; the **active** segment morphs to full pill (`9999px`) or distinct squircle (`12px`) with `secondaryContainer` / `primaryContainer` fill.
3. **Expressive Grouped List/Settings Cards**: Adjacent cards in a logical group sit with a `3px` (`gap-[3px]`) gap instead of divider lines: first item has top corners `20px` & bottom `6px`; middle items have `6px`; last item has top `6px` & bottom `20px`.

---

## 4. Offline Typography & Variable Material Symbols

### Local Package Imports (`web/src/main.ts`)
- `@fontsource-variable/roboto-flex` (or `@fontsource-variable/plus-jakarta-sans`) — expressive Latin variable sans
- `@fontsource-variable/jetbrains-mono` — crisp variable monospace for PIDs, ports, SHAs, URLs, logs
- `material-symbols/rounded.css` — locally bundled Material Symbols Rounded variable icon font

### Font Stacks
```css
:root {
  --md-sys-typescale-brand-font: "Roboto Flex Variable", "PingFang SC", "Hiragino Sans GB", "Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif;
  --md-sys-typescale-plain-font: "Roboto Flex Variable", "PingFang SC", "Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif;
  --md-sys-typescale-mono-font: "JetBrains Mono Variable", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
}
```

### Emphasized Type Roles
- **Page Headline (`md-headline-sm`)**: `1.375rem` (22px), weight `650`, tracking `-0.02em`
- **KPI Metric Display (`md-display-metric`)**: `1.75rem` (28px), weight `650`, tracking `-0.03em`, `font-variant-numeric: tabular-nums`
- **Section / Card Title (`md-title-md`)**: `1rem` (16px), weight `600`, tracking `-0.01em`
- **Subsection Label (`md-title-sm`)**: `0.875rem` (14px), weight `600`
- **Body (`md-body-md` / `md-body-sm`)**: `0.875rem` (14px) / `0.8125rem` (13px), relaxed leading `1.55`
- **Label (`md-label-md` / `md-label-sm`)**: `0.75rem` (12px) / `0.6875rem` (11px), weight `550`, `tabular-nums` for counters

### Material Symbols Rounded Variable Axes
```css
.md-symbol {
  font-family: "Material Symbols Rounded";
  font-variation-settings: "FILL" var(--icon-fill, 0), "wght" var(--icon-wght, 400), "GRAD" 0, "opsz" var(--icon-opsz, 24);
  transition: font-variation-settings var(--md-sys-motion-spring-default-effects-duration) var(--md-sys-motion-spring-default-effects);
  user-select: none;
  line-height: 1;
}
```
Active navigation items, selected chips, and toggled states animate `--icon-fill: 0 → 1` and `--icon-wght: 400 → 550`.
