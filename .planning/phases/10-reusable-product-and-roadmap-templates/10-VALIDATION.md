---
phase: "10"
slug: reusable-product-and-roadmap-templates
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-11-10"
---

# Phase 10 — Validation Strategy

This strategy carries forward the research validation architecture. Plan/task IDs and phase-wide threat references must be assigned by the planner before execution. Proposed test files are explicitly pending; existing checks do not verify template implementation.


Validation is enabled: `"nyquist_validation": true`. [VERIFIED: .planning/config.json:32-38]

| Property | Value |
|---|---|
| Unit/server framework | Vitest 4.1.11 |
| Unit config | Existing Vite test block; `include: ['src/**/*.test.ts']`, `passWithNoTests: false` |
| Server config | Existing server config; `include: ['server/**/*.test.ts']`, `forbidOnly: true` |
| Browser framework | Existing Playwright projects and synthetic access provider |
| Quick regression command | `npm test -- src/canvas/account/personal-history.test.ts src/canvas/account/history-footprint.test.ts src/canvas/mindmap-state.test.ts` |
| Static commands | `npm run typecheck` and `npm run typecheck:server` |
| Full client/server commands | `npm test` and `npm run test:server -- --maxWorkers=1` |

Evidence: literal scripts are `"test": "vitest run"`, `"typecheck": "tsc --noEmit"`, `"typecheck:server": "tsc -p tsconfig.server.json --noEmit"`, `"test:server": "vitest run --config vitest.server.config.ts"`; configurations above were read. [VERIFIED: package.json:30-39; vite.config.ts:156-160; vitest.server.config.ts:3-10]

**Research check performed:** the quick regression command passed **3 files / 21 tests** in 341 ms. This covers existing history/footprint/mind-map validation, not the new template workflow. No broad server/browser rerun or implementation validation was performed. [VERIFIED: bounded Vitest result, 2026-11-10]

### Requirements → test map

The following test filenames and tags are **proposed Wave 0 artifacts**, not verified existing paths. Commands become runnable when those files are created; keep the existing quick regression command as the immediate research baseline. [ASSUMED: A1]

| Requirements | Behavior | Test layer | Planned command | Exists? |
|---|---|---|---|---|
| TPL-01, ROAD-02 | Catalog layouts, instructions, ordinary editable kinds | Unit | `npm test -- src/boards/template-catalog.test.ts` | Wave 0 |
| TPL-02 | Closure, formatting, image companion, external omissions, schema rejection | Unit | `npm test -- src/templates/capture.test.ts` | Wave 0 |
| TPL-02 | Creator ACL, source Owner exception, revision conflicts, digest/receipt replay, deletion | Server | `npm run test:server -- server/templates/templates.test.ts --maxWorkers=1` | Wave 0 |
| TPL-02 | New schema, images, receipts and restored-epoch integrity | Server | `npm run test:server -- server/storage/template-backup.test.ts --maxWorkers=1` | Wave 0 |
| All four | New board + insert + capture + independent copies | Real editor | `npm run test:browser -- tests/templates.spec.ts --project=prod` | Wave 0 |
| TPL-02 | Lost response, refresh, source deletion, asset failure, two tabs, permissions | Real editor | `npm run test:browser -- tests/templates-recovery.spec.ts --project=prod` | Wave 0 |
| ROAD-01, ROAD-02 | Edit shapes/text/icons/arrows/status; save/reopen | Real editor | `npm run test:browser -- tests/templates.spec.ts --project=prod --grep roadmap` | Wave 0 |
| All four | Approved UI state matrix and accessibility/responsive behaviors | Browser + manual audit | `npm run test:browser -- tests/templates-ui.spec.ts --project=prod` | Wave 0 |

### Sampling rate and release gates

- Per implementation task: affected focused tests plus affected static check. Split fast unit/server tests so individual quick checks target under 30 seconds; browser startup time is not a quick-loop promise.
- Per wave: affected client/server/browser regressions, serialized server runs, with exact candidate revision recorded.
- Phase gate: client/server/static checks, production build, template real-editor matrix across existing three production engine projects, independent verification and required Impeccable audit. Preserve prior accepted deferrals instead of relabeling them passed.

