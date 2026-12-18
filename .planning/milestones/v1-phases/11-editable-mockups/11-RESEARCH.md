# Phase 11: Editable Mockups - Research

**Researched:** 2026-11-15 (project date)
**Domain:** Native editable canvas compositions, transactional insertion, frame interaction and reuse
**Confidence:** MEDIUM — source inspection and focused baseline checks are complete; new interaction behavior still requires implementation probes.

<user_constraints>
## User Constraints (from CONTEXT.md)

The following decision text is copied verbatim from the approved context. [VERIFIED: .planning/phases/11-editable-mockups/11-CONTEXT.md:12-33]

<!-- DATA_M8Q2R6V1_START -->
### Creating screens — accepted
- Offer blank desktop, tablet and phone frames plus a small set of editable starter layouts.
- Use ordinary editable canvas objects; existing controls edit text, colors, sizes and arrangement.
- Include screen shells, navigation, panels, buttons, text inputs, labels and image placeholders. The expanded wireframe/icon catalog remains backlog 999.1.
- Provide one compact Mockups tool with Screens and Components sections, visual previews and search.

### Placement and editing — accepted
- Insert screens into empty visible space where possible, select the insertion, and remove the whole insertion with one Undo.
- Insert components into the selected mockup screen; otherwise allow placement directly on the canvas.
- Moving a screen carries its contents. Resizing changes its boundary while retaining component sizes and positions relative to the screen.
- Components are editable visual elements. Double-click edits text; existing controls manage styling and arrangement.

### Styling, reuse and collaboration — accepted
- Start with polished, colorful application designs. This explicitly replaces the proposed neutral wireframe default after the user reviewed a side-by-side concept comparison.
- Resize components independently; preserve editable text and formatting. Layout is manually arranged.
- Save screens or selected components through the existing Templates tool; inserted copies remain independently editable.
- Apply existing permissions, collaboration, comments, saving and recovery behavior. Reference images and notes remain independently movable alongside mockups.

### Implementation discretion
Choose exact synthetic starter content, dimensions, palette tokens and implementation details consistent with these accepted behaviors. The UI contract remains a separate review gate.
<!-- DATA_M8Q2R6V1_END -->

### Deferred Ideas (OUT OF SCOPE)

Copied verbatim. [VERIFIED: .planning/phases/11-editable-mockups/11-CONTEXT.md:55-58]

<!-- DATA_P4T7N2K9_START -->
- Expanded wireframe shapes and icon catalog remains 999.1.
- Interactive prototype navigation and automatic responsive layout were alternatives, not selected for this phase.
- Existing accepted browser/runtime deferrals remain unchanged.
<!-- DATA_P4T7N2K9_END -->

The later UI contract records **“User approved the complete UI contract and state coverage on 2026-11-15.”** Proceed using that approval. Its precision follow-up retains the incumbent 12px gap, changes card label weight to 400, specifies a changed-target recovery message, and requires explicit status checking for uncertain operations. [VERIFIED: .planning/phases/11-editable-mockups/11-UI-SPEC.md:31-32,77-85]
</user_constraints>

## Summary

Implement mockups as a small canonical catalog of native frames, shapes and rich text, using the existing template envelope, detached materializer, preview renderer and authenticated insertion receipt flow. The current envelope already admits **`'shape'`, `'text'`, `'group'`, `'affine:frame'`**; its exact format includes **`version: 1`** and **`serializer: 'blocksuite-0.22.4'`**. Native frame children are remapped after object creation, and prepared content reaches the live board only after server acknowledgement. [VERIFIED: src/templates/types.ts:1-14; src/templates/native.ts:74-134,138-218]

Two changes require explicit plan tasks. First, component insertion into an existing screen must atomically add new objects and update the selected frame membership. Current insertion admission deliberately rejects existing-object changes. Second, installed native frame resize changes frame geometry and recomputes membership; it can detach children and does not translate children when the frame origin changes. That differs from the approved preservation of child dimensions and relative offsets. [VERIFIED: server/templates/insertion.ts:125-133; node_modules/@blocksuite/affine-block-frame/src/frame-block.ts:130-172; .planning/phases/11-editable-mockups/11-CONTEXT.md:20-24]

**Primary recommendation:** extend the existing insertion transaction with a narrowly validated target-frame option; keep screen semantics in an additive native frame property and isolate the frame interaction adaptation. Prove serialization, copy, capture and history before constructing the full gallery. This is an implementation recommendation based on the existing native model and extension surfaces. [VERIFIED: node_modules/@blocksuite/affine-model/src/blocks/frame/frame-model.ts:28-63; node_modules/@blocksuite/std/src/gfx/interactivity/extension/view.ts:74-90,120-133; src/canvas/extensions.ts:94-157]

## Architectural Responsibility Map

