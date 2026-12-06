// アプリ本体：状態の保存/復元、ルーティング、イベント、アニメーション
import {
  defaultState, keyOf, addDays, ensureDay, toggleTask, scoreDay, weekScore, rankOf, uid,
  exportJSON, parseImport, peekDay,
} from './core.js';
import {
  renderToday, renderMeals, renderWeight, renderDeadlines, renderStats,
  sheetMeal, sheetDeadline, sheetWeigh, esc,
} from './views.js';
import { michi, medal, icon } from './art.js';

const STORE = 'michi.v1';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- 時刻（?now= で固定できる：検証・スクショ用） ---------- */
const fixedNow = new URLSearchParams(location.search).get('now');
const now = () => (fixedNow ? new Date(fixedNow) : new Date());

/* ---------- 保存／復元 ---------- */
let loadError = null;
function load() {
  const raw = localStorage.getItem(STORE);
  if (!raw) return defaultState();
  const r = parseImport(raw);
  if (r.error) {
    localStorage.setItem(STORE + '.broken', raw);
    loadError = '保存データが壊れていたため、新しく始めました。元のデータは端末内に退避してあります。';
    return defaultState();
  }
  return r.state;
}
let state = load();
function save() {
  try { localStorage.setItem(STORE, JSON.stringify(state)); }
  catch { toast('保存できませんでした。ブラウザの空き容量を確認し、「記録」から書き出してください。', { error: true }); }
}

/* ---------- ルーティング ---------- */
const SCREENS = ['today', 'meals', 'weight', 'deadlines', 'stats'];
const TITLES = { today: '今日', meals: '食事', weight: '体重', deadlines: '締切', stats: '記録' };
let screen = 'today';
let sel = keyOf(now());
const main = $('#main');

function routeFromHash() {
  const h = location.hash.slice(1);
  return SCREENS.includes(h) ? h : 'today';
}

function html() {
  const n = now();
  switch (screen) {
    case 'meals': return renderMeals(state, sel, n);
    case 'weight': return renderWeight(state, sel, n);
    case 'deadlines': return renderDeadlines(state, n);
    case 'stats': return renderStats(state, sel, n);
    default: return renderToday(state, sel, n);
  }
}

const memo = new Map();
function render({ enter = false } = {}) {
  if (screen === 'today' && sel === keyOf(now()) && !state.days[sel]) { ensureDay(state, sel); save(); }
  if (enter) memo.clear();
  main.innerHTML = `<div class="screen${enter ? ' is-entering' : ''}" data-screen="${screen}">${html()}</div>`;
  document.title = `${TITLES[screen]}｜Michi 生活管理`;
  $$('.tab').forEach((t, i) => t.setAttribute('aria-current', t.dataset.to === screen ? 'page' : 'false'));
  $('.tabbar__pill').style.transform = `translateX(${SCREENS.indexOf(screen) * 100}%)`;
  tween(enter);
}

function go(to) {
  if (to === screen) { window.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' }); return; }
  screen = to;
  hideToast();
  clearCelebration();
  if (location.hash.slice(1) !== to) history.replaceState(null, '', '#' + to);
  window.scrollTo(0, 0);
  render({ enter: true });
}

/* ---------- アニメーション：前の値から新しい値へ ---------- */
function countUp(el, from, to, dec) {
  const f = (v) => (dec ? v.toFixed(dec) : Math.round(v).toLocaleString('ja-JP'));
  if (reduced() || from === to) { el.textContent = f(to); return; }
  const t0 = performance.now(), d = Math.min(900, 380 + Math.abs(to - from) * 2);
  const step = (t) => {
    const p = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - p, 3);
    el.textContent = f(from + (to - from) * e);
    if (p < 1) requestAnimationFrame(step);
  };
  el.textContent = f(from);
  requestAnimationFrame(step);
}

