---
phase: "12"
slug: technical-diagram-palettes
status: approved
approved: "2026-11-28"
shadcn_initialized: false
preset: none
created: "2026-11-23"
---
# Phase 12 — UI Design Contract

## Authority and Scope

Deliver DIAG-01 and DIAG-02 from [REQUIREMENTS.md](../../v1-REQUIREMENTS.md) (approved acceptance requirements) and [ROADMAP.md](../../v1-ROADMAP.md) (phase outcome and sequence). All D-01–D-12 decisions in [12-CONTEXT.md](12-CONTEXT.md) (accepted palette and editing decisions) remain binding. [PROJECT.md](../../../PROJECT.md) (project scope and constraints) supplies the inherited collaboration and recovery boundaries.

D-01 through D-12 are accepted. The proposed UI details include the keyboard placement and connection controls, the behavior of Escape in each surface, and how to remove a section from a conditional frame. The user approved the contract and state coverage on 2026-11-28.

## Design System

| Property | Value |
|---|---|
| Tool | none (existing Dalí design system) |
| Preset / component library | Existing native canvas and React controls |
| Icons | Existing inline stroke SVG convention. Visible labels or accessible names |
| Font | `--dali-font`, locally bundled Dali UI / Inter |
| Sources | [DESIGN.md](../../../../DESIGN.md) (canonical visual language), [tokens.css](../../../../src/styles/tokens.css) (semantic values), [controls.css](../../../../src/styles/controls.css) (shared controls) |

Continue the manual-system decision in [11-UI-SPEC.md](../11-editable-mockups/11-UI-SPEC.md) (approved preceding UI contract). Reuse [DrawingPalette.tsx](../../../../src/canvas/DrawingPalette.tsx) (palette and keyboard conventions), [classical-shape-geometry.ts](../../../../src/canvas/classical-shape-geometry.ts) (polygon definitions), [connector-labels.ts](../../../../src/canvas/connector-labels.ts) (label positioning) and [native.ts](../../../../src/templates/native.ts) (editable graph insertion). These components provide the starting point for implementation.

## Surfaces

| ID | Surface / probe kinds | Contract |
|---|---|---|
| E1 | Diagrams toolbar button — interactive-control, nav, static-content | One 40px canvas tool with connected-shapes glyph, tooltip and accessible name Diagrams. Expanded, active and keyboard focus states. |
| E2 | Diagrams palette dialog — nav, list-collection, form, interactive-control, static-content | 360px desktop panel beside toolbar. Four labeled tabs Product flow, Sequence, Swimlanes, C4. Search diagrams input. Close button. Scrollable body. Retain tab and search during recoverable errors. |
| E3 | Symbol and example cards with selected preview — list-collection, media, interactive-control, static-content | Each card has a drawn preview and name. Symbols and Example groups are distinct. One editable example per family. Selected preview is the visual anchor. Actions Choose symbol and Insert example. |
| E4 | Placement mode and controls — interactive-control, static-content | Choose symbol arms one placement, then canvas click inserts at that location (D-10). Keyboard/pointer Insert at view center inserts at the current viewport center. Cancel leaves the board unchanged. Select inserted object and expose its naming control. |
| E5 | Editable diagram objects and properties — form, list-collection, interactive-control, static-content | Native selection, movement, resize, text/style editing and deletion. A keyboard-reachable diagram object list in properties selects/focuses any diagram object by family, type and label. Duplicate labels get a visible ordinal. |
| E6 | Connector handles and connection controls — form, list-collection, interactive-control, static-content | Drag source to highlighted target. Drag either endpoint to reattach (D-11). Properties also provide named Source and Target selectors and Connect objects or Apply connection buttons. Preserve label/style when reattaching. |
| E7 | Sequence participant and condition-section properties — form, list-collection, interactive-control, static-content | Participant horizontal movement carries lifeline. Attached calls/returns keep vertical order (D-06). Conditional frame starts with if and else. Labeled section rows expose rename, Add section and Remove section (D-05). |
| E8 | Swimlane properties and membership — form, list-collection, interactive-control, static-content | Named horizontal lane list with Add lane, Move up, Move down and Remove lane. Activity properties expose Lane selector including Canvas. Drop into another lane changes membership (D-07). |
| E9 | Remove populated lane dialog — form, list-collection, interactive-control, static-content | Show lane name and current activity count. Choose Move activities to another lane with destination selector, or Keep activities on canvas. Enable Remove lane only after an explicit destination choice. The actions are Remove lane and Keep lane. |
| E10 | Operation feedback and recovery controls — static-content, interactive-control | Accessible status beside toolbar, isolated from toolbar geometry. Pending, success, failure, uncertainty, permission and reconnect messages. Retry change after a definite failure or Check status for an uncertain change. Inherit board save/recovery UI and personal history. |

