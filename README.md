# PlanCheck — Australian Paraplanning QA Simulator

[![Live Demo](https://img.shields.io/badge/Launch-Live%20Demo-43307A?style=for-the-badge)](https://justindevwork.github.io/advice-qa-simulator/)
[![SCORM 1.2](https://img.shields.io/badge/LMS-SCORM%201.2%20Ready-2E7D32?style=for-the-badge)](#)
[![FY2026-27](https://img.shields.io/badge/Ruleset-AU%20FY2026--27-455A64?style=for-the-badge)](#)

**PlanCheck** (*Australian Paraplanning QA Simulator*) is a deterministic, browser-based compliance vetting simulator built to give trainee and junior Australian paraplanners hands-on practice spotting Statement of Advice (SOA) defects before working on live client files.

> **For Recruiters & Hiring Managers:** Click **Launch Live Demo** above to test PlanCheck directly in your browser. No login or setup is required. All scenarios use fictional client data and contain zero proprietary or employer-confidential materials.

<!-- Optional: Save a screenshot of the simulator hub at docs/preview.png and uncomment the line below -->
<!-- ![PlanCheck — Australian Paraplanning QA Simulator Preview](docs/preview.png) -->

---

### The Training Problem It Solves
New paraplanners often learn Australian financial advice compliance passively through slide decks and checklists, then struggle to catch subtle advice, strategy, or documentation flaws under real review pressure. This simulator bridges that gap by turning compliance pre-vetting into an interactive, repeatable practice sandbox.

### Key Features
- **Realistic FY2026-27 AU Advice Scenarios:** Manifest-driven scenario library covering everyday paraplanning compliance traps across superannuation, investments, retirement, and client documentation.
- **Built-In Pre-Vet QA Toolkit:** Integrated job aid allowing learners to cross-check advice elements during review without leaving the workspace.
- **Anti-Spoiler Progressive Feedback:** Guides learners toward spotting missed defects on early attempts rather than handing away the full answer key immediately.
- **Moodle LMS & SCORM 1.2 Compatible:** Packaged as a zero-CDN, standalone static web app designed for reliable LMS tracking alongside portable JSON progress backup/restore.

### Built By
**Justin Carlo Yebes** — Training Specialist, Moodle LMS Admin & Australian Paraplanner  
[Portfolio Hub](https://github.com/justindevwork) | [LinkedIn](https://www.linkedin.com/in/justincarloyebes/)

## Portfolio Overview

Trainees act as a pre-vetting QA reviewer cross-checking a 3-tab client CRM (**Fact Find**, **Modelling Figures**, **Adviser Brief & File Notes**) against a 15-clause **Draft Statement of Advice (SOA)**. Learners flag compliance breaches across 7 categories, track verified clauses with `Cleared` markers, submit for deterministic anti-gaming grading (`+20` correct flag, `+10` wrong category, `-10` incorrect flag, minimum score `0%`, pass requirement `>= 80%` and `>= 4/5` issues), receive **Progressive Answer Reveal** feedback (Attempt 1 counts → Attempt 2 section hints → Attempt 3+ Study Mode unlock, or immediate unlock on pass / `?feedback=open`), and practice with unlimited retries without downgrading their highest recorded score.

---

## Quick Start & Local Commands

```bash
npm install
npm run dev               # Local dev server at http://localhost:3000
npm run lint              # Strict TypeScript check (tsc --noEmit)
npm run test:eval         # Run 20-case headless eval suite (EV-01 to EV-20)
npm run test:regressions  # Run Phase 3 SCORM/reveal/draft regression checks (REG-01 to REG-07)
npm run build             # Production static build in dist/ (base: './')
npm run package:scorm     # Build, Zero-CDN scan, and emit 3 Single-SCO ZIPs into release/
```

---

## Architecture Overview

- `public/scenarios/` — Frozen v1.0 static JSON cartridges (`manifest.json`, `case-01.json`, `case-02.json`).
- `src/core/` — Pure deterministic domain logic (zero DOM / zero IO): v1.0 schema validation, `schemaVersion` migration, manifest/URL routing resolver (including `?feedback=open`), progressive answer-reveal policy (`feedbackPolicy.ts`), anti-gaming scoring engine, compact SCORM `suspend_data` codec (`< 1,500` chars with active draft `d: 1` & bounded 60-char notes), spoiler-safe QA summary formatter, and plain-English toolkit data with 7-category mapping.
- `src/adapters/` — SCORM 1.2 API discovery, eager draft auto-save (`cmi.core.exit = "suspend"`), and best-score-wins LMS reporter; mode-isolated `localStorage` adapter (quota guard, corrupt-blob quarantine, JSON backup/restore, wipe); and relative-path static cartridge loader.
- `src/ui/` — Split-screen workspace (3-tab Mini-CRM with unvisited tab indicators and gated `highlightFlag` suppression, clickable Draft SOA with `Cleared` tracking, `Reviewed` counter, inline category helper + Job Aid link, collapsible `Case Brief`, progressive QA Review Results with side-by-side Return Note vs. Model QA Remediation and resilient clipboard copy, Scenario Hub with `?preview=roadmap` trainer preview, and Pre-Vet QA Reference Toolkit modal).
- `scripts/run-eval-20.ts` — 20-case headless domain & routing acceptance suite (`STATUS: PASS | Failed: 0 | Total: 20`).
- `scripts/test-phase3-regressions.ts` — SCORM isolation, Hub-lock, `'false'` return parsing, commit/finish, Progressive Answer Reveal, and SCORM draft auto-save regression suite (`STATUS: PASS | Failed: 0 | Total: 7`).
- `scripts/package-scorm.mjs` — Single-SCO SCORM 1.2 packager generating validated ZIPs in `release/`.

---

## Dual Deployment & Packaging SOP

### 1. GitHub Pages (Standalone Portfolio Demo)
- Automated via [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) on push to `main` or manual `workflow_dispatch` (Node 20, `npm ci`, `npm run lint`, `npm run test:eval`, `npm run test:regressions`, `npm run build`, Zero-CDN verification, `dist/.nojekyll`, and `actions/deploy-pages@v4`).
- `vite.config.ts` uses `base: './'` and `cartridgeLoader.ts` fetches `./scenarios/...` relatively, so deployments work cleanly on both root domains and `/<repo-name>/` subpaths without trailing-slash 404s.
- Learners run in standalone mode (`localStorage` persistence, zero console errors without `window.API`, JSON backup/restore & reset available in Hub).

### 2. Moodle 4.5 LMS (Single-SCO SCORM 1.2 Packages)

Run `npm run package:scorm` to emit three validated Single-SCO ZIPs into `release/`:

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
- [ ] **Compatibility settings → Force completed:** `No` (the simulator explicitly sets `cmi.core.lesson_status` to `incomplete` during drafts and `passed` or `failed` on submit without downgrading prior `passed` status).
- [ ] **Activity completion:** `Show activity as complete when conditions are met` → **Require status:** `Passed` (and **Require minimum score:** `80` if desired).
- [ ] **Smoke test on dummy student account:** Fail Attempt 1 → Retry & Pass Attempt 2 (`>= 80%`) → confirm `Highest grade` / `passed` persists in Moodle Gradebook, Activity Completion turns green, and a subsequent lower practice retry cannot downgrade `passed`.

> **CRITICAL WARNING FOR MAINTAINERS (TEAMMATE #2+):**  
> **NEVER change the frozen technical identifiers** when re-uploading updated ZIPs or deploying updates:
> - **Moodle SCO / Manifest IDs** (`scripts/package-scorm.mjs`): `ITEM_CASE_01`, `ITEM_CASE_02`, `ITEM_HUB`, `ORG_PREVET_QA_*`, `AU_PARAPLANNING_PREVET_QA_*` — changing an `<item identifier="...">` causes Moodle to treat the activity as a new SCO and **wipes active learner attempt history and gradebook tracking**.
> - **Standalone `localStorage` Keys** (`src/adapters/storageAdapter.ts`): `au_paraplanning_prevet_qa_store_v1` and `au_paraplanning_prevet_qa_quarantine_v1` — remain intentionally immutable despite the **PlanCheck** display rename so existing learner progress is preserved.

---

## Maintenance, Legislative Reviews & Known Limits

- **FY2027–28 Legislative Review Date (June 2027):** Review and update all scenario cartridges, statutory citations, and toolkit baselines in **June 2027** ahead of **1 July 2027** ATO superannuation cap/TBC changes (`nextScheduledRegulatoryCheck` in `public/scenarios/manifest.json` also tracks the **20 March 2027** / **20 September 2027** Services Australia Age Pension indexation dates).
- **Updating Cartridges:** Edit or add cartridges strictly matching `schemaVersion: "1.0"`, register them in `public/scenarios/manifest.json`, and re-run `npm run lint && npm run test:eval && npm run test:regressions && npm run package:scorm`.
- **Client-Side JSON Visibility & Formative Use:** Scenario cartridges (`scenarios/*.json`) are static client-side files fetched by the browser, meaning answer keys (`isFlaw`, `highlightFlag`, `feedback`) are inspectable via browser DevTools Network/Sources. Use this simulator strictly for **formative pre-vet skill building**, not high-stakes proctored assessments.
- **Backup & Recovery (Standalone Mode):** Standalone progress is stored locally in browser `localStorage` (`schemaVersion: 1`). Use **Export JSON Backup** on the Hub to transfer progress across browsers. Corrupted local blobs are quarantined automatically with a raw export option. SCORM mode never reads or writes `localStorage`.
- **Scope:** 100% synthetic Australian financial planning training data; zero external CDNs, zero backend servers, zero live AI API calls.

## Part of the Advice Ops Training Suite

- **PaperTrail** — *Australian Financial Planning Admin Simulator*
  - Interactive operations simulator for pre-advice file checks, super rollovers, and implementation compliance QA. ([Live Demo](https://justindevwork.github.io/fpadmin-workflow-sim/))
- **PlanCheck** *(this repo)* — *Australian Paraplanning QA Simulator*
  - Interactive pre-vetting simulator for spotting strategy, modelling, and compliance flaws before advice sign-off. ([Live Demo]([https://github.com/justindevwork](https://justindevwork.github.io/advice-qa-simulator/))
- **RuleShift** *(upcoming)* — *Annual Regulatory Rollover & Safety-Check Tool*
  - Zero-install browser utility for rolling over financial year dates, statutory caps, and validated Moodle SCORM packs.
