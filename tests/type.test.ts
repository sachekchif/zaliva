import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const source = (path: string) => readFileSync(new URL(`../src/${path}`, import.meta.url), 'utf8');
const html = () => readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');

describe('type and controls', () => {
  it('sets titles and text in a familiar sans, keeping the logo lettering for accents', () => {
    const tokens = source('styles/tokens.css');
    expect(tokens).toMatch(/--font-title:\s*'Inter'/);
    expect(tokens).toMatch(/--font-body:\s*'Inter'/);
    expect(tokens).toMatch(/--font-brand:\s*'Cormorant Garamond'/);
    expect(tokens).toMatch(/--font-display: ?'Anton'/);
  });
  it('shows where you are among the ingredients and lets you jump', () => {
    for (const name of ['Tiger nuts', 'Dates', 'Coconut', 'Ginger', 'Cinnamon']) {
      expect(html()).toContain(`aria-label="Show ${name}"`);
    }
    expect(html().match(/data-dot=/g)).toHaveLength(5);
  });
});
