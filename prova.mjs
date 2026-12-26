import{readFileSync}from'node:fs';
import assert from'node:assert/strict';import{testo,periodo,periodi,somiglia,titolo,doppi,tipo,vietato}from'./lettura.mjs';
const P=(t,s,e)=>{const r=periodo(testo(t));assert.deepEqual(r&&[r.s,r.e],s&&[s,e],t)};
P('Dal 26 settembre 2025 al 25 gennaio 2026','2025-09-26','2026-01-25');P('15 Ott - 02 Mag 2027','2026-10-15','2027-05-02');P('4 Dic 2026 > 5 Set 2027','2026-12-04','2027-09-05');
P('20.02.2026-31.01.2027','2026-02-20','2027-01-31');P('dal 19 Febbraio al 27 Giugno 2027','2027-02-19','2027-06-27');P('dal 3 al 20 marzo 2027','2027-03-03','2027-03-20');P('19 gen 2027 / 22 giu 2027','2027-01-19','2027-06-22');
P('8 ottobre 2026 &#8211; 21 febbraio 2027','2026-10-08','2027-02-21');P('dall’8 marzo all’11 luglio 2027','2027-03-08','2027-07-11');P('da sabato 24 ott 2026 | a domenica 14 feb 2027','2026-10-24','2027-02-14');P('09.10.2026__31.01.2027','2026-10-09','2027-01-31');P('sabato 26 settembre 2026 - domenica 24 gennaio 2027','2026-09-26','2027-01-24');P('17/12/2026 - 21/02/2027','2026-12-17','2027-02-21');
assert.equal(periodi('A 1 gennaio - 3 marzo 2027 B 2 aprile - 4 maggio 2027').length,2);assert(somiglia('Pontormo','Orari Pontormo Dal 9')===1&&somiglia('Napoli Ottocento','Orari Pontormo')===0);
P('31 febbraio - 3 marzo 2027',null);P('aperto dalle 10 alle 18, tel. 055 12 34',null);P('dal 1° dicembre 2026 al 10 gennaio 2027','2026-12-01','2027-01-10');
assert.equal(titolo('IL METODO GIACOMO E LA LUCE'),'Il Metodo Giacomo e la Luce');assert.equal(tipo('Altro','Mostra: x'),'mostre');
const a={p:'FI',k:'mostre',s:'2026-09-25',e:'2027-01-24',t:'Broken. Il potere del frammento'};assert(doppi(a,{...a,t:'Mostra "Broken - Il potere del frammento"'}));assert(!doppi(a,{...a,t:'Joanna Piotrowska. Burrowed'}));assert(!doppi(a,{...a,p:'PI'}));
assert(vietato('User-agent: *\nDisallow: /admin','/admin/x'));assert(!vietato('User-agent: *\nDisallow:','/mostre'));assert(!vietato('User-agent: Bad\nDisallow: /','/mostre'));assert(vietato('User-agent: *\nDisallow: /\nAllow: /pub','/mostre'));
// Collezioni permanenti: campi completi, nessun doppione, almeno una per ognuna delle 107 province
const C=JSON.parse(readFileSync(new URL('permanenti.json',import.meta.url),'utf8')),chi=C.map(([,v,c,p])=>v+c+p);
assert(C.every(x=>x.length===6&&x.slice(0,5).every(Boolean)&&/^https?:/.test(x[4])));assert.equal(new Set(chi).size,C.length,chi.filter((x,i)=>chi.indexOf(x)<i).join());assert.equal(new Set(C.map(x=>x[3])).size,107);
console.log('letture OK');
