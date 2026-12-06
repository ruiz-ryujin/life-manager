// 画面の描画（状態 → HTML文字列）。イベントは app.js が委譲で受ける。
import { icon, michi, moodFor, medal, dial, miniRing, art } from './art.js';
import {
  TARGET, WD, keyOf, dateOf, weekKeys, peekDay, sumMeals, scoreDay, weekScore, rankOf,
  sortDeadlines, dueInfo, kcal3, isRestDay, dowOf,
} from './core.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export { esc };
const fmt = (n) => Math.round(n).toLocaleString('ja-JP');
const clamp01 = (x) => Math.max(0, Math.min(1, x));

export const KIND = {
  class: { c: 'var(--c-class)', icon: 'graduation-cap', name: '授業' },
  gym: { c: 'var(--c-gym)', icon: 'dumbbell', name: 'ジム' },
  study: { c: 'var(--c-study)', icon: 'code-xml', name: '勉強' },
  work: { c: 'var(--c-work)', icon: 'briefcase', name: 'バイト' },
  rest: { c: 'var(--c-rest)', icon: 'moon', name: '休養' },
};
const C = { weight: 'var(--c-weight)', rest: 'var(--c-rest)', gym: 'var(--c-gym)', study: 'var(--c-study)', food: 'var(--c-food)' };

const longDate = (key) => { const d = dateOf(key); return `${d.getMonth() + 1}月${d.getDate()}日 ${WD[d.getDay()]}曜日`; };
export { longDate };

function messageFor(sc, tasksLeft, isToday) {
  if (!isToday) return sc.total >= 6 ? 'この日はよくがんばった日。' : 'この日の記録です。チェックの付け直しもできます。';
  if (sc.total === 7) return 'パーフェクト！ 今日の7点、全部取れたね。';
  const miss = sc.items.filter((i) => !i.ok);
  if (sc.total === 0 && tasksLeft > 0) return 'おはよう。まずは朝の体重から始めよう。';
  if (miss.length === 1) return `あと1つ、「${miss[0].title}」で7点！`;
  if (tasksLeft === 0) return 'タスクは全部完了。食事の記録で点数を伸ばそう。';
  return `あと${7 - sc.total}点。次は「${miss[0].title}」。`;
}

export function weekStrip(state, selKey, todayKey) {
  return `<nav class="week" aria-label="今週">${weekKeys(selKey).map((k) => {
    const d = dateOf(k);
    const sc = k <= todayKey ? scoreDay(state, k).total : 0;
    const cls = ['day', 'press', k === todayKey ? 'is-today' : '', k > todayKey ? 'is-future' : ''].join(' ');
    return `<button class="${cls}" data-act="pick-day" data-key="${k}" aria-pressed="${k === selKey}" aria-label="${d.getMonth() + 1}月${d.getDate()}日 ${WD[d.getDay()]}曜日 ${sc}点">
      <span class="day__w">${WD[d.getDay()]}</span><span class="day__d num">${d.getDate()}</span>${miniRing(sc)}</button>`;
  }).join('')}</nav>`;
}

export function rankChip(state, key) {
  const w = weekScore(state, key);
  const r = rankOf(w.total);
  return `<button class="rank-chip press" data-act="go" data-to="stats" aria-label="今週 ${w.total}点 ${r.name}">
    ${medal(r.key)}<span><small>今週</small><b><span class="num" data-count="${w.total}">${w.total}</span>点 ${r.name}</b></span></button>`;
}

export function taskRow(t) {
  const k = KIND[t.kind];
  return `<li class="task${t.done ? ' is-done' : ''}" data-id="${esc(t.id)}" style="--c:${k.c}">
    <button class="task__hit press" data-act="toggle" data-id="${esc(t.id)}" aria-pressed="${t.done}">
      <span class="tile">${icon(t.kind === 'study' && /英語/.test(t.title) ? 'languages' : k.icon)}<svg class="tick" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>
      <span class="task__text"><span class="task__title">${esc(t.title)}</span><span class="task__sub">${esc(k.name)}${t.sub ? '・' + esc(t.sub) : ''}</span></span>
    </button>
    ${t.link ? `<a class="link-chip press" href="${esc(t.link)}" target="_blank" rel="noopener" aria-label="${esc(t.title)}のページを開く">開く${icon('external-link')}</a>` : ''}
  </li>`;
}

