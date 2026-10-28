---
phase: quick-261028-iun
plan: "01"
status: complete
subsystem: entity-comments
tags: [react, strict-mode, native-toolbar, regression]
requires:
  - phase: 07-entity-comments
    provides: Native comment entry and explicit-Send activation
provides:
  - Effect-owned comments controller that survives development effect replay
  - Native pointer-click regression at 49 percent zoom on ordinary and live boards
affects: [entity-comments]
tech-stack:
  added: []
  patterns: [effect-owned resource lifecycle]
key-files:
  created: [tests/comments-toolbar.spec.ts]
  modified: [src/canvas/comments/CommentsPanel.tsx]
key-decisions:
  - Create and dispose each comments controller within the same React effect.
  - Retain current authorization, exact selection, and explicit-Send activation contracts.
actuals:
  tokens: 5181
  tasks: 2
completed: 2026-10-28
---

# Quick Task 261028-iun: Native comment click lifecycle repair

The comments controller now belongs to its React effect, so development StrictMode replay creates a fresh controller and the native Add comment click opens the selected object's focused composer.

## Cause and repair

The synthetic ordinary-board regression selected a native freehand object with pointer input at 49 percent zoom. Clicking the visible native toolbar action reached the current registration, retained the exact entity selection, passed current authorization, resolved a visible Drawing anchor, and delivered the panel request. The dialog nevertheless remained absent.

Temporary diagnostic instrumentation established the lifecycle sequence: first effect setup saw an active controller; cleanup disposed it and set its protected state to hidden; replayed setup reused that hidden controller. The controller had been created in `useMemo`, while a separate effect permanently disposed it. The panel's hidden-state check consequently returned no UI. Instrumentation was removed after diagnosis.

`CommentsPanel.tsx` now creates the controller in the effect that owns its cleanup and renders a child view only for the matching current host/runtime. Transport, authorization, selection, composer, and explicit-Send logic retain their existing contracts. The toolbar and canvas registration files are unchanged relative to the captured working-tree baseline.

React's documented development setup → cleanup → setup replay supports this diagnosis: [React useEffect documentation](https://react.dev/reference/react/useEffect#my-effect-runs-twice-when-the-component-mounts). Current library documentation was queried through Context7; installed BlockSuite action rendering was also inspected to confirm native dispatch.

## RED and GREEN evidence

- Original regression: **failed** at the planned Comments-dialog visibility assertion after successful pointer selection and actual toolbar click. The initial report also contained a dangling response-wait teardown error; a clean JUnit rerun removed that artifact.
- Clean diagnostic RED: **1 failed, 0 errors**. The unchanged JUnit report passed the GSD classifier with **RED_EVIDENCE_OK**; semantic review confirmed the intended assertion failed after successful setup, selection, and click.
- Repair tracer: **1/1 passed** in development Chromium, including focused composer, exact entity/document history request, zero activation/reservation/comment operations, and unchanged ordinary-board state.
- Expanded development gate: **2/2 passed** before the four-project run.

The expanded cases cover ordinary/live parity, close/reopen, full reload and native reselection, a representative shape, stale rendered-action rejection after selection is cleared, and removal of protected UI after the current scope is suspended. Each opening checks unchanged native document content, exact history routing, focused composer, and zero write/activation requests. No comments are sent.

## Final automated validation

| Check | Result |
| --- | --- |
| New native-click cases, development Chromium | 2/2 passed |
| New native-click cases, production Chromium | 2/2 passed |
| New native-click cases, production Firefox | 2/2 passed |
| New native-click cases, production WebKit | 2/2 passed |
| Existing native kind matrix and contextual entry, production Chromium | 2/2 passed |
| Client typecheck | Passed |
| Server typecheck | Passed |
| Scoped whitespace/diff check | Passed |

Commands:

```text
npm run test:browser -- tests/comments-toolbar.spec.ts --project=dev --project=prod --project=prod-firefox --project=prod-webkit --workers=1 --grep @quick-native-comment --timeout=60000
npm run test:browser -- tests/comments.spec.ts --project=prod --workers=1 --grep 'native kind matrix|contextual comment entry'
npm run typecheck
npm run typecheck:server
```

Diagnostic/tracer runs used an ignored temporary development-only Playwright configuration to reuse compiled fixture assets and avoid repeated production builds. The final gates used the repository configuration and the plan's commands. The initial sandbox-bound run could not bind loopback; the authorized run with loopback access executed successfully. Existing build warnings were preserved.

## Development UI observation

The originally reported selection was unavailable in a fresh development-browser session, so its exact click could not be repeated. The root orchestrator used CUA in the in-app browser on a disposable authenticated synthetic board backed by the running development assets. Normal pointer input selected the purple freehand object at the UI's **50% preset**; clicking the actual native Add comment action opened the Drawing conversation with Write a comment focused. Closing and clicking the native action again reopened the panel with composer focus. No comments were sent or content changed. The exact **49% zoom** is covered by the eight automated cases; visible review used 50%. Private board content, identifiers, screenshots, host paths, and operational evidence are excluded from this summary.

## Scope and handoff

All preexisting tracked/untracked work was inventoried before edits. Baseline copies and the complete original diff were retained privately. Temporary instrumentation in the toolbar and canvas files was restored to those baseline copies and verified byte-for-byte. The task-only patch consists of the comments panel and the new regression file. The orchestrator owns staging, commit, and the quick-task state entry; no executor commit or state advance was performed. The repair and regression were committed as `55110f3`; quick-task documentation is recorded separately.

No new dependency, network endpoint, authorization rule, schema, or stub was introduced. Phase 7's WebKit composer Undo issue, remaining human acceptance, COMMENT-01 disposition, and roadmap status remain unchanged.

## Deviations from Plan

- The responsible cause was the panel controller lifecycle; toolbar registration required no repair.
- The original private selection could not be recovered in the fresh browser session. Synthetic browser evidence is recorded separately.
- Per the approved quick-plan handoff, the parent orchestrator owns the commit and state updates; the parent completed the source/test commit and quick-task state entry.

## Self-Check: PASSED

The production file, new regression file, and this summary exist. Temporary instrumentation is absent; no known stubs were found. Both original dirty production files outside the repair match their captured baselines. Source/test commit `55110f3` contains only the two scoped files.
