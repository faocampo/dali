---
phase: 09-voting
verified: 2026-11-07T05:55:07Z
status: human_needed
score: 40/42 must-haves verified
covered_files: [".planning/phases/09-voting/09-01-PLAN.md",".planning/phases/09-voting/09-01-SUMMARY.md",".planning/phases/09-voting/09-02-PLAN.md",".planning/phases/09-voting/09-02-SUMMARY.md",".planning/phases/09-voting/09-03-PLAN.md",".planning/phases/09-voting/09-03-SUMMARY.md",".planning/phases/09-voting/09-04-PLAN.md",".planning/phases/09-voting/09-04-SUMMARY.md",".planning/phases/09-voting/09-05-PLAN.md",".planning/phases/09-voting/09-05-SUMMARY.md",".planning/phases/09-voting/09-06-PLAN.md",".planning/phases/09-voting/09-06-SUMMARY.md",".planning/phases/09-voting/09-07-PLAN.md",".planning/phases/09-voting/09-07-SUMMARY.md",".planning/phases/09-voting/09-08-PLAN.md",".planning/phases/09-voting/09-08-SUMMARY.md",".planning/phases/09-voting/09-09-PLAN.md",".planning/phases/09-voting/09-09-SUMMARY.md",".planning/phases/09-voting/09-10-PLAN.md",".planning/phases/09-voting/09-10-SUMMARY.md",".planning/phases/09-voting/09-11-PLAN.md",".planning/phases/09-voting/09-11-SUMMARY.md",".planning/phases/09-voting/09-12-PLAN.md",".planning/phases/09-voting/09-EXECUTION.md",".planning/phases/09-voting/09-UI-REVIEW.md",".planning/phases/09-voting/09-VALIDATION.md",".planning/phases/09-voting/09-VISUAL-REVIEW.html","USER_GUIDE.md","docs/COLLABORATION.md","server/boards/collaboration.ts","server/boards/documents.ts","server/boards/imports.ts","server/boards/presentation-response.test.ts","server/boards/recovery-forks.ts","server/boards/routes.ts","server/boards/voting-access.test.ts","server/boards/voting-concurrency.test.ts","server/boards/voting-deletion.test.ts","server/boards/voting-eligibility.ts","server/boards/voting-portability.test.ts","server/boards/voting-privacy.test.ts","server/boards/voting-receipts.test.ts","server/boards/voting-results.test.ts","server/boards/voting.test.ts","server/boards/voting.ts","server/storage/backup-validation.ts","server/storage/backup.test.ts","server/storage/restore.test.ts","server/storage/restore.ts","src/canvas/BlockSuiteCanvas.tsx","src/canvas/account/live-source.ts","src/canvas/account/presentation.ts","src/canvas/account/voting.test.ts","src/canvas/account/voting.ts","src/canvas/comments/CommentsPanel.tsx","src/canvas/recovery-archive.ts","src/canvas/voting/VotingBadges.tsx","src/canvas/voting/anchors.ts","src/canvas/voting/eligibility.test.ts","src/canvas/voting/observe.test.ts","src/canvas/voting/observe.ts","src/canvas/voting/storage.test.ts","src/canvas/voting/storage.ts","src/header/Header.tsx","src/header/MenuIcon.tsx","src/header/TimerControls.tsx","src/header/VotingControls.tsx","src/header/timer.css","src/header/voting.css","tests/voting-access.spec.ts","tests/voting-accessible-names.ts","tests/voting-deletion.spec.ts","tests/voting-portability.spec.ts","tests/voting-recovery.spec.ts","tests/voting-ui-matrix-reporter.ts","tests/voting-ui-matrix-support.ts","tests/voting-ui.spec.ts","tests/voting.spec.ts"]
covered_digest: "v4:sha256:6ffead8cae6be33cdb0df8d2d6998bd23c62788ee4786596979dbd35e5765eb8"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: gaps_found
  previous_score: 38/42
  gaps_closed:
    - "Current clean-runtime gate: complete three-engine voting run passes 78/78; prior intermittent failure remains historical with unknown cause."
    - "E8 failed/loading status, E3 invitation count/privacy copy and E4 confirmed-count accessible names corrected and exercised."
  gaps_remaining: []
  regressions: []
  pending_human:
    - "Former prepared-review gap is now the remaining Plan 09-12 human checkpoint; no phase acceptance or native pass inferred."
