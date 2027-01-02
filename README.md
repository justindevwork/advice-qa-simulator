# PlanCheck — Australian Paraplanning QA Simulator (`v1.0`)

[![Live Demo](https://img.shields.io/badge/Launch-Live%20Demo-43307A?style=for-the-badge)](https://justindevwork.github.io/advice-qa-simulator/)
[![SCORM 1.2](https://img.shields.io/badge/Moodle-SCORM%201.2%20Ready-15803D?style=for-the-badge)](#)
[![FY2026-27](https://img.shields.io/badge/Ruleset-AU%20FY2026--27-1E1B2E?style=for-the-badge)](#)

**PlanCheck** (*Australian Paraplanning QA Simulator*) is a deterministic, zero-CDN, browser-based Statement of Advice (SOA) compliance vetting simulator built to give trainee and junior Australian paraplanners hands-on practice spotting advice, strategy, and documentation defects before working on live client files.

It is part of the **Advice Ops Training Suite**, alongside [**PaperTrail**](https://justindevwork.github.io/fpadmin-workflow-sim/) (*Australian Financial Planning Admin Simulator* — 7 operational tickets) and [**RuleShift**](https://justindevwork.github.io/ruleshift/) (*FP Simulator Updater* — the companion regulatory rollover and Moodle 4.5 SCORM 1.2 patching workbench that keeps both simulators current across Australian financial years).

> **For Recruiters & Hiring Managers:** Click **Launch Live Demo** above (or run `npm run dev` locally) to test PlanCheck directly in your browser with zero login or backend setup. Launch a case to cross-check a 3-tab client Mini-CRM against a 15-clause Draft SOA, flag compliance breaches across 7 Australian advice categories, and submit for anti-gaming scoring and progressive feedback. All scenarios use 100% synthetic client data and contain zero proprietary or employer-confidential materials.

<!-- Optional: Save a screenshot of the simulator hub at docs/preview.png and uncomment the line below -->
<!-- ![PlanCheck — Australian Paraplanning QA Simulator Preview](docs/preview.png) -->

---

### The Training Problem It Solves
New paraplanners often learn Australian financial advice compliance passively through slide decks and checklists, then struggle to catch subtle statutory, modelling, or disclosure flaws under real review pressure. PlanCheck bridges that gap by turning compliance pre-vetting into an interactive, repeatable 4-step practice sandbox:

1. **Cross-Check Client Evidence** — Inspect the 3-tab Mini-CRM (**Fact Find**, **Modelling Figures**, and **Adviser Brief & File Notes**) alongside the built-in **Pre-Vet QA Reference Toolkit** without leaving the workspace.
2. **Audit the 15-Clause Draft SOA** — Flag compliance breaches across 7 canonical Australian advice categories, mark verified clauses as `Cleared` (`Reviewed: X/15`), and draft return notes for the paraplanner.
3. **Submit for Deterministic Anti-Gaming Grading** — Earn `+20` for exact flags, `+10` for wrong-category detections, and `-10` for false positives (floor `0%`, pass requirement `>= 80%` and `>= 4/5` issues) with unlimited best-score-wins retries.
4. **Learn Without Spoilers** — Receive **Progressive Answer Reveal** feedback (Attempt 1 counts → Attempt 2 section hints → Attempt 3+ Study Mode unlock, or immediate unlock on pass / `?feedback=open`), including side-by-side Return Note vs. Model QA Remediation comparisons.

---

### Part of the Advice Ops Training Suite

PlanCheck was designed as part of a three-app Australian financial planning L&D suite and implements **RuleShift's** `./cartridge-data.js` (`window.__RULESHIFT_CARTRIDGE_BUNDLE__`) runtime boot hook for code-free annual regulatory rollovers:

| App | Role in the Suite | What It Covers | Live Demo |
| :--- | :--- | :--- | :--- |
| **PaperTrail** | *FP Admin Operations Simulator* | 7 Moodle Single-SCO operational cases (pre-advice checks, super rollover & s290-170 NOI sequencing, wrap setup & fee consent, PII/NDB quarantine, product research, insurance QA, OMT & investment bond 125% rule) + linked Day 1 → Day 5 Capstone. | [Launch PaperTrail](https://justindevwork.github.io/fpadmin-workflow-sim/) |
| **PlanCheck** *(this repo)* | *Paraplanning Pre-Vet QA Simulator* | 2 interactive Statement of Advice (SOA) pre-vetting cases (Foundational Mid-Career Accumulators & Intermediate Pre-Retirement / Age Pension Transition) with 3-tab Mini-CRM, 15-clause SOA review, and anti-gaming scoring. | [Launch PlanCheck](https://justindevwork.github.io/advice-qa-simulator/) |
| **RuleShift** | *FP Simulator Updater* | Single-source annual regulatory rollover, compliance/math drift linter, AI-assisted statutory research firewall, and browser-native Moodle 4.5 SCORM 1.2 packager powering both simulators. | [Launch RuleShift](https://justindevwork.github.io/ruleshift/) |

---

### Key Engineering & Instructional Design Highlights

- **Manifest-Driven FY2026–27 AU Advice Cartridges (`public/scenarios/`):** Frozen v1.0 JSON scenarios covering superannuation caps, s947D product replacement, CGT, Age Pension/Centrelink, cashflow modelling, risk profile, and fee reconciliation—with URL routing (`?scenario=`, `?preview=roadmap`, `?feedback=open`) and zero scenario-specific branching.
- **Anti-Gaming Scoring & Progressive Answer Reveal (`src/core/feedbackPolicy.ts`):** Deterministic grading (`+20` / `+10` / `-10`, pass `>= 80%` and `>= 4/5` flaws), anti-spoiler CRM Modelling `highlightFlag` suppression prior to submission, 3-stage progressive reveal that prevents Attempt 1 zero-flag spoiler loopholes, and unlimited best-score-wins retries (**Revise & Retry** preserves prior flags and notes after a failed attempt, alongside **Start Fresh**).
- **Built-In Pre-Vet QA Toolkit & Learner Scaffolding (`src/core/toolkitData.ts`, `src/ui/`):** Plain-English compliance reference modal (keyboard focus-trapped) mapped to all 7 breach categories, persisted `Cleared` clause tracking (`Reviewed: X/15`), auto-flushed inline QA drawers, keyboard-navigable CRM tabs with unvisited indicators, collapsible `Case Brief` strip, side-by-side Return Note vs. Model QA Remediation review, iframe-resilient QA summary copy, and reduced-motion-safe state transitions.
- **Moodle 4.5 SCORM 1.2 Ready & RuleShift Runtime Boot Hook (`src/adapters/scormAdapter.ts`, `src/utils/ruleshiftCartridgeBoot.ts`):**
  - Eager draft auto-save (`cmi.suspend_data` `< 1,500` chars, `cmi.core.exit = "suspend"`), Moodle 4.5 Review Mode guard (`incomplete` instead of `failed`, no `<adlcp:masteryscore>`), strict SCORM vs. `localStorage` isolation, and Single-SCO Hub lock.
  - Implements `window.__RULESHIFT_CARTRIDGE_BUNDLE__` (`appId: "plancheck"`) so **RuleShift** can patch annual ATO/Centrelink rollovers into Moodle ZIPs in-browser without code edits or frozen SCO ID mutation.
- **Three-Edition Brand Isolation (`src/themes/`, `scripts/package-scorm.mjs`):**
  - **Portfolio Edition (`npm run build` / `package:scorm`):** Public *Editorial Midnight & Champagne* theme.
  - **Neutral (`:neutral`) & Internal Company (`:company`) Editions:** Corporate slate/blue defaults or gitignored `src/themes/company.local.css` override, both verified by automated Zero-CDN and portfolio-hex leak audits (`#43307A`, `#6D4CC2`, `#FDE68A`).

### Built By
**Justin Carlo Yebes** — Training Specialist, Moodle LMS Admin & Australian Paraplanner  
[Portfolio Hub](https://github.com/justindevwork) | [LinkedIn](https://www.linkedin.com/in/justincarloyebes/)

---

## Quick Start & Commands

### Prerequisites
- Node.js `20+`

### Common Commands
```bash
npm install
npm run dev               # Local dev server at http://localhost:3000
npm run lint              # Strict TypeScript check (tsc --noEmit)
npm run test:eval         # Run 20-case headless eval suite (EV-01 to EV-20)
npm run test:regressions  # Run Phase 3 SCORM/reveal/draft regression checks (REG-01 to REG-08)
npm run test:ruleshift    # Run RuleShift boot hook checks (RS-01 to RS-03)
npm test                  # Run all 3 test suites (eval + regressions + ruleshift)
npm run build             # Production portfolio build in dist/ (base: './')
npm run build:neutral     # Neutral corporate slate/blue build in dist/ (VITE_EDITION=neutral)
npm run build:company     # Company brand build using src/themes/company.local.css if present
npm run package:scorm          # Build (portfolio), Zero-CDN scan, and emit 3 Single-SCO ZIPs
npm run package:scorm:neutral  # Build (neutral), Zero-CDN + portfolio-hex leak scans, and emit 3 ZIPs
npm run package:scorm:company  # Build (company), Zero-CDN + portfolio-hex leak scans, and emit 3 ZIPs
```

---

## Architecture Overview

- `public/scenarios/` — Frozen v1.0 static JSON cartridges (`manifest.json`, `case-01.json`, `case-02.json`).
- `src/core/` — Pure deterministic domain logic (zero DOM / zero IO): v1.0 schema validation, `schemaVersion` migration, manifest/URL routing resolver (including `?feedback=open`), progressive answer-reveal policy (`feedbackPolicy.ts`), anti-gaming scoring engine, compact SCORM `suspend_data` codec (`< 1,500` chars with active draft `d: 1` & bounded 60-char notes), spoiler-safe QA summary formatter, and plain-English toolkit data with 7-category mapping.
- `src/adapters/` — SCORM 1.2 API discovery, eager draft auto-save (`cmi.core.exit = "suspend"`), and best-score-wins LMS reporter; mode-isolated `localStorage` adapter (quota guard, corrupt-blob quarantine, JSON backup/restore, wipe); and relative-path static cartridge loader (with optional `window.__RULESHIFT_CARTRIDGE_BUNDLE__` runtime override).
- `src/themes/` — Semantic Tailwind v4 CSS token palettes resolved via `@theme-tokens` at build time: `portfolio.css` (default Editorial Midnight & Champagne), `neutral.css` (corporate slate/blue defaults), and optional gitignored `company.local.css` override.
- `src/utils/ruleshiftCartridgeBoot.ts` — Optional runtime boot hook reading `window.__RULESHIFT_CARTRIDGE_BUNDLE__` for **RuleShift**-patched cartridge deployments (`appId: "plancheck"`).
- `src/ui/` — Split-screen workspace (3-tab Mini-CRM with unvisited tab indicators and gated `highlightFlag` suppression, clickable Draft SOA with `Cleared` tracking, `Reviewed` counter, inline category helper + Job Aid link, collapsible `Case Brief`, progressive QA Review Results with side-by-side Return Note vs. Model QA Remediation and resilient clipboard copy, Scenario Hub with `?preview=roadmap` trainer preview, and Pre-Vet QA Reference Toolkit modal).
- `scripts/run-eval-20.ts` — 20-case headless domain & routing acceptance suite (`STATUS: PASS | Failed: 0 | Total: 20`).
- `scripts/test-phase3-regressions.ts` — SCORM isolation, Hub-lock, `'false'` return parsing, commit/finish, Progressive Answer Reveal, SCORM draft auto-save, and Moodle 4.5 Review Mode regression suite (`STATUS: PASS | Failed: 0 | Total: 8`).
- `scripts/test-ruleshift-boot.ts` — RuleShift runtime cartridge boot hook verification suite (`STATUS: PASS | Failed: 0 | Total: 3`).
- `scripts/package-scorm.mjs` — Edition-aware Single-SCO SCORM 1.2 packager (`--edition=portfolio|neutral|company`, `--require-brand`) generating validated ZIPs in `release/` with Zero-CDN and (for `neutral`/`company`) portfolio-hex leak audits.

---

## Dual Deployment & Packaging SOP

### 1. GitHub Pages (Standalone Portfolio Demo)
- Automated via [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) on push to `main` or manual `workflow_dispatch` (Node 20, `npm ci`, `npm run lint`, `npm run test:eval`, `npm run test:regressions`, `npm run build`, Zero-CDN verification, `dist/.nojekyll`, and `actions/deploy-pages@v4`).
- `vite.config.ts` uses `base: './'` and `cartridgeLoader.ts` fetches `./scenarios/...` relatively, so deployments work cleanly on both root domains and `/<repo-name>/` subpaths without trailing-slash 404s.
- Learners run in standalone mode (`localStorage` persistence, zero console errors without `window.API`, JSON backup/restore & reset available in Hub).

### 2. Moodle 4.5 LMS (Single-SCO SCORM 1.2 Packages)

Run `npm run package:scorm:neutral` (clean corporate slate/blue defaults, zero personal portfolio hex leaks) or `npm run package:scorm:company` (loads gitignored `src/themes/company.local.css` if present; append `-- --require-brand` to fail if missing) to emit three validated Single-SCO ZIPs into `release/`. Use `npm run package:scorm` only for the default personal portfolio theme.

Both `neutral` and `company` builds run an automated leak check confirming zero occurrences of `#43307A`, `#6D4CC2`, or `#FDE68A` in any compiled `.html`, `.js`, or `.css` file. Generated manifests omit `<adlcp:masteryscore>` and scores `< 80` report `lesson_status="incomplete"` (never `"failed"`) to prevent Moodle 4.5 Review Mode locks.

| Package File | Frozen SCO Identifier | Launch Target |
| :--- | :--- | :--- |
| `release/scorm-case-01-v1.0.zip` | `ITEM_CASE_01` | Level 1 Foundational (`?scenario=case-01`, Hub locked) |
| `release/scorm-case-02-v1.0.zip` | `ITEM_CASE_02` | Level 2 Intermediate (`?scenario=case-02`, Hub locked) |
| `release/scorm-hub-v1.0.zip` | `ITEM_HUB` | Full Scenario Hub (`index.html`) |

#### Moodle 4.5 SCORM 1.2 Activity Configuration Checklist
Configure each Single-SCO SCORM activity in Moodle 4.5 with:
- [ ] **Package file:** Upload the Single-SCO ZIP (`scorm-case-01-v1.0.zip` or `scorm-case-02-v1.0.zip`).
- [ ] **Appearance → Display package:** `Current window` (or `New window` if theme margins constrain split-screen width below `1024px`).
- [ ] **Grade → Grading method:** `Highest grade` (matches in-app best-score-wins `cmi.core.score.raw`).
- [ ] **Grade → Maximum grade:** `100`.
- [ ] **Attempts management → Number of attempts:** `Unlimited attempts`.
- [ ] **Attempts management → Attempts grading:** `Highest attempt`.
- [ ] **Attempts management → Force new attempt:** `No` (critical so in-progress `cmi.suspend_data` drafts and Attempt 1→2→3 progressive reveal history restore cleanly when learners close and reopen the window).
- [ ] **Compatibility settings → Auto-commit:** `Yes` (recommended alongside the simulator's eager `LMSCommit("")` calls).
- [ ] **Compatibility settings → Force completed:** `No` (the simulator explicitly sets `cmi.core.lesson_status` to `incomplete` during drafts and scores `< 80`, and `passed` at `>= 80%`, without downgrading prior `passed` status).
- [ ] **Activity completion:** `Show activity as complete when conditions are met` → **Require status:** `Passed` (and **Require minimum score:** `80` if desired).
- [ ] **Smoke test on dummy student account:** Fail Attempt 1 → Retry & Pass Attempt 2 (`>= 80%`) → confirm `Highest grade` / `passed` persists in Moodle Gradebook, Activity Completion turns green, and a subsequent lower practice retry cannot downgrade `passed`.

> **CRITICAL WARNING FOR MAINTAINERS (TEAMMATE #2+):**  
> **NEVER change the frozen technical identifiers** when re-uploading updated ZIPs or deploying updates:
> - **Moodle SCO / Manifest IDs** (`scripts/package-scorm.mjs`): `ITEM_CASE_01`, `ITEM_CASE_02`, `ITEM_HUB`, `ORG_PREVET_QA_*`, `AU_PARAPLANNING_PREVET_QA_*` — changing an `<item identifier="...">` causes Moodle to treat the activity as a new SCO and **wipes active learner attempt history and gradebook tracking**.
> - **Standalone `localStorage` Keys** (`src/adapters/storageAdapter.ts`): `au_paraplanning_prevet_qa_store_v1` and `au_paraplanning_prevet_qa_quarantine_v1` — remain intentionally immutable despite the **PlanCheck** display rename so existing learner progress is preserved.

---

## Maintenance, Legislative Reviews & Known Limits

- **FY2027–28 Legislative Rollover via RuleShift (June 2027):** Review and roll over statutory thresholds in **June 2027** ahead of **1 July 2027** ATO superannuation cap/TBC changes (`nextScheduledRegulatoryCheck` in `public/scenarios/manifest.json` also tracks the **20 March 2027** / **20 September 2027** Services Australia Age Pension indexation dates). Trainers can perform the annual rollover and patch Moodle 4.5 SCORM 1.2 ZIPs directly in the browser using [**RuleShift**](https://justindevwork.github.io/ruleshift/) without modifying source code or frozen SCO IDs.
- **Manual Cartridge Updates:** Alternatively, edit or add cartridges strictly matching `schemaVersion: "1.0"`, register them in `public/scenarios/manifest.json`, and re-run `npm run lint && npm test && npm run package:scorm:neutral`.
- **Client-Side JSON Visibility & Formative Use:** Scenario cartridges (`scenarios/*.json`) are static client-side files fetched by the browser, meaning answer keys (`isFlaw`, `highlightFlag`, `feedback`) are inspectable via browser DevTools Network/Sources. Use this simulator strictly for **formative pre-vet skill building**, not high-stakes proctored assessments.
- **Backup & Recovery (Standalone Mode):** Standalone progress is stored locally in browser `localStorage` (`schemaVersion: 1`). Use **Export JSON Backup** on the Hub to transfer progress across browsers. Corrupted local blobs are quarantined automatically with a raw export option. SCORM mode never reads or writes `localStorage`.
- **Disclaimer:** Synthetic FY2026–27 Educational Simulation — Not Financial Advice. Zero external CDNs, zero backend servers, zero live AI API calls.
