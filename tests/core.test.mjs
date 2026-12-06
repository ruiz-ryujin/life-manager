// node tests/core.test.mjs
import assert from 'node:assert/strict';
import * as C from '../js/core.js';
let n = 0; const t = (name, f) => { f(); n++; console.log('  ✓', name); };

console.log('タスク生成（全曜日）');
const week = { '2026-12-07': 1, '2026-12-08': 2, '2026-12-09': 3, '2026-12-10': 4, '2026-12-11': 5, '2026-12-12': 6, '2026-12-13': 0 };
const expect = {
  1: ['授業 1〜3限', 'ジムA 上半身', '英語 20分'],
  2: ['授業 1限', '6限 オンデマンド', 'バイト 12:30〜18:15', '英語 20分', '休養日を守る'],
  3: ['バイト 9:15〜18:15', '英語 20分', '休養日を守る'],
  4: ['授業 1〜3限', 'ジムB 下半身', 'プログラミング 30分'],
  5: ['授業 1〜3限', 'ジムC 上半身②', 'プログラミング 45分'],
  6: ['バイト 9:15〜18:15', '英語 20分', '休養日を守る'],
  0: ['ジムD 下半身②', 'プログラミング 60〜90分'],
};
for (const [k, dow] of Object.entries(week)) t(`${k} (${C.WD[dow]}) のタスク`, () => {
  assert.equal(C.dowOf(k), dow);
  const ts = C.tasksFor(k);
  assert.deepEqual(ts.map((x) => x.title), expect[dow]);
  assert.ok(ts.every((x) => x.done === false));
  for (const s of ts.filter((x) => x.kind === 'study')) assert.equal(s.link, /英語/.test(s.title) ? C.LINKS.english : C.LINKS.programming);
  assert.ok(ts.filter((x) => x.link).every((x) => [C.LINKS.english, C.LINKS.programming].includes(x.link)));
});
t('休養日は火・水・土', () => assert.deepEqual([0, 1, 2, 3, 4, 5, 6].filter(C.isRestDay), [2, 3, 6]));
t('ensureDay は既存の記録を上書きしない', () => {
  const s = C.defaultState(); C.toggleTask(s, '2026-12-07', 'gym');
  C.ensureDay(s, '2026-12-07'); assert.equal(s.days['2026-12-07'].tasks.find((x) => x.id === 'gym').done, true);
});

