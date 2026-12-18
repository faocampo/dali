---
phase: 06-follow-me
reviewed: 2026-10-21T03:03:50Z
candidate_commits:
  - e13fe4216e4c8cd66a5d898af7080b5494fbd705
  - f69d677c0e1a954858b70346d20ab7155a0e1b8f
depth: standard
files_reviewed: 31
files_reviewed_list:
  - server/boards/collaboration.ts
  - server/boards/follow.ts
  - server/boards/presence.ts
  - server/boards/presentation.ts
  - server/boards/reservations.ts
  - src/canvas/BlockSuiteCanvas.tsx
  - src/canvas/ViewportControls.tsx
  - src/canvas/account/follow.ts
  - src/canvas/account/live-source.ts
  - src/canvas/account/mutation-guard.ts
  - src/canvas/account/presence.ts
  - src/canvas/account/presentation.ts
  - src/canvas/account/reservations.ts
  - src/canvas/blocksuite-editor.ts
  - src/canvas/canvas-affordances.ts
  - src/canvas/gentle-snapping.ts
  - src/header/AccountMenu.tsx
  - src/header/Header.tsx
  - src/header/MenuIcon.tsx
  - src/header/ParticipantTooltip.tsx
  - src/header/Participants.tsx
  - src/header/PresentationControls.tsx
  - src/header/participant-view.ts
  - src/header/participants.css
  - src/canvas/account/follow.test.ts
  - src/canvas/account/live-source.test.ts
  - src/canvas/account/mutation-guard.test.ts
  - src/canvas/account/presentation.test.ts
  - src/header/participant-view.test.ts
  - server/boards/follow.test.ts
  - server/boards/presentation.test.ts
findings:
  critical: 0
  warning: 0
  info: 0
  total: 0
resolved_findings: [CR-01, CR-02, CR-03]
status: clean
---

# Phase 6: Code Review Report

**Depth:** Standard, with targeted cross-module lifecycle tracing
**Current status:** clean for the three bounded findings; original findings and intermediate reproduction evidence are retained below.

## Summary

Reviewed the follow/presentation production surfaces from plans 06-01 through 06-06, the native-review implementation in commit `a1df6ed`, and the current avatar/overflow and fullscreen-message changes. Seven focused contract files supplied supporting coverage context. The three findings below affect presentation lifecycle correctness and were reproduced using the current source transpiled and executed in memory with synthetic adapters.

The evaluation-scope resolver reported `degraded` / `phase-range` / `no-task-commit-rows`. The exact files actually reviewed are listed above; native-launch scripts and the broader browser-fixture changes are outside this production-source report. Phase 5 backlogs 999.9–999.12 remain deferred.

The user's accepted native Chromium/macOS behavior and participation rules remain accepted evidence. Avatar-only controls, conditional +N overflow, presenter editing, removal of redundant People chrome, and clearing obsolete fullscreen-exit copy are current approved behavior. All three findings are in the earlier Phase 6 lifecycle implementation and integration; none is attributed to the latest avatar or exit-message patch.

## Narrative Findings (AI reviewer)

## Critical Issues

### CR-01: Failed Stop cleanup leaves authoritative presentation ownership active

**Classification:** BLOCKER
**File:** `src/canvas/account/presentation.ts:62-69`
**Related evidence:** `server/boards/presentation.ts:41-45`; `src/canvas/BlockSuiteCanvas.tsx:77-78`, `92-97`.

**Issue:** Logical retirement marks the attempt retired and swallows both the release/stop request failure and cancellation failure. A temporary transport failure affecting those requests can occur while an already-open live poll remains healthy. The browser exits fullscreen and the local controller becomes idle, but the server retains its active claim. Only provisional claims expire; healthy active connections keep their claims indefinitely. Subsequent snapshots cannot repair this because reconciliation only examines presenting/joined states. Other users continue to see the invitation, joined users remain enrolled, and another presenter cannot start. The original owner also has no Stop control once idle.

**Reproduction/evidence:** Execute the real controller against the real registry with successful start/confirm, reject both cleanup adapters before applying them, and retain the connection through a held poll. Call leave and advance the registry clock by 60 seconds. Observed local state: `idle`; observed registry state: `active`. This exceeds the provisional 15-second expiry while retaining current connection authority. The first harness attempt advanced time before installing the held poll and expired the synthetic connection; the corrected reproduction installs the poll first.

