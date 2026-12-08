// True when a point lies outside the panel: a tap on the backdrop, not on the panel's own blank space.
export const isOutside = (box: { left: number; right: number; top: number; bottom: number }, x: number, y: number) =>
  x < box.left || x > box.right || y < box.top || y > box.bottom;
