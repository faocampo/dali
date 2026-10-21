---
phase: 06-follow-me
verified: 2026-10-21T03:25:19Z
status: human_needed
score: 40/42 must-haves verified
covered_files: [".planning/debug/06-acceptance-polish.md",".planning/phases/06-follow-me/06-01-PLAN.md",".planning/phases/06-follow-me/06-01-SUMMARY.md",".planning/phases/06-follow-me/06-02-PLAN.md",".planning/phases/06-follow-me/06-02-SUMMARY.md",".planning/phases/06-follow-me/06-03-PLAN.md",".planning/phases/06-follow-me/06-03-SUMMARY.md",".planning/phases/06-follow-me/06-04-PLAN.md",".planning/phases/06-follow-me/06-04-SUMMARY.md",".planning/phases/06-follow-me/06-05-PLAN.md",".planning/phases/06-follow-me/06-05-SUMMARY.md",".planning/phases/06-follow-me/06-06-PLAN.md",".planning/phases/06-follow-me/06-06-SUMMARY.md",".planning/phases/06-follow-me/06-07-PLAN.md",".planning/phases/06-follow-me/06-ACCEPTANCE.md",".planning/phases/06-follow-me/06-CONTEXT.md",".planning/phases/06-follow-me/06-REVIEW-DISPOSITION.md",".planning/phases/06-follow-me/06-REVIEW.md",".planning/phases/06-follow-me/06-SECURITY.md",".planning/phases/06-follow-me/06-UI-REVIEW.md",".planning/phases/06-follow-me/06-UI-SPEC.md",".planning/phases/06-follow-me/06-VALIDATION.md",".planning/phases/06-follow-me/COVERAGE.md","package.json","playwright.config.ts","server/boards/collaboration-access.test.ts","server/boards/collaboration.test.ts","server/boards/collaboration.ts","server/boards/follow.test.ts","server/boards/follow.ts","server/boards/presence.test.ts","server/boards/presence.ts","server/boards/presentation.test.ts","server/boards/presentation.ts","server/boards/reservations.ts","src/canvas/BlockSuiteCanvas.tsx","src/canvas/ViewportControls.tsx","src/canvas/account/follow.test.ts","src/canvas/account/follow.ts","src/canvas/account/live-source.test.ts","src/canvas/account/live-source.ts","src/canvas/account/mutation-guard.test.ts","src/canvas/account/mutation-guard.ts","src/canvas/account/personal-history.test.ts","src/canvas/account/presence.ts","src/canvas/account/presentation.test.ts","src/canvas/account/presentation.ts","src/canvas/account/reservations.ts","src/canvas/blocksuite-editor.ts","src/canvas/canvas-affordances.ts","src/canvas/gentle-snapping.ts","src/header/AccountMenu.tsx","src/header/Header.tsx","src/header/MenuIcon.tsx","src/header/ParticipantTooltip.tsx","src/header/Participants.tsx","src/header/PresentationControls.tsx","src/header/participant-view.test.ts","src/header/participant-view.ts","src/header/participants.css","tests/collaboration-offline-editing.spec.ts","tests/collaboration-presence.spec.ts","tests/collaboration-recovery.spec.ts","tests/collaboration-review.spec.ts","tests/collaboration-ui.spec.ts","tests/follow-me-fixtures.ts","tests/follow-me.spec.ts","tests/native-window-resize.mjs","tests/presentation.spec.ts"]
covered_digest: "v3:sha256:8b52e8a9b438f63b2f5da772cd2feedb438a994de4ec734911ae2d6bc8fc9804"
behavior_unverified: 0
overrides_applied: 0
decision_coverage:
  honored: 14
  total: 14
  not_honored: []
human_verification:
  - test: Complete exact-candidate native acceptance and explicitly disposition platform/device scope.
    expected: Final product f69d677 with test follow-up 47108b7 satisfies Start/Join, controls/Escape, retained view, navigation, zoom/focus and truthful exit recovery in each supported native browser; record unsupported or unrun cases explicitly.
    why_human: Existing human review covers Chromium on macOS before the final amendments and lifecycle repairs. Native Firefox/Safari and physical-touch observations are unreported; automated engines do not substitute for native human observations.
  - test: Supply original Wave 0 collection evidence or explicitly accept the historical provenance limitation.
    expected: Record the decision about the claim that every new acceptance file was collected before production implementation.
    why_human: Git proves test-first commits and current execution proves collection, but original collection/RED output is unavailable. Re-running current tests cannot prove historical timing.
