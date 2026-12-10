// A tick pops above the button, then the bottle flies into the basket, so people learn where their order is.
export function fly(from: HTMLElement, image: string) {
  const to = document.querySelector<HTMLElement>('[data-basket-open]');
  if (!to || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const a = from.getBoundingClientRect();
  const b = to.getBoundingClientRect();
  // It starts at the button, which is always on screen; the big bottle often is not on a phone.
  const box = document.createElement('div');
  box.setAttribute('aria-hidden', 'true');
  box.style.cssText = `position:fixed;left:${a.left + a.width / 2 - 32}px;top:${a.top - 110}px;width:64px;height:130px;z-index:60;pointer-events:none`;
  const copy = document.createElement('img');
  copy.src = image;
  copy.alt = '';
  copy.style.cssText = 'width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 10px 10px rgb(0 0 0 / .3))';
  const tick = document.createElement('span');
  tick.textContent = '✓';
  tick.style.cssText = 'position:absolute;right:-12px;top:-6px;display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:#1f8a55;color:#fff;font:700 20px sans-serif;border:3px solid #fff';
  box.append(copy, tick);
  document.body.append(box);
  const x = b.left + b.width / 2 - (a.left + a.width / 2);
  const y = b.top + b.height / 2 - (a.top - 45);
  box.animate(
    [
      { transform: 'scale(.2)', opacity: 0, offset: 0 },
      { transform: 'scale(1.15)', opacity: 1, offset: 0.2 },
      { transform: 'scale(1)', opacity: 1, offset: 0.45 },
      { transform: `translate(${x}px, ${y}px) scale(.15)`, opacity: 0.7, offset: 1 },
    ],
    { duration: 1300, easing: 'cubic-bezier(.45,0,.3,1)' },
  ).onfinish = () => {
    box.remove();
    to.animate([{ scale: 1 }, { scale: 1.35 }, { scale: 1 }], { duration: 350 });
  };
}
