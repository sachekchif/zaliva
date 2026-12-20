import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it } from 'vitest';
import { handleAdmin, handleCount, handleSubmit, type Db } from '../src/lib/api';

// A D1-shaped wrapper over real SQLite, so the real SQL runs in the tests.
function memoryDb(): Db {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  return {
    prepare: (sql: string) => ({
      bind: (...values: unknown[]) => ({
        run: async () => { sqlite.prepare(sql).run(...(values as never[])); },
        all: async () => ({ results: sqlite.prepare(sql).all(...(values as never[])) as never[] }),
        first: async () => (sqlite.prepare(sql).get(...(values as never[])) ?? null) as never,
      }),
    }),
  } as unknown as Db;
}
const post = (body: unknown) => new Request('https://x.test/api/submit', { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } });
const admin = (key: string | null, init: RequestInit = {}) => new Request('https://x.test/api/admin', { ...init, headers: { ...(key ? { 'x-admin-key': key } : {}), 'content-type': 'application/json' } });

const crew = { kind: 'crew', name: ' Ada ', email: 'ada@example.com', area: 'Ikeja', address: '12 Allen Avenue' };
const order = { kind: 'order', name: 'Tolu', area: 'Ikeja', phone: '0801 234 5678', items: [{ name: 'Tiger nut', sizeLabel: '600ml', qty: 3, subtotal: 7500 }], total: 7500 };
const edition = { kind: 'edition', name: 'Ife', phone: '0803 111 2222', event: 'Wedding', date: '2027-02-14', bottles: '200', notes: 'Pink labels' };
const weekly = { kind: 'weekly', name: 'Bisi', phone: '08012345678', day: 'Monday', bottles: 5, child: 'girl', address: 'Ikeja GRA' };

let db: Db;
beforeEach(() => { db = memoryDb(); });

describe('submit', () => {
  it('stores a crew request, trimmed, and says ok', async () => {
    const res = await handleSubmit(post(crew), db);
    expect(res.status).toBe(200);
    const list = await (await handleAdmin(admin('k'), db, 'k')).json() as { rows: { name: string; kind: string }[] };
    expect(list.rows[0]).toMatchObject({ kind: 'crew', name: 'Ada' });
  });
  it('stores orders, events and weekly fridge requests', async () => {
    expect((await handleSubmit(post(order), db)).status).toBe(200);
    expect((await handleSubmit(post(edition), db)).status).toBe(200);
    expect((await handleSubmit(post(weekly), db)).status).toBe(200);
  });
  it.each([
    ['unknown kind', { ...crew, kind: 'hack' }],
    ['no name', { ...crew, name: '  ' }],
    ['bad email on crew', { ...crew, email: 'nope' }],
    ['weekly without a phone', { ...weekly, phone: '' }],
    ['weekly with a bad day', { ...weekly, day: 'Sunday' }],
    ['weekly with too many bottles', { ...weekly, bottles: 500 }],
    ['order without items', { ...order, items: [] }],
    ['order without a phone', { ...order, phone: '' }],
    ['order with a phone that cannot be real', { ...order, phone: '12345' }],
    ['event request without a phone', { ...edition, phone: '' }],
  ])('refuses %s', async (_label, body) => {
    expect((await handleSubmit(post(body), db)).status).toBe(400);
  });
  it('refuses broken json and very long text', async () => {
    expect((await handleSubmit(new Request('https://x.test/api/submit', { method: 'POST', body: '{' }), db)).status).toBe(400);
    expect((await handleSubmit(post({ ...crew, name: 'a'.repeat(500) }), db)).status).toBe(400);
  });
  it('quietly drops a bot that fills the hidden field', async () => {
    const res = await handleSubmit(post({ ...crew, website: 'http://spam' }), db);
    expect(res.status).toBe(200);
    const list = await (await handleAdmin(admin('k'), db, 'k')).json() as { rows: unknown[] };
    expect(list.rows).toHaveLength(0);
  });
});

