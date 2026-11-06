# Plan 09-05 execution evidence

Base: `55efb19`. Sequential existing checkout; unrelated changes preserved. The parent orchestrator owns STATE and ROADMAP updates.

## Task 1

- RED commit `7f4cc65`: actual original action waits at the server beforeCommit barrier; reconciliation returns 404 instead of expected 200. TAP evidence passed `RED_EVIDENCE_OK` with semantic inspection. The first sandbox run could not bind the synthetic OIDC listener; it supplied no RED evidence.
- Browser RED: a real authenticated native-card voting journey receives an unreadable unapplied response, reloads, and fails because Check status is missing. Initial copied unused imports prevented the browser fixture build; removing those imports allowed the intended assertion to execute.
- Both static checks passed before RED commit. A trailing blank line was removed before staging.
- First receipt implementation passed 3/3 server cases (1.09 seconds): held-original fencing, restart/private minimal receipts, and read-authorized downgrade reconciliation.
- Direct compatibility extension authorized by the parent: strict backup validation must accept minimal rejected receipts. Actual backup publication and malformed-payload rejection are exercised in the receipt suite. Its initial fixture used insufficient destination permissions; corrected to the existing restricted-directory convention.
- Raw runner reports remain in ignored/local evidence because they contain host paths.
- Task 1 production commit: `493d479`. Final receipt suite 6/6 passed (1.48 seconds), controller regression 5/5 passed, Chromium refresh tracer 2/2 passed (26.5 seconds including startup), both static checks passed.
- First GREEN browser attempt timed out with an uncertain Join. The single-case diagnostic established that the fixture installed its malformed-response interceptor immediately after clicking Join, before the new durable persistence completed. It intercepted Join instead of Add. Awaiting enabled Add establishes the intended acknowledged-join barrier. The temporary diagnostic was removed. One second case was interrupted to isolate the failure; no pass was claimed.

## Task 2

- RED commit `a56dc51`. Injected journal-read failure discarded an otherwise valid authoritative projection. Focused TAP evidence passed `RED_EVIDENCE_OK`; the first multi-case report included multiline diagnostics the classifier rejected as malformed. The supported focused report retained the actual assertion and exit status.
- Preserve confirmed readable state on journal failure while disabling transport. Reject mismatched durable scope before opening the database.
- Unit coverage checks strict transaction completion rather than request success, abort, blocked upgrade and late connection closure, exact/idempotent resolution, content-free invalidation, quota failure, pending lookup uncertainty, account/board/document/epoch replacement, stale post-persistence scope and terminal reconnect readback.
- Initial three-engine browser matrix: 9/12 passed. Each quota case correctly sent zero mutations but produced an uncaught quota exception in an IndexedDB request callback. A focused unit reproducer confirmed that exception. Explicit callback abort handling fixed the product boundary; strict console/page assertions were preserved.
- Final recovery matrix: 18/18 passed (1.5 minutes), six journeys in each engine, zero skips or retries. Real IndexedDB and native authenticated UI cover committed/unapplied unreadable replies, refresh, quota errors, a second tab fencing a held original after refresh, simultaneous tabs with notifications unavailable, and cancellation while disconnected.
- Current unit suite: 19/19 passed (496 milliseconds). Both static checks passed. A narrow terminal heading ensures a canceled/ended authoritative session has truthful wording; its final three-engine check runs with the prior setup/ballot regressions.
- Final unit expansion: 20/20 passed (521 milliseconds), including restoration of a pending Start after its server-created session appears while joining remains deliberate.
- Prior-feature browser regression plus terminal-heading check selected 15 cases: 13 passed, WebKit's selected-native-card case failed its strict console assertion, and WebKit's private-ballot case did not run due to the one-failure limit. The observed console text concerned the timer endpoint and access-control checks. The voting assertions completed; the exact request timing and cause remain unestablished. Its complete available error-context artifact was copied outside publishable content before another runner invocation. No timer source or error suppression was changed.
- Combined server regression initially passed 42/43. The failing older local-absence controller test ran in Node without IndexedDB and therefore received the new explicit storage error. The parent authorized a narrow test-only `VotingStorage.read` adapter in that case, preserving every original assertion. Real IndexedDB behavior remains covered in all three browsers.
- The focused WebKit reproduction was restarted during server startup to enable retained failure tracing, before test discovery/execution.
- Focused WebKit selected-card and private-ballot recheck: 2/2 passed (40.8 seconds). The prior 13-pass/1-fail/1-unrun selection remains a failed run; this later result does not establish its timer-error cause or a timer fix.
- Final combined voting server suite: 43/43 passed (7.44 seconds). Task 2 production commit: `b932256`. Both TypeScript checks and whitespace/public-content review passed before committing. No tracked files were deleted.

## Implementation decisions

- A versioned IndexedDB record retains original account/board/document/epoch, optional session, tab, operation, canonical digest and immutable action. Ownership has no expiry; a suspended original remains potentially deliverable.
- One readwrite transaction checks all pending actions in the current document lifetime before claiming ownership. The durable key includes session; a pending start continues blocking after its server-created session appears.
- Receipt lookup returns unknown without clearing ownership. Reconciliation atomically returns an existing exact terminal result or records a minimal rejection. A late original reads the same digest-bound fence before changing any ballot.
- Signals across tabs contain only a changed marker. Fresh authorized server readback precedes journal restore and reconciliation; terminal recovery fetches the current projection.

## Retained scope

End/cancel UI and server actions belong to Plan 09-07. The common journal/reconciliation path handles the currently available start/join/add/remove action family and is the required extension point for those later actions.
