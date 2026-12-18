---
phase: 09-voting
verified: 2026-11-10T04:55:09Z
status: passed
score: 42/42 must-haves verified
covered_files: [".planning/phases/09-voting/09-01-PLAN.md",".planning/phases/09-voting/09-01-SUMMARY.md",".planning/phases/09-voting/09-02-PLAN.md",".planning/phases/09-voting/09-02-SUMMARY.md",".planning/phases/09-voting/09-03-PLAN.md",".planning/phases/09-voting/09-03-SUMMARY.md",".planning/phases/09-voting/09-04-PLAN.md",".planning/phases/09-voting/09-04-SUMMARY.md",".planning/phases/09-voting/09-05-PLAN.md",".planning/phases/09-voting/09-05-SUMMARY.md",".planning/phases/09-voting/09-06-PLAN.md",".planning/phases/09-voting/09-06-SUMMARY.md",".planning/phases/09-voting/09-07-PLAN.md",".planning/phases/09-voting/09-07-SUMMARY.md",".planning/phases/09-voting/09-08-PLAN.md",".planning/phases/09-voting/09-08-SUMMARY.md",".planning/phases/09-voting/09-09-PLAN.md",".planning/phases/09-voting/09-09-SUMMARY.md",".planning/phases/09-voting/09-10-PLAN.md",".planning/phases/09-voting/09-10-SUMMARY.md",".planning/phases/09-voting/09-11-PLAN.md",".planning/phases/09-voting/09-11-SUMMARY.md",".planning/phases/09-voting/09-12-PLAN.md",".planning/phases/09-voting/09-12-SUMMARY.md",".planning/phases/09-voting/09-ACCEPTANCE.md",".planning/phases/09-voting/09-CLOSURE.md",".planning/phases/09-voting/09-NATIVE-REFINEMENTS.md",".planning/phases/09-voting/09-REVIEW-DISPOSITION.md",".planning/phases/09-voting/09-REVIEW.md",".planning/phases/09-voting/09-SECURITY.md",".planning/phases/09-voting/09-UI-REVIEW.md",".planning/phases/09-voting/09-UI-SPEC.md",".planning/phases/09-voting/09-VALIDATION.md","USER_GUIDE.md","docs/COLLABORATION.md","scripts/open-native-review.mjs","scripts/prepare-voting-review.mjs","server/boards/collaboration.test.ts","server/boards/collaboration.ts","server/boards/documents.ts","server/boards/imports.ts","server/boards/presentation-response.test.ts","server/boards/recovery-forks.ts","server/boards/routes.ts","server/boards/voting-access.test.ts","server/boards/voting-concurrency.test.ts","server/boards/voting-deletion.test.ts","server/boards/voting-eligibility.ts","server/boards/voting-portability.test.ts","server/boards/voting-privacy.test.ts","server/boards/voting-receipts.test.ts","server/boards/voting-results.test.ts","server/boards/voting.test.ts","server/boards/voting.ts","server/storage/backup-validation.ts","server/storage/backup.test.ts","server/storage/restore.test.ts","server/storage/restore.ts","src/boards/ShareBoardDialog.tsx","src/boards/operations.ts","src/canvas/BlockSuiteCanvas.tsx","src/canvas/DrawingPalette.tsx","src/canvas/StickyNoteTool.tsx","src/canvas/Tooltips.tsx","src/canvas/account/live-source.test.ts","src/canvas/account/live-source.ts","src/canvas/account/mutation-guard.test.ts","src/canvas/account/mutation-guard.ts","src/canvas/account/note-focus-lease.test.ts","src/canvas/account/note-focus-lease.ts","src/canvas/account/presentation.ts","src/canvas/account/reservations.ts","src/canvas/account/voting.test.ts","src/canvas/account/voting.ts","src/canvas/arrangement.ts","src/canvas/comments/CommentsPanel.tsx","src/canvas/recovery-archive.ts","src/canvas/runtime.ts","src/canvas/sticky.test.ts","src/canvas/sticky.ts","src/canvas/voting/VoteStepper.tsx","src/canvas/voting/VotingBadges.tsx","src/canvas/voting/anchors.ts","src/canvas/voting/click.test.ts","src/canvas/voting/click.ts","src/canvas/voting/eligibility.test.ts","src/canvas/voting/observe.test.ts","src/canvas/voting/observe.ts","src/canvas/voting/storage.test.ts","src/canvas/voting/storage.ts","src/header/Header.tsx","src/header/MenuIcon.tsx","src/header/TimerControls.tsx","src/header/VotingControls.tsx","src/header/header-responsive.css","src/header/timer.css","src/header/voting.css","src/index.css","tests/board-sharing.spec.ts","tests/canvas-native-refinement.spec.ts","tests/follow-me-fixtures.ts","tests/header-native-refinement.spec.ts","tests/menu-sharing-refinement.spec.ts","tests/voting-access.spec.ts","tests/voting-accessible-names.ts","tests/voting-deletion.spec.ts","tests/voting-native-refinement.spec.ts","tests/voting-portability.spec.ts","tests/voting-recovery.spec.ts","tests/voting-ui-matrix-reporter.ts","tests/voting-ui-matrix-support.ts","tests/voting-ui.spec.ts","tests/voting.spec.ts"]
covered_digest: "v4:sha256:c37075d73e86cb8b14e57887a36db2c793ff0afeac9ae78996a15d32cc231ed2"
behavior_unverified: 0
overrides_applied: 1
overrides:
  - must_have: "Open panels show only own active counts or aggregate completed totals; closed panels hide badges locally."
    reason: "User-requested canvas-first voting supersedes panel-closed badge hiding. Connected vote capsules remain reachable with the panel closed, preserving private confirmed counts, explicit Join and editing gestures. The final amended candidate was explicitly accepted within recorded scope."
    accepted_by: "user"
    accepted_at: "2026-11-10"
