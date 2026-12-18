---
phase: "10"
slug: reusable-product-and-roadmap-templates
status: approved
shadcn_initialized: false
preset: none
created: "2026-11-10"
---

# Phase 10 — Templates UI Design Contract

## Authority and Scope

Implements TPL-01, TPL-02, ROAD-01 and ROAD-02 from [REQUIREMENTS.md](../../v1-REQUIREMENTS.md) (approved acceptance requirements), using all twelve accepted decisions in [10-CONTEXT.md](10-CONTEXT.md) (capture, ownership, insertion and reliability decisions). Routine presentation choices below are researcher defaults for approval. Product decisions and this UI contract/state coverage are approved by the user on 2026-11-10. All seven checker dimensions passed. Implementation and rendered acceptance remain pending.

Sources inspected: [PROJECT.md](../../../PROJECT.md) (scope and access constraints), [ROADMAP.md](../../v1-ROADMAP.md) (sequential phase boundaries), [STATE.md](../../v1-STATE.md) (current phase and preserved deferrals), [09-UI-SPEC.md](../09-voting/09-UI-SPEC.md) (compact visual contract and single-row header amendment), [tokens.css](../../../../src/styles/tokens.css) (canonical colors, typography and spacing), [controls.css](../../../../src/styles/controls.css) (form and focus conventions), [header-responsive.css](../../../../src/header/header-responsive.css) (64px header and action overflow), [BoardLibrary.tsx](../../../../src/boards/BoardLibrary.tsx) (authorized library and protected previews), [BoardActionDialog.tsx](../../../../src/boards/BoardActionDialog.tsx) (dialog and uncertain-request patterns), and [templates.ts](../../../../src/boards/templates.ts) (current built-ins and new-board seeding). No Phase 10 technical research artifact was available at drafting time. These sources establish integration points; they do not demonstrate the new capture/asset pipeline.

Roadmaps are editable ordinary canvas compositions. Personal templates belong privately to their creator. Existing capture, access, save/recovery and collaborative undo boundaries govern the new surfaces. Deferred sharing, Gantt widgets and prior acceptance backlogs retain their dispositions. Public examples, fixtures and visual evidence use synthetic content.

## Design System

| Property | Value |
|---|---|
| Tool | none; existing manual application CSS tokens |
| Preset | Not applicable |
| Component library | Existing React components, native controls and dialog semantics |
| Icon library | Existing MenuIcon SVG family; one template/layout glyph |
| Font | var(--dali-font), locally bundled Dali UI / Inter |
| Initialization decision | Inherit the accepted manual system and Phase 9 compact refinements; no initialization required |

No packaged component inventory is claimed. Reuse library cards, form labels, dialog focus restoration, menu behavior, protected image loading and board save-state feedback. Inspect any reused component's behavior in its actual integration; this list is illustrative. No registry or external asset download is required.

## Spacing Scale

| Token | Value | Usage |
|---|---|---|
| --dali-space-1 | 4px | Icon/label and metadata gaps |
| --dali-space-2 | 8px | Related controls, grid gaps, field vertical padding |
| --dali-space-4 | 16px | Card inset, field horizontal padding, dialog padding and viewport gutters |
| --dali-space-5 | 24px | Distinct form sections |
| --dali-space-6 | 32px | Empty-state inset |
| --dali-space-7 | 48px | Optional major separation in roomy layouts |
| calc(2 * var(--dali-space-6)) | 64px | Available page-level separation; no forced whitespace in compact dialogs |

New template surfaces use only the declared 4/8/16/24/32/48/64px spacing scale. Scope overrides to these surfaces where inherited controls use 12px padding; use 8px vertical and 16px horizontal field padding. Existing global tokens and neighboring surfaces remain inherited. Structural dimensions: gallery maximum width 720px, capture/preview maximum width 640px, rename/delete maximum width 440px; minimum viewport gutter 16px. Cards have a 16:9 preview slot. Gallery columns use minmax(0, 1fr). Controls and form inputs have a 44px minimum hit target; existing fine-pointer header targets may remain 40px, becoming 44px for coarse pointers. Glyphs are 18px. Reuse 8px control, 12px panel and 16px dialog radii. Radius, typography and structural dimensions are separate from the spacing scale.

## Typography

Exactly three sizes and two weights in new template chrome. Canvas-authored content retains its own formatting.

| Role | Size | Weight | Line Height |
|---|---|---|---|
| Supporting copy and metadata | 12px | 400 | 1.5 |
| Body, labels, search and fields | 14px | 400 | 1.5 |
| Card titles and action labels | 14px | 600 | 1.5 |
| Dialog heading | 16px | 600 | 1.25 |

