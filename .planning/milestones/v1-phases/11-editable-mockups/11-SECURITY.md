# Phase 11 security verification

The evidence below identifies the implemented checks for each threat in the approved plans. Final browser outcomes are tracked in the phase execution evidence. A test name here identifies coverage and does not establish a passing run.

| Threat | Control | Evidence to verify |
| --- | --- | --- |
| T-11-01, T-11-05 | Catalog revision, digest and complete native graph determine insertion identity. | Catalog and server insertion tests, native insertion and redo. |
| T-11-02, T-11-13 | Marked frames retain independent descendants through duplicate, clipboard and template reuse. | Native round trips compare identities, geometry, edits and persistence, including an ordinary unmarked frame control. |
| T-11-03, T-11-04 | Screen transforms reserve the entire target set and preserve bounded, unique child membership. | Geometry units and native handle, locked child, cancellation and nested frame cases. |
| T-11-06 | Isolated preview rendering limits work and releases resources. | Catalog preview tests and the delayed, failed and retried gallery preview journeys. |
| T-11-07 through T-11-09 | Targeted writes require server admission, an exact membership delta and a matching operation receipt. | Server insertion tests, concurrent target changes, reservation denial and exact replay checks. |
| T-11-10, T-11-11 | Scoped callbacks and explicit recovery preserve one pending intent through errors and authority changes. | Gallery, access and recovery suites, with board switching and uncertain responses. |
| T-11-12 | Templates and export use existing access and capture filtering. | Reuse, partial capture, independent reference and PNG export checks. |
| T-11-14 through T-11-16 | Access loss stops mutations, clears private state and restricts recovery to the original operation. | Owner, Editor, Viewer, revocation and receipt reconciliation tests. |
| T-11-17, T-11-20 | Matrix rows bind to assertions, browser, source, run, and terminal outcome. | Verifier self-tests reject missing or duplicate rows, failed tests and stale evidence. The explicit native zoom option accepts only four measured partial rows per deferred engine. |
| T-11-18, T-11-19 | Public reports use synthetic content. Raw operational logs stay in ignored local evidence directories. | Inspection of the portable screenshot report and review of the phase artifacts. |
| T-11-SC | The phase uses installed dependencies. | Check package and lockfile changes and review test commands before closure. |

## Independent evidence review

**Historical review before the final run.** The independent final gate inventories **273 cases in eight files** and has no terminal success claim in this review. DESIGN-01 and phase closure remain with the orchestrator. This review changed no product, test, requirement or phase-status file and ran no browser.

The register below expands the approved plan threats individually. “Located” means the implementation and corresponding test assertions were inspected; it does not mean the pending final candidate has passed. Existing scoped results retain their original candidate boundaries.

