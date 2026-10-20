# Phase 6: Follow Me - Pattern Map

**Mapped:** 2026-10-20  
**Scope:** FOLLOW-01; ordinary follow, explicit presentation and associated lifecycle/tests.  
**Inputs:** [06-CONTEXT.md](06-CONTEXT.md) (accepted D-01–D-14), [06-RESEARCH.md](06-RESEARCH.md) (transport, camera and admission design), [06-UI-SPEC.md](06-UI-SPEC.md) (approved interaction and accessibility contract).

New file names below are planning recommendations. Existing integration files are modification candidates. Keep implementation within these responsibilities; the planner may consolidate helpers. Phase 5 deferred acceptance remains unchanged.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match Quality |
|---|---|---|---|---|
| `src/canvas/account/follow.ts` | service | pub-sub, transform | `src/canvas/account/presence.ts` | role-match |
| `src/canvas/account/presentation.ts` | service | event-driven | `src/canvas/account/presence.ts` | partial; fullscreen state machine is new |
| `src/canvas/account/presence.ts` | store | pub-sub | same file | exact integration |
| `src/canvas/account/live-source.ts` | service | request-response | same file | exact integration |
| `src/canvas/blocksuite-editor.ts` | utility | event-driven | same file; client presence installer | exact integration |
| `src/canvas/ViewportControls.tsx` | component | event-driven | same file | exact integration |
| `src/canvas/account/reservations.ts` | service | event-driven | same file | exact integration |
| `src/canvas/account/mutation-guard.ts` | middleware | event-driven | same file | exact integration |
| `src/canvas/BlockSuiteCanvas.tsx` | component | event-driven | `src/header/Participants.tsx` | role-match; shell placement needs implementation inspection |
| `src/header/Header.tsx` | component | event-driven | `src/header/Participants.tsx` | role-match |
| `src/header/Participants.tsx` | component | pub-sub | same file | exact integration |
| `src/header/PresentationControls.tsx` | component | pub-sub | `src/header/Participants.tsx` | role-match |
| `src/header/participants.css` | config | transform | existing stylesheet; UI-SPEC tokens | integration; inspect before editing |
| `server/boards/presence.ts` | service | pub-sub | existing module; `server/boards/reservations.ts` connection identities | role-match |
| `server/boards/follow.ts` | service | pub-sub | `server/boards/reservations.ts` | role-match |
| `server/boards/presentation.ts` | service | request-response | `server/boards/reservations.ts` | role-match |
| `server/boards/reservations.ts` | service | event-driven | same file | exact integration |
| `server/boards/collaboration.ts` | route | request-response | same file | exact integration |
| `src/canvas/account/follow.test.ts` | test | transform, event-driven | existing test conventions; pure camera cases are new | partial |
| `src/canvas/account/presentation.test.ts` | test | event-driven | injected lifecycle approach required | no exact analog |
| `server/boards/follow.test.ts` | test | pub-sub | `server/boards/reservations.test.ts` | role-match |
| `server/boards/presentation.test.ts` | test | request-response | `server/boards/reservations.test.ts` plus live route checks | role-match |
| `tests/follow-me.spec.ts` | test | event-driven | `tests/collaboration-presence.spec.ts` and collaboration fixtures | exact testing role/flow |
| `tests/presentation.spec.ts` | test | event-driven | `tests/collaboration-presence.spec.ts` and collaboration fixtures | role-match; fullscreen assertions new |
| `tests/collaboration-fixtures.ts` | utility | event-driven | same file | exact integration |

**Files classified:** 25. Twelve exact integration/testing matches, eleven role/partial matches, one stylesheet integration and one new lifecycle test with no exact analog. These counts describe reuse, not implementation completeness.

## Pattern Assignments

### 1. Client presence, follow controller and camera lifecycle

**Primary analog:** `src/canvas/account/presence.ts`, lines 1–18, 62–86.

Imports and external-store ownership:

```typescript
import type { EditorHost } from '@blocksuite/affine/std';
import { GfxControllerIdentifier } from '@blocksuite/affine/std/gfx';
import type { PresenceParticipant } from '../../../server/boards/presence';
import type { CanvasRuntime } from '../runtime';
```

```typescript
let current: PresenceView | null = null;
let owner: symbol | undefined;
const listeners = new Set<() => void>();
export const getPresence = () => current;
export const subscribePresence = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
```

Copy the installer ownership/disposal shape into the follow controller. The live source belongs to the current runtime; the installer returns a single teardown function:

