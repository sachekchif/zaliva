// Add buttons and size switches for every [data-card] on the page.
import { addLine } from './basket';
import { fly } from './fly';
import { products } from '../data/catalog';
import { basketStore } from './client';
import { drinkName, showBottle } from './ui';
import type { SizeId } from '../data/catalog';

document.querySelectorAll<HTMLElement>('[data-card]').forEach((card) => {
  const add = card.querySelector<HTMLButtonElement>('[data-add]')!;
  const buttons = card.querySelectorAll<HTMLElement>('[data-pick]');
  const chosen = () => {
    const label = [...buttons].find((b) => b.dataset.pick === card.dataset.size)?.textContent ?? card.dataset.label ?? '';
    return drinkName(add.dataset.name!, label.trim(), buttons.length || Number(card.dataset.sizes ?? 1));
  };
  const pick = (size: string) => {
    card.dataset.size = size;
    card.querySelectorAll<HTMLElement>('[data-pick]').forEach((b) => {
      const on = b.dataset.pick === size;
      b.setAttribute('aria-pressed', String(on));
      if (on) card.querySelector('[data-price-out]')!.textContent = b.dataset.price!;
    });
    showBottle(card.querySelectorAll<HTMLImageElement>('[data-bottle]'), size);
    add.setAttribute('aria-label', `Add ${chosen()}`);
  };
  card.querySelectorAll<HTMLElement>('[data-pick]').forEach((b) => b.addEventListener('click', () => pick(b.dataset.pick!)));
  // Tapping the bottle behind brings it forward.
  card.querySelectorAll<HTMLElement>('[data-bottle]').forEach((img) => img.addEventListener('click', () => pick(img.dataset.bottle!)));

  const said = card.closest('.shop')!.querySelector<HTMLElement>('[data-added]')!;
  let timer = 0;
  const words = add.textContent!;
  add.addEventListener('click', () => {
    basketStore.set(addLine(basketStore.get(), card.dataset.card!, card.dataset.size as SizeId));
    add.textContent = '✓ Added';
    fly(add, products.find((p) => p.id === card.dataset.card)!.sizes.find((z) => z.id === card.dataset.size)!.image);
    said.textContent = `Added ${chosen()} to your basket`;
    clearTimeout(timer);
    timer = window.setTimeout(() => (add.textContent = words), 1200);
  });
});
