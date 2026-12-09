import { describe, expect, it } from 'vitest';
import { nextSunday, sundayLabel } from '../src/lib/sunday';

describe('sunday delivery', () => {
  it('finds the next Sunday, and today when today is Sunday', () => {
    expect(nextSunday(new Date(2026, 11, 9)).getDate()).toBe(13);   // Wednesday 9 Dec 2026
    expect(nextSunday(new Date(2026, 11, 13)).getDate()).toBe(13);  // Sunday itself
    expect(nextSunday(new Date(2026, 11, 14)).getDate()).toBe(20);  // Monday
    expect(nextSunday(new Date(2026, 11, 9)).getDay()).toBe(0);
  });
  it('writes it for a customer', () => {
    expect(sundayLabel(new Date(2026, 11, 9))).toBe('Sunday 13 December');
  });
});