| Threat | Disposition | Located implementation | Assertion coverage and evidence limit |
| --- | --- | --- | --- |
| T-11-01 | mitigate; located | S1 canonical native composition and S2 exact source validation | T1 rejects unknown built-ins, changed revision/content and mismatched graph; T2 checks complete editable insertion. Final integrated result pending. |
| T-11-02 | mitigate; located | S3 supported marker, native frame store and clipboard remapping; S4 preserves a native clipboard wrapper | T2 marked and ordinary-frame round trips; isolated clipboard/ordinary controls passed 6/6, with 15/15 mind-map clipboard controls in a separate slice. Those slices do not replace the final gate. |
| T-11-03 | mitigate; located | S3 captured transformation closure, model identity/lock checks and reservation coverage | T2 eight handles, locked descendants, peer reservations and cancellation; final current-candidate geometry run pending. |
| T-11-04 | mitigate; located | S5 finite bounds, cycle rejection and unique descendant visitation | Geometry units assert invalid/missing/cyclic closures and retained leaf dimensions. No repeated transform is inferred from visual appearance alone. |
| T-11-05 | mitigate; located | S1 immutable catalog IDs/revisions and shared envelope; S2 canonical digest comparison | Catalog units and T1 exact built-in/source tests; full server suite passed on a preceding candidate, not an assumed final-tree pass. |
| T-11-06 | mitigate; located | S6 serialized preview queue, revision-keyed cache, isolated preview work and URL disposal | T3 delayed/missing/unreadable previews and retry assertions; final UI run remains separate evidence. |
| T-11-07 | mitigate; located | S7 captured same-board target and generation; S2 current actor/write/epoch/reservation admission inside transaction | T1 target authority and complete reservation checks; T4 target changes and current access. |
| T-11-08 | mitigate; located | S2 exact appended root membership, unchanged existing properties, complete created-ID/source checks | T1 rejects old-child removal, unrelated edits, extra roots and wrong native parent. |
| T-11-09 | mitigate; located | S2 target-bound semantic identity, prior-operation replay and transactional rollback | T1 exact destination receipt, mismatched intent and late rollback; T5 verifies durable receipt identity/count. |
| T-11-10 | mitigate; located | S6 single-flight submission, disabled repeated action and retained confirmed IDs; S7 original pending operation | T3 close/reopen and confirmed nonapplication; T5 delayed/held/transient echoes and explicit reconciliation. Earlier recovery failures and their fix are retained. |
| T-11-11 | mitigate; located | S6 mounted/current-scope callback checks and preview cleanup; S8 scope-keyed ephemeral browsing state | T4 held responses after navigation/sign-out; current recovery readiness checks revalidate scope during waiting. |
| T-11-12 | mitigate; located | S9 capture property filtering, selected closure and required-content preview validation; inherited server authorization | T6 missing required content blocks insertion; independent capture/reuse and PNG background/alpha tests. Final candidate regression remains required. |
| T-11-13 | mitigate; located | S7 fresh identity materialization and S3 native clipboard mapping | T2/T6 source/copy independence, source deletion, text edits and reload. Isolated clipboard pass is explicitly scoped above. |
| T-11-14 | mitigate; located | S10 current write/recovery scope and active inhibition; S7 preparation/commit checks; S2 server admission | T4 Viewer/downgrade/offline/reservation/acknowledgement boundaries. A prior Chromium access matrix passed; final cross-engine gate remains pending. |
| T-11-15 | mitigate; located | S7 receipt reconciliation bound to original board/document/epoch/operation; S6 bounded native readiness | T5 original identities, receipt counts, no duplicate replay, target move/delete and nonapplication fencing. Prior recovery 14/14 is historical scoped evidence. |
| T-11-16 | mitigate; located | S8 clears gallery memory on account/board/read loss; S6 rejects stale callbacks | Focused revocation/sign-out passed 6/6 across three engines. The corrected fixture proves the exact original revoked connection before recognizing CONNECTION_EXPIRED; unknown conflicts stay failures. Native editor removal and zero insertion operations are asserted. |
| T-11-17 | mitigate; located | S11 independent row inventory, reporter assertions/annotations, source/run/project binding and terminal test checks | Verifier self-tests passed 17 strict invalid fixtures and 56 narrow deferral checks. Native-zoom deferral is opt-in and cannot turn failed/skipped tests into passes. Final report validation pending. |
| T-11-18 | mitigate; review evidence available | S12 synthetic fixture identities/content and bounded rendered review | Rendered-review owner documents inspected synthetic screenshots. This reviewer did not independently re-open every image. Final publishable artifact privacy review remains necessary. |
| T-11-19 | mitigate; publication check pending | Public-neutral source and summaries; operational reports retained outside publishable artifacts | This document includes no host paths, real identities, credentials or raw requests. The final outgoing/staged artifact review is not established by a test pass. |
| T-11-20 | mitigate; final evidence pending | S11 initial/final source binding; retained failed reports and explicit exception scope | **Open verification obligation:** terminal 273-case report, stable candidate identity, complete 42-row/project validation and precise disposition of any remaining failure. |
| T-11-SC | mitigate; no install | Existing dependency stack; package manifest and lockfile unchanged against the recorded Phase 11 start baseline | Read-only diff confirmed no dependency-file changes. No installation was performed in this review. Any later package change requires the existing legitimacy gate. |

## Evidence interpretation and remaining obligations

The source inspection found implementations for all enumerated controls. It found no additional unmitigated product security defect within this bounded review. That finding is narrower than a completed security acceptance verdict.

The genuine remaining evidence gaps are:

1. **Integrated current-candidate verification:** the prior broad run was interrupted with 112 passed and 148 unrun cases, alongside listed failures. It cannot establish either complete browser coverage or final security acceptance. The replacement 273-case gate remains pending.
2. **Reference-note editing/coexistence confirmation:** a later focused note-owner run recorded 3/6 passing. Corrections and passing unit/static/build results exist, but the latest integrated native-edit/coexistence outcome must come from the new terminal gate. This affects the second DESIGN-01 roadmap truth and D-12; it is not covered by the zoom deferral.
3. **Final evidence/publication integrity:** current matrix binding and the final public-artifact privacy check must be recorded by the orchestrator. No publication was attempted here.

