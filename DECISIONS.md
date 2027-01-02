# Architectural & Product Decisions — PlanCheck (Australian Paraplanning QA Simulator)

**Tier:** Production Tool (Local-First + SCORM 1.2 Dual-Target)  
**Cartridge Schema Version:** `"1.0"` (`public/scenarios/manifest.json`, `case-01.json`, `case-02.json`)  
**Persistence Schema Version:** `1` (`localStorage` store, JSON backup exports, SCORM 1.2 `cmi.suspend_data`)

---

## Core Architecture & Domain Rules

1. **100% Deterministic, Zero-CDN, Zero-API-Key:** No live LLM calls, no backend server, no external font/script CDNs. All assets bundle locally with relative paths (`base: './'`) for offline/intranet Moodle SCORM 1.2 and GitHub Pages subpath compatibility.
2. **Static Cartridge Architecture:** Scenarios load strictly from `./scenarios/manifest.json` and `./scenarios/<file>` against the locked v1.0 canonical schema with zero scenario-specific conditional branching.
3. **URL-Param & Manifest Lifecycle Routing:**
   - Default load renders Scenario Hub (`active` launchable; `coming_soon` hidden from default learner Hub and revealed for trainer preview via `?preview=roadmap`; `archived` strictly hidden).
   - `?scenario=<id>` bypasses Hub directly for Moodle single-activity grading.
   - `?scenario=case-00-fy2526-legacy` (archived) renders a graceful retirement notice + Hub return link (hidden when Single-SCO locked).
   - Unknown/invalid `?scenario=` renders a friendly fallback error + Hub return link (hidden when Single-SCO locked).
4. **Anti-Spoiler CRM Modelling Guard:** `crmTabs.modellingFigures.sections[].highlightFlag` MUST remain hidden from the DOM prior to submission and only surface in post-submission review.
5. **Anti-Gaming Scoring Contract:**
   - Exact-match True Positive (planted flaw + canonical category): `+20` pts
   - Imprecise-category True Positive (planted flaw + wrong category): `+10` pts (still counts toward flaw detection)
   - False Positive (clean decoy flagged): `-10` pts
   - Score floor: `0` (never negative) | Max score: `100`
   - Pass gate: `score >= 80%` AND `detectedFlaws >= 4` (out of 5)
6. **SCORM 1.2 Persistence Contract:** Discover `window.API` across `window`, `window.parent`, and `window.opener`; keep `cmi.suspend_data` strictly `< 1,500` characters (under the 4,096-character SCORM 1.2 ceiling); operate with zero console errors in standalone mode without `window.API`.
7. **Out-of-Scope v1.0 Cuts:** No visual scenario editor/CMS, no live AI grading/chat, no AI-QA traps (v1.1), no estate planning/trusts/NZ content.

---

## Confirmed Build & UX Decisions

1. **Moodle SCORM 1.2 Retry Grading (`best-score-wins`):** Learners get unlimited practice retries while LMS reporting (`cmi.core.score.raw` and `cmi.core.lesson_status`) retains the highest achieved score and never downgrades a prior `passed` status.
2. **Visual Posture & Theme Editions:** Soft cool-neutral CRM pane paired with crisp paper Draft SOA, semantic Emerald/Amber/Crimson paired with explicit text labels + icons, zero static pill clutter, and mandatory `tabular-nums` for all financial figures. All UI components consume semantic `sim-*` Tailwind v4 tokens (`src/index.css` scoped with `@import "tailwindcss" source("../src");`) resolved at build time via `@theme-tokens`:
   - `portfolio` (default): `src/themes/portfolio.css` (Editorial Midnight & Champagne: `#43307A` / `#6D4CC2` / `#FDE68A` over `#1E1B2E`).
   - `neutral` (`VITE_EDITION=neutral`): `src/themes/neutral.css` (corporate slate/blue defaults, zero portfolio hexes).
   - `company` (`VITE_EDITION=company`): gitignored `src/themes/company.local.css` if present, otherwise falls back to `neutral.css` (or fails when `VITE_REQUIRE_BRAND=1` / `--require-brand` is set).
3. **Standalone Data Utilities:** Includes `schemaVersion`-stamped JSON backup export/import, corrupt-blob quarantine with raw export + safe reset, inline-confirmed local progress reset, and a one-click copyable QA Review Summary report after submission.
4. **Submission Ergonomics:** Flagging a clause requires picking 1 of the 7 canonical breach categories before saving; remediation notes are optional; submitting with 0 flagged clauses requires a lightweight inline confirmation (no blocking `window.confirm`).
5. **Suite Naming & Technical ID Separation (`PlanCheck`):** User-facing copy uses the display name **PlanCheck** and plain-English subtitle **Australian Paraplanning QA Simulator**, keeping developer jargon (*Workbench*, *Browser Studio*, *Cartridge*, *SCO*, *JSON Schema*, *Harness*) out of visible learner UI. Existing live technical identifiers remain strictly immutable: Moodle SCORM IDs (`ITEM_CASE_01`, `ITEM_CASE_02`, `ITEM_HUB`, `ORG_PREVET_QA_*`, `AU_PARAPLANNING_PREVET_QA_*`), `localStorage` keys (`au_paraplanning_prevet_qa_store_v1`, `au_paraplanning_prevet_qa_quarantine_v1`), `package.json` package name (`au-paraplanning-pre-vet-qa-simulator`), and scenario IDs (`case-01`, `case-02`).