prohibition_disposition:
  - statement: MUST NOT silently enroll or re-enroll a participant into following or presentation after invitation, disconnect, cancellation or exit.
    status: human_confirmed
    evidence: Explicit user confirmation on 2026-10-20 in prepared Chromium windows on macOS; current cancellation, authority and re-entry tests support the constraint.
  - statement: MUST NOT trap a participant in presentation by hiding exit controls or portraying ended participation as active while fullscreen exit is refused.
    status: human_confirmed
    evidence: Explicit user confirmation on 2026-10-20 in prepared Chromium windows on macOS; current exit-recovery controller and browser tests support the constraint.
---

# Phase 6: Follow Me Verification Report

**Phase Goal:** As a board participant, I want to follow another participant or join their presentation, so that I can navigate the canvas with them and return to independent navigation when I choose.

**Status:** human_needed
**Verified:** 2026-10-21T03:25:19Z
**Re-verification:** No — initial goal verification; no previous Phase 6 verification report existed.
**Candidate:** product `f69d677`; test-only follow-up and HEAD `47108b7`.
**Scope:** Implementation/source tracing, supplied raw test output inspection, one fresh named behavioral test, and existing direct human results. No new browser/build, service, repository-wide or Phase 5 acceptance run.

## User Flow Coverage

The MVP goal passes `query user-story.validate`. Core user flow is supported by code, browser behavior evidence and the user's scoped review. Final native-platform acceptance remains open.

| Step | Expected | Evidence | Status |
|---|---|---|---|
| Open an authorized board and choose a peer avatar | Follow that exact person's live camera | Participants.begin → startFollowing → authenticated presence command → native viewport; @06-02-01 and @06-03-01 | VERIFIED |
| Watch the peer navigate | Coherent center/framing across unequal windows, including Viewer sources | FollowRegistry canonical rectangle, contain mapping; real native camera/revision assertions | VERIFIED |
| Click Stop or pan/pinch/zoom | Retain the view and apply the same independent gesture; later source movement has no effect | beforeManualCanvasNavigation; @06-02-02; fresh D-03 named unit pass; human physical trackpad pass | VERIFIED |
| Present or explicitly Join | Current writer owns one presentation; Join enters fullscreen and follows exact owner | PresentationRegistry, fullscreen/attempt fences, awaited camera admission; @06-04-01 and CR-02 browser test | VERIFIED |
| Stop, Leave or exit fullscreen | Logical participation ends, viewport retained, explicit re-entry required; failed exit remains recoverable | @06-05-01/02, E4/E5 recovery tests; scoped Chromium/macOS human review | VERIFIED |
| Accept the final native experience | Final amended candidate observed on the supported native platforms | Existing human review predates final changes; Firefox/Safari outcomes unreported | UNCERTAIN — WARNING |

## Goal Achievement

The two roadmap success criteria plus all 40 PLAN truth declarations are retained below. Latest explicit native-review amendments in [06-CONTEXT.md](06-CONTEXT.md) (accepted D-04/D-10 and compact control changes) and [06-UI-SPEC.md](06-UI-SPEC.md) (amended UI contract) supersede older literal copy/layout and presenter-editing prescriptions. These are accepted requirement changes, not inferred overrides. No override was applied.

Evidence shorthand: source basenames identify their complete paths in the artifact/wiring tables; @06 selectors identify executable tests in the two Phase 6 browser files. “Pass” below means inspected actual runner output plus inspected assertions, except the fresh D-03 run explicitly identified below. SUMMARY narration is not used as runtime proof.

### Observable Truths

