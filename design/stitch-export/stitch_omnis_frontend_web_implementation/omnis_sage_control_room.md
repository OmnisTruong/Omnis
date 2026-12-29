---
name: "Omnis — Clean Modern SaaS"
description: "Clean Modern SaaS and Soft Professional light-mode design system for Omnis Personal Life OS, built around a light neutral-gray canvas, crisp white surfaces, Neutral Charcoal primary actions, and 7 distinct Life Area colors."
---

## Overview

Omnis is a personal productivity and life management command center for one person to capture, organize, plan, act, and review daily commitments without clutter. The **Clean Modern SaaS / Soft Professional** aesthetic keeps the core interface calm and neutral—a very light neutral-gray canvas (`#F8FAFC`), crisp white surfaces (`#FFFFFF`), thin low-contrast borders (`#E2E8F0`), and Neutral Charcoal primary controls (`#18181B`)—so the **7 distinct Life Area colors** stand out with immediate clarity.

Do's and Don'ts:
- **Do** use flat surfaces separated by 1px low-contrast borders (`#E2E8F0`) and generous spacing.
- **Do** reserve elevation shadows exclusively for modals, popovers, drawers, and bottom sheets.
- **Do** pair status and Life Area colors with text labels and icons (never communicate meaning by color alone).
- **Do** use Vietnamese sentence-case copy with clear action verbs.
- **Don't** use glassmorphism (`backdrop-blur`), gradients in main data areas, or vivid saturated fills across the whole app.
- **Don't** overcrowd Today / Overview with too many small cards.

## Colors

The palette pairs **Neutral Charcoal** primary actions and **Neutral Slate** secondary accents with **Slate** typography on a **Neutral Gray** canvas, letting the **7 distinct Life Area colors** carry domain identity alongside **Emerald** (success), **Amber** (warning), and restrained **Red** (danger/error).

- **Primary (`#18181B` Neutral Charcoal) & Hover (`#27272A`):** Reserved for primary actions, active navigation state, and focused controls.
- **Secondary (`#52525B` Neutral Slate):** Supports balanced secondary indicators without competing with the 7 Life Areas.
- **7 Life Area Colors:** Distinct soft tinted container fills and high-contrast foregrounds for `Công việc` (Blue), `Tài chính` (Emerald), `Sức khỏe` (Red/Coral), `Học tập` (Violet), `Mối quan hệ` (Rose), `Nhà cửa` (Amber), and `Giải trí & trải nghiệm` (Teal).
- **Canvas (`#F8FAFC`) & Surface (`#FFFFFF`):** Very light neutral-gray canvas with crisp white cards, drawers, and inputs.
- **Text (`#0F172A` Slate) & Muted (`#475569`):** High-contrast slate ink for primary content and accessible muted tone for metadata.
- **Emerald (`#059669`), Amber (`#D97706`), Red (`#DC2626`):** Semantic success, warning, and restrained danger states.

```yaml
colors:
  sage: "#27272A"
  sage-soft: "#F4F4F5"
  amber-soft: "#FFFBEB"
  on-amber-soft: "#92400E"
  omnis-canvas: "#F8FAFC"
  omnis-surface: "#FFFFFF"
  omnis-ink: "#0F172A"
  omnis-muted: "#475569"
  omnis-line: "#E2E8F0"
  omnis-danger: "#DC2626"
  area-work: "#EFF6FF"
  on-area-work: "#1D4ED8"
  area-finance: "#ECFDF5"
  on-area-finance: "#047857"
  area-health: "#FEF2F2"
  on-area-health: "#B91C1C"
  area-learning: "#F5F3FF"
  on-area-learning: "#6D28D9"
  area-family: "#FDF2F8"
  on-area-family: "#BE185D"
  area-home: "#FFFBEB"
  on-area-home: "#B45309"
  area-personal: "#F0FDFA"
  on-area-personal: "#0F766E"
  light:
    primary: "#18181B"
    on-primary: "#FFFFFF"
    primary-container: "#F4F4F5"
    on-primary-container: "#18181B"
    secondary: "#52525B"
    on-secondary: "#FFFFFF"
    secondary-container: "#F4F4F5"
    on-secondary-container: "#27272A"
    success: "#059669"
    on-success: "#FFFFFF"
    success-container: "#ECFDF5"
    on-success-container: "#065F46"
    error: "#DC2626"
    on-error: "#FFFFFF"
    error-container: "#FEF2F2"
    on-error-container: "#991B1B"
    warning-container: "#FFFBEB"
    on-warning-container: "#92400E"
    background: "#F8FAFC"
    on-background: "#0F172A"
    surface: "#FFFFFF"
    surface-container-low: "#F8FAFC"
    surface-container: "#F1F5F9"
    surface-container-high: "#E2E8F0"
    on-surface: "#0F172A"
    on-surface-variant: "#475569"
    outline: "#E2E8F0"
    outline-variant: "#CBD5E1"
```

