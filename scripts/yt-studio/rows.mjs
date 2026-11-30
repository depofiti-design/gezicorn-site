export default async (page) => {
  const rows = await page.evaluate(() => [...document.querySelectorAll('button.language-display-name')].map((b) => { let r = b; for (let i = 0; i < 6 && r && !/\n/.test(r.innerText.trim()); i++) r = r.parentElement; return (r || b).innerText.replace(/\s+/g, ' ').trim(); }).filter((t) => /^(İngilizce|Rusça|İspanyolca|Çince|Arapça|Türkçe)/.test(t)));
  console.log('R:', JSON.stringify(rows));
  const vl = await page.evaluate(() => (document.body.innerText.match(/Video dili: [^\n]+/) || [''])[0]); console.log('VL:', vl);
};
