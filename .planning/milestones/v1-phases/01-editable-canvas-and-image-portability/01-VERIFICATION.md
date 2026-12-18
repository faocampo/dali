---
phase: 01-editable-canvas-and-image-portability
verified: 2026-10-07T20:34:44.300Z
delta_verified_head: c0da28a
delta_scope: "CR-10/CR-11 shared board-action regression refresh; earlier runtime provenance retained"
status: passed
refresh_status: passed
candidate_worktree_changes: true
candidate_source_head: ef2879c5dcc84eb60729894ccdb0190771e75f8f
score: 32/32 must-haves verified through fresh bounded evidence and retained user acceptance
behavior_unverified: 0
overrides_applied: 0
decision_coverage:
  honored: 15
  total: 15
  not_honored: []
unverified_prohibitions: []
behavior_unverified_items: []
human_verification: []
re_verification:
  previous_status: passed
  previous_score: 29/29
  reason: "Stale covered evidence and integrated export review fixes"
  gaps_closed:
    - "CR-04: stale export after encoding or final authorization"
    - "CR-05: PDF geometry depends on DPR or hidden PNG scale"
    - "WR-01: dismissed export can dispatch late and authorization lacks deadline"
  gaps_remaining: []
  regressions: []
covered_files:
  - ".planning/REQUIREMENTS.md"
  - ".planning/ROADMAP.md"
  - ".planning/WINDOWS.md"
  - ".planning/phases/01-editable-canvas-and-image-portability/01-01-PLAN.md"
  - ".planning/phases/01-editable-canvas-and-image-portability/01-01-SUMMARY.md"
  - ".planning/phases/01-editable-canvas-and-image-portability/01-02-PLAN.md"
  - ".planning/phases/01-editable-canvas-and-image-portability/01-02-SUMMARY.md"
  - ".planning/phases/01-editable-canvas-and-image-portability/01-03-PLAN.md"
  - ".planning/phases/01-editable-canvas-and-image-portability/01-03-SUMMARY.md"
  - ".planning/phases/01-editable-canvas-and-image-portability/01-04-PLAN.md"
  - ".planning/phases/01-editable-canvas-and-image-portability/01-04-SUMMARY.md"
  - ".planning/phases/01-editable-canvas-and-image-portability/01-05-PLAN.md"
  - ".planning/phases/01-editable-canvas-and-image-portability/01-05-SUMMARY.md"
  - ".planning/phases/01-editable-canvas-and-image-portability/01-CONTEXT.md"
  - ".planning/phases/01-editable-canvas-and-image-portability/01-FIXES.md"
  - ".planning/phases/01-editable-canvas-and-image-portability/01-HISTORY-REMEDIATION.md"
  - ".planning/phases/01-editable-canvas-and-image-portability/01-IMAGE-INTERACTION-FOLLOWUP.md"
  - ".planning/phases/01-editable-canvas-and-image-portability/01-IMAGE-SIZE-FOLLOWUP.md"
  - ".planning/phases/01-editable-canvas-and-image-portability/01-REVIEW-FIX.md"
  - ".planning/phases/01-editable-canvas-and-image-portability/01-SECURITY.md"
  - ".planning/phases/01-editable-canvas-and-image-portability/01-STICKY-SHADOW-FOLLOWUP.md"
  - ".planning/phases/01-editable-canvas-and-image-portability/01-UAT.md"
  - ".planning/phases/01-editable-canvas-and-image-portability/01-VALIDATION.md"
  - "AGENTS.md"
  - "LICENSE"
  - "README.md"
  - "index.html"
  - "package-lock.json"
  - "package.json"
  - "playwright.config.ts"
  - "scripts/gen-blocksuite-paths.mjs"
  - "server/app.ts"
  - "server/preflight.test.ts"
  - "src/App.tsx"
  - "src/assets/djai-design-logo.png"
  - "src/boards/BoardActionDialog.tsx"
  - "src/boards/BoardLibrary.tsx"
  - "src/boards/catalog.ts"
  - "src/boards/operations.ts"
  - "src/boards/preferences.ts"
  - "src/boards/templates.ts"
  - "src/canvas/BlockSuiteCanvas.tsx"
  - "src/canvas/EdgelessToolbarDragHandle.tsx"
  - "src/canvas/FrameBorderOverlay.tsx"
  - "src/canvas/ImageCropOverlay.tsx"
  - "src/canvas/LayersInspector.tsx"
  - "src/canvas/ObjectContextMenu.tsx"
  - "src/canvas/SelectionInspector.tsx"
  - "src/canvas/account/acknowledged-update.ts"
  - "src/canvas/account/blob-source.ts"
  - "src/canvas/account/board-workspace.ts"
  - "src/canvas/account/doc-source.ts"
  - "src/canvas/account/outbox.ts"
  - "src/canvas/account/recovery.ts"
  - "src/canvas/account/title-intent.ts"
  - "src/canvas/arrangement.ts"
  - "src/canvas/blocksuite-editor.ts"
  - "src/canvas/chrome-drag.ts"
  - "src/canvas/export-board.test.ts"
  - "src/canvas/export-board.ts"
  - "src/canvas/export-dispatch.test.ts"
  - "src/canvas/export-plan.test.ts"
  - "src/canvas/export-plan.ts"
  - "src/canvas/extensions.ts"
  - "src/canvas/image-input.test.ts"
  - "src/canvas/image-input.ts"
  - "src/canvas/image-visual-edits.ts"
  - "src/canvas/legacy-runtime.ts"
  - "src/canvas/presentation-export.ts"
  - "src/canvas/resize-affordance.ts"
  - "src/canvas/runtime.ts"
  - "src/canvas/save-status.test.ts"
  - "src/canvas/save-status.ts"
  - "src/canvas/selection-summary.test.ts"
  - "src/canvas/selection-summary.ts"
  - "src/canvas/shape-text-editor.ts"
  - "src/canvas/sticky.ts"
  - "src/canvas/text.ts"
  - "src/canvas/workspace.ts"
  - "src/header/ExportDialog.tsx"
  - "src/header/Header.tsx"
  - "src/header/links.ts"
  - "src/index.css"
  - "src/main.tsx"
  - "src/vite-env.d.ts"
  - "tests/board-actions.spec.ts"
  - "tests/board-roles.spec.ts"
  - "tests/browser-fixtures.ts"
  - "tests/canvas-arrangement.spec.ts"
  - "tests/canvas-editing.spec.ts"
  - "tests/community.spec.ts"
  - "tests/export-refresh.spec.ts"
  - "tests/fixtures.ts"
  - "tests/image-export.spec.ts"
  - "tests/image-import.spec.ts"
  - "tests/image-visual-edits.spec.ts"
  - "tests/restored-viewer.spec.ts"
  - "tests/save-status.spec.ts"
  - "tests/session-recovery.spec.ts"
  - "tests/shape-text-lifecycle.spec.ts"
  - "tests/sticky-shadow.spec.ts"
  - "tests/test-ports.ts"
  - "tsconfig.blocksuite-paths.json"
  - "tsconfig.json"
  - "vite.config.ts"
covered_digest: "v2:sha256:0bf59f6a1712acb8ea3973d2c8276b4f5e876e2b6c3f77012694515d3ca8c039"
refresh_source_head: ef2879c5dcc84eb60729894ccdb0190771e75f8f
refresh_browser_passed: 50
refresh_browser_scope: "38 Chromium including allocation probe; 6 Firefox; 6 WebKit"
refresh_units_passed: 8
hooks_reconciled: 2026-10-07
post_verification_hooks:
  nyquist: validated
  security: secured
  ui: existing_report_reused
---

# Phase 1 verification refresh — 2026-10-07

**Goal:** As a canvas user, I want to compose editable content with reference images and export it, so that I can develop and share visual plans.

**Current disposition:** passed for the bounded Phase 1 refresh at application revision `ef2879c5dcc84eb60729894ccdb0190771e75f8f`. The new browser regression file is an uncommitted verification artifact. The 29 existing merged truths retain their contract; three explicit regression invariants cover CR-04, CR-05 and WR-01. Earlier failed attempts and accepted human dispositions remain in the chronological archive below. This result grants no Phase 5, actual-provider, deployment or publication acceptance.

