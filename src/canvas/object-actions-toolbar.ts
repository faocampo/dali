import { canvasLayerLockTarget, setCanvasLayerLocked } from './arrangement';
import { mindmapOwner } from './selection-summary';
import { BlockFlavourIdentifier, type EditorHost } from '@blocksuite/affine/std';
import { ActionPlacement, ToolbarModuleExtension } from '@blocksuite/affine/shared/services';
import { html } from 'lit';
import { ViewExtensionProvider, type ViewExtensionContext } from '@blocksuite/affine/ext-loader';

type CommentEntry = { label(id: string): string; open(id: string): void };
const commentEntries = new WeakMap<EditorHost, CommentEntry>();
export function installCommentEntry(host: EditorHost, entry: CommentEntry) { commentEntries.set(host, entry); return () => { if (commentEntries.get(host) === entry) commentEntries.delete(host); }; }
const commentToolbarModule = ToolbarModuleExtension({
  id: BlockFlavourIdentifier('custom:affine:*'),
  config: { actions: [{ id: 'dali.comment', placement: ActionPlacement.End, generate: context => {
    const selected = context.gfx.selection.selectedElements; const entry = commentEntries.get(context.host);
    if (!entry || selected.length !== 1) return null;
    const entityId = selected[0]!.id;
    return { label: entry.label(entityId), tooltip: entry.label(entityId), showLabel: true,
      icon: html`<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M4 4h16v12H9l-5 4V4Z" stroke="currentColor" stroke-width="1.6" /></svg>`,
      run: current => { const now = current.gfx.selection.selectedElements; if (now.length === 1 && now[0]!.id === entityId) entry.open(entityId); } };
  } }] },
});

/** Keep topic properties directly in More without duplicating native object actions. */
const topicPropertiesToolbarModule = ToolbarModuleExtension({
  id: BlockFlavourIdentifier('custom:affine:surface:*'),
  config: { actions: [{
    id: 'dali.topic-properties',
    label: 'Topic properties',
    icon: html`<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M4 7h16M4 17h16M8 4v6M16 14v6" stroke="currentColor" stroke-width="1.6" /></svg>`,
    placement: ActionPlacement.More,
    when: context => {
      const selected = context.gfx.selection.selectedElements;
      return selected.length === 1 && !!mindmapOwner(selected[0]!) && mindmapOwner(selected[0]!)!.id !== selected[0]!.id;
    },
    run: context => context.host.dispatchEvent(new Event('dali:mindmap-properties')),
  }] },
});

const mindmapUnlockToolbarModule = ToolbarModuleExtension({
  id: BlockFlavourIdentifier('custom:affine:surface:locked'),
  config: {
    when: context => {
      const models = context.gfx.selection.selectedElements;
      return models.length === 1 && !!mindmapOwner(models[0]!);
    },
    actions: [{
      id: 'b.unlock',
      run: context => {
        const model = context.gfx.selection.selectedElements[0];
        if (!model || !context.host.isConnected || context.store.readonly || !mindmapOwner(model)) return;
        const target = canvasLayerLockTarget(context.host, model.id);
        void setCanvasLayerLocked(context.host, target.id, false).catch(() => {});
      },
    }],
  },
});

export class ObjectActionsToolbarExtension extends ViewExtensionProvider {
  override name = 'dali-object-actions-toolbar';
  override setup(context: ViewExtensionContext) {
    super.setup(context);
    if (this.isEdgeless(context.scope)) context.register([topicPropertiesToolbarModule, mindmapUnlockToolbarModule, commentToolbarModule]);
  }
}
