---
milestone: v1
audited: 2026-12-18
status: gaps_found
revision: bc3fd7a
scores:
  requirements: 32/42
  additional_requirements: 11/11
  phases: 16/17
  integration: 5/5
  flows: 5/5
gaps:
  requirements:
    - id: MIND-01
      status: partial
      phase: "02"
      claimed_by_plans: ["02-01", "02-02", "02-03", "02-04", "02-05", "02-06", "02-07", "02-09"]
      completed_by_plans: []
      verification_status: passed
      evidence: "Verified by the requirement table. Summary completion keys empty."
    - id: MIND-02
      status: partial
      phase: "02"
      claimed_by_plans: ["02-01", "02-02", "02-03", "02-04", "02-05", "02-06", "02-09"]
      completed_by_plans: []
      verification_status: passed
      evidence: "Verified by the requirement table. Summary completion keys empty."
    - id: MIND-03
      status: partial
      phase: "02"
      claimed_by_plans: ["02-01", "02-03", "02-04", "02-05", "02-06"]
      completed_by_plans: []
      verification_status: passed
      evidence: "Verified by the requirement table. Summary completion keys empty."
    - id: MIND-04
      status: partial
      phase: "02"
      claimed_by_plans: ["02-01", "02-02", "02-05", "02-06", "02-07", "02-08", "02-09"]
      completed_by_plans: []
      verification_status: passed
      evidence: "Verified by the requirement table. Summary completion keys empty."
    - id: TPL-01
      status: unsatisfied
      phase: "10"
      claimed_by_plans: ["10-06", "10-07", "10-11", "10-12"]
      completed_by_plans: []
      verification_status: gaps_found
      evidence: "Historical gaps retained under scoped user acceptance."
    - id: TPL-02
      status: unsatisfied
      phase: "10"
      claimed_by_plans: ["10-01", "10-02", "10-03", "10-04", "10-05", "10-06", "10-07", "10-08", "10-09", "10-10", "10-11", "10-12"]
      completed_by_plans: []
      verification_status: gaps_found
      evidence: "Historical gaps retained under scoped user acceptance."
    - id: ROAD-01
      status: unsatisfied
      phase: "10"
      claimed_by_plans: ["10-06", "10-11", "10-12"]
      completed_by_plans: []
      verification_status: gaps_found
      evidence: "Historical gaps retained under scoped user acceptance."
    - id: ROAD-02
      status: unsatisfied
      phase: "10"
      claimed_by_plans: ["10-01", "10-06", "10-07", "10-11", "10-12"]
      completed_by_plans: []
      verification_status: gaps_found
      evidence: "Historical gaps retained under scoped user acceptance."
    - id: DIAG-01
      status: partial
      phase: "12"
      claimed_by_plans: ["12-01", "12-02", "12-03", "12-04"]
      completed_by_plans: []
      verification_status: passed
      evidence: "Phase verifier and integration summary cover these behaviors without a completion key."
    - id: DIAG-02
      status: partial
      phase: "12"
      claimed_by_plans: ["12-01", "12-02", "12-03", "12-04"]
      completed_by_plans: []
      verification_status: passed
      evidence: "Phase verifier and integration summary cover these behaviors without a completion key."
  integration: []
  flows: []
tech_debt:
  - phase: "03-04"
    items: ["Operator identity, accessibility, storage and WebKit checks in 999.3–4 and 999.6–7"]
  - phase: "06-11"
    items: ["Native input, Undo, fullscreen, WebKit recovery and timer cleanup in 999.13 and 999.16–19, 999.21–22"]
  - phase: "15"
    items: ["Firefox launch in 999.24"]
nyquist:
  compliant_phases: [1, 2, 3, 13, 14]
  partial_phases: [4, 9]
  not_validated_phases: [5, 6, 7, 8, 10, 11, 15]
  missing_phases: [12, 16, 17]
  overall: partial
---

# Dalí v1 milestone audit

**Archived by user decision on 2026-12-18.** The [roadmap](v1-ROADMAP.md) (delivery status and deferrals) records 17 of 17 phases accepted within scope. The [requirements register](v1-REQUIREMENTS.md) (42 original requirements and later additions) records 42 of 42 accepted within scope. The 11 additional requirements promoted into Phases 14–17 are counted separately. Plane remains outside this milestone.

