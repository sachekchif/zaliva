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

describe('shop', () => {
  it('home sells the main drink with sample prices flagged', () => {
    const html = page('index.html');
    for (const part of ['id="shop"', 'Tiger Nut Drink', '₦2,500', 'Sample prices']) expect(html).toContain(part);
    expect(html).not.toContain('Zaliva Kids, pink bottle</h3>');
  });
  it('has a basket button and an order button that starts disabled', () => {
    const html = page('index.html');
    expect(html).toContain('data-basket-open');
    expect(html).toMatch(/<button[^>]*data-order[^>]*disabled/);
  });
});
