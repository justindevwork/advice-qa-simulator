# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary:** Trainee and junior Australian paraplanners and Financial Planning (FP) Admin staff (roughly 3–4 months to 1+ year of experience) practicing Statement of Advice (SOA) compliance pre-vetting before reviewing live client files.
- **Secondary:** L&D trainers and Moodle 4.5 LMS administrators configuring, previewing (`?preview=roadmap`), and rolling over compliance training modules; recruiters and hiring managers evaluating the standalone portfolio demo.
- **Priority rule:** When tradeoffs arise, Moodle learner usability and instructional clarity take precedence over portfolio presentation.

## Product Purpose

PlanCheck (*Australian Paraplanning QA Simulator*) turns passive Australian financial advice compliance training into a repeatable, hands-on pre-vetting sandbox. Learners cross-check a 3-tab client Mini-CRM (**Fact Find**, **Modelling Figures**, and **Adviser Brief & File Notes**) against a 15-clause Draft SOA, flag compliance breaches across 7 canonical Australian advice categories, and submit for deterministic grading and progressive feedback.

Success means learners reliably detect statutory, modelling, and disclosure flaws under realistic review conditions without memorizing answer keys or gaming the scoring system, while LMS admins can deploy and update scenarios reliably across Australian financial years.

## Positioning

Part of the three-app **Advice Ops Training Suite** alongside **PaperTrail** (*FP Admin Operations Simulator*) and **RuleShift** (*FP Simulator Updater*). Unlike slide-deck compliance training or LLM-graded quizzes, PlanCheck is 100% deterministic, zero-CDN, and offline-safe, combining anti-gaming scoring (`+20` exact / `+10` wrong category / `-10` false positive, floor `0%`, pass gate `>= 80%` and `>= 4/5` flaws), 3-stage Progressive Answer Reveal (Attempt 1 counts → Attempt 2 section hints → Attempt 3+ Study Mode), and dual-target deployment (standalone GitHub Pages + Moodle 4.5 Single-SCO SCORM 1.2) with a code-free annual regulatory rollover hook (`window.__RULESHIFT_CARTRIDGE_BUNDLE__`).

## Operating Context

- **Primary runtime:** Desktop split-screen browser workspace embedded inside Moodle 4.5 LMS (`Current window` or `New window`, with split-screen layout designed for viewports `>= 1024px`) or accessed standalone via GitHub Pages.
- **Workflow artifacts:** 3-tab client Mini-CRM, 15-clause Draft SOA with `Cleared` tracking (`Reviewed: X/15`) and optional return notes, built-in plain-English **Pre-Vet QA Reference Toolkit** modal, collapsible `Case Brief` strip, side-by-side Return Note vs. Model QA Remediation review, and iframe-resilient QA summary copy.
- **Regulatory cadence:** Annual Australian financial year rollovers (ATO superannuation caps on 1 July; Services Australia Age Pension indexation on 20 March and 20 September), maintained via RuleShift or static JSON cartridge updates.
- **Assessment posture:** Strictly formative skill-building (client-side JSON scenarios are inspectable in browser DevTools, so not intended for high-stakes proctored exams).

## Capabilities and Constraints

- **Zero-CDN & Zero-Backend:** All assets bundle locally with relative paths (`base: './'`); zero external font/script CDNs, zero backend servers, zero live AI API calls.
- **Manifest-Driven Static Cartridges:** Scenarios load strictly from `./scenarios/manifest.json` and `./scenarios/<file>` against locked `schemaVersion: "1.0"` with zero scenario-specific conditional branching; optional runtime override via RuleShift (`appId: "plancheck"`).
- **URL Routing & Lifecycle States:** Supports `?scenario=<id>` (bypasses Hub for Single-SCO Moodle grading), `?preview=roadmap` (trainer preview of `coming_soon` cases), `?feedback=open` (immediate full feedback unlock), and graceful retirement/error notices for `archived` or unknown IDs.
- **Anti-Spoiler Guard:** CRM Modelling `highlightFlag` markers must remain hidden from the DOM prior to submission.
- **SCORM 1.2 & Persistence Rules:**
  - Strict isolation between SCORM mode (`window.API` present) and standalone `localStorage` mode (never read/write `localStorage` when SCORM is active).
  - Eager draft auto-save with `cmi.suspend_data` strictly `< 1,500` characters, `cmi.core.exit = "suspend"`, and Moodle 4.5 Review Mode guard (`lesson_status="incomplete"` rather than `"failed"` for scores `< 80`, no `<adlcp:masteryscore>`, best-score-wins without downgrading prior `passed`).
  - **Frozen technical identifiers (immutable):** Moodle SCO/manifest IDs (`ITEM_CASE_01`, `ITEM_CASE_02`, `ITEM_HUB`, `ORG_PREVET_QA_*`, `AU_PARAPLANNING_PREVET_QA_*`), `localStorage` keys (`au_paraplanning_prevet_qa_store_v1`, `au_paraplanning_prevet_qa_quarantine_v1`), package name (`au-paraplanning-pre-vet-qa-simulator`), and scenario IDs (`case-01`, `case-02`).
