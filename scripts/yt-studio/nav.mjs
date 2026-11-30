export default async (page) => { await page.goto('https://studio.youtube.com/video/' + process.env.VID + '/translations'); await page.waitForTimeout(8000); };
