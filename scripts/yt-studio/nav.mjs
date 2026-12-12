export default async (page) => {
  await page.goto('https://studio.youtube.com/video/' + process.env.VID + '/translations', { waitUntil: 'commit', timeout: 90000 });
  await page.waitForSelector('button.language-display-name', { timeout: 120000 }).catch(() => console.log('dil satırı görünmedi'));
  await page.waitForTimeout(4000);
};
