# Personal Portfolio Brand Guide — Editorial Midnight & Champagne

A reusable visual identity system designed for technical, analytical, and domain-heavy portfolio showcases. It pairs crisp paper reading surfaces with deep **Editorial Plum-Indigo**, **Crisp Iris-Violet**, and **Warm Champagne-Gold** accents—delivering a distinctive, executive presence that stays completely separate from standard corporate blue palettes and never competes with semantic Emerald/Amber/Crimson status indicators.

> **90 / 10 Surface Discipline:** Keep ~90% of any workspace pure white (`#FFFFFF`) or whisper-tinted neutral (`#F9F8FC` / `#F3F2F7`), reserving Plum-Indigo, Iris-Violet, and Champagne-Gold for headers, primary actions, active navigation states, and key callouts. This ensures high reading comprehension on dense tables, forms, dashboards, and documents.

---

## 1. Color System & Design Tokens

### Core Brand & Accent Palette

| Token | Hex | RGB | Primary Role | Contrast Reference |
| :--- | :--- | :--- | :--- | :--- |
| `--brand-ink` | `#1E1B2E` | `30, 27, 46` | Primary body ink, modal headers, dark utility bars, mastery strips | `16.7:1` on `#FFFFFF` (AAA) |
| `--brand-primary` | `#43307A` | `67, 48, 122` | Primary CTA buttons, hero banner, section headings, top accent borders | `10.6:1` with `#FFFFFF` text (AAA) |
| `--brand-accent` | `#6D4CC2` | `109, 76, 194` | CTA hover states, active tabs, interactive links, `focus-visible` outlines | `6.0:1` on `#FFFFFF` (AA+) |
| `--brand-highlight` | `#FDE68A` | `253, 230, 138` | Eyebrows, icons, and links on dark `#1E1B2E` or `#43307A` surfaces **only** | `13.9:1` on `#1E1B2E` / `8.8:1` on `#43307A` |
| `--brand-highlight-muted` | `#A78BFA` | `167, 139, 250` | Low-opacity (`15%`–`40%`) subtle badges, callout tints, and dark-bar dividers | Use at `15–20%` fill with `#1E1B2E` text |
| `--brand-muted` | `#5B586E` | `91, 88, 110` | Secondary copy, captions, table sub-headers, metadata | `6.8:1` on `#FFFFFF` (AA+) |

### Surface, Paper & Elevation Tokens

| Token | Hex / Value | Role |
| :--- | :--- | :--- |
| `--brand-paper` | `#FFFFFF` | Primary reading surface, cards, document panes, modal bodies |
| `--brand-canvas` | `#F9F8FC` | Page background canvas |
| `--brand-surface` | `#F3F2F7` | Secondary split-screen pane, sidebars, subtle inset containers |
| `--brand-border` | `#E4E2EC` | Hairline borders, table rules, card outlines |
| `--brand-hover-tint` | `#F5F3FF` | Subtle hover fill, active badge background, contextual info banners |
| `--brand-card-hover` | `#FAF9FF` | Subtle tint when hovering interactive cards |
| `--brand-shadow-cta` | `0 4px 12px rgba(67, 48, 122, 0.22)` | Primary button hover elevation |
| `--brand-shadow-card` | `0 4px 14px rgba(67, 48, 122, 0.08)` | Interactive card hover elevation |

### Protected Semantic Status Palette

Keep these strictly reserved for **validation, grading, alerts, and operational state**—never for decorative branding—and always pair color with an explicit text label and icon for color-blind accessibility:

| State | Ink Hex | Soft Surface (Tailwind / Hex) | Use For |
| :--- | :--- | :--- | :--- |
| **Success / Pass** | `#15803D` | `#F0FDF4` (`bg-emerald-50`) | Passed states, verified items, positive deltas |
| **Warning / Partial** | `#B45309` | `#FFFBEB` (`bg-amber-50`) | Partial matches, caution notices, pending checks |
| **Error / Fail** | `#B91C1C` | `#FEF2F2` (`bg-red-50`) | Errors, failed checks, destructive confirmations |

---

