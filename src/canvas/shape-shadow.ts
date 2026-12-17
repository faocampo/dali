import type { ShapeElementModel } from '@blocksuite/affine/model';

export type ShapeShadow = NonNullable<ShapeElementModel['shadow']>;
export const defaultShadow = { angle: 45, distance: 8, color: '#291e3b', blur: 12, transparency: 65 };
export type ShadowSettings = typeof defaultShadow;

export function toShadow({angle, distance, color, blur, transparency}: ShadowSettings) {
  const radians = angle * Math.PI / 180;
  const offset = (unit: number) => Math.round(unit * distance * 1000) / 1000;
  const alpha = Math.round((100 - transparency) * 255 / 100).toString(16).padStart(2, '0');
  return { offsetX: offset(Math.cos(radians)), offsetY: offset(Math.sin(radians)), blur, color: color + alpha };
}

export function shadowSettings(shadow: ShapeShadow | null): ShadowSettings {
  if (!shadow) return defaultShadow;
  const { offsetX, offsetY, color, blur } = shadow;
  const hex = typeof color === 'string' ? color : 'normal' in color ? color.normal : color.light;
  return {
    angle: (Math.round(Math.atan2(offsetY, offsetX) * 180 / Math.PI) + 360) % 360,
    distance: Math.round(Math.hypot(offsetX, offsetY)),
    blur,
    color: /^#[a-f0-9]{6}([a-f0-9]{2})?$/i.test(hex) ? hex.slice(0, 7) : defaultShadow.color,
    transparency: /^#[a-f0-9]{8}$/i.test(hex) ? Math.round(100 - parseInt(hex.slice(7), 16) * 100 / 255) : 0,
  };
}

// Bound costs even when the source is an independently authored archive.
export function usableShadow(value: ShapeShadow | null | undefined): value is ShapeShadow {
  return !!value && Number.isFinite(value.blur) && value.blur >= 0 && value.blur <= 128 &&
    Math.abs(value.offsetX) <= 256 && Math.abs(value.offsetY) <= 256 && !!value.color;
}
