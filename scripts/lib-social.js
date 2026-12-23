// Shared Composio MCP posting logic, used by post-social.js and post-next-social.js.
import { readFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// Yerelde composio-key.local.txt'den (gitignore'da), cloud rutininde COMPOSIO_API_KEY ortam değişkeninden okunur.
const API_KEY = process.env.COMPOSIO_API_KEY || readFileSync(path.join(__dirname, 'composio-key.local.txt'), 'utf-8').trim();
const MCP_URL = 'https://connect.composio.dev/mcp';

export const IG_USER_ID = '28470759025941073';
export const IG_ACCOUNT = 'instagram_stoop-ensoul'; // 29 Eylül 2026: şifre değişince eski bağlantı (instagram_warmus-musery) geçersiz oldu, yeniden bağlandı
export const FB_PAGE_ID = '144062395450039';
export const FB_ACCOUNT = 'facebook_harr-iao';

async function callMcp(toolCallParams) {
  const res = await fetch(MCP_URL, {
    method: 'POST',
    headers: {
      'x-consumer-api-key': API_KEY,
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream'
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: Date.now(), method: 'tools/call', params: toolCallParams })
  });
  const raw = await res.text();
  const line = raw.split('\n').find(l => l.startsWith('data: '));
  const payload = JSON.parse((line || raw).replace(/^data: /, ''));
  if (payload.error) throw new Error(JSON.stringify(payload.error));
  const text = payload.result.content[0].text;
  const parsed = JSON.parse(text);
  if (!parsed.successful) throw new Error(JSON.stringify(parsed));
  return parsed.data;
}

export async function multiExecute(tools, retries = 3) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    const data = await callMcp({
      name: 'COMPOSIO_MULTI_EXECUTE_TOOL',
      arguments: { tools, sync_response_to_workbench: false, memory: {}, session_id: 'gezicorn-social' }
    });
    const result = data.results[0];
    if (!result.error) return result.response.data;
    // Vercel'e az önce push'lanan görsel/video bazen Instagram'ın crawler'ının gittiği edge'e
    // henüz yayılmamış oluyor (HEAD kontrolümüz başka bir edge'den 200 dönse de). "could not be
    // fetched" hatasında birkaç kez, artan beklemeyle tekrar dene; başka hata ise hemen fırlat.
    const isFetchDelay = /could not be fetched from this URI/i.test(result.error);
    if (!isFetchDelay || attempt === retries) throw new Error(result.error);
    console.log(`Medya henüz yayılmadı (deneme ${attempt}/${retries}), ${attempt * 30}s bekleniyor...`);
    await new Promise((r) => setTimeout(r, attempt * 30000));
  }
}

export async function postInstagram({ image_url, caption }) {
  const container = await multiExecute([{
    tool_slug: 'INSTAGRAM_POST_IG_USER_MEDIA',
    arguments: { ig_user_id: IG_USER_ID, image_url, caption, graph_api_version: 'v21.0' },
    account: IG_ACCOUNT
  }]);
  const published = await multiExecute([{
    tool_slug: 'INSTAGRAM_POST_IG_USER_MEDIA_PUBLISH',
    arguments: { ig_user_id: IG_USER_ID, creation_id: container.id, max_wait_seconds: 60 },
    account: IG_ACCOUNT
  }]);
  return published.id;
}

// Reels (video) gönderisi: video_url temiz, yönlendirmesiz, sorgu dizesiz doğrudan mp4 linki olmalı
// (Instagram'ın video ingestion'ı redirect/querystring'de sık hata veriyor). İşleme image'dan uzun sürer,
// max_wait_seconds yüksek tutuldu.
export async function postInstagramReel({ video_url, caption, cover_url }) {
  const args = { ig_user_id: IG_USER_ID, video_url, caption, media_type: 'REELS', graph_api_version: 'v21.0', share_to_feed: false };
  // KURAL (kullanıcı 23 Aralık 2026): reeller ana ızgarada değil sadece Reels sekmesinde görünsün (share_to_feed: false).
  if (cover_url) args.cover_url = cover_url; // her reel icin ozel, tek seferlik uretilmis kapak (video ilk karesi yerine)
  const container = await multiExecute([{
    tool_slug: 'INSTAGRAM_POST_IG_USER_MEDIA',
    arguments: args,
    account: IG_ACCOUNT
  }]);
  const published = await multiExecute([{
    tool_slug: 'INSTAGRAM_POST_IG_USER_MEDIA_PUBLISH',
    arguments: { ig_user_id: IG_USER_ID, creation_id: container.id, max_wait_seconds: 180 },
    account: IG_ACCOUNT
  }]);
  return published.id;
}

