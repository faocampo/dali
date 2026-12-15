import { ShapeElementModel, ConnectorElementModel } from '@blocksuite/affine/model';

/** The native surface constructs primitives by assigning properties to the model.
 * Keep optional object fields in the primitive's own shared map, where
 * serialization, collaboration and personal Undo already observe changes. */
for (const model of [ShapeElementModel, ConnectorElementModel]) {
  for (const field of ['daliDiagramRole', 'daliDiagramOwner', ...(model === ShapeElementModel ? ['daliGantt'] : [])]) {
    if (Object.hasOwn(model.prototype, field)) continue;
    Object.defineProperty(model.prototype, field, {
      configurable: true,
      get(this: ShapeElementModel | ConnectorElementModel) { return this.yMap.get(field); },
      set(this: ShapeElementModel | ConnectorElementModel, value: unknown) {
        if (value === undefined) this.yMap.delete(field);
        else this.yMap.set(field, value);
      },
    });
  }
}