**Fix:** Preserve a pending cleanup record keyed by the original connection, presentation and attempt. Retry idempotent termination with a bounded schedule while that exact scope is current, and reconcile its acknowledgement against authoritative snapshots. Keep local detachment immediate and expose an actionable cleanup failure if reconciliation remains unsuccessful. On exhausted retries, use a deliberate connection-retirement/recovery path rather than silently maintaining stale ownership. Fence every cleanup so it cannot terminate a successor attempt. Apply the same handling to late-admission cleanup at line 94.

**Validation required:** Inject failed Stop and Cancel requests while polls succeed; then recover transport and verify the original claim and enrollment disappear, another presenter can start, and delayed original cleanup cannot retire a successor.

### CR-02: Successful Join can report following after camera admission fails

**Classification:** BLOCKER
**File:** `src/canvas/BlockSuiteCanvas.tsx:80-88`
**Related evidence:** `src/canvas/account/presentation.ts:101-103`; `src/canvas/account/follow.ts:98-113`; `src/header/PresentationControls.tsx:48-62`.

**Issue:** Join establishes server enrollment, then its synchronous activation callback starts a separate asynchronous follow intent. Presentation immediately transitions to `joined` without waiting for that intent. If the presence request fails, the follow controller clears its target and reports that the view is unavailable, but the presentation controller remains joined and editing-inhibited. Its fullscreen controls continue saying Following while the camera no longer follows anyone. The ordinary follow error is rendered in the header outside the fullscreen root, leaving the joined user with misleading mode feedback.

**Reproduction/evidence:** Execute the real follow and presentation controllers with the same activation/detachment wiring as the canvas integration. Permit fullscreen and Join admission, then reject the follow-intent adapter. After promise settlement, observed presentation state: `joined`; observed follow target: `null`; follow message: `This participant's view is unavailable. Try following them again.` Poll disconnection is unnecessary for this failure.

**Fix:** Make presentation-linked camera admission an awaited, attempt-fenced part of Join, or expose a follow failure callback that retires only the linked presentation attempt. On failure, release enrollment, restore independent navigation and permitted editing, request fullscreen exit, and show truthful recovery within the remaining fullscreen root. Preserve ordinary following independently and require a deliberate new Join after retirement.

**Validation required:** Hold then reject the post-Join presence request while presentation polls remain healthy. Assert no falsely joined/following state remains, the linked server enrollment is released, the current viewport is retained, and a late follow response cannot re-enroll or move a successor session.

### CR-03: Attempt-fence capacity permanently disables Start and Join on a healthy connection

**Classification:** BLOCKER
**File:** `server/boards/presentation.ts:28-31`
**Related evidence:** `server/boards/presentation.ts:47-48`, `64-66`, `76-80`; `src/canvas/account/presentation.ts:73-74`, `106-113`, `130`.

**Issue:** The registry counts every distinct presentation attempt for the entire connection lifetime, including successful sessions and canceled/refused attempts. Completed attempts never release capacity. After 64 attempts, all later Start/Join requests fail with `PRESENTATION_ATTEMPT_LIMIT`. The client maps that code to a generic connection error and offers Try again, which generates another UUID on the same full connection and fails again. Normal polling keeps the connection healthy, and its reconnect method returns immediately while connected, so the advertised recovery cannot resolve the condition. The existing registry test deliberately checks bounded tombstones; the defect is the missing usable recovery once that safety bound is reached.

**Reproduction/evidence:** Run 64 successful start/confirm/stop cycles against the current registry on one connection, then start with a fresh attempt ID. Observed error: `PRESENTATION_ATTEMPT_LIMIT`; the original connection remains live.

**Fix:** Keep a bounded replay fence and add explicit capacity recovery. For example, recognize the capacity error and offer safe renewal of the exhausted live connection after pending edits are acknowledged, preserving the viewport and requiring a fresh explicit presentation action. Alternatively, use an ordered attempt generation/high-water mark that bounds retired metadata without accepting canceled old attempts. Do not simply evict tombstones or silently retry admission.

**Validation required:** Exercise more than 64 successful/canceled attempts and confirm the user can recover through the offered control. Verify the previous connection and its late attempt responses stay fenced, pending document edits survive renewal, and recovery never starts or joins a presentation automatically.

## Evidence and limits

