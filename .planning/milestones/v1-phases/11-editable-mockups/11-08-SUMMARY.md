---
phase: 11-editable-mockups
plan: "08"
status: complete
subsystem: mockup-ui-verification
tags: [playwright, matrix, native-editing, recovery]
requires: [11-06, 11-07]
provides: [immutable-42-row-inventory, assertion-bound-reporter, three-browser-matrix-with-scoped-deferrals]
affects: [11-09]
tech-stack:
  added: []
  patterns: [candidate-and-run-bound-evidence, explicit-uncheckable-outcomes]
key-files:
  created: [tests/mockups-ui-matrix.ts, tests/mockups-ui-matrix-support.ts, tests/mockups-ui-matrix-reporter.ts, scripts/verify-mockups-matrix.mjs]
  modified: [tests/mockups-ui.spec.ts, tests/mockups-reuse.spec.ts, src/mockups/MockupsTool.tsx]
key-decisions:
  - Preserve all 42 expected rows independently of runtime discovery.
  - A failed terminal test invalidates its otherwise completed row scopes.
  - Unsupported native zoom is explicitly uncheckable.
actuals:
  checkpoint_tokens: 17988
  tasks: 2
  tracer_commits: 2
plan_head_before: 8130fbefe961107de853a9a46c66890989637d6d
plan_head_after: 62d382b20d91450cb6805ad9299a6eb48ea205b1
checkpoint_date: 2026-11-18
---

# Phase 11 Plan 08 — Rendered UI verification

The fixed UI inventory covers seven surfaces and 42 states. Earlier failed runs remain recorded below.

## Completion

The repaired build passed **54/54** browser scenarios with zero retries or skips. The checker validated 42 states per browser and the approved scope in backlog 999.22. The eight partial rows each contain measured narrow-layout assertions and a browser-specific record of the unavailable native zoom. The wider Phase 11 product checks proceed in Plan 11-09.

Run `702b6baf-b8a6-4e11-a8b0-5954670df36b` retained one source digest from start to finish, `83e7448fe8b17e154cb39c094c350fdbc28c7b50220b31025c722b0f0d0d1e2e`. [UI check results](11-UI-CHECK-RESULTS.md) lists the state-by-state outcomes. Earlier checkpoints below retain their original evidence.

## Completed task

Task 1 established the immutable inventory, a real E2-populated tracer, runtime expectation/annotation binding, source/run/project identity, and an integrity checker. Meaningful RED evidence is retained in the execution record. Commits:

- `1c2f575` — independent inventory and incomplete-evidence rejection tests.
- `62d382b` — verified rendered tracer, reporter and checker.

## Earlier frozen candidate

Candidate 4 source digest: `6f44dc8b7b09da8a80b4fbe052dac8da9e43ddc41db76665b8e494350ee98b18`.

All-source fingerprint was captured before production build, matched the reporter's start/end fingerprints, and remained unchanged after terminal exit 1. Run timestamps are `2026-11-18T16:16:47.458Z` through `2026-11-18T17:24:42.360Z`. Host suspension/time jumps affected elapsed durations; these durations are not product performance measurements.

| Browser | Selected tests passed | Matrix rows passed | Other row outcomes |
|---|---:|---:|---|
| Chromium | 15/16 | 39/42 | 3 timed out |
| Firefox | 14/16 | 34/42 | 3 timed out, 1 unrun, 4 uncheckable |
| WebKit | 12/16 | 30/42 | 3 timed out, 1 failed, 4 unrun, 4 uncheckable |

Total: **41/48 selected tests passed**. The selected scenarios include every matrix row and state regressions. The full checker correctly exits 1. Earlier broader native/export runs remain separately archived; they do not fill gaps in this candidate.

## Candidate 4 unresolved rows

- All three engines: **E6-empty, E6-long-text, E6-overflow** are terminal-bound `timedOut`. Empty-screen insertion and exact long-text/revised-text scopes completed (with completion annotations); the following overflow scope timed out before its first expectation. Chromium's terminal stack shows the existing selected-rect overlay intercepting the frame-title click. Consequently earlier successful scopes do not count as passing matrix rows. The earlier hypothesis that the timeout was at the resize response waiter was not supported by the terminal stack.
- Firefox: **E6-error** is `unrun`: the inherited rejection test waits for Chromium's exact HTTP 409 console text before entering the row scope.
- WebKit: **E6-error** is `failed`: its row assertions completed, but strict cleanup found three `WebKit encountered an internal error` resource errors during the offline journey. They have not been classified or suppressed.
- WebKit: **E2-error, E4-error, E5-error, E5-long-text** are `unrun` because the confirmed-nonapplication recovery test timed out before those scopes. The separate read-only test also timed out. These late timeouts occurred across another large host time jump; their root cause remains unverified.
- Firefox and WebKit: **E2-overflow, E3-overflow, E4-overflow, E5-overflow** are `uncheckable` for native 200% browser zoom. Six real keyboard shortcut attempts left layout width and DPR unchanged. Narrow viewport assertions passed, but do not satisfy the native-zoom portion.

