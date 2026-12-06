// usage: node tools/shot.js <url> <outprefix> [--pc] [--dark] [--full]
const { chromium } = require('playwright');
(async () => {
  const [url, out] = process.argv.slice(2);
  const pc = process.argv.includes('--pc'), dark = process.argv.includes('--dark');
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: pc ? { width: 1280, height: 800 } : { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: dark ? 'dark' : 'light', isMobile: !pc, hasTouch: !pc, locale: 'ja-JP', timezoneId: 'Asia/Tokyo' });
  const p = await ctx.newPage();
  p.on('console', m => m.type() === 'error' && console.log('console:', m.text()));
  p.on('pageerror', e => console.log('pageerror:', e.message));
  await p.goto(url); await p.waitForTimeout(900);
  await p.screenshot({ path: out + '.png', fullPage: process.argv.includes('--full') });
  await b.close();
})();
