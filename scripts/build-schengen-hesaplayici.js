// /schengen-hesaplayici/: etkileşimli Schengen 90/180 gün hesaplayıcı (24 Aralık 2026, rakip boşluğu 1).
// Kural kaynağı: Schengen Sınır Kodu md. 6 (herhangi 180 günlük dönemde en fazla 90 gün; giriş ve çıkış günü sayılır).
// Kullanım: node scripts/build-schengen-hesaplayici.js, sonra build-static (sitemap) ve push. Firestore gerekmez.
import { writeFileSync, mkdirSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';
import { FOOT_HTML, CSS_V } from './site-parts.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = 'https://www.gezicorn.com';
const url = BASE + '/schengen-hesaplayici/';
const TITLE = 'Schengen 90/180 Gün Hesaplayıcı: Kaç Gün Hakkın Kaldı?';
const DESC = 'Schengen giriş ve çıkış tarihlerini gir, son 180 günde kaç gün kaldığını, kaç gün hakkın kaldığını ve yeni gezide en fazla kaç gün kalabileceğini anında gör. Ücretsiz, kayıt yok.';
const HEAD_FONTS = `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,800&family=Nunito+Sans:wght@400;600;700;800&family=IBM+Plex+Mono:wght@500;600&display=swap">
<link rel="stylesheet" href="/assets/gz.css?v=${CSS_V}">`;
const NAV = `<header class="gz-nav"><a class="gz-brand" href="/"><img src="/logo-128.png" alt="Gezicorn logo" width="38" height="38"><span>gezicorn</span></a>
<nav aria-label="Ana menü"><ul class="gz-links"><li><a class="hl2" href="/vize-tablosu/">Vize Tablosu</a></li><li><a href="/yazi/#vize">Vize</a></li><li><a href="/yazi/#rehber">Rehberler</a></li><li><a href="/yazi/#haber">Haberler</a></li><li><a href="/#bilet">Bilet ara</a></li><li><a class="hl" href="/danismanlik.html">Danışmanlık</a></li></ul></nav></header>`;

const FAQ = [
  ['Schengen 90/180 kuralı nedir?', 'Kısa süreli vizeyle ya da vizesiz Schengen bölgesinde, geriye doğru sayılan herhangi bir 180 günlük dönemde toplam en fazla 90 gün kalabilirsin. Dönem sabit değildir, her gün yeniden hesaplanır.'],
  ['Giriş ve çıkış günü sayılır mı?', 'Evet. Schengen\'e girdiğin gün ve çıktığın gün, saat kaç olursa olsun birer tam gün sayılır.'],
  ['Vizem 1 yıllık ya da çok girişli, yine de 90 gün sınırı var mı?', 'Var. Vize süresi uzun olsa da 180 günde 90 gün kuralı geçerlidir. Vize etiketindeki "kalış süresi" alanı ayrıca sınır koyar, ikisinden kısa olanı esas al.'],
  ['Bu hesaplayıcı resmi mi?', 'Hayır, aynı kuralla çalışan bir yardımcı araç. Kesin sonuç için Avrupa Komisyonu\'nun kısa kalış hesaplayıcısını ve pasaport damgalarını esas al. Sınırda son karar sınır görevlisindedir.'],
  ['90 günü aşarsam ne olur?', 'Aşım ihlal sayılır. Para cezası, sınır dışı etme ve Schengen giriş yasağı gibi yaptırımlar ülkeye göre değişir; sonraki vize başvurularında da olumsuz kayıt olarak görülebilir.'],
];

const jsonld = JSON.stringify([
  { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'Schengen 90/180 Gün Hesaplayıcı', url, description: DESC, inLanguage: 'tr-TR',
    applicationCategory: 'TravelApplication', operatingSystem: 'Web', offers: { '@type': 'Offer', price: '0', priceCurrency: 'TRY' },
    isPartOf: { '@type': 'WebSite', name: 'Gezicorn', url: BASE + '/' } },
  { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
  { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Ana sayfa', item: BASE + '/' },
    { '@type': 'ListItem', position: 2, name: 'Schengen hesaplayıcı', item: url } ] },
]);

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
<meta property="og:url" content="${url}"><meta property="og:title" content="${TITLE}"><meta property="og:description" content="${DESC}">
<meta property="og:image" content="${BASE}/og-default.png"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0F766E">
<link rel="icon" type="image/png" href="/logo-256.png"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/manifest.webmanifest">
${HEAD_FONTS}
<style>
.sh{max-width:760px;margin:0 auto;padding:28px 18px 60px}
.sh h1{font-family:'Bricolage Grotesque',sans-serif;font-size:clamp(30px,5vw,44px);line-height:1.08;margin:8px 0 12px}
.sh .lead{font-size:18px;color:#3b4a5e}
.sh-card{background:#fff;border:1px solid #e6dfcf;border-radius:22px;padding:20px;margin:22px 0;box-shadow:0 6px 22px rgba(16,27,48,.06)}
.sh-card h2{font-family:'Bricolage Grotesque',sans-serif;font-size:22px;margin:0 0 12px}
.trip{display:grid;grid-template-columns:1fr 1fr auto;gap:10px;align-items:end;margin-bottom:10px}
.trip label{font-size:13px;font-weight:700;color:#5a6676;display:block}
.trip input,.ref input{width:100%;padding:11px 12px;border:1.5px solid #d9d2c1;border-radius:12px;font:inherit;background:#faf7ef}
.trip button{border:0;background:#f3e3df;color:#9c3b2c;border-radius:12px;padding:11px 14px;font-weight:800;cursor:pointer}
.sh-add{border:2px dashed #0e7490;background:transparent;color:#0e7490;border-radius:14px;padding:10px 16px;font-weight:800;cursor:pointer}
.res{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:6px}
.res div{background:#0f2a3f;color:#faf7ef;border-radius:18px;padding:16px;text-align:center}
.res b{display:block;font-family:'Bricolage Grotesque',sans-serif;font-size:40px;line-height:1}
.res small{font-size:13px;opacity:.85}
.res .ok b{color:#7ee0c3}.res .bad b{color:#ff9b85}
.bar{height:14px;border-radius:9px;background:#e9e2d2;overflow:hidden;margin:16px 0 6px}
.bar i{display:block;height:100%;background:linear-gradient(90deg,#0e7490,#f59e0b)}
.msg{font-weight:700;margin:10px 0 0}
.ref{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.sh-faq details{border-bottom:1px solid #e6dfcf;padding:12px 0}
.sh-faq summary{font-weight:800;cursor:pointer}
@media(max-width:560px){.trip{grid-template-columns:1fr 1fr}.trip button{grid-column:span 2}.res{grid-template-columns:1fr}.ref{grid-template-columns:1fr}}
</style>
<script type="application/ld+json">${jsonld}</script>
</head>
<body>
${NAV}
<main class="sh">
<span class="kicker">Ücretsiz araç</span>
<h1>Schengen 90/180 gün <mark>hesaplayıcı</mark></h1>
<p class="lead">Son gezilerinin giriş ve çıkış tarihlerini yaz. Bugün itibarıyla kaç gün kullandığını, kaç gün hakkın kaldığını ve planladığın yeni gezide en fazla kaç gün kalabileceğini hemen hesaplayalım. Veriler sadece senin tarayıcında kalır.</p>

<section class="sh-card" aria-labelledby="h-trips">
<h2 id="h-trips">1. Schengen'e giriş ve çıkışların</h2>
<div id="trips"></div>
<button type="button" class="sh-add" id="add">+ Gezi ekle</button>
</section>

<section class="sh-card" aria-labelledby="h-ref">
<h2 id="h-ref">2. Hangi gün için bakalım?</h2>
<div class="ref">
<label>Kontrol tarihi<input type="date" id="ref"></label>
<label>Yeni gezi giriş tarihi (isteğe bağlı)<input type="date" id="plan"></label>
</div>
</section>

<section class="sh-card" aria-live="polite">
<h2>Sonuç</h2>
<div class="res"><div><b id="used">0</b><small>gün kullanıldı (son 180 gün)</small></div><div class="ok" id="lbox"><b id="left">90</b><small>gün hakkın kaldı</small></div><div><b id="max">-</b><small>yeni gezide en fazla gün</small></div></div>
<div class="bar"><i id="bar" style="width:0"></i></div>
<p class="msg" id="msg"></p>
</section>

<section class="sh-card">
<h2>Nasıl hesaplanır?</h2>
<p>Seçtiğin günden geriye 180 gün sayılır (o gün dahil) ve bu pencerede Schengen'de geçirdiğin bütün günler toplanır. Toplam 90'ı geçmemeli. Giriş ve çıkış günü tam gün sayılır. Pencere her gün bir gün kaydığı için eski günler zamanla "düşer" ve hakkın geri gelir. Örnekli anlatım: <a href="/yazi/schengen-90-180-gun-kurali-nasil-hesaplanir/">Schengen 90/180 gün kuralı nasıl hesaplanır?</a></p>
<p>Hangi ülkelerin bölgeye dahil olduğunu <a href="/yazi/schengen-bolgesi-hangi-ulkeleri-kapsiyor/">bu yazıda</a>, çok girişli vizenin kademeli kuralını <a href="/yazi/schengen-cok-girisli-vize-kademeli-kural-nedir/">burada</a>, nereye başvurman gerektiğini <a href="/yazi/schengen-vizesinde-hangi-ulkeye-basvurulmali/">burada</a> anlattık. Diğer ülkeler için <a href="/vize-tablosu/">vize tablosuna</a> bak.</p>
</section>

<section class="sh-card sh-faq">
<h2>Sık sorulanlar</h2>
${FAQ.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('\n')}
</section>
<aside class="vt-note"><b>Önemli:</b> Bu araç bilgilendirme amaçlıdır. Kesin hesap için <a href="https://home-affairs.ec.europa.eu/policies/schengen-borders-and-visa/border-crossing_en" rel="noopener">Avrupa Komisyonu kısa kalış hesaplayıcısını</a> ve pasaportundaki damgaları esas al.</aside>
</main>
${FOOT_HTML}
<script>
(function(){
var DAY=864e5,box=document.getElementById('trips'),K='gz-sch-trips';
function d0(s){var p=s.split('-');return Date.UTC(+p[0],p[1]-1,+p[2]);}
function iso(t){return new Date(t).toISOString().slice(0,10);}
function today(){var n=new Date();return Date.UTC(n.getFullYear(),n.getMonth(),n.getDate());}
function row(a,b){var r=document.createElement('div');r.className='trip';
 r.innerHTML='<label>Giriş<input type="date" class="a"></label><label>Çıkış<input type="date" class="b"></label><button type="button" aria-label="Geziyi sil">Sil</button>';
 r.querySelector('.a').value=a||'';r.querySelector('.b').value=b||'';
 r.querySelector('button').onclick=function(){r.remove();calc();};
 r.addEventListener('input',calc);box.appendChild(r);}
function days(){var s={};[].forEach.call(box.children,function(r){var a=r.querySelector('.a').value,b=r.querySelector('.b').value;if(!a)return;var x=d0(a),y=b?d0(b):x;if(y<x)return;for(var t=x;t<=y;t+=DAY)s[t]=1;});return s;}
function usedAt(s,t){var n=0;for(var k=t-179*DAY;k<=t;k+=DAY)if(s[k])n++;return n;}
function calc(){
 var s=days(),ref=document.getElementById('ref').value,pl=document.getElementById('plan').value,t=ref?d0(ref):today();
 var u=usedAt(s,t),l=Math.max(0,90-u);
 document.getElementById('used').textContent=u;document.getElementById('left').textContent=l;
 document.getElementById('lbox').className=u>90?'bad':'ok';
 document.getElementById('bar').style.width=Math.min(100,u/90*100)+'%';
 var m='',mx='-';
 if(pl){var st=d0(pl),n=0,c=Object.assign({},s);while(n<90){var k=st+n*DAY;c[k]=1;if(usedAt(c,k)>90)break;n++;}mx=n;
  m=n?'Yeni geziye '+iso(st)+' tarihinde girersen en geç '+iso(st+(n-1)*DAY)+' günü çıkman gerekir ('+n+' gün).':'Bu tarihte giriş yaparsan 90 gün sınırını aşıyorsun. Daha ileri bir tarih dene.';}
 else m=u>90?'Dikkat: seçilen günde son 180 günde 90 günü aşmış görünüyorsun.':'Yeni gezi giriş tarihi yazarsan en fazla kaç gün kalabileceğini de hesaplarız.';
 document.getElementById('max').textContent=mx;document.getElementById('msg').textContent=m;
 try{localStorage.setItem(K,JSON.stringify([].map.call(box.children,function(r){return [r.querySelector('.a').value,r.querySelector('.b').value];})));}catch(_){}
}
var saved=[];try{saved=JSON.parse(localStorage.getItem(K)||'[]');}catch(_){}
if(saved.length)saved.forEach(function(p){row(p[0],p[1]);});else row();
document.getElementById('add').onclick=function(){row();};
document.getElementById('ref').value=iso(today());
document.getElementById('ref').addEventListener('input',calc);document.getElementById('plan').addEventListener('input',calc);
calc();
})();
</script>
</body>
</html>
`;

mkdirSync(path.join(ROOT, 'schengen-hesaplayici'), { recursive: true });
writeFileSync(path.join(ROOT, 'schengen-hesaplayici', 'index.html'), html, 'utf-8');
console.log('schengen-hesaplayici yazıldı');
