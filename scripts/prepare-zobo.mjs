// Cuts the generated Zobo bottle from its white ground, the same way as the tiger nut bottle.
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
const at = (p) => fileURLToPath(new URL(p, import.meta.url));
const { data, info } = await sharp(at('../../zeliva-references/gemini/zobo.jpg')).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width, height } = info;
const mask = Buffer.alloc(width * height);
const box = { left: width, right: 0, top: height, bottom: 0 };
for (let y = 0; y < height; y++) {
  let first = -1, last = -1;
  for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4;
    if (Math.min(data[i], data[i + 1], data[i + 2]) < 244) { if (first < 0) first = x; last = x; }
  }
  if (last - first < 40) continue;
  mask.fill(255, y * width + first + 1, y * width + last);
  box.left = Math.min(box.left, first); box.right = Math.max(box.right, last);
  box.top = Math.min(box.top, y); box.bottom = y;
}
const soft = await sharp(mask, { raw: { width, height, channels: 1 } }).blur(1.2).extractChannel(0).raw().toBuffer();
for (let p = 0; p < width * height; p++) data[p * 4 + 3] = soft[p];
const crop = { left: box.left, top: box.top, width: box.right - box.left + 1, height: box.bottom - box.top + 1 };
await sharp(data, { raw: info }).extract(crop).resize({ height: 1560 }).webp({ quality: 86, alphaQuality: 95 }).toFile(at('../public/art/zobo-front.webp'));
console.log(crop);
