---
phase: 10-reusable-product-and-roadmap-templates
status: in_progress
updated: 2026-11-13
---

# Phase 10 acceptance record

Acceptance remains open for one nondeterministic runtime verification finding and the required physical review. The two confirmed template focus/status defects have been corrected and verified across three engines. Product, UI and storage design decisions are already approved. No new deferral or phase completion has been recorded.

## Automated evidence

The complete baseline remains **376/396 passing**, with 20 failures, zero skips/retries. The first bounded correction was **90/96**, followed by **6/6** prerequisite checks. Final source-bound verification comprises nine passing focused identities, **38/39** other affected cases and **48/48** Chromium UI/interaction cases: **95 passing / one failing across 96 distinct identities**, combined across commands. An unchanged external repeat of the failed WebKit case passed **1/1**, with its original failure retained. All-stage coverage contains 399 identities, including three new restoration cases; it spans several candidate stages and is not a single green phase matrix.

Final complete client: **517/517 in 48 files**. Complete serialized server: **756/756 in 46 files**, retained because later changes affect only browser source/tests. Both final typechecks, production build and whitespace check pass. The final 478-file source inventory is unchanged after all gates.

Final source commit: `3cc549440f74c88120d46c01addbb4c74e4b0f65`, plus the disclosed preserved unrelated working-tree changes. The 478-file inventory is `5beb207bbd2a2ca80f68fe90f66fc8b88fb03fc074f6439532ed0b8c4008cd3a`.

[10-EXECUTION-EVIDENCE.md](10-EXECUTION-EVIDENCE.md) (exact candidate fingerprints, commands and results) and [10-12-EXECUTION.md](10-12-EXECUTION.md) (failure provenance and bounded repairs) preserve the original failures. [10-VERIFICATION.md](10-VERIFICATION.md) (independent 79-truth audit) reports gaps found; [10-SECURITY.md](10-SECURITY.md) (25-threat boundary audit) separates security from functional acceptance. [10-UI-REVIEW.md](10-UI-REVIEW.md) (rendered Impeccable/GSD audit) and [10-VISUAL-REVIEW.html](10-VISUAL-REVIEW.html) (21 fresh synthetic captures) supply visual evidence.

## Corrected automated findings — historical provenance

| Finding | Exact observed boundary | Concrete continuation |
|---|---|---|
| Chromium management completion | `tests/templates-management.spec.ts`, rename/cancel/Unicode/delete scenario: after deletion and empty-list confirmation, the expected focus target is inactive | Coordinate nested modal cleanup with the refreshed-list commit; consume one authorized focus intent after both complete. Reconcile the approved E6 empty-list heading destination with the current test's My templates tab expectation; preserve cancel-to-Actions and next-card behavior. |
| WebKit unknown-save refresh | `tests/templates.spec.ts`, unknown-save reconnect/refresh scenario: original identity/no-duplicate/saved assertions complete, but strict cleanup repeatedly records an interrupted operation-status read | Reproduce the exact original operation ID/digest status request across refresh with request-failure timing; distinguish intentional cancellation from an unhandled lifecycle failure. Keep strict errors and identity assertions. |

Both rows above are corrected. Deletion focus now waits for committed removal before selecting the next/previous card or approved empty-library heading; the original case passes 3/3 engines. Operation requests own their dialog/document lifetime, stale preparation cannot resume a mutation, and late responses cannot publish success. The unchanged unknown-save scenario and new stale-page regression pass 6/6 engines. Their failed RED/intermediate evidence remains in the ledger.

## Remaining runtime verification finding

WebKit's frame/cropped-image scenario passed its template fidelity, independent bytes, reload and image-reset assertions but failed strict context cleanup with one background board `/timer` access-control diagnostic. This remains the sole failed standard case in the final 96-identity repair coverage. One unchanged, instrumented repeat passed; all five observed timer GETs returned 200, including the post-reload read before close. The failure did not recur, its cause remains unproven, and no timer code or error filter was changed. This is an explicit runtime verification limitation requiring disposition, not an approved seventh exception or a claimed fix.

Earlier Chromium insertion-recovery and diagnostic WebKit blob-revocation failures later passed but also retain unproven causes. Further investigation or any scoped acceptance must preserve those limits and the original failed evidence.

## Preserved approved exceptions