function tween(enter) {
  const root = main.firstElementChild;
  // 数字
  $$('[data-count]', root).forEach((el, i) => {
    const k = 'c:' + (el.dataset.k || i);
    const to = +el.dataset.count, dec = +(el.dataset.dec || 0);
    const from = memo.has(k) ? memo.get(k) : (enter ? (dec ? to - 1.5 : 0) : to);
    memo.set(k, to);
    countUp(el, Math.max(0, from), to, dec);
  });
  // バー（scaleX）・リング・目盛り
  const props = [['.bar > span', '--v', () => 0], ['.kring__val', '--off', (el) => parseFloat(el.getAttribute('stroke-dasharray'))], ['.range__mark', '--x', () => 0]];
  const pending = [];
  for (const [sel_, prop, zero] of props) {
    $$(sel_, root).forEach((el, i) => {
      const k = sel_ + i;
      const to = el.style.getPropertyValue(prop);
      const from = memo.has(k) ? memo.get(k) : zero(el);
      memo.set(k, to);
      if (String(from) === String(to)) return;
      el.style.setProperty(prop, from);
      pending.push(() => el.style.setProperty(prop, to));
    });
  }
  // ダイヤル：新しく取れた区間だけ描く
  const segs = $$('.seg--on', root);
  const prevScore = memo.has('dial') ? memo.get('dial') : 0;
  memo.set('dial', segs.length);
  segs.forEach((s, i) => {
    if (i < prevScore) { s.style.transitionDelay = '0ms'; return; }
    s.setAttribute('stroke-dashoffset', s.dataset.len);
    s.style.transitionDelay = `${(i - prevScore) * 70}ms`;
    pending.push(() => s.setAttribute('stroke-dashoffset', '0'));
  });
  // 週ストリップの小リング（画面に入った時だけ）
  if (enter) $$('.day__ring .val', root).forEach((c) => {
    const to = c.getAttribute('stroke-dashoffset');
    c.setAttribute('stroke-dashoffset', c.getAttribute('stroke-dasharray'));
    pending.push(() => c.setAttribute('stroke-dashoffset', to));
  });
  if (pending.length) { root.getBoundingClientRect(); requestAnimationFrame(() => requestAnimationFrame(() => pending.forEach((f) => f()))); }
}

/* ---------- 祝い ---------- */
const CAT = ['var(--c-class)', 'var(--c-gym)', 'var(--c-study)', 'var(--c-food)', 'var(--c-weight)', 'var(--volt)'];
function burst(host, color) {
  if (reduced() || !host) return;
  const b = document.createElement('span');
  b.className = 'burst';
  b.innerHTML = Array.from({ length: 10 }, (_, i) => `<i style="--a:${i * 36 + Math.random() * 14}deg;--d:${30 + Math.random() * 22}px;--c:${color}"></i>`).join('');
  host.appendChild(b);
  setTimeout(() => b.remove(), 700);
}
function confetti() {
  if (reduced()) return;
  const c = document.createElement('div');
  c.className = 'confetti';
  c.innerHTML = Array.from({ length: 60 }, () => `<i style="left:${Math.random() * 100}%;--c:${CAT[Math.random() * CAT.length | 0]};--dx:${(Math.random() - .5) * 160}px;--r:${(Math.random() - .5) * 900}deg;--t:${1400 + Math.random() * 1200}ms;animation-delay:${Math.random() * 300}ms;width:${6 + Math.random() * 6}px"></i>`).join('');
  document.body.appendChild(c);
  setTimeout(() => c.remove(), 3200);
}
function celebrate(title, sub) {
  confetti();
  const el = document.createElement('div');
  el.className = 'celebrate';
  el.setAttribute('role', 'status');
  el.innerHTML = `<div class="celebrate__card">${michi(3)}<b>${esc(title)}</b><span>${esc(sub)}</span></div>`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), reduced() ? 1800 : 2600);
  navigator.vibrate?.([12, 60, 18]);
}

