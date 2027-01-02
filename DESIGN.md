---
name: "PlanCheck — Australian Paraplanning QA Simulator"
description: "Calm, high-legibility paper-and-ink compliance review workspace with three-edition semantic token isolation."
colors:
  plum-indigo: "#43307a"
  iris-violet: "#6d4cc2"
  midnight-ink: "#1e1b2e"
  champagne-gold: "#fde68a"
  lilac-mist: "#a78bfa"
  slate-muted: "#5b586e"
  paper: "#ffffff"
  whisper-canvas: "#f9f8fc"
  cool-surface: "#f3f2f7"
  hairline-border: "#e4e2ec"
  hover-tint: "#f5f3ff"
  card-hover: "#faf9ff"
  status-pass: "#15803d"
  status-pass-surface: "#f0fdf4"
  status-warning: "#b45309"
  status-warning-surface: "#fffbeb"
  status-error: "#b91c1c"
  status-error-surface: "#fef2f2"
typography:
  score-display:
    fontFamily: '"Segoe UI", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif'
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.2
    fontFeature: '"tnum"'
  hero-title:
    fontFamily: '"Segoe UI", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif'
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  section-heading:
    fontFamily: '"Segoe UI", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif'
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.375
  pane-heading:
    fontFamily: '"Segoe UI", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif'
    fontSize: "0.875rem"
    fontWeight: 600
    lineHeight: 1.4
  clause-body:
    fontFamily: '"Segoe UI", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif'
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.65
  body:
    fontFamily: '"Segoe UI", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif'
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  ui-meta:
    fontFamily: '"Segoe UI", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif'
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.4
  micro-stamp:
    fontFamily: '"Segoe UI", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif'
    fontSize: "0.6875rem"
    fontWeight: 600
    lineHeight: 1.25
rounded:
  sm: "4px"
  md: "6px"
  lg: "8px"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  base: "16px"
  lg: "20px"
  xl: "24px"
  2xl: "32px"
components:
  button-primary:
    backgroundColor: "{colors.plum-indigo}"
    textColor: "{colors.paper}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
  button-primary-hover:
    backgroundColor: "{colors.iris-violet}"
    textColor: "{colors.paper}"
  button-secondary:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.plum-indigo}"
    typography: "{typography.ui-meta}"
    rounded: "{rounded.md}"
    padding: "6px 12px"
  button-secondary-hover:
    backgroundColor: "{colors.hover-tint}"
    textColor: "{colors.iris-violet}"
  button-destructive:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.status-error}"
    typography: "{typography.ui-meta}"
    rounded: "{rounded.md}"
    padding: "6px 12px"
  crm-tab:
    backgroundColor: "transparent"
    textColor: "{colors.slate-muted}"
    typography: "{typography.ui-meta}"
    padding: "8px 14px"
  crm-tab-active:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.midnight-ink}"
    typography: "{typography.ui-meta}"
    padding: "8px 14px"
  scenario-card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.midnight-ink}"
    rounded: "{rounded.lg}"
    padding: "20px"
  scenario-card-hover:
    backgroundColor: "{colors.card-hover}"
  clause-card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.midnight-ink}"
    rounded: "{rounded.md}"
    padding: "16px"
  clause-card-flagged:
    backgroundColor: "{colors.status-error-surface}"
    textColor: "{colors.midnight-ink}"
    rounded: "{rounded.md}"
    padding: "16px"
  clause-card-cleared:
    backgroundColor: "{colors.status-pass-surface}"
    textColor: "{colors.midnight-ink}"
    rounded: "{rounded.md}"
    padding: "16px"
  form-input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.midnight-ink}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
  modal-dialog:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.midnight-ink}"
    rounded: "{rounded.lg}"
    padding: "20px 24px"
---

# Design System: PlanCheck — Australian Paraplanning QA Simulator

## Overview

**Creative North Star: "The Compliance Desk"**

PlanCheck is designed like a well-lit Australian paraplanning desk: a quiet, cool-tinted evidence file on the left and a crisp white Statement of Advice document on the right. Every visual choice serves sustained financial reading and cross-checking—giving trainee paraplanners room to compare Superannuation caps, Centrelink balance sheets, and draft advice clauses without fighting noisy chrome or decorative UI.

