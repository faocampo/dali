# Phase 7: Entity Comments — Approved Discussion

**Started:** 2026-10-21
**Status:** All three areas approved. Final lifecycle recommendations accepted on 2026-10-23; see 07-CONTEXT.md for the consolidated planning contract.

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
| 3 | Read and reply | Open a compact right-side panel showing the selected object's single discussion thread (as amended by area 2). |
| 4 | Canvas markers | Show one small badge per object indicating its open thread and provide a toggle to hide markers. Area 2 limits the open-thread count to at most one. |

## Area 2 of 3: Conversation behavior — approved

On 2026-10-23 the user chose “single thread per object” for item 1 and answered “ok” to items 2–4. The single-thread decision supersedes the earlier multiple-thread proposal and makes the object panel singular.

| # | Decision | Accepted behavior |
|---|---|---|
| 1 | Threads and replies | One discussion thread per object, with replies in chronological order. |
| 2 | Comment formatting | Multiline plain text with clickable links. |
| 3 | Editing and deleting | Authors with current writing permission can edit/delete their own messages. Board Owners can delete any message. Preserve existing replies with a Comment deleted placeholder when needed. |
| 4 | Resolving discussions | Any Owner or Editor can resolve or reopen a thread. Hide resolved threads by default and provide a filter to view them. |

## Area 3 of 3: Object lifecycle and collaboration — approved

The user explicitly accepted all four recommendations on 2026-10-23. The recommendation column below records the accepted behavior; alternatives are retained only as discussion history.

| # | Decision | Recommendation | Alternative |
|---|---|---|---|
| 1 | Deleting an object | Hide its conversation and retain it so undoing the deletion restores both the object and its comments. | Permanently remove its comments with the object. |
| 2 | Duplicating objects or boards | Ordinary duplicates start with a fresh conversation. Recovery downloads and recovery forks preserve available comments with their original authorship. | Include the existing conversation in ordinary duplicates too. |
| 3 | Incoming replies | Update the conversation live. Preserve reading position and draft; show a New replies indicator when reading older messages. | Automatically scroll to every new reply. |
| 4 | Connection loss | Preserve the draft locally for the same account. Once connectivity and writing permission return, let the user explicitly send it. | Queue submitted messages for automatic delivery after reconnection and permission checks. |

All areas are resolved. 07-CONTEXT.md consolidates the twelve accepted decisions for UI design, research and planning.

## Existing code insights

- [selection-summary.ts](../../../../src/canvas/selection-summary.ts) (object identifiers, selectable kinds and mind-map visibility) provides stable entity identities and labels for attachment.
- [ObjectContextMenu.tsx](../../../../src/canvas/ObjectContextMenu.tsx) (selection-aware right-click and keyboard actions) and the contextual toolbar provide existing comment entry points.
- [presence.ts](../../../../src/canvas/account/presence.ts) (authorized live overlays and canvas-coordinate mapping) shows how markers can follow the native viewport.
- [routes.ts](../../../../server/boards/routes.ts) (effective board capabilities, account checks and durable write admission) defines the existing authorization boundary to preserve.

Persistence and transport choices belong to research after the product decisions are accepted.