decision_coverage:
  honored: null
  total: null
  not_honored: []
human_verification:
  - test: "Prepare and review the exact synthetic candidate at native 200% zoom using physical pointer/touch/keyboard, narrow/fullscreen layouts and dialog focus."
    expected: "Readable and reachable controls, correct focus containment/restoration, preserved drafts and timer/comments coexistence."
    why_human: "Automated viewport and keyboard fixtures do not establish physical interaction or native browser zoom."
  - test: "Exercise Chromium native Escape while fullscreen on the prepared candidate."
    expected: "Fullscreen exits while confirmed voting state remains intact."
    why_human: "Harness Escape retained fullscreen; separate API exit passed. Native behavior remains unverified."
  - test: "Complete setup, invitation, join, add/remove, end/cancel, result review and continued editing/discussion; record explicit scoped product/visual acceptance."
    expected: "User disposition records the exact reviewed candidate and limits; phase requirements stay open until that response."
    why_human: "Plan 09-12 has not started and no explicit acceptance exists."
---

# Phase 9: Voting Verification Report

**Status: human_needed. Score: 40/42.** Independent narrow rereview confirms the implementation gaps have closed on the corrected candidate. Plan 09-12 preparation and explicit native/product acceptance remain pending. VOTE-01–VOTE-04 remain open at phase level.

**Phase goal:** As a board Owner or Editor, I want to run a voting session on selected cards with invited writers and individual allowances, so that participants can prioritize ideas privately and review shared aggregate results before continuing collaboration.

**Verified:** 2026-11-07T05:55:07Z. **Re-verification:** yes, after the initial 38/42 gaps_found checkpoint. **Mode:** MVP; canonical user-story validation previously returned true.

## User Flow Coverage

| Step | Expected | Evidence | Status |
|---|---|---|---|
| Select/invite/allowance | Explicit native cards, writer invitees, fixed individual allowances | Native classifier, transactional start and current three-engine setup flows | VERIFIED |
| Join and vote/remove | Explicit join; private confirmed counts within allowance | Actor-bound projection, durable controller and concurrency tests; full voting 78/78 | VERIFIED |
| Recover/delete/undo | Atomic committed refunds, fresh eligibility, exact uncertain intent recovery | Document transaction, pending journal, receipt fencing and complete recovery/deletion browser cases | VERIFIED |
| End and review | Confirmed aggregate-only ranked results | Terminal SQL, current ranked list/badges and end-results browser journeys | VERIFIED |
| Continue collaboration | Edit/discuss native cards and deliberately start fresh | Current end-results-edit/comment flows and tool-coexistence cases | VERIFIED |
| Native/product acceptance | Prepared exact candidate and explicit scoped user response | Plan 09-12 remains pending | UNCERTAIN — WARNING |

## Candidate and Evidence Integrity

Reviewed HEAD: `1b400a328767089024f8531f6b7a6adabd017392`. Implementation/capture revision: `54f1c730d09b702e09c766ea2d7e88fa4686445c`.

Independently recomputed the saved sorted-path/file-byte source fingerprint algorithm:

- Tracked source SHA-256: `e9ea64343169a562417e6bdbae543d9d141e73d761b72b34587b129de24ab91c`.
- Composed source SHA-256: `0db3942e6992cfab1da22db4bfd35d42c319ef799572729dfe507c44041fd158`.

Both exactly match saved candidate metadata and strict matrix provenance. The composed fingerprint includes preserved preexisting dirty files and two preexisting untracked test inputs. The report's covered-file digest is the canonical fingerprint output, including the new summary, read-progress regression, accessible-name helper and response-contract test.

Inspected actual code diffs, focused assertions, raw current browser JSON, client log, saved matrix/capture/export results and the corrected E8 screenshot. Every current browser case in the parsed voting/UI/timer/capture reports has expected status; no skipped/flaky/retried cases were reported. The old aggregate result file still records the historical 77/78 run; the correction-specific raw reports and final result file establish the current gate. No old result was overwritten into a pass.

Server and presentation owning source/test inputs have no committed change since their passing gate; the current composed candidate preserves the previously reviewed dirty baseline. Thus 693 server and 24 presentation results are retained unchanged-input evidence, not claimed new reruns. Source hashes establish tested local content, not deployment or actual-provider acceptance.

## Observable Truths

