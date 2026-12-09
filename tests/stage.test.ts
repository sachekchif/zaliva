import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ringPoint, travel, turnTo } from '../src/lib/stage';

const html = () => readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');

describe('the 3D stage', () => {
  it('turns the journey from opening to ingredients into 0 to 1', () => {
    expect(travel(0, 800)).toBe(0);
    expect(travel(400, 800)).toBeCloseTo(0.5);
    expect(travel(2000, 800)).toBe(1);
    expect(travel(-50, 800)).toBe(0);
  });
  it('sets the ingredients on one ring: front low and near, back high and far', () => {
    const front = ringPoint(Math.PI / 2, 300, 60, 200);
    const back = ringPoint(-Math.PI / 2, 300, 60, 200);
    expect(front.z).toBeCloseTo(200);
    expect(front.y).toBeCloseTo(-60);
    expect(back.z).toBeCloseTo(-200);
    expect(back.y).toBeCloseTo(60);
    expect(ringPoint(0, 300, 60, 200).x).toBeCloseTo(300);
  });
  it('turns the ring the short way to bring a picked ingredient forward', () => {
    const slot = (Math.PI * 2) / 10;
    expect(turnTo(0, 0, 10, 1) % (Math.PI * 2)).toBeCloseTo(1);
    const next = turnTo(1, 1, 10, 1);
    expect(next).toBeCloseTo(1 - slot);
    expect(Math.abs(turnTo(next, 9, 10, 1) - next)).toBeLessThanOrEqual(Math.PI + 1e-9);
  });
  it('gives the bottle a place to stand on both screens and keeps a picture for browsers without 3D', () => {
    const page = html();
    expect(page).toMatch(/<canvas[^>]*data-stage[^>]*aria-hidden="true"|<canvas[^>]*aria-hidden="true"[^>]*data-stage/);
    expect(page).toContain('data-slot="hero"');
    expect(page).toContain('data-slot="dive"');
    expect(page.match(/class="[^"]*still[^"]*"[^>]*src="\/art\/bottle-front\.webp"|src="\/art\/bottle-front\.webp"[^>]*class="[^"]*still/g)!.length).toBe(2);
  });
});
