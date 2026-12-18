# Phase 09: Voting - Research

**Researched:** 2026-11-06
**Domain:** Durable private voting over an authenticated collaborative canvas
**Confidence:** MEDIUM — existing seams inspected directly; proposed voting contracts require implementation and behavioral verification.

<user_constraints>
## User Constraints (from CONTEXT.md)

Source: [09-CONTEXT.md](09-CONTEXT.md) (approved voting decisions), lines 14–37 and 57–58. The following decision text is verbatim. [VERIFIED: .planning/phases/09-voting/09-CONTEXT.md:14-58]

<!-- DATA_72bc91e4_START -->
### Session setup
- D-01: Any Owner or Editor can start and manage a session; one active voting session per board.
- D-02: The facilitator explicitly selects sticky notes, text-bearing shapes or mind-map topics before starting.
- D-03: Invite selected Owners/Editors; each explicitly joins. Viewers observe, preserving the system-wide read-only rule.
- D-04: Freeze the eligible-card list and invited participants once voting starts; cancel and create a new session to change them.

### Ballot rules
- D-05: Default to 5 votes per invited participant; the facilitator can assign a different allowance to each person before starting. Allowances stay fixed during voting.
- D-06: Allow a participant to put multiple votes on the same card, up to their remaining allowance.
- D-07: Participants can add or remove their own votes until voting ends; removing a vote restores that allowance. Spending every vote is optional.
- D-08: During voting, show each participant only their own votes and remaining allowance. After voting ends, reveal aggregate totals without identifying individual voters, including to facilitators.

### Results and continuity
- D-09: Any Owner/Editor can explicitly end voting and reveal results to everyone with board access. Confirm before ending; canceling a session discards its ballots without revealing results.
- D-10: Show a compact ranked list with vote totals and matching badges on eligible cards; ties share rank. Clicking a result locates its card. Keep completed results available after refresh, with a deliberate action to start a fresh session.
- D-11: Keep cards editable and movable. Deleting an eligible card during voting removes its votes and restores those allowances. Undo restores the card’s eligibility, but voters must cast again. After voting ends, retain its result as “Deleted card” if it is removed.
- D-12: Preserve confirmed votes and the session on the server. Refresh resumes an already-joined session; newcomers must explicitly join. Disable voting while disconnected or without writing permission. Reconcile uncertain requests before allowing another vote, and never automatically cast an unconfirmed new vote after reconnecting.

### Carried-forward constraints and implementation discretion
- Preserve effective Owner/Editor write authorization, Viewer read-only behavior, account isolation, current access checks and existing conflict rules. A new voting capability must not grant canvas-writing authority.
- Reuse the compact icon tools space, logo-derived design tokens, accessible tooltips, restrained feedback and fullscreen support from the accepted timer/presentation UI.
- Choose implementation details, bounded numeric validation, durable schema, exact receipt reconciliation and UI measurements during research and planning. Preserve ballot privacy across all routes, live payloads, recovery and results.
- Research object deletion/undo and concurrent votes against authoritative state; do not treat an optimistic client claim as proof of committed deletion. Define confirmation, cancellation, permission-loss and recovery behavior without silently changing the accepted decisions.
- Preserve all earlier backlog deferrals including 999.16. Apply the requested Impeccable visual audit with a visual output before phase closure.

### Deferred Ideas (OUT OF SCOPE)
No new feature ideas were added. Existing deferred phases and backlog items retain their approved disposition.
<!-- DATA_72bc91e4_END -->
</user_constraints>

The subsequent [09-UI-SPEC.md](09-UI-SPEC.md) (approved eight-surface UI contract) explicitly records approval of “all eight surfaces, 50 state resolutions and the 1–99 vote allowance bound (default 5).” Treat these as locked; the older wording describing the bound as a default does not reopen it. [VERIFIED: .planning/phases/09-voting/09-UI-SPEC.md:277-277]

## Summary

Implement voting as server-owned relational state alongside the native canvas document. The existing timer demonstrates transactional authorization and actor-bound receipts; document writes merge against the latest committed canvas inside a database transaction; comments demonstrate digest-checked receipt lookup and terminal rejection fencing. These are the principal analogs. [VERIFIED: server/boards/timer.ts:63-101] [VERIFIED: server/boards/documents.ts:86-150] [VERIFIED: server/boards/comments.ts:150-190]

**Primary recommendation:** use one atomic persistence boundary for voting mutations and document-induced availability changes, separate public lifecycle versions from personal ballot versions, and return a freshly authorized recipient projection everywhere. This is a proposed implementation of D-08, D-11 and D-12, within their explicit discretion. [VERIFIED: .planning/phases/09-voting/09-CONTEXT.md:24-37]

The timer client clears a missing receipt and allows new intent; its live delivery also uses a board-wide timer revision. Copying those behaviors would leave a delayed voting request unfenced and expose private activity through revision changes. Preserve the timer's scope/cleanup/UI patterns, and strengthen receipt recovery with the comments fencing pattern. [VERIFIED: src/canvas/account/timer.ts:46-62] [VERIFIED: server/boards/collaboration.ts:265-273] [VERIFIED: server/boards/comments.ts:167-190]

## Architectural Responsibility Map

