// Sıradaki yayına kaç saniye kaldığını yazar (yoksa ya da MAX_WAIT saatten uzaksa -1). Yayın yapmaz.
// GitHub cron'u öğleden sonra saatlerce tetiklemiyor; reels-schedule.yml bu süre kadar bekleyip tam saatinde yayınlar.
// Sınırlar publish-reels.js ile aynı (asıl denetim orada, burası sadece ne kadar bekleneceğini hesaplar).
import { readFileSync } from 'fs';
const queue = JSON.parse(readFileSync(new URL('./reels-queue.json', import.meta.url), 'utf-8'));
const H = 3600 * 1000, TR = 3 * H, MAX = Number(process.env.MAX_WAIT || 9) * H;
const ok = (x) => Number.isFinite(Date.parse(x.publish_at));
const now = process.env.NOW ? Date.parse(process.env.NOW) : Date.now();
const LIMITS = { ig: { max: 2, gap: 4.25 * H }, fb: { max: 5, gap: 2 * H } };
const plats = (x) => ['story_ig', 'carousel_ig'].includes(x.platform) ? [] : ['reel_fb', 'facebook_link', 'photo_fb'].includes(x.platform) ? ['fb'] : x.platform === 'reel_ig' ? ['ig'] : ['ig', 'fb'];
const day = (t) => Math.floor((t + TR) / (24 * H));
const free = {};
for (const [k, l] of Object.entries(LIMITS)) {
  const pub = queue.filter((x) => x.published_at && plats(x).includes(k)).map((x) => Date.parse(x.published_at));
  const full = pub.filter((t) => day(t) === day(now)).length >= l.max;
  free[k] = Math.max(pub.length ? Math.max(...pub) + l.gap : 0, full ? (day(now) + 1) * 24 * H - TR : 0);
}
// IG reel sadece TR 12:00-21:00: pencere dışına düşen an bir sonraki 12:00'ye kayar.
const igWin = (t) => { const h = ((t + TR) % (24 * H)) / H; return h < 12 ? t + (12 - h) * H : h >= 21 ? t + (36 - h) * H : t; };
let next = Math.min(...queue.filter((x) => !x.published_id && !x.paused && ok(x)).map((x) => { const t = Math.max(Date.parse(x.publish_at), now, ...plats(x).map((k) => free[k])); return plats(x).includes('ig') ? igWin(t) : t; }));
// Gece yayını yok: 00:00-09:00 (TR) arasına düşen yayın 09:00'a kayar.
const at = Math.max(next, now), hour = ((at + TR) % (24 * H)) / H;
if (Number.isFinite(next) && hour < 9) next = at + (9 - hour) * H;
const wait = Math.max(0, next - now);
console.log(Number.isFinite(next) && wait <= MAX ? Math.ceil(wait / 1000) + (wait ? 5 : 0) : -1);
