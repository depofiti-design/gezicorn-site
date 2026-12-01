// Başlık/açıklama/etiket + (isteğe bağlı) ana kapak günceller, ses dili tr. Kullanım: node yt-set-meta.mjs <videoId> <meta.json> [kapak.jpg]
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { api, token } from './yt-lib.mjs';
const [vid, mp, thumb] = process.argv.slice(2);
const m = JSON.parse(readFileSync(mp, 'utf8'));
const v = (await api('videos', { part: 'snippet', id: vid })).items[0];
mkdirSync(new URL('./youtube-backup/thumbs-manual/', import.meta.url), { recursive: true });
writeFileSync(new URL(`./youtube-backup/thumbs-manual/${vid}-snippet-eski.json`, import.meta.url), JSON.stringify(v.snippet, null, 1));
const s = v.snippet;
const r = await api('videos', { part: 'snippet' }, { method: 'PUT', body: { id: vid, snippet: { title: m.title || s.title, description: m.description || s.description, tags: m.tags || s.tags, categoryId: s.categoryId, defaultLanguage: 'tr', defaultAudioLanguage: 'tr' } } });
console.log('meta ok:', r.snippet.title);
if (thumb) { const t = await fetch(`https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${vid}`, { method: 'POST', headers: { authorization: 'Bearer ' + await token(), 'content-type': 'image/jpeg' }, body: readFileSync(thumb) }); console.log('kapak:', t.status); }