In the default Portfolio Edition (**Editorial Midnight & Champagne**), deep Plum-Indigo headers, Iris-Violet interactive states, Midnight Ink utility bars, and dark-surface Champagne Gold eyebrows deliver executive authority while keeping ~90% of the workspace pure white paper and whisper-neutral canvas. Because PlanCheck also ships into Moodle 4.5 LMS environments, every UI component consumes semantic `--sim-*` CSS custom properties resolved at build time via `@theme-tokens` (`src/themes/portfolio.css`, `src/themes/neutral.css`, or a gitignored `src/themes/company.local.css`), ensuring clean brand isolation across editions with zero portfolio hex leakage.

We explicitly reject heavy drop shadows, neon gradients, static pill clutter, and dark-mode dashboard chrome. Status colors are strictly protected for grading and compliance triage, always paired with icons and plain-English labels.

**Key Characteristics:**
- **90 / 10 paper-first workspace:** Crisp white document surfaces paired with whisper-tinted neutral panes keep cognitive focus on client numbers and advice prose.
- **Semantic token architecture:** All components read `--sim-*` tokens (`src/index.css`) so Portfolio, Neutral Corporate, and Company LMS editions swap cleanly at build time.
- **Protected status vocabulary:** Emerald, Amber, and Crimson appear only for pass/warning/error states and clause outcomes, never for decorative branding.
- **Moodle-iframe resilience:** Compact chrome (`48px` top bar, `<= 140px` hub hero), zero external CDNs, and a clean `< 1024px` pane switcher keep the simulator legible inside constrained LMS frames.

## Colors

The canonical Portfolio Edition pairs deep editorial plum and midnight ink with whisper-neutral paper surfaces, leaving Emerald, Amber, and Crimson completely clear for compliance grading.

### Primary
- **Plum-Indigo** (`#43307a`, `--sim-primary`): Primary CTA buttons, Hub hero banner, section and pane headings, active CRM tab underline, and modal top accent bar.
- **Iris-Violet** (`#6d4cc2`, `--sim-accent`): Primary CTA hover fills, interactive card and clause hover borders, active segmented filter pills, unvisited CRM tab indicator dots, and `focus-visible` outlines on light surfaces.

### Secondary
- **Champagne Gold** (`#fde68a`, `--sim-highlight`): Eyebrow labels, icons, and interactive toggles placed strictly on dark Midnight Ink or Plum-Indigo bars (`DisclaimerBanner`, Hub hero eyebrow, Mastery strip, `ToolkitModal` header).
- **Lilac Mist** (`#a78bfa`, `--sim-highlight-muted`): Low-opacity (`15%`–`40%`) subtle metadata badges (`Level 1 · Foundational`), post-review tip callouts, and dark-bar hairline dividers.

### Neutral
- **Midnight Ink** (`#1e1b2e`, `--sim-ink`): Primary body ink, top synthetic disclaimer bar, Hub Mastery sub-strip, and `ToolkitModal` header surface.
- **Slate Muted** (`#5b586e`, `--sim-muted`): Secondary labels, metadata captions, table sub-headers, timestamps, and compliant/cleared subtext.
- **Paper** (`#ffffff`, `--sim-paper`): Draft SOA reading pane, CRM data cards, Scenario Hub cards, modal body, and form inputs.
- **Whisper Canvas** (`#f9f8fc`, `--sim-canvas`): Page background canvas, CRM pane backdrop, table header strips, and inline QA drawer surface.
- **Cool Surface** (`#f3f2f7`, `--sim-crm-surface`): Reserved secondary surface token for inset containers and muted chrome.
- **Hairline Border** (`#e4e2ec`, `--sim-border`): 1px structural dividers across panes, tables, cards, and form controls.
- **Hover Tint** (`#f5f3ff`, `--sim-hover-tint`): Secondary button hover fill, Case Brief strip, rules chips, and Model QA Remediation comparison box.
- **Card Hover** (`#faf9ff`, `--sim-card-hover`): Subtle surface wash when hovering interactive Scenario Hub cards or Draft SOA clauses.

