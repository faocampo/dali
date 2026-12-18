---
phase: 05-real-time-collaborative-editing
plan: "09"
status: complete
accepted: 2026-12-18
subsystem: collaboration
requirements-completed: [CAN-03, COL-01, COL-02, COL-03, COL-04, MIND-05]
verification-started: 2026-12-01
verified-on: 2026-12-02
source-revision: 999b9c8746d5b562f513c07a87672827898f6d32
---

# Plan 05-09 — Cross-browser collaboration acceptance

On 2026-12-18 the user accepted Phase 5 with its documented limitations and discarded the 20-participant load test (999.9). Capacity remains unverified. See [verification](05-VERIFICATION.md) for the final scope.

## Historical record

**All 2,063 previously unrun cases have a result.** The latest observed outcomes were 1,778 passed, 250 failed and 35 timed out. Phase 5 acceptance remains open. The 20-participant native editing, convergence, latency and cold-restart workload remains deferred to backlog 999.9. Explicit human acceptance is still pending under task 05-09-03. [Plan 05-09](05-09-PLAN.md) (acceptance criteria and human review) · [Roadmap](../../ROADMAP.md#phase-9999-high-concurrency-collaboration-stability-and-cross-browser-load-validation-backlog) (load deferral).

## Verification scope

The run used the macOS 27.2.1 arm64 working tree at the revision above, Node 26.13.1 and Playwright 1.62.1. The production fixtures served the local production build in Chromium 151.0.7922.34, WebKit 26.5 and the Firefox runtimes described below. The working tree included existing canvas, object-toolbar, comments, asset-serving, collaboration and durability fixture edits. The serialized server run included an untracked application-assets test. Results apply to that working tree. This review changed browser tests and planning evidence. The tracked working-tree diff under the source, server and test directories had SHA-256 `a2ff6be166ae5aab22c51267d95cd15bcd21d9f7fd0c35bb0e55cecb78da6bbd` during the ordinary runs. After the final session-restart fixture correction, the diff SHA-256 was `af8981a009e67f66e7585f5337681f3adad40786da25b40b940e36a24e13fb97`. Both TypeScript checks passed again.

The earlier run had 623 distinct passes, one writable-measurement failure and 2,063 unrun cases. I reconstructed its inventory at `230fa24`, matched the 616 recorded passes, and checked the next seven passes and one failure in discovery order. All 2,063 remaining project, file and test-title combinations matched current tests after removing line and column numbers. An inverse selection preserved the international-label case whose title ends in a partial emoji. Later-phase tests were outside this inventory. [Execution record](05-09-EXECUTION.md) (historical runs and repeated international-label case) · [Prior passing identities](05-09-REGRESSION-PASSED-616.txt) (616 recorded cases).

## Static and unit checks

| Check | Result |
|---|---|
| `npm run typecheck` and `npm run typecheck:server` | Both passed |
| `npm test -- --maxWorkers=2` | 667 of 667 passed in 17.84 s |
| `npm run test:server -- --maxWorkers=1 --no-file-parallelism` | 771 of 771 passed in 215.93 s |

## Browser findings

- **Responsive collaboration controls.** The initial Chromium check passed reservation-conflict feedback. The roster and reconnect tests looked for participants inside the closed compact header, and the resized long-name test timed out. I updated the tests to open **More board actions**. Chromium and WebKit then passed all three compact collaboration tests and the long-name layout check with the original assertions. [Collaboration UI tests](../../../tests/collaboration-ui.spec.ts) (320px status, keyboard focus and reconnect) · [Presence tests](../../../tests/collaboration-presence.spec.ts) (long-name layout and roster geometry).
- **Roster resize and Escape, 999.10.** A four-account regression now opens the roster by keyboard after resizing from 1280×800 to 640×400. In both Chromium projects the roster listed all three peers, fit the viewport and had no horizontal overflow. Escape left it visible. The first WebKit run timed out at 120 s. A traced replay passed the geometry assertions and reproduced the same Escape failure. [Roster regression](../../../tests/collaboration-presence.spec.ts#L123) (viewport bounds, dismissal and focus return).
- **Presence, access, recovery and history.** Across production Chromium and WebKit, 38 of 38 additional cases passed. These included cursor projection, tab deduplication, idle and partial presence, reconnecting presence, failed access checks, private-copy recovery after a lost response, failed downloads, network and quota errors, keyboard focus at 320px, and personal Undo/Redo conflicts. The two runs took 83.5 s and 221.4 s. [Acceptance map](05-ACCEPTANCE.md#ui-state-evidence-map) (E1–E6 state-to-test mapping).
- **Writable shape measurement, 999.11.** Both Chromium projects, Firefox 162 and WebKit passed the read-only and detached controls. Each writable control reached the geometry write and observed zero Yjs document updates where the test requires at least one. The cause remains open. [Measurement test](../../../tests/shape-text-lifecycle.spec.ts#L83) (separate write and document-update assertions).
- **Sharing control height.** Production Chromium, WebKit and the separate Chromium access project each measured a 36px role selector at the first 490px viewport. The regression requires 44px. All three ordinary project gates stopped at that same assertion. [Sharing accessibility check](../../../tests/accessibility-access.spec.ts#L88) (50-member sharing dialog) · [Sharing styles](../../../src/index.css#L2008) (compact role controls).
- **Firefox runtime.** The pinned Firefox 153.0 timed out at browser launch after 180 s, before the application loaded. macOS reported `Operation not permitted` for the Firefox plugin-container. An independent headless probe, a windowed probe, a fresh pinned download and a WebDriver BiDi probe of the pinned executable all failed before page readiness. The installed Firefox 162.0 release opened the application through Playwright’s `moz-firefox` channel. It passed the held-reconnect check. All ten focused presence/roster cases failed or timed out. The recovery checks also recorded unfocused headings and disposed request contexts. See the results by surface below.

## Ordinary regression

The first pass used one worker, zero retries and a first-failure limit for each project. All 19 development Chromium cases passed. Production Chromium, WebKit and the Chromium access project each passed four cases before the sharing-control failure. The pinned Firefox project stopped at launch. Subsequent runs continued through independent failures. The table counts each of the 2,063 remaining project/file/title combinations once.

| Browser project | Cases | Passed | Failed | Timed out |
|---|---:|---:|---:|---:|
| Development Chromium | 19 | 19 | 0 | 0 |
| Production Chromium | 637 | 616 | 19 | 2 |
| Production Firefox 162 (release channel) | 637 | 412 | 196 | 29 |
| Production WebKit | 637 | 607 | 27 | 3 |
| Chromium access project | 133 | 124 | 8 | 1 |
| **Total** | 2,063 | 1,778 | 250 | 35 |

The counts reconcile multiple invocations. Several invocations initially overlapped, and six legacy fixture suites used the same hard-coded port despite the runner port offsets. The overlapping runs were stopped, completed cases were retained, and interrupted or port-blocked cases were replayed with a single active worker. Timing-sensitive failures from the initial runs may reflect host contention. The earlier 623 passing identities retain their October scope.

The original session-restart fixture explicitly launched Chromium in every project. Its Firefox invocation rejected the channel, and the WebKit project exercised Chromium persistence. A comparison using each project's native engine passed in Firefox 162 and WebKit. I applied that change to the repository test and reran all five projects. **Five of five passed**, including both native profile restarts, with the original cookie, identity and authorization assertions. The table includes the corrected result for the four projects in the remaining inventory. The development Chromium repeat is supplemental. [Authentication test](../../../tests/authentication.spec.ts#L37) (native engine selection and persistent session checks).

Three Chromium board-access cases expected a single IndexedDB database and observed two additional databases for templates and voting. Two offline fork-recovery cases reported a resource-load error at the clean-console assertion. A note-size reservation case observed scale 1 after selecting L, where the test expected 1.5. The report records what each test observed. Whether each discrepancy calls for a product change or a test update requires separate diagnosis. [Board access checks](../../../tests/board-access.spec.ts#L23) (database inventory) · [Fork checks](../../../tests/collaboration-fork.spec.ts#L306) (offline recovery) · [Reservation checks](../../../tests/collaboration-reservations.spec.ts#L499) (note-size propagation).

The [browser failure list](05-09-BROWSER-FAILURES.tsv) (project, test name, outcome and reported assertion location) contains 285 ordinary nonpasses and 6 supplemental nonpasses. Supplemental checks add 11 distinct identities outside the 2,063, including the historical writable failure and the new roster regression. The ordinary multi-participant roster test exercises presence and keyboard interaction. Native concurrent editing, latency, convergence and cold restart under load remain in 999.9.

## System-sleep rechecks

macOS power events overlapped the reported execution windows of 58 nonpassing cases. Each was rerun separately from competing browser workers, with an idle-sleep hold for the test process. The ordinary and focused tables use the latest observed outcome per test identity.

| Project | Failed or timed out during an overlapping interval | Passed on recheck | Failed on recheck | Timed out on recheck |
|---|---:|---:|---:|---:|
| Production Chromium | 10 | 7 | 2 | 1 |
| Firefox 162 | 3 | 1 | 2 | 0 |
| WebKit | 45 | 34 | 9 | 2 |

The power log showed no overlapping sleep interval on these rechecks. A pass after a prior failure is mixed evidence across the two attempts.

## Focused collaboration results

Each cell shows passing test cases over cases exercised. A single case may assert several UI states. The six surfaces are defined in the [28-state acceptance map](05-ACCEPTANCE.md#ui-state-evidence-map) (expected UI behavior). The table includes the ordinary roster-cardinality case, the new roster-resize regression and the three shape measurement controls.

| Scope | Chromium | Firefox 162 | WebKit |
|---|---:|---:|---:|
| E1 · Presence and roster | 8/10 | 0/10 | 8/10 |
| E2 · Reservation feedback | 1/1 | 0/1 | 1/1 |
| E3 · Reconnect and personal history | 4/4 | 3/4 | 4/4 |
| E4–E5 · Recovery and download choices | 9/9 | 3/9 | 9/9 |
| E6 · Access changes | 1/1 | 0/1 | 1/1 |
| Deferred shape measurement controls | 2/3 | 2/3 | 2/3 |

The previously deferred Phase 4 WebKit recovery case also failed on this checkout. Its responsive-geometry assertion stopped at line 252. The original blob/session-read issue retains its scope in backlog 999.7. [Recovery matrix](../../../tests/recovery-ui-matrix.spec.ts#L252) (save status geometry after resize).

## Disposition

- **05-09-01.** The 20-participant load test remains deferred to backlog 999.9. This review did not select the load spec.
- **05-09-02.** The remaining ordinary inventory was exercised. Cross-browser acceptance remains open on failed checks, the pinned Firefox launch and the previously recorded backlog items. The viewport and writable-measurement findings are tracked in 999.10 and 999.11.
- **05-09-03.** Backlog 999.12 retains regression follow-up and explicit human review of reservation feedback, personal Undo, recovery choices and access revocation. No requirement was closed by this verification.

## Planning health

The December 2 `$gsd-health` rerun reported **degraded**, with zero errors, one warning and zero informational findings. The missing-summary finding and archived-handoff warning are clear. W031 flags the [project state digest](../../STATE.md) (568 lines against a 100-line target). The committed version also contains 568 lines.
