import media from './media.mjs';
const jsClick = (loc) => loc.evaluate((e) => e.click());
export default async (page) => {
  const name = process.env.LANG_TR;
  await page.keyboard.press('Escape').catch(() => {}); await page.waitForTimeout(800);
  let panel = page.locator('tp-yt-paper-dialog').filter({ hasText: 'Medya' }).last();
  if (!(await panel.isVisible().catch(() => false)) || !(await panel.innerText()).startsWith(name)) {
    const cl = panel.locator('[aria-label="Kapat"]').first(); if (await cl.count()) await jsClick(cl).catch(() => {});
    await page.waitForTimeout(1200);
    await page.evaluate((n) => [...document.querySelectorAll('button.language-display-name')].find((x) => x.innerText.trim() === n).click(), name);
    await page.waitForTimeout(3000);
    panel = page.locator('tp-yt-paper-dialog').filter({ hasText: 'Medya' }).last();
  }
  const menuBtn = panel.locator('[aria-label="Dublajlı ses seçeneklerini görüntüleyin"]').first();
  if (await menuBtn.count()) {
    await jsClick(menuBtn); await page.waitForTimeout(1500);
    const del = await page.evaluate(() => { const it = [...document.querySelectorAll('tp-yt-paper-listbox tp-yt-paper-item, ytcp-text-menu tp-yt-paper-item')].filter((e) => e.offsetWidth > 0 && e.innerText.trim() === 'Sil').pop(); if (it) it.click(); return !!it; });
    await page.waitForTimeout(2000);
    const conf = await page.evaluate(() => { const d = [...document.querySelectorAll('tp-yt-paper-dialog, ytcp-confirmation-dialog, ytcp-dialog')].filter((x) => x.offsetWidth > 0 && !/Medya/.test(x.innerText)).pop(); if (!d) return 'diyalog yok'; const t = d.innerText.replace(/\s+/g, ' ').slice(0, 150); const b = [...d.querySelectorAll('ytcp-button, button')].reverse().find((x) => /^\s*(Sil|Kalıcı olarak sil|Onayla)\s*$/.test(x.innerText)); if (b) b.click(); return t + ' | btn:' + !!b; });
    console.log('sil:', del, '| onay:', conf);
    await page.waitForTimeout(4000);
  }
  console.log('silme sonrası:', (await panel.innerText()).split('Medya')[1]?.replace(/\s+/g, ' ').slice(0, 200));
  return media(page);
};
