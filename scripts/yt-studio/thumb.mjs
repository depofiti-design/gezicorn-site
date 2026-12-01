// ENV: VID, FILE (tam yol). Studio > Ayrıntılar sayfasında ana küçük resmi yükler ve Kaydet'e basar (API kotası gerekmez).
export default async (page) => {
  const vid = process.env.VID, file = process.env.FILE;
  await page.goto(`https://studio.youtube.com/video/${vid}/edit`); await page.waitForTimeout(7000);
  const input = page.locator('input[type="file"][accept*="image"]').first();
  if (!(await input.count())) { console.log(vid, 'kapak girişi bulunamadı'); return; }
  await input.setInputFiles(file, { timeout: 20000 }).catch((e) => console.log('setInputFiles:', e.message.slice(0, 80)));
  await page.waitForTimeout(6000);
  const saved = await page.evaluate(() => { const b = document.querySelector('#save') || [...document.querySelectorAll('ytcp-button, button')].find((x) => x.offsetWidth > 0 && /^\s*Kaydet\s*$/.test(x.innerText)); if (b && !b.hasAttribute('disabled') && b.getAttribute('aria-disabled') !== 'true') { b.click(); return 'kaydedildi'; } return 'kaydet pasif'; });
  await page.waitForTimeout(5000);
  console.log(vid, saved);
};