Card names occupy at most two visual lines, with a focus/touch-accessible full-name disclosure and complete accessible name. Detail headings, warning rows, instructions and errors wrap with overflow-wrap:anywhere. Input values remain editable and horizontally scroll within their fields; never truncate saved values to fit the UI. Buttons wrap and grow vertically. User-authored canvas fonts are excluded from these three chrome sizes.

## Color

Approximate 60/30/10 balance applies to gallery/dialog chrome; authored previews and canvas content are independent. Accent is an upper visual budget.

| Role | Value | Usage |
|---|---|---|
| Dominant (60%) | --dali-surface #FFFFFF | Dialog body, cards, fields |
| Secondary (30%) | --dali-surface-subtle #F4F1F8 | Preview backdrop, quiet summaries, tabs track |
| Accent (10%) | --dali-accent #6840E8 | Primary create/insert/save action, active tab indicator and focus |
| Accent ink / tint | #4E2AA5 / #EEE8FF | Selected template outline/label context |
| Text / secondary | #171126 / #6B6179 | Content / metadata |
| Divider / field boundary | #E4DEEB / #91859F | Separation / input edges |
| Warning | #865900 on #FFF4DA | Omitted content and unconfirmed/offline state |
| Destructive | --dali-danger #B12D52 | Confirmed delete action |
| Error | #B12D52 on #FFF0F4 | Validation and failed-operation feedback |

Accent reserved for: the active tab, selected-template indicator, keyboard focus and the single primary action in the current surface. Rename, Replace content, preview navigation, search clear, Close templates, Discard template draft, Keep name, Keep current content, Keep template, Retry loading and Check status are neutral. A selection uses an outline and explicit selected state, not color alone. Errors and warnings carry readable text. Match inherited shadows; avoid decorative gradients or illustrations.

## Layout and Interaction Contracts

### E1 — Entry controls and capability boundaries

The board library offers Create from template beside its existing board-creation action. Canvas users open Templates through the existing board menu; Save as template is a sibling action for eligible users. Keep the current single 64px header row. Compact layouts route menu entries through existing overflow; introduce no additional persistent header row or status pill.

Library entry opens E2 in new-board mode. Canvas Templates opens E2 in insertion mode and visibly identifies the current board as destination. A card click opens E3; it never writes immediately. Source capture starts E5. Ineligible operations are absent from the ordinary menu; if a previously opened surface loses eligibility, preserve the surface with a specific explanation and disabled dependent action until access handling takes over.

| Effective authority | Create board from template | Insert into current board | Capture template from current board |
|---|---|---|---|
| Eligible member with Owner/Editor write capability | Allowed by current board-creation capability | Allowed with active write capability | Allowed with active write capability |
| System-wide Viewer on a previously owned board | Unavailable | Allowed only under retained effective Owner capability | Allowed only under retained effective Owner exception |
| Viewer on shared board | Unavailable for system Viewers; otherwise existing global creation capability governs library creation | Unavailable | Unavailable |
| Unknown/revalidating authority | Disabled pending verification | Disabled | Disabled |

Personal-template management additionally requires creator identity and current template mutation authority. The Owner exception is evaluated for its source/destination board; it never supplies global new-board capability. Authorization is revalidated when committing, including direct entry and stale dialogs. Reading a template never grants access to its source board. Creation grants follow existing private-board ownership rules.

### E2 — Compact gallery, search and personal actions

Use one titled modal gallery, Templates, with Built-in and My templates tabs, labeled Search templates input and a close button. New-board and insertion modes share the same catalog and UI; a short destination line makes the action explicit. Open Built-in initially; retain tab/query while navigating details and back within this opening. Closing and reopening starts a fresh browse session. Search filters template names and short catalog descriptions within the active tab, case-insensitively. Tab changes retain query with a visible Clear search action; announce result count politely after input settles.

The gallery's primary focal point is the template preview grid. Within each card, visual reading priority is preview first, name second, then subordinate description/private metadata. Each card contains a stable 16:9 thumbnail, name and short description or private-template metadata. The main card button opens preview. Personal cards additionally have a separate Actions for {name} menu containing Rename template, Replace content and Delete template; keep interactive elements as siblings, never nested buttons. Built-in cards offer preview/use only. My templates has a Private to you subtitle. Avoid adding sharing controls.

Zero personal items uses the personal-empty copy with save guidance; zero search matches uses the search-empty copy and Clear search. One result retains normal card size and singular result copy; many results scroll within the dialog. Names and assets are loaded only within current authorized account scope. Loading keeps the tab/search frame and skeleton preview slots; an unknown list never displays the zero-items state. A list failure offers Retry loading. Cached authorized metadata may remain visible as stale while disconnected, with dependent mutations blocked until fresh capability/content verification.

