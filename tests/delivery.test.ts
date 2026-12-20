import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { beforeEach, describe, expect, it } from 'vitest';
import { handleAdmin, handleSubmit, handleTrack, type Db } from '../src/lib/api';

function memoryDb(): Db {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
  return { prepare: (sql: string) => ({ bind: (...v: never[]) => ({
    run: async () => { sqlite.prepare(sql).run(...v); },
    all: async () => ({ results: sqlite.prepare(sql).all(...v) as never[] }),
    first: async () => (sqlite.prepare(sql).get(...v) ?? null) as never,
  }) }) } as unknown as Db;
}
let db: Db;
let n = 0;
beforeEach(() => { db = memoryDb(); n = 0; });

const items = [{ name: 'Tiger Nut Drink', sizeLabel: '50cl', qty: 2, subtotal: 4000 }];
const phone = () => '0801000' + String(1000 + n++);
const send = (body: object, ip = '1.1.1.1', notify?: (t: string) => Promise<void>) =>
  handleSubmit(new Request('https://x.test/api/submit', { method: 'POST', headers: { 'cf-connecting-ip': ip }, body: JSON.stringify(body) }), db, notify);
const order = (extra: object = {}) => ({ kind: 'order', name: 'Ada Obi', phone: phone(), items, total: 4000, ...extra });
const admin = (body: object | null, key = 'k', ip = '9.9.9.9') =>
  handleAdmin(new Request('https://x.test/api/admin', { method: body ? 'POST' : 'GET', headers: { 'x-admin-key': key, 'cf-connecting-ip': ip }, body: body ? JSON.stringify(body) : undefined }), db, 'k');
const rows = async () => ((await (await admin(null)).json()) as any).rows;
const track = async (codes: string[]) => (await (await handleTrack(db, new URL(`https://x.test/api/track?c=${codes.join(',')}`))).json()) as any;

describe('delivery orders', () => {
  it('need an address in Lagos-sized detail, and say so to the owner', async () => {
    expect((await send(order({ mode: 'deliver' }))).status).toBe(400);
    const sent: string[] = [];
    const res = await send(order({ mode: 'deliver', address: '12 Allen Avenue, Ikeja' }), '1.1.1.1', async (t) => { sent.push(t); });
    expect(res.status).toBe(200);
    expect(sent[0]).toContain('New delivery order');
    expect(sent[0]).toContain('Allen Avenue');
  });
});

describe('limits', () => {
  it('stop one phone placing more than 5 an hour, and one visitor more than 12', async () => {
    const same = phone();
    for (let i = 0; i < 5; i++) expect((await send(order({ phone: same }), `2.2.2.${i}`)).status).toBe(200);
    expect((await send(order({ phone: same }), '2.2.2.9')).status).toBe(429);
    for (let i = 0; i < 12; i++) expect((await send(order(), '3.3.3.3')).status).toBe(200);
    expect((await send(order(), '3.3.3.3')).status).toBe(429);
  });
  it('keep saving but stop texting the owner during a flood', async () => {
    const sent: string[] = [];
    for (let i = 0; i < 45; i++) await send(order(), `4.4.${i}.1`, async (t) => { sent.push(t); });
    expect(sent.length).toBeLessThan(45);
    expect((await rows()).length).toBe(45);
  });
  it('lock the admin page after too many wrong keys, even for the right key', async () => {
    for (let i = 0; i < 8; i++) expect((await admin(null, 'wrong')).status).toBe(401);
    expect((await admin(null, 'wrong')).status).toBe(429);
    expect((await admin(null, 'k')).status).toBe(429);
    expect((await admin(null, 'k', '8.8.8.8')).status).toBe(200);
  });
});

describe('tracking', () => {
  it('shows a first name and the status, never a phone or address, and only for codes it is given', async () => {
    const { code } = await (await send(order({ mode: 'deliver', address: '12 Allen Avenue, Ikeja' }))).json() as any;
    await send(order());
    const [mine] = (await track([code])).orders;
    expect(mine).toMatchObject({ code, name: 'Ada', status: 'new', mode: 'deliver', total: 4000 });
    expect(JSON.stringify(mine)).not.toMatch(/0801|Allen/);
    expect((await track([code])).orders).toHaveLength(1);
    expect((await track(['zzzzzzzz'])).orders).toEqual([]);
  });
  it('moves through paid, out for delivery and delivered, and the rider link only shows while out', async () => {
    const { code } = await (await send(order({ mode: 'deliver', address: '12 Allen Avenue, Ikeja' }))).json() as any;
    const id = (await rows())[0].id;
    expect((await admin({ id, status: 'paid' })).status).toBe(200);
    expect((await track([code])).orders[0].status).toBe('paid');
    expect((await admin({ id, status: 'out', link: 'javascript:alert(1)' })).status).toBe(400);
    expect((await admin({ id, status: 'out', link: 'https://indrive.com/share/abc' })).status).toBe(200);
    expect((await track([code])).orders[0]).toMatchObject({ status: 'out', link: 'https://indrive.com/share/abc' });
    await admin({ id, status: 'delivered' });
    expect((await track([code])).orders[0].link).toBeUndefined();
  });
  it('calls a delivery order nobody paid for expired after 24 hours, but not a Sunday pickup', async () => {
    const a = await (await send(order({ mode: 'deliver', address: '12 Allen Avenue, Ikeja' }))).json() as any;
    const b = await (await send(order())).json() as any;
    await db.prepare("UPDATE submissions SET created_at = datetime('now', '-30 hours')").bind().run();
    expect((await track([a.code, b.code])).orders.map((o: any) => o.status).sort()).toEqual(['expired', 'new']);
  });
});