export function renderToday(state, selKey, now = new Date()) {
  const todayKey = keyOf(now);
  const isToday = selKey === todayKey;
  const day = peekDay(state, selKey);
  const sc = scoreDay(state, selKey);
  const meals = sumMeals(day);
  const doneN = day.tasks.filter((t) => t.done).length;
  const left = TARGET.kcalMax - meals.kcal;
  const over = left < 0;
  const next = sortDeadlines(state.deadlines.filter((d) => !d.done), now)[0];
  const sub = isToday
    ? (isRestDay(dowOf(selKey)) ? '休養日' : 'トレーニング日')
    : (selKey < todayKey ? '過去の記録' : '予定（まだ先の日）');

  return `
  <header class="top">
    <div><h1 class="top__date">${isToday ? '今日' : longDate(selKey)}</h1>
      <p class="top__sub">${isToday ? longDate(selKey) + '・' : ''}${sub}</p></div>
    ${rankChip(state, selKey)}
  </header>
  ${weekStrip(state, selKey, todayKey)}
  <div class="layout-2"><div class="col-main">
  <section class="hero" aria-label="今日のまとめ">
    <div class="hero__grid">
      <div class="dial" role="img" aria-label="今日の点数 ${sc.total}点（7点満点）">
        ${dial(sc.total)}
        <div class="dial__center"><span class="dial__num num" data-count="${sc.total}">${sc.total}</span><span class="dial__unit">/ 7点</span></div>
      </div>
      <div class="metrics">
        <div class="metric" style="--c:var(--volt)">
          <div class="metric__row"><span class="metric__label"><i></i>タスク</span><span class="metric__val num"><span data-count="${doneN}">${doneN}</span><small>/ ${day.tasks.length}</small></span></div>
          <div class="bar"><span style="--v:${clamp01(doneN / day.tasks.length)}"></span></div>
        </div>
        <div class="metric" style="--c:var(--c-food)">
          <div class="metric__row"><span class="metric__label"><i></i>${over ? '超過' : '残り'}</span><span class="metric__val num${over ? ' is-over' : ''}"><span data-count="${Math.abs(left)}">${fmt(Math.abs(left))}</span><small>kcal</small></span></div>
          <div class="bar"><span style="--v:${clamp01(meals.kcal / TARGET.kcalMax)}"></span></div>
        </div>
        <div class="metric" style="--c:var(--c-gym)">
          <div class="metric__row"><span class="metric__label"><i></i>たんぱく質</span><span class="metric__val num"><span data-count="${Math.round(meals.protein)}">${Math.round(meals.protein)}</span><small>/ 120g</small></span></div>
          <div class="bar"><span style="--v:${clamp01(meals.protein / TARGET.protein)}"></span></div>
        </div>
      </div>
    </div>
    <div class="say">${michi(moodFor(sc.total))}<p>${esc(messageFor(sc, day.tasks.length - doneN, isToday))}</p></div>
  </section>

  <section class="section" aria-labelledby="h-tasks">
    <div class="section__head"><h2 class="h2" id="h-tasks">やること</h2><span class="section__meta num">${doneN} / ${day.tasks.length} 完了</span></div>
    <ul class="tasks">${day.tasks.map(taskRow).join('')}</ul>
  </section>
  </div><div class="col-side">
  <section class="section" aria-labelledby="h-score">
    <div class="section__head"><h2 class="h2" id="h-score">点数の内訳</h2><span class="section__meta num">${sc.total} / 7点</span></div>
    <ul class="rules">${sc.items.map((it) => `
      <li class="rule${it.ok ? ' is-ok' : ''}" data-rule="${it.key}" style="--c:${C[it.c]}">
        <span class="rule__icon">${icon(it.icon)}</span>
        <span class="rule__text"><span class="rule__title">${esc(it.title)}</span><span class="rule__sub">${esc(it.sub)}</span></span>
        ${it.key === 'weigh' && !it.ok && selKey <= todayKey ? `<button class="btn-mini press" data-act="weigh">記録する</button>` : ''}
        <span class="pips" role="img" aria-label="${it.pts}/${it.max}点">${Array.from({ length: it.max }, (_, i) => `<i class="pip${i < it.pts ? ' on' : ''}"></i>`).join('')}</span>
      </li>`).join('')}</ul>
  </section>

  ${next ? (() => { const di = dueInfo(next.due, now); const d = dateOf(next.due.slice(0, 10)); return `
  <section class="section" aria-labelledby="h-next">
    <div class="section__head"><h2 class="h2" id="h-next">次の締切</h2><button class="link-quiet press" data-act="go" data-to="deadlines">すべて見る</button></div>
    <div class="dl">
      <div class="dl__date"><b class="num">${d.getDate()}</b><span>${d.getMonth() + 1}月 ${WD[d.getDay()]}</span></div>
      <div class="dl__text"><span class="dl__subj">${esc(next.subject)}</span><span class="dl__title">${esc(next.title)}</span></div>
      <span class="due is-${di.level}">${di.level === 'urgent' || di.level === 'over' ? icon('triangle-alert') : icon('clock')}${di.label}</span>
    </div>
  </section>`; })() : ''}
  </div></div>`;
}

