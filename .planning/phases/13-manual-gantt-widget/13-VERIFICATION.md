---
phase: 13-manual-gantt-widget
verified: 2026-12-15
status: passed
requirements: [GANTT-01, GANTT-02, GANTT-03, GANTT-04]
score: 4/4 product outcomes verified in three engines
---
# Phase 13 verification

The last application and browser test commit was `a7e9895`. All runs used synthetic boards and local application services. The working checkout also included existing changes to collaboration fixtures, comments and board services. Those edits remain separate. An isolated clean checkout, production deployment, physical touch devices and native accessibility tools were outside this run.

## Final checks

| Check | Result |
| --- | --- |
| Client and server TypeScript | Both passed |
| Production build | Passed. The final browser runs reused the same build. |
| Client tests | 689 passed across 56 files |
| Server tests | 776 passed across 50 files, including the local backup and restore probe |
| Chromium | 32/32 passed |
| WebKit | 32/32 passed |
| Firefox 162 | 22/22 passed with the original tests and an isolated Playwright browser binary |

All three engines passed the 10 editor and 12 authenticated board scenarios. Visual inspection of the Firefox editor and selection PNG confirmed all four task labels, including the label beside the single-day Launch bar. Chromium and WebKit each ran 10 additional regression checks. The regressions exercise [canvas editing](../../../tests/canvas-editing.spec.ts) (one native drawing journey), [technical diagrams](../../../tests/technical-diagrams.spec.ts) (five placement, swimlane and UML cases), [gallery](../../../tests/templates-gallery.spec.ts) (two review and revision cases) and [fullscreen](../../../tests/view-fullscreen.spec.ts) (two role and exit cases). The Gantt keyboard journey uses reduced motion and verifies focus, visibility of the collaboration controls and draft retention when WebKit consumes Escape to exit fullscreen. A second full Chromium and WebKit run passed all 64 checks with the original tests. Repeat runs are excluded from these totals.

## Requirement evidence

| Requirement | Reproducible checks | Observations |
| --- | --- | --- |
| GANTT-01 | [Editor suite](../../../tests/gantt-editor.spec.ts) (add, correct, update, duplicate-name and remove cases) and [board suite](../../../tests/gantt.spec.ts) (one native chart, permissions, opening and shared editing) | Add a named, colored task, reject reversed dates, save and reopen. Two tasks can share dates and a name. A viewer can navigate. A held reservation blocks another writer even on a different row. |
| GANTT-02 | [Calendar arithmetic](../../../src/gantt/calendar.test.ts) (inclusive lengths, clipping and boundaries), editor gestures, board history and selection export | A one-day bar occupies a column. Dragging and either resize handle update dates. Canceled gestures leave stored dates intact. Undo and Redo apply once. The exported PNG shows labels and all four bar colors. |
| GANTT-03 | Editor scroll, leap day, year limits, reduced viewport, Today, form and cancellation cases | Horizontal navigation keeps task names pinned. Today uses local calendar time. Task dates remain day values. The editor and compact view both show row names alongside color. |
| GANTT-04 | Gallery, private capture, new board, receipt recovery and reload cases. [Server template tests](../../../server/templates/gantt.test.ts) (digest, independence and malformed capture checks) and [board tests](../../../server/boards/gantt.test.ts) (ownership and reservation footprint) | Independent copies retain ordered tasks and the original chart survives changes to a copy. Recovery uses the original request once. A confirmed peer change survives another user's Undo. The server rejects invalid dates, duplicate IDs and unsupported versions. |

## UI coverage

