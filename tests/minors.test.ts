import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { closeDialog, openDialog } from '../src/lib/dialog';
import { drinkName, rowToFocus, showBottle, showWords } from '../src/lib/ui';

const page = (path: string) => readFileSync(new URL(`../dist/${path}`, import.meta.url), 'utf8');
const source = (path: string) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');

describe('Add buttons', () => {
  it('say which drink and size they add', () => {
    expect(drinkName('Tiger Nut Drink', 'Big', 2)).toBe('Tiger Nut Drink, Big');
    expect(drinkName('Zaliva Kids, pink bottle', 'One size', 1)).toBe('Zaliva Kids, pink bottle');
    expect(page('index.html')).toContain('aria-label="Add Tiger Nut Drink, 50cl"');
    expect(page('kids/index.html')).toContain('aria-label="Add Zaliva Kids, pink bottle"');
  });
  it('have somewhere to announce "Added"', () => {
    expect(page('index.html')).toMatch(/<p[^>]*aria-live="polite"[^>]*data-added/);
  });
});

describe('bottle picture description', () => {
  it('moves to the chosen size', () => {
    const bottle = (id: string, text: string, alt: string) => ({ dataset: { bottle: id, alt: text }, alt, classList: { toggle: () => {} } });
    const images = [bottle('big', 'Drink, Big', 'Drink, Big'), bottle('small', 'Drink, Small', '')];
    showBottle(images, 'small');
    expect(images.map((i) => i.alt)).toEqual(['', 'Drink, Small']);
  });
});

describe('removing a basket line', () => {
  it('moves keyboard focus to the line that took its place, else the one before, else none', () => {
    expect(rowToFocus(0, 2)).toBe(0);
    expect(rowToFocus(2, 2)).toBe(1);
    expect(rowToFocus(0, 0)).toBe(-1);
  });
});

describe('names made only of spaces', () => {
  const fields = (html: string, name: string) => html.match(new RegExp(`<input[^>]*name="${name}"[^>]*>`, 'g')) ?? [];
  it('are refused by every free-text field', () => {
    const inputs = [...fields(page('editions/index.html'), 'name'), ...fields(page('editions/index.html'), 'event'), ...fields(page('editions/index.html'), 'area')].filter((i) => !i.includes('type="radio"'));
    expect(inputs.length).toBe(8); // order, kids, new-crew and area-crew names, event modal name and event, request name and event
    for (const input of inputs) {
      const pattern = input.match(/pattern="([^"]*)"/)?.[1];
      expect(pattern, input).toBeDefined();
      const rule = new RegExp(`^(?:${pattern})$`, 'v');
      expect(rule.test('   ')).toBe(false);
      expect(rule.test(' Ada ')).toBe(true);
    }
  });
});

describe('older iPhones', () => {
  it('open and close the basket without the dialog element', () => {
    const attrs = new Set<string>();
    const old = { setAttribute: (n: string) => attrs.add(n), removeAttribute: (n: string) => attrs.delete(n) };
    openDialog(old);
    expect(attrs.has('open')).toBe(true);
    closeDialog(old);
    expect(attrs.has('open')).toBe(false);
    expect(source('components/BasketDrawer.astro')).toContain('.drawer:not([open])');
  });
  it('get a header colour they understand', () => {
    expect(source('components/Header.astro')).not.toContain('color-mix');
  });
});

describe('kids affirmations', () => {
  it('are written into a live region when opened, and cleared when closed', () => {
    const attrs: Record<string, string> = { 'aria-expanded': 'false' };
    const button = { getAttribute: (n: string) => attrs[n], setAttribute: (n: string, v: string) => (attrs[n] = v) };
    const bubble = { textContent: 'I am kind.', classList: { toggle: () => {} } };
    const voice = { textContent: '' };
    showWords(button, bubble, voice);
    expect(voice.textContent).toBe('I am kind.');
    showWords(button, bubble, voice);
    expect(voice.textContent).toBe('');
    expect(page('kids/index.html')).toMatch(/aria-live="polite"[^>]*data-note|data-note[^>]*aria-live="polite"/);
  });
});
