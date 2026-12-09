// Turns the kids, event and doodle pictures in ../zeliva-references/gemini into site assets.
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const source = (name) => at(`../../zeliva-references/gemini/${name}.jpg`);
const photo = (name, out, width = 1600) => sharp(source(name)).resize({ width }).webp({ quality: 80 }).toFile(at(`../public/photos/${out}.webp`));

await Promise.all([
  photo('school', 'school'), photo('fridge', 'fridge'),
  photo('event-wedding', 'event-wedding'), photo('event-run', 'event-run'), photo('event-party', 'event-party'),
  photo('kids-bottles', 'kids-bottles', 1100),
]);

// Clear the white that reaches the picture's edge, leaving a soft-edged alpha.
async function cutOut(name, tolerance = 238) {
  const { data, info } = await sharp(source(name)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const ground = new Uint8Array(width * height);
  const queue = [];
  const visit = (p) => {
    if (ground[p] || Math.min(data[p * 4], data[p * 4 + 1], data[p * 4 + 2]) < tolerance) return;
    ground[p] = 1;
    queue.push(p);
  };
  for (let x = 0; x < width; x++) { visit(x); visit((height - 1) * width + x); }
  for (let y = 0; y < height; y++) { visit(y * width); visit(y * width + width - 1); }
  while (queue.length) {
    const p = queue.pop();
    const x = p % width;
    if (x > 0) visit(p - 1);
    if (x < width - 1) visit(p + 1);
    if (p >= width) visit(p - width);
    if (p < width * (height - 1)) visit(p + width);
  }
  const mask = Buffer.alloc(width * height);
  for (let p = 0; p < mask.length; p++) mask[p] = ground[p] ? 0 : 255;
  const soft = await sharp(mask, { raw: { width, height, channels: 1 } }).blur(1.4).linear(1.6, -90).extractChannel(0).raw().toBuffer();
  for (let p = 0; p < width * height; p++) data[p * 4 + 3] = soft[p];
  return { data, info, mask };
}

// The doodle sheet: every separate sticker becomes its own file.
{
  const { data, info, mask } = await cutOut('doodles', 246);
  const { width, height } = info;
  // Grow the mask a little so each sticker's white border and thin parts stay in one piece.
  const grown = await sharp(mask, { raw: { width, height, channels: 1 } }).blur(7).threshold(10).extractChannel(0).raw().toBuffer();
  const label = new Int32Array(width * height);
  const parts = [];
  for (let start = 0; start < width * height; start++) {
    if (!grown[start] || label[start]) continue;
    const id = parts.length + 1;
    const stack = [start];
    label[start] = id;
    let l = width, r = 0, t = height, b = 0, area = 0;
    while (stack.length) {
      const p = stack.pop();
      const x = p % width, y = (p - x) / width;
      area++;
      l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y);
      for (const q of [x > 0 && p - 1, x < width - 1 && p + 1, y > 0 && p - width, y < height - 1 && p + width]) {
        if (q !== false && grown[q] && !label[q]) { label[q] = id; stack.push(q); }
      }
    }
    parts.push({ id, left: l, top: t, width: r - l + 1, height: b - t + 1, area });
  }
  const real = parts.filter((p) => p.area > 4000).sort((a, b) => a.top - b.top || a.left - b.left);
  console.log('doodles', real.length);
  let n = 0;
  for (const part of real) {
    const piece = Buffer.from(data);
    for (let y = part.top; y < part.top + part.height; y++) for (let x = part.left; x < part.left + part.width; x++) { if (label[y * width + x] !== part.id) piece[(y * width + x) * 4 + 3] = 0; }
    await sharp(piece, { raw: info }).extract({ left: part.left, top: part.top, width: part.width, height: part.height }).resize({ height: 420, fit: 'inside' }).webp({ quality: 88, alphaQuality: 95 }).toFile(at(`../public/art/doodle-${++n}.webp`));
  }
}