Proposed responsibility assignments implementing the approved decisions; these are design prescriptions, not existing voting functionality.

| Capability | Primary tier | Secondary tier | Rationale |
|---|---|---|---|
| Select cards, draft invitees, validate editable inputs | Browser | API | Browser captures intent; API revalidates native identity and current role |
| Invite/join, cast/remove, end/cancel | API | Database | Authenticated actor, fixed session membership and transaction ordering |
| Allowance and one active session | Database | API | Constraints and serialized read/check/write |
| Card deletion/refund and undo eligibility | Document commit transaction | Browser | Committed native before/after state determines authoritative transition |
| Personal voting projection | API per recipient | Browser decoder | Private fields never enter a shared document or shared response |
| Completed totals | Database | Browser | Freeze aggregates at end; locate against current canvas |
| Recovery, backup and restore | Database/storage services | Browser receipt journal | Persist exact intent/outcome; restore epoch fences old requests |
| Responsive panels and fullscreen badges | Browser | — | Reuse existing canvas transforms and fullscreen root |

<phase_requirements>
## Phase Requirements

Verbatim requirement text from [REQUIREMENTS.md](../../v1-REQUIREMENTS.md) (approved acceptance requirements). [VERIFIED: .planning/REQUIREMENTS.md:50-53]

| ID | Description | Research support |
|---|---|---|
| VOTE-01 | A facilitator can choose eligible cards and invite participants to a voting session. | Native eligibility classifier, writer-only minimal roster, fixed membership, explicit join, active-session uniqueness |
| VOTE-02 | A facilitator can assign a vote allowance to each participant. | Integer 1–99, default 5, immutable per-participant allowance and start-time validation |
| VOTE-03 | Participants can cast votes on eligible cards within their individual allowance. | Per-account transaction/CAS, exact receipt fence, deletion/refund atomicity, private projections |
| VOTE-04 | Participants can see the results after voting ends and continue editing and discussing the selected cards. | Frozen aggregate results, competition ranks, overlays, ongoing native editing/comments, durable reopen |
</phase_requirements>

## Project Constraints (from AGENTS.md)

The repository contributor instructions impose the following directives. [VERIFIED: AGENTS.md:1-36]

- Keep repository content, planning artifacts, caches, logs, PRs and publishable history organization-neutral; use synthetic identities and example domains.
- Exclude organizational secrets, private operational evidence, host paths, real user/customer data, production domains and deployment settings. Personal Git attribution is permitted.
- Keep operator-specific identity/deployment configuration outside this repository; expose generic configuration interfaces.
- Review staged changes/outgoing history before publication. If private historical material is found, stop publication and prepare reviewed remediation.
- Follow GSD: read project/requirements/roadmap, deliver sequential phases, research before planning, check plans before execution and verify requirements afterward.
- Execute within approved plans; pause for blockers or consequential decisions. Parallel tasks require explicit ownership. Preserve unrelated dirty work.
- Follow project model configuration; use concise PR summary/validation; check static errors before commits and relevant checks before a PR.
- Retain upstream notices and approved initial product boundaries; preserve deferred MCP/Plane work and exclusion of ClickUp imports.

The supplied workspace instructions additionally require Context7 for library/API documentation and referenced factual answers. No project skill directories were available at discovery, and the configured researcher skills query returned no entries. These are session observations, not claims about other environments. [VERIFIED: research discovery commands, 2026-11-06]

## Standard Stack

Use the existing dependency graph without installing or upgrading packages. Manifest versions below are declarations, not a claim that each is the newest published release. No installation task is needed. [VERIFIED: package.json:44-73]

| Existing library | Verbatim manifest version | Use |
|---|---|---|
| @blocksuite/affine | "0.22.4" | Native selection, bounds, topic identity |
| yjs | "13.6.31" | Decode authoritative committed native documents |
| better-sqlite3 | "13.0.3" | Synchronous atomic voting/document transactions |
| fastify | "5.12.5" | Existing authenticated routes |
| react / react-dom | "^18.3.1" / "^18.3.1" | Existing controls, store subscriptions and portals |
| vitest | "4.1.11" | Unit and server behavior |
| @playwright/test | "^1.62.1" | Browser acceptance |

**Package Legitimacy Audit:** not applicable: this phase recommends no external package installation. Package existence is not being asserted as a registry legitimacy verdict. A later dependency addition must receive the full authoritative-source/registry/legitimacy gate.