The four roadmap criteria and 38 unique PLAN truths remain in scope; duplicate shared obligations are listed once. The two remaining uncertain truths belong to the final human checkpoint.

| # | Truth | Status | Evidence |
|---|---|---|---|
| 1 | A facilitator can choose eligible cards and invite participants into a voting session on those cards. (VOTE-01) | VERIFIED | Native classifier, selected IDs, authenticated start and recipient invitation; current complete three-engine voting gate passes 78/78. |
| 2 | A facilitator can assign each participant an individual vote allowance. (VOTE-02) | VERIFIED | Input default 5 and integer 1–99 validation; immutable participant rows; current setup/server boundary tests passed. |
| 3 | A participant can vote only on eligible cards and cannot spend more than their allowance, including through concurrent attempts or retried requests. (VOTE-03) | VERIFIED | Native eligibility + private-revision transaction + remaining allowance + exact digest receipts; saved concurrency/deletion/recovery tests passed. |
| 4 | Participants can see the results after voting ends and continue editing and discussing the selected cards. (VOTE-04) | VERIFIED | End aggregates → recipient snapshot → ranked list/badges; @09-07 end/refresh/edit/comment/new-session journey passed across engines. |
| 5 | A writer can start exactly one active durable session on a selected native card and see its invitation after refresh. (09-01) | VERIFIED | Server unique active-session index, transactional start and recipient read; saved @09-01 start/refresh cases passed in all three engines. |
| 6 | Viewers can observe but cannot start; creating a session does not implicitly join its creator. (09-01) | VERIFIED | Writer capability checks and joined=0 insertion; @09-01 role/creator assertions passed. |
| 7 | Voting migration preserves supported legacy backups and validates new backups from the start. (09-01) | VERIFIED | Exact v14 backup schema and legacy count normalization; current server backup/restore tests passed. |
| 8 | D-08 privacy and D-12 scope fencing hold across every reachable slice; pending values never appear confirmed. (09-01) | VERIFIED | Recipient-only SQL/strict decoder, lifetime fencing and nonoptimistic view; privacy/access/receipt tests plus fresh named pending-state check passed. |
| 9 | Approved UI states are obligations, never silent omissions; earlier backlog deferrals remain unchanged. (09-01) | VERIFIED | E8 failed/loading states now distinct; E3 count/privacy and E4 exact count-bearing accessible names are asserted by the corrected 54/54 UI gate. All 150 state obligations pass. |
| 10 | Sticky notes, text-bearing shapes and individual topics can be selected explicitly; groups do not silently expand. (09-02) | VERIFIED | Client imports shared votingCards classifier; explicit selectedElements IDs; eligibility parity and @09-02 native cases passed. |
| 11 | Each checked writer has an immutable integer allowance from 1 through 99, default 5. (09-02) | VERIFIED | Start validates safe integer 1–99, setup defaults to 5, no allowance-update action; @09-02 boundary cases passed. |
| 12 | Draft selection survives local panel close, while account/board change clears it; start revalidates current cards and invitees. (09-02) | VERIFIED | Panel-close retains draft; scope effect clears it; transaction rechecks native cards/writers; @09-02 and responsive draft cases passed. |
| 13 | Creation never joins; invited writers join deliberately and resume joined state after refresh. (09-03) | VERIFIED | Creation uses joined=0; explicit join and refresh resume exercised in the current complete 78/78 gate, including WebKit. |
| 14 | Joined users can repeatedly add to a card or remove their own vote while remaining allowance updates atomically. (09-03) | VERIFIED | Private-revision CAS and allowance check within one transaction; concurrency tests and @09-03 add/remove assertions passed. |
| 15 | An observer, Viewer or facilitator sees no other person's ballot, spending or participation state; same-account races cannot overspend. (09-03) | VERIFIED | Actor-bound projection and private revision, own counts only; concurrency/privacy tests passed. |
| 16 | Only committed deletion refunds votes; rejected writes and receipt replays cause no refund. (09-04) | VERIFIED | commitVotingAvailability is called inside successful document SQL transaction; deletion rollback/replay tests and browser cases passed. |
| 17 | Undo restores exact card eligibility with a new generation and zero votes. (09-04) | VERIFIED | Generation increments on native availability changes; ballot removal on committed delete; delete/Undo/recast cases passed. |
| 18 | Cards remain editable and movable, and local collapse/offscreen state does not refund votes. (09-04) | VERIFIED | Native edits remain separate; SQL before/after identity checks ignore local visibility; deletion and local-reveal browser cases passed. |
| 19 | Pending immutable intent is persisted before any mutation transport; a persistence failure prevents sending. (09-05) | VERIFIED | Awaited strict IndexedDB transaction completion before fetch; fresh named journal-failure test passed with no mutation transport. |
| 20 | Unknown requests stay blocked through refresh until exact terminal acknowledgment or rejection fencing. (09-05) | VERIFIED | Exact receipt lookup/reconcile fence; fresh named unknown/unreadable-fence test passed; saved cross-tab/refresh browser cases passed. |
| 21 | Reconnect, account switches and stale callbacks cannot cast a new vote or disclose an old scope. (09-05) | VERIFIED | Account/board/doc/epoch scope, lifetime abort and serial guards; controller scope cases and recovery/access browser cases passed. |
| 22 | Another participant's join/cast/remove cannot change an observer's voting payload, cursor, response metadata or trigger a ballot-driven delivery. (09-06) | VERIFIED | Private changes advance only actor revision; live poll compares recipient cursors; whole-response/metadata and held-poll privacy tests passed. |
| 23 | Poll delivery rechecks current account, board access, role, connection and recovery epoch. (09-06) | VERIFIED | Poll reauthorizes each wake and final delivery, validates session/role/epoch/connection; access tests passed. |
| 24 | Read access loss clears protected labels/counts/overlays; write loss permits only authorized observation. (09-06) | VERIFIED | Runtime replacement clears protected UI and badges; command guards require writer; three-engine access and overlay cases passed. |
| 25 | Any current Owner/Editor can confirm end or cancel regardless of invitation; Viewers cannot. (09-07) | VERIFIED | Writer authorization independent of invitation, explicit confirmation handlers; results/access tests and browser confirmation cases passed. |
| 26 | End freezes available eligible cards including zeros, assigns competition ranks, deletes personal ballots and reveals aggregates only. (09-07) | VERIFIED | Transactional zero-inclusive aggregate INSERT, competition ranks, DELETE ballots; @09-07 SQL and browser results checks passed. |
| 27 | Cancel stores no results and deletes ballots; exact receipts remain minimal; completed data survives refresh/restore with only the latest session shown. (09-07) | VERIFIED | Canceled results empty, minimal actor receipts, latest-state pointer; result/receipt and backup/restore tests passed. |
| 28 | Ordinary duplicate, editable archive import/export and recovery fork do not transfer voting sessions, invites, ballots, receipts or totals. (09-08) | VERIFIED | Transfer paths copy native documents and omit voting sidecar tables; SQL absence plus archive-byte browser assertions passed. |
| 29 | Source voting remains unchanged after transfer; destination native canvas is editable and otherwise preserved. (09-08) | VERIFIED | Source SQL state preserved and destination native editing tested by current @09-08 transfer cases. |
| 30 | Backup/restore is explicitly distinguished from canvas transfer in public guidance. (09-08) | VERIFIED | Public collaboration and user guidance distinguish canvas-only transfer from full point-in-time backup/restore. |
| 31 | Exactly one Voting trigger/store works in normal and fullscreen UI without live totals in the header. (09-09) | VERIFIED | Header mounts one tool; fullscreen portal moves the same controls; current normal/fullscreen UI cases passed. |
| 32 | Desktop remains nonmodal; below 600px a viewport-aware modal sheet contains focus and preserves drafts. (09-09) | VERIFIED | 600px switch, show/showModal, visualViewport listeners and tab containment; 320/390/707/1440 geometry/draft cases passed. Physical zoom is pending separately. |
| 33 | Opening Voting closes competing tool popovers and safely yields comments' visible slot without losing drafts. (09-09) | VERIFIED | Shared local tool-slot event closes popovers; comments retains draft; three-engine tool-coexistence and timer cases passed. |
| 34 | Open panels show only own active counts or aggregate completed totals; closed panels hide badges locally. (09-10) | VERIFIED | Badges receive the current scoped recipient view only; open/draft effect disposes projection; actor/observer and close tests passed. |
| 35 | Badges follow actual visible native bounds without overlapping comments/handles; list provides an accessible alternative. (09-10) | VERIFIED | Native elementBound/toViewCoord, visibility/gesture gating and accessible list; overlap/selection/comments cases passed at tested viewports. |
| 36 | Locate reveals the exact card locally, respects follow restrictions, and all 50 approved state/element pairs are tested. (09-10) | VERIFIED | Local property adapters restore on document update/close/unmount; no shared-write assertions and peer updates tested; strict reporter has 150/150 obligations. |
| 37 | Every voting requirement, race, access/receipt/portability boundary and all UI states have current candidate evidence. (09-11) | VERIFIED | Current full voting 78/78, UI 54/54 with 150/150 obligations, timer 9/9; retained unchanged server/privacy/presentation evidence. Historical failure preserved separately. |
| 38 | Visual review uses actual authenticated rendered voting states and an exported standalone artifact. (09-11) | VERIFIED | 26 current embedded PNGs plus two clearly historical comparisons; 18/18 capture flows; 28-image standalone export verified at 1440/390. Corrected E8 PNG independently inspected. |
| 39 | Earlier deferred work stays deferred and no synthetic/local result is called production or native-human acceptance. (09-11) | VERIFIED | Evidence labels local synthetic scope and retains earlier deferrals; no completion summary or acceptance is present. |
| 40 | The reviewer sees the exact verified synthetic candidate, visual artifact and bounded native scenarios. (09-12) | UNCERTAIN — WARNING | Plan 09-12 exact-candidate native preparation/walkthrough remains pending. Its acceptance record is an expected human-checkpoint deliverable, not a missing voting implementation. |
| 41 | User acceptance is recorded only after an explicit response, with limitations preserved. (09-12) | UNCERTAIN — WARNING | Explicit native/product acceptance remains pending. No approval inferred and VOTE-01–VOTE-04 remain phase-open. |
| 42 | D-13/D-14 are already approved and are not asked again. (09-12) | VERIFIED | CONTEXT explicitly records approval of both storage rules; no repeated approval requested. |


