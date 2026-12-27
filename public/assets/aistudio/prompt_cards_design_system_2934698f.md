---
name: "Prompt Cards"
description: "A calm, high-density personal library design system built around indigo accents, neutral tonal surfaces, 8px spacing, and 12px card radii."
---

## Overview

Prompt Cards is a personal, browser-only utility for developers and product builders to organize, filter, and combine modular AI prompt flash cards. The aesthetic is **Clean & Calm Technical Minimalism**: neutral, low-glare surfaces let dense card grids remain scannable even at 1,000+ items, while a focused indigo accent marks active selection, primary actions, and combined output.

Every control is engineered for clarity without visual noise—badges always pair color with explicit text labels, interactive targets meet a 44px minimum touch footprint, and focus rings remain unmistakable across both light and dark themes.

## Colors

The palette anchors on **Indigo (`#4F46E5`)** for primary actions and active selection states, paired with cool-neutral surfaces that step gently between canvas, sidebar, and cards. Light mode is the default, with a deliberate dark mode built on deep slate-indigo neutrals rather than pure black.

Semantic badge roles distinguish card sides (**Frontend** vs. **Backend**) and types (**Default**, **On-demand**, **Optional**) using high-contrast container-and-ink pairs—never relying on color alone.

```yaml
colors:
  light:
    primary: "#3525CD"
    on-primary: "#FFFFFF"
    primary-container: "#E2DFFF"
    on-primary-container: "#1D00A5"
    secondary: "#58579B"
    on-secondary: "#FFFFFF"
    secondary-container: "#EAE8FF"
    on-secondary-container: "#2A276A"
    tertiary: "#7E3000"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#FFEDE6"
    on-tertiary-container: "#571F00"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    success: "#146C2E"
    on-success: "#FFFFFF"
    success-container: "#DCFCE7"
    on-success-container: "#0F5122"
    warning: "#8A4B00"
    on-warning: "#FFFFFF"
    warning-container: "#FEF3C7"
    on-warning-container: "#6B3A00"
    info: "#035388"
    on-info: "#FFFFFF"
    info-container: "#E0F2FE"
    on-info-container: "#07426B"
    background: "#F8F7FC"
    on-background: "#1B1B24"
    surface: "#F8F7FC"
    surface-dim: "#DCD8E5"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F3F1FA"
    surface-container: "#ECE9F5"
    surface-container-high: "#E4E1EE"
    surface-container-highest: "#DCD8E8"
    on-surface: "#1B1B24"
    surface-variant: "#E3E0F4"
    on-surface-variant: "#464555"
    outline: "#777587"
    outline-variant: "#C7C4D8"
    inverse-surface: "#302F39"
    inverse-on-surface: "#F3EFFC"
    inverse-primary: "#C3C0FF"
    scrim: "#000000"
  dark:
    primary: "#C3C0FF"
    on-primary: "#1D00A5"
    primary-container: "#3323CC"
    on-primary-container: "#E2DFFF"
    secondary: "#C3C0FF"
    on-secondary: "#2A276A"
    secondary-container: "#413F82"
    on-secondary-container: "#E2DFFF"
    tertiary: "#FFB695"
    on-tertiary: "#571F00"
    tertiary-container: "#7B2F00"
    on-tertiary-container: "#FFDBCC"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    success: "#86EFAC"
    on-success: "#052E16"
    success-container: "#14532D"
    on-success-container: "#DCFCE7"
    warning: "#FCD34D"
    on-warning: "#451A03"
    warning-container: "#78350F"
    on-warning-container: "#FEF3C7"
    info: "#7DD3FC"
    on-info: "#082F49"
    info-container: "#0C4A6E"
    on-info-container: "#E0F2FE"
    background: "#13121B"
    on-background: "#E4E1EE"
    surface: "#13121B"
    surface-dim: "#0E0D16"
    surface-bright: "#393842"
    surface-container-lowest: "#0E0D16"
    surface-container-low: "#1B1B24"
    surface-container: "#1F1F28"
    surface-container-high: "#2A2933"
    surface-container-highest: "#35343E"
    on-surface: "#E4E1EE"
    surface-variant: "#464555"
    on-surface-variant: "#C7C4D8"
    outline: "#918FA1"
    outline-variant: "#464555"
    inverse-surface: "#E4E1EE"
    inverse-on-surface: "#302F39"
    inverse-primary: "#4D44E3"
    scrim: "#000000"
```

