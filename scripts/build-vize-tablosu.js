// /vize-tablosu/: "Pasaportunu seç" sayfası. Bordo (umuma mahsus) ya da yeşil (hususi) pasaport seçilir,
// ülkeler vizesiz / e-vize ya da varışta / vize gerekli / teyit gerekli gruplarında listelenir.
// Veri kaynağı: T.C. Dışişleri Bakanlığı 'Türk vatandaşlarının tabi olduğu vize uygulamaları' listesi (23 Aralık 2026) ve rehber yazıları.
// Kullanım: node scripts/build-vize-tablosu.js  (Firestore gerekmez). Veri değişince scripts/vize-ulkeler.json'u düzenle, çalıştır, build-static, push.
// KURAL: Yeşil pasaport verisi sadece resmi kaynakta teyit edilenler için yazılır, gerisi t:'u' (teyit gerekli) kalır. Tahmin yazma.
import { writeFileSync, mkdirSync, readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';
import { FOOT_HTML, CSS_V } from './site-parts.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'https://www.gezicorn.com';
const UPDATED = '23 Aralık 2026';

// t: v = vizesiz, e = e-vize / varışta vize, x = vize gerekli, u = yeşil için teyit gerekli
// Veri: scripts/vize-ulkeler.json (Dışişleri listesindeki tüm ülkeler). s alanı varsa rehber yazısı var, büyük kart olur.
const ROWS = JSON.parse(readFileSync(path.join(ROOT, 'scripts', 'vize-ulkeler.json'), 'utf-8'));

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slugTr = (s) => s.toLowerCase().replace(/ı/g, 'i').replace(/i̇/g, 'i').replace(/ş/g, 's').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o').replace(/ç/g, 'c');

const NAV = `<header class="gz-nav"><a class="gz-brand" href="/"><img src="/logo-128.png" alt="Gezicorn logo" width="38" height="38"><span>gezicorn</span></a>
<nav aria-label="Ana menü"><ul class="gz-links"><li><a class="hl2 on" href="/vize-tablosu/">Vize Tablosu</a></li><li><a href="/yazi/#vize">Vize</a></li><li><a href="/yazi/#rehber">Rehberler</a></li><li><a href="/yazi/#haber">Haberler</a></li><li><a href="/#bilet">Bilet ara</a></li><li><a class="hl" href="/danismanlik.html">Danışmanlık</a></li></ul></nav></header>`;

const HEAD_FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,800&family=Nunito+Sans:wght@400;600;700;800&family=IBM+Plex+Mono:wght@500;600&display=swap">
<link rel="stylesheet" href="/assets/gz.css?v=${CSS_V}">`;

const TITLE = 'Vizesiz Ülkeler Tablosu: Bordo ve Yeşil Pasaport';
const DESC = 'Bordo ya da yeşil pasaportunu seç, vizesiz gidebileceğin, e-vize alabileceğin ve vize gerektiren ülkeleri gör. Kalış süreleri ve rehber linkleri tek sayfada.';
const url = `${BASE}/vize-tablosu/`;

const kv = (o) => `<div class="vt-k"><b>${esc(o.k)}</b><span>${esc(o.n)}</span></div>`;
const GEN = ['Dışişleri listesine göre vizeden muaf.', 'Önceden e-vize ya da girişte vize alınabiliyor.', 'Yola çıkmadan önce konsolosluktan vize alınmalı.'];
const kvm = (o) => `<div class="vt-k"><b>${esc(o.k)}</b>${GEN.includes(o.n) ? '' : `<span>${esc(o.n)}</span>`}</div>`;
const big = ROWS.filter((r) => r.s), mini = ROWS.filter((r) => !r.s);
const dq = (r) => `data-tb="${r.pb.t}" data-ty="${r.py.t}" data-q="${esc(slugTr(r.u + ' ' + r.b))}"`;
const cards = big.map((r) => `<li class="vt-row" ${dq(r)}>
<div class="vt-top"><h3>${esc(r.u)}</h3><span class="vt-b">${esc(r.b)}</span></div>
<span class="vt-stamp" aria-hidden="true">Rehber</span>
<div class="kb">${kv(r.pb)}</div><div class="ky">${kv(r.py)}</div>
<a class="vt-go" href="/yazi/${r.s}/" aria-label="${esc(r.u)} rehberini oku">Rehberi oku →</a>
</li>`).join('\n');
const minis = mini.map((r) => `<li class="vt-mini" ${dq(r)}>
<h3>${esc(r.u)}</h3><span class="vt-b">${esc(r.b)}</span>
<div class="kb">${kvm(r.pb)}</div><div class="ky">${kvm(r.py)}</div>
</li>`).join('\n');

// AI arama motorlarinin (ChatGPT, Perplexity, Gemini) karsilastirma verisini dogrudan alintilayabilmesi icin
// her ulkeyi bordo/yesil pasaport durumuyla birlikte ItemList olarak da isaretliyoruz (18 Kasim 2026, ai-seo skill).
const itemList = {
  '@type': 'ItemList', name: 'Türk pasaportuyla vizesiz, e-vize ve vize gerektiren ülkeler', numberOfItems: ROWS.length,
  itemListElement: ROWS.map((r, i) => ({
    '@type': 'ListItem', position: i + 1,
    item: {
      '@type': 'Country', name: r.u,
      description: `Bordo (umuma mahsus) pasaport: ${r.pb.k}. Yeşil (hususi) pasaport: ${r.py.k}.`,
    },
  })),
};

const jsonld = JSON.stringify({
  '@context': 'https://schema.org', '@type': 'WebPage', name: TITLE, url, description: DESC, inLanguage: 'tr-TR',
  isPartOf: { '@type': 'WebSite', name: 'Gezicorn', url: BASE + '/' },
  breadcrumb: { '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Ana sayfa', item: BASE + '/' },
    { '@type': 'ListItem', position: 2, name: 'Vize tablosu', item: url },
  ] },
  mainEntity: itemList,
});

const html = `<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${TITLE} | Gezicorn</title>
<meta name="description" content="${DESC}">
<meta name="robots" content="index,follow">
<link rel="canonical" href="${url}">
<meta property="og:site_name" content="Gezicorn"><meta property="og:locale" content="tr_TR"><meta property="og:type" content="website">
<meta property="og:url" content="${url}"><meta property="og:title" content="${TITLE} | Gezicorn"><meta property="og:description" content="${DESC}">
<meta property="og:image" content="${BASE}/og-default.png"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0F766E">
<link rel="icon" type="image/png" href="/logo-256.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/manifest.webmanifest">
${HEAD_FONTS}
<script type="application/ld+json">${jsonld}</script>
</head>
<body>
${NAV}
<main class="vt">
<span class="kicker">Pasaport sorgula</span>
<h1>Pasaportunu seç, <mark>nereye</mark> gidebileceğini gör</h1>
<p class="vt-lead">Önce hangi pasaporta sahip olduğunu seç. Sana uygun vizesiz, e-vizeli ve vize gerektiren ülkeleri ayrı ayrı listeleyelim. Dünyadaki ${ROWS.length} ülke ve bölge var; rehberi olanlar büyük kartta. Bilgiler <b>${UPDATED}</b> itibarıyla T.C. Dışişleri Bakanlığı listesinden derlendi.</p>

<p class="vt-step">1. Pasaportunu seç</p>
<div class="vt-pass" role="group" aria-label="Pasaport türü">
<button type="button" class="pp" data-p="b" aria-pressed="true"><span class="pbook bordo" aria-hidden="true"></span><span><b>Bordo pasaport</b><small>Umuma mahsus. Çoğu kişinin kullandığı standart pasaport (kırmızı da denir).</small></span></button>
<button type="button" class="pp" data-p="y" aria-pressed="false"><span class="pbook yesil" aria-hidden="true"></span><span><b>Yeşil pasaport</b><small>Hususi damgalı. Belirli kamu görevlileri ve yakınları için.</small></span></button>
</div>

<p class="vt-step">2. Ne aradığını seç</p>
<div class="vt-stats c3" id="vts" role="group" aria-label="Vize durumu">
<button type="button" class="st" data-tab="v" aria-pressed="true"><span class="n" data-n="v">0</span><span class="l">Vizesiz gidilen</span></button>
<button type="button" class="st" data-tab="e" aria-pressed="false"><span class="n" data-n="e">0</span><span class="l">E-vize / varışta</span></button>
<button type="button" class="st" data-tab="x" aria-pressed="false"><span class="n" data-n="x">0</span><span class="l">Vize gerekli</span></button>
<button type="button" class="st" data-tab="u" aria-pressed="false"><span class="n" data-n="u">0</span><span class="l">Teyit gerekli</span></button>
</div>

<div class="vt-tools"><label class="vt-search"><span class="sr">Ülke ara</span><input id="vtq" type="search" placeholder="${ROWS.length} ülke içinde ara: Gürcistan, Afrika..." autocomplete="off"></label></div>
<p class="vt-count" id="vtc" aria-live="polite"></p>
<h2 class="vt-h" id="vth1">Rehberi olan ülkeler</h2>
<ul class="vt-list is-b" id="vtl">
${cards}
</ul>
<h2 class="vt-h" id="vth2">Diğer ülkeler <small>Dışişleri listesinden</small></h2>
<ul class="vt-list vt-minis is-b" id="vtm">
${minis}
</ul>
<p class="vt-empty" id="vte" hidden>Bu grupta aradığın ülke yok. <a href="/yazi/">Tüm rehberlere</a> bak ya da <a href="/danismanlik.html">bize sor</a>.</p>
<aside class="vt-note"><b>Önemli:</b> Vize kuralları ve kalış süreleri değişebilir. Yola çıkmadan önce mutlaka <a href="https://www.mfa.gov.tr" rel="noopener">T.C. Dışişleri Bakanlığı</a> ve ilgili ülkenin resmi kaynağından teyit et. Yeşil pasaport için yalnızca resmi kaynakta gördüğümüz ülkeleri işaretledik, gerisi "teyit gerekli" grubunda. Yeşil pasaportu kimlerin alabildiğini <a href="/yazi/yesil-pasaport-kimler-alabilir-vizesiz-ulkeler/">yeşil pasaport rehberinde</a> anlattık. Pasaport renklerinin farkını <a href="/yazi/pasaport-turleri-bordo-yesil-hususi-gri-fark/">bu yazıda</a> anlattık.</aside>
</main>
${FOOT_HTML}
<script>
(function(){
var list=document.getElementById('vtl'),ml=document.getElementById('vtm'),h1=document.getElementById('vth1'),h2=document.getElementById('vth2'),rows=[].slice.call(list.children).concat([].slice.call(ml.children)),q=document.getElementById('vtq'),c=document.getElementById('vtc'),e=document.getElementById('vte'),
pbtn=[].slice.call(document.querySelectorAll('.pp')),sbtn=[].slice.call(document.querySelectorAll('.st')),p='b',tab='v';
function tr(s){return s.toLowerCase().replace(/ı/g,'i').replace(/i̇/g,'i').replace(/ş/g,'s').replace(/ğ/g,'g').replace(/ü/g,'u').replace(/ö/g,'o').replace(/ç/g,'c');}
function key(r){return p==='b'?r.dataset.tb:r.dataset.ty;}
function run(){
  var t=tr(q.value.trim()),counts={v:0,e:0,x:0,u:0},shown=0;
  list.className='vt-list is-'+p;ml.className='vt-list vt-minis is-'+p;
  rows.forEach(function(r){var k=key(r);counts[k]++;r.dataset.cur=k;});
  var vis=0;
  sbtn.forEach(function(b){var k=b.dataset.tab;b.querySelector('.n').textContent=counts[k];b.hidden=counts[k]===0&&k!=='v';if(!b.hidden)vis++;});
  if(counts[tab]===0){tab='v';}
  sbtn.forEach(function(b){b.setAttribute('aria-pressed',b.dataset.tab===tab?'true':'false');});
  document.getElementById('vts').className='vt-stats c'+vis;
  var sb=0,sm=0;rows.forEach(function(r){var ok=t?r.dataset.q.indexOf(t)>-1:key(r)===tab;r.hidden=!ok;if(ok){shown++;if(r.parentNode===list)sb++;else sm++;}});h1.hidden=!sb;list.hidden=!sb;h2.hidden=!sm;ml.hidden=!sm;
  c.textContent=shown+' ülke gösteriliyor'+(t?' (tüm gruplarda arandı)':'');e.hidden=shown>0;
}
pbtn.forEach(function(b){b.addEventListener('click',function(){p=b.dataset.p;pbtn.forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false');});try{history.replaceState(null,'',p==='y'?'#yesil':'#bordo');}catch(_){}run();});});
sbtn.forEach(function(b){b.addEventListener('click',function(){tab=b.dataset.tab;run();});});
q.addEventListener('input',run);
if(location.hash==='#yesil'){p='y';pbtn.forEach(function(x){x.setAttribute('aria-pressed',x.dataset.p==='y'?'true':'false');});}
run();
})();
</script>
</body>
</html>
`;

mkdirSync(path.join(ROOT, 'vize-tablosu'), { recursive: true });
writeFileSync(path.join(ROOT, 'vize-tablosu', 'index.html'), html, 'utf-8');
console.log(`vize-tablosu: ${ROWS.length} ülke satırı yazıldı.`);
