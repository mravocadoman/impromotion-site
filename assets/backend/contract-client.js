// Client service agreement (SIA "Stonks" / Impromotion ↔ the company or person who books the event).
// Written to protect us: scope is only what is listed, extras cost extra, advance payment, late fees,
// claims window, liability cap, no direct hiring of our performers, recording rights.
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const eur = (n) => `${(Number(n) || 0).toLocaleString('lv-LV', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
const dmy = (s) => (s ? s.split('-').reverse().join('.') : '');

export function clientContract(d, number) {
  const net = Number(d.net) || 0, vat = d.vat ? net * 0.21 : 0;
  const total = net + vat;
  const event = [d.event || 'pasākums', d.date ? `datums ${dmy(d.date)}` : '', d.time ? `laiks ${esc(d.time)}` : '',
    d.place ? `vieta ${esc(d.place)}` : '', d.guests ? `aptuveni ${esc(d.guests)} viesi` : ''].filter(Boolean).join(', ');
  const party = d.type === 'company'
    ? `<strong>${esc(d.company || '[uzņēmums]')}</strong>, reģistrācijas Nr. ${esc(d.reg_no || '[reģ. Nr.]')}${d.vat_no ? `, PVN maksātāja Nr. ${esc(d.vat_no)}` : ''}${d.address ? `, adrese ${esc(d.address)}` : ''}, kuras vārdā rīkojas ${esc(d.name || '[vārds, uzvārds]')}`
    : `<strong>${esc(d.name || '[vārds, uzvārds]')}</strong>${d.personal_code ? `, personas kods ${esc(d.personal_code)}` : ''}${d.address ? `, adrese ${esc(d.address)}` : ''}`;
  const overtime = Number(d.overtime) > 0 ? `${eur(d.overtime)} bez PVN par katru iesākto stundu` : 'pēc Pušu rakstiskas vienošanās';
  const P = (n, t) => `<p>${n} ${t}</p>`;

  return `
    <h1>PAKALPOJUMA LĪGUMS Nr. ${esc(number)}</h1>
    <p class="place">Rīgā, ${dmy(d.date_signed)}</p>
    <p><strong>SIA “Stonks”</strong> (zīmols Impromotion), reģistrācijas Nr. 40203478847, PVN maksātāja Nr. LV40203478847, juridiskā adrese Liepu iela 28, Rēzekne, kuras vārdā saskaņā ar statūtiem rīkojas valdes loceklis Rihards Zeiļa (turpmāk Izpildītājs), no vienas puses, un</p>
    <p>${party} (turpmāk Pasūtītājs), no otras puses,</p>
    <p>abi kopā turpmāk Puses, noslēdz šo līgumu.</p>

    <h3>1. Līguma priekšmets un apjoms</h3>
    ${P('1.1.', `Izpildītājs Pasūtītāja pasākumā sniedz šādus pakalpojumus: ${esc(d.includes || '[kas ir cenā]')} (turpmāk Pakalpojumi).`)}
    ${P('1.2.', `Pasākums: ${esc(event)}.`)}
    ${P('1.3.', 'Programmu, laika plānu un tehniskās prasības Puses saskaņo rakstiski, arī e-pastā, ne vēlāk kā 5 darba dienas pirms pasākuma. Rakstiski saskaņotā programma ir šī līguma daļa.')}
    ${P('1.4.', 'Līguma cenā ir tikai 1.1. punktā minētie Pakalpojumi. Papildu darbus, papildu izpildītājus, mēģinājumus, scenārija rakstīšanu, transportu ārpus Rīgas, nakšņošanu un citus izdevumus, kas nav minēti 1.1. punktā, Izpildītājs nodrošina tikai pēc Pušu rakstiskas vienošanās par to apjomu un cenu.')}
    ${P('1.5.', `Ja pasākums pēc Pasūtītāja lūguma vai vainas ilgst ilgāk par saskaņoto laiku, Izpildītājs var turpināt darbu, un Pasūtītājs par to samaksā ${overtime}. Izpildītājam nav pienākuma palikt ilgāk par saskaņoto laiku.`)}

    <h3>2. Cena un apmaksa</h3>
    ${P('2.1.', `Pakalpojumu cena ir ${eur(net)} bez PVN${d.vat ? `, PVN 21 % ir ${eur(vat)}, kopā ${eur(total)}` : ''} (turpmāk Līguma summa).`)}
    ${P('2.2.', esc(d.payment))}
    ${P('2.3.', 'Ja Pasūtītājs nav samaksājis avansu vai priekšapmaksu noteiktajā termiņā, Izpildītājs var nerezervēt pasākuma datumu un izpildītājus, kā arī atkāpties no līguma, par to rakstiski paziņojot Pasūtītājam.')}
    ${P('2.4.', 'Par maksājuma kavējumu Pasūtītājs maksā līgumsodu 0,1 % apmērā no laikā nesamaksātās summas par katru kavējuma dienu, bet kopā ne vairāk kā 10 % no laikā nesamaksātās summas. Līgumsoda samaksa neatbrīvo no pamatsaistības izpildes.')}
    ${P('2.5.', 'Rēķinus Izpildītājs sūta uz Pasūtītāja e-pastu, kas norādīts šajā līgumā. Rēķins ir derīgs bez paraksta.')}

    <h3>3. Izpildītāja pienākumi</h3>
    ${P('3.1.', 'Izpildītājs ierodas laikus, sniedz Pakalpojumus profesionāli un atbilstoši saskaņotajai programmai, kā arī ievēro pasākuma vietas noteikumus.')}
    ${P('3.2.', 'Ja kāds no izpildītājiem slimības vai cita neparedzēta iemesla dēļ nevar ierasties, Izpildītājs nodrošina līdzvērtīgu aizvietotāju un par to informē Pasūtītāju. Ja tas nav iespējams, Izpildītājs atmaksā Pasūtītājam visu par šo Pakalpojumu daļu samaksāto summu. Citas Izpildītāja saistības šajā gadījumā nerodas.')}

    <h3>4. Pasūtītāja pienākumi</h3>
    ${P('4.1.', 'Pasūtītājs nodrošina Izpildītājam piekļuvi pasākuma vietai vismaz 60 minūtes pirms uzstāšanās, vietu, kur sagatavoties, kontaktpersonu pasākuma dienā, kā arī saskaņoto tehniku, skaņu, apgaismojumu un elektrības pieslēgumu, ja tie vajadzīgi.')}
    ${P('4.2.', 'Pasūtītājs savlaicīgi sniedz Izpildītājam informāciju, kas vajadzīga Pakalpojumu sniegšanai: viesu sastāvu, pasākuma mērķi, tēmas, kuras nav vēlams aizskart, un citas būtiskas norādes. Izpildītājs neatbild par sekām, ja šāda informācija nav sniegta.')}
    ${P('4.3.', 'Pasūtītājs nodrošina drošu vidi un atbild par viesu uzvedību. Ja pasākumā tiek apdraudēta izpildītāju drošība vai pret izpildītājiem ir vērsta aizskaroša rīcība un Pasūtītājs to nenovērš, Izpildītājs var pārtraukt Pakalpojumu sniegšanu, un Līguma summa netiek samazināta.')}
    ${P('4.4.', 'Pasūtītājs atlīdzina zaudējumus, ko pasākuma laikā Izpildītāja vai izpildītāju mantai nodara Pasūtītāja viesi vai darbinieki.')}

    <h3>5. Pakalpojumu pieņemšana un pretenzijas</h3>
    ${P('5.1.', 'Pasūtītājs apzinās, ka improvizācija pēc būtības nav iepriekš uzrakstīta un katrs priekšnesums ir atšķirīgs. Izpildītājs ievēro saskaņoto programmu, tēmas un ierobežojumus, bet konkrēts teksts, joki un sižets iepriekš netiek saskaņoti.')}
    ${P('5.2.', 'Pretenzijas par Pakalpojumu kvalitāti vai apjomu Pasūtītājs iesniedz rakstiski 3 darba dienu laikā pēc pasākuma, norādot konkrētus trūkumus. Ja šajā termiņā pretenzija nav saņemta, Pakalpojumi uzskatāmi par sniegtiem pilnā apjomā un pieņemtiem.')}
    ${P('5.3.', 'Pretenzijas iesniegšana neatbrīvo Pasūtītāju no apmaksas par to Pakalpojumu daļu, par kuru pretenziju nav.')}

    <h3>6. Atcelšana, pārcelšana un nepārvarama vara</h3>
    ${P('6.1.', esc(d.cancel))}
    ${P('6.2.', 'Pasūtītājs var vienu reizi bez maksas pārcelt pasākumu uz citu datumu 6 mēnešu laikā, ja par to rakstiski paziņo vismaz 14 dienas pirms pasākuma un izpildītāji jaunajā datumā ir pieejami. Pārcelšanu, kas pieteikta vēlāk, uzskata par atcelšanu.')}
    ${P('6.3.', 'Puses neatbild par saistību neizpildi, ko izraisījusi nepārvarama vara: dabas katastrofa, epidēmija, valsts iestāžu aizliegums, karadarbība vai cits apstāklis, ko Puse nevarēja paredzēt un novērst. Šādā gadījumā Puses vienojas par jaunu datumu, bet, ja jaunu datumu 6 mēnešu laikā atrast nav iespējams, Izpildītājs atmaksā samaksāto summu, atskaitot jau radušos pamatotos izdevumus.')}

    <h3>7. Atbildība</h3>
    ${P('7.1.', 'Izpildītāja kopējā atbildība saskaņā ar šo līgumu nepārsniedz Līguma summu. Izpildītājs neatbild par netiešiem zaudējumiem, tostarp par negūto peļņu un reputācijas kaitējumu.')}
    ${P('7.2.', 'Izpildītājs neatbild par pasākuma vietas, tehnikas, ēdināšanas un citu trešo personu pakalpojumu kvalitāti, ja tos nenodrošina Izpildītājs.')}

    <h3>8. Izpildītāji un tieša sadarbība</h3>
    ${P('8.1.', 'Pakalpojumus sniedz Izpildītāja piesaistīti aktieri, vadītāji un citi izpildītāji. Pasūtītājs šī līguma darbības laikā un 12 mēnešus pēc pasākuma nepiesaista šos izpildītājus līdzīgu pakalpojumu sniegšanai tieši vai ar trešās personas starpniecību, apejot Izpildītāju, ja vien Puses par to rakstiski nevienojas.')}
    ${P('8.2.', 'Ja Pasūtītājs pārkāpj 8.1. punktu, tas samaksā Izpildītājam līgumsodu Līguma summas apmērā par katru pārkāpuma gadījumu.')}

    <h3>9. Foto, video un intelektuālais īpašums</h3>
    ${P('9.1.', 'Pasūtītājs var fotografēt un filmēt pasākumu un izmantot šos ierakstus iekšējām vajadzībām un sociālajos tīklos, atzīmējot Impromotion. Ierakstu izmantošanai reklāmā vai citā komerciālā nolūkā vajadzīga Izpildītāja rakstiska piekrišana.')}
    ${P('9.2.', 'Programmas formāts, scenāriji, spēles un citi Izpildītāja radītie materiāli paliek Izpildītāja īpašumā. Pasūtītājs tos neizmanto un nenodod trešajām personām bez Izpildītāja rakstiskas piekrišanas.')}
    ${P('9.3.', 'Izpildītājs var savā portfolio un sociālajos tīklos minēt Pasūtītāju un publicēt pasākuma fotogrāfijas, ja Pasūtītājs pirms pasākuma rakstiski nav iebildis.')}

    <h3>10. Konfidencialitāte un personas dati</h3>
    ${P('10.1.', 'Puses neizpauž trešajām personām šī līguma cenu un otras Puses komercinformāciju, izņemot normatīvajos aktos noteiktos gadījumus.')}
    ${P('10.2.', 'Puses apstrādā otras Puses un tās pārstāvju personas datus tikai šī līguma izpildei un saskaņā ar normatīvajiem aktiem.')}

    <h3>11. Nobeiguma noteikumi</h3>
    ${P('11.1.', 'Līgums stājas spēkā, kad to parakstījušas abas Puses, un ir spēkā līdz saistību pilnīgai izpildei. Līgums un rakstiski saskaņotā programma ietver visu Pušu vienošanos; iepriekšējās mutiskās norunas nav saistošas.')}
    ${P('11.2.', 'Līguma grozījumi ir spēkā, ja tie noformēti rakstiski. Par rakstisku saziņu uzskata arī e-pastu uz šajā līgumā norādītajām adresēm.')}
    ${P('11.3.', 'Līgumam piemēro Latvijas Republikas tiesību aktus. Strīdus Puses vispirms risina sarunās, bet, ja vienoties neizdodas, strīdu izšķir Latvijas Republikas tiesa.')}
    ${P('11.4.', 'Līgumu paraksta ar drošu elektronisko parakstu, elektroniski impromotion.lv līgumu parakstīšanas sistēmā vai divos eksemplāros, pa vienam katrai Pusei. Puses atzīst, ka līgums, kas parakstīts impromotion.lv sistēmā, ir parakstīts un Pusēm saistošs.')}

    <div class="sig">
      <div><strong>Izpildītājs</strong><br>SIA “Stonks” (Impromotion)<br>Reģ. Nr. 40203478847<br>hello@impromotion.lv, +371 20 381 931<br>Valdes loceklis Rihards Zeiļa<div class="line">paraksts</div></div>
      <div><strong>Pasūtītājs</strong><br>${d.type === 'company' ? `${esc(d.company)}<br>Reģ. Nr. ${esc(d.reg_no)}<br>` : `${esc(d.name)}<br>`}${esc([d.email, d.phone].filter(Boolean).join(', '))}${d.type === 'company' ? `<br>${esc(d.name)}` : ''}<div class="line">paraksts</div></div>
    </div>`;
}
