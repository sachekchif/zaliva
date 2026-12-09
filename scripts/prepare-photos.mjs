// Turns the generated pictures in ../zeliva-references/gemini into the site's background and bottle.
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const source = (name) => at(`../../zeliva-references/gemini/${name}.jpg`);

await sharp(source('scene')).webp({ quality: 80 }).toFile(at('../public/photos/sea.webp'));

// Cut the bottle from its white ground: in each row, keep everything between its outermost non-white pixels.
const { data, info } = await sharp(source('bottle')).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const { width, height } = info;
const mask = Buffer.alloc(width * height);
const box = { left: width, right: 0, top: height, bottom: 0 };
for (let y = 0; y < height; y++) {
  let first = -1;
  let last = -1;
  for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 4;
    if (Math.min(data[i], data[i + 1], data[i + 2]) < 244) {
      if (first < 0) first = x;
      last = x;
    }
  }
  if (last - first < 40) continue; // specks and the faint floor line
  mask.fill(255, y * width + first + 1, y * width + last);
  box.left = Math.min(box.left, first);
  box.right = Math.max(box.right, last);
  box.top = Math.min(box.top, y);
  box.bottom = y;
}
const soft = await sharp(mask, { raw: { width, height, channels: 1 } }).blur(1.2).extractChannel(0).raw().toBuffer();
for (let p = 0; p < width * height; p++) data[p * 4 + 3] = soft[p];

const crop = { left: box.left, top: box.top, width: box.right - box.left + 1, height: box.bottom - box.top + 1 };
const front = await sharp(data, { raw: info }).extract(crop).png().toBuffer();
const save = (image, name) => sharp(image).resize({ height: 1560 }).webp({ quality: 86, alphaQuality: 95 }).toFile(at(`../public/art/${name}.webp`));
await save(front, 'bottle-front');

// The back: the same bottle wearing an ingredient label instead of the logo.
const label = { x: 571 - crop.left, y: 990 - crop.top, w: 610, h: 552 };
const lines = ['Inside', 'Tiger nuts', 'Dates', 'Coconut', 'Ginger', 'Cinnamon', 'Shake well. Keep cold.'];
const back = `<svg xmlns="http://www.w3.org/2000/svg" width="${label.w}" height="${label.h}">
<defs><linearGradient id="round" x1="0" x2="1"><stop offset="0" stop-color="#d8d2c1"/><stop offset=".18" stop-color="#f6f2e6"/><stop offset=".75" stop-color="#f1ecde"/><stop offset="1" stop-color="#cfc8b5"/></linearGradient></defs>
<rect width="${label.w}" height="${label.h}" fill="url(#round)"/>
${lines.map((line, i) => `<text x="${label.w / 2}" y="${82 + i * 62}" text-anchor="middle" font-family="Georgia, serif" font-size="${i === 0 ? 58 : i === 6 ? 28 : 40}" fill="#17503a">${line}</text>`).join('')}
<rect y="${label.h - 74}" width="${label.w}" height="22" fill="#eda2a8"/></svg>`;
await save(await sharp(front).composite([{ input: Buffer.from(back), left: label.x, top: label.y }]).png().toBuffer(), 'bottle-back');
console.log('bottle', crop.width, 'x', crop.height);
