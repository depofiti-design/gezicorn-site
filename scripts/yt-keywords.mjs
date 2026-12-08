// vidIQ benzeri ücretsiz anahtar kelime aracı (9 Aralık 2026).
// Hacim sinyali: YouTube otomatik tamamlama (kota harcamaz). Rekabet: search.list ilk 10 video (100 birim/sorgu)
// izlenme ve yaşı. Skor = talep / rekabet, vidIQ "keyword score" mantığının kaba karşılığı.
// Kullanım: node yt-keywords.mjs "kamboçya" "kamboçyada yaşam" [--deep N]  (N: rekabeti ölçülecek öneri sayısı, varsayılan 8)
import { api } from './yt-lib.mjs';

const args = process.argv.slice(2);
const deepIdx = args.indexOf('--deep');
const DEEP = deepIdx >= 0 ? +args[deepIdx + 1] : 8;
const seeds = args.filter((a, i) => a !== '--deep' && i !== deepIdx + 1);

async function suggest(q) {
  const u = `https://suggestqueries-clients6.youtube.com/complete/search?client=youtube&ds=yt&hl=tr&gl=TR&q=${encodeURIComponent(q)}`;
  const t = await (await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0' } })).text();
  const m = /\((\[.*\])\)\s*$/s.exec(t);
  if (!m) return [];
  try { return JSON.parse(m[1])[1].map((x) => x[0]); } catch { return []; }
}

// Talep sinyali: bir öneri kaç farklı önekte (tohum + harf) tekrar çıkıyor ve sırası ne
const score = new Map();
for (const s of seeds) {
  const prefixes = [s, ...'abcdefghijklmnoprstuvyz'.split('').map((c) => `${s} ${c}`)];
  for (const p of prefixes) {
    (await suggest(p)).forEach((q, i) => score.set(q, (score.get(q) || 0) + (10 - i)));
  }
}
const ranked = [...score.entries()].sort((a, b) => b[1] - a[1]);
console.log(`\n== ${ranked.length} öneri (talep puanı)`);
ranked.slice(0, 40).forEach(([q, v]) => console.log(String(v).padStart(4), q));

console.log(`\n== Rekabet (ilk ${DEEP} öneri, aramada ilk 10 video)`);
const now = Date.now();
for (const [q, demand] of ranked.slice(0, DEEP)) {
  const s = await api('search', { part: 'id', q, type: 'video', maxResults: 10, regionCode: 'TR', relevanceLanguage: 'tr' });
  const ids = s.items.map((i) => i.id.videoId).join(',');
  if (!ids) continue;
  const v = (await api('videos', { part: 'statistics,snippet', id: ids })).items;
  const views = v.map((x) => +x.statistics.viewCount || 0).sort((a, b) => a - b);
  const med = views[Math.floor(views.length / 2)];
  const ageDays = v.map((x) => (now - new Date(x.snippet.publishedAt)) / 864e5);
  const fresh = ageDays.filter((d) => d < 365).length;
  const ours = v.some((x) => x.snippet.channelId === 'UC3joAKs2xziZm9zVfrk9ITw');
  // Düşük medyan izlenme + çok sayıda yeni video = girilebilir konu
  const comp = Math.log10(med + 10);
  console.log(`${(demand / comp).toFixed(1).padStart(6)}  talep ${demand}  medyan ${med}  <1yıl ${fresh}/10${ours ? '  [bizim video var]' : ''}  ${q}`);
}