| # | Truth | Status | Evidence |
|---|---|---|---|
| 1 | A participant can choose to follow a presenter and see their viewport track the presenter's navigation across the board. | ✓ VERIFIED | @06-02-01 and @06-04-01 inspect actual gfx center/framing and explicit enrollment; source path traced end to end. |
| 2 | A participant can leave following and pan or zoom independently while the presenter continues navigating. | ✓ VERIFIED | @06-02-02 and @06-05-01 verify first gesture, retained camera and later source fencing; fresh D-03 test passed. |
| 3 | Every new Phase 6 acceptance file is collected before its production slice is implemented. (06-01) | ⚠ UNCERTAIN — WARNING | Git test commits 7a1f0f4/e774b65/190ae96 precede production 993a026; current runners collect the files. Original pre-production collection/RED output is unavailable. Historical timing remains uncorroborated. |
| 4 | Synthetic scenarios distinguish missing behavior from fixture, authentication and runner failures. (06-01) | ✓ VERIFIED | tests/follow-me-fixtures.ts:11–83 checks authenticated session, board creation, real camera/revision and unexpected errors; test-local missing-module catches match only intended absent modules. |
| 5 | Native fullscreen evidence remains distinguishable from injected browser-adapter evidence. (06-01) | ✓ VERIFIED | tests/presentation.spec.ts:112,170 use actual fullscreen; @06-06-02 failure names explicitly label injected refusal/exit recovery. Reviewed browser logs preserve these identities. |
| 6 | Each remote participant has an avatar follow action and role/idle text; own row shows You. (06-02) | ✓ VERIFIED | Participants.tsx:62–72,97–138; AccountMenu owns the single You avatar. @06-06-01 E1 populated passes; latest accepted avatar-only amendment governs presentation. |
| 7 | Missing names use Participant; incomplete viewport uses pending status before camera application. (06-02) | ✓ VERIFIED | Participants.tsx:66,101–106 uses Participant and Waiting tooltip; follow.ts:98–110 waits for admitted coherent camera. E1 partial/E2 loading pass. |
| 8 | Self is informational; one remote target is directly actionable; overflow targets remain available in roster. (06-02) | ✓ VERIFIED | Participants.tsx:94–120 limits peers to three/two, preserves followed peer, supplies +N overflow; own account stays in AccountMenu. E1 zero-one-many/overflow pass. |
| 9 | Viewport pending copy appears until a coherent target view arrives; Stop following remains usable. (06-02) | ✓ VERIFIED | follow.ts:66–87 and Participants.tsx:101–111 show pending state and active Stop avatar before camera exists. E2 loading passes (amended tooltip presentation). |
| 10 | Unavailable/disconnected target detaches and retains current view with the matching copy. (06-02) | ✓ VERIFIED | follow.ts:113–128 distinguishes missing connection/account and stops without camera mutation. E2 error and @06-03-02 pass. |
| 11 | A Viewer can follow and supply a camera; deliberate canvas navigation detaches before its first delta. (06-02) | ✓ VERIFIED | @06-02-01 proves Viewer source/consumer; @06-02-02 checks native input and later camera fencing. Fresh named D-03 unit test passes. |
| 12 | A follower stays on the selected connection while another tab of the same account moves its cursor. (06-03) | ✓ VERIFIED | Participants.tsx:62–72 chooses once; follow.ts pins connection. @06-03-01 and server test 'pins an exact tab' pass. |
| 13 | Follow chains retain the root camera rectangle across unequal viewport sizes; simultaneous cycle attempts admit at most one cycle-closing edge. (06-03) | ✓ VERIFIED | server/boards/follow.ts:17–58 enforces acyclic target set and canonical source rectangle. Server topology tests and @06-03-01 pass. |
| 14 | Connection retirement releases dependent following, preserves current views and requires explicit re-entry. (06-03) | ✓ VERIFIED | server/boards/follow.ts:60–77 retires dependent edges with retained camera; reservations subscribeDisconnect reaches presence. @06-03-02 and four retirement permutations pass. |
| 15 | Revocation, session expiry and scope replacement remove protected camera/name state before further delivery. (06-03) | ✓ VERIFIED | collaboration.ts:92–111 checks original session/current role before snapshots; live-source rechecks scope after parsing. Authenticated collaboration and client authority tests pass. |
| 16 | Explicit start/join pending state, duplicate prevention and Cancel presentation start / Cancel joining protect asynchronous admission. (06-04) | ✓ VERIFIED | presentation.ts:65–101 records attempt before requesting fullscreen, prevents duplicate entry; controls expose Cancel. Duplicate Start and E3 loading pass. |
| 17 | Fullscreen refusal, unsupported API, contention and stale invitation have distinct copy and rollback. (06-04) | ✓ VERIFIED | presentation.ts:75–117 separates unsupported/refused/ended/conflict errors and retires attempts. E3 error and named rollback-copy tests pass. |
| 18 | A current Owner/Editor can present; readable Viewers can join; exactly one board presenter is admitted. (06-04) | ✓ VERIFIED | collaboration.ts:117–137 applies write/read and exact connection/session guards; PresentationRegistry.start/join enforce single claim. Admission and @06-04-01 pass. |
| 19 | Active Start/Join requires real fullscreen plus fresh matching server confirmation; invitations leave every other participant independent. (06-04) | ✓ VERIFIED | presentation.ts:79–107 requires actual root, current attempt, admission, confirmation and awaited camera activation. @06-04-01 and rejected camera admission pass. |
| 20 | Presenter and joined participant retain compact Stop/Leave controls while local editing is inhibited and pending changes are preserved. (06-04) | ✓ VERIFIED | Latest D-10 amendment allows authorized presenter edits after admission while joined users remain inhibited; BlockSuiteCanvas.tsx:61–87 and mutation-guard.ts:9–18 implement it. @06-04-02 plus native presenter-edit regression pass; compact controls remain in root. |
| 21 | E4 loading: Logical exit detaches immediately; a failed/pending browser exit retains reachable exit controls. (06-05) | ✓ VERIFIED | presentation.ts:44–64 retires logical mode before browser exit; PresentationControls.tsx:52–65 retains Exit. E4 loading and logical-leave unit test pass. |
| 22 | E5 loading: Logical exit detaches immediately; a failed/pending browser exit retains reachable exit controls. (06-05) | ✓ VERIFIED | Same exit controller after remote retirement; E5 loading passes with injected pending exit. |
| 23 | E4 error: Remote end, disconnect and permission loss remove active state; fullscreen failure retains recovery UI. (06-05) | ✓ VERIFIED | presentation.ts:131–151 and canvas subscriptions retire on remote end/current authority loss. E4 error and D13/D14 pass. |
| 24 | E5 error: Remote end, disconnect and permission loss remove active state; fullscreen failure retains recovery UI. (06-05) | ✓ VERIFIED | Same lifecycle/recovery wiring; E5 error passes with actual remote end and injected exit refusal. |
| 25 | Canceled or superseded attempts cannot activate or terminate a newer presentation. (06-05) | ✓ VERIFIED | Client root/attempt/current fences; live-source cleanup acknowledgments; server ordered high-water fence. Late confirmation, obsolete cleanup, 256-session and CR-01/CR-02 regression tests pass. |
| 26 | Presentation ending releases presentation-linked following; other clients' ordinary following continues independently. (06-05) | ✓ VERIFIED | BlockSuiteCanvas activated/detached callbacks own only local presentation link; remote ordinary follow remains intact. @06-05-01 D-03 D-12 passes. |
| 27 | Only-self copy is shown only after presence resolves; loading never implies zero participants. (06-06) | ✓ VERIFIED | Latest accepted compact amendment replaces self-only paragraph with accessible participant count and single account avatar. Participants.tsx:90–121 distinguishes ready/loading; E1 empty passes. |
| 28 | Reuse People loading and nonanimated placeholder rows; unknown targets cannot start following. (06-06) | ✓ VERIFIED | Latest amendment uses compact Participants loading status/nonanimated avatar placeholder; unknown targets are disabled. E1 loading passes. |
| 29 | Presence failure and Retry presence remain available; stale people are not presented as connected. (06-06) | ✓ VERIFIED | Participants.tsx:90,120–121 hides stale peers and supplies Retry presence; E1 error passes. |
| 30 | Compact disclosure gives access to all follow targets; roster scrolls within its existing constraints. (06-06) | ✓ VERIFIED | Participants.tsx:118–140 conditional +N roster and participants.css:18 bounded scroll; E1 overflow/zero-one-many pass. |
| 31 | Compact names truncate with full accessible name/tooltip; roster names wrap without clipping actions. (06-06) | ✓ VERIFIED | Participants.tsx exposes full labels/tooltips; participant-identity wraps names. E1 long-text passes across four widths; UI advisories retained below. |
| 32 | Follow status and stop action wrap in the reserved strip with 16px gutters. (06-06) | ✓ VERIFIED | Latest D-04 amendment places Stop on followed avatar; status notices retain 16px gutters. E2 overflow passes; prior persistent strip wording is superseded. |
| 33 | Target name can truncate; Stop following remains readable with full accessible status. (06-06) | ✓ VERIFIED | Stop avatar has full accessible label plus complete target tooltip. E2 long-text passes under amended avatar-only contract. |
| 34 | Invitation and ordinary-follow groups wrap separately and remain distinguishable. (06-06) | ✓ VERIFIED | participants.css:4,75 stacks right-aligned groups; ordinary follow is an avatar. E3 overflow and final invitation alignment regression pass. |
| 35 | Invitation name truncates accessibly; explanatory and error copy wraps. (06-06) | ✓ VERIFIED | PresentationControls.tsx:39–47 exposes full title/tooltip and wrapped notice; E3 long-text passes. |
| 36 | E4 overflow: Fullscreen controls and recovery notices reflow at narrow widths with no horizontal scroll. (06-06) | ✓ VERIFIED | PresentationControls in actual canvas root, CSS safe bounds; E4 overflow passes measured native fullscreen geometry. |
| 37 | E5 overflow: Fullscreen controls and recovery notices reflow at narrow widths with no horizontal scroll. (06-06) | ✓ VERIFIED | Same bounded controls/recovery notice; E5 overflow passes. |
| 38 | E4 long-text: Status names expose full accessible text; notices and actions wrap with expanding height. (06-06) | ✓ VERIFIED | PresentationControls.tsx:49–65 provides complete status/tooltip and wrapping actions. E4 long-text passes. |
| 39 | E5 long-text: Status names expose full accessible text; notices and actions wrap with expanding height. (06-06) | ✓ VERIFIED | Neutral end/recovery notice clears active name; E5 long-text passes. |
| 40 | FOLLOW-01 and D-01–D-14 have exact-candidate automated evidence or an explicitly unresolved acceptance item. (06-07) | ✓ VERIFIED | 06-ACCEPTANCE.md current disposition identifies product f69d677/test 47108b7, composed results and outstanding native scope; raw outputs corroborate current results. |
| 41 | Actual supported-browser fullscreen, native exit, touch navigation and page zoom have separately recorded human evidence. (06-07) | ⚠ UNCERTAIN — WARNING | Human evidence covers prepared Chromium/macOS before final amendments. Exact-candidate native Firefox/Safari and final-delta human confirmation are unreported; physical touch applicability/outcome remains open. |
| 42 | Phase 5 backlogs 999.9–999.12 retain their deferred status and historical failures. (06-07) | ✓ VERIFIED | ROADMAP backlogs 999.9–999.12 and current acceptance retain deferred failures/unrun scope; no status mutation or Phase 5 matrix performed. |

