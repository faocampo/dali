# Phase 10: Reusable Product and Roadmap Templates — Research

**Researched:** 2026-11-10
**Domain:** Native canvas capture, creator-private reusable assets, durable mutations and collaborative insertion
**Confidence:** MEDIUM — pinned source inspected; implementation round trips remain to be proved.

<user_constraints>
## User Constraints (from CONTEXT.md)

The following decisions are copied verbatim from [10-CONTEXT.md](10-CONTEXT.md) (approved capture, ownership and reliability decisions). [VERIFIED: .planning/phases/10-reusable-product-and-roadmap-templates/10-CONTEXT.md]

<!-- DATA_6f49a2ce_START -->
### Creating and using templates
- Create a new board from a template or insert one into an existing writable board.
- Save selected objects as a template; offer the whole board when nothing is selected. Show a preview before saving.
- Insert into an empty visible area where possible, select the inserted objects, and allow one Undo to remove the insertion.
- Use one compact gallery with Built-in and My templates tabs, previews, names and search.
- Each inserted copy remains independently editable.

### Ownership and sharing
- Saved templates are private to their creator. Sharing reusable templates with others is deferred.
- Owners and Editors can save templates from boards they can edit. System-wide Viewers cannot create templates; retain the existing Owner exception for their previously created boards. This does not grant permission to create new boards.
- The creator can rename, replace saved content after preview, or delete a personal template. Changes affect future insertions only.
- Capture a standalone copy of content and required images. Later source-board edits or deletion do not alter the template. Template deletion does not alter instantiated boards.

### Content and reliability
- Provide customer-role, PMF/pains-and-gains, assumptions/findings, design-sprint and roadmap templates, using clearly labeled sections, short instructions and a few editable synthetic examples.
- Roadmap starts with Now / Next / Later columns and editable cards for goals, features, releases and status, all ordinary canvas objects.
- Preserve supported canvas objects, text formatting, connections within the captured selection and required images. Exclude comments, drafts, participant/access data, timers and voting state. Show unsupported objects or external connections in the preview before saving.
- Require connectivity to save or update personal templates. Preserve the capture preview and entered details after failure while the dialog remains open. Reconcile uncertain requests before allowing retry so one action cannot create duplicate templates or insertions. Do not automatically queue submission on reconnection.

### the agent's Discretion
- Routine implementation and styling choices within these decisions, established Dali design tokens and existing authorization/recovery invariants.
- Technical support boundaries must be researched and exposed truthfully in preview; no silent loss of unsupported content.

### Deferred Ideas
- Sharing personal templates with other internal users.
- Existing deferred issues and native checks remain under their recorded backlog dispositions; Phase 10 does not close them.
<!-- DATA_6f49a2ce_END -->
</user_constraints>

## Summary

Use a versioned native-content envelope, a strict capture/prepare adapter, creator-scoped persistence and the existing reserved canvas-action boundary. The current built-in implementation seeds three primitive kinds and clears history; that implementation supplies baseline creation patterns, while capture needs separate validation. Its literal definition is `TemplatePrimitive = TemplateText | TemplateShape | TemplateSticky`, and its final action is `store.resetHistory()`. [VERIFIED: src/boards/templates.ts:11-34,122-181]

Pinned BlockSuite provides native model serialization, block snapshots, dependency ordering, connector/group/mind-map ID remapping and image asset transformers. Its paste command performs asynchronous writes and skips failed records. Wrap the native representations in strict preparation and fail-closed validation; do not call the clipboard command directly against the live destination and infer atomicity from one Undo entry. [VERIFIED: node_modules/@blocksuite/affine-block-root/src/edgeless/utils/clone-utils.ts:27-67,95-217; node_modules/@blocksuite/affine-block-root/src/edgeless/clipboard/command.ts:51-169]

**Primary recommendation:** plan capture/catalog/insertion work now; put a concrete storage-contract checkpoint before personal-template persistence, mutation recovery, cleanup and backup implementation. The accepted UI explicitly separates those decisions: “Durable receipt retention, asset cleanup and operator backup policy belong to technical research and any required approval gate; this UI draft does not authorize those choices.” [VERIFIED: .planning/phases/10-reusable-product-and-roadmap-templates/10-UI-SPEC.md:139-141]

## Architectural Responsibility Map

Recommended responsibilities follow the existing separation of native workspace, HTTP authorization and transactional storage. [VERIFIED: src/canvas/account/board-workspace.ts:186-224; server/boards/routes.ts:30-41; server/storage/database.ts:29-39]