/* ======================= 共通：日付ナビ付き見出し ======================= */
import { addDays, weightSeries, avg7, latestWeight, nextGoal, goalAt, WEIGHT_GOALS, diffDays, RANKS, weekStart } from './core.js';
import { RANK_COLORS } from './art.js';

function dayNav(title, selKey, todayKey) {
  const label = selKey === todayKey ? `今日・${longDate(selKey)}` : longDate(selKey);
  return `<header class="top top--nav">
    <div><h1 class="top__date">${title}</h1><p class="top__sub">${label}</p></div>
    <div class="stepper" role="group" aria-label="日付を移動">
      <button class="icon-btn press" data-act="shift-day" data-n="-1" aria-label="前の日">${icon('chevron-left')}</button>
      <button class="icon-btn press" data-act="shift-day" data-n="1" aria-label="次の日"${selKey >= todayKey ? ' disabled' : ''}>${icon('chevron-right')}</button>
    </div></header>`;
}

/* ======================= 食事 ======================= */
export function renderMeals(state, selKey, now = new Date()) {
  const todayKey = keyOf(now);
  const day = peekDay(state, selKey);
  const m = sumMeals(day);
  const k3 = kcal3(state, selKey);
  const r = 70, c = 2 * Math.PI * r;
  const ratio = Math.min(m.kcal / TARGET.kcalMax, 1);
  const over = m.kcal > TARGET.kcalMax;
  const left = TARGET.kcalMax - m.kcal;
  // 3日バー：4,800〜6,600 の範囲を描く
  const lo = 4800, hi = 6600, pos = (v) => clamp01((v - lo) / (hi - lo)) * 100;
  const in3 = k3 >= TARGET.kcal3Min && k3 <= TARGET.kcal3Max;
  const d1 = sumMeals(state.days[addDays(selKey, -2)]).kcal, d2 = sumMeals(state.days[addDays(selKey, -1)]).kcal;

  return `${dayNav('食事', selKey, todayKey)}
  <section class="hero hero--food" aria-label="カロリーとたんぱく質">
    <div class="food-hero">
      <div class="kring" role="img" aria-label="摂取 ${fmt(m.kcal)} kcal、目標 1,900〜2,000 kcal">
        <svg viewBox="0 0 160 160" aria-hidden="true">
          <circle cx="80" cy="80" r="${r}" class="kring__trk"/>
          <circle cx="80" cy="80" r="${r}" class="kring__val${over ? ' is-over' : ''}" data-k="kring" stroke-dasharray="${c}" style="--off:${c * (1 - ratio)}" transform="rotate(-90 80 80)"/>
        </svg>
        <div class="kring__center"><span class="kring__label">${over ? '超過' : '残り'}</span><b class="num${over ? ' is-over' : ''}" data-count="${Math.abs(left)}" data-k="kleft">${fmt(Math.abs(left))}</b><span class="kring__unit">kcal</span></div>
      </div>
      <dl class="facts">
        <div><dt>食べた</dt><dd class="num"><span data-count="${m.kcal}" data-k="keat">${fmt(m.kcal)}</span><small>kcal</small></dd></div>
        <div><dt>目標</dt><dd class="num">1,900〜2,000<small>kcal</small></dd></div>
        <div style="--c:var(--c-gym)"><dt>たんぱく質</dt><dd class="num"><span data-count="${Math.round(m.protein)}" data-k="prot">${Math.round(m.protein)}</span><small>/ 120 g</small><div class="bar"><span data-k="pbar" style="--v:${clamp01(m.protein / TARGET.protein)}"></span></div></dd></div>
      </dl>
    </div>
    <div class="range">
      <div class="range__head"><span>直近3日の合計</span><b class="num ${in3 ? 'ok' : ''}">${fmt(k3)} kcal</b></div>
      <div class="range__track"><span class="range__band" style="left:${pos(5700)}%;width:${pos(6000) - pos(5700)}%"></span><span class="range__mark${in3 ? ' ok' : ''}" data-k="rmark" style="--x:${pos(k3)}"></span></div>
      <div class="range__scale num"><span style="left:${pos(5700)}%">5,700</span><span style="left:${pos(6000)}%">6,000</span></div>
      <p class="range__note">${in3 ? '範囲内。2点ゲット' : k3 < TARGET.kcal3Min ? `範囲まであと ${fmt(TARGET.kcal3Min - k3)} kcal` : `範囲を ${fmt(k3 - TARGET.kcal3Max)} kcal 超えています`}<span class="muted">（前々日 ${fmt(d1)}・前日 ${fmt(d2)}・この日 ${fmt(m.kcal)}）</span></p>
    </div>
  </section>

  <section class="section" aria-labelledby="h-presets">
    <div class="section__head"><h2 class="h2" id="h-presets">よく食べるもの</h2><span class="section__meta">タップで追加・数値は目安</span></div>
    <div class="presets">${state.presets.map((p) => `
      <button class="preset press" data-act="add-preset" data-id="${esc(p.id)}">
        <span class="preset__name">${esc(p.name)}</span>
        <span class="preset__meta num">${fmt(p.kcal)} kcal・P ${p.protein}g</span>
      </button>`).join('')}
      <button class="preset preset--add press" data-act="meal-sheet">${icon('plus')}<span class="preset__name">手入力で追加</span></button>
    </div>
  </section>

  <section class="section" aria-labelledby="h-meals">
    <div class="section__head"><h2 class="h2" id="h-meals">${selKey === todayKey ? '今日' : 'この日'}の記録</h2><span class="section__meta num">${day.meals.length}件</span></div>
    ${day.meals.length ? `<ul class="meals">${day.meals.map((x) => `
      <li class="meal" data-id="${esc(x.id)}">
        <span class="meal__dot"></span>
        <span class="meal__text"><span class="meal__name">${esc(x.name)}</span><span class="meal__meta num">${fmt(x.kcal)} kcal・たんぱく質 ${+x.protein || 0} g</span></span>
        <button class="icon-btn icon-btn--quiet press" data-act="del-meal" data-id="${esc(x.id)}" aria-label="${esc(x.name)}を削除">${icon('trash-2')}</button>
      </li>`).join('')}</ul>`
    : `<div class="empty" style="color:var(--ink)">${art.bowl}<b>まだ何も記録していません</b><p>上のボタンをタップすると、すぐに追加できます。</p></div>`}
  </section>`;
}

