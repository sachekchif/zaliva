import { expect, it } from 'vitest';
import { referralStats } from '../src/lib/referrals';

let id = 0;
const order = (phone: string, code: string, ref?: string, status = 'new', more: object = {}) => ({ id: ++id, name: phone, phone, kind: 'order', status, details: { code, ref, total: 1000, ...more } });

it('counts friends who ordered through a link, paid ones only once approved, never yourself', () => {
  const s = referralStats([order('08011111111', 'a', undefined, 'new', { shares: 2 }), order('08022222222', 'b', 'a', 'done'), order('08033333333', 'c', 'a'), order('+2348011111111', 'd', 'a', 'done'), order('08044444444', 'e', 'a', 'spam')]);
  expect(s).toMatchObject({ orders: 4, shared: 1, viaLink: 2, paid: 1, sales: 1000 });
  expect(s.referrers[0].friends.map((f) => f.phone)).toEqual(['08022222222', '08033333333']);
  expect(s.referrers[0].due).toHaveLength(1);
});

it('owes nothing once the discount has been given', () => {
  const s = referralStats([order('08011111111', 'x'), order('08022222222', 'y', 'x', 'done', { rewarded: 1 })]);
  expect(s.referrers[0].due).toEqual([]);
});