**Score: 40/42.** No current implementation truth failed. Two human-checkpoint truths remain uncertain; no overrides were applied. Behavior-dependent implementation evidence comes from actual current/unchanged-input executed tests, not symbol presence alone. Native human checks remain explicitly unverified.

## Required Artifacts, Wiring and Data Flow

Initial three-level artifact inspection found all 33 declared entries in Plans 09-01–09-11 substantive and wired. Narrow regression inspection confirms those artifacts remain, with the completed 09-11 summary and corrected UI tests added. The Plan 09-12 acceptance record is still absent because its human-checkpoint work has not begun. It is a pending acceptance deliverable, not an implementation gap requiring an invented failure or premature acceptance record.

| Path / family | Production wiring and authoritative source | Result |
|---|---|---|
| server/boards/voting.ts and voting-eligibility.ts | Routes register strict start/read/actions/receipt endpoints; native bytes classify identities; SQL stores sessions, allowances, actor ballots and aggregates | VERIFIED |
| src/header/VotingControls.tsx and src/canvas/account/voting.ts | Header mounts one tool; scoped store reads real endpoints and drives all rendered values/actions | VERIFIED |
| src/canvas/voting/storage.ts | Strict IndexedDB transaction completes before mutation transport; exact ownership resolution | VERIFIED |
| server/boards/documents.ts | Availability/refund update occurs in accepted native SQL transaction | VERIFIED |
| server/boards/collaboration.ts and live-source.ts | Current actor-specific projection and private cursors, delivery-time access/session/epoch fences | VERIFIED |
| VotingBadges.tsx, anchors.ts and BlockSuiteCanvas.tsx | Scoped recipient projection over native bounds; local reveal cleanup and accessible list | VERIFIED |
| Backup/restore and transfer paths | Exact versioned schema; canvas-only copies/imports/forks omit voting sidecars | VERIFIED |
| Responsive controls, shared tool slot and CSS | Existing portal, modal boundary and draft-preserving comments/timer coordination | VERIFIED in automated scope |
| UI reporter and visual export | Actual state observations and synthetic current PNGs; historical before images labeled | VERIFIED |
| 09-ACCEPTANCE.md | Awaiting Plan 09-12 preparation and explicit human disposition | PENDING HUMAN — WARNING |