| Capability | Primary tier | Secondary tier | Planning direction |
|---|---|---|---|
| Selection closure, frozen capture, warnings, preview | Browser | Native editor models | Derive one immutable content snapshot and asset manifest before opening submission |
| Gallery and search | Browser | API | Built-ins bundled; personal list and media creator-scoped |
| Template mutation and source eligibility | API | Database | Check current account, source write permission, expected revision and recovery epoch inside commit |
| Content/image lifetime and operation receipts | Database | API | One atomic publication domain; lifetime awaits decision D10-S1 below |
| Existing-board insertion | Browser native action | API document admission | Prepare first; reserve creation, apply once, acknowledge through existing transport |
| New-board creation | Existing staged board service | Browser serializer | Publish complete independent board and assets, then establish baseline history |
| Backup and restoration | Storage service | API write fence | Versioned schema validation, asset integrity and restored-epoch fencing |

## Project Constraints (from AGENTS.md)

The following actionable directives govern this research and the resulting plans. [VERIFIED: AGENTS.md:1-37]

- Keep content and publishable history organization-neutral; use synthetic examples and example domains. Keep organizational data, host paths, deployment settings, tenant IDs, secrets and operational evidence outside the repository.
- Keep operator identity and deployment configuration in operator-controlled infrastructure; expose generic configuration interfaces.
- Apply the privacy boundary to plans, research caches, generated files, logs, commit/PR text and screenshots. Review staged changes and outgoing history before publishing; stop publication if private history is found and prepare reviewed remediation.
- Use GSD; read project scope, approved requirements and roadmap; deliver phases sequentially. Execute approved plans automatically, pausing for blockers/consequential decisions. Parallel independent work requires explicit ownership.
- Research before planning, check plans before execution and verify requirements afterward. Follow configured model/reasoning settings. Keep PR descriptions concise; verify static errors and relevant checks before commits/PR requests.
- Preserve applicable upstream notices. Roadmaps use ordinary objects. Gantt is a later task/date widget; MCP and Plane remain deferred; ClickUp imports remain excluded.
- Session instructions additionally require current Context7 documentation for library APIs, source references, English planning artifacts and downloadable Markdown. The parent explicitly limits this assignment to research and prohibits implementation or commits.

<phase_requirements>
## Phase Requirements

Descriptions quoted from [REQUIREMENTS.md](../../REQUIREMENTS.md) (approved acceptance requirements). [VERIFIED: .planning/REQUIREMENTS.md:57-58,65-66]

| ID | Description | Research support |
|---|---|---|
| TPL-01 | Users can start from reusable customer-role, PMF/pains-and-gains, assumptions/findings, and design-sprint templates. | Shared native catalog, preview and baseline creation |
| TPL-02 | Users can create reusable templates from canvas content and instantiate independently editable copies. | Capture matrix, owned images, strict preparation, receipts, identity remapping, lifecycle tests |
| ROAD-01 | Users can assemble roadmaps from ordinary canvas shapes, text, icons, arrows, and colors to communicate releases, goals, features, and status. | Ordinary editable native composition, existing object actions and styling |
| ROAD-02 | Users can start from a roadmap template and edit its ordinary canvas objects. | Now/Next/Later seed and independent copies with ordinary editing |
</phase_requirements>

## Standard Stack

Retain the installed stack and lockfile. No new dependency or upgrade is recommended. Literal declarations include `"@blocksuite/affine": "0.22.4"`, `"@blocksuite/store": "0.22.4"`, `"better-sqlite3": "13.0.3"`, `"fastify": "5.12.5"`, `"react": "^18.3.1"`, `"yjs": "13.6.31"`, `"@playwright/test": "^1.62.1"`, `"vitest": "4.1.11"`. [VERIFIED: package.json:43-73]

| Existing component | Declared version | Purpose | Evidence / currency |
|---|---|---|---|
| BlockSuite affine/store | 0.22.4 | Native models and snapshots | Registry lookup confirmed release 2025-07-01 and latest 0.22.4; authoritative API source inspected locally and in Context7 |
| Yjs | 13.6.31 | Native content, updates and personal history | Registry lookup confirmed release 2026-05-28; latest returned 13.6.33; keep project pin |
| better-sqlite3 | 13.0.3 | Transactional content/assets/receipts | Registry lookup confirmed release 2026-08-05 and latest 13.0.3; version-specific Context7 docs |
| React / Fastify | Existing declarations above | Existing UI and authenticated HTTP boundaries | Reuse current integrations; no new API introduced by research |
| Vitest / Playwright | Existing declarations above | Pure/server and real-editor validation | Existing test configuration inspected |

Registry evidence was obtained by `npm view` after the restricted-network attempt returned `ENOTFOUND`; the successful read returned the dates above. This verifies release metadata, not runtime compatibility or package legitimacy for a new install. [VERIFIED: npm view metadata probe, 2026-11-10]

**Installation:** none. Package Legitimacy Audit is not applicable to this plan recommendation because it adds no external packages. Any future added package must pass official-source discovery, the GSD legitimacy gate and registry/script inspection before installation. Existing pins are cited from the repository, not represented as a new approved registry audit.