## User Flow Coverage

| Step | Expected outcome | Fresh evidence | Status |
|---|---|---|---|
| Open and compose | Editable native primitives, Unicode text and sticky notes; pan/zoom | Native drawing, Unicode 1280, viewport and sticky reload cases | VERIFIED |
| Arrange | Move, resize, duplicate, align, group, layer and style distinct objects | Six arrangement cases, native IDs/bounds/style assertions | VERIFIED |
| Add reference images | Proportional editable PNG/JPEG, correct placement, persisted bytes and retry | Six image-import cases, real picker and Chromium clipboard; constructed drop clearly scoped | VERIFIED within retained UAT acceptance |
| Share board image | Decoded PNG preserves mixed content at explicit source resolution | Whole-board scale/detail, DPR/zoom, missing-blob and encoder recovery | VERIFIED |
| Share selected content | Recursive selected membership, excluded overlapping pixels absent, exact frame clipping | Selection/group/connector/frame cases | VERIFIED |
| Handle changed or dismissed export | Stale export rejected, fresh retry works; dismissed dialog produces no late download | New real-browser encoding/final-authorization barriers and close/unmount cases | VERIFIED |

## Observable Truths

The roadmap's five success criteria remain non-negotiable. PLAN detail adds truths 6–29; the fix review adds 30–32. Each runtime truth below has executed behavioral evidence, or the explicitly retained user acceptance stated for native OS inputs.

| # | Truth | Status | Evidence |
|---|---|---|---|
| 1 | A user can pan and zoom an infinite canvas and create editable frames, sticky notes, formatted text, shapes, arrows, connectors, and freehand drawings. | VERIFIED | `canvas-editing.spec.ts`: native drawing, Unicode 1280, pointer-centered zoom; `community.spec.ts`: sticky tracer |
| 2 | A user can select, move, resize, group, align, duplicate, layer, and style objects to arrange a readable board. | VERIFIED | Six selected `canvas-arrangement.spec.ts` cases inspect native geometry, IDs, groups and persisted style |
| 3 | A user can import local images, including an exported Miro board and a screen capture, and arrange them alongside editable canvas content. | VERIFIED | Synthetic PNG/JPEG picker fixture; actual source bytes and arranged bounds survive reload |
| 4 | A user can export board content to an image that visibly preserves its text, shapes, connectors, and uploaded images. | VERIFIED | Mixed source-scale oracle decodes actual PNG and checks all colored/text landmarks |
| 5 | A user can select a group of shapes and export an image containing only those selected shapes; unselected board content is excluded. | VERIFIED | Recursive group pixel oracle requires zero excluded green pixels at 1×/2×/4× |
| 6 | A locally edited sticky retains its content after reload. | VERIFIED | UI edit/Saved/reload preserves ID/text; current account workspace retains scoped IndexedDB journal plus authorized durable source |
| 7 | Empty boards remain usable and one creation makes exactly one editable object. | VERIFIED | Fresh-board tracer starts with zero notes and asserts one after creation |
| 8 | Reopening the editor preserves IDs/content without duplicate objects or handlers. | VERIFIED | Three editor/library cycles followed by one additional note |
| 9 | Rapid board switching does not apply late mount/operations to the new board. | VERIFIED | Interrupted mounting/rapid switching case passes with final board identity |
| 10 | Drawing tools occupy the left toolbar and selection exposes contextual controls. | VERIFIED | Both supported viewport sizes and native contextual style control assertions |
| 11 | Formatted Unicode, combining marks and emoji survive editing and reload. | VERIFIED | Exact text and bold delta after reload at 1280 |
| 12 | Empty/single selections disable inapplicable group/align actions without mutation. | VERIFIED | Single/locked-selection case checks disabled controls and geometry |
| 13 | Touching or coincident objects remain distinct with stable native order. | VERIFIED | Touching/nested-group browser case and exact recursive-order unit |
| 14 | Picker, drop and clipboard paste each insert supported local images exactly once. | VERIFIED with retained user acceptance | Browser picker, Chromium clipboard and constructed event routing pass; 2026-09-12 UAT approval retained, individual OS/engine steps were not separately reported |
| 15 | Imported ratio is preserved; drop uses cursor model coordinates and paste/picker use center. | VERIFIED | Picker, paste after pan/zoom and client-coordinate drop cases |
| 16 | Imported blobs/dimensions survive reload and support select/move/resize. | VERIFIED | Picker fixture verifies blob hash, native ID and arranged bounds |
| 17 | Corrupt, unsupported, oversized and storage-failed imports leave no partial objects and allow retry. | VERIFIED | Corrupt picker, active-content drop and size/storage/stale-input recovery |
| 18 | At 1×/2×/4× PNG dimensions equal preview independently of viewport zoom and DPR. | VERIFIED | PNG IHDR/preview assertions, DPR 1/2 and offscreen/zoom cases |
| 19 | Higher scales rerender primitive and DOM detail. | VERIFIED | High-scale detail oracle rejects enlarged 1× nearest/bilinear controls |
| 20 | White blank pixels are opaque white; transparent output preserves alpha. | VERIFIED | Mixed-board and exact empty-frame RGBA assertions |
| 21 | Empty board export is disabled; valid single objects work; invalid geometry is rejected before allocation. | VERIFIED | Limits browser case, fresh single-object downloads, five unsafe-geometry unit cases |
| 22 | PNG preserves supported text, signature/dimensions and actionable missing-asset/encoding retry. | VERIFIED | Mixed text/source oracle plus encoder-null and missing-blob retry cases |
| 23 | Excessive dimensions offer a lower scale without silent changes/truncation. | VERIFIED | Oversized intermediate/frame and output limits; explicit lower-scale unit |
| 24 | Board, selection and one-frame scopes expose valid choices and explain unavailable scopes. | VERIFIED | Actual dialog scope states and empty valid frame output |
| 25 | Selected groups recursively include each child once and exclude overlapping unselected content. | VERIFIED | Group pixels and exact identity/order unit |
| 26 | Selection uses tight bounds with optional padding and includes explicit/grouped connectors. | VERIFIED | Selection padding matrix plus connector membership case |
| 27 | Endpoint-only selection excludes connectors; selection permutation preserves native order/identity. | VERIFIED | Endpoint permutations, grouped connector pixels and exact-order unit |
| 28 | Frame export uses its exact rectangle and clips crossing primitives, groups, text and images. | VERIFIED | Four-edge clip test preserves picker-imported pixels |
| 29 | Edge-only contact contributes no output; positive intersections clip; empty frames export background. | VERIFIED | Strict four-edge intersection unit, frame/background browser checks |
| 30 | A document changed during encoding or final authorization cannot download a stale raster; retry refreshes preview and pixels. | VERIFIED | `export-refresh.spec.ts`: both barriers, zero first downloads, 300×100 refreshed preview and decoded red retry |
| 31 | PDF page and artwork dimensions stay stable across screen DPR and hidden prior PNG scale. | VERIFIED | Real serialized PDF parsed at DPR 1/2 after PNG 4×: one 841.89×595.28 page, 150×75 point artwork operators |
| 32 | Dialog close and parent unmount cancel pending export without a late download and permit a later export. | VERIFIED | Real held authorization, actual Close/brand navigation, released response, zero downloads, fresh successful reopen |

**Score:** 32/32; zero present-but-behavior-unverified truths. Native OS acceptance is retained historical human evidence, not a new automated claim.

## Artifacts, Key Links and Data Flow

Canonical `verify.artifacts` passed **13/13 entries** across the five plans. The generic key-link matcher returned **0/11**, each “Target not referenced in source”; it does not resolve extensionless imports, indirect calls or the later account-workspace integration. Manual source tracing and executing consumers establish the connections below.