**Score:** 40/42 truths verified. Two UNCERTAIN warnings: historical collection timing and final native-platform acceptance. **Behavior-unverified: 0** — runtime transitions have behavioral test evidence; the remaining native review is an additional human/platform obligation. This score does not certify a final human review or a complete milestone.

### Required Artifacts

The GSD artifact query returned 16/16 declared artifact occurrences passing (14 distinct paths). Manual inspection additionally checked substantive implementation, imports/callers and dynamic data. Existence alone was not used to establish behavior.

| Artifact | Expected | Status | Details |
|---|---|---|---|
| `tests/follow-me-fixtures.ts` | Authenticated synthetic setup and native observations | VERIFIED | Real synthetic OIDC, board creation, native gfx reads, DB revision reads, owned teardown/error checks |
| `tests/follow-me.spec.ts` | Ordinary follow/navigation and E1/E2 acceptance | VERIFIED | Actual avatar actions, cameras, source changes and 12 individually named UI states |
| `tests/presentation.spec.ts` | Admission, lifecycle and E3/E4/E5 acceptance | VERIFIED | Actual root/controls; labeled injected failures; explicit completed read-only state before grant restoration |
| `src/canvas/account/follow.ts` | Scoped follow controller | VERIFIED | Installed by presence; exact target, sequence fences, camera containment and synchronous stop |
| `server/boards/presence.ts` | Validated cameras/intents | VERIFIED | Server-derived identity, exact bounded payloads, graph-backed roster |
| `server/boards/follow.ts` | Canonical graph | VERIFIED | Production PresenceRegistry uses setTarget/updateCamera/snapshot/retireConnection |
| `server/boards/reservations.ts` | Exact connection retirement | VERIFIED | Subscriber notifications reach follow and presentation registries |
| `server/boards/presentation.ts` | Single presenter/admission lifecycle | VERIFIED | Six authenticated route actions, provisional expiry, ordered replay fence and cleanup |
| `src/canvas/account/presentation.ts` | Fullscreen and attempt controller | VERIFIED | Canvas installation supplies actual fullscreen and current live authority; UI consumes state |
| `src/canvas/account/mutation-guard.ts` | Scoped inhibition | VERIFIED | Tokens compose with current authority; joined state stays inhibited, admitted presenter uses normal guards |
| `src/header/PresentationControls.tsx` | Invitation/entry/exit/recovery UI | VERIFIED | External store, direct actions, canvas-root instance and invitation-owned focus |
| `src/header/participants.css` | Responsive chrome | VERIFIED, advisories retained | Imported by live components; 44px targets, wrapping and bounded controls; UI warnings below |
| `06-ACCEPTANCE.md`, `06-VALIDATION.md` | Scoped evidence and remaining gates | VERIFIED as records | Current section identifies candidates, failures, human boundaries and incomplete sampling. Earlier sections remain historical. |

