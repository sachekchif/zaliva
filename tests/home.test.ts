import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { step, videoFor } from '../src/lib/ui';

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

describe('real pictures and movement', () => {
  it('lays a silent looping video over the long picture, fetching nothing until asked', () => {
    const top = html().slice(html().indexOf('class="long'), html().indexOf('id="hero"'));
    const video = top.match(/<video[^>]*>/)?.[0] ?? '';
    for (const bit of ['muted', 'loop', 'playsinline', 'preload="none"', 'data-small="/video/sea-720.mp4"', 'data-large="/video/sea-1080.mp4"']) expect(video).toContain(bit);
    expect(video).not.toMatch(/\ssrc=|autoplay/);
  });
  it('plays the lighter file on phones, and none where motion or data should be spared', () => {
    expect(videoFor(390, false, false, '4g')).toBe('small');
    expect(videoFor(1280, false, false, undefined)).toBe('large');
    expect(videoFor(1280, true, false, '4g')).toBeNull();
    expect(videoFor(390, false, true, '4g')).toBeNull();
    expect(videoFor(390, false, false, '2g')).toBeNull();
    expect(videoFor(390, false, false, '3g')).toBeNull();
  });
  it('shows the small bottle in a photographed bag', () => {
    expect(between('shop', 'kids-band')).toContain('/photos/bag.webp');
  });
});
