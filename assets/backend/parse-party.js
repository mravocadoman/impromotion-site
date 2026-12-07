// Turns pasted contact details (often a WhatsApp copy) into contract party fields.
// Example input: "SIA Kid Lounge\nReģ.nr. 40203496217\nJelgava, Sila iela 14" or "Jānis Bērziņš. 010101-12345\nKūdras iela 7, Rīga LV-1083".
export function parseParty(text) {
  const lines = String(text || '')
    .split(/\n+/)
    .map((l) => l.replace(/^\s*\[[^\]]*\]\s*[^:]{1,40}:\s*/, '').trim()) // "[07/12/2026, 15:47] Name: …"
    .filter(Boolean);
  const all = lines.join('\n');
  const out = { type: 'person', name: '', company: '', reg_no: '', vat_no: '', personal_code: '', address: '', email: '', phone: '' };
  const m = (re) => (all.match(re) || [])[1] || '';
  out.reg_no = m(/re[gģ]\.?\s*(?:nr|numurs)?\.?\s*:?\s*(\d{11})/i) || m(/\b(4\d{10}|5\d{10})\b/);
  out.vat_no = m(/\b(LV\d{11})\b/i).toUpperCase();
  out.personal_code = m(/\b(\d{6}-\d{5})\b/);
  out.email = m(/([\w.+-]+@[\w-]+\.[\w.-]+)/);
  out.phone = m(/((?:\+371\s?)?\b[26]\d{7}\b)/);
  const company = lines.find((l) => /\b(SIA|AS|IK|ZS|biedrība|nodibinājums|fonds)\b/i.test(l) && !/re[gģ]\.?\s*nr/i.test(l));
  if (company) { out.type = 'company'; out.company = company.replace(/[.,;]\s*$/, '').trim(); }
  const isAddress = (l) => /\b(iela|ielā|prospekts|bulvāris|gatve|šoseja|laukums|LV-?\d{4}|novads|pagasts)\b/i.test(l) || /\d+\s*[-–]?\s*\d*\s*,\s*\w+/.test(l) && /iela|Rīga|Riga|LV/i.test(l);
  out.address = lines.filter(isAddress).map((l) => l.replace(/\s+,/g, ',').replace(/\s{2,}/g, ' ')).join(', ');
  // A person: the first line that starts with two capitalised words and is not the company, address or a number line.
  for (const l of lines) {
    if (l === company || isAddress(l) || /re[gģ]\.?\s*nr/i.test(l)) continue;
    const n = l.match(/^([A-ZĀČĒĢĪĶĻŅŠŪŽ][a-zāčēģīķļņšūž]+(?:[ -][A-ZĀČĒĢĪĶĻŅŠŪŽ][a-zāčēģīķļņšūž]+)+)/);
    if (n) { out.name = n[1]; break; }
  }
  return out;
}
