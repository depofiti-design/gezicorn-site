// dil panelini açar ve içeriğini yazar (LANG_TR)
export default async (page) => {
  await page.evaluate((n) => [...document.querySelectorAll('button.language-display-name')].find((x) => x.innerText.trim() === n)?.click(), process.env.LANG_TR);
  await page.waitForTimeout(4000);
  const p = page.locator('tp-yt-paper-dialog').filter({ hasText: 'Medya' }).last();
  console.log('PANEL', (await p.innerText().catch((e) => e.message)).slice(0, 1200));
  console.log(await p.evaluate((e) => [...e.querySelectorAll('button,ytcp-button,ytcp-icon-button,[role=button]')].map((b) => [b.tagName, b.id, b.getAttribute('aria-label'), b.innerText.trim().slice(0, 30)].join('|')).join('\n')).catch(() => ''));
};