| Artifact / connection | Substantive implementation and real data source | Result |
|---|---|---|
| `App.tsx` → `BlockSuiteCanvas.tsx` → `blocksuite-editor.ts` | Authorized board mounts the real native store/host; lifecycle tests exercise reopening | WIRED / FLOWING |
| Runtime → account workspace/document/blob sources | Native mutations flow through scoped journal and authorized persistence; reload restores content and image bytes | WIRED / FLOWING |
| `workspace.ts` → `legacy-runtime.ts` → board operations | Existing IndexedDB workspace remains available to legacy operations; the current editor uses later-phase authorized workspace integration | WIRED; preserved compatibility source |
| Canvas → `arrangement.ts` / `SelectionInspector.tsx` | Live host/selection models reach guarded native commands and contextual controls | WIRED / FLOWING |
| Canvas → `image-input.ts` → native `addImages` | Picker/drop/paste bytes validate before final guarded insertion; native blob source supplies rendered images | WIRED / FLOWING |
| Dialog → `boardExportPlan` → `computeExportPlan` | Actual selected IDs/native bounds supply immutable preview dimensions and membership | WIRED / FLOWING |
| Exporter → `renderBoardPresentation` | Native primitive renderer, real blob decode and DOM raster compose at plan scale and clip | WIRED / FLOWING |
| Renderer → final dispatch | Captured host/store/selection revision assertion returns with raster; exporter checks after encoding and final authorization | WIRED / BEHAVIOR VERIFIED |
| Dialog operation → exporter authorization | AbortController passes through headers/body deadline and dispatch; close/unmount abort same operation | WIRED / BEHAVIOR VERIFIED |
| Renderer scale → PDF tiling/serialization | Explicit PDF 1×; actual source scale supplies point conversion; real PDF operators independently parsed | WIRED / BEHAVIOR VERIFIED |
| Test artifacts → discovery | Existing config discovers new `*.spec.ts`; temporary verifier config retains production engines and strict automatic console/page-error fixture | WIRED |

The original local-only wording in plan 01 has been superseded by approved account/persistence integration in later phases. This refresh exercises the current user flow; it does not mislabel an account-backed reload as an isolated legacy IndexedDB round trip.

## Fresh Validation

All browser contexts and server storage used synthetic fixtures. The orchestrator provisioned a fresh temporary fixture database at isolated port offset 1100 and built unchanged application revision `ef2879c`; this verifier used an already-running preview with `webServer` disabled. The original application database and services were untouched.

| Check | Result |
|---|---|
| New Chromium export lifecycle/PDF cases | 6/6 passed, 16.1 seconds |
| Original Phase 1 Chromium regressions | 31/31 passed, 1.7 minutes |
| New Firefox/WebKit export lifecycle/PDF cases | 12/12 passed (6 Firefox + 6 WebKit), 1.4 minutes |
| Declared bounded allocation probe | 1/1 passed, 2.4-second body / 3.7 seconds total |
| Named export-plan cases | 8 passed, 15 unrelated cases filtered; 491 ms |
| `npm run typecheck` after new browser tests | Passed |
| `git diff --check` | Passed |
| Production build | Orchestrator independently completed current-source `npm run build`, 54.74 seconds |
| Integrated export unit suite | Orchestrator independently reports 14/14 at this revision; supplementary to verifier's real browser evidence |

Commands (repository root; existing isolated preview required):

```sh
DALI_TEST_PORT_OFFSET=1100 npm exec playwright test -- --config .gsd/phase1-refresh.config.ts tests/export-refresh.spec.ts --project=refresh-chromium
PLAYWRIGHT_BROWSERS_PATH=<installed-browser-cache> DALI_TEST_PORT_OFFSET=1100 npm exec playwright test -- --config .gsd/phase1-refresh.config.ts tests/export-refresh.spec.ts --project=refresh-firefox --project=refresh-webkit
DALI_TEST_PORT_OFFSET=1100 npm exec playwright test -- --config .gsd/phase1-refresh.config.ts tests/community.spec.ts tests/canvas-editing.spec.ts tests/canvas-arrangement.spec.ts tests/image-import.spec.ts tests/image-export.spec.ts --project=refresh-chromium --grep 'creates, edits|repeated editor|rapid board|native drawing|formatted Unicode.*1280|drawing palette|pointer-centered|move, resize|touching objects|single and locked|native contextual|modifier D|marquee selection applies left|picker centers|picker rejects|paste centers|drop uses|image input rejects|clipboard keeps|selection nested|selection connector|frame workflow|frame empty|frame rejects|whole board|limits reject|recovery encoder-null|recovery missing'
DALI_TEST_PORT_OFFSET=1100 npm exec playwright test -- --config .gsd/phase1-refresh.config.ts tests/image-export.spec.ts --project=refresh-chromium --grep 'limits bounded allocation probes'
npm test -- src/canvas/export-plan.test.ts -t 'requires positive intersection at every edge|rejects unsafe world geometry|keeps exact recursive identity and native order|offers the highest valid lower scale'
npm run typecheck
git diff --check
```

The temporary config defines one worker, no retries, three production browser engines, 1280×800 default viewport, the isolated preview, and no server startup. It is ignored verification scaffolding. The permanent new test file is discovered by the normal repository config.

### Failed attempts retained

- Initial six-case Chromium launch failed in the sandbox before test bodies with MachPort permission denial. Approved local execution passed all six.
- Initial twelve-case Firefox/WebKit launch failed because the default cache lacked those executables. Matching already-installed browsers in a separate cache were selected; no dependency installation or assertion change was needed.
- An initial smoke enumeration command used variadic `--project` before filenames and was rejected by the CLI. The corrected command enumerated 31 cases before execution.
- Earlier product/fixture failures in the dated archive remain historical evidence. These focused passes do not turn any earlier failed or incomplete full-project run into a pass.

### Probe execution

No shell probe is declared by the phase. The documented browser allocation probe was executed independently: two simultaneous layers at 1024², 2048², 4096² and 8192×2048, followed by PNG encode/decode and release. It establishes the conservative application budget, not an exhaustive browser maximum.

### Test Quality Audit

| Tests | Requirement | Assertion strength | Disabled/circular |
|---|---|---|---|
| Editing/arrangement/community | CAN-01, CAN-02 | Real UI input, exact native ID/text/geometry and reload | None in selected cases |
| Image input | IMG-01 | Byte hash, placement, count, mutation failure and restored retry | None |
| Image export | IMG-02, IMG-03 | Real downloads, decoded pixels/alpha, membership and high-resolution negative controls | None |
| New export refresh | IMG-02 and exposed PDF path | Real raster/PDF serializers, held race boundaries, zero dispatch then successful retry | None; no serializer mock |
| Export-plan named tests | IMG-02, IMG-03 | Independent bounds/order/intersection oracles | 15 excluded by name filter, zero source-disabled requirement cases |

Synthetic shape seeding supplies controlled input geometry; production uses the same native store and renderer. PDF expectations are independently specified CSS-to-point dimensions rather than output-generated snapshots. The new tests preserve the strict unexpected-error collector, restore the held encoder before retry, and retain real response bodies for authorization gates. No coincidental-reliance finding was identified.

## Requirements, Decisions and Remaining Gates

| Requirement | Plans | Result |
|---|---|---|
| CAN-01 | 01, 02 | SATISFIED: native composition, text, pan/zoom |
| CAN-02 | 02, 03 | SATISFIED: native arrangement and image manipulation |
| IMG-01 | 03 | SATISFIED within prior accepted PNG/JPEG and native-input scope |
| IMG-02 | 04, 05 | SATISFIED: whole-board/frame fidelity, resolution and recovery |
| IMG-03 | 05 | SATISFIED: exact recursive selected membership and excluded pixels |

No orphaned Phase 1 requirement exists. Canonical decision coverage: **15/15 honored**, no unmatched decisions. The story validator returns valid. No PLAN-deferred `human-check` block was found.

No unreferenced TBD/FIXME/XXX, empty visible implementation, hollow data flow or disabled-only requirement test was found in the focused source/test scan. Advisory (new scope, unevidenced): **none**. No later phase was used to defer a newly observed export defect.

