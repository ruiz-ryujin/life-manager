// 純粋ロジック（DOMに触れない）。node でテストできる。

export const LINKS = {
  programming: 'https://ruiz-ryujin.github.io/python-code-study/',
  english: 'https://ruiz-ryujin.github.io/toeic-app/',
};

const T = {
  class13: { id: 'class', kind: 'class', title: '授業 1〜3限', sub: '' },
  english: { id: 'english', kind: 'study', title: '英語 20分', sub: 'TOEICアプリ', link: LINKS.english },
  rest: { id: 'rest', kind: 'rest', title: '休養日を守る', sub: 'ジムは休み' },
};

/** 曜日テンプレート（0=日 … 6=土）。仕様 SPEC.md「1. 今日のタスク」どおり */
export const TEMPLATES = {
  1: [T.class13, { id: 'gym', kind: 'gym', title: 'ジムA 上半身', sub: '' }, T.english],
  2: [
    { id: 'class', kind: 'class', title: '授業 1限', sub: '' },
    { id: 'class6', kind: 'class', title: '6限 オンデマンド', sub: '' },
    { id: 'work', kind: 'work', title: 'バイト 12:30〜18:15', sub: 'シフト日' },
    T.english, T.rest,
  ],
  3: [{ id: 'work', kind: 'work', title: 'バイト 9:15〜18:15', sub: '' }, T.english, T.rest],
  4: [T.class13, { id: 'gym', kind: 'gym', title: 'ジムB 下半身', sub: '' },
    { id: 'prog', kind: 'study', title: 'プログラミング 30分', sub: 'Python教材', link: LINKS.programming }],
  5: [T.class13, { id: 'gym', kind: 'gym', title: 'ジムC 上半身②', sub: '' },
    { id: 'prog', kind: 'study', title: 'プログラミング 45分', sub: 'Python教材', link: LINKS.programming }],
  6: [{ id: 'work', kind: 'work', title: 'バイト 9:15〜18:15', sub: '' }, T.english, T.rest],
  0: [{ id: 'gym', kind: 'gym', title: 'ジムD 下半身②', sub: '' },
    { id: 'prog', kind: 'study', title: 'プログラミング 60〜90分', sub: 'Python教材', link: LINKS.programming }],
};

/** テンプレにジムがない日＝休養日（DESIGN.md 判断 D1） */
export const isRestDay = (dow) => !TEMPLATES[dow].some((t) => t.kind === 'gym');

export const TARGET = { kcalMin: 1900, kcalMax: 2000, protein: 120, kcal3Min: 5700, kcal3Max: 6000 };

export const WEIGHT_GOALS = [
  { date: '2027-01-10', kg: 61, label: '1月10日' },
  { date: '2027-03-31', kg: 58, label: '3月末' },
  { date: '2027-04-30', kg: 55, label: '4月末〜5月' },
];

export const RANKS = [
  { key: 'bronze', name: 'ブロンズ', min: 0 },
  { key: 'silver', name: 'シルバー', min: 21 },
  { key: 'gold', name: 'ゴールド', min: 30 },
  { key: 'diamond', name: 'ダイヤ', min: 38 },
  { key: 'master', name: 'マスター', min: 45 },
];

export const DEFAULT_PRESETS = [
  { id: 'p-chicken', name: 'サラダチキン', kcal: 110, protein: 24 },
  { id: 'p-onigiri', name: 'おにぎり', kcal: 180, protein: 4 },
  { id: 'p-protein', name: 'プロテイン1杯', kcal: 110, protein: 20 },
  { id: 'p-egg', name: 'ゆで卵', kcal: 80, protein: 6 },
  { id: 'p-natto', name: '納豆', kcal: 90, protein: 8 },
  { id: 'p-yogurt', name: 'ギリシャヨーグルト', kcal: 90, protein: 10 },
  { id: 'p-rice', name: 'ごはん 150g', kcal: 230, protein: 4 },
  { id: 'p-mune', name: '鶏むね肉 100g', kcal: 110, protein: 23 },
];

