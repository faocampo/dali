---
phase: "08"
status: planned
nyquist_compliant: false
wave_0_complete: false
---

# Phase 8 validation strategy

Create each new test in its owning plan before implementation. New test paths are planned artifacts; no collection or runtime pass has yet been claimed. Browser builds/tests share one execution slot. Use synthetic identities and isolated temporary databases only.

| Plan | Required behavioral evidence |
|---|---|
| 08-01 | Real writer start, Viewer visibility/denial, concurrent starts, fresh/cold service, upgrade and exact legacy backup compatibility |
| 08-02 | Every transition, immutable original duration, minimum/maximum, version races, digest-bound receipt reuse, live multi-client delivery |
| 08-03 | Offline estimated display, unknown submission reconciliation, explicit resend, authority/account/epoch changes, delayed delivery, monotonic elapsed clock |
| 08-04 | All E1/E2 states, 320/390/707/1440 widths and resize, keyboard focus, fullscreen root, tabular width, Viewer controls |
| 08-05 | Single confirmed cue, muted/allowed/refused audio, late join/reload/reconnect suppression, reduced motion and state announcements |
| 08-06 | Complete three-engine timer matrix, client/server/static regression, backup restore, composed evidence, synthetic visual report and native review |

Quick command after test creation: `npm run test -- src/canvas/account/timer.test.ts`.
Service command: `npm run test:server -- server/boards/timer.test.ts --maxWorkers=1`.
Browser command: `npm run test:browser -- tests/timer.spec.ts tests/timer-recovery.spec.ts tests/timer-ui.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1`.
Fail on nonzero exit, zero selected required tests, skipped timer cases or unexpected browser/service faults. Preserve exact injected error scopes and failed evidence. Static checks: `npm run typecheck` and `npm run typecheck:server`.

Existing 999.16 is a known comments Undo exception, not a timer-suite waiver. Final native audio, fullscreen and browser zoom claims require recorded user outcomes and platform scope.