The two original prohibition dispositions are preserved: privacy/history acceptance in `01-UAT.md` and `01-HISTORY-REMEDIATION.md`, and explicit resolution/no-omission acceptance with passing limit and missing-asset recovery evidence. This bounded refresh grants no fresh publication authorization. The source review is independently clean at `ef2879c`.

### Post-verification hook reconciliation — 2026-10-07

The active `verify:post` hooks were resolved canonically and reconciled against the completed source/runtime evidence, with no additional runtime execution or implementation changes:

- **Nyquist:** existing-map audit retains `status: validated`, `nyquist_compliant: true`, all ten automated task rows and all five requirements covered. No missing test gap required an auditor. See [01-VALIDATION.md](01-VALIDATION.md) (current requirement-to-test mapping and retained native OS limits).
- **Security:** current mitigation checks close all 17 plan-authored threats. Configured ASVS level 1 and threshold high permit the workflow's no-open-threat short circuit. No new accepted risk or auditor was needed. See [01-SECURITY.md](01-SECURITY.md) (17-row mitigation refresh, L1 depth and evidence boundaries).
- **UI:** no Phase 1 UI-SPEC exists; the automatic workflow reuses [01-UI-REVIEW.md](01-UI-REVIEW.md) (historical source-based 16/24 review and nonblocking observations) unchanged. This is reuse, not a fresh visual audit or changed score.
- **Fix closure:** [01-REVIEW-FIX.md](01-REVIEW-FIX.md) (independent closure of CR-04/CR-05/WR-01) now records the actual browser evidence and preserves the pre-verification wording as dated history.

The canonical covered digest was regenerated only after these audited metadata changes. The runtime verification timestamp/revision, 50 browser passes and eight named units remain the original fresh evidence. No phase completion, transition, commit or publication is performed by this reconciliation.

### Human Verification Required

None newly required for this Phase 1 refresh. The four recorded UAT approvals remain accepted. Individual native file-manager/picker-cancellation and Firefox/WebKit OS clipboard steps were not separately reported, and no new native OS testing is claimed. Actual-provider and later-phase infrastructure/collaboration deferrals retain their existing scope.

### Gaps Summary

No remaining Phase 1 implementation gap was demonstrated. New race, dismissal and PDF regressions passed real browser checks; bounded existing capability checks passed. No application source was edited by this verifier, no commit was created, and no phase transition was requested.

The canonical fingerprint below covers every phase PLAN/SUMMARY and the retained source/test coverage set plus the new regression artifacts. All preceding source/runtime evidence is required for this refresh; the digest alone is not evidence of behavior.

## Chronological evidence archive

Earlier entries retain their original dates, revision limits and failure/acceptance states. The current bounded verdict above supersedes their stale-current wording without erasing history.



## Current prerequisite verification refresh — 2026-09-28

**Passed on source/test revision `5aefe81d00ca618c2985c8a4801131cdcb6044e6`:** complete `npm run test:browser`, **1,960 selected / 1,960 passed / zero failed / zero skipped**, approximately 1.8 hours. Projects: development Chromium 463, production Chromium 457, Firefox 457, WebKit 457, access Chromium 126. Production build is included. Standalone `npm run test:access` also passed **126/126** in this resumed run. Both TypeScript checks passed after the final fixture corrections.

Client units **233/233** and serialized server tests **311/311** passed on unchanged application source at `5388e7b`; later commits modified browser fixtures and planning evidence only. The fresh full browser run includes all restored Viewer, native read-only lifecycle, save coverage, account-transition, image retry and prior-phase behavior regressions. The synthetic hydration/cancellation fixture corrections passed another 56 focused/repeated cases before the full run.

Historical user acceptance and approved deferrals remain unchanged. This refresh supersedes the earlier stale/needs-human prerequisite halt after the user explicitly resumed execution. Current fingerprints include shared runtime and browser fixture dependencies; actual working-tree content is hashed, including pre-existing user changes to package metadata/documentation where already covered. Those unrelated changes were preserved and are not included in the correction commits. Phase 4 requirement acceptance remains a separate pending gate.

Earlier dated results below retain their original revision scope.


# Phase 1: regression refresh pending — 2026-09-27

**Current refresh disposition: STALE — pending complete regression evidence.** The frontmatter verification date, status, score and digest retain the earlier acceptance record. They do not certify the current candidate. The canonical status remains stale while covered inputs differ; no new passing verdict or fingerprint has been issued.

44 of 82 previously covered files changed since recorded baseline `026e060`, including canvas/runtime, board operations, image/export paths, shared controls and regression fixtures. These counts were collected before the current refresh corrections. All previously listed covered files exist. The four accepted Phase 1 UAT items remain accepted. Native file-manager and per-browser OS clipboard details retain their original reporting limits.

The current committed candidate is `e906986`; its complete regression gate is pending. Source review covered the cold Viewer title-projection correction and the corrections exposed during this refresh. `664122c` makes New available to eligible system members viewing a read-only source board; creation retains its active-scope guard and server identity/system-permission checks. `fca7d1e` lets the role-test setup explicitly accept the existing Account changed route after replacing synthetic identity cookies, while asserting the old editor is absent and retaining the independent owner request used for source-preservation checks.

## Chronological refresh evidence

Entries retain their original revision and observation time. The final prerequisite-refresh disposition below supersedes intermediate running or pending statements.

