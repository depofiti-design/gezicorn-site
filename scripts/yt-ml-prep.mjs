// Çok dilli paket hazırlığı (29 Kasım 2026): Türkçe altyazıyı (manuel varsa o, yoksa ASR) indirir, cümle segmentlerine böler.
// Kullanım: node yt-ml-prep.mjs <videoId> <klasör>   -> <klasör>/segs.json [{i,start,end,tr}], meta.json (başlık/açıklama)
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { api, token } from './yt-lib.mjs';

const [vid, dir] = process.argv.slice(2);
mkdirSync(dir, { recursive: true });
// --srt <dosya>: API kotası yokken yt-dlp ile indirilen otomatik altyazıyı kullan (meta.json yazılmaz)
const srtArg = process.argv.includes('--srt') ? process.argv[process.argv.indexOf('--srt') + 1] : null;
let srt, cap = { snippet: { trackKind: 'asr(yt-dlp)' } };
if (srtArg) srt = readFileSync(srtArg, 'utf8');
else {
  const caps = (await api('captions', { part: 'snippet', videoId: vid })).items.filter((c) => c.snippet.language.startsWith('tr'));
  cap = caps.find((c) => c.snippet.trackKind !== 'asr') || caps[0];
  if (!cap) throw new Error('Türkçe altyazı yok');
  const r = await fetch(`https://www.googleapis.com/youtube/v3/captions/${cap.id}?tfmt=srt`, { headers: { authorization: 'Bearer ' + await token() } });
  srt = await r.text();
  if (!r.ok) throw new Error(srt.slice(0, 200));
}
const sec = (t) => { const [h, m, s] = t.replace(',', '.').split(':'); return +h * 3600 + +m * 60 + +s; };
const cues = srt.trim().split(/\r?\n\r?\n/).map((b) => {
  const L = b.split(/\r?\n/); const m = (L[1] || '').match(/(\S+) --> (\S+)/);
  return m ? { start: sec(m[1]), end: sec(m[2]), t: L.slice(2).join(' ').trim() } : null;
}).filter((c) => c && c.t);
// ASR cue'ları üst üste biner: bitişi sonraki başlangıca kırp
for (let k = 0; k + 1 < cues.length; k++) cues[k].end = Math.min(cues[k].end, cues[k + 1].start);
const segs = []; let cur = null;
for (const c of cues) {
  const gap = cur ? c.start - cur.end : 0;
  if (cur && (gap > 1.2 || c.start - cur.start > 9 || (/[.!?]$/.test(cur.tr) && cur.end - cur.start > 3))) { segs.push(cur); cur = null; }
  if (!cur) cur = { i: segs.length, start: c.start, end: c.end, tr: c.t };
  else { cur.end = c.end; cur.tr += ' ' + c.t; }
}
if (cur) segs.push(cur);
segs.forEach((s, k) => { s.i = k; s.start = +s.start.toFixed(2); s.end = +s.end.toFixed(2); });
writeFileSync(dir + '/segs.json', JSON.stringify(segs, null, 1));
if (srtArg) { console.log(vid, 'srt', 'cue', cues.length, '-> segment', segs.length); process.exit(0); }
const v = (await api('videos', { part: 'snippet,contentDetails', id: vid })).items[0];
writeFileSync(dir + '/meta.json', JSON.stringify({ id: vid, title: v.snippet.title, description: v.snippet.description, duration: v.contentDetails.duration, caption: cap.snippet.trackKind }, null, 1));
console.log(vid, cap.snippet.trackKind, 'cue', cues.length, '-> segment', segs.length, '|', v.snippet.title);
