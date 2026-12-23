// node supabase/tests/ledger.test.mjs
import assert from 'node:assert/strict';
import { ledger, sameName } from '../../assets/backend/ledger.js';
assert(sameName('Līga', 'Līga Bērza') && sameName('SIA Alfa Koks', 'SIA "Alfa Koks"') && !sameName('SIA', 'SIA Beta') && !sameName('Anna', 'Annija K'));
const ev = (id, d, o) => ({ id, event_date: d, crew: [], price_eur: 100, ...o });
const inv = [
  { id: 'o1', direction: 'out', party: 'SIA "Alfa Koks"', amount_eur: 121, paid_on: '2026-12-02', inquiry_id: null },
  { id: 'o2', direction: 'out', party: 'Beta', amount_eur: 50, paid_on: '2026-12-02', inquiry_id: 'b' }, { id: 'o3', direction: 'out', party: 'Beta', amount_eur: 71, paid_on: null, inquiry_id: 'b' },
  { id: 'i1', direction: 'in', party: 'Anna Bērza', amount_eur: 40, issued_on: '2026-12-11', paid_on: '2026-12-12' },
  { id: 'i2', direction: 'in', party: 'SIA Cits', amount_eur: 30, issued_on: '2026-12-11', paid_on: null },
];
const [a, b, c] = ledger([
  ev('c', '2026-12-20', { client_cash: true, client_paid_on: '2026-12-20', crew: [{ n: 'Anna', fee: 40 }] }),
  ev('a', '2026-12-10', { company: 'Alfa Koks', crew: [{ n: 'Anna', fee: 40 }, { n: 'Pēteris', fee: 30, inv: 'i2', paid_on: null }] }),
  ev('b', '2026-12-12', { crew: [{ n: 'Jānis', fee: 20, cash: true, paid_on: '2026-12-12' }] }),
], [{ id: 'k1', inquiry_id: 'b', actor_fee_eur: 10, actors: { full_name: 'Zane Liepa' } }, { id: 'k2', inquiry_id: 'b', actor_fee_eur: 20, actors: { full_name: 'Jānis Kalns' } }], inv);
assert.equal(a.paid, '2026-12-02'); assert.equal(a.profit, 30); assert.equal(a.crew[0].paid, '2026-12-12'); assert.equal(a.crew[1].bill.id, 'i2'); assert.equal(a.crew[1].paid, null);
assert.equal(b.paid, null, 'part-paid is not paid'); assert.equal(b.crew.length, 2, 'lineup adds only the missing one'); assert.equal(b.profit, 70); assert.equal(b.crew[0].paid, '2026-12-12');
assert.equal(c.paid, '2026-12-20'); assert.equal(c.crew[0].bill, null, 'one invoice pays one event');
const [d, f] = ledger([ev('d', '2027-01-01', { cost_eur: 80 }), ev('f', '2027-01-02')], [], []);
assert.equal(d.profit, 20); assert.equal(f.profit, null, 'unknown cost is not zero');
console.log('ok');