- Direct source inspection and cross-module tracing established each finding.
- An in-memory Node harness transpiled the current TypeScript modules using the installed compiler and exercised all three cases with synthetic fullscreen/transport adapters. The successful run produced the observations stated above. It created no source or test files.
- Existing focused tests cover fullscreen refusal, stale confirmation, exact cancellation, authority loss, and bounded tombstones, but the inspected contracts do not cover the three composed recovery paths above.
- The orchestrator reported both typechecks and 37 focused unit tests passing before this review. Those results were not rerun or treated as proof against these failure paths.
- Browser testing remained owned by the orchestrator. No browser tests were started by this reviewer, and no aggregate browser pass is claimed.
- Implementation, tests, unrelated dirty documents and deferred Phase 5 evidence were left unchanged. This review writes only this report and makes no commit.

_Reviewer: gsd-code-reviewer_
_Reviewed: 2026-10-21T02:38:24Z_

## Bounded repair re-review — 2026-10-21T02:49:22Z

The original findings above are retained as historical evidence. Frontmatter counts now represent unresolved findings. This pass reviews only CR-01–CR-03 repairs and correctness risks directly introduced by them. The overall verdict remains **issues_found**, with one open BLOCKER.

### CR-01 resolution: OPEN — obsolete cleanup can disconnect a successor

**Classification:** BLOCKER
**Current file:** `src/canvas/account/live-source.ts:61-66`.

The new cancellation retries at four bounded stages, per-request deadlines, explicit disconnect, poll abortion and connection-fenced delivery address the original indefinite orphan when cleanup fails. Exhaustion now enters the existing local-work/reconnect guard.

However, the fallback is fenced only by connection identity. A successful Stop and a failed parallel Cancel can be followed by a new successful Start on the same connection while the old cancellation retries remain pending. Exhaustion of the old cleanup then interrupts and disconnects that same connection, terminating the successor presentation. The protocol's exact-attempt isolation is lost at this fallback even though each individual Cancel request remains scoped correctly.

**Direct reproduction:** Executed the current `BoardLiveSource` in memory with synthetic transport: connect; Start attempt 1; acknowledge Stop attempt 1; reject every Cancel attempt 1; successfully Start attempt 2 before retries finish; await old cleanup. Before exhaustion, the connection was live and attempt 2 was admitted. After four failed cancellations, `connected` was false and the disconnect request cleared the successor. No browser or source/test file was used or modified by this reproduction.

**Bounded remediation:** Track authoritative completion of exact Stop/Leave/Cancel and supersession of the pending attempt. Before connection-wide retirement, determine whether the old cleanup still requires that fallback. An acknowledged exact Stop, or authoritative newer admission that proves the original claim/enrollment is gone and its ordered ID fenced, must prevent stale cleanup from disconnecting the successor. Retain bounded fallback when retirement remains uncertain; merely checking that a new local attempt ID exists would be insufficient.

**Required regression:** Successful Stop plus failed parallel Cancel, followed by successful successor admission on the same connection. Exhaust the original retries and assert the successor and polling survive. Retain the existing exhausted-uncertain-cleanup test to prove genuinely orphaned ownership still loses heartbeats and cannot remain active indefinitely.

### CR-02 resolution: RESOLVED in the bounded repair

`src/canvas/account/follow.ts:98-115` now resolves admission as a boolean and fences stale outcomes. `src/canvas/BlockSuiteCanvas.tsx:80-87` returns that result to presentation activation. `src/canvas/account/presentation.ts:102-107` awaits it before publishing joined state and rolls back a false result. Activation is marked before awaiting, so cancellation invokes linked detachment while the request remains pending; a late result cannot activate the retired attempt.

The added `linked camera admission` tests cover rejected camera admission and canceled late success, asserting retained camera position, released enrollment, restored editing, exited fullscreen and no joined state. Source tracing confirms the original reported path is repaired. This resolution depends on CR-01 for reliable eventual transport cleanup.

### CR-03 resolution: RESOLVED for the current client protocol

`src/canvas/account/live-source.ts:28-29` issues ordered IDs from the live-source lifetime; canvas integration passes that generator to the controller. `server/boards/presentation.ts:28-61` maintains a bounded high-water record, rejects old/equal-conflicting IDs and fences canceled IDs without retaining every completed current-client attempt. Older exact cleanup cannot advance or retire a newer ordered attempt.

The added registry test exercises 256 presentation sessions and viewer cancellations, then verifies canceled replay rejection, older cleanup isolation, conflicting equal sequence rejection and legacy downgrade rejection. Legacy bounded tombstones remain intentionally supported; the current UI uses the ordered protocol and no longer reaches the original 64-attempt dead end.

### Repair validation boundary