describe('owner notification', () => {
  it('sends the owner one message with who, phone, area and what they ordered', async () => {
    const sent: string[] = [];
    await handleSubmit(post(order), db, async (text) => { sent.push(text); });
    expect(sent).toHaveLength(1);
    for (const part of ['New order', 'Tolu', '0801 234 5678', 'Ikeja', '3 x Tiger nut', '7,500']) expect(sent[0]).toContain(part);
  });
  it('tells the owner an order is for Sunday pickup and needs no address, and an event needs a call back', async () => {
    const sent: string[] = [];
    await handleSubmit(post(order), db, async (text) => { sent.push(text); });
    await handleSubmit(post(edition), db, async (text) => { sent.push(text); });
    expect(sent[0]).toContain('New order for Sunday pickup');
    expect(sent[1]).toContain('New event request');
    expect(sent[1]).toContain('Wedding');
    expect(sent[1]).toContain('0803 111 2222');
  });
  it('says what a crew request and a weekly fridge need', async () => {
    const sent: string[] = [];
    await handleSubmit(post(crew), db, async (text) => { sent.push(text); });
    await handleSubmit(post(weekly), db, async (text) => { sent.push(text); });
    expect(sent[0]).toContain('New crew request');
    expect(sent[0]).toContain('ada@example.com');
    expect(sent[1]).toContain('New weekly fridge');
    expect(sent[1]).toContain('Monday');
  });
  it('still saves and says ok when the message cannot be sent', async () => {
    const res = await handleSubmit(post(order), db, async () => { throw new Error('down'); });
    expect(res.status).toBe(200);
    const list = await (await handleAdmin(admin('k'), db, 'k')).json() as { rows: unknown[] };
    expect(list.rows).toHaveLength(1);
  });
  it('sends nothing for a bot', async () => {
    const sent: string[] = [];
    await handleSubmit(post({ ...crew, website: 'x' }), db, async (text) => { sent.push(text); });
    expect(sent).toHaveLength(0);
  });
});

describe('count', () => {
  it('counts crew places per area and bottles ordered, nothing personal', async () => {
    for (const body of [crew, { ...crew, email: 'b@example.com' }, { ...crew, area: 'Yaba' }, order, order]) await handleSubmit(post(body), db);
    const body = await (await handleCount(db)).json() as { crew: Record<string, number>; bottles: number };
    expect(body.crew).toEqual({ Ikeja: 2, Yaba: 1 });
    expect(body.bottles).toBe(6);
    expect(JSON.stringify(body)).not.toContain('example.com');
  });
});

describe('admin', () => {
  it('needs the right key', async () => {
    expect((await handleAdmin(admin(null), db, 'secret')).status).toBe(401);
    expect((await handleAdmin(admin('wrong'), db, 'secret')).status).toBe(401);
    expect((await handleAdmin(admin('x'), db, undefined)).status).toBe(401);
    expect((await handleAdmin(admin('secret'), db, 'secret')).status).toBe(200);
  });
  it('marks a request done and lists newest first', async () => {
    await handleSubmit(post(crew), db);
    await handleSubmit(post(order), db);
    const patch = await handleAdmin(admin('k', { method: 'POST', body: JSON.stringify({ id: 1, status: 'done' }) }), db, 'k');
    expect(patch.status).toBe(200);
    const list = await (await handleAdmin(admin('k'), db, 'k')).json() as { rows: { id: number; status: string }[] };
    expect(list.rows.map((r) => r.id)).toEqual([2, 1]);
    expect(list.rows[1].status).toBe('done');
  });
  it('refuses a made-up status', async () => {
    await handleSubmit(post(crew), db);
    const res = await handleAdmin(admin('k', { method: 'POST', body: JSON.stringify({ id: 1, status: 'banana' }) }), db, 'k');
    expect(res.status).toBe(400);
  });
});
