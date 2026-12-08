// The one basket shared by every script on a page.
import { products } from '../data/catalog';
import { createStore } from './store';

function safeStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export const basketStore = createStore(safeStorage(), products);
