// Kuyruktaki kesitlerden (source_video + yt_at, henüz youtube_short yok) en yakın tarihlileri YouTube'a zamanlı yükler.
// Kullanım: node yt-clips/upload_shorts.mjs [adet=4]   (yükleme başına ~1600 kota; günde ~4-5)
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const n = Number(process.argv[2] || 4);
const Q = JSON.parse(readFileSync(new URL('../reels-queue.json', import.meta.url), 'utf8'));
const todo = Q.filter((x) => x.source_video && x.yt_at && !x.youtube_short && Date.parse(x.yt_at) > Date.now() + 3600e3)
  .sort((a, b) => Date.parse(a.yt_at) - Date.parse(b.yt_at)).slice(0, n);
for (const x of todo) {
  try { console.log(execFileSync('node', [new URL('../yt-upload-short.mjs', import.meta.url).pathname.replace(/^\/(\w:)/, '$1'), x.id, x.yt_at], { encoding: 'utf8' }).split('\n').pop() || 'ok'); }
  catch (e) { console.log('DURDU', x.id, String(e.stdout || e.message).slice(-200)); break; }
}
