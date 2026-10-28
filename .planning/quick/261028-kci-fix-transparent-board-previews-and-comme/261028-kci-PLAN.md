---
phase: quick-261028-kci
plan: "01"
type: execute
wave: 1
depends_on: []
files_modified:
  - src/canvas/BlockSuiteCanvas.tsx
  - tests/board-preview.spec.ts
  - src/canvas/comments/CommentsPanel.tsx
  - src/canvas/comments/controller.ts
  - src/canvas/comments/controller.test.ts
  - tests/comments-toolbar.spec.ts
autonomous: true
requirements: [CAN-01, BOARD-02, COMMENT-01]
estimate:
  tokens: 24000
  raw_tokens: 24000
  tasks: 2
  confidence: low
must_haves:
  truths:
    - Library previews retain transparent empty space around freehand strokes and transparent objects, with the card background visible through it.
    - Existing writable boards can refresh their stored preview when reopened without editing their canvas content.
    - Native Add comment for one selected brush on an ordinary development board opens the correct conversation and remains open after history loading, draft restoration, and normal rerenders.
    - Opening and reading comments preserve document content and never activate collaboration, reserve a write, or submit a comment.
    - Current authority loss and navigation still clear protected UI; delayed work cannot restore a stale board or account conversation.
  artifacts:
    - path: tests/board-preview.spec.ts
      provides: Synthetic capture-to-library alpha and existing-preview refresh regression.
    - path: tests/comments-toolbar.spec.ts
      provides: Native toolbar regression that asserts sustained drawer visibility after asynchronous work.
    - path: src/canvas/BlockSuiteCanvas.tsx
      provides: Authorized preview scheduling and selected-entity panel wiring.
    - path: src/canvas/comments/CommentsPanel.tsx
      provides: Correct drawer and controller lifetime under current authority.
  key_links:
    - from: src/canvas/BlockSuiteCanvas.tsx
      to: src/canvas/presentation-export.ts
      via: AccountImagesAndPreview invokes renderBoardPresentation with explicit thumbnail transparency.
    - from: src/canvas/BlockSuiteCanvas.tsx
      to: src/boards/BoardLibrary.tsx
      via: Authorized thumbnail PUT followed by account-scoped preview GET and object URL display.
    - from: src/canvas/object-actions-toolbar.ts
      to: src/canvas/comments/CommentsPanel.tsx
      via: Current host registration and serial-numbered selected-entity openRequest.
    - from: src/canvas/comments/CommentsPanel.tsx
      to: src/canvas/comments/controller.ts
      via: Controller identity, selectEntity history completion, and protected-state subscription.
---

<objective>
Repair the two reported regressions: opaque rectangles behind transparent board-preview content and a selected brush's Comments drawer disappearing immediately after the native Add comment action. Preserve the selected-object contract per D-01/D-02/D-03, draft preservation per D-11/D-12, and the approved explicit-Send activation addendum.

Purpose: Library cards faithfully represent canvas transparency, and authorized participants can keep the selected object's conversation open long enough to read and compose.
Output: Cause-supported focused repairs, synthetic regressions, static checks, and observed development-UI verification.
</objective>

<context>
@AGENTS.md
@.planning/PROJECT.md
@.planning/REQUIREMENTS.md
@.planning/ROADMAP.md
@.planning/STATE.md
@.planning/phases/07-entity-comments/07-CONTEXT.md
@.planning/phases/07-entity-comments/07-RESEARCH.md
@.planning/quick/261028-iun-fix-unresponsive-native-add-comment-acti/261028-iun-SUMMARY.md
@src/canvas/BlockSuiteCanvas.tsx
@src/canvas/presentation-export.ts
@src/canvas/preview-scheduler.ts
@src/boards/BoardLibrary.tsx
@src/canvas/comments/CommentsPanel.tsx
@src/canvas/comments/controller.ts
@tests/comments-toolbar.spec.ts
</context>

