// A bottle modelled in the browser, with its ingredients circling it.
// One fixed canvas serves both screens; the bottle follows the empty "slots" the page layout leaves for it.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ringPoint, travel, turnTo } from './stage';

const TALL = 6.45; // bottle height when its radius is 1
// [radius, height] from the base to the neck.
const SHAPE: [number, number][] = [
  [0, 0.12], [0.55, 0.05], [0.82, 0], [0.95, 0.07], [1, 0.28], [1, 0.5], [0.975, 0.58], [1, 0.68],
  [1, 1.7], [0.985, 1.82], [1, 1.94], [1, 4.0], [0.995, 4.3], [0.96, 4.65], [0.87, 4.98],
  [0.72, 5.28], [0.58, 5.47], [0.5, 5.6], [0.48, 5.8], [0.57, 5.84], [0.57, 5.92], [0.48, 5.96], [0.48, 6.05],
];
const FILL = 5.34; // where the drink stops
const LABEL = { bottom: 1.98, top: 3.86 };
const FRONT = Math.PI * 0.36; // ring angle of the picked ingredient: near, and towards the words
// Where the pieces float on the opening screen: [across, up] as shares of the window, size as a share of its height, soft focus.
const FLOAT: [number, number, number, boolean?][] = [
  [-0.17, 0.08, 0.2], [0.22, -0.1, 0.27], [-0.4, 0.2, 0.3, true], [0.31, 0.2, 0.17], [-0.1, -0.34, 0.13],
  [0.42, -0.08, 0.24, true], [-0.3, -0.06, 0.15], [0.12, -0.37, 0.19], [-0.27, 0.3, 0.12], [0.19, 0.31, 0.12],
];

const radiusAt = (y: number) => {
  for (let i = 1; i < SHAPE.length; i++) {
    const [r1, y1] = SHAPE[i - 1];
    const [r2, y2] = SHAPE[i];
    if (y >= y1 && y <= y2 && y2 > y1) return r1 + ((r2 - r1) * (y - y1)) / (y2 - y1);
  }
  return 1;
};
const lathe = (points: [number, number][], inset: number) =>
  new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r * inset, y)), 96);

const picture = (src: string) => new Promise<HTMLImageElement>((done, failed) => {
  const img = new Image();
  img.onload = () => done(img);
  img.onerror = failed;
  img.src = src;
});

// The label, drawn flat: the front a quarter of the way round, the back three quarters.
async function labelArt() {
  const logo = await picture('/art/logo.png');
  await Promise.all([document.fonts.load('500 64px Inter'), document.fonts.load('600 64px Inter')]).catch(() => {});
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 636;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f5f0e1';
  g.fillRect(0, 0, c.width, c.height);
  const wide = 600;
  g.drawImage(logo, 512 - wide / 2, 74, wide, (wide * logo.height) / logo.width);
  g.textAlign = 'center';
  g.fillStyle = '#17503a';
  g.font = '500 56px Inter, sans-serif';
  g.fillText('Tiger Nut Drink', 512, 440);
  g.font = '600 60px Inter, sans-serif';
  g.fillText('Inside', 1536, 120);
  g.font = '500 40px Inter, sans-serif';
  ['Tiger nuts', 'Dates', 'Coconut', 'Ginger', 'Cinnamon'].forEach((line, i) => g.fillText(line, 1536, 200 + i * 62));
  g.font = '400 28px Inter, sans-serif';
  g.fillText('Shake well. Keep cold.', 1536, 520);
  g.fillStyle = '#ee9fa7';
  g.fillRect(0, 556, c.width, 30);
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

// The drink: warm cream, settling a shade deeper towards the base, with a fine grain.
function creamArt() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const g = c.getContext('2d')!;
  const fade = g.createLinearGradient(0, 0, 0, 512);
  fade.addColorStop(0, '#e6d4ae');
  fade.addColorStop(0.5, '#dcc597');
  fade.addColorStop(1, '#c9ad7c');
  g.fillStyle = fade;
  g.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = i % 2 ? 'rgba(255,248,230,.10)' : 'rgba(120,90,45,.07)';
    g.fillRect((i * 97) % 256, (i * 389) % 512, 2, 2);
  }
  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Light caught along the curved edges: this is what makes clear plastic read as there.
