# Phase 10: Reusable Product and Roadmap Templates - Context

**Gathered:** 2026-11-10
**Status:** Ready for UI contract and planning

<domain>
## Phase Boundary

Deliver TPL-01, TPL-02, ROAD-01 and ROAD-02: reusable product exercises and roadmap compositions made from independently editable canvas content. Roadmaps use ordinary canvas objects. Task/date-driven Gantt widgets belong to a later phase.
</domain>

<decisions>
## Implementation Decisions

### Creating and using templates
- **D-01:** Create a new board from a template or insert one into an existing writable board.
- **D-02:** Save selected objects as a template; offer the whole board when nothing is selected. Show a preview before saving.
- **D-03:** Insert into an empty visible area where possible, select the inserted objects, and allow one Undo to remove the insertion.
- **D-04:** Use one compact gallery with Built-in and My templates tabs, previews, names and search.
- **D-05:** Each inserted copy remains independently editable.

### Ownership and sharing
- **D-06:** Saved templates are private to their creator. Sharing reusable templates with others is deferred.
- **D-07:** Owners and Editors can save templates from boards they can edit. System-wide Viewers cannot create templates; retain the existing Owner exception for their previously created boards. This does not grant permission to create new boards.
- **D-08:** The creator can rename, replace saved content after preview, or delete a personal template. Changes affect future insertions only.
- **D-09:** Capture a standalone copy of content and required images. Later source-board edits or deletion do not alter the template. Template deletion does not alter instantiated boards.

### Content and reliability
- **D-10:** Provide customer-role, PMF/pains-and-gains, assumptions/findings, design-sprint and roadmap templates, using clearly labeled sections, short instructions and a few editable synthetic examples.
- **D-11:** Roadmap starts with Now / Next / Later columns and editable cards for goals, features, releases and status, all ordinary canvas objects.
- **D-12:** Preserve supported canvas objects, text formatting, connections within the captured selection and required images. Exclude comments, drafts, participant/access data, timers and voting state. Show unsupported objects or external connections in the preview before saving.
- **D-13:** Require connectivity to save or update personal templates. Preserve the capture preview and entered details after failure while the dialog remains open. Reconcile uncertain requests before allowing retry so one action cannot create duplicate templates or insertions. Do not automatically queue submission on reconnection.

### Storage and recovery — approved 2026-11-11 (D10-S1)
- Use the existing SQLite and verified backup domain for private snapshots and independently owned images.
- Remove superseded/deleted live template payloads while preserving instantiated boards and existing point-in-time backup retention.
- Retain minimal operation identities, digests and outcomes for the account lifetime, excluding captured content, names and image bytes from completed receipts.
- Keep unsent captures in memory and only minimal submitted-operation recovery records locally.
- If upload staging is required, expire abandoned stages after 24 hours with durable anti-replay fencing.
- All six detailed D10-S1 bullets in 10-RESEARCH.md are explicitly approved; continue research, planning and implementation without repeating this gate.

### the agent's Discretion
- Routine implementation and styling choices within these decisions, established Dali design tokens and existing authorization/recovery invariants.
- Technical support boundaries must be researched and exposed truthfully in preview; no silent loss of unsupported content.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/boards/templates.ts` contains a built-in catalog and `applyBoardTemplate`, which instantiates ordinary text, shapes and sticky notes into a new store.
- Existing board creation, import, duplication, image persistence and permission checks provide integration points; extend only after inspecting their current contracts.

### Established Patterns
- Existing creators retain board Owner privileges; global Viewers remain unable to create new boards.
- Reconcile uncertain operations before permitting another request; save indicators require server acknowledgement.
- Use compact controls, existing violet design tokens, accessible icons/tooltips and responsive surfaces.

### Integration Points
- Board library creation and canvas insertion entry points, selection capture and undo history, authenticated private storage, and independent image ownership.
- Preserve existing board recovery, access-loss and copy semantics while excluding collaboration state from templates.
</code_context>

<specifics>
## Specific Ideas

The user explicitly accepted all twelve recommendations across the three discussion areas. Preserve the compact visual language refined in prior phases and perform the required Impeccable visual UX audit before closure. UI contract approval and durable-storage decisions remain separate gates where required.
</specifics>

<deferred>
## Deferred Ideas

- Sharing personal templates with other internal users.
- Existing deferred issues and native checks remain under their recorded backlog dispositions; Phase 10 does not close them.
</deferred>
