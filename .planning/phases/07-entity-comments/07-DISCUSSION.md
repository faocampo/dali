# Phase 7: Entity Comments — Discussion in Progress

**Started:** 2026-10-21
**Status:** Awaiting user decisions for area 1 of 3. Recommendations below are proposals, not accepted requirements.

## Boundary and prior decisions

Deliver COMMENT-01: authorized participants add and read comments attached to a specific canvas entity; moving that entity and reopening the board preserves its comments and attachment.

Carry forward the existing effective Owner/Editor/Viewer roles, account isolation, fresh authorization, durable acknowledgments and explicit recovery choices. Owners and Editors may write; Viewers remain read-only. Existing creators retain Owner privileges. The compact logo-derived design system, contextual object controls and avatar/tooltips remain established UI preferences.

Phase 6 is accepted within its recorded scope. Native browser/touch follow-up remains backlog 999.13. Phase 5 acceptance remains deferred in backlogs 999.9–999.12.

## Area 1 of 3: Placement and visibility — proposed

| # | Decision | Recommendation | Alternative |
|---|---|---|---|
| 1 | Add a comment | Select one object, then use a comment button in its toolbar or Add comment in its right-click menu. | A dedicated comment tool that picks an object. |
| 2 | Eligible objects | Any individually selectable object, including images, connectors, frames, groups and mind-map topics. A frame/group comment belongs to that container. | Begin with notes, shapes, text and images only. |
| 3 | Read and reply | Open a compact right-side panel showing the selected object's discussion threads. | Open a small popup beside the object. |
| 4 | Canvas markers | Show one small badge per object with the number of open threads and provide a toggle to hide markers. | Show badges only when their object is selected. |

## Remaining discussion areas

2. Conversation behavior: separate threads/replies, comment formatting, authorship actions and resolution.
3. Object lifecycle and collaboration: deleted/copied anchors, incoming updates and interrupted comment submission.

Resolve each area before writing the final CONTEXT.md or preparing implementation plans. No Phase 7 product decisions have yet been accepted.

## Existing code insights

- [selection-summary.ts](../../../src/canvas/selection-summary.ts) (object identifiers, selectable kinds and mind-map visibility) provides stable entity identities and labels for attachment.
- [ObjectContextMenu.tsx](../../../src/canvas/ObjectContextMenu.tsx) (selection-aware right-click and keyboard actions) and the contextual toolbar provide existing comment entry points.
- [presence.ts](../../../src/canvas/account/presence.ts) (authorized live overlays and canvas-coordinate mapping) shows how markers can follow the native viewport.
- [routes.ts](../../../server/boards/routes.ts) (effective board capabilities, account checks and durable write admission) defines the existing authorization boundary to preserve.

Persistence and transport choices belong to research after the product decisions are accepted.