<implementation_constraints>
Execute sequentially in the current checkout. Capture the preexisting working-tree diff before editing; several target and neighboring files already contain unrelated changes. Change only causally necessary hunks. The parent owns staging, commit, and quick-task state updates; preserve unrelated work and the dirty roadmap.

Discovery level 0: existing renderer, account-scoped thumbnail transport, controller, and browser fixtures provide the implementation seams; no package changes. If resolving library-specific behavior becomes necessary, query current documentation through Context7. Commit 55110f3 already moved controller ownership into its effect; retain that correction and diagnose this new observed failure independently.

Keep tracked evidence synthetic and organization-neutral. Inspect the reported development interaction without changing the user's board content; perform mutations and draft tests only on disposable synthetic boards. Retain real identifiers, screenshots, response contents, and operator settings outside repository artifacts. Phase 7's WebKit comment-composer Undo and human acceptance remain separately pending; canvas Undo buttons/shortcuts have their existing user acceptance.
</implementation_constraints>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: Preserve alpha from board capture through the rendered library card</name>
  <files>src/canvas/BlockSuiteCanvas.tsx, tests/board-preview.spec.ts</files>
  <read_first>Trace AccountImagesAndPreview.publish and scheduler setup, renderBoardPresentation's background option, DEFAULT_EXPORT_OPTIONS, BoardPreview's protected fetch, and .board-card__preview styling in src/index.css. Reuse tests/comments-toolbar.spec.ts authentication/durability setup and tests/image-export.spec.ts PNG pixel inspection. The current capture omits transparent and the renderer defaults to a white fill; confirm that observation against actual generated bytes before changing code.</read_first>
  <behavior>
    - A synthetic board containing a freehand stroke, an unfilled shape, and an intentionally filled shape publishes a thumbnail whose empty pixels are transparent while visible strokes and intentional fills remain intact.
    - The actual library card shows its background through empty thumbnail pixels, with correct aspect ratio and no opaque backing rectangle.
    - Reopening an existing writable board with an older opaque thumbnail refreshes it once after readiness; canvas content stays identical and preview writes do not loop.
    - Read-only and retired scopes cannot publish previews; failures leave document save acknowledgement unchanged.
  </behavior>
  <action>Create tests/board-preview.spec.ts with @quick-transparent-preview cases using a disposable authenticated service and native synthetic objects. Drive the real capture, thumbnail persistence, return-to-library navigation, and rendered card. Decode the fetched PNG in-browser and sample deliberately empty interior pixels, stroke pixels, transparent object interiors, and intentional filled regions; combine pixel assertions with card visibility and geometry. Preserve a failing original result. If confirmed, request transparent rendering specifically at the preview call site so the existing PNG export background controls retain their behavior. Keep resize/encoding alpha intact and preserve scheduler coalescing, size limits, current-generation checks, aborts, and current writing authority before publication. Arrange one initial preview refresh for a reopened nonempty writable board after the existing synchronization/render readiness boundary, using the same cancellable scheduler; verify it also replaces older opaque thumbnails without modifying the document or requiring an artificial edit. Exercise several rapid content updates and settle the final preview to the current revision. If pixel evidence instead identifies a deeper raster or CSS defect, report the responsible seam and amend this bounded file list before changing it. Review a synthetic card in the actual development library. Record only synthetic diagnostics.</action>
  <verify>
    <automated>npm run test -- src/canvas/preview-scheduler.test.ts src/canvas/export-plan.test.ts src/canvas/export-board.test.ts</automated>
    <automated>npm run test:browser -- tests/board-preview.spec.ts --project=dev --workers=1 --grep @quick-transparent-preview --timeout=60000</automated>
    <human-check>Inspect the synthetic freehand and transparent-object preview in the running development library, including an existing board refreshed by reopening.</human-check>
  </verify>
  <done>The original alpha regression fails before the repair and passes afterwards through persisted PNG bytes and the actual library card. Old previews refresh on authorized reopening, intentional fills remain visible, and save state/content and access fencing remain intact.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: Keep the selected brush conversation open through history and rerenders</name>
  <files>src/canvas/comments/CommentsPanel.tsx, src/canvas/comments/controller.ts, src/canvas/comments/controller.test.ts, src/canvas/BlockSuiteCanvas.tsx, tests/comments-toolbar.spec.ts</files>
  <read_first>Trace CommentsPanel's effect-owned controller and active host/runtime gate; CommentsPanelView's dialog layout effect, selection subscription cleanup, authority effect, focus effect and hidden-state return; CommentController.selectEntity/loadHistory/current/hide/clearProtected; and BlockSuiteCanvas's openRequest and commentsOpen wiring. The existing @quick-native-comment cases assert visibility before waiting for successful history but do not reassert sustained visibility afterwards.</read_first>
  <behavior>
    - One real native toolbar click on a selected brush at 49 percent zoom opens the exact entity/document conversation on an ordinary development board; the drawer stays visible after history and local restoration settle.
    - Delayed history, ordinary parent updates, preview/save activity, and synthetic draft editing preserve the open drawer and draft without transient disappearance or focus theft.
    - Closing explicitly stays closed after late work; reopening and reload/reselection work. Live-board parity and representative shape entry remain covered.
    - Navigation, access loss, stale selection, and account/runtime replacement clear protected content and fence late replies. Opening never posts activation/reservation/comment operations.
  </behavior>
  <action>Observe the reported ordinary development board through native selection and Add comment, recording sanitized lifecycle timing without changing its content. Distinguish DOM removal from a closed dialog, controller.hidden, host/runtime replacement, selection updates, and a history response that legitimately denies access. Add @quick-comment-lifetime regressions to tests/comments-toolbar.spec.ts using the actual toolbar, ordinary and live synthetic boards, and a controllable history-response barrier. Assert visibility both while waiting and after releasing history, after local draft restoration, after a normal parent/UI update, and after a real user types a synthetic draft. Use observable completion barriers and consecutive animation-frame observations around settlement to catch a brief close/reopen; a single early visibility assertion is insufficient. Preserve the failing cause before edits. Repair only the evidenced lifetime, dependency, or response-state defect in the listed surfaces, retaining the effect-owned controller correction. Add focused controller tests only if its state machine changes. Per D-01/D-02/D-03 and D-11/D-12, retain exact anchor identity, explicit dismissal, draft preservation, and focus after loaded/restored state. Preserve the activation addendum, fresh authority checks, navigation cleanup, stale-response fencing, and denial behavior; authorization failures must never be converted to readable history. Repeat close/reopen, reload/reselect, stale-action rejection, and access-loss cases. Revisit the actual running development UI and observe the drawer through completed history and a settled idle interval; label isolated fixture evidence separately. Finish both typechecks and the bounded browser gates below. Remove temporary instrumentation and hand the parent only this task's delta relative to baseline.</action>
  <verify>
    <automated>npm run test -- src/canvas/comments/controller.test.ts src/canvas/comments/anchors.test.ts</automated>
    <automated>npm run test:browser -- tests/comments-toolbar.spec.ts --project=dev --workers=1 --grep '@quick-comment-lifetime|@quick-native-comment' --timeout=60000</automated>
    <automated>npm run test:browser -- tests/board-preview.spec.ts tests/comments-toolbar.spec.ts --project=prod --project=prod-firefox --project=prod-webkit --workers=1 --grep '@quick-transparent-preview|@quick-comment-lifetime|@quick-native-comment' --timeout=60000</automated>
    <automated>npm run test:browser -- tests/board-library.spec.ts --project=prod --workers=1 --grep 'preview lifecycle'</automated>
    <automated>npm run typecheck</automated>
    <automated>npm run typecheck:server</automated>
    <human-check>Use the actual development application's native Add comment action on an ordinary selected brush. Observe the exact conversation remaining visible after history settles, then close and reopen. Keep real-board evidence outside tracked artifacts.</human-check>
  </verify>
  <done>The disappearing-drawer reproduction is explained and repaired; tests assert sustained visibility after asynchronous completion rather than only initial opening. Existing protected behavior and explicit Send remain intact. Both typechecks and focused gates have explicit results, actual development behavior is observed or its exact limitation reported, and unrelated working-tree changes remain preserved.</done>
