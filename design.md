---
name: Sakuin
colors:
  surface: '#131315'
  surface-dim: '#131315'
  surface-bright: '#39393b'
  surface-container-lowest: '#0e0e10'
  surface-container-low: '#1c1b1d'
  surface-container: '#201f22'
  surface-container-high: '#2a2a2c'
  surface-container-highest: '#353437'
  on-surface: '#e5e1e4'
  on-surface-variant: '#c3c9ae'
  inverse-surface: '#e5e1e4'
  inverse-on-surface: '#313032'
  outline: '#8d937b'
  outline-variant: '#434934'
  surface-tint: '#a2d801'
  primary: '#ffffff'
  on-primary: '#263500'
  primary-container: '#bdf532'
  on-primary-container: '#516e00'
  inverse-primary: '#4c6700'
  secondary: '#ffb1c0'
  on-secondary: '#660029'
  secondary-container: '#980041'
  on-secondary-container: '#ffa1b4'
  tertiary: '#ffffff'
  on-tertiary: '#381385'
  tertiary-container: '#e8ddff'
  on-tertiary-container: '#6d51bc'
  error: '#ffb4ab'
  on-error: '#690005'
  error-container: '#93000a'
  on-error-container: '#ffdad6'
  primary-fixed: '#bdf532'
  primary-fixed-dim: '#a2d801'
  on-primary-fixed: '#141f00'
  on-primary-fixed-variant: '#384e00'
  secondary-fixed: '#ffd9df'
  secondary-fixed-dim: '#ffb1c0'
  on-secondary-fixed: '#3f0017'
  on-secondary-fixed-variant: '#90003d'
  tertiary-fixed: '#e8ddff'
  tertiary-fixed-dim: '#cebdff'
  on-tertiary-fixed: '#21005e'
  on-tertiary-fixed-variant: '#4f319c'
  background: '#131315'
  on-background: '#e5e1e4'
  surface-variant: '#353437'
typography:
  display-lg:
    fontFamily: Space Grotesk
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.03em
  display-lg-mobile:
    fontFamily: Space Grotesk
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Space Grotesk
    fontSize: 32px
    fontWeight: '600'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-md:
    fontFamily: Space Grotesk
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.015em
  headline-sm:
    fontFamily: Space Grotesk
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.01em
  title-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
  label-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 11px
    fontWeight: '500'
    lineHeight: 14px
    letterSpacing: 0.04em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.25rem
  margin: 1.5rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

## Brand & Style

Sakuin is a neo-fintech personal finance web application designed for digitally native, design-conscious users who want immediate clarity over their cash flow, spending, and savings goals without the clutter of traditional banking software. The interface should evoke precision, calm control, and quiet confidence—turning daily financial tracking into a crisp, tactile, and rewarding ritual.

The design system combines **High-Contrast Minimalism** with a **Bento Grid** architectural layout. Deep obsidian surfaces and matte charcoal containers create a focused, low-glare dark canvas, while razor-sharp hairline borders and generous 24px corner radii give each module a distinct, modular card presence. High-visibility neon accents—acid lime, coral pink, and cyber lavender—are reserved strictly for semantic signals, primary actions, and data visualization, ensuring every glance communicates financial status instantly.

## Colors

The design system operates in **dark mode** by default, anchored by a deep obsidian canvas (`#09090B`) and elevated matte charcoal surfaces (`#121216`). Text hierarchy relies on pure white (`#FFFFFF`) for primary figures and headings, muted cool gray (`#A1A1AA`) for secondary labels, and subtle zinc (`#71717A`) for metadata and timestamps.

Semantic accents are used with strict discipline so the interface remains calm and legible:
- **Primary (`#C6FF3D` — Electric Acid Lime):** Reserved for primary call-to-action buttons, positive cash-flow indicators, income highlights, and active states. Pair with `#09090B` text for maximum contrast.
- **Secondary (`#FF5C8A` — Soft Coral Pink):** Used exclusively for expense totals, budget overruns, destructive actions, and alert badges.
- **Tertiary (`#A78BFA` — Cyber Lavender):** Dedicated to savings goals, progress rings, and secondary chart series.
- **Hairline Borders:** Subtle translucent white (`rgba(255, 255, 255, 0.08)`) defines card boundaries without heavy visual weight.

## Typography

Typography pairs the geometric precision of **Space Grotesk** for numerical figures and headlines with the clean, approachable legibility of **Plus Jakarta Sans** for UI labels, navigation, and transaction descriptions.

