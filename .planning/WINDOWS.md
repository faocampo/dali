---
schema_version: 1
open_count: 14
waived_count: 6
fixed_count: 19
total_count: 39
last_updated: 2026-11-11T20:13:10.640492+00:00
---

# Broken Windows Ledger

> Cross-phase defect register. With `workflow.windows_enforce` enabled, `/gsd-ship` blocks while `open_count > 0`.
> Waive with `gsd-tools windows waive <id> "<reason>"` (reason required).
> Mark fixed with `gsd-tools windows fixed <id>`.

| id | phase | kind | file | line | description | status | reason | recorded_at | resolved_at |
|----|-------|------|------|------|-------------|--------|--------|-------------|-------------|
| 1 | 01 | deviation | tests/community.spec.ts |  | Task 01-01 inherited working behavior; no intentional RED commit. Acceptance and harness negative controls passed. | open |  | 2026-09-11T18:29:50.302Z |  |
| 2 | 01 | unrun-verify | tests/image-import.spec.ts |  | File-manager OS drag and Firefox/WebKit OS clipboard integration remain unverified; browser DataTransfer and constructed ClipboardEvent routing are covered. | waived | User approved image import and copy/paste feature UAT. Individual native OS steps were not separately reported; acceptance and evidence limits are retained in 01-UAT.md. | 2026-09-11T19:32:09.374Z | 2026-09-12T20:47:14.821Z |
| 3 | 02 | unrun-verify | tests/mindmap-accessibility.spec.ts |  | Real 200 percent browser zoom remains for phase verification; desktop and narrow CSS zoom at 100 and 200 percent are automated separately. | open |  | 2026-09-12T23:48:17.167Z |  |
| 4 | 02 | unrun-verify | tests/mindmap-keyboard.spec.ts |  | Native OS IME text production remains for phase verification; constructed composition events verify topic routing and external-field isolation. | open |  | 2026-09-12T23:48:17.294Z |  |
| 5 | 02 | unrun-verify | tests/clipboard-route.ts |  | Firefox and WebKit native OS clipboard integration remains unverified; native serialized payload routing is simulated, while Chromium uses the real clipboard. | open |  | 2026-09-13T00:37:09.126Z |  |
| 6 | 03 | deviation | server/preflight.test.ts | 13 | Task 03-01 dependency installation began after observed RED but before RED evidence gate and test commit; baseline assertion was independently replayed and verified before GREEN commit. | open |  | 2026-09-16T13:09:29.543Z |  |
| 7 | 03 | stub | src/App.tsx | 28 | Authorized board transition awaits account canvas mounting in plan 03-06; permission is checked before displaying the canonical board title. | fixed |  | 2026-09-16T14:06:50.521Z | 2026-09-16T15:36:52.704Z |
| 8 | 03 | unrun-verify | tests/board-sharing.spec.ts |  | Native 200% browser zoom for sharing remains plan 03-12 acceptance; automated 490px viewport geometry is covered. | open |  | 2026-09-16T16:00:53.159Z |  |
| 9 | 03 | unrun-verify | tests/session-recovery.spec.ts |  | Native 200% browser zoom and actual OS IME or screen-reader speech for recovery remain plan 03-12 acceptance; automated 490px geometry, keyboard focus, constructed composition and reduced motion are covered. | open |  | 2026-09-16T17:51:23.432Z |  |
| 10 | 03 | unrun-verify | tests/local-board-import.spec.ts |  | Native 200% browser zoom and assistive-technology speech for local copy remain plan 03-12 acceptance; automated 490px geometry, keyboard focus and reduced motion passed. | open |  | 2026-09-16T19:01:59.856Z |  |
| 11 | 04 | deviation | tests/durable-restart.spec.ts |  | Used existing browser cache and loopback escalation for owned synthetic listeners; corrected test title and PNG fixtures; all required gates passed. | fixed |  | 2026-09-25T21:18:33.385Z | 2026-09-25T21:19:17.375Z |
| 12 | 04 | deviation | src/canvas/account/outbox.ts |  | Epoch integration required descriptor, journal, thumbnail, duplicate and explicit fixture-header changes; implemented and verified in plan 04-02. | fixed |  | 2026-09-25T21:44:43.562Z | 2026-09-25T21:44:49.417Z |
| 13 | 04 | deviation | src/canvas/account/outbox.ts |  | Plan 04-03 integrated runtime callbacks and fixture schema checks; corrected Yjs semantic coverage and preserved image loading feedback; final 44 browser cases pass. | fixed |  | 2026-09-25T22:17:37.399Z | 2026-09-25T22:17:42.532Z |
| 14 | 04 | deviation | server/storage/backup.ts |  | Plan 04-10 used the existing bundler for crash children, normalized snapshot journal mode and preserved legitimate duplicate/deletion receipts; all 22 backup tests pass. | fixed |  | 2026-09-25T22:36:39.393Z | 2026-09-25T22:36:44.145Z |
| 15 | 04 | deviation | server/app.ts |  | Bounded router parameter length expanded to support required pending-grant admission routes; all 95 route/time cases pass. | fixed |  | 2026-09-26T03:38:38.344Z | 2026-09-26T03:41:00.992Z |
| 16 | 04 | deviation | src/canvas/account/outbox.ts |  | Plan 04-05 connected journal acknowledgments and Header status to exact save coverage, and verified image-only retry through real server reads; 20 reducer and nine browser cases pass. | fixed |  | 2026-09-26T04:07:37.553Z | 2026-09-26T04:09:03.108Z |
| 17 | 04 | deviation | server/storage/restore.ts |  | Fixed future-dated selected backup publishing an unverifiable restore; final restore suite passes. | fixed |  | 2026-09-26T04:27:37.952Z | 2026-09-26T04:29:31.962Z |
| 18 | 04 | unmet-truth | scripts/deployment-smoke.mjs |  | Local Kubernetes deployment smoke passed; production ingress acceptance remains unverified. Independent storage/capacity validation deferred by the user to backlog 999.6. | open |  | 2026-09-26T19:33:30.654Z |  |
| 19 | 04 | unrun-verify | tests/save-details.spec.ts |  | Native browser UI 200% zoom remains a final phase acceptance check; 04-07 automated Chromium evidence uses CDP visual viewport scale 2 and narrow viewport reflow. | open |  | 2026-09-26T20:09:43.019Z |  |
| 20 | 04 | unrun-verify | scripts/recovery-drill.mjs |  | 04-15-02 local Kubernetes API recovery passed; independent physical failure-domain and production retention capacity acceptance remain open. | waived | User postponed independent storage and capacity validation on 2026-09-27 to backlog 999.6. Deferred from active Phase 4 acceptance; validation remains unverified. | 2026-09-26T20:58:18.534Z | 2026-09-27T15:12:32.805Z |
| 21 | 04 | unrun-verify | tests/backup-fence.spec.ts |  | 04-15-03 real backup-freshness HTTP rejection and exact replay passed in Chromium, Firefox and WebKit with a simulated 24-hour scheduler interval. | fixed |  | 2026-09-26T20:58:18.675Z | 2026-09-27T14:54:16.154Z |
| 22 | 04 | unmet-truth | src/canvas/account/board-workspace.ts |  | Fixed cold restored Viewer initialization: complete synthetic frame/image defaults and ignore native title synchronization through service-owned metadata. tests/restored-viewer.spec.ts @04-15-22 passes in Chromium, Firefox and WebKit (3 tests, six board scenarios, zero skipped), including native content/images, no runtime errors, HTTP 403 write rejection and exact unchanged server state. | fixed |  | 2026-09-27T15:03:54.812Z | 2026-09-27T22:47:12.877Z |
| 23 | 05 | unmet-truth | tests/collaboration-presence.spec.ts | 128 | E1 roster right edge measured 1074.5625px at 640px viewport in final ordinary regression; task 05-09-02 incomplete. | waived | User deferred viewport diagnosis and repair to backlog 999.10 on 2026-10-16; failure remains unresolved. | 2026-10-16T18:42:07.049Z | 2026-10-16T21:32:09.090703+00:00 |
| 24 | 05 | unrun-verify | .planning/phases/05-real-time-collaborative-editing/05-09-PLAN.md |  | Ordinary regression after approved load/viewport exclusions has 623 distinct passes, one unresolved writable measurement failure and 2,063 unrun cases. Earlier 220-pass overflow checkpoint is retained in 05-09-EXECUTION.md. Task 02 and human acceptance remain incomplete. | waived | User authorized advancing to Phase 6; follow-up retained in backlog 999.12. Unverified evidence remains preserved. | 2026-10-16T18:42:13.611Z | 2026-10-17T03:09:03.926932+00:00 |
| 25 | 05 | unmet-truth | tests/shape-text-lifecycle.spec.ts | 83 | Writable deferred native shape measurement called CRUD but emitted zero Yjs updates in development Chromium; assertion or product cause remains unproven. Plan 05-09 task 02 checkpoint after two renewed repairs. | waived | User authorized advancing to Phase 6; follow-up retained in backlog 999.11. Unverified evidence remains preserved. | 2026-10-16T23:36:47.810Z | 2026-10-17T03:09:03.926932+00:00 |
| 26 | 06 | deviation | .planning/phases/06-follow-me/06-01-SUMMARY.md |  | Wave 0 keeps FOLLOW-01 open until later production and native acceptance gates. | open |  | 2026-10-20T11:08:55.333Z |  |
| 27 | 06 | unrun-verify | .planning/phases/06-follow-me/06-02-SUMMARY.md |  | Machine-parsed tdd-red-evidence artifact was not recorded; observed RED assertions were inspected directly. | open |  | 2026-10-20T11:24:50.556Z |  |
| 28 | 06 | deviation | src/header/PresentationControls.tsx |  | Root-mounted shared controls replace the planned portal; native reachable controls pass. | fixed |  | 2026-10-20T11:49:38.662Z | 2026-10-20T11:50:23.058Z |
| 29 | 06 | deviation | src/canvas/BlockSuiteCanvas.tsx |  | Plan 06-05 required Join/Leave attempt identity integration and exact retry eligibility. | fixed |  | 2026-10-20T12:01:13.624Z | 2026-10-20T12:01:46.492Z |
| 30 | 06 | unrun-verify | tests/follow-me.spec.ts |  | 06-07 bounded browser acceptance blocked; retained-camera assertion fails and remaining selected cases remain unrun | fixed |  | 2026-10-20T12:31:21.941Z | 2026-10-20T14:52:58.305Z |
| 31 | 06 | unmet-truth | tests/presentation.spec.ts | 236 | Firefox E4 fullscreen overflow: requested width 320 requires right edge at most 305, observed 1350; 37 pass, 1 fail, 5 unrun; full WebKit sweep not started | fixed |  | 2026-10-20T14:00:24.650Z | 2026-10-20T14:24:45.869Z |
| 32 | 06 | unmet-truth | tests/follow-me-fixtures.ts | 23 | WebKit pending-admission exit console gate fails twice: cancel200 precedes delayed start409 PRESENTATION_RETIRED; 15 compatible WebKit and six Chromium geometry cases remain unrun | fixed |  | 2026-10-20T14:30:12.927Z | 2026-10-20T14:52:58.826Z |
| 33 | 06 | unrun-verify | .planning/phases/06-follow-me/06-ACCEPTANCE.md |  | Native human fullscreen/Escape, physical touch/trackpad, 200 percent page zoom, true narrow fullscreen and participation-control disposition remain pending; four non-Chromium touch cases excluded explicitly | open |  | 2026-10-20T14:53:00.037Z |  |
| 34 | 07 | deviation | server/storage/backup-validation.ts |  | Plan 07-01 required backup schema 12 admission and legacy fixture updates alongside the new migration; focused backup regression passes. | fixed |  | 2026-10-24T01:24:55.523Z | 2026-10-24T01:25:04.060Z |
| 35 | 07 | deviation | server/storage/backup-validation.ts |  | Plan 07-02 aligned staging bounds with thread-based recovery snapshots; final 60-case backup and restore suite passed. | fixed |  | 2026-10-24T01:38:31.253Z | 2026-10-24T01:38:51.843Z |
| 36 | 07 | deviation | server/storage/backup-validation.ts |  | Plan 07-03 wired the existing commit barrier and extended exact cancellation receipt validation; all 71 receipt, backup and restore cases passed. | fixed |  | 2026-10-24T02:09:59.776Z | 2026-10-24T02:10:06.720Z |
| 37 | 07 | deviation | server/storage/backup-validation.ts |  | Plan 07-04 extended exact lifecycle receipt validation, preserved reply drafts after edits, and gated publication on browser offline state; final 84 server, 18 client and 5 native cases passed. | fixed |  | 2026-10-24T02:40:02.941Z | 2026-10-24T02:40:03.469Z |
| 38 | 09 | unrun-verify | .planning/phases/09-voting/09-ACCEPTANCE.md |  | Native fullscreen Escape, timer/comments coexistence and remaining native browser/touch checks are user-deferred to backlog 999.17 on 2026-11-10. | waived | User explicitly accepted scoped Phase 9 and deferred these checks on 2026-11-10; retained as unverified follow-up in backlog 999.17. | 2026-11-10T04:47:56.028Z | 2026-11-10T04:48:01.716Z |
| 39 | 10 | stub | src/canvas/BlockSuiteCanvas.tsx |  | Plan 10-05 typed Open My templates handoff awaits the gallery consumer and replacement of the source-less proof entry in Plan 10-06; full template acceptance remains open. | fixed | Implemented in 87ed5ee; saved-capture gallery handoff and source-bound insertion verified in final 16/16 browser regression. | 2026-11-11T20:13:10.640492+00:00 |   2026-11-11T21:42:43.173890+00:00 |

