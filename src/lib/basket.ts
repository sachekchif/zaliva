import type { Product, SizeId } from '../data/catalog';

export interface Line { productId: string; sizeId: SizeId; qty: number }
export type Basket = Line[];
export interface PricedItem extends Line { name: string; sizeLabel: string; unit: number; subtotal: number }
export interface Priced { items: PricedItem[]; total: number }

const MAX = 99;
const clamp = (qty: number) => (Number.isFinite(qty) ? Math.max(0, Math.min(MAX, Math.floor(qty))) : 0);
const same = (line: Line, productId: string, sizeId: SizeId) => line.productId === productId && line.sizeId === sizeId;
const find = (products: Product[], productId: string, sizeId: string) => {
  const product = products.find((p) => p.id === productId);
  const size = product?.sizes.find((s) => s.id === sizeId);
  return product && size ? { product, size } : null;
};

export function setQty(basket: Basket, productId: string, sizeId: SizeId, qty: number): Basket {
  const next = clamp(qty);
  if (!basket.some((l) => same(l, productId, sizeId))) {
    return next ? [...basket, { productId, sizeId, qty: next }] : basket;
  }
  return basket
    .map((l) => (same(l, productId, sizeId) ? { ...l, qty: next } : l))
    .filter((l) => l.qty > 0);
}

export function addLine(basket: Basket, productId: string, sizeId: SizeId): Basket {
  const current = basket.find((l) => same(l, productId, sizeId))?.qty ?? 0;
  return setQty(basket, productId, sizeId, current + 1);
}

export function parseBasket(raw: string | null, products: Product[]): Basket {
  let data: unknown;
  try {
    data = JSON.parse(raw ?? '[]');
  } catch {
    return [];
  }
  if (!Array.isArray(data)) return [];
  return data.reduce<Basket>((basket, l) => {
    if (!l || typeof l.qty !== 'number' || !find(products, l.productId, l.sizeId)) return basket;
    return setQty(basket, l.productId, l.sizeId, l.qty);
  }, []);
}

export function priceBasket(basket: Basket, products: Product[]): Priced {
  const items = basket.flatMap((line) => {
    const found = find(products, line.productId, line.sizeId);
    if (!found) return [];
    const { product, size } = found;
    return [{ ...line, name: product.name, sizeLabel: size.label, unit: size.price, subtotal: size.price * line.qty }];
  });
  return { items, total: items.reduce((sum, i) => sum + i.subtotal, 0) };
}

export const formatNaira = (n: number) => `₦${n.toLocaleString('en-NG')}`;
