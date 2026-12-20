// How the referral links are doing. A referral counts once the owner approves (marks done) the friend's order.
import { normaliseNumber } from './order';

// The discount the referrer gets on their next order.
export const REFERRAL_OFF = 10;

// An order counts as paid from the moment she marks it paid, through delivery.
export const PAID = ['paid', 'out', 'delivered', 'done'];

export interface Row { id: number; name: string; phone: string; kind: string; status: string; details: Record<string, any> }

export function referralStats(rows: Row[]) {
  const orders = rows.filter((r) => r.kind === 'order' && r.status !== 'spam');
  const byCode = new Map(orders.map((r) => [r.details.code, r]));
  const referrers = new Map<string, { name: string; phone: string; friends: Row[]; due: number[] }>();
  const sharers = new Set<string>();
  let viaLink = 0, paid = 0, sales = 0;
  for (const r of orders) {
    if (r.details.shares) sharers.add(normaliseNumber(r.phone));
    const from = r.details.ref ? byCode.get(r.details.ref) : undefined;
    // Ordering through your own link earns nothing.
    if (!from || normaliseNumber(from.phone) === normaliseNumber(r.phone)) continue;
    const key = normaliseNumber(from.phone);
    const who = referrers.get(key) ?? { name: from.name, phone: from.phone, friends: [], due: [] };
    who.friends.push(r);
    viaLink++;
    if (PAID.includes(r.status)) {
      paid++;
      sales += Number(r.details.total) || 0;
      if (!r.details.rewarded) who.due.push(r.id);
    }
    referrers.set(key, who);
  }
  return { orders: orders.length, shared: sharers.size, viaLink, paid, sales, referrers: [...referrers.values()].sort((a, b) => b.due.length - a.due.length || b.friends.length - a.friends.length) };
}