## Palette Content and Appearance

| Family | Individual symbols and relationships | Editable synthetic example |
|---|---|---|
| Product flow | Start/end, action, decision, input/output, labeled arrow. Trapezoid, oval, pentagon and rounded rectangle entity/concept variants (D-01) | Start → Review request → Approved?. Yes → Complete and No → Revise. Decision branches have visible labels. |
| Sequence | Participant, lifeline, activation, call, return, conditional frame (D-02) | Client and Service. Solid Submit request and dashed Result. Conditional frame with if and else sections. |
| Swimlanes | Named horizontal lane, activity, crossing arrow (D-03) | Design and Engineering lanes. Draft → Implement across the lane boundary. |
| C4 | Person, software system, container, component, boundary, labeled relationship (D-04) | User → Portal → API, with Request handler component and an enclosing System boundary. Relationships read Uses, Requests and Handles. |

Previews derive from the editable definitions and use synthetic content. Use readable dark outlines, white/light fills, restrained violet supporting fills, distinct silhouettes and explicit C4 type captions. Calls are solid, returns dashed. Both have editable labels. Lifelines are visibly distinct from message arrows. Condition frames have a labeled header and horizontal section dividers. Lane headers stay readable beside activity areas. C4 boundaries use a labeled outline. Preserve native document swatches and existing warm canvas paper. Default inserted label hierarchy uses the four sizes below. Users retain native text-formatting choices.

## Spacing Scale

The diagram tool uses a subset of the existing spacing tokens (4, 8, 16, 24, 32 and 48px). Use 8px between cards and between icons and labels, 16px panel padding and 24px between groups. Canvas tool targets are 40px. New dialog buttons and fields have 44px minimum targets. Corner radii follow the existing control (8px), panel (12px) and dialog (16px) tokens. The focus outline and its offset are each 2px.

## Typography

| Role | Size | Weight | Line height |
|---|---|---|---|
| Metadata / type captions | 12px | 400 | 1.5 |
| Compact card labels | 13px | 400 | 1.5 |
| Body / input / actions | 14px | 400 | 1.5 |
| Panel titles / selected headings | 16px | 600 | 1.25 |

Exactly four chrome sizes and two weights. Wrap labels rather than hiding action meaning. Long unbroken strings may break within their container. Input values remain editable through native horizontal text scrolling.

## Color

| Role | Value / semantic token | Usage |
|---|---|---|
| Dominant, approximately 60% | `#FFFFFF`, `--dali-surface` | Palette, dialog and properties surfaces |
| Secondary, approximately 30% | `#F4F1F8`, `--dali-surface-subtle` | Preview wells and grouped supporting controls |
| Accent, approximately 10% | `#6840E8`, `--dali-accent`. Tint `#EEE8FF` | Active tab, selected card, primary action, valid connection target and keyboard focus |
| Ink / muted | `#171126` / `#6B6179` | Main text and supporting descriptions |
| Destructive / error | `#B12D52`, `--dali-danger` | Remove action and explicit failure text. Optional `#FFF0F4` backing |

Color proportions describe chrome, independently of editable document colors. Selection also has an outline/selected state. Valid targets have an outline and name. Errors have explanatory text. Preserve the canonical 4.5:1 text and 3:1 input-boundary contrast targets. Bright brand pink/gold remain logo treatments.

