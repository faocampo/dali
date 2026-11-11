export type TemplateObject = {
  id: string;
  kind: 'shape' | 'text' | 'brush' | 'group' | 'mindmap' | 'connector' | 'affine:note' | 'affine:paragraph' | 'affine:frame' | 'affine:image' | 'djai:image-visual-edit';
  parentId?: string;
  props: Record<string, unknown>;
};

/** Versioned native properties; text is represented as native rich-text deltas. */
export type TemplateEnvelope = {
  version: 1;
  serializer: 'blocksuite-0.22.4';
  objects: TemplateObject[];
  assets: { key: string; bytes: Uint8Array; mime: 'image/png' | 'image/jpeg' }[];
};