```typescript
const viewport = gfx.viewport.viewportUpdated.subscribe(render);
const unsubscribe = live.subscribePresence(refresh);
const unsubscribeConnection = live.subscribeConnection(refresh);
const timer = setInterval(() => { if (queued) void send(); render(); }, 100);
refresh();
return () => {
  stopped = true; clearInterval(timer); unsubscribe(); unsubscribeConnection(); selection.unsubscribe(); viewport.unsubscribe(); overlay.remove();
  host.removeEventListener('pointermove', pointer, true); host.removeEventListener('pointerleave', leave); host.removeEventListener('keydown', activity, true);
  if (owner === key) { owner = undefined; publish(null); }
};
```

Source: lines 76–84. Adapt to the new subscriptions rather than copying unrelated cursor overlay operations. Preserve the owner check so teardown of an old runtime cannot erase a newer runtime's status.

The queued send in lines 24–28 provides the bounded publication shape:

```typescript
const send = async () => {
  queued = true; if (sending || stopped) return;
  sending = true; queued = false;
  try { await live.updatePresence({ cursor, selection: gfx.selection.selectedElements.map(model => model.id).slice(0, 128) }); }
  finally { sending = false; }
};
```

Camera publication must add finite/bounded snapshot validation, duplicate suppression and explicit origin/sequence handling. Existing `viewportUpdated` only renders overlays; it does not establish which updates came from manual navigation. Preserve Viewer camera publication separately from cursor/selection filtering. Account display roster and pinned camera connection have different responsibilities.

**Assignments:** new follow controller; existing presence publication; editor installer/teardown integration; camera-facing parts of live source; follow unit tests.

### 2. Native camera commands and manual-detach seams

**Primary analog:** `src/canvas/ViewportControls.tsx`, lines 1–6, 24–39, 42–51, 56–75.

```typescript
import { GfxControllerIdentifier, ZOOM_MIN, ZOOM_MAX, ZOOM_STEP } from '@blocksuite/affine/std/gfx';
import { getCommonBound } from '@blocksuite/global/gfx';
```

The native selected-object fit uses a single coherent camera operation (lines 30–34):

```typescript
const selected = gfx.selection.selectedElements.filter(canvasModelVisible);
if (selected.length) {
  const bound = getCommonBound(selected.map(model => model.elementBound));
  const fit = gfx.viewport.getFitToScreenData(bound, [80, 40, 80, 100], ZOOM_MAX);
  gfx.viewport.setViewport(fit.zoom, [fit.centerX, fit.centerY], true);
}
```

Use the native controller for camera application and its zoom limits. Follow updates should use the research's nonanimated contain mapping and root camera rectangle. The local `true` animation flag above belongs to an existing user command, not remote follow.

Subscription cleanup (lines 46–49):

```typescript
const viewport = gfx.viewport.viewportUpdated.subscribe(sync);
const history = store.history.onUpdated.subscribe(sync);
window.addEventListener('dali:board-command', availability);
return () => { viewport.unsubscribe(); history.unsubscribe(); window.removeEventListener('dali:board-command', availability); };
```

Add detach-before-navigation to each real user command: keyboard zoom/fit at lines 24–38, zoom helper at line 51, fit button at line 56 and preset button at line 72. Native gesture dispatch needs its own narrow integration in the editor; a generic viewport subscription cannot distinguish remote updates and resize from user intent. Browser page zoom and scrolling UI panels must retain their current semantics.

**Assignments:** viewport controls, native editor integration, follow mapping and gesture tests. Verify touch/hand/Space/middle-button paths with actual native input before claiming coverage.

### 3. React control, subscription and focus lifecycle

**Primary analog:** `src/header/Participants.tsx`, lines 1–4, 16–35, 43–50.

```typescript
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { getPresence, participantColor, subscribePresence } from '../canvas/account/presence';
import { MenuIcon } from './MenuIcon';
import './participants.css';
```

Board-scoped rendering and local focus references (lines 17–21):

```typescript
const snapshot = useSyncExternalStore(subscribePresence, getPresence);
const presence = snapshot?.boardId === boardId ? snapshot : loading ? { boardId, accountId: '', state: 'loading' as const, participants: [], retry: () => {} } : null;
const [open, setOpen] = useState(false); const trigger = useRef<HTMLButtonElement>(null); const panel = useRef<HTMLDivElement>(null);
const [position, setPosition] = useState({ top: 72, left: 16 });
useEffect(() => { setOpen(false); }, [boardId]);
```

Follow this external-store pattern for ordinary-follow status, invitation and presentation controls. Also fence the underlying store by account/runtime generation; board matching alone does not prevent stale same-board account state.

The existing roster restores focus on Escape and removes listeners (lines 30–32):

```typescript
const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.preventDefault(); setOpen(false); trigger.current?.focus(); } };
document.addEventListener('pointerdown', outside); document.addEventListener('keydown', escape); window.addEventListener('resize', positionPanel);
return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); window.removeEventListener('resize', positionPanel); };
```