re_verification:
  previous_status: human_needed
  previous_score: 40/42
  gaps_closed:
    - "Plan 09-12 exact-candidate preparation and explicit scoped user acceptance are recorded."
  gaps_remaining: []
  regressions: []
decision_coverage:
  honored: null
  total: null
  not_honored: []
human_verification: []
deferred:
  - truth: "Native fullscreen Escape, native timer/comments coexistence and remaining unreviewed native browser/touch checks."
    addressed_in: "Phase 999.17"
    evidence: "Final scoped human acceptance on 2026-11-10 explicitly defers these checks; ROADMAP backlog 999.17 owns their later verification. No native pass is asserted."
---

# Phase 9: Voting Verification Report

**Status: passed within the explicitly accepted scope. Score: 42/42 (41 VERIFIED, one PASSED by accepted override).** The voting goal is achieved for VOTE-01–VOTE-04. The two previously pending human-checkpoint truths now have explicit acceptance evidence. Native fullscreen Escape, native timer/comments coexistence and remaining unreviewed native browser/touch checks remain **unverified and deferred to 999.17**.

**Phase goal:** As a board Owner or Editor, I want to run a voting session on selected cards with invited writers and individual allowances, so that participants can prioritize ideas privately and review shared aggregate results before continuing collaboration.

**Verified:** 2026-11-10T04:55:09Z. **Candidate:** `c906e7781a3348d95758a4c85688686af0755492` with the preserved working-tree baseline. **Mode:** MVP; the canonical user-story validator returned true. **Re-verification:** after the 2026-11-07 `human_needed`, 40/42 checkpoint.

## User Flow Coverage

| Step | Expected user outcome | Evidence | Status |
|---|---|---|---|
| Select and invite | Writer explicitly chooses native cards and admitted writers | Native selection adapter → controls → strict authenticated start transaction; setup tests and accepted invitation/start observations | VERIFIED |
| Assign allowances | Each invited writer receives a fixed individual allowance | Default 5, validated integer 1–99, immutable SQL participant allowance; fresh boundary tests | VERIFIED |
| Join and prioritize privately | Deliberate Join; repeated add/remove within allowance, confirmed own counts only | Actor-filtered projection, private revision/receipt transactions, controller journal and direct canvas chip/list controls; race/privacy tests and scoped human outcomes | VERIFIED |
| Recover or change cards | Unknown requests retain exact ownership; committed deletion refunds and Undo requires recast | Durable journal/fence, native document transaction, generation checks; fresh controller/server and retained browser evidence | VERIFIED |
| End and review | Writer confirms End; readers receive ranked aggregate results | Transactional aggregate freeze/ballot cleanup → live delivery → results list and badges; fresh server and final affected three-engine checks | VERIFIED |
| Continue collaboration | Cards remain editable and discussion remains available | Retained end/results/edit/comment journey, revised native editing tests and accepted Chrome/macOS editing outcomes | VERIFIED |
| Accept reviewed experience | Explicit final-candidate response with limits | [09-ACCEPTANCE.md](09-ACCEPTANCE.md) (exact final response, candidate and native deferrals) | VERIFIED |

