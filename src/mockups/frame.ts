import { FrameStoreExtension } from '@blocksuite/affine/blocks/frame/store';
import { FrameViewExtension } from '@blocksuite/affine/blocks/frame/view';
import { EdgelessClipboardFrameConfig } from '@blocksuite/affine/blocks/frame';
import { EdgelessClipboardConfigIdentifier, type ClipboardConfigCreationContext } from '@blocksuite/affine/blocks/surface';
import { FrameBlockModel, FrameBlockSchema, GroupElementModel } from '@blocksuite/affine/model';
import { BlockSchemaExtension, fromJSON, type BlockSnapshot } from '@blocksuite/affine/store';
import type { StoreExtensionContext, ViewExtensionContext } from '@blocksuite/affine/ext-loader';
import { GfxControllerIdentifier, GfxViewportElement, InteractivityExtension, type GfxBlockElementModel, type GfxModel, type GfxViewInteractionConfig } from '@blocksuite/affine/std/gfx';
import { createIdentifier } from '@blocksuite/global/di';
import { StdIdentifier } from '@blocksuite/affine/std';
import { canvasReservationCovers } from '../canvas/account/reservations';
import { captureScreenGeometry, resizeScreenGeometry, validScreenBound, type ScreenBound, type ScreenGeometry } from './geometry';

// Pinned 0.22.4 registers this named service but omits it from the public barrel.
const frameInteractionId = createIdentifier<GfxViewInteractionConfig>('GfxViewInteraction')('affine:frame');
const serializeBound = (bound: ScreenBound): GfxModel['xywh'] => `[${bound[0]},${bound[1]},${bound[2]},${bound[3]}]`;

export function isMockupScreen(model: unknown): model is FrameBlockModel {
  return model instanceof FrameBlockModel &&
    (model.props as typeof model.props & { daliMockupScreen?: unknown }).daliMockupScreen === 1;
}

function screenInteraction(native: GfxViewInteractionConfig): GfxViewInteractionConfig {
  return { ...native, handleResize(context) {
    const { model, gfx, std } = context;
    if (!isMockupScreen(model)) return native.handleResize?.(context) ?? {};
    let snapshot: ScreenGeometry | null = null;
    const models = new Map<string, GfxModel>();
    const bound = (target: GfxModel): ScreenBound => [target.x, target.y, target.w, target.h];
    const current = () => !std.store.readonly && gfx.getElementById(model.id) === model &&
      [...models].every(([id, target]) => gfx.getElementById(id) === target && !target.isLocked()) &&
      canvasReservationCovers(std.host, [...models.keys()]);
    return {
      onResizeStart() {
        models.set(model.id, model);
        snapshot = captureScreenGeometry(bound(model), model.childIds, id => {
          const child = gfx.getElementById(id);
          if (!child || !('elementBound' in child)) return;
          models.set(id, child);
          return { id, bound: bound(child), derived: child instanceof GroupElementModel,
            children: 'childIds' in child ? child.childIds as string[] : undefined };
        });
        if (!snapshot || !current()) { snapshot = null; return; }
        model.stash('xywh');
        for (const node of snapshot.descendants) if (!node.derived) models.get(node.id)!.stash('xywh');
      },
      onResizeMove({ newBound }) {
        if (!snapshot || !current()) return;
        const changes = resizeScreenGeometry(snapshot, [newBound.x, newBound.y, newBound.w, newBound.h]);
        if (!changes) return;
        model.xywh = newBound.serialize();
        for (const change of changes) models.get(change.id)!.xywh = serializeBound(change.bound);
      },
      onResizeEnd() {
        if (!snapshot) return;
        if (!current()) {
          model.xywh = serializeBound(snapshot.origin);
          for (const node of snapshot.descendants) if (!node.derived) models.get(node.id)!.xywh = serializeBound(node.bound);
        }
        // Native resize ends inside one store transaction. Temporary geometry
        // becomes a complete reserved document/history change only here.
        model.pop('xywh');
        for (const node of snapshot.descendants) if (!node.derived) models.get(node.id)!.pop('xywh');
        snapshot = null;
      },
    };
  } };
}

/** Native movement expands frames before checking descendant locks. Keep a
 * marked screen's reserved closure together, including on an abandoned drag. */
