import { describe, expect, it } from 'vitest';
import { bottlesText, placesText } from '../src/lib/crew';

describe('crew counters', () => {
  it('calls the first places founding places and then shows the real count', () => {
    expect(placesText(0, 100)).toBe('All 100 founding places are open');
    expect(placesText(9, 100)).toBe('91 of 100 founding places left');
    expect(placesText(62, 100)).toBe('62 of 100 crew places taken');
    expect(placesText(100, 100)).toBe('The crew is full. Join the waiting list');
  });
  it('shows bottles left, never below zero', () => {
    expect(bottlesText(40, 300)).toBe('260 of 300 bottles left this round');
    expect(bottlesText(400, 300)).toBe('0 of 300 bottles left this round');
  });
});