## Evidence Integrity and Scope

This independent rereview inspected implementation, real data queries, registration/call sites, test assertions, fresh raw client/server logs and the final acceptance record. The summaries supply navigation and history; their completion declarations are not implementation proof. No source edit, new test run, service startup or commit was performed by this verifier. The orchestrator explicitly supplied the completed serialized regression lane, so duplicate broad runs were avoided.

The fresh raw logs independently show **476/476 client tests in 43 files (15.58 seconds)** and **693/693 server tests in 38 files (208.98 seconds)**. The first restricted server attempt remains **117 passed / 576 failed (81.88 seconds)** with `listen EPERM` and secondary teardown failures. The authorized local-listener rerun is the passing current server gate; the failed invocation remains historical evidence.

The final affected browser gate is **9/9 across Chromium, Firefox and WebKit (1.4 minutes)**, reported by the executing orchestrator and recorded in the final acceptance amendment. This verifier inspected the corresponding assertions; it did not independently launch or recapture that run. Both static checks passed in the orchestrator closure lane. [09-CLOSURE.md](09-CLOSURE.md) (fresh regression ledger) supersedes the audit reports' earlier pending-server snapshots.

The original **78/78 voting browser**, **54/54 UI**, **150/150 state obligations**, timer and presentation results retain their recorded revisions. Later refinement evidence supplements them, including its own complete UI matrix and bounded gesture/results follow-ups. They are not described as fresh full runs on today's candidate. The original 77/78 WebKit timer-console failure and later intermittent cleanup failure retain their unknown cause. Interrupted/zero-completion attempts receive no pass credit.

The canonical fingerprint covers current implementation/test inputs and stable phase evidence. The tool automatically included all twelve PLAN/SUMMARY pairs. Mutable requirement, roadmap and general project-state bookkeeping is excluded, so the orchestrator may update requirement dispositions after this verdict. Existing unrelated dirty files were preserved; a file's inclusion as a composed verification input does not attribute all its changes to this phase.

## Observable Truths

All four roadmap success criteria and 38 unique additional plan truths are retained. The original wording is preserved below; row 34 records an explicit accepted change. Evidence mentioning earlier browser/matrix results carries the revision limits above.