The official pinned database documentation supports synchronous transaction callbacks, rollback on exceptions, nested savepoints and immediate mode. Keep asynchronous scheduling barriers outside the transaction and avoid catching an exception inside it and returning after partial writes. [CITED: https://github.com/wiselibs/better-sqlite3/blob/v13.0.3/docs/api.md]

## Architecture Patterns

### System Architecture Diagram

Proposed flow implementing D-01 through D-12:

```mermaid
flowchart TD
  Intent[Explicit setup / join / ballot / manage intent] --> Auth[Current identity and board capability]
  Auth --> Tx[Atomic database transaction]
  Canvas[Native canvas push] --> Validate[Validate latest merged document and history]
  Validate --> Tx
  Tx --> Check{Current session and intent valid?}
  Check -->|yes| Persist[Update session / own ballot / refunds / receipt]
  Check -->|no| Reject[Persist terminal rejection when scope is authorized]
  Persist --> Commit[Commit]
  Reject --> Commit
  Commit --> Projection[Reauthorize and construct recipient projection]
  Projection --> Reader[Authorized browser]
  Commit --> Wake[Public lifecycle wake or private account wake]
  Wake --> Projection
  Commit --> Backup[Versioned complete database backup]
  Backup --> Restore[Offline restore and fresh recovery epoch]
```

### Concrete Persistence Contract

The following names and fields are **proposed**, not existing schema values. All new schema identifiers, lifecycle literals and paths in this section are [ASSUMED: A1 implementation contract]. Reserve the next available migration at execution; the current timer migration is explicitly `version: 13`. [VERIFIED: server/boards/timer.ts:11-26]

| Proposed relation | Keys and invariant |
|---|---|
| voting_sessions | Session ID, board/content-document binding, lifecycle state, public revision, created/ended time. Partial unique index on board for active state; immutable session ID |
| voting_board_state | Board primary key, current session ID and public generation; changes at start/end/cancel, not on other people's votes |
| voting_cards | Session + native entity ID composite key; frozen ordinal/kind, availability, availability generation; retained tombstone supports undo |
| voting_participants | Session + account composite key; fixed allowance 1–99, explicit joined flag, private ballot revision; creator receives no implicit row/join |
| voting_ballots | Session + account + card composite key; positive integer count; composite foreign keys to invited participant and frozen eligible card |
| voting_results | Session + card key, frozen ordinal and final total; written once at end |
| voting_receipts | Board + actor + tab + operation + epoch key; immutable canonical digest, terminal applied/rejected status and minimal acknowledgment |

Derive spent allowance by summing current participant ballot rows within the write transaction. Avoid a second mutable spent counter. Compare a private ballot revision for same-account concurrent tabs and a card availability generation for delete/undo ABA. Use a separate public lifecycle/availability revision for shared changes; another participant casting a vote must not create a version conflict or change the reader's public cursor. [ASSUMED: A1]

The canonical digest must bind board, document, session, actor, action, card/delta where applicable, expected versions, fixed ordered card list and sorted invitee/allowance pairs for start. Reuse the original operation ID for reconciliation. Empty/duplicate identifiers, unknown keys, fractions, unsafe integers, unsupported cards, mismatched account/body identities, stale epoch and wrong document are rejected. Obtain actor from the validated session, never a submitted voter identifier. [ASSUMED: A1]

**Atomic command order:** validate request shape → asynchronous test barrier → enter transaction → revalidate current identity, effective capability, durable write admission, epoch and board binding → read exact receipt → compare digest → validate lifecycle, membership, joined flag, availability generation and own revision → check allowance → mutate → insert terminal receipt → commit → notify. Any failure after writes must throw to roll back. Persisting an authorized terminal rejection intentionally is a separate successful transaction outcome. [ASSUMED: A1] The existing timer rechecks capability and identity inside its transaction before reading receipts. [VERIFIED: server/boards/timer.ts:73-99]

### Native eligibility and deletion

Existing native representation uses `'blocks'`, `'sys:flavour'`, `'affine:surface'`, `'prop:elements'`, `'value'`, `'shape'`, `'mindmap'`, `'children'` and `'affine:note'`; topics are shape IDs referenced by a validated mind-map children map. Reserved object identifiers begin `'$dali:'`. [VERIFIED: server/boards/change-footprint.ts:17-65] Browser presentation kinds include `'sticky'` and `'shape'`; they do not constitute authoritative server eligibility. [VERIFIED: src/canvas/selection-summary.ts:40-51]

Implement one pure native classifier with browser/server parity fixtures:
- Sticky: exact note block ID; child text records are labels, not independent vote cards.
- Shape: exact surface element ID, supported shape kind and text-bearing at start.
- Topic: exact shape ID present in a valid mind-map membership tree; no group/root expansion.
- Preserve frozen eligibility after later text erasure; locally collapsed/offscreen cards retain server eligibility. Confirm restored identity against committed native state; a duplicated card with a different ID is a new object.

These rules implement the approved E2/E4/E5 contract: “Unsupported empty shapes remain excluded,” while later text changes do not change eligibility. [VERIFIED: .planning/phases/09-voting/09-UI-SPEC.md:89-119]

The comment validator accepts broader object kinds. Reuse its committed-document lookup and bound checks, while implementing the narrower voting classifier. Read labels using actual native rich-text content and safe plain text; test sticky child blocks and mind-map topics explicitly. [VERIFIED: server/boards/comments.ts:101-124] [VERIFIED: src/canvas/comments/anchors.ts:19-40]

Hook before/after availability reconciliation into the **same transaction** that writes native document bytes. The current document handler destroys decoded documents before the SQL update; compute the availability transition while the candidate is alive, then apply it with the SQL commit. The handler has both live and non-live update paths; cover both. [VERIFIED: server/boards/documents.ts:111-150]

For active sessions: committed disappearance marks unavailable, deletes all that card's ballots and increments affected participants' private revisions; their remaining allowance is derived immediately. Reappearance restores availability with a new generation and zero votes. Provisional local deletion only disables unsafe card interaction. Rejected document writes and replayed document receipts must have zero extra refund side effects. These are D-11 implementation requirements. [VERIFIED: .planning/phases/09-voting/09-CONTEXT.md:29-36]

At end, freeze totals for currently available eligible cards, including zero votes; cards removed before end are excluded. This follows the active-removal rule and the UI's no-result-cards state. Preserve that frozen result set and totals afterward: later deletion changes label/locatability only. Do not reopen this as a separate product decision unless implementation uncovers contradictory acceptance. [VERIFIED: .planning/phases/09-voting/09-UI-SPEC.md:117-135]

| Race | Required serial outcome |
|---|---|
| Vote then delete | Accepted vote then atomic removal/refund |
| Delete then stale vote | Rejection; no spend |
| Delete → undo → delayed stale vote | Reject old card generation; require deliberate recast |
| Delete then end | Deleted card excluded from final result |
| End then delete | Frozen total/rank retained, deleted label |
| Vote then end | Vote included |
| End then vote | Terminal rejection |
| Cancel versus end | One terminal session outcome; losing command returns current outcome |
| Two starts | One active-session winner |
| Two tabs spending last allowance | One accepted change or sequential changes within allowance; never overspend |

This table is the proposed executable interpretation of D-01/D-07/D-09/D-11/D-12. [ASSUMED: A1]

### Authorization, invitations and recipient projection

The exact existing role union is `'owner' | 'editor' | 'viewer'`; shared writers are admitted through `'write'`, readers through `'read'`. Existing effective-role resolution preserves the owner exception and downgrades other system Viewers. Reuse this rule everywhere. [VERIFIED: server/boards/routes.ts:18-39]

Provide a minimal writer-authorized voting setup roster of current board Owners/Editors, including offline members. Return stable member IDs and display labels required by setup, with no directory email/issuer data. Do not reuse the owner-only grants endpoint by broadening its permissions. Pending grants have no admitted member identity and remain outside the fixed invitation list until activated. The existing presence roster is restricted to active connections and cannot represent all authorized invitees. [VERIFIED: server/boards/grants.ts:23-58] [VERIFIED: server/boards/collaboration.ts:82-94]

Revalidate all invitees at start, then join and vote against current writing permission. An uninvited user stays observer, including a newly granted Editor. An invited user explicitly joins once; refresh resumes the durable join. Losing writing permission removes mutation controls; losing board read authority clears all protected data. Preserve confirmed ballots on role loss until an explicit session action or eligible-card deletion changes them; this applies D-12's durable confirmed-vote rule without introducing automatic ballot withdrawal. [VERIFIED: .planning/phases/09-voting/09-CONTEXT.md:17-30]

Proposed response policy [ASSUMED: A1]:
- Public active projection: current session identity, lifecycle, ordered available eligible cards, lifecycle/availability version.
- Invited reader: own invitation and allowance, subject to current role/UI treatment.
- Joined writer: own counts, own remaining allowance and private revision.
- Observer/facilitator: no other person's ballot, joined flag, spending, allowance, participation count or ballot-derived revision.
- Completed projection: only frozen aggregate rows/ranks plus current availability/labels.
- Receipt response: actor-bound operation/digest and terminal outcome; fetch current projection separately so a historical receipt cannot reopen a canceled session or resurrect refunded votes.

Set no-store on protected routes. Live polling must compute a recipient projection after its existing current-access recheck. Wake the actor's connections for personal votes/join, and all readers for public lifecycle/card availability changes; ensure unrelated personal activity cannot change a different reader's response/cursor. Board-wide internal wake signals may be reused only if they never force an observable response for a different recipient. [ASSUMED: A1] Existing polls reauthorize on each wake and replace the runtime on role change. [VERIFIED: server/boards/collaboration.ts:250-274]

### Exact receipt recovery and refresh

A missing receipt proves only that it was absent at lookup time. The original request can still be waiting before its transaction. The comments reconcile route solves this by inserting a terminal rejected receipt, which a later original request must respect. [VERIFIED: server/boards/comments.ts:167-190]

Persist pending immutable intent locally **before sending**, scoped by account/board/document/session/epoch/tab/operation. On refresh restore only within the currently authorized scope and query the original receipt. Keep mutation blocked while pending or unknown. To prove unapplied, use a check-and-fence reconciliation transaction; it either returns the existing terminal receipt or atomically creates a rejection for that same digest. It must never cast a vote. Fresh user intent receives a new operation ID only after this terminal outcome. [ASSUMED: A1]

The comments storage provides scoped IndexedDB submissions and cross-tab invalidation, while timer lifecycle code provides account/board-generation cleanup. Reuse those concepts; avoid copying comments ballot-unrelated recovery archive payloads. Retain only the actor's minimum pending metadata, and clear protected visible state on access loss. A storage failure before issuing a request blocks that request with recovery guidance. [VERIFIED: src/canvas/comments/storage.ts:14-49] [VERIFIED: src/header/TimerControls.tsx:76-87]

The UI explicitly blocks all further ballot mutations for the account/session while outcome is pending. Cross-tab invalidation plus server-side own revision fencing must cover this, including suspended tabs. The acceptance fixture should hold one response while another tab attempts a vote and then refreshes. [VERIFIED: .planning/phases/09-voting/09-UI-SPEC.md:105-107]

### Durable results, copies and recovery boundaries

Backups validate an exact table set and schema, with current `BACKUP_DATABASE_VERSION = 13`; adding tables without updating validation will make new backups fail validation. Restore normalizes counts and requires unchanged logical counts across its epoch reset. [VERIFIED: server/storage/backup-validation.ts:11-82] [VERIFIED: server/storage/restore.ts:17-28,66-79]

Plan the new schema version, immutable backup schema definitions, invariant validation, aggregate counts and old-version restore normalization together. Validate active allowance sums, card/participant foreign-key scope, uniqueness, final result constraints and receipt payload bounds. Preserve active and completed state through backup/restore; old receipts stay bound to their original epoch and old client intents must not replay into the restored epoch. Restore explicitly clears login sessions and creates a new recovery epoch. [VERIFIED: server/storage/recovery-state.ts:26-34]

The import commit creates fresh boards/documents and optionally restores validated comments; recovery forks create a fresh destination descriptor. These seams permit an explicit voting transfer policy. [VERIFIED: server/boards/imports.ts:180-189] [VERIFIED: server/boards/recovery-forks.ts:41-58]

**Approved policy (2026-11-06; D-13):** ordinary duplicate, editable export/import and recovery fork create a board with no voting sessions, invitations, ballots, receipts or totals; whole-database backup/restore retains them. This keeps private workflow state scoped to the source board and matches the absence of a voting transfer feature in the approved UI. Document the omission in export/recovery guidance and assert it with tests. [ASSUMED: A2]

**Approved retention policy (2026-11-06; D-14):** retain historical completed aggregate/session records and minimal exact-operation receipts for the board lifetime, display only the latest current session, and erase personal ballot rows on end/cancel after aggregating on end. Never persist full personal snapshots inside receipts. Cancel produces no aggregate results. No history browser is added. Existing immutable backups remain point-in-time copies; no physical historical erasure promise is implied. [ASSUMED: A3]

### Component responsibilities and proposed file organization

Paths below are planning proposals, not existing filesystem assertions. [ASSUMED: A1]

| Proposed module | Responsibility | Inspected analog |
|---|---|---|
| server/boards/voting.ts | Migration, validated routes, projection, transaction commands | server/boards/timer.ts (timer transaction/receipts) |
| server/boards/voting-eligibility.ts | Native identity/classifier and availability diff | server/boards/change-footprint.ts (native traversal) |
| src/canvas/account/voting.ts | Scoped store, transport, projection decode and receipt state | src/canvas/account/timer.ts (lifetime/store) |
| src/canvas/voting/storage.ts | Minimal exact pending intent and cross-tab coordination | src/canvas/comments/storage.ts (scoped submissions) |
| src/canvas/voting/anchors.ts | Selection adapter, visibility and locate | src/canvas/comments/anchors.ts (exact entity bounds) |
| src/header/VotingControls.tsx | E1–E4, E6–E8 and focus management | src/header/TimerControls.tsx (portal/lifecycle) |
| src/canvas/voting/VotingBadges.tsx | E5, recipient-only own counts/final totals | existing comment marker approach |

## Don't Hand-Roll

| Problem | Use existing mechanism | Planning consequence |
|---|---|---|
| Authorization | Current board capability and mutation checks | Every route, final poll delivery and transaction rechecks |
| Database atomicity | Existing synchronous transaction/migration layer | Refunds and receipts commit with state |
| Native identity | Existing native traversal and mind-map validation | A narrow voting classifier, not title matching |
| Fullscreen | Existing fullscreen root portal | One voting store across both presentations |
| Operation recovery | Digest + terminal receipt fencing and scoped storage | No blind retry/recast |
| Browser test accounts | Existing synthetic authenticated fixtures | Independent contexts and real role transitions |

These reuse recommendations follow the inspected analogs cited above; voting-specific implementation remains proposed. [ASSUMED: A1]

## Runtime State Inventory

Additive schema work touches durable state; no rename is proposed.

| Category | Items observed | Required action |
|---|---|---|
| Stored data | Native document updates and SQL sidecars commit transactionally | Add voting migration and backup-compatible validation; verify legacy database startup |
| Live service config | Research did not inspect any external service | No service change proposed; use existing app routes |
| OS-registered state | Research did not inspect OS registration | No registration change proposed |
| Secrets/env vars | Voting uses current identity/session/epoch mechanisms | No new secret or env name proposed |
| Build artifacts | Existing server/client TypeScript builds | Rebuild both; test fresh application startup and restore |

Code evidence: document commit, database migrations and restore flow already cited. External environment observations are intentionally limited to tool/runtime probes; no absence claim about production systems is made.

## Common Pitfalls

1. **Private activity in shared cursors:** global ballot versions, last-vote timestamps or count-driven poll responses reveal participation. Verify full payloads, headers and accessible DOM for all actors. [ASSUMED: A1]
2. **Refund in a read route:** lazy reconciliation permits deleted ballots to enter an end transaction. Put availability transitions in native commit. [ASSUMED: A1]
3. **Delete/undo ABA:** checking only current existence admits a delayed pre-deletion vote after undo. Version card availability and require fresh intent. [ASSUMED: A1]
4. **Stale receipt snapshot:** replaying a historic personal snapshot resurrects removed votes or reveals canceled ballots. Store minimal terminal acknowledgment and fetch current projection. [ASSUMED: A1]
5. **Global expected revision for ballots:** unrelated voters unnecessarily conflict. Use own revision plus lifecycle/card generation. [ASSUMED: A1]
6. **Returning after a partial SQL error:** transaction callbacks commit on successful return; use thrown errors for rollback. [CITED: https://github.com/wiselibs/better-sqlite3/blob/v13.0.3/docs/api.md]
7. **Hidden containers versus deletion:** local collapse hides anchors but retains native objects. Use committed native existence for refunds. [VERIFIED: src/canvas/selection-summary.ts:18-24]
8. **Widening directory access:** grant listing is owner-capability protected. Build the minimal voting roster under write authority. [VERIFIED: server/boards/grants.ts:49-58]
9. **Backup drift:** schema/table allowlists and counts must change with migration. [VERIFIED: server/storage/backup-validation.ts:69-82] [VERIFIED: server/storage/restore.ts:17-28]
10. **Scope expansion:** retained Phase 5/999.16 deferrals remain unchanged; voting acceptance needs its own evidence. [VERIFIED: .planning/phases/09-voting/09-CONTEXT.md:37-37]

## Code Examples

Official synchronous transaction pattern; helper names below are proposed pseudocode [ASSUMED: A1]. Transaction semantics: [CITED: https://github.com/wiselibs/better-sqlite3/blob/v13.0.3/docs/api.md]

```ts
const applyVotingIntent = database.transaction((intent) => {
  const actor = revalidateCurrentActorAndWriteAuthority(intent);
  const receipt = readExactReceipt(actor, intent);
  if (receipt) return requireMatchingDigest(receipt, intent);

  const state = loadCurrentSessionAndPersonalBallot(actor, intent);
  validateLifecycleMembershipAvailabilityAndVersions(state, intent);
  validateResultingAllowance(state, intent);
  applyOwnBallotChange(state, intent);
  return saveMinimalTerminalReceipt(actor, intent);
});
// Keep async barriers and notifications outside this callback.
const acknowledgment = applyVotingIntent.immediate(intent);
notifyAuthorizedRecipients(acknowledgment);
```

Competition ranking proposal, following approved E7: sort final total descending, frozen ordinal ascending; assign each changed total its one-based index, otherwise reuse prior rank. Three rows with totals 4, 4, 1 produce ranks 1, 1, 3; all-zero rows share rank 1. Use the same result source for list and badges. [VERIFIED: .planning/phases/09-voting/09-UI-SPEC.md:127-135]

## State of the Art

For this phase, the relevant comparison is existing shared-tool behavior versus voting's approved privacy/recovery needs:

| Existing pattern | Voting adaptation | Why |
|---|---|---|
| Shared timer snapshot | Per-recipient ballot projection | Own votes only during active session |
| Timer unknown receipt clears pending | Durable exact intent and terminal fencing | Delayed requests cannot become extra votes |
| Comment anchor disappearance hides history | Atomic ballot deletion/refund | Allowances change with authoritative deletion |
| Timer schema backup checks | Voting schema/aggregate/receipt checks | Restore must preserve voting invariants |

Source comparisons: [VERIFIED: server/boards/timer.ts:29-35] [VERIFIED: src/canvas/account/timer.ts:46-62] [VERIFIED: server/boards/comments.ts:101-109] [VERIFIED: server/storage/backup-validation.ts:78-100]. Adaptations are proposed under A1.

## Environment Availability

| Dependency | Observation | Fallback / execution requirement |
|---|---|---|
| Node / npm | Probed v26.13.0 / 11.20.0 | Use existing runtime; no install |
| better-sqlite3 | Loaded 13.0.3; in-memory query returned SQLite 3.53.4 | Native addon available for unit/server tests |
| Vitest / Playwright package | Loaded 4.1.11 / 1.62.1 | Browser binary launch remains execution verification |
| Synthetic OIDC test harness | Existing authenticated browser fixture inspected | Start via existing configured test servers |
| Production identity/storage | Not accessed | Existing operator-specific/deferred gates remain separate |

[VERIFIED: research runtime probes, 2026-11-06] [VERIFIED: tests/follow-me-fixtures.ts:9-36]

No external service or additional package is required by this proposal. Browser binaries, actual render behavior, production settings and independent restore media were not validated during research. Research cache persistence failed with a filesystem permission error; the source digest remains documented here, and this does not prevent writing the research artifact.

## Validation Architecture

Nyquist validation is enabled by the literal `"nyquist_validation": true`. [VERIFIED: .planning/config.json:36-36]

### Test Framework

| Property | Value |
|---|---|
| Framework | Existing Vitest 4.1.11 and Playwright package 1.62.1, verified by runtime probe |
| Config | Existing vite.config.ts (client test selection), vitest.server.config.ts (server test selection), playwright.config.ts (serialized browser projects) |
| Quick proposed unit command | `npm test -- src/canvas/voting/eligibility.test.ts src/canvas/account/voting.test.ts` |
| Quick proposed server command | `npm run test:server -- server/boards/voting.test.ts --no-file-parallelism` |
| Full automated gate | `npm test`; `npm run test:server -- --no-file-parallelism`; both typechecks; production build; targeted browser matrix |
| Browser command after creation | `npm run test:browser -- tests/voting.spec.ts tests/voting-recovery.spec.ts tests/voting-ui.spec.ts --project=prod` |

New voting test paths are proposed [ASSUMED: A1]. Existing scripts are `"test": "vitest run"`, `"test:browser": "playwright test"`, `"typecheck": "tsc --noEmit"`, `"typecheck:server": "tsc -p tsconfig.server.json --noEmit"`, `"test:server": "vitest run --config vitest.server.config.ts"`. [VERIFIED: package.json:28-40] Measure the targeted pure-unit slice against the under-30-second Nyquist goal during execution; browser boot/build is a longer wave gate.

### Phase Requirements → Test Map

| Requirement | Behavior | Type | Planned automated slice | Exists? |
|---|---|---|---|---|
| VOTE-01 | Native eligible IDs; unsupported empty shapes; topic/group boundary; roster role filtering; explicit join; one active session | Unit + server + browser | eligibility unit; voting server setup/join; voting browser happy path | Wave 0 |
| VOTE-02 | 1/99 boundaries, 0/100/fraction/blank rejection, default 5, immutable per-person allowance | Unit + server + UI | voting decoder/input + server start + UI invalid input cases | Wave 0 |
| VOTE-03 | Concurrent tabs/users, allowance invariant, remove/recast, digest mismatch, unknown/fenced intent, refund/undo | Server races + client transport + browser recovery | voting server race group; voting controller; voting recovery spec | Wave 0 |
| VOTE-04 | End/cancel race, privacy, durable refresh/restart, competition ranks, deleted results, continued edits/comments | Server + storage + browser | voting results/storage suites; voting and UI specs | Wave 0 |
| All | Current access/epoch, alternate board/account, payload/DOM privacy, complete backup/restore, copy/import/fork omission policy | Security/integration | voting privacy/access/storage + existing restore regressions | Wave 0 |

### Required test scenarios

- Hold before-commit barrier and revoke/downgrade actor; test setup, join, vote, end and reconcile. Poll opened before access loss must not deliver protected voting data.
- Compare owner/editor/viewer/uninvited responses byte-for-field: no other ballots, identity/status metadata, personal revisions or history leaks. Check receipt lookup from another actor/tab/digest/epoch.
- Run same-account distinct-operation races, duplicate operations, altered duplicate digest, independent participants and all deletion/end permutations in the race table.
- Hold an original request before transaction; fence it; release it; assert zero late mutation. Lose response after commit; receipt confirms exactly once. Refresh while unknown; no second cast.
- Persist real native sticky, text shape and mind-map fixtures; delete/undo through the actual document endpoint and existing history admission, including non-live document writes.
- Cold reopen and actual backup/restore retain active joined state and final totals; old epoch is rejected; legacy backup validation remains supported. Corrupt invariant/schema fixtures fail.
- Browser happy path includes invitation→join→multi-vote→remove→end→refresh, current-card editing/commenting and starting a deliberate new session.
- Exercise all approved E1–E8/50 states, 1440/707/390/320 widths, 200% zoom, narrow modal focus, fullscreen, follow/locate, reduced motion and timer/comments coexistence. Rendered evidence and Impeccable audit precede closure.

These are test prescriptions derived from the approved context/UI contract and transaction seams; they are not completed test results. [ASSUMED: A1]

### Sampling Rate and Wave 0 Gaps

- Per task: targeted unit/server tests and relevant static check.
- Per wave: complete relevant client/server suites plus integrated browser slices; retain failing evidence.
- Phase gate: both static checks, production build, complete voting browser matrix across configured engines, storage regressions, visual output and approved human acceptance.
- Wave 0: create native voting fixture builder, actor projection assertions, precommit/reply barriers, pure classifier/controller tests, server voting/receipt/privacy/storage suites, and browser voting/recovery/UI specs. Reuse synthetic roles, error accounting and serialized setup from the existing follow/timer fixtures.
- Do not interpret historical timer green runs as voting verification.

Existing timer tests include cold reopen, capability loss during a commit barrier, duplicate intent, competing start, malformed payload, epoch and CSRF cases. [VERIFIED: server/boards/timer.test.ts:51-83] Existing browser timer recovery tests provide lost-response and no-replay fixture patterns. [VERIFIED: tests/timer-recovery.spec.ts:1-39]

## Security Domain

Security review applies; configuration does not explicitly disable enforcement. Use versioned ASVS category names. The current OWASP taxonomy differs from the older template numbering. [CITED: https://cornucopia.owasp.org/taxonomy/asvs-5.0] [CITED: https://asvs.owasp.org/]

| ASVS 5 category | Applies | Proposed control |
|---|---|---|
| V2 Validation and Business Logic | Yes | Strict shapes, integer bounds, atomic allowance and lifecycle |
| V6 Authentication | Existing boundary | Reuse current authenticated member |
| V7 Session Management | Yes | Current session revalidation and account/epoch lifecycle |
| V8 Authorization | Yes | Current board access plus actor-scoped projections/receipts |
| V11 Cryptography | Existing primitives | Existing random identifiers and digest library; no custom crypto |
| V14 Data Protection | Yes | Private payload projections, no-store, minimal receipts and retention disposition |

The category mapping is cited; the phase controls are proposed under A1. Server-side session verification is an explicit OWASP control. [CITED: https://github.com/OWASP/ASVS/blob/master/5.0/en/0x16-V7-Session-Management.md]

| Threat | STRIDE | Required mitigation/test |
|---|---|---|
| Submitted actor/card/session spoofing | Spoofing/Tampering | Session-derived identity, exact document/card binding |
| Guessing another receipt or private projection | Information disclosure | Actor-scoped lookup, current access, field allowlists |
| Duplicate/racing votes | Tampering | Canonical digest + terminal receipt + transactional allowance |
| Deferred request after deletion/cancel/refresh | Tampering | Lifecycle/card generation and rejection fence |
| Private joins/votes exposed in public cursor | Information disclosure | Recipient-specific versions and wake conditions |
| Large setup/labels/ballots | Denial of service | Explicit request/card/participant bounds, safe integers, bounded projections |
| Stale restored operation | Tampering | Recovery epoch fence, fresh authenticated read |

Threat analysis and mitigations are design proposals [ASSUMED: A1]. Numeric transport/setup caps beyond the approved allowance should derive from existing document and request limits, remain explicit in the plan, and avoid inventing a concurrent-user cap.

## Assumptions Log

| ID | Claim / proposal | Section | Risk if wrong / disposition |
|---|---|---|---|
| A1 | Proposed relational schema, field names, receipt/poll protocol, component/test paths and transaction/test architecture | Architecture, examples, validation, security | Implementation details under D-12 discretion; planner must validate through tests and concrete plan review, not treat names as existing code |
| A2 | Fresh duplicate/import/export/recovery-fork destinations omit voting state; full database restore retains it | Durable boundaries | Approved by the user on 2026-11-06; see D-13 |
| A3 | Retain completed aggregates/minimal receipts for board lifetime; discard personal ballots at end/cancel; latest-session UI only | Durable boundaries | Approved by the user on 2026-11-06; see D-14 |

## Dispositions and Remaining Engineering Validation

The user approved both A2 portability and A3 retention on 2026-11-06. D-13 and D-14 in [09-CONTEXT.md](09-CONTEXT.md) (approved voting decisions) are authoritative. All twelve original decisions, eight surfaces, 50 states, default 5 and range 1–99 remain approved.

Confirm exact rich-text extraction and card-generation behavior against real native fixtures during implementation; this is an engineering validation task.

## Sources

Primary repository sources opened this session:
- [timer.ts](../../../../server/boards/timer.ts) (transactional timer schema/actions/receipts).
- [documents.ts](../../../../server/boards/documents.ts) (native document commit and history admission).
- [comments.ts](../../../../server/boards/comments.ts) (anchor validation and exact receipt fencing).
- [collaboration.ts](../../../../server/boards/collaboration.ts) (authorized long-poll delivery).
- [routes.ts](../../../../server/boards/routes.ts) (effective board capabilities).
- [grants.ts](../../../../server/boards/grants.ts) (membership and owner-only grants interfaces).
- [change-footprint.ts](../../../../server/boards/change-footprint.ts) (native object identity and topic validation).
- [backup-validation.ts](../../../../server/storage/backup-validation.ts) (immutable schema/invariant validation).
- [restore.ts](../../../../server/storage/restore.ts) (offline restore and aggregate counts).
- [timer.ts](../../../../src/canvas/account/timer.ts) (client scope and uncertain receipt behavior).
- [storage.ts](../../../../src/canvas/comments/storage.ts) (scoped persistent submissions).
- [09-UI-SPEC.md](09-UI-SPEC.md) (approved E1–E8, states and copy).

Official external documentation:
- Better SQLite3 pinned API ([https://github.com/wiselibs/better-sqlite3/blob/v13.0.3/docs/api.md](https://github.com/wiselibs/better-sqlite3/blob/v13.0.3/docs/api.md)) — Context7 /wiselibs/better-sqlite3/v13.0.3, synchronous transaction and rollback semantics.
- OWASP ASVS ([https://asvs.owasp.org/](https://asvs.owasp.org/)) and category taxonomy ([https://cornucopia.owasp.org/taxonomy/asvs-5.0](https://cornucopia.owasp.org/taxonomy/asvs-5.0)) — current category naming.

## Metadata

**Confidence:** repository observations are directly inspected; Context7 classify-confidence returned MEDIUM even with verified flag, so official library findings use CITED tags. Proposed schemas/paths and design choices remain explicitly A1–A3. No new package recommendation or registry-current claim is made.
**Research tooling:** phase init and skills discovery completed; graph status reports disabled; documentation fetch plan selected Context7; cache write failed because the shared user cache is outside write permissions.
**Validation performed:** source inspection and runtime/package probes only. No voting implementation, browser acceptance, production validation or commits performed.
**Research date:** 2026-11-06.
**Recheck:** after any changes to document commits, permissions, import/restore schemas or approved voting decisions; external documentation within seven days.