### Key Link Verification

The generic `verify.key-links` query returned 2/14 true: only the two documentary references. Its other 12 results said “Target not referenced in source”; direct inspection resolves these literal-path checks through extensionless relative imports, dependency injection and HTTP. All 14 declared connections are traced below.

| From | To | Via | Status/evidence |
|---|---|---|---|
| follow-me-fixtures | collaboration-fixtures | seedCollaborationShapes import and call | WIRED, lines 5/55 |
| Participants | follow controller | begin/startFollowing and Stop handlers | WIRED, lines 62–72 and 97–115 |
| follow controller | live-source | presence installation injects publish/sendIntent and subscribes snapshots | WIRED, presence.ts:77–93 |
| reservations broker | follow registry | subscribeDisconnect → PresenceRegistry → retireConnection | WIRED, presence.ts:18 |
| collaboration server | live-source | authorized presence/presentation snapshots and equal-revision delivery | WIRED, collaboration.ts:100–111; live-source snapshot consumption |
| Participants | presentation controller | extracted PresentationControls Start/Join onClick calls | WIRED; requestFullscreen invoked before first await |
| collaboration routes | presentation registry | start/confirm/join/leave/stop/cancel dispatch after guards | WIRED, collaboration.ts:117–137 |
| BlockSuiteCanvas | mutation guard | finishCanvasEditing then acquirePresentationInhibition | WIRED, lines 61–79 |
| client presentation | server presentation | injected live-source admission/release/cancel methods | WIRED, BlockSuiteCanvas.tsx:69–78 |
| client presentation | follow controller | activated awaits startFollowing; detached calls stopFollowing | WIRED, BlockSuiteCanvas.tsx:80–89 |
| PresentationControls | presentation store | useSyncExternalStore and exact mode actions | WIRED, lines 2/10/37–65 |
| Participants | PresentationControls/root | header/status instances plus direct canvas-root instance | WIRED; direct root render fulfills intended portal placement |
| acceptance record | follow-me.spec | named selectors and candidate evidence | WIRED; query passed |
| acceptance record | presentation.spec | native/injected selectors and candidate evidence | WIRED; query passed |

