// Zamanlanmış sosyal yayın kuyruğu: reels-queue.json'daki vadesi gelmiş, henüz yayınlanmamış girdileri yayınlar.
// platform: 'reel_both' (IG reel + FB video), 'reel_fb' (sadece FB video, kesitler), 'reel_ig' (sadece IG reel), 'facebook_link' (YouTube kartı + mesaj).
// KURAL (kullanıcı 4 Kasım 2026, kalıcı): günde en fazla 2 reel, aralarında en az 4 saat. Üst üste (aynı çalıştırmada
// birden fazla) ASLA yayınlanmaz. Bu yüzden bu script her çalıştırmada en fazla TEK öğe yayınlar ve yayınlamadan önce
// günlük/aralık sınırını kontrol eder; limit doluysa o çalıştırma hiçbir şey yapmadan çıkar, bir sonraki saatlik
// tetiklemede tekrar dener.
import { readFileSync, writeFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { postFacebook, postInstagramStory, postInstagramCarousel, postInstagramReel, postFacebookLink, postFacebookVideo, postFacebookComment, postInstagramComment } from './lib-social.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const QUEUE = path.join(__dirname, 'reels-queue.json');
const queue = JSON.parse(readFileSync(QUEUE, 'utf-8'));
const now = Date.now();

// 3 Aralık 2026: kesitler sadece Facebook'a gider (platform 'reel_fb'). Limitler platform bazında:
// Instagram günde en fazla 2 / arada 4 saat (eski kural aynen), Facebook günde en fazla 3 / arada 3 saat.
// Dağıtım (kullanıcı 3 Ara): IG günde 2 stok reel; FB günde 1 stok (akşam reel_both) + 2 günde 1 kesit (reel_fb);
// YouTube'a stok Shorts yok, sadece kesitler (yt-upload-short.mjs, düzensiz günler).
// 1 Oca 2027: IG arası 4 sa 15 dk (tam 4 saatte 1-2 dk gecikme sonraki reeli sessiz saate itiyordu), IG reel sadece TR 12-21.
const LIMITS = { ig: { max: 2, gap: 4.25 * 3600 * 1000 }, fb: { max: 5, gap: 2 * 3600 * 1000 } };
const TR_OFFSET_MS = 3 * 3600 * 1000; // Türkiye saati UTC+3, takvim günü buna göre hesaplanır
const trDay = (iso) => new Date(new Date(iso).getTime() + TR_OFFSET_MS).toISOString().slice(0, 10);
// story_ig (23 Ara 2026, öne çıkan serisi): hikaye reel limitine sayılmaz.
// carousel_ig (23 Ara 2026): kaydırmalı post, günde 2, reel limitine sayılmaz.
const plats = (x) => x.platform === 'story_ig' || x.platform === 'carousel_ig' ? [] : x.platform === 'reel_fb' || x.platform === 'facebook_link' || x.platform === 'photo_fb' ? ['fb'] : x.platform === 'reel_ig' ? ['ig'] : ['ig', 'fb'];

const todayKey = trDay(new Date(now).toISOString());
const state = {};
for (const k of Object.keys(LIMITS)) {
  const pub = queue.filter((x) => x.published_at && plats(x).includes(k)).map((x) => new Date(x.published_at).getTime());
  state[k] = { today: pub.filter((t) => trDay(new Date(t).toISOString()) === todayKey).length, last: pub.length ? Math.max(...pub) : 0 };
}
const trHour = ((now + TR_OFFSET_MS) % 86400000) / 3600000;
const why = (x) => plats(x).map((k) => k === 'ig' && (trHour < 12 || trHour >= 21) ? 'ig saat penceresi dışı (TR 12-21)'
  : state[k].today >= LIMITS[k].max ? `${k} günlük limit (${state[k].today}/${LIMITS[k].max})`
  : now - state[k].last < LIMITS[k].gap ? `${k} son yayından ${((now - state[k].last) / 3600000).toFixed(1)} saat geçti` : '').filter(Boolean);

const due = queue.filter((x) => !x.published_id && !x.paused && new Date(x.publish_at).getTime() <= now).sort((a, b) => new Date(a.publish_at) - new Date(b.publish_at));
if (!due.length) { console.log('Yayınlanacak öğe yok.'); process.exit(0); }
const ok = due.filter((x) => !why(x).length);
if (!ok.length) { console.log('Bekletiliyor:', due.map((x) => `${x.id}: ${why(x).join(', ')}`).join(' | ')); process.exit(0); }

// 14 Aralık 2026: Facebook ara sıra "Service temporarily unavailable" veriyor. Aynı anda birkaç kez, beklemeli denenir.
const RETRY_WAIT = Number(process.env.FB_RETRY_WAIT || 120) * 1000;
async function fbVideo(x) {
  for (let n = 1; ; n++) {
    try { return await postFacebookVideo({ file_url: x.video_url, title: x.title, description: x.caption_fb }); }
    catch (e) {
      const msg = e.message || String(e);
      if (n >= 4 || !/temporarily unavailable|try again|timeout|timed out|fetch failed|\b50[0-4]\b/i.test(msg)) throw e;
      console.log(`Facebook geçici hata (deneme ${n}/4), ${(RETRY_WAIT * n) / 1000} sn bekleniyor`);
      await new Promise((r) => setTimeout(r, RETRY_WAIT * n));
    }
  }
}

const item = ok[0]; // bu çalıştırmada SADECE tek öğe yayınlanır
let result;
if (item.platform === 'story_ig') {
  result = { instagram_story: await postInstagramStory({ image_url: item.image_url }) };
} else if (item.platform === 'carousel_ig') {
  result = { instagram_carousel: await postInstagramCarousel({ image_urls: item.image_urls, caption: item.caption_ig }) };
} else if (item.platform === 'photo_fb') {
  result = { facebook: await postFacebook({ image_url: item.image_url, caption: item.caption_fb }) };
} else if (item.platform === 'facebook_link') {
  result = { facebook: await postFacebookLink({ link: item.link, message: item.message }) };
} else if (item.platform === 'reel_ig') {
  result = { instagram: await postInstagramReel({ video_url: item.video_url, caption: item.caption_ig, cover_url: item.cover_url }) };
} else if (item.platform === 'reel_fb') {
  result = { facebook: await fbVideo(item) };
} else {
  const igId = await postInstagramReel({ video_url: item.video_url, caption: item.caption_ig, cover_url: item.cover_url });
  result = { instagram: igId };
  try { result.facebook = await fbVideo(item); }
  catch (e) {
    // Instagram'a çıktı, Facebook olmadı: kayıt tutulmazsa sonraki çalıştırma Instagram'a İKİNCİ kez atar.
    // Bu yüzden öğe IG için bitmiş sayılır, sadece Facebook ayağı bir saat sonrasına ayrı öğe olarak eklenir.
    console.error('[FB] yayınlanamadı, kuyruğa ayrı eklendi:', e.message || e);
    const { cover_url, caption_ig, ...rest } = item;
    queue.push({ ...rest, id: `${item.id}-fb`, platform: 'reel_fb', publish_at: new Date(Date.now() + 3600 * 1000).toISOString() });
    item.platform = 'reel_ig';
  }
}
item.published_id = result;
item.published_at = new Date().toISOString();
console.log('Yayında:', item.id, JSON.stringify(result));
if (due.length > 1) console.log(`Not: ${due.length - 1} öğe daha vadesi gelmiş durumda, günlük/4 saatlik kurala göre sıradaki uygun çalıştırmada yayınlanacak.`);

// Yayından hemen sonra site linkli bir tanıtım yorumu atar (kullanıcı 14 Kasım 2026). Composio'da yorum
// SABİTLEME aksiyonu yok, sadece oluşturma var; sabitlemek istenirse Meta uygulamasından elle yapılmalı.
if (item.article_slug) {
  const msg = item.comment_fb || `Bu konu ve ücretsiz rota planı önerileri dahil daha fazla pratik bilgi için yazımıza bakabilirsin: https://www.gezicorn.com/yazi/${item.article_slug}/`;
  const commentResult = {};
  try {
    if (result.facebook) commentResult.facebook = await postFacebookComment({ object_id: result.facebook, message: msg });
  } catch (e) { console.error('[yorum/FB] hata:', e.message || e); }
  // Instagram'a link yorumu YOK (kullanıcı 23 Ara: IG yorumunda link tıklanmıyor), sadece Facebook.
  item.commented_at = new Date().toISOString();
  item.comment_result = commentResult;
}

writeFileSync(QUEUE, JSON.stringify(queue, null, 2) + '\n', 'utf-8');
