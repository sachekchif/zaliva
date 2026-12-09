import { formatNaira, type Priced } from './basket';

export function buildOrderMessage(priced: Priced, who: { name: string; area?: string }): string {
  return [
    'Hello Zaliva, I would like to order:',
    ...priced.items.map((i) => `${i.qty} x ${i.name} (${i.sizeLabel}): ${formatNaira(i.subtotal)}`),
    `Total: ${formatNaira(priced.total)}`,
    '',
    `Name: ${who.name.trim()}`,
    ...(who.area?.trim() ? [`Area: ${who.area.trim()}`] : []),
    'Delivery is charged separately.',
  ].join('\n');
}

export function buildEditionMessage(f: { name: string; event: string; date: string; bottles: string; notes: string }): string {
  const fields = [
    ['Name', f.name],
    ['Event or business', f.event],
    ['Date', f.date],
    ['Number of bottles', f.bottles],
    ['Notes', f.notes],
  ];
  return [
    'Hello Zaliva, I would like a personalised edition.',
    ...fields.filter(([, value]) => value.trim()).map(([label, value]) => `${label}: ${value.trim()}`),
  ].join('\n');
}

// Local numbers (0801... or 801...) and "+234 (0)801..." all become 234801...
export function normaliseNumber(raw: string): string {
  const digits = raw.replace(/\D/g, '').replace(/^2340/, '234');
  if (digits.startsWith('0')) return `234${digits.slice(1)}`;
  return /^[789]\d{9}$/.test(digits) ? `234${digits}` : digits;
}

export const whatsappUrl = (number: string, text: string) =>
  `https://wa.me/${normaliseNumber(number)}?text=${encodeURIComponent(text)}`;

export const buildWeeklyMessage = (f: { name: string; phone: string; day: string; bottles: number; child: string; address: string }) =>
  [
    'Hello Zaliva, I would like the weekly fridge refill for my child.',
    `Name: ${f.name.trim()}`,
    `Phone: ${f.phone.trim()}`,
    `Delivery day: ${f.day}`,
    `Bottles each week: ${f.bottles}`,
    `For: ${f.child === 'both' ? 'a girl and a boy' : 'a ' + f.child}`,
    `Address: ${f.address.trim()}`,
  ].join(String.fromCharCode(10));

export const buildCrewMessage = (f: { name: string; email: string; area: string; address?: string; outside?: boolean }) =>
  [
    'Hello Zaliva, I would like to join the crew.',
    ...(f.outside ? ['I am not in an area you serve yet. Please email me when you are on your way to me.'] : []),
    `Area: ${f.area.trim()}`,
    ...(f.address?.trim() ? [`Address: ${f.address.trim()}`] : []),
    `Name: ${f.name.trim()}`,
    `Email: ${f.email.trim()}`,
  ].join(String.fromCharCode(10));
