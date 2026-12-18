# Phase 09: Voting - Pattern Map

**Mapped:** 2026-11-06
**Scope:** Approved D-01–D-12 and E1–E8. Proposed filenames remain implementation choices.
**Files classified:** 30; 29 have existing structural analogs, 1 requires a new behavioral contract.

Sources: [09-CONTEXT.md](09-CONTEXT.md) (voting decisions), [09-RESEARCH.md](09-RESEARCH.md) (proposed persistence and transport architecture), [09-UI-SPEC.md](09-UI-SPEC.md) (approved surfaces, states and allowance bounds). A2 portability and A3 retention remain contingent on user disposition. This map identifies their integration seams without deciding either policy. Existing backlog deferrals remain unchanged.

All source paths below are repository-relative and were verified with `git ls-files`. Analog labels identify structural reuse, not proof that voting behavior already exists. Five principal families suffice: timer lifecycle, comment receipts/storage, native document transactions, anchored UI, and immutable backups.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `server/boards/voting.ts` | route/service/migration | request-response, CRUD | `server/boards/timer.ts`; `server/boards/comments.ts` | role-match |
| `server/boards/voting-eligibility.ts` | utility | transform | `server/boards/change-footprint.ts` | role-match |
| `server/boards/documents.ts` | service | CRUD, transform | existing transaction in same file | exact seam |
| `server/boards/routes.ts` | route | request-response | existing timer registration | exact seam |
| `server/boards/collaboration.ts` | service | streaming | existing authorized poll loop | role-match; recipient voting projection is new |
| `server/storage/backup-validation.ts` | utility | file-I/O, transform | immutable timer schema in same file | exact seam |
| `server/storage/restore.ts` | service | file-I/O | versioned count normalization in same file | exact seam |
| `src/canvas/account/voting.ts` | store/service | request-response, event-driven | `src/canvas/account/timer.ts` | role-match |
| `src/canvas/account/live-source.ts` | service | streaming | existing timer delivery | exact seam |
| `src/canvas/voting/storage.ts` | service | file-I/O, event-driven | `src/canvas/comments/storage.ts` | exact structural match |
| `src/canvas/voting/anchors.ts` | utility | transform | `src/canvas/comments/anchors.ts`; `src/canvas/account/follow.ts` | role-match |
| `src/header/VotingControls.tsx` | component | event-driven | `src/header/TimerControls.tsx`; `src/canvas/comments/CommentsPanel.tsx` | role-match |
| `src/canvas/voting/VotingBadges.tsx` | component | event-driven | `src/canvas/comments/CommentMarkers.tsx` | exact structural match |
| `src/header/voting.css` (proposed stylesheet) | config | transform | `src/header/timer.css` | role-match |
| `src/header/Header.tsx` | component | event-driven | existing Board tools group | exact seam |
| `src/header/MenuIcon.tsx` | component | transform | existing icon component | exact seam |
| `src/canvas/BlockSuiteCanvas.tsx` | component | event-driven | existing comment overlay mount | exact seam |
| `src/header/TimerControls.tsx` | component | event-driven | existing fullscreen portal | exact seam; coordinate popover ownership |
| `src/canvas/comments/CommentsPanel.tsx` | component | event-driven | existing draft-preserving panel | exact seam; coordinate visible slot |
| `server/boards/voting.test.ts` | test | request-response, CRUD | `server/boards/timer.test.ts` | exact test structure |
| `server/boards/voting-receipts.test.ts` (proposed split) | test | request-response | `server/boards/comment-receipts.test.ts` | exact test structure |
| `server/boards/voting-privacy.test.ts` (proposed split) | test | streaming, request-response | no exact private-ballot payload/cursor invariant | new behavior |
| `server/storage/backup.test.ts` | test | file-I/O | existing backup suite; receipt backup check | exact seam |
| `server/storage/restore.test.ts` | test | file-I/O | existing restore suite | exact seam |
| `src/canvas/voting/eligibility.test.ts` | test | transform | `src/canvas/comments/anchors.test.ts` | role-match |
| `src/canvas/account/voting.test.ts` | test | event-driven, request-response | `src/canvas/account/timer.test.ts` | exact test structure |
| `src/canvas/voting/storage.test.ts` (implied) | test | file-I/O | `src/canvas/comments/storage.test.ts` | exact test structure |
| `tests/voting.spec.ts` | test | event-driven | `tests/timer.spec.ts` | exact test structure |
| `tests/voting-recovery.spec.ts` | test | request-response | `tests/timer-recovery.spec.ts` | exact test structure |
| `tests/voting-ui.spec.ts` | test | event-driven | `tests/timer-ui.spec.ts` | exact test structure |

