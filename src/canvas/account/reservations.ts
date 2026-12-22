import { bottomControlsInset } from '../canvas-layout';
import { nativeReservationTargets } from '../../../server/boards/change-footprint';
import { ClipboardEventState, UIEventStateContext, type EditorHost } from '@blocksuite/affine/std';
import { EdgelessClipboardController } from '@blocksuite/affine/blocks/root';
import { GroupElementModel } from '@blocksuite/affine/model';
import { GfxControllerIdentifier, type GfxModel } from '@blocksuite/affine/std/gfx';
import type { CanvasRuntime } from '../runtime';
import { historyActionId, historyReservationTargets, trackHistoryFootprints } from './history-footprint';
import { installDeferredCreation } from './deferred-creation';
import { capturePersonalHistorySessions, discardPersonalHistoryStep, runPersonalHistoryStep } from './personal-history';
import { derivedMindmapLayoutOrigin, installMindmapLayoutGate } from './mindmap-layout';
import { mindmapOwner } from '../selection-summary';
import { retainsNativeNoteLease } from './note-focus-lease';
import { accessScopeCurrent } from './mutation-guard';
import { copyLaneDestinations, withPastePoint } from '../../diagrams/clipboard';
import { swimlanes } from '../../diagrams/swimlane';

export type ReservationFeedback = 'canvas' | 'caller';
type ReservationAction = <T>(ids: string[], create: boolean, operation: () => T | Promise<T>, structural?: boolean, feedback?: ReservationFeedback) => Promise<T>;
const actions = new WeakMap<EditorHost, ReservationAction>();
const busyHistory = new WeakSet<EditorHost>();
const liveAvailability = new WeakMap<EditorHost, () => boolean>();
const coverage = new WeakMap<EditorHost, (ids: string[]) => boolean>();
const finishers = new WeakMap<EditorHost, () => Promise<void>>();
export async function finishCanvasEditing(host: EditorHost) {
  const finish = finishers.get(host);
  if (finish) await finish();
}
export const canvasReservationCovers = (host: EditorHost, ids: string[]) => coverage.get(host)?.(ids) ?? true;
export const isPersonalHistoryBusy = (host: EditorHost) => busyHistory.has(host) || liveAvailability.get(host)?.() === false;
export async function withCanvasReservation<T>(host: EditorHost, ids: string[], create: boolean, operation: () => T | Promise<T>, structural = true, feedback: ReservationFeedback = 'canvas'): Promise<T> {
  const action = actions.get(host);
  return action ? action(ids, create, operation, structural, feedback) : operation();
}

