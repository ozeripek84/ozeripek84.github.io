// "Try to cheat the desk": the audit of Enterprise-Document-Intelligence on an invoice that the visitor changes. What the systems said in the exam is recorded.
import { addUp, at, audit } from './logic.js';
import { $, chips, el, form, load, ready, says, steps } from '../../js/demo.js';

const data = await load(import.meta.url), { suppliers, bills } = data, pick = form.elements.bill, tidy = form.elements.tidy, sheet = $('.bill');
const NAME = { price: 'Wrong price', sum: 'Wrong sum', discount: 'Discount', due: 'Too early', account: 'Strange account', ended: 'Contract ended', duplicate: 'Sent twice', contract: 'No contract' };
const UNIT = { price: (v) => `€${v.toFixed(2)}`, payment_days: (v) => `${v} days to pay`, notice_months: (v) => `${v} months of notice`, discount_percent: (v) => `${v}% discount`, iban: (v) => `account ${v}`, end_date: (v) => `ends on ${v}` };
const with_ = (fault) => bills.find((b) => b.fault === fault) ?? bills[0];
const TRY = [['A right one', bills.find((b) => !b.fault) ?? bills[0]], ['New price too early', with_('price')], ['Strange account', with_('account')], ['After the end', with_('ended')], ['Sent twice', with_('duplicate')]];
chips(TRY, (b) => open(b));
for (const s of Object.keys(suppliers)) { const g = document.createElement('optgroup'); g.label = s; g.append(...bills.map((b, i) => [b, i]).filter(([b]) => b.supplier === s).map(([b, i]) => new Option(`${b.number}, ${b.date}`, i))); pick.append(g); }

let now, mine;
const field = (label, type, value, set, step) => { const i = el('input'); Object.assign(i, { type, value }); if (step) i.step = step; i.addEventListener('input', () => { if (!i.value) return; set(type === 'number' ? +i.value : i.value); judge(); }); return el('label', '', el('span', '', label), i); };
function open(b) {
  now = b; mine = structuredClone(b); pick.value = bills.indexOf(b); fill(); judge();
}
function fill() {
  const accounts = [...new Set(Object.values(suppliers).flatMap((s) => s.rows.filter((r) => r[0] === 'iban').map((r) => r[2])).concat(bills.map((b) => b.iban)))], bank = el('select');
  bank.append(...accounts.map((a) => new Option(`${a}${suppliers[mine.supplier].rows.some((r) => r[2] === a) ? '' : ' (not theirs)'}`, a))); bank.value = mine.iban; bank.addEventListener('input', () => { mine.iban = bank.value; judge(); });
  sheet.replaceChildren(field('Day of the invoice', 'date', mine.date, (v) => { mine.date = v; }), ...mine.lines.flatMap((l) => [field(`${l.item}, how many`, 'number', l.count, (v) => { l.count = v; }, 1), field(`${l.item}, € each`, 'number', l.price, (v) => { l.price = v; }, 0.1)]), el('label', 'bill__bank', el('span', '', 'Pay to'), bank));
}
const same = (b) => ['date', 'iban'].every((k) => b[k] === now[k]) && b.lines.every((l, i) => l.count === now.lines[i].count && l.price === now.lines[i].price);
function judge() {
  const bill = same(mine) ? now : tidy.checked ? addUp(data, mine) : mine, faults = audit(data, bill, now.file), rows = suppliers[now.supplier].rows;
  says.textContent = faults.length ? `Held. ${faults.length === 1 ? 'One thing is' : `${faults.length} things are`} wrong.` : `Can be paid: €${bill.total.toFixed(2)}.`;
  $('.faults').replaceChildren(...(faults.length ? faults.map((f) => { const proof = f.file ? el('span', 'hunt__pages', el('span', '', f.file)) : null; return el('li', '', el('b', '', NAME[f.fault]), el('span', 'hunt__pages said', f.text), proof); }) : [el('li', '', el('b', '', 'Nothing is wrong'), el('span', 'hunt__pages said', `€${bill.net.toFixed(2)} minus €${bill.discount.toFixed(2)} discount, plus €${bill.vat.toFixed(2)} tax, to pay until ${bill.due}.`))]));
  $('.agreed').replaceChildren(...rows.map((r) => { const on = r[0] === 'end_date' ? bill.date > r[2] : at(rows, r[0], r[1], bill.date) === r; return el('li', on ? 'is-on' : '', el('b', '', r[3]), el('span', '', `${r[1] ? `${r[1]} ` : ''}${UNIT[r[0]](r[2])}`), el('small', '', r[4].split('_').at(-1).replace('.pdf', ''))); }), ...suppliers[now.supplier].offers.map(([, item, v, from]) => el('li', 'is-offer', el('b', '', from), el('span', '', `${item} €${v.toFixed(2)}`), el('small', '', 'offer, never signed'))));
  const told = (who, faults, text) => { const ok = faults.join() === now.fault; return el('li', '', el('b', '', who), el('small', '', ok ? 'right' : 'wrong'), el('span', 'hunt__pages said', `${faults.length ? faults.map((f) => NAME[f] ?? f).join(', ') : 'No fault found'}.${text ? ` ${text}` : ''}`)); };
  $('.both').replaceChildren(told('The desk', now.desk, now.why.join(' ')), told('All papers in one prompt', now.one, now.said));
}
pick.addEventListener('change', () => open(bills[+pick.value])); tidy.addEventListener('change', judge);
form.addEventListener('click', (e) => { if (e.target.dataset.do === 'back') open(now); });

// the demo: a right invoice, then a raised price, then the account of somebody else
function play() {
  const b = TRY[0][1], raise = () => { mine.lines[0].price = +(mine.lines[0].price * 1.1).toFixed(2); fill(); judge(); }, steal = () => { mine.iban = bills.find((x) => x.supplier !== b.supplier).iban; fill(); judge(); };
  tidy.checked = true; steps([[() => open(b), 2600], [raise, 3600], [() => { open(b); steal(); }, 3600], [() => open(TRY[1][1]), 3600], [() => open(TRY[3][1]), 3600]]);
}
open(TRY[1][1]);
ready(play);
