import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { step } from '../src/lib/ui';

const html = () => readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');
const between = (from: string, to: string) => html().slice(html().indexOf(`id="${from}"`), html().indexOf(`id="${to}"`));

describe('home, second version', () => {
  it('runs opening, ingredients, buy, kids, goodbye, editions, questions', () => {
    const at = ['hero', 'dive', 'shop', 'kids-band', 'goodbye', 'editions-teaser', 'questions'].map((id) => html().indexOf(`id="${id}"`));
    expect(Math.min(...at)).toBeGreaterThan(-1);
    expect(at).toEqual([...at].sort((a, b) => a - b));
  });
  it('opens on the sea with the name large and a way to buy', () => {
    const hero = between('hero', 'dive');
    expect(hero).toMatch(/<h1[^>]*>\s*<span[^>]*>Zaliva<\/span>/);
    expect(hero).toContain('href="#shop"');
  });
  it('runs one long picture behind the opening and the ingredients', () => {
    const start = html().indexOf('class="long');
    expect(start).toBeGreaterThan(-1);
    expect(start).toBeLessThan(html().indexOf('id="hero"'));
    expect(html().slice(start, html().indexOf('id="hero"'))).toContain('/photos/sea.webp');
  });
  it('gathers several newly drawn pieces of every ingredient, none cut from the flyer', () => {
    const dive = between('dive', 'shop');
    for (const name of ['tigernut', 'dates', 'coconut', 'ginger', 'cinnamon']) {
      expect(dive.match(new RegExp(`data-piece="${name}"`, 'g'))!.length, name).toBeGreaterThanOrEqual(3);
      expect(dive).toContain(`/art/item-${name}.webp`);
    }
    expect(dive).not.toContain('/art/ing-');
  });
  it('has a corner menu in place of a menu bar', () => {
    const top = html().slice(html().indexOf('<header'), html().indexOf('</header>'));
    expect(top).toContain('class="seal"');
    expect(top).toContain('Order a bottle');
    expect(top).toContain('data-basket-open');
  });
  it('introduces each ingredient with a few words and arrows to move', () => {
    const dive = between('dive', 'shop');
    expect(dive.match(/data-callout/g)).toHaveLength(5);
    expect(dive).toContain('aria-label="Previous ingredient"');
    expect(dive).toContain('aria-label="Next ingredient"');
    expect(dive).toContain('/art/bottle-back.webp');
    expect(dive).not.toMatch(/immun|digest|blood|heart|healthy|vitamin/i);
  });
  it('sells the big and small bottle on two cards', () => {
    const shop = between('shop', 'kids-band');
    for (const part of ['data-size="big"', 'data-size="small"', '₦2,500', '₦1,500', 'aria-label="Add Tiger Nut Drink, Big"', 'aria-label="Add Tiger Nut Drink, Small"', 'Your drink to go']) {
      expect(shop).toContain(part);
    }
  });
  it('has the kids band and the goodbye line', () => {
    expect(between('kids-band', 'goodbye')).toContain('Every week, give your child the love they deserve.');
    expect(between('goodbye', 'editions-teaser')).toContain('Craving something different? Pull up.');
  });
  it('the ingredient arrows wrap around both ends', () => {
    expect(step(0, -1, 5)).toBe(4);
    expect(step(4, 1, 5)).toBe(0);
    expect(step(1, 1, 5)).toBe(2);
  });
});