| Capability | Primary tier | Secondary tier | Responsibility and evidence |
|---|---|---|---|
| Search, tabs, previews, focus, target display | Browser/client | — | Follow approved gallery surfaces and existing fullscreen portals. [VERIFIED: .planning/phases/11-editable-mockups/11-UI-SPEC.md:14-23; src/canvas/TemplateTool.tsx:21-30] |
| Canonical screen/component definitions | Shared pure TypeScript | Browser + API | One source defines native properties for preview and server admission, following the existing builtin resolver. [VERIFIED: src/templates/catalog.ts:157-189; server/templates/insertion.ts:114-132] |
| Placement, detached conversion, selection | Browser/client | API | Prepare geometry and a complete candidate before mutation; API validates the candidate. [VERIFIED: src/templates/native.ts:138-171; server/templates/insertion.ts:120-133] |
| Write permission, target authorization, receipt | API/backend | Database | Recheck actor, board capability, epoch, connection and source inside the transaction. [VERIFIED: server/templates/insertion.ts:99-150] |
| Screen drag/resize and text editing | Native client model/view | Collaboration | Existing object reservations and history wrap native gestures. [VERIFIED: src/canvas/account/reservations.ts:162-209,355-394] |
| Saving, recovery, template reuse | Existing board/template storage | Browser/client | Reuse existing acknowledgements, pending identities and capture closure. [VERIFIED: src/templates/native.ts:175-218; src/templates/capture.ts:72-139] |

<phase_requirements>
## Phase Requirements

| ID | Approved description | Research support |
|---|---|---|
| DESIGN-01 | Users can create editable mockup screens on the canvas and arrange them alongside reference images and notes. | Native composition catalog, selected-screen component insertion, precise frame resize, existing editable text/style tools, reuse and browser verification. Exact description: [VERIFIED: .planning/REQUIREMENTS.md:59-59] |

Both roadmap success criteria require constituent editing and arranging mockups beside reference material. Include these as separate end-to-end journeys. [VERIFIED: .planning/ROADMAP.md:565-574]
</phase_requirements>

## Project Constraints (from AGENTS.md)

- Keep source, planning, fixtures, screenshots, caches, logs, commits and outgoing history organization-neutral. Use synthetic examples and example domains; keep private organizational data, credentials, host paths, deployment information and operator identity settings outside the repository. Personal Git attribution is permitted. [VERIFIED: AGENTS.md:5-12]
- Review staged changes and publishable history before commit/publication; do not force-add private files; stop publication and prepare reviewed remediation if private history is found. [VERIFIED: AGENTS.md:11-12]
- Use GSD scope, approved requirements and phase sequence; deliver sequentially; research before planning, check plans before execution and verify requirements afterward. Execute approved plans automatically, pausing for genuine blockers or consequential decisions. [VERIFIED: AGENTS.md:17-25]
- Parallel implementation requires explicit ownership. Preserve unrelated work. Use configured models/reasoning, concise PR descriptions, static checks before commits and relevant verification before PRs. [VERIFIED: AGENTS.md:19-25]
- Preserve upstream attribution and the approved product boundaries, including ordinary-object roadmaps and deferred integrations. [VERIFIED: AGENTS.md:30-30]
- The user-supplied instructions additionally require current Context7 library documentation, referenced factual claims and English technical detail. This research follows those instructions. [VERIFIED: task instructions]

## Standard Stack

Retain the incumbent dependencies. The approved contract says **“no new component library or registry”** and **“No external UI registry or image assets required.”** [VERIFIED: .planning/phases/11-editable-mockups/11-UI-SPEC.md:11-12,71-72]

| Existing library | Declared / installed version | Use | Provenance |
|---|---|---|---|
| BlockSuite affine | `"@blocksuite/affine": "0.22.4"`; installed `"version": "0.22.4"` | Frame, shape/text model, renderer, native editing | [VERIFIED: package.json:44-49; node_modules/@blocksuite/affine/package.json:295-295] |
| React | `"react": "^18.3.1"`; installed `"version": "18.3.1"` | Tool/gallery and lifecycle | [VERIFIED: package.json:57-58; node_modules/react/package.json:7-7] |
| Yjs | `"yjs": "13.6.31"`; installed `"version": "13.6.31"` | Native document updates and personal history | [VERIFIED: package.json:61-61; node_modules/yjs/package.json:3-3] |
| Vitest | `"vitest": "4.1.11"`; installed `"version": "4.1.11"` | Pure geometry/catalog and server tests | [VERIFIED: package.json:73-73; node_modules/vitest/package.json:4-4] |
| Playwright | `"@playwright/test": "^1.62.1"`; installed `"version": "1.62.1"` | Authenticated canvas/browser state checks | [VERIFIED: package.json:64-64; node_modules/@playwright/test/package.json:3-3] |

**Installation:** none planned. Registry version/publish-date lookups for the pinned BlockSuite and Yjs packages failed with **`getaddrinfo ENOTFOUND registry.npmjs.org`**. Thus this session establishes installed versions, with no observation of current registry versions or publish dates. Do not turn this lookup failure into a compatibility claim or an upgrade task. [VERIFIED: research npm-view command output]

## Package Legitimacy Audit

No external package installation is proposed; the installation legitimacy gate is not triggered. This document makes no npm-registry legitimacy claim about the inherited stack. Reopen the gate if a plan introduces a package. [VERIFIED: proposed phase scope; .planning/phases/11-editable-mockups/11-UI-SPEC.md:71-72]

## Architecture Patterns

### System Architecture Diagram

This diagram is the recommended flow, grounded in the current preparation/commit design. [VERIFIED: src/templates/native.ts:138-233; server/templates/insertion.ts:99-175]