## 2. Usage Rules (Do / Don't)

- **DO** use `#FDE68A` (Champagne Gold) exclusively on dark `#1E1B2E` or `#43307A` surfaces where contrast exceeds `8.8:1`.
- **DON'T** put `#FDE68A` text or icons on white (`#FFFFFF`) or light (`#F9F8FC`) backgrounds—it fails contrast checks.
- **DO** pair `#43307A` (base) → `#6D4CC2` (hover) for primary interactive buttons and links so state transitions feel crisp and intentional.
- **DO** apply `font-variant-numeric: tabular-nums` on all metrics, currency amounts, dates, scores, and KPI tables.
- **DON'T** flood multi-column data tables or dense prose with colored fills; use crisp `#FFFFFF` paper with `#E4E2EC` dividers and `#1E1B2E` / `#5B586E` typography.
- **DO** keep motion restrained (`140ms`–`260ms` transitions, pointer-safe shadow elevation on hover with `active:scale-[0.985]` press feedback rather than shifting button hitboxes) and always honor `@media (prefers-reduced-motion: reduce)` with gentler opacity-only state cues.

---

## 3. Typography, Accessibility & Component Patterns

### Typography Stack
- **UI & Document Stack:** `"Segoe UI", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif` (zero-CDN friendly; optionally pair with `Inter` or `Plus Jakarta Sans` in CDN-enabled sites).
- **Monospace / Code / IDs:** `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace`.
- **Focus Ring Standard:** `focus-visible:outline-2 focus-visible:outline-[#6D4CC2] focus-visible:outline-offset-2` on light surfaces; `focus-visible:outline-[#FDE68A]` on dark surfaces.

### Signature Component Recipes (Tailwind CSS)

```html
<!-- 1. Hero Banner + Dark Utility Sub-Strip -->
<section class="rounded-lg overflow-hidden border border-[#43307A]">
  <div class="bg-[#43307A] text-white px-6 py-5">
    <p class="text-xs font-semibold text-[#FDE68A] tracking-wide">Category Eyebrow</p>
    <h1 class="text-2xl font-semibold tracking-tight text-white mt-0.5">Project Title</h1>
    <p class="text-sm text-slate-100 mt-1 max-w-3xl">Concise value proposition.</p>
  </div>
  <div class="bg-[#1E1B2E] text-slate-100 px-6 py-2.5 border-t border-[#A78BFA]/30 text-xs">
    <strong class="text-[#FDE68A] font-semibold">Key Metric:</strong> Crisp secondary bar content.
  </div>
</section>

<!-- 2. Primary CTA Button -->
<button class="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#43307A] hover:bg-[#6D4CC2] hover:shadow-[0_4px_12px_rgba(67,48,122,0.22)] active:scale-[0.985] rounded-md transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#6D4CC2] focus-visible:outline-offset-2">
  Primary Action
</button>

<!-- 3. Secondary Outline Button -->
<button class="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#43307A] bg-white border border-[#43307A] hover:bg-[#F5F3FF] hover:border-[#6D4CC2] hover:text-[#6D4CC2] rounded-md transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#6D4CC2] focus-visible:outline-offset-2">
  Secondary Action
</button>

<!-- 4. Interactive Card -->
<article class="bg-white border border-[#E4E2EC] hover:border-[#6D4CC2] hover:bg-[#FAF9FF] hover:shadow-[0_4px_14px_rgba(67,48,122,0.08)] rounded-lg p-5 transition-all duration-150">
  <span class="bg-[#A78BFA]/20 text-[#1E1B2E] text-xs font-semibold px-2 py-0.5 rounded">Tag</span>
  <h2 class="text-base font-semibold text-[#1E1B2E] mt-2">Card Heading</h2>
  <p class="text-sm text-[#5B586E] mt-1">Supporting summary.</p>
</article>
```

---

## 4. Drop-In CSS Tokens (`tokens.css` & Tailwind v4)

Paste into `src/index.css` (or `styles/tokens.css`) in any new web project:

