// The server side of the site: stores requests, counts the crew, lists everything for the owner.
// It only talks to a D1-shaped database, so it runs the same on Cloudflare and in the tests.
export interface Db {
  prepare(sql: string): {
    bind(...values: unknown[]): {
      run(): Promise<unknown>;
      all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
      first<T = Record<string, unknown>>(): Promise<T | null>;
    };
  };
}

import { products } from '../data/catalog';
import { normaliseNumber } from './order';
import { PAID } from './referrals';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const bad = (error: string) => json({ ok: false, error }, 400);

export const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const CHILD = ['girl', 'boy', 'both'];
export const STATUSES = ['new', 'paid', 'out', 'delivered', 'done', 'spam'];
const HOUR_LIMITS = { phone: 5, visitor: 12, textsToOwner: 40 };
// An unpaid delivery order is called expired after this long.
const EXPIRES_HOURS = 24;
export const TIMES = ['Morning', 'Afternoon', 'Evening'];
export const PURPOSES: Record<string, string> = { friends: '🥳', sport: '⚽', office: '💼', family: '🏡', wedding: '💍' };
export const CREW_MIN = 3;
export const CREW_OFF = 0.1;

// Letters and digits only, so a code survives being typed or pasted.
const randomCode = (length: number) => Array.from(crypto.getRandomValues(new Uint8Array(length)), (b) => (b % 36).toString(36)).join('');
const KINDS = ['order', 'crew', 'weekly', 'edition'];

const text = (value: unknown, max: number): string | null => {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  const clean = String(value).trim();
  return clean.length > max ? null : clean;
};
// A Nigerian mobile number once written as 234 followed by ten digits.
const phoneOk = (value: string) => /^234[789]\d{9}$/.test(normaliseNumber(value));
const emailOk = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

type Parsed = { kind: string; name: string; phone: string; email: string; area: string; address: string; details: Record<string, unknown> };

function parse(raw: Record<string, unknown>): Parsed | string {
  const kind = String(raw.kind ?? '');
  if (!KINDS.includes(kind)) return 'Unknown request';
  const name = text(raw.name, 80);
  const phone = text(raw.phone, 30);
  const email = text(raw.email, 120);
  const area = text(raw.area, 80);
  const address = text(raw.address, 200);
  if (name === null || phone === null || email === null || area === null || address === null) return 'A field is too long';
  if (!name) return 'Please add your name';
  if (email && !emailOk(email)) return 'That email does not look right';
  const base = { kind, name, phone, email, area, address };

  if (kind === 'crew') {
    if (!email) return 'Please add your email';
    const time = TIMES.includes(String(raw.time)) ? String(raw.time) : '';
    return { ...base, details: { outside: raw.outside === true, time } };
  }
  if (kind === 'weekly') {
    const day = String(raw.day ?? '');
    const bottles = Number(raw.bottles);
    const child = String(raw.child ?? '');
    if (!phoneOk(phone)) return 'Please add a phone number we can reach';
    if (!DAYS.includes(day)) return 'Please choose a delivery day';
    if (!Number.isInteger(bottles) || bottles < 1 || bottles > 30) return 'Bottles per week must be between 1 and 30';
    if (!CHILD.includes(child)) return 'Please say if it is for a girl, a boy or both';
    return { ...base, details: { day, bottles, child } };
  }
  if (kind === 'order') {
    const items = Array.isArray(raw.items) ? raw.items.slice(0, 40) : [];
    const clean = items.map((i) => {
      const row = (i ?? {}) as Record<string, unknown>;
      return { name: text(row.name, 80), sizeLabel: text(row.sizeLabel, 40), qty: Number(row.qty), subtotal: Number(row.subtotal) };
    });
    if (!clean.length || clean.some((i) => !i.name || !Number.isInteger(i.qty) || i.qty < 1 || i.qty > 200)) return 'Your basket is empty';
    if (!phoneOk(phone)) return 'Please add a phone number we can reach';
    const delivery = text(raw.delivery, 40) ?? '';
    const details: Record<string, unknown> = { items: clean, total: Number(raw.total) || 0, delivery };
    if (raw.mode === 'deliver' && !raw.crew && !raw.join) {
      if (address.length < 8) return 'Please add your delivery address';
      details.mode = 'deliver';
    }
    const count = clean.reduce((sum, i) => sum + i.qty, 0);
    if (raw.crew) {
      const c = raw.crew as Record<string, unknown>;
      const crewName = text(c.name, 40);
      const place = text(c.place, 200);
      const purpose = String(c.purpose);
      const time = String(c.time);
      if (count < CREW_MIN) return `A crew starts at ${CREW_MIN} bottles`;
      if (!crewName || !place || !Object.hasOwn(PURPOSES, purpose) || !TIMES.includes(time)) return 'Please finish your crew details';
      // The discount comes from our own prices, never from what the browser sent.
      let full = 0;
      for (const i of clean) {
        const price = products.find((p) => p.name === i.name)?.sizes.find((z) => z.label === i.sizeLabel)?.price;
        if (!price) return 'One of those drinks is no longer available';
        full += price * i.qty;
      }
      const discount = Math.round(full * CREW_OFF);
      Object.assign(details, { crew: { name: crewName, purpose, place, time }, discount, total: full - discount, delivery: '' });
    } else if (raw.join) {
      const where = raw.where === 'elsewhere' ? 'elsewhere' : 'crew';
      if (where === 'elsewhere' && !address) return 'Please add your delivery address';
      Object.assign(details, { join: String(raw.join), where });
    }
    if (typeof raw.ref === 'string') details.ref = raw.ref;
    // Promotions only go to people who asked for them.
    if (raw.offers === true) details.offers = 1;
    return { ...base, details };
  }
  if (!phoneOk(phone)) return 'Please add a phone number we can reach';
  const event = text(raw.event, 120);
  const date = text(raw.date, 40);
  const bottles = text(raw.bottles, 20);
  const notes = text(raw.notes, 600);
  if (event === null || date === null || bottles === null || notes === null) return 'A field is too long';
  return { ...base, details: { event, date, bottles, notes } };
}