- Backlog 999.18: the five exact WebKit refresh-recovery cases documented in [10-09-SUMMARY.md](10-09-SUMMARY.md) (recovery matrix and scoped deferral).
- Backlog 999.19: Firefox template fullscreen closure and downstream unreached assertions documented in [10-11-SUMMARY.md](10-11-SUMMARY.md) (interaction matrix and scoped deferral).
- Existing Phase 5, native/assistive-technology and operator dispositions retain their original scopes.

New failures receive no implied deferral. Their diagnosis, correction or unresolved status must remain explicit in final evidence.

## Native review preparation

A native-review launcher is running outside the repository as a persistent local application with synthetic data and Owner, Editor and Viewer windows. The parent verified all three windows ready, three participants/follow, and the disclosed review-only document-fullscreen control. A fresh stable URL is supplied in the live handoff; runtime addresses and process manifests remain outside public artifacts. No expired historical port is an acceptance target. The helper remains outside product source. The running fixture supplies no physical observations by itself; all checks below remain pending.

| Review | Required observation | Status |
|---|---|---|
| Native fullscreen and physical Escape | Template surface remains usable in document fullscreen; physical Escape dismisses the intended layer and returns focus appropriately | Pending human observation; approved Firefox exception preserved |
| Physical IME | Candidate selection and composition completion preserve intended text and do not prematurely submit or dismiss the template surface | Pending human observation |
| Touch and software keyboard | Intended controls remain reachable, dialogs scroll and input stays visible with the keyboard open | Pending human observation |
| Native browser 200% zoom | Controls, text and dialog scrolling remain usable at actual browser zoom | Pending human observation; automated CSS scaling is separate evidence |

Automated keyboard events, synthetic composition events, viewport sizes and CSS scaling supply supporting evidence only for their measured behavior. A generated report cannot supply the user's physical observations.

## Disposition

No final user acceptance has been recorded. Phase 10 and Plan 10-12 remain open. The nondeterministic timer diagnostic retains its unresolved disposition, and required native observations need the freshly verified environment. Existing approved exceptions retain their exact scopes. The final rendered audit scores GSD 16/24 and Impeccable 14/20, with eight non-blocking warnings and no remaining confirmed task-blocking visual defect.


## 2026-11-14 refinement handoff

The user-requested unified Templates tool and native fullscreen refinements are committed as `93e41e0`, with the verification history committed as `9d00c9b`. Current follow-up evidence: client 517/517; Chromium UI/interaction 48/48; cross-engine template entry 15/15; fullscreen placement/exit 6/6; Firefox/WebKit interaction 11/12 with the same deferred Firefox detail-close failure; affected recovery/management/capture baseline 60/62 followed by capture/access/responsive retry 14/14 after correcting obsolete toolbar test paths; responsive capture rerun 3/3. Type checking passes. These focused results supplement rather than replace the original full-phase failures and limits.

Agent-operated Chrome on macOS demonstrated native fullscreen with the debugging connection detached, hidden application header, collaboration controls at the upper right, visible Escape guidance and native Escape restoration. The unified tool opens both capture and gallery and returns focus to its persistent trigger. These observations supplement the pending user review; physical IME, touch/software keyboard and native browser zoom have no new human disposition.

[10-TOOL-REFINEMENTS-VISUAL.html](10-TOOL-REFINEMENTS-VISUAL.html) (desktop and responsive screenshots, fullscreen provenance and minor duplicate-tooltip clipping) supplements the earlier visual audit. Earlier scores retain their historical scope. A scoped acceptance/deferral question is pending for the latest UI, remaining native checks and unexplained timer-cleanup diagnostic. No response or acceptance is inferred from an autonomous continuation.


## User-approved scoped closure — 2026-11-14

The user accepted: “Accept reviewed scope; defer remaining native checks and timer-cleanup uncertainty; continue”. Phase 10 and Plan 10-12 are complete within that scope. Physical IME, touch/software keyboard, native 200% zoom and the unexplained timer-cleanup diagnostic remain deferred in 999.21. The five WebKit recovery scenarios (999.18) and Firefox detail-close fullscreen scenario (999.19) retain their original scope. All historical failures and verification scores remain evidence; scoped acceptance does not turn them into passes. Next: Phase 11 discussion.