Recorded lower-level results include a preceding full server run of 765/765, an updated client suite of 563/563, and completed static/build commands. They are supporting results for their recorded candidates; this review does not silently transfer them across subsequent source changes. The rendered review reports its bounded audit complete and retains historical findings. Its visual verdict does not override behavioral failures.

## Explicit acceptance limits

The user's native-zoom deferral applies only to actual 200% page zoom in Firefox/WebKit for E2–E5 overflow. Narrow-layout/scroll/action assertions, all other rows and terminal passing tests remain required. Chromium measured native zoom is separate evidence. Physical touch, spoken assistive technology and operating-system accessibility scaling remain explicitly deferred under roadmap 999.22. Earlier actual-provider, runtime and native interaction limits remain in force; no new Phase 11 behavior inherits an unrelated prior exception. No 20-user acceptance campaign was restarted.

## Source and test references

- **S1:** [catalog.ts](../../../../src/mockups/catalog.ts) (canonical six screens and seven components); [template catalog](../../../../src/templates/catalog.ts) (shared built-in resolver and digest).
- **S2:** [insertion.ts](../../../../server/templates/insertion.ts) (validation, target membership, current-authority transaction, receipts and rollback; especially lines 27, 43 and 129 onward).
- **S3:** [frame.ts](../../../../src/mockups/frame.ts) (supported marker, reserved transformations and frame clipboard remapping).
- **S4:** [native-clipboard.ts](../../../../src/canvas/native-clipboard.ts) (native snapshot-preserving HTML compatibility fallback).
- **S5:** [geometry.ts](../../../../src/mockups/geometry.ts) (finite, unique, cycle-safe closure and boundary resize).
- **S6:** [MockupsTool.tsx](../../../../src/mockups/MockupsTool.tsx) (scoped gallery state, previews, insertion and reconciliation).
- **S7:** [native.ts](../../../../src/templates/native.ts) (original pending identity, target capture/admission and native materialization).
- **S8:** [App.tsx](../../../../src/App.tsx) (board/account browse-memory ownership and read-loss clearing).
- **S9:** [capture.ts](../../../../src/templates/capture.ts) (capture filtering and marked-screen closure); [TemplateDetail.tsx](../../../../src/templates/TemplateDetail.tsx) (required-content validation before insertion readiness).
- **S10:** [mutation-guard.ts](../../../../src/canvas/account/mutation-guard.ts) (current write authority, recovery quarantine and presentation inhibition).
- **S11:** [matrix inventory](../../../../tests/mockups-ui-matrix.ts) (42 independent expected truths); [matrix reporter](../../../../tests/mockups-ui-matrix-reporter.ts) (assertion-bound terminal evidence); [matrix verifier](../../../../scripts/verify-mockups-matrix.mjs) (strict validation and narrow explicit zoom deferral).
- **S12:** [rendered review](11-RENDERED-UI-REVIEW.md) (bounded visual observations and retained limitations); [roadmap](../../v1-ROADMAP.md) (999.22 explicit native/physical deferrals).
- **T1:** [server insertion tests](../../../../server/templates/insertion.test.ts) (canonical source, target, authority, rollback and receipt cases); [server template tests](../../../../server/templates/templates.test.ts) (marker admission and rejection).
- **T2:** [native browser tests](../../../../tests/mockups-native.spec.ts) (editing, eight handles, locked descendants, native round trips and ordinary-frame controls).
- **T3:** [gallery UI tests](../../../../tests/mockups-ui.spec.ts) (state, focus, previews, overflow and uncertainty).
- **T4:** [access tests](../../../../tests/mockups-access.spec.ts) (current authority and scope-loss journeys).
- **T5:** [recovery tests](../../../../tests/mockups-recovery.spec.ts) (original identity, receipt, echo and deliberate retry matrix).
- **T6:** [reuse tests](../../../../tests/mockups-reuse.spec.ts) (independent Templates copies, required-content blocking and PNG outputs); [coexistence tests](../../../../tests/mockups-coexistence.spec.ts) (native notes, images, comments and peer history).

## Final integration verdict

The final unchanged-source suite passed all 273 scenarios across the three production browser projects. All 563 client and 765 server tests passed. These results confirm the tested mitigation paths mapped above, including scope loss, uncertain actions, authoritative membership, independent copies, native input and the verifier's rejection cases. Each of the 33 embedded synthetic images was present as a valid PNG. The visual report has no external resources or private host paths. Dependency manifests and the lockfile received no changes from this phase's repairs. The [execution evidence](11-EXECUTION-EVIDENCE.md) records the exact run and its limits.
