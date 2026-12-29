# Omnis — Agent Handoff & Architecture Spec

> **Purpose**: Self-contained technical & design handoff for AI coding agents and frontend engineers implementing **Omnis** (Personal Life OS — Vietnamese UI).
> **How to export the full bundle**: Use **Export (`Cmd/Ctrl + Shift + E`) -> ZIP** from the Stitch canvas toolbar to download all HTML screens, design tokens, component sticker sheets, and image assets together.

---

## 1. Product & Visual Direction

- **Product**: **Omnis** — Personal Life OS built around a calm daily loop: *Capture (Inbox) -> Organize (7 Life Areas & Projects) -> Execute (Today / Tasks / Calendar) -> Reflect (Review)*.
- **Style**: **Clean Modern SaaS / Soft Professional** (light-mode only).
  - Neutral app canvas (`#F8FAFC`), crisp white surfaces (`#FFFFFF`), thin low-contrast borders (`1px solid #E2E8F0`).
  - **No glassmorphism** (`backdrop-blur`), **no gradients** in main data areas.
  - **Elevation (`shadow-elevated`)** reserved strictly for modals, popovers, drawers, bottom sheets, and the floating quick-add trigger.
  - **Border radius**: `6px` (`sm`), `10px` (`DEFAULT`), `12px` (`md`), `14px` (`lg`), `16px` (`2xl` / bottom sheets), `9999px` (`full`).

---

## 2. Design Tokens & Developer Files

All tokens are synchronized across four root files:

| File | Format | Use Case |
| :--- | :--- | :--- |
| `DESIGN.md` | Markdown spec | Human & agent design-system reference |
| `tailwind.config.js` | Tailwind v3 config | Shared config loaded by all HTML prototypes |
| `tokens.css` | CSS Custom Properties (`:root`) | Framework-agnostic CSS / React / Vue / Next.js |
| `tokens.json` | W3C DTCG JSON (`$type`, `$value`) | Style Dictionary / Figma Tokens / automated pipelines |

### 2.1 Core Neutral & Semantic Palette

| Token | Hex | Role |
| :--- | :--- | :--- |
| `light-primary` | `#18181B` | Primary CTA, active nav, focus ring |
| `light-on-primary` | `#FFFFFF` | Text/icons on primary |
| `sage` | `#27272A` | Primary hover state |
| `light-primary-container` | `#F4F4F5` | Subtle neutral pill/container |
| `light-background` | `#F8FAFC` | App canvas background |
| `light-surface` | `#FFFFFF` | Card, modal, nav bar surface |
| `light-surface-container` | `#F1F5F9` | Secondary inset surface |
| `light-on-surface` | `#0F172A` | Primary ink |
| `light-on-surface-variant` | `#475569` | Secondary / muted ink |
| `light-outline` | `#E2E8F0` | 1px card & divider borders |
| `light-outline-variant` | `#CBD5E1` | Hover borders & drag handles |
| `light-error` | `#DC2626` | Overdue / destructive text |
| `light-error-container` | `#FEF2F2` | Error badge background |
| `light-warning-container` | `#FFFBEB` | High-priority / warning badge background |

### 2.2 Seven Distinct Life Area Colors

Each of the 7 life areas uses a dedicated soft tint background (`bg-area-*`) and WCAG-compliant foreground (`text-on-area-*`):

| Area (Vietnamese) | Area Key | Background (`bg-area-*`) | Foreground (`text-on-area-*`) |
| :--- | :--- | :--- | :--- |
| Công việc (Work) | `work` | `#EFF6FF` | `#1D4ED8` |
| Tài chính (Finance) | `finance` | `#ECFDF5` | `#047857` |
| Sức khỏe (Health) | `health` | `#FEF2F2` | `#B91C1C` |
| Học tập (Learning) | `learning` | `#F5F3FF` | `#6D28D9` |
| Gia đình & Quan hệ (Family) | `family` | `#FDF2F8` | `#BE185D` |
| Nhà cửa & Đời sống (Home) | `home` | `#FFFBEB` | `#B45309` |
| Cá nhân & Tinh thần (Personal) | `personal` | `#F0FDFA` | `#0F766E` |

### 2.3 Typography

- **UI Font**: `Inter` (`400`, `500`, `600`, `700`) — full Vietnamese diacritic support.
- **Monospace**: `Spline Sans Mono` (`500`) + `tabular-nums` for times, counts, and version tags.
- **Icons**: `Material Symbols Outlined` (`aria-hidden="true"` on decorative icons).
- **Copy Rules**: Sentence-case throughout; short direct headings; 1–2 line descriptions; no all-caps main labels.

---

## 3. Workspace File Inventory

### 3.1 Component Kit (`components/`)
- `components/button.html`
- `components/card.html`
- `components/drawer.html`
- `components/input-field.html`
- `components/list.html`

