import { describe, expect, it } from 'vitest';
import { products } from '../src/data/catalog';
import { addLine, formatNaira, parseBasket, priceBasket, setQty } from '../src/lib/basket';

const one = [{ productId: 'tiger-nut', sizeId: 'big' as const, qty: 1 }];

describe('basket', () => {
  it('stacks the same drink and size', () => {
    expect(addLine(one, 'tiger-nut', 'big')).toEqual([{ productId: 'tiger-nut', sizeId: 'big', qty: 2 }]);
    expect(one[0].qty).toBe(1);
  });
  it('keeps quantities whole and between 0 and 99', () => {
    expect(setQty(one, 'tiger-nut', 'big', 0)).toEqual([]);
    expect(setQty(one, 'tiger-nut', 'big', -3)).toEqual([]);
    expect(setQty(one, 'tiger-nut', 'big', NaN)).toEqual([]);
    expect(setQty(one, 'tiger-nut', 'big', 2.7)[0].qty).toBe(2);
    expect(setQty(one, 'tiger-nut', 'big', 500)[0].qty).toBe(99);
    expect(addLine([{ ...one[0], qty: 99 }], 'tiger-nut', 'big')[0].qty).toBe(99);
  });
  it('survives a corrupt or outdated saved basket', () => {
    expect(parseBasket(null, products)).toEqual([]);
    expect(parseBasket('{oops', products)).toEqual([]);
    expect(parseBasket('{}', products)).toEqual([]);
    const raw = JSON.stringify([
      null,
      { productId: 'gone', sizeId: 'big', qty: 1 },
      { productId: 'kids-girl', sizeId: 'big', qty: 1 },
      { productId: 'tiger-nut', sizeId: 'big', qty: '4' },
      { productId: 'tiger-nut', sizeId: 'small', qty: 3 },
    ]);
    expect(parseBasket(raw, products)).toEqual([{ productId: 'tiger-nut', sizeId: 'small', qty: 3 }]);
  });
  it('prices the lines', () => {
    const priced = priceBasket([{ ...one[0], qty: 2 }, { productId: 'tiger-nut', sizeId: 'small', qty: 1 }], products);
    expect(priced.total).toBe(6500);
    expect(priced.items[0]).toMatchObject({ name: 'Tiger Nut Drink', sizeLabel: '600ml', qty: 2, unit: 2500, subtotal: 5000 });
  });
  it('writes naira', () => expect(formatNaira(6500)).toBe('₦6,500'));
});