### E3 — Template detail, media and new-board creation

The detail replaces gallery content within the same modal stack level. Header contains Back to templates, full wrapping name and Close. Show a larger contained preview with short purpose, content-kind/count summary and any compatibility findings. Provide a textual description of the layout and included content for users who cannot inspect the preview. A preview image is supplementary; it carries concise alt text and no inaccessible image-only instructions.

In new-board mode, include a persistent Board name label, initialized from the template name. Reuse current board-title validation and display its exact constraints/errors; preserve invalid input. Primary CTA: Create board. Revalidate template revision, assets, identity and global creation capability. During submission disable mutations and use Creating board…; retain the original operation/destination until reconciled. Navigate once to the confirmed created board and focus the canvas heading. Do not mark template creation as saved until its required content/assets are durably acknowledged. New-board template content is the board baseline; the user's first Undo applies to their first subsequent edit.

Thumbnail rendering failure uses Preview unavailable plus the textual content summary and Retry preview. If structured content and required images have independently passed validation, a failed thumbnail alone does not block use. Missing required source image bytes, unsupported format/content version, incomplete structure or unresolved access blocks create/insert with actionable copy. Never create a complete-looking copy with missing images. The preview shows the exact version that will be instantiated. If the template changes before submission, reload the detail, explain the change and require review and a fresh action. If deleted elsewhere, return to the list with a deletion notice and stable focus.

### E4 — Insert into canvas, selection and Undo

Insertion-mode detail names the destination board and offers Insert template. On deliberate activation, revalidate current write authority, template revision and complete required assets. Construct one independent copy with fresh identities and internal connections remapped. Commit the insertion as one local history action, with the existing durable-save and collaboration machinery. One immediate Undo removes the insertion as a unit; Redo restores that copy according to existing history semantics. Undo after another person's intervening edits must preserve their independent work and use existing protected/conflict feedback rather than silently deleting it. Never reset existing board history, even though the current new-board helper resets its baseline history.

Place the copy in an empty visible area with 32px clearance where possible. If no visible region fits, place adjacent to existing canvas content, pan/fit locally to the new objects and announce the placement. Avoid covering existing objects. Do not move or resize pre-existing content to make room. Select inserted objects and return focus to the canvas. Selection and viewport navigation are local; preserve established follow/presentation navigation rules and never initiate a presentation for insertion. Existing board save indicators report pending, saved and failed states accurately; Template inserted means the canvas action occurred, with durability reported separately.

Prepare all required content/assets before committing a visible insertion; failed preparation leaves the board unchanged. A request whose outcome is unknown cannot be retried as a second insertion. Reconciliation finds the original operation and its inserted identities; it must never replay into a different board/account. Inserting two deliberate copies results in independent content and images. Editing or deleting the source template does not alter either copy.

### E5 — Capture preview and save form

Save as template opens a 640px maximum modal with a frozen capture snapshot. With selection, title is Save selection as template; with zero selection, title is Save board as template and the scope summary explicitly says Whole board. Do not automatically broaden a partial selection after opening. Show name input, scope/object count, contained preview, included content summary, exclusions and Save template. The default name is {board name} template; template-name default limit is 1–120 Unicode code points after trimming outer whitespace. Keep attempted input, show validation inline, and never truncate silently. Duplicate names are allowed; use existing stable identity and updated metadata to distinguish cards.

Preview reflects the captured snapshot, so ongoing board edits do not silently change the submitted content. Refresh capture is an explicit neutral action available when authorized; it preserves the entered name and rebuilds the preview, summary and findings. A selected group/frame/map must expose exactly which nested objects it captures in the summary. Technical research must establish closure and supported kinds from actual serializers before implementation; the UI may not imply invisible descendants are included without capture evidence.

Preserve supported object content, text formatting, internal connections and required images. Always display a concise excluded-data note covering comments, drafts, participants/access, timer and voting state. Show unsupported object counts/kinds and external-connection findings before save. Each finding lists a readable label/kind, reason and whether that item or connection will be omitted. For capture with supported content and deliberate omissions, require an unchecked Save supported content only checkbox before enabling Save template. All-unsupported or genuinely empty captures cannot be saved; show the corresponding guidance. Missing required images or failed serialization is a blocking failure, rather than an optional omission. Do not flatten editable content into a screenshot to bypass support limitations.