const edgeShine = () => new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  vertexShader: 'varying vec3 n; varying vec3 v; void main(){ vec4 p = modelViewMatrix * vec4(position,1.0); n = normalize(normalMatrix * normal); v = -p.xyz; gl_Position = projectionMatrix * p; }',
  fragmentShader: 'varying vec3 n; varying vec3 v; void main(){ float f = 1.0 - abs(dot(normalize(n), normalize(v))); gl_FragColor = vec4(vec3(0.86, 0.94, 1.0), pow(f, 3.2) * 0.72); }',
});

function bottle(label: THREE.Texture) {
  const group = new THREE.Group();

  const drinkShape: [number, number][] = [...SHAPE.filter(([, y]) => y < FILL), [radiusAt(FILL), FILL], [0, FILL]];
  group.add(new THREE.Mesh(lathe(drinkShape, 0.972), new THREE.MeshPhysicalMaterial({
    map: creamArt(), roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.8,
  })));

  // The clear plastic: barely there, but it takes the highlights.
  const plastic = new THREE.Mesh(lathe(SHAPE, 1.004), new THREE.MeshPhysicalMaterial({
    color: '#ffffff', transparent: true, opacity: 0.17, roughness: 0.03, metalness: 0, clearcoat: 1, envMapIntensity: 2.4, side: THREE.FrontSide, depthWrite: false,
  }));
  plastic.renderOrder = 2;
  group.add(plastic);
  const shine = new THREE.Mesh(lathe(SHAPE, 1.02), edgeShine());
  shine.renderOrder = 4;
  group.add(shine);

  const wrap = new THREE.Mesh(
    new THREE.CylinderGeometry(1.012, 1.012, LABEL.top - LABEL.bottom, 128, 1, true, -Math.PI / 2),
    new THREE.MeshStandardMaterial({ map: label, roughness: 0.78, envMapIntensity: 0.75 }),
  );
  wrap.position.y = (LABEL.top + LABEL.bottom) / 2;
  group.add(wrap);

  // A ribbed white cap.
  const white = new THREE.MeshStandardMaterial({ color: '#f7f7f4', roughness: 0.34 });
  const side = new THREE.CylinderGeometry(0.575, 0.585, 0.5, 240, 1, true);
  const at = side.attributes.position;
  for (let i = 0; i < at.count; i++) {
    const swell = 1 + 0.018 * Math.max(-0.4, Math.sin(Math.atan2(at.getX(i), at.getZ(i)) * 60));
    at.setX(i, at.getX(i) * swell);
    at.setZ(i, at.getZ(i) * swell);
  }
  side.computeVertexNormals();
  const cap = new THREE.Mesh(side, white);
  cap.position.y = 6.27;
  const lid = new THREE.Mesh(lathe([[0.575, 6.5], [0.55, 6.55], [0.5, 6.565], [0, 6.57]], 1), white);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.575, 0.03, 12, 96), white);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 6.02;
  group.add(cap, lid, ring);

  // Cold drops, scattered by a fixed rule so every visit looks the same.
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), new THREE.MeshPhysicalMaterial({
    color: '#ffffff', transparent: true, opacity: 0.34, roughness: 0, clearcoat: 1, envMapIntensity: 3, depthWrite: false,
  }), 420);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < drops.count; i++) {
    const y = 0.35 + random() * 5.05;
    const turn = random() * Math.PI * 2;
    const onLabel = y > LABEL.bottom - 0.03 && y < LABEL.top + 0.03;
    const r = onLabel ? 1.016 : radiusAt(y) * 1.006;
    const size = (0.008 + random() ** 4 * 0.05) * (onLabel ? 0.55 : 1);
    dummy.position.set(Math.sin(turn) * r, y, Math.cos(turn) * r);
    dummy.rotation.set(0, turn, 0);
    dummy.scale.set(size, size * (1 + random() * 0.6), size * 0.55);
    dummy.updateMatrix();
    drops.setMatrixAt(i, dummy.matrix);
  }
  drops.renderOrder = 3;
  group.add(drops);

  group.children.forEach((child) => (child.position.y -= TALL / 2));
  // Instances carry their own positions, so the mesh itself is what moves down.
  const pivot = new THREE.Group();
  pivot.add(group);
  return pivot;
}

