// Aggiornamento giornaliero: legge le fonti, toglie doppioni ed eventi conclusi, scrive pubblica/eventi.js
// Una fonte che non risponde conserva gli ultimi dati buoni. Uso: node aggiorna.mjs [--controlla]
import{readFileSync as leggi,writeFileSync as scrivi,existsSync}from'node:fs';
import{testo,periodo,periodi,somiglia,chiave,titolo,doppi,tipo,vietato}from'./lettura.mjs';
const QUI=new URL('.',import.meta.url),f=n=>new URL(n,QUI),json=n=>JSON.parse(leggi(f(n),'utf8'));
const OGGI=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Rome'}),UA='Mozilla/5.0 (compatible; italia-in-mostra-bot)',GIORNI_MAX=3,PAGINE_MAX=30;
const REG=Object.entries({piemonte:'TO VC NO CN AT AL BI VB',valledaosta:'AO',lombardia:'VA CO SO MI BG BS PV CR MN LC LO MB',trentino:'TN BZ',veneto:'VR VI BL TV VE PD RO',friuli:'UD GO TS PN',liguria:'IM SV GE SP',emilia:'PC PR RE MO BO FE RA FC RN',toscana:'MS LU PT FI LI PI AR SI GR PO',umbria:'PG TR',marche:'PU AN MC AP FM',lazio:'VT RI RM LT FR',abruzzo:'AQ TE PE CH',molise:'CB IS',campania:'CE BN NA AV SA',puglia:'FG BA TA BR LE BT',basilicata:'PZ MT',calabria:'CS CZ RC KR VV',sicilia:'TP PA ME AG CL EN CT RG SR',sardegna:'SS NU CA OR SU'}).flatMap(([r,p])=>p.split(' ').map(x=>[x,r])),DI=Object.fromEntries(REG);
const attesa=ms=>new Promise(r=>setTimeout(r,ms));
async function prendi(u,prove=2){for(let i=1;;i++)try{const r=await fetch(u,{headers:{'User-Agent':UA},signal:AbortSignal.timeout(20000)});if(!r.ok)throw Error('risposta '+r.status);return await r.text()}catch(e){if(i>=prove)throw e;await attesa(1500)}}
async function gruppo(l,n,fn){const out=[],q=[...l.entries()];await Promise.all(Array.from({length:n},async()=>{for(let x;x=q.shift();)out[x[0]]=await fn(x[1])}));return out}
const NOMI={mostre:'Mostra',musei:'Apertura',incontri:'Incontro',spettacoli:'Spettacolo',visite:'Visita',altro:'Programma'};
const evento=(o,fonte)=>{const k=o.k||tipo(o.y,o.t);return{u:o.u,l:o.l,t:titolo(o.t),k,y:o.y&&!/^altro$|on.?(site|line)/i.test(o.y)?o.y:NOMI[k],s:o.s,e:o.e,v:o.v.slice(0,90),c:o.c,r:DI[o.p],p:o.p,f:fonte}};

