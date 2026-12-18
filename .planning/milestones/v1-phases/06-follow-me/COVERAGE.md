# Phase 6 — Source and Planning Coverage

No external API integration: Phase 6 extends Dali's existing authenticated presence transport and pinned native canvas with browser fullscreen; it introduces no external service integration or new SDK dependency.

Sources: [ROADMAP.md](../../v1-ROADMAP.md) (approved Follow Me outcome), [REQUIREMENTS.md](../../v1-REQUIREMENTS.md) (FOLLOW-01), [06-CONTEXT.md](06-CONTEXT.md) (accepted D-01–D-14 and deferrals), [06-RESEARCH.md](06-RESEARCH.md) (source-verified seams and proposed algorithms), and [06-UI-SPEC.md](06-UI-SPEC.md) (approved 24 state pairs).

Covered means assigned to executable tasks, not implemented or verified.

## Multi-source audit

| Source | ID | Feature or constraint | Plan/tasks | Status |
|---|---|---|---|---|
| GOAL | Phase 6 | Follow another participant or presentation, return to independent navigation | 06-02–06-07 | COVERED |
| REQ | FOLLOW-01 | Follow viewport and leave independently | 06-02-01/02, 06-04-02, 06-07 | COVERED |
| CONTEXT | D-01 | Avatar follow any readable participant | 06-02-01, 06-06-01 | COVERED |
| CONTEXT | D-02 | Independent targets; one presenter restriction only in presentation | 06-03-01, 06-04-01 | COVERED |
| CONTEXT | D-03 | Manual pan/zoom detaches before the same gesture | 06-02-02, 06-05-01 | COVERED |
| CONTEXT | D-04 | Following label, Stop, current viewport | 06-02-01, 06-06-01 | COVERED |
| CONTEXT | D-05 | Separate fullscreen Start, editing hidden | 06-04-02 | COVERED |
| CONTEXT | D-06 | Writer presents; Viewer follows/is followed/joins | 06-02-01, 06-04-01/02 | COVERED |
| CONTEXT | D-07 | One current presenter, disabled Start reason | 06-04-01, 06-06-02 | COVERED |
| CONTEXT | D-08 | Invitation/Join, explicit opt-in | 06-04-02, 06-06-02 | COVERED |
| CONTEXT | D-09 | Join requests fullscreen and follows exact presenter | 06-04-02, 06-05-01 | COVERED |
| CONTEXT | D-10 | Editing suppressed, compact Stop/Leave retained | 06-04-02, 06-06-02 | COVERED |
| CONTEXT | D-11 | Native fullscreen exit leaves/stops | 06-05-01, 06-07-02 | COVERED |
| CONTEXT | D-12 | End linked follows, retain view, ordinary independence | 06-05-01/02 | COVERED |
| CONTEXT | D-13 | Disconnect cleanup and explicit re-entry | 06-03-02, 06-05-02 | COVERED |
| CONTEXT | D-14 | Fresh role/session/board/account authority | 06-03-02, 06-04-01, 06-05-02 | COVERED |
| RESEARCH | R-01 | Ephemeral camera fields, exact bounded validation, Viewer source | 06-02-01 | COVERED |
| RESEARCH | R-02 | Native contain mapping, viewScale, clamping and resize | 06-02-01/02 | COVERED |
| RESEARCH | R-03 | Deterministic pinned connection and independent-navigation rank | 06-02-01, 06-03-01 | COVERED |
| RESEARCH | R-04 | Atomic cycle rejection, canonical root rectangle, deduplication | 06-03-01 | COVERED |
| RESEARCH | R-05 | Ephemeral version independent of durable revision | 06-02-01, 06-03-02, 06-04-01 | COVERED |
| RESEARCH | R-06 | Atomic presenter election, idempotency, provisional expiry and stale stop | 06-04-01 | COVERED |
| RESEARCH | R-07 | Every broker retirement path, fresh owner session/role while another user polls | 06-03-01/02, 06-05-02 | COVERED |
| RESEARCH | R-08 | User activation before await, real fullscreen and compensating stale cleanup | 06-04-02, 06-05-01 | COVERED |
| RESEARCH | R-09 | Failed Join preserves ordinary subscription; successful exit stays independent | 06-05-01 | COVERED |
| RESEARCH | R-10 | Safe active-editor completion, save preservation, composable mutation guard | 06-04-02, 06-05-02 | COVERED |
| RESEARCH | R-11 | Connection/authority replacement removes protected UI and keeps neutral recovery | 06-03-02, 06-05-02 | COVERED |
| RESEARCH | R-12 | Installed stack, no packages; supported single-writer topology; no schema change | All plans; 06-04-01 | COVERED |
| RESEARCH | R-13 | Wave 0 test contracts, race barriers and real camera/revision assertions | 06-01 | COVERED |
| RESEARCH | R-14 | Small sequential production projects, native/manual separation and retained Phase 5 limits | 06-07 | COVERED |
| RESEARCH | R-15 | Scoped runtime ownership, strict publication failure/retry, cleanup | 06-02-01, 06-03-02 | COVERED |
| RESEARCH | R-16 | STRIDE authority/payload/replay/retirement threats | T-06-01–T-06-15 across plans | COVERED |