The 30 rows include proposed test splits; planner may consolidate them while preserving coverage. Copy/import/fork/export source changes and documentation updates are contingent A2 tasks, not an assumed implementation requirement. A3 determines end/cancel cleanup and retention assertions inside the voting/storage files above. Selection-summary and runtime utilities are reuse dependencies; change them only when the concrete adapter requires it.

## Pattern Assignments

### Server voting route, migration and exact receipts

Applies to `server/boards/voting.ts` (voting commands) and `server/boards/routes.ts` (registration).

**Imports:** `server/boards/timer.ts`, lines 1–9, uses Node crypto, type-only Fastify imports, `.js` relative server imports, existing auth/session helpers, migrations, epoch and capability checks. Keep this convention:

```ts
import { createHash, randomUUID } from 'node:crypto';
import type { FastifyInstance } from 'fastify';
import { currentSession, requireMutation } from '../auth/session-store.js';
import { runMigrations, type AccountDatabase } from '../storage/database.js';
```

**Transaction and identity:** `server/boards/timer.ts`, lines 73–79:

```ts
await beforeCommit?.();
const outcome = database.transaction(() => {
  if (!requireBoardCapability(database, request, reply, boardId, 'write', now)) return;
  if (input.epoch !== readRecoveryEpoch(database) || currentSession(database, request, now)?.accountId !== accountId) return reply.code(409).send({ code: 'TIMER_SCOPE_CHANGED' });
  const key = [boardId, accountId, input.tabId, input.operationId, input.epoch];
```

Adapt with current write admission, session membership, per-account ballot version and card availability generation. Validate all constraints before writes; throw for failures after mutation so the transaction rolls back. Actor comes from the current authenticated session. Migration structure is lines 11–26; reserve the next unused version and include foreign keys, integer checks and active-session uniqueness. Lines 38–47 demonstrate exact allowed-key validation and safe integer bounds; voting uses the approved 1–99 allowance.

**Exact receipt lookup:** `server/boards/comments.ts`, lines 157–160:

```ts
const row = database.prepare('SELECT digest,result_json FROM comment_receipts WHERE board_id=? AND account_id=? AND tab_id=? AND operation_id=? AND epoch=?').get(boardId, accountId, tabId, operationId, epoch) as { digest: string; result_json: string } | undefined;
if (!row) return { status: 'unknown' };
if (row.digest !== digest) return reply.code(409).send({ code: 'OPERATION_CONFLICT' });
const result = JSON.parse(row.result_json); return { status: result.rejected === true ? 'rejected' : 'acknowledged', result };
```

Copy the digest binding and terminal rejection mechanism at lines 167–191. In particular, line 188 creates `{ acknowledged: false, rejected: true, code: 'COMMENT_CANCELLED', operationId }`, and line 189 persists it before a held original request can run. Voting receipts should contain minimal acknowledgments, followed by a fresh authorized projection; historical ballot snapshots can become stale after deletion or end/cancel. An unknown lookup remains uncertain until an exact terminal outcome/fence is established.

Registration seam: `server/boards/routes.ts`, line 133:

```ts
registerTimerRoutes(app, config, database, now, beforeCommit, collaboration);
```

### Native eligibility and atomic deletion/refund

Applies to `server/boards/voting-eligibility.ts` (classifier) and `server/boards/documents.ts` (committed availability changes).

**Native representation:** `server/boards/change-footprint.ts`, lines 34–44, traverses the block map and surface `prop:elements.value`; lines 50–62 validate mind-map topic shape membership; line 65 rejects reserved `$dali:` identities. Its rich-text transformation begins:

```ts
function nativeValue(value: unknown): unknown {
  if (value instanceof Y.Text) return value.toDelta().map((part: { insert: unknown; attributes?: Record<string, unknown> }) => ({ ...part, insert: nativeValue(part.insert) }));
  if (value instanceof Y.Map) return Object.fromEntries([...value.entries()].map(([key, child]) => [key, nativeValue(child)]));
  if (value instanceof Y.Array) return value.toArray().map(nativeValue);
```

This helper is internal; reuse its representation deliberately rather than inventing a callable exported API. Implement the narrow sticky/text-bearing-shape/topic eligibility contract and browser/server fixture parity. Frozen eligibility survives text erasure; local collapse/offscreen state affects badge visibility only.