const naira = (n: number) => 'N' + n.toLocaleString('en-NG');

// The message the owner gets on their phone.
function ownerText(p: Parsed): string {
  const d = p.details as Record<string, any>;
  const who = [`Name: ${p.name}`, p.phone && `Phone: ${p.phone}`, p.email && `Email: ${p.email}`, p.area && `Area: ${p.area}`, p.address && `Address: ${p.address}`].filter(Boolean);
  const lines: string[] = [];
  if (p.kind === 'order') {
    lines.push(d.crew ? 'New crew order' : d.join ? 'A friend joined a crew' : d.mode === 'deliver' ? 'New delivery order (delivery cost applies)' : 'New order for Sunday pickup', ...d.items.map((i: any) => `${i.qty} x ${i.name} (${i.sizeLabel})`), `Total: ${naira(d.total)}`);
    if (d.crew) lines.push(`Crew: ${d.crew.name} (10% off: ${naira(d.discount)})`, `Meet: ${d.crew.place}, ${d.crew.time}`, 'Delivery cost applies');
    if (d.join) lines.push(d.where === 'elsewhere' ? 'Deliver separately. Delivery cost applies' : 'With the crew');
    if (d.delivery) lines.push(`Delivery: ${d.delivery}`);
    if (d.ref) lines.push('Came from a referral link');
  }
  else if (p.kind === 'weekly') lines.push('New weekly fridge request', `${d.bottles} bottles every ${d.day}`, `For: ${d.child === 'both' ? 'a girl and a boy' : 'a ' + d.child}`);
  else if (p.kind === 'crew') lines.push('New crew request', d.outside ? 'Outside our areas for now' : 'In our area', ...(d.time ? [`Available: ${d.time}`] : []));
  else lines.push('New event request', [d.event, d.date, d.bottles && d.bottles + ' bottles', d.notes].filter(Boolean).join(' | '));
  return [...lines, ...who].join(String.fromCharCode(10));
}

