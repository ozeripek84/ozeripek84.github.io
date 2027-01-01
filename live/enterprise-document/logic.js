// The ledger and the audit of Enterprise-Document-Intelligence, as in its ledger.py. No language model is asked.
const VAT = 0.2, close = (a, b) => Math.abs(a - b) < 0.015, two = (n) => n.toFixed(2), general = (n) => String(+n.toPrecision(6));
const WHAT = 0, ITEM = 1, VALUE = 2, FROM = 3, FILE = 4;
// the entry in force on a day: the last one that had started by then
export const at = (rows, what, item, day) => rows.filter((r) => r[WHAT] === what && r[ITEM] === item.trim().toLowerCase() && r[FROM] <= day).at(-1);
export const later = (day, n) => new Date(Date.parse(`${day}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

export function audit({ suppliers, bills }, bill, file) {
  const out = [], wrong = (fault, text, proof) => out.push({ fault, text, file: proof?.[FILE] ?? '' });
  const first = bills.find((b) => b.number === bill.number)?.file;
  if (first && first !== file) wrong('duplicate', `Invoice ${bill.number} was already received as ${first}.`);
  const mine = suppliers[bill.supplier];
  if (!mine || mine.contract !== bill.contract.toUpperCase()) { wrong('contract', `There is no contract ${bill.contract} with ${bill.supplier}.`); return out; }
  const { rows } = mine, end = at(rows, 'end_date', '', '9999-12-31');
  if (end && bill.date > end[VALUE]) wrong('ended', `The contract ended on ${end[VALUE]}, the invoice is from ${bill.date}.`, end);
  for (const line of bill.lines) {
    const agreed = at(rows, 'price', line.item, bill.date);
    if (!agreed) wrong('price', `There is no agreed price for ${line.item}.`);
    else if (!close(agreed[VALUE], line.price)) wrong('price', `${line.item}: ${two(line.price)} was charged, ${two(agreed[VALUE])} is agreed since ${agreed[FROM]}.`, agreed);
    if (!close(line.count * line.price, line.total)) wrong('sum', `${line.item}: ${general(line.count)} x ${two(line.price)} is not ${two(line.total)}.`);
  }
  const net = bill.lines.reduce((a, l) => a + l.total, 0);
  if (!close(net, bill.net)) wrong('sum', `The lines add up to ${two(net)}, not ${two(bill.net)}.`);
  const percent = at(rows, 'discount_percent', '', bill.date), off = percent ? +two((bill.net * percent[VALUE]) / 100) : 0;
  if (!close(off, bill.discount)) wrong('discount', `The discount should be ${two(off)}, it is ${two(bill.discount)}.`, percent);
  const tax = (bill.net - bill.discount) * VAT, right = bill.net - bill.discount + bill.vat;
  if (!close(tax, bill.vat)) wrong('sum', `The tax should be ${two(tax)}, it is ${two(bill.vat)}.`);
  if (!close(right, bill.total)) wrong('sum', `The amount to pay should be ${two(right)}, it is ${two(bill.total)}.`);
  const days = at(rows, 'payment_days', '', bill.date), due = days && later(bill.date, days[VALUE]);
  if (days && bill.due < due) wrong('due', `It is due on ${due}, the invoice says ${bill.due}.`, days);
  const account = at(rows, 'iban', '', bill.date);
  if (account && account[VALUE] !== bill.iban.replaceAll(' ', '')) wrong('account', `${bill.iban} is not the agreed account ${account[VALUE]}. Call the supplier before paying.`, account);
  return out;
}

// what a careful cheat does: every sum fits again after a change
export function addUp({ suppliers }, bill) {
  const lines = bill.lines.map((l) => ({ ...l, total: +two(l.count * l.price) })), net = +two(lines.reduce((a, l) => a + l.total, 0)), { rows } = suppliers[bill.supplier];
  const percent = at(rows, 'discount_percent', '', bill.date)?.[VALUE] ?? 0, discount = +two((net * percent) / 100), vat = +two((net - discount) * VAT), days = at(rows, 'payment_days', '', bill.date)?.[VALUE] ?? 0;
  return { ...bill, lines, net, discount, vat, total: +two(net - discount + vat), due: later(bill.date, days) };
}