- **Edition Isolation:** Three build editions (`portfolio`, `neutral`, `company`); `neutral` and `company` builds must pass automated Zero-CDN and portfolio-hex leak checks.
- **Open / Future Scope:** `case-03-ai-qa` (Level 3 AI-Assisted Paraplanning & Governance QA) is registered as `coming_soon` for planned v1.1; visual scenario editors/CMS, live AI grading/chat, estate planning, trusts, and NZ content are out of scope for v1.0.

## Brand Commitments

- **Name & Subtitle:** **PlanCheck** — *Australian Paraplanning QA Simulator*.
- **Suite Consistency:** Preserve cross-suite consistency with **PaperTrail** and **RuleShift** under the **Advice Ops Training Suite**.
- **Voice & Terminology:** Plain-English, learner-centric Australian paraplanning language in all visible UI. Keep developer jargon (*Workbench*, *Browser Studio*, *Cartridge*, *SCO*, *JSON Schema*, *Harness*) out of learner-facing screens. Use `"Compliant clause."` rather than `"Clean decoy."` and exam-style scorecard labels (`Correct Flags`, `Wrong Category`, `Missed Issues`, `Incorrect Flags`).
- **Binding Identity References:** The public portfolio edition follows the repository's documented **Editorial Midnight & Champagne** brand posture (`AGENTS.md`, `docs/portfolio-brand-guide.md`) while `neutral` and `company` editions remain strictly isolated from portfolio branding.
- **Mandatory Disclaimer:** All scenarios are 100% synthetic FY2026–27 educational simulations — not financial advice.

## Evidence on Hand

- **Live scenarios (`public/scenarios/`):** Two active v1.0 FY2026–27 cases (`case-01.json` Foundational Mid-Career Accumulators; `case-02.json` Intermediate Pre-Retirement & Age Pension Transition), one archived legacy case (`case-00-fy2526-legacy.json`), and one planned roadmap entry (`case-03-ai-qa`).
- **Automated verification (`scripts/`):** 20-case headless domain/routing eval suite (`run-eval-20.ts`), 8-case Phase 3 SCORM/reveal/draft regression suite (`test-phase3-regressions.ts`), and 3-case RuleShift boot hook suite (`test-ruleshift-boot.ts`).
- **Documentation (`README.md`, `DECISIONS.md`, `docs/portfolio-brand-guide.md`):** Architecture decisions, Moodle 4.5 configuration checklist, and brand guide.
- **Absences (do not fabricate):** No real learner completion telemetry, user testimonials, employer logos, or `docs/preview.png` screenshot currently exist in the repository.

## Product Principles

1. **Learner Clarity Over Chrome:** Keep the workspace focused on cross-checking client evidence against draft advice clauses; avoid jargon, visual clutter, or unnecessary controls that distract from compliance judgment.
2. **Deterministic, Anti-Gaming Learning:** Reward accurate breach detection and penalize scattershot flagging while withholding unrevealed answers until learners earn them through passing or structured retry progression.
3. **Zero-Dependency Deployment Reliability:** Everything must work offline, inside constrained Moodle 4.5 SCORM iframes, and on GitHub Pages subpaths without external CDNs, backend APIs, or broken state transitions.
4. **Suite & Edition Discipline:** Maintain coherent product conventions across the Advice Ops Training Suite while strictly isolating portfolio branding from neutral and company LMS builds.

## Accessibility & Inclusion

- **Standard:** WCAG 2.1 AA contrast and full keyboard navigation across workspace panes, clause flagging drawers, and reference modals.
- **Non-Color Status Cues:** Semantic pass, warning, and error states must always pair color with explicit text labels and icons (never color alone).
- **Numeric Readability & Motion:** Financial figures, scores, and dates use tabular numerals for scannability, and UI transitions respect `prefers-reduced-motion`.
