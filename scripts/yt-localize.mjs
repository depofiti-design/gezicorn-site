// Başlık/açıklama yerelleştirmesi yükler (mevcut diğer dilleri korur). Kullanım: node yt-localize.mjs <videoId> <loc.json>
import { readFileSync } from 'node:fs';
import { api } from './yt-lib.mjs';

const [vid, locP] = process.argv.slice(2);
const loc = JSON.parse(readFileSync(locP, 'utf8'));
const v = (await api('videos', { part: 'snippet,localizations', id: vid })).items[0];
const s = v.snippet;
const localizations = { ...(v.localizations || {}) };
for (const [l, x] of Object.entries(loc)) {
  if (!x.title || x.title.length > 100 || !x.description || x.description.length > 5000) throw new Error('geçersiz ' + l);
  localizations[l] = { title: x.title, description: x.description };
}
const r = await api('videos', { part: 'snippet,localizations' }, { method: 'PUT', body: {
  id: vid, snippet: { title: s.title, description: s.description, tags: s.tags, categoryId: s.categoryId, defaultLanguage: s.defaultLanguage || 'tr', defaultAudioLanguage: s.defaultAudioLanguage || 'tr' }, localizations } });
console.log(vid, 'yerelleştirme:', Object.keys(r.localizations || {}).join(','));