/* ---------- トースト ---------- */
let toastTimer;
function toast(msg, { error = false, mood = 2, undo = null, art = null } = {}) {
  let t = $('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); document.body.appendChild(t); }
  t.classList.toggle('is-error', error);
  t.innerHTML = `${art || (error ? icon('triangle-alert') : michi(mood))}<span>${esc(msg)}</span>${undo ? '<button data-undo>取り消す</button>' : ''}`;
  if (undo) t.querySelector('[data-undo]').onclick = () => { undo(); hideToast(); };
  requestAnimationFrame(() => t.classList.add('is-on'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, error ? 6000 : undo ? 4500 : 2600);
}
function hideToast() { $('.toast')?.classList.remove('is-on'); }

/* ---------- シート ---------- */
let opener = null;
function clearCelebration() { $$('.celebrate, .confetti').forEach((x) => x.remove()); }
function openSheet(inner) {
  clearCelebration();
  closeSheet(true);
  opener = document.activeElement;
  const scrim = document.createElement('div'); scrim.className = 'scrim'; scrim.dataset.act = 'close-sheet';
  const sh = document.createElement('div');
  sh.className = 'sheet'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true');
  sh.innerHTML = `<div class="sheet__grab"></div><button class="icon-btn icon-btn--quiet sheet__close press" data-act="close-sheet" aria-label="閉じる">${icon('x')}</button>${inner}`;
  sh.setAttribute('aria-label', $('.sheet__title', sh)?.textContent || 'シート');
  document.body.append(scrim, sh);
  $('#app').setAttribute('inert', '');
  requestAnimationFrame(() => requestAnimationFrame(() => { scrim.classList.add('is-open'); sh.classList.add('is-open'); }));
  setTimeout(() => ($('input:not([type=checkbox]):not([value]), input[name=name]', sh) || $('.sheet__close', sh)).focus({ preventScroll: true }), reduced() ? 0 : 340);
}
function closeSheet(instant = false) {
  const sh = $('.sheet'), scrim = $('.scrim');
  if (!sh) return;
  $('#app').removeAttribute('inert');
  sh.classList.remove('is-open'); scrim.classList.remove('is-open');
  const rm = () => { sh.remove(); scrim.remove(); };
  instant ? rm() : setTimeout(rm, 340);
  opener?.focus?.({ preventScroll: true });
}

/* ---------- 操作 ---------- */
function onToggle(id) {
  const todayKey = keyOf(now());
  if (sel > todayKey) { toast('まだ先の日です。当日になったらチェックできます。', { mood: 1 }); return; }
  const before = scoreDay(state, sel);
  const wBefore = rankOf(weekScore(state, sel).total);
  const t = toggleTask(state, sel, id);
  save();
  const after = scoreDay(state, sel);
  const wAfter = rankOf(weekScore(state, sel).total);
  render();
  // 行の状態変化を「前→後」で再生する
  const row = $(`.task[data-id="${CSS.escape(id)}"]`);
  if (row && !reduced()) {
    row.classList.toggle('is-done', !t.done); row.getBoundingClientRect(); row.classList.toggle('is-done', t.done);
  }
  if (t.done && row) {
    row.classList.add('pop'); burst(row, row.style.getPropertyValue('--c'));
    navigator.vibrate?.(10);
  }
  // 新しく取れた点のピップを弾ませる
  after.items.forEach((it, i) => { if (it.ok && !before.items[i].ok) $(`.rule[data-rule="${it.key}"]`)?.classList.add('just'); });
  if (after.total === 7 && before.total < 7) celebrate('パーフェクト！', '今日の7点、全部取れました');
  else if (wAfter.min > wBefore.min) toast(`${wAfter.name}に昇格！ 今週 ${weekScore(state, sel).total}点`, { art: medal(wAfter.key, 'michi') });
  else if (t.done && peekDay(state, sel).tasks.every((x) => x.done)) toast('今日のタスク、全部完了！', { mood: 3 });
}

function addMeal(m, { fromPreset } = {}) {
  const day = ensureDay(state, sel);
  const before = scoreDay(state, sel).total;
  const meal = { id: uid('m'), name: m.name, kcal: Math.round(+m.kcal), protein: Math.round((+m.protein || 0) * 10) / 10, t: Date.now() };
  day.meals.push(meal);
  save(); render();
  $(`.meal[data-id="${meal.id}"]`)?.classList.add('is-new');
  if (fromPreset) { const b = $(`.preset[data-id="${CSS.escape(fromPreset)}"]`); b?.classList.remove('flash'); b?.getBoundingClientRect(); b?.classList.add('flash'); }
  const after = scoreDay(state, sel).total;
  if (after === 7 && before < 7) celebrate('パーフェクト！', '今日の7点、全部取れました');
  else toast(`${meal.name}を追加（${meal.kcal} kcal）`, {
    mood: 2,
    undo: () => { day.meals = day.meals.filter((x) => x.id !== meal.id); save(); render(); },
  });
}

function setWeight(kg) {
  const before = scoreDay(state, sel).total;
  const had = state.weights[sel] != null;
  state.weights[sel] = Math.round(kg * 10) / 10;
  save();
  closeSheet();
  render();
  const after = scoreDay(state, sel).total;
  if (after === 7 && before < 7) celebrate('パーフェクト！', '今日の7点、全部取れました');
  else toast(had ? `${kg.toFixed(1)} kg に更新しました` : `${kg.toFixed(1)} kg を記録。+1点`, { mood: 2 });
  if (screen === 'today') $('.rule[data-rule="weigh"]')?.classList.add('just');
}

function download(name, text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function formError(form, msg, field) {
  $('.form-err', form.closest('.sheet') || form.parentElement).textContent = msg;
  $$('[aria-invalid]', form).forEach((x) => x.removeAttribute('aria-invalid'));
  if (field) { field.setAttribute('aria-invalid', 'true'); field.focus(); }
}

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el || el.tagName === 'INPUT') return;
  const act = el.dataset.act;
  switch (act) {
    case 'go': go(el.dataset.to); break;
    case 'tab': e.preventDefault(); go(el.dataset.to); break;
    case 'pick-day': sel = el.dataset.key; render(); break;
    case 'open-day': sel = el.dataset.key; go('today'); break;
    case 'shift-day': { const k = addDays(sel, +el.dataset.n); if (k <= keyOf(now())) { sel = k; render(); } break; }
    case 'shift-week': { const k = addDays(sel, +el.dataset.n); sel = k > keyOf(now()) ? keyOf(now()) : k; render(); break; }
    case 'toggle': onToggle(el.dataset.id); break;
    case 'weigh': openSheet(sheetWeigh(state, sel)); break;
    case 'wstep': {
      const inp = $('input[name=kg]', el.closest('form'));
      inp.value = (Math.round(((+inp.value || 0) + +el.dataset.n) * 10) / 10).toFixed(1);
      break;
    }
    case 'add-preset': { const p = state.presets.find((x) => x.id === el.dataset.id); if (p) addMeal(p, { fromPreset: p.id }); break; }
    case 'meal-sheet': openSheet(sheetMeal()); break;
    case 'del-meal': {
      const day = ensureDay(state, sel);
      const i = day.meals.findIndex((x) => x.id === el.dataset.id);
      if (i < 0) break;
      const [m] = day.meals.splice(i, 1);
      save(); render();
      toast(`${m.name}を削除しました`, { mood: 1, undo: () => { day.meals.splice(i, 0, m); save(); render(); } });
      break;
    }
    case 'del-weight': {
      const k = el.dataset.key, v = state.weights[k];
      delete state.weights[k]; save(); render();
      toast('体重の記録を削除しました', { mood: 1, undo: () => { state.weights[k] = v; save(); render(); } });
      break;
    }
    case 'dl-new': openSheet(sheetDeadline(null)); break;
    case 'dl-edit': openSheet(sheetDeadline(state.deadlines.find((d) => d.id === el.dataset.id))); break;
    case 'dl-done': {
      const d = state.deadlines.find((x) => x.id === el.dataset.id);
      if (!d) break;
      d.done = !d.done; save();
      el.setAttribute('aria-pressed', d.done); el.classList.add('pop');
      const row = el.closest('.dl');
      if (d.done) { burst(el, 'var(--volt)'); navigator.vibrate?.(10); }
      if (reduced()) { render(); break; }
      setTimeout(() => { row.classList.add('leaving'); setTimeout(() => render(), 340); }, 260);
      if (d.done) toast(`「${d.title}」を完了にしました`, { mood: 3, undo: () => { d.done = false; save(); render(); } });
      break;
    }
    case 'dl-del': {
      const i = state.deadlines.findIndex((x) => x.id === el.dataset.id);
      const [d] = state.deadlines.splice(i, 1);
      save(); closeSheet(); render();
      toast(`「${d.title}」を削除しました`, { mood: 1, undo: () => { state.deadlines.splice(i, 0, d); save(); render(); } });
      break;
    }
    case 'close-sheet': closeSheet(); break;
    case 'export': {
      state.lastExport = now().toISOString(); save();
      download(`michi-backup-${keyOf(now())}.json`, exportJSON(state, now()));
      render(); toast('バックアップを書き出しました', { mood: 2 });
      break;
    }
  }
});

