---
phase: "07"
slug: "entity-comments"
status: approved
reviewed_at: "2026-10-23T14:52:02Z"
shadcn_initialized: false
preset: none
created: "2026-10-23"
---

# Phase 7 — UI Design Contract

COMMENT-01 delivers one persistent conversation attached to each individually selectable canvas entity. The twelve approved decisions in [07-CONTEXT.md](07-CONTEXT.md) (placement, single-thread conversations and lifecycle behavior) are binding. Measurements, copy and interaction details below are implementation defaults within the approved discretion. Covered states mean specified behavior; verification must establish actual runtime behavior.

## Sources and Scope

- [07-DISCUSSION.md](07-DISCUSSION.md) (all twelve accepted product choices and their approval history).
- [REQUIREMENTS.md](../../v1-REQUIREMENTS.md) (COMMENT-01 and existing authorization requirements), [ROADMAP.md](../../v1-ROADMAP.md) (Phase 7 attachment and reopening success criteria), and [STATE.md](../../v1-STATE.md) (authorized progression and retained acceptance limits).
- [06-UI-SPEC.md](../06-follow-me/06-UI-SPEC.md) (manual design system and native-review compactness amendment).
- [tokens.css](../../../../src/styles/tokens.css) (live colors, bundled font, spacing, radii and shadows).
- [selection-summary.ts](../../../../src/canvas/selection-summary.ts) (entity identity and visibility), [ObjectContextMenu.tsx](../../../../src/canvas/ObjectContextMenu.tsx) (pointer and keyboard entry), and [SelectionInspector.tsx](../../../../src/canvas/SelectionInspector.tsx) (contextual control integration).
- [ViewMenu.tsx](../../../../src/header/ViewMenu.tsx) (personal visibility switches), [BoardActionDialog.tsx](../../../../src/boards/BoardActionDialog.tsx) (destructive confirmation and uncertain-operation checks), and [MenuIcon.tsx](../../../../src/header/MenuIcon.tsx) (inline SVG convention).

No Phase 7 technical research exists at authoring time. The planner must investigate persistence, receipt reconciliation, group/ungroup identity, mind-map visibility and recovery archive compatibility against this interaction contract. Phase 5 backlogs 999.9–999.12 and Phase 6 native browser/touch follow-up 999.13 retain their existing evidence boundaries.

## Design System

| Property | Value |
|---|---|
| Tool | none; established manual logo-derived CSS system |
| Preset | not applicable |
| Component library | Existing React/HTML shell with native BlockSuite canvas |
| Icon library | MenuIcon and matching outlined inline SVG |
| Font | `--dali-font`: bundled Dali UI/Inter, then system fallback |

Design-system gate: no components.json is present. The approved existing manual system and carried-forward visual constraints govern reuse; initialization is already settled. No replacement UI package is required. The package Component Inventory section is omitted because Tool is none.

### Source reuse enumeration

Enumerated on 2026-10-23 using `node -e 'const fs=require("fs");const files=fs.readdirSync("src",{recursive:true}).filter(p=>p.endsWith(".tsx"));console.log(JSON.stringify({count:files.length,files,react:require("react/package.json").version,blocksuite:JSON.parse(fs.readFileSync("node_modules/@blocksuite/affine/package.json","utf8")).version}));'`: 36 local TSX source files; installed React 18.3.1 and BlockSuite 0.22.4. This counts files, not exported components. The non-exhaustive reuse seams below are directly inspected source, not a package allowlist.

| Existing source | Reuse contract |
|---|---|
| ObjectContextMenu | Add selected-entity conversation action; retain Shift+F10, arrow navigation and focus restoration |
| SelectionInspector | Integrate contextual comment button beside existing selected-object controls |
| ViewMenu | Add Comment markers checkbox, initially checked |
| MenuIcon | Reuse 18px outlined icon vocabulary; add speech-bubble path if absent |
| BoardActionDialog | Follow modal focus, safe default and explicit uncertain-result reconciliation patterns |
| selection-summary / presence | Reuse stable identity and viewport/visibility mapping for anchors |

## Spacing Scale

| Token | Value | Usage |
|---|---|---|
| space-1 | 4px | metadata and icon/text gap |
| space-2 | 8px | action gaps and message internal spacing |
| space-4 | 16px | panel and message row padding, viewport gutters |
| space-5 | 24px | empty-state and dialog separation |
| space-6 | 32px | major section separation |
| space-7 | 48px | spacious action rows when wrapping |
| phase-space-8 | 64px | reserved major separation |

