import { ShapeShadowDialog } from './ShapeShadowDialog';
import { boardAccept, boardFileError, boardFormats, importedTitle, isArchive } from '../boards/board-file';
import { EditPropsStore } from '@blocksuite/affine/shared/services';
import { installToolbarNavigation } from './toolbar-navigation';
import { createPreviewScheduler } from './preview-scheduler';
import { CommentsPanel } from './comments/CommentsPanel';
import { CommentMarkers } from './comments/CommentMarkers';
import { VotingBadges } from './voting/VotingBadges';
import { resolveCommentAnchor } from './comments/anchors';
import { installCommentEntry } from './object-actions-toolbar';
import { beforeManualCanvasNavigation, onPresentationManualNavigation, startFollowing, stopFollowing } from './account/follow';
import { installPresentation, getPresentation, subscribePresentation } from './account/presentation';
import { PresentationControls } from '../header/PresentationControls';
import { CanvasMeasurements } from './CanvasMeasurements';
import { isPersonalHistoryBusy } from './account/reservations';
import { ConnectorQuickAdd } from './ConnectorQuickAdd';
import { Tooltips } from './Tooltips';
import { installCanvasAffordances } from './canvas-affordances';
import { ViewportControls } from './ViewportControls';
import { ObjectContextMenu } from './ObjectContextMenu';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { GfxControllerIdentifier } from '@blocksuite/affine/std/gfx';
import { importLocalImages, installImageInputs, type ImageImportRequest } from './image-input';
import type { EditorHost } from '@blocksuite/affine/std';
import { mountEdgelessEditor, type EdgelessEditorHandle } from './blocksuite-editor';
import { getActiveAccessScope, subscribeAccessScope, type CanvasRuntime } from './runtime';
import { captureBoardFile, LocalBoardCopy, LocalCopyOutcomeUnknown } from '../boards/import-local';
import { accessScopeCurrent, acquirePresentationInhibition } from './account/mutation-guard';
import { TemplateTool } from './TemplateTool';
import { GanttTool } from '../gantt/GanttTool';
import { DiagramsTool } from '../diagrams/DiagramsTool';
import { installDiagramInteractions } from '../diagrams/interactions';
import { MockupsTool, type MockupsBrowseMemory } from '../mockups/MockupsTool';
import { StickyNoteTool } from './StickyNoteTool';
import { insertMindmap } from './mindmap';
import { withCanvasReservation, finishCanvasEditing } from './account/reservations';
import { hasPendingTemplateInsertion, checkPendingTemplateInsertion } from '../templates/native';
import { subscribeTemplateInvalidation } from '../templates/pending';
import { TemplateCaptureDialog } from '../templates/TemplateCaptureDialog';
import { clearTemplateDraft, type TemplateDraftMemory, type TemplateGalleryHandoff } from '../templates/api';
import { TemplateGallery } from '../templates/TemplateGallery';
import { announceBoardTool } from '../header/TimerControls';
import { installMindmapCompatibility } from './mindmap-compatibility';
import { installNativeClipboardCompatibility } from './native-clipboard';
import { installMindmapShortcuts } from './mindmap-keyboard';
import { MindMapInspector } from './MindMapInspector';
import { widenResizeHandles } from './resize-affordance';
import { EdgelessToolbarDragHandle } from './EdgelessToolbarDragHandle';
import { SelectionInspector } from './SelectionInspector';
import { LayersInspector } from './LayersInspector';
import { FrameBorderOverlay } from './FrameBorderOverlay';
import { installArrangementShortcuts } from './arrangement';
import type { ResourceController } from '@blocksuite/affine/components/resource';
import { renderBoardPresentation } from './presentation-export';