The orchestrator reports both static checks, 58 focused client tests, 5 personal-history tests and 87 scoped server tests passing. This reviewer inspected the repair and new tests and independently reproduced the remaining successor-disconnect failure. Those broader test counts were not rerun by the reviewer. Chromium remains under the orchestrator's serialized run; this re-review claims no browser pass. Only this report was edited, and no commit was made.

## Final CR-01 recheck — 2026-10-21T02:52:30Z

**Disposition:** CR-01 RESOLVED. Together with the prior CR-02 and CR-03 resolutions, the bounded review has zero unresolved findings. The earlier OPEN disposition and reproduction above describe the intermediate repair and remain preserved for provenance.

The current `src/canvas/account/live-source.ts:42-52` marks an in-flight cleanup completed after an acknowledged exact Stop/Leave or an admitted higher ordered successor on the same connection. A newly allocated local ID alone does not establish completion. The retry loop checks that completion before another request and again before connection-wide interruption (`live-source.ts:73-90`). Cleanup records deduplicate concurrent retirement and are removed in `finally` (`live-source.ts:61-70`), so completed history does not accumulate.

The server now fences the exact removed enrollment on acknowledged Leave (`server/boards/presentation.ts:123-129`), preventing replay of that joined attempt. Existing exact Stop cancellation and ordered high-water checks provide the corresponding presenter/successor fence. Thus acknowledged retirement or authoritative successor admission prevents the obsolete cancellation fallback from disconnecting the successor, while genuinely uncertain cleanup retains bounded retry, heartbeat termination and explicit safe recovery.

Inspected the two new `obsolete cleanup never interrupts` tests: one acknowledges Stop during failed cancellation, the other admits a higher ordered successor. Both assert a live connection, no disconnect callback/request and no further cancellation after completion. The server assertion additionally requires the left attempt to reject rejoining with `PRESENTATION_RETIRED`. These target the intermediate reproduction directly.

This final pass performed source and test review only; test execution remains parent-owned. It adds no new runtime or browser pass claim. Original failure reproductions remain in this report. No further correctness issue was identified within these three repairs, and no implementation/test file was edited or committed by the reviewer.

## Committed-candidate delta review — 2026-10-21T03:03:50Z

**Candidate:** `e13fe4216e4c8cd66a5d898af7080b5494fbd705` plus `f69d677c0e1a954858b70346d20ab7155a0e1b8f`. **Verdict:** clean within the bounded review; CR-01–CR-03 remain resolved. This final delta inspection covers the two changes below and their directly related tests.

- **Authority-triggered interruption:** `src/canvas/account/live-source.ts:294-300` guards interruption using the original connection, lifetime signal and `connectionState === 'connected'`. Request authorization failure already sets the internal interrupted flag, so this permits the required transition and callbacks despite the computed `connected` getter having become false. Updating connectionState then prevents duplicate interruption from the aborted poll. The new authority-error test asserts exactly one authorization-loss callback and one disconnect callback, disconnected state and cleared presence.
- **Invitation and focus recovery:** `src/canvas/account/presentation.ts:136-140` retains current authorized invitation metadata during exit recovery while keeping active-participant name cleared. The invalid-scope branch still purges both fields. `src/header/PresentationControls.tsx:21-24` gives the invitation/status instance sole ownership of Join focus when an invitation exists; the ordinary action instance restores fallback focus only without an invitation. The updated controller test preserves the invitation through completed fullscreen exit. No automatic Join or participation restoration is introduced.

The orchestrator reports static checks, 66 client tests and 87 server tests passing; 44 affected client tests passing for the focus patch; 63 Chromium cases plus 7 repair-confirmation cases passing; and the previously failing exact Firefox Join-focus regression passing after the fix. These are parent-reported results, not independently rerun by this reviewer. The final cross-engine run remains parent-owned and in progress at this review timestamp. No aggregate final cross-engine pass or broader phase acceptance is inferred. This reviewer changed only the report and made no commit.


## Final automated evidence update — 2026-10-21

The orchestrator completed the cross-engine checks after this independent source review. Product source remains f69d677. Test-only amendment 47108b7 adds an explicit completed read-only transition before permission restoration; it relaxes no assertion or error filter. Chromium final confirmation passes 5 cases, Firefox the amended case passes, and WebKit passes 3 repetitions. The complete 46-case compatible Firefox/WebKit evidence composition and retained failures are recorded in 06-ACCEPTANCE.md. These are orchestrator-reported results, separate from the source reviewer's own checks. Native-platform acceptance remains scoped to the user's prepared Chromium/macOS review.
