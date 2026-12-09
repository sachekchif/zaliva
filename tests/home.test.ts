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
  it('runs one colour field behind the opening and the ingredients, with a milk splash in the opening', () => {
    const start = html().indexOf('class="long');
    expect(start).toBeGreaterThan(-1);
    expect(start).toBeLessThan(html().indexOf('id="hero"'));
    expect(html().slice(start, html().indexOf('id="dive"'))).toContain('/art/splash.webp');
    expect(html()).not.toContain('<video');
  });
  it('circles the bottle with every ingredient, evenly, none cut from the flyer', () => {
    const ring = html().match(/data-ring="([^"]*)"/)?.[1].split(',') ?? [];
    expect(ring).toHaveLength(10);
    for (const name of ['tigernut', 'dates', 'coconut', 'ginger', 'cinnamon']) {
      expect(ring.filter((n) => n === name), name).toHaveLength(2);
      expect(between('dive', 'shop')).toContain(`/art/item-${name}.webp`);
    }
    expect(between('dive', 'shop')).not.toContain('/art/ing-');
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
    expect(dive).not.toMatch(/immun|digest|blood|heart|healthy|vitamin/i);
    // The pointer starts at the ingredient by the bottle, so none is repeated on the right.
    expect(dive).toContain('data-pointer');
  });
  it('sells the two bottle sizes by volume on two photographed cards', () => {
    const shop = between('shop', 'kids-band');
    for (const part of ['data-size="big"', 'data-size="small"', '₦2,500', '₦1,500', 'aria-label="Add Tiger Nut Drink, 600ml"', 'aria-label="Add Tiger Nut Drink, 500ml"', 'Your drink to go', '/photos/table.webp']) {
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

describe('real pictures', () => {
  it('shows the smaller bottle in a black gym bag', () => {
    expect(between('shop', 'kids-band')).toContain('/photos/gym.webp');
  });
  it('points the opening at the kids range with a card', () => {
    expect(between('hero', 'dive')).toContain('href="/kids"');
  });
});