````json
[
  {
    "id": 1,
    "kind": "deviation",
    "phase": "01",
    "file": "tests/community.spec.ts",
    "line": null,
    "description": "Task 01-01 inherited working behavior; no intentional RED commit. Acceptance and harness negative controls passed.",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-09-11T18:29:50.302Z",
    "resolved_at": null
  },
  {
    "id": 2,
    "kind": "unrun-verify",
    "phase": "01",
    "file": "tests/image-import.spec.ts",
    "line": null,
    "description": "File-manager OS drag and Firefox/WebKit OS clipboard integration remain unverified; browser DataTransfer and constructed ClipboardEvent routing are covered.",
    "status": "waived",
    "reason": "User approved image import and copy/paste feature UAT. Individual native OS steps were not separately reported; acceptance and evidence limits are retained in 01-UAT.md.",
    "recorded_at": "2026-09-11T19:32:09.374Z",
    "resolved_at": "2026-09-12T20:47:14.821Z"
  },
  {
    "id": 3,
    "kind": "unrun-verify",
    "phase": "02",
    "file": "tests/mindmap-accessibility.spec.ts",
    "line": null,
    "description": "Real 200 percent browser zoom remains for phase verification; desktop and narrow CSS zoom at 100 and 200 percent are automated separately.",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-09-12T23:48:17.167Z",
    "resolved_at": null
  },
  {
    "id": 4,
    "kind": "unrun-verify",
    "phase": "02",
    "file": "tests/mindmap-keyboard.spec.ts",
    "line": null,
    "description": "Native OS IME text production remains for phase verification; constructed composition events verify topic routing and external-field isolation.",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-09-12T23:48:17.294Z",
    "resolved_at": null
  },
  {
    "id": 5,
    "kind": "unrun-verify",
    "phase": "02",
    "file": "tests/clipboard-route.ts",
    "line": null,
    "description": "Firefox and WebKit native OS clipboard integration remains unverified; native serialized payload routing is simulated, while Chromium uses the real clipboard.",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-09-13T00:37:09.126Z",
    "resolved_at": null
  },
  {
    "id": 6,
    "kind": "deviation",
    "phase": "03",
    "file": "server/preflight.test.ts",
    "line": 13,
    "description": "Task 03-01 dependency installation began after observed RED but before RED evidence gate and test commit; baseline assertion was independently replayed and verified before GREEN commit.",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-09-16T13:09:29.543Z",
    "resolved_at": null
  },
  {
    "id": 7,
    "kind": "stub",
    "phase": "03",
    "file": "src/App.tsx",
    "line": 28,
    "description": "Authorized board transition awaits account canvas mounting in plan 03-06; permission is checked before displaying the canonical board title.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-09-16T14:06:50.521Z",
    "resolved_at": "2026-09-16T15:36:52.704Z"
  },
  {
    "id": 8,
    "kind": "unrun-verify",
    "phase": "03",
    "file": "tests/board-sharing.spec.ts",
    "line": null,
    "description": "Native 200% browser zoom for sharing remains plan 03-12 acceptance; automated 490px viewport geometry is covered.",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-09-16T16:00:53.159Z",
    "resolved_at": null
  },
  {
    "id": 9,
    "kind": "unrun-verify",
    "phase": "03",
    "file": "tests/session-recovery.spec.ts",
    "line": null,
    "description": "Native 200% browser zoom and actual OS IME or screen-reader speech for recovery remain plan 03-12 acceptance; automated 490px geometry, keyboard focus, constructed composition and reduced motion are covered.",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-09-16T17:51:23.432Z",
    "resolved_at": null
  },
  {
    "id": 10,
    "kind": "unrun-verify",
    "phase": "03",
    "file": "tests/local-board-import.spec.ts",
    "line": null,
    "description": "Native 200% browser zoom and assistive-technology speech for local copy remain plan 03-12 acceptance; automated 490px geometry, keyboard focus and reduced motion passed.",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-09-16T19:01:59.856Z",
    "resolved_at": null
  },
  {
    "id": 11,
    "kind": "deviation",
    "phase": "04",
    "file": "tests/durable-restart.spec.ts",
    "line": null,
    "description": "Used existing browser cache and loopback escalation for owned synthetic listeners; corrected test title and PNG fixtures; all required gates passed.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-09-25T21:18:33.385Z",
    "resolved_at": "2026-09-25T21:19:17.375Z",
    "milestone": null
  },
  {
    "id": 12,
    "kind": "deviation",
    "phase": "04",
    "file": "src/canvas/account/outbox.ts",
    "line": null,
    "description": "Epoch integration required descriptor, journal, thumbnail, duplicate and explicit fixture-header changes; implemented and verified in plan 04-02.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-09-25T21:44:43.562Z",
    "resolved_at": "2026-09-25T21:44:49.417Z",
    "milestone": null
  },
  {
    "id": 13,
    "kind": "deviation",
    "phase": "04",
    "file": "src/canvas/account/outbox.ts",
    "line": null,
    "description": "Plan 04-03 integrated runtime callbacks and fixture schema checks; corrected Yjs semantic coverage and preserved image loading feedback; final 44 browser cases pass.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-09-25T22:17:37.399Z",
    "resolved_at": "2026-09-25T22:17:42.532Z",
    "milestone": null
  },
  {
    "id": 14,
    "kind": "deviation",
    "phase": "04",
    "file": "server/storage/backup.ts",
    "line": null,
    "description": "Plan 04-10 used the existing bundler for crash children, normalized snapshot journal mode and preserved legitimate duplicate/deletion receipts; all 22 backup tests pass.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-09-25T22:36:39.393Z",
    "resolved_at": "2026-09-25T22:36:44.145Z",
    "milestone": null
  },
  {
    "id": 15,
    "kind": "deviation",
    "phase": "04",
    "file": "server/app.ts",
    "line": null,
    "description": "Bounded router parameter length expanded to support required pending-grant admission routes; all 95 route/time cases pass.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-09-26T03:38:38.344Z",
    "resolved_at": "2026-09-26T03:41:00.992Z",
    "milestone": null
  },
  {
    "id": 16,
    "kind": "deviation",
    "phase": "04",
    "file": "src/canvas/account/outbox.ts",
    "line": null,
    "description": "Plan 04-05 connected journal acknowledgments and Header status to exact save coverage, and verified image-only retry through real server reads; 20 reducer and nine browser cases pass.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-09-26T04:07:37.553Z",
    "resolved_at": "2026-09-26T04:09:03.108Z",
    "milestone": null
  },
  {
    "id": 17,
    "kind": "deviation",
    "phase": "04",
    "file": "server/storage/restore.ts",
    "line": null,
    "description": "Fixed future-dated selected backup publishing an unverifiable restore; final restore suite passes.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-09-26T04:27:37.952Z",
    "resolved_at": "2026-09-26T04:29:31.962Z",
    "milestone": null
  },
  {
    "id": 18,
    "kind": "unmet-truth",
    "phase": "04",
    "file": "scripts/deployment-smoke.mjs",
    "line": null,
    "description": "Local Kubernetes deployment smoke passed; production ingress acceptance remains unverified. Independent storage/capacity validation deferred by the user to backlog 999.6.",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-09-26T19:33:30.654Z",
    "resolved_at": null,
    "milestone": null
  },
  {
    "id": 19,
    "kind": "unrun-verify",
    "phase": "04",
    "file": "tests/save-details.spec.ts",
    "line": null,
    "description": "Native browser UI 200% zoom remains a final phase acceptance check; 04-07 automated Chromium evidence uses CDP visual viewport scale 2 and narrow viewport reflow.",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-09-26T20:09:43.019Z",
    "resolved_at": null,
    "milestone": null
  },
  {
    "id": 20,
    "kind": "unrun-verify",
    "phase": "04",
    "file": "scripts/recovery-drill.mjs",
    "line": null,
    "description": "04-15-02 local Kubernetes API recovery passed; independent physical failure-domain and production retention capacity acceptance remain open.",
    "status": "waived",
    "reason": "User postponed independent storage and capacity validation on 2026-09-27 to backlog 999.6. Deferred from active Phase 4 acceptance; validation remains unverified.",
    "recorded_at": "2026-09-26T20:58:18.534Z",
    "resolved_at": "2026-09-27T15:12:32.805Z",
    "milestone": null
  },
  {
    "id": 21,
    "kind": "unrun-verify",
    "phase": "04",
    "file": "tests/backup-fence.spec.ts",
    "line": null,
    "description": "04-15-03 real backup-freshness HTTP rejection and exact replay passed in Chromium, Firefox and WebKit with a simulated 24-hour scheduler interval.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-09-26T20:58:18.675Z",
    "resolved_at": "2026-09-27T14:54:16.154Z",
    "milestone": null
  },
  {
    "id": 22,
    "kind": "unmet-truth",
    "phase": "04",
    "file": "src/canvas/account/board-workspace.ts",
    "line": null,
    "description": "Fixed cold restored Viewer initialization: complete synthetic frame/image defaults and ignore native title synchronization through service-owned metadata. tests/restored-viewer.spec.ts @04-15-22 passes in Chromium, Firefox and WebKit (3 tests, six board scenarios, zero skipped), including native content/images, no runtime errors, HTTP 403 write rejection and exact unchanged server state.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-09-27T15:03:54.812Z",
    "resolved_at": "2026-09-27T22:47:12.877Z",
    "milestone": null
  },
  {
    "id": 23,
    "kind": "unmet-truth",
    "phase": "05",
    "file": "tests/collaboration-presence.spec.ts",
    "line": 128,
    "description": "E1 roster right edge measured 1074.5625px at 640px viewport in final ordinary regression; task 05-09-02 incomplete.",
    "status": "waived",
    "reason": "User deferred viewport diagnosis and repair to backlog 999.10 on 2026-10-16; failure remains unresolved.",
    "recorded_at": "2026-10-16T18:42:07.049Z",
    "resolved_at": "2026-10-16T21:32:09.090703+00:00",
    "milestone": null
  },
  {
    "id": 24,
    "kind": "unrun-verify",
    "phase": "05",
    "file": ".planning/phases/05-real-time-collaborative-editing/05-09-PLAN.md",
    "line": null,
    "description": "Ordinary regression after approved load/viewport exclusions has 623 distinct passes, one unresolved writable measurement failure and 2,063 unrun cases. Earlier 220-pass overflow checkpoint is retained in 05-09-EXECUTION.md. Task 02 and human acceptance remain incomplete.",
    "status": "waived",
    "reason": "User authorized advancing to Phase 6; follow-up retained in backlog 999.12. Unverified evidence remains preserved.",
    "recorded_at": "2026-10-16T18:42:13.611Z",
    "resolved_at": "2026-10-17T03:09:03.926932+00:00",
    "milestone": null
  },
  {
    "id": 25,
    "kind": "unmet-truth",
    "phase": "05",
    "file": "tests/shape-text-lifecycle.spec.ts",
    "line": 83,
    "description": "Writable deferred native shape measurement called CRUD but emitted zero Yjs updates in development Chromium; assertion or product cause remains unproven. Plan 05-09 task 02 checkpoint after two renewed repairs.",
    "status": "waived",
    "reason": "User authorized advancing to Phase 6; follow-up retained in backlog 999.11. Unverified evidence remains preserved.",
    "recorded_at": "2026-10-16T23:36:47.810Z",
    "resolved_at": "2026-10-17T03:09:03.926932+00:00",
    "milestone": null
  },
  {
    "id": 26,
    "kind": "deviation",
    "phase": "06",
    "file": ".planning/phases/06-follow-me/06-01-SUMMARY.md",
    "line": null,
    "description": "Wave 0 keeps FOLLOW-01 open until later production and native acceptance gates.",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-10-20T11:08:55.333Z",
    "resolved_at": null,
    "milestone": null
  },
  {
    "id": 27,
    "kind": "unrun-verify",
    "phase": "06",
    "file": ".planning/phases/06-follow-me/06-02-SUMMARY.md",
    "line": null,
    "description": "Machine-parsed tdd-red-evidence artifact was not recorded; observed RED assertions were inspected directly.",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-10-20T11:24:50.556Z",
    "resolved_at": null,
    "milestone": null
  },
  {
    "id": 28,
    "kind": "deviation",
    "phase": "06",
    "file": "src/header/PresentationControls.tsx",
    "line": null,
    "description": "Root-mounted shared controls replace the planned portal; native reachable controls pass.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-10-20T11:49:38.662Z",
    "resolved_at": "2026-10-20T11:50:23.058Z",
    "milestone": null
  },
  {
    "id": 29,
    "kind": "deviation",
    "phase": "06",
    "file": "src/canvas/BlockSuiteCanvas.tsx",
    "line": null,
    "description": "Plan 06-05 required Join/Leave attempt identity integration and exact retry eligibility.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-10-20T12:01:13.624Z",
    "resolved_at": "2026-10-20T12:01:46.492Z",
    "milestone": null
  },
  {
    "id": 30,
    "kind": "unrun-verify",
    "phase": "06",
    "file": "tests/follow-me.spec.ts",
    "line": null,
    "description": "06-07 bounded browser acceptance blocked; retained-camera assertion fails and remaining selected cases remain unrun",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-10-20T12:31:21.941Z",
    "resolved_at": "2026-10-20T14:52:58.305Z",
    "milestone": null
  },
  {
    "id": 31,
    "kind": "unmet-truth",
    "phase": "06",
    "file": "tests/presentation.spec.ts",
    "line": 236,
    "description": "Firefox E4 fullscreen overflow: requested width 320 requires right edge at most 305, observed 1350; 37 pass, 1 fail, 5 unrun; full WebKit sweep not started",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-10-20T14:00:24.650Z",
    "resolved_at": "2026-10-20T14:24:45.869Z",
    "milestone": null
  },
  {
    "id": 32,
    "kind": "unmet-truth",
    "phase": "06",
    "file": "tests/follow-me-fixtures.ts",
    "line": 23,
    "description": "WebKit pending-admission exit console gate fails twice: cancel200 precedes delayed start409 PRESENTATION_RETIRED; 15 compatible WebKit and six Chromium geometry cases remain unrun",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-10-20T14:30:12.927Z",
    "resolved_at": "2026-10-20T14:52:58.826Z",
    "milestone": null
  },
  {
    "id": 33,
    "kind": "unrun-verify",
    "phase": "06",
    "file": ".planning/phases/06-follow-me/06-ACCEPTANCE.md",
    "line": null,
    "description": "Native human fullscreen/Escape, physical touch/trackpad, 200 percent page zoom, true narrow fullscreen and participation-control disposition remain pending; four non-Chromium touch cases excluded explicitly",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-10-20T14:53:00.037Z",
    "resolved_at": null,
    "milestone": null
  },
  {
    "id": 34,
    "kind": "deviation",
    "phase": "07",
    "file": "server/storage/backup-validation.ts",
    "line": null,
    "description": "Plan 07-01 required backup schema 12 admission and legacy fixture updates alongside the new migration; focused backup regression passes.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-10-24T01:24:55.523Z",
    "resolved_at": "2026-10-24T01:25:04.060Z",
    "milestone": null
  },
  {
    "id": 35,
    "kind": "deviation",
    "phase": "07",
    "file": "server/storage/backup-validation.ts",
    "line": null,
    "description": "Plan 07-02 aligned staging bounds with thread-based recovery snapshots; final 60-case backup and restore suite passed.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-10-24T01:38:31.253Z",
    "resolved_at": "2026-10-24T01:38:51.843Z",
    "milestone": null
  },
  {
    "id": 36,
    "kind": "deviation",
    "phase": "07",
    "file": "server/storage/backup-validation.ts",
    "line": null,
    "description": "Plan 07-03 wired the existing commit barrier and extended exact cancellation receipt validation; all 71 receipt, backup and restore cases passed.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-10-24T02:09:59.776Z",
    "resolved_at": "2026-10-24T02:10:06.720Z",
    "milestone": null
  },
  {
    "id": 37,
    "kind": "deviation",
    "phase": "07",
    "file": "server/storage/backup-validation.ts",
    "line": null,
    "description": "Plan 07-04 extended exact lifecycle receipt validation, preserved reply drafts after edits, and gated publication on browser offline state; final 84 server, 18 client and 5 native cases passed.",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-10-24T02:40:02.941Z",
    "resolved_at": "2026-10-24T02:40:03.469Z",
    "milestone": null
  },
  {
    "id": 38,
    "kind": "unrun-verify",
    "phase": "09",
    "file": ".planning/phases/09-voting/09-ACCEPTANCE.md",
    "line": null,
    "description": "Native fullscreen Escape, timer/comments coexistence and remaining native browser/touch checks are user-deferred to backlog 999.17 on 2026-11-10.",
    "status": "waived",
    "reason": "User explicitly accepted scoped Phase 9 and deferred these checks on 2026-11-10; retained as unverified follow-up in backlog 999.17.",
    "recorded_at": "2026-11-10T04:47:56.028Z",
    "resolved_at": "2026-11-10T04:48:01.716Z",
    "milestone": null
  },
  {
    "id": 39,
    "kind": "stub",
    "phase": "10",
    "file": "src/canvas/BlockSuiteCanvas.tsx",
    "line": null,
    "description": "Plan 10-05 typed Open My templates handoff awaits the gallery consumer and replacement of the source-less proof entry in Plan 10-06; full template acceptance remains open.",
    "status": "fixed",
    "reason": "Implemented in 87ed5ee; saved-capture gallery handoff and source-bound insertion verified in final 16/16 browser regression.",
    "recorded_at": "2026-11-11T20:13:10.640492+00:00",
    "resolved_at": "2026-11-11T21:42:43.173890+00:00",
    "milestone": null
  }
]
````