Saving requires connectivity and current source authority. Keep the snapshot and entered name through confirmed failure while the dialog remains open. On success, show Template saved and offer Open My templates; the source canvas remains unchanged. The pre-submit dismiss action is Discard template draft: it closes and clears the unsaved snapshot and entered details. Its icon accessible name uses the same label. Escape before submission performs that same documented dismissal; show the adjacent note Closing discards this unsaved template draft. Ordinary draft capture is not promised across reload. Closing while submitting/uncertain follows E7 so the original intent remains recoverable. Saved content and required images become standalone personal-template assets; later source edits, deletion or access loss cannot break an already confirmed authorized capture.

### E6 — Rename, replace and delete personal templates

Rename opens a 440px maximum dialog with Template name, prefilled current name, Save name and Keep name. Use E5 validation. Reconcile an uncertain rename before allowing another name submission; no optimistic rename is presented as saved.

Replace content is available from a writable-board context. It opens E5 using the current explicit selection or Whole board fallback, identifies the template being replaced and preserves its name. Primary action: Replace template content. The dismiss action is Keep current content; it closes and discards the unsaved replacement capture while preserving the stored template. Its close icon and pre-submit Escape have the same effect. Display the replacement consequence prominently beside the preview and require review of any omission findings. In library-only context, show Open an editable board to replace this template’s content and disable that action with this explanation. Do not add a separate board picker. A changed/deleted template revision produces a conflict and fresh review; never overwrite unseen changes from another tab. Replacement updates future copies after confirmation. Existing instantiated content remains independent. No content-replacement undo is promised.

Delete uses a consequence dialog named Delete template? with full template name, Delete template and Keep template. Initial focus is Keep template. Delete is the destructive action and requires explicit confirmation; it removes this personal template from future use while instantiated boards remain unchanged. No Undo toast is offered for template deletion. On confirmed deletion focus the next card, previous card, or My templates heading when empty. Concurrent deletion uses the already-removed copy and refreshes the list. Canceling any pre-submit confirmation leaves data intact.

### E7 — Progress, unknown outcomes, access and lifecycle

Every mutation has separate preparing, awaiting acknowledgement, unknown outcome, confirmed failure and confirmed success states. Pending feedback is local and action-specific; reserve its space so buttons do not jump. Unknown outcome switches the primary action to neutral Check status and freezes submitted fields plus competing mutation/close actions until the outcome is known, matching existing board dialogs. This checks the original operation receipt; it never creates fresh intent. Announce why closing is temporarily unavailable. A definitive unapplied result restores editable draft and a deliberate retry action. Connection restoration refreshes authority/receipts only; it never auto-submits.

The pending operation remains scoped to original account, template version and destination. Refresh or browser navigation during an unknown mutation must recover its original status before offering a new equivalent submission; retain only the minimal recovery record needed by the approved technical design. No persistence of unsent capture drafts is promised. Durable receipt retention, asset cleanup and operator backup policy belong to technical research and any required approval gate; this UI draft does not authorize those choices.

Permission changes invalidate pending UI immediately after revalidation. Loss of write authority with read access retained disables insertion/capture, keeps safe guidance visible and preserves draft details only while their content remains authorized. Loss of source-board read access clears protected unsaved captures and preview URLs. A previously confirmed standalone personal template remains available through its own authorization. Account change/sign-out clears old-account lists, previews, fields and object URLs and yields to the existing session boundary; late responses cannot populate the new account. A global Viewer downgrade removes new-board creation immediately while the previously owned-board exception remains bounded to that board. A denied status lookup must not reveal protected operation results.

Errors appear beside the dependent action and wrap. Known authorized content may remain visible offline with a stale label; unknown permissions block action. Successful notices are short, polite and avoid focus capture. A remote template update/deletion updates only affected cards without stealing focus; if the focused card disappears, move to the nearest surviving card or heading and announce the change.

## Built-in Content and Asset Contract

| Template | Required editable composition | Synthetic seed examples |
|---|---|---|
| Customer roles | Labeled sections for role, goals, activities, needs and context; one-line instructions | Workspace coordinator; prepare weekly review |
| PMF: pains and gains | Customer jobs, pains, gains, proposed value and evidence areas | Find the next action; repeated setup; faster handoff |
| Assumptions and findings | Assumption, test/question, finding and next step areas; distinguish evidence from hypotheses in text | New members need a checklist; interview three volunteers |
| Design sprint | Understand, define, sketch, decide and test frames; brief exercise prompts and editable notes | Choose a first-use problem; sketch two approaches |
| Roadmap | Now / Next / Later columns with goal, feature, release and status cards; text labels, shapes and editable arrows/icons | Goal: easier setup; Feature: checklist; Release: first pilot; Status: exploring |