### Data-Flow Trace (Level 4)

| Rendered/consumed value | Source chain | Real data | Status |
|---|---|---|---|
| Peer names, roles, tabs and current account | DB members/board_grants + current bound session → presence roster → live poll → presence external store → Participants/AccountMenu | Authorized identities and live connections | FLOWING |
| Followed camera | Native viewport publication → authenticated bounded presence update → FollowRegistry canonical source → live snapshot → follow.apply → native setViewport | Real model rectangle, sequence and origin | FLOWING |
| Invitation and presenter | PresentationRegistry confirmed claim + authorized presence name → presentation snapshot → canvas refresh → presentation external store → controls | Current board claim and exact owner connection | FLOWING |
| Exit/recovery status and writable behavior | Actual fullscreen root/event + current attempt/authority → retire/inhibit/detached → controls and guarded native editor | Runtime state; refusal is an explicit failure state | FLOWING |

No dynamic value ends in an unconditional mock/static production return. Empty ready/pending/error lists and null roots are lifecycle values populated or cleared by the real transport.

### Behavioral Spot-Checks and Evidence Reuse

| Evidence | Command/scope | Result | Ownership |
|---|---|---|---|
| Detach before same gesture | `npm test -- src/canvas/account/follow.test.ts -t 'D-03 detaches synchronously before the same manual navigation delta'` | Exit 0; 1 passed, 4 selector-excluded; 199 ms runner, 12 ms test | Fresh verifier run |
| Client contract regression | Six follow/presentation/live-source/mutation-guard/participant-view/personal-history files | 66 passed; 44 affected presentation/live-source cases separately refreshed | Existing raw outputs inspected |
| Scoped server regression | Presentation, follow, collaboration, access and presence | 87 passed / 5 files | Existing raw output inspected |
| Chromium broad coverage | Serialized production selection | 63 passed; seven affected confirmation cases and final five focus/authority/connection cases passed | Existing raw outputs inspected; overlapping counts not added |
| Firefox | Compatible Phase 6 scenarios | 27 initial passes + corrected 19 remainder = 46 unique passing cases; amended authority case passed | Composed existing outputs |
| WebKit | Compatible Phase 6 scenarios | 33 initial passes + isolated authority pass + 12 remainder = 46 unique passing cases; strengthened authority case passed three repeats | Composed existing outputs |
| Typechecks | `npm run typecheck`; `npm run typecheck:server` | Fresh final-candidate passes reported by orchestrator after test-only amendment | Handoff evidence; not independently rerun |