async function ministero(){
  const B='https://cultura.gov.it/eventi/cerca-evento?regione=tutte-le-regioni&tipo=tutte-le-tipologie&grande_evento=0&page=',U=new Set();
  for(let i=1;i<=PAGINE_MAX;i++){const n=U.size;for(const m of(await prendi(B+i)).matchAll(/https:\/\/cultura\.gov\.it\/evento\/[^"'<\s]+/g))U.add(m[0]);if(U.size===n)break}
  const M='gen feb mar apr mag giu lug ago set ott nov dic'.split(' ');let persi=0;
  const L=await gruppo([...U],4,async u=>{let h;try{h=await prendi(u)}catch{persi++;return}
    const t=testo(h),d=x=>{const m=new RegExp(`(20\\d\\d) (\\d{1,2}) (\\w{3}) ${x}`).exec(t),i=m?M.indexOf(m[3].toLowerCase()):-1;return i<0?null:`${m[1]}-${String(i+1).padStart(2,'0')}-${m[2].padStart(2,'0')}`};
    const ti=testo(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(h)?.[1]||''),y=testo(/Tipo Evento:<\/small>\s*<strong[^>]*>([\s\S]*?)<\/strong>/.exec(h)?.[1]||''),o=/Posizione (.{3,220}?)\s(?:-\s*)?(\d{5}) ([^()]{2,40}?) \((\w\w)\)/.exec(t),s=d('Inizio evento'),e=d('Fine evento');
    if(!ti||!s||!e||e<s||!o||!DI[o[4]])return;
    const v=o[1].split(/\s(?=(?:via|viale|piazza|piazzale|piazzetta|largo|corso|vicolo|lungo\w*|salita|strada|contrada|località|loc\.)(?:\s|$))/i)[0].replace(/^[ ,–-]+|[ ,–-]+$/g,'')||o[3];
    return evento({u:u.split('/').pop(),l:u,t:ti,y,s,e,v,c:titolo(o[3]===o[3].toUpperCase()?o[3][0]+o[3].slice(1).toLowerCase():o[3]),p:o[4]},'Ministero della Cultura')});
  if(persi>U.size/4)throw Error(`${persi} schede su ${U.size} non lette`);return L.filter(Boolean);
}
async function altoAdige(){
  const out=[];for(let i=1;i<=PAGINE_MAX;i++){const r=JSON.parse(await prendi(`https://tourism.api.opendatahub.com/v1/Event?pagenumber=${i}&pagesize=200&active=true&language=it&begindate=${OGGI}&fields=Id,Detail.it.Title,DateBegin,DateEnd,ContactInfos.it.City,ContactInfos.it.CompanyName,ContactInfos.it.Url,LocationInfo.MunicipalityInfo.Name.it,LicenseInfo.License`));
    for(const x of r.Items){const t=x['Detail.it.Title'],s=x.DateBegin?.slice(0,10),e=x.DateEnd?.slice(0,10),c=x['LocationInfo.MunicipalityInfo.Name.it'];
      if(!t||!s||!e||e<OGGI||!c||x['LicenseInfo.License']!=='CC0'||!/\b(mostr[ae]|esposizion[ei])\b/i.test(t)||/mercat|tren|degusta|bestiame|visit|laborator|vin[io]\b|conigli|presep|settimana|pista|corso|aperitivo|kopie|gusto|slittino/i.test(t)||t.length<8||Date.parse(e)-Date.parse(s)<7*864e5||Date.parse(e)-Date.parse(s)>730*864e5)continue;
      const n=t.replace(/\p{Extended_Pictographic}|\ufe0f/gu,'').replace(/^["“”]|["“”]$|^mostra( speciale| fotografica)?\s*[:|–-]\s*|\s*[|–-]\s*mostra( speciale| temporanea| d[’']arte)?\s*$/gi,'').trim();if(chiave(n).length<2)continue;
      const w=x['ContactInfos.it.Url']||'',l=/^https?:\/\//.test(w)?w:'https://www.suedtirol.info/it/it/esperienze-ed-eventi/eventi-alto-adige';
      out.push(evento({u:'bz-'+x.Id,l,t:n,k:'mostre',s,e,v:x['ContactInfos.it.CompanyName']||c,c,p:'BZ'},'Open Data Hub Alto Adige'))}
    if(!r.NextPage)break}return out;
}
async function barberini(){
  return JSON.parse(await prendi('https://barberinicorsini.org/wp-json/wp/v2/evento?per_page=60')).flatMap(x=>{const z=s=>/^\d{8}$/.test(s||'')?`${s.slice(0,4)}-${s.slice(4,6)}-${s.slice(6)}`:null,s=z(x.acf?.inizio_evento),e=z(x.acf?.fine_evento),t=testo(x.title.rendered);
    return s&&e&&s<=e&&Date.parse(e)-Date.parse(s)>14*864e5&&!SCARTA.test(t)?[evento({u:'bc-'+x.id,l:x.link,t,k:'mostre',s,e,v:'Palazzo Barberini e Galleria Corsini',c:'Roma',p:'RM'},'Gallerie Nazionali Barberini Corsini')]:[]});
}
const SCARTA=/^(mostre?|nuova mostra|eventi|news|home|menu|cookie|in corso|archivio)$|visit[ae] (guidat|alle)|laborator|attivit[aà]|avviso|chiusur|bigliett|newsletter|conferenza|workshop|concerto|aperitivo|privacy|cookie|\borari\b|per la scuola|e la scuola|in famiglia|famiglie|corso di|al museo\b.*(gratuit|mese)|aperture straordinarie|finissage|presentazione|^le collezioni$|programmazione/i;
const CITTA=[...new Set([...json('fonti.json').musei.map(m=>m.c),'Bologna','Verona','Padova','Palermo','Bari','Catania','Trieste','Ancona','Perugia'])];
async function museo(m){
  const base=new URL(m.u[0]).hostname.replace(/^www\./,''),re=new RegExp(m.l,'i'),rob={},L=new Set(),perso=[],elenchi=[];
  const lecito=async k=>!vietato(rob[k.origin]??=await prendi(k.origin+'/robots.txt',1).catch(()=>''),k.pathname);
  for(const u of m.u)try{const h=await prendi(u);elenchi.push(testo(h));for(const x of h.matchAll(/href=["']([^"'#]+)/g)){let k;try{k=new URL(x[1].replace(/&amp;/g,'&'),u)}catch{continue}
    k.search='';const n=k.hostname.replace(/^www\./,'');if(k.protocol==='https:'&&(n===base||m.x&&new RegExp(m.x).test(n))&&re.test(k.href)&&!m.u.includes(k.href)&&!/\/(en|de|feed|page)\/|\.(jpg|png|pdf|css|js|ico)$|privacy|cookie/i.test(k.href)&&!SCARTA.test(decodeURI(k.pathname).split('/').filter(Boolean).pop().replace(/-/g,' '))&&await lecito(k))L.add(k.href)}}catch(e){perso.push(e.message)}
  if(perso.length===m.u.length)throw Error(perso[0]);
  const out=[];for(const u of[...L].slice(0,PAGINE_MAX)){let h;try{h=await prendi(u,1)}catch{perso.push(u);continue}
    const intera=testo(/<title[^>]*>([\s\S]*?)<\/title>/i.exec(h)?.[1]||''),og=[testo(/<meta[^>]+property=["']og:title["'][^>]+content="([^"]*)"/i.exec(h)?.[1]||''),intera].map(x=>x.split(/\s+[|–-]\s+|\s*\|/)[0]),slug=decodeURI(new URL(u).pathname).split('/').filter(Boolean).pop();
    const h1=[...h.matchAll(/<h1[^>]*>([\s\S]*?)<\/h1>/gi)].map(x=>testo(x[1].replace(/<br[^>]*>|<\/(div|p)>/gi,' ¶ ')).replace(/^[¶ ]+|[¶ ]+$/g,'').replace(/([.:;,!?…])?\s*(¶\s*)+/g,(_,c)=>(c||'.')+' ')).filter(x=>x.length<140);
    // Il titolo buono è quello che somiglia all'indirizzo della pagina
    const t0=[...h1,...og,...(m.k?[slug.replace(/^mostra-/,'').replace(/-/g,' ').replace(/^./,c=>c.toUpperCase())]:[])].find(x=>x&&!SCARTA.test(x)&&chiave(x).some(w=>chiave(slug).includes(w)));if(!t0)continue;
    const t=t0.replace(/^["“](.+)["”] in mostra\b.*$/i,'$1').replace(/^mostra[:\s]+/i,'').replace(/^[“"«](.*)[”"»]\.?$/,'$1').replace(new RegExp('\\s+[-–|]\\s+'+m.n+'$','i'),'').trim();
    if(t.length<4||SCARTA.test(t)||CITTA.some(c=>c!==m.c&&t.endsWith(' a '+c)))continue;
    // La data deve stare subito dopo il titolo, altrimenti può essere di un'altra mostra
    const q=t0.toLowerCase().split(/[.:]\s/)[0].slice(0,40);let d=null;for(const tx of[testo(h),...(m.el?elenchi:[])]){const low=tx.toLowerCase();for(let i=low.indexOf(q);i>=0&&!d;i=low.indexOf(q,i+1))d=periodo(tx.slice(i,i+900))}
    if(!d||d.e<OGGI||Date.parse(d.e)-Date.parse(d.s)<14*864e5)continue;
    const v=m.x&&/\|\s*([^|]{4,60})$/.exec(intera)?.[1].trim()||m.n;
    out.push(evento({u:'m-'+new URL(u).hostname.replace(/^www\./,'').split('.')[0]+new URL(u).pathname.replace(/\/$/,'').replace(/[^\w-]+/g,'-').slice(-70),l:u,t,k:'mostre',s:d.s,e:d.e,v,c:m.c,p:m.p},chiaveF(m)));await attesa(250)}
  // Stesse date per più titoli: tiene solo quelli che l'elenco del museo conferma
  const vicino=x=>elenchi.some(z=>periodi(z).some(r=>r.s===x.s&&r.e===x.e&&somiglia(x.t,z.slice(Math.max(0,r.i-220),r.i))>=.6));
  const soli=out.filter((x,i)=>!out.slice(0,i).some(y=>doppi(x,y)));
  const sicuri=soli.filter(x=>soli.filter(y=>y.s===x.s&&y.e===x.e).length<2||vicino(x));
  if(!sicuri.length)throw Error(`nessuna mostra leggibile (${L.size} pagine viste)`);return sicuri;
}
// Musei con il calendario "The Events Calendar", che ha una sua API
async function calendario(m){
  const r=JSON.parse(await prendi(`${m.t}/wp-json/tribe/events/v1/events?per_page=50&start_date=2024-01-01&ends_after=${OGGI}`));
  return r.events.flatMap(x=>{const t=testo(x.title),s=x.start_date.slice(0,10),e=x.end_date.slice(0,10);return e>=OGGI&&Date.parse(e)-Date.parse(s)>=14*864e5&&!SCARTA.test(t)?[evento({u:'m-'+new URL(m.t).hostname.replace(/^www\./,'').split('.')[0]+'-'+x.id,l:x.url,t,k:'mostre',s,e,v:m.n,c:m.c,p:m.p},chiaveF(m))]:[]});
}
const chiaveF=m=>m.n.startsWith('Gallerie d')?m.n+' '+m.c:m.n;

const SOLO=process.env.SOLO&&new RegExp(process.env.SOLO,'i'); // prova di poche fonti, senza scrivere
async function aggiorna(){
  const prima=existsSync(f('stato.json'))?json('stato.json'):{fonti:{},eventi:[]},{musei}=json('fonti.json');
  const FONTI=[['Ministero della Cultura',ministero],['Open Data Hub Alto Adige',altoAdige],['Gallerie Nazionali Barberini Corsini',barberini],...musei.map(m=>[chiaveF(m),()=>m.t?calendario(m):museo(m)])],fonti={};
  const tutti=(await gruppo(FONTI.filter(([n])=>!SOLO||SOLO.test(n)),10,async([n,fn])=>{try{const E=await fn();fonti[n]={ok:OGGI,n:E.length};return E}catch(e){fonti[n]={ok:prima.fonti[n]?.ok??null,dal:prima.fonti[n]?.dal??OGGI,errore:e.message};return prima.eventi.filter(x=>x.f===n)}})).flat();
  if(SOLO){for(const x of tutti)console.log([x.f.slice(0,16),x.t,x.s,x.e,x.v,x.l.slice(-50)].join(' | '));for(const[n,x]of Object.entries(fonti))if(x.errore)console.log('!!',n,x.errore);return}
  // I dati curati a mano valgono finché la mostra è aperta; le collezioni permanenti non hanno fine
  tutti.push(...json('curati.json').map(x=>({...x,f:x.v})));
  // Musei prima del Ministero: a parità di mostra resta la pagina del museo
  tutti.sort((a,b)=>(a.f==='Ministero della Cultura')-(b.f==='Ministero della Cultura'));
  const eventi=[],visti=new Set();for(const x of tutti)if(x.e>=OGGI&&x.r&&/^https?:\/\//.test(x.l)&&!visti.has(x.u)&&!eventi.some(y=>doppi(x,y))){visti.add(x.u);eventi.push(x)}
  eventi.sort((a,b)=>a.e.localeCompare(b.e)||a.t.localeCompare(b.t,'it'));
  if(eventi.length<prima.eventi.length/2)throw Error(`solo ${eventi.length} eventi contro ${prima.eventi.length}: non scrivo`);
  const fissi=json('permanenti.json').map(([t,v,c,p,l,q],i)=>({u:'p-'+p+i,l,t,k:'permanenti',y:'Collezione permanente',s:'',e:'9999-12-31',v,c,r:DI[p],p,f:v,q}));
  scrivi(f('stato.json'),JSON.stringify({fonti,eventi},null,1)+'\n');
  scrivi(f('pubblica/eventi.js'),`window.EVENTI=${JSON.stringify({il:OGGI,eventi:[...eventi,...fissi]}).replace(/</g,'\\u003c')};\n`);
  console.log(`${eventi.length} eventi e ${fissi.length} collezioni, ${OGGI}`);for(const[n,x]of Object.entries(fonti))console.log(x.errore?'  !!':'  ok',n,x.errore||x.n);
}
function controlla(){const V=Object.entries(json('stato.json').fonti).filter(([,x])=>x.errore&&x.ok&&Date.now()-Date.parse(x.dal)>GIORNI_MAX*864e5);if(V.length){for(const[n,x]of V)console.error(`${n}: non risponde dal ${x.dal}. ${x.errore}`);process.exit(1)}console.log('fonti in ordine')}
await(process.argv.includes('--controlla')?controlla():aggiorna());