- **Tabular Numerals:** All currency amounts, percentages, account balances, and chart axis labels using Space Grotesk must apply `font-variant-numeric: tabular-nums` so columns of numbers align vertically and never jitter during live updates.
- **Responsive Scaling:** Large balance figures (`display-lg`) scale down to `display-lg-mobile` (32px) on viewports below `768px` to preserve breathing room inside compact mobile bento cards.

## Layout & Spacing

The design system uses a **12-column fluid bento grid** with generous breathing room between modules and inside card containers.

- **Desktop (`>= 1024px`):** 12-column grid with `1.25rem` (20px) gutters and `2rem` (32px) outer canvas margins. Bento cards span 3, 4, 6, 8, or 12 columns depending on data density (e.g., 8 columns for primary cash-flow charts, 4 columns for quick-action or savings goal cards).
- **Tablet (`768px – 1023px`):** Collapses to an 8-column grid with `1.25rem` gutters and `1.5rem` (24px) outer margins.
- **Mobile (`< 768px`):** Stacks into a single-column or 2-column compact grid with `1rem` (16px) gutters and `1rem` outer margins.
- **Internal Card Rhythm:** Bento cards use `space-lg` (`1.5rem`) internal padding on desktop and `space-md` (`1rem`) on mobile, ensuring dense financial data never feels cramped.

## Elevation & Depth

Hierarchy is achieved through **tonal layering** combined with **low-contrast hairline outlines**, avoiding heavy drop shadows that muddy dark surfaces.

- **Base Canvas:** `#09090B` (Obsidian) forms the deepest layer.
- **Elevated Bento Cards:** `#121216` (Matte Charcoal) sits one step above the canvas, separated by a crisp `1px solid rgba(255, 255, 255, 0.08)` border.
- **Interactive & Hover States:** Hovering over a bento card or list row subtly brightens the surface to `#18181E` and increases border opacity to `rgba(255, 255, 255, 0.16)`.
- **Overlays & Modals:** Floating dialogs and command palettes use `#18181E` with a `1px solid rgba(255, 255, 255, 0.12)` border and a subtle backdrop blur (`backdrop-filter: blur(12px)`) over a darkened scrim.

## Shapes

The design system uses a **Rounded** shape language (`roundedness: 2`) that softens the technical precision of the bento grid:

- **Bento Cards & Modals:** `1.5rem` (24px / `rounded-3xl`) corners create a distinct, modern, hardware-inspired module feel.
- **Buttons, Inputs & Inner Containers:** `0.5rem` to `0.75rem` (8px–12px) corners keep nested elements proportional to their parent cards.
- **Badges & Pills:** Full pill rounding (`9999px`) for status chips, category tags, and positive/negative percentage indicators.

## Components

All icons across components use a minimal **1.75px stroke** line style with rounded caps and joins.

- **Buttons:**
  - *Primary:* Solid `#C6FF3D` background with `#09090B` bold text (`label-lg`), `0.75rem` radius, and `space-sm` vertical / `space-lg` horizontal padding. Hover state shifts to `#D4FF66`.
  - *Secondary / Ghost:* Transparent background with `1px solid rgba(255, 255, 255, 0.12)` border and `#FFFFFF` text.
- **Bento Cards:** `#121216` fill, `1px solid rgba(255, 255, 255, 0.08)` border, `1.5rem` (24px) corner radius, and `space-lg` internal padding. Card headers pair a `label-md` uppercase or muted title on the left with a subtle icon or timeframe selector on the right.
- **Chips & Badges:** Pill-shaped (`9999px`) with `space-xs` vertical and `space-sm` horizontal padding. Positive trend badges use `rgba(198, 255, 61, 0.12)` fill with `#C6FF3D` text; expense/alert badges use `rgba(255, 92, 138, 0.12)` fill with `#FF5C8A` text.
- **Input Fields:** `#09090B` recessed background, `1px solid rgba(255, 255, 255, 0.1)` border, `0.75rem` radius, and `#FFFFFF` text. Focus state applies a `#C6FF3D` border ring.
- **Lists (Transaction Rows):** Clean horizontal rows separated by `1px solid rgba(255, 255, 255, 0.05)` dividers. Left side displays a `36px` rounded-full category icon container, merchant name (`title-md`), and timestamp (`body-sm`); right side displays the tabular-numeral amount in `#FFFFFF` (expense) or `#C6FF3D` (income).
- **Checkboxes & Radio Buttons:** `1.75px` stroke borders in `rgba(255, 255, 255, 0.24)` when unchecked; solid `#C6FF3D` fill with `#09090B` checkmark or inner dot when active.
- **Savings Goal Progress Rings:** Circular or linear progress indicators using `#A78BFA` (Cyber Lavender) track fills over `rgba(167, 139, 250, 0.14)` background tracks.