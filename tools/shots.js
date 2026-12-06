// アプリ全画面を撮る: node tools/shots.js <outdir> [--empty] [--dark]
const { chromium } = require('playwright');
const fs = require('fs');
const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const empty = process.argv.includes('--empty'), dark = process.argv.includes('--dark');
const BASE = 'http://localhost:8765/index.html?now=2026-12-07T19:00:00';
function seed() {
  const days = {}, weights = {};
  const tasks = (dow) => null;
  const meals = { '2026-12-05': [[2050, 110]], '2026-12-06': [[1980, 125]], '2026-12-07': [] };
  const w = [64.6, 64.4, 64.5, 64.1, 64.0, 63.9, 63.8, 63.9, 63.6, 63.7, 63.4, 63.3, 63.4, 63.1];
  w.forEach((kg, i) => { const d = new Date(2026, 10, 24 + i); weights[`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`] = kg; });
  return { weights, meals };
}
(async () => {
  const b = await chromium.launch();
  for (const pc of [false, true]) {
    const ctx = await b.newContext({ viewport: pc ? { width: 1280, height: 860 } : { width: 390, height: 844 }, deviceScaleFactor: pc ? 1 : 2, colorScheme: dark ? 'dark' : 'light', isMobile: !pc, hasTouch: !pc, locale: 'ja-JP', timezoneId: 'Asia/Tokyo' });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => console.log('pageerror:', e.message));
    p.on('console', (m) => m.type() === 'error' && console.log('console:', m.text()));
    await p.goto(BASE + '#today');
    await p.evaluate(() => localStorage.clear());
    if (!empty) {
      const s = seed();
      await p.evaluate((s) => {
        const st = JSON.parse(localStorage.getItem('michi.v1') || 'null') || window.__michi.state;
        Object.assign(st.weights, s.weights);
        for (const [k, ms] of Object.entries(s.meals)) {
          st.days[k] ||= { tasks: [], meals: [] };
          st.days[k].meals = ms.map(([kcal, protein], i) => ({ id: k + i, name: '食事', kcal, protein }));
        }
        localStorage.setItem('michi.v1', JSON.stringify(st));
      }, s);
      await p.reload();
      // 過去日のタスクと今日の食事を実操作で入れる
      for (const k of ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']) {
        await p.evaluate(() => 0);
      }
      await p.evaluate(() => {
        const st = window.__michi.state;
        const mk = (k) => st.days[k];
        localStorage.setItem('michi.v1', JSON.stringify(st));
      });
      await p.click('[data-act="toggle"][data-id="class"]');
      await p.click('[data-act="toggle"][data-id="gym"]');
      await p.goto(BASE + '#meals'); await p.waitForTimeout(400);
      for (const id of ['p-chicken', 'p-onigiri', 'p-protein', 'p-rice']) { await p.click(`[data-act="add-preset"][data-id="${id}"]`); await p.waitForTimeout(120); }
    }
    for (const s of ['today', 'meals', 'weight', 'deadlines', 'stats']) {
      await p.goto(BASE + '#' + s); await p.waitForTimeout(1300);
      await p.screenshot({ path: `${out}/${s}-${pc ? 'pc' : 'mobile'}${dark ? '-dark' : ''}.png`, fullPage: !pc });
    }
    await ctx.close();
  }
  await b.close();
})();
