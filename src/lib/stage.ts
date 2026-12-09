// The arithmetic of the 3D stage, kept apart so it can be tested.

// How far the visitor has come from the opening (0) to the ingredients (1).
export const travel = (scrolled: number, distance: number) => Math.min(1, Math.max(0, scrolled / (distance || 1)));

// A tilted ring: the near side sits low and close, the far side high and away.
export const ringPoint = (angle: number, rx: number, ry: number, rz: number) => ({
  x: Math.cos(angle) * rx,
  y: -Math.sin(angle) * ry,
  z: Math.sin(angle) * rz,
});

// The ring turn that brings piece `index` to the `front` angle, going the short way from `current`.
export function turnTo(current: number, index: number, count: number, front: number) {
  const full = Math.PI * 2;
  const goal = front - (index * full) / count;
  return goal + Math.round((current - goal) / full) * full;
}