```mermaid
flowchart LR
  A[Mockups toolbar] --> B[Search and preview catalog]
  B --> C{Explicit insert action}
  C --> D[Capture board scope and selected target]
  D --> E[Detached native composition and placement]
  E --> F[Acquire creation and target reservation]
  F --> G{Server validates source and exact effects}
  G -->|Valid| H[(Existing durable board and receipt transaction)]
  G -->|Rejected| I[Retain gallery and explain recovery]
  H --> J[Apply complete local delta and select content]
  H --> K[Collaborating clients]
  H -->|Response uncertain| L[Check original receipt]
  L --> J
  J --> M[Native editing, Templates capture and export]
```

### Component Responsibilities

Paths below are implementation ownership proposals, not claims that new modules already exist.

| Proposed module or existing extension point | Plan responsibility |
|---|---|
| `src/mockups/catalog.ts` (proposed) | Pure screen/component definitions, display metadata, search; share canonical envelope resolver with server. |
| `src/mockups/geometry.ts` (proposed) | Component placement within target and frame-origin translation; pure unit-tested calculations. |
| `src/mockups/frame.ts` (proposed) | Optional native frame marker, scoped resize behavior, clipboard fidelity and target classification. |
| `src/mockups/MockupsTool.tsx` plus styles (proposed) | E1–E5, portal, keyboard/dismissal, preview states and insertion/reconciliation. |
| Existing native insertion and server admission | Extend prepared target binding and reservation; keep existing untargeted template behavior strict. |
| Existing capture, clipboard, export | Preserve screen marker and visual content through each existing path. |
| Existing canvas shell and board-tool coordinator | Mount one tool; update tool identity and coordination in the same change. |

### Pattern 1: Canonical native composition

Build each screen from a native frame with editable shape/text children. Prefer a single text-bearing shape for simple buttons and inputs; use native groups only for multi-part components. Put only a group's root in frame membership, because the server rejects multiple parents. Current frame metadata declares **`flavour: 'affine:frame'`**, **`parent: ['affine:surface']`**, **`children: []`**; membership lives separately in **`childElementIds`**. [VERIFIED: node_modules/@blocksuite/affine-model/src/blocks/frame/frame-model.ts:28-59; server/boards/change-footprint.ts:64-79]

Use native rich-text deltas, complete geometry and explicit supported style properties. The capture whitelist includes **`shapeType shapeStyle radius filled fillColor strokeColor strokeWidth strokeStyle roughness shadow text fontFamily fontSize fontWeight fontStyle color textAlign textHorizontalAlign textVerticalAlign textDisplay textResizing padding maxWidth`** for shapes and **`title childElementIds background`** for frames. Any proposed screen marker must be added to the frame capture whitelist and independently validated. [VERIFIED: src/templates/capture.ts:9-20]

Preview and insertion must consume the same immutable canonical definition. Reuse detached native rendering; serialize expensive previews and cache by source identity/revision. Current thumbnail code already serializes preview work, and the renderer builds an isolated document. Add a mockup-specific ready state that requires an actual thumbnail: current template thumbnail code invokes its ready callback even when the renderer returns no thumbnail. [VERIFIED: src/templates/preview.ts:40-60,63-117; src/templates/TemplateDetail.tsx:44-79]

### Pattern 2: Narrow target-aware transactional insertion

Existing preparation copies the envelope, validates it, computes a placement, materializes in a staging document and captures the delta. Commit validates current scope/baseline, reserves creation, records a pending identity, sends one insertion intent and validates the returned operation and object IDs. Preserve that sequence. [VERIFIED: src/templates/native.ts:138-218]

Add an optional explicit target binding. Capture target identity and geometry when the user chooses the component destination; display it. Recheck the selected screen, model identity, lock state, board generation and access immediately before preparation and under the acquired reservation. If target changed, retain the selection and use the approved recovery copy. Do not recompute an alternative screen behind the user's explicit intent. [VERIFIED: .planning/phases/11-editable-mockups/11-UI-SPEC.md:63-65,79-81; src/canvas/mindmap-compatibility.ts:57-80]

In the detached candidate, add the component roots to target membership in the same delta. Reserve the existing target's structural closure together with creation. The existing reservation helper expands target dependencies and begins one personal history operation around the callback. [VERIFIED: src/canvas/account/reservations.ts:355-394; server/boards/change-footprint.ts:138-178]

The current server condition is **`effects.objectIds.some(id => existing.has(id) || id === '$dali:metadata')`**. For targeted component insertion, replace that blanket rejection with an explicit narrow rule: all new objects match canonical source; the sole permitted existing-object property change is target frame membership; old children remain identical; only newly created top-level component roots are appended; frame bounds/title/background, other objects and document metadata remain identical. Preserve baseline, epoch, source digest, connection and reservation verification. Bind target semantics into the operation digest and pending reconciliation identity. Retain the old rule for untargeted insertion. [VERIFIED: server/templates/insertion.ts:19-48,114-149; src/templates/native.ts:189-213]

Keep the existing receipt storage and reconciliation route. Adding an optional target field does not itself require a new database table; the current receipt identity hashes semantic data and records the result in the existing operations transaction. Preserve replay compatibility for existing untargeted receipts. [VERIFIED: server/templates/insertion.ts:36-48,143-174]