### Semantic Status
- **Compliance Pass** (`#15803d` ink on `#f0fdf4` soft surface): Passed badges, exact-match flags (`+20`), `Cleared` clause state, and saved-draft confirmation.
- **Caution / Partial** (`#b45309` ink on `#fffbeb` soft surface): Wrong-category detections (`+10`), unvisited-tab and zero-flag confirmation banners, storage quarantine alerts, and post-review CRM Modelling audit flags.
- **Breach / Error** (`#b91c1c` ink on `#fef2f2` soft surface): Flagged clauses, missed issues (`0`), incorrect flags (`-10`), liabilities, destructive reset controls, and inline validation errors.

### Named Rules
**The 90 / 10 Paper Discipline Rule.** Keep at least 90% of every workspace screen on Paper (`#ffffff`) and Whisper Canvas (`#f9f8fc`), reserving Plum-Indigo, Iris-Violet, and Champagne Gold for headers, primary actions, active states, and targeted callouts so dense financial tables remain effortless to scan.

**The Dark-Surface Champagne Rule.** Use Champagne Gold (`#fde68a`) exclusively on dark Midnight Ink (`#1e1b2e`) or Plum-Indigo (`#43307a`) surfaces where contrast exceeds `8.8:1`; never render it on Paper or Whisper Canvas.

**The Three-Edition Token Isolation Rule.** Never hardcode portfolio hex values inside `src/ui/` components. All brand surfaces and accents must reference `--sim-*` semantic utilities so `VITE_EDITION=neutral` (`src/themes/neutral.css`: `#1e3a5f` / `#2563eb` / `#0f172a` / `#93c5fd`) and `VITE_EDITION=company` pass automated Zero-CDN and portfolio-hex leak audits.

## Typography

**UI & Document Stack:** `"Segoe UI", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif` (zero-CDN system sans-serif with antialiasing enabled globally in `src/index.css`). Choosing a crisp native sans-serif guarantees instant offline rendering inside locked Moodle SCORM packages and keeps legal/financial prose neutral and legible.

### Hierarchy
- **Score Display** (`600`, `1.875rem` / `30px`, `1.2` line-height, `tabular-nums`): Final percentage score in the post-submission QA Review Results panel.
- **Hero Title** (`600`, `1.25rem`–`1.5rem` / `20px`–`24px`, `1.25` line-height, `-0.025em` tracking): PlanCheck title in the compact Hub hero banner and `RouteNotice` headings.
- **Section Heading** (`600`, `1.125rem` / `18px`, `1.375` line-height): Scenario Hub section headings, Scenario Card titles, and `ToolkitModal` header title.
- **Pane & Group Heading** (`600`, `0.875rem` / `14px`, `1.4` line-height): TopBar brand lockup, CRM/SOA pane titles, SOA section dividers, and Toolkit domain headers.
- **Clause Body** (`400`, `0.9375rem` / `15px`, `1.65` line-height): Draft SOA clause prose inside a `74ch` reading column for sustained compliance reading.
- **Standard Body** (`400`, `0.875rem` / `14px`, `1.5` line-height): Primary buttons, modal checklists, triage matrix rows, and form inputs.
- **UI Meta & Tables** (`500`–`600`, `0.75rem` / `12px`, `1.4` line-height): CRM tables, definition lists, tabs, badges, inline drawer labels, and post-submission audit rationales.
- **Micro Stamp** (`600`, `0.6875rem` / `11px`, `1.25` line-height): Top synthetic disclaimer bar, helper captions, category mapping tags, and the quiet `FY2026–27 · v1.0` footer stamp.

### Named Rules
**The Tabular Numerals Rule.** Apply `.tabular-nums` (`font-variant-numeric: tabular-nums`) to every currency figure, date, age, clause counter, flag tally, attempt count, and percentage score so numbers align vertically across CRM tables and scorecards.

## Layout

PlanCheck uses a full-viewport desktop workspace (`lg:h-screen flex flex-col`) designed for `1366x768` and `1440px+` screens while remaining usable inside Moodle 4.5 iframes.

