// Removes the near-white studio ground by flood-filling in from the edges. Usage: node cutout.mjs in.jpg out.webp
import sharp from 'sharp';
const [, , input, output] = process.argv;
const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width, height } = info;
const bg = new Uint8Array(width * height);
const white = (p) => { const r = data[p * 4], g = data[p * 4 + 1], b = data[p * 4 + 2]; return Math.min(r, g, b) >= (Number(process.argv[4]) || 214) && Math.max(r, g, b) - Math.min(r, g, b) < 12; };
const stack = [];
for (let x = 0; x < width; x++) { stack.push(x, (height - 1) * width + x); }
for (let y = 0; y < height; y++) { stack.push(y * width, y * width + width - 1); }
while (stack.length) {
  const p = stack.pop();
  if (bg[p] || !white(p)) continue;
  bg[p] = 1;
  const x = p % width;
  if (x > 0) stack.push(p - 1);
  if (x < width - 1) stack.push(p + 1);
  if (p >= width) stack.push(p - width);
  if (p < width * (height - 1)) stack.push(p + width);
}
const mask = Buffer.alloc(width * height);
let box = { l: width, r: 0, t: height, b: 0 };
for (let p = 0; p < width * height; p++) {
  if (!bg[p]) { mask[p] = 255; const x = p % width, y = (p / width) | 0; box = { l: Math.min(box.l, x), r: Math.max(box.r, x), t: Math.min(box.t, y), b: Math.max(box.b, y) }; }
}
const soft = await sharp(mask, { raw: { width, height, channels: 1 } }).blur(1.1).extractChannel(0).raw().toBuffer();
for (let p = 0; p < width * height; p++) data[p * 4 + 3] = soft[p];
await sharp(data, { raw: info }).extract({ left: box.l, top: box.t, width: box.r - box.l + 1, height: box.b - box.t + 1 }).resize({ height: 1200, withoutEnlargement: true }).webp({ quality: 86, alphaQuality: 95 }).toFile(output);