- Both TypeScript checks passed. The orchestrator reported 195/195 unit tests passed on the initial candidate.
- The first server attempt encountered sandbox loopback restrictions. A later parallel run reached 309 passes and one restore timeout at the default five-second limit; the isolated restore suite passed 11/11. The complete serialized server run passed 310/310 in 170.57 seconds. These are distinct attempts.
- The first complete browser attempt stopped with 56 passed, one failed, one interrupted and 1,862 unrun cases. It exposed the New-board visibility regression. The correction passed 12 focused permission cases across development Chromium and production Chromium, Firefox and WebKit, plus both static checks.
- The second complete browser attempt reached 66 passes before the role-fixture account-change setup failed. The explicit recovery-route correction passed eight focused Owner/Editor cases across those four projects.
- The third complete browser attempt selected 1,920 cases and ended with 211 passed, three failed, one interrupted and 1,705 unrun. Subsequent test corrections updated stale save-status labels, the storage-pause recovery flow and the explicit account-switch route while retaining behavioral assertions.
- The targeted legacy regression rerun passed 22/24 cases. The two WebKit failures were strict page-error failures in image import and sticky-shadow reload tests; content assertions passed. Repeated diagnostic execution reproduced late document pushes after beforeunload and before pagehide, with the request signal still active.
- Source tracing identified duplicate submission: recovery first acknowledged the captured native update, then the waiting native source submitted it again. The working-tree correction omits that second transport only when a fully integrated, confirmed Yjs snapshot covers the exact submitted operations and deletes, with current writable account/board/generation and unchanged recovery epoch. Unit coverage checks newer/independent operations, deletes, unresolved state, malformed input, normal submission fallback, and scope/epoch/abort rejection.
- The orchestrator reported **206/206 unit tests**, both TypeScript checks and **10/10 repeated WebKit reload cases** passed with this correction, committed as `c52bf29`. The fourth complete browser attempt on that candidate ended with **323 passed, eight failed, one interrupted and 1,588 unrun**. Confirmed fixture/selector corrections preserve sharing epochs, scope mind-map alerts, compare settled save-state geometry and remove a race with automatic retry from the library acknowledgment check.
- The 50-topic case reached its Saved checkpoint after completing its geometry assertions, then exposed a real replay backlog: approximately **4,144 journal rows / 256 KiB**, successful server responses, and repeated 30-second recovery timeouts. The correction committed as `635ce88` batches compatible document updates with bounded record/byte counts, atomically acknowledges exact captured IDs, merges checkpoint updates once per document, and coalesces status-preservation checks while retaining synchronous capture.
- The orchestrator reported **214/214 unit tests** and successful focused 50-topic Saved/reload/exact-geometry checks in **all four browser projects**, each requiring fewer than 100 pushes: development Chromium 38.3 seconds, production Chromium 33.0 seconds, Firefox approximately 78 seconds, and WebKit 58.1 seconds. Both TypeScript checks and **48/48 focused correction cases across all four browser projects** passed. The fifth complete matrix on `635ce88` ended with **381 passed, three failed, one interrupted and 1,535 unrun**.
- That attempt exposed two product gaps: the active Viewer branch hid the approved warning for retained pending changes, and generic navigation preservation could lose the explicit logout intent before the sign-out flow ran. The correction preserves ordinary read-only feedback, adds authorized account/board-scoped pending metadata with an explicit unavailable state, and delegates logout preservation to its owning flow while retaining leave confirmation and native warning behavior. Failed-replay assertions now use the current status label and a controlled acknowledgment barrier.
- The orchestrator reported **44/44 Viewer and leave-navigation cases**, **12/12 session-recovery correction cases**, **218/218 unit tests**, and both TypeScript checks passed. Five new Viewer metadata cases increased the complete matrix to **1,940 cases**. The complete run on committed candidate `a3a8020` ended with **1,921 passed, 19 failed and zero skipped**, taking approximately **1.6 hours**. This is completed failing evidence; the regression refresh remains **STALE** pending correction and successful complete validation. Focused passes and earlier interrupted attempts are not combined into a complete-matrix pass.
- The candidate now includes uncommitted fixture and test corrections: shared HTTP/WebSocket asset proxying for synthetic durability services; local-recovery geometry polling, scoped authorization checks and explicit keyboard focus; keyboard retry activation; and exact-byte retained-record checks with a separate restore-quarantine baseline. Their application does not establish passing runtime evidence. Firefox native lifecycle console errors and WebKit session-request access-control errors remain under diagnosis. The historical verification fields and canonical fingerprint remain unchanged.
- The interim candidate head is `bf02db0`, with fixture and test changes still uncommitted. The orchestrator reported successful `npm run typecheck` and `npm run typecheck:server`, **219/219 unit tests across 20 files**, and **4/4 focused Firefox/WebKit recovery-keyboard cases**. A disposed/stale coordinator authorization regression was observed failing before the guard and passing afterward. These results establish targeted correction evidence only.
- The **116-case cross-engine focused run** ended with **109 passed and seven failed**: four loading-focus fixture cases, one logout-confirmation branch, and two WebKit session-request errors after Saved. The focus correction retains a trusted click before explicitly focusing the target; the logout test accepts the existing leave confirmation before exercising preservation. The native document callback now recognizes exact previously acknowledged update coverage before starting recovery authorization, with active writable scope and unchanged epoch checks, while retaining fresh authorization for uncovered data.
- The subsequent **36-case targeted run passed all 36 cases**, covering the remaining failures across all four browser projects plus durable restart and the different-account recovery case omitted from the earlier selection. Source corrections are committed in `69058bc` and fixture corrections in `e906986`, following `bf02db0`. The complete browser attempt on `e906986` stopped after **437 passed, two failed, one interrupted and 1,500 not run**, taking approximately **16.7 minutes**. Both static checks, **219/219 unit tests**, and **310/310 serialized server tests** passed on that candidate.
- The two browser failures exposed title-revision freshness during native document commits and title-focus restoration after intervening editing. Subsequent uncommitted corrections address the keyboard event boundary, recovery completion status, scoped descriptor freshness, and proven own document revision transitions while preserving independent title conflicts. The orchestrator reported a subsequent **48/48 targeted pass** on the working fixes. Additional persistence-concurrency review and tests remain in progress. The required complete regression gate remains **pending**; no new complete-matrix pass or canonical fingerprint is recorded.

- Corrections were committed at `d0958e1` after both static checks, **233/233 client unit tests** and **311/311 serialized server tests** passed. Storage-concurrency tests cover delayed and failed persistence plus another tab replacing a pending intent. Crash-boundary assertions now check transaction revision receipts. The complete **1,948-case browser matrix** is running on that unchanged source; no complete passing verdict is recorded yet.

This section is a regression-refresh progress record. Historical audits, their revision-specific counts and accepted human dispositions remain below. Pending automated evidence does not reopen approved product scope or manufacture a new human acceptance requirement.

---

# Phase 1 verification refresh — 2026-09-12

**Disposition:** Passed for phase acceptance. All five requirements (CAN-01, CAN-02, IMG-01, IMG-02, IMG-03) and 15 approved decisions are covered. The 29 merged truths combine automated evidence and user acceptance.

This refresh checks the implementation through `0691b56`, including source-size restoration, visual crop handles, live brightness/contrast with reset, contextual arrangement actions, and sticky-note shadows. It combines the original independent audit below with current source inspection, the full regression run, and all four user-approved UAT checks. It is an orchestrator refresh; the independent audit remains dated below.

## Current HEAD confirmation — 2026-09-12

Rechecked at `026e060`: CAN-01, CAN-02, IMG-01, IMG-02, and IMG-03 remain complete (5/5). The implementation, tests, dependencies, and build configuration are unchanged from the tested revision `0691b56`; subsequent commits updated planning and captured a branding seed. The canonical covered-file fingerprint and `phase uat-passed 1 --require-verification` both pass. Phase 1 remains complete; Phase 2 proceeds to research and planning with user-authorized proposed interaction defaults.

## Current validation

- TypeScript static checking: passed.
- Unit tests: 51 passed.
- Full Playwright suite: 256 passed across development Chromium and production Chromium, Firefox, and WebKit; production build completed during this run.
- UAT: 4 passed, 0 pending, 0 issues. See [01-UAT.md](01-UAT.md) (recorded user acceptance).
- Source inspection confirmed asynchronous edit generation guards, preserved source pixels for crop expansion, keyboard and pointer crop controls, contextual arrangement controls, and five sticky shadow variables. Current browser coverage exercises those changes and reload persistence.
- Security review: existing 17/17 threat disposition is retained, with current regression coverage for input limits, stale edits, inert pasted markup, export failures, and selected-content isolation. See [01-SECURITY.md](01-SECURITY.md) (security audit and remediation disposition).
- History concern: the approved metadata remediation and personal-authorship clarification resolve the recorded concern; see [01-HISTORY-REMEDIATION.md](01-HISTORY-REMEDIATION.md) (reviewed remediation evidence). Publication was not performed.

## Evidence limits and retained follow-ups

The user approved image import and copy/paste as complete use cases. Individual native file-manager, picker-cancellation, and browser-specific OS clipboard steps were not separately reported. These approvals close feature UAT; they do not establish independently observed native integration on every browser. Automated engine coverage and simulated event routing remain distinguished from OS evidence.

The original non-blocking UI observations and inherited absence of an intentional RED commit remain historical findings. The latter is retained in the defect ledger as a process deviation. Future identity, durable service persistence, and collaboration requirements remain allocated to their approved phases.

## Historical independent audit — 2026-09-11

The following snapshot records the original audit before the follow-up fixes and UAT approvals. Its pending statements describe that earlier state; the current disposition above supersedes them.

# Phase 1: Editable Canvas and Image Portability Verification

**Goal:** As a canvas user, I want to compose editable content with reference images and export it, so that I can develop and share visual plans.

**Status:** human_needed. **Score:** 28/29 merged truths verified, with one OS-input truth present but behavior-unverified in its full scope. **Initial verification**, source HEAD `010a276`; no prior verification or accepted overrides existed. The canonical user-story validator returned true after the orchestrator copied the approved derived story into ROADMAP and preserved the original approved outcome. All five roadmap success criteria remain in scope.

## User Flow Coverage

| Step | Expected | Evidence | Status |
| --- | --- | --- | --- |
| Open and compose | Create native editable primitives and navigate the board | Actual pointer/keyboard drawing, Unicode editing, pan/zoom, native IDs and reload assertions in independently run editing/community cases | VERIFIED |
| Arrange | Move, resize, group, align, duplicate, layer and style | Native model geometry, group membership and style assertions after real controls; image edit regressions independently pass | VERIFIED |
| Add reference images | Pick a PNG/JPEG, arrange it, reopen its stored pixels | Picker test verifies blob SHA-256, ID, aspect ratio, movement, resize and reload; Chromium clipboard keyboard paste also passes | VERIFIED for tested input paths; OS scope warning below |
| Take content away | Download whole-board, selected-object or frame PNG | Actual dialog and completed downloads; decoded pixels, exact dimensions, selection exclusion and four-edge clipping | VERIFIED |
| Develop and share visual plans | Editable local work produces useful image files | Inspected the generated mixed-board PNG: readable text, shapes, arrow label, brush and imported color landmarks; real local persistence and export paths | VERIFIED within Phase 1 scope |

