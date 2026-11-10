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
| TPL-02 | Closure, formatting, image companion, external omissions, schema rejection | Unit | `npm test -- src/canvas/templates/capture.test.ts` | Wave 0 |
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

Pending checked plans. Each task must map its requirement, threat reference where applicable, test command and Wave 0 dependency. Do not mark this strategy compliant until those mappings and executable checks exist.

## Manual-Only Verifications

Native fullscreen/physical input and assistive-technology outcomes must be distinguished from browser automation. Seek dispositions only for required checks that automation cannot establish; preserve previously accepted scoped deferrals. Perform and export the Impeccable visual audit before closure.

## Validation Sign-Off

- [ ] All tasks have automated verification or explicit Wave 0 dependencies.
- [ ] No three consecutive tasks lack automated verification.
- [ ] All proposed test references exist and execute without watch mode.
- [ ] Candidate-wide unit/server/static/build/browser gates completed.
- [ ] Independent verification and visual audit completed.
- [ ] nyquist_compliant updated only with supporting evidence.

**Approval:** Product/UI contract approved; execution validation pending. Durable storage contract D10-S1 remains a prerequisite to dependent implementation.
