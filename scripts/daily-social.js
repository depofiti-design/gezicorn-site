// Günlük sosyal medya rutini (GitHub Actions cron ile çalışır, scripts/DAILY_SOCIAL.md'nin koda dökülmüş hali: LLM kullanmaz).
// KURAL (kullanıcı 4 Kasım 2026, kalıcı): normal feed gönderisi (Instagram/Facebook fotoğraf postu) YOK, sadece hikaye.
// Günde 2 hikaye atar: (A) günün yeni yazısından "kısaca" formatı, (B) scripts/story-evergreen.json havuzundan
// hafızalı (aynı kayıt 21 günde bir) ikinci bir format (büyük sayı / mit kırma / liste / karşılaştırma).
// Formatlar scripts/story-formats.py'de (5 farklı tasarım, kullanıcı 4 Kasım'da hepsini onayladı). 3. hikaye (özel
// durum: düzeltme, haber vb.) otomasyonun dışında, elle eklenir.
// KURAL (kullanıcı 14 Kasım 2026): A ve B hikayesi ARD ARDA atılmasın, aralarında en az 4 saat olsun.
// Bu yüzden workflow iki ayrı cron'la (10:00 ve 16:00 TR) tetiklenir, STORY_SLOT env'i hangisinin
// çalışacağını seçer ('A', 'B' ya da boşsa ikisi de - manuel workflow_dispatch/test için).
// KURAL (kullanıcı 23 ve 26 Eylül 2026): yatay 16:9 kapak/og görseli asla doğrudan feed ya da hikaye olmaz. Görsel üretilemezse HİÇBİR ŞEY paylaşılmaz.
// Aynı yazıyı iki kez paylaşmamak için settings/social_automation.last_posted_slug'a bakar (sadece A hikayesi için).
// FORCE_SLUG=<slug>: o yazıyı zorla A hikayesi yapar (yaş ve last_posted_slug kontrolü yok, last_posted_slug değişmez).
import { collection, getDocs, doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { execFileSync } from 'child_process';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { db } from './firebase-client.js';
import { postInstagramStory } from './lib-social.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
const BASE = 'https://www.gezicorn.com';
const PY = process.platform === 'win32' ? 'python' : 'python3';

function pickKisaca(content) {
  const m = /^>\s*\*\*Kısaca:\*\*\s*(.+)$/m.exec(content || '');
  return m ? m[1].trim() : null;
}
const strip = (s) => (s || '').replace(/\*\*/g, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

function git(...args) {
  return execFileSync('git', ['-C', ROOT, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
}

async function waitFor(url, tries = 60) {
  for (let i = 0; i < tries; i++) {
    try { const r = await fetch(url, { method: 'HEAD' }); if (r.ok) return true; } catch (_) { /* tekrar dene */ }
    await new Promise((r) => setTimeout(r, 8000));
  }
  return false;
}

// Bir hikaye formatını render edip siteye push'layıp yayına girmesini bekler, dosya adı için benzersiz bir 'tag' alır.
async function buildStory(tag, fmt, data) {
  const outDir = path.join(ROOT, 'img', 'social', 'auto');
  mkdirSync(outDir, { recursive: true });
  const dataPath = path.join(HERE, `tmp-story-${tag}.json`);
  writeFileSync(dataPath, JSON.stringify(data));
  const rel = `img/social/auto/${tag}-story.jpg`;
  const outPath = path.join(ROOT, rel);
  console.log(execFileSync(PY, [path.join(HERE, 'story-formats.py'), 'render', fmt, dataPath, outPath], { encoding: 'utf8' }).trim());
  if (!existsSync(outPath)) throw new Error(`Hikaye görseli üretilemedi (${tag}), bu hikaye atlanıyor.`);

  git('add', rel);
  try {
    git('commit', '-m', `Sosyal hikaye: ${tag}`);
    try { git('pull', '--rebase', '--autostash'); } catch (e) { console.log('pull uyarı:', String(e.stderr || e).slice(0, 200)); }
    git('push');
  } catch (e) {
    console.log('commit/push notu:', String(e.stdout || e.stderr || e).slice(0, 300));
  }
  const url = `${BASE}/${rel}`;
  if (!(await waitFor(url))) throw new Error(`Hikaye görseli sitede yayına girmedi (${tag}), bu hikaye atlanıyor.`);
  return url;
}

async function storyA() {
  const today = new Date().toISOString().slice(0, 10);

  // 29 Aralık 2026: öne çıkan serisi günlerinde A atlanıyordu, günün yazısı hikayesiz kalıyordu. Artık atlanmaz.
  const snap = await getDocs(collection(db, 'posts'));
  const posts = snap.docs.map((d) => d.data()).filter((p) => p.published);
  posts.sort((a, b) => (b.created_at?.seconds || 0) - (a.created_at?.seconds || 0));
  const force = process.env.FORCE_SLUG;
  const latest = force ? posts.find((p) => p.slug === force) : posts[0];
  if (!latest) { console.log('[A] Yayında yazı yok, atlanıyor.'); return null; }

  const stateRef = doc(db, 'settings', 'social_automation');
  if (!force) {
    const ageHours = latest.created_at?.seconds ? (Date.now() / 1000 - latest.created_at.seconds) / 3600 : 999;
    if (ageHours > 36) { console.log(`[A] En yeni yazı (${latest.slug}) ${ageHours.toFixed(1)} saat önce eklenmiş, bugüne ait değil. Atlanıyor.`); return null; }
    const stateSnap = await getDoc(stateRef);
    if ((stateSnap.exists() ? stateSnap.data().last_posted_slug : null) === latest.slug) { console.log(`[A] ${latest.slug} zaten paylaşıldı, atlanıyor.`); return null; }
  }

  const usedA = usedTopic(latest.title);
  if (!force && usedA) { console.log(`[A] Konu daha önce hikaye oldu (${usedA}), atlanıyor.`); return null; }
  const hook = strip(pickKisaca(latest.content) || latest.excerpt || latest.title);
  // KURAL (kullanıcı 23 Aralık 2026): hikayeler birbirine benziyordu. Kısaca satırında belirgin bir tutar/süre varsa
  // A hikayesi "büyük sayı" (f2_sayi) düzeniyle çıkar, yoksa f1_kisaca. Böylece A her gün aynı düzende olmaz.
  const num = /(\d[\d.,]*\s?(?:€|\$|₺|TL|euro|avro|dolar|baht|gün|ay|yıl)|%\s?\d[\d.,]*)/i.exec(hook);
  const url = num && hook.length > 40
    ? await buildStory(latest.slug, 'f2_sayi', { kicker: (latest.category || 'GEZİCORN').toLocaleUpperCase('tr'), title: latest.title, big: num[1].replace(/\s?(euro|avro)$/i, '€').replace(/\s?dolar$/i, '$').replace(/\s?TL$/, '₺'), sub: hook.length > 150 ? hook.slice(0, hook.lastIndexOf(' ', 147)) + '...' : hook })
    : await buildStory(latest.slug, 'f1_kisaca', { title: latest.title, category: latest.category, answer: hook });
  if (process.env.DRY_RUN) { console.log('[A] DRY_RUN, paylaşılmadı:', url); return null; }
  const storyId = await postInstagramStory({ image_url: url });
  console.log('[A] Instagram hikaye:', storyId, latest.slug);
  if (!force) await setDoc(stateRef, { last_posted_slug: latest.slug, last_posted_at: serverTimestamp() }, { merge: true });
  return storyId;
}

// KURAL (kullanıcı 17 Aralık 2026): aynı evergreen hikaye sık tekrar etmesin. Eskiden gün % havuz ile dönüyordu,
// hafızası yoktu (8 kayıt = her biri 8 günde bir). Artık settings/social_automation.evergreen_last'ta her kaydın son
// paylaşım zamanı tutulur, EVERGREEN_GAP_DAYS dolmadan aynı kayıt atılmaz; uygun kayıt yoksa B o gün atlanır.
// Haber niteliğindeki kayıt evergreen değildir; zorunluysa "until": "YYYY-MM-DD" ile süre verilir, sonra hiç atılmaz.
// KURAL (kullanıcı 29 Aralık 2026): atılmış hikaye BİR DAHA atılmaz. Kayıt ömründe tek kez çıkar; story-topics.json'daki
// kullanılmış konular da elenir. Havuz bitince B atlanır, yeni kayıt eklenir.
const norm = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i');
const USED = JSON.parse(readFileSync(path.join(HERE, 'story-topics.json'), 'utf-8')).used;
const usedTopic = (t) => USED.find((u) => new RegExp(u.re).test(norm(t)))?.konu;
const egKey = (e) => (e.data.title || e.data.myth || JSON.stringify(e.data)).toLowerCase().normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '').replace(/ı/g, 'i').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);

async function storyB() {
  const pool = JSON.parse(readFileSync(path.join(HERE, 'story-evergreen.json'), 'utf-8'));
  const stateRef = doc(db, 'settings', 'social_automation');
  const stateSnap = await getDoc(stateRef);
  const last = (stateSnap.exists() && stateSnap.data().evergreen_last) || {};
  const today = new Date().toISOString().slice(0, 10);
  const now = Date.now();
  // Öne çıkan serisi (story-highlights.json, 23 Ara 2026): seri günü B atlanır (blok bozulmasın),
  // serideki kayıtlar da evergreen'de 21 gün atılmış sayılır (tekrar olmasın).
  const hl = JSON.parse(readFileSync(path.join(HERE, 'story-highlights.json'), 'utf-8')).items;
  if (hl.some((h) => h.at.slice(0, 10) === today)) { console.log('[B] Bugün öne çıkan serisi var, atlanıyor.'); return null; }
  for (const h of hl) { const t = Date.parse(h.at), k = egKey(h); if (t <= now && (!last[k] || last[k] < t)) last[k] = t; }
  const ok = pool.filter((e) => !(e.until && e.until < today) && !(e.from && e.from > today))
    .filter((e) => !last[egKey(e)] && !usedTopic(e.data.title || e.data.myth || ''));
  if (!ok.length) { console.log(`[B] Atılmamış evergreen kayıt kalmadı, atlanıyor.`); return null; }
  const entry = ok[0];
  const key = egKey(entry);
  const url = await buildStory(`evergreen-${key}`, entry.format, entry.data);
  if (process.env.DRY_RUN) { console.log('[B] DRY_RUN, paylaşılmadı:', key, url); return null; }
  const storyId = await postInstagramStory({ image_url: url });
  console.log('[B] Instagram hikaye:', storyId, key);
  await setDoc(stateRef, { evergreen_last: { ...last, [key]: now } }, { merge: true });
  return storyId;
}

async function main() {
  const slot = process.env.STORY_SLOT || '';
  const a = slot === 'B' ? null : await storyA().catch((e) => { console.error('[A] hata:', e.message || e); return null; });
  const b = slot === 'A' ? null : await storyB().catch((e) => { console.error('[B] hata:', e.message || e); return null; });
  console.log('Tamamlandı:', { slot: slot || 'BOTH', a, b });
}

main().then(() => process.exit(0)).catch((err) => { console.error(err); process.exit(1); });