## Observable Truths

Roadmap wording is retained for rows 1–5. Overlapping plan truths are merged; remaining rows preserve their additional contracts. Test references below are source references to executable assertions, with independently observed results detailed afterward.

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| 1 | A user can pan and zoom an infinite canvas and create editable frames, sticky notes, formatted text, shapes, arrows, connectors, and freehand drawings. | VERIFIED | `tests/canvas-editing.spec.ts:22`, `:52`, `:96`; native tools, text changes, geometry and reload |
| 2 | A user can select, move, resize, group, align, duplicate, layer, and style objects to arrange a readable board. | VERIFIED | `tests/canvas-arrangement.spec.ts:64`, `:97`, `:164`; actual controls and native model assertions |
| 3 | A user can import local images, including an exported Miro board and a screen capture, and arrange them alongside editable canvas content. | VERIFIED | `tests/image-import.spec.ts:39`; synthetic PNG/JPEG represent supported raster references; source bytes and arranged geometry persist |
| 4 | A user can export board content to an image that visibly preserves its text, shapes, connectors, and uploaded images. | VERIFIED | `tests/image-export.spec.ts:203`, `:289`; decoded landmarks, source-scale controls and offscreen content; generated PNG visually inspected |
| 5 | A user can select a group of shapes and export an image containing only those selected shapes; unselected board content is excluded. | VERIFIED | `tests/image-export.spec.ts:57`; overlapping excluded green pixels must equal zero |
| 6 | A locally edited sticky retains its content after IndexedDB reload. | VERIFIED | `tests/community.spec.ts:37`; actual UI write, saved acknowledgement, same ID/text after reload |
| 7 | Empty boards remain usable and one creation makes exactly one editable object. | VERIFIED | Initial empty assertion and single native note assertion in community tracer |
| 8 | Reopening the editor preserves IDs/content without duplicate objects or handlers. | VERIFIED | `tests/community.spec.ts:54`; repeated reopen followed by single-insert behavior |
| 9 | Rapid board switching does not apply late mount/operations to the new board. | VERIFIED | `tests/community.spec.ts:72`, import cancellation and replacement-after-storage cases |
| 10 | Drawing tools occupy the left toolbar and selection exposes contextual controls. | VERIFIED | `tests/canvas-editing.spec.ts:82` checks two viewport sizes; native drawing test checks selected shape controls |
| 11 | Formatted Unicode, combining marks and emoji survive editing and reload. | VERIFIED | `tests/canvas-editing.spec.ts:52`; exact strings and bold delta retained |
| 12 | Empty/single selections disable inapplicable group/align actions without mutation. | VERIFIED | `tests/canvas-arrangement.spec.ts:123`; absent/disabled controls, protected geometry and IDs |
| 13 | Touching or coincident objects remain distinct with stable native order. | VERIFIED | `tests/canvas-arrangement.spec.ts:97`; touching objects align without merging; `selectionIds` named unit verifies order independent of selection permutation |
| 14 | Picker, drop and clipboard paste each insert supported local images exactly once. | UNCERTAIN — PRESENT_BEHAVIOR_UNVERIFIED (WARNING) | HTML picker and Chromium Clipboard API/keyboard pass. Constructed drag/clipboard events prove routing only; native file-manager drag and Firefox/WebKit OS clipboard remain unexercised |
| 15 | Imported ratio is preserved; drop uses cursor model coordinates and paste/picker use center. | VERIFIED for browser-delivered inputs | `tests/image-import.spec.ts:39`, `:121`, `:135`; model-space placement after pan/zoom and portrait/landscape ratios |
| 16 | Imported blobs/dimensions survive reload and support select/move/resize. | VERIFIED | Picker trace compares actual source hash, native ID and arranged bounds across reload |
| 17 | Corrupt, unsupported, oversized and storage-failed imports leave no partial objects and allow retry. | VERIFIED | `tests/image-import.spec.ts:28`, `:152`, `:169`; failure injection restored before successful real retry |
| 18 | At 1×/2×/4× PNG dimensions equal preview independently of viewport zoom and DPR. | VERIFIED | `tests/image-export.spec.ts:258`, `:289`; decoded IHDR/preview parity, DPR 2 and offscreen zoom changes; additional DPR 1 coverage is declared in the existing suite |
| 19 | Higher scales rerender primitive and DOM detail. | VERIFIED | `tests/image-export.spec.ts:203`; rejects nearest/bilinear enlarged 1× controls, verifies colored landmarks |
| 20 | White blank pixels are opaque white; transparent output preserves alpha. | VERIFIED | Whole-board corner assertions and empty-frame exact RGBA test |
| 21 | Empty board export is disabled; valid single objects work; invalid geometry is rejected before allocation. | VERIFIED | Explicit-limit browser test plus five independently passing unsafe-geometry unit cases; pure preflight precedes canvas allocation |
| 22 | PNG preserves supported text, signature/dimensions and actionable missing-asset/encoding retry. | VERIFIED | Mixed-board text and source-scale evidence, encoder-null and missing-blob failure/retry cases produce newly decoded downloads |
| 23 | Excessive dimensions offer a lower scale without silent changes/truncation. | VERIFIED | `tests/image-export.spec.ts:342`, `:188`; requested 4× remains selected until explicit 2× click; named unit verifies unchanged requested scale |
| 24 | Board, selection and one-frame scopes expose valid choices and explain unavailable scopes. | VERIFIED | `tests/image-export.spec.ts:166`; actual dialog disabled states and empty valid frame output |
| 25 | Selected groups recursively include each child once and exclude overlapping unselected content. | VERIFIED | Named identity unit and selection PNG pixel/membership oracle |
| 26 | Selection uses tight bounds with optional padding and includes explicit/grouped connectors. | VERIFIED | Selection scale/padding matrix and connector export tests |
| 27 | Endpoint-only selection excludes connectors; selection permutation preserves native order/identity. | VERIFIED | `tests/image-export.spec.ts:82`; both endpoint permutations and grouped connector; exact identity unit |
| 28 | Frame export uses its exact rectangle and clips crossing primitives, groups, text and images. | VERIFIED | `tests/image-export.spec.ts:123`; every edge sampled, actual picker image pixels retained at all scales |
| 29 | Edge-only contact contributes no output; positive intersections clip; empty frames export background. | VERIFIED | Named four-edge intersection unit plus frame membership and exact empty-frame RGBA browser tests |

## Artifacts and Wiring

All 13 PLAN artifact entries passed the canonical existence/substance query (10 unique files). Manual source tracing below supplies the wiring evidence. The generic key-link query returned “Target not referenced in source” for all 11 links because its path matching did not follow extensionless imports and indirect runtime/native calls. Actual imports and consumers resolve those results; they are not accepted as proof of a broken link.

