// ENV: LANG_TR (tablodaki dil adı), FILE (tam yol). Dil panelinde Ses > Ekle > Dosya Seçin > Yayınla > Güncelle (30 Kasım 2026, çalışan yol)
const vis = (re) => `[...document.querySelectorAll('tp-yt-paper-dialog, ytcp-dialog')].filter((x) => x.offsetWidth > 0 && ${re}.test(x.innerText)).pop()`;
export default async (page) => {
  const name = process.env.LANG_TR, file = process.env.FILE;
  await page.keyboard.press('Escape').catch(() => {}); await page.waitForTimeout(800);
  await page.evaluate((n) => [...document.querySelectorAll('button.language-display-name')].find((x) => x.innerText.trim() === n).click(), name);
  await page.waitForTimeout(3500);
  // Ses satırındaki "Ekle"
  const added = await page.evaluate(() => {
    const p = [...document.querySelectorAll('tp-yt-paper-dialog')].filter((x) => x.offsetWidth > 0 && /Medya/.test(x.innerText)).pop();
    const row = p && [...p.querySelectorAll('tr, [role="row"]')].find((r) => /^\s*Ses\b/.test(r.innerText));
    const b = row && [...row.querySelectorAll('*')].find((e) => e.children.length === 0 && e.innerText && e.innerText.trim() === 'Ekle');
    if (b) { b.click(); return true; } return false;
  });
  if (!added) { console.log(name, 'Ses Ekle düğmesi yok (zaten ses var olabilir)'); return; }
  await page.waitForTimeout(2500);
  const fcP = page.waitForEvent('filechooser', { timeout: 12000 }).catch(() => null);
  await page.evaluate(new Function(`const d = ${vis('/Ses parçası ekleyin/')}; const b = d && [...d.querySelectorAll('ytcp-button, button')].find((x) => /Dosya Seçin/.test(x.innerText)); if (b) b.click();`));
  const fc = await fcP;
  if (!fc) { console.log(name, 'dosya penceresi açılmadı'); return; }
  await fc.setFiles(file, { timeout: 15000 }).catch(() => console.log('setFiles zaman aşımı (dosya yine de ekleniyor)'));
  await page.waitForTimeout(4000);
  await page.evaluate(new Function(`const d = ${vis('/Ses parçası ekleyin/')}; const b = d && [...d.querySelectorAll('ytcp-button, button')].reverse().find((x) => /^\\s*Yayınla\\s*$/.test(x.innerText)); if (b) b.click();`));
  for (let i = 0; i < 60; i++) { await page.waitForTimeout(5000); const n = await page.evaluate(new Function(`return ${vis('/Ses parçası ekleyin/')} ? 1 : 0;`)); if (!n) break; }
  const upd = await page.evaluate(() => { const p = [...document.querySelectorAll('tp-yt-paper-dialog')].filter((x) => x.offsetWidth > 0 && /Medya/.test(x.innerText)).pop(); const b = p && [...p.querySelectorAll('ytcp-button, button')].find((x) => /^\s*Güncelle\s*$/.test(x.innerText)); if (b && !b.hasAttribute('disabled')) { b.click(); return 'Güncelle basıldı'; } return 'Güncelle pasif'; });
  await page.waitForTimeout(4000);
  console.log(name, 'ses yüklendi |', upd);
};