export async function postInstagramStory({ image_url }) {
  const container = await multiExecute([{
    tool_slug: 'INSTAGRAM_POST_IG_USER_MEDIA',
    arguments: { ig_user_id: IG_USER_ID, image_url, media_type: 'STORIES', graph_api_version: 'v21.0' },
    account: IG_ACCOUNT
  }]);
  const published = await multiExecute([{
    tool_slug: 'INSTAGRAM_POST_IG_USER_MEDIA_PUBLISH',
    arguments: { ig_user_id: IG_USER_ID, creation_id: container.id, max_wait_seconds: 60 },
    account: IG_ACCOUNT
  }]);
  return published.id;
}

// Kaydırmalı post (23 Ara 2026): 2-10 adet herkese açık 4:5 JPEG URL
export async function postInstagramCarousel({ image_urls, caption }) {
  const container = await multiExecute([{
    tool_slug: 'INSTAGRAM_CREATE_CAROUSEL_CONTAINER',
    arguments: { ig_user_id: IG_USER_ID, child_image_urls: image_urls, caption, graph_api_version: 'v21.0' },
    account: IG_ACCOUNT
  }]);
  const published = await multiExecute([{
    tool_slug: 'INSTAGRAM_POST_IG_USER_MEDIA_PUBLISH',
    arguments: { ig_user_id: IG_USER_ID, creation_id: container.id, max_wait_seconds: 120 },
    account: IG_ACCOUNT
  }]);
  return published.id;
}

export async function postFacebook({ image_url, caption_facebook, caption }) {
  const result = await multiExecute([{
    tool_slug: 'FACEBOOK_CREATE_PHOTO_POST',
    arguments: { page_id: FB_PAGE_ID, url: image_url, message: caption_facebook || caption },
    account: FB_ACCOUNT
  }]);
  return result.post_id || result.id;
}

// YouTube video duyurusu vb. için: link alanı FB'nin kendi önizleme kartını (video başlığı+kapağı) oluşturur,
// metnin sonuna ayrıca site linkini ekle.
export async function postFacebookLink({ link, message }) {
  const result = await multiExecute([{
    tool_slug: 'FACEBOOK_CREATE_POST',
    arguments: { page_id: FB_PAGE_ID, link, message },
    account: FB_ACCOUNT
  }]);
  return result.post_id || result.id;
}

// Instagram carousel'in Facebook karşılığı: tek /feed gönderisi içinde birden fazla kaydırmalı foto.
// IG'deki gibi ayrı ayrı kart değil, tek post ama kullanıcı feed'de kaydırarak tüm fotoları görebiliyor.
export async function postFacebookCarousel({ image_urls, caption_facebook, caption }) {
  const result = await multiExecute([{
    tool_slug: 'FACEBOOK_CREATE_MULTI_PHOTO_POST',
    arguments: { page_id: FB_PAGE_ID, photo_urls: image_urls, message: caption_facebook || caption },
    account: FB_ACCOUNT
  }]);
  return result.post_id || result.id;
}

export async function postFacebookVideo({ file_url, title, description }) {
  const result = await multiExecute([{
    tool_slug: 'FACEBOOK_CREATE_VIDEO_POST',
    arguments: { page_id: FB_PAGE_ID, file_url, title, description, published: true },
    account: FB_ACCOUNT
  }]);
  return result.id;
}

// NOT: Composio'nun FACEBOOK/INSTAGRAM araç setinde yorum SABİTLEME (pin) aksiyonu yok (14 Kasım 2026'da
// arandı, yok). Sadece yorum oluşturulabilir. object_id çıplak sayısal post id ya da 'pageId_postId' olabilir.
export async function postFacebookComment({ object_id, message }) {
  const result = await multiExecute([{
    tool_slug: 'FACEBOOK_CREATE_COMMENT',
    arguments: { page_id: FB_PAGE_ID, object_id, message }, // page_id şart: bağlantı birden çok sayfa yönetiyor
    account: FB_ACCOUNT
  }]);
  return result.id;
}

// ig_media_id = postInstagramReel/postInstagram'ın döndürdüğü id. Mesaj en fazla 300 karakter, en fazla
// 1 URL ve 4 hashtag içerebilir (Instagram kısıtı).
export async function postInstagramComment({ ig_media_id, message }) {
  const result = await multiExecute([{
    tool_slug: 'INSTAGRAM_POST_IG_MEDIA_COMMENTS',
    arguments: { ig_media_id, message },
    account: IG_ACCOUNT
  }]);
  return result.id;
}