export default function BlockSuiteCanvas({ runtime, templateDraft, mockupsBrowse, onReady, onMountError }: { runtime: CanvasRuntime; templateDraft?: TemplateDraftMemory; mockupsBrowse?: MockupsBrowseMemory; onReady?: () => void | Promise<void>; onMountError?: (error: unknown) => void }) {
  const callbacks = useRef({ onReady, onMountError }); callbacks.current = { onReady, onMountError };
  const ref = useRef<HTMLDivElement>(null);
  const canvasHeading = useRef<HTMLHeadingElement>(null);
  const scope = useSyncExternalStore(subscribeAccessScope, getActiveAccessScope);
  const presentation = useSyncExternalStore(subscribePresentation, getPresentation);
  const writable = scope?.canWrite && scope.phase === 'active' && !presentation?.suspended;
  const [error, setError] = useState<Error | null>(null);
  // The mounted host is what the image picker needs; it only exists after a
  // successful mount, so the control is rendered from it rather than always.
  const [host, setHost] = useState<EditorHost | null>(null);
  const [ganttSlot, setGanttSlot] = useState<HTMLDivElement | null>(null);
  const [diagramsSlot, setDiagramsSlot] = useState<HTMLDivElement | null>(null);
  useEffect(() => host ? installDiagramInteractions(host, runtime) : undefined, [host, runtime]);
  const [mockupsSlot, setMockupsSlot] = useState<HTMLDivElement | null>(null);
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!host || !url.searchParams.has('focusCanvas')) return;
    canvasHeading.current?.focus();
    url.searchParams.delete('focusCanvas'); window.history.replaceState(null, '', url);
  }, [host]);
  const [templateCapture, setTemplateCapture] = useState<{runtime:CanvasRuntime;selection:readonly string[]} | undefined>(() => {
    const draft = templateDraft?.current;
    if (draft && draft.accountId === runtime.scope.accountId && draft.boardId === runtime.scope.boardId && draft.epoch === runtime.descriptor.recoveryEpoch)
      return { runtime, selection: draft.selection };
    if (templateDraft) clearTemplateDraft(templateDraft);
    return undefined;
  });
  const [gallery, setGallery] = useState<{ runtime: CanvasRuntime; handoff?: TemplateGalleryHandoff }>();
  useEffect(() => {
    if (!host || !runtime.explicitTemplateEntry) return;
    const open = () => {
      const entry = runtime.explicitTemplateEntry;
      if (entry?.kind === 'mockups' || entry?.kind === 'diagrams' || entry?.kind === 'gantt') return;
      if (!entry || !host.isConnected || !runtime.workspace.live?.connected || !accessScopeCurrent(runtime.scope, true)) return;
      runtime.explicitTemplateEntry = undefined;
      if (entry.kind === 'capture') setTemplateCapture({ runtime, selection: entry.selection });
      else setGallery({ runtime });
    };
    open();
    return runtime.workspace.live?.subscribeConnection(open);
  }, [host, runtime]);
  useEffect(() => {
    const open = (event: Event) => { if (accessScopeCurrent(runtime.scope)) setGallery({ runtime, handoff: (event as CustomEvent<TemplateGalleryHandoff>).detail }); };
    window.addEventListener('dali:open-template-gallery', open);
    return () => window.removeEventListener('dali:open-template-gallery', open);
  }, [runtime]);
  const [layersOpen, setLayersOpen] = useState(false);
  useEffect(() => {
    if ((gallery?.runtime === runtime || templateCapture?.runtime === runtime) && accessScopeCurrent(runtime.scope)) {
      setLayersOpen(false);
      announceBoardTool('templates', runtime.scope);
    }
  }, [gallery, templateCapture, runtime]);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentRequest, setCommentRequest] = useState<{ entityId: string; serial: number }>();
  const commentSerial = useRef(0);
  const openCommentThread = useCallback((entityId: string) => {
    if (!host || !accessScopeCurrent(runtime.scope)) return;
    const gfx = host.std.get(GfxControllerIdentifier);
    if (!resolveCommentAnchor(gfx, { ...runtime.scope, docId: runtime.descriptor.contentDocId }, entityId)?.visible) return;
    gfx.selection.set({ elements: [entityId], editing: false });
    setCommentRequest({ entityId, serial: ++commentSerial.current });
  }, [host, runtime]);
  const commentLabel = useCallback((entityId: string) => !accessScopeCurrent(runtime.scope, true) || runtime.workspace.live?.getCommentSnapshot()?.threads.some(thread => thread.entityId === entityId) ? 'Open comments' : 'Add comment', [runtime]);
  useEffect(() => host ? installCommentEntry(host, { open: openCommentThread, label: commentLabel }, changed => {
    const comments = runtime.workspace.live?.subscribeComments(changed); const access = subscribeAccessScope(changed);
    return () => { comments?.(); access(); };
  }) : undefined, [host, runtime, openCommentThread, commentLabel]);
  // Bumping this re-runs the effect, which asks for a fresh runtime. The failed
  // runtime promise is not cached, so a retry genuinely re-attempts startup.
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => {
    setError(null);
    setAttempt((n) => n + 1);
  }, []);

  // Wider grab zones on the resize handles, for as long as the canvas is up.
  useEffect(() => widenResizeHandles(), []);
  useEffect(() => {
    const root = ref.current, live = runtime.workspace.live;
    if (!host || !root || !live) return;
    let releaseInhibition: (() => void) | undefined;
    const controller = installPresentation({
      root, boardId: runtime.scope.boardId,
      isCurrent: () => accessScopeCurrent(runtime.scope) && live.connected,
      canWrite: () => accessScopeCurrent(runtime.scope, true),
      fullscreen: {
        request: () => { if (!root.requestFullscreen) throw new Error('Fullscreen unavailable'); return root.requestFullscreen(); },
        exit: () => document.exitFullscreen(), current: () => document.fullscreenElement,
        subscribe: listener => { document.addEventListener('fullscreenchange', listener); return () => document.removeEventListener('fullscreenchange', listener); },
      },
      finishEditing: () => finishCanvasEditing(host),
      admit: async (kind, id, attempt) => {
        const claim = kind === 'start' ? await live.startPresentation(attempt) : await live.joinPresentation(id!, attempt);
        if (!claim) throw new Error('Missing presentation'); return claim;
      },
      nextAttemptId: () => live.nextPresentationAttemptId(),
      confirm: async (id, attempt) => { await live.confirmPresentation(attempt, id); },
      release: async (id, kind, attempt) => { if (kind === 'start') await live.stopPresentation(attempt!, id); else await live.leavePresentation(id, attempt); },
      cancelAttempt: async attempt => { await live.cancelPresentation(attempt); },
      inhibit: active => { if (active) releaseInhibition ??= acquirePresentationInhibition(host.store, runtime.scope); else { releaseInhibition?.(); releaseInhibition = undefined; } },
      activated: (kind, claim) => {
        stopFollowing();
        if (kind === 'join') {
          const person = live.presenceState.participants.find(person => person.cameraSessions.some(session => session.connectionId === claim.ownerConnectionId));
          const camera = person?.cameraSessions.find(session => session.connectionId === claim.ownerConnectionId)?.camera;
          return startFollowing({ connectionId: claim.ownerConnectionId, name: person?.name || 'Participant', accountId: person?.accountId, camera });
        }
      },
      detached: stopFollowing,
    });
    const refresh = () => {
      if (!accessScopeCurrent(runtime.scope) || !live.connected) { controller.update({ canStart: false, name: undefined, invitation: undefined }); return; }
      const active = live.presentationState.active;
      const person = active && live.presenceState.participants.find(person => person.cameraSessions.some(session => session.connectionId === active.ownerConnectionId));
      controller.update({ canStart: live.connected && accessScopeCurrent(runtime.scope, true), name: person?.name || undefined,
        invitation: active && active.ownerConnectionId !== live.transportConnectionId ? { id: active.presentationId, name: person?.name || 'Participant' } : undefined });
    };
    const disposeSnapshot = live.subscribePresentation(() => { refresh(); controller.reconcile(live.presentationState.active?.presentationId); });
    const disposePresence = live.subscribePresence(refresh);
    const disposeScope = subscribeAccessScope(() => { if (!accessScopeCurrent(runtime.scope) || (!accessScopeCurrent(runtime.scope, true) && controller.get().state === 'presenting')) controller.leave('permission-lost'); refresh(); });
    const disposeConnection = live.subscribeConnection(() => { if (!live.connected) controller.leave('connection-lost'); refresh(); });
    const disposeNavigation = onPresentationManualNavigation(() => {
      if (controller.get().state === 'joined') { controller.leave(); return true; } return false;
    });
    refresh();
    return () => { disposeSnapshot(); disposePresence(); disposeScope(); disposeConnection(); disposeNavigation(); controller.dispose(); };
  }, [host, runtime]);
  useEffect(() => {
    if (!host) return;
    const command = (event: Event) => {
      if (!accessScopeCurrent(runtime.scope)) return;
      const gfx = host.std.get(GfxControllerIdentifier); if (gfx.viewport.locked) return;
      const action = (event as CustomEvent<string>).detail;
      if (action === 'fit' || action === 'initial-fit') {
        if (action === 'fit') beforeManualCanvasNavigation();
        const root = ref.current;
        const area = root?.getBoundingClientRect();
        const rail = root?.querySelector('.board-action-panel')?.getBoundingClientRect();
        const zoom = root?.querySelector('.canvas-viewport-controls')?.getBoundingClientRect();
        // BlockSuite already leaves 50px on each side. Reserve just the
        // additional space needed to clear the floating controls and a gap.
        const extra = (extent: number) => Math.max(0, extent + 12 - 50);
        const left = area && rail ? extra(rail.right - area.left) : 0;
        const bottom = area && zoom ? extra(area.bottom - zoom.top) : 0;
        gfx.fitToScreen({ padding: [0, 0, bottom, left] });
      }
      if (action === 'reset-zoom') { beforeManualCanvasNavigation(); gfx.viewport.smoothZoom(1); }
    };
    window.addEventListener('dali:board-command', command);
    const frame = requestAnimationFrame(() => {
      if (!host.std.get(EditPropsStore).getStorage('viewport') && !getPresentation()?.suspended)
        command(new CustomEvent('initial-fit', { detail: 'initial-fit' }));
    });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('dali:board-command', command);
    };
  }, [host, runtime]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    let handle: EdgelessEditorHandle | null = null;
    let disposeMindmaps: (() => void) | undefined;
    let disposeClipboard: (() => void) | undefined;
    let cancelled = false;
    const controller = new AbortController();

    mountEdgelessEditor(el, runtime, controller.signal)
      .then(async (h) => {
        // StrictMode double-invokes effects. The workspace and document are
        // created once in the shared runtime, so a cancelled mount only has a
        // view to throw away -- it can never leave a duplicate board behind.
        if (cancelled) {
          h.destroy();
          return;
        }
        handle = h;
        disposeMindmaps = installMindmapCompatibility(h.host);
        disposeClipboard = installNativeClipboardCompatibility(h.host);
        setHost(h.host);
        await callbacks.current.onReady?.();
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        // Without this the failure is an unhandled rejection and the user gets
        // a blank screen with no explanation.
        setError(cause instanceof Error ? cause : new Error(String(cause)));
        callbacks.current.onMountError?.(cause);
      });

    return () => {
      cancelled = true;
      controller.abort();
      disposeClipboard?.();
      disposeMindmaps?.();
      handle?.destroy();
      // The host is about to be torn down; leaving it in state would let the
      // picker act on a detached editor.
      setHost(null);
    };
  }, [attempt, runtime]);

  if (error) return <StartupFailure error={error} onRetry={retry} />;

  return (
    <div ref={ref} data-presentation-root style={{ position: 'absolute', inset: 0, background: 'white' }}>
      <h1 ref={canvasHeading} tabIndex={-1} className="share-sr-only">Canvas: {runtime.descriptor.summary.title}</h1>
      {host && <PresentationControls fullscreen />}
      {!host && <p role="status" className="mindmap-opening">Opening board…</p>}
      {host && gallery?.runtime === runtime && <TemplateGallery host={host} runtime={runtime} draftMemory={templateDraft} handoff={gallery.handoff} onClose={() => setGallery(undefined)} />}
      {host && templateCapture?.runtime===runtime && <TemplateCaptureDialog host={host} runtime={runtime} draftMemory={templateDraft} replacement={templateDraft?.current?.replacement} onReplaced={() => setTemplateCapture(undefined)} selection={templateCapture.selection} onClose={() => setTemplateCapture(undefined)} onOpenGallery={(handoff:TemplateGalleryHandoff) => {
        window.dispatchEvent(new CustomEvent<TemplateGalleryHandoff>('dali:open-template-gallery',{detail:handoff}));setTemplateCapture(undefined);
      }} />}
      {host && <GanttTool host={host} runtime={runtime} triggerContainer={ganttSlot} />}
      {host && <DiagramsTool host={host} runtime={runtime} triggerContainer={diagramsSlot} />}
      {host && <MockupsTool host={host} runtime={runtime} triggerContainer={mockupsSlot} browseMemory={mockupsBrowse} />}
      {host && (writable ? <BoardControls host={host} runtime={runtime} mockupsSlot={setMockupsSlot} diagramsSlot={setDiagramsSlot} ganttSlot={setGanttSlot} onOpenLayers={() => setLayersOpen(true)} onOpenGallery={() => setGallery({ runtime })} onCapture={selection => setTemplateCapture({runtime,selection})} /> : <><ViewportControls host={host} />{!presentation?.suspended && <div className="mockups-readonly-slot">
        <div ref={setMockupsSlot} /><div ref={setDiagramsSlot} /><div ref={setGanttSlot} />
      </div>}</>)}
      {host && <AccountImagesAndPreview host={host} runtime={runtime} />}
      {host && <Tooltips />}
      {host && writable && <ConnectorQuickAdd host={host} />}
      {host && <FrameBorderOverlay host={host} />}
      {host && <CanvasMeasurements host={host} />}
      {host && writable && !commentsOpen && <MindMapInspector host={host} />}
      {host && <ObjectContextMenu host={host} writable={!!writable} onOpenComments={openCommentThread} commentLabel={commentLabel} />}
      {host && <CommentsPanel host={host} runtime={runtime} onOpenChange={setCommentsOpen} openRequest={commentRequest} />}
      {host && <CommentMarkers host={host} runtime={runtime} onOpen={openCommentThread} />}
      {host && <VotingBadges host={host} runtime={runtime} />}
      {host && writable && !commentsOpen && (layersOpen
        ? <LayersInspector host={host} onClose={() => setLayersOpen(false)} />
        : <SelectionInspector host={host} onOpenComments={openCommentThread} commentLabel={commentLabel} />)}
    </div>
  );
}