export const DEFAULT_DEADLINES = [
  { id: 'd1', subject: '英語２', title: '第7回課題', due: '2026-12-07T23:59', done: false },
  { id: 'd2', subject: '大学入門ゼミｂ', title: '第9回授業課題', due: '2026-12-08T23:59', done: false },
  { id: 'd3', subject: '地球環境科学ｂ', title: '小テスト第2回目', due: '2026-12-16T23:59', done: false },
  { id: 'd4', subject: 'プログラミング入門', title: '第8回', due: '2027-01-31T23:59', done: false },
];

/* ---------- 日付 ---------- */
const pad = (n) => String(n).padStart(2, '0');
export const keyOf = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const dateOf = (key) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (key, n) => { const d = dateOf(key); d.setDate(d.getDate() + n); return keyOf(d); };
export const dowOf = (key) => dateOf(key).getDay();
export const diffDays = (a, b) => Math.round((dateOf(b) - dateOf(a)) / 86400000);
export const weekStart = (key) => addDays(key, -((dowOf(key) + 6) % 7)); // 月曜始まり
export const weekKeys = (key) => Array.from({ length: 7 }, (_, i) => addDays(weekStart(key), i));
export const WD = ['日', '月', '火', '水', '木', '金', '土'];

export const uid = (p = 'x') => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

/* ---------- 状態 ---------- */
export function defaultState() {
  return {
    v: 1,
    days: {},
    weights: {},
    deadlines: DEFAULT_DEADLINES.map((d) => ({ ...d })),
    presets: DEFAULT_PRESETS.map((p) => ({ ...p })),
  };
}

export function tasksFor(key) {
  return TEMPLATES[dowOf(key)].map((t) => ({ ...t, done: false }));
}

/** その日の記録を用意（なければテンプレから生成）。state を変更して day を返す */
export function ensureDay(state, key) {
  if (!state.days[key]) state.days[key] = { tasks: tasksFor(key), meals: [] };
  const day = state.days[key];
  day.tasks ||= tasksFor(key);
  day.meals ||= [];
  return day;
}

/** 読むだけ（保存しない）。未作成の日はテンプレの見込みを返す */
export const peekDay = (state, key) => state.days[key] || { tasks: tasksFor(key), meals: [] };

export function toggleTask(state, key, id) {
  const day = ensureDay(state, key);
  const t = day.tasks.find((x) => x.id === id);
  if (!t) return null;
  t.done = !t.done;
  return t;
}

/* ---------- 食事 ---------- */
export const sumMeals = (day) => (day?.meals || []).reduce(
  (a, m) => ({ kcal: a.kcal + (+m.kcal || 0), protein: a.protein + (+m.protein || 0) }), { kcal: 0, protein: 0 });

export const kcal3 = (state, key) =>
  [0, -1, -2].reduce((s, n) => s + sumMeals(state.days[addDays(key, n)]).kcal, 0);

/* ---------- 点数（7点制） ---------- */
export function scoreDay(state, key) {
  const day = peekDay(state, key);
  const dow = dowOf(key);
  const rest = isRestDay(dow);
  const done = (pred) => day.tasks.some((t) => pred(t) && t.done);
  const meals = sumMeals(day);
  const k3 = kcal3(state, key);
  const weighed = state.weights[key] != null;

  const items = [
    { key: 'weigh', max: 1, ok: weighed, title: '体重を量った', sub: weighed ? `${state.weights[key].toFixed(1)} kg` : '朝の体重を記録', c: 'weight', icon: 'scale' },
    rest
      ? { key: 'body', max: 2, ok: done((t) => t.kind === 'rest'), title: '休養日を守った', sub: '今日はジムを休む日', c: 'rest', icon: 'moon' }
      : { key: 'body', max: 2, ok: done((t) => t.kind === 'gym'), title: 'ジムに行った', sub: day.tasks.find((t) => t.kind === 'gym')?.title || 'ジム', c: 'gym', icon: 'dumbbell' },
    { key: 'study', max: 1, ok: done((t) => t.kind === 'study'), title: '勉強15分以上', sub: '勉強タスクを完了', c: 'study', icon: 'languages' },
    { key: 'protein', max: 1, ok: meals.protein >= TARGET.protein, title: 'たんぱく質 120g', sub: `いま ${Math.round(meals.protein)} g`, c: 'food', icon: 'beef' },
    { key: 'kcal3', max: 2, ok: k3 >= TARGET.kcal3Min && k3 <= TARGET.kcal3Max, title: '3日のカロリーが範囲内', sub: `3日合計 ${k3.toLocaleString()} kcal（5,700〜6,000）`, c: 'food', icon: 'flame' },
  ];
  for (const it of items) it.pts = it.ok ? it.max : 0;
  return { total: items.reduce((s, i) => s + i.pts, 0), max: 7, items, rest };
}

