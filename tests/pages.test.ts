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

describe('hero and dive', () => {
  const part = (html: string, from: string, to: string) => html.slice(html.indexOf(`id="${from}"`), html.indexOf(`id="${to}"`));
  it('runs hero, dive, shop, and both openers lead to the shop', () => {
    const html = page('index.html');
    const at = ['hero', 'dive', 'shop'].map((id) => html.indexOf(`id="${id}"`));
    expect(at[0]).toBeGreaterThan(-1);
    expect(at).toEqual([...at].sort((a, b) => a - b));
    expect(part(html, 'hero', 'dive')).toContain('href="#shop"');
    expect(part(html, 'dive', 'shop')).toContain('href="#shop"');
    for (const name of ['Tiger nuts', 'Dates', 'Coconut', 'Ginger', 'Cinnamon']) expect(part(html, 'dive', 'shop')).toContain(name);
  });
  it('hides nothing in the markup, so the page reads without scripts', () => {
    expect(page('index.html')).not.toMatch(/style="[^"]*(opacity:\s*0[;"]|visibility:\s*hidden)/);
  });
});

describe('kids', () => {
  it('has the kids tagline, affirmations and both drinks, with no health claims', () => {
    const html = page('kids/index.html');
    for (const part of ['Healthy body, happy heart', 'I am kind, brave and smart.', 'I can dream big, achieve more.', 'Zaliva Kids, pink bottle', 'Zaliva Kids, blue bottle']) {
      expect(html).toContain(part);
    }
    expect(html).not.toMatch(/immunity|heart health|digestion|supports growth/i);
  });
  it('is reachable from the home page', () => expect(page('index.html')).toContain('See the kids drinks'));
});

describe('editions, maker and questions', () => {
  it('editions form asks the right things', () => {
    const html = page('editions/index.html');
    for (const name of ['name', 'event', 'date', 'bottles']) expect(html).toMatch(new RegExp(`<input[^>]*name="${name}"[^>]*required`));
    expect(html).toMatch(/<textarea[^>]*name="notes"/);
    expect(html).not.toMatch(/<textarea[^>]*required/);
    expect(html).toContain('attach your logo in the chat');
  });
  it('home has the editions teaser and questions, and no maker until she is added', () => {
    const html = page('index.html');
    expect(html).toContain('id="editions-teaser"');
    expect(html).toContain('id="questions"');
    expect(html).not.toContain('id="maker"');
  });
  it('footer offers order, WhatsApp and no empty Instagram link', () => {
    const html = page('index.html');
    expect(html).toContain('Chat on WhatsApp');
    expect(html).not.toContain('instagram.com/"');
  });
});