## Architecture Patterns

### System Architecture Diagram

Recommended data flow based on approved capture/recovery behavior and existing staged-import/action boundaries. [VERIFIED: .planning/phases/10-reusable-product-and-roadmap-templates/10-UI-SPEC.md:115-143; server/boards/imports.ts:71-180; src/canvas/account/reservations.ts:355-400]

```mermaid
flowchart TD
  A[Selection or explicit whole board] --> B[Freeze native content and resolve closure]
  B --> C[Validate kinds, references and required images]
  C -->|Missing image or invalid capture| D[Blocking preview with preserved draft]
  C -->|Unsupported or external connection| E[Findings and explicit omission acknowledgement]
  C -->|Complete| F[Reviewed snapshot]
  E --> F
  F --> G[Authenticated template mutation]
  G --> H{Current source authority and revision?}
  H -->|No| D
  H -->|Yes| I[(Owned snapshot, assets and receipt)]
  I --> J[Authorized template detail]
  J --> K[Prepare fresh IDs and destination assets]
  K --> L{Destination mode}
  L -->|New board| M[Existing staged private-board publication]
  L -->|Existing board| N[Reserved single canvas insertion]
  N --> O[Document acknowledgement and original-operation reconciliation]
  I --> P[Verified backup and restore]
```

### Capture support matrix and acceptance boundary

This is a **source-supported implementation target**, not a claim of finished end-to-end support. Every supported row requires round-trip tests against the actual pinned editor before the UI advertises it. The product mapping currently uses the literal identifiers `'affine:image'`, `'affine:edgeless-text'`, `'affine:paragraph'`, `'text'`, `'affine:note'`, `'affine:frame'`, `'shape'`, `'connector'`, `'brush'`, `'group'`. [VERIFIED: src/canvas/selection-summary.ts:72-94]