## UI consideration lift

All 24 explicit resolutions are lifted as plain-string `must_haves.truths`; none are backstop or silently dropped. The four shared E4/E5 rows expand to eight element/category pairs.

| Pair | Truth plan | Implementation/test task |
|---|---|---|
| E1 empty | 06-06 | 06-06-01 |
| E1 loading | 06-06 | 06-06-01 |
| E1 error | 06-06 | 06-06-01 |
| E1 populated | 06-02 | 06-02-01 / 06-06-01 |
| E1 partial | 06-02 | 06-02-01 / 06-06-01 |
| E1 overflow | 06-06 | 06-06-01 |
| E1 zero-one-many | 06-02 | 06-02-01 / 06-06-01 |
| E1 long-text | 06-06 | 06-06-01 |
| E2 loading | 06-02 | 06-02-01 / 06-06-01 |
| E2 error | 06-02 | 06-03-02 / 06-06-01 |
| E2 overflow | 06-06 | 06-06-01 |
| E2 long-text | 06-06 | 06-06-01 |
| E3 loading | 06-04 | 06-04-02 / 06-06-02 |
| E3 error | 06-04 | 06-05-01 / 06-06-02 |
| E3 overflow | 06-06 | 06-06-02 |
| E3 long-text | 06-06 | 06-06-02 |
| E4 loading | 06-05 | 06-05-01 / 06-06-02 |
| E4 error | 06-05 | 06-05-01 / 06-06-02 |
| E4 overflow | 06-06 | 06-06-02 |
| E4 long-text | 06-06 | 06-06-02 |
| E5 loading | 06-05 | 06-05-02 / 06-06-02 |
| E5 error | 06-05 | 06-05-02 / 06-06-02 |
| E5 overflow | 06-06 | 06-06-02 |
| E5 long-text | 06-06 | 06-06-02 |

## Dependency and ownership audit

| Plan | Wave | Needs | Creates or expands | Checkpoint |
|---|---|---|---|---|
| 06-01 | 0 | Existing synthetic fixtures and scripts | Seven acceptance/scaffold files | No |
| 06-02 | 1 | Wave 0 test paths | Real avatar/camera tracer and manual detach | No |
| 06-03 | 2 | Working follow controller and wire shape | Pinned graph, canonical chains, every-path cleanup | No |
| 06-04 | 3 | Current camera/connection identity | Authoritative and native Start/Join slice | No |
| 06-05 | 4 | Start/Join and editing inhibition | Late-response/native-exit/access race completion | No |
| 06-06 | 5 | Complete mode transitions | 24-state responsive/accessibility completion | No |
| 06-07 | 6 | Exact candidate and prior evidence | Bounded aggregate and native human acceptance | Yes |

Each task modifies at most five files. Shared transport, controller, native lifecycle and synthetic state fixtures justify serial waves; there is no same-wave ownership overlap. Wave 0 is the explicit test prerequisite; the first production task is the end-to-end tracer. Implementation plans each contain two tasks within the measured 100000-token context budget; their estimates range from 12000 to 34000 tokens and remain below its 50% planning target. Calibration returned factor 1, sample_count 0 and confidence low. Plan 06-03 owns the complete broker retirement subscription; 06-04 consumes that interface and modifies nine files, preserving its complete Start/Join slice.

## Probe assumptions and prohibition recall

No phase SPEC exists. The supplied deterministic edge report contains exactly one item: requirement FOLLOW-01, category `unclassified`, status `unresolved`, verification/resolution/reason null, probe `unclassified — review manually`. It is flagged in 06-02 and remains unresolved. No backstop was substituted.

Recall candidates: forced enrollment, forced re-enrollment, hidden exit, false active status, overwritten viewport, feedback loop, stale callback, unbounded payload, cross-account disclosure, and lost edit. Precision keeps two bespoke participation/control constraints; overwritten viewport, cycles, callbacks, payloads and lost edits belong to engineering tests. Cross-account disclosure is canon security and belongs to `$gsd-secure-phase` and the threat register.

The two kept prohibitions were serialized through `projectProhibitions` into 06-05's `must_haves.prohibitions`, with `status: unresolved`, reasons and no check descriptors. They remain flagged-unverified and may require real human disposition. Counts: one edge surfaced/one flagged; two prohibitions surfaced/two authored; 24 UI pairs surfaced/24 truth predicates authored. Nothing was auto-dismissed.

## Capability contributions

- API-coverage guidance was read verbatim; no external service is added. Browser Fullscreen is a native platform facility.
- Assumption-delta detector returned detected=true, kind=chosen. 06-02 records promote connection as camera identity, with account retained for display grouping.
- Schema-gate scan found no in-scope ORM/schema path; no database push task is applicable.
- Security contribution uses resolved ASVS level 1 and high blocking threshold. Every plan has concrete STRIDE dispositions and a supply-chain row.
- Graph lookup reported disabled; no graph facts are assumed.
- Research is current for the installed native implementation and accepted browser constraints; no new library discovery is required.

