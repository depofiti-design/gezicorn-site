// ENV: LANG_TR, THUMB, DIR. Dile özel kapağı siler, yenisini yükler (Güncelle'ye media.mjs basar)
import media from './media.mjs';
export default async (page) => {
  const panel = page.locator('tp-yt-paper-dialog').filter({ hasText: 'Medya' }).last();
  const open = await panel.isVisible().catch(() => false);
  if (!open || !(await panel.innerText()).startsWith(process.env.LANG_TR)) {
    const cl = panel.locator('[aria-label="Kapat"], [aria-label="İptal"]').first();
    if (open && await cl.count()) { await cl.evaluate((e) => e.click()); await page.waitForTimeout(2000); }
    await page.evaluate((n) => [...document.querySelectorAll('button.language-display-name')].find((x) => x.innerText.trim() === n).click(), process.env.LANG_TR);
    await page.waitForTimeout(4000);
  }
  const p = page.locator('tp-yt-paper-dialog').filter({ hasText: 'Medya' }).last();
  const head = (await p.innerText()).slice(0, 30).split('\n')[0];
  if (head !== process.env.LANG_TR) throw new Error('yanlış panel: ' + head);
  const del = p.locator('#language-details-text-button-localized-thumbnail button').first();
  if (/Sil/.test(await del.innerText().catch(() => ''))) { await del.evaluate((e) => e.click()); await page.waitForTimeout(2500); console.log('eski kapak silindi'); }
  return media(page);
};