// A soft-focus copy of a picture, for pieces meant to feel nearer or farther than the bottle.
function textures(img: HTMLImageElement) {
  const sharp = new THREE.Texture(img);
  const c = document.createElement('canvas');
  const edge = 30;
  c.width = img.width + edge * 2;
  c.height = img.height + edge * 2;
  const g = c.getContext('2d')!;
  g.filter = 'blur(11px)';
  g.drawImage(img, edge, edge);
  const soft = new THREE.CanvasTexture(c);
  for (const t of [sharp, soft]) {
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
  }
  return { sharp, soft, aspect: img.width / img.height };
}

export async function startStage(canvas: HTMLCanvasElement) {
  const long = canvas.closest<HTMLElement>('.long')!;
  const heroSlot = long.querySelector<HTMLElement>('[data-slot="hero"]')!;
  const diveSlot = long.querySelector<HTMLElement>('[data-slot="dive"]')!;
  const dive = long.querySelector<HTMLElement>('#dive')!;
  const names = canvas.dataset.ring!.split(',');
  const words = [...long.querySelectorAll<HTMLElement>('#hero [data-fade]')];
  const pointer = dive.querySelector<SVGSVGElement>('[data-pointer]');
  const growth = names.map(() => 1);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  const studio = new THREE.PMREMGenerator(renderer);
  scene.environment = studio.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.58;
  const key = new THREE.DirectionalLight('#fff1da', 2.1);
  key.position.set(-1.4, 1, 1.1);
  const rim = new THREE.DirectionalLight('#bfe4ff', 2.2);
  rim.position.set(1.6, 0.3, -0.9);
  scene.add(key, rim);
  const camera = new THREE.PerspectiveCamera(30, 1, 10, 20000);

  const [label, ...images] = await Promise.all([labelArt(), ...names.slice(0, 5).map((n) => picture(`/art/item-${n}.webp`))]);
  const made = images.map(textures);
  const hero = bottle(label as THREE.Texture);
  scene.add(hero);
  const pieces = names.map((name, i) => {
    const art = made[names.indexOf(name)];
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: art.sharp, transparent: true, depthWrite: false, toneMapped: false }));
    sprite.material.rotation = [0.2, -0.3, 0.1, -0.15, 0.35, -0.25, 0.25, -0.1, 0.4, -0.35][i];
    sprite.renderOrder = 5;
    scene.add(sprite);
    return { sprite, art };
  });

  let width = 0;
  let height = 0;
  const size = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.position.z = height / 2 / Math.tan((camera.fov * Math.PI) / 360);
    camera.updateProjectionMatrix();
  };
  size();
  addEventListener('resize', size);

  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let picked = 0;
  let turn = turnTo(0, 0, names.length, FRONT);
  let goal = turn;
  addEventListener('zaliva:pick', (e) => {
    picked = (e as CustomEvent<number>).detail;
    goal = turnTo(turn, picked, names.length, FRONT);
  });

  // The visitor can take the bottle and spin it.
  let spin = 0;
  let momentum = 0;
  let held: number | null = null;
  let lean = 0;
  addEventListener('pointermove', (e) => {
    lean = e.clientX / innerWidth - 0.5;
    if (held === null) return;
    momentum = (e.clientX - held) * 0.012;
    spin += momentum;
    held = e.clientX;
  });
  for (const slot of [heroSlot, diveSlot]) slot.addEventListener('pointerdown', (e) => { held = e.clientX; momentum = 0; });
  for (const end of ['pointerup', 'pointercancel']) addEventListener(end, () => (held = null));

  // Layout boxes in canvas terms: origin in the middle, y upwards.
  const box = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2 - width / 2, y: height / 2 - (r.top + r.height / 2), h: r.height };
  };
  const mix = THREE.MathUtils.lerp;
  let last = performance.now();
  let clock = 0;

  const draw = (now: number) => {
    const step = Math.min(0.05, (now - last) / 1000);
    last = now;
    const still = calm.matches;
    if (!still) clock += step;
    const p = travel(scrollY, dive.offsetTop);
    const e = p * p * (3 - 2 * p);
    const a = box(heroSlot);
    for (const w of words) w.style.opacity = String(Math.max(0, 1 - p * 2.4));
    const b = box(diveSlot);
    const x = mix(a.x, b.x, e);
    const y = mix(a.y, b.y, e) + (still ? 0 : Math.sin(clock * 0.9) * 7);
    const tall = mix(a.h, b.h, e);

    turn += (goal - turn) * (still ? 1 : Math.min(1, step * 3.2));
    if (held === null) {
      spin += momentum;
      momentum *= 0.92;
      // Left alone, it comes back to show its face (the nearest whole turn).
      if (Math.abs(momentum) < 0.004) spin += (Math.round(spin / (Math.PI * 2)) * Math.PI * 2 - spin) * Math.min(1, step * 1.6);
    }

    hero.position.set(x, y, 0);
    hero.scale.setScalar(tall / (TALL + 0.15));
    hero.rotation.set(Math.sin(p * Math.PI) * 0.34 + 0.04, 0, mix(-0.3, 0, e));
    // One full turn on the way down, so the back of the label comes past.
    hero.children[0].rotation.y = spin + e * Math.PI * 2 + Math.atan2(-x, camera.position.z) + (still ? 0 : Math.sin(clock * 0.5) * 0.13 + lean * 0.24);

    // The ring fits the narrow column the bottle stands in.
    const rx = Math.min(b.h * 0.4, diveSlot.parentElement!.clientWidth * 0.4);
    const narrow = width < 760 ? 0.62 : 1;
    pieces.forEach(({ sprite, art }, i) => {
      const float = FLOAT[i];
      const around = ringPoint(turn + (i * Math.PI * 2) / names.length, rx, b.h * 0.085, b.h * 0.4);
      const near = (around.z / (b.h * 0.4) + 1) / 2; // 0 at the back, 1 at the front
      // The one being described comes forward and grows.
      growth[i] += ((i === picked ? 1.9 : 1) - growth[i]) * (still ? 1 : Math.min(1, step * 4));
      const ringSize = tall * (0.08 + 0.016 * near) * growth[i];
      const from = float
        ? { x: float[0] * width, y: (narrow < 1 && i === 2 ? -0.17 : float[1]) * height + (still ? 0 : Math.sin(clock * 0.7 + i * 2) * 12), z: float[3] ? 140 : -80, s: float[2] * height * narrow }
        : { x: x + around.x * 1.6, y: y - b.h * 0.2, z: -400, s: ringSize };
      sprite.position.set(mix(from.x, x + around.x, e), mix(from.y, y - b.h * 0.24 + around.y, e), mix(from.z, around.z, e));
      const s = mix(from.s, ringSize, e);
      const soft = e < 0.5 ? !!float?.[3] : near < 0.25;
      const map = soft ? art.soft : art.sharp;
      if (sprite.material.map !== map) sprite.material.map = map;
      // The longest side takes the size, so wide and round things weigh the same.
      sprite.scale.set(art.aspect >= 1 ? s * 1.15 : s * art.aspect, art.aspect >= 1 ? (s * 1.15) / art.aspect : s, 1);
      sprite.material.opacity = float ? 1 : e;
      sprite.material.color.setScalar(mix(1, i === picked ? 1 : 0.55 + 0.45 * near, e));
    });
    const front = pieces[picked]?.sprite;
    if (pointer && front) {
      // A line from the ingredient on the bottle to its words, redrawn as everything turns.
      const here = dive.getBoundingClientRect();
      const text = dive.querySelector<HTMLElement>('li.on .words');
      if (text) {
        const spot = front.position.clone().project(camera);
        const x1 = ((spot.x + 1) / 2) * width - here.left;
        const y1 = ((1 - spot.y) / 2) * height - here.top;
        const t = text.getBoundingClientRect();
        const ex = t.left - here.left - 22;
        const ey = t.top - here.top - 10;
        const line = pointer.querySelector('path')!;
        line.setAttribute('d', `M${x1} ${y1} L${ex} ${ey} H${t.right - here.left}`);
        pointer.querySelector('circle')!.setAttribute('transform', `translate(${x1} ${y1})`);
        pointer.style.opacity = String(Math.max(0, (e - 0.85) / 0.15));
      }
    }
    renderer.render(scene, camera);
  };

  new IntersectionObserver(([seen]) => {
    canvas.style.visibility = seen.isIntersecting ? 'visible' : 'hidden';
    last = performance.now();
    renderer.setAnimationLoop(seen.isIntersecting ? draw : null);
  }).observe(long);
  draw(performance.now());
  document.documentElement.classList.add('has-3d');
}