The declared Phase 7 spacing scale is 4/8/16/24/32/48/64px. Use existing tokens through 48px; 64px is a phase default if needed. Existing global tokens remain intact; new comment rows use 16px padding and compact internal gaps use 8px. New interactive targets are at least 44×44 CSS pixels, including close, overflow and canvas markers. Marker artwork is 20px inside its target. Preserve 8px control, 12px panel and 16px dialog radii. Geometry exceptions: existing 18px icon artwork, 1px borders, 2px focus outline with 2px offset. These are geometry, not spacing increments.

## Typography

New comment chrome uses exactly four sizes and two weights. Existing authored canvas typography remains governed by document styles.

| Role | Size | Weight | Line height |
|---|---|---|---|
| Metadata / timestamp / delivery state | 12px | 400 | 1.5 |
| Action / author / object label | 14px | 600 | 1.5 |
| Message body / composer | 16px | 400 | 1.5 |
| Panel heading | 20px | 600 | 1.2 |

Source: existing tokens and prior contract. Keep author names readable by wrapping to two lines, with full accessible name and focus/hover disclosure if visually truncated. Message bodies preserve newlines and wrap long unbroken strings/URLs. Action labels wrap with increased target height. The object subtitle may ellipsize to one line with full text available on focus/hover; do not expose internal entity IDs as labels.

## Color

Approximate balance across application chrome: 60% workspace, 30% surfaced panels and controls, up to 10% accent. Authored canvas content is excluded.

| Role | Value | Usage |
|---|---|---|
| Dominant (60%) | `--dali-workspace` #f7f6fa | workspace chrome and composer surroundings |
| Secondary (30%) | `--dali-surface` #ffffff | panel, messages and dialog |
| Accent (10%) | `--dali-accent` #6840e8 | Send comment / Send reply, active marker, keyboard focus |
| Accent soft | `--dali-accent-soft` #eee8ff | selected marker background |
| Link | `--dali-accent-ink` #4e2aa5 | underlined message links |
| Text | `--dali-ink` #171126 | enabled text and controls |
| Supporting text | `--dali-muted` #6b6179 | timestamp and explanatory copy |
| Warning | `--dali-warning` #865900 on #fff4da | offline and uncertain-result notices |
| Destructive | `--dali-danger` #b12d52 | Delete comment action and confirmation only |

Accent is reserved for the primary send action, selected open-thread marker, focus outline and underlined links. Resolve, Reopen, Close, Show resolved and Check again are neutral controls. State always includes visible text or a named icon; color alone conveys no permission, delivery or resolution outcome. Reuse field borders and popover shadows from tokens.

## Layout and Interaction Contracts

### E1 — Contextual entry and selection (D-01, D-02)

For exactly one selectable entity, expose Add comment when it has no conversation and Open comments when a conversation exists. Use both the selected-object toolbar button and context menu. Viewers receive Open comments and can inspect an empty state without a composer. For zero or multiple selected entities the action is unavailable with Select one object to view comments. Use object kind plus its readable title when available; fallback examples are Image, Connector, Frame, Group and Mind-map topic.

The contextual action operates on the entity selected at activation. Revalidate identity when a menu outlives selection. Frame/group conversations belong to the container; child conversations stay attached to their own identities. Markers and actions remain accessible for every individually selectable entity type, including connectors and mind-map topics. Closing a native toolbar must not lose the comment draft.

### E2 — Compact right panel and responsive layout (D-03, D-05, D-08)

At viewport widths of 768px or greater, use one nonmodal right-side panel, 360px wide, with 16px outer gutter, below the application header and above bottom canvas controls. Clamp height to the available viewport. It occupies the shared right-side inspector slot: other inspector content yields while comments are open. Keep the canvas usable. Panel header contains Comments, object subtitle and Close comments; next row contains Show resolved checkbox and the thread's Resolve or Reopen action when applicable. Scroll only the conversation body; retain header and composer visibly within available height.

Below 768px, use a modal right sheet of width min(360px, viewport width minus 32px), with 16px gutters. Constrain it to the visual viewport when a software keyboard opens. Header and composer may shrink their padding to 8px; body scroll absorbs remaining height. The sheet's dialog traps focus and makes background interaction inert. It never requires horizontal page scrolling at a 320px viewport or equivalent browser zoom. Escape closes the sheet after nested dialogs have handled Escape.

Opening an existing thread focuses the panel heading; Add comment focuses the composer after loading. Desktop panel Tab order remains normal and permits returning to canvas. Close restores focus to the initiating control, or the canvas host when the initiator disappeared. Selection change while the desktop panel is open changes its target, preserving each entity's draft and reading position. Deselecting/multiselecting presents the selection guidance without discarding drafts. Closing the panel is local and does not resolve a conversation.