console.log('点数計算');
const meal = (s, k, kcal, protein) => C.ensureDay(s, k).meals.push({ id: C.uid(), name: 'x', kcal, protein });
t('何もしなければ0点', () => assert.equal(C.scoreDay(C.defaultState(), '2026-12-07').total, 0));
t('月曜：7点満点のケース', () => {
  const s = C.defaultState(), k = '2026-12-07';
  s.weights[k] = 63.4; C.toggleTask(s, k, 'gym'); C.toggleTask(s, k, 'english');
  meal(s, '2026-12-05', 1950, 120); meal(s, '2026-12-06', 1950, 120); meal(s, k, 1900, 125);
  const sc = C.scoreDay(s, k);
  assert.deepEqual(Object.fromEntries(sc.items.map((i) => [i.key, i.pts])), { weigh: 1, body: 2, study: 1, protein: 1, kcal3: 2 });
  assert.equal(sc.total, 7);
});
t('授業だけ完了しても点は増えない', () => { const s = C.defaultState(); C.toggleTask(s, '2026-12-07', 'class'); assert.equal(C.scoreDay(s, '2026-12-07').total, 0); });
t('水曜：休養日タスクで2点・ジム項目は休養', () => {
  const s = C.defaultState(), k = '2026-12-09';
  assert.equal(C.scoreDay(s, k).items[1].title, '休養日を守った');
  C.toggleTask(s, k, 'rest'); assert.equal(C.scoreDay(s, k).total, 2);
});
t('土曜も休養日扱い', () => { const s = C.defaultState(); C.toggleTask(s, '2026-12-12', 'rest'); assert.equal(C.scoreDay(s, '2026-12-12').total, 2); });
t('日曜：プログラミングで勉強1点', () => { const s = C.defaultState(); C.toggleTask(s, '2026-12-13', 'prog'); assert.equal(C.scoreDay(s, '2026-12-13').total, 1); });
t('たんぱく質 119.9g は0点、120g で1点', () => {
  const s = C.defaultState(); meal(s, '2026-12-07', 500, 119.9); assert.equal(C.scoreDay(s, '2026-12-07').items[3].pts, 0);
  meal(s, '2026-12-07', 0, 0.1); assert.equal(C.scoreDay(s, '2026-12-07').items[3].pts, 1);
});
t('3日カロリー：境界 5,700 / 6,000 は範囲内、5,699 / 6,001 は範囲外', () => {
  for (const [tot, ok] of [[5700, 2], [6000, 2], [5699, 0], [6001, 0]]) {
    const s = C.defaultState(); meal(s, '2026-12-05', 2000, 0); meal(s, '2026-12-06', 2000, 0); meal(s, '2026-12-07', tot - 4000, 0);
    assert.equal(C.kcal3(s, '2026-12-07'), tot); assert.equal(C.scoreDay(s, '2026-12-07').items[4].pts, ok, String(tot));
  }
});
t('3日カロリーは月またぎ・年またぎでも前2日を見る', () => {
  const s = C.defaultState(); meal(s, '2026-12-30', 1900, 0); meal(s, '2026-12-31', 1900, 0); meal(s, '2027-01-01', 1900, 0);
  assert.equal(C.kcal3(s, '2027-01-01'), 5700);
});
t('週合計とランク境界', () => {
  const cases = [[0, 'bronze'], [20, 'bronze'], [21, 'silver'], [29, 'silver'], [30, 'gold'], [37, 'gold'], [38, 'diamond'], [44, 'diamond'], [45, 'master'], [49, 'master']];
  for (const [v, r] of cases) assert.equal(C.rankOf(v).key, r, String(v));
  assert.equal(C.rankOf(25).toNext, 5);
});
t('週は月曜始まり・7日の合計', () => {
  assert.equal(C.weekStart('2026-12-13'), '2026-12-07'); assert.equal(C.weekStart('2026-12-07'), '2026-12-07');
  const s = C.defaultState(); C.toggleTask(s, '2026-12-09', 'rest'); C.toggleTask(s, '2026-12-13', 'gym'); s.weights['2026-12-14'] = 60;
  assert.equal(C.weekScore(s, '2026-12-10').total, 4);
});

console.log('体重');
t('7日平均・次の目標', () => {
  const s = C.defaultState(); s.weights['2026-11-30'] = 70; s.weights['2026-12-05'] = 64; s.weights['2026-12-07'] = 62;
  assert.equal(C.avg7(s, '2026-12-07'), 63); // 11/30 は7日の窓（12/1〜12/7）の外なので除外
  assert.equal(C.nextGoal('2026-12-07').kg, 61); assert.equal(C.nextGoal('2027-01-11').kg, 58); assert.equal(C.nextGoal('2027-06-01').kg, 55);
});

console.log('締切');
t('切迫度', () => {
  const now = new Date(2026, 11, 7, 19, 0);
  assert.equal(C.dueInfo('2026-12-07T23:59', now).level, 'urgent');
  assert.equal(C.dueInfo('2026-12-08T23:59', now).level, 'soon');
  assert.equal(C.dueInfo('2026-12-16T23:59', now).level, 'normal');
  assert.equal(C.dueInfo('2026-12-06T23:59', now).level, 'over');
  assert.deepEqual(C.sortDeadlines(C.defaultState().deadlines, now).map((d) => d.id), ['d1', 'd2', 'd3', 'd4']);
});
t('初期データ4件', () => assert.deepEqual(C.defaultState().deadlines.map((d) => [d.subject, d.due]), [
  ['英語２', '2026-12-07T23:59'], ['大学入門ゼミｂ', '2026-12-08T23:59'], ['地球環境科学ｂ', '2026-12-16T23:59'], ['プログラミング入門', '2027-01-31T23:59']]));

console.log('JSON 書き出し／読み込み');
t('往復で完全一致', () => {
  const s = C.defaultState(); C.toggleTask(s, '2026-12-07', 'gym'); s.weights['2026-12-07'] = 63.4; meal(s, '2026-12-07', 500, 30);
  const r = C.parseImport(C.exportJSON(s)); assert.deepEqual(r.state, s);
});
t('壊れたJSONは直し方つきのエラー', () => { assert.match(C.parseImport('{oops').error, /JSON.*選んでください/); });
t('別形式のJSONは拒否', () => { assert.match(C.parseImport('{"foo":1}').error, /形式ではありません/); });
console.log(`\n${n} 件すべて合格`);