Reuse focus references and effect cleanup for the new controls. The roster's Escape interception is specific to its popover; presentation must observe actual native fullscreen exit. Split the current combined trigger/avatar spans at lines 39–42 into sibling buttons as specified by E1. Preserve role/idle/name rendering at lines 47–49.

**Assignments:** participants, presentation controls, header wiring, shell placement and stylesheet. Mount persistent leave/stop/cancel/recovery controls inside the actual fullscreen root. Implement the asynchronous admission state machine in the service, separate from React rendering. No existing fullscreen state-machine analog was established by this bounded search.

### 4. Atomic ephemeral ownership and connection retirement

**Primary analog:** `server/boards/reservations.ts`, lines 1–25, 44–60, 113–130.

```typescript
import { randomUUID } from 'node:crypto';
export type LiveConnection = Readonly<{ id: string; boardId: string; accountId: string; tabId: string }>;
```

Atomic check-and-set pattern (lines 54–60):

```typescript
const held = this.objects.get(connection.boardId) ?? new Map<string, string>();
if (objectIds.some(id => held.has(id))) return null;
const token = randomUUID();
this.reservations.set(token, { connectionId: connection.id, objects: new Set(objectIds) });
for (const id of objectIds) held.set(id, token);
this.objects.set(connection.boardId, held);
return token;
```

Reuse synchronous registry mutation after fresh authorization for single-presenter election and cycle-safe follow-edge admission. Add explicit presentation/attempt identifiers, idempotent retries, versioning and bounded camera/topology payloads. The object reservation token itself is not a presentation token.

Connection retirement (lines 124–130):

```typescript
disconnect(connection: LiveConnection) {
  if (this.connections.get(connection.id)?.connection !== connection) return;
  this.releaseAll(connection);
  this.connections.delete(connection.id); this.heldPolls.delete(connection);
}
private sweep() {
  for (const state of this.connections.values()) if (!this.heldPolls.has(state.connection) && this.now() - state.seen >= CONNECTION_TIMEOUT) this.disconnect(state.connection);
}
```

Same-tab reconnect and account footprint eviction call `disconnect` at lines 19–22. Integrate follow/presentation retirement across these paths and timeout; avoid cleanup only in an explicit HTTP disconnect handler. `holdPoll` at lines 35–42 protects active transport. Fenced release at lines 113–119 is the model for preventing a delayed stop from deleting a successor presentation.

**Assignments:** server follow/presentation registries, broker cleanup integration, route admission and server tests. Use the single-writer deployment scope resolved by research.

### 5. Synthetic browser fixture and meaningful assertions

**Primary analog:** `tests/collaboration-fixtures.ts`, lines 1–16, 33–50.

```typescript
import type { GfxController } from '@blocksuite/affine/std/gfx';
import type { Page } from '@playwright/test';
import type { EditorHost } from '@blocksuite/affine/std';
import type { AccountDatabase } from '../server/storage/database';
import { expect } from './fixtures';
```

Native synthetic seed (lines 7–16):

```typescript
export async function seedCollaborationShapes(page: Page, database: AccountDatabase, boardId: string, positions = [0, 400]) {
  await page.goto(`/?board=${boardId}`); await expect(page.locator('affine-edgeless-root')).toBeVisible();
  const ids = await page.locator('affine-edgeless-root').evaluate((element, positions) => {
    const gfx = (element as HTMLElement & { gfx: GfxController }).gfx;
    return positions.map(x => gfx.surface!.addElement({ type: 'shape', shapeType: 'rect', xywh: `[${x},0,160,120]`, shapeStyle: 'General', filled: true, fillColor: '#f5cf67', strokeColor: '#211830', strokeWidth: 2 }));
  }, positions);
  await expect(page.getByRole('button', { name: 'Saved, Open save details', exact: true })).toBeVisible();
  await page.goto('/'); await expect(page.getByRole('heading', { name: 'Your boards', exact: true })).toBeVisible();
  database.prepare('UPDATE boards SET live_enabled=1 WHERE id=?').run(boardId);
  return ids;
}
```

The browser scenario in `tests/collaboration-presence.spec.ts`, lines 16–29, obtains synthetic Owner/Editor/Viewer sessions, creates a synthetic board, grants roles and calls this seed. Copy that setup for the two new specs. Fixture lines 43–50 demonstrate real mouse input and registering response waits alongside actions.

Add camera-read helpers through the native `gfx` reference. Assert model rectangle/center and zoom across unequal viewport sizes, that detachment happens before the same gesture continues, and that authored content remains unchanged. Fullscreen assertions must observe `document.fullscreenElement` and actual exit events alongside visible stop/leave controls. Injection tests prove race handling; browser tests prove native integration.

