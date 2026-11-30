// Videoların ses dilini Türkçe yapar (30 Kasım 2026: 304/339 video yanlışlıkla en-US işaretliydi; dublaj kilidi ve yanlış dil sinyali).
// Kullanım: node yt-fix-audiolang.mjs [--limit 150] [--dry]   (en yeniden eskiye, zaten tr olanları atlar; videos.update = 50 birim)
import { api } from './yt-lib.mjs';

const limit = +(process.argv[process.argv.indexOf('--limit') + 1] || 150);
const dry = process.argv.includes('--dry');
const ch = await api('channels', { part: 'contentDetails', mine: 'true' });
const pl = ch.items[0].contentDetails.relatedPlaylists.uploads;
const ids = []; let tok = '';
do { const r = await api('playlistItems', { part: 'contentDetails', playlistId: pl, maxResults: 50, pageToken: tok }); ids.push(...r.items.map((i) => i.contentDetails.videoId)); tok = r.nextPageToken || ''; } while (tok);
let done = 0, left = 0;
for (let k = 0; k < ids.length; k += 50) {
  const r = await api('videos', { part: 'snippet', id: ids.slice(k, k + 50).join(',') });
  for (const v of r.items) {
    const s = v.snippet;
    if ((s.defaultAudioLanguage || '').startsWith('tr')) continue;
    if (done >= limit) { left++; continue; }
    if (dry) { console.log('dry', v.id, s.defaultAudioLanguage, s.title.slice(0, 50)); done++; continue; }
    try {
      await api('videos', { part: 'snippet' }, { method: 'PUT', body: { id: v.id, snippet: { title: s.title, description: s.description, tags: s.tags, categoryId: s.categoryId, defaultLanguage: s.defaultLanguage || 'tr', defaultAudioLanguage: 'tr' } } });
      done++;
    } catch (e) {
      if (/quota/i.test(e.message)) { console.log('kota doldu'); left++; break; }
      console.log('hata', v.id, e.message.slice(0, 120));
    }
  }
}
console.log(`düzeltildi ${done}, kalan ${left}`);