Show resolved is initially off and local to this panel session. A resolved selected thread renders a compact resolved-state notice with Show resolved action; activating it enables the filter and reveals its history. Resolved threads have no open marker. Keep the thread visible immediately after successful Resolve so the outcome and Reopen action can be read; it is hidden according to the filter on the next selection/open. Replying requires explicit Reopen first; never create a second thread or implicitly change resolution. Reopen preserves all existing messages.

### E3 — Canvas markers and visibility (D-04)

Render one speech-bubble marker per visible entity with an open conversation. Its visible count is 1 for an open thread, independent of message count. Accessible name: Open comments on {object label}, 1 open thread. Activation selects that exact entity and opens its panel. The active marker has the accent treatment; others use neutral ink on white. Position at the entity's upper-right visible bounds using the existing viewport transform, offset outward by 8px; markers follow movement, zoom and pan. Connector anchors derive from connector bounds, never a saved screen position.

The View menu Comment markers checkbox controls this account-local view preference; it changes visibility without changing thread state or access. Hide markers for removed, offscreen or collapsed-descendant entities; restoring visibility restores the original anchor. Never draw descendant markers on a collapsed parent as though they belonged to it. Contextual entry remains available with markers hidden. Where marker targets overlap, retain deterministic selected-entity precedence and let users select the underlying entity then use its contextual action; do not make any thread solely dependent on marker hit testing. Overlay hit regions must leave canvas gestures outside the target unobstructed.

### E4 — Conversation list, author actions and composing (D-05–D-08)

The populated panel's primary visual focal point is the chronological message body: give it the main scrollable area, 16px body text and dark ink on white. Author metadata and neutral secondary actions remain subordinate. In the writable empty state, the labeled composer and Send comment action form the primary visual focal point, supported by the concise No comments yet heading and empty-state body. In the Viewer empty state, the No comments yet heading and explanatory body are the primary visual focal point.

Show the single thread in chronological order, oldest first, as a semantic ordered list. Each message has author display name, timestamp with full date/time available, optional Edited label, body and an accessible More actions control. Use Author unavailable when historic author display data is missing; preserve original attribution internally. Deleted messages needed to preserve replies render Comment deleted in their original position. Missing metadata must not suppress readable messages. No avatar media dependency is required.

The textarea has a persistent label Write a comment for the first message and Write a reply thereafter. Start at three visible lines, grow to 160px, then scroll internally. Enter inserts a newline; publishing requires activation of Send comment or Send reply. Respect IME composition. Disable send for whitespace-only text, pending submission, missing write authority and disconnected state; explain connection or authority restrictions nearby. Preserve draft newlines and content when validation fails. Render plain text and safely clickable HTTP(S) links, with underlining and full URLs available; unsupported schemes remain text. If links open a new tab, communicate that behavior accessibly and protect the originating window.

Authors with current Owner/Editor capability see Edit comment and Delete comment for their own messages. Owners also see Delete comment for others; they receive no edit action for another author's text. Edit replaces that message body with a labeled multiline field plus Save changes and Cancel edit. Cancel restores the acknowledged version; successful edits retain chronological position and add Edited. If a remote edit/deletion conflicts, preserve the attempted text locally, show the acknowledged current state and require an explicit fresh action; never silently overwrite another version. Server validation and first-action reservation rules remain authoritative.

Delete comment opens a focused modal confirmation with Keep comment initially focused and Delete comment as the destructive action. Acknowledge deletion before replacing the body; preserve replies with the placeholder. A deletion failure leaves the message readable with retry guidance. Resolving/reopening uses one in-flight action, stable visible state until acknowledgment, and descriptive pending copy. Concurrent first-message creation converges on the one object thread; any losing client keeps its draft until its own message outcome is known.

### E5 — Live updates, drafts and submission receipts (D-11, D-12)

When already at the end of the list, incoming replies may keep the list pinned to the end without moving focus. When reading older messages, preserve the visible message anchor and offset and show New replies above the composer. Activation scrolls to the first unseen reply, clears the indicator and preserves the draft. Do not reread the entire thread through a live region; announce the new-replies availability once per batch. Edits, deletion placeholders and metadata updates preserve scroll anchors where possible.

Maintain separate UI states for an unsent draft, an in-flight submitted operation, an acknowledged message, a definitely rejected operation and an uncertain receipt. Only acknowledgment qualifies as sent. Render an in-flight item with Sending… and prevent duplicate activation; it is visually distinguishable from acknowledged history. New replies or selection changes never replace the draft or pending operation identity.

An unsent local draft survives connection loss, panel closure and board reopening for the same account and entity. Display Saved on this device only after local persistence succeeds. If local persistence fails, display the draft-storage error and retain the visible text in memory; never claim reload recovery. After connection and writing authority return, show Draft ready and require explicit Send. No auto-publication on reconnect, filter changes, resolve/reopen or reopening the panel.