**Authoritative boundary:** `server/boards/documents.ts`, lines 86–90:

```ts
await beforeCommit?.();
let expansion: { connection: LiveConnection; token: string; ids: string[] } | undefined;
const commit = database.transaction(() => {
  const latest = requireBoardCapability(database, request, reply, boardId, 'write', now); if (!latest) return;
  const stored = documentBytes(database, latest, docId); if (!stored) return reply.code(404).send({ code: 'BOARD_UNAVAILABLE' });
```

Lines 99–104 return an existing exact document receipt before document mutation. Preserve that ordering so replay cannot refund twice. Lines 111–115 instantiate before/candidate native documents and merge against the latest bytes. Compute availability before decoded documents are destroyed, then persist availability/ballot removal/private revision changes in this same SQL transaction with the document bytes. Cover both live and non-live pushes. Undo increments availability generation and restores eligibility with zero votes. The existing outer catch at lines 152–155 releases expanded reservations and rethrows; retain rollback cleanup.

### Recipient-private live reads

Applies to `server/boards/collaboration.ts` (delivery) and `src/canvas/account/live-source.ts` (decoder/store integration).

**Reauthorize on every wake:** `server/boards/collaboration.ts`, lines 251–257:

```ts
const board = requireBoardCapability(database, request, reply, connection.boardId, 'read', now);
if (!board) { broker.disconnect(connection); return; }
if (board.role === 'viewer') broker.releaseAll(connection);
const epoch = readRecoveryEpoch(database);
if (request.body.epoch !== epoch) { broker.disconnect(connection); return reply.code(409).send({ code: 'RECOVERY_EPOCH_MISMATCH' }); }
```

Lines 258–262 replace the runtime on role change before protected delivery. Lines 265–273 demonstrate timer snapshot/cursor integration, but voting must build a recipient projection and separate public lifecycle/availability revision from the recipient's private ballot revision. Other voters' joins/casts must not change another reader's cursor or payload. Preserve current epoch/connection checks immediately before delivery.

Client seams: `src/canvas/account/live-source.ts`, lines 244–248 decode and deliver timer snapshots to the board/account; line 333 supplies poll cursors. Add a recipient-safe voting decoder/delivery in those locations. Do not embed personal ballots in native Yjs state, presence, shared comment metadata or global revisions.

### Scoped client controller and durable pending intent

Applies to `src/canvas/account/voting.ts` (store) and `src/canvas/voting/storage.ts` (journal).

**Lifetime:** `src/canvas/account/timer.ts`, lines 26–35:

```ts
const lifetime = new AbortController(), listeners = new Set<() => void>();
const tabId = crypto.randomUUID();
const completed = new Set<string>();
const current = () => !disposed && !revoked && options.isCurrent();
const emit = (next: Partial<TimerView>) => { if (current()) { state = { ...state, ...next }; listeners.forEach(listener => listener()); } };
```

Reuse current-scope emission, abort/dispose and stale serial-response guards (lines 64–78, 98–111). Voting additionally scopes pending work by document/session/epoch and restores its exact operation identity after refresh. Timer lines 59–61 clear unknown intent; replace that behavior with comment-style durable fencing and keep dependent actions disabled. Confirmed counts remain distinct from pending/unknown feedback.

**Durable transaction:** `src/canvas/comments/storage.ts`, lines 29–38:

```ts
const tx = db.transaction(stores, mode, { durability: 'strict' }); let result: T;
tx.oncomplete = () => { if (mode === 'readwrite' && typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined') { const channel = new BroadcastChannel('dali-comments-invalidation'); channel.postMessage({ type: 'changed' }); channel.close(); } resolve(result); };
tx.onabort = tx.onerror = () => reject(tx.error ?? new Error(COMMENT_STORAGE_ERROR));
try { action(tx, value => { result = value; }); } catch (error) { tx.abort(); reject(error); }
```

Copy completion-before-acknowledgment semantics, explicit persistence errors, and content-free invalidation. Lines 16–20 show account/board/document/entity scoped keys; voting substitutes session scope and retains original tab/operation/epoch/digest. Lines 47–49 preserve tab identity across refresh. Storage failure must leave an explicit recoverable state; reconnect never manufactures fresh casting intent.

### Controls, anchored badges, locate and integration

Applies to `src/header/VotingControls.tsx` (panel), `src/canvas/voting/VotingBadges.tsx` (overlay), `src/canvas/voting/anchors.ts` (geometry), `src/header/voting.css` (styles), and the five existing UI integration rows.