```css
@import "tailwindcss";

/* Optional Tailwind v4 semantic utilities (enables bg-brand-primary, text-brand-ink, etc.) */
@theme {
  --color-brand-canvas: #f9f8fc;
  --color-brand-surface: #f3f2f7;
  --color-brand-paper: #ffffff;
  --color-brand-border: #e4e2ec;
  --color-brand-ink: #1e1b2e;
  --color-brand-primary: #43307a;
  --color-brand-accent: #6d4cc2;
  --color-brand-highlight: #fde68a;
  --color-brand-highlight-muted: #a78bfa;
  --color-brand-muted: #5b586e;
  --color-brand-hover-tint: #f5f3ff;
  --color-brand-card-hover: #faf9ff;
}

@layer base {
  :root {
    --brand-canvas: #f9f8fc;
    --brand-surface: #f3f2f7;
    --brand-paper: #ffffff;
    --brand-border: #e4e2ec;
    --brand-ink: #1e1b2e;
    --brand-primary: #43307a;
    --brand-accent: #6d4cc2;
    --brand-highlight: #fde68a;
    --brand-highlight-muted: #a78bfa;
    --brand-muted: #5b586e;
    --brand-hover-tint: #f5f3ff;
    --brand-card-hover: #faf9ff;
    --brand-shadow-cta: 0 4px 12px rgba(67, 48, 122, 0.22);
    --brand-shadow-card: 0 4px 14px rgba(67, 48, 122, 0.08);
    --status-success: #15803d;
    --status-warning: #b45309;
    --status-error: #b91c1c;
  }

  html,
  body {
    background-color: var(--brand-canvas);
    color: var(--brand-ink);
    font-family: "Segoe UI", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  .tabular-nums {
    font-variant-numeric: tabular-nums;
  }
}

@media (prefers-reduced-motion: reduce) {
  html {
    scroll-behavior: auto !important;
  }
  /* Replace spatial transforms with gentle opacity transitions so state feedback stays legible */
  *,
  *::before,
  *::after {
    transition-duration: 120ms !important;
  }
}
```

---

## 5. Applying This Brand to Existing Projects

1. **Inventory existing colors** across CSS, Tailwind config, and UI components:
   ```bash
   grep -rhoE "#[0-9a-fA-F]{3,8}|rgba\([^)]+\)" src/ | sort | uniq -c | sort -rn
   ```
2. **Map by semantic role** (preserving `#15803D`, `#B45309`, `#B91C1C` semantic status colors).
3. **Verify & audit downstream assets** (tests, build, screenshots, `DECISIONS.md` / `README.md`).
4. **One-Shot AI Re-Theme Prompt:**
   > *"This repo is part of my GitHub portfolio showcase. Apply my `portfolio-brand` skill across the UI—audit all hardcoded hex/RGB values and Tailwind brand classes, map them to the Editorial Midnight & Champagne tokens while preserving semantic success/warning/error colors, run tests and build, and list any stale docs or screenshots."*

---

## 6. Cross-Machine Portability

Because `~/.gemini/config/` is machine-local, use any of these three options when working on another computer:

1. **Repo-Level Self-Contained Setup (Zero Setup Per Machine):** Include `AGENTS.md` + `docs/portfolio-brand-guide.md` in each portfolio repository (as done in this repo). Any AI coding tool (Antigravity, Claude Code, Codex, Cursor) automatically discovers `AGENTS.md` as soon as you clone the repo on any machine.
2. **Personal Antigravity Plugin Repo (Recommended for New Projects on Any Machine):** Put `skills/portfolio-brand/SKILL.md` and `rules/portfolio-brand-auto.md` inside a small GitHub repo (e.g., `justindevwork/portfolio-brand-plugin`) with a `plugin.json` manifest—then on any new machine, install or clone it once into `~/.gemini/config/plugins/` (or sync `~/.gemini/config/` via a private dotfiles repo) to get full auto-triggering across all future projects.
3. **GitHub Template Repository:** Create a `portfolio-starter` GitHub template repo containing `AGENTS.md`, `docs/portfolio-brand-guide.md`, and `tokens.css` so every new portfolio repo starts pre-branded out of the box.
