import { describe, expect, it } from 'vitest';
import { builtinEnvelope, templateContentDigest } from '../templates/catalog';
import { MOCKUP_CATALOG, mockupEnvelope, searchMockups } from './catalog';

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
    expect(await templateContentDigest(builtinEnvelope('mockup-dashboard')!)).toBe('413d1faa646e82ee2d35fcfa910d8e74073cd9048e6e4853f7cd230e5645dfa2');
    expect(builtinEnvelope('unknown-mockup')).toBeUndefined();
    expect(builtinEnvelope('roadmap')!.objects.some(object => object.kind === 'connector')).toBe(true);
  });
});

it('shares immutable revisioned metadata, native previews and authoritative admission for every catalog entry', async () => {
  expect(MOCKUP_CATALOG).toHaveLength(13);
  expect(new Set(MOCKUP_CATALOG.map(entry => entry.id)).size).toBe(13);
  expect(Object.isFrozen(MOCKUP_CATALOG)).toBe(true);
  for (const entry of MOCKUP_CATALOG) {
    expect(Object.isFrozen(entry)).toBe(true); expect(Object.isFrozen(entry.keywords)).toBe(true);
    expect(entry.revision).toBe(1);
    expect(await templateContentDigest(mockupEnvelope(entry.id)!)).toBe(await templateContentDigest(builtinEnvelope(entry.id)!));
  }
  expect(searchMockups('screens', 'nothing matches')).toEqual([]);
  expect(searchMockups('screens', 'LOGIN').map(entry => entry.name)).toEqual(['Sign-in']);
  expect(searchMockups('screens', 'blank')).toHaveLength(3);
  expect(searchMockups('components', 'form')).toHaveLength(1);
  expect(searchMockups('components', '')).toHaveLength(7);
});

describe('canonical mockup components', () => {
  for (const name of ['Screen shell', 'Navigation', 'Panel', 'Button', 'Text input', 'Label', 'Image placeholder']) it(`${name} resolves to editable native component roots with unambiguous parents`, async () => {
    const envelope = builtinEnvelope(`mockup-${name.toLowerCase().replaceAll(' ', '-')}`);
    expect(envelope, 'canonical admission resolves the named component').toBeDefined();
    expect(envelope!.assets).toEqual([]);
    const objects = envelope!.objects, parents = new Map<string, string>();
    expect(new Set(objects.map(object => object.id)).size).toBe(objects.length);
    for (const object of objects) {
      expect(['shape', 'group']).toContain(object.kind);
      const [x, y, width, height] = JSON.parse(String(object.props.xywh)) as number[];
      expect([x, y, width, height].every(Number.isFinite)).toBe(true);
      expect(width).toBeGreaterThan(0); expect(height).toBeGreaterThan(0);
      for (const id of Object.keys((object.props.children ?? {}) as object)) {
        expect(objects.some(child => child.id === id)).toBe(true);
        expect(parents.has(id)).toBe(false); parents.set(id, object.id);
      }
    }
    expect(objects.filter(object => !parents.has(object.id))).toHaveLength(1);
    expect(objects.some(object => Array.isArray(object.props.text) && object.props.text.length > 0)).toBe(true);
    const digest = await templateContentDigest(envelope!);
    objects[0]!.props.xywh = '[0,0,1,1]';
    expect(await templateContentDigest(builtinEnvelope(`mockup-${name.toLowerCase().replaceAll(' ', '-')}`)!)).toBe(digest);
  });
});
