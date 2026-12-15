---
phase: 13-manual-gantt-widget
verified: 2026-12-15
status: human_needed
requirements: [GANTT-01, GANTT-02, GANTT-03, GANTT-04]
score: 4/4 product outcomes observed in Chromium and WebKit. Firefox unverified.
human_verification:
  - test: Decide whether to accept the Chromium and WebKit evidence for Phase 13 and defer the Firefox checks.
    expected: Explicit deferral limited to the 22 Firefox checks or a successful Firefox run before advancing.
    why_human: Plan 13-03 requires a scoped decision for unfinished verification. Firefox timed out before the first assertion.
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
| Firefox | 0/22 verified. Browser startup timed out before the first assertion and the runner stopped with 21 cases left. |

The 32 checks per passing engine comprise 10 editor scenarios, 12 authenticated board scenarios and 10 regression checks. The regressions exercise [canvas editing](../../../tests/canvas-editing.spec.ts) (one native drawing journey), [technical diagrams](../../../tests/technical-diagrams.spec.ts) (five placement, swimlane and UML cases), [gallery](../../../tests/templates-gallery.spec.ts) (two review and revision cases) and [fullscreen](../../../tests/view-fullscreen.spec.ts) (two role and exit cases). The Gantt keyboard journey uses reduced motion and verifies focus, visibility of the collaboration controls and draft retention when WebKit consumes Escape to exit fullscreen. The repeat checks described below are separate from these totals.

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

## Firefox startup

The release run stopped on the first browser launch after 180 seconds. The first editor case reached no assertions and the remaining nine editor and twelve board cases never started. All 22 remain open. The [release plan](13-03-PLAN.md) (three-engine verification) requires a successful rerun or an explicit decision on this scope before advancing.

The [initial probes](13-01-EXECUTION.md) (installation, profile and rendering retries) included a fresh copy of the pinned browser. A separate beta build, explicit 1440 × 960 display dimensions and a visible browser window also timed out during isolated startup. The earlier production attempt and the final 22-case suite both exhausted the full launch timeout. The headless logs reported a macOS sandbox extension failure and a framebuffer mapping error. The visible launch reported the same extension failure and a system service connection error. The cause remains uncertain. No Firefox run reached Dali.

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

Run `npm run test:browser -- tests/gantt-editor.spec.ts tests/gantt.spec.ts --project=prod-firefox --workers=1` for the complete Firefox matrix. Verify all 10 editor and 12 board results after startup.