### Pattern 3: Precise native screen behavior

**Installed behavior:** native frame children are explicit; native resize updates **`model.xywh = newBound.serialize()`**, computes children from the new bound, removes current membership and adds the new set. It does not update child geometry in that handler. Read the pinned source before relying on official general documentation, which describes the older geometric association model. [VERIFIED: node_modules/@blocksuite/affine-model/src/blocks/frame/frame-model.ts:73-126; node_modules/@blocksuite/affine-block-frame/src/frame-block.ts:130-172] [CITED: https://github.com/toeverything/blocksuite/blob/main/docs/components/blocks/frame-block.md]

**Recommendation:** use a small optional, versioned screen marker in the existing native frame's properties. Keep ordinary frames on their existing handlers. For marked screens, preserve the gesture-start child membership and dimensions; when the screen origin changes, translate descendants by the origin delta exactly once, preserving their relative offsets. Resizing from a fixed origin changes only screen width/height. Handle nested groups through their leaves without translating both group bounds and descendants twice. Use the native gesture reservation/history lifecycle. Verify cancel, Undo/Redo, locked children and concurrent target edits. These are implementation instructions derived from the approved relative-position contract and installed handlers. [VERIFIED: .planning/phases/11-editable-mockups/11-CONTEXT.md:20-24; src/canvas/account/reservations.ts:162-209; node_modules/@blocksuite/std/src/gfx/interactivity/extension/view.ts:74-90]

The first implementation task must prove the optional marker survives native snapshot/reopen, duplication and template round-trip. Installed clipboard recreation copies only **`xywh, title, background, childElementIds`** plus a generated presentation index; it will require a scoped preservation adapter. Capture likewise has an explicit frame whitelist. Add the marker without introducing a new block flavour, shadow content tree or external datastore. If an additive optional property fails native round-trip, resolve that in the technical probe before expanding implementation. [VERIFIED: node_modules/@blocksuite/affine-block-frame/src/edgeless-clipboard-config.ts:16-38; src/templates/capture.ts:16-16,124-131]

**Decision classification:** the recommended native marker and optional insertion target are reversible implementation choices within approved scope. No new infrastructure, credential, policy, storage service or destructive migration is proposed. A change requiring conversion of existing documents or replacing their block flavours would require a fresh assessment; the recommended plan avoids that dependency. This is a planning recommendation, not a claim that the unimplemented marker already works.

### Pattern 4: Reuse shell, preview and history behavior

Mount the Mockups tool beside existing creation tools. Reuse the fullscreen portal convention but implement the gallery as a persistent dialog: the small TemplateTool menu currently closes on any click and is unsuitable as the gallery container. Follow the gallery's scope/generation checks, busy guard and focus restoration. [VERIFIED: src/canvas/BlockSuiteCanvas.tsx:489-516; src/canvas/TemplateTool.tsx:27-30; src/templates/TemplateGallery.tsx:32-48]

The board-tool coordinator currently declares **`type BoardTool = 'timer' | 'voting' | 'comments' | 'templates'`**, and checks **`['timer','voting','comments','templates']`** separately. Add the proposed mockups tool identity to both sites and test yielding/coexistence. Keep gallery browse state in memory through connection/permission changes while disabling writes; use the existing pending insertion identity to reconcile across refresh. [VERIFIED: src/header/TimerControls.tsx:39-54; src/templates/native.ts:21-48,193-217]

Reuse the existing native history manager. Its local action scope ends capture on boundaries; inserting a second UndoManager or applying a delta with an untracked origin would bypass that design. Current commit applies the acknowledged delta with **`host.store.spaceDoc.clientID`**. [VERIFIED: src/templates/native.ts:183-183; src/canvas/account/personal-history.ts:33-69] [CITED: https://docs.yjs.dev/api/undo-manager]

### Anti-Patterns to Avoid

- Applying new objects live and patching frame membership afterward: current preparation is detached and tests assert a complete emission. Keep target membership inside that candidate. [VERIFIED: src/templates/native.ts:164-171; tests/templates-native.spec.ts:63-75]
- Treating a shape or frame title as durable screen identity: labels are editable; use the proposed additive marker and preserve it through copy/capture. Native frame titles are rich text. [VERIFIED: node_modules/@blocksuite/affine-model/src/blocks/frame/frame-model.ts:28-31]
- Attaching both a group and its children directly to a screen: the native validator rejects ambiguous parents. [VERIFIED: server/boards/change-footprint.ts:64-79]
- Broadening server admission to arbitrary existing-object edits: retain exact source verification and permit only the target membership operation. [VERIFIED: server/templates/insertion.ts:125-133]

## Don't Hand-Roll

| Problem | Use existing mechanism | Reason/evidence |
|---|---|---|
| Canvas model and renderer | Native envelope/materializer and native edit tools | Already preserves rich text, groups, frames and references. [VERIFIED: src/templates/native.ts:74-134] |
| Insertion idempotency and uncertainty | Pending identity, server receipt, explicit reconciliation | Covers lost responses and fences original unknown requests. [VERIFIED: src/templates/native.ts:32-48,193-217; server/templates/insertion.ts:159-175] |
| Personal Undo/Redo | Reservation-owned capture scopes | Already isolates actions and preserves native inverse generation. [VERIFIED: src/canvas/account/personal-history.ts:11-69; src/canvas/account/reservations.ts:373-375] |
| Empty-space placement | Existing template placement for whole screens | Has visible-space checks and deterministic right-side fallback. [VERIFIED: src/templates/placement.ts:4-10] |
| Preview rasterization | Existing isolated native preview | Uses the same materializer and presentation renderer. [VERIFIED: src/templates/preview.ts:63-117] |
| Personal mockup library | Existing Templates capture/save | Captures frame/group closure and filters unsupported/operational content. [VERIFIED: src/templates/capture.ts:72-139] |

## Common Pitfalls

1. **Screen membership after resize.** Native resize can detach children or absorb unrelated nearby objects. Use the scoped behavior above; test shrinking past a component and expanding over a reference image, then move the screen. [VERIFIED: node_modules/@blocksuite/affine-block-frame/src/frame-block.ts:154-165]
2. **Title-only identification disappears after rename/copy.** Carry the optional marker through model, clipboard and template capture. The native clipboard's explicit property list makes this a required integration task. [VERIFIED: node_modules/@blocksuite/affine-block-frame/src/edgeless-clipboard-config.ts:16-38]
3. **Preview readiness differs from thumbnail success.** Current template preview returns **`status: 'unavailable'`** on rendering failure while the thumbnail caller still calls its ready callback. Mockups need their own insertion-ready check and exact approved failure UI. [VERIFIED: src/templates/preview.ts:54-59; src/templates/TemplateDetail.tsx:63-67]
4. **Frame export background.** Current exact-frame export excludes the frame model and treats its bounds as the crop. Verify screen background and constituent pixels under both white and transparent export settings; make any required screen-background adaptation inside the existing exporter. [VERIFIED: src/canvas/presentation-export.ts:183-197]
5. **Group selection hides editable constituents.** Use simple shapes for single controls and demonstrate double-click text editing for every multi-part component. The approved contract requires reachable constituent editing. [VERIFIED: .planning/phases/11-editable-mockups/11-UI-SPEC.md:20-22,65-67]
6. **A new built-in source only exists client-side.** Current server source lookup is canonical; a client-only catalog will be rejected. Share its pure resolver and preserve exact digest checks. [VERIFIED: server/templates/insertion.ts:114-132]
7. **Preparation changes while awaiting a reservation.** Current commit rejects changed baselines. Keep deliberate retry and retained selection; reprepare only after a clear outcome, preserving the explicit target. [VERIFIED: src/templates/native.ts:175-182; .planning/phases/11-editable-mockups/11-UI-SPEC.md:50-51,79-81]

## Code Examples

### Existing detached materialization seam

The following is an excerpt of the verified native operation. **`Y.applyUpdate`**, **`materializeTemplateObjects`** and **`Y.encodeStateAsUpdate`** are used in this order in the existing code; `workspace`, `baseline`, `envelope`, offsets and `vector` are caller-owned variables. [VERIFIED: src/templates/native.ts:164-171]

```typescript
const store = workspace.createDoc().getStore();
Y.applyUpdate(store.spaceDoc, baseline);
store.load();
const ids = materializeTemplateObjects(store, envelope, dx, dy);
const delta = Y.encodeStateAsUpdate(store.spaceDoc, vector);
```

For targeted insertion, insert the target membership update between materialization and delta encoding. Validate the target from the same baseline and carry it into the existing reservation and receipt flow. This is proposed code placement, not a verified existing feature.

### Preserve frame relationships during remapping

The exact source values are **`'affine:frame'`**, **`childElementIds`** and **`true`**. The existing post-pass remaps membership only after all objects exist. [VERIFIED: src/templates/native.ts:125-132]

```typescript
for (const object of envelope.objects.filter(object => object.kind === 'affine:frame')) {
  const children = object.props.childElementIds as Record<string, boolean> | undefined;
  const frame = store.getModelById(remap(object.id));
  if (!frame) throw new Error('Template frame is unavailable.');
  store.updateBlock(frame, {
    childElementIds: Object.fromEntries(Object.keys(children ?? {}).map(id => [remap(id), true])),
  });
}
```

Exact error text above: **`'Template frame is unavailable.'`** [VERIFIED: src/templates/native.ts:130-130]

## State of the Art

| General documentation | Installed project behavior | Planning consequence |
|---|---|---|
| Official frame guide describes geometric association. [CITED: https://github.com/toeverything/blocksuite/blob/main/docs/components/blocks/frame-block.md] | Pinned model uses explicit **`childElementIds`** and frame resize recomputes the set. [VERIFIED: node_modules/@blocksuite/affine-model/src/blocks/frame/frame-model.ts:89-126; node_modules/@blocksuite/affine-block-frame/src/frame-block.ts:154-165] | Treat pinned implementation as version authority and test interaction behavior. |
| Yjs permits capture timeout and tracked-origin configuration. [CITED: https://docs.yjs.dev/api/undo-manager] | Dali wraps history capture around complete authorized operations. [VERIFIED: src/canvas/account/personal-history.ts:33-69] | Reuse the existing wrapper; keep insertion to one authorized operation. |

No dependency upgrade is recommended for this phase. This is a scope decision consistent with the approved reuse direction.

## Assumptions Log

No training-derived factual claims are required. The optional marker and resize/target adapters are explicitly proposed implementation work whose behavior must be established by the Wave 0 probe and subsequent tests. Their successful operation is not asserted here. No new user decision is required to start that bounded implementation.

## Resolved Research Questions

1. **RESOLVED — Native marker round-trip and interaction registration (11-01/11-02):** use an optional native frame marker with scoped schema/view/clipboard adapters, preserving ordinary frame behavior. Validate the selected design with a focused implementation probe. Preserve existing frames, use an optional property and assert snapshot, reopen, copy and template fidelity before catalog rollout. The installed extension and clipboard APIs establish the seam, but the new adapter has not been executed. [VERIFIED: src/canvas/extensions.ts:94-157; node_modules/@blocksuite/affine-block-frame/src/view.ts:25-36; node_modules/@blocksuite/affine-block-frame/src/edgeless-clipboard-config.ts:16-38]
2. **RESOLVED — Visual fidelity for transparent frame export (11-06):** use the existing exporter with a marked-screen background treatment that preserves native appearance and the chosen background setting; establish expected pixels through rendered tests; its exact-frame path currently excludes the frame model. [VERIFIED: src/canvas/presentation-export.ts:183-197]
3. **RESOLVED — Crowded selected screen (11-04):** use deterministic placement within the chosen frame with visible feedback; preserve manual geometry. If no suitable space exists, keep that target selected and offer Place in this screen with overlap explanation, plus Choose Canvas. Do not silently target a different screen. This is a reversible UI implementation choice within the approved target-change contract. [VERIFIED: .planning/phases/11-editable-mockups/11-UI-SPEC.md:63-64,79-81]

These research decisions are resolved; their runtime proofs remain pending in the owning plans. No observed implementation success is implied.

## Environment Availability

| Dependency | Observed availability | Version / evidence | Fallback |
|---|---|---|---|
| Node / npm | Available | `v26.13.1` / `11.20.0`; direct version probes. [VERIFIED: research environment probes] | Existing runtime. |
| Native SQLite binding | Available | In-memory query returned SQLite `3.53.4`. [VERIFIED: research SQLite probe] | Existing database harness. |
| Playwright browser executables | Present | Chromium, Firefox and WebKit executable existence checked; launches were not performed in research. [VERIFIED: research browser executable probes] | Use installed browsers during implementation verification. |
| Local server sockets | Require execution outside restricted sandbox | Initial focused server run failed with `listen EPERM: operation not permitted 127.0.0.1`; permitted rerun passed. [VERIFIED: research test outputs] | Use the established permitted test invocation. |
| npm registry DNS | Lookup failed in this sandbox | `getaddrinfo ENOTFOUND registry.npmjs.org`. [VERIFIED: research npm-view output] | Retain installed dependencies; no install is proposed. |

No external service or new runtime dependency is required by the recommended design. No environment blocker remains for the focused baseline tests. [VERIFIED: research dependency scope and focused test results]

## Validation Architecture

Nyquist validation is enabled: **`"nyquist_validation": true`**. [VERIFIED: .planning/config.json:32-38]

### Test Framework

| Property | Value |
|---|---|
| Framework | Existing Vitest `4.1.11` and Playwright `1.62.1`. [VERIFIED: node_modules/vitest/package.json:4-4; node_modules/@playwright/test/package.json:3-3] |
| Unit discovery | **`include: ['src/**/*.test.ts']`**, **`passWithNoTests: false`**. [VERIFIED: vite.config.ts:156-160] |
| Server discovery | **`include: ['server/**/*.test.ts']`**, **`passWithNoTests: false`**. [VERIFIED: vitest.server.config.ts:4-8] |
| Browser projects | **`'dev'`, `'prod'`, `'prod-firefox'`, `'prod-webkit'`, `'access'`**; broad canvas suites use production projects. [VERIFIED: playwright.config.ts:20-25] |
| Quick command | `npm test -- src/mockups` — proposed suite directory; require it to exist in Wave 0. |
| Focused server command | `npm run test:server -- server/templates/insertion.test.ts` — verified baseline command. [VERIFIED: package.json:39-39; research execution] |
| Full phase command | `npm run test:browser -- tests/mockups --project=prod` plus corresponding Firefox/WebKit projects — proposed suite prefix. |

### Phase Requirements → Test Map

All new paths below are proposed. Use the existing authenticated synthetic identity harness and actual UI interactions; model inspection supplies assertions and setup, not a substitute for interaction. Existing template tests already assert native graph emissions, personal history and peer convergence. [VERIFIED: tests/templates-native.spec.ts:10-94,102-152]

| Req ID / slice | Behavior | Test type | Automated command | File exists? |
|---|---|---|---|---|
| DESIGN-01 catalog | Six screen entries and seven component entries, stable identities, finite bounds, rich text, complete unique references, same preview/admission source | Unit | `npm test -- src/mockups/catalog.test.ts` | Wave 0 |
| DESIGN-01 geometry | In-screen placement, all resize handles, fixed dimensions/relative offsets, nested group translation once | Unit | `npm test -- src/mockups/geometry.test.ts` | Wave 0 |
| DESIGN-01 transaction | Exact permitted target mutation, stale/deleted/locked target, tampering, wrong scope/source, duplicate receipt, rollback | Server | `npm run test:server -- server/templates/insertion.test.ts` | Extend existing |
| DESIGN-01 native behavior | Actual insert/edit/drag/resize, direct component insertion, Canvas fallback, one Undo/Redo, complete local and peer emissions | Browser | `npm run test:browser -- tests/mockups-native.spec.ts --project=prod` | Wave 0 |
| DESIGN-01 persistence/reuse | Reload, duplicate, capture whole screen or component, independently edit copies, frame and selection export | Browser | `npm run test:browser -- tests/mockups-reuse.spec.ts --project=prod` | Wave 0 |
| DESIGN-01 authority/recovery | Permission and connection loss while open/preparing, uncertain response, explicit reconciliation, no duplicate resubmission | Browser | `npm run test:browser -- tests/mockups-access.spec.ts --project=prod` | Wave 0 |
| DESIGN-01 coexistence | Reference images and notes remain independent; comments target native entities; peer edits outside insertion survive Undo | Browser | `npm run test:browser -- tests/mockups-native.spec.ts --project=prod` | Wave 0 |
| DESIGN-01 UI contract | All seven surfaces and 42 approved rows, keyboard/focus/fullscreen/narrow/zoom/motion/error/target states | Browser + rendered review | `npm run test:browser -- tests/mockups-ui.spec.ts --project=prod` | Wave 0 |

Counts above follow approved entries and state coverage, not invented acceptance targets: screen entries **“Blank Desktop, Tablet and Phone”** and **“Dashboard, Sign-in and Product list”**; components **“Screen shell, Navigation, Panel, Button, Text input, Label and Image placeholder”**; contract records **“All 42 applicable rows”**. [VERIFIED: .planning/phases/11-editable-mockups/11-UI-SPEC.md:19-20,85-85]

### Sampling Rate

- Per implementation task: run its targeted unit/server suite and relevant static check. Commands **`"typecheck": "tsc --noEmit"`** and **`"typecheck:server": "tsc -p tsconfig.server.json --noEmit"`** already exist. [VERIFIED: package.json:32-38]
- Per completed wave: run the new capability browser slice plus touched template/frame regressions. Reuse tests that compare every emitted graph to the final graph and count one additional history item. [VERIFIED: tests/templates-native.spec.ts:63-75]
- Phase gate: full client/server suites, both typechecks, production build, all new browser suites in the three production projects, targeted templates regressions and a rendered visual review. Keep previously accepted deferrals documented; new failures need their own evidence and disposition. [VERIFIED: AGENTS.md:22-25; .planning/phases/11-editable-mockups/11-UI-SPEC.md:54-69; playwright.config.ts:22-24]
- Unit and focused server baselines completed within three seconds. Browser tasks start server/build processes and have configured timeouts up to 300 seconds; do not label their complete invocation a sub-30-second quick test. [VERIFIED: research execution; playwright.config.ts:27-47]

### Wave 0 Gaps

- [ ] Prove optional native screen marker through creation, snapshot/reopen, duplication and template round-trip; add scoped resize behavior and its pure geometry tests.
- [ ] Create the proposed mockup unit/browser files and independent UI matrix from the approved contract; assert runtime state for every applicable row.
- [ ] Extend exact server insertion validation tests for target membership and preserve all untargeted template tests.
- [ ] Add browser tests for preview failure, selected-target changes and uncertain receipt recovery before enabling UI submission.
- [ ] Verify expected white/transparent screen export backgrounds and native text editing on all starters.

### Research baseline results

- `npm test -- src/templates/capture.test.ts src/templates/placement.test.ts src/boards/template-catalog.test.ts`: **3 files, 23 tests passed**, 550ms. [VERIFIED: research execution]
- `npm run test:server -- server/templates/insertion.test.ts`: initial sandbox run failed on loopback permission; permitted rerun **1 file, 11 tests passed**, 2.65s. [VERIFIED: research execution]
- No new mockup implementation or browser pass is claimed. The current workspace includes other agents' changes, which this research leaves untouched. [VERIFIED: research scope and git status]

## Security Domain

Security enforcement has no explicit false setting in the opened phase configuration, so include the security review under the research contract. The relevant code already performs server capability and source validation. [VERIFIED: .planning/config.json:1-43; server/templates/insertion.ts:99-133]

### Applicable ASVS Categories

Use ASVS 5 category names rather than the old numbering in generic templates. These are applicability mappings, not a claim of ASVS certification. OWASP official category reference: [ASVS 5.0.0](https://github.com/OWASP/ASVS/blob/master/5.0/docs_en/OWASP_Application_Security_Verification_Standard_5.0.0_en.csv). [CITED: https://github.com/OWASP/ASVS/blob/master/5.0/docs_en/OWASP_Application_Security_Verification_Standard_5.0.0_en.csv]

| Category | Applies | Phase control |
|---|---|---|
| V1 Encoding and Sanitization; V2 Validation and Business Logic | Yes | Bounded canonical native definitions, validated finite geometry, exact source and target delta admission. [VERIFIED: server/templates/insertion.ts:27-34,51-95,125-133] |
| V6 Authentication; V7 Session Management | Inherited | Existing authenticated actor, account and board generation checks; repeat at commit. [VERIFIED: server/templates/insertion.ts:101-110; src/templates/native.ts:51-57] |
| V8 Authorization | Yes | Board capability plus target structural reservation; mutation limited to new objects and exact selected-frame membership. [VERIFIED: server/templates/insertion.ts:109-133; src/canvas/account/reservations.ts:363-375] |
| V11 Cryptography | Inherited | Existing platform SHA-256 digest and operation identity; reuse current primitives. [VERIFIED: src/templates/native.ts:19-19,189-195; server/templates/insertion.ts:21-38] |

OWASP explicitly places authorization at a trusted service layer and addresses function, object and field scope. Preserve those boundaries when introducing target membership updates. [CITED: https://raw.githubusercontent.com/OWASP/ASVS/v5.0.0/5.0/en/0x17-V8-Authorization.md]

| Threat | STRIDE | Required verification |
|---|---|---|
| Target frame ID used to modify unrelated content | Tampering / elevation | Exact source/delta comparison, board scope, target membership-only allowlist and reservation. [VERIFIED: server/templates/insertion.ts:109-145] |
| Permission loss during gallery/preparation | Elevation / disclosure | Current scope and live-write checks on both client and server; retain only harmless browse state. [VERIFIED: src/templates/native.ts:51-57; server/templates/insertion.ts:108-110] |
| Lost response causes duplicate composition | Repudiation / tampering | Stable original identity, receipt lookup, explicit reconciliation before retry. [VERIFIED: src/templates/native.ts:193-217; server/templates/insertion.ts:159-175] |
| Malformed graph or oversized source | Denial of service / tampering | Existing count/byte limits, unique IDs, finite geometry and cycle/parent validation. [VERIFIED: server/templates/insertion.ts:27-34; server/boards/change-footprint.ts:46-79,89-97] |

## Suggested Plan Boundaries

1. Native representation and behavior probe: additive marker, copy/capture preservation, pure resize rules and targeted native browser proof.
2. Canonical catalog and selected-target transaction: pure source resolver, exact server extension, placement, reservation/digest/reconciliation tests.
3. Gallery and toolbar: approved content, previews, search, focus/fullscreen, pending/error/target states and tool coordination.
4. Reuse and acceptance: templates, copies, persistence, reference independence, export, collaboration/Undo and complete UI matrix.

These are implementation sequencing recommendations. Keep ownership explicit at shared integration files and coordinate edits with the active workspace owners. [VERIFIED: AGENTS.md:19-25]

## Sources

- **BlockSuite official frame documentation** — conceptual membership and movement: https://github.com/toeverything/blocksuite/blob/main/docs/components/blocks/frame-block.md (Context7 library `/toeverything/blocksuite`). [CITED: https://github.com/toeverything/blocksuite/blob/main/docs/components/blocks/frame-block.md]
- **BlockSuite official edgeless data structure** — frames and groups: https://github.com/toeverything/blocksuite/blob/main/docs/components/editors/edgeless-data-structure.md. Installed 0.22.4 source takes precedence for exact behavior. [CITED: https://github.com/toeverything/blocksuite/blob/main/docs/components/editors/edgeless-data-structure.md]
- **Yjs UndoManager** — origin filtering and capture boundaries: https://docs.yjs.dev/api/undo-manager (Context7 library `/yjs/docs`). [CITED: https://docs.yjs.dev/api/undo-manager]
- **OWASP ASVS 5.0.0** — current security category numbering and authorization controls: https://github.com/OWASP/ASVS/blob/master/5.0/docs_en/OWASP_Application_Security_Verification_Standard_5.0.0_en.csv and https://raw.githubusercontent.com/OWASP/ASVS/v5.0.0/5.0/en/0x17-V8-Authorization.md. [CITED: https://raw.githubusercontent.com/OWASP/ASVS/v5.0.0/5.0/en/0x17-V8-Authorization.md]
- Repository and installed dependency source: line-specific references accompany each finding; all cited definitions were opened in this research session. Focused checks are recorded above. [VERIFIED: research source-read and command outputs]

## Metadata

- **Confidence tier from seam:** Context7, Context7 with verification, and verified websearch each returned **`"confidence": "MEDIUM"`**. Use MEDIUM for stack, architecture and pitfalls; new frame behavior remains test-dependent. [VERIFIED: research classify-confidence outputs]
- **Research fetch plan:** official BlockSuite, Yjs and ASVS questions were routed through the research-plan seam; digests cached in a temporary research workspace to respect single-file repository ownership. [VERIFIED: research-plan and research-store outputs]
- **Graph context:** graphify status reported disabled; no graph-derived finding is used. [VERIFIED: research graphify status output]
- **Runtime state inventory:** not a rename, migration or cross-service refactor phase; the recommended design adds native canvas content and optional properties. No external runtime-state migration is proposed.
- **Research date:** 2026-11-15 project date. Revalidate cited local source if concurrent edits change it; recheck external documentation in seven days or on a dependency upgrade.
- **Commit:** intentionally left to the orchestrator; this agent was assigned only the research artifact and instructed not to commit.
