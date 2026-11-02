# Phase 7: Entity Comments - Context

**Gathered:** 2026-10-23
**Status:** Ready for planning

<domain>
## Phase Boundary

Deliver COMMENT-01: authorized participants can add and read persistent comments attached to a specific canvas entity. Comments remain attached when the entity moves and when the board reopens. Extend the existing authenticated, durable collaborative canvas within its accepted access and recovery rules.
</domain>

<decisions>
## Implementation Decisions

### Placement and visibility
- **D-01:** Select one object and add a comment from its contextual toolbar or right-click menu.
- **D-02:** Support any individually selectable object, including images, connectors, frames, groups and mind-map topics. Comments on a frame or group belong to that container.
- **D-03:** Read and reply in a compact right-side panel for the selected object's conversation.
- **D-04:** Show one small badge per object indicating its open thread, with a toggle to hide markers. The accepted single-thread model limits the open-thread count to one.

### Conversation behavior
- **D-05:** Exactly one discussion thread per object; replies appear chronologically. The user's explicit single-thread choice supersedes the multiple-thread proposal.
- **D-06:** Support multiline plain text with clickable links.
- **D-07:** Authors with current writing permission can edit/delete their own messages. Board Owners may delete any message. Preserve existing replies using a Comment deleted placeholder when needed.
- **D-08:** Any Owner or Editor can resolve or reopen a thread. Resolved threads are hidden by default and available through a filter.

### Object lifecycle and collaboration
- **D-09:** Deleting an object hides its conversation while retaining it so undo restores both object and comments.
- **D-10:** Ordinary object and board duplicates start with fresh conversations. Recovery downloads and recovery forks preserve available comments and original authorship.
- **D-11:** Incoming replies update live while preserving reading position and drafts. Show New replies when the user is reading older messages.
- **D-12:** Connection loss preserves the draft locally for the same account. After connectivity and writing permission return, the user explicitly sends it.

### Prior decisions carried forward
- Effective Owners and Editors can write; Viewers remain read-only and can read authorized comments. Existing creators retain Owner privileges. Recheck current authority on every protected operation.
- Preserve account isolation, session expiry and revocation handling, durable acknowledgments and the existing explicit recovery/fork choices. Losing access must hide protected content, including comment state.
- Existing first-action reservation rules govern conflicting mutations. Planning must reconcile comment edits and object lifecycle actions with those rules without broadening mutation privileges.
- Preserve the compact logo-derived design system and existing keyboard/accessibility conventions.

### Agent discretion and research obligations
Choose persistence, transport, stable anchor representation, schemas, UI measurements and routine copy within these outcomes. Investigate group/ungroup, mind-map visibility, object deletion/undo, single-thread creation races, message conflicts, uncertain submission receipts, imports and recovery archives. Preserve user intent through failures without duplicate publication or automatic draft submission. Surface consequential ambiguity rather than silently changing the approved behavior.
</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/canvas/selection-summary.ts` maps stable native object identifiers, kinds and mind-map visibility.
- `src/canvas/ObjectContextMenu.tsx` and contextual toolbar integration provide object actions and keyboard entry points.
- `src/canvas/account/presence.ts` provides native viewport coordinate mapping and authorized live overlays.

### Established Patterns
- Effective board capabilities are enforced in `server/boards/routes.ts`; current-account and durable-write guards are reused by mutation routes.
- Existing collaboration, recovery, archive and private-fork paths already distinguish shared state from account-local unresolved work.
- React panels, shared CSS tokens and inline SVG icons form the existing design system.

### Integration Points
Anchor comments to entity identity rather than screen coordinates. Connect native selection and viewport events to the comment panel/markers; connect comment persistence to authorized live delivery, deletion/undo and recovery/copy boundaries. Research must verify archive portability and authored identity across recovery destinations.
</code_context>

<specifics>
## Specific Ideas

The user approved placement/visibility on 2026-10-22, chose a single thread and approved formatting/authorship/resolution on 2026-10-23, then explicitly accepted all four lifecycle/collaboration recommendations. Preserve all twelve choices. The dated discussion record is `07-DISCUSSION.md`.
</specifics>

## Approved execution addendum — 2026-10-25

The user explicitly chose collaboration activation on a currently authorized writer's comment Send for ordinary and recovered boards. The existing protected activation endpoint, fresh runtime authorization and reservation checks remain mandatory. Opening comments, reading history, restoring drafts and reconnecting do not initiate a send. Navigation, account replacement and permission loss cancel the active continuation; uncertain operations retain their exact identity for explicit reconciliation.

Private recovery requires exact locally captured evidence or a durable local fork intent. Uploaded account claims and current source read access do not establish ownership of private bytes. Without matching local evidence, preserve the archive/private packet, explain that this browser cannot verify it, and import available acknowledged history independently. No signed cross-device private-origin protocol is included.

<deferred>
## Deferred Ideas

No new capability was deferred during this discussion. Existing Phase 5 acceptance backlogs 999.9–999.12 and Phase 6 native browser/touch follow-up 999.13 remain deferred with their original evidence boundaries.
</deferred>


## User-approved resolved-thread amendment — 2026-10-30

The user requested removing the Show resolved checkbox and keeping the selected thread visible with a visual resolution mark. This supersedes D-08's hidden-by-default/filter behavior and all resolved-filter references above. Resolved history remains readable after closing and reopening the panel; the header shows a checkmark and Resolved label. Authorized writers retain explicit Reopen before replying. Viewer permissions, draft isolation and explicit-send requirements remain unchanged. Resolution does not automatically publish drafts.

Implementation: `21f2eb5`. The focused development-browser resolve/close/reopen/history case passed, along with client type checking. Broader final-candidate and native acceptance remain separate gates; this amendment does not close COMMENT-01.


## User review amendment — 2026-10-30

The user reports incoming reply/reading-position/draft behavior and Viewer read-only behavior working, and marks narrow layout, keyboard focus, native zoom and physical input review OK. The response does not name a new browser/platform scope or explicitly resolve the two bespoke prohibition judgments; retain those evidence limits. Phase 7 stays open while the requested UI refinements are implemented and verified.

Requested contract changes: deleted comments disappear from visible history while durable deletion records and existing replies remain; compact author headings include initials avatars, and consecutive messages from the same known author share the heading. Confirmation actions align together at the bottom of a compact deletion dialog. Draft persistence uses a fixed-space visual indicator, and acknowledged sends use a subtle transient highlight with reduced-motion support and an accessible announcement. Remove visible reply labels while retaining accessible textarea names. Place Resolve/Reopen beside Send at the bottom, retain a resolved badge, remove the open-thread strip and entity subtitle. Keep the shape-toolbar comment action icon-only with an accessible name and tooltip. Close the pane on outside interaction/selection loss or switching to an uncommented object, while deliberate Add comment still opens an empty composer. Opening comments retains the relevant object selection/highlight.

These user-requested changes supersede prior placeholder, entity-subtitle, open-thread-strip and selection-guidance requirements. They do not change send authorization, recovery attribution, retained private drafts or backlog 999.16.


### Native review scope clarified — 2026-11-01

The user confirms **Chrome on macOS** for the checks previously marked OK (incoming replies, reading position, drafts, Viewer read-only behavior, layout, keyboard focus, native zoom and available physical input). Browser and OS versions were not supplied. This clarification scopes the earlier review; acceptance of the subsequent UI refinements and the two explicit draft/recovery judgments remain pending.
