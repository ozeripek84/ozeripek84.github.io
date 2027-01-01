// The money rule of Customer-Support-Agent, line by line as in its shop.py. No language model is asked.
const DAY = 864e5, utc = (d) => Date.parse(`${d}T00:00:00Z`);
export const plus = (day, n) => new Date(utc(day) + n * DAY).toISOString().slice(0, 10);
export const say = (day) => new Date(utc(day)).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

// "unknown", a reason against the refund, or the amount that may be offered
export function decide({ orders, rules }, customer, id, today) {
  const o = orders.find((x) => x.id === id && x.customer === customer);
  if (!o) return 'unknown'; // the same words for "not yours" and "does not exist"
  if (o.status === 'refunded') return 'this order has already been refunded';
  if (o.status === 'processing') return 'it has not been shipped yet, so you can cancel it free of charge instead';
  if (o.status !== 'delivered') return 'it has not been delivered yet';
  if (rules.not_returnable.includes(o.kind)) return `a ${o.item} cannot be returned`;
  const last = plus(o.delivered, rules[o.sale ? 'sale_return_days' : 'return_days']);
  return today > last ? `the last day to return it was ${say(last)}` : Math.round((o.price - rules.return_cost) * 100) / 100;
}
