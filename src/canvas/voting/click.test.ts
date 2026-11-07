import { expect, it } from 'vitest';
import { votingClick } from './click';

it('accepts only a primary stationary click outside native editing', () => {
  expect(votingClick({ x: 10, y: 20, pointerId: 1 }, { clientX: 12, clientY: 22, pointerId: 1, button: 0 }, false)).toBe(true);
  expect(votingClick({ x: 10, y: 20, pointerId: 1 }, { clientX: 30, clientY: 22, pointerId: 1, button: 0 }, false)).toBe(false);
  expect(votingClick({ x: 10, y: 20, pointerId: 1 }, { clientX: 10, clientY: 20, pointerId: 2, button: 0 }, false)).toBe(false);
  expect(votingClick({ x: 10, y: 20, pointerId: 1 }, { clientX: 10, clientY: 20, pointerId: 1, button: 0 }, true)).toBe(false);
  expect(votingClick(undefined, { clientX: 10, clientY: 20, pointerId: 1, button: 0 }, false)).toBe(false);
});