### 3.2 Desktop Screens (`screens/<id>/<Name>.html`, 28 screens, 1280px)
- **Auth**: `login/Login.html`, `register/Register.html`
- **Core Loop**: `overview/Overview.html`, `inbox/Inbox.html`, `tasks/Tasks.html`, `calendar/Calendar.html`, `projects/Projects.html`, `project-detail/ProjectDetail.html`
- **Areas & Dashboards**: `areas/Areas.html`, `area-detail/AreaDetail.html`, `area-work/AreaWork.html`, `area-health/AreaHealth.html`, `area-learning/AreaLearning.html`, `area-family/AreaFamily.html`, `area-home/AreaHome.html`, `area-personal/AreaPersonal.html`
- **Life Modules**: `finance/Finance.html`, `health/Health.html`, `goals/Goals.html`, `contacts/Contacts.html`, `home-assets/HomeAssets.html`, `trips/Trips.html`, `courses/Courses.html`
- **Knowledge & System**: `knowledge/Knowledge.html`, `reminders/Reminders.html`, `review/Review.html`, `search/Search.html`, `settings/Settings.html`

### 3.3 Mobile Screens (`screens/<id>-mobile/<Name>Mobile.html`, 28 screens, 390px)
Every desktop screen has a 1:1 responsive single-column mobile counterpart:
- `login-mobile/LoginMobile.html`, `register-mobile/RegisterMobile.html`
- `overview-mobile/OverviewMobile.html` *(includes wired interactive Quick Add bottom-sheet modal)*
- `inbox-mobile/InboxMobile.html`, `tasks-mobile/TasksMobile.html`, `calendar-mobile/CalendarMobile.html`
- `projects-mobile/ProjectsMobile.html`, `project-detail-mobile/ProjectDetailMobile.html`
- `areas-mobile/AreasMobile.html`, `area-detail-mobile/AreaDetailMobile.html`
- `area-work-mobile/AreaWorkMobile.html`, `area-health-mobile/AreaHealthMobile.html`, `area-learning-mobile/AreaLearningMobile.html`, `area-family-mobile/AreaFamilyMobile.html`, `area-home-mobile/AreaHomeMobile.html`, `area-personal-mobile/AreaPersonalMobile.html`
- `finance-mobile/FinanceMobile.html`, `health-mobile/HealthMobile.html`, `goals-mobile/GoalsMobile.html`, `contacts-mobile/ContactsMobile.html`, `home-assets-mobile/HomeAssetsMobile.html`, `trips-mobile/TripsMobile.html`, `courses-mobile/CoursesMobile.html`
- `knowledge-mobile/KnowledgeMobile.html`, `reminders-mobile/RemindersMobile.html`, `review-mobile/ReviewMobile.html`, `search-mobile/SearchMobile.html`, `settings-mobile/SettingsMobile.html`

### 3.4 Desktop Pop-ups & Mobile Bottom Sheets (`html/`)
- **Desktop Modals (5)**: `PopupQuickAdd.html`, `PopupInboxProcess.html`, `PopupTaskDetail.html`, `PopupProjectForm.html`, `PopupAreaEventForm.html`
- **Mobile Bottom Sheets (5, 390px)**: `SheetQuickAddMobile.html`, `SheetInboxProcessMobile.html`, `SheetTaskDetailMobile.html`, `SheetProjectFormMobile.html`, `SheetAreaEventFormMobile.html`

### 3.5 Media Assets (`images/`)
- Brand mark: `omnis-logo.svg`
- 21 raster photos/illustrations: `avatar_lan.jpg`, `avatar_minh.jpg`, `calendar_desk.jpg`, `course_design.jpg`, `course_english.jpg`, `course_postgres.jpg`, `course_ts.jpg`, `family_dinner.jpg`, `finance_ledger.jpg`, `goals_planning.jpg`, `health_running.jpg`, `health_wellness.jpg`, `home_living.jpg`, `inbox_capture.jpg`, `knowledge_notes.jpg`, `overview_morning.jpg`, `project_workspace.jpg`, `review_tea.jpg`, `trip_bavi.jpg`, `trip_dalat.jpg`, `trip_tet.jpg`

---

## 4. App-Shell & Implementation Contracts

1. **Mobile App Shell (390px)**:
   - **Sticky Top Bar**: `h-14` (`56px`), `bg-light-surface border-b border-light-outline`, brand link + overflow action (`min-w-[44px] min-h-[44px]`).
   - **Single-Column Content**: `px-gutter-md py-gutter-md pb-36 flex flex-col gap-gutter-md` (bottom padding clears both the floating Quick Add button and fixed bottom nav).
   - **Fixed Bottom Navigation**: `Tổng quan`, `Inbox (28)`, `Việc`, `Khu vực` (or `Lịch`), each with `min-h-[44px]`.
   - **Floating Quick Add**: `bottom-20 right-4 z-30`, `min-h-[48px]`, `shadow-elevated`.
2. **Accessibility & Interaction**:
   - All interactive controls on mobile must keep `min-h-[44px]` touch targets.
   - Include `[hidden] { display: none !important; }`, `:focus-visible { outline: 2px solid #18181B; outline-offset: 2px; }`, and `@media (prefers-reduced-motion: reduce)`.
   - Modals and bottom sheets must use `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, backdrop click-to-close, and `Escape` key dismissal.
   - Never use `window.location.href` inside inline scripts for navigation; use standard `<a href="...">` or framework router links.
