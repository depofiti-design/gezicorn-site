export default async (page) => { await page.evaluate(() => [...document.querySelectorAll('button.language-display-name')].pop().scrollIntoView({block:'end'})); await page.waitForTimeout(2500); };