| Artifact / connection | Substantive implementation and consumer | Status |
| --- | --- | --- |
| `src/App.tsx` → `BlockSuiteCanvas.tsx` | Imported component renders in the editor shell | WIRED |
| `BlockSuiteCanvas.tsx` → `workspace.ts` | `mountEdgelessEditor` → `getCanvasRuntime` → `createPersistedWorkspace`; real IndexedDB doc/blob sources, started before synchronized read | WIRED |
| `workspace.ts`, community test, README | Store lifecycle implementation; executable write/reload assertions; documented commands match package scripts | VERIFIED |
| `BlockSuiteCanvas.tsx` → `arrangement.ts` | Installs/disposes keyboard handlers; inspector invokes native group, align, duplicate and reorder adapters | WIRED |
| `SelectionInspector.tsx` → native runtime | Receives mounted `host` from canvas, reads selected native models and mutates that store | WIRED |
| `image-input.ts` and input tests | Header/decode limits, guarded final `addBlocks`, per-file errors and current-board assertions; invoked by picker and capture listeners | VERIFIED |
| `image-input.ts` → workspace blobs | Native `addImages` uses the mounted store's `blobSync`; workspace installs IndexedDB blob source | WIRED |
| `ExportDialog.tsx` → export plan | `boardExportPlan` computes immutable membership, bounds and scale; same plan sent with download | WIRED |
| `export-board.ts` → `presentation-export.ts` | Awaits native/DOM composition, encodes PNG, creates download and releases canvas | WIRED |
| `presentation-export.ts` → installed renderer | Guarded `_renderByBound` and `_html2canvas` at pinned BlockSuite 0.22.4; source confirms supplied matrix/options and native context restoration | WIRED |
| `presentation-export.ts` → scope plan | Every layer filters included IDs and uses authoritative clip; revision checks reject stale snapshots | WIRED |
| Editing, arrangement and export test artifacts | Discovered by Playwright; all import automatic console/page-error fixture | VERIFIED |

### Data-flow trace

| Rendered value | Actual source and flow | Status |
| --- | --- | --- |
| Canvas content and selection inspector | Native document models → Gfx/native views → rendered canvas/DOM and contextual controls; IndexedDB restores models | FLOWING |
| Imported image | Local file bytes → validated raster → native blob storage/source ID → native image model/view; hash retained across reload | FLOWING |
| Export dimensions and pixels | Native layer/selection IDs → frozen ExportPlan → primitive raster / real stored image decode / DOM raster → PNG download | FLOWING |
| Frame/selection membership | Selected native models → recursive identity set or positive frame intersection → per-layer filtering and output clip | FLOWING |

## Independent Behavioral Checks

The verifier ran **35 named browser cases** in three bounded batches against the already-running production preview using Chromium, plus **9 unit cases** selected by five names. Every browser case completed in under 3 seconds. No full browser/workspace suite, server startup, installation or production build was performed by this verifier. Browser contexts used only synthetic local state.

The temporary Playwright configuration preserved repository tests, viewport and automatic error fixture; it disabled server startup and pointed one Chromium project at the existing production preview. Portable equivalent: run the listed named tests with `npm exec playwright test -- --project=prod --grep '<exact test name>'` against an available matching preview. This report's independent scope is Chromium production; earlier four-project results are executor-reported context, not independently rerun cross-browser proof.

| Batch / command | Observed result | Coverage |
| --- | --- | --- |
| Named community, drawing, group, import, frame/selection, encoder-null and replacement-race checks | 10 passed, 12.1 s | Main flow, lifecycle, persistence, scope and asynchronous recovery |
| Named Unicode, viewport, arrangement, scope/background/scale, clipboard and image-edit checks | 19 passed, 19.9 s | Text, geometry, input delivery, source resolution, mutation regressions |
| Named left-palette, dimensions, frame-limits, allocation-probe, corrupt-input and SVG checks | 6 passed, 4.6 s | D-01, preview parity, bounded allocation and active-format rejection |
| `npm test -- src/canvas/export-plan.test.ts -t 'keeps exact recursive identity and native order'` | 1 passed | Recursive deduplication and stable order |
| `npm test -- src/canvas/image-input.test.ts -t 'releases the object URL and decoded source on abort'` | 1 passed | Abort cleanup |
| `npm test -- src/canvas/export-plan.test.ts -t 'offers the highest valid lower scale'` | 1 passed | No implicit scale change |
| `npm test -- src/canvas/export-plan.test.ts -t 'requires positive intersection at every edge'` | 1 passed | Strict frame intersection |
| `npm test -- src/canvas/export-plan.test.ts -t 'rejects unsafe world geometry'` | 5 passed | NaN, infinity, negative, zero and overflow bounds |
| `npm run typecheck`; `git diff --check` | Passed | Static consistency and whitespace |

Initial sandboxed Chromium launch failed before executing any test because the OS denied its process registration. The same selected checks then passed with approved local browser execution. This infrastructure failure is separate from product assertion results. Selected unit runs report other cases as filtered/skipped; no disabled requirement tests were found in source.

### Probe execution

No shell `probe-*.sh` is declared or present for this phase. The declared browser allocation probe was independently executed: `tests/image-export.spec.ts:364` (“limits bounded allocation probes encode the conservative two-layer budget”) passed in 615 ms. It allocates and fills two layers at 1024², 2048², 4096² and 8192×2048, composes, encodes, decodes and releases them. This establishes the conservative tested budget, not a universal browser maximum.

### Test quality audit

| Tests | Requirements | Assertion quality / limitation | Verdict |
| --- | --- | --- | --- |
| Community/editing/arrangement | CAN-01, CAN-02 | Real pointer/keyboard actions; native IDs, geometry, text, styles and reload; no disabled cases | Behavioral evidence |
| Image import | IMG-01, CAN-02 | Actual file-input delivery and blob SHA-256; real Chromium clipboard keyboard paste; constructed drop and other-engine clipboard clearly scoped | Behavioral evidence; native OS warning |
| Image export | IMG-02, IMG-03 | Actual downloads, PNG signature/decode, dimensions, color landmarks, exclusion, alpha, source-scale negative controls; fixtures intentionally seed geometry | Behavioral/value evidence |
| Image visual edits | CAN-02, IMG-01 | Actual movement, crop, adjustment, reset, duplication and replacement; rotation fixtures set known geometry; faults injected before restored retry | Behavioral evidence |
| Pure plan/input tests | IMG-01–03 | Independent expected geometry, membership, limits and cleanup assertions | Value/invariant evidence |

No circular expected-output generator or disabled-only requirement was found. Export test writes retain actual diagnostic PNG/JSON outputs, not expected snapshots. Comparing high-scale output to intentionally enlarged 1× controls is a metamorphic resolution oracle. Export fixture seeding proves rendering/scoping, while separate real-input cases prove creation. It does not establish native OS drag. No specific incidental precondition qualified for a coincidental-reliance flag.

## Requirements and Decisions

| Requirement | Source plans | Outcome |
| --- | --- | --- |
| CAN-01 | 01, 02 | SATISFIED for required native primitives, editing, pan/zoom |
| CAN-02 | 02, 03 | SATISFIED for arrangement; independent image-edit regression checks also pass |
| IMG-01 | 03 | SATISFIED for local PNG/JPEG import, arrangement and persistence; broader native OS input decision has the warning above |
| IMG-02 | 04, 05 | SATISFIED for decoded whole-board/frame PNG fidelity, scale, background and recovery |
| IMG-03 | 05 | SATISFIED for identity-based selection-only PNG with excluded pixels absent |

All five requirement IDs mapped to Phase 1 appear in plans. No orphaned Phase 1 requirements were found. PNG/JPEG are the approved tested minimum; the generic unclassified-format probe identifies no concrete unsupported required fixture and does not justify inventing a new format requirement.

### Decision Coverage

Canonical `check.decision-coverage-verify` result: **15/15 honored**, no unmatched decisions. Manual tracing: D-01–03 left toolbar/context/native actions; D-04 three input adapters (OS evidence partial); D-05–06 ratio and placement; D-07–10 explicit scale/background/dimensions/limits; D-11 scopes; D-12 recursive IDs; D-13 padding/tight bounds; D-14 explicit/grouped connectors; D-15 exact frame clipping. “Honored” means implemented coverage, not an automatic pass for OS integration.

## Anti-patterns and Remaining Gates

No unreferenced `TBD`, `FIXME` or `XXX` markers, empty user-visible implementations, disconnected dynamic data or disabled requirement tests were found in phase source/tests. `text.ts`'s `PLACEHOLDER = 'Text'` initializes editable native text and is subsequently replaced by user input; it is not a missing feature. Empty optional sharing targets implement the publication boundary. Private BlockSuite renderer seams are version-coupled; the inspected pinned implementation and passing fidelity test support current behavior.

