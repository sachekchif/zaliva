// Cuts stand-in artwork from the brand references into public/art.
// Replace these files with real photography when it arrives.
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const refs = new URL('../../zeliva-references/', import.meta.url);
const out = new URL('../public/art/', import.meta.url);
const path = (url) => decodeURIComponent(url.pathname).replace(/^\/([A-Za-z]:)/, '$1');
const sheet = path(new URL('brand-sheet.jpg', refs));
const kids = path(new URL('kids-bottles.webp', refs));
await mkdir(path(out), { recursive: true });

// Crop, then turn the cream paper transparent. `paint` recolours what is left.
async function cut(name, box, paint) {
  const { data, info } = await sharp(sheet).extract(box).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    const distance = Math.hypot(data[i] - 242, data[i + 1] - 238, data[i + 2] - 227);
    data[i + 3] = Math.max(0, Math.min(255, Math.round((distance - (name.startsWith('ing-') ? 24 : 10)) * (name.startsWith('ing-') ? 6 : 9))));
    if (paint) paint(data, i);
  }
  const png = await sharp(data, { raw: info }).png().toBuffer();
  await writeFile(path(new URL(`${name}.png`, out)), png);
  return png;
}

const logoBox = { left: 66, top: 28, width: 630, height: 246 };
const logo = await cut('logo', logoBox);
// Light logo for green grounds: the green letters become cream, the pink petals stay.
await cut('logo-light', logoBox, (d, i) => {
  if (d[i + 1] > d[i]) [d[i], d[i + 1], d[i + 2]] = [242, 238, 227];
});

const ingredients = { tigernut: [70, 158], coconut: [268, 164], dates: [456, 158], ginger: [652, 150], cinnamon: [838, 150] };
for (const [name, [left, width]] of Object.entries(ingredients)) {
  await cut(`ing-${name}`, { left, top: 728, width, height: 104 });
}

for (const [name, left] of [['kids-girl', 240], ['kids-boy', 650]]) {
  await sharp(kids).extract({ left, top: 0, width: 384, height: 853 }).png().toFile(path(new URL(`${name}.png`, out)));
}

// Drawn stand-in bottles for the main range.
const backLabel = (top) => ['Inside', 'Tiger nuts', 'Dates', 'Coconut', 'Ginger', 'Cinnamon', 'Shake well. Keep cold.']
  .map((line, i) => `<text x="150" y="${top + 24 + i * 30}" text-anchor="middle" font-family="Georgia, serif" font-size="${i === 0 ? 26 : i === 6 ? 13 : 18}" fill="#144f31">${line}</text>`)
  .join('');
const bottle = (height, back = false) => {
  const body = height - 150;
  const labelY = 150 + body * 0.2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 ${height}" width="300" height="${height}">
<defs>
  <linearGradient id="milk" x1="0" x2="1"><stop offset="0" stop-color="#b89568"/><stop offset=".22" stop-color="#ead7b4"/><stop offset=".55" stop-color="#e2cba3"/><stop offset=".86" stop-color="#cfb287"/><stop offset="1" stop-color="#a98458"/></linearGradient>
  <linearGradient id="cap" x1="0" x2="1"><stop offset="0" stop-color="#cfcabd"/><stop offset=".3" stop-color="#fff"/><stop offset="1" stop-color="#c4beb0"/></linearGradient>
  <linearGradient id="shade" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".16"/><stop offset=".2" stop-color="#fff" stop-opacity=".12"/><stop offset=".7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></linearGradient>
</defs>
<path d="M102 62h96v26c0 22 62 34 62 90v${height - 220}c0 24-16 36-40 36H80c-24 0-40-12-40-36V178c0-56 62-68 62-90z" fill="url(#milk)"/>
<rect x="100" y="14" width="100" height="56" rx="9" fill="url(#cap)"/>
<path d="M112 24v38M126 24v38M140 24v38M154 24v38M168 24v38M182 24v38" stroke="#bdb7a8" stroke-width="2"/>
<rect x="40" y="${labelY}" width="220" height="${body * 0.55}" fill="#f6f2e8"/>
${back ? backLabel(labelY + body * 0.07) : `<image href="data:image/png;base64,${logo.toString('base64')}" x="56" y="${labelY + body * 0.07}" width="188" height="74"/>
<text x="150" y="${labelY + body * 0.07 + 108}" text-anchor="middle" font-family="Georgia, serif" font-size="24" fill="#144f31">Tiger Nut Drink</text>
<text x="150" y="${labelY + body * 0.07 + 136}" text-anchor="middle" font-family="Arial, sans-serif" font-size="12" fill="#144f31">dates, coconut, ginger, cinnamon</text>`}
<rect x="40" y="${labelY + body * 0.47}" width="220" height="${body * 0.08}" fill="#df8585"/>
<path d="M102 62h96v26c0 22 62 34 62 90v${height - 220}c0 24-16 36-40 36H80c-24 0-40-12-40-36V178c0-56 62-68 62-90z" fill="url(#shade)"/>
</svg>`;
};
await writeFile(path(new URL('bottle-big.svg', out)), bottle(780));
await writeFile(path(new URL('bottle-back.svg', out)), bottle(780, true));
await writeFile(path(new URL('bottle-small.svg', out)), bottle(620));
console.log('art ready');

// Round portraits of the two kids characters, from the bottle labels.
for (const [name, left, top, size] of [['face-girl', 258, 298, 188], ['face-boy', 668, 292, 188]]) {
  const circle = Buffer.from(`<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}"/></svg>`);
  await sharp(kids).extract({ left, top, width: size, height: size }).composite([{ input: circle, blend: 'dest-in' }]).png().toFile(path(new URL(`${name}.png`, out)));
}
