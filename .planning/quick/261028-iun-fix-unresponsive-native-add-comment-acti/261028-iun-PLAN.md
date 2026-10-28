---
phase: quick-261028-iun
plan: "01"
type: execute
wave: 1
depends_on: []
files_modified:
  - src/canvas/object-actions-toolbar.ts
  - src/canvas/BlockSuiteCanvas.tsx
  - src/canvas/comments/CommentsPanel.tsx
  - tests/comments-toolbar.spec.ts
autonomous: true
requirements: [COMMENT-01]
estimate:
  tokens: 16000
  raw_tokens: 16000
  tasks: 2
  confidence: low
must_haves:
  truths:
    - A direct click on the native Add comment toolbar action for one selected freehand object opens its Comments panel at 49 percent canvas zoom.
    - The panel targets that exact entity and focuses the writable comment composer on an authorized ordinary board before collaboration activation.
    - Opening, dismissing, and reopening comments preserve canvas content and do not send a comment, acquire a write reservation, or activate collaboration.
    - Current authorization, stale-selection rejection, and explicit Send activation remain intact.
  artifacts:
    - path: tests/comments-toolbar.spec.ts
      provides: Synthetic regression for actual native toolbar clicks across ordinary and live board states.
    - path: src/canvas/object-actions-toolbar.ts
      provides: Native action generation and current selected-entity dispatch.
    - path: src/canvas/BlockSuiteCanvas.tsx
      provides: Current host registration and selected-entity panel request.
    - path: src/canvas/comments/CommentsPanel.tsx
      provides: Authorized request consumption and visible focused composer.
  key_links:
    - from: src/canvas/object-actions-toolbar.ts
      to: src/canvas/BlockSuiteCanvas.tsx
      via: installCommentEntry and the native dali.comment action
    - from: src/canvas/BlockSuiteCanvas.tsx
      to: src/canvas/comments/CommentsPanel.tsx
      via: openCommentThread and serial-numbered openRequest
    - from: tests/comments-toolbar.spec.ts
      to: editor-toolbar
      via: Real pointer click on the accessible Add comment button
---

<objective>
Restore the reported native Add comment interaction for a selected freehand object, with a reproducer that exercises the actual toolbar in the development application. Implement the existing selected-object entry and panel contract per D-01, D-02, and D-03. Preserve the approved explicit-Send activation addendum.

Purpose: Authorized participants can reach the selected entity's conversation through the visible native action.
Output: A cause-supported repair, a synthetic browser regression, and bounded development-UI verification.
</objective>

<context>
@AGENTS.md
@.planning/PROJECT.md
@.planning/REQUIREMENTS.md
@.planning/ROADMAP.md
@.planning/STATE.md
@.planning/phases/07-entity-comments/07-CONTEXT.md
@.planning/phases/07-entity-comments/07-RESEARCH.md
@src/canvas/object-actions-toolbar.ts
@src/canvas/BlockSuiteCanvas.tsx
@src/canvas/comments/CommentsPanel.tsx
@src/canvas/comments/anchors.ts
@tests/comments.spec.ts
@tests/comments-ui.spec.ts
@tests/collaboration-fixtures.ts
@tests/durability-fixtures.ts
@tests/access-fixtures.ts
@playwright.config.ts
@package.json
</context>

<implementation_constraints>
Work sequentially in the current checkout. Before edits, capture the existing working-tree diff and untracked-file inventory in private temporary storage. Existing source, tests, documentation, and Phase 7 edits belong to ongoing work; preserve them. The listed production files are the bounded diagnostic surface: modify only those proven necessary by the reproducer. Add a separate test file to avoid rewriting the existing acceptance suites.

Use the user-provided development URL from the conversation solely for a non-mutating click investigation. Keep real board identifiers, content, screenshots, account details, and host paths out of repository artifacts. Do not send comments, draw, move, duplicate, delete, or change access on that board. Use a synthetic board for content changes and all publishable evidence.

Discovery level 0: existing native action, React panel, authorization, and browser fixture patterns cover this repair. No package additions or upgrades. Keep Phase 7's pending WebKit composer Undo and human acceptance gates unchanged; this quick task supplies only its own bounded evidence.
</implementation_constraints>

<tasks>

