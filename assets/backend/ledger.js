// The event ledger's logic (no DOM): joins each event with its invoices and performers, and tells what is paid.
const norm = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const within = (a, b) => { const w = norm(a).replace(/\b(sia|as|zab)\b/g, '').trim(); return w.length >= 4 && w.split(/\s+/).every((x) => ` ${norm(b)} `.includes(` ${x} `)); };
export const sameName = (a, b) => within(a, b) || within(b, a);
export const VAT = 1.21;
const sum = (l) => l.reduce((s, n) => s + (Number(n) || 0), 0);

export function ledger(events, bookings, invoices) {
  const taken = new Set(events.flatMap((e) => (e.crew || []).map((c) => c.inv)).filter(Boolean));
  const free = (dir) => invoices.filter((x) => x.direction === dir && !taken.has(x.id));
  const take = (x) => { if (x) taken.add(x.id); return x; };
  return [...events].sort((a, b) => String(a.event_date || '9').localeCompare(String(b.event_date || '9'))).map((e) => {
    // Client: linked invoices, else one unlinked invoice to the same company for the same amount.
    let inv = invoices.filter((x) => x.direction === 'out' && x.inquiry_id === e.id);
    if (!inv.length && !e.client_cash && e.company && e.price_eur) {
      const hit = take(free('out').find((x) => !x.inquiry_id && sameName(e.company, x.party) && Math.abs(x.amount_eur - e.price_eur * VAT) < 2));
      if (hit) inv = [hit];
    }
    // Performers: the typed list, plus anyone added to the lineup in the inquiry who is not in it yet.
    const lineup = bookings.filter((b) => b.inquiry_id === e.id).map((b) => ({ n: b.actors?.full_name || '?', fee: b.actor_fee_eur, booking: b.id }));
    const typed = e.crew || [];
    const crew = [...typed, ...lineup.filter((b) => !typed.some((c) => sameName(c.n, b.n)))].map((c) => {
      // ponytail: name + amount + date window; the same performer with the same fee twice in two months is taken in date order. Pick the invoice by hand in the form if that is wrong.
      const near = (x) => !x.issued_on || !e.event_date || Math.abs(new Date(x.issued_on) - new Date(e.event_date)) < 60 * 86400000;
      const bill = c.inv ? invoices.find((x) => x.id === c.inv)
        : c.cash ? null : take(free('in').find((x) => (c.booking && x.booking_id === c.booking) || (sameName(c.n, x.party) && (x.inquiry_id ? x.inquiry_id === e.id : Number(x.amount_eur) === Number(c.fee) && near(x)))));
      return { ...c, bill: bill || null, paid: bill?.paid_on || c.paid_on || null };
    });
    // Nobody named yet: fall back to the rough cost typed in the inquiry.
    const fees = crew.length ? sum(crew.map((c) => c.fee)) : e.cost_eur ?? null;
    return { e, inv, crew, fees, paid: inv.length ? (inv.every((x) => x.paid_on) ? inv.map((x) => x.paid_on).sort().at(-1) : null) : e.client_paid_on || null,
      profit: e.price_eur == null || fees == null ? null : e.price_eur - fees };
  });
}
