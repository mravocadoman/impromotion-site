// node tools/check-parse-party.mjs : fails loudly if the contract paste parser breaks.
import assert from 'node:assert/strict';
import { parseParty } from '../assets/backend/parse-party.js';
const p = parseParty('[07/12/2026, 15:47:15] Kloja: Jānis Paraugs. 010101-12345\nKŪDRAS IELA 7 , Riga LV-1083');
assert.equal(p.type, 'person'); assert.equal(p.name, 'Jānis Paraugs'); assert.equal(p.personal_code, '010101-12345'); assert.match(p.address, /LV-1083/);
const c = parseParty('Parasti es līgumā norādu reģ.nr.\nAnna Paraugs\nSIA Testa Uzņēmums\nReģ.nr. 40203000000\nJelgava, Sila iela 14');
assert.equal(c.type, 'company'); assert.equal(c.company, 'SIA Testa Uzņēmums'); assert.equal(c.reg_no, '40203000000'); assert.equal(c.name, 'Anna Paraugs'); assert.equal(c.address, 'Jelgava, Sila iela 14');
console.log('parse-party ok');