Each has concise editable instructions and a few examples, clearly labeled Example where necessary. Roadmap status uses text plus optional color; columns, cards, connectors and labels remain independently editable. No date fields, auto-scheduling or semantic roadmap metadata is introduced. Preserve existing Blank/Brainstorm/Mood Board/Storyboard library entry availability; Blank retains its normal new-board creation path and need not offer insertion of zero objects. New catalog thumbnails are generated from the actual synthetic composition, with contained fit and stable background; avoid external stock imagery. Synthetic local reference-image fixtures exercise asset copying and preview failure. Authored imported images retain proportions and visual adjustments through capture when supported. Unavailable thumbnail and missing required image bytes have distinct states as specified in E3.

## Responsive, Fullscreen and Accessibility Contract

| Viewport | Required composition |
|---|---|
| 1440px | Centered 720px gallery; three equal columns; 640px detail/capture; 440px confirmations |
| 707px | Gallery width 675px within 16px gutters; two equal columns; detail/capture clamped to 640px |
| 390px | Width 358px; one-column gallery and forms; stacked preview/findings/actions |
| 320px | Width 288px; one column; full wrapping headings; vertically stacked actions without horizontal document scrolling |
| Fullscreen | Mount modal and backdrop within the active fullscreen element; keep keyboard and close behavior coherent with native fullscreen |

Use maximum height equal to the visual viewport minus 32px and safe-area insets. Keep heading/close and action footer reachable while the body scrolls; never pin enough chrome to hide the only field on a short viewport. At 200% zoom use the equivalent narrow layout. Software keyboard resize scrolls the focused field and its error into view. Breakpoints: three columns at gallery available width at least 688px, two at 480–687px, one below 480px. Card/media order follows DOM reading order.

Opening a template modal closes local menu/popover presentation while preserving existing comments/voting drafts and timer/presentation state. Underlying canvas gestures, editing shortcuts and vote-click targets are inert while modal. After insertion return to canvas without casting a vote; Escape closes the topmost editable dialog or detail first, then gallery, respecting E7's unresolved-operation boundary. Native fullscreen Escape behavior must be tested separately from DOM key interception.

Use an accessible modal title and contained focus. Gallery opens on its heading, rename on its name field, delete on Keep template; invalid submission focuses the first invalid field. Closing restores the exact initiating control, its overflow/menu trigger if needed, or canvas/library heading if removed. Tabs use correct tab/tablist/tabpanel semantics and Left/Right/Home/End navigation; Tab enters search then cards. Buttons and menus use normal Enter/Space and Escape behavior; no new global shortcut. Preserve IME composition; Enter during composition does not submit. Persistent labels and aria-describedby connect guidance/errors to inputs. Selection and progress have textual equivalents, with polite live announcements for count or operation transitions; actionable failure uses one alert, avoiding repeated announcements on every poll.

Minimum contrast targets: normal text 4.5:1 and meaningful control boundaries/focus 3:1, checked against rendered colors. Keep 2px violet focus outlines with 2px offset visible and unclipped. Tooltip information is also reachable by focus/touch. Respect reduced motion: remove panel settling and smooth fit/pan animations, keep static progress text. No automatic sound or celebratory movement. Required images have meaningful text alternatives where available; decorative thumbnails paired with the same card label may use empty alt. Empty alt never replaces the textual detailed preview summary.

## Copywriting Contract