For a submitted operation whose receipt is uncertain, display Checking whether your comment was sent and Check again. Preserve the original submitted payload and operation identity separately from editable drafts. Check again reconciles the same operation; it must not create another message. If acknowledged, reconcile the pending item to the saved message and clear only that submitted text. If definitely rejected/not applied, restore that text as a retryable draft with explicit Send. A still-unknown result keeps reconciliation available and send of that payload blocked. Closing/switching the panel may preserve unresolved receipt state for later reconciliation; never convert unknown submission into an ordinary unsent draft or discard it.

Apply the same known-pending/uncertain distinction to edit, delete, resolve and reopen operations. Auth loss takes precedence over receipt checking: hide protected text immediately, then resume checks only after same-account authorized re-entry. Readable cached comments remain available during ordinary connection loss only while the established board-access lifecycle permits them.

### E6 — Object, account and recovery lifecycle (D-09, D-10, D-12)

When an entity is deleted, hide its markers and conversation immediately; close its message actions and show the neutral selection state. Retain entity-linked history so Undo restores both. Drafts remain tied to the original entity and never migrate to the next selection. If an object disappears during send, reconcile the operation before offering any resend. Group/ungroup and collapsed mind-map children follow identity: surviving child identities retain comments, and removed container identities retain hidden recoverable conversations. Do not reassign a container conversation to an arbitrary child.

Ordinary object duplication and ordinary board duplication create fresh conversations. Recovery downloads and recovery forks preserve available comments and original authorship. Recovery UI must distinguish acknowledged comments from available local drafts and unresolved submissions; do not label all available text sent or relabel original authors as the restoring account. Reuse established recovery dialogs and their explicit destination choices. Show actual scope before recovery: available acknowledged comments are included; local drafts stay drafts; unresolved submissions require reconciliation. Technical research must prove the archive mapping and receipt behavior before implementation can claim this outcome.

Viewers read authorized threads, markers and the resolved filter; the composer is replaced by the Viewer notice. A downgrade preserves same-account draft data privately but disables write actions immediately. Loss of board access, sign-out or account change removes all protected comment content, previews, markers and draft text from the visible UI and live announcements. Account-local drafts never appear under another account, another board or a copied entity. Same-account restoration requires current board authorization before recovering the draft. Existing session/access UI owns the exit route.

### E7 — Accessibility and operation feedback

Every icon-only action has a visible hover/focus tooltip and accessible name. Use semantic buttons, menu items, checkbox and labeled textarea; communicate expanded/checked/busy states. Use existing visible focus outline. Text entry and dialog keyboard events must not invoke canvas delete, duplicate, undo or navigation shortcuts. Escape first dismisses an action menu/confirmation, then the panel; preserved drafts survive panel closure. Modal focus returns to a surviving trigger, with the comment heading/canvas host as fallback after deletion.

Use a polite status region for loading, successful sends, resolution and incoming-reply availability. Use an alert for failed user operations, without repeating on every render. Keep user focus steady across live updates. Motion is optional and must honor reduced-motion preference; no camera animation is necessary for opening comments. Long labels, browser zoom and software keyboard resizing preserve access to Close and submission/recovery actions. Synthetic names, content and example URLs are required in fixtures and published evidence.

## Copywriting Contract

| Element | Copy |
|---|---|
| Entry / existing thread | Add comment / Open comments |
| Primary CTA | Send comment / Send reply |
| Empty state heading | No comments yet |
| Empty state body | Start a conversation about this object. |
| Selection guidance | Select one object to view comments. |
| Panel / close | Comments / Close comments |
| Empty viewer body | Comments about this object will appear here. |
| Viewer restriction | You have Viewer access. You can read comments. |
| Composer labels | Write a comment / Write a reply |
| Load state | Loading comments… |
| Load failure | Comments could not be loaded. Try again. / Try again |
| Partial history failure | Some comments could not be loaded. Try again to load the rest. |
| Sending / acknowledgment | Sending… / Comment sent |
| Definite send failure | Your comment could not be sent. Your draft is ready to try again. |
| Offline draft | You’re offline. Your draft is saved on this device. Send it when you reconnect. |
| Draft storage failure | Your draft could not be saved on this device. Keep this page open and try again. |
| Reconnected first-comment draft | Draft ready. Review it and choose Send comment. |
| Reconnected reply draft | Draft ready. Review it and choose Send reply. |
| Uncertain send | Checking whether your comment was sent. Choose Check again before retrying. / Check again |
| Uncertain change | This change may already be saved. Choose Check again to confirm. |
| New replies | New replies |
| Edit / save / cancel | Edit comment / Save changes / Cancel edit |
| Edit conflict | This comment changed while you were editing. Your text is preserved. Review the latest version before trying again. |
| Delete confirmation heading | Delete comment? |
| Delete confirmation body | Delete this comment? Existing replies will remain. |
| Delete confirmation buttons | Keep comment / Delete comment |
| Delete failure | The comment could not be deleted. Try again. |
| Deleted placeholder | Comment deleted |
| Unknown historical author | Author unavailable |
| Resolution actions / pending | Resolve thread / Reopen thread / Resolving… / Reopening… |
| Resolved hidden state | This conversation is resolved. Choose Show resolved to read it. |
| Resolved visible composer replacement | This conversation is resolved. Reopen it to reply. |
| Resolution failure | The conversation could not be updated. Try again. |
| Resolved filter / marker switch | Show resolved / Comment markers |
| Permission change | Your access changed. You can read comments while you have board access. |
| Reservation conflict | Another change is in progress. Your draft is preserved. Try again when it finishes. |

