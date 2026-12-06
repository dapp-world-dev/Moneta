# Design System Specification (`design.md`)

> Generated from measured DOM & visual evidence via `antislop-pixel` (`capture.py` + `spec.py`) from `https://wise.com`, plus verified WCAG contrast checks for Moneta. Unmeasured values are omitted rather than guessed.

## Design Read & Dials
> Reading this as: Personal wealth & cashflow web app for everyday Indonesian single/multi-account users, in a Revolut Wallet + Wise editorial fintech style, `Dial: ENERGY 2 / RHYTHM 2 / MOTION 1`.

- **Focal point per screen:** Large tabular hero balance & net cashflow verdict row; supporting charts, wallet strip, and date-grouped feed visually defer to it.
- **Identity motif:** Crisp `#ffffff` structural cards framed by hairline ring borders (`0 0 0 1px rgba(...)`), dense `tabular-nums` currency alignment, circular semantic category discs, and one deliberate accent moment per view.
- **Motion discipline (`MOTION 1`):** Deliberate micro-hover/press state transitions and subtle entrance fades only; zero perpetual loops, wrapped in `@media (prefers-reduced-motion: reduce)`.

---

## 1. Source & Canvas
- **Mode:** Link capture (`Output B: design.md`)
- **Source:** `https://wise.com`
- **Viewport:** `1520x848` CSS px @ `dsf 1.25` (full captured canvas `1520x12757` CSS px, `2570` elements, `5` stylesheets)

## 2. CSS Tokens (`:root`)
Ready-to-use custom properties derived strictly from the measured evidence:

```css
:root {
  --color-bg: #ffffff;
  --color-surface-1: #9fe870;
  --color-surface-2: #163300;
  --color-surface-3: rgba(22, 51, 0, 0.2);
  --color-surface-4: #a0e1e1;
  --color-surface-5: rgba(62, 59, 7, 0.07);
  --color-text: #454745;
  --color-text-2: #163300;
  --color-text-3: #0e0f0c;
  --color-text-4: #9fe870;
  --color-border: rgba(22, 51, 0, 0.12);
  --color-border-2: rgba(14, 15, 12, 0.12);
  --color-border-3: #9fe870;
  --color-accent: #163300;
  --font-body: Inter, Vazirmatn, "Noto Sans SC", "Zen Kaku Gothic Antique", "Noto Sans KR", "Noto Sans Thai", "Noto Sans Hebrew", Helvetica, Arial, sans-serif;
  --text-h1: 107.25px;
  --text-h2: 18px;
  --text-h3: 40px;
  --text-body: 16px;
  --leading-body: 24px;
  --radius-sm: 2px;
  --radius-md: 10px;
  --radius-lg: 18.9744px;
  --radius-xl: 28.4616px;
  --radius-pill: 9999px;
  --space-gap-1: 4px;
  --space-gap-2: 8px;
  --space-gap-3: 9.48719px;
  --space-gap-4: 14.2308px;
  --space-gap-5: 18.9744px;
  --shadow-1: rgba(22, 51, 0, 0.12) 0px 0px 0px 1px;
  --shadow-2: rgba(255, 255, 255, 0.2) 0px 0px 0px 1px;
  --shadow-3: rgba(0, 0, 0, 0.15) 0px 10px 32px 0px, rgba(0, 0, 0, 0.04) 0px 40px 40px 0px;
}
```

## 3. Color Palette & Verified Contrast
| Pair / Token | Measured Hex | Occurrence | Contrast (`contrast-check.py`) |
|---|---|---|---|
| Deep Botanical Ink on Lime Fill | `#163300` on `#9fe870` | Primary highlight / active badge | `9.45:1` (PASS) |
| Deep Botanical Ink on White | `#163300` on `#ffffff` | Headings & key accents | `13.93:1` (PASS) |
| Near-Black Ink on White | `#0e0f0c` on `#ffffff` | Primary numeric figures | `19.23:1` (PASS) |
| Body Charcoal on White | `#454745` on `#ffffff` | Secondary body copy | `9.37:1` (PASS) |
| White on Deep Botanical Ink | `#ffffff` on `#163300` | High-contrast dark CTA | `13.93:1` (PASS) |
| Hairline Botanical Ring | `rgba(22, 51, 0, 0.12)` | Card & control definition (12x) | Non-decorative perimeter |
| Warm Stone Wash | `rgba(62, 59, 7, 0.07)` | Subtle container tint | Neutral backdrop |

## 4. Typography
**Loaded / Detected Fonts:** `Wise Sans (normal)`, `Inter (100 900 normal)` (Moneta pairs `Plus Jakarta Sans` for domestic clarity with `tabular-nums` alignment).

| Role | Size | Weight | Line Height | Letter Spacing | Measured Count |
|---|---|---|---|---|---|
| Numeric Display | `40px` (`clamp(30px, 4vw, 44px)`) | `800` | `1.0` | `-0.03em` | 3 (`<p> 40px/800`) |
| Section Heading | `20px` to `24.75px` | `600` to `700` | `28px` to `30.5px` | `-0.1px` to `-0.37px` | 11 |
| Panel Title (`<h2>`) | `18px` | `600` | `26px` | `0.18px` | 5 |
| Body / Action Label | `16px` | `400` / `600` | `24px` | `0.16px` | 140 |
| Dense UI Meta | `14px` | `400` / `600` | `21.7px` | `-0.084px` | 8 |

## 5. Layout, Radii, Elevation & Application to Moneta
- **Measured Radii Hierarchy (`R-11`):**
  - Pill buttons, active tabs, and chips: `9999px` (247x)
  - Inputs and form selects: `10px` to `12px` (distinct rectangular affordance)
  - Structural wallet/summary cards: `19px` to `20px` (adapted cleanly from measured `18.9744px`)
  - Circular icon / avatar / action discs: `50%` (122x)
- **Measured Elevation (`R-12`):**
  - Flat resting cards use hairline `0 0 0 1px` rings (`--shadow-1`), reserving true multi-layer drop shadows (`--shadow-3`) only for floating popovers, modals, and the mobile navigation sheet.
- **Moneta 6-Theme Adaptation:**
  - `Modern` adopts Wise's calibrated `#9fe870` lime accent, `#163300` deep botanical ink (`--accent-strong`), `#0e0f0c` primary ink, `#454745` secondary ink, and crisp `#ffffff` cards over `#f2f4f0` stone canvas.
  - `Dark` preserves the calm, low-glare charcoal surface `#111317` / `#181b21` and royal blue `#2563eb`, adding dedicated `--danger-bg: #b91c1c` (`6.47:1` with `#ffffff`).
  - `Cool`, `Calm`, `Cute`, and `Lavender` inherit the hairline ring discipline, radius hierarchy, and verified `>= 4.5:1` text / `>= 3.0:1` border contrast.