| Element/state | Exact copy |
|---|---|
| Library entry | Create from template |
| Canvas menu entries | Templates / Save as template |
| Gallery title/tabs/search | Templates / Built-in / My templates / Search templates |
| Personal scope | Private to you |
| Destination | Insert into {board name} |
| Primary create / insert / capture | Create board / Insert template / Save template |
| Gallery/detail close | Close templates |
| Capture dismiss / draft guidance | Discard template draft / Closing discards this unsaved template draft. |
| Replace dismiss | Keep current content |
| Personal empty heading | No saved templates yet |
| Personal empty body | Open a board you can edit, select content, then choose Save as template. |
| No search results | No templates match your search. Clear search to see this tab’s templates. |
| Catalog unexpectedly empty | Templates are unavailable. Retry loading to check again. |
| Empty capture | There’s no canvas content to save. Add objects, then open Save as template again. |
| Unsupported-only capture | This capture has no supported content. Choose supported objects and try again. |
| Gallery loading / failure | Loading templates… / Templates could not be loaded. Retry loading to get the latest list. |
| Thumbnail fallback / retry | Preview unavailable / Retry preview |
| Content loading | Preparing template content… |
| Asset failure | Required images could not be loaded. Retry loading before using this template. |
| Capture preparation failure | This capture could not be prepared. Your details are kept here. Refresh capture to try again. |
| Unsupported version | This template uses unsupported content. Choose another template or check for an application update. |
| Scope summary | Selected content: {n} objects / Whole board: {n} objects |
| Omission heading | Review content that will be left out |
| Omission acknowledgement | Save supported content only |
| Excluded data | Comments, drafts, participant and access details, timers, and voting state are excluded. |
| External connection finding | Connection to an object outside this capture will be omitted. |
| Name field/error | Template name / Enter a template name from 1 to 120 characters. |
| Capture refreshing | Refreshing capture… |
| Save pending / confirmed | Saving template… / Template saved |
| New board pending | Creating board… |
| Insertion pending / applied | Inserting template… / Template inserted |
| Placement fallback | Template placed beside existing content. The inserted objects are selected. |
| Rename actions | Rename template / Save name / Keep name |
| Replace title/action | Replace template content |
| Replace consequence | Future insertions will use this content. Existing copies stay as they are. |
| Replace library guidance | Open an editable board to replace this template’s content. |
| Delete title | Delete template? |
| Delete consequence | Delete “{name}” from My templates? Existing board copies stay as they are. This cannot be undone. |
| Delete confirm/cancel | Delete template / Keep template |
| Delete pending/success | Deleting template… / Template deleted |
| Name pending / replace pending | Saving name… / Replacing template content… |
| Rename / replace success | Template renamed / Template content replaced |
| Already removed | This template was already deleted. Choose another template. |
| Changed revision | This template changed. Review the latest preview before continuing. |
| Offline | Connection lost. Reconnect and check access before continuing. Your open draft is kept. |
| Unknown outcome | This action is unconfirmed. Check its status before trying again or closing this dialog. |
| Receipt action / pending | Check status / Checking action status… |
| Confirmed failure | This action was not completed. Your open draft is kept. Review it and try again. |
| Read-only change | Your access changed. Editing actions are unavailable for this board. |
| New-board denied | Your account cannot create new boards. |
| Source access loss | Access to the source board was removed. This unsaved preview has been cleared. |
| Template access loss | This template is no longer available to your account. |

Use correct singular/plural: 1 template / {n} templates, 1 object / {n} objects, 1 image / {n} images, 1 connection / {n} connections. Error and empty guidance must match actual capability: when capture is unavailable, personal-empty guidance becomes Saved templates appear here. Capture requires permission to edit an eligible board. E7's offline draft-preservation statement applies only while authorized; after read-access loss replace it with the relevant clearing message. Pair insertion applied copy with existing board-save state; never imply durability from the insertion notice alone.

## UI Considerations

The compiled GSD UI-consideration probe ran on 2026-11-10 against all seven authored element mappings below. Manual review retained each surface's combined kinds rather than relying solely on heuristic classification. Result: **42 applicable, 42 resolved with explicit criteria, zero unresolved, zero unclassified**. These are specified acceptance criteria, not executed UI tests. The user approved the surface inventory and state coverage on 2026-11-10.

### Element-kind mapping for probe input

| ID | Element description | Explicit elements |
|---|---|---|
| E1 | Entry navigation controls with capability explanations | nav, interactive-control, static-content |
| E2 | Template gallery list, tabs, search form and preview media | form, list-collection, nav, media, interactive-control, static-content |
| E3 | Detail preview media, content list, board-name form and create action | form, list-collection, nav, media, interactive-control, static-content |
| E4 | Insertion action, selection feedback and undo navigation | interactive-control, nav, static-content |
| E5 | Capture form, preview media and compatibility finding list | form, list-collection, media, interactive-control, static-content |
| E6 | Rename, replacement and deletion confirmation forms and action menu | form, nav, interactive-control, static-content |
| E7 | Recovery feedback and receipt/retry controls | interactive-control, static-content |