Offline-saved copy is conditional on successful local persistence; otherwise use draft-storage failure. Draft-ready and retryable failure copy apply only to unsent or definitely rejected text. Access-revoked/session-expired screens reuse the existing application copy and contain no comment excerpts. Recovery summaries report measured available counts with singular/plural labels and preserve the established recovery destination labels.

## UI Considerations

Compiled consideration probe: 54 applicable element/category rows; all resolved with explicit acceptance criteria; zero backstop, dismissed or unresolved rows. Classification combines detected kinds with a manual review of all seven surfaces. These are requirements for verification, not runtime test results. Copy remains in Copywriting Contract.

| Surface | Confirmed kinds |
|---|---|
| E1 | nav, media, interactive-control, static-content |
| E2 | form, list-collection, nav, interactive-control, static-content |
| E3 | form, nav, interactive-control, static-content, list-collection |
| E4 | form, list-collection, nav, media, interactive-control, static-content |
| E5 | list-collection, static-content, form, interactive-control |
| E6 | static-content, list-collection, interactive-control |
| E7 | form, list-collection, nav, media, interactive-control, static-content |

| Element | Category | Status | Verification | Truth |
|---|---|---|---|---|
| E1 | empty | resolved | explicit | Zero/multiple selection shows selection guidance; an empty conversation uses the role-specific empty state, and whitespace-only draft submission is disabled. Apply to E1 wherever that category is present, using its detailed interaction contract. |
| E1 | loading | resolved | explicit | Loading history remains distinct from empty history; mutations display pending state, prevent duplicate activation and reconcile uncertain receipts using their original operation identity. Apply to E1 wherever that category is present, using its detailed interaction contract. |
| E1 | error | resolved | explicit | Failed loads expose retry; failed mutations retain usable content and drafts; unknown receipts expose reconciliation; local persistence failure never claims saved text. Apply to E1 wherever that category is present, using its detailed interaction contract. |
| E1 | populated | resolved | explicit | Each visible entity has at most one open-thread marker; acknowledged messages appear chronologically with attribution and only currently authorized actions. Apply to E1 wherever that category is present, using its detailed interaction contract. |
| E1 | overflow | resolved | explicit | Conversation content scrolls within the viewport while header and composer stay reachable; offscreen and collapsed-descendant markers are hidden; live updates preserve reading anchors. Apply to E1 wherever that category is present, using its detailed interaction contract. |
| E1 | long-text | resolved | explicit | Message text and URLs wrap, author names wrap with full accessible text, object labels disclose truncated content, controls reflow and the composer grows then scrolls. Apply to E1 wherever that category is present, using its detailed interaction contract. |
| E2 | empty | resolved | explicit | Zero/multiple selection shows selection guidance; an empty conversation uses the role-specific empty state, and whitespace-only draft submission is disabled. Apply to E2 wherever that category is present, using its detailed interaction contract. |
| E2 | loading | resolved | explicit | Loading history remains distinct from empty history; mutations display pending state, prevent duplicate activation and reconcile uncertain receipts using their original operation identity. Apply to E2 wherever that category is present, using its detailed interaction contract. |
| E2 | error | resolved | explicit | Failed loads expose retry; failed mutations retain usable content and drafts; unknown receipts expose reconciliation; local persistence failure never claims saved text. Apply to E2 wherever that category is present, using its detailed interaction contract. |
| E2 | populated | resolved | explicit | Each visible entity has at most one open-thread marker; acknowledged messages appear chronologically with attribution and only currently authorized actions. Apply to E2 wherever that category is present, using its detailed interaction contract. |
| E2 | partial | resolved | explicit | Readable history survives partial-load failure, unavailable author metadata has a fallback, and incomplete draft text remains editable without being lost. Apply to E2 wherever that category is present, using its detailed interaction contract. |
| E2 | overflow | resolved | explicit | Conversation content scrolls within the viewport while header and composer stay reachable; offscreen and collapsed-descendant markers are hidden; live updates preserve reading anchors. Apply to E2 wherever that category is present, using its detailed interaction contract. |
| E2 | zero-one-many | resolved | explicit | Zero messages uses the empty state, one uses the standard row, and many use the scrolling chronological list; marker count remains one thread regardless of reply count. Apply to E2 wherever that category is present, using its detailed interaction contract. |
| E2 | long-text | resolved | explicit | Message text and URLs wrap, author names wrap with full accessible text, object labels disclose truncated content, controls reflow and the composer grows then scrolls. Apply to E2 wherever that category is present, using its detailed interaction contract. |
| E3 | empty | resolved | explicit | Zero/multiple selection shows selection guidance; an empty conversation uses the role-specific empty state, and whitespace-only draft submission is disabled. Apply to E3 wherever that category is present, using its detailed interaction contract. |
| E3 | loading | resolved | explicit | Loading history remains distinct from empty history; mutations display pending state, prevent duplicate activation and reconcile uncertain receipts using their original operation identity. Apply to E3 wherever that category is present, using its detailed interaction contract. |
| E3 | error | resolved | explicit | Failed loads expose retry; failed mutations retain usable content and drafts; unknown receipts expose reconciliation; local persistence failure never claims saved text. Apply to E3 wherever that category is present, using its detailed interaction contract. |
| E3 | populated | resolved | explicit | Each visible entity has at most one open-thread marker; acknowledged messages appear chronologically with attribution and only currently authorized actions. Apply to E3 wherever that category is present, using its detailed interaction contract. |
| E3 | partial | resolved | explicit | Readable history survives partial-load failure, unavailable author metadata has a fallback, and incomplete draft text remains editable without being lost. Apply to E3 wherever that category is present, using its detailed interaction contract. |
| E3 | overflow | resolved | explicit | Conversation content scrolls within the viewport while header and composer stay reachable; offscreen and collapsed-descendant markers are hidden; live updates preserve reading anchors. Apply to E3 wherever that category is present, using its detailed interaction contract. |
| E3 | zero-one-many | resolved | explicit | Zero messages uses the empty state, one uses the standard row, and many use the scrolling chronological list; marker count remains one thread regardless of reply count. Apply to E3 wherever that category is present, using its detailed interaction contract. |
| E3 | long-text | resolved | explicit | Message text and URLs wrap, author names wrap with full accessible text, object labels disclose truncated content, controls reflow and the composer grows then scrolls. Apply to E3 wherever that category is present, using its detailed interaction contract. |
| E4 | empty | resolved | explicit | Zero/multiple selection shows selection guidance; an empty conversation uses the role-specific empty state, and whitespace-only draft submission is disabled. Apply to E4 wherever that category is present, using its detailed interaction contract. |
| E4 | loading | resolved | explicit | Loading history remains distinct from empty history; mutations display pending state, prevent duplicate activation and reconcile uncertain receipts using their original operation identity. Apply to E4 wherever that category is present, using its detailed interaction contract. |
| E4 | error | resolved | explicit | Failed loads expose retry; failed mutations retain usable content and drafts; unknown receipts expose reconciliation; local persistence failure never claims saved text. Apply to E4 wherever that category is present, using its detailed interaction contract. |
| E4 | populated | resolved | explicit | Each visible entity has at most one open-thread marker; acknowledged messages appear chronologically with attribution and only currently authorized actions. Apply to E4 wherever that category is present, using its detailed interaction contract. |
| E4 | partial | resolved | explicit | Readable history survives partial-load failure, unavailable author metadata has a fallback, and incomplete draft text remains editable without being lost. Apply to E4 wherever that category is present, using its detailed interaction contract. |
| E4 | overflow | resolved | explicit | Conversation content scrolls within the viewport while header and composer stay reachable; offscreen and collapsed-descendant markers are hidden; live updates preserve reading anchors. Apply to E4 wherever that category is present, using its detailed interaction contract. |
| E4 | zero-one-many | resolved | explicit | Zero messages uses the empty state, one uses the standard row, and many use the scrolling chronological list; marker count remains one thread regardless of reply count. Apply to E4 wherever that category is present, using its detailed interaction contract. |
| E4 | long-text | resolved | explicit | Message text and URLs wrap, author names wrap with full accessible text, object labels disclose truncated content, controls reflow and the composer grows then scrolls. Apply to E4 wherever that category is present, using its detailed interaction contract. |
| E5 | empty | resolved | explicit | Zero/multiple selection shows selection guidance; an empty conversation uses the role-specific empty state, and whitespace-only draft submission is disabled. Apply to E5 wherever that category is present, using its detailed interaction contract. |
| E5 | loading | resolved | explicit | Loading history remains distinct from empty history; mutations display pending state, prevent duplicate activation and reconcile uncertain receipts using their original operation identity. Apply to E5 wherever that category is present, using its detailed interaction contract. |
| E5 | error | resolved | explicit | Failed loads expose retry; failed mutations retain usable content and drafts; unknown receipts expose reconciliation; local persistence failure never claims saved text. Apply to E5 wherever that category is present, using its detailed interaction contract. |
| E5 | populated | resolved | explicit | Each visible entity has at most one open-thread marker; acknowledged messages appear chronologically with attribution and only currently authorized actions. Apply to E5 wherever that category is present, using its detailed interaction contract. |
| E5 | partial | resolved | explicit | Readable history survives partial-load failure, unavailable author metadata has a fallback, and incomplete draft text remains editable without being lost. Apply to E5 wherever that category is present, using its detailed interaction contract. |
| E5 | overflow | resolved | explicit | Conversation content scrolls within the viewport while header and composer stay reachable; offscreen and collapsed-descendant markers are hidden; live updates preserve reading anchors. Apply to E5 wherever that category is present, using its detailed interaction contract. |
| E5 | zero-one-many | resolved | explicit | Zero messages uses the empty state, one uses the standard row, and many use the scrolling chronological list; marker count remains one thread regardless of reply count. Apply to E5 wherever that category is present, using its detailed interaction contract. |
| E5 | long-text | resolved | explicit | Message text and URLs wrap, author names wrap with full accessible text, object labels disclose truncated content, controls reflow and the composer grows then scrolls. Apply to E5 wherever that category is present, using its detailed interaction contract. |
| E6 | empty | resolved | explicit | Zero/multiple selection shows selection guidance; an empty conversation uses the role-specific empty state, and whitespace-only draft submission is disabled. Apply to E6 wherever that category is present, using its detailed interaction contract. |
| E6 | loading | resolved | explicit | Loading history remains distinct from empty history; mutations display pending state, prevent duplicate activation and reconcile uncertain receipts using their original operation identity. Apply to E6 wherever that category is present, using its detailed interaction contract. |
| E6 | error | resolved | explicit | Failed loads expose retry; failed mutations retain usable content and drafts; unknown receipts expose reconciliation; local persistence failure never claims saved text. Apply to E6 wherever that category is present, using its detailed interaction contract. |
| E6 | populated | resolved | explicit | Each visible entity has at most one open-thread marker; acknowledged messages appear chronologically with attribution and only currently authorized actions. Apply to E6 wherever that category is present, using its detailed interaction contract. |
| E6 | partial | resolved | explicit | Readable history survives partial-load failure, unavailable author metadata has a fallback, and incomplete draft text remains editable without being lost. Apply to E6 wherever that category is present, using its detailed interaction contract. |
| E6 | overflow | resolved | explicit | Conversation content scrolls within the viewport while header and composer stay reachable; offscreen and collapsed-descendant markers are hidden; live updates preserve reading anchors. Apply to E6 wherever that category is present, using its detailed interaction contract. |
| E6 | zero-one-many | resolved | explicit | Zero messages uses the empty state, one uses the standard row, and many use the scrolling chronological list; marker count remains one thread regardless of reply count. Apply to E6 wherever that category is present, using its detailed interaction contract. |
| E6 | long-text | resolved | explicit | Message text and URLs wrap, author names wrap with full accessible text, object labels disclose truncated content, controls reflow and the composer grows then scrolls. Apply to E6 wherever that category is present, using its detailed interaction contract. |
| E7 | empty | resolved | explicit | Zero/multiple selection shows selection guidance; an empty conversation uses the role-specific empty state, and whitespace-only draft submission is disabled. Apply to E7 wherever that category is present, using its detailed interaction contract. |
| E7 | loading | resolved | explicit | Loading history remains distinct from empty history; mutations display pending state, prevent duplicate activation and reconcile uncertain receipts using their original operation identity. Apply to E7 wherever that category is present, using its detailed interaction contract. |
| E7 | error | resolved | explicit | Failed loads expose retry; failed mutations retain usable content and drafts; unknown receipts expose reconciliation; local persistence failure never claims saved text. Apply to E7 wherever that category is present, using its detailed interaction contract. |
| E7 | populated | resolved | explicit | Each visible entity has at most one open-thread marker; acknowledged messages appear chronologically with attribution and only currently authorized actions. Apply to E7 wherever that category is present, using its detailed interaction contract. |
| E7 | partial | resolved | explicit | Readable history survives partial-load failure, unavailable author metadata has a fallback, and incomplete draft text remains editable without being lost. Apply to E7 wherever that category is present, using its detailed interaction contract. |
| E7 | overflow | resolved | explicit | Conversation content scrolls within the viewport while header and composer stay reachable; offscreen and collapsed-descendant markers are hidden; live updates preserve reading anchors. Apply to E7 wherever that category is present, using its detailed interaction contract. |
| E7 | zero-one-many | resolved | explicit | Zero messages uses the empty state, one uses the standard row, and many use the scrolling chronological list; marker count remains one thread regardless of reply count. Apply to E7 wherever that category is present, using its detailed interaction contract. |
| E7 | long-text | resolved | explicit | Message text and URLs wrap, author names wrap with full accessible text, object labels disclose truncated content, controls reflow and the composer grows then scrolls. Apply to E7 wherever that category is present, using its detailed interaction contract. |

