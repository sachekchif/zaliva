// Draws one piece of each ingredient into public/art/item-*.webp, with lit, grainy surfaces.
// Stand-ins: replace the files with real or generated photographs under the same names.
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const out = (name) => fileURLToPath(new URL(`../public/art/item-${name}.webp`, import.meta.url));

// A surface: base colour, bumps lit from the top left, then rounded shading and a soft shine.
const surface = ({ id, clip, base, dark, freq, octaves = 3, depth, seed, shine = 0.35 }) => `
  <filter id="skin-${id}" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="${octaves}" seed="${seed}" result="noise"/>
    <feDiffuseLighting in="noise" surfaceScale="${depth}" diffuseConstant="1.15" lighting-color="#fff" result="light">
      <feDistantLight azimuth="225" elevation="48"/>
    </feDiffuseLighting>
    <feBlend in="SourceGraphic" in2="light" mode="multiply" result="lit"/>
    <feComposite in="lit" in2="SourceAlpha" operator="in"/>
  </filter>
  <radialGradient id="body-${id}" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="${base}"/><stop offset="1" stop-color="${dark}"/></radialGradient>
  <radialGradient id="shine-${id}" cx=".32" cy=".24" r=".34"><stop offset="0" stop-color="#fff" stop-opacity="${shine}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  <radialGradient id="rim-${id}" cx=".45" cy=".4" r=".62"><stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></radialGradient>
  <clipPath id="clip-${id}"><path d="${clip}"/></clipPath>`;

const solid = (id, d) => `
  <path d="${d}" fill="url(#body-${id})" filter="url(#skin-${id})"/>
  <path d="${d}" fill="url(#rim-${id})"/>
  <path d="${d}" fill="url(#shine-${id})"/>`;

const svg = (w, h, defs, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs>${body}</svg>`;

// Tiger nut: a small wrinkled tuber with dark rings around it.
const nut = 'M300 74C418 66 524 168 532 300 540 428 452 530 318 536 178 542 74 448 70 316 66 180 170 82 300 74Z';
const tigernut = svg(600, 600,
  surface({ id: 'n', clip: nut, base: '#e0a45c', dark: '#8a5220', freq: '0.022 0.034', octaves: 4, depth: 6, seed: 4, shine: 0.3 }),
  `${solid('n', nut)}
  <g clip-path="url(#clip-n)" fill="none" stroke="#5c3310" stroke-linecap="round" opacity=".5">
    <path d="M60 210C170 252 420 256 545 196" stroke-width="9"/><path d="M55 330C190 380 430 378 548 316" stroke-width="12"/><path d="M96 446C210 490 400 486 500 436" stroke-width="8"/>
  </g>`);

// Date: long, glossy and creased.
const fruit = 'M96 214C150 92 330 50 470 96 566 128 584 218 520 292 436 390 250 420 142 368 74 336 64 284 96 214Z';
const date = svg(640, 460,
  surface({ id: 'd', clip: fruit, base: '#9a3f1c', dark: '#2c0d05', freq: '0.012 0.045', octaves: 3, depth: 10, seed: 9, shine: 0.55 }),
  `${solid('d', fruit)}
  <ellipse cx="505" cy="152" rx="30" ry="22" fill="#c9975a" transform="rotate(35 505 152)"/>
  <path d="M170 170C260 112 370 104 440 128" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="14" stroke-linecap="round"/>`);

// Coconut: a broken half showing the white flesh inside the hairy shell.
const shell = 'M40 214C44 396 168 500 320 500S596 396 600 214C600 120 474 60 320 60S40 120 40 214Z';
const coconut = svg(640, 540,
  `${surface({ id: 'c', clip: shell, base: '#8c5a2e', dark: '#3a2008', freq: '0.09 0.014', octaves: 4, depth: 6, seed: 2, shine: 0.15 })}
  <radialGradient id="flesh" cx=".5" cy=".62" r=".6"><stop offset="0" stop-color="#cfd3cc"/><stop offset=".5" stop-color="#f6f5ee"/><stop offset="1" stop-color="#fffef8"/></radialGradient>
  <radialGradient id="well" cx=".5" cy=".7" r=".65"><stop offset="0" stop-color="#e9ebe4"/><stop offset="1" stop-color="#a9aca2"/></radialGradient>`,
  `${solid('c', shell)}
  <ellipse cx="320" cy="212" rx="262" ry="136" fill="#4a2a0e"/>
  <ellipse cx="320" cy="214" rx="244" ry="122" fill="url(#flesh)"/>
  <ellipse cx="320" cy="226" rx="160" ry="76" fill="url(#well)"/>`);

// Ginger: a knobbly hand of root.
const root = 'M92 318C60 262 104 214 168 226 176 168 188 96 246 92 300 90 296 160 292 214 330 200 352 186 378 150 408 108 470 112 478 158 486 196 446 218 430 238 496 232 574 246 578 300 582 356 506 356 454 344 470 392 450 438 398 434 352 430 344 392 330 372 280 402 214 420 180 390 142 396 108 366 92 318Z';
const ginger = svg(640, 520,
  surface({ id: 'g', clip: root, base: '#ecc88a', dark: '#a8793c', freq: '0.02 0.03', octaves: 4, depth: 4, seed: 12, shine: 0.3 }),
  `${solid('g', root)}
  <g clip-path="url(#clip-g)" fill="none" stroke="#8a5f28" stroke-width="6" opacity=".5" stroke-linecap="round">
    <path d="M214 132q36 18 76 2M205 176q42 22 88 4M386 152q30 30 78 30M470 252q-8 46 20 88M360 390q40 4 92-14M128 244q4 54 52 92"/>
  </g>`);

// Cinnamon: two rolled quills with curled ends.
const quill = 'M70 70H560C590 70 590 170 560 170H70C40 170 40 70 70 70Z';
const end = (x) => `<ellipse cx="${x}" cy="120" rx="26" ry="50" fill="#c07a40"/>
  <path d="M${x} 82c18 8 20 66 0 76-14 7-20-12-12-26 6-11 18-6 14 6M${x} 82c-14 4-22 26-18 46" fill="none" stroke="#5a2a0c" stroke-width="6" stroke-linecap="round"/>`;
const stick = `${solid('s', quill)}
  <path d="M96 100H540M84 146H520" stroke="#3d1a06" stroke-opacity=".45" stroke-width="5"/>${end(70)}`;
const cinnamon = svg(640, 420,
  surface({ id: 's', clip: quill, base: '#b4652c', dark: '#5e2a0b', freq: '0.006 0.11', octaves: 3, depth: 6, seed: 7, shine: 0.2 }),
  `<g transform="translate(14 30) rotate(8 320 120)">${stick}</g><g transform="translate(-4 190) rotate(-9 320 120)">${stick}</g>`);

for (const [name, art] of Object.entries({ tigernut, dates: date, coconut, ginger, cinnamon })) {
  await sharp(Buffer.from(art)).trim().webp({ quality: 88, alphaQuality: 90 }).toFile(out(name));
}
console.log('ingredients drawn');
