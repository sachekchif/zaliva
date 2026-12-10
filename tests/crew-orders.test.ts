import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it } from 'vitest';
import { handleAdmin, handleCrew, handleShare, handleSubmit, type Db } from '../src/lib/api';

function memoryDb(): Db {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  return { prepare: (sql: string) => ({ bind: (...v: never[]) => ({
    run: async () => { sqlite.prepare(sql).run(...v); },
    all: async () => ({ results: sqlite.prepare(sql).all(...v) as never[] }),
    first: async () => (sqlite.prepare(sql).get(...v) ?? null) as never,
  }) }) } as unknown as Db;
}
const post = (body: unknown) => new Request('https://x.test/api/submit', { method: 'POST', body: JSON.stringify(body) });
const bottles = (qty: number) => [{ name: 'Tiger Nut Drink', sizeLabel: '50cl', qty, subtotal: 1 }];
const crew = { name: 'Gym Girls', purpose: 'sport', place: '1 Allen Avenue', time: 'Evening' };
const order = { kind: 'order', name: 'Ada', phone: '08012345678', items: bottles(3), total: 7500 };
const rows = async (db: Db) => ((await (await handleAdmin(new Request('https://x.test/a', { headers: { 'x-admin-key': 'k' } }), db, 'k')).json()) as any).rows;

let db: Db;
beforeEach(() => { db = memoryDb(); });
const submit = async (body: unknown) => { const res = await handleSubmit(post(body), db); return { status: res.status, ...(await res.json() as any) }; };

describe('crew orders', () => {
  it('gives the creator 10% worked out from our own prices, and a share code', async () => {
    const res = await submit({ ...order, crew });
    expect(res.status).toBe(200);
    expect(res.code).toMatch(/^[a-z0-9]{8}$/);
    expect(res.key).toMatch(/^[a-z0-9]{16}$/);
    expect((await rows(db))[0].details).toMatchObject({ discount: 600, total: 5400 });
  });
  it('refuses a crew with fewer than 3 bottles or no meeting place', async () => {
    expect((await submit({ ...order, items: bottles(2), crew })).status).toBe(400);
    expect((await submit({ ...order, crew: { ...crew, place: '' } })).status).toBe(400);
  });
  it('lets a friend join without a discount, and asks for an address only if they are elsewhere', async () => {
    const { code, key } = await submit({ ...order, crew });
    const friend = { ...order, name: 'Bisi Ola', phone: '08099999999', items: bottles(1), total: 2500 };
    expect((await submit({ ...friend, join: code, where: 'elsewhere' })).status).toBe(400);
    expect((await submit({ ...friend, join: code, where: 'elsewhere', address: '2 Opebi' })).status).toBe(200);
    expect((await submit({ ...friend, join: code, where: 'crew' })).status).toBe(200);
    expect((await submit({ ...friend, join: 'zzzzzzzz', where: 'crew' })).status).toBe(400);
    expect((await rows(db))[0].details.discount).toBeUndefined();
    const pub = await (await handleCrew(db, new URL(`https://x.test/api/crew?c=${code}`))).json();
    expect(pub).toEqual({ ok: true, name: 'Gym Girls', purpose: 'sport', time: 'Evening' });
    const own = await (await handleCrew(db, new URL(`https://x.test/api/crew?k=${key}`))).json() as any;
    expect(own.joined).toEqual([{ name: 'Bisi', bottles: 1 }, { name: 'Bisi', bottles: 1 }]);
    expect(JSON.stringify(own)).not.toContain('080');
  });
  it('records who referred an order, and ignores a made-up code', async () => {
    const { code } = await submit(order);
    await submit({ ...order, phone: '08099999999', ref: code });
    await submit({ ...order, phone: '08077777777', ref: 'nothing1' });
    const [fake, real] = await rows(db);
    expect(real.details.ref).toBe(code);
    expect(fake.details.ref).toBeUndefined();
  });
  it('counts share clicks on the order, and lets the owner record a given discount', async () => {
    const { code } = await submit(order);
    const share = (body: string) => handleShare(new Request('https://x.test/api/share', { method: 'POST', body }), db);
    await share(code); await share(code); await share('nonsense');
    const [row] = await rows(db);
    expect(row.details.shares).toBe(2);
    const req = new Request('https://x.test/a', { method: 'POST', headers: { 'x-admin-key': 'k' }, body: JSON.stringify({ rewarded: [row.id] }) });
    expect((await handleAdmin(req, db, 'k')).status).toBe(200);
    expect((await rows(db))[0].details.rewarded).toBe(1);
  });
  it('lists only completed customers who asked for offers, one line a number', async () => {
    await submit({ ...order, offers: true });
    await submit({ ...order, name: 'Ada B', phone: '+2348012345678', offers: true });
    await submit({ ...order, name: 'Quiet', phone: '08099999999' });
    await submit({ ...order, name: 'Waiting', phone: '08077777777', offers: true });
    for (const r of await rows(db)) if (r.name !== 'Waiting') await handleAdmin(new Request('https://x.test/a', { method: 'POST', headers: { 'x-admin-key': 'k' }, body: JSON.stringify({ id: r.id, status: 'done' }) }), db, 'k');
    const get = (key: string) => handleAdmin(new Request('https://x.test/a?customers=1', { headers: { 'x-admin-key': key } }), db, 'k');
    expect((await get('wrong')).status).toBe(401);
    const { customers } = await (await get('k')).json() as any;
    expect(customers).toEqual([{ name: 'Ada B', phone: '2348012345678', orders: 2, last: expect.any(String) }]);
  });
});
