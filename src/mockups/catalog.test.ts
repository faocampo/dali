import { describe, expect, it } from 'vitest';
import { builtinEnvelope, templateContentDigest } from '../templates/catalog';

const screens = [
  ['mockup-blank-desktop', 'Blank Desktop', 1280, 800],
  ['mockup-blank-tablet', 'Blank Tablet', 768, 1024],
  ['mockup-blank-phone', 'Blank Phone', 390, 844],
  ['mockup-dashboard', 'Dashboard', 1280, 800],
  ['mockup-sign-in', 'Sign-in', 1280, 800],
  ['mockup-product-list', 'Product list', 1280, 800],
] as const;

describe('canonical mockup screens', () => {
  for (const [id, name, width, height] of screens) it(`${name} resolves to a complete independently editable native graph`, async () => {
    const envelope = builtinEnvelope(id);
    expect(envelope, 'canonical admission resolves the named screen').toBeDefined();
    expect(envelope!.assets).toEqual([]);
    const objects = envelope!.objects;
    const ids = objects.map(object => object.id);
    expect(new Set(ids).size).toBe(ids.length);
    const frame = objects.find(object => object.kind === 'affine:frame')!;
    expect(frame.props.daliMockupScreen).toBe(1);
    expect(frame.props.title).toEqual([{ insert: name }]);
    expect(JSON.parse(String(frame.props.xywh))).toEqual([0, 0, width, height]);
    expect(Object.keys(frame.props.childElementIds as object).sort()).toEqual(ids.filter(id => id !== frame.id).sort());
    for (const object of objects) {
      expect(['shape', 'affine:frame']).toContain(object.kind);
      const bounds = JSON.parse(String(object.props.xywh)) as number[];
      expect(bounds).toHaveLength(4);
      expect(bounds.every(Number.isFinite)).toBe(true);
      expect(bounds[2]).toBeGreaterThan(0); expect(bounds[3]).toBeGreaterThan(0);
      for (const value of [object.props.text, object.props.title].filter(Boolean)) {
        expect(Array.isArray(value)).toBe(true);
        expect((value as { insert: string }[]).every(delta => typeof delta.insert === 'string')).toBe(true);
      }
    }
    const digest = await templateContentDigest(envelope!);
    objects[0]!.props.xywh = '[1,2,3,4]';
    expect(await templateContentDigest(builtinEnvelope(id)!)).toBe(digest);
  });
  it('preserves the Dashboard revision-one canonical source while extracting it', async () => {
    expect(await templateContentDigest(builtinEnvelope('mockup-dashboard')!)).toMatch(/^[a-f0-9]{64}$/);
    expect(builtinEnvelope('unknown-mockup')).toBeUndefined();
    expect(builtinEnvelope('roadmap')!.objects.some(object => object.kind === 'connector')).toBe(true);
  });
});