/** Native image state remains scoped to this mounted, authorized editor. */
function AccountImagesAndPreview({ host, runtime }: { host: EditorHost; runtime: CanvasRuntime }) {
  const [images, setImages] = useState<{ loading: number; missing: ResourceController[] }>({ loading: 0, missing: [] });
  const active = () => host.isConnected && getActiveAccessScope()?.generation === runtime.scope.generation && getActiveAccessScope()?.phase === 'active';
  useEffect(() => {
    const scan = () => {
      if (!active()) return;
      const controllers = runtime.store.getBlocksByFlavour('affine:image').flatMap(({ model }) => {
        const block = host.std.view.getBlock(model.id) as unknown as { resourceController?: ResourceController } | null;
        return block?.resourceController ? [block.resourceController] : [];
      });
      const missing = controllers.filter(controller => controller.resolvedState$.value.error);
      const loading = controllers.filter(controller => {
        const state = controller.resolvedState$.value;
        return state.loading || (!state.url && !state.error);
      }).length;
      setImages(previous => previous.loading === loading && previous.missing.length === missing.length && previous.missing.every((value, index) => value === missing[index]) ? previous : { loading, missing });
    };
    const timer = window.setInterval(scan, 150); scan();
    return () => clearInterval(timer);
  }, [host, runtime]);
  useEffect(() => {
    if (!runtime.scope.canWrite) return;
    const controller = new AbortController();
    const publish = async (version: number) => {
      try {
        await runtime.workspace.waitForSynced();
        if (!active() || controller.signal.aborted || !scheduler.current(version) || !getActiveAccessScope()?.canWrite) return;
        const { canvas } = await renderBoardPresentation({ scope: 'board', scale: 1, transparent: true });
        const preview = document.createElement('canvas');
        const scale = Math.min(1, 480 / canvas.width, 320 / canvas.height);
        preview.width = Math.max(1, Math.round(canvas.width * scale)); preview.height = Math.max(1, Math.round(canvas.height * scale));
        preview.getContext('2d')!.drawImage(canvas, 0, 0, preview.width, preview.height);
        const blob = await new Promise<Blob | null>(resolve => preview.toBlob(resolve, 'image/png'));
        if (!blob || blob.size > 512 * 1024 || !active() || controller.signal.aborted || !scheduler.current(version) || !getActiveAccessScope()?.canWrite) return;
        await fetch(`/api/boards/${encodeURIComponent(runtime.scope.boardId)}/thumbnail`, { method: 'PUT', cache: 'no-store', signal: controller.signal,
          headers: { 'X-Dali-Account': runtime.scope.accountId, 'X-Dali-Request': '1', 'X-Dali-Recovery-Epoch': runtime.descriptor.recoveryEpoch, 'Content-Type': 'image/png' }, body: blob });
      } catch { /* Preview failure does not alter document acknowledgement. */ }
    };
    const scheduler = createPreviewScheduler(publish);
    const changed = () => scheduler.changed();
    runtime.store.spaceDoc.on('update', changed);
    // Refresh stored previews on reopening, through the same synchronized,
    // cancellable debounce used for edits. Rendering an empty board is a no-op.
    scheduler.changed();
    return () => { scheduler.dispose(); controller.abort(); runtime.store.spaceDoc.off('update', changed); };
  }, [host, runtime]);
  return <div style={{ position: 'absolute', top: 16, left: 88, zIndex: 10, background: 'var(--board-surface)' }}>
    {images.loading > 0 && <p role="status">Loading images…</p>}
    {images.missing.length > 0 && <div role="alert"><p>{images.missing.length} image(s) unavailable.</p><button onClick={() => {
      if (active()) images.missing.forEach(controller => { if (active()) void controller.refreshUrlWith(); });
    }}>Retry images</button></div>}
  </div>;
}

