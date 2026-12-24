// Lettura di date e titoli dalle pagine: funzioni pure, provate in prova.mjs
const MESI='gennaio febbraio marzo aprile maggio giugno luglio agosto settembre ottobre novembre dicembre'.split(' ');
const NOMI={quot:'"',amp:'&',apos:"'",nbsp:' ',ndash:'-',mdash:'-',rsquo:'’',lsquo:'‘',ldquo:'“',rdquo:'”',laquo:'«',raquo:'»',agrave:'à',egrave:'è',eacute:'é',igrave:'ì',ograve:'ò',ugrave:'ù',Egrave:'È',hellip:'…',lt:'<',gt:'>'};
export const testo=h=>h.replace(/<!--[\s\S]*?-->/g,' ').replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]+>/g,' ')
  .replace(/&#(x?)([\da-f]+);/gi,(_,x,n)=>{const c=parseInt(n,x?16:10);return c>31&&c<0x10ffff?String.fromCodePoint(c):' '}).replace(/&(\w+);/g,(m,n)=>NOMI[n]??m).replace(/[\s\u00a0\u200b]+/g,' ').trim();
const mese=m=>{const i=MESI.findIndex(x=>x.startsWith(m.toLowerCase().slice(0,3)));return i+1};
const iso=(g,m,a)=>{const s=`${a}-${String(m).padStart(2,'0')}-${String(g).padStart(2,'0')}`,d=new Date(s+'T12:00:00Z');return !isNaN(d)&&d.toISOString().startsWith(s)?s:null};
const NM='('+MESI.map(m=>m.slice(0,3)+'(?:'+m.slice(3)+')?').join('|')+')\\b\\.?',G='(\\d{1,2})[°º]?',A='(20\\d\\d)';
const SEP="\\s*(?:-|–|—|>|/|→|_+|\\|\\s*a\\s|(?:fino\\s+)?al(?:l['’])?\\s?)\\s*";
const FORME=[
  [new RegExp(`${G}\\s*${NM},?\\s*(?:${A})?${SEP}(?:\\w+(?:ì|to|ca)\\s+)?${G}\\s*${NM},?\\s*${A}`,'i'),m=>[m[1],mese(m[2]),m[3],m[4],mese(m[5]),m[6]]],
  [new RegExp(`\\b${G}${SEP}${G}\\s+${NM},?\\s*${A}`,'i'),m=>[m[1],mese(m[3]),m[4],m[2],mese(m[3]),m[4]]],
  [new RegExp(`(\\d{1,2})[./](\\d{1,2})(?:[./]${A})?${SEP}(\\d{1,2})[./](\\d{1,2})[./]${A}`,'i'),m=>[m[1],+m[2],m[3],m[4],+m[5],m[6]]],
];
// Tutti i periodi di un testo, in ordine
export function periodi(t){const L=[];for(let p=0,r;L.length<200&&(r=periodo(t.slice(p)));p+=r.i+r.n)L.push({s:r.s,e:r.e,i:p+r.i,n:r.n});return L}
// Quota delle parole del titolo presenti nel testo
export const somiglia=(ti,t)=>{const a=chiave(ti),b=new Set(chiave(t));return a.length?a.filter(w=>b.has(w)).length/a.length:0};
// Il primo periodo scritto nel testo, come {s,e,i}; null se non è chiaro
export function periodo(t){
  const T=FORME.map(([r,f])=>[r.exec(t),f]).filter(([m])=>m).sort((a,b)=>a[0].index-b[0].index);
  for(const[m,f]of T){const[g1,m1,a1,g2,m2,a2]=f(m),e=iso(g2,m2,a2),s=iso(g1,m1,a1||(m1>m2||m1===m2&&+g1>+g2?a2-1:a2));if(s&&e&&s<=e&&Date.parse(e)-Date.parse(s)<4*366*864e5)return{s,e,i:m.index,n:m[0].length}}
  return null;
}
const minuscole=new Set('di a da in con su per tra fra e o il lo la i gli le un una del dello della dei degli delle al allo alla ai agli alle dal dalla dai nel nella nei nelle sul sulla the of and'.split(' '));
export const titolo=t=>{t=t.replace(/\s+/g,' ').trim();if(t.length>12&&t===t.toUpperCase())t=t.toLowerCase().replace(/[\p{L}’']+/gu,(w,i,z)=>i&&minuscole.has(w)&&!/[.:]\s$/.test(z.slice(0,i))?w:w[0].toUpperCase()+w.slice(1));return t.length<=110?t:t.slice(0,110).replace(/\s\S*$/,'').replace(/[ ,.\-–]+$/,'')+'…'};
export const chiave=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').split(' ').filter(w=>w.length>2&&!['mostra','della','delle','degli','dei','del','the','una','nel','alla','con','per','sua','dal'].includes(w));
// Stesso evento: stessa provincia, date sovrapposte e quasi le stesse parole nel titolo
export function doppi(a,b){if(a.p!==b.p||a.k!==b.k||a.s>b.e||b.s>a.e)return false;const x=new Set(chiave(a.t)),y=new Set(chiave(b.t)),n=[...x].filter(w=>y.has(w)).length,m=Math.min(x.size,y.size);if(!m)return false;return n/m>=.75&&(m>=2||x.size===y.size||Math.abs(Date.parse(a.e)-Date.parse(b.e))<3*864e5)}
export function tipo(t,ti=''){t=(t||'').toLowerCase();if(!t||t==='altro'||/on.?site|digital/.test(t))t+=' '+ti.toLowerCase();for(const[k,r]of[['mostre',/mostra|mostre|inaugurazione|esposizione/],['musei',/apertura/],['incontri',/incontro|presentazione|convegno|seminario|conferenza/],['spettacoli',/concerto|spettacolo|festival|proiezione/],['visite',/didattica|itinerario|visita|laboratorio/]])if(r.test(t))return k;return'altro'}
export const vietato=(robots,path)=>{let mio=false,prima=false,no=[],si=[];for(const r of robots.split(/\r?\n/)){const m=/^\s*(user-agent|disallow|allow)\s*:\s*([^#]*)/i.exec(r);if(!m)continue;const k=m[1].toLowerCase(),v=m[2].trim();if(k==='user-agent'){mio=(prima&&mio)||v==='*';prima=true;continue}prima=false;if(mio&&v)(k==='allow'?si:no).push(v)}
  const L=l=>Math.max(-1,...l.filter(v=>new RegExp('^'+v.replace(/[.+?^{}()|[\]\\]/g,'\\$&').replace(/\*/g,'.*').replace(/\$$/,'$')).test(path)).map(v=>v.length));return L(no)>L(si)};
