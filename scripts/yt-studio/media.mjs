// ENV: LANG_TR (tablodaki dil adı), AUDIO (dosya ya da boş), THUMB (dosya ya da boş)
const D = process.env.DIR || 'D:/Gezicorn/04-Dublaj-Arsiv/Gezicorn-Dublaj-PhnomPenh-6-Ay/';
const jsClick = (loc) => loc.evaluate((e) => e.click());
async function openLang(page, name) {
  const open = page.locator('tp-yt-paper-dialog').filter({ hasText: 'Medya' }).filter({ hasText: name }).last();
  if (await open.isVisible().catch(() => false)) return open;
  const ok = await page.evaluate((n) => { const b = [...document.querySelectorAll('button.language-display-name')].find((x) => x.innerText.trim() === n); if (b) b.click(); return !!b; }, name);
  if (!ok) throw new Error('dil düğmesi yok: ' + name);
  await page.waitForTimeout(2500);
  return page.locator('tp-yt-paper-dialog').filter({ hasText: 'Medya' }).last();
}
async function add(page, panel, kind, file) {
  const row = panel.locator('tr, [role="row"]').filter({ hasText: kind }).first();
  const fcP = page.waitForEvent('filechooser', { timeout: 8000 }).catch(() => null);
  await jsClick(row.getByText('Ekle', { exact: true }).first());
  let fc = await fcP;
  await page.waitForTimeout(1500);
  const sub = page.locator('tp-yt-paper-dialog').filter({ hasText: /Dosya Seçin|Dosya seç|Yükle/ }).filter({ hasNotText: 'Medya' }).last();
  if (!fc) {
    const fc2 = page.waitForEvent('filechooser', { timeout: 10000 });
    await jsClick(sub.getByText(/Dosya Seçin|Dosya seç|Yükle/).first());
    fc = await fc2;
  }
  await fc.setFiles(D + file);
  await page.waitForTimeout(3000);
  if (await sub.isVisible().catch(() => false)) {
    const pub = sub.locator('ytcp-button, button').filter({ hasText: /^\s*(Yayınla|Kaydet|Bitti)\s*$/ }).last();
    if (await pub.count()) await jsClick(pub);
  }
  for (let i = 0; i < 40; i++) { await page.waitForTimeout(3000); if (!(await sub.isVisible().catch(() => false))) break; }
  console.log(kind, file, '->', (await panel.innerText()).split('Medya')[1]?.replace(/\s+/g, ' ').replace(/Her tür.*?İşlemler/, '').slice(0, 220));
}
export default async (page) => {
  const name = process.env.LANG_TR;
  const panel = await openLang(page, name);
  if (process.env.THUMB) await add(page, panel, 'Küçük resim', process.env.THUMB);
  if (process.env.AUDIO) await add(page, panel, 'Ses', process.env.AUDIO);
  // panelde "Güncelle" etkinse bas
  const upd = panel.locator('ytcp-button, button').filter({ hasText: /^\s*Güncelle\s*$/ }).first();
  if (await upd.count() && !(await upd.getAttribute('disabled'))) { await jsClick(upd); await page.waitForTimeout(3000); console.log('Güncelle basıldı'); }
  const close = panel.locator('[aria-label="Kapat"]').first();
  if (await close.count()) { await jsClick(close).catch(() => {}); await page.waitForTimeout(1500); }
};
