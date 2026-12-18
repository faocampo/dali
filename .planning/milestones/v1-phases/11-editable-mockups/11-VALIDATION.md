---
phase: 11
slug: editable-mockups
status: complete
nyquist_compliant: true
wave_0_complete: true
created: 2026-11-15
---

# Phase 11 — Validation architecture

This is the execution contract for DESIGN-01. The final three-browser run passed all 273 cases, with the approved native zoom and physical accessibility limits in backlog 999.22. Existing acceptance limits remain recorded in STATE.md (current phase and deferred verification) and ROADMAP.md (approved sequence and backlog).

## Commands and sampling

Commands run from the repository root with the installed dependencies. Package scripts, browser projects and current insertion/capture baselines were grounded in 11-RESEARCH.md (source inspection and successful baseline tests). New files are created before production mutation in their owning tasks; no pass-with-no-tests flag is permitted.

| Use | Command | Schedule |
|---|---|---|
| Catalog unit feedback | `npm test -- src/mockups/catalog.test.ts` | 11-03 before/after catalog changes |
| Geometry unit feedback | `npm test -- src/mockups/geometry.test.ts` | 11-02/11-04 before/after geometry changes |
| Transaction feedback | `npm run test:server -- server/templates/insertion.test.ts --maxWorkers=1` | 11-04 before/after admission changes |
| Capture regression | `npm test -- src/templates/capture.test.ts` | 11-06 capture changes |
| Client static | `npm run typecheck` | After code-producing task before commit |
| Server static | `npm run typecheck:server` | After server/shared-contract changes before commit |
| Browser slice | Exact tagged command in each PLAN | After its end-to-end capability changes |
| Matrix integrity | `node scripts/verify-mockups-matrix.mjs --self-test` | 11-08, then only after reporter/checker changes |
| Final gate | Exact combined command in 11-09-PLAN.md | Once after final fixes, rerun only invalidated gates |

Unit and focused server commands are the quick feedback path. Browser commands build/start fixture servers and may exceed one minute; their configured timeouts remain intact. Same-wave source work can run concurrently, but browser commands and shared build outputs are serialized. An isolated checkout with its own output directories may use the existing DALI_TEST_PORT_OFFSET; a port offset alone does not isolate build outputs.

## Wave 0 and task verification map

Wave 0 means test-first scaffolding inside the owning vertical slice, not a separate production foundation plan. Each named new suite must exist and fail for the intended absent behavior before its corresponding implementation.

| Task | Required behavior/test | Automated proof | Threat refs |
|---|---|---|---|
| 11-01-01 | Mockups Dashboard insertion, native edit/reopen, complete graph, one history entry | `npm run test:browser -- tests/mockups-native.spec.ts --project=prod --workers=1 --grep @11-01-insert` | T-11-01 |
| 11-01-02 | Marker snapshot/duplicate/clipboard/capture roundtrip; ordinary-frame control | `npm run test:browser -- tests/mockups-native.spec.ts --project=prod --workers=1 --grep @11-01` | T-11-02 |
| 11-02-01/02 | All handles, fixed dimensions/relative offsets, nested descendants once, cancel/reservation | `npm test -- src/mockups/geometry.test.ts`; native browser `--grep @11-02` | T-11-03, T-11-04 |
| 11-03-01/02 | Six screens, seven components, canonical finite graphs and actual editability | `npm test -- src/mockups/catalog.test.ts`; gallery browser `--grep @11-03` | T-11-05 |
| 11-03-03 | Search/tabs/preview/coordination | Gallery browser `--grep @11-03-gallery` | T-11-06 |
| 11-04-01/02 | Exact target membership, reservation, stale target, rollback, idempotency, crowded placement | Server insertion suite; target browser `--grep @11-04` | T-11-07, T-11-08, T-11-09 |
| 11-05-01/02 | Keyboard/fullscreen, state machine, overflow, zoom and reduced motion | UI/gallery browser `--grep @11-05` | T-11-10, T-11-11 |
| 11-06-01/02/03 | Independent reuse/export/reference/comment journeys | Reuse/coexistence browser `--grep @11-06` | T-11-12, T-11-13 |
| 11-07-01/02 | Authority transitions and exact uncertain-operation reconciliation | Access/recovery browser `--grep @11-07` | T-11-14, T-11-15, T-11-16 |
| 11-08-01/02 | Independent matrix expected rows and actual rendered truth outcomes | UI/reuse suites with matrix reporter; checker `--projects prod` | T-11-17, T-11-18 |
| 11-09-01/02 | Rendered audit, full current checks, requirement/security verdicts | Full final command and agent visual inspection | T-11-19, T-11-20, T-11-SC |

All tasks require DESIGN-01. Exact runnable commands, paths and fails_when predicates are canonical in the corresponding PLAN files; shortened browser references above are navigation aids.

## Approved 42-row UI inventory

The expected row IDs below are immutable inputs to the matrix checker. A row is recorded only after the specialized runtime assertion passes. 11-05/11-06 implement underlying behavior; 11-08 owns complete assertion-bound reporting; 11-09 runs every row in prod, prod-firefox and prod-webkit. Multiple rows may share a scenario only when each has a distinct actual assertion.