## Interaction Contract

**Entry, navigation and placement (E1–E4).** Enter or Space opens the palette. Arrow keys switch tabs. Tab reaches search, cards and actions. Choose symbol closes the palette and releases its focus trap before arming placement. A canvas click places the symbol at that point. With the keyboard, start at the viewport center, use arrow keys to position the preview and press Enter to place it. Insert at view center is also available as a direct action. Escape while the palette is open closes it. Escape while placement is armed cancels the preview and restores focus to Diagrams. Successful placement selects the new symbol and ends placement. In a native canvas label editor, Escape finishes editing using the existing text and history behavior. Examples insert as one complete editable graph and one personal history action. Center insertion places the symbol at the center of the current viewport. The selected symbol can be moved immediately. Announce the selected symbol and placement instructions.

**Editing and connections (E5–E6).** Pointer selection and the diagram object list reach the same objects. Arrow-key movement uses native increments. A selected source exposes Connect objects. Source and target selectors list eligible named objects, including lifelines where appropriate. Enter or a click submits. Escape cancels. Connector properties expose endpoint reassignment through the same selectors. A target highlights before pointer release and while selected in the keyboard control. Announce its label/type. Empty eligible-target lists disable submission and explain the next step. Release outside a valid target cancels this diagram connection gesture. Retain original endpoints for a canceled reattachment. Revalidate both objects on commit. Preserve endpoint identity through movement, resize and supported rotation. Labels follow their connector. Deleting a connected symbol and its attached arrows is one action (D-12). Undo restores all labels, styles and original links.

**Sequence (E7).** Moving participants horizontally moves their lifelines and corresponding endpoints without reordering messages vertically. Moving an activation retains its participant association. Section editing has Save section name and Discard section edits. Blank section names show validation without discarding the draft. Add section appends a labeled editable section. Removing a section preserves its diagram contents at their canvas positions and removes only its divider/label. One Undo restores the section. Keep at least one section and disable its removal with explanatory text. Preserving section contents and keeping one section are proposed details of D-05.

**Swimlanes (E8–E9).** An activity belongs to one lane or Canvas. Pointer drop into a lane and explicit Lane selection yield the same membership. Move lane and Move up/down carry all member activities and preserve arrows. The properties selector allows moving an activity without dragging. Removing an empty lane is one reversible action. Populated-lane removal requires the explicit destination/keep choice in E9 (D-08). Keep lane has initial focus and dismisses the dialog without changing the board. For the last lane, offer Keep activities on canvas and explain that another lane is required to move activities. Keep preserves positions and arrows. Move translates activities together into the chosen lane, preserving relative layout and connections. Remove only the chosen lane container. One Undo restores the lane, its membership and affected positions. Every removal path for a populated lane, including the Delete key, opens E9. Connections between its activities remain attached. Arrows attached directly to the removed lane itself follow D-12. The same Undo restores both the lane and those arrows.

**Concurrency, authorization and recovery (E4–E10).** Recheck access and target identity at commit. If a peer removes or replaces the source, target, lane or section while controls are open, invalidate that selection and require a fresh choice. If the populated lane's membership or chosen destination changes after confirmation opens, refresh the displayed count/choices and require a new explicit confirmation. Never silently use a stale destination or transfer list. Peers' text updates must not be silently overwritten by a stale form. Retain the draft and show changed-item feedback. During loss of edit permission, disable mutations and cancel uncommitted gestures while preserving harmless browsing state. Board access loss invokes the existing access-loss boundary. During disconnection, block new compound diagram mutations and retain drafts under existing recovery rules. An uncertain submitted action exposes Check status and prevents a duplicate retry until reconciliation. Mutation success means a complete graph change. Durable-save status continues through the existing board indicator. Undo/Redo is personal and must preserve unrelated peer changes. If concurrent deletion makes exact restoration unsafe, show existing history-conflict feedback and retain recoverable work.