- **Global Frame:** Stacked `DisclaimerBanner` (`py-1`), `TopBar` (`48px` / `h-12`, `max-w-[1600px]` inner container), optional collapsible `Case Brief` strip, and a `flex-1 min-h-0` main region.
- **Split-Screen Workspace (`>= 1024px`):** Equal 50/50 12-column grid (`lg:grid-cols-12`, `lg:col-span-6` each) separating the independently scrollable `CrmPane` (left, `border-r`) and `SoaPane` (right).
- **Narrow-Viewport Fallback (`< 1024px`):** A sticky two-button pane switcher (`Client CRM (3 Tabs)` / `Draft SOA (X Flagged)`) toggles full-width panes without horizontal overflow.
- **Reading Measure & Hub Grid:** SOA clauses sit inside a centered `max-w-[74ch]` column (`px-5 lg:px-7 py-5`, `space-y-6`). The Scenario Hub sits inside `max-w-6xl`, pairing a Moodle-iframe-safe hero (`<= 140px`) with a 2-column card grid (`grid-cols-1 lg:grid-cols-2 gap-5`).
- **Spacing Rhythm:** Built on a `4px` base grid (`4px`, `8px`, `12px`, `16px`, `20px`, `24px`, `32px`), with compact `12px`–`16px` padding inside CRM tables and `16px`–`20px` padding inside cards and modals.

## Elevation & Depth

PlanCheck relies on **flat tonal layering and 1px hairline borders** (`#e4e2ec`) rather than ambient drop shadows. Contrast between Whisper Canvas (`#f9f8fc`) and Paper (`#ffffff`) establishes hierarchy without visual heaviness.

**Shadow Vocabulary:**
- **Primary CTA Hover (`0 4px 12px var(--sim-shadow-cta)`):** Subtle brand-tinted elevation (`rgba(67, 48, 122, 0.22)` in Portfolio; `rgba(30, 58, 95, 0.22)` in Neutral) on hover without shifting the button hitbox, paired with `active:scale-[0.985]` press feedback.
- **Interactive Card Hover (`0 4px 14px var(--sim-shadow-card)`):** Soft elevation (`rgba(67, 48, 122, 0.08)`) applied only when hovering launchable Scenario Hub cards.
- **Active Control Micro-Shadow (`shadow-xs`):** Minimal separation on active segmented filter buttons and open clause drawers.
- **Modal Dialog (`shadow-xl` over `bg-sim-ink/60` + `backdrop-filter: blur(2px)`):** Reserved strictly for the `ToolkitModal` overlay so the reference job aid cleanly separates from the underlying workspace.

### Named Rules
**The Earned Lift Rule.** Keep static panes, tables, and resting cards completely flat with 1px hairline borders; reserve elevation shadows exclusively for hoverable primary CTAs, interactive launch cards, and modal overlays.

## Shapes

- **Utilitarian Radii:** Small chips, inline badges, and filter buttons use `4px` (`rounded`); buttons, inputs, tabs (top corners), and SOA clause cards use `6px` (`rounded-md`); major containers (`ScenarioHub` hero, scenario cards, summary panels, `RouteNotice`, and `ToolkitModal`) use `8px` (`rounded-lg`); unvisited CRM indicator dots use `9999px` (`rounded-full`).
- **Structural Accents:** Hairline `1px` borders define every container; `ToolkitModal` adds a `4px` top Plum-Indigo accent rule (`border-t-4 border-t-sim-primary`), and active CRM tabs use a `2px` bottom Plum-Indigo underline.

## Components