---

## Phase 3 Hardening & Packaging Decisions

1. **Single-SCO Packaging, Editions & Frozen SCO Identifiers (`scripts/package-scorm.mjs`):**
   - `npm run package:scorm` (default `portfolio`), `npm run package:scorm:neutral` (`--edition=neutral`), and `npm run package:scorm:company` (`--edition=company`, optional `-- --require-brand`) build `dist/`, run a Zero-CDN verification scan, and emit 3 validated Single-SCO SCORM 1.2 ZIPs into `release/`:
     - `release/scorm-case-01-v1.0.zip` → `<item identifier="ITEM_CASE_01" parameters="?scenario=case-01">`
     - `release/scorm-case-02-v1.0.zip` → `<item identifier="ITEM_CASE_02" parameters="?scenario=case-02">`
     - `release/scorm-hub-v1.0.zip` → `<item identifier="ITEM_HUB">` (no `parameters`)
   - In `neutral` and `company` modes, the packager additionally fails if `#43307A`, `#6D4CC2`, or `#FDE68A` appears in any compiled `.html`, `.js`, or `.css` file.
   - Every generated `imsmanifest.xml` enforces exact lowercase `adlcp:scormtype="sco"`, zero `<adlcp:masteryscore>` elements (prevents Moodle 4.5 Review Mode lock), and 1:1 `<file href="..."/>` parity with `dist/`.
   - **Locked Identifier Rule:** `ITEM_CASE_01`, `ITEM_CASE_02`, and `ITEM_HUB` are permanently frozen so future ZIP re-uploads in Moodle never wipe active learner attempt history or gradebook records.
2. **Synchronous SCORM Detection & Single-Activity Hub Lock:**
   - `createScormSession()` is initialized synchronously on mount so `scormActive` and `isScormSingleActivityLocked(scormActive, initialScenarioParam)` are accurate on first render with zero UI flash.
   - When locked inside a Single-SCO Moodle activity (`window.API` present + `?scenario=<id>`), Hub navigation in `TopBar`, `RouteNotice`, `navigateToScenario`, and `popstate` is disabled.
3. **Strict SCORM vs. `localStorage` Isolation:**
   - When `scormActive` is `true`, the app never reads, writes, merges, or listens to `window.localStorage`, preventing draft or score bleed across learners on shared office browsers. Standalone Backup/Restore/Wipe utilities and storage alerts are hidden in SCORM mode.
4. **SCORM 1.2 Return Parsing & Commit/Finish Lifecycle:**
   - `scormAdapter.ts` uses strict `isScormTrue()` (`true | 'true' | '1'`) so SCORM `'false'` string returns are never treated as truthy.
   - `LMSCommit("")` fires synchronously outside React state updaters immediately on submission; `LMSFinish("")` fires strictly once idempotently on `pagehide` and `beforeunload`.
5. **Iframe-Resilient Clipboard Fallback:**
   - `SoaPane` attempts `navigator.clipboard.writeText()`, falls back to `document.execCommand('copy')` via a temporary offscreen `<textarea>` for iframe-restricted Moodle sessions, and finally falls back to a selectable read-only `<textarea>` if both are blocked.
6. **GitHub Pages CI/CD:**
   - `.github/workflows/deploy-pages.yml` builds on Node 20 (`npm ci`, `npm run lint`, `npm run test:eval`, `npm run test:regressions`, `npm run build`), runs a Zero-CDN check over `dist/`, adds `dist/.nojekyll`, and deploys via `actions/deploy-pages@v4`.

---

## Instructional Design & Moodle UX Enhancements (v1.0.x)

1. **Progressive Answer Reveal (`src/core/feedbackPolicy.ts`) & `?feedback=open` Override:**
   - Prevents the Attempt 1 zero-flag spoiler loophole while preserving unlimited retries and best-score-wins grading:
     - **Passed** (`>= 80%` and `>= 4/5`), prior pass (`everPassed`), or `?feedback=open` unlocks full audit feedback, CRM Modelling Audit Flags, and full `Copy QA Summary` immediately.
     - **Failed Attempt 1:** Shows score breakdown, full feedback on correct (`+20`) and incorrect (`-10`) flags, and a category nudge on wrong-category (`+10`) flags; unflagged missed issues and compliant clauses render identically neutral, `Compliance Issues` filter is hidden, CRM Audit Flags stay hidden, and `Copy QA Summary` omits unrevealed answers.
     - **Failed Attempt 2:** Unlocks deduplicated section-level hints derived from missed clauses' SOA sections.
     - **Failed Attempt 3+:** Surfaces an explicit **Show Full Answer Key (Study Mode)** safety-valve button.