document.addEventListener('submit', (e) => {
  const f = e.target; e.preventDefault();
  const v = Object.fromEntries(new FormData(f));
  if (f.dataset.form === 'weight') {
    const kg = parseFloat(String(v.kg).replace(',', '.'));
    if (!(kg >= 30 && kg <= 150)) return formError(f, '体重は30〜150の数字で入力してください（例：63.4）。', $('input[name=kg]', f));
    setWeight(kg);
  } else if (f.dataset.form === 'meal') {
    if (!v.name.trim()) return formError(f, '食べたものの名前を入れてください。', $('[name=name]', f));
    const kcal = +v.kcal;
    if (v.kcal === '' || !(kcal >= 0 && kcal <= 5000)) return formError(f, 'カロリーは0〜5000の数字で入れてください。', $('[name=kcal]', f));
    const m = { name: v.name.trim(), kcal, protein: +v.protein || 0 };
    if (v.save) state.presets.push({ id: uid('p'), ...m });
    closeSheet(); addMeal(m);
  } else if (f.dataset.form === 'deadline') {
    for (const [k, label] of [['subject', '科目'], ['title', '課題名'], ['date', '期限の日付'], ['time', '時刻']]) {
      if (!String(v[k] || '').trim()) return formError(f, `${label}を入れてください。`, $(`[name=${k}]`, f));
    }
    const due = `${v.date}T${v.time}`;
    if (f.dataset.id) Object.assign(state.deadlines.find((d) => d.id === f.dataset.id), { subject: v.subject.trim(), title: v.title.trim(), due });
    else state.deadlines.push({ id: uid('d'), subject: v.subject.trim(), title: v.title.trim(), due, done: false });
    save(); closeSheet(); render();
    toast(f.dataset.id ? '締切を保存しました' : '締切を追加しました', { mood: 2 });
  }
});

document.addEventListener('change', (e) => {
  if (e.target.dataset.act !== 'import') return;
  const file = e.target.files[0];
  if (!file) return;
  const rd = new FileReader();
  rd.onload = () => {
    const r = parseImport(String(rd.result));
    e.target.value = '';
    if (r.error) return toast(r.error, { error: true });
    if (!confirm('いまの記録を、このファイルの内容で置き換えます。よろしいですか？')) return;
    state = r.state; save(); sel = keyOf(now()); render();
    toast('バックアップを読み込みました', { mood: 3 });
  };
  rd.onerror = () => toast('ファイルを読めませんでした。もう一度選び直してください。', { error: true });
  rd.readAsText(file);
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeSheet();
  if (e.key === 'Enter' && e.target.matches('label.btn')) e.target.querySelector('input')?.click();
});
window.addEventListener('hashchange', () => go(routeFromHash()));
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  const t = keyOf(now());
  if (sel < t && !state.days[t]) { sel = t; render(); }
});

/* ---------- 起動 ---------- */
screen = routeFromHash();
render({ enter: true });
if (loadError) toast(loadError, { error: true });
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('./sw.js');

// 検証用フック
window.__michi = { get state() { return state; }, save, reload: () => { state = load(); render(); }, now };