/** Acquire before replaying native input; a denial never queues a later action. */
export function installLiveShapeGesture(host: EditorHost, runtime: CanvasRuntime) {
  const live = runtime.workspace.live;
  if (host.store.readonly) return () => {};
  // A private copy/import can already contain lanes before live collaboration is enabled.
  if (!live) {
    let replaying = false;
    const run = async (_ids: string[], _create: boolean, operation: () => void) => {
      if (!host.isConnected || host.store.readonly || !accessScopeCurrent(runtime.scope, true)) return;
      try { operation(); } catch (error) {
        host.dispatchEvent(new CustomEvent('dali:diagram-notice',{detail:error instanceof Error ? error.message : 'Place the shape again.'}));
      }
    };
    return installDeferredCreation(host, {
      replaying: () => replaying, busy: () => false, run, runTopic: (id, action) => run([id],false,action),
      message: text => host.dispatchEvent(new CustomEvent('dali:diagram-notice',{ detail: text })),
      replay: inputs => {
        replaying = true;
        try { for (const { target, event } of inputs) (target ?? host).dispatchEvent(new PointerEvent(event.type, event)); }
        finally { replaying = false; }
      },
    }, true);
  }
  liveAvailability.set(host, () => live.connected);
  coverage.set(host, ids => ids.every(id => live.allowsObject(id)));
  const gfx = host.std.get(GfxControllerIdentifier);
  const history = host.store.history.undoManager;
  const personalCapture = capturePersonalHistorySessions(history);
  let finishPointerCapture: (() => void) | undefined;
  const disposeHistoryFootprints = trackHistoryFootprints(host.store.spaceDoc, history, () => live.actionId);
  let token: string | undefined;
  let replay = false; let disposed = false; let finishing = false; let textSession = false;
  let pointerId: number | undefined;
  let pending: PointerEvent[] | undefined;
  let pendingAction = false;
  let releaseWork: Promise<void> | undefined;
  let layoutWork: Promise<void> | undefined;
  let queuedAction = false;
  let blurFrame: number | undefined;
  const pendingLayouts = new Map<string, () => void>();
  const disposeLayoutGate = installMindmapLayoutGate(host, (id, topics, arrange) => {
    if (!gfx.selection.editing && [id, ...topics].every(topic => live.allowsObject(topic))) return false;
    if (!disposed && !host.store.readonly) pendingLayouts.set(id, arrange);
    return true;
  });
  // Layout work is derived from current state, never replayed input. A denied
  // atomic reservation leaves it pending until active edits release the map.
  const layoutTimer = setInterval(() => {
    if (disposed || host.store.readonly || !host.isConnected || !live.connected ||
        pending || pendingAction || finishing || token || busyHistory.has(host) || gfx.selection.editing || !pendingLayouts.size) return;
    const [id, arrange] = pendingLayouts.entries().next().value!;
    if (!gfx.getElementById(id)) { pendingLayouts.delete(id); return; }
    const required = nativeReservationTargets(host.store.spaceDoc, [id], true);
    if (!required) { pendingLayouts.delete(id); return; }
    pendingAction = true;
    let acquired: string | undefined;
    layoutWork = (async () => {
      try {
        acquired = await live.acquire(required, true);
        if (!acquired) return;
        if (disposed || host.store.readonly || !host.isConnected || !live.connected || !gfx.getElementById(id)) return;
        token = acquired;
        const current = nativeReservationTargets(host.store.spaceDoc, [id], true);
        if (!current || current.some(target => !live.allowsObject(target))) return;
        pendingLayouts.delete(id);
        host.store.spaceDoc.transact(arrange, derivedMindmapLayoutOrigin);
        await runtime.workspace.waitForSynced();
      } catch (error) {
        if (!disposed && !(error && typeof error === 'object' && 'code' in error && error.code === 'OBJECT_RESERVED')) {
          pendingLayouts.delete(id);
          message('The mind map could not be arranged. Try Arrange mind map again.', [id]);
        }
      } finally {
        try { if (acquired) await live.release(acquired); }
        catch { /* Live source owns connection and authorization transitions. */ }
        if (token === acquired) token = undefined;
        pendingAction = false;
        layoutWork = undefined;
      }
    })();
  }, 350);
  const pointerTargets = new WeakMap<PointerEvent, EventTarget>();
  const status = document.createElement('div'); status.setAttribute('role', 'status');
  status.style.cssText = 'position:absolute;bottom:16px;right:16px;z-index:10;background:var(--color-surface,#fff);color:var(--color-text,#211830);padding:8px 12px;border-radius:8px;box-sizing:border-box;overflow-wrap:anywhere;';
  status.hidden = true; host.parentElement?.append(status);
  let statusTarget: string | undefined;
  const positionStatus = () => {
    if (status.hidden || !status.parentElement) return;
    const parent = status.parentElement.getBoundingClientRect();
    const shell = host.closest('.affine-edgeless-viewport')?.parentElement ?? status.parentElement;
    const rail = shell.querySelector('.board-action-panel')?.getBoundingClientRect();
    const controls = bottomControlsInset(shell);
    const left = Math.max(8, rail?.width ? rail.right - parent.left + 8 : 8);
    const bottom = parent.height - Math.max(16, controls + 8);
    Object.assign(status.style, { top: '', left: '', bottom: `${parent.height - bottom}px`, right: '16px',
      maxWidth: `${Math.max(0, Math.min(320, parent.width - left - 16))}px` });
    const model = statusTarget ? gfx.getElementById(statusTarget) : undefined;
    if (model && 'elementBound' in model) {
      const bound = model.elementBound;
      const [x, y] = gfx.viewport.toViewCoord(bound.x, bound.y + bound.h);
      const canvas = host.getBoundingClientRect();
      Object.assign(status.style, { bottom: 'auto', right: 'auto',
        left: `${Math.max(left, Math.min(x + canvas.left - parent.left, parent.width - status.offsetWidth - 8))}px`,
        top: `${Math.max(8, Math.min(y + canvas.top - parent.top + 12, bottom - status.offsetHeight))}px` });
    }
  };
  const message = (text: string, ids?: string[]) => {
    status.textContent = text; status.hidden = !text; statusTarget = ids?.[0]; positionStatus();
  };
  // Reposition without rewriting the live region or moving keyboard focus.
  const statusViewport = gfx.viewport.viewportUpdated.subscribe(positionStatus);
  const statusResize = new ResizeObserver(positionStatus);
  if (status.parentElement) statusResize.observe(status.parentElement);
  window.addEventListener('resize', positionStatus);
  const stop = (event: Event) => { event.preventDefault(); event.stopImmediatePropagation(); };
  const send = (event: PointerEvent) => {
    replay = true;
    try {
      const original = pointerTargets.get(event);
      const target = original instanceof Element && original.isConnected ? original : host;
      const input = new PointerEvent(event.type, { bubbles: true, composed: true, cancelable: true,
        pointerId: event.pointerId, pointerType: event.pointerType, isPrimary: event.isPrimary, button: event.button, buttons: event.buttons,
        clientX: event.clientX, clientY: event.clientY, detail: event.detail, shiftKey: event.shiftKey, altKey: event.altKey, ctrlKey: event.ctrlKey, metaKey: event.metaKey });
      // Native multi-click recognition uses input timing, not the time spent
      // waiting for an authenticated reservation or its prior release.
      Object.defineProperty(input, 'timeStamp', { value: event.timeStamp });
      target.dispatchEvent(input);
    } finally { replay = false; }
  };
  const release = () => {
    if (!token || finishing) return;
    finishing = true; textSession = false; personalCapture.setTextEditing(false); const held = token;
    releaseWork = (live.isLocalAction(held) ? Promise.resolve() : runtime.workspace.waitForSynced()).then(() => live.release(held)).then(() => { if (token === held) token = undefined; }).catch(() => {
      if (!disposed) message('Changes are waiting to save. Keep this board open.');
    }).finally(() => { finishing = false; releaseWork = undefined; });
  };
  const finished = () => {
    pointerId = undefined;
    finishPointerCapture?.(); finishPointerCapture = undefined;
    if (gfx.selection.editing) { textSession = true; return; }
    release();
  };
  const buffer = (event: PointerEvent) => {
    if (!pending) return;
    const path = event.composedPath();
    const target = path.includes(host) ? path[0] : host;
    if (target) pointerTargets.set(event, target);
    stop(event);
    if (event.type === 'pointermove' && pending.at(-1)?.type === 'pointermove') pending[pending.length - 1] = event;
    else if (pending.length < 64) pending.push(event);
    else { pending = undefined; pointerId = undefined; message('Please try the action again.'); }
  };
  const start = (event: PointerEvent) => {
    if (replay || event.button !== 0 || host.store.readonly) return;
    const tool = gfx.tool.currentToolName$.peek();
    const creating = ['shape', 'dali-shape', 'text', 'brush', 'frame'].includes(tool);
    if (tool !== 'default' && !creating) return;
    if (pending) { buffer(event); return; }
    if (textSession && token) return;
    if (event.composedPath().some(node => node instanceof Element && node.matches('editor-toolbar,editor-menu-content,input,textarea,button'))) return;
    if (pendingAction) { stop(event); return; }
    const point = gfx.viewport.toModelCoordFromClientCoord([event.clientX, event.clientY]);
    const hit = gfx.getElementByPoint(...point);
    const selected = gfx.selection.selectedElements;
    const handle = event.composedPath().some(node => node instanceof Element && node.matches('.handle .resize, .handle .rotate'));
    if (!hit && !creating && !(handle && selected.length)) return;
    // A pointer can hit the thumb of a switch while the native drag moves its
    // whole group. Claim the same group, respecting deliberate entry into it.
    const parents = hit?.groups ?? [];
    const selectedHit = selected.some(model => model === hit ||
      (model instanceof GroupElementModel && parents.includes(model)));
    const activeGroup = gfx.selection.activeGroup;
    const depth = activeGroup ? parents.indexOf(activeGroup) : -1;
    const group = parents.slice(0, depth < 0 ? undefined : depth).reverse()
      .find(parent => parent instanceof GroupElementModel);
    const models = creating ? [] : handle || selectedHit ? selected : [group ?? hit!];
    const targets = nativeReservationTargets(host.store.spaceDoc, models.map(model => model.id));
    if (!targets) return;
    if (creating) targets.push(live.creationScope);
    const target = event.composedPath()[0];
    if (target) pointerTargets.set(event, target);
    stop(event); pointerId = event.pointerId; const events = [event]; pending = events;
    message('Waiting for editing access');
    const previousRelease = releaseWork;
    const acquire = async () => {
      if (previousRelease) await previousRelease;
      if (disposed || pending !== events) return;
      if (host.store.readonly || !live.canEdit || finishing || token) throw new Error('Editing access changed.');
      // A new explicit gesture can follow a click whose lease is releasing.
      // Recompute its dependencies only after release, then acquire afresh.
      const currentTargets = nativeReservationTargets(host.store.spaceDoc, models.map(model => model.id));
      if (!currentTargets) throw new Error('Selection changed. Try the action again.');
      if (creating) currentTargets.push(live.creationScope);
      return live.acquire(currentTargets);
    };
    void acquire().then(async acquired => {
      if (!acquired) return;
      if (disposed || pending !== events) { await live.release(acquired); return; }
      pending = undefined; token = acquired; message('');
      finishPointerCapture = personalCapture.beginOperation();
      for (const input of events) send(input);
      if (events.at(-1)?.type === 'pointerup' || events.at(-1)?.type === 'pointercancel') finished();
    }).catch((error: unknown) => {
      if (disposed || pending !== events) return;
      pending = undefined; pointerId = undefined;
      gfx.selection.set({ elements: models.map(model => model.id), editing: false });
      if (!error || typeof error !== 'object' || !('code' in error) || error.code !== 'OBJECT_RESERVED') { message('Editing access could not be checked. Try again.'); return; }
      const name = error && typeof error === 'object' && 'editor' in error && typeof error.editor === 'string' ? error.editor : 'Another participant';
      message(`${name} is editing this object. You can edit it when they finish.`, models.map(model => model.id));
    });
  };
  const cancelPendingGesture = () => {
    if (!pending) return;
    pending = undefined; pointerId = undefined; message('');
    // The acquire callback still owns its response and releases a late token.
  };
  const cancelKey = (event: KeyboardEvent) => { if (event.key === 'Escape') cancelPendingGesture(); };
  const move = (event: PointerEvent) => { if (!replay && pending) buffer(event); };
  const captureEnd = (event: PointerEvent) => {
    if (replay || event.pointerId !== pointerId) return;
    if (pending) {
      if (event.type === 'pointercancel') { stop(event); cancelPendingGesture(); }
      else buffer(event);
      return;
    }
    if (token && !event.composedPath().includes(host)) {
      // Portalled actions can receive the physical terminal event. Finish the
      // admitted native gesture before releasing its lease so later hover
      // movement cannot continue the previous drag.
      stop(event); pointerTargets.set(event, host); send(event); finished();
    }
  };
  const end = (event: PointerEvent) => { if (!replay && token && event.pointerId === pointerId) finished(); };
  const selection = gfx.selection.slots.updated.subscribe(() => {
    personalCapture.setTextEditing(gfx.selection.editing && !!token);
    if (gfx.selection.editing && token) textSession = true;
    else if (textSession && !gfx.selection.editing) release();
  });
  const blur = () => {
    if (!textSession) return;
    const held = token;
    if (blurFrame !== undefined) cancelAnimationFrame(blurFrame);
    // Focus events cross nested shadow roots with a retargeted relatedTarget.
    // Native notes also focus BODY between host and caret placement. Inspect
    // the next frame, and never let an old blur end a newer reservation.
    blurFrame = requestAnimationFrame(() => {
      blurFrame = undefined;
      if (disposed || !textSession || token !== held) return;
      let target = document.activeElement;
      while (target?.shadowRoot?.activeElement) target = target.shadowRoot.activeElement;
      // Native note multi-click handling briefly focuses the editor host while
      // keeping the same note in editing mode. Retain only its existing lease;
      // the following native caret placement still belongs to this session.
      if (retainsNativeNoteLease({ host, focused: target, writable: !host.store.readonly && live.canEdit,
        editing: gfx.selection.editing, selected: gfx.selection.selectedElements,
        doc: host.store.spaceDoc, allows: id => live.allowsObject(id) })) return;
      if (target instanceof HTMLElement && target.isContentEditable) {
        let node: Node | null = target;
        while (node) {
          if (node === host) return;
          node = node.parentNode ?? (node instanceof ShadowRoot ? node.host : null);
        }
      }
      release();
    });
  };
  const copyEvent = (event: Event): Event => {
    const common = { bubbles: true, composed: true, cancelable: true };
    return event instanceof KeyboardEvent ? new KeyboardEvent(event.type, { ...common, key: event.key, code: event.code, ctrlKey: event.ctrlKey, metaKey: event.metaKey, shiftKey: event.shiftKey, altKey: event.altKey })
      : event instanceof CustomEvent ? new CustomEvent(event.type, { ...common, detail: event.detail })
      : event instanceof MouseEvent ? new MouseEvent(event.type, { ...common, clientX: event.clientX, clientY: event.clientY, button: event.button, buttons: event.buttons }) : new Event(event.type, common);
  };
  const action = (event: Event) => {
    if (replay || host.store.readonly) return;
    const path = event.composedPath();
    // Dialogs and local tools own keyboard navigation; their explicit mutations
    // acquire any required lease through the command boundary.
    if (event instanceof KeyboardEvent && !path.includes(host) && path.some(node => node instanceof Element && node.matches('dialog, .voting-tool, .mockups-tool, .diagrams-tool, .diagram-placement, .diagram-properties-shortcut, .diagram-add-lane, .diagram-canvas-status, .comment-entry, .comment-marker'))) return;
    const nativeButton = path.find(node => node instanceof HTMLElement && node.matches('editor-menu-action[data-testid],editor-icon-button[data-testid]')) as HTMLElement | undefined;
    const nativeAction = nativeButton?.dataset.testid;
    // Opening these panels reads the selection. The edits acquire their own reservation.
    if (nativeAction === 'shadow' || nativeAction === 'shape-properties') return;
    // Opening a conversation only reads; its mutations acquire their own scoped lease.
    if (event.type === 'click' && (nativeAction === 'copy' || nativeAction === 'comment')) return;
    // Native icon buttons activate on keypress. Cancelling their preceding
    // keydown suppresses that event, even if a synthetic keydown is replayed.
    if (nativeAction === 'comment' && event instanceof KeyboardEvent && event.key === 'Enter') return;
    if (event.type === 'click' && nativeAction === 'duplicate') {
      stop(event);
      void import('../arrangement').then(actions => actions.duplicateCanvasSelection(host)).catch(error => {
        if (!disposed) message(error instanceof Error ? error.message : 'The copy could not be created. Try again.');
      });
      return;
    }
    const createsContainer = ['create-frame', 'add-frame', 'create-group', 'add-group'].includes(nativeAction ?? '') ||
      (nativeAction === 'lock' && gfx.selection.selectedElements.length > 1);
    if (event.type === 'click' && nativeButton && createsContainer) {
      stop(event);
      const ids = gfx.selection.selectedElements.map(model => model.id).sort();
      void withCanvasReservation(host, ids, true, () => {
        if (!nativeButton.isConnected || JSON.stringify(gfx.selection.selectedElements.map(model => model.id).sort()) !== JSON.stringify(ids)) throw new Error('Selection changed. Try the action again.');
        replay = true;
        try { nativeButton.dispatchEvent(copyEvent(event)); }
        finally { replay = false; }
      }).catch(() => {});
      return;
    }
    const field = path[0] instanceof HTMLInputElement || path[0] instanceof HTMLSelectElement ? path[0] : undefined;
    // Opening/focusing a field is navigation. Dali typography commits on
    // change; taking a lease on its preceding input would drop that commit.
    if (event.type === 'click' && field) return;
    if (event.type === 'input' && field && (field instanceof HTMLSelectElement || field.matches('.dali-font-size'))) return;
    // Note size ends the typing session and obtains a fresh resize lease.
    if (event.type === 'change' && field?.matches('[data-note-size]')) return;
    const fieldValue = field && ['input', 'change'].includes(event.type) ? field.value : undefined;
    const redispatch = (target: Element) => {
      if (field && fieldValue !== undefined) field.value = fieldValue;
      target.dispatchEvent(copyEvent(event));
    };
    const keyboard = event instanceof KeyboardEvent;
    if (keyboard) {
      if (['Tab', 'Enter'].includes(event.key) && gfx.selection.selectedElements.some(model => mindmapOwner(model))) return;
      const target = path[0];
      if (target instanceof HTMLElement && (target.isContentEditable || target.matches('input,textarea,select'))) return;
      const modifier = event.ctrlKey || event.metaKey;
      if (modifier && ['z', 'y'].includes(event.key.toLowerCase())) return; // Native history dispatch derives its own targets below.
      if (!['Backspace', 'Delete', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key) && !(modifier && ['b', 'i', 'u', 'z', 'y'].includes(event.key.toLowerCase()))) return;
    } else if (!path.some(node => node instanceof Element && node.matches('editor-toolbar,editor-menu-content'))) return;
    // Menu disclosure is navigation. Acquire for the selected action instead;
    // replaying disclosure after its native pointer handler can close the menu.
    if (event.type === 'click' && path.some(node => node instanceof Element && node.matches('editor-menu-button')) &&
        !path.some(node => node instanceof Element && node.matches('editor-menu-content'))) return;
    const models = gfx.selection.selectedElements;
    if (!models.length) return;
    const ids = nativeReservationTargets(host.store.spaceDoc, models.map(model => model.id), (keyboard && ['Backspace', 'Delete'].includes(event.key)) || nativeAction === 'release-from-group');
    if (!ids) { stop(event); message('This action is not yet available during live editing.'); return; }
    if (finishing && releaseWork) {
      stop(event);
      if (queuedAction) return;
      const target = path[0]; queuedAction = true;
      void releaseWork.then(() => {
        if (!disposed && !token && target instanceof Element && target.isConnected) redispatch(target);
      }).finally(() => { queuedAction = false; });
      return;
    }
    if (pending || pendingAction) { stop(event); message('Waiting for editing access'); return; }
    if (token && ids.every(id => live.allowsObject(id))) return;
    stop(event); pendingAction = true; message('Waiting for editing access');
    const target = path[0];
    void live.acquire(ids).then(async acquired => {
      if (disposed || !(target instanceof Element) || !target.isConnected) { await live.release(acquired); return; }
      token = acquired; message(''); replay = true;
      const finishCapture = personalCapture.beginOperation();
      try {
        redispatch(target);
      } finally {
        replay = false;
        // Native command chains may finish in promise microtasks after
        // dispatch. Close the operation in the next task, preserving any
        // text session entered by that command, then acknowledge and release.
        setTimeout(() => { finishCapture(); if (!disposed && !gfx.selection.editing) release(); }, 0);
      }
    }).catch((error: unknown) => {
      const editor = error && typeof error === 'object' && 'editor' in error ? error.editor : undefined;
      message(typeof editor === 'string' ? `${editor} is editing this object. You can edit it when they finish.` : 'Editing access could not be checked. Try again.', ids);
    }).finally(() => { pendingAction = false; });
  };
  // Explicit commands may arrive while the previous command is still saving
  // or releasing. Serialize those new intents, then acquire a fresh lease for
  // each. A rejected command settles once; it is never placed back in the queue.
  let actionTail: Promise<void> = Promise.resolve();
  const runAction: ReservationAction = async (ids, create, operation, structural = true, feedback = 'canvas') => {
    if (releaseWork) await releaseWork;
    // A derived arrangement is already admitted work. Preserve the explicit
    // command across its acknowledgment/release, then acquire a fresh lease.
    // Remote reservation denials still settle once and are never retried here.
    if (layoutWork) await layoutWork;
    if (disposed || host.store.readonly || !live.canEdit) throw new Error('Editing access is unavailable.');
    if (pending || pendingAction || finishing || token) throw new Error('Finish the current editing action and try again.');
    const required = nativeReservationTargets(host.store.spaceDoc, ids.filter(id => id !== '$dali:metadata'), structural);
    if (!required) throw new Error('This action is not yet available during live editing.');
    if (ids.includes('$dali:metadata')) required.push('$dali:metadata');
    if (create) required.push(live.creationScope);
    pendingAction = true; message(feedback === 'canvas' ? 'Waiting for editing access' : '');
    let acquired: string | undefined;
    try {
      acquired = await live.acquire(required);
      if (disposed || host.store.readonly || !live.canEdit) throw new Error('Editing access changed.');
      token = acquired; message('');
      const finishCapture = personalCapture.beginOperation();
      let result;
      try { result = await operation(); } finally { finishCapture(); }
      if (gfx.selection.editing) { textSession = true; personalCapture.setTextEditing(true); }
      if (!live.isLocalAction(acquired)) await runtime.workspace.waitForSynced();
      if (textSession && token === acquired && gfx.selection.editing && gfx.selection.selectedElements.some(model => mindmapOwner(model))) {
        await live.narrow(acquired, gfx.selection.selectedElements.map(model => model.id));
      }
      return result;
    } catch (error) {
      const editor = error && typeof error === 'object' && 'editor' in error ? error.editor : undefined;
      const explanation = typeof editor === 'string' ? `${editor} is editing this object. You can edit it when they finish.`
        : error instanceof Error ? error.message : 'The action could not be completed. Try again.';
      if (!disposed && feedback === 'canvas') message(explanation, ids);
      if (feedback === 'caller' && typeof editor !== 'string' && error instanceof Error) throw error;
      throw new Error(explanation, { cause: error });
    } finally {
      try { if (acquired && !textSession) await live.release(acquired); }
      finally {
        if (token === acquired && !textSession) token = undefined;
        pendingAction = false;
      }
    }
  };
  actions.set(host, (ids, create, operation, structural, feedback) => {
    const targets = [...ids];
    const work = actionTail.then(() => runAction(targets, create, operation, structural, feedback));
    actionTail = work.then(() => {}, () => {});
    return work;
  });
  const nativeUndo = host.store.undo; const nativeRedo = host.store.redo;
  let historyPending = false;
  let queuedHistory: 'undo' | 'redo' | undefined;
  const runHistory = async (direction: 'undo' | 'redo') => {
    if (host.store.readonly || disposed || !live.connected) return;
    // Keep one explicit next history action while the prior acknowledged
    // mutation releases its lease. Never replay the denied action itself.
    if (historyPending) { queuedHistory ??= direction; return; }
    historyPending = true; busyHistory.add(host);
    window.dispatchEvent(new CustomEvent('dali:board-command', { detail: 'history-state' }));
    let skipped = false;
    try {
      if (textSession) release();
      if (releaseWork) await releaseWork;
      while (!disposed && !host.store.readonly) {
        const stack = direction === 'undo' ? history.undoStack : history.redoStack;
        const item = stack.at(-1);
        if (!item) break;
        const targets = historyReservationTargets(host.store.spaceDoc, item); const actionId = historyActionId(item);
        if (!targets || !actionId) { message('This history action is unavailable. Your current canvas is unchanged.'); return; }
        const performed = await withCanvasReservation(host, targets.ids, targets.create, async () => {
          const eligible = await live.authorizeHistory(actionId);
          if ((direction === 'undo' ? history.undoStack : history.redoStack).at(-1) !== item) throw new Error('History changed. Try the action again.');
          if (!eligible) { discardPersonalHistoryStep(history, direction, item); return false; }
          runPersonalHistoryStep(history, direction, item, () => (direction === 'undo' ? nativeUndo : nativeRedo).call(host.store));
          return true;
        });
        if (performed) break;
        skipped = true;
      }
      if (skipped) message(direction === 'undo' ? "Skipped an undo step to preserve someone else's changes." : "Skipped a redo step to preserve someone else's changes.");
    } catch { /* The reservation helper presents the failed action. */ }
    finally {
      historyPending = false; busyHistory.delete(host);
      window.dispatchEvent(new CustomEvent('dali:board-command', { detail: 'history-state' }));
      const next = queuedHistory; queuedHistory = undefined;
      if (next && !disposed) void runHistory(next);
    }
  };
  host.store.undo = () => { void runHistory('undo'); };
  host.store.redo = () => { void runHistory('redo'); };
  // Pinned native clipboard handlers are asynchronous. Keep the lease through
  // their returned promise rather than releasing after DOM event dispatch.
  const clipboard = host.std.getOptional(EdgelessClipboardController) as unknown as {
    _onPaste: (context: UIEventStateContext) => Promise<void>;
    _onCut: (context: UIEventStateContext) => Promise<void>;
  } | undefined;
  const nativePaste = clipboard?._onPaste;
  if (clipboard && typeof nativePaste === 'function') clipboard._onPaste = async context => {
    if (gfx.selection.editing || document.activeElement?.matches('input,textarea')) return nativePaste(context);
    const raw = context.get('clipboardState').raw;
    raw.preventDefault();
    const data = new DataTransfer();
    for (const type of raw.clipboardData?.types ?? []) {
      if (type !== 'Files') data.setData(type, raw.clipboardData!.getData(type));
    }
    for (const file of raw.clipboardData?.files ?? []) data.items.add(file);
    // Firefox ignores clipboardData in ClipboardEventInit. Preserve the captured
    // payload explicitly so asynchronous admission cannot erase native paste data.
    const event = new ClipboardEvent('paste');
    Object.defineProperty(event, 'clipboardData', { value: data });
    const copied = UIEventStateContext.from(new ClipboardEventState({ event }));
    // Pasting a branch into a selected topic mutates its existing map as well
    // as creating shapes. Capture and revalidate that destination across admission.
    const destination = gfx.selection.selectedElements.filter(model => mindmapOwner(model)).map(model => model.id).sort();
    const pointer = gfx.tool.lastMousePos$.peek();
    const point: [number, number] = [pointer.x, pointer.y];
    const lanes = swimlanes(gfx);
    let records: Record<string, unknown>[] | undefined;
    if (lanes.length && data.getData('text/html').includes('data-blocksuite-snapshot')) {
      try {
        const encoded = host.std.clipboard.readFromClipboard(data)['blocksuite/surface'];
        const snapshot = typeof encoded === 'string' && JSON.parse(encoded).snapshot;
        if (Array.isArray(snapshot)) records = snapshot;
      } catch { /* Other native clipboard formats are handled by the editor. */ }
    }
    const placements = records ? copyLaneDestinations(lanes,records,point) : new Map<string,string>();
    const targets = [...new Set([...destination,...placements.values()])];
    try { await withCanvasReservation(host, targets, true, () => {
      const current = gfx.selection.selectedElements.filter(model => mindmapOwner(model)).map(model => model.id).sort();
      if (JSON.stringify(current) !== JSON.stringify(destination)) throw new Error('Selection changed. Try pasting again.');
      if (records) {
        const fresh = copyLaneDestinations(swimlanes(gfx),records,point);
        if (fresh.size !== placements.size || [...placements].some(([id,lane]) => fresh.get(id) !== lane || gfx.getElementById<GfxModel>(lane)?.isLocked()))
          throw new Error('The destination lane changed. Paste again.');
        return withPastePoint(host,point,() => nativePaste(copied));
      }
      return nativePaste(copied);
    }); }
    catch { /* Reservation helper presents the failure without losing clipboard data. */ }
  };
  const nativeCut = clipboard?._onCut;
  if (clipboard && typeof nativeCut === 'function') clipboard._onCut = async context => {
    if (gfx.selection.editing || document.activeElement?.matches('input,textarea')) return nativeCut(context);
    context.get('clipboardState').raw.preventDefault();
    const ids = [...gfx.selection.selectedElements].map(model => model.id).sort();
    if (!ids.length) return;
    try {
      await withCanvasReservation(host, ids, false, async () => {
        if (JSON.stringify(gfx.selection.selectedElements.map(model => model.id).sort()) !== JSON.stringify(ids)) throw new Error('Selection changed. Try cutting again.');
        await nativeCut(context);
      });
    } catch { /* The reservation helper presents the failure; selection remains intact. */ }
  };
  const actionEvents = ['click', 'input', 'change', 'select', 'pickFillColor', 'pickStrokeColor'] as const;
  finishers.set(host, async () => {
    pending = undefined; pointerId = undefined; queuedHistory = undefined;
    if (pendingAction || busyHistory.has(host)) throw new Error('Finish the current action first');
    if (gfx.selection.editing) gfx.selection.set({ elements: gfx.selection.selectedElements.map(model => model.id), editing: false });
    await host.updateComplete;
    await new Promise<void>(resolve => setTimeout(resolve, 0));
    finished();
    if (releaseWork) await releaseWork;
    await runtime.workspace.waitForSynced();
    if (disposed || !live.connected || token || pending || pendingAction || gfx.selection.editing) throw new Error('Editing could not finish safely');
  });
  const disposeConnection = live.subscribeConnection(() => {
    if (disposed) return;
    if (!live.connected) {
      pending = undefined; pointerId = undefined; token = undefined; queuedHistory = undefined;
      finishPointerCapture?.(); finishPointerCapture = undefined;
      textSession = false; personalCapture.setTextEditing(false);
      if (gfx.selection.editing) gfx.selection.set({ elements: gfx.selection.selectedElements.map(model => model.id), editing: false });
    }
    window.dispatchEvent(new CustomEvent('dali:board-command', { detail: 'history-state' }));
  });
  const disposeDeferred = installDeferredCreation(host, {
    replaying: () => replay,
    busy: () => !!(pending || pendingAction || finishing || token),
    message,
    run: (ids, create, operation) => withCanvasReservation(host, ids, create, operation),
    runTopic: (id, operation) => withCanvasReservation(host, [id], false, operation, false),
    replay: events => { for (const { event, target } of events) { if (target) pointerTargets.set(event, target); send(event); } },
  });
  actionEvents.forEach(name => host.addEventListener(name, action, true));
  document.addEventListener('keydown', action, true);
  document.addEventListener('keydown', cancelKey, true);
  host.addEventListener('pointerdown', start, true); host.addEventListener('pointermove', move, true);
  window.addEventListener('pointerup', captureEnd, true); window.addEventListener('pointercancel', captureEnd, true);
  window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end); host.addEventListener('focusout', blur);
  return () => {
    finishers.delete(host);
    if (blurFrame !== undefined) cancelAnimationFrame(blurFrame);
    clearInterval(layoutTimer); pendingLayouts.clear(); disposeLayoutGate();
    statusResize.disconnect(); statusViewport.unsubscribe(); window.removeEventListener('resize', positionStatus);
    disposed = true; pending = undefined; status.remove(); selection.unsubscribe(); actions.delete(host); busyHistory.delete(host); liveAvailability.delete(host); coverage.delete(host); disposeConnection();
    personalCapture.dispose(); disposeHistoryFootprints(); host.store.undo = nativeUndo; host.store.redo = nativeRedo;
    disposeDeferred();
    if (clipboard && nativePaste) clipboard._onPaste = nativePaste;
    if (clipboard && nativeCut) clipboard._onCut = nativeCut;
    actionEvents.forEach(name => host.removeEventListener(name, action, true)); document.removeEventListener('keydown', action, true);
    document.removeEventListener('keydown', cancelKey, true);
    host.removeEventListener('pointerdown', start, true); host.removeEventListener('pointermove', move, true);
    window.removeEventListener('pointerup', captureEnd, true); window.removeEventListener('pointercancel', captureEnd, true);
    window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end); host.removeEventListener('focusout', blur);
    if (token) void live.release(token).catch(() => {});
  };
}