export async function handleSubmit(req: Request, db: Db, notify?: (text: string) => Promise<void>): Promise<Response> {
  let raw: Record<string, unknown>;
  try { raw = await req.json(); } catch { return bad('That did not arrive properly'); }
  if (!raw || typeof raw !== 'object') return bad('That did not arrive properly');
  if (typeof raw.website === 'string' && raw.website.trim()) return json({ ok: true }); // hidden field: only bots fill it
  const parsed = parse(raw);
  if (typeof parsed === 'string') return bad(parsed);
  const d = parsed.details;
  // Limits: one phone, and one visitor, can only send so much in an hour.
  const visitor = await who(req);
  const pn = normaliseNumber(parsed.phone);
  const recent = (field: string, value: string) => db.prepare(`SELECT COUNT(*) AS n FROM submissions WHERE created_at > datetime('now', '-1 hour') AND json_extract(details, '$.${field}') = ?`).bind(value).first<{ n: number }>();
  if (pn && ((await recent('pn', pn))?.n ?? 0) >= HOUR_LIMITS.phone) return json({ ok: false, error: 'That is a lot of requests from one number. Please try again later.' }, 429);
  if (((await recent('iph', visitor))?.n ?? 0) >= HOUR_LIMITS.visitor) return json({ ok: false, error: 'Too many requests from here. Please try again later.' }, 429);
  d.iph = visitor;
  if (pn) d.pn = pn;
  const extra: { code?: string; key?: string } = {};
  if (parsed.kind === 'order') {
    if (d.join && !(await findCrew(db, 'code', String(d.join)))) return bad('That crew link is not valid any more');
    if (d.ref && !(await db.prepare("SELECT id FROM submissions WHERE json_extract(details, '$.code') = ?").bind(d.ref).first())) delete d.ref;
    d.code = extra.code = randomCode(8);
    if (d.crew) d.key = extra.key = randomCode(16);
  }
  await db.prepare('INSERT INTO submissions (kind, name, phone, email, area, address, details) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(parsed.kind, parsed.name, parsed.phone, parsed.email, parsed.area, parsed.address, JSON.stringify(parsed.details)).run();
  // During a flood everything is still saved, but her phone is left alone.
  const total = await db.prepare("SELECT COUNT(*) AS n FROM submissions WHERE created_at > datetime('now', '-1 hour')").bind().first<{ n: number }>();
  if ((total?.n ?? 0) > HOUR_LIMITS.textsToOwner) return json({ ok: true, ...extra });
  try { await notify?.(ownerText(parsed)); } catch { /* the request is saved; the desk still shows it */ }
  return json({ ok: true, ...extra });
}

// A short fingerprint of the visitor's address, so nothing identifying is stored.
async function who(req: Request) {
  const ip = req.headers.get('cf-connecting-ip') ?? 'unknown';
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip + 'zaliva'));
  return [...new Uint8Array(hash).slice(0, 8)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

const findCrew = (db: Db, by: 'code' | 'key', value: string) =>
  db.prepare(`SELECT details FROM submissions WHERE kind = 'order' AND status != 'spam' AND json_extract(details, '$.crew.name') IS NOT NULL AND json_extract(details, '$.${by}') = ?`)
    .bind(value).first<{ details: string }>();

// A friend with the share code sees the crew's name and time. The creator's private key also lists who joined:
// first names and bottle counts only, never numbers or addresses.
export async function handleCrew(db: Db, url: URL): Promise<Response> {
  const key = url.searchParams.get('k');
  const row = await findCrew(db, key ? 'key' : 'code', key ?? url.searchParams.get('c') ?? '');
  if (!row) return json({ ok: false, error: 'That crew link is not valid any more' }, 404);
  const { crew, code } = JSON.parse(row.details);
  const info = { ok: true, name: crew.name, purpose: crew.purpose, time: crew.time };
  if (!key) return json(info);
  const found = await db.prepare("SELECT name, details FROM submissions WHERE kind = 'order' AND status != 'spam' AND json_extract(details, '$.join') = ? ORDER BY id")
    .bind(code).all<{ name: string; details: string }>();
  const joined = found.results.map((r) => ({ name: r.name.split(' ')[0], bottles: (JSON.parse(r.details).items as { qty: number }[]).reduce((n, i) => n + i.qty, 0) }));
  return json({ ...info, code, joined });
}

// Public numbers only: how many have joined each area, how many bottles are spoken for.
export async function handleCount(db: Db): Promise<Response> {
  const crew = await db.prepare("SELECT area, COUNT(*) AS n FROM submissions WHERE kind = 'crew' AND status != 'spam' GROUP BY area").bind().all<{ area: string; n: number }>();
  const sold = await db.prepare("SELECT COALESCE(SUM(json_extract(i.value, '$.qty')), 0) AS n FROM submissions s, json_each(s.details, '$.items') i WHERE s.kind = 'order' AND s.status != 'spam'").bind().first<{ n: number }>();
  const response = json({ crew: Object.fromEntries(crew.results.map((r) => [r.area, r.n])), bottles: sold?.n ?? 0 });
  response.headers.set('cache-control', 'public, max-age=30');
  return response;
}

function sameKey(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

// One tap of "share referral link", counted on the order the link belongs to.
export async function handleShare(req: Request, db: Db): Promise<Response> {
  const code = (await req.text()).slice(0, 8);
  if (/^[a-z0-9]{8}$/.test(code)) {
    await db.prepare("UPDATE submissions SET details = json_set(details, '$.shares', COALESCE(json_extract(details, '$.shares'), 0) + 1) WHERE kind = 'order' AND json_extract(details, '$.code') = ?").bind(code).run();
  }
  return json({ ok: true });
}

// Everyone with a completed order who asked for offers, one line a number, oldest first so the latest name wins.
async function customers(db: Db) {
  const people = new Map<string, { name: string; phone: string; orders: number; last: string }>();
  const asked = await db.prepare("SELECT phone FROM submissions WHERE kind = 'order' AND status != 'spam' AND json_extract(details, '$.offers') = 1").bind().all<{ phone: string }>();
  const yes = new Set(asked.results.map((r) => normaliseNumber(r.phone)));
  const done = await db.prepare("SELECT name, phone, created_at FROM submissions WHERE kind = 'order' AND status IN ('paid', 'out', 'delivered', 'done') ORDER BY id").bind().all<{ name: string; phone: string; created_at: string }>();
  for (const r of done.results) {
    const phone = normaliseNumber(r.phone);
    if (yes.has(phone)) people.set(phone, { name: r.name, phone, orders: (people.get(phone)?.orders ?? 0) + 1, last: r.created_at });
  }
  return [...people.values()];
}

// What a customer sees for their own orders: a first name, the items and where it has got to. Nothing else.
export async function handleTrack(db: Db, url: URL): Promise<Response> {
  const codes = (url.searchParams.get('c') ?? '').split(',').filter((c) => /^[a-z0-9]{8}$/.test(c)).slice(0, 10);
  if (!codes.length) return json({ ok: true, orders: [] });
  const found = await db.prepare(`SELECT name, status, details, created_at FROM submissions WHERE kind = 'order' AND status != 'spam' AND json_extract(details, '$.code') IN (${codes.map(() => '?').join(',')}) ORDER BY id DESC`)
    .bind(...codes).all<{ name: string; status: string; details: string; created_at: string }>();
  const orders = found.results.map((r) => {
    const d = JSON.parse(r.details);
    const mode = d.crew ? 'crew' : d.join ? 'join' : d.mode ?? 'pickup';
    const age = (Date.now() - Date.parse(r.created_at.replace(' ', 'T') + 'Z')) / 3_600_000;
    const status = r.status === 'new' && mode === 'deliver' && age > EXPIRES_HOURS ? 'expired' : r.status;
    return { code: d.code, name: r.name.split(' ')[0], mode, status, total: d.total, items: d.items, when: r.created_at, ...(status === 'out' && d.track ? { link: d.track } : {}) };
  });
  return json({ ok: true, orders });
}

export async function handleAdmin(req: Request, db: Db, key: string | undefined): Promise<Response> {
  const given = req.headers.get('x-admin-key') ?? '';
  // Too many wrong guesses from one place locks that place out for a while, even with the right key.
  const visitor = await who(req);
  const failures = await db.prepare("SELECT COUNT(*) AS n FROM admin_failures WHERE visitor = ? AND at > datetime('now', '-15 minutes')").bind(visitor).first<{ n: number }>().catch(() => null);
  if ((failures?.n ?? 0) >= 8) return json({ ok: false, error: 'Too many wrong keys. Try again in a few minutes.' }, 429);
  if (!key || !given || !sameKey(given, key)) {
    await db.prepare('CREATE TABLE IF NOT EXISTS admin_failures (visitor TEXT, at TEXT DEFAULT (datetime(\'now\')))').bind().run();
    await db.prepare('INSERT INTO admin_failures (visitor) VALUES (?)').bind(visitor).run();
    return json({ ok: false, error: 'Wrong key' }, 401);
  }
  if (req.method === 'POST') {
    let body: { id?: unknown; status?: unknown; rewarded?: unknown; link?: unknown };
    try { body = await req.json(); } catch { return bad('That did not arrive properly'); }
    if (Array.isArray(body.rewarded)) {
      for (const id of body.rewarded.slice(0, 100).map(Number).filter(Number.isInteger)) {
        await db.prepare("UPDATE submissions SET details = json_set(details, '$.rewarded', 1) WHERE id = ?").bind(id).run();
      }
      return json({ ok: true });
    }
    if (!STATUSES.includes(String(body.status)) || !Number.isInteger(Number(body.id))) return bad('Unknown status');
    // The rider's share link has to be a plain web address, so nobody can plant a script in a link.
    if (body.link !== undefined && body.link !== '') {
      if (!/^https?:\/\/[^\s]{4,290}$/i.test(String(body.link))) return bad('That link does not look right');
      await db.prepare("UPDATE submissions SET details = json_set(details, '$.track', ?) WHERE id = ?").bind(String(body.link), Number(body.id)).run();
    }
    await db.prepare('UPDATE submissions SET status = ? WHERE id = ?').bind(String(body.status), Number(body.id)).run();
    return json({ ok: true });
  }
  if (new URL(req.url).searchParams.has('customers')) return json({ ok: true, customers: await customers(db) });
  const rows = await db.prepare('SELECT id, kind, name, phone, email, area, address, details, status, created_at FROM submissions ORDER BY id DESC LIMIT 500').bind().all();
  return json({ ok: true, rows: rows.results.map((r) => { const { iph, pn, ...details } = JSON.parse(String(r.details || '{}')); return { ...r, details }; }) });
}
