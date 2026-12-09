// Turns the generated pictures in ../zeliva-references/gemini into the site's background and bottle.
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const at = (path) => fileURLToPath(new URL(path, import.meta.url));
const source = (name) => at(`../../zeliva-references/gemini/${name}.jpg`);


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


// Ingredients: clear only the white that reaches the edge of the picture, so the coconut keeps its white flesh.
for (const name of ['tigernut', 'dates', 'coconut', 'ginger', 'cinnamon']) {
  const { data, info } = await sharp(source(name)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const ground = new Uint8Array(width * height);
  const queue = [];
  const visit = (p) => {
    if (ground[p] || Math.min(data[p * 4], data[p * 4 + 1], data[p * 4 + 2]) < 238) return;
    ground[p] = 1;
    queue.push(p);
  };
  for (let x = 0; x < width; x++) { visit(x); visit((height - 1) * width + x); }
  for (let y = 0; y < height; y++) { visit(y * width); visit(y * width + width - 1); }
  // The gap between the ginger's fingers never reaches the edge.
  if (name === 'ginger') for (let p = 0; p < width * height; p++) if (Math.min(data[p * 4], data[p * 4 + 1], data[p * 4 + 2]) >= 250) visit(p);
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
  // Shave the pale rim, then soften the edge.
  const soft = await sharp(mask, { raw: { width, height, channels: 1 } }).blur(2).linear(2, -255).extractChannel(0).raw().toBuffer();
  for (let p = 0; p < width * height; p++) data[p * 4 + 3] = soft[p];
  let cut = await sharp(data, { raw: info }).png().toBuffer();
  if (name === 'ginger') cut = await sharp(cut).rotate(90).png().toBuffer(); // lies flat in the heap
  const tight = await sharp(cut).trim({ threshold: 1 }).png().toBuffer();
  await sharp(tight).resize({ width: 700, height: 700, fit: 'inside' }).webp({ quality: 88, alphaQuality: 95 }).toFile(at(`../public/art/item-${name}.webp`));
}


// The milk splash was photographed on black: the brighter a pixel, the more of it is milk.
{
  const { data: px, info: size } = await sharp(source('splash')).resize({ width: 2000 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(size.width * size.height * 4);
  for (let p = 0; p < size.width * size.height; p++) {
    const r = px[p * 3], g = px[p * 3 + 1], b = px[p * 3 + 2];
    const alpha = Math.min(1, Math.max(0, (Math.max(r, g, b) - 14) / 150));
    out[p * 4] = alpha ? Math.min(255, r / alpha) : 0;
    out[p * 4 + 1] = alpha ? Math.min(255, g / alpha) : 0;
    out[p * 4 + 2] = alpha ? Math.min(255, b / alpha) : 0;
    out[p * 4 + 3] = alpha * 255;
  }
  await sharp(out, { raw: { width: size.width, height: size.height, channels: 4 } }).webp({ quality: 86, alphaQuality: 90 }).toFile(at('../public/art/splash.webp'));
}

// The two size photographs, tall and light enough to load quickly.
for (const [name, to] of [['table', 'table'], ['gym', 'gym']]) {
  await sharp(source(name)).resize({ width: 1100 }).webp({ quality: 80 }).toFile(at(`../public/photos/${to}.webp`));
}