## Exclusions and evidence boundary

Phase 5 backlogs 999.9–999.12 remain deferred. Multi-replica deployment, external APIs, new dependencies and durable presentation restoration are outside the accepted phase. Tests prove their exact revision and selected scenarios only. The final human checkpoint is an execution obligation, not a request for renewed approval of accepted product decisions.

## Native disposition update — 2026-10-20

The user explicitly confirmed both descriptor-less participation prohibitions: no automatic enrollment/re-enrollment, and no trapped or falsely active presentation after exit failure. This is direct human disposition, supported by the named native/cancellation/authority regressions. The original serialized unresolved rows above remain historical planning evidence.

The user also passed all four requested native-review groups in the prepared Chromium windows on macOS, with two UI amendments now implemented. That browser/platform scope is recorded in 06-ACCEPTANCE.md. Native Firefox/Safari human observations and the excluded non-Chromium synthetic touch cases are not inferred. The final verifier must dispose FOLLOW-01's unclassified fallback against these accepted outcomes and named behavior tests, preserving remaining platform limits.

Code review CR-01–CR-03 were repaired in e13fe42 and independently re-reviewed as resolved; f69d677 repairs the reproduced Firefox invitation-focus failure. The code review, disposition and UI audit reports retain all findings, including non-blocking visual advisories. No Phase 5 parked item is closed by this update.

## Final verifier disposition — 2026-10-21

The original FOLLOW-01 fallback (`unclassified`, `unresolved`, `verification=null`) is explicitly classified as **behavioral follow/detach plus native-platform human acceptance**. Source tracing establishes the avatar → authenticated connection camera → native viewport path and the synchronous detach-before-navigation path. The verifier independently ran the named D-03 detach test successfully and inspected the current behavioral tests and raw composed client/server/browser results. This disposes the classification ambiguity; it does not grant final requirement acceptance.

**Requirement disposition: human_needed.** The user-confirmed Chromium/macOS review establishes the reported fullscreen, trackpad, zoom, focus and participation outcomes at that review's scope. The final product candidate is `f69d677`, with test-only follow-up `47108b7`; the human review predates the final amendments and lifecycle repairs. Plan 06-07 requires exact-candidate native observations in each supported browser. Native Firefox/Safari observations and final-candidate human confirmation remain outstanding. Physical trackpad is accepted; physical-touch observations remain unreported, with applicability requiring explicit disposition rather than an inferred failure.

Both descriptor-less prohibitions have **explicit human-confirmed disposition**, as recorded in the native disposition above. Current code and cancellation/authority/recovery tests support them; no renewed product-decision approval is required. Their accepted human scope remains distinct from final-candidate native coverage.

The verifier also retains a historical provenance WARNING: Git establishes test-first commits and current runner evidence establishes collection, but original Wave 0 collection/RED output is unavailable to this verification. The exact claim that every file was collected before production is therefore UNCERTAIN. This does not reopen completed implementation; the remaining choice is to supply original evidence or explicitly accept the historical evidence limitation.

See [06-VERIFICATION.md](06-VERIFICATION.md) (goal-backward truth, wiring, evidence and remaining-gate report). Phase 5 backlogs 999.9–999.12 retain their user-deferred status and historical failures.

## User closure decision — 2026-10-21

The user explicitly accepted the scoped prepared-Chromium/macOS human review together with the final automated follow-up, deferred remaining native browser/touch checks, accepted the unavailable original early test-discovery log as a historical evidence limitation, and authorized continuing to Phase 7.

This closes active Phase 6 acceptance on product `f69d677` with test follow-up `47108b7`. The final amendments are accepted through their recorded automated checks; no new human observation of those commits is asserted. Native Firefox/Safari and remaining physical-touch coverage stay unverified in backlog 999.13. The missing original Wave 0 collection/RED output remains unavailable; test-first commits and current collected behavior evidence are preserved, and this historical claim is not relabeled as proved.

This explicit scope amendment supersedes the earlier blocking native-platform/provenance disposition for active Phase 6 completion. Both participation prohibitions remain human-confirmed. Prior failures, the unproven original WebKit metadata-request console error, UI advisories and Phase 5 backlogs 999.9–999.12 retain their recorded scope.

## Verifier acceptance-amendment disposition — 2026-10-21

The final verifier applies the user's explicit acceptance to the two prior UNCERTAIN truths as **PASSED (override)**: native-platform breadth is deferred to 999.13, and unavailable original Wave 0 collection output is an accepted historical limitation. Active Phase 6 verification is **passed: 42/42 including 2 accepted overrides**, with no remaining active human gate. Forty truths retain their established code/behavior evidence. The deferred native checks remain unverified and original historical logs remain unavailable. Product `f69d677` and test `47108b7` are unchanged; this amendment adds acceptance disposition, not new runtime evidence. See [06-VERIFICATION.md](06-VERIFICATION.md) (amended verdict, overrides and refreshed covered-input fingerprint).