| ID | Surface | Category | Status | Verification | Acceptance truth |
|---|---|---|---|---|---|
| UI-01 | E1 | loading | resolved | explicit | Preserve stable frames/targets and action-specific feedback; unknown capability/content never enables a dependent mutation. |
| UI-02 | E1 | error | resolved | explicit | Distinguish fetch, thumbnail, required-asset, permission, revision-conflict, definitive-failure and uncertain-receipt recovery paths. |
| UI-03 | E1 | overflow | resolved | explicit | Scroll dialog bodies, clamp media and menus to viewport; keep controls reachable at 320px, keyboard resize and 200% zoom. |
| UI-04 | E1 | long-text | resolved | explicit | Card labels use bounded display with accessible full text; detail names/messages wrap, fields retain full editable values, buttons reflow. |
| UI-05 | E2 | empty | resolved | explicit | Distinct personal-empty, no-results and unavailable-built-ins copy; no-data UI waits for confirmed list completion. |
| UI-06 | E2 | loading | resolved | explicit | Preserve stable frames/targets and action-specific feedback; unknown capability/content never enables a dependent mutation. |
| UI-07 | E2 | error | resolved | explicit | Distinguish fetch, thumbnail, required-asset, permission, revision-conflict, definitive-failure and uncertain-receipt recovery paths. |
| UI-08 | E2 | populated | resolved | explicit | Named catalog cards, contained preview and textual summaries/findings match actual content; private actions are creator-scoped. |
| UI-09 | E2 | partial | resolved | explicit | Available authorized names render with unavailable-thumbnail fallback; incomplete authority/content blocks dependent actions. |
| UI-10 | E2 | overflow | resolved | explicit | Scroll dialog bodies, clamp media and menus to viewport; keep controls reachable at 320px, keyboard resize and 200% zoom. |
| UI-11 | E2 | zero-one-many | resolved | explicit | Zero states have specific guidance; one item retains bounded card geometry; many cards/findings scroll, with singular/plural counts and no hidden omissions. |
| UI-12 | E2 | long-text | resolved | explicit | Card labels use bounded display with accessible full text; detail names/messages wrap, fields retain full editable values, buttons reflow. |
| UI-13 | E3 | empty | resolved | explicit | Missing preview uses textual summary; empty new-board name validates; absent structured content blocks use with E3 failure guidance. |
| UI-14 | E3 | loading | resolved | explicit | Preserve stable frames/targets and action-specific feedback; unknown capability/content never enables a dependent mutation. |
| UI-15 | E3 | error | resolved | explicit | Distinguish fetch, thumbnail, required-asset, permission, revision-conflict, definitive-failure and uncertain-receipt recovery paths. |
| UI-16 | E3 | populated | resolved | explicit | Named catalog cards, contained preview and textual summaries/findings match actual content; private actions are creator-scoped. |
| UI-17 | E3 | partial | resolved | explicit | Missing thumbnail permits use only after full content validation; missing required images blocks; explicit omission list and acknowledgement govern mixed supported captures. |
| UI-18 | E3 | overflow | resolved | explicit | Scroll dialog bodies, clamp media and menus to viewport; keep controls reachable at 320px, keyboard resize and 200% zoom. |
| UI-19 | E3 | zero-one-many | resolved | explicit | Zero states have specific guidance; one item retains bounded card geometry; many cards/findings scroll, with singular/plural counts and no hidden omissions. |
| UI-20 | E3 | long-text | resolved | explicit | Card labels use bounded display with accessible full text; detail names/messages wrap, fields retain full editable values, buttons reflow. |
| UI-21 | E4 | loading | resolved | explicit | Preserve stable frames/targets and action-specific feedback; unknown capability/content never enables a dependent mutation. |
| UI-22 | E4 | error | resolved | explicit | Distinguish fetch, thumbnail, required-asset, permission, revision-conflict, definitive-failure and uncertain-receipt recovery paths. |
| UI-23 | E4 | overflow | resolved | explicit | Scroll dialog bodies, clamp media and menus to viewport; keep controls reachable at 320px, keyboard resize and 200% zoom. |
| UI-24 | E4 | long-text | resolved | explicit | Card labels use bounded display with accessible full text; detail names/messages wrap, fields retain full editable values, buttons reflow. |
| UI-25 | E5 | empty | resolved | explicit | Zero selection offers Whole board; zero supported captured objects disables Save with empty/unsupported-only guidance. |
| UI-26 | E5 | loading | resolved | explicit | Preserve stable frames/targets and action-specific feedback; unknown capability/content never enables a dependent mutation. |
| UI-27 | E5 | error | resolved | explicit | Distinguish fetch, thumbnail, required-asset, permission, revision-conflict, definitive-failure and uncertain-receipt recovery paths. |
| UI-28 | E5 | populated | resolved | explicit | Named catalog cards, contained preview and textual summaries/findings match actual content; private actions are creator-scoped. |
| UI-29 | E5 | partial | resolved | explicit | Missing thumbnail permits use only after full content validation; missing required images blocks; explicit omission list and acknowledgement govern mixed supported captures. |
| UI-30 | E5 | overflow | resolved | explicit | Scroll dialog bodies, clamp media and menus to viewport; keep controls reachable at 320px, keyboard resize and 200% zoom. |
| UI-31 | E5 | zero-one-many | resolved | explicit | Zero states have specific guidance; one item retains bounded card geometry; many cards/findings scroll, with singular/plural counts and no hidden omissions. |
| UI-32 | E5 | long-text | resolved | explicit | Card labels use bounded display with accessible full text; detail names/messages wrap, fields retain full editable values, buttons reflow. |
| UI-33 | E6 | empty | resolved | explicit | Blank name validates; absent authoritative template disables mutation and displays deleted/unavailable state. |
| UI-34 | E6 | loading | resolved | explicit | Preserve stable frames/targets and action-specific feedback; unknown capability/content never enables a dependent mutation. |
| UI-35 | E6 | error | resolved | explicit | Distinguish fetch, thumbnail, required-asset, permission, revision-conflict, definitive-failure and uncertain-receipt recovery paths. |
| UI-36 | E6 | partial | resolved | explicit | Incomplete or stale template identity/revision blocks confirmation until refreshed; invalid attempted names remain editable. |
| UI-37 | E6 | overflow | resolved | explicit | Scroll dialog bodies, clamp media and menus to viewport; keep controls reachable at 320px, keyboard resize and 200% zoom. |
| UI-38 | E6 | long-text | resolved | explicit | Card labels use bounded display with accessible full text; detail names/messages wrap, fields retain full editable values, buttons reflow. |
| UI-39 | E7 | loading | resolved | explicit | Preserve stable frames/targets and action-specific feedback; unknown capability/content never enables a dependent mutation. |
| UI-40 | E7 | error | resolved | explicit | Distinguish fetch, thumbnail, required-asset, permission, revision-conflict, definitive-failure and uncertain-receipt recovery paths. |
| UI-41 | E7 | overflow | resolved | explicit | Scroll dialog bodies, clamp media and menus to viewport; keep controls reachable at 320px, keyboard resize and 200% zoom. |
| UI-42 | E7 | long-text | resolved | explicit | Card labels use bounded display with accessible full text; detail names/messages wrap, fields retain full editable values, buttons reflow. |