Two PLAN prohibitions remain **unverified-prohibition — human review recommended** at the metadata/judgment boundary. The no-silent-scale/no-omission constraint has direct passing automated evidence: unsupported 4× stays selected until explicit consent, missing assets/encoding failure produce zero downloads, and restored retry produces decoded pixels. This flag requests disposition of unresolved metadata, not repeat manual validation of that behavior.

The public-history prohibition remains an independent **publication blocker**. The orchestrator reported non-generic authorship in local outgoing history with remediation awaiting authorization. This report includes no private identities or history payloads, does not claim remediation, and grants no publication authority. The existing WINDOWS entry for inherited working code lacking an intentional RED commit is a process deviation; passing behavior does not rewrite that history. The OS-input entry remains open. Source fixes CR-01/02/03 and replacement race/bounds have substantive implementation and independently passing representative regressions; separate code/security reviews retain their own verdicts.

## Human Verification Required

1. **Native file input:** On synthetic content, drag a PNG from the OS file manager after pan/zoom; cancel the native picker, then choose a valid file. Expect one correctly placed proportional image for each completed import, no navigation or cancellation mutation, and successful retry.
2. **Firefox/WebKit clipboard:** Copy a synthetic bitmap through the OS clipboard and paste into the canvas. Expect one centered editable proportional image. Chromium Clipboard API plus native keyboard paste already passed independently.
3. **Publication/judgment disposition:** Resolve authorized history review/remediation and record the two prohibition dispositions. Preserve the existing automated export evidence; no redundant export UAT is requested.

These items preserve `human_needed` even though the five roadmap capabilities are demonstrated. No failed functional truth or missing implementation was observed. None of the remaining OS/publication concerns is explicitly deferred to a later roadmap phase; no deferred gap was used to manufacture a pass. Later identity, durable shared persistence and collaboration phases retain their approved scope.

Fingerprint was produced by `verification.fingerprint` over every phase PLAN/SUMMARY, mapped requirements, phase implementation files and the listed verification context. No source, stage, commit or phase-state update was performed by this verifier.

Administrative closure: fingerprint refreshed after validation evidence and roadmap status were updated. Implementation remains at the independently verified source revision; pending native OS and publication gates are unchanged.

## Revision d0958e1 broad-run outcome

The complete-matrix attempt stopped after **1,810 passed, two failed and 136 not run** (approximately 1.5 hours). Firefox quota recovery completed its behavioral assertions but logged a deferred native measurement attempting a write after the store became read-only. WebKit stalled during `/auth/start` navigation in the final save-details case and reported an internal WebLoaderStrategy error; those suites bypassed the existing per-context WebKit lifecycle fixture. Both findings are being corrected and revalidated. This is incomplete failing evidence, and canonical verification remains stale.

### Lifecycle correction follow-up

`5781eaf` fences deferred native text measurements after read-only or detached transitions; deterministic red evidence reproduced the exact readonly exception and detached write. All **16 lifecycle/quota cases pass across four browser projects**, with writable measurement still verified. `5388e7b` shares existing WebKit process isolation with all recovery suites. A separate **65-consecutive-context authentication check passed** (39.4-second test body). Both static checks and 233 unit tests passed before these commits. The complete expanded browser gate is running on the unchanged implementation at `5388e7b`; prior failing runs remain historical and are not combined into a pass.

## Final prerequisite-refresh disposition — 2026-09-28

The complete browser run on `5388e7b` finished with **1,958 passed, two failed and zero skipped** across 1,960 selected cases. Both failures were synthetic account-transition fixture races in Firefox. Corrections in `348de18` pass **20 focused cases across four projects** plus **10 repeated Firefox cases**, with both TypeScript checks passing. Client units (233/233) and serialized server tests (311/311) passed on the unchanged application source. The restored Viewer regression passed in all three production engines.

The autonomous retry ceiling is reached: **needs_human**. A passing full gate on the corrected test revision remains outstanding, so the historical acceptance and old covered digest are retained and canonical freshness remains stale. See [04-PREREQUISITE-REFRESH.md](../04-durable-boards-and-recovery/04-PREREQUISITE-REFRESH.md) (complete counts, corrections, failed attempts and resume boundary). Approved UAT dispositions and deferrals are unchanged.


## Independent shared-action delta verification — 2026-10-07

**Current disposition: passed.** This bounded refresh at `bdd840c` supersedes the historical stale statements above. It retains the earlier same-day 32/32 truths, 50 browser cases and Phase 1 user acceptance with their original execution revisions. No new runtime execution is claimed here.

The source diff from the preceding Phase 2 closure `c5856d2` contains exactly `src/boards/operations.ts` (action response validation), `src/boards/BoardActionDialog.tsx` (pending-action dismissal), and `tests/board-actions.spec.ts` (behavioral regression assertions). Native canvas, image, export and mind-map implementation/tests are unchanged. Earlier evidence therefore remains applicable to their unchanged truths.

| Affected prior evidence | Independent source and assertion assessment | Verdict |
|---|---|---|
| Native canvas/image preservation through shared board actions | The copy still reads captured document bytes, validates mind-map topology, regenerates identities, transfers SHA-256-checked blobs, validates the copied store and publishes through the real import endpoint. The native map/image duplicate case asserts exact source snapshots and database state, independent document/surface identities, equivalent hierarchy/style/collapse/connector references, and copied blob hash after reopening. Its passing named result was independently read in the current 59-case execution log. | VERIFIED |
| Reconciliation preserves one action and destination | `readResult/readReceipt` classify unreadable or malformed successful bodies as uncertain and retain the action's operation ID and duplicate payload. The six failure scenarios let the real service commit before breaking body consumption, then assert one request/operation and exact final database rows. The seventh scenario verifies a definitively rejected rename permits a corrected new intent. | VERIFIED through reused Phase 3 behavioral evidence |
| Dialog lifetime keeps reconciliation reachable | Library mounts the dialog; completion refreshes authoritative rows. Keep and Escape share the busy/uncertain guard plus synchronous submission ref. The extended regression physically clicks Keep and presses Escape across repeated receipt failures before successful reconciliation, with one destination. | VERIFIED through reused Phase 3 behavioral evidence |

Execution provenance: [03-PREREQUISITE-REFRESH.md](../03-okta-and-board-access/03-PREREQUISITE-REFRESH.md) (59-case integration slice, 21-case cross-engine repair matrix, independent UI reproduction and precise revisions) and [03-VERIFICATION.md](../03-okta-and-board-access/03-VERIFICATION.md) (independent source, test-quality and runtime-evidence assessment). This verifier read the raw 59-case log, including the named native map/image duplicate and pending-edit duplicate passes. The ignored `.gsd/phase3-refresh-runtime-results/.last-run.json` and `.gsd/phase3-dismissal-refresh-results/.last-run.json` both report passed with no failed tests; those markers alone establish no test count. The 21-case count remains explicitly attributed to the repair executor and Phase 3 independent verifier. No services were started and no broad tests were repeated.

The three changed files contain no unresolved debt markers or skipped/todo tests. No failed prior truth, new advisory or additional human item was identified. All earlier UAT approvals, prohibition dispositions and deferrals remain intact; MIND-05 and live structural admission remain Phase 5 scope. Coverage retains every earlier file and adds the action dialog and its behavioral test; the canonical digest is generated by `verification.fingerprint`.


## Production configuration delta verification — 2026-10-07

Independent review of c0da28a confirms the two-file production-path correction in server/app.ts and server/preflight.test.ts preserves this phase's accepted capability. Canvas/export and mind-map implementations are unchanged; valid absolute-path identity/session/authorization paths are unchanged. Production now rejects volatile, relative or whitespace-padded database paths before storage opens. Non-production fixtures and explicit injected test databases remain supported.

The correction has six observed fail-first assertions and 97 passing preflight/OIDC/scheduler tests; both static checks pass. Separate current-source Phase 4 durability/backup/restore/write-admission/recovery tests pass 176 cases and save/recovery client tests pass 135. The independent prior-phase impact assessment is in 04-REVIEW.md (resolved CR-01 and bounded source-delta review). Earlier same-day phase runtime evidence remains applicable to unchanged implementation; no complete-suite rerun or new provider acceptance is claimed. Existing coverage is retained and extended by these two files.