## Verified visual and interaction evidence

Chromium native zoom uses a synthetic isolated profile and a local extension calling `chrome.tabs.setZoom(2)` in automatic per-tab mode. Layout width changed 1280 → 640 and DPR 1 → 2; CSS zoom and visual viewport scale remained 1. Gallery controls and uncertain-insertion recovery remained reachable.

All three engines passed narrow component-error Retry scroll, viewport, enabled and complete vertical-bound assertions. Screenshots include `gallery-component-error-narrow-retry.png`. The empty component search destination fix passed all three engines. Existing CSS scaling evidence remains separately labeled. This selected run does not establish comprehensive native fullscreen or every access-state combination.

## Validation and artifacts

- Client mockup units: 18/18 passed.
- Relevant server insertion/receipt/lifetime regressions: 29/29 passed.
- Client and server static checks passed; whitespace check passed.
- Verifier self-test: valid 42-row fixture accepted, 17 invalid fixtures rejected.
- Final machine-readable report: `.gsd/11-08-all-browsers-candidate4-results/mockups-ui-matrix.json` (all 42 rows per project, timestamps, failures, zoom mechanisms and limitations).
- Final run: `.gsd/11-08-all-browsers-candidate4.log`.
- Final checker: `.gsd/11-08-all-browsers-candidate4-check.log`.
- Final screenshots and error contexts: `.gsd/11-08-all-browsers-candidate4-results/`.
- Source manifest: `.gsd/11-08-all-browsers-candidate4.sha256`.
- Prior candidates and focused native-pointer diagnostic remain archived separately.

Raw logs contain local execution details and remain ignored. Screenshots use synthetic identities/content. No package was installed and no new network/auth/schema surface was introduced. Shared planning aggregation remains with the parent.

## Deviations and bounded repairs

The user expanded the planned Chromium execution to Firefox and WebKit. Three repair batches corrected demonstrated fixture defects and the scoped missing empty-search destination. The final native-edit correction followed a diagnostic showing a second same-point double-click 166.5 ms after the first, inside the installed native recognizer's 500 ms grouping window. The test now waits on the measured interval and preserves exact edit assertions.

An external Node replacement interrupted candidate 3; its source fingerprint stayed unchanged, but its reporter could not finalize. Only the confirmed stalled owned runner and its orphan test servers were stopped. Existing review servers were preserved. The replacement runtime was verified before candidate 4.

## Decision requested at candidate 4

Authorize another bounded repair cycle to: clear the native selection through a real user gesture before selecting the frame; arm any resize-reservation response waiter before the initiating gesture; make the injected 409/offline error evidence browser-specific and narrowly matched; diagnose/retest the late WebKit timeouts under a stable host; then freeze and rerun the complete matrix. Preserve the four native-zoom limitations per non-Chromium engine unless actual page zoom can be established. No further repair was made after the limit.

## Self-Check: PASSED

Both completed-task commits exist in HEAD ancestry. Inventory, support, reporter, checker, execution record and frozen report exist. Fingerprints match. This historical self-check covered the tracer and the candidate 4 checkpoint.

## Authorized repair and reruns

The user authorized the frame-selection and browser-specific repairs and deferred the unmeasured Firefox/WebKit native zoom and physical accessibility checks. Select and Escape now clear the native child-selection overlay before the test selects the frame by its title. All three engines exercised selection handles, boundary resizing, child consistency, panning and repeat text editing. Recovery checks use the actual rejected request and distinguish an uncertain write from confirmed nonapplication. The user-facing recovery prompt offers Check status when a response cannot be read.

Candidate 5 passed the original 48 UI scenarios. Its expanded suite finished 53/54 with the additional Firefox fullscreen test failing. The fullscreen activation repair then passed its dedicated check on all three engines. A second expanded run completed 48/54 during a host clock jump. Candidate 7 subsequently passed the complete UI gate recorded above. See the [phase execution evidence](11-EXECUTION-EVIDENCE.md) (run outcomes and approved limits).