### Buttons
Crisp, non-wrapping action triggers (`150ms` transitions, `focus-visible` 2px Iris-Violet outline with `2px` offset).
- **Primary CTA (`Submit Review`, `Start Practice Case`, `Save Flag`, `Revise & Retry` / `Retry Scenario`):** `6px` radius, `8px 16px` (or `6px 14px` in compact bars), Plum-Indigo fill (`#43307a`) with white `600`-weight text; hover shifts to Iris-Violet (`#6d4cc2`) with CTA shadow (no vertical button shift so pointer edges never flicker); active presses subtly (`active:scale-[0.985]`).
- **Secondary Outline (`QA Job Aid`, `Export JSON Backup`, `Copy QA Summary`):** `6px` radius, `6px 12px`, Paper fill (`#ffffff`), `1px` Plum-Indigo border and text; hover fills Hover Tint (`#f5f3ff`) with Iris-Violet border/text.
- **Neutral Outline (`Cancel`, `Keep Reviewing`, `Case Brief`, `Start Fresh`):** `6px` radius, Paper fill, Hairline or muted-ink border, Midnight Ink text; hover shifts to Hover Tint + Iris-Violet border.
- **Destructive (`Reset Local Progress`, `Remove Flag`):** Paper fill with Crimson (`#b91c1c`) text and `40%` Crimson border, transitioning to `#fef2f2` soft surface on hover; destructive confirmations happen inline without `window.confirm`.

### Navigation & Filter Controls
Clear, single-row wayfinding that stays scannable at `1024px+`.
- **TopBar (`48px`):** Paper surface with bottom hairline border, truncating `PlanCheck` brand + scenario breadcrumb on the left, non-wrapping contextual actions (`Scenario Hub`, `Case Brief`, `QA Job Aid`, `Flagged: X of 15`, `Submit Review`) on the right.
- **CRM Tabs (`Fact Find`, `Modelling Figures`, `Adviser Brief & File Notes`):** Top-rounded (`6px`) tabs seated on Whisper Canvas; active tab rises to Paper fill with Midnight Ink `600`-weight text and `2px` bottom Plum-Indigo border; unvisited tabs display a `6px` Iris-Violet dot (`rounded-full`).
- **Review Filter Bar (`All`, `Compliance Issues`, `Your Flags`, `Needs Review`):** Segmented pill group inside a Paper container (`1px` border, `4px` padding); active button uses Iris-Violet fill with white text and `shadow-xs`.

### Scenario Hub Cards
Launchable case cards (`8px` radius, `20px` padding) combining scannable metadata with clear progress status.
- **Anatomy:** Top metadata row (Lilac Mist `20%` difficulty badge + experience text + Hover Tint FY rules chip), `18px` Plum-Indigo case title, Advice Areas & clause/flaw count, bottom hairline divider separating pass/attempt status from the primary CTA button.
- **States:** Resting Paper with Hairline Border; hover transitions to Card Hover (`#faf9ff`), Iris-Violet border, soft card shadow, and a `2px` rightward arrow nudge. Roadmap cards (`coming_soon`) render at `85%` opacity with a disabled `Locked` button.

### SOA Clause Cards & Inline QA Drawer
The signature interactive component of PlanCheck: clickable `6px`-radius document cards (`16px` padding) that expand an inline review drawer in place.
- **Pre-Submission States:** Default Paper (`hover:border-sim-accent hover:bg-sim-card-hover`); Open drawer (`border-sim-accent bg-sim-card-hover shadow-xs`); Flagged (soft Crimson border/wash + `Flag` icon + category); Cleared (soft Emerald border/wash + `Check` icon + `Cleared`).
- **Post-Submission States:** Exact match (`+20`, Emerald), Wrong category (`+10`, Amber), Missed issue (`0`, Crimson), Incorrect flag (`-10`, Crimson), or neutral Paper when unrevealed under Progressive Answer Reveal. Includes side-by-side **Your Return Note** (Whisper Canvas) vs. **Model QA Remediation** (Hover Tint) cards when a learner note was entered.
- **Inline Drawer:** Whisper Canvas surface (`16px` padding, top hairline border) housing the `Flag a Compliance Issue` checkbox (`accent-sim-primary`), required 7-category `<select>` with dynamic scope helper + `QA Job Aid` link, optional 3-row `<textarea>` return note, inline Crimson validation alert, and `Cancel` / `Save Flag` (or `Mark Cleared`) actions.

### Form Inputs
Accessible native controls styled to match the Paper-and-Hairline system.
- **Select & Textarea:** `6px` radius, `8px 12px` padding, Paper fill, `1px` Hairline Border, `14px` Midnight Ink text; hover shifts border to Iris-Violet; focus applies a `2px` Iris-Violet outline.