The [interface contract](13-UI-SPEC.md#ui-considerations) (30 state descriptions) groups multiple observations under each scenario. Inspection and browser assertions are distinguished below.

| Surface | States | Coverage |
| --- | --- | --- |
| E1 — entry | Loading, error, long text | Toolbar, keyboard and double-click entry, status recovery, conflict, loss of access and focus restoration. Source inspection confirms host gating and title. |
| E2 — task fields | Empty, loading, error, populated, partial, overflow, zero/one/many, long text | Controlled pending submission, narrow viewport, long names, stale and unsaved drafts, corrections, repeated names, editing and removal. |
| E3 — calendar | Loading, error, overflow, long text | Year clamps, continuous scroll, keyboard, fixed local day and pinning. Inspected month heading and the unchanged range while a draft is open. |
| E4 — bars | Empty, loading, error, populated, partial, overflow, zero/one/many, long text | Gesture completion and cancellation, peer updates, named colors, one-day width, clipping arithmetic, multiple rows, identical names and dates, accessible names and actual rendered pixels. |
| E5 — template | Empty, loading, error, populated, partial, overflow, zero/one/many | Empty search and reset, single match, failed thumbnail and retry, narrow preview bounds, template insertion and board creation. Shared gallery tests verify review and revision handling. Inspected the loading and preview identity guards in [template detail](../../../src/templates/TemplateDetail.tsx) (thumbnail lifecycle). |

## Repairs and limits

An initial multi-worker run collided on the fixture service port. Repeated tests use one worker per isolated port range. [Shared editing results](13-02-SUMMARY.md) (fixture corrections, WebKit history and fullscreen behavior) describe the intermediate failures. After a 58-case pass, a second run with explicit time zones exposed an intermittent extra Undo step in WebKit. The failed snapshot changed an absent shape text property to an empty string and increased Undo depth from one to two. The [shape view](../../../src/canvas/classical-shapes.ts) (chart double-click dispatch) now consumes the native shape-text activation only for charts. Each of Chromium and WebKit passed three repetitions of both chart opening and ordinary shape editing, 12 checks total. The catalog tests preserve workshop size checks and separately assert that the Gantt starter contains one chart with ordered tasks.

## Firefox startup and recovery

The first 22-case attempt stopped on the pinned Firefox 153 launch after 180 seconds. No Dali assertions ran. The [initial probes](13-01-EXECUTION.md) (installation, profile and rendering retries) included a fresh copy of the pinned browser. A beta build, an explicit 1440 × 960 display, a minimal launch environment, an initial blank tab and a visible browser window also timed out. The logs showed macOS sandbox and graphics diagnostics. Similar warnings appeared on a working launch, so their causal role remains uncertain.

The installed Firefox 163 opened through the separate WebDriver BiDi channel. On a controlled text field, direct filling changed the displayed value, then the next render restored the previous input. Keyboard events preserved it. An exploratory run with keyboard input passed 17/22. Two cases needed foreground focus and editable fields. Two relied on forwarding intercepted POST bodies that the driver omitted. Temporary probes using active pages and holding the actual server response passed nine focus and six request checks across three engines. For the remaining case, a plain-page control showed that the driver issued two independent single clicks at each of four speeds. The board received no double-click.

The original project runner launched a separately downloaded Playwright Firefox 162 build. It delivered trusted double-clicks at all four speeds. All experimental fixture changes were removed before the final run. The project dependency pins, default browser configuration and all original assertions remain intact.

## Reproduction

Run `npm run typecheck`, `npm run typecheck:server`, `npm test`, `npm run test:server` and `npm run build`. Run `npm run test:browser -- tests/gantt-editor.spec.ts tests/gantt.spec.ts --project=prod --project=prod-webkit --workers=1` for the two-engine Gantt suite. The final run used the same production assets for all engines, with the local project time zones set to Pacific/Kiritimati, America/New_York and Pacific/Pago_Pago respectively for Chromium, WebKit and Firefox. These settings apply to the editor fixture. The authenticated tests open additional contexts and compare exact stored dates.

To include all 20 regression checks, use the following selection. The stock configuration builds fresh assets and uses the host time zone. To reproduce the time zone overrides, set `use.timezoneId` per project in a local copy of the [browser configuration](../../../playwright.config.ts) (projects and development servers) using the values above.

```sh
npm run test:browser -- tests/gantt-editor.spec.ts tests/gantt.spec.ts \
  tests/templates-gallery.spec.ts tests/view-fullscreen.spec.ts \
  tests/technical-diagrams.spec.ts tests/canvas-editing.spec.ts \
  --grep 'gantt|@10-06|View menu toggles|swimlanes example|UML actors|remove a populated swimlane|uml exports|keyboard and pointer placement|native drawing tools create' \
  --project=prod --project=prod-webkit --workers=1
```

Run `npm run test:browser -- tests/gantt-editor.spec.ts tests/gantt.spec.ts --project=prod-firefox --workers=1` for the complete Firefox matrix. For the Firefox 162 rerun, install `playwright@1.66.0` in an isolated temporary directory and use its installer to download Firefox revision 1586. Set the Firefox project's `use.launchOptions.executablePath` to that installation's `firefox.executablePath()` in the local test configuration. Keep the repository's Playwright 1.62.1 test runner. Verify all 10 editor and 12 authenticated board scenarios. This resolves Phase 13 coverage. The cause of the bundled Firefox 153 startup failure on this machine remains unknown.