| # | Truth | Status | Evidence |
|---|---|---|---|
| 1 | A facilitator can choose eligible cards and invite participants into a voting session on those cards. (VOTE-01) | VERIFIED | Header.tsx:204 mounts VotingControls; selectedVotingCards supplies exact native IDs; voting.ts:278 revalidates cards and writer roster inside the start transaction. Setup/browser evidence retained; fresh server/client gates pass. |
| 2 | A facilitator can assign each participant an individual vote allowance. (VOTE-02) | VERIFIED | VotingControls.tsx:316 defaults checked invitees to 5; invalidAllowance rejects nonintegers/outside 1–99; voting.ts validStart and schema enforce immutable allowances. Fresh server/client suites exercise boundary cases. |
| 3 | A participant can vote only on eligible cards and cannot spend more than their allowance, including through concurrent attempts or retried requests. (VOTE-03) | VERIFIED | voting.ts:238–262 checks own revision, joined status, exact generation/native availability and remaining allowance transactionally. voting-concurrency.test.ts:87 asserts persisted last-vote races and :101 exact replay; fresh full server gate passes. |
| 4 | Participants can see the results after voting ends and continue editing and discussing the selected cards. (VOTE-04) | VERIFIED | voting.ts:225–236 freezes aggregates and deletes ballots; VotingControls.tsx:214–235 renders ranks/totals/locate and fresh setup. Retained @09-07 edit/comment journey, accepted Chrome/macOS editing and final affected 9/9 support continuity. |
| 5 | A writer can start exactly one active durable session on a selected native card and see its invitation after refresh. (09-01) | VERIFIED | Unique partial voting_one_active index, start transaction, durable board pointer and authenticated GET remain wired; retained @09-01 refresh journey and fresh server gate. |
| 6 | Viewers can observe but cannot start; creating a session does not implicitly join its creator. (09-01) | VERIFIED | Current write-capability checks precede and follow commit barrier; participants default joined=0. Active role tests run in the passing server suite. |
| 7 | Voting migration preserves supported legacy backups and validates new backups from the start. (09-01) | VERIFIED | backup-validation.ts:130–163 independently checks exact schema, relational/terminal invariants; restore.ts:28 normalizes all seven relations. Fresh full server gate includes backup and restore. |
| 8 | D-08 privacy and D-12 scope fencing hold across every reachable slice; pending values never appear confirmed. (09-01) | VERIFIED | Actor-filtered SQL, strict decodeVoting, lifetime fencing and confirmed snapshots remain in production; privacy/access/receipt/controller behavioral families pass in fresh suites. |
| 9 | Approved UI states are obligations, never silent omissions; earlier backlog deferrals remain unchanged. (09-01) | VERIFIED | Original 150/150 state obligations retain recorded revision; final affected 9/9 and accepted UI amendments cover changed labels/results/confirmation surfaces. Existing deferrals remain recorded. |
| 10 | Sticky notes, text-bearing shapes and individual topics can be selected explicitly; groups do not silently expand. (09-02) | VERIFIED | anchors.ts:60 uses exact selectedElements IDs and shared votingCards classifier; no group expansion. Native parity cases are in fresh client gate; retained mixed-native browser journey. |
| 11 | Each checked writer has an immutable integer allowance from 1 through 99, default 5. (09-02) | VERIFIED | UI default 5 and exact safe integer 1–99 checks match server validation and stored allowance constraint; no update action exists. Fresh boundary tests. |
| 12 | Draft selection survives local panel close, while account/board change clears it; start revalidates current cards and invitees. (09-02) | VERIFIED | Closing changes open only; scope effect resets cards/invites and disposes controller; server revalidates native cards/current writers at Start. Retained browser draft coverage and fresh stale-start tests. |
| 13 | Creation never joins; invited writers join deliberately and resume joined state after refresh. (09-03) | VERIFIED | Schema creation leaves joined=0; explicit join increments only own revision; refresh reads joined state. Retained browser journey and fresh server tests. |
| 14 | Joined users can repeatedly add to a card or remove their own vote while remaining allowance updates atomically. (09-03) | VERIFIED | Own revision, remaining derived from SQL ballots and same-transaction add/remove enforce atomic allowance. voting-concurrency.test.ts:122–145 checks refund and competing mutations; fresh server pass. |
| 15 | An observer, Viewer or facilitator sees no other person's ballot, spending or participation state; same-account races cannot overspend. (09-03) | VERIFIED | votingSnapshot binds participant/count queries to current session actor; private mutations leave public revision unchanged. Whole-response privacy and race assertions pass in fresh server suite. |
| 16 | Only committed deletion refunds votes; rejected writes and receipt replays cause no refund. (09-04) | VERIFIED | documents.ts:115–148 computes before/after native identities and invokes commitVotingAvailability inside accepted SQL transaction; replay/admission paths precede it. Fresh deletion rollback/replay suite. |
| 17 | Undo restores exact card eligibility with a new generation and zero votes. (09-04) | VERIFIED | commitVotingAvailability increments generation on availability change and removes ballots on committed deletion; current add validates generation. Fresh deletion suite and retained real Undo journey. |
| 18 | Cards remain editable and movable, and local collapse/offscreen state does not refund votes. (09-04) | VERIFIED | Native existence classifier preserves frozen identity through text/geometry changes; local anchor visibility never writes ballots. Retained edit/move/local-reveal browser assertions and fresh server deletion tests. |
| 19 | Pending immutable intent is persisted before any mutation transport; a persistence failure prevents sending. (09-05) | VERIFIED | command awaits storage.claim before action fetch; storage resolves only on strict transaction completion. Fresh controller/storage tests assert zero transport on abort/failure. |
| 20 | Unknown requests stay blocked through refresh until exact terminal acknowledgment or rejection fencing. (09-05) | VERIFIED | Unknown receipt calls exact reconcile fence; pending is released only after validated terminal response and storage.resolve. Fresh held-original receipt and controller tests; retained refresh/cross-tab browser coverage. |
| 21 | Reconnect, account switches and stale callbacks cannot cast a new vote or disclose an old scope. (09-05) | VERIFIED | Current lifetime/scope guards, serial ownership and abort cleanup fence callbacks; online calls check, not a new ballot command. Fresh controller/access suites and retained recovery/browser transitions. |
| 22 | Another participant's join/cast/remove cannot change an observer's voting payload, cursor, response metadata or trigger a ballot-driven delivery. (09-06) | VERIFIED | Private join/add/remove advances only own private_revision; live poll compares actor projection. voting-privacy.test.ts:103 compares full body/headers and :118 holds observer poll; fresh server gate. |
| 23 | Poll delivery rechecks current account, board access, role, connection and recovery epoch. (09-06) | VERIFIED | collaboration.ts:256 rechecks read capability, connection/session/epoch before delivery; actor snapshot created inside poll. Fresh access-barrier/held-poll suite. |
| 24 | Read access loss clears protected labels/counts/overlays; write loss permits only authorized observation. (09-06) | VERIFIED | VotingControls scope effect clears state and controller; VotingBadges uses accessScopeCurrent; write guards remove mutations. Fresh access tests and final affected read-revocation browser case. |
| 25 | Any current Owner/Editor can confirm end or cancel regardless of invitation; Viewers cannot. (09-07) | VERIFIED | Terminal commands require current writer independent of invitation; UI explicit confirmation and server post-barrier capability check remain. Fresh end/cancel access tests. |
| 26 | End freezes available eligible cards including zeros, assigns competition ranks, deletes personal ballots and reveals aggregates only. (09-07) | VERIFIED | Zero-inclusive aggregate INSERT, ballot DELETE and competition-rank projection remain wired; voting-results.test.ts:94 asserts exact 4/4/1/0 totals and ranks plus empty ballot rows; fresh server pass. |
| 27 | Cancel stores no results and deletes ballots; exact receipts remain minimal; completed data survives refresh/restore with only the latest session shown. (09-07) | VERIFIED | Cancel creates no results, terminal DTO has no invitation, receipt contains minimal acknowledgment, latest pointer governs display. Fresh result/receipt/backup/restore suites. |
| 28 | Ordinary duplicate, editable archive import/export and recovery fork do not transfer voting sessions, invites, ballots, receipts or totals. (09-08) | VERIFIED | Transfer paths retain canvas-only allowlists and fresh identities; portability tests assert all seven destination tables empty plus archive bytes. Fresh server portability suite; retained browser transfers. |
| 29 | Source voting remains unchanged after transfer; destination native canvas is editable and otherwise preserved. (09-08) | VERIFIED | Server portability assertions compare source rows/native bytes; retained native destination edit/reopen journeys remain evidence. No new transfer implementation change. |
| 30 | Backup/restore is explicitly distinguished from canvas transfer in public guidance. (09-08) | VERIFIED | USER_GUIDE.md and docs/COLLABORATION.md retain explicit distinction between canvas transfer and full point-in-time operator backup, including historical backup retention. |
| 31 | Exactly one Voting trigger/store works in normal and fullscreen UI without live totals in the header. (09-09) | VERIFIED | Header mounts one control; existing shared fullscreen portal moves that component; current header contains no vote totals. Retained fullscreen tests plus refined header evidence. |
| 32 | Desktop remains nonmodal; below 600px a viewport-aware modal sheet contains focus and preserves drafts. (09-09) | VERIFIED | VotingPanel uses visualViewport, show/showModal below 600px, native focus containment and retained scope draft; final long-label/nested-focus browser cases pass. Recorded native zoom accepted. |
| 33 | Opening Voting closes competing tool popovers and safely yields comments' visible slot without losing drafts. (09-09) | VERIFIED | useBoardToolSlot/announceBoardTool coordinates scoped visibility while drafts remain mounted. Retained automated coexistence evidence applies; remaining native coexistence is explicitly deferred to 999.17. |
| 34 | Open panels show only own active counts or aggregate completed totals; closed panels hide badges locally. (09-10) | PASSED (override) | Original panel-closed hiding is superseded by approved canvas-first UI. VotingControls.tsx:106–118 projects current view while closed; VoteStepper/Badges keep own active counts and aggregate-only results. User accepted final scoped amendment on 2026-11-10; see override. |
| 35 | Badges follow actual visible native bounds without overlapping comments/handles; list provides an accessible alternative. (09-10) | VERIFIED | Native elementBound/toViewCoord and gesture yielding still position scoped chips; approved amendment centers connected capsules below cards. Keyboard list alternative and native editing/drag regression remain; final scoped UI acceptance recorded. |
| 36 | Locate reveals the exact card locally, respects follow restrictions, and all 50 approved state/element pairs are tested. (09-10) | VERIFIED | locateVotingCard explicitly checks follow/presentation and uses reversible local reveal; retained no-shared-write/cleanup tests and 150-state matrix remain revision-scoped evidence. |
| 37 | Every voting requirement, race, access/receipt/portability boundary and all UI states have current candidate evidence. (09-11) | VERIFIED | Fresh full client/server plus both static gates, final affected 9/9 and retained complete browser/UI matrices reconcile source changes. Broader earlier matrices were not rerun today; scope is explicit. |
| 38 | Visual review uses actual authenticated rendered voting states and an exported standalone artifact. (09-11) | VERIFIED | Actual rendered standalone visual exports remain present; native-refinement, vote-chip, management and results exports supplement original 26-current/2-historical capture artifact. Final scoped visual acceptance recorded. |
| 39 | Earlier deferred work stays deferred and no synthetic/local result is called production or native-human acceptance. (09-11) | VERIFIED | Closure and acceptance retain original failures, native 999.17, prior backlog and open Phase 5. Local synthetic results remain bounded to recorded candidate/run. |
| 40 | The reviewer sees the exact verified synthetic candidate, visual artifact and bounded native scenarios. (09-12) | VERIFIED | Acceptance record gives prepared synthetic Owner/Editor/Viewer boards, exact final c906e77 candidate and current visual exports; explicit user final-candidate response records review scope. |
| 41 | User acceptance is recorded only after an explicit response, with limitations preserved. (09-12) | VERIFIED | 09-ACCEPTANCE.md:112–122 records exact response: Accept the reviewed scope; defer remaining native checks and continue. Candidate and deferred native checks are explicit. |
| 42 | D-13/D-14 are already approved and are not asked again. (09-12) | VERIFIED | CONTEXT D-13/D-14 approval remains unchanged; acceptance explicitly preserves both storage contracts. |

