# Architectural & Product Decisions — AU Paraplanning Pre-Vet QA Simulator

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
2. **Visual Posture:** Cool slate CRM pane paired with crisp paper Draft SOA, institutional navy/royal accents, semantic Emerald/Amber/Crimson paired with explicit text labels + icons, zero static pill clutter, and mandatory `tabular-nums` for all financial figures.
3. **Standalone Data Utilities:** Includes `schemaVersion`-stamped JSON backup export/import, corrupt-blob quarantine with raw export + safe reset, inline-confirmed local progress reset, and a one-click copyable QA Review Summary report after submission.
4. **Submission Ergonomics:** Flagging a clause requires picking 1 of the 7 canonical breach categories before saving; remediation notes are optional; submitting with 0 flagged clauses requires a lightweight inline confirmation (no blocking `window.confirm`).

---

## Phase 3 Hardening & Packaging Decisions

1. **Single-SCO Packaging & Frozen SCO Identifiers (`scripts/package-scorm.mjs`):**
   - `npm run package:scorm` builds `dist/`, runs a Zero-CDN verification scan, and emits 3 validated Single-SCO SCORM 1.2 ZIPs into `release/`:
     - `release/scorm-case-01-v1.0.zip` → `<item identifier="ITEM_CASE_01" parameters="?scenario=case-01">`
     - `release/scorm-case-02-v1.0.zip` → `<item identifier="ITEM_CASE_02" parameters="?scenario=case-02">`
     - `release/scorm-hub-v1.0.zip` → `<item identifier="ITEM_HUB">` (no `parameters`)
   - Every generated `imsmanifest.xml` enforces exact lowercase `adlcp:scormtype="sco"` and 1:1 `<file href="..."/>` parity with `dist/`.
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