For server tests, `server/boards/reservations.test.ts`, lines 1–4, uses:

```typescript
import { describe, expect, it } from 'vitest';
import * as Y from 'yjs';
import { changedNativeObjects, nativeReservationTargets } from './change-footprint.js';
import { CollaborationBroker } from './reservations.js';
```

Retain Vitest conventions and `.js` suffixes for server-relative imports. New registry tests can instantiate the broker with an injected clock; document fixtures are only needed when testing content invariance.

## Shared Patterns

### Fresh authority and bounded routes

`server/boards/collaboration.ts`, lines 116–125, supplies the readable presence route:

```typescript
const board = requireBoardCapability(database, request, reply, request.params.boardId, 'read', now); if (!board) return;
if (!bounded(request.body?.connectionId)) return reply.code(400).send({ code: 'INVALID_CONNECTION' });
const connection = broker.find(request.body.connectionId, board.id, request.headers['x-dali-account'] as string);
if (!connection) return reply.code(409).send({ code: 'CONNECTION_EXPIRED' });
try { presence.update(connection, request.body.presence); }
catch { return reply.code(400).send({ code: 'INVALID_PRESENCE' }); }
return { acknowledged: true };
```

The enclosing route uses bounded body size and `requireMutation` request validation. Its reserve counterpart uses `'write'` at line 130. Apply readable authority to camera/follow/join and writer authority to presenter admission, with exact connection ownership fences. Snapshot construction must also recheck presenter eligibility.

### Scoped requests, asynchronous errors and ephemeral delivery

`src/canvas/account/live-source.ts`, lines 76–97, checks current runtime before and after fetch, supplies same-origin credentials and account/recovery headers, and routes authorization failure through `onAuthorizationLost`. New commands should use that existing request boundary. Add an operation token/current-state check after asynchronous parsing and admission before activating UI.

Presence is applied at lines 108–114 before the durable revision early return at line 115:

```typescript
if (snapshot.presence && typeof snapshot.presenceVersion === 'string') {
  this.presenceVersion = snapshot.presenceVersion;
  this.latestParticipants = snapshot.presence;
  // Reading the roster does not acknowledge our failed cursor publication.
  // Keep retry available until a publication actually succeeds.
  this.publishPresence(this.presencePublishFailed ? { state: 'error', participants: [] } : { state: 'ready', participants: snapshot.presence });
}
if (this.epoch && snapshot.revision <= this.revision) return;
```

Place follow/presentation snapshot consumption on the ephemeral side of this boundary and update poll wake/version semantics. Camera changes must not depend on a document edit to arrive.

### Mutation inhibition composes with live authority

`src/canvas/account/mutation-guard.ts`, lines 11–16:

```typescript
export function accessScopeCurrent(expected: AccessScope, write = false): boolean {
  const current = getActiveAccessScope();
  return current?.phase === 'active' && current.accountId === expected.accountId &&
    current.boardId === expected.boardId && current.generation === expected.generation &&
    (!write || (current.canWrite && current.role !== 'viewer' && !recoveryBlocksMutation(current)));
}
```

Line 28 also requires `!store.readonly` for mutation. Presentation inhibition must compose with these checks, release through the active editing lifecycle and recompute eligibility on exit. Preserve saving and recovery. The client reservation editing completion seam identified by research belongs in the implementation tracer before broader fullscreen UI work.

## No Exact Analog Found

| Responsibility | Required new work |
|---|---|
| Fullscreen admission and cancellation | Inject browser adapter; fence promises/events by operation and runtime; reconcile actual fullscreen root; compensate late success safely. |
| Cycle-safe follow topology | Synchronous reachability checks, canonical root-camera propagation and concurrent-cycle tests. |
| Presenter ownership | Board-level registry with writer authorization, unique presentation/attempt fences and stale-stop protection. |
| Native gesture-origin classification | Prove manual input dispatch coverage while remote application and resize remain attached. |
| Fullscreen unit-test fixture | Explicit deferred promises/events for rejection, cancellation, native exit, stale admission and exit failure. |

Use the research algorithms and approved UI state contract for these gaps. Existing analogs provide lifecycle and authority structure, not evidence that these capabilities already work.

## Metadata

- Analog scope: tracked client canvas/account/header sources, tracked server board collaboration sources and synthetic collaboration tests.
- Five primary analogs extracted; supporting route, transport, guard and test snippets inspected for shared concerns.
- All existing analog paths named above were verified with `git ls-files`; no installed dependency or runtime mirror is an assigned source analog.
- Project instruction file read; neither project-local skills directory was present.
- Source-reading evidence only. No implementation, browser run, tests or commits performed.
- Pattern extraction date: 2026-10-20.