These are recommended verification obligations grounded in the approved UI handoff. [VERIFIED: .planning/phases/10-reusable-product-and-roadmap-templates/10-UI-SPEC.md, Research Handoff and Acceptance Obligations]

### Required behavioral evidence

Use rich fixtures containing multiple nested groups; overlapping/nested frames; a collapsed multilevel mind map; styled multi-run text; internal and external connectors; and a cropped/adjusted image with original pixels. Verify new identities, hierarchy, delta attributes, geometry and pixels after fresh authorized reload and service restart. Then edit/delete source board, replace/delete template, and prove both already-inserted copies remain independently editable. Verify no comments, drafts, participant/access data, timer or voting state in content or thumbnail. Exercise one Undo/Redo while another actor makes independent edits; a failed prepare must leave document and history unchanged. [VERIFIED: approved acceptance obligations in .planning/phases/10-reusable-product-and-roadmap-templates/10-UI-SPEC.md]

Treat dropped commit responses, browser refresh, multi-tab conflicts, account changes, source revocation, missing images and backup restore as separate cases. No automatic submission on reconnect; original-operation recovery must resolve before a second equivalent action. UI acceptance includes 1440/707/390/320px, 200% zoom, keyboard-only, reduced motion, fullscreen focus restoration and long/IME input. [VERIFIED: .planning/phases/10-reusable-product-and-roadmap-templates/10-UI-SPEC.md, Research Handoff and Acceptance Obligations]


## Per-Task Verification Map

Plans 10-01 through 10-12 contain 25 tasks across 10 waves. The following is planned verification ownership; every new test remains pending until its owning task creates and runs it. Per-task test creation supplies Wave 0 before implementation. Keep compliance false until executable evidence exists.