## Why the counts differ

The strict audit requires a passed verifier, a matching summary completion entry and a requirement assignment. Of the original 42, 32 meet all three. Six more have behavioral evidence but lack summary completion entries. Four have scoped acceptance over an earlier technical gap. These counts describe evidence coverage. They do not count product defects.

- Mind maps and diagrams have six metadata gaps. The mind map verifier maps all four behaviors to plans, including creation, collapse, layout and formatting. The [diagram integration summary](v1-phases/12-technical-diagram-palettes/12-04-SUMMARY.md) (peer editing, export and template reuse) uses a requirements list. Neither set records the corresponding completion keys.
- The [template acceptance](v1-phases/10-reusable-product-and-roadmap-templates/10-ACCEPTANCE.md#user-approved-scoped-closure--2026-11-14) (November 14 decision) supersedes the opening pending status for scope. The technical verifier retains 70/79 and its original gap status. WebKit recovery, Firefox fullscreen, physical input and the intermittent timer diagnostic remain deferred.
- The user accepted [collaboration](v1-phases/05-real-time-collaborative-editing/05-VERIFICATION.md) with limitations on December 18. The user discarded workload 999.9. All 291 prior nonpasses have passing replays across multiple runs.

## Requirement cross-check

The summary column uses completion declarations only. Each phase link gives the relevant result and scope. Missing verification takes precedence over plan claims.

| Requirement | Evidence | Summary plan IDs | Strict audit |
| --- | --- | --- | --- |
| CAN-01 | [Phase 1](v1-phases/01-editable-canvas-and-image-portability/01-VERIFICATION.md) (verification) | 01-02 | satisfied |
| CAN-02 | [Phase 1](v1-phases/01-editable-canvas-and-image-portability/01-VERIFICATION.md) (verification) | 01-02, 01-03 | satisfied |
| IMG-01 | [Phase 1](v1-phases/01-editable-canvas-and-image-portability/01-VERIFICATION.md) (verification) | 01-03 | satisfied |
| IMG-02 | [Phase 1](v1-phases/01-editable-canvas-and-image-portability/01-VERIFICATION.md) (verification) | 01-04, 01-05 | satisfied |
| IMG-03 | [Phase 1](v1-phases/01-editable-canvas-and-image-portability/01-VERIFICATION.md) (verification) | 01-05 | satisfied |
| MIND-01 | [Phase 2](v1-phases/02-daily-mind-maps/02-VERIFICATION.md) (verification) | — | partial |
| MIND-02 | [Phase 2](v1-phases/02-daily-mind-maps/02-VERIFICATION.md) (verification) | — | partial |
| MIND-03 | [Phase 2](v1-phases/02-daily-mind-maps/02-VERIFICATION.md) (verification) | — | partial |
| MIND-04 | [Phase 2](v1-phases/02-daily-mind-maps/02-VERIFICATION.md) (verification) | — | partial |
| AUTH-01 | [Phase 3](v1-phases/03-okta-and-board-access/03-VERIFICATION.md) (verification) | 03-12 | satisfied |
| BOARD-01 | [Phase 3](v1-phases/03-okta-and-board-access/03-VERIFICATION.md) (verification) | 03-12 | satisfied |
| BOARD-02 | [Phase 3](v1-phases/03-okta-and-board-access/03-VERIFICATION.md) (verification) | 03-12 | satisfied |
| BOARD-03 | [Phase 3](v1-phases/03-okta-and-board-access/03-VERIFICATION.md) (verification) | 03-12 | satisfied |
| BOARD-04 | [Phase 3](v1-phases/03-okta-and-board-access/03-VERIFICATION.md) (verification) | 03-12 | satisfied |
| SAVE-01 | [Phase 4](v1-phases/04-durable-boards-and-recovery/04-VERIFICATION.md) (verification) | 04-16, 04-17 | satisfied |
| SAVE-02 | [Phase 4](v1-phases/04-durable-boards-and-recovery/04-VERIFICATION.md) (verification) | 04-16, 04-17 | satisfied |
| OPS-01 | [Phase 4](v1-phases/04-durable-boards-and-recovery/04-VERIFICATION.md) (verification) | 04-16, 04-17 | satisfied |
| OPS-02 | [Phase 4](v1-phases/04-durable-boards-and-recovery/04-VERIFICATION.md) (verification) | 04-16, 04-17 | satisfied |
| CAN-03 | [Phase 5](v1-phases/05-real-time-collaborative-editing/05-VERIFICATION.md) (scoped acceptance) | 05-09 | satisfied |
| COL-01 | [Phase 5](v1-phases/05-real-time-collaborative-editing/05-VERIFICATION.md) (scoped acceptance) | 05-01, 05-02, 05-09 | satisfied |
| COL-02 | [Phase 5](v1-phases/05-real-time-collaborative-editing/05-VERIFICATION.md) (scoped acceptance) | 05-09 | satisfied |
| COL-03 | [Phase 5](v1-phases/05-real-time-collaborative-editing/05-VERIFICATION.md) (scoped acceptance) | 05-09 | satisfied |
| COL-04 | [Phase 5](v1-phases/05-real-time-collaborative-editing/05-VERIFICATION.md) (scoped acceptance) | 05-01, 05-09 | satisfied |
| MIND-05 | [Phase 5](v1-phases/05-real-time-collaborative-editing/05-VERIFICATION.md) (scoped acceptance) | 05-09 | satisfied |
| FOLLOW-01 | [Phase 6](v1-phases/06-follow-me/06-VERIFICATION.md) (verification) | 06-07 | satisfied |
| COMMENT-01 | [Phase 7](v1-phases/07-entity-comments/07-VERIFICATION.md) (verification) | 07-10 | satisfied |
| TIMER-01 | [Phase 8](v1-phases/08-shared-timer/08-VERIFICATION.md) (verification) | 08-06 | satisfied |
| VOTE-01 | [Phase 9](v1-phases/09-voting/09-VERIFICATION.md) (verification) | 09-11, 09-12 | satisfied |
| VOTE-02 | [Phase 9](v1-phases/09-voting/09-VERIFICATION.md) (verification) | 09-11, 09-12 | satisfied |
| VOTE-03 | [Phase 9](v1-phases/09-voting/09-VERIFICATION.md) (verification) | 09-11, 09-12 | satisfied |
| VOTE-04 | [Phase 9](v1-phases/09-voting/09-VERIFICATION.md) (verification) | 09-11, 09-12 | satisfied |
| TPL-01 | [Phase 10](v1-phases/10-reusable-product-and-roadmap-templates/10-VERIFICATION.md) (verification) | — | unsatisfied |
| TPL-02 | [Phase 10](v1-phases/10-reusable-product-and-roadmap-templates/10-VERIFICATION.md) (verification) | — | unsatisfied |
| ROAD-01 | [Phase 10](v1-phases/10-reusable-product-and-roadmap-templates/10-VERIFICATION.md) (verification) | — | unsatisfied |
| ROAD-02 | [Phase 10](v1-phases/10-reusable-product-and-roadmap-templates/10-VERIFICATION.md) (verification) | — | unsatisfied |
| DESIGN-01 | [Phase 11](v1-phases/11-editable-mockups/11-VERIFICATION.md) (verification) | 11-09 | satisfied |
| DIAG-01 | [Phase 12](v1-phases/12-technical-diagram-palettes/12-VERIFICATION.md) (verification) | — | partial |
| DIAG-02 | [Phase 12](v1-phases/12-technical-diagram-palettes/12-VERIFICATION.md) (verification) | — | partial |
| GANTT-01 | [Phase 13](v1-phases/13-manual-gantt-widget/13-VERIFICATION.md) (verification) | 13-03 | satisfied |
| GANTT-02 | [Phase 13](v1-phases/13-manual-gantt-widget/13-VERIFICATION.md) (verification) | 13-03 | satisfied |
| GANTT-03 | [Phase 13](v1-phases/13-manual-gantt-widget/13-VERIFICATION.md) (verification) | 13-03 | satisfied |
| GANTT-04 | [Phase 13](v1-phases/13-manual-gantt-widget/13-VERIFICATION.md) (verification) | 13-03 | satisfied |
| MCP-01 | [Phase 14](v1-phases/14-ai-agent-canvas-editing-through-an-mcp-server/14-VERIFICATION.md) (verification) | 14-03 | satisfied |
| MCP-02 | [Phase 14](v1-phases/14-ai-agent-canvas-editing-through-an-mcp-server/14-VERIFICATION.md) (verification) | 14-01, 14-03 | satisfied |
| MCP-03 | [Phase 14](v1-phases/14-ai-agent-canvas-editing-through-an-mcp-server/14-VERIFICATION.md) (verification) | 14-03 | satisfied |
| MCP-04 | [Phase 14](v1-phases/14-ai-agent-canvas-editing-through-an-mcp-server/14-VERIFICATION.md) (verification) | 14-02, 14-03 | satisfied |
| MCP-05 | [Phase 14](v1-phases/14-ai-agent-canvas-editing-through-an-mcp-server/14-VERIFICATION.md) (verification) | 14-02, 14-03 | satisfied |
| AST-01 | [Phase 15](v1-phases/15-apply-astryx-design-system/15-VERIFICATION.md) (verification) | 15-01 | satisfied |
| AST-02 | [Phase 15](v1-phases/15-apply-astryx-design-system/15-VERIFICATION.md) (verification) | 15-02 | satisfied |
| IMP-01 | [Phase 16](v1-phases/16-import-exported-dali-and-miro-canvases/16-VERIFICATION.md) (verification) | 16-01 | satisfied |
| IMP-02 | [Phase 16](v1-phases/16-import-exported-dali-and-miro-canvases/16-VERIFICATION.md) (verification) | 16-01 | satisfied |
| SHD-01 | [Phase 17](v1-phases/17-shape-shadow-controls/17-VERIFICATION.md) (verification) | 17-01 | satisfied |
| SHD-02 | [Phase 17](v1-phases/17-shape-shadow-controls/17-VERIFICATION.md) (verification) | 17-01 | satisfied |

## Cross-phase integration and user journeys

The integration score counts the five paths below. Historical phase results retain their original revisions. The current checks used local synthetic boards on the working checkout at the listed revision, including pre-existing changes. They do not certify a clean release build or an operator deployment.

| Connected capabilities | Flow and evidence | Result |
| --- | --- | --- |
| Identity, library, canvas and durable images | [Import checks](../../tests/local-board-import.spec.ts) (private ownership, byte preservation, retry without duplicates, Viewer denial and session expiry) | 36/36 |
| Board creation, templates, selection and access | [Entry checks](../../tests/templates-entry.spec.ts) (create from Roadmap, insert, capture all or selection, cancel on navigation and access loss) | 10/10 |
| Mockups, live editing, comments and facilitation | [Coexistence checks](../../tests/mockups-coexistence.spec.ts) (note editing, two editors moving content, retained comment anchor, timer and voting controls, template gallery and reload) | 4/4 |
| Native shapes, reservations, history and export | [Shape checks](../../tests/classical-shapes.spec.ts) (competing editor and retry), [shadow checks](../../tests/shape-shadow.spec.ts) (persistence, Undo and exported pixels) and [export refresh](../../tests/export-refresh.spec.ts) (authorization, cancellation and scale) | 42/42 across Chromium and WebKit in the preceding Phase 17 run |
| Collaboration, permissions and recovery | [Functional replays](v1-phases/05-real-time-collaborative-editing/05-09-REGRESSION-RETRY.md) cover history, recovery and access. Capacity is outside the accepted scope. | 72/72 matrix cases |

The first three rows ran together in the production build on Chromium and WebKit. The complete serialized server suite passed 787/787. Both TypeScript checks, 694 client tests, production compilation and 25 Astryx checks passed in the preceding Phase 17 run. Firefox startup remains under 999.24.

## Coverage and disposition

- The validation files for Phases 1–3, 13 and 14 report validated and compliant. Phases 4 and 9 report partial compliance. Phases 5–8, 10, 11 and 15 use other statuses. Phases 12, 16 and 17 lack a separate validation file. This inventory is separate from the phase verification results.
- The [backlog](v1-ROADMAP.md) retains separate operator identity, physical accessibility, browser and storage follow-ups.
- These scores describe recorded evidence on the accepted revisions. GSD separately reports stale verification for Phases 1–4, 6–11 and 13–15 after the Phase 5 checkpoint. Phases 5, 12, 16 and 17 currently pass that freshness check. All 122 plans have summaries.
- The user approved the verification override. All 15 items below remain in the [live backlog](../ROADMAP.md#backlog).

## Open artifact audit

🔴 Debug Sessions (1 open)
   • 06-acceptance-polish [verified-with-native-platform-limits]

🔴 UAT Gaps (1 phases with incomplete UAT)
   • Phase 03: 03-UAT-REVIEW.md [unknown] — 0 pending scenarios

🔴 Verification Gaps (1 unresolved)
   • Phase 10: 10-VERIFICATION.md [gaps_found]

🟡 Quick Tasks (6 incomplete)
   • workshop-templates-and-mockup-controls (20261128) [unknown]
   • 260915-canvas-interactions [unknown]
   • 260915-topic-editing-new-board [unknown]
   • 260928-local-board-lifecycle [unknown]
   • 260928-save-status-and-font-controls [unknown]
   • 261128-teo-swimlane-insertion-and-containment-and-u [unknown]

🟡 Pending Todos (2 pending)
   • 2026-10-30-require-visual-ux-audits-before-closure.md [planning]
     ## Problem
   • 2026-12-14-enhance-dali-with-animations-and-custom-icons.md [ui]
     ## Problem

🔵 Unimplemented Seeds (1 pending)
   • SEED-003 [dormant] — SEED-003: Dali brand assets and naming

🔵 Deferred Items (3 unresolved)
   • Phase 01: Deferred observations  - **Inherited dependency advisory:** The maintained build's npm audit reports zero high/critical findings and eleven moderate affected dependency nodes propagated from BlockSuite data-view's nested Vitest 3.2.7 / mocker. The underlying advisory is GitHub Advisory Database [GHSA-82fw-gwwq-j7x9](https://github.com/advisories/GHSA-82fw-gwwq-j7x9) (redirect-mock path traversal). The direct runner is patched Vitest 4.1.11. BlockSuite remains pinned at the approved 0.22.4; a dependency override or editor migration needs a separate compatibility review. No assertion of universal non-applicability is made. - **Runtime engine declaration:** Inherited `@blocksuite/icons@2.2.17` declares Node `>=18.19.0 <23.0.0`; verification used Node 26.7.0 and npm 11.19.0. npm warns about the declaration despite passed local checks. Reconcile the supported runtime before CI/release infrastructure is selected. - **Build size:** The inherited editor and syntax-highlighting chunks exceed Vite's 500 kB warning threshold. Future performance work should measure user-facing load costs before changing chunk boundaries.
   • Phase 02: Phase 2 Deferred Verification Items  - Resolved in 02-06 (`fb59597`): board-copy Redo waits for Saved locally before reload; all exact durable-copy assertions pass in the 604-case gate. - Resolved in 02-06 (`7e79f9f`): the ordinary shape failure came from a 66px stale native pointer/viewport origin after header layout. Both origins refresh before input; the regression asserts requested drawing position, measured editing position, exact Synthetic shape text and reload. All four projects pass. - Remaining native OS input and magnification evidence is recorded in WINDOWS.md and 02-06-SUMMARY.md for phase verification.
   • Phase 03: Deferred Items  - Existing nested BlockSuite Vitest dependency has the moderate advisory [GHSA-82fw-gwwq-j7x9](https://github.com/advisories/GHSA-82fw-gwwq-j7x9), reported through eleven package entries. The new access dependency tree has no reported high/critical advisory. Preserve approved canvas pins; resolve the existing nested tool dependency in a separately scoped change. status: open - Existing BlockSuite icons engine range excludes the current verification runtime. Static checks, native SQL smoke, 79 unit cases and the production build pass; supported deployment-runtime acceptance remains later work. status: open

---

**15 items acknowledged and carried forward.**