**Responsive and fullscreen (E1–E10).** Validate at 390, 768 and 1456px widths and 200% browser zoom. Narrow layouts use a viewport-bounded modal sheet with internally scrolling body, reachable close and persistent action area. Tabs may wrap with complete labels. Cards use two columns when they fit, one otherwise. All overlays portal into the active fullscreen root. Escape closes only the top surface or cancels the active gesture first. Modal close returns focus to its opener, successful placement to selected canvas content. Dialogs contain focus. Background editing cannot fire from typing or dialog shortcuts. Menus use the existing 160ms settling transition. Reduced motion removes it.

## Copywriting Contract

| State / element | Exact default copy |
|---|---|
| Entry / title / search | Diagrams / Diagrams / Search diagrams |
| Symbol / example primary actions | Choose symbol / Insert example |
| Placement | Click to place {symbol}, or use the arrow keys and press Enter. |
| Placement alternative / cancel | Insert at view center / Cancel placement |
| Empty results heading / body | No matching diagrams / Try another search or choose another palette. |
| Empty board / object list | No diagram objects yet. Choose a symbol or insert an example. |
| Empty target list | No connection targets available. Add another symbol to connect. |
| Preview loading | Preparing preview… |
| Preview error | Preview unavailable. Retry the preview or choose another item. |
| Mutation pending | Applying diagram change… |
| Success | Diagram added. / Connection updated. / Lane removed. |
| Definite failure | The diagram change could not be applied. Your selection is still available. Choose Retry change. |
| Retry / uncertain / recovery | Retry change / Checking whether the diagram change was applied… / Check status |
| Changed object | This item changed while you were editing. Review it and apply your change again. |
| Missing target | This target is no longer available. Choose another target. |
| Read-only | Editing permission is required to change diagrams. |
| Disconnected | Reconnect to change diagrams. |
| Lane confirmation title | Remove {lane}? |
| Lane confirmation body | This lane contains {count} activities. Choose where to keep them. Use singular activity for one. |
| Lane choices and dismissal | Move activities to another lane / Keep activities on canvas / Keep lane |
| Section naming | Save section name / Discard section edits |
| Create or change a connection | Connect objects / Apply connection |
| Last lane | Add another lane to move these activities, or keep them on the canvas. |
| Changed lane | This lane or its destination changed. Review the activities and choose again. |
| Destructive actions | Remove lane / Remove section / Delete symbol. Lane removal uses E9, section and symbol deletion use reversible personal history. |
| Blank name validation | Enter a name before saving. |
| Minimum section | Keep at least one section in this frame. |

## UI Considerations

The coverage check identified 68 applicable states across the ten surfaces. Each row below proposes an observable result for implementation and browser testing. Keyboard access, fullscreen, reduced motion, connectivity and collaborator changes have additional criteria in the interaction contract.