</task>

</tasks>

<threat_model>
## Trust Boundaries

| Boundary | Description |
| --- | --- |
| Canvas renderer to thumbnail API and library | Board pixels remain bound to current authorized board/account/generation. |
| Asynchronous history to visible drawer | Late or denied responses cannot expose stale protected conversation state. |

## STRIDE Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation Plan |
| --- | --- | --- | --- | --- | --- |
| T-Q261028KCI-01 | Information disclosure | Preview publication and fetch | high | mitigate | Preserve current-scope checks before encoding/publication, cancellation, protected account fetches, and existing preview denial regressions. |
| T-Q261028KCI-02 | Information disclosure | Drawer lifetime repair | high | mitigate | Keep deny/hidden behavior and generation fencing; assert removal on access loss and immunity to delayed responses after navigation. |
| T-Q261028KCI-03 | Elevation of privilege | Comment open and restore | high | mitigate | Assert zero activation/reservation/submission POSTs until authorized explicit Send. |
| T-Q261028KCI-SC | Tampering | Package dependencies | high | mitigate | Use installed dependencies; any new installation requires a legitimacy audit before execution. |
</threat_model>

<verification>
Run from repository root. Each new regression is written before its repair and has a retained failing observation. Browser commands use existing dev/prod/prod-firefox/prod-webkit projects and serialized fixture servers; timeout is per case. Report each engine and any failures separately. Existing image-export background behavior remains protected by the renderer's unchanged default and focused export tests. Preview and comment tests inspect actual rendered UI plus the corresponding authorized data flow. Inspect the final scoped diff for whitespace, accidental debug output, private material, and unrelated baseline hunks. The parent owns commit preparation.
</verification>