## Research Handoff and Acceptance Obligations

1. Establish supported capture kinds, nested-container closure, formatting, internal/external connection handling and asset portability from actual serializers. Expose the verified matrix through E5 findings before use. The UI contract does not pre-claim support for all object types. An inability to support a required primitive must be surfaced for disposition rather than silently weakening TPL-02.
2. Define durable template/asset storage, version conflict checks, exact-operation recovery and receipt lifetime before implementation. Preserve the separation between user-accepted product behavior and any new consequential storage/retention approval.
3. Verify independent copies after source edits/deletion and template replacement/deletion, using a fresh authorized browser and service restart. Verify images, rich text, hierarchy and connectors for every supported kind. Confirm excluded collaboration metadata is absent from template payloads and thumbnails.
4. Exercise double-click/retry, interrupted response, refresh, disconnect/reconnect, multi-tab mutation conflicts and required-image failure. There must be one result per original operation; no automatic submission on reconnect. Verify board baseline creation versus single-action insertion Undo/Redo and preservation of another person's independent edits.
5. Exercise permission downgrade/revocation/account change in gallery, preview, capture, submission and receipt recovery. Include a system Viewer who remains Owner of an existing board, verifying capture/insertion under that exception and denial of new-board creation.
6. Inspect actual rendered states at 1440, 707, 390 and 320px, 200% zoom, keyboard-only and reduced motion; test fullscreen mounting, focus restoration, IME entry, long names, empty/many lists, thumbnail failure and image failure. Keep existing comments drafts, timer and voting controls usable after modal closure. Complete the requested Impeccable visual UX audit before phase closure. Existing native/assistive-technology backlog deferrals remain explicit.

No unresolved product question was introduced by this draft. Technical support and storage decisions remain research obligations, with consequential findings routed through the appropriate approval gate. Checker and probe results are recorded below; user contract approval was received on 2026-11-10.

## Registry Safety

| Registry | Blocks Used | Safety Gate |
|---|---|---|
| None | None | Not applicable; inherited manual system, no shadcn initialization or third-party blocks |

## Checker Sign-Off

- [x] Dimension 1 Copywriting: PASS
- [x] Dimension 2 Visuals: PASS
- [x] Dimension 3 Color: PASS
- [x] Dimension 4 Typography: PASS
- [x] Dimension 5 Spacing: PASS
- [x] Dimension 6 Registry Safety: PASS
- [x] Dimension 7 Inventory Provenance: PASS / not applicable with Tool: none

**Checker:** All seven dimensions PASS after one revision, independently reviewed on 2026-11-10. Initial copywriting and spacing findings were corrected; preview hierarchy is explicit.

**Approval:** User explicitly approved the contract and state coverage on 2026-11-10 and authorized research, planning and implementation. The state probe is complete. No implementation, rendered verification or phase completion is claimed.