/* ======================= 体重 ======================= */
function weightChart(state, todayKey) {
  const all = weightSeries(state);
  if (all.length < 1) return '';
  const start = all.length ? (all[0].key < addDays(todayKey, -41) ? addDays(todayKey, -41) : all[0].key) : addDays(todayKey, -13);
  const from = diffDays(start, todayKey) < 13 ? addDays(todayKey, -13) : start;
  const to = todayKey;
  const pts = all.filter((w) => w.key >= from && w.key <= to);
  const span = Math.max(1, diffDays(from, to));
  const gk = nextGoal(to).kg;
  const kgs = pts.map((p) => p.kg).concat([gk]);
  let min = Math.min(...kgs) - .6, max = Math.max(...kgs) + .6;
  if (max - min < 3) { const mid = (max + min) / 2; min = mid - 1.5; max = mid + 1.5; }
  const W = 340, H = 180, L = 8, R = 36, Tp = 12, B = 24;
  const x = (k) => L + (diffDays(from, k) / span) * (W - L - R);
  const y = (kg) => Tp + (1 - (kg - min) / (max - min)) * (H - Tp - B);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.key).toFixed(1)} ${y(p.kg).toFixed(1)}`).join(' ');
  // 7日平均の線
  const avg = pts.map((p) => ({ key: p.key, kg: avg7(state, p.key) }));
  const aline = avg.map((p, i) => `${i ? 'L' : 'M'}${x(p.key).toFixed(1)} ${y(p.kg).toFixed(1)}`).join(' ');
  const area = pts.length > 1 ? `${line} L${x(pts[pts.length - 1].key).toFixed(1)} ${H - B} L${x(pts[0].key).toFixed(1)} ${H - B} Z` : '';
  const ticks = [];
  const step = (max - min) > 6 ? 2 : 1;
  for (let v = Math.ceil(min); v <= max; v += step) if (Math.abs(v - gk) >= .5) ticks.push(v);
  const g = gk;
  const days = [from, addDays(from, Math.round(span / 2)), to];
  return `<figure class="chart" aria-label="体重の推移">
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="体重の推移グラフ。最新 ${pts.length ? pts[pts.length - 1].kg.toFixed(1) : '-'}kg">
      <defs><linearGradient id="wfill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--c-weight)" stop-opacity=".22"/><stop offset="1" stop-color="var(--c-weight)" stop-opacity="0"/></linearGradient></defs>
      ${ticks.map((v) => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="chart__grid"/><text x="${W - R + 6}" y="${y(v) + 4}" class="chart__ytick">${v}</text>`).join('')}
      ${g != null ? `<line x1="${L}" x2="${W - R}" y1="${y(g)}" y2="${y(g)}" class="chart__goal"/><text x="${W - R + 6}" y="${y(g) + 4}" class="chart__goaltxt">${g}</text>` : ''}
      ${area ? `<path d="${area}" fill="url(#wfill)" class="chart__area"/>` : ''}
      ${pts.length > 1 ? `<path d="${aline}" class="chart__avg"/>` : ''}
      ${pts.length > 1 ? `<path d="${line}" class="chart__line" pathLength="1"/>` : ''}
      ${pts.map((p, i) => `<circle cx="${x(p.key)}" cy="${y(p.kg)}" r="${i === pts.length - 1 ? 5 : 3}" class="chart__pt${i === pts.length - 1 ? ' is-last' : ''}" style="animation-delay:${200 + i * 20}ms"/>`).join('')}
      ${days.map((k, i) => { const d = dateOf(k); return `<text x="${x(k)}" y="${H - 6}" class="chart__xtick" text-anchor="${['start', 'middle', 'end'][i]}">${d.getMonth() + 1}/${d.getDate()}</text>`; }).join('')}
    </svg>
    <figcaption class="legend"><span><i class="lg-line"></i>体重</span><span><i class="lg-avg"></i>7日平均</span><span><i class="lg-goal"></i>次の目標 ${gk}kg</span></figcaption>
  </figure>`;
}

export function renderWeight(state, selKey, now = new Date()) {
  const todayKey = keyOf(now);
  const latest = latestWeight(state, todayKey);
  const a7 = avg7(state, todayKey);
  const goal = nextGoal(todayKey);
  const ref = a7 ?? latest?.kg;
  const daysLeft = Math.max(0, diffDays(todayKey, goal.date));
  const diff = ref != null ? ref - goal.kg : null;
  const pace = diff != null && daysLeft > 0 ? Math.max(0, diff) / (daysLeft / 7) : null;
  const todayW = state.weights[selKey];
  const series = weightSeries(state).filter((w) => w.key <= todayKey);
  const prev = series.length > 1 ? series[series.length - 2] : null;
  const delta = latest && prev ? latest.kg - prev.kg : null;
  return `${dayNav('体重', selKey, todayKey)}
  <div class="layout-2"><div class="col-main">
  ${latest ? `<section class="hero" aria-label="体重のまとめ">
    <div class="wt-hero">
      <div><span class="wt-hero__label">最新（${dateOf(latest.key).getMonth() + 1}/${dateOf(latest.key).getDate()}）</span>
        <b class="wt-hero__num num"><span data-count="${latest.kg}" data-dec="1" data-k="wlatest">${latest.kg.toFixed(1)}</span><small>kg</small></b>
        ${delta != null ? `<span class="delta ${delta <= 0 ? 'down' : 'up'} num">${delta <= 0 ? '−' : '+'}${Math.abs(delta).toFixed(1)} kg 前回比</span>` : ''}</div>
      <div class="wt-hero__avg"><span class="wt-hero__label">7日平均</span><b class="num">${a7 != null ? a7.toFixed(1) : '—'}<small>kg</small></b></div>
    </div>
    <div class="goalbox" style="--c:var(--c-weight)">
      ${icon('target')}
      <div><b>${goal.kg}kg（${goal.label}）まで あと <span class="num">${diff != null ? Math.max(0, diff).toFixed(1) : '—'}</span> kg</b>
      <span>${diff != null && diff <= 0 ? '目標ラインを達成中。この調子。' : `残り${daysLeft}日・週 ${pace != null ? pace.toFixed(2) : '—'} kg ペースで届きます`}</span></div>
    </div>
    ${weightChart(state, todayKey)}
  </section>` : `<div class="hero empty" style="color:var(--ink)">${art.scale}<b>最初の体重を記録しよう</b><p>朝起きてトイレの後に量ると、毎日の差がきれいに出ます。</p></div>`}
  </div><div class="col-side">
  <section class="section" aria-labelledby="h-wi">
    <div class="section__head"><h2 class="h2" id="h-wi">${selKey === todayKey ? '今朝' : longDate(selKey)}の体重</h2>${todayW != null ? `<span class="section__meta">記録済み・上書きできます</span>` : ''}</div>
    <form class="wform" data-form="weight" novalidate>
      <button type="button" class="icon-btn press" data-act="wstep" data-n="-0.1" aria-label="0.1kg減らす">${icon('minus')}</button>
      <label class="wform__field"><span class="sr-only">体重（kg）</span><input class="num" name="kg" inputmode="decimal" type="number" step="0.1" min="30" max="150" value="${(todayW ?? latest?.kg ?? 63).toFixed(1)}" aria-describedby="w-err"><span>kg</span></label>
      <button type="button" class="icon-btn press" data-act="wstep" data-n="0.1" aria-label="0.1kg増やす">${icon('plus')}</button>
      <button class="btn press" type="submit">${todayW != null ? '更新する' : '記録する'}</button>
    </form>
    <p class="form-err" id="w-err" role="alert"></p>
  </section>

  <section class="section" aria-labelledby="h-goals">
    <div class="section__head"><h2 class="h2" id="h-goals">目標までの道</h2></div>
    <ol class="road">${WEIGHT_GOALS.map((g) => {
      const reached = ref != null && ref <= g.kg;
      const cur = g === goal && !reached;
      return `<li class="road__step${reached ? ' is-done' : ''}${cur ? ' is-current' : ''}">
        <span class="road__dot">${reached ? icon('check') : ''}</span>
        <span class="road__text"><b class="num">${g.kg} kg</b><span>${g.label}${cur ? `・あと${daysLeft}日` : ''}</span></span>
        <span class="road__diff num">${ref == null ? '' : reached ? '達成' : `−${(ref - g.kg).toFixed(1)} kg`}</span></li>`;
    }).join('')}</ol>
  </section>

  ${series.length ? `<section class="section" aria-labelledby="h-wh">
    <div class="section__head"><h2 class="h2" id="h-wh">最近の記録</h2><span class="section__meta num">全${series.length}件</span></div>
    <ul class="meals">${series.slice(-7).reverse().map((w) => `<li class="meal">
      <span class="meal__dot" style="--c:var(--c-weight)"></span>
      <span class="meal__text"><span class="meal__name num">${w.kg.toFixed(1)} kg</span><span class="meal__meta">${longDate(w.key)}</span></span>
      <button class="icon-btn icon-btn--quiet press" data-act="del-weight" data-key="${w.key}" aria-label="${longDate(w.key)}の記録を削除">${icon('trash-2')}</button></li>`).join('')}</ul>
  </section>` : ''}
  </div></div>`;
}

/* ======================= 締切 ======================= */
export function renderDeadlines(state, now = new Date()) {
  const list = sortDeadlines(state.deadlines, now);
  const open = list.filter((d) => !d.done), closed = list.filter((d) => d.done);
  const row = (d) => {
    const di = dueInfo(d.due, now);
    const dt = dateOf(d.due.slice(0, 10));
    return `<li class="dl dl--row${d.done ? ' is-done' : ''} lvl-${di.level}" data-id="${esc(d.id)}">
      <button class="check press" data-act="dl-done" data-id="${esc(d.id)}" aria-pressed="${d.done}" aria-label="${esc(d.title)}を${d.done ? '未完了に戻す' : '完了にする'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4L18 8"/></svg></button>
      <button class="dl__body press" data-act="dl-edit" data-id="${esc(d.id)}" aria-label="${esc(d.title)}を編集">
        <div class="dl__date"><b class="num">${dt.getDate()}</b><span>${dt.getMonth() + 1}月 ${WD[dt.getDay()]}</span></div>
        <div class="dl__text"><span class="dl__subj">${esc(d.subject)}</span><span class="dl__title">${esc(d.title)}</span><span class="dl__time num">${d.due.slice(11, 16) || '23:59'} 締切</span></div>
      </button>
      ${d.done ? '' : `<span class="due is-${di.level}">${di.level === 'urgent' || di.level === 'over' ? icon('triangle-alert') : icon('clock')}${di.label}</span>`}
    </li>`;
  };
  const urgent = open.filter((d) => ['urgent', 'over'].includes(dueInfo(d.due, now).level)).length;
  return `<header class="top"><div><h1 class="top__date">締切</h1><p class="top__sub">${open.length ? `残り${open.length}件${urgent ? `・<b class="danger-txt">24時間以内 ${urgent}件</b>` : ''}` : 'すべて完了'}</p></div>
    <button class="btn btn--sm press" data-act="dl-new">${icon('plus')}追加</button></header>
  ${open.length ? `<ul class="dls">${open.map(row).join('')}</ul>` : `<div class="empty" style="color:var(--ink)">${art.plane}<b>締切はすべて片付きました</b><p>新しい課題が出たら「追加」から登録できます。</p></div>`}
  ${closed.length ? `<details class="done-group"><summary class="press">完了した課題 <span class="num">${closed.length}</span>${icon('chevron-right')}</summary><ul class="dls">${closed.map(row).join('')}</ul></details>` : ''}`;
}

/* ======================= 記録（週の点数とランク） ======================= */
export function renderStats(state, selKey, now = new Date()) {
  const todayKey = keyOf(now);
  const w = weekScore(state, selKey);
  const r = rankOf(w.total);
  const ws = weekStart(selKey);
  const thisWeek = ws === weekStart(todayKey);
  const we = addDays(ws, 6);
  const fmtD = (k) => { const d = dateOf(k); return `${d.getMonth() + 1}/${d.getDate()}`; };
  const best = Math.max(...w.days.map((d) => d.score));
  const nextMin = r.next ? r.next.min : 49;
  const prog = r.next ? clamp01((w.total - r.min) / (r.next.min - r.min)) : 1;
  return `<header class="top top--nav"><div><h1 class="top__date">記録</h1><p class="top__sub num">${fmtD(ws)}〜${fmtD(we)}${thisWeek ? '・今週' : ''}</p></div>
    <div class="stepper" role="group" aria-label="週を移動">
      <button class="icon-btn press" data-act="shift-week" data-n="-7" aria-label="前の週">${icon('chevron-left')}</button>
      <button class="icon-btn press" data-act="shift-week" data-n="7" aria-label="次の週"${thisWeek ? ' disabled' : ''}>${icon('chevron-right')}</button></div></header>

  <section class="hero rank-hero" aria-label="今週のランク" style="--rk:${RANK_COLORS[r.key][0]}">
    <div class="rank-hero__medal">${medal(r.key, 'medal medal--xl')}</div>
    <p class="rank-hero__name">${r.name}</p>
    <p class="rank-hero__total"><b class="num" data-count="${w.total}" data-k="wtotal">${w.total}</b><span>点 / 49</span></p>
    <div class="rank-hero__next">
      <div class="bar bar--lg" style="--c:var(--rk)"><span data-k="rbar" style="--v:${prog}"></span></div>
      <span>${r.next ? `${r.next.name}まで あと <b class="num">${r.toNext}</b> 点` : '最高ランク到達！'}</span>
    </div>
  </section>

  <section class="section" aria-labelledby="h-days">
    <div class="section__head"><h2 class="h2" id="h-days">日ごとの点数</h2><span class="section__meta num">最高 ${best}点</span></div>
    <div class="cols">
      ${w.days.map((d, i) => `<button class="col press${d.key === todayKey ? ' is-today' : ''}${d.key > todayKey ? ' is-future' : ''}" data-act="open-day" data-key="${d.key}" aria-label="${WD[dowOf(d.key)]}曜日 ${d.key > todayKey ? 'まだ先' : d.score + '点'}・この日を開く">
        <span class="col__v num">${d.key > todayKey ? '' : d.score}</span>
        <span class="col__bar"><span style="--v:${d.score / 7};animation-delay:${i * 40}ms"></span></span>
        <span class="col__d">${WD[dowOf(d.key)]}</span></button>`).join('')}
    </div>
  </section>

  <section class="section" aria-labelledby="h-ranks">
    <div class="section__head"><h2 class="h2" id="h-ranks">ランク表</h2><span class="section__meta">週の合計点で決まる</span></div>
    <ul class="ranks">${[...RANKS].reverse().map((x, i, arr) => {
      const hi = i === 0 ? '' : `〜${arr[i - 1].min - 1}`;
      return `<li class="rank-row${x.key === r.key ? ' is-current' : ''}">${medal(x.key, 'medal')}<b>${x.name}</b><span class="num">${x.min === 0 ? '20点以下' : `${x.min}${hi}点${i === 0 ? '以上' : ''}`}</span>${x.key === r.key ? '<em>いまここ</em>' : ''}</li>`;
    }).join('')}</ul>
  </section>

  <section class="section" aria-labelledby="h-backup">
    <div class="section__head"><h2 class="h2" id="h-backup">バックアップ</h2></div>
    <p class="note">記録はこの端末のブラウザに保存されます。機種変更やブラウザのデータ削除に備えて、ときどき書き出してください。</p>
    <div class="backup">
      <button class="btn btn--ghost press" data-act="export">${icon('download')}書き出す</button>
      <label class="btn btn--ghost press" tabindex="0">${icon('upload')}読み込む<input type="file" accept="application/json,.json" data-act="import" class="sr-only"></label>
    </div>
    <p class="note muted">${state.lastExport ? `前回の書き出し：${new Date(state.lastExport).toLocaleString('ja-JP')}` : 'まだ書き出していません'}</p>
  </section>`;
}

/* ======================= シート ======================= */
export function sheetMeal() {
  return `<h2 class="sheet__title">食事を追加</h2>
  <form data-form="meal" class="form" novalidate>
    <label class="field"><span>食べたもの</span><input name="name" required maxlength="30" placeholder="例：牛丼 並" autocomplete="off"></label>
    <div class="field-row">
      <label class="field"><span>カロリー（kcal）</span><input name="kcal" class="num" type="number" inputmode="numeric" min="0" max="5000" required placeholder="650"></label>
      <label class="field"><span>たんぱく質（g）</span><input name="protein" class="num" type="number" inputmode="decimal" min="0" max="300" step="0.1" placeholder="20"></label>
    </div>
    <label class="toggle"><input type="checkbox" name="save"><span class="toggle__ui"></span>「よく食べるもの」にも登録する</label>
    <p class="form-err" role="alert"></p>
    <button class="btn btn--block press" type="submit">追加する</button>
  </form>`;
}

export function sheetDeadline(d) {
  const isNew = !d;
  d ||= { subject: '', title: '', due: '' };
  const [date = '', time = '23:59'] = (d.due || '').split('T');
  return `<h2 class="sheet__title">${isNew ? '締切を追加' : '締切を編集'}</h2>
  <form data-form="deadline" class="form" data-id="${esc(d.id || '')}" novalidate>
    <label class="field"><span>科目</span><input name="subject" required maxlength="30" value="${esc(d.subject)}" placeholder="例：英語２" autocomplete="off"></label>
    <label class="field"><span>課題名</span><input name="title" required maxlength="40" value="${esc(d.title)}" placeholder="例：第8回課題" autocomplete="off"></label>
    <div class="field-row">
      <label class="field"><span>期限の日付</span><input name="date" type="date" required value="${esc(date)}"></label>
      <label class="field"><span>時刻</span><input name="time" type="time" required value="${esc(time)}"></label>
    </div>
    <p class="form-err" role="alert"></p>
    <button class="btn btn--block press" type="submit">${isNew ? '追加する' : '保存する'}</button>
    ${isNew ? '' : `<button class="btn btn--block btn--danger press" type="button" data-act="dl-del" data-id="${esc(d.id)}">${icon('trash-2')}この締切を削除する</button>`}
  </form>`;
}

export function sheetWeigh(state, key) {
  const v = state.weights[key] ?? latestWeight(state, key)?.kg ?? 63;
  return `<h2 class="sheet__title">朝の体重を記録</h2>
  <form class="wform wform--sheet" data-form="weight" novalidate>
    <button type="button" class="icon-btn press" data-act="wstep" data-n="-0.1" aria-label="0.1kg減らす">${icon('minus')}</button>
    <label class="wform__field"><span class="sr-only">体重（kg）</span><input class="num" name="kg" inputmode="decimal" type="number" step="0.1" min="30" max="150" value="${(+v).toFixed(1)}"><span>kg</span></label>
    <button type="button" class="icon-btn press" data-act="wstep" data-n="0.1" aria-label="0.1kg増やす">${icon('plus')}</button>
    <p class="form-err" role="alert"></p>
    <button class="btn btn--block press" type="submit">記録する</button>
  </form>`;
}
