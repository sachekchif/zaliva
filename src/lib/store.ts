import type { Product } from '../data/catalog';
import { parseBasket, type Basket } from './basket';

const KEY = 'zaliva-basket';

// Keeps the basket in memory and saves it when the browser allows.
export function createStore(storage: Pick<Storage, 'getItem' | 'setItem'> | null, products: Product[]) {
  let basket: Basket = [];
  try {
    basket = parseBasket(storage?.getItem(KEY) ?? null, products);
  } catch { /* storage blocked: start empty */ }
  const listeners: ((b: Basket) => void)[] = [];

  return {
    get: () => basket,
    set(next: Basket) {
      basket = next;
      try {
        storage?.setItem(KEY, JSON.stringify(next));
      } catch { /* storage blocked or full: keep it for this visit */ }
      listeners.forEach((fn) => fn(basket));
    },
    subscribe(fn: (b: Basket) => void) {
      listeners.push(fn);
      fn(basket);
    },
  };
}