export function weekScore(state, key) {
  const days = weekKeys(key).map((k) => ({ key: k, score: scoreDay(state, k).total }));
  return { days, total: days.reduce((s, d) => s + d.score, 0) };
}

export function rankOf(total) {
  let r = RANKS[0];
  for (const x of RANKS) if (total >= x.min) r = x;
  const i = RANKS.indexOf(r);
  const next = RANKS[i + 1] || null;
  return { ...r, next, toNext: next ? next.min - total : 0 };
}

/* ---------- 体重 ---------- */
export function weightSeries(state) {
  return Object.entries(state.weights).map(([k, kg]) => ({ key: k, kg: +kg })).sort((a, b) => (a.key < b.key ? -1 : 1));
}
export function avg7(state, key) {
  const xs = weightSeries(state).filter((w) => w.key <= key && w.key > addDays(key, -7));
  return xs.length ? xs.reduce((s, w) => s + w.kg, 0) / xs.length : null;
}
export function latestWeight(state, key) {
  const xs = weightSeries(state).filter((w) => w.key <= key);
  return xs.length ? xs[xs.length - 1] : null;
}
export function nextGoal(key) {
  return WEIGHT_GOALS.find((g) => g.date >= key) || WEIGHT_GOALS[WEIGHT_GOALS.length - 1];
}
/** 目標の線（日付→kg）。今日と各目標を直線で結ぶ */
export function goalAt(key) {
  const g = WEIGHT_GOALS;
  if (key >= g[g.length - 1].date) return g[g.length - 1].kg;
  for (let i = 1; i < g.length; i++) {
    if (key <= g[i].date) {
      if (key <= g[i - 1].date) return null; // 第1目標より前は線を引かない
      const t = diffDays(g[i - 1].date, key) / diffDays(g[i - 1].date, g[i].date);
      return g[i - 1].kg + (g[i].kg - g[i - 1].kg) * t;
    }
  }
  return null;
}

/* ---------- 締切 ---------- */
export function dueInfo(due, now = new Date()) {
  const [d, t = '23:59'] = due.split('T');
  const [hh, mm] = t.split(':').map(Number);
  const at = dateOf(d); at.setHours(hh, mm, 0, 0);
  const ms = at - now;
  const h = ms / 3600000;
  let level = 'normal', label;
  if (ms < 0) { level = 'over'; label = '期限切れ'; }
  else if (h < 24) { level = 'urgent'; label = h < 1 ? `あと${Math.max(1, Math.round(ms / 60000))}分` : `あと${Math.floor(h)}時間`; }
  else {
    const days = Math.floor(h / 24);
    level = days <= 3 ? 'soon' : 'normal';
    label = `あと${days}日`;
  }
  return { at, ms, level, label };
}
export const sortDeadlines = (list, now = new Date()) =>
  [...list].sort((a, b) => (a.done - b.done) || (dueInfo(a.due, now).at - dueInfo(b.due, now).at));

/* ---------- 書き出し／読み込み ---------- */
export function exportJSON(state, now = new Date()) {
  return JSON.stringify({ app: 'michi-life-manager', version: 1, exportedAt: now.toISOString(), data: state }, null, 2);
}

/** 失敗時は { error: '何が起きたか＋直し方' } を返す */
export function parseImport(text) {
  let obj;
  try { obj = JSON.parse(text); } catch {
    return { error: 'ファイルをJSONとして読めませんでした。このアプリで書き出した .json ファイルを選んでください。' };
  }
  const data = obj && obj.app === 'michi-life-manager' ? obj.data : obj;
  if (!data || typeof data !== 'object' || typeof data.days !== 'object' || typeof data.weights !== 'object' || !Array.isArray(data.deadlines)) {
    return { error: 'このアプリのバックアップ形式ではありません。「記録」→「書き出す」で作ったファイルを選んでください。' };
  }
  const base = defaultState();
  const state = { ...base, ...data, v: 1 };
  if (!Array.isArray(state.presets) || !state.presets.length) state.presets = base.presets;
  return { state };
}
