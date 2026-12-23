// Sadarbības līgums ar izpildītāju: the text of the "Impromotion sadarbības līgums ar izpildītāju" doc (2026-12-07),
// with the party filled in from the contract generator. Change the wording here when the doc changes.
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const P = (n, t) => `<p><strong>${n}</strong> ${t}</p>`;

// Per-performer variants, chosen in the generator:
//   d.fee = 'fixed'  fixed fee agreed in each offer instead of the percentage split (3.2-3.4)
//   d.terms = 'soft' 12 months client protection, no 4.3, penalty 35 % and no minimum,
//                    no use of name/photo in ads, data deleted after 12 months without work (2026-12-22).
// 6.1-6.3 are the same for everyone: no pay when the client cancels, the performer covers losses when they do (Kloja, 2026-12-23).
const FIXED = `
    ${P('3.2.', 'Izpildītājs saņem fiksētu honorāru, kuru Puses saskaņo katrā piedāvājumā (2.1. punkts). Klienta cenu un Impromotion atlīdzību nosaka Impromotion, un tās Izpildītāja honorāru neietekmē.')}
    ${P('3.3.', 'Izpildītāja paša klienti paliek Izpildītājam, un Izpildītājam nav pienākuma tos apkalpot ar Impromotion starpniecību. Ja Izpildītājs to izvēlas (piemēram, lai klients saņemtu rēķinu no uzņēmuma ar PVN), Impromotion sagatavo līgumu, izraksta rēķinu un uzrauga samaksu, un Impromotion atlīdzību par to Puses saskaņo atsevišķi.')}
    ${P('3.4.', 'Impromotion līguma nosacījumi ar klientu, arī klienta cena, ir konfidenciāli.')}
`;