**Score: 42/42**, including one accepted override. No in-scope behavior-dependent truth relies on symbol presence alone: current client/server behavioral suites and retained revision-scoped browser evidence support the implementation; the final human disposition closes the bounded product review. Deferred native observations are excluded from passing evidence.

## Required Artifacts and Key Links

The canonical artifact checker passed **34/34 declared artifact entries across all twelve plans** (including repeated paths). All are substantive; current production wiring and data flow were traced manually. The generic key-link query returned `Target not referenced in source` for the 27 indirect/extensionless/documentation links. Those heuristic misses were resolved by inspecting actual calls, imports, endpoint paths, test invocation and evidence references:

| Plan(s) | From → to / actual connection | Status |
|---|---|---|
| 01 | Header.tsx:4,204 imports/mounts VotingControls; routes.ts:4,135 imports/calls registerVotingRoutes | WIRED |
| 01,07 | Voting schema/terminal invariants → independent backup validator → restore seven-table count normalization | WIRED |
| 02 | anchors.ts:2 imports shared voting-eligibility; selected IDs/controlled allowances reach controller start → server actions; roster comes from authorized participants endpoint | WIRED |
| 03,05,07 | VotingControls installs/subscribes/disposes one controller; Join/Add/Remove/End/Cancel call its actions; controller awaits strict storage claim before actual fetch and resolves exact receipts | WIRED |
| 04 | documents.ts:148 invokes commitVotingAvailability inside native commit; local anchors only gate availability, server acknowledgment governs counts/refunds | WIRED |
| 05 | Real receipt tests call registered action/receipt/reconcile routes with held-original barriers and inspect persisted state | WIRED |
| 06 | collaboration.ts:269 builds actor votingSnapshot; :273 compares public/own cursors; live-source.ts:261–264 decodes and delivers scoped projection | WIRED |
| 08 | Independent duplicate/import/fork allowlists omit voting sidecars; portability tests inspect destination tables/source invariance and exported archive bytes | WIRED |
| 09 | Controls imports MenuIcon and TimerControls slot/portal functions; CommentsPanel shares scoped visibility coordination and retains draft state | WIRED |
| 10 | BlockSuiteCanvas.tsx:199 mounts VotingBadges; controls publish existing recipient view; badge/stepper callbacks invoke same controller | WIRED |
| 10 | Browser state assertions → observed matrix annotations → strict reporter via declared Playwright reporter command | WIRED |
| 11–12 | Actual rendered exports and execution/validation records → prepared candidate → exact final response in acceptance record | WIRED |