**Imports and store ownership:** `src/header/TimerControls.tsx`, lines 1–7 use React hooks, `createPortal`, `MenuIcon`, runtime subscription and a colocated stylesheet. Lines 80–86 own a controller within the active account/board generation:

```ts
if (!scope || scope.phase !== 'active' || scope.boardId !== board.summary.id) return;
const matches = () => { const active = getActiveAccessScope(); return active?.phase === 'active' && active.generation === scope.generation && active.accountId === scope.accountId && active.boardId === board.summary.id; };
```

Keep one controller across header/fullscreen rendering. Its portal pattern at line 159 is:

```tsx
return fullscreenRoot ? createPortal(content, fullscreenRoot) : content;
```

Mount the trigger in `src/header/Header.tsx`, line 138, beside existing Board tools, extending `src/header/MenuIcon.tsx` for the ballot glyph. Mount badges beside `CommentMarkers` in `src/canvas/BlockSuiteCanvas.tsx`, lines 185–200. Coordinate timer/voting popovers and comments' visible slot while keeping draft/controller state intact. Timer fullscreen CSS uses an independent absolute position; introduce the approved shared cluster so tools remain separate from exit/follow controls.

**Responsive dialogs:** `src/canvas/comments/CommentsPanel.tsx`, lines 103–114 listens to visual viewport resize/scroll and switches `showModal()`/`show()`. Voting uses the approved 600px threshold and 360px desktop width. Line 220 restores focus to the initiating control or connected canvas host:

```ts
const target = initiator.current; (target?.isConnected ? target : host).focus({ preventScroll: true });
```

Add approved nested confirmation focus, Keep voting initial focus, Escape ordering, inert background, live status and remote-update focus preservation. Existing timer popover alone does not supply those behaviors.

**Overlay geometry:** `src/canvas/comments/CommentMarkers.tsx`, lines 75–83, transforms exact anchor bounds and subscribes to viewport, selection, block/surface and resize events. Lines 86–89 show the pointer boundary:

```tsx
<div ref={overlay} style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 30 }}>
```

Its child buttons enable pointer events and stop propagation. Adapt placement to avoid comment markers/resize handles, and derive counts exclusively from the current recipient projection. Clear positions when authority is lost.

**Anchor and locate:** `src/canvas/comments/anchors.ts`, lines 20–31 resolves an exact native ID, validates finite bounds and derives labels/visibility. Lines 39–40 convert bounds to viewport coordinates. Use narrower voting kinds and actual sticky child text; local missing geometry yields Checking card availability, never a refund. `src/canvas/account/follow.ts`, lines 37–39 supplies the manual-navigation boundary:

```ts
export function beforeManualCanvasNavigation() {
  if (presentationNavigation?.()) return;
  session?.stop();
```

Use it before explicit locate; line 87 demonstrates bounded `viewport.setViewport(zoom, center, smooth)` navigation. Respect viewport locks, reduced motion, collapsed topic visibility and missing target feedback. No existing voting-result locate implementation was found.

**Styles:** `src/header/timer.css`, lines 20–30 supplies overflow wrapping, token-based focus/warning colors and fullscreen positioning. Example line 24:

```css
.shared-timer__popover button:focus-visible, .shared-timer__popover input:focus-visible { outline: 2px solid var(--dali-accent); outline-offset: 2px; }
```

Use approved voting measurements and 44px targets; preserve 320/390/707/1440 widths, keyboard/200% zoom and reduced motion contract rather than copying timer dimensions wholesale.

### Backup and restore

Applies to `server/storage/backup-validation.ts` (schema/invariants), `server/storage/restore.ts` (normalization) and their tests.

`server/storage/backup-validation.ts`, lines 41–56 freezes timer schema independently from runtime migrations; lines 71–82 require exact supported migration history, table allowlist and schema SQL. Preserve historical version 13 support when increasing `BACKUP_DATABASE_VERSION` (currently line 11). Lines 84–100 validate stored rows and receipts. Add voting scope, allowance, uniqueness, availability and frozen result invariants and minimal receipt payload checks.

`server/storage/restore.ts`, lines 24–27:

```ts
for (const name of ['board_timers', 'board_timer_receipts']) {
  if (databaseVersion < 13 && normalized[name] === undefined) normalized[name] = 0;
  if (!Number.isSafeInteger(normalized[name]) || normalized[name]! < 0 || (databaseVersion < 13 && normalized[name] !== 0)) throw new Error('Invalid timer count');
}
```