The generic key-link checker originally missed extensionless/indirect links. Manual imports, endpoint calls and consumer traces establish the actual connections; no new wiring failure was found. Header mounts controls, routes registers voting, documents commits availability, collaboration projects per recipient, live-source delivers to the scoped controller, and BlockSuiteCanvas mounts badges. The final acceptance links remain pending human workflow.

| Rendered value | Actual source | Data flow |
|---|---|---|
| Selected card IDs/names | Native document classifier and explicit selection | FLOWING |
| Invitable writers / allowances | Authorized SQL roster plus controlled setup, validated transactionally | FLOWING |
| Own confirmed count / remaining | Actor-bound ballot rows and immutable allowance | FLOWING |
| Completed rank / totals | Frozen aggregate rows, ordered and ranked at projection | FLOWING |
| Availability / refund | Accepted native before/after identity transaction | FLOWING |
| Loading / failed retry | Explicit controller read-progress flag, ownership-fenced finally and error state | FLOWING; corrected |
| Accessible vote-action count | Same confirmed own count rendered in ballot | FLOWING; pending requests retain confirmed count |

No inspected dynamic value ends in unpopulated hardcoded data.

## Behavioral Spot-Checks and Gate Evidence

Fresh independent rereview command:

`npm test -- src/canvas/account/voting.test.ts -t 'distinguishes a failed read from a held retry and clears failure after confirmed recovery'`