class MockupScreenDragExtension extends InteractivityExtension {
  static override key = 'dali-mockup-screen-drag';
  private readonly cancellations = new Set<() => void>();
  private readonly cancelKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape') this.cancellations.forEach(cancel => cancel());
  };
  private readonly cancelPointer = (event: PointerEvent) => {
    if (!this.cancellations.size) return;
    this.cancellations.forEach(cancel => cancel());
    // The pinned native move controller listens for pointerup only. Finish its
    // temporary geometry while the existing reservation/history scope is held.
    this.std.host.dispatchEvent(new PointerEvent('pointerup', {
      bubbles: true, composed: true, pointerId: event.pointerId, pointerType: event.pointerType,
      isPrimary: event.isPrimary, clientX: event.clientX, clientY: event.clientY,
    }));
  };

  override mounted() {
    this.std.host.ownerDocument.addEventListener('keydown', this.cancelKey, true);
    this.std.host.addEventListener('pointercancel', this.cancelPointer, true);
    this.action.onDragInitialize(context => {
      if (!context.elements.some(isMockupScreen)) return {};
      const models = context.elements;
      const originals = models.filter(model => !(model instanceof GroupElementModel))
        .map(model => ({ model, xywh: model.xywh }));
      const current = () => !this.std.store.readonly && models.every(model =>
        this.gfx.getElementById(model.id) === model && !model.isLocked() &&
        validScreenBound([model.x, model.y, model.w, model.h])) &&
        canvasReservationCovers(this.std.host, models.map(model => model.id));
      if (!current()) { context.preventDefault(); return {}; }
      let cancelled = false;
      const cancel = () => {
        cancelled = true;
        originals.forEach(({ model, xywh }) => { model.xywh = xywh; });
      };
      return {
        onDragStart: () => { this.cancellations.add(cancel); },
        onDragMove: move => {
          if (!current() || !Number.isFinite(move.dx) || !Number.isFinite(move.dy)) cancel();
          if (cancelled) { move.dx = 0; move.dy = 0; }
        },
        onDragEnd: end => {
          if (cancelled || !current()) { cancel(); end.dx = 0; end.dy = 0; }
        },
        clear: () => { this.cancellations.delete(cancel); },
      };
    });
  }

  override unmounted() {
    this.std.host.ownerDocument.removeEventListener('keydown', this.cancelKey, true);
    this.std.host.removeEventListener('pointercancel', this.cancelPointer, true);
    this.cancellations.clear();
    super.unmounted();
  }
}

/** Keep the native flavour, model and defaults; ordinary frames serialize no marker. */
export class MockupFrameStoreExtension extends FrameStoreExtension {
  override setup(context: StoreExtensionContext) {
    context.register(BlockSchemaExtension({ ...FrameBlockSchema, model: {
      ...FrameBlockSchema.model,
      props: internal => ({ ...FrameBlockSchema.model.props(internal), daliMockupScreen: undefined as 1 | undefined }),
    } }));
  }
}

class MockupClipboardFrameConfig extends EdgelessClipboardFrameConfig {
  override createBlock(frame: BlockSnapshot, context: ClipboardConfigCreationContext): string | null {
    if (frame.props.daliMockupScreen !== 1) return super.createBlock(frame, context);
    if (!this.surface) return null;
    const { xywh, title, background, childElementIds } = frame.props;
    const children: Record<string, boolean> = {};
    if (typeof childElementIds === 'object' && childElementIds !== null) {
      for (const oldId of Object.keys(childElementIds)) {
        const newId = context.oldToNewIdMap.get(oldId);
        if (newId) children[newId] = true;
      }
    }
    // Match the pinned native recreation fields and add the marker in the same
    // creation write: a model is not available until its transaction completes.
    return this.crud.addBlock('affine:frame', {
      xywh, title: fromJSON(title), background, childElementIds: children,
      presentationIndex: context.newPresentationIndexes.get(frame.id), daliMockupScreen: 1,
    }, this.surface.model.id);
  }
}

let installed = false;
/** The pinned viewport retains model instances after Undo/Redo. Resolve marked
 * screens by current identity before its stale-instance pass hides their view. */
function installScreenViewportIdentity() {
  if (installed) return;
  installed = true;
  GfxViewportElement.addInitializer(element => {
    const viewport = element as GfxViewportElement;
    const lifecycle = viewport as unknown as {
      _lastVisibleModels?: Set<GfxBlockElementModel>;
      _hideOutsideAndNoSelectedBlock(): void;
    };
    let wrapped = false;
    viewport.addController({ hostConnected() {
      if (wrapped) return;
      wrapped = true;
      const refresh = lifecycle._hideOutsideAndNoSelectedBlock.bind(viewport);
      lifecycle._hideOutsideAndNoSelectedBlock = () => {
        const gfx = viewport.host?.std.get(GfxControllerIdentifier);
        if (gfx && lifecycle._lastVisibleModels) {
          lifecycle._lastVisibleModels = new Set([...lifecycle._lastVisibleModels].map(previous => {
            if (!isMockupScreen(previous)) return previous;
            const current = gfx.getElementById(previous.id);
            return isMockupScreen(current) ? current : previous;
          }));
        }
        refresh();
      };
    } });
  });
}

export class MockupFrameViewExtension extends FrameViewExtension {
  override effect() {
    super.effect();
    installScreenViewportIdentity();
  }

  override setup(context: ViewExtensionContext) {
    super.setup(context);
    if (this.isEdgeless(context.scope)) context.register({ setup(di) {
      di.override(EdgelessClipboardConfigIdentifier('affine:frame'), provider => new MockupClipboardFrameConfig(provider.get(StdIdentifier)));
      const native = di.provider().get(frameInteractionId);
      di.override(frameInteractionId, () => screenInteraction(native));
    } });
    if (this.isEdgeless(context.scope)) context.register(MockupScreenDragExtension);
  }
}
