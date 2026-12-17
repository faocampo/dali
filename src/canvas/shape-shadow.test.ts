import { describe, expect, it } from 'vitest';
import { defaultShadow, shadowSettings, toShadow, usableShadow } from './shape-shadow';

describe('native shape shadow', () => {
  it('starts to the lower right and uses clockwise angles', () => {
    expect(shadowSettings(null)).toEqual(defaultShadow);
    for (const [angle, x, y] of [[0,8,0],[90,0,8],[180,-8,0],[270,0,-8]] as const) {
      const native = toShadow({...defaultShadow,angle});
      expect(native.offsetX).toBeCloseTo(x);
      expect(native.offsetY).toBeCloseTo(y);
    }
  });
  it('round trips angles, blur, colors and percentage transparency', () => {
    for (let angle=0; angle<360; angle++) {
      const value = {...defaultShadow, angle, blur:angle%65, transparency:angle%101};
      expect(shadowSettings(toShadow(value))).toEqual(value);
    }
    expect(toShadow({...defaultShadow,transparency:100}).color).toBe('#291e3b00');
    expect(toShadow({...defaultShadow,transparency:0}).color).toBe('#291e3bff');
  });
  it('limits imported rendering costs and reads legacy color objects', () => {
    const native = toShadow(defaultShadow);
    expect(usableShadow(native)).toBe(true);
    expect(usableShadow({...native,blur:Infinity})).toBe(false);
    expect(usableShadow({...native,offsetX:NaN})).toBe(false);
    expect(shadowSettings({...native,color:{normal:'#12ab34'}}).color).toBe('#12ab34');
  });
});
