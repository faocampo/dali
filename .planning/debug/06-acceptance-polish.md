---
status: verified-with-native-platform-limits
phase: 06-follow-me
reported: 2026-10-20
audit_acknowledged:
  milestone: v1
  at: 2026-12-18
  status: verified-with-native-platform-limits
---

# Native acceptance UI amendments

The user accepted the four native-review groups and explicitly confirmed both participation-control prohibitions in prepared Chromium windows on macOS. Their two requested corrections are implemented and verified in the scoped browser scenarios.

- Removed the always-present People button. The header retains peer avatars and a conditional +N avatar for overflow, with an accessible count on the avatar group. Loading and Retry are compact, explicit states. The overflow roster excludes the already-visible current account; names and roles remain reachable through avatar descriptions.
- Fixed exit recovery merging an idle outcome without clearing its previous message. Successful fullscreen exit now explicitly clears the recovery instruction, through either the promise or native fullscreen event. Pending exit is concise; a genuine refusal keeps an actionable Exit full screen control. Status surfaces stack vertically at the right edge so notices cannot push an invitation sideways.
- Added promise/event regression tests for refusal followed by successful exit and a browser regression checking restored invitation position, absent stale notice, focus and repeated Join/Leave.

## Final implementation and review

Product/test repairs are committed in `e13fe42`; the subsequent Firefox focus correction is `f69d677`. The latter preserves authorized invitation metadata through exit recovery and gives the invitation exclusive focus restoration when available. Scope-loss metadata still clears immediately.

Independent review reproduced and then resolved three lifecycle blockers: failed Stop/Cancel while polls remained healthy; Join reporting success before asynchronous camera-follow admission; and 64 attempts exhausting the lifetime connection fence. Repairs add bounded exact-connection cleanup retries, per-attempt acknowledged/superseded cleanup, a safe interrupted-connection fallback, awaited camera activation and ordered bounded replay metadata. A failed intermediate cleanup repair could retire a successor; this reproduction is retained in 06-REVIEW.md and covered by regression tests. Repeated sessions are exercised through 256 cycles.

## Verification record

- Both typechecks pass on the final source.
- 66 focused client tests pass, including 5 personal-history tests. The final focus-only patch separately passes its 44 affected presentation/live-source tests.
- 87 scoped server tests pass, including presentation, follow, authority, presence and the complete collaboration route file.
- Chromium broad selection: 63 passed in 4.9 minutes. Seven affected presentation cases passed after cleanup acknowledgment correction; the final five focus/authority/connection cases pass in 51.7 seconds. Overlapping runs are not additive unique-case counts.
- Initial Chromium run: 15 passed, the first follow helper timed out, 45 unrun. Presence projection had not arrived at the immediate avatar lookup. The fixture now waits for either the actual avatar or overflow; its follow/presentation remainder passed 46 cases in 4.8 minutes.
- Initial server attempt could not listen under the restricted sandbox (37 EPERM failures). The authorized localhost run then exposed two stale assertions: role change must retire the old connection, and idle snapshots now include camera/presentation fields. Both assertions were corrected without weakening strict payload or authority checks; all 87 pass.
- Initial Firefox sweep: 27 passed, 1 failed (Join focus after recovered fullscreen exit), 18 unrun. Exact correction passed in 7.5 seconds (46.3 seconds including build/setup); the 19 remaining presentation scenarios passed in 3.7 minutes. This gives passing composed evidence for all 46 compatible cases. No global skip/retry was added.
- WebKit initially passed 33, failed the permission-change case on an unexpected access-control console message for a board metadata request, and left 12 unrun. All scenario assertions before teardown passed. An unchanged isolated repeat with tracing passed (10.2 seconds; 44.5 seconds including setup). The remaining 12 UI cases passed in 1.7 minutes. The permission-change case now waits for the completed read-only UI and canvas initialization before restoring the grant and navigating; all three repetitions pass (1.2 minutes). The original console-error cause is unproven; the test-ordering repair strengthens authority assertions and preserves strict error collection. No product permission or console guard was relaxed. There is composed passing evidence for all 46 compatible scenarios, with this original failure retained.
- Final Chromium focus/authority/connection confirmation: 5 passed in 51.7 seconds. The strengthened Firefox permission-change case passes in 15.2 seconds (1.1 minutes including setup). The test-only correction is committed as `47108b7`; product source remains `f69d677`. Both typechecks were repeated and pass. All compatible Phase 6 cases have passing composed evidence; native platform scope remains separately pending.

All browser runs use one project and one worker at a time with synthetic accounts. Pre-existing documentation, server/test-fixture and load-suite changes remain separate. Repository content contains no raw private runtime logs, local host paths, or user screenshots.
