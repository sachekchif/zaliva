// True when a point lies outside the panel: a tap on the backdrop, not on the panel's own blank space.
export const isOutside = (box: { left: number; right: number; top: number; bottom: number }, x: number, y: number) =>
  x < box.left || x > box.right || y < box.top || y > box.bottom;

// Phones older than iOS 15.4 have no <dialog> methods; the open attribute still shows and hides it.
interface Panel { showModal?(): void; close?(): void; setAttribute(name: string, value: string): unknown; removeAttribute(name: string): unknown }
export const openDialog = (dialog: Panel) => (dialog.showModal ? dialog.showModal() : void dialog.setAttribute('open', ''));
export const closeDialog = (dialog: Panel) => (dialog.close ? dialog.close() : void dialog.removeAttribute('open'));

// A tap on the dim area behind a panel closes it, for every panel on the site.
export function closeOnBackdrop(dialog: HTMLDialogElement) {
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog && isOutside(dialog.getBoundingClientRect(), e.clientX, e.clientY)) closeDialog(dialog);
  });
}