export function performerContract(d, number, dateText) {
  const fixed = d.fee === 'fixed';
  const soft = d.terms === 'soft';
  const party = d.type === 'company'
    ? `<strong>${esc(d.company || '[uzņēmums]')}</strong>, reģistrācijas Nr. ${esc(d.reg_no || '[reģ. Nr.]')}${d.vat_no ? `, PVN maksātāja Nr. ${esc(d.vat_no)}` : ''}${d.address ? `, adrese ${esc(d.address)}` : ''}, kura vārdā rīkojas ${esc(d.name || '[vārds, uzvārds]')}`
    : `<strong>${esc(d.name || '[vārds, uzvārds]')}</strong>${d.personal_code ? `, personas kods ${esc(d.personal_code)}` : ''}${d.address ? `, adrese ${esc(d.address)}` : ''}`;
  return `
    <h1>SADARBĪBAS LĪGUMS Nr. ${esc(number)}</h1>
    <p class="place">Rīgā, ${esc(dateText)}</p>
    <p><strong>SIA “Stonks”</strong>, reģistrācijas Nr. 40203478847, PVN maksātāja Nr. LV40203478847, juridiskā adrese Liepu iela 28, Rēzekne, kas darbojas ar zīmolu Impromotion un kuras vārdā saskaņā ar statūtiem rīkojas valdes loceklis Rihards Zeiļa (turpmāk <strong>Impromotion</strong>), no vienas puses, un</p>
    <p>${party} (turpmāk <strong>Izpildītājs</strong>), no otras puses,</p>
    <p>abi kopā turpmāk <strong>Puses</strong>, noslēdz šo līgumu par turpmāk minēto.</p>

    <h3>1. Līguma priekšmets</h3>
    ${P('1.1.', 'Impromotion piesaista klientus un rīko pasākumus, kuros Izpildītājs piedalās kā improvizācijas aktieris, pasākuma vadītājs, slēptās lomas izpildītājs vai citā saskaņotā lomā (turpmāk <strong>Uzstāšanās</strong>).')}
    ${P('1.2.', 'Katru Uzstāšanos Puses saskaņo atsevišķi. Izpildītājam nav pienākuma pieņemt katru piedāvājumu, un Impromotion nav pienākuma piedāvāt noteiktu Uzstāšanos skaitu.')}
    ${P('1.3.', 'Šis nav darba līgums. Izpildītājs strādā patstāvīgi, pats plāno savu laiku un pats atbild par saviem nodokļiem, ciktāl tos neietur maksājumu platforma vai Impromotion saskaņā ar 5. sadaļu.')}
    ${P('1.4.', 'Līgums nav ekskluzīvs. Izpildītājs drīkst uzstāties arī pats vai ar citiem partneriem, ja ievēro 4. sadaļu par Impromotion klientiem.')}

    <h3>2. Uzstāšanās saskaņošana</h3>
    ${P('2.1.', 'Impromotion nosūta Izpildītājam piedāvājumu aktieru portālā impromotion.lv/aktieriem/, e-pastā vai WhatsApp, norādot datumu, laiku, vietu, formātu un Izpildītāja honorāru.')}
    ${P('2.2.', 'Uzstāšanās ir apstiprināta, kad Izpildītājs piedāvājumu rakstiski apstiprina. Apstiprinātais honorārs vairs nemainās, ja vien Puses rakstiski nevienojas citādi.')}
    ${P('2.3.', 'Izpildītājs ierodas laikus, vismaz 30 minūtes pirms Uzstāšanās sākuma, ir sagatavojies atbilstoši klienta brīfam un ievēro pasākuma laika plānu.')}

    <h3>3. Honorārs un Impromotion atlīdzība</h3>
    ${P('3.1.', 'Par Uzstāšanos klients maksā Impromotion. Klienta cenā ietilpst Izpildītāja honorārs un Impromotion atlīdzība par klientu piesaisti, pārdošanu, saziņu ar klientu, pasākuma koordināciju un norēķinu administrēšanu.')}
    ${fixed ? FIXED : `
    ${P('3.2.', 'Impromotion atlīdzība ir daļa no summas, ko klients bez PVN maksā par Izpildītāja Uzstāšanos, un Izpildītāja honorārs ir atlikušā daļa. Impromotion daļa ir:')}
    <ul>
      <li><strong>35 %</strong>, ja klientu piesaistījusi Impromotion (reklāma, mājaslapa, uzrunāšana) un Impromotion vada saziņu ar klientu un pasākuma koordināciju;</li>
      <li><strong>25 %</strong>, ja tas ir atkārtots Impromotion klients vai ja Izpildītājs nodrošina visu priekšnesumu pats, bet Impromotion tikai vienojas ar klientu un izraksta rēķinu;</li>
      <li><strong>10 %</strong>, ja Izpildītājs pats izvēlas savu klientu apkalpot ar Impromotion starpniecību (3.3. punkts).</li>
    </ul>
    <p>Piemēram, ja klients par Uzstāšanos maksā 1 000 € bez PVN, Izpildītājs saņem attiecīgi 650 €, 750 € vai 900 €.</p>
    ${P('3.3.', 'Izpildītāja paša klienti paliek Izpildītājam, un Izpildītājam nav pienākuma tos apkalpot ar Impromotion starpniecību. Ja Izpildītājs to izvēlas (piemēram, lai klients saņemtu rēķinu no uzņēmuma ar PVN), Impromotion sagatavo līgumu, izraksta rēķinu un uzrauga samaksu, un Impromotion daļa ir 10 %. Ja Impromotion šim pasākumam piesaista citus izpildītājus, uz viņu daļu attiecas 35 %. Kurš līmenis attiecas uz konkrēto Uzstāšanos, Impromotion norāda piedāvājumā Izpildītājam (2.1. punkts).')}
    ${P('3.4.', 'Piedāvājumā Izpildītājam Impromotion norāda gan honorāru, gan klienta cenu par Uzstāšanos. Pārējie Impromotion līguma nosacījumi ar klientu ir konfidenciāli.')}
    `}
    ${P('3.5.', 'Honorārā ietilpst gatavošanās un Uzstāšanās. Ceļa izdevumus ārpus Rīgas Impromotion kompensē atsevišķi, ja par to vienojas piedāvājumā.')}
    ${P('3.6.', 'Ja Izpildītājs nodod Impromotion klientu, kuru pats neapkalpos, un Impromotion ar šo klientu noslēdz darījumu, Impromotion samaksā Izpildītājam ieteikšanas atlīdzību 20 % apmērā no summas, ko klients bez PVN samaksājis par šo pasākumu. Atlīdzību izmaksā no Impromotion daļas 5. sadaļā noteiktajā kārtībā pēc tam, kad klients ir samaksājis. Ieteikšanas atlīdzība attiecas uz katru šī klienta pasākumu 12 mēnešu laikā pēc pirmā darījuma.')}

    <h3>4. Impromotion klienti</h3>
    ${P('4.1.', 'Impromotion klients ir jebkura persona vai organizācija (arī tās darbinieki, saistītie uzņēmumi un pasākumu aģentūras, kas to pārstāv), ar kuru Izpildītājs iepazinies ar Impromotion starpniecību. Tā ir persona vai organizācija, kas pieteicās Impromotion, kuras pasākumā Izpildītājs uzstājās Impromotion uzdevumā, vai kuras kontaktus Izpildītājs saņēma no Impromotion.')}
    ${P('4.2.', `Līguma darbības laikā un ${soft ? 12 : 24} mēnešus pēc pēdējās Uzstāšanās pie attiecīgā Impromotion klienta Izpildītājs šo klientu apkalpo tikai ar Impromotion starpniecību. Izpildītājs pats vai ar citas personas vai kolektīva starpniecību nepiedāvā šim klientam savus pakalpojumus tieši, neslēdz ar to līgumus un nepieņem no tā samaksu.`)}
    ${soft ? `
    ${P('4.3.', 'Uzstājoties Impromotion uzdevumā, Izpildītājs pārstāv Impromotion. Izpildītājs nedod klientam savas vizītkartes un personīgos kontaktus pakalpojumu pārdošanai un nerunā ar klientu par cenu.')}
    ${P('4.4.', 'Ja Izpildītājs pārkāpj 4.2. punktu, Izpildītājs maksā Impromotion līgumsodu 35 % apmērā no summas, ko klients bez PVN samaksājis par tieši sarunāto pasākumu. Līgumsods aizstāj zaudējumu atlīdzību par šo pārkāpumu.')}
    ${P('4.5.', 'Šī sadaļa neattiecas uz klientiem, ar kuriem Izpildītājs pierādāmi sadarbojās jau pirms iepazīšanās ar Impromotion starpniecību. Šādus klientus Izpildītājs norāda šī līguma 1. pielikumā vai rakstiski paziņo Impromotion, tiklīdz attiecīgais klients sazinās ar Izpildītāju.')}
    ` : `
    ${P('4.3.', 'Ja Impromotion klients sazinās ar Izpildītāju tieši, Izpildītājs 2 darba dienu laikā pārsūta pieprasījumu Impromotion (hello@impromotion.lv) un informē klientu, ka šādus pasākumus rīko ar Impromotion starpniecību.')}
    ${P('4.4.', 'Uzstājoties Impromotion uzdevumā, Izpildītājs pārstāv Impromotion. Izpildītājs nedod klientam savas vizītkartes un personīgos kontaktus pakalpojumu pārdošanai un nerunā ar klientu par cenu.')}
    ${P('4.5.', 'Ja Izpildītājs pārkāpj 4.2. vai 4.3. punktu, Izpildītājs maksā Impromotion līgumsodu 50 % apmērā no summas, ko klients samaksājis par tieši sarunāto pasākumu, bet ne mazāk kā 500 € par katru gadījumu. Līgumsods neatbrīvo no pienākuma atlīdzināt zaudējumus.')}
    ${P('4.6.', 'Šī sadaļa neattiecas uz klientiem, ar kuriem Izpildītājs pierādāmi sadarbojās jau pirms iepazīšanās ar Impromotion starpniecību. Šādus klientus Izpildītājs norāda šī līguma 1. pielikumā vai rakstiski paziņo Impromotion, tiklīdz attiecīgais klients sazinās ar Izpildītāju.')}

    `}

    <h3>5. Norēķini</h3>
    ${P('5.1.', 'Impromotion samaksā Izpildītāja honorāru 7 darba dienu laikā pēc tam, kad klients ir samaksājis, bet ne vēlāk kā 30 dienas pēc Uzstāšanās.')}
    ${P('5.2.', 'Galvenais norēķinu veids ir platforma Abillio (abillio.com). Pirms pirmās Uzstāšanās Izpildītājs izveido kontu Abillio un pēc katras Uzstāšanās, izmantojot to, izraksta Impromotion rēķinu par saskaņoto honorāru. Abillio no izmaksas ietur nodokļus un savu komisiju saskaņā ar saviem noteikumiem, un šos ieturējumus sedz Izpildītājs.')}
    ${P('5.3.', 'Ja Izpildītājs ir reģistrēts kā saimnieciskās darbības veicējs vai uzņēmums, Izpildītājs drīkst izrakstīt rēķinu Impromotion tieši (ar PVN, ja Izpildītājs ir PVN maksātājs).')}
    ${P('5.4.', 'Izņēmuma gadījumos un tikai ar Impromotion rakstisku piekrišanu honorāru drīkst izmaksāt skaidrā naudā. Izpildītājs paraksta apliecinājumu par naudas saņemšanu, un Impromotion ietur un deklarē nodokļus, ja to paredz normatīvie akti.')}

    <h3>6. Atcelšana un aizvietošana</h3>
    ${P('6.1.', 'Honorārs pienākas tikai par notikušu Uzstāšanos. Ja klients pasākumu atceļ vai pārceļ, Izpildītājam honorārs un kompensācija nepienākas neatkarīgi no tā, cik ilgu laiku pirms pasākuma klients par to paziņo. Impromotion informē Izpildītāju, tiklīdz uzzina par atcelšanu vai pārcelšanu. Ja klients ir samaksājis atcelšanas maksu, Impromotion pēc saviem ieskatiem var daļu no tās izmaksāt Izpildītājam.')}
    ${P('6.2.', 'Izpildītājs drīkst atteikties no apstiprinātas Uzstāšanās tikai attaisnojoša iemesla dēļ (piemēram, slimības vai ģimenes ārkārtas situācijas dēļ). Par to Izpildītājs nekavējoties paziņo Impromotion pa tālruni, palīdz atrast līdzvērtīgu aizvietotāju, kuru apstiprina Impromotion, un pēc Impromotion lūguma 5 darba dienu laikā iesniedz apliecinājumu par atteikšanās iemeslu (slimības gadījumā bez diagnozes).')}
    ${P('6.3.', 'Ja Izpildītājs bez attaisnojoša iemesla neierodas vai atsakās no apstiprinātas Uzstāšanās, Izpildītājs atlīdzina Impromotion radušos zaudējumus, tostarp dārgāka aizvietotāja izmaksas un klientam atmaksāto summu. Ja Izpildītājs atsakās 8 vai vairāk dienas pirms pasākuma, atlīdzība nepārsniedz viena honorāra apmēru, bet, ja Izpildītājs atsakās vēlāk vai neierodas, tā nepārsniedz divu honorāru apmēru.')}

    <h3>7. Uzvedība un kvalitāte</h3>
    ${P('7.1.', 'Uzstāšanās laikā Izpildītājs nav alkohola vai citu apreibinošu vielu ietekmē, ievēro pasākuma vietas noteikumus un izturas pret viesiem ar cieņu.')}
    ${P('7.2.', 'Humors nedrīkst aizskart cilvēkus dzimuma, tautības, reliģijas, vecuma, invaliditātes vai seksuālās orientācijas dēļ. Izpildītājs ievēro klienta brīfā norādītās tēmas, kuras nedrīkst skart.')}

    <h3>8. Konfidencialitāte un personas dati</h3>
    ${P('8.1.', 'Klientu dati, cenas, brīfi un Impromotion iekšējā informācija ir konfidenciāla līguma darbības laikā un 3 gadus pēc tā beigām.')}
    ${P('8.2.', 'Klientu un viesu personas datus Izpildītājs izmanto tikai pasākuma vajadzībām, neglabā tos ilgāk, nekā nepieciešams, un nenodod trešajām personām, ievērojot Vispārīgo datu aizsardzības regulu.')}

    <h3>9. Profils, foto un video</h3>
    ${soft ? `
    ${P('9.1.', 'Impromotion publicē Izpildītāja profilu (vārdu, foto un aprakstu) vietnē impromotion.lv tikai līguma darbības laikā un ar Izpildītāja saskaņotu tekstu un foto, un pēc līguma beigām to noņem. Impromotion drīkst nosūtīt Izpildītāja profilu klientiem piedāvājumos.')}
    ` : `
    ${P('9.1.', 'Izpildītājs piekrīt, ka Impromotion publicē Izpildītāja profilu (vārdu, foto un aprakstu) vietnē impromotion.lv un izmanto Uzstāšanās foto un video Impromotion mārketingā, arī reklāmās, līguma darbības laikā un 2 gadus pēc tā beigām. Izpildītājs jebkurā brīdī var lūgt profilu paslēpt.')}
    `}
    ${P('9.2.', 'Izpildītājs drīkst izmantot savus Uzstāšanās foto un video savā portfolio, ja klients to nav aizliedzis un ja netiek atklāta klienta cena.')}

    ${soft ? `
    ${P('9.3.', 'Impromotion neizmanto Izpildītāja vārdu, uzvārdu, tēlu un foto reklāmās, mārketinga kampaņās un sava zīmola attīstībai. Pasākumu kopbildes, kurās Izpildītājs nav galvenais varonis, Impromotion drīkst izmantot, ja Izpildītājs pret to nav rakstiski iebildis.')}
    ${P('9.4.', 'Ja 12 mēnešu laikā pēc līguma noslēgšanas vai pēdējās Uzstāšanās Puses nav sadarbojušās, Impromotion dzēš Izpildītāja personas datus, izņemot rēķinus un parakstītos dokumentus, kurus glabā normatīvajos aktos noteikto laiku.')}
    ` : ''}

    <h3>10. Atbildība</h3>
    ${P('10.1.', 'Katra Puse atbild par zaudējumiem, ko tā savas vainas dēļ radījusi otrai Pusei. Izpildītājs pats atbild par savu inventāru un rekvizītiem.')}

    <h3>11. Līguma termiņš un izbeigšana</h3>
    ${P('11.1.', 'Līgums stājas spēkā, kad to parakstījušas abas Puses, un ir noslēgts uz nenoteiktu laiku.')}
    ${P('11.2.', 'Jebkura Puse var izbeigt līgumu, rakstiski brīdinot otru Pusi 30 dienas iepriekš. Jau apstiprinātās Uzstāšanās Puses izpilda.')}
    ${P('11.3.', 'Impromotion var izbeigt līgumu nekavējoties, ja Izpildītājs būtiski pārkāpj 4. vai 7. sadaļu.')}
    ${P('11.4.', '4. un 8. sadaļa paliek spēkā arī pēc līguma izbeigšanas, kamēr nav beidzies tajās noteiktais termiņš.')}

    <h3>12. Citi noteikumi</h3>
    ${P('12.1.', 'Līguma grozījumi ir spēkā, ja Puses tos noformējušas rakstiski. Par rakstisku saziņu uzskata arī e-pastu.')}
    ${P('12.2.', 'Līgumam piemēro Latvijas Republikas tiesību aktus. Strīdus Puses vispirms risina sarunās, bet, ja vienoties neizdodas, strīdu izšķir Latvijas Republikas tiesa.')}
    ${P('12.3.', 'Līgumu paraksta ar drošu elektronisko parakstu, elektroniski impromotion.lv līgumu parakstīšanas sistēmā vai divos eksemplāros, pa vienam katrai Pusei. Puses atzīst, ka līgums, kas parakstīts impromotion.lv sistēmā, ir parakstīts un Pusēm saistošs.')}

    <div class="sig">
      <div><strong>Impromotion</strong><br>SIA “Stonks” (zīmols Impromotion)<br>Reģ. Nr. 40203478847, PVN Nr. LV40203478847<br>Liepu iela 28, Rēzekne<br>hello@impromotion.lv<br>Valdes loceklis Rihards Zeiļa<div class="line">paraksts</div></div>
      <div><strong>Izpildītājs</strong><br>${d.type === 'company' ? `${esc(d.company)}<br>Reģ. Nr. ${esc(d.reg_no)}<br>` : `${esc(d.name)}<br>`}${d.address ? `${esc(d.address)}<br>` : ''}${esc([d.email, d.phone].filter(Boolean).join(', '))}${d.type === 'company' ? `<br>${esc(d.name)}` : ''}<div class="line">paraksts</div></div>
    </div>

    <h3>1. pielikums: klienti, ar kuriem Izpildītājs sadarbojās pirms šī līguma</h3>
    <table><thead><tr><th>Klients</th><th>Kontaktpersona</th><th>Pēdējā sadarbība</th></tr></thead>
    <tbody>${(d.prior_clients || '').split('\n').map((l) => l.trim()).filter(Boolean).map((l) => { const c = l.split(/\s*[;|]\s*/); return `<tr><td>${esc(c[0])}</td><td>${esc(c[1] || '')}</td><td>${esc(c[2] || '')}</td></tr>`; }).join('') || '<tr><td>nav</td><td></td><td></td></tr>'}</tbody></table>`;
}