| Content | Capture and instantiate recommendation | Evidence and pitfall |
|---|---|---|
| Shapes, native text, freehand | Preserve native serialized properties, ordering and geometry; instantiate fresh IDs | Native primitive serialization delegates to the model. Validate every admitted property/type and finite geometry. [VERIFIED: node_modules/@blocksuite/affine-block-root/src/edgeless/utils/clone-utils.ts:51-67] |
| Notes and formatted text blocks | Snapshot the complete admitted block subtree and restore native rich-text deltas | Transformer serializes text with `delta: value.yText.toDelta()` and restores `new Text(...)`; plain strings would lose formatting. [VERIFIED: node_modules/@blocksuite/store/src/transformer/json.ts:6-46] |
| Groups and nested groups | Recursively close over all descendants, deduplicate, then dependency-sort children before container; validate cycles and unresolved IDs | `getSortedCloneElements` adds descendants; sorter traverses group children and moves connectors after endpoints. [VERIFIED: node_modules/@blocksuite/affine-block-root/src/edgeless/utils/clone-utils.ts:27-39,95-128] |
| Frames and visually nested frames | Explicitly resolve frame content and recurse over contained frames with cycle/dedup protection. Freeze that exact closure and show included counts. Preserve frame properties through native snapshot transformation, testing each property | Official docs describe geometric association; pinned handler reads `xywh, title, background, childElementIds` and remaps known child IDs. This is evidence of selective copy behavior, not all-property fidelity. [CITED: https://github.com/toeverything/blocksuite/blob/main/docs/components/editors/edgeless-data-structure.md] [VERIFIED: node_modules/@blocksuite/affine-block-frame/src/edgeless-clipboard-config.ts:16-39] |
| Whole mind maps | Include all nodes, including collapsed descendants, hierarchy, styles and collapse flags; validate before and after remapping | Existing native-state helper derives all children; native clipboard remaps each child and parent. Literal hierarchy metadata includes `parent`, `index`, `collapsed`. [VERIFIED: src/canvas/mindmap-compatibility.ts:31-40; src/canvas/selection-summary.ts:10-15; node_modules/@blocksuite/affine-block-root/src/edgeless/clipboard/canvas.ts:40-69] |
| Selected mind-map branch | Reuse/refactor existing branch-capture semantics: include descendants, remove captured root's outside parent, preserve collapse metadata. Show scope explicitly; arbitrary partial combinations need a truthful finding if unsupported | Existing branch snapshot traverses children and removes the selected root's parent. The clipboard-specific marker is `daliMindmapBranch: 1`; exclude that transport marker from durable native content. [VERIFIED: src/canvas/mindmap-node-copy.ts:24-35,75-83,112] |
| Internal connectors and arrows | Keep when all referenced endpoints belong to the final admitted closure; remap both endpoints to new identities | Existing helper remaps `source.id` and `target.id`. [VERIFIED: node_modules/@blocksuite/affine-block-root/src/edgeless/utils/clone-utils.ts:137-147] |
| External connections | Remove the affected connector from admitted capture and disclose omission before Save supported content only; remove dependent container references consistently | Native serializer replaces omitted endpoints with absolute coordinates, and native creation falls back to the original ID. Neither behavior meets the accepted omission contract. Filter before serialization; validate zero dangling endpoints afterward. [VERIFIED: node_modules/@blocksuite/affine-block-root/src/edgeless/utils/clone-utils.ts:69-86; node_modules/@blocksuite/affine-block-root/src/edgeless/clipboard/canvas.ts:70-87; .planning/phases/10-reusable-product-and-roadmap-templates/10-UI-SPEC.md:125] |
| Images, crop and visual adjustments | Capture required pixels plus associated image-edit block; remap image reference; translate base geometry; preserve current rendering and ability to restore source | Companion flavour is `'djai:image-visual-edit'`; properties include `imageId`, `sourceId`, `processedSourceId`, `brightness`, `contrast`, crop and base geometry. Standard image capture alone misses that relationship. [VERIFIED: src/canvas/image-visual-edits.ts:23-45; src/canvas/account/import-identities.ts:14-23] |
| Linked/synced documents, embeds, attachments and unknown extensions | Begin outside the advertised allowlist. List kind/count and require explicit omission acknowledgement for mixed captures; all-unsupported captures block saving. Admit later only with native fidelity and security tests | Approved UI requires supported kinds, warnings and blocking serialization/image failure. This is a proposed support boundary, not evidence that these models are technically impossible. [VERIFIED: .planning/phases/10-reusable-product-and-roadmap-templates/10-UI-SPEC.md:121-127] |

Use all stored canvas content for whole-board capture, not the export renderer's visibility projection. For selected containers, closure is explicit and frozen; no later implicit expansion. Capture from a stable model snapshot before asynchronous pixel reads so collaborator edits cannot mix two revisions. Render thumbnails from the sanitized captured content, excluding comment/voting/timer overlays. Required assets block publication if absent; thumbnails may fail independently. [VERIFIED: .planning/phases/10-reusable-product-and-roadmap-templates/10-UI-SPEC.md:121-127; src/canvas/selection-summary.ts:18-23]

### Component responsibilities and proposed organization

The following are proposed modules, not claims about existing filesystem paths: a shared template envelope/validator; a canvas capture adapter; a detached preparation/identity-remap adapter; a catalog; a private API/repository; a minimal pending-operation store; gallery/capture/management surfaces; and backup-contract tests. Keep them separate so built-in content, capture policy and durable lifetime can be verified independently. Existing integration seams are documented in the source evidence above. [ASSUMED: proposed module decomposition, A1]

### Strict preparation, insertion and Undo

1. Freeze capture and use a new clone for every conversion. The native clipboard converter mutates supplied records, so cached immutable templates must never be passed by shared reference. [VERIFIED: node_modules/@blocksuite/affine-block-root/src/edgeless/clipboard/command.ts:111-116; node_modules/@blocksuite/affine-block-root/src/edgeless/clipboard/canvas.ts:24-99]
2. Resolve images and validate all references before touching the destination. Prefer a detached temporary native store/host to run asynchronous transformations and validate reconstructed content; then produce a complete insertion delta against an exact destination baseline with fresh globally unique identities. Prove that this delta merges only newly created content, uses the established local history origin and triggers no deferred mutation outside its action. Treat this as an implementation experiment with a release gate. [ASSUMED: atomic insertion technique to prove, A2]
3. Enter the existing creation reservation/action scope for the final synchronous mutation, recheck destination/account/epoch, and apply once. The current action wrapper acquires creation scope, opens a personal capture session, awaits work, waits for sync and releases. Expose/use that seam rather than layering a second UndoManager. [VERIFIED: src/canvas/account/reservations.ts:355-400]
4. One history entry is distinct from atomic visible/server state. Do all fallible asynchronous work before the final write. If a new server insertion endpoint is needed for atomic assets + document + receipt, integrate the existing native footprint/reservation/history checks; do not bypass them. Existing document admission imports `applyNativeUpdate`, `admitsHistoryInverse` and `recordNativeAction`. [VERIFIED: server/boards/documents.ts:1-4]
5. New boards establish a baseline with empty undo history after complete publication. Existing-board insertions retain prior history and isolate one new action; never call the built-in seeder's resetHistory on an existing board. [VERIFIED: src/boards/templates.ts:179-181; src/canvas/account/personal-history.ts:33-59]
6. Persist the exact insertion operation identity before commit and associate its receipt with inserted IDs. Refresh/status recovery must discover original IDs, never regenerate or reapply a second delta. Validate a different account, board, epoch or revision cannot adopt that intent. [VERIFIED: .planning/phases/10-reusable-product-and-roadmap-templates/10-UI-SPEC.md:117,139-143]

### Versioned envelope and current authorization

Recommended envelope fields are a schema version, pinned serializer compatibility version, normalized native objects, bounds, asset manifest and content digest. Keep a separate template revision for optimistic concurrency; schema format and user revision are different concepts. Reject future/unsupported formats before rendering or materialization; migrations create validated copies. These names are proposed, not existing public API/type constants. [ASSUMED: proposed envelope, A3]

Use creator identity on list/detail/media/status/mutation queries. Check capture source write authority during commit, and template creator scope during every mutation. New-board capability remains global; source ownership never manufactures it. Current board authorization explicitly preserves the Owner exception via `if (member!.systemRole === 'viewer' && board.role !== 'owner') board.role = 'viewer'`. [VERIFIED: server/boards/routes.ts:30-40]

Bind immutable mutation identity to actor, operation kind, target, expected template revision, source authorization context, recovery epoch and digest. Same operation with different semantics conflicts. Update content/asset ownership/revision/receipt in one synchronous database transaction after validation. Recheck permission after any awaited work. Existing receipts are actor-scoped and reauthorize resource data; completed deletion can return only its minimal acknowledgement. [VERIFIED: server/boards/routes.ts:55-73; server/boards/blobs.ts:127-141] [CITED: https://github.com/wiselibs/better-sqlite3/blob/v13.0.3/docs/api.md]

## Durable Storage Decision — D10-S1 (mandatory approval gate)

**Status: recommendation, not approved by the product/UI approvals.** The UI explicitly reserves receipt lifetime, asset cleanup and backup decisions for technical approval. The parent must obtain a concrete disposition before dependent implementation. [VERIFIED: .planning/phases/10-reusable-product-and-roadmap-templates/10-UI-SPEC.md:139-141]

### Recommended contract for approval

- Store creator-private template metadata, current versioned native content and owned image bytes in the existing SQLite durability/backup domain, with no source-board foreign-key dependency for confirmed captures. Copy image bytes into destination-board ownership when instantiated; content hashes may stay identical, while ownership/lifetime are independent.
- Keep only current template content in live storage. Replacement atomically publishes new content/assets and removes superseded unreferenced template bytes; deletion removes live metadata/content/media. Previously instantiated boards retain their own objects and bytes. Do not promise historical template rollback or physical secure erasure of database pages/WAL.
- Retain minimal operation digest/outcome tombstones for the account's lifetime, including after template deletion, with no names, captured content or image bytes in terminal receipts. Preserve operation kind, actor scope, target identity, expected revision/epoch, semantic digest and minimal result identity. Account deletion must also clean these records if/when that capability is introduced; do not invent an account-deletion UI in this phase.
- Keep unsent captures in memory only. Before submission persist a minimal account-scoped pending record sufficient to look up the original operation and destination, not the entire capture or pixels. A reload may recover outcome without recovering an unsent draft. Clear terminal local records after acknowledged resolution; sign-out/account changes make old-account records inaccessible and clear rendered data. An unresolved record cannot be silently dropped to enable a replacement request.
- If upload staging is necessary, use server-issued expiring stages and retain terminal expiry tombstones; proposed staging lifetime is 24 hours. Expiry means abandoned preparation and is never evidence that a previously committed request did not apply. A deliberate new operation requires definitive fenced non-application. Never recreate an expired stage using the old operation ID.
- Include new schema, live assets, minimal receipts and any staging in verified backups/restores. Deleted/replaced content may remain in older backup sets until the existing configured retention expires. Preserve the existing cadence, backup-age write fence and restore-epoch rules; do not claim operator deployment acceptance.

All six bullets are **[ASSUMED: proposed retention/storage contract, A4]** and require user approval. In particular, account-lifetime receipts and 24-hour staging are recommendations, not inherited policy.

### Concrete alternatives

| Option | Consequence | Recommendation |
|---|---|---|
| Existing SQLite + minimal account-lifetime receipts | Atomic content/assets/receipt publication and one backup domain; ongoing small receipt growth | Recommended, subject to explicit approval |
| Existing SQLite + bounded receipt retention | Lower retained metadata; requires server-issued operation generations/expiry fences and durable anti-replay tombstones or an equivalent monotonic high-watermark | Viable only with an approved exact lifetime and executable proof that an absent/expired receipt never permits duplicate replay |
| Separate object storage for template pixels | Can move large media growth outside SQLite; introduces a second backup/deletion consistency domain and orphan reconciliation | Defer unless capacity evidence requires it |

These are proposed tradeoffs, not measured capacity claims. [ASSUMED: storage alternatives, A4]

### Existing evidence that makes this consequential

The current database policy requires literal `journal_mode = WAL` and `synchronous = FULL` for persistent storage. Blob rows are owned by boards with `REFERENCES boards(id) ON DELETE CASCADE`; simply pointing a template at that storage would tie it to the source board. [VERIFIED: server/storage/database.ts:5-17; server/boards/blobs.ts:105]

The backup verifier declares `BACKUP_DATABASE_VERSION = 14`, checks an exact migration chain and rejects any table-set mismatch. New tables require a coordinated new migration/version and validation, integrity/count rules, older-backup compatibility and restoration tests. [VERIFIED: server/storage/backup-validation.ts:11-12,125-137]

Current backup defaults are exactly `{ intervalMs: 900_000, retentionDays: 30, alertAgeMs: 2_700_000, maxAgeMs: 3_600_000 }`. Config accepts `retentionDays: integer('DALI_BACKUP_RETENTION_DAYS', 30, 30, 36500)`. Therefore 30 days is the current default/minimum, not a promise that every operator deletes at exactly 30 days. [VERIFIED: server/storage/backup-scheduler.ts:8,19-22]

## Don't Hand-Roll

| Problem | Use instead | Rationale and evidence |
|---|---|---|
| Rich text and native object serialization | Pinned native model/transformer representations with strict admitted schema | Native text deltas preserve formatting; custom plain-text conversion discards it. [VERIFIED: node_modules/@blocksuite/store/src/transformer/json.ts:13-17,40-46] |
| Undo history and concurrent inverse authorization | Existing reservation/personal-history/footprint mechanisms | They scope actions and native inverse handling. [VERIFIED: src/canvas/account/reservations.ts:355-405; src/canvas/account/personal-history.ts:11-29] |
| Image safety and content hashes | Existing image validation and hash functions | Existing persisted-image check verifies bytes, MIME and hash identity. [VERIFIED: server/boards/blobs.ts:86-100] |
| Backups | Existing verified backup publication and restore pipeline | Publication validates the completed SQLite copy before digest/manifest/completion markers. [VERIFIED: server/storage/backup.ts:35-59] |
| Auth/session/CSRF | Existing session and mutation admission | Existing write routes call mutation and expected-member checks and revalidate inside commit. [VERIFIED: server/boards/actions.ts:26-35; server/boards/blobs.ts:127-141] |

## Runtime State Inventory

This phase includes an additive storage migration. Source and local fixture mechanisms were inspected; operator systems were not queried. Recommendations below do not assert an empty production inventory. [VERIFIED: server/storage/database.ts:29-39; server/storage/backup-validation.ts:125-137]

| Category | Evidence / known state | Required action |
|---|---|---|
| Stored data | Existing schema ledger, board-owned blobs, document and operation records | Add tables transactionally after D10-S1; preserve existing records; test upgrade from populated prior schema |
| Live service config | Existing backup retention/cadence and durable-write fence; operator values unobserved | Reuse existing contract after approval; document backup inclusion; avoid inventing deployed settings |
| OS registrations | No OS registration changes in proposed architecture; actual operator registrations unobserved | No rename/re-registration planned |
| Secrets/env | No new secrets or variable renames proposed; real configuration unobserved | Reuse generic identity/storage interfaces |
| Build artifacts / installed packages | Existing pinned dependencies and compiled server/UI pipeline | Rebuild through current scripts; no package upgrade planned |

## Common Pitfalls

- **Blank seeding mistaken for capture support:** three primitive constructors do not preserve arbitrary selected objects. Require each advertised kind's rich round trip. [VERIFIED: src/boards/templates.ts:11-34,129-176]
- **False atomicity from one Undo:** native paste awaits block creation and can continue after individual failures. Stage/validate before a synchronous visible commit; test no partial objects on every preparation failure. [VERIFIED: node_modules/@blocksuite/affine-block-root/src/edgeless/clipboard/command.ts:88-145]
- **Formatted frame titles or styles lost:** frame paste copies a selected property list. Compare complete admitted properties before/after. [VERIFIED: node_modules/@blocksuite/affine-block-frame/src/edgeless-clipboard-config.ts:16-39]
- **Hidden mind-map content omitted:** export visibility differs from stored hierarchy. Count and capture collapsed descendants. [VERIFIED: src/canvas/selection-summary.ts:10-23; src/canvas/mindmap-node-copy.ts:25-35]
- **Crop/adjustments flattened:** capturing processed image alone loses source restoration/edit state. Include companion block and both required pixel identities. [VERIFIED: src/canvas/image-visual-edits.ts:28-61]
- **Receipt absence interpreted as failure:** uncertainty, expired intent and restored epochs require explicit reconciliation/fencing; no new operation merely because lookup is unknown. [VERIFIED: .planning/phases/10-reusable-product-and-roadmap-templates/10-UI-SPEC.md:139-143]
- **Backup breaks after migration:** verifier rejects extra tables until the contract is expanded. Pair migration with restore/validation coverage. [VERIFIED: server/storage/backup-validation.ts:125-137]
- **Private media leaks through preview:** use creator-scoped authenticated reads and account-generation guards; revoke preview URLs after scope loss. Approved UI requires this lifecycle. [VERIFIED: .planning/phases/10-reusable-product-and-roadmap-templates/10-UI-SPEC.md:141-145]

## Code Examples

Verified public library pattern: `stopCapturing` isolates adjacent operations, while tracked origins control which changes enter personal history. Use the project's existing capture scope in implementation, not this standalone manager. [CITED: https://github.com/yjs/docs/blob/main/api/undo-manager.md]

```ts
// Illustration only; document, scope and origin are supplied by the application.
const history = new Y.UndoManager(scope, { trackedOrigins: new Set([origin]) });
history.stopCapturing();
document.transact(() => applyPreparedContent(), origin);
history.stopCapturing();
```

The apply function above is proposed pseudocode, not an existing API. [ASSUMED: A2]

Verified database pattern: a synchronous callback commits on return and rolls back on exception; asynchronous preparation belongs outside it. [CITED: https://github.com/wiselibs/better-sqlite3/blob/v13.0.3/docs/api.md]

```ts
// Proposed application operations, not existing repository API names.
const prepared = await validateAndPrepareCapture(input);
const commit = database.transaction(() => {
  revalidateActorSourceAndRevision();
  persistOwnedContentAndImages(prepared);
  return persistExactOperationReceipt();
});
const result = commit();
```

These application function names express the recommended boundary and require implementation after D10-S1. [ASSUMED: A3, A4]

## State of the Art

| Earlier/local approach | Recommended phase behavior | Evidence |
|---|---|---|
| New-store primitive seeding | Shared strict native-content adapter for capture and both destination modes | Existing seeder explicitly resets baseline history. [VERIFIED: src/boards/templates.ts:179-181] |
| Clipboard best-effort conversion | Exact supported-kind validation and blocking preparation failures | Native converter skips missing config/failed creations. [VERIFIED: node_modules/@blocksuite/affine-block-root/src/edgeless/clipboard/command.ts:93-120] |
| Generic current documentation examples | Inspect pinned APIs before coding | Context7 examples describe Job/collection, while installed workspace uses `new Transformer({ schema, middlewares, blobCRUD, docCRUD })`. [CITED: https://github.com/toeverything/blocksuite/blob/main/docs/guide/data-synchronization.md] [VERIFIED: src/canvas/account/board-workspace.ts:186-196] |

No dependency deprecation or required upgrade was established by this research.

## Environment Availability

| Dependency | Observed availability | Evidence / fallback |
|---|---|---|
| Node / npm | v26.13.0 / 11.20.0 | Version probes; existing native modules loaded by the bounded unit suite |
| Pinned editor source | Available locally | Inspected serializer, transformer, frame and mind-map implementations |
| Context7 | Available | Three resolved libraries and focused queries completed |
| npm registry | Readable via approved network-enabled read | Initial restricted attempt failed DNS; subsequent metadata requests succeeded |
| Vitest | 4.1.11, runnable | Three existing unit suites passed, 21 tests |
| Browser harness | Configured; no browser launched in research | Real-editor verification remains execution work |
| Operator backup destination | Unobserved | Use existing synthetic backup fixtures; retain operator acceptance deferral |

Availability statements above derive from this session's tool probes and source reads. [VERIFIED: research probes, 2026-11-10]

## Validation Architecture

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

## Security Domain

Security enforcement is treated as enabled by the research contract. Use version-qualified ASVS references: the current official stable release is **5.0.0**, and its authentication/authorization chapter numbers differ from older templates. [CITED: https://asvs.owasp.org/] [CITED: https://github.com/OWASP/ASVS/blob/master/5.0/en/0x15-V6-Authentication.md] [CITED: https://github.com/OWASP/ASVS/blob/master/5.0/en/0x17-V8-Authorization.md]

| Applicable control area | Application-specific recommendation | Source |
|---|---|---|
| ASVS 5 V6 Authentication | Reuse authenticated member/session boundary on all private content/media/receipts | [CITED: https://github.com/OWASP/ASVS/blob/master/5.0/en/0x15-V6-Authentication.md] |
| ASVS 5 V8 Authorization | Enforce creator scope and current source/destination capabilities at the service layer, including late commit checks | [CITED: https://github.com/OWASP/ASVS/blob/master/5.0/en/0x17-V8-Authorization.md] |
| Session lifecycle | Apply existing account-generation and sign-out invalidation; no stale preview/result crosses account | [VERIFIED: src/canvas/account/board-workspace.ts:198-203,226-237] |
| Input/file validation | Allowlisted bounded native schema, depth/count/geometry checks, PNG/JPEG validation and content hashes; no arbitrary URL fetches or executable embeds | [VERIFIED: server/boards/blobs.ts:12-24,86-100; server/boards/documents.ts:16-23] |
| Cryptographic integrity | Reuse platform hashing and existing asset identities; do not implement new cryptography | [VERIFIED: server/boards/blobs.ts:1,14-15] |

Threat-model recommendations: prevent cross-account object access and leaked thumbnails (information disclosure), semantic operation-ID reuse and stale revisions (tampering), oversized/deep/cyclic payloads (denial of service), and operation replay after restore (tampering/repudiation). Apply current authorization, strict validation, immutable digests and recovery-epoch fencing. These are phase threat hypotheses to verify, not a compliance certification. [ASSUMED: threat model, A5]

## Assumptions Log

| ID | Assumption / proposed decision | Risk and disposition |
|---|---|---|
| A1 | Proposed module/test decomposition and filenames | Planner may refine routine ownership; preserve behavioral coverage |
| A2 | Detached preparation can yield a complete synchronous insertion with exact native history semantics | Mandatory real-editor spike/round-trip proof before dependent integration; if it fails, surface a concrete alternative without weakening one-Undo/atomic preparation |
| A3 | Versioned native envelope and semantic digest design | Validate exact native props and compatibility in implementation; expose no assumed wire constants as existing definitions |
| A4 | D10-S1 storage, minimal account-lifetime receipts, 24-hour staging, cleanup and backup inclusion | **Consequential user confirmation required before dependent implementation** |
| A5 | Phase threat model | Planner/security review turns hypotheses into executable negative cases |

## Open Questions

1. **D10-S1 approval:** choose the concrete recommended contract or an explicit alternative; existing product/UI authorization does not answer the retention/lifetime question.
2. **Atomic insertion proof:** source confirms reusable components, not detached-to-live integration correctness. Start with a bounded real-editor experiment covering groups, frames, mind maps, rich text and images; record results before claiming support.
3. **Server payload bounds:** reuse existing image/document ceilings as initial upper compatibility limits, then choose bounded template transport/staging consistent with them. Existing limits are exactly `IMAGE_LIMITS = { bytes: 16 * 1024 * 1024, pixels: 16_000_000, dimension: 8192, boardBytes: 256 * 1024 * 1024 }` and `DOCUMENT_LIMITS = { update: 8 * 1024 * 1024, vector: 64 * 1024, objects: 10000 }`. Reusing these does not establish a measured template account quota. [VERIFIED: server/boards/blobs.ts:13; server/boards/documents.ts:16]

## Sources and Research Method

- BlockSuite official source/documentation ([https://github.com/toeverything/blocksuite](https://github.com/toeverything/blocksuite)), retrieved via Context7 `/toeverything/blocksuite`; pinned installed implementations inspected for actual API behavior. Generic current examples were not substituted for pinned signatures.
- Yjs UndoManager documentation ([https://github.com/yjs/docs/blob/main/api/undo-manager.md](https://github.com/yjs/docs/blob/main/api/undo-manager.md)), retrieved via Context7 `/yjs/docs`.
- better-sqlite3 13.0.3 API documentation ([https://github.com/wiselibs/better-sqlite3/blob/v13.0.3/docs/api.md](https://github.com/wiselibs/better-sqlite3/blob/v13.0.3/docs/api.md)), retrieved via version-specific Context7.
- OWASP ASVS ([https://asvs.owasp.org/](https://asvs.owasp.org/)), current version and official control chapters checked.
- Repository source citations beside findings establish code behavior; `[VERIFIED]` here means inspected source or observed probe, not a completed feature acceptance test.

The research-plan seam chose Context7 for all three library questions. The classify-confidence seam returned **MEDIUM** for Context7, including the verified option; external library findings retain that tier. Graph context was disabled. Agent-skills query returned no configured skill entries. No project skill directories were discovered. Cache-store attempts failed with `EPERM` at the user-scoped cache directory; no cache success is claimed, and no host paths are preserved in this public artifact. [VERIFIED: research initialization and cache probes, 2026-11-10]

## Metadata

| Area | Confidence | Limit |
|---|---|---|
| Existing stack and code seams | MEDIUM | Direct source/registry evidence, no new package install or compatibility guarantee |
| Capture support target | MEDIUM | Native mechanisms inspected; real-editor matrix is an implementation gate |
| Durable lifetime contract | LOW until approved | Explicit proposed decision D10-S1 |
| Pitfalls | MEDIUM | Direct counterexamples in native paste, image companions and exact-schema backup validation |

**Research date:** 2026-11-10. **Refresh:** before implementation if pinned dependencies or the inspected integration files change. **Commit:** intentionally not performed under the parent assignment. Research is ready for planning with D10-S1 represented as a mandatory prerequisite to dependent execution.
