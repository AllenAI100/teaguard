---
name: TeaGuard · 茶园卫士
colors:
  background: '#f7f5ef'
  on-background: '#1b261b'
  surface: '#f7f5ef'
  surface-bright: '#ffffff'
  surface-dim: '#ebe8e0'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f7f5ef'
  surface-container: '#efece3'
  surface-container-high: '#e8f3e8'
  surface-container-highest: '#d3e8d3'
  surface-variant: '#efece3'
  on-surface: '#1b261b'
  on-surface-variant: '#556455'
  inverse-surface: '#1b261b'
  inverse-on-surface: '#f7f5ef'
  outline: '#8fa88b'
  outline-variant: '#e2e0d8'
  surface-tint: '#2d5a27'
  primary: '#2d5a27'
  on-primary: '#ffffff'
  primary-container: '#e8f3e8'
  on-primary-container: '#2d5a27'
  inverse-primary: '#d3e8d3'
  secondary: '#556455'
  on-secondary: '#ffffff'
  secondary-container: '#efece3'
  on-secondary-container: '#1b261b'
  tertiary: '#d97706'
  on-tertiary: '#ffffff'
  tertiary-container: '#fef3c7'
  on-tertiary-container: '#78350f'
  error: '#dc2626'
  on-error: '#ffffff'
  error-container: '#fee2e2'
  on-error-container: '#7f1d1d'
typography:
  display-brand:
    fontFamily: LXGWWenKai
    fontSize: 22px
    fontWeight: '700'
    lineHeight: 30px
    letterSpacing: -0.02em
  headline-page:
    fontFamily: LXGWWenKai
    fontSize: 20px
    fontWeight: '700'
    lineHeight: 28px
    letterSpacing: -0.01em
  heading-card:
    fontFamily: Noto Sans SC
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 22px
    letterSpacing: '0'
  body-primary:
    fontFamily: Noto Sans SC
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 22px
    letterSpacing: '0'
  body-meta:
    fontFamily: Noto Sans SC
    fontSize: 13px
    fontWeight: '500'
    lineHeight: 19px
    letterSpacing: '0'
  label-nav:
    fontFamily: Noto Sans SC
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: '0'
rounded:
  control: 12px
  card: 20px
  shell: 24px
  pill: 9999px
---

# TeaGuard · 茶园卫士 Design System (`v0.4.0`)

## 1. Visual Theme & Atmosphere
- **Product positioning**: Modern mobile-first (`430px` viewport) agricultural decision workbench for **20–50+ tea industry practitioners** (tea estate owners, cooperative technicians, and experienced growers).
- **Aesthetic direction**: **Neo-Chinese Calm Agronomy** — warm rice-paper neutral canvas (`#F7F5EF`), crisp pure-white cards (`#FFFFFF`), authoritative tea-mountain deep green (`#2D5A27`) reserved strictly for the primary action and brand anchors, and restrained left-accent-bar alerts for pesticide safety intervals and 48-hour rain warnings.
- **Core craft**: 90–95% neutral interface, zero glassmorphism (`backdrop-blur`), zero decorative gradients or glow orbs, zero synthetic live dots, and hairline `1px` separation instead of nested card cages.

## 2. Color Palette & Semantic Roles
- **Canvas & Surfaces**:
  - Page Canvas (`tea-paper`): `#F7F5EF`
  - Primary Card Surface: `#FFFFFF` with `1px` subtle hairline (`rgba(27, 38, 27, 0.10)`)
  - Warm Secondary Fill (`tea-paper-warm`): `#EFECE3`
  - Tonal Highlight (`tea-bud`): `#E8F3E8` (active M3 nav pill, tonal chips)
- **Brand & Actions**:
  - Primary Accent (`tea-deep`): `#2D5A27` (solid primary CTA buttons, flagship scan card, active states)
  - Primary Hover (`tea-deep-hover`): `#23471E`
- **Ink & Borders**:
  - Primary Ink (`tea-ink`): `#1B261B`
  - Muted Ink (`tea-ink-muted`): `#556455`
  - Subtle Divider / Hairline: `rgba(27, 38, 27, 0.08)` to `rgba(27, 38, 27, 0.12)`
- **Safety Guardrails (Left `3px` Accent Bar Only)**:
  - Pesticide Residue Redline: `#DC2626` bar on `#FEE2E2` tinted surface (`#7F1D1D` text)
  - Rain / Spray Weather Alert: `#D97706` bar on `#FEF3C7` tinted surface (`#78350F` text)

## 3. Typography (Plan A Dual-Font + 3-Size Body Discipline)
- **Font Families (Max 2)**:
  - Display / Brand / Page Headings: `LXGWWenKai` (霞鹜文楷)
  - Body / Buttons / Controls / Tabular Metrics: `PingFang SC`, `Noto Sans SC`, system sans-serif with `font-variant-numeric: tabular-nums`
- **Scale**:
  - Page Headings: `20px–22px` Bold (`font-serif`), placed directly at the top of each section with **zero pre-heading eyebrows or decorative capsules**.
  - Body 3-step scale: `16px` (Card / Section Title) · `14px` (Body & Primary CTA) · `13px` (Metadata & Secondary Controls). Bottom nav & compact badges: `12px`. **Never use `10px` or `11px` text.**

## 4. Layout, Radius & Component Patterns
- **3-Tier Radius Family**:
  - Modals & Main Cards: `20px` (Desktop gallery shell: `24px`)
  - Inputs, Buttons & Inner Controls: `12px`
  - Pills, Region Switcher & FAB: `9999px` (`rounded-full`)
- **Two Levels, Never Three**:
  - Never nest bordered white cards inside tinted cards inside white cards. Separate sections inside a card with `1px` horizontal hairlines (`divide-tea-ink/[0.08]`) and generous padding (`16px–20px`).
- **Core Navigation & Screens (`430px` Mobile Shell)**:
  1. `TopStatusBar`: Opaque `#F7F5EF` sticky header (`Brand + Region Switcher` row + compact single-line `Weather Strip` row).
  2. `Tab 1 · 茶园问诊`: Direct heading → solid `#2D5A27` Flagship Scan Card (photo + video + 15s guide) → clean Voice Input Bar → Symptom Quick-Check list → 3-step Diagnosis Flow with collapsible Steps 1–2 and de-nested Step 3 Compliance Prescription (auto-calculated safe harvest dates).
  3. `Tab 2 · 常见病虫`: Direct heading → compact Seasonal Spotlight card → continuous scrollable 3-line pest cards (no pagination) → Detail Drawer with primary CTA `我家是这个 · 测算合规方案`.
  4. `Tab 3 · 我的`: Personal cloud archive hub with Account Card, left-accent-bar Pending Reminders, single unified 3-column Farm Log strip, Expert Tickets, and AI Prescriptions.
  5. `Modals & Drawers`: `ExpertConsultDrawer` (persistent chat + AI TTS + follow-up chips + expert escalation), `AuthGateModal` (phone OTP + quick role presets), and `ExpertWorkbenchModal` (two-tier expert reply & chief reviewer knowledge staging pool).
