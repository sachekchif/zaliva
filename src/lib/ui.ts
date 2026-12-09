// Small interface behaviours, kept apart from the page so they can be tested.

// "Tiger Nut Drink, Big"; a drink with one size is just its name.
export const drinkName = (name: string, sizeLabel: string, sizeCount: number) =>
  sizeCount > 1 ? `${name}, ${sizeLabel}` : name;

interface Bottle { dataset: { bottle?: string; alt?: string }; alt: string; classList: { toggle(name: string, on: boolean): unknown } }

// Only the bottle in front is described.
export function showBottle(images: Iterable<Bottle>, size: string) {
  for (const img of images) {
    const front = img.dataset.bottle === size;
    img.classList.toggle('front', front);
    img.alt = front ? (img.dataset.alt ?? '') : '';
  }
}

// Which basket row takes focus after one is removed; -1 when none are left.
export const rowToFocus = (removed: number, rows: number) => Math.min(removed, rows - 1);

interface Toggle { getAttribute(name: string): string | null | undefined; setAttribute(name: string, value: string): unknown }

// A screen reader hears text that arrives in a live region, not text that merely becomes visible.
export function showWords(
  button: Toggle,
  bubble: { textContent: string | null; classList: { toggle(name: string, on: boolean): unknown } },
  voice: { textContent: string | null },
) {
  const open = button.getAttribute('aria-expanded') !== 'true';
  button.setAttribute('aria-expanded', String(open));
  bubble.classList.toggle('show', open);
  voice.textContent = open ? bubble.textContent : '';
}
// Next position in a loop of n, moving by one either way.
export const step = (i: number, by: number, n: number) => (i + by + n) % n;