| Task | Requirements | Wave | Threat Ref | Automated command | Wave 0 dependency/status |
|---|---|---|---|---|---|
| 10-01-01 | TPL-02, ROAD-02 | 1 | T-10-01 | `npm run test:browser -- tests/templates-native.spec.ts --project=prod --workers=1 --grep @10-01` | Owning task creates tests first; pending execution |
| 10-01-02 | TPL-02, ROAD-02 | 1 | T-10-01 | `npm run test:browser -- tests/templates-native.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1 --grep @10-01` | Owning task creates tests first; pending execution |
| 10-02-01 | TPL-02 | 2 | T-10-03 | `npm test -- src/templates/capture.test.ts` | Owning task creates tests first; pending execution |
| 10-02-02 | TPL-02 | 2 | T-10-03 | `npm run test:browser -- tests/templates-capture.spec.ts --project=prod --workers=1 --grep @10-02` | Owning task creates tests first; pending execution |
| 10-03-01 | TPL-02 | 2 | T-10-05 | `npm run test:server -- server/templates/templates.test.ts --maxWorkers=1` | Owning task creates tests first; pending execution |
| 10-03-02 | TPL-02 | 2 | T-10-05 | `npm run test:server -- server/storage/template-backup.test.ts server/storage/backup.test.ts server/storage/restore.test.ts --maxWorkers=1` | Owning task creates tests first; pending execution |
| 10-03-03 | TPL-02 | 2 | T-10-07 | `npm run test:server -- server/templates/receipts.test.ts --maxWorkers=1` | Owning task creates tests first; pending execution |
| 10-04-01 | TPL-02 | 3 | T-10-08 | `npm run test:server -- server/templates/insertion.test.ts --maxWorkers=1` | Owning task creates tests first; pending execution |
| 10-04-02 | TPL-02 | 3 | T-10-08 | `npm run test:browser -- tests/templates-native.spec.ts tests/templates-recovery.spec.ts --project=prod --workers=1 --grep '@10-01\|@10-04'` | Owning task creates tests first; pending execution |
| 10-05-01 | TPL-02 | 4 | T-10-10 | `npm test -- src/templates/pending.test.ts src/templates/api.test.ts` | Owning task creates tests first; pending execution |
| 10-05-02 | TPL-02 | 4 | T-10-10 | `npm run test:browser -- tests/templates.spec.ts --project=prod --workers=1 --grep @10-05` | Owning task creates tests first; pending execution |
| 10-06-01 | TPL-01, TPL-02, ROAD-01, ROAD-02 | 5 | T-10-12 | `npm test -- src/boards/template-catalog.test.ts` | Owning task creates tests first; pending execution |
| 10-06-02 | TPL-01, TPL-02, ROAD-01, ROAD-02 | 5 | T-10-12 | `npm run test:browser -- tests/templates-gallery.spec.ts tests/templates-catalog.spec.ts --project=prod --workers=1 --grep @10-06` | Owning task creates tests first; pending execution |
| 10-07-01 | TPL-01, TPL-02, ROAD-02 | 6 | T-10-14 | `npm run test:browser -- tests/templates-new-board.spec.ts --project=prod --workers=1 --grep @10-07` | Owning task creates tests first; pending execution |
| 10-07-02 | TPL-01, TPL-02, ROAD-02 | 6 | T-10-14 | `npm run test:server -- server/templates/new-board.test.ts --maxWorkers=1` | Owning task creates tests first; pending execution |
| 10-08-01 | TPL-02 | 7 | T-10-16 | `npm run test:server -- server/templates/management.test.ts --maxWorkers=1` | Owning task creates tests first; pending execution |
| 10-08-02 | TPL-02 | 7 | T-10-16 | `npm run test:browser -- tests/templates-management.spec.ts --project=prod --workers=1 --grep @10-08` | Owning task creates tests first; pending execution |
| 10-09-01 | TPL-02 | 8 | T-10-18 | `npm run test:browser -- tests/templates-access.spec.ts --project=prod --workers=1 --grep @10-09` | Owning task creates tests first; pending execution |
| 10-09-02 | TPL-02 | 8 | T-10-18 | `npm run test:browser -- tests/templates-recovery.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1 --grep @10-09` | Owning task creates tests first; pending execution |
| 10-10-01 | TPL-02 | 9 | T-10-20 | `npm run test:browser -- tests/templates-lifetime.spec.ts --project=prod --workers=1 --grep @10-10` | Owning task creates tests first; pending execution |
| 10-10-02 | TPL-02 | 9 | T-10-20 | `npm run test:server -- server/storage/template-backup.test.ts server/templates/lifetime.test.ts --maxWorkers=1` | Owning task creates tests first; pending execution |
| 10-11-01 | TPL-01, TPL-02, ROAD-01, ROAD-02 | 9 | T-10-22 | `npm run test:browser -- tests/templates-ui.spec.ts --project=prod --workers=1 --grep @10-11-matrix` | Owning task creates tests first; pending execution |
| 10-11-02 | TPL-01, TPL-02, ROAD-01, ROAD-02 | 9 | T-10-22 | `npm run test:browser -- tests/templates-interaction.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1 --grep @10-11-interaction` | Owning task creates tests first; pending execution |
| 10-12-01 | TPL-01, TPL-02, ROAD-01, ROAD-02 | 10 | T-10-24 | `npm run typecheck && npm run typecheck:server` | Owning task creates tests first; pending execution |
| 10-12-02 | TPL-01, TPL-02, ROAD-01, ROAD-02 | 10 | T-10-24 | `npm run test:browser -- tests/templates-ui.spec.ts tests/templates-interaction.spec.ts --project=prod --workers=1` | Plans 10-11 create these tests; pending execution |

All 42 UI truth IDs are mapped individually in 10-11-PLAN.md (rendered matrix and interaction verification); 10-SOURCE-AUDIT.md (all-source coverage) maps accepted decisions and research constraints. Full current-candidate gates and independent reviews are owned by 10-12-PLAN.md (verification and visual acceptance). Planning checks do not establish runtime support.

## Manual-Only Verifications

Native fullscreen/physical input and assistive-technology outcomes must be distinguished from browser automation. Seek dispositions only for required checks that automation cannot establish; preserve previously accepted scoped deferrals. Perform and export the Impeccable visual audit before closure.

## Validation Sign-Off

- [ ] All tasks have automated verification or explicit Wave 0 dependencies.
- [ ] No three consecutive tasks lack automated verification.
- [ ] All proposed test references exist and execute without watch mode.
- [ ] Candidate-wide unit/server/static/build/browser gates completed.
- [ ] Independent verification and visual audit completed.
- [ ] nyquist_compliant updated only with supporting evidence.

**Approval:** Product/UI contract approved; execution validation pending. Durable storage contract D10-S1 approved on 2026-11-11.
