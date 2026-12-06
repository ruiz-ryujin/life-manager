// node tests/e2e.cjs [baseURL]  — 実ブラウザでの動作確認
const { chromium } = require('../tools/node_modules/playwright');
const fs = require('fs'), path = require('path'), os = require('os');
const BASE = (process.argv[2] || 'http://localhost:8765/index.html') + '?now=2026-12-07T19:00:00';
let ok = 0; const pass = (m) => { ok++; console.log('  ✓', m); };
const assert = (c, m) => { if (!c) throw new Error('FAIL: ' + m); pass(m); };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'ja-JP', timezoneId: 'Asia/Tokyo', acceptDownloads: true });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await p.goto(BASE + '#today'); await p.evaluate(() => localStorage.clear()); await p.reload();
  const titles = await p.$$eval('.task__title', (xs) => xs.map((x) => x.textContent));
  assert(JSON.stringify(titles) === JSON.stringify(['授業 1〜3限', 'ジムA 上半身', '英語 20分']), '月曜のタスクが画面に出る');
  assert(await p.$eval('a.link-chip', (a) => a.href) === 'https://ruiz-ryujin.github.io/toeic-app/', '英語タスクのリンク先');
  // 操作：ジム完了・体重記録・プリセット追加
  await p.goto(BASE + '#today');
  await p.click('[data-act="toggle"][data-id="gym"]');
  assert(await p.$eval('.dial__num', (e) => e.dataset.count) === '2', 'ジム完了で2点');
  await p.click('[data-act="weigh"]'); await p.waitForSelector('.sheet.is-open');
  await p.fill('.sheet input[name=kg]', '20'); await p.click('.sheet button[type=submit]');
  assert(/30〜150/.test(await p.textContent('.sheet .form-err')), '体重の範囲外はエラー文（直し方つき）');
  await p.fill('.sheet input[name=kg]', '63.4'); await p.click('.sheet button[type=submit]'); await p.waitForTimeout(500);
  assert(await p.$eval('.dial__num', (e) => e.dataset.count) === '3', '体重記録で+1点');
  await p.goto(BASE + '#meals'); await p.waitForTimeout(300);
  await p.click('[data-act="meal-sheet"]'); await p.waitForSelector('.sheet.is-open');
  await p.click('.sheet button[type=submit]');
  assert(/名前/.test(await p.textContent('.sheet .form-err')), '食事名なしはエラー');
  await p.fill('.sheet [name=name]', '牛丼 並'); await p.fill('.sheet [name=kcal]', '650'); await p.fill('.sheet [name=protein]', '22');
  await p.click('.sheet .toggle'); await p.click('.sheet button[type=submit]'); await p.waitForTimeout(500);
  assert(await p.$$eval('.meal__name', (xs) => xs.map((x) => x.textContent).includes('牛丼 並')), '手入力の食事が追加される');
  assert(await p.$$eval('.preset__name', (xs) => xs.some((x) => x.textContent === '牛丼 並')), '「よく食べるもの」に登録される');
  for (let i = 0; i < 5; i++) await p.click('[data-act="add-preset"][data-id="p-chicken"]');
  // 保存→再読み込みで復元
  const before = await p.evaluate(() => localStorage.getItem('michi.v1'));
  await p.reload(); await p.waitForTimeout(300);
  const after = await p.evaluate(() => JSON.stringify(window.__michi.state));
  assert(JSON.stringify(JSON.parse(before)) === after, 'localStorage から完全に復元');
  assert(await p.$$eval('.meal', (xs) => xs.length) === 6, '再読み込み後も食事6件');
  await p.goto(BASE + '#today'); await p.waitForTimeout(300);
  assert(await p.$eval('.dial__num', (e) => e.dataset.count) === '4', '再読み込み後も点数4（体重1+ジム2+たんぱく質1）');
  // 締切：追加・完了
  await p.goto(BASE + '#deadlines'); await p.waitForTimeout(300);
  await p.click('[data-act="dl-new"]'); await p.waitForSelector('.sheet.is-open');
  await p.fill('.sheet [name=subject]', 'テスト科目'); await p.fill('.sheet [name=title]', 'レポート'); await p.fill('.sheet [name=date]', '2026-12-20');
  await p.click('.sheet button[type=submit]'); await p.waitForTimeout(500);
  const subs = await p.$$eval('.dls:first-of-type .dl__subj', (xs) => xs.map((x) => x.textContent));
  assert(subs[3] === 'テスト科目', '締切が期限の近い順に並ぶ（12/16 と 1/31 の間）');
  await p.click('[data-act="dl-done"][data-id="d1"]'); await p.waitForTimeout(900);
  assert(await p.$$eval('.done-group .dl', (xs) => xs.length) === 1, '完了した締切は「完了」へ移る');
  // 書き出し
  await p.goto(BASE + '#stats'); await p.waitForTimeout(300);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('[data-act="export"]')]);
  const file = path.join(os.tmpdir(), 'michi-export.json'); await dl.saveAs(file);
  const exported = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert(exported.app === 'michi-life-manager' && dl.suggestedFilename() === 'michi-backup-2026-12-07.json', 'JSON 書き出し（ファイル名・形式）');
  assert(exported.data.weights['2026-12-07'] === 63.4 && exported.data.days['2026-12-07'].meals.length === 6, '書き出し内容に記録が入っている');
  // 全消去 → 読み込みで復元
  await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(300);
  p.once('dialog', (d) => d.accept());
  await p.setInputFiles('input[data-act="import"]', file); await p.waitForTimeout(500);
  const restored = await p.evaluate(() => window.__michi.state);
  assert(JSON.stringify(restored.days) === JSON.stringify(exported.data.days) && restored.deadlines.length === 5, 'JSON 読み込みで全記録が戻る');
  // 壊れたファイル
  const bad = path.join(os.tmpdir(), 'bad.json'); fs.writeFileSync(bad, '{broken');
  await p.setInputFiles('input[data-act="import"]', bad); await p.waitForTimeout(300);
  assert(/JSON/.test(await p.textContent('.toast')), '壊れたファイルはエラー表示し、記録は保持');
  assert((await p.evaluate(() => window.__michi.state.deadlines.length)) === 5, 'エラー時に記録が消えない');
  // 壊れた保存データでの起動
  await p.evaluate(() => localStorage.setItem('michi.v1', '{x')); await p.reload(); await p.waitForTimeout(300);
  assert(/壊れていた/.test(await p.textContent('.toast')) && await p.evaluate(() => !!localStorage.getItem('michi.v1.broken')), '壊れた保存データは退避して起動');
  assert(errs.length === 0, 'コンソールエラーなし ' + errs.join(' | '));
  // axe
  await p.evaluate(() => localStorage.clear());
  for (const s of ['today', 'meals', 'weight', 'deadlines', 'stats']) {
    for (const scheme of ['light', 'dark']) {
      await p.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
      await p.goto(BASE + '#' + s); await p.waitForTimeout(400);
      await p.addScriptTag({ path: path.join(__dirname, '../tools/node_modules/axe-core/axe.min.js') });
      const r = await p.evaluate(() => axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] }));
      if (r.violations.length) console.log(JSON.stringify(r.violations.map((v) => [v.id, v.nodes.slice(0, 3).map((n) => n.target.join(' ') + ' ' + (n.failureSummary || '').slice(0, 160))]), null, 1));
      assert(r.violations.length === 0, `axe ${s} (${scheme}) 違反0`);
    }
  }
  await b.close();
  console.log(`\nE2E ${ok} 件すべて合格`);
})().catch((e) => { console.error(e.message); process.exit(1); });
