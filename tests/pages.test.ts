import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

export const page = (path: string) => readFileSync(new URL(`../dist/${path}`, import.meta.url), 'utf8');

describe('foundation', () => {
  it('home shows the brand, tagline and menu', () => {
    const html = page('index.html');
    expect(html).toContain('Zaliva');
    expect(html).toContain('Fresh. Natural. Delicious.');
    for (const href of ['/#shop', '/kids', '/editions']) expect(html).toContain(`href="${href}"`);
  });
});