<source_audit>
| Source | Item | Coverage | Status |
| --- | --- | --- | --- |
| GOAL | User-reported transparent previews and disappearing selected-brush drawer | Tasks 1 and 2 | COVERED |
| GOAL | Phase 7 entity-attached discussion, bounded native-entry repair | Task 2; whole-phase acceptance retains its existing gates | COVERED |
| REQ | CAN-01 native freehand fidelity; BOARD-02 usable library cards | Task 1 | COVERED |
| REQ | COMMENT-01 authorized selected-entity conversation | Task 2 | COVERED |
| RESEARCH | Native identity, browser-owned focus/selection, protected async reads, account-local drafts | Task 2 | COVERED |
| CONTEXT | D-01/D-02/D-03 entry and panel; D-11/D-12 preservation; explicit-Send activation addendum | Task 2 | COVERED |
| CONTEXT | Dirty-baseline preservation, synthetic repository evidence, actual development check, parent-owned commit | Both tasks and constraints | COVERED |

Other Phase 7 capabilities, composer Undo acceptance, and deferred ideas remain outside this user-authorized quick repair.
</source_audit>

<success_criteria>
Transparent preview pixels survive persisted capture and library display, including existing-board refresh. A selected brush's drawer remains open through history completion and routine rerenders. Current authority and explicit Send behavior stay enforced. Synthetic regressions, static checks, and actual development observations are reported with their limits. Only scoped deltas are handed to the parent.
</success_criteria>

<output>
The parent creates .planning/quick/261028-kci-fix-transparent-board-previews-and-comme/261028-kci-SUMMARY.md with causal evidence, actual changed files, bounded validation results, and remaining acceptance boundaries.
</output>
