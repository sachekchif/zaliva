import { describe, expect, it } from 'vitest';
import { isOutside } from '../src/lib/dialog';
import { normaliseNumber } from '../src/lib/order';

const box = { left: 100, right: 500, top: 0, bottom: 800 };

describe('review fixes', () => {
  it('only a tap outside the basket panel counts as dismissing it', () => {
    expect(isOutside(box, 50, 400)).toBe(true);
    expect(isOutside(box, 300, 700)).toBe(false);
    expect(isOutside(box, 110, 790)).toBe(false);
  });
  it('a number typed without its leading 0 still reaches Nigeria', () => {
    expect(normaliseNumber('801 234 5678')).toBe('2348012345678');
    expect(normaliseNumber('9013713333')).toBe('2349013713333');
  });
});