/** Accessible left rail backed by native drawing tools and board actions. */
function BoardControls({ host, runtime, mockupsSlot, diagramsSlot, ganttSlot, onOpenLayers, onCapture, onOpenGallery }: { host: EditorHost; runtime: CanvasRuntime; ganttSlot(element: HTMLDivElement | null): void; mockupsSlot(element: HTMLDivElement | null): void; diagramsSlot(element: HTMLDivElement | null): void; onOpenLayers: () => void; onOpenGallery(): void; onCapture(selection:readonly string[]):void }) {
  const rail = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const node = rail.current!;
    const sync = () => {
      const last = node.querySelector<HTMLButtonElement>('button[aria-label="Layers"]');
      setMore(!!last && last.getBoundingClientRect().bottom > node.getBoundingClientRect().bottom);
    };
    const resize = new ResizeObserver(sync);
    resize.observe(node);
    node.addEventListener('scroll', sync);
    const dispose = installToolbarNavigation(node);
    return () => { dispose(); resize.disconnect(); node.removeEventListener('scroll', sync); };
  }, []);
  const inputRef = useRef<HTMLInputElement>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const archiveDialog = useRef<HTMLDialogElement>(null);
  const [archive, setArchive] = useState<File>();
  const [importBusy, setImportBusy] = useState(false);
  const [importUnknown, setImportUnknown] = useState(false);
  const [importedId, setImportedId] = useState<string>();
  const archiveCopy = useRef<LocalBoardCopy>(undefined);
  useEffect(() => { if (archive) archiveDialog.current?.showModal(); }, [archive]);
  const store = host.std.store;
  useEffect(() => {
    const command = (event: Event) => {
      const action = (event as CustomEvent<string>).detail;
      if (action === 'history-state') window.dispatchEvent(new CustomEvent('dali:history-state', { detail: { undo: store.history.canUndo && !store.readonly && !isPersonalHistoryBusy(host), redo: store.history.canRedo && !store.readonly && !isPersonalHistoryBusy(host) } }));
      if (action === 'import') importRef.current?.click();
      if (action === 'undo' && !store.readonly) store.undo();
      if (action === 'redo' && !store.readonly) store.redo();
      if (action === 'layers') onOpenLayers();
    };
    window.addEventListener('dali:board-command', command);
    return () => window.removeEventListener('dali:board-command', command);
  }, [host, onOpenLayers]);


  const [actionError, setActionError] = useState<string | null>(null);
  const [templateStatus, setTemplateStatus] = useState('');
  const [templatePending, setTemplatePending] = useState(false);
  const [templateChecking, setTemplateChecking] = useState(false);
  const openTemplates = (selection?: readonly string[]) => {
    if (runtime.workspace.live) {
      if (selection) onCapture(selection); else onOpenGallery();
      return;
    }
    if (templateChecking) return;
    setTemplateChecking(true); setActionError(null);
    void finishCanvasEditing(host).then(async () => {
      if (!host.isConnected || !accessScopeCurrent(runtime.scope, true) || !runtime.activateTemplateEntry) throw new Error('Template access changed. Reopen the intended board.');
      await runtime.activateTemplateEntry(selection ? { kind: 'capture', selection: [...selection] } : { kind: 'gallery' });
    }).catch((cause: Error) => { if (host.isConnected && accessScopeCurrent(runtime.scope)) setActionError(cause.message); })
      .finally(() => { if (host.isConnected) setTemplateChecking(false); });
  };
  useEffect(() => {
    let active = true;
    const refresh = () => { void hasPendingTemplateInsertion(runtime).then(value => { if (active) setTemplatePending(value); }).catch(() => { if (active) setActionError('Template recovery storage is unavailable.'); }); };
    refresh(); setTemplateChecking(false);
    setTemplateStatus(''); setActionError(null);
    const unsubscribe = subscribeTemplateInvalidation(refresh);
    window.addEventListener('online',refresh);
    return () => { active = false; unsubscribe(); window.removeEventListener('online',refresh); };
  }, [runtime]);
  const [imageError, setImageError] = useState<string | null>(null);
  const alive = useRef(true);
  const imageQueue = useRef(Promise.resolve());
  const imageAbort = useRef(new AbortController());
  useEffect(() => {
    alive.current=true; imageAbort.current=new AbortController();
    return () => { alive.current=false; imageAbort.current.abort(); };
  }, [host]);
  const importImages=useCallback((files:File[],source:ImageImportRequest['source'],target:[number,number])=>{
    const boardId=host.std.store.id;
    const signal=imageAbort.current.signal;
    imageQueue.current=imageQueue.current.then(async()=>{
      const result=await importLocalImages(host,{files,source,boardId,target,signal,isCurrent:()=>alive.current && !signal.aborted});
      if(alive.current) setImageError(result.errors.length ? result.errors.map(error=>error.message).join(' ') : null);
    }).catch(()=>{ if(alive.current) setImageError('The image could not be imported. Choose a PNG or JPEG and try again.'); });
  },[host]);
  useEffect(()=>installImageInputs(host,importImages),[host,importImages]);
  useEffect(() => installCanvasAffordances(host), [host]);
  useEffect(() => installArrangementShortcuts(host, cause => {
    setActionError(cause instanceof Error ? cause.message : 'The canvas action failed.');
  }), [host]);
  useEffect(() => installMindmapShortcuts(host, () => {
    setActionError('This change could not be applied. Your previous topic is still available. Try again.');
  }), [host]);

  const onFiles = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const files = [...(event.target.files ?? [])];
      // Clear first: picking the SAME file twice fires no change event
      // otherwise, so the second insert would silently do nothing.
      event.target.value = '';
      if (files.length === 0) return;
      const {x,y}=host.std.get(GfxControllerIdentifier).viewport.center;
      importImages(files,'picker',[x,y]);
    },
    [host,importImages]
  );


  const onImportFile = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      event.target.value = '';
      if (!file) return;
      const scope = getActiveAccessScope(); if (!scope || !accessScopeCurrent(scope, true)) return;
      setActionError(boardFileError(file) || null); setImportedId(undefined); setImportUnknown(false); setArchive(file);
      archiveCopy.current = new LocalBoardCopy(scope.accountId, { id: crypto.randomUUID(), title: importedTitle(file), updatedAt: Date.now() }, crypto.randomUUID(),
        () => captureBoardFile(file, store.schema), () => { if (!accessScopeCurrent(scope, true)) throw new Error('Board access changed. Reopen the board before importing.'); }, async () => {
          const response = await fetch('/api/boards/' + encodeURIComponent(scope.boardId), { cache: 'no-store', signal: AbortSignal.timeout(10000), headers: { 'X-Dali-Account': scope.accountId } });
          if (!response.ok) throw new Error('Board access changed. Reopen the board before importing.');
          const descriptor = await response.json();
          if (descriptor.summary?.accountId !== scope.accountId || descriptor.summary?.id !== scope.boardId || !['owner', 'editor'].includes(descriptor.summary?.role)) throw new Error('Board access changed. Reopen the board before importing.');
        });
    },
    [store]
  );

  const closeImport = () => {
    if (importBusy || importUnknown) return;
    archiveDialog.current?.close();
    setArchive(undefined); setActionError(null);
    document.querySelector<HTMLButtonElement>('.dali-menu-trigger')?.focus();
  };

  return (
    <>
    {archive && <dialog ref={archiveDialog} className="board-action-dialog" aria-label="Import board" onCancel={event => { event.preventDefault(); closeImport(); }}>
      <h2>Import board</h2><p>{archive.name}</p><p>{boardFileError(archive) ? boardFormats : isArchive(archive) ? 'Create a private copy in your account. Your open board stays available.' : 'Create a private board with one image. Text and shapes stay part of the image. Your open board stays available.'}</p>
      {actionError && <p role="alert">{actionError}</p>}
      {importBusy && <p role="status">Importing board…</p>}
      {importedId ? <a href={'/?board=' + encodeURIComponent(importedId)}>Open imported board</a> : <button disabled={importBusy || !!boardFileError(archive)} onClick={async () => {
        setImportBusy(true); setActionError(null);
        try { const result = await archiveCopy.current!.run(); if (alive.current) { setImportedId(result.summary.id); setImportUnknown(false); } }
        catch (cause) { if (alive.current) { setImportUnknown(cause instanceof LocalCopyOutcomeUnknown); setActionError(cause instanceof Error ? cause.message : 'The archive could not be imported. Try again.'); } }
        finally { if (alive.current) setImportBusy(false); }
      }}>{importUnknown ? 'Check import again' : 'Import private copy'}</button>}
      <button disabled={importBusy || importUnknown} onClick={closeImport}>Close import</button>
    </dialog>}
    {templateStatus && <div className="canvas-feedback" role="status">{templateStatus}</div>}
    {(imageError || (actionError && !archive)) && <div className="canvas-feedback" role="alert" data-testid={imageError ? 'image-import-error' : undefined}>
      <p>{imageError || actionError}</p>
      <div>{imageError && <button type="button" onClick={() => inputRef.current?.click()}>Choose another image</button>}
      <button type="button" aria-label="Dismiss error" onClick={() => { setImageError(null); setActionError(null); }}>Dismiss</button></div>
    </div>}
    <div
      ref={rail} aria-orientation="vertical" data-testid="board-action-menu"
      role="toolbar"
      aria-label="Drawing and board tools"
      className="board-action-panel"
      style={{
        position: 'absolute',
        left: '1rem',
        top: '16px',
        zIndex: 10,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '4px',
        padding: '8px',
        maxHeight: 'calc(100% - 88px)',
        boxSizing: 'border-box',
        overflowY: 'auto',
        borderRadius: 'var(--board-radius)',
        border: '0',
        background: 'var(--board-surface)',
        boxShadow: 'var(--board-shadow)',
      }}
    >
      <EdgelessToolbarDragHandle host={host} />
      <ControlButton label="Insert image" onClick={() => inputRef.current?.click()}>
        <rect x="3" y="4" width="18" height="16" rx="2.5" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="8.75" cy="9.5" r="1.6" fill="currentColor" />
        <path
          d="M4 17.5 9.5 12l4 4 3-2.5 3.5 4"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </ControlButton>

      <StickyNoteTool host={host} />

      <div className="mockups-toolbar-slot" ref={mockupsSlot} />
      <div className="mockups-toolbar-slot" ref={diagramsSlot} />
      <div className="mockups-toolbar-slot" ref={ganttSlot} />
      <TemplateTool>
      <ControlButton label="Save as template" disabled={templateChecking || store.readonly || !accessScopeCurrent(runtime.scope,true)} onClick={() => {
        openTemplates(host.std.get(GfxControllerIdentifier).selection.selectedElements.map(model => model.id));
      }}><path d="M5 3h12l3 3v15H4V3h1Zm3 0v6h8V3M8 21v-8h8v8" stroke="currentColor" strokeWidth="1.6" /></ControlButton>

      <ControlButton label={templatePending ? 'Check template insertion' : 'Browse templates'} disabled={templateChecking || (!templatePending && store.readonly)} onClick={() => {
        if (templatePending) {
          setTemplateChecking(true);
          void checkPendingTemplateInsertion(runtime).then(async result => {
            if (!host.isConnected || !accessScopeCurrent(runtime.scope)) return;
            if (await hasPendingTemplateInsertion(runtime)) throw new Error('This insertion is still unconfirmed. Check its status again.');
            if (!host.isConnected || !accessScopeCurrent(runtime.scope)) return;
            setTemplatePending(false); setActionError(null);
            setTemplateStatus((result as {acknowledged?:boolean} | undefined)?.acknowledged ? 'Template insertion confirmed.' : 'Template insertion was not applied.');
          }).catch((cause: Error) => {
            if (host.isConnected && accessScopeCurrent(runtime.scope)) setActionError(cause.message);
          }).finally(() => { if (host.isConnected && accessScopeCurrent(runtime.scope)) setTemplateChecking(false); });
          return;
        }
        openTemplates();
      }}>
        <path d="M3 3h8v8H3zM14 3h7v8h-7zM3 14h8v7H3zM14 14h7v7h-7z" stroke="currentColor" strokeWidth="1.6" />
      </ControlButton>
      </TemplateTool>

      <ControlButton label="Add mind map" disabled={store.readonly || !host.isConnected} onClick={() => {
        void withCanvasReservation(host, [], true, () => insertMindmap(host))
          .then(() => setActionError(null)).catch((cause: Error) => setActionError(cause.message));
      }}>
        <path d="M3 9h6v6H3zM16 3h5v5h-5zM16 16h5v5h-5zM9 12h4V5.5h3M13 12v6.5h3" stroke="currentColor" strokeWidth="1.6" />
      </ControlButton>

      <ControlButton label="Layers" onClick={onOpenLayers}>
        <path d="m12 4 8 4-8 4-8-4 8-4Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="m4 12 8 4 8-4M4 16l8 4 8-4" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      </ControlButton>

      {more && <button type="button" tabIndex={-1} className="rail-more" aria-label="More tools" onClick={() => {
        const panel = rail.current!;
        panel.scrollTop = panel.scrollHeight;
        panel.querySelector<HTMLButtonElement>('.mockups-toolbar-slot button:enabled')?.focus({preventScroll:true});
      }}>More ↓</button>}
    </div>
    <ShapeShadowDialog host={host} />
    <ViewportControls host={host} />
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={onFiles}
        style={{ display: 'none' }}
      />
      <input
        ref={importRef}
        type="file"
        accept={boardAccept}
        onChange={onImportFile}
        style={{ display: 'none' }}
      />
    </>
  );
}