## Data-Flow Trace

| Rendered value | Authoritative source and transport | Result |
|---|---|---|
| Selected IDs and labels | Native Yjs document → shared classifier → explicit selection; start revalidates stored native bytes | FLOWING |
| Participant roster and allowances | Current admitted writer SQL query → authenticated participants response; validated setup → immutable participant rows | FLOWING |
| Own counts and remaining | Actor-filtered ballot SQL + own allowance → strict recipient DTO/controller → shared stepper/list/canvas chip | FLOWING |
| Results and ranks | Frozen results SQL ordered by total and original position → competition rank → aggregate list and badge | FLOWING |
| Refund and recast state | Accepted native identity diff → SQL ballot deletion/generation update → authorized read/live snapshot | FLOWING |
| Loading, pending and recovery feedback | Scoped controller transitions, strict IndexedDB completion and exact receipt response | FLOWING |

Zero/empty terminal results and initial loading arrays have substantive population/transition paths. No disconnected hardcoded placeholder was found.

## Behavioral Checks and Test Quality

| Gate | Command / evidence | Result |
|---|---|---|
| Fresh client | `npm test`; independently inspected closure log | 476/476, 43 files, 15.58s — PASS |
| Restricted server attempt | `npm run test:server -- --maxWorkers=1 --no-file-parallelism`; retained raw log | 117 passed / 576 failed, 81.88s — FAILED environmental attempt |
| Fresh authorized server | Same command with authorized local listeners; independently inspected raw log | 693/693, 38 files, 208.98s — PASS |
| Static checks | `npm run typecheck`; `npm run typecheck:server`; orchestrator closure evidence | PASS |
| Final affected browser | Existing long-label/private-result/read-revocation/singular/nested-focus cases in three engines; execution record and parent handoff | 9/9, 1.4m — PASS within reported scope |
| Historical named verifier check | Failed read → held retry → confirmed recovery test, preserved below | 1/1, 246ms; historical independent behavioral check |
| Probe discovery | Phase plans declare Vitest/Playwright gates; no phase shell probe found | Not applicable; no probe result substituted |

