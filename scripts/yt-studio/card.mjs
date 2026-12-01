export default async (page) => {
  const t = page.locator('input[aria-label^="Bilgi başlangıç zamanı"]').first();
  await t.click(); await page.keyboard.press('Control+A'); await page.keyboard.type(process.env.TC || '00:00:08'); await page.keyboard.press('Tab'); await page.waitForTimeout(1500);
  const m = page.locator('textarea[aria-label^="Özel mesaj"], textarea[placeholder^="Özel mesaj"]').first();
  if (await m.count()) { await m.click(); await page.keyboard.press('Control+A'); await page.keyboard.type(process.env.MSG || ''); await page.keyboard.press('Tab'); }
  await page.waitForTimeout(1500);
  const info = await page.evaluate(() => [...document.querySelectorAll('input, textarea')].filter((x) => x.offsetWidth > 0).map((x) => (x.getAttribute('aria-label') || '').slice(0, 30) + '=' + x.value));
  console.log('I:', JSON.stringify(info));
};
