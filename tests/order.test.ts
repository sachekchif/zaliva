import { describe, expect, it } from 'vitest';
import { products } from '../src/data/catalog';
import { priceBasket } from '../src/lib/basket';
import { buildCrewMessage, buildEditionMessage, buildOrderMessage, buildWeeklyMessage, normaliseNumber, whatsappUrl } from '../src/lib/order';

describe('whatsapp messages', () => {
  it('lists the order', () => {
    const priced = priceBasket([{ productId: 'tiger-nut', sizeId: 'big', qty: 2 }], products);
    const text = buildOrderMessage(priced, { name: ' Ada ', area: 'Lekki' });
    for (const part of ['2 x Tiger Nut Drink (600ml): ₦5,000', 'Total: ₦5,000', 'Name: Ada\n', 'Area: Lekki', 'Delivery is charged separately.']) {
      expect(text).toContain(part);
    }
  });
  it('writes an edition request and skips empty fields', () => {
    const text = buildEditionMessage({ name: 'Ada', event: 'Run club', date: '2027-01-10', bottles: '50', notes: '  ' });
    for (const part of ['Ada', 'Run club', '2027-01-10', '50']) expect(text).toContain(part);
    expect(text).not.toContain('Notes:');
  });
  it('accepts Nigerian numbers typed any usual way', () => {
    for (const raw of ['0801 234 5678', '+234 801 234 5678', '2348012345678', '+234 (0)801-234-5678']) {
      expect(normaliseNumber(raw)).toBe('2348012345678');
    }
    expect(normaliseNumber('')).toBe('');
  });
  it('builds links that carry the whole message', () => {
    expect(whatsappUrl('', 'a')).toMatch(/^https:\/\/wa\.me\/\?text=/);
    expect(whatsappUrl('0801 234 5678', 'a')).toMatch(/^https:\/\/wa\.me\/2348012345678\?text=/);
    const text = 'A & B #1 🥥\nsecond line';
    expect(new URL(whatsappUrl('', text)).searchParams.get('text')).toBe(text);
  });
});

describe('crew request', () => {
  it('writes the request with name, email and area, trimmed', () => {
    const text = buildCrewMessage({ name: ' Ada ', email: ' ada@example.com ', area: 'Ikeja', address: ' 12 Allen Avenue ' });
    for (const part of ['join the crew', 'Area: Ikeja', 'Address: 12 Allen Avenue', 'Name: Ada\n', 'Email: ada@example.com']) expect(text).toContain(part);
  });
  it('says so when the address is outside the areas we serve, naming where they are', () => {
    const text = buildCrewMessage({ name: 'Ada', email: 'ada@example.com', area: 'Yaba', outside: true });
    expect(text).toContain('Area: Yaba');
    expect(text).toContain('not in an area you serve yet');
    expect(buildCrewMessage({ name: 'Ada', email: 'a@b.c', area: 'Ikeja' })).not.toContain('not in an area');
  });
  it('writes the weekly fridge request with day, bottles and child', () => {
    const text = buildWeeklyMessage({ name: ' Bisi ', phone: '0801', day: 'Monday', bottles: 5, child: 'girl', address: ' Ikeja GRA ' });
    for (const part of ['weekly fridge', 'Name: Bisi', 'Phone: 0801', 'Delivery day: Monday', 'Bottles each week: 5', 'For: a girl', 'Address: Ikeja GRA']) expect(text).toContain(part);
    expect(buildWeeklyMessage({ name: 'A', phone: '1', day: 'Friday', bottles: 2, child: 'both', address: 'x' })).toContain('For: a girl and a boy');
  });
});
