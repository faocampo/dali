import { FrameStoreExtension } from '@blocksuite/affine/blocks/frame/store';
import { FrameViewExtension } from '@blocksuite/affine/blocks/frame/view';
import { EdgelessClipboardFrameConfig } from '@blocksuite/affine/blocks/frame';
import { EdgelessClipboardConfigIdentifier, type ClipboardConfigCreationContext } from '@blocksuite/affine/blocks/surface';
import { FrameBlockModel, FrameBlockSchema } from '@blocksuite/affine/model';
import { BlockSchemaExtension, fromJSON, type BlockSnapshot } from '@blocksuite/affine/store';
import type { StoreExtensionContext, ViewExtensionContext } from '@blocksuite/affine/ext-loader';
import { GfxControllerIdentifier, GfxViewportElement, type GfxBlockElementModel } from '@blocksuite/affine/std/gfx';
import { StdIdentifier } from '@blocksuite/affine/std';

export function isMockupScreen(model: unknown): model is FrameBlockModel {
  return model instanceof FrameBlockModel &&
    (model.props as typeof model.props & { daliMockupScreen?: unknown }).daliMockupScreen === 1;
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
    } });
  }
}