function ControlButton({
  label,
  title = label,
  pressed,
  onClick,
  disabled = false,
  children,
}: {
  label: string;
  title?: string;
  pressed?: boolean;
  onClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={title}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className="board-control"
      style={{
        display: 'grid',
        placeContent: 'center',
        width: '40px',
        height: '40px',
        flexShrink: 0,
        borderRadius: '8px',
        border: 'none',
        background: pressed ? 'var(--dali-accent-soft)' : 'transparent',
        color: disabled ? 'var(--board-ink-disabled)' : pressed ? 'var(--dali-accent)' : 'var(--board-ink)',
        cursor: disabled ? 'default' : 'pointer',
        transition: 'background 120ms ease',
      }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        {children}
      </svg>
    </button>
  );
}

function StartupFailure({ error, onRetry }: { error: Error; onRetry: () => void }) {
  // Deliberately does NOT touch `indexedDB` to decide this. In a locked-down
  // context merely reading that global throws, which would crash the very
  // component whose job is to explain that failure -- leaving a blank page.
  const storageUnavailable = /indexeddb|storage|quota|database|disabled/i.test(error.message);

  return (
    <div
      role="alert"
      style={{
        position: 'absolute',
        inset: 0,
        display: 'grid',
        placeContent: 'center',
        justifyItems: 'center',
        gap: '0.75rem',
        padding: '2rem',
        textAlign: 'center',
        font: 'var(--affine-font-base)/var(--affine-line-height) var(--affine-font-family)',
        color: 'var(--affine-text-primary-color)',
        background: 'var(--affine-background-primary-color)',
      }}
    >
      <h1 style={{ fontSize: '1.15rem', margin: 0 }}>The canvas could not start</h1>
      <p style={{ margin: 0, maxWidth: '38ch', color: 'var(--affine-text-secondary-color)' }}>
        {storageUnavailable
          ? 'This app stores your boards in your browser. Local storage is unavailable — private browsing or blocked site data will do that.'
          : 'Your saved board could not be opened. It has not been deleted.'}
      </p>
      <pre
        style={{
          margin: 0,
          maxWidth: '48ch',
          overflowX: 'auto',
          font: '12px/1.5 ui-monospace, monospace',
          color: 'var(--affine-text-secondary-color)',
          whiteSpace: 'pre-wrap',
        }}
      >
        {error.message}
      </pre>
      <button
        type="button"
        onClick={onRetry}
        style={{
          font: 'inherit',
          padding: '0.45rem 1.1rem',
          borderRadius: '8px',
          border: '1px solid var(--board-line)',
          background: 'var(--board-surface)',
          cursor: 'pointer',
        }}
      >
        Try again
      </button>
    </div>
  );
}