Result: **1 passed, 246ms**; the other 19 tests were excluded by the intentional named filter. It exercises failed read → held retry → successful authoritative recovery. No broad suite or server/browser was started by this rereview.

The initial independent review also ran three named controller checks successfully: journal failure prevents transport; unknown/unreadable fence retains ownership; pending confirmed values reject stale scope responses. Current full client evidence includes those cases after the read-state change.

| Gate | Current result | Scope |
|---|---|---|
| Full client | 459/459; 40 files; 16.07s | Raw corrected-candidate log inspected |
| Full server | 693/693; 38 files; 212.36s | Retained unchanged server inputs |
| Static checks/build | Both static checks pass; Vite 10.61s | Saved corrected-candidate logs |
| Five-file voting browser | **78/78; 504.06s** | Three engines; raw per-case statuses inspected |
| Strict voting UI | **54/54; 248.70s** | 150/150 obligations, 270 matrix assertions plus focused contract assertions |
| Timer browser | **9/9; 88.47s** | Three engines |
| Additional presentation | **24/24; 160.85s** | Retained unchanged owning inputs |
| Capture flows | 18/18; 74.17s | Repeated existing UI flows; excluded from distinct denominator |
| Export | 28 images/anchors, zero page errors/external requests/overflow at 1440/390 | 26 current PNGs and two historical comparisons |

**165/165 distinct browser cases:** 141 current voting/UI/timer cases plus 24 retained presentation cases. Captures, reruns and 150 state observations are not extra distinct cases.

### Probe Execution

No phase-declared shell probe exists. Runnable evidence comprises the actual Vitest/Playwright gates above.

## Re-verification Findings and Dispositions

### G1 — current runtime gate closed; historical cause remains unknown

The earlier preceding-candidate run remains **77/78**, with the WebKit invited-editor scenario reporting a timer access-control console error during cleanup. Its resource correlation and cause were not established. Focused diagnostic passes and successful cancellation without a console error do not explain it.

The subsequent **complete** current-candidate run passes all 78 cases, including that WebKit journey, with zero skipped/flaky/retried cases. This satisfies the current runtime gate. No timer-source fix, console suppression, causal explanation, user exception or deferral is claimed. Historical failure remains visible as reliability context.

### G2 — corrected E8 failed/loading state

The controller now emits explicit loading on read, clears prior error for a missing-snapshot retry, and clears loading in an ownership-fenced finally. Commands/offline transitions retire loading. The UI uses that state for tooltip/progress/retry visibility.

Current error capture shows Voting unavailable, the failure message and Retry loading without stale Loading voting text. Browser assertions also hold retry in flight and ensure old error/duplicate retry disappear. The fresh named controller test passes the transition.

### G3 — corrected E3 invitation and E4 accessible names

Actual controls now show available eligible-card count and the privacy explanation before Join. Add/Remove accessible names include action, full card label and confirmed Your votes count.

Exact browser assertions verify invitation copy and names at zero and acknowledged one; held pre-commit assertions keep zero before acknowledgment. The anchored helper allows a numeric confirmed count without weakening the dedicated exact-name assertions. Current UI gate passes in all three engines; saved accessible-name metadata and refreshed captures agree.

