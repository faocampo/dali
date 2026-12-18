# Native review refinements — 2026-11-06

Status: implementation and targeted verification complete; user accepted the refinements and authorized Phase 8 closure on 2026-11-06.

## Requested changes

1. Timer and presentation controls share an icon-based Board tools group, with accessible names/tooltips. An active timer retains its readable countdown.
2. Setup uses one custom Minutes field, with fractional values supported; adjustment also uses minutes. Presets and separate hours/seconds fields are removed.
3. Confirmed expiry shows a dismissible canvas-centered notice with subtle motion and reduced-motion support. It leaves canvas interaction and focus available. Already-connected participants receive a transient start notice. Initial load/reconnection does not replay old notices.
4. Stopped/expired timers return to their idle trigger and setup. Restart previous timer remains secondary and deliberate.
5. Repair mind-map perimeter creation and restore node typography controls through existing collaboration authorization.

## Evidence

- Timer production-browser matrix: 24/24 across Chromium, Firefox and WebKit, 2.7 minutes. Covers custom minutes, shared controls, stop/reset/restart, completion dismissal, sound, no late-join replay, responsive bounds, fullscreen, offline receipts and cold restart.
- Full client: 417/417 in 36 files, 17.30 seconds.
- Both TypeScript checks passed; production build passed.
- Impeccable detector returned no findings. Batched desktop/narrow/start/expiry/mind-map inspection completed; one correction removed leftover idle-trigger width, confirmed in the final rendered pass.
- Presentation plus timer UI regression: 24/24 in Chromium (1.9 minutes). Final guarded-source mind-map Chromium regression: 43/43 (1.7 minutes), covering perimeter creation, typography, history, keyboard, read-only and detached-host cases. Two Firefox repetitions passed after capture correction. Final WebKit follow-up: 2/2 (43.2 seconds), including strict console checks.

The existing phase acceptance results retain their earlier source scope. No server schema, timer authorization or persistence contract changes. Phase acceptance follows the explicit user disposition in 08-ACCEPTANCE.md. Backlog 999.16 remains deferred.

## Retained diagnosis and scope

Native mind-map perimeter callbacks competed with generic canvas gesture admission. A document-capture adapter now pins the intended child/sibling action before that generic handler, then enters the existing guarded command and preserves text focus. Secondary-pointer and detached-parent guards prevent unrelated clicks or stale targets from creating a topic. The typography adapter explicitly excluded mind-map nodes; restored controls now relayout a formatted map in the same admitted transaction.

Intermediate mind-map runs retained failures: the first attempted perimeter adapter still let pointer events propagate during admission; subsequent inspector tests had ambiguous selectors after the toolbar restoration. Tests now target their existing inspector region. Exact semantic text/format/hierarchy checks remain; reload geometry allows at most one pixel of derived rounding while retaining a growth assertion. Menu keyboard expectations now follow the existing comments-first order. A separate detached-canvas comments-marker callback now checks its host/parent before measuring. Repeated Firefox checks exposed the competing capture path; two final Firefox repetitions passed after the adapter correction. A subsequent WebKit run completed its behavior assertions but failed its strict console check on a session access-control error during cleanup; the next repetition passed. The failed run is retained, and final follow-up is recorded below.

The visual companion is `.gsd/08-native-refinements-visual.html` with embedded synthetic screenshots. No native audio, physical input or 200% browser-zoom acceptance is inferred from automation.

A final rerun initially stopped at startup because a defensive pointer guard was accidentally added to a keyboard-event path. The static error was corrected; the subsequent final-source 43-case Chromium suite passed.

Timer source commit: `a7b190a`; mind-map source and tests: `971eccd`. All results describe the composed working tree with preserved earlier changes. Historical server checks were not rerun for these UI-only changes.