### Required verification scenes

Verify one selectable entity of each supported kind; zero/multiple selection; empty and long conversations; multiline text and unbroken URLs; author/Owner/Viewer actions; explicit resolved filtering; delete with replies; object delete/undo; ordinary copy versus recovery; two simultaneous first replies; remote edit conflict; new replies while reading older text; local persistence failure; offline draft/reconnect; unknown receipt/reload/reconciliation; role downgrade, revoke and account switch; keyboard-only operation; reduced motion; narrow viewport/zoom/software keyboard layout. Capture actual outputs for changed surfaces and retain all earlier phase acceptance limits.

## Registry Safety

| Registry | Blocks Used | Safety Gate |
|---|---|---|
| none | Existing local CSS/React and inline SVG | Not applicable: no registry block or new UI package is introduced |

## Checker Sign-Off

- [x] Dimension 1 Copywriting: PASS
- [x] Dimension 2 Visuals: PASS
- [x] Dimension 3 Color: PASS
- [x] Dimension 4 Typography: PASS
- [x] Dimension 5 Spacing: PASS
- [x] Dimension 6 Registry Safety: PASS
- [x] Dimension 7 Inventory Provenance: PASS

**Approval:** All seven dimensions passed after one revision; consideration probe resolved.


## User-approved resolved-thread amendment — 2026-10-30