Browser results establish tested engine behavior, with actual fullscreen distinguished from injected rejection/exit cases. Two Chromium-CDP touch cases per non-Chromium engine remain explicitly excluded; these exclusions are not counted as passing. Physical trackpad human results remain accepted. No clean full-milestone matrix is claimed.

**Historical failure preservation:** Firefox initially had 27 passes, one Join-focus failure and 18 unrun; its exact fix/retest and 19-case remainder pass. WebKit initially had 33 passes, one unexpected metadata-request access-control console failure after behavior assertions and 12 unrun. An unchanged traced retry passed; the completed-read-only assertion then passed three repetitions. The original console-error cause remains unproven. No error filter or assertion was relaxed by `47108b7`. Older 409 cancellation, geometry, timeout, fixture readiness and sandbox failures remain in the acceptance/debug records. The narrowly allowed D11 retired-start 409 in the fixture requires exact request/page/body/cancellation ordering and permits only one matching message; it does not allow the later unrelated WebKit metadata error.

### Probe Execution

No executable shell probe is declared by this feature phase. The “unclassified — review manually” FOLLOW-01 fallback is a missing classification descriptor, not a runnable probe path. The verifier explicitly disposes it in [COVERAGE.md](COVERAGE.md) (final fallback/prohibition disposition) as behavioral follow/detach plus native human acceptance. Classification is resolved; FOLLOW-01 remains pending its human gate. No fabricated probe PASS is asserted.

### Requirements Coverage

| Requirement | Source plans | Description | Status | Evidence |
|---|---|---|---|---|
| FOLLOW-01 | 06-01 through 06-07 | Follow viewport; leave to independent navigation | NEEDS HUMAN for final acceptance; automated behavior verified | Both roadmap truths, D-01–D-14 tests and source links; final native gate remains |
| Orphaned requirements | REQUIREMENTS phase mapping | Additional IDs assigned to Phase 6 | None | Only FOLLOW-01 maps to Phase 6 and every plan declares it |

### Decision Coverage

All trackable CONTEXT.md decisions are honored by shipped artifacts. GSD query: **14/14**, no unhonored entries, warning-only gate. Direct tracing above checks current D-04/D-10 amendments; historical PLAN wording is not used to reverse approved product decisions.

### Test Quality Audit

- Required test files contain no disabled `it.skip`, `test.skip`, `describe.skip` or todo declarations in the scanned contracts. The fresh named run's four exclusions are selector exclusions.
- Strongest assertions are behavioral/value-level: exact native camera, unchanged durable revision, actual fullscreen root, current mode, server enrollment/replay fences, current authority and subsequent explicit re-entry.
- Injected adapters exercise real controllers; they establish deterministic transition logic, with native user experience separately gated.
- No generated expected-value fixture write was found in the requirement-linked tests. Native screenshot output is observational evidence, not a self-generated equality oracle.
- Disconfirmation: native platform acceptance is partial; a passing injected fullscreen case cannot establish OS behavior; repeated WebKit passes cannot establish the cause of its original console failure. All three boundaries remain explicit.
- No coincidental-reliance item identified: production establishes live authority/current scope; tests supply synthetic identities and clocks as inputs. Server/session integration supplements registry mocks.