## Typography

**Mulish** anchors headings and card labels with geometric clarity. **Instrument Sans** handles body copy, prompt text, effects, and controls for effortless scanning at dense sizes. **Spline Sans Mono** renders JSON import previews, character counts, and keyboard shortcuts with `tabular-nums`.

```yaml
typography:
  display-md:
    fontFamily: "Mulish"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 40px
    letterSpacing: -0.5px
  display-md-mobile:
    fontFamily: "Mulish"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Mulish"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Mulish"
    fontWeight: 700
    fontSize: 20px
    lineHeight: 28px
    letterSpacing: -0.2px
  headline-sm:
    fontFamily: "Mulish"
    fontSize: 16px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 15px
    fontWeight: 400
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.3px
  mono-md:
    fontFamily: "Spline Sans Mono"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

The app uses a **Fluid Workspace Shell** on an 8px spacing grid (with a 4px half-step for tight icon-to-label alignment).

- **Desktop (1280px+)**: Fixed 56px top bar, 260px collapsible left category tree sidebar, fluid main card area (3–4 card columns in Grid view, full-width rows in List view), and a 380px slide-in Combined Prompt Preview panel when opened, plus a sticky bottom selection bar when one or more cards are selected.
- **Tablet (768px–1279px)**: Collapsible sidebar toggle, 2 card columns, slide-over preview panel.
- **Phone (390px)**: Single-column card stack, category tree inside a slide-over drawer, dialogs rendered as full-screen sheets, and a compact sticky bottom selection bar. No horizontal overflow.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  touch-min: 44px
```

## Elevation & Depth

Hierarchy relies on **tonal surface stepping** and crisp **1px low-contrast outlines** (`outline-variant`) rather than heavy drop shadows. Cards sit on `surface-container-lowest` against a `surface` canvas; selected cards gain a 2px `primary` border and a subtle `primary-container` tint. Floating modals, drawers, and the sticky bottom selection bar use a soft, diffused shadow (`shadow-lg`) with an explicit `z-index` to separate from scrolling content.

## Shapes

Cards, dialogs, and primary containers use a **12px corner radius (`rounded-md`)** for a calm, approachable precision. Interactive controls—buttons, inputs, and search bars—use **8px (`rounded`)**, while status/side/type badges use **6px (`rounded-sm`)** or full pill shapes (`rounded-full`) for clear visual distinction from clickable buttons.

```yaml
rounded:
  xs: 4px
  sm: 6px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp and functional. Hover, focus, and selection feedback settles in 100ms; slide-in panels and drawers decelerate smoothly over 200ms. Never animate layout properties (`width`, `height`, `top`, `left`); animate `transform`, `opacity`, and color only, and respect `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  panel-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  panel-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone**: Direct, practical, calm. No marketing fluff or AI hype.
- **Capitalisation**: Sentence case for headings, buttons, and labels; Title Case only for the app name ("Prompt Cards") and proper nouns.
- **Terminology**: Always use **Card**, **Side** (Frontend / Backend), **Type** (Default / On-demand / Optional), **Category**, **Sub-category**, and **Combined Prompt**.
- **Action Labels**: Specific verb-object labels (`Add card`, `Copy prompt`, `Export .md`, `Import 4 cards`, `Move to Backend`).
- **Empty & Error States**: State clearly what is missing and provide one direct action (`No cards yet — Add your first card or Bulk import JSON`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Modal** → `@components/modal.html` — `modal-standard`, `modal-alert`, `modal-drawer`