| Row ID | Actual surface assertion | Owner |
|---|---|---|
| E1-loading | Trigger bounds remain stable; busy/expanded state links to accessible pending gallery feedback and prevents duplicate action. | 11-05/08 |
| E1-error | Trigger remains usable and named while linked error/recovery surface preserves selected item/search. | 11-05/08 |
| E1-long-text | Mockups icon retains accessible name/tooltip; long linked content cannot widen/overflow the toolbar. | 11-05/08 |
| E2-empty | Zero results show exact empty copy with search/tabs/close retained. | 11-05/08 |
| E2-loading | Gallery/preview geometry stays bounded and pending state is accessible. | 11-05/08 |
| E2-error | Gallery displays definite failure versus Check status with preserved source/search. | 11-05/08 |
| E2-populated | Active tab contains named preview cards and preserved search value. | 11-03/08 |
| E2-partial | Unavailable preview is explicit and incomplete insertion produces no visible/native graph. | 11-05/08 |
| E2-overflow | Internal scrolling retains close/search/tab/action reachability at narrow width and browser zoom. | 11-05/08 |
| E2-zero-one-many | Exact zero/one/many result cardinality, aligned grid and keyboard reachability. | 11-03/08 |
| E2-long-text | Long synthetic names wrap and do not cause horizontal gallery overflow. | 11-05/08 |
| E3-empty | Screen search zero state preserves Screens selection and search. | 11-03/08 |
| E3-loading | Screen card/large preview reserves bounds while native preview resolves. | 11-05/08 |
| E3-error | Screen preview failure exposes retry; insertion failure retains chosen screen/search. | 11-05/08 |
| E3-populated | Six named screen choices expose real previews and dimensions. | 11-03/08 |
| E3-partial | Missing screen thumbnail is unavailable and cannot be selected as a ready blank preview. | 11-05/08 |
| E3-overflow | Screen cards and Insert screen remain reachable at narrow width/zoom. | 11-05/08 |
| E3-zero-one-many | Screen search gives exact zero/one/many results with valid keyboard selection. | 11-03/08 |
| E3-long-text | Long screen name/dimensions wrap without hiding action or selected preview. | 11-05/08 |
| E4-empty | Component search zero state preserves Components selection and explicit destination. | 11-03/08 |
| E4-loading | Component previews remain bounded and Add component is protected while pending. | 11-05/08 |
| E4-error | Component error/reconciliation preserves chosen source and target intent. | 11-05/08 |
| E4-populated | All seven named components expose previews and selected-screen/Canvas target line. | 11-03/04/08 |
| E4-partial | Unavailable component preview is explicit; no partial component or membership appears. | 11-04/05/08 |
| E4-overflow | Component cards, target line and Add component remain reachable under scroll/zoom. | 11-05/08 |
| E4-zero-one-many | Component result cardinality/grid/focus remains valid with target indication. | 11-03/08 |
| E4-long-text | Component and selected-screen names wrap without clipping destination or action. | 11-05/08 |
| E5-loading | Adding to canvas feedback is accessible and repeated submission remains disabled. | 11-05/08 |
| E5-error | Distinct definite failure and uncertainty copy/actions retain intent and require explicit recovery. | 11-05/07/08 |
| E5-overflow | Feedback and Check status/retry remain reachable in internally scrolled narrow/zoomed dialog. | 11-05/08 |
| E5-long-text | Long target/recovery text wraps within feedback region without clipping controls. | 11-05/08 |
| E6-empty | Actual blank native screen remains selectable and accepts a component. | 11-04/08 |
| E6-loading | Delayed board initialization blocks native edits and insertion until models/authority are ready. | 11-07/08 |
| E6-error | Rejected native insertion/edit leaves truthful error and no partial graph/history change. | 11-04/07/08 |
| E6-partial | Missing or unauthorized content follows existing recovery; screen is never silently replaced by empty content. | 11-07/08 |
| E6-overflow | Pan/zoom reaches off-boundary children; screen resize retains child size/offset/membership. | 11-02/08 |
| E6-long-text | Long text edits with native wrap/expansion and remains selectable/reachable. | 11-02/08 |
| E7-empty | A clean personal Templates gallery and mockup capture use inherited empty-state behavior. | 11-06/08 |
| E7-loading | Actual mockup capture/save/insert preview displays inherited loading behavior. | 11-06/08 |
| E7-error | Mockup template save/insert failure uses inherited recovery with intent retained. | 11-06/08 |
| E7-partial | Missing required content or omitted supported closure uses explicit inherited warning/blocking behavior. | 11-06/08 |
| E7-long-text | Long mockup template names remain readable/actionable in capture/detail/list. | 11-06/08 |

## Bounded browser and visual matrix

All new tests/mockups*.spec.ts run on the three existing production projects, one worker, in the final gate. This covers screen/component insert/edit/history, native marker and resize, target races, reuse/export/reference collaboration, access/recovery and the 42 UI truths. Each project uses the same scenario inventory. The final existing-template delta regression is limited to native/capture/gallery suites in Chromium; full client/server suites cover shared lower-level paths. No 20-user load campaign is added to this phase.

The visual audit uses one desktop+narrow batch and at most one confirmation after the fix batch, through the installed Impeccable skill. Browser-zoom/native-fullscreen evidence must name the actual mechanism; simulated equivalents do not establish native acceptance. Previously accepted runtime, actual-provider, spoken-AT and native interaction limits remain unchanged. Newly observed failures require explicit evidence and disposition, not automatic deferral.

## Completion rules

- No missing test discovery, skipped required cases or row labels without actual assertions.
- No dependency install or data migration is planned. Reopen the established legitimacy protocol only if that scope changes.
- Preserve original failed outputs and the final candidate fingerprint; verify source stability across terminal checks.
- Publish only synthetic, organization-neutral summaries; keep host paths and private operational output outside repository content.
- Change nyquist_compliant and wave_0_complete only when the executed evidence supports those states.

## Executed outcome

All nine plans have completion evidence. See the [execution record](11-EXECUTION-EVIDENCE.md) (terminal results and earlier failed probes), [UI checklist](11-UI-CHECK-RESULTS.md) (all 42 states by browser) and [verification report](11-VERIFICATION.md) (DESIGN-01 verdict and limits).