The user requested removing the Show resolved checkbox and keeping the selected thread visible with a visual resolution mark. This supersedes D-08's hidden-by-default/filter behavior and all resolved-filter references above. Resolved history remains readable after closing and reopening the panel; the header shows a checkmark and Resolved label. Authorized writers retain explicit Reopen before replying. Viewer permissions, draft isolation and explicit-send requirements remain unchanged. Resolution does not automatically publish drafts.

Implementation: `21f2eb5`. The focused development-browser resolve/close/reopen/history case passed, along with client type checking. Broader final-candidate and native acceptance remain separate gates; this amendment does not close COMMENT-01.


### Compact-controls follow-up

The user-requested compact drawer refinement (`8c4bdf0`) uses 14px body/composer text, an 18px heading and 32px desktop icon controls, with 44px minimum controls for coarse pointers. Secondary message actions live in a compact ellipsis menu. These values supersede the original typography/control sizing above. Current responsive acceptance uses these values while retaining overflow, focus and reachability assertions.


## User review amendment — 2026-10-30

The user reports incoming reply/reading-position/draft behavior and Viewer read-only behavior working, and marks narrow layout, keyboard focus, native zoom and physical input review OK. The response does not name a new browser/platform scope or explicitly resolve the two bespoke prohibition judgments; retain those evidence limits. Phase 7 stays open while the requested UI refinements are implemented and verified.