### Pre-Vet QA Reference Toolkit Modal
Overlay reference dialog (`8px` radius, `max-w-4xl`, `max-h-[88vh]`) accessible from any screen without losing draft state.
- **Anatomy:** `4px` top Plum-Indigo accent bar, Midnight Ink header with Champagne Gold eyebrow and high-contrast translucent `Close` button (`focus-visible:outline-sim-highlight`), scrollable Paper body containing the 4-domain checklist with inline category mapping chips (`11px`, Hover Tint fill) and the Red/Amber/Green Severity Triage Matrix table.
- **Accessibility:** Full keyboard focus trap (`Tab` / `Shift+Tab`), initial focus on `Close`, background body-scroll lock, `Escape` dismissal, and focus restoration to the triggering control after unmount.

## Motion & Interaction

PlanCheck uses **Operate-mode restraint**: motion strictly clarifies state, continuity, and feedback without decorative choreography (`src/index.css`).

- **Timing & Easing Tokens:** `--sim-ease-out` (`cubic-bezier(0.16, 1, 0.3, 1)`), `--sim-ease-in` (`cubic-bezier(0.4, 0, 1, 1)`), `--sim-dur-fast` (`140ms`), `--sim-dur-base` (`220ms`), `--sim-dur-panel` (`260ms`). Exits run faster than entrances.
- **Disclosures (`.sim-collapse`):** Smooth CSS Grid `0fr` ↔ `1fr` expand/collapse (zero JS height measurement) with `inert` when closed for **Case Brief**, **How Scoring Works**, **Manage Saved Progress**, and the inline QA drawer's category/note fields.
- **Panel & Feedback Primitives:** `.sim-drawer-enter` (inline QA drawer), `.sim-panel-enter` (CRM tab cross-settle), `.sim-results-enter` (post-submission QA Review Results), `.sim-banner-enter` (shared inline submit confirmation banners), `.sim-status-ack` (`Flagged`, `Cleared`, `Draft saved`, inline validation alerts), and coordinated open/`160ms` exit modal transitions (`.sim-modal-backdrop`, `.sim-modal-panel`).
- **Reduced Motion (`prefers-reduced-motion: reduce`):** Removes spatial transforms, backdrop blur, `grid-template-rows` transitions, and skeleton pulsing while preserving gentle `120ms` opacity-only state transitions so feedback stays legible.

## Do's and Don'ts

### Do:
- **Do** reference `--sim-*` semantic Tailwind utilities (`bg-sim-primary`, `text-sim-ink`, `border-sim-border`) for all brand and neutral styling so `portfolio`, `neutral`, and `company` editions isolate cleanly.
- **Do** pair every semantic status color (`#15803d`, `#b45309`, `#b91c1c`) with an explicit text label and Lucide icon for WCAG 2.1 AA color-blind accessibility.
- **Do** apply `.tabular-nums` to all AUD currency figures, dates, scores, attempt counts, and clause/flag tallies.
- **Do** keep button/control transitions fast (`140ms`–`260ms`), avoid shifting button hitboxes on hover, and honor the intentional opacity-only `@media (prefers-reduced-motion: reduce)` fallback.
- **Do** use inline confirmation banners (`role="alert"`) rather than blocking browser `window.confirm` dialogs.

### Don't:
- **Don't** hardcode portfolio hexes (`#43307a`, `#6d4cc2`, `#fde68a`) inside `src/ui/` components or leaks will fail the `neutral` and `company` SCORM packager audits.
- **Don't** place Champagne Gold (`#fde68a`) text or icons on Paper (`#ffffff`) or Whisper Canvas (`#f9f8fc`) backgrounds.
- **Don't** introduce external font, icon, or script CDNs; all typography and Lucide SVG icons must bundle locally.
- **Don't** add decorative shadows, neon gradients, or static pill clutter to CRM tables or Draft SOA prose panes.
- **Don't** render CRM Modelling `highlightFlag` callouts in the DOM prior to submission or before Progressive Answer Reveal unlocks them.
