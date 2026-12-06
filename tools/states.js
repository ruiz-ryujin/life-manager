// 状態別の撮影：空・ダーク・シート・完了演出の途中・祝い・エラー
const { chromium } = require('playwright');
const out = process.argv[2]; require('fs').mkdirSync(out, { recursive: true });
const BASE = 'http://localhost:8765/index.html?now=2026-12-07T19:00:00';
(async () => {
  const b = await chromium.launch();
  const mk = async (opts = {}) => { const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ja-JP', timezoneId: 'Asia/Tokyo', ...opts }); const p = await c.newPage(); p.on('pageerror', (e) => console.log('pageerror', e.message)); return p; };
  let p = await mk();
  await p.goto(BASE + '#today'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1200);
  await p.screenshot({ path: `${out}/empty-today.png` });
  for (const s of ['meals', 'weight']) { await p.goto(BASE + '#' + s); await p.waitForTimeout(900); await p.screenshot({ path: `${out}/empty-${s}.png` }); }
  await p.goto(BASE + '#today'); await p.waitForTimeout(800);
  await p.click('[data-act="toggle"][data-id="gym"]'); await p.waitForTimeout(150);
  await p.screenshot({ path: `${out}/anim-complete-150ms.png`, clip: { x: 0, y: 140, width: 390, height: 560 } });
  await p.click('[data-act="weigh"]'); await p.waitForTimeout(600);
  await p.screenshot({ path: `${out}/sheet-weigh.png` });
  await p.fill('.sheet input[name=kg]', ''); await p.click('.sheet button[type=submit]'); await p.waitForTimeout(200);
  await p.screenshot({ path: `${out}/sheet-error.png` });
  await p.fill('.sheet input[name=kg]', '63.2'); await p.click('.sheet button[type=submit]'); await p.waitForTimeout(500);
  // 7点にする
  await p.evaluate(() => { const s = window.__michi.state; for (const [k, kcal] of [['2026-12-05', 1950], ['2026-12-06', 1950]]) { s.days[k] = { tasks: [], meals: [{ id: k, name: 'x', kcal, protein: 120 }] }; } s.days['2026-12-07'].meals.push({ id: 'z', name: 'x', kcal: 1900, protein: 125 }); window.__michi.save(); });
  await p.reload(); await p.waitForTimeout(800);
  await p.click('[data-act="toggle"][data-id="english"]'); await p.waitForTimeout(700);
  await p.screenshot({ path: `${out}/celebrate.png` });
  await p.goto(BASE + '#meals'); await p.waitForTimeout(400); await p.click('[data-act="meal-sheet"]'); await p.waitForTimeout(600);
  await p.screenshot({ path: `${out}/sheet-meal.png` });
  await p.context().close();
  p = await mk({ colorScheme: 'dark' });
  await p.goto(BASE + '#today'); await p.evaluate(() => localStorage.clear()); await p.reload();
  await p.click('[data-act="toggle"][data-id="class"]'); await p.click('[data-act="toggle"][data-id="gym"]');
  await p.evaluate(() => { const s = window.__michi.state; s.weights['2026-12-07'] = 63.1; s.weights['2026-12-03'] = 63.6; s.weights['2026-12-01'] = 64; s.days['2026-12-07'].meals.push({ id: 'z', name: 'サラダチキン', kcal: 1100, protein: 70 }); window.__michi.save(); });
  for (const s of ['today', 'meals', 'weight', 'stats']) { await p.goto(BASE + '#' + s); await p.reload(); await p.waitForTimeout(1200); await p.screenshot({ path: `${out}/dark-${s}.png` }); }
  await b.close();
})();
