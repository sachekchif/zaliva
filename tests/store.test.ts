import { describe, expect, it } from 'vitest';
import { products } from '../src/data/catalog';
import { createStore } from '../src/lib/store';

const basket = [{ productId: 'tiger-nut', sizeId: 'big' as const, qty: 2 }];

describe('store', () => {
  it('still works when the browser blocks storage', () => {
    const blocked = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
    for (const storage of [blocked, null]) {
      const store = createStore(storage, products);
      store.set(basket);
      expect(store.get()).toEqual(basket);
    }
  });
  it('remembers the basket and tells listeners', () => {
    const data = new Map<string, string>();
    const storage = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
    const first = createStore(storage, products);
    const seen: number[] = [];
    first.subscribe((b) => seen.push(b.length));
    first.set(basket);
    expect(seen).toEqual([0, 1]);
    expect(createStore(storage, products).get()).toEqual(basket);
  });
});