| Surface | State | Expected behavior |
|---|---|---|
| E1 | loading | The Diagrams control keeps its place while board access loads. Keyboard or pointer activation cannot start a write during initialization. |
| E1 | error | If board access fails, the control cannot arm an insertion. The board's existing access or connection message remains reachable. |
| E1 | overflow | At narrow widths and in fullscreen the trigger is reachable from the drawing tools without covering the collaboration tools. |
| E1 | long-text | The trigger keeps its full accessible name at 200% zoom. Its tooltip stays inside the viewport and clears on dismissal. |
| E2 | empty | A family with no matching entries keeps family navigation reachable and offers a way back to its complete list. |
| E2 | loading | Opening the palette reserves its final bounds. Tab navigation and dismissal remain available while its items become ready. |
| E2 | error | A family that cannot render explains the failure inside the palette. Other available families remain reachable. |
| E2 | populated | One active family presents its symbols and editable example together. The active family is identifiable by keyboard and sight. |
| E2 | partial | An unavailable item is identified individually. Other available symbols remain selectable. |
| E2 | overflow | Only the palette body scrolls. Family switching and dismissal remain reachable at narrow widths and native 200% zoom. |
| E2 | zero-one-many | Keyboard traversal visits only available entries. empty, single-item and full families have a reachable exit. |
| E2 | long-text | A long family name remains identifiable without displacing close or scroll controls. |
| E3 | empty | A missing preview keeps the item name visible and offers a retry. A missing definition prevents insertion. |
| E3 | loading | A preview retains its dimensions and name while loading. A pending preview cannot trigger duplicate insertion. |
| E3 | error | A failed preview has a named fallback. An invalid example cannot place a partial graph. |
| E3 | populated | Each family exposes one named example and named symbols with distinguishable silhouettes. The example inserts editable parts. |
| E3 | partial | If only some entries are available, valid entries work and the unavailable ones explain their state. |
| E3 | overflow | The symbol grid fits the panel width. The last item can be reached using the keyboard and scrolled fully into view. |
| E3 | zero-one-many | At zero available entries a user can switch families. One and many previews retain the same navigation and activation behavior. |
| E3 | long-text | Long item names wrap or reveal their full text on focus. Adjacent click targets stay separate. |
| E4 | loading | A placement preview is temporary. A pending commit accepts a single submission and shows its outcome. |
| E4 | error | Escape, loss of access or a failed placement clears the preview and leaves previously saved objects intact. |
| E4 | overflow | Near a viewport edge, placement feedback stays visible and the user can cancel without scrolling outside the board. |
| E4 | long-text | Long symbol names in the placement cue leave the insertion point visible. |
| E5 | empty | On a blank board the same placement path creates a selected, editable symbol. An empty label can be edited again. |
| E5 | loading | A selected item waits for editing authority before a change. A read-only user can still inspect it. |
| E5 | error | A rejected edit preserves confirmed content and exposes the existing recovery or retry action. |
| E5 | populated | Users can distinguish and select the component parts of an example alongside existing independent board objects. |
| E5 | partial | If a peer removes a selected object, its controls release that target. The next command cannot silently act on a different object. |
| E5 | overflow | Selection controls can be reached after zoom and pan, including when a selected object is near the edge of the canvas. |
| E5 | zero-one-many | No selection hides object-specific actions. Single- and multi-selection offer only the actions valid for that selection. |
| E5 | long-text | Long labels and explicit line breaks stay editable and survive save and reopen without losing text. |
| E6 | empty | With no eligible target, canceling a new arrow leaves the board unchanged. canceling reattachment restores the original endpoint. |
| E6 | loading | Pending endpoint changes cannot be submitted again. A target highlight appears before the drop commits. |
| E6 | error | A removed or unavailable target cannot acquire a new attachment. A rejected reattachment preserves the confirmed label, style and endpoints. |
| E6 | populated | Attached arrows follow their intended objects. Solid messages and dashed responses retain their labels when either end is reattached. |
| E6 | partial | Losing the source or destination during a gesture discards the stale target and leaves unrelated objects untouched. |
| E6 | overflow | At either edge of the viewport, a focused endpoint or its keyboard action remains reachable after pan and zoom. |
| E6 | zero-one-many | Deleting an isolated symbol removes only that symbol. With one or many attached arrows, one Undo restores all original attachments and labels. |
| E6 | long-text | A long arrow label remains editable and never substitutes for the source or destination's identity. |
| E7 | empty | A fresh conditional frame has if and else sections. Clearing a guard in the editor retains the draft and prompts for a name before saving. |
| E7 | loading | Pending section changes accept one activation. The previous confirmed branch order remains legible. |
| E7 | error | A rejected section change preserves confirmed branches and messages. The user can return to the frame. |
| E7 | populated | The frame shows editable guards separated by dividers. After a participant moves, its lifeline follows and attached messages retain vertical order. |
| E7 | partial | If a peer removes the section being edited, the edit cannot land in another section by index. |
| E7 | overflow | All branch actions remain reachable with many sections at narrow widths or 200% zoom. |
| E7 | zero-one-many | New frames show if and else. One remaining section has a disabled removal action with an explanation. Every added section has its own editable name. |
| E7 | long-text | Long guards and participant names remain available for editing while adjacent guards and arrow labels stay distinguishable. |
| E8 | empty | An empty named lane accepts an activity. Its add and remove actions remain reachable. |
| E8 | loading | Pending lane edits receive one submission. Temporary drop feedback cannot change an activity's confirmed lane. |
| E8 | error | A rejected move or a vanished destination leaves confirmed lane membership and attached arrows intact. |
| E8 | populated | Moving a lane carries all of its activities. Moving one activity into another lane changes that activity's membership and preserves its connections. |
| E8 | partial | If a peer moves an activity or lane during a gesture, Dali rechecks the source and destination before changing membership. |
| E8 | overflow | With many lanes the board can pan to the last lane and its actions. Lane controls remain usable at native 200% zoom. |
| E8 | zero-one-many | An empty lane can be removed directly. A populated lane offers content-preserving removal choices. A single lane offers the canvas destination. |
| E8 | long-text | Long lane names remain readable on focus or edit and do not hide the lane actions. |
| E9 | empty | When no other lane remains, keeping activities on the canvas and canceling are both available. |
| E9 | loading | While the chosen removal is pending, confirm cannot resubmit it and a success message waits for acknowledgement. |
| E9 | error | A failed or uncertain removal preserves confirmed activities and connections. Retrying an uncertain removal requires reconciliation. |
| E9 | populated | The user can choose another named lane or keep activities on the canvas. One Undo restores original lane membership and arrows. |
| E9 | partial | If a peer changes the source membership or removes the chosen destination, the dialog updates and requests a fresh choice before moving anything. |
| E9 | overflow | A long destination list scrolls inside the dialog. The final option, Keep lane and the confirmation action remain keyboard reachable. |
| E9 | zero-one-many | Zero, one and several other lanes produce valid destination choices without silently selecting a new destination after a peer change. |
| E9 | long-text | Duplicate or long lane names can be distinguished when choosing a destination. accessible option names convey that distinction. |
| E10 | loading | A pending or uncertain action keeps its identity with its board. The UI offers status checking without replaying the write. |
| E10 | error | A confirmed failure permits a deliberate retry where safe. An unknown result remains unconfirmed until checked. |
| E10 | overflow | A recovery action remains visible in the active layout and fullscreen without covering the selected diagram or trapping keyboard focus. |
| E10 | long-text | Feedback wraps at narrow widths. The status and any recovery control remain accessible with a long object name. |