2. **SCORM 1.2 Eager Draft Auto-Save & Moodle 4.5 Review Mode Guard (`src/core/scormCodec.ts`, `src/adapters/scormAdapter.ts`):**
   - Commits active drafts (`d: 1`) eagerly on every Save Flag / Remove Flag / Retry with `cmi.core.exit = "suspend"` and `cmi.core.lesson_status = "incomplete"` (never downgrading prior `passed` status). Scores `< 80` also write `lesson_status="incomplete"` (never `"failed"`) so Moodle 4.5 does not lock learners into Review Mode on retries (`REG-08`).
   - Encodes `[clauseId, categoryIndex, optionalBoundedNote]` tuples with notes capped at `60` characters and a 4-stage size-guard fallback strictly under `1,499` characters. Requires Moodle **Force new attempt = `No`** so drafts survive window close/reopen.
3. **RuleShift Runtime Cartridge Boot Hook (`src/utils/ruleshiftCartridgeBoot.ts`):**
   - Optional boot hook allows patched deployments to inject `window.__RULESHIFT_CARTRIDGE_BUNDLE__` (`appId: "plancheck"`) without modifying bundled static files; unpatched or mismatched `appId` payloads fall back cleanly to static `./scenarios/*.json` (`RS-01` to `RS-03`).
4. **Learner-Centric Copy & Workspace Scaffolding:**
   - Plain-English **Pre-Vet QA Reference Toolkit** (`src/core/toolkitData.ts`) with inline 7-category mapping tags; exam-style scorecard labels (`Correct Flags`, `Wrong Category`, `Missed Issues`, `Incorrect Flags`); `"Compliant clause."` feedback replacing `"Clean decoy."`.
   - Added visual `✓ Cleared` clause tracking (`clearedClauseIds` persisted in standalone `localStorage` and sanitized on migration, cleared on submit/retry) + `Reviewed: X/15` counter and `Draft saved` indicator in the Draft SOA header, unvisited CRM tab indicators + pre-submit nudge, inline drawer category scope descriptions + QA Job Aid shortcut, collapsible `Case Brief` strip for Single-SCO sessions, and side-by-side **Your Return Note** vs. **Model QA Remediation** comparison.
5. **UX, Accessibility & Ergonomic Hardening (`v1.0.x`):**
   - **Revise & Retry vs. Start Fresh (`src/core/scoring.ts`):** Failed attempts default to **Revise & Retry**, preserving `lastSubmittedFlags` and return notes so learners can refine their pre-vet instead of retyping from scratch; **Start Fresh** clears all flags for a blank attempt.
   - **Open-Drawer Auto-Flush & Shared Confirmation Banners (`src/ui/SoaPane.tsx`, `src/App.tsx`):** `flushOpenDrawerRef` saves or validates dirty inline drawer edits before switching clauses or submitting. Zero-flag and unvisited-CRM-tab confirmation banners render at workspace level above the split panes (with scroll-into-view and focus) so they remain visible on mobile and from either pane.
   - **Conditional `beforeunload` Guard:** Prompts before closing the browser tab in standalone mode when unsubmitted flags or cleared marks exist.
   - **Keyboard Accessibility & Mobile Layout (`src/ui/CrmPane.tsx`, `src/ui/ToolkitModal.tsx`, `src/ui/TopBar.tsx`, `src/ui/ScenarioHub.tsx`):** CRM tabs support roving `tabIndex` and `ArrowLeft`/`ArrowRight`/`Home`/`End` navigation (plus file-note count badge); `ToolkitModal` adds a `Tab`/`Shift+Tab` focus trap, body scroll lock, and trigger focus restoration; `TopBar` pins the primary CTA on Row 1 on `< 1024px` viewports; Scenario Hub cards use a stretched-link click target.
   - **Operate-Mode Motion Primitives (`src/index.css`):** Added `--sim-ease-out`/`--sim-ease-in` tokens, CSS Grid `0fr` ↔ `1fr` disclosures (`.sim-collapse` with `inert` when closed), crisp enter/status-acknowledgment animations (`.sim-drawer-enter`, `.sim-panel-enter`, `.sim-results-enter`, `.sim-banner-enter`, `.sim-status-ack`), coordinated modal open/`160ms` exit transitions, pointer-safe CTA hover elevation (`active:scale-[0.985]`, no hitbox lift), and an intentional opacity-only `prefers-reduced-motion: reduce` fallback.