## Typography

A clean, modern SaaS sans-serif with full Vietnamese diacritic support: **Inter** for headings, body, and UI controls, paired with **Spline Sans Mono** for timestamps and tabular metadata. One `h1` per page (`headline-lg`), short direct headings, 1–2 line descriptions, sentence-case throughout (never all-caps for primary labels), and restrained badge usage.

```yaml
typography:
  headline-lg:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.3px
  headline-lg-mobile:
    fontFamily: "Inter"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: -0.1px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
```

## Layout & Spacing

Desktop uses a persistent left navigation rail (`240px`) and a centered content column (`max-width: 1180px`) with `24px` page gutters. Mobile (`<768px`) collapses to a single-column layout with `16px` gutters, a sticky top bar, a bottom navigation bar, and a floating Quick Add button, ensuring zero horizontal scroll at `375px` and minimum `44px` touch targets. A `4px` base spacing scale keeps sections (`16px`–`24px` gaps) and row internals (`8px` gaps) aligned.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 24px
```

## Elevation & Depth

Clean, flat surface hierarchy built with **thin, low-contrast borders** (`1px solid #E2E8F0`) and subtle tonal contrast (`#F8FAFC` canvas vs. `#FFFFFF` surface). Regular cards, headers, and buttons use no drop shadows. Elevation shadow (`shadow-elevated`) is reserved exclusively for **modals, popovers, drawers, and bottom sheets** so overlays separate cleanly from the workspace behind them.

## Shapes

Moderate, modern corner radii in the **10–14px** range: `6px` (`sm`) for compact badges, `10px` (`DEFAULT`) for buttons, inputs, and list rows, `12px` (`md`) for nested sub-cards and navigation items, and `14px` (`lg`) for primary cards, page headers, modals, and drawers.

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 14px
  full: 9999px
```

## Motion & Micro-interaction

Motion is understated and functional (`160ms`–`200ms`, `ease-out`) for drawer open/close, toast announcements, and row state updates. No staggered page-load animations, no bouncing counters, and no decorative hover lifts. All non-essential transitions are disabled under `prefers-reduced-motion: reduce`.

```yaml
motion:
  state-change:
    duration: 160ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone:** Calm, direct, and practical Vietnamese. No motivational slogans, no AI hype, no filler.
- **Capitalisation:** Sentence case for all headings, navigation items, buttons, and status pills.
- **Terminology:** Consistent domain terms: `Tổng quan` (Overview), `Inbox` (capture queue), `Việc` (Tasks), `Khu vực` (Life Area), `Dự án` (Project), `Lên lịch` (`scheduled_at`), `Hạn chót` (`due_at`).
- **Actions:** Clear verb phrases (`Thêm nhanh`, `Lưu việc`, `Xử lý`, `Mở việc`, `Hoàn thành`, `Mở lại`, `Xóa việc`, `Thử lại`).
- **States:** Every empty, loading, error, and confirmation state explains what happened and offers a single clear next step.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Drawer** → `@components/drawer.html` — `drawer-left`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **List** → `@components/list.html` — `list-single`, `list-two-line`, `list-leading-icon`, `list-trailing-action`, `list-interactive`, `list-interactive-2`