## Acceptance and Evidence

Verify each family through symbol placement, example insertion, label editing, connection creation/reattachment, connected movement, delete plus one Undo/Redo, durable reopen, duplicate, template capture/reinsert and PNG export. Verify participant movement preserves message order. Lane movement carries activities. Both populated-lane removal choices preserve arrows and restore with one Undo. Exercise peer target deletion, lane membership changes during confirmation, access loss, reconnect and uncertain-operation recovery. Exercise every authoring operation through keyboard and pointer, including zero-drag connection and membership paths. Inspect narrow and fullscreen rendered states, focus return, long text, partial previews and reduced motion. Record actual results separately from contract coverage. Preserve existing browser/assistive-technology acceptance boundaries.

## Registry Safety

Use the existing local control styles, icons and editable definitions to render previews and examples. All assets ship with the application.

## Contract review

The independent contract review passed all seven dimensions on 2026-11-23, covering copy, visual hierarchy, color, typography, spacing, registry safety and component inventory. The state check classified all ten surfaces and matched each of the 68 applicable states to an explicit behavior.

**User approved the interface and state coverage on 2026-11-28.** The proposed exact-center placement can overlap existing content. Arrow-key placement and named endpoint selectors allow keyboard-only editing. Escape closes the palette, cancels an uncommitted placement or finishes native text editing according to focus. Removing a conditional section keeps its contents on the canvas and requires one section to remain. These choices and the surface inventory are approved.

Existing connector label behavior passed 21 browser checks across Chromium, Firefox and WebKit on 2026-11-23. The checks exercised wrapping on three path shapes, typed labels near a viewport edge, explicit line breaks under zoom and font loading after a reload. See the [regression suite](../../../../tests/connector-labels.spec.ts) (existing connector label behavior). Phase 12 implementation and its acceptance tests follow UI review.
