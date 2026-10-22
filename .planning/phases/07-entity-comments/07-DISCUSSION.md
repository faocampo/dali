# Phase 7: Entity Comments — Discussion in Progress

**Started:** 2026-10-21
**Status:** Area 1 approved on 2026-10-22. Awaiting user decisions for area 2 of 3; later recommendations remain proposals.

## Boundary and prior decisions

Deliver COMMENT-01: authorized participants add and read comments attached to a specific canvas entity; moving that entity and reopening the board preserves its comments and attachment.

Carry forward the existing effective Owner/Editor/Viewer roles, account isolation, fresh authorization, durable acknowledgments and explicit recovery choices. Owners and Editors may write; Viewers remain read-only. Existing creators retain Owner privileges. The compact logo-derived design system, contextual object controls and avatar/tooltips remain established UI preferences.

Phase 6 is accepted within its recorded scope. Native browser/touch follow-up remains backlog 999.13. Phase 5 acceptance remains deferred in backlogs 999.9–999.12.

## Area 1 of 3: Placement and visibility — approved

The user answered “all approved” on 2026-10-22, accepting all four recommendations presented for this area.

| # | Decision | Accepted behavior |
|---|---|---|
| 1 | Add a comment | Select one object, then use a comment button in its toolbar or Add comment in its right-click menu. |
| 2 | Eligible objects | Any individually selectable object, including images, connectors, frames, groups and mind-map topics. A frame/group comment belongs to that container. |
| 3 | Read and reply | Open a compact right-side panel showing the selected object's discussion threads. |
| 4 | Canvas markers | Show one small badge per object with the number of open threads and provide a toggle to hide markers. |

## Area 2 of 3: Conversation behavior — proposed

These recommendations were presented after area 1 approval and await a separate user response.

| # | Decision | Recommendation | Alternative |
|---|---|---|---|
| 1 | Threads and replies | Allow multiple discussion threads on each object. Keep replies in chronological order within each thread. | One conversation per object. |
| 2 | Comment formatting | Multiline plain text with clickable links. | Also include bold, italic and lists. |
| 3 | Editing and deleting | Authors with current writing permission can edit/delete their own messages. Board Owners can delete any message. Preserve existing replies with a Comment deleted placeholder when needed. | Only authors can delete their messages. |
| 4 | Resolving discussions | Any Owner or Editor can resolve or reopen a thread. Hide resolved threads by default and provide a filter to view them. | Only the thread author or board Owner can resolve/reopen. |

## Remaining discussion area

3. Object lifecycle and collaboration: deleted/copied anchors, incoming updates and interrupted comment submission.

Resolve each area before writing the final CONTEXT.md or preparing implementation plans. Only area 1 is currently accepted.

## Existing code insights

- [selection-summary.ts](../../../src/canvas/selection-summary.ts) (object identifiers, selectable kinds and mind-map visibility) provides stable entity identities and labels for attachment.
- [ObjectContextMenu.tsx](../../../src/canvas/ObjectContextMenu.tsx) (selection-aware right-click and keyboard actions) and the contextual toolbar provide existing comment entry points.
- [presence.ts](../../../src/canvas/account/presence.ts) (authorized live overlays and canvas-coordinate mapping) shows how markers can follow the native viewport.
- [routes.ts](../../../server/boards/routes.ts) (effective board capabilities, account checks and durable write admission) defines the existing authorization boundary to preserve.

Persistence and transport choices belong to research after the product decisions are accepted.