The server runner includes `server/**/*.test.ts`; the client runner includes `src/**/*.test.ts`, so the fresh broad passes include the inspected voting behavioral families. Parent instruction required no redundant reruns; none were performed.

| Test family | Requirements | Assertion quality | Audit result |
|---|---|---|---|
| voting.test / eligibility tests | VOTE-01,02,03 | Exact native identity, authority and allowance values | Active, meaningful |
| voting-concurrency.test | VOTE-02,03 | Controlled competing requests; persisted ballot sums; exact replay and rollback | Active, behavioral |
| voting-privacy / access tests | VOTE-01,03,04 | Complete response/body/header equality; held polls and access barriers | Active, behavioral |
| voting-receipts / controller / storage | VOTE-03,04 | Held original fencing, zero forbidden transport, exact pending identity and ownership | Active, behavioral |
| voting-results / deletion / backup / restore | VOTE-03,04 | Exact ranks/totals, ballot deletion, generation/rollback and restored data | Active, behavioral |
| portability + existing browser journeys | VOTE-04 | All seven destination tables, archive-byte absence, source preservation and actual native editing | Active, behavioral |
| voting-native-refinement / voting-ui | VOTE-01–04 | Real canvas gesture isolation, server-confirmed counts, roles, ranked results and focus | Active; recorded revision scope retained |

No disabled voting requirement test or circular generated expectation was found. Hardcoded expected rank/count values independently assert the required outcome; snapshots read before an operation are used to prove invariance. No claim of external-system parity is involved.

## Requirements and Decision Coverage