Requested contract changes: deleted comments disappear from visible history while durable deletion records and existing replies remain; compact author headings include initials avatars, and consecutive messages from the same known author share the heading. Confirmation actions align together at the bottom of a compact deletion dialog. Draft persistence uses a fixed-space visual indicator, and acknowledged sends use a subtle transient highlight with reduced-motion support and an accessible announcement. Remove visible reply labels while retaining accessible textarea names. Place Resolve/Reopen beside Send at the bottom, retain a resolved badge, remove the open-thread strip and entity subtitle. Keep the shape-toolbar comment action icon-only with an accessible name and tooltip. Close the pane on outside interaction/selection loss or switching to an uncommented object, while deliberate Add comment still opens an empty composer. Opening comments retains the relevant object selection/highlight.

These user-requested changes supersede prior placeholder, entity-subtitle, open-thread-strip and selection-guidance requirements. They do not change send authorization, recovery attribution, retained private drafts or backlog 999.16.


### Native review scope clarified — 2026-11-01

The user confirms **Chrome on macOS** for the checks previously marked OK (incoming replies, reading position, drafts, Viewer read-only behavior, layout, keyboard focus, native zoom and available physical input). Browser and OS versions were not supplied. This clarification scopes the earlier review; acceptance of the subsequent UI refinements and the two explicit draft/recovery judgments remain pending.