<task type="tracer" tdd="true">
  <name>Task 1: Reproduce and repair the selected-freehand native toolbar click end to end</name>
  <files>tests/comments-toolbar.spec.ts, src/canvas/object-actions-toolbar.ts, src/canvas/BlockSuiteCanvas.tsx, src/canvas/comments/CommentsPanel.tsx</files>
  <read_first>Trace commentToolbarModule.generate/run, installCommentEntry, openCommentThread, resolveCommentAnchor, CommentsPanel's openRequest effect, and the real development browser's selected entity and toolbar. Reuse the synthetic authentication and durability-service patterns in tests/comments.spec.ts. Its native kind matrix currently enables collaboration before exercising the toolbar; tests/comments-ui.spec.ts opens through .comment-entry.</read_first>
  <behavior>
    - On a synthetic ordinary writable board, a freehand object at canvas zoom 0.49 can be selected through native pointer input, and one direct click on editor-toolbar's Add comment opens the Comments dialog for that object's identity.
    - The writable Write a comment textbox receives focus; the native drawing and document content remain unchanged.
    - Opening produces no comment operation, write reservation, or collaboration activation; the board remains ordinary until an explicit Send.
  </behavior>
  <action>First inspect the reported click in the running development UI without mutating the user's board. Observe the actual hit target and event dispatch, native selection before and after the click, host registration, current access scope, anchor visibility, openRequest delivery, and panel rendering. Record only sanitized causal observations. Build a failing synthetic regression named with @quick-native-comment using the established authenticated temporary service, a disposable ordinary board, and a native brush with real geometry. Use native pointer selection and a normal accessible-button click; seeding fixture data may use native model APIs, but the action under test must run through the visible toolbar. Assert the target entity and document identity, dialog visibility, composer focus, and the absence of opening side effects. Capture the failing observation before editing production code. Follow the observed failure to the smallest responsible registration, event, request, or panel-lifecycle correction within the listed files. Preserve current host/authority checks, exact selection checks, anchor visibility, and navigation cleanup per D-01, D-02, D-03 and the approved activation addendum. If the failing check is a stale callback or registration lifecycle, resolve it using current registration/state rather than weakening authorization or selection guards. Keep the explicit Send path responsible for collaboration activation. Remove temporary instrumentation after preserving sanitized diagnostic evidence. If the actual failure lies outside this bounded surface, report the exact causal evidence and revise the scope before editing unrelated modules.</action>
  <verify>
    <automated>npm run test:browser -- tests/comments-toolbar.spec.ts --project=dev --workers=1 --grep @quick-native-comment --timeout=60000</automated>
  </verify>
  <done>The regression fails against the original working-tree state for the observed reason and passes after the scoped repair. A real toolbar click opens the correct freehand conversation and focuses its composer without changing canvas content or activating/sending. The diagnosed cause and touched production files are explicit.</done>
</task>

<task type="auto" tdd="true">
  <name>Task 2: Verify reopening, live-board parity, and the running development interaction</name>
  <files>tests/comments-toolbar.spec.ts</files>
  <behavior>
    - Close/reopen and reload/reselect continue to open the exact freehand conversation from the native toolbar at 49 percent zoom.
    - The same native action works on an already collaborative board and on a representative ordinary shape.
    - Selection changes cannot open a previous object's conversation; permission loss cannot expose a writable composer.
  </behavior>
  <action>Expand the synthetic regression around the proven path to cover close/reopen, full page reload with native reselection, an already collaborative board, and a representative shape. Assert exact entity routing and preserve the current selection/authority guards. Keep opening/read operations free of mutation or activation. Reuse the existing contextual-entry and native-kind tests as regression coverage for D-01/D-02 rather than rewriting their fixtures or acceptance assertions. Run the focused new regression in development and production Chromium, then the same bounded cases in production Firefox and WebKit; preserve engine-specific failures and the separate known composer Undo checkpoint. Revisit the running development application and perform the native action through actual UI input, first on a synthetic equivalent and, if safely available, on the originally reported selection without editing its content. Record whether each browser observation came from the live development UI or an isolated automated fixture. Complete client and server typechecks. Before handing off a commit, compare against the captured baseline and prepare only this quick task's delta; existing dirty hunks remain excluded. The parent orchestrator owns staging, commit, and quick-task state updates. Report any blocked verification honestly and retain failed evidence.</action>
  <verify>
    <automated>npm run test:browser -- tests/comments-toolbar.spec.ts --project=dev --project=prod --project=prod-firefox --project=prod-webkit --workers=1 --grep @quick-native-comment --timeout=60000</automated>
    <automated>npm run test:browser -- tests/comments.spec.ts --project=prod --workers=1 --grep 'native kind matrix|contextual comment entry'</automated>
    <automated>npm run typecheck</automated>
    <automated>npm run typecheck:server</automated>
    <human-check>Observe the actual development application's native Add comment click at 49 percent zoom, correct selected-object panel, focused composer, and successful close/reopen. Keep real-board evidence outside repository artifacts.</human-check>
  </verify>
  <done>The new interaction, reopening, live-board parity, and existing native-entry cases pass with explicit engine results; both typechecks pass. The actual development UI is observed working or a precise remaining verification limitation is reported. The final delta preserves preexisting work and contains only synthetic publishable evidence.</done>