| ID | Plans | Requirement | Disposition |
|---|---|---|---|
| VOTE-01 | 01–03,06,09–12 | Choose eligible cards and invite participants | SATISFIED within accepted scope; real native setup and explicit join wired |
| VOTE-02 | 01–03,09,11–12 | Assign each participant an allowance | SATISFIED; default, bounds, fixed storage and current validation agree |
| VOTE-03 | 03–07,09–12 | Vote on eligible cards within individual allowance | SATISFIED; native eligibility, own revision/allowance, exact recovery and privacy enforced |
| VOTE-04 | 04–12 | Review results and continue editing/discussion | SATISFIED within accepted scope; terminal aggregate workflow and continued collaboration evidenced |

All four phase-mapped IDs appear in plan requirements; no orphaned requirement was found. Requirement checkboxes remain for the orchestrator to update after this independent verdict.

**Decision coverage warning:** the canonical query again reports `could-not-parse` for plain D-01 formatting in the context. Its automatic coverage count is unevaluated, not a successful zero-decision check. Manual mapping of D-01–D-14 to setup, explicit joining, private ballots, terminal behavior, deletion/recovery, transfer and backup paths remains complete. No prohibition/backstop-tagged must-haves are declared.

## Anti-Patterns and Adversarial Checks

No unresolved `TBD`, `FIXME` or `XXX` debt marker was found in inspected voting and integration source. No new missing/stub/orphaned artifact, disconnected dynamic data or confirmed regression was found.

Three potential failure modes were checked against source and behavioral assertions: last-vote races, another participant's activity leaking through live delivery, and result actions exposing stale personal state. They have transaction/cursor/projection enforcement and behavioral coverage. The deliberately incomplete portion is native-platform sampling, explicitly deferred. Automated fullscreen API cleanup proves only that API lifecycle; it does not prove the outstanding native Escape action. The original native obligation is therefore preserved below, rather than inferred from an unrelated passing test.

### Advisory (New Scope, Unevidenced)

None. The existing unexplained historical timer-console failure retains its evidence and subsequent bounded/current passing runs; no new causal explanation is asserted.

## Accepted Overrides and Deferred Items

**Override — original row 34 panel-closed hiding:** the user requested canvas-first voting and later the connected below-card vote capsule with automatic click/drag/double-click behavior. [09-UI-SPEC.md](09-UI-SPEC.md) (approved native amendment and control simplification) and [09-NATIVE-REFINEMENTS.md](09-NATIVE-REFINEMENTS.md) (implementation and actual regression chronology) record this replacement. Current controls intentionally keep the recipient projection available while the panel is closed. The final explicit response accepts that amended scope; the old literal hiding rule is marked PASSED (override), never mislabeled as implemented.

| Deferred item | Owner | Evidence / status |
|---|---|---|
| Native fullscreen Escape | Backlog 999.17 | Explicit 2026-11-10 deferral; unverified |
| Native timer/comments coexistence | Backlog 999.17 | Explicit 2026-11-10 deferral; automated evidence retained separately; native unverified |
| Unreviewed native browser/touch checks | Backlog 999.17 | Explicit 2026-11-10 deferral; unverified |

## Human Verification Required

No unresolved human checkpoint remains **within the accepted Phase 9 scope**. The exact response is: **“Accept the reviewed scope; defer remaining native checks and continue.”** The deferred observations above remain open in their backlog phase and contribute no native pass credit.

[09-SECURITY.md](09-SECURITY.md) (34 mitigations, zero open findings), [09-UI-REVIEW.md](09-UI-REVIEW.md) (scoped 18/24 visual audit), [09-REVIEW.md](09-REVIEW.md) (clean final code delta), and [09-VALIDATION.md](09-VALIDATION.md) (coverage audit retaining `nyquist_compliant: false`) retain their distinct evidence limits. This verdict does not certify Nyquist completeness.

Phase 9 can proceed to the next approved phase. Phase 5 remains verification-deferred; prior provider, accessibility, storage/load and native deferrals remain unchanged. Full milestone acceptance remains open.

## Historical Verification — 2026-11-07 (Preserved)

The following original report is retained verbatim as the prior **human_needed, 40/42** checkpoint. Its “current,” “pending,” candidate hashes, scores and test counts refer to that earlier date and are superseded only by the dated disposition above.

<details>
<summary>Original 2026-11-07 independent verification body and failed-run history</summary>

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

</details>