### Anti-Patterns and Retained Warnings

No unreferenced TBD/FIXME/XXX marker was found in the committed Phase 6 source/test delta. Empty catch paths in the controller delegate cleanup to exact-attempt live-source retries and server retirement; they are not the only implementation. No goal-blocking stub, disconnected data or broken key link was established.

| Finding | Severity | Disposition |
|---|---|---|
| Required native platform/exact-candidate review incomplete | WARNING | Human gate below |
| Original Wave 0 collection timing lacks retained raw output | WARNING | Historical provenance decision; completed implementation remains intact |
| Original WebKit metadata-request console error cause unproven | WARNING | Preserve failed run and passing unchanged/strengthened follow-ups; no claim of explained root cause |
| Disabled camera action explanation; tooltip placement/dismissal; idle contrast; 10px follower count | WARNING/advisory | Five Phase 6 recommendations retained from UI review; no task-blocking defect established |
| Inherited global-header Share clipping | Retained prior-phase warning | User-deferred Phase 5 overflow scope; not reopened |

[06-REVIEW.md](06-REVIEW.md) (original CR-01–03 and independent repair rechecks) records zero unresolved review findings. Source tracing confirms acknowledged/successor-fenced cleanup, awaited linked-camera activation and ordered replay fencing. [06-SECURITY.md](06-SECURITY.md) (L1 mitigation review) retains one medium explanation advisory and zero high/critical open threats; this verification does not claim production penetration testing. [06-UI-REVIEW.md](06-UI-REVIEW.md) (18/24 visual audit and recommendations) retains its evidence boundaries.

### Human Verification Required

1. **Final native candidate and supported platforms.** Review the final product candidate using the existing synthetic Owner/Editor/Viewer flow: Start/Join; presenter navigation/live edits; Stop/Leave/native Escape with retained view; deliberate navigation; native 200% zoom and focus; canceled enrollment and reachable truthful exit recovery. Record outcomes in each supported native browser, including native Firefox/Safari, or explicitly disposition any supported-platform scope change. Confirm the requested compact-avatar and successful-exit amendments on the final candidate. Existing Chromium/macOS results remain accepted at their original scope; a broad repeat of already accepted product decisions is unnecessary. Physical trackpad is proven. Record physical-touch applicability/outcome or an explicit scope disposition; absence of that observation is not a failed behavior.

   **Expected:** Real native interaction satisfies the approved control/viewport contract, and unsupported/unrun cases are recorded faithfully.
   **Why human:** Plan 06-07-02 explicitly requires native observation on the exact candidate; automated engine and injected API passes cannot provide it.

2. **Historical Wave 0 provenance.** Provide retained original collection/RED output, if available, or explicitly accept that the timing claim cannot be corroborated. Git establishes test-first ordering and current passing runner output establishes executable collection.

   **Expected:** A recorded evidence/disposition decision, without rewriting historical results or reopening implementation solely for unavailable output.
   **Why human:** Present-day runs cannot establish an earlier execution timestamp. The orchestrator confirms no additional independently preserved output is available in this verification context.

The two descriptor-less prohibitions have already received explicit user confirmation; they require no repeated product-decision approval. Their current implementation/tests were inspected, and the original human platform/candidate scope remains preserved.

### Final Disposition

**human_needed**, with zero established implementation blockers. Core follow/presentation/independent-navigation behavior is verified within the bounded source and automated evidence. Final Phase 6 acceptance remains open under 06-07's native gate; the historical provenance warning also requires explicit disposition.

Later roadmap phases do not specifically cover these remaining Phase 6 acceptance obligations, so none are moved into deferred closure. Phase 5 backlogs 999.9–999.12 retain their existing user-approved deferrals and failures. The intentionally absent 06-07 summary is consistent with its output gate. This verification does not close Phase 6, create that summary, start Phase 7, or commit changes.

---
_Verifier: gsd-verifier_