### G4 — remaining human checkpoint

Plan 09-12 preparation and explicit native/product verdict remain pending. The initial report classified the missing acceptance artifact as a closure blocker; after the implementation gates pass, it is tracked as the planned human checkpoint and routes the phase to human_needed. It has not been silently completed or deferred.

### Advisory (New Scope, Unevidenced)

No new implementation concern was found in this narrow rereview. Historical unexplained runtime behavior remains recorded above; its clean current gate is not a root-cause claim.

### Metadata Consistency

The current summary, execution, validation and UI review identify the same implementation revision/fingerprints and passing current gates. Older execution paragraphs preserve their earlier blocked-candidate scope; the final corrected-candidate disposition is authoritative for current results.

The summary's `requirements-completed` field lists VOTE-01–VOTE-04, while its prose explicitly limits that field to plan coverage. This report treats it solely as plan coverage: all four phase requirements remain open until Plan 09-12 native/product disposition. Validation remains `nyquist_compliant: false`; no Nyquist certification is inferred.

## Requirements and Decision Coverage

| Requirement | Implementation evidence | Phase disposition |
|---|---|---|
| VOTE-01 | Explicit native cards, writer invitations and one active session; complete current browser gate | Human acceptance pending |
| VOTE-02 | Default 5, safe integer 1–99, immutable individual allowance | Human acceptance pending |
| VOTE-03 | Private ballots, concurrency/CAS, eligibility, deletion/refund, durable exact receipts | Human acceptance pending |
| VOTE-04 | Confirmed aggregate results, ranks, refresh, native editing/comments and transfer boundaries | Human acceptance pending |

All four IDs are claimed by approved plans; no orphaned requirement. Requirement completion boxes were not edited.

The earlier canonical decision-coverage query could not parse the plain D-01 format; automated count remains unevaluated. Manual mapping found all D-01–D-14 represented by setup/roles, ballot/privacy/terminal behavior, deletion and recovery, transfer and backup boundaries. No prohibitions/backstop-tagged truths are declared. Existing approved D-13/D-14 decisions are preserved.

## Test Quality and Anti-Patterns

Initial audit verified whole-response privacy assertions, controlled SQL races, native document/byte invariance for local reveal and cleanup across peer updates/close/navigation/deletion. Narrow rereview confirms the added assertions now test the three previously omitted UI obligations. The 150-state matrix continues to mean observed state coverage, not universal proof of every UI requirement.

No new placeholder, unpopulated data flow, disabled test or unresolved debt marker was found in the reviewed correction. Source and tests were not modified by the verifier.

## Human Verification Required

1. **Prepared candidate and native interaction:** execute Plan 09-12 on the exact synthetic candidate; inspect native 200% zoom, physical pointer/touch/keyboard, narrow/fullscreen controls, dialogs and draft-preserving timer/comments coexistence. Expected: readable, reachable controls and correct focus behavior.
2. **Chromium native Escape:** verify actual fullscreen exit while retaining confirmed ballot state. Current harness Escape remains unverified; separate API cleanup passed. This is an evidence gap, not an asserted native defect.
3. **Explicit product/visual disposition:** review setup, invitation, own ballot, confirmation, results and continued editing/discussion. Save the user's actual response and candidate scope. No approval may be inferred from current automation.

Existing spoken assistive-technology backlog 999.3 and earlier approved deferrals remain unchanged. No new deferral is created.

## Next Disposition

Implementation and current automated gates are ready for Plan 09-12's bounded native/product review. Phase completion and requirement closure remain pending the human disposition. This report updates only independent verification.

Evidence: [09-11-SUMMARY.md](09-11-SUMMARY.md) (plan-level deliverables and scope), [09-EXECUTION.md](09-EXECUTION.md) (current results and preserved failure history), [09-VALIDATION.md](09-VALIDATION.md) (task/requirement map), [09-UI-REVIEW.md](09-UI-REVIEW.md) (corrected visual findings), [09-VISUAL-REVIEW.html](09-VISUAL-REVIEW.html) (current synthetic capture export and historical comparisons), [09-12-PLAN.md](09-12-PLAN.md) (pending native/product acceptance).

---
_Verifier: independent gsd-verifier. Report-only rereview; no source edits, phase acceptance, deployment or commit._
