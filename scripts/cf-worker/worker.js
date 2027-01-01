// Gezicorn reels tetikleyicisi (Cloudflare Workers, ücretsiz plan).
// GitHub'ın kendi cron'u saatlerce atlayabiliyor; bu Worker 15 dakikada bir kuyruğa bakar,
// 35 dakika içinde (ya da gecikmiş) yayınlanacak öğe varsa "Zamanlanmış reels" işini hemen başlatır.
// Kurallar (günde 2 IG, 4 sa 15 dk ara, TR 12-21, sessiz saat) yine publish-reels.js içinde uygulanır.
// Gerekli secret: GH_TOKEN (sadece gezicorn-site deposu, "Actions: Read and write" izinli fine-grained token).
const REPO = 'depofiti-design/gezicorn-site';
const QUEUE = `https://raw.githubusercontent.com/${REPO}/main/scripts/reels-queue.json`;
const H = { 'User-Agent': 'gezicorn-cron', Accept: 'application/vnd.github+json' };

async function tick(env) {
  const q = await (await fetch(QUEUE, { cf: { cacheTtl: 60 } })).json();
  const soon = Date.now() + 35 * 60 * 1000;
  const due = q.filter((x) => !x.published_id && !x.paused && Date.parse(x.publish_at) <= soon);
  if (!due.length) return 'bekleyen yok';
  const auth = { ...H, Authorization: `Bearer ${env.GH_TOKEN}` };
  // Zaten çalışan ya da sırada bekleyen iş varsa yenisini açma.
  const runs = await (await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/reels-schedule.yml/runs?per_page=5`, { headers: auth })).json();
  if ((runs.workflow_runs || []).some((r) => r.status === 'queued' || r.status === 'in_progress' || r.status === 'waiting' || r.status === 'pending')) return 'iş zaten çalışıyor';
  const res = await fetch(`https://api.github.com/repos/${REPO}/actions/workflows/reels-schedule.yml/dispatches`, {
    method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' }, body: JSON.stringify({ ref: 'main' }),
  });
  return res.status === 204 ? `tetiklendi (${due.length} öğe)` : `hata ${res.status}: ${await res.text()}`;
}

export default {
  async scheduled(event, env, ctx) { ctx.waitUntil(tick(env).then((m) => console.log(m))); },
  // Tarayıcıdan worker adresini açınca durumu gösterir (tetiklemez).
  async fetch(req, env) {
    const q = await (await fetch(QUEUE)).json();
    const next = q.filter((x) => !x.published_id && !x.paused).sort((a, b) => Date.parse(a.publish_at) - Date.parse(b.publish_at))[0];
    return new Response(`Gezicorn tetikleyici çalışıyor. Sıradaki: ${next ? next.id + ' ' + next.publish_at : 'yok'}\nToken tanımlı: ${env.GH_TOKEN ? 'evet' : 'HAYIR'}`, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
  },
};