Add voting count normalization only after exact legacy schema validation; preserve fresh-epoch restore behavior. A2 governs transfer into copied/imported/exported/forked boards; A3 governs personal-ballot cleanup and aggregate/receipt retention. Do not encode those proposals as accepted policy.

### Tests and fixtures

All test rows in the classification table inherit the corresponding existing suite's imports, fixture ownership and teardown. Concrete patterns:

- `server/boards/timer.test.ts`, lines 19–21 inject current actor/account/epoch and `beforeCommit`; lines 22–46 create synthetic OIDC roles and close app/database/provider/temp directory. Lines 51–58 close and reopen the database to prove durability. Lines 62–67 revoke the editor at the transaction barrier and verify unchanged state.
- `server/boards/comment-receipts.test.ts`, lines 101–112 holds the original request, observes unknown, commits a rejection fence, then releases the request and verifies the terminal result. Preserve this stronger case for voting:

```ts
const held = new Promise<void>(resolve => { release = resolve; });
barrier = async () => { entered = true; await held; };
const sending = send(value).then(response => response);
```

- `tests/timer-recovery.spec.ts`, lines 14–17 simulates both committed and unapplied unreadable acknowledgments:

```ts
await owner.route('**/timer/actions', async route => {
  if (committed) { const response = await route.fetch(); expect(response.status()).toBe(200); }
  await route.fulfill({ status: 200, contentType: 'application/json', body: '{' });
}, { times: 1 });
```

  Count original POSTs and receipt checks. For voting, additionally refresh and fence a delayed original; assert no new casting POST before deliberate fresh intent.
- `tests/timer-ui.spec.ts`, lines 14–24 tests four viewport widths and polls settled bounds. Lines 33–39 asserts one trigger inside the fullscreen element and preserves the same state through exit. Reuse its imports from `tests/fixtures.ts` and `setupFollowBoard` from `tests/follow-me-fixtures.ts`.
- `server/boards/comment-receipts.test.ts`, lines 85–93 couples a terminal receipt with a real `publishBackup` call. Extend actual backup/restore tests with active session/join/ballot and completed totals, legacy backups, malformed relational state and old-epoch requests.

Add voting-specific native sticky/text-shape/topic fixtures, vote/delete/undo/end permutations through actual document pushes, same-account allowance races, cross-actor payload and cursor comparisons, canceled-data clearing, competition ranks, and ongoing editing/commenting. Existing comment anchor/client storage and timer controller test files are structural starting points; assertions must prove the new invariants.

## Shared Patterns

1. **Authentication and authorization:** reuse transaction-time `requireBoardCapability` and current session/epoch checks; final long-poll delivery reauthorizes. Readability and writability are distinct capabilities.
2. **Error handling:** structured `{ code }` responses for definitive failures; terminal exact receipts for delayed requests; rollback exceptions after SQL mutation; client pending/unknown/rejected states stay distinct. Add `Cache-Control: no-store` as in comment routes, lines 163 and 171.
3. **Privacy:** construct recipient DTOs server-side. UI hiding cannot protect fields already delivered. Test cursors, timestamps, DOM, accessible labels and receipt endpoints as well as visible counts.
4. **Lifecycle:** account/board/document/session/epoch ownership, abort stale asynchronous work, unsubscribe all listeners, preserve known authorized state only while access remains current.
5. **Validation:** strict key allowlists, safe integers, bounded native IDs, canonical intent digest, native identity validation and transactional invariants. One active session and individual allowance limits require database enforcement.

## No Analog Found

| File / behavior | Role | Data Flow | Reason / planning action |
|---|---|---|---|
| `server/boards/voting-privacy.test.ts` | test | streaming/request-response | No existing private-ballot/cursor contract. Use research projection invariants plus authenticated timer fixtures; compare every actor before/after another actor joins/casts. |
| New behavior inside mapped voting files | service/utility | CRUD/transform | Atomic vote refunds, availability generation, fixed invitations, competition ranks and aggregate-only results require new domain logic and behavior tests. Structural analogs above do not supply these semantics. |

## Metadata

**Analog search scope:** tracked server board/storage modules, client account/comments/header/canvas modules, timer browser suites. Search stopped after the five strong pattern families; supporting integration/test seams were inspected only as needed.
**Validation:** read-only source inspection and tracked-path checks; no voting implementation or tests executed. The only authored file is this map.
**Pattern extraction date:** 2026-11-06.
