# Phase 11 — Source coverage audit

Planning status: COVERED. Implementation and verification remain pending. Sources are ROADMAP.md (Phase 11 goal and two success criteria), REQUIREMENTS.md (DESIGN-01), 11-CONTEXT.md (twelve accepted decisions), 11-UI-SPEC.md (approved seven surfaces and 42 states), and 11-RESEARCH.md (native model and transaction constraints).

CONTEXT has twelve accepted bullets without IDs. D-01–D-12 below are traceability aliases in their original order, preserving the approved text and leaving that source unchanged. No new product decision is introduced.

| Source | ID | Required outcome or constraint | Plan coverage | Status |
|---|---|---|---|---|
| GOAL | G-01 | Explore screen ideas as editable mockups alongside reference material. | 11-01–11-09 | COVERED |
| GOAL | G-02 | Create a mockup screen and edit constituent content/arrangement. | 11-01/02/03/04/05 | COVERED |
| GOAL | G-03 | Arrange screens with imported reference images/notes for comparison and discussion. | 11-06 | COVERED |
| REQ | DESIGN-01 | Create editable mockup screens on canvas alongside images and notes. | All nine plans | COVERED |
| CONTEXT | D-01 | Blank desktop/tablet/phone plus editable starter layouts. | 11-03 | COVERED |
| CONTEXT | D-02 | Ordinary editable native objects and existing text/color/size/arrangement controls. | 11-01/02/03/06 | COVERED |
| CONTEXT | D-03 | Screen shell, navigation, panel, button, text input, label, image placeholder. | 11-03 | COVERED |
| CONTEXT | D-04 | One compact Mockups tool, Screens/Components, visual previews and search. | 11-01/03/05/08 | COVERED |
| CONTEXT | D-05 | Empty visible-space insertion where possible, select insertion and one Undo. | 11-01/04/05/07 | COVERED |
| CONTEXT | D-06 | Components target selected mockup screen or explicit Canvas. | 11-04/05/07 | COVERED |
| CONTEXT | D-07 | Screen move carries contents; boundary resize retains component sizes/relative positions. | 11-02 | COVERED |
| CONTEXT | D-08 | Visual editable controls, double-click text and existing styling/arrangement. | 11-01/02/03/06 | COVERED |
| CONTEXT | D-09 | Polished colorful application content. | 11-01/03/05/09 | COVERED |
| CONTEXT | D-10 | Independent component resize, text/formatting preservation, manual arrangement. | 11-02/03/06 | COVERED |
| CONTEXT | D-11 | Existing Templates saves screens/selected components as editable independent copies. | 11-01/06/08 | COVERED |
| CONTEXT | D-12 | Existing permission/collaboration/comments/save/recovery; independent reference images/notes. | 11-02/04/06/07/09 | COVERED |
| RESEARCH | R-01 | Additive optional native marker, existing flavour, no separate data store. | 11-01 | COVERED |
| RESEARCH | R-02 | Snapshot/reopen, native clipboard, duplicate and capture marker proof before expansion. | 11-01 | COVERED |
| RESEARCH | R-03 | Canonical shared immutable catalog, exact digest/revision, finite complete native graphs. | 11-01/03 | COVERED |
| RESEARCH | R-04 | Native preview readiness requires actual thumbnail; serial isolated rendering/cache. | 11-03/05 | COVERED |
| RESEARCH | R-05 | Target identity/geometry/generation recheck before preparation and under reservation. | 11-04 | COVERED |
| RESEARCH | R-06 | Atomic component roots plus exact target membership; old children/properties unchanged. | 11-04 | COVERED |
| RESEARCH | R-07 | Creation plus target structural reservation and one personal-history scope. | 11-04 | COVERED |
| RESEARCH | R-08 | Target-bound digest/receipt; stable uncertain identity; untargeted compatibility. | 11-04/07 | COVERED |
| RESEARCH | R-09 | All resize handles, fixed child geometry, nested leaves translated once, cancel/locks. | 11-02 | COVERED |
| RESEARCH | R-10 | Ordinary-frame regression, shrink/expand over unrelated reference material. | 11-02/06 | COVERED |
| RESEARCH | R-11 | Native group constituent reachability and single parentage. | 11-02/03/04 | COVERED |
| RESEARCH | R-12 | Screen background and constituent export under white/transparent settings. | 11-06 | COVERED |
| RESEARCH | R-13 | Crowded selected screen requires explicit placement choice; no silent retarget. | 11-04 | COVERED |
| RESEARCH | R-14 | Current scope/capability, rejected rollback, malformed graph/size bounds. | 11-04/07 | COVERED |
| RESEARCH | R-15 | Test-first quick feedback, browser graph emissions/history and final full gates. | All; 11-08/09 final | COVERED |
| RESEARCH | R-16 | No new dependency, registry, asset service or migration. | All | COVERED |
| RESEARCH | R-17 | Synthetic public evidence, shared-workspace preservation and existing runtime limits. | All; 11-09 | COVERED |
| UI | E1–E7 | All seven approved surfaces, typography, spacing, palette, exact copy and focus. | 11-03/05/06/08/09 | COVERED |
| UI | 42 state rows | Every individual row mapped in 11-VALIDATION.md (runtime assertion inventory). | 11-08/09 | COVERED |
| UI | Cross-cutting | Keyboard, fullscreen, narrow/zoom, motion, target changes, membership/history and rendered Impeccable review. | 11-02/04/05/08/09 | COVERED |

## Dependencies and file ownership

| Wave | Plans | Needs → creates |
|---|---|---|
| 1 | 11-01 | Existing authenticated template insertion → real Mockups tracer and native marker roundtrip |
| 2 | 11-02, 11-03 | Native tracer → precise gestures; canonical full catalog and coordinated gallery |
| 3 | 11-04 | Geometry/catalog → atomic selected-screen membership transaction |
| 4 | 11-05 | Complete insertion → full gallery state/focus/fullscreen/viewport behavior |
| 5 | 11-06, 11-07 | Full gallery → reuse/export/coexistence; authority and uncertainty proof |
| 6 | 11-08 | Complete behaviors → independent 42-row runtime matrix |
| 7 | 11-09 | All slices → rendered audit and final candidate verification |

Same-wave plans have no modified-file overlap. Browser processes and shared build outputs are a non-file resource constraint: serialize those invocations even when source implementation is parallel. All plans are autonomous under existing user authorization; no new user setup, migration, human gate or approval is introduced. Scope changes and actual blockers retain the existing workflow handling.

The source roadmap retains its approved outcome prose. This plan set uses tracer-first execution without inventing an MVP user story. Calibration returned factor 1, sample_count 0, confidence low; every estimate reports its unadjusted raw projection explicitly.

## Exclusions retained from approved scope

Expanded wireframe/icon catalog (999.1), interactive prototype navigation, automatic responsive layout, MCP creation, Plane integration and excluded ClickUp imports remain outside this phase. Earlier user-approved verification deferrals remain governed by the existing roadmap/state; this audit neither closes them nor extends them to new Phase 11 failures.