</task>

</tasks>

<threat_model>
## Trust boundaries

| Boundary | Description |
| --- | --- |
| Native toolbar to React panel | Selected identity, host lifetime, and access scope must remain current. |
| Panel navigation to protected operations | Reading/opening must retain explicit-send activation and write admission. |
| Private browser to repository evidence | Real board state must stay outside tracked artifacts. |

## STRIDE threat register

| Threat ID | Category | Component | Severity | Disposition | Mitigation plan |
| --- | --- | --- | --- | --- | --- |
| T-261028-iun-01 | Information disclosure | Toolbar request and panel scope | high | mitigate | Retain current-authority and exact-entity checks; test stale selection and current read/write capability. |
| T-261028-iun-02 | Elevation of privilege | Comment opening and collaboration activation | high | mitigate | Assert zero activation, reservation, and comment-operation requests while opening; keep activation on explicit Send. |
| T-261028-iun-03 | Information disclosure | Diagnostic evidence | high | mitigate | Use synthetic boards in tracked tests and summaries; keep real identifiers and screenshots outside repository artifacts. |
| T-261028-iun-SC | Tampering | Package installation | high | accept | No dependency installation or upgrade is part of this plan. |
</threat_model>

<source_audit>
| Source | Item | Coverage | Status |
| --- | --- | --- | --- |
| GOAL | Reach persistent discussion for a specific selected entity | Task 1 repairs the entry point; Task 2 verifies exact routing and reopening | COVERED within quick scope |
| REQ | COMMENT-01 selected-entity comment interaction | Both tasks; existing persistence remains unchanged | COVERED within quick scope |
| RESEARCH | Stable native identity, current authority, real native selection, existing transport | Task 1 traces and preserves each boundary; Task 2 verifies the interactions | COVERED |
| CONTEXT | D-01 contextual toolbar, D-02 selectable object support, D-03 compact selected-object panel | Native freehand tracer plus shape/live-board parity | COVERED |
| CONTEXT | Approved explicit-Send activation addendum | Opening-side-effect assertions on ordinary boards | COVERED |
| CONTEXT | D-04 through D-12 and remaining Phase 7 acceptance | Existing implementation and original phase acceptance retain ownership; this repair changes the entry interaction only | EXCLUDED from new implementation scope |
| REQUEST | Actual development click, synthetic browser regression, cause-supported repair, typechecks | Tasks 1 and 2 | COVERED |
| REQUEST | Preserve dirty work and private board data; separate WebKit Undo | Implementation constraints, Task 2, threat register | COVERED |
</source_audit>

<verification>
All commands run from the repository root using existing package scripts and Playwright projects. The new file is created by Task 1 before any verify command references it. Individual new browser cases use a 60-second limit; existing fixture build/startup runs outside that per-case limit. Preserve strict runtime-error capture and existing assertions. Record old failure, final revision, selected engine/project results, actual development observation, and both typecheck outcomes separately. This quick task does not complete COMMENT-01 or Phase 7 acceptance.
</verification>

<success_criteria>
- The reported native interaction has an observed cause and a focused regression reproducing the corresponding state.
- Actual native Add comment clicks open the correct freehand panel at the reported zoom, including on an ordinary board.
- Opening preserves content, authority, selection safety, and explicit-send activation semantics.
- Relevant automated checks and actual development UI evidence are recorded without overstating acceptance.
- Only the scoped delta and synthetic evidence are handed to the parent for commit.
</success_criteria>

<output>
After execution, create .planning/quick/261028-iun-fix-unresponsive-native-add-comment-acti/261028-iun-SUMMARY.md with sanitized cause, changes, validation, and limitations. The parent handles the quick-task state entry and scoped commit; ROADMAP.md and Phase 7 acceptance status remain unchanged.
</output>
