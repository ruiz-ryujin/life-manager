// 自作SVG：キャラ「ミチ」、ランク章、ダイヤル、空状態の絵
// 線幅・角の丸めは Lucide（24グリッド・2px）に寄せる

export const icon = (name, cls = 'i') =>
  `<svg class="${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;

/** ミチ：芽の生えた丸いしずく。mood: 0 眠い / 1 ふつう / 2 うれしい / 3 最高 */
export function michi(mood = 1, cls = 'michi') {
  const eyes = {
    0: `<path d="M38 64q8 6 16 0M66 64q8 6 16 0" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`,
    1: `<ellipse cx="46" cy="62" rx="8" ry="9" fill="#fff"/><ellipse cx="74" cy="62" rx="8" ry="9" fill="#fff"/><circle cx="47" cy="64" r="4.5" fill="#121829"/><circle cx="75" cy="64" r="4.5" fill="#121829"/><circle cx="48.5" cy="62" r="1.5" fill="#fff"/><circle cx="76.5" cy="62" r="1.5" fill="#fff"/>`,
    2: `<ellipse cx="46" cy="61" rx="8" ry="9" fill="#fff"/><ellipse cx="74" cy="61" rx="8" ry="9" fill="#fff"/><circle cx="47" cy="62" r="5" fill="#121829"/><circle cx="75" cy="62" r="5" fill="#121829"/><circle cx="48.5" cy="60" r="1.8" fill="#fff"/><circle cx="76.5" cy="60" r="1.8" fill="#fff"/>`,
    3: `<path d="M38 64q8 -9 16 0M66 64q8 -9 16 0" stroke="#fff" stroke-width="4.5" fill="none" stroke-linecap="round"/>`,
  }[mood];
  const mouth = {
    0: `<ellipse cx="60" cy="82" rx="4" ry="3" fill="#2A1E8F"/>`,
    1: `<path d="M53 80q7 4 14 0" stroke="#fff" stroke-width="3.5" fill="none" stroke-linecap="round"/>`,
    2: `<path d="M50 78q10 10 20 0" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`,
    3: `<path d="M48 76q12 0 24 0q-2 14 -12 14t-12 -14z" fill="#2A1E8F"/><path d="M54 84q6 -4 12 0q-2 5 -6 5t-6 -5z" fill="#FF7A9C"/>`,
  }[mood];
  const extra = mood === 3
    ? `<g fill="#F5B301"><path d="M14 30l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z"/><path d="M104 22l2 4.5 4.5 2-4.5 2-2 4.5-2-4.5-4.5-2 4.5-2z"/></g>`
    : mood === 0 ? `<text x="92" y="30" font-size="16" font-weight="800" fill="#8B93A6" font-family="system-ui">z</text><text x="102" y="18" font-size="12" font-weight="800" fill="#8B93A6" font-family="system-ui">z</text>` : '';
  return `<svg class="${cls}" viewBox="0 0 120 120" aria-hidden="true">
    ${extra}
    <path d="M60 22V10" stroke="#0B9A77" stroke-width="4" stroke-linecap="round"/>
    <path d="M60 14c-2-9-11-13-19-11 1 8 9 13 19 11z" fill="#19B88E"/>
    <path d="M60 12c3-8 12-11 19-8-2 8-10 11-19 8z" fill="#0B9A77"/>
    <path d="M60 20c27 0 46 20 46 48 0 26-19 42-46 42S14 94 14 68c0-28 19-48 46-48z" fill="#5B47F5"/>
    <path d="M60 20c27 0 46 20 46 48 0 6-1 11-3 16-6-30-24-50-49-60 2-3 4-4 6-4z" fill="#fff" opacity=".10"/>
    <ellipse cx="34" cy="78" rx="7" ry="4.5" fill="#FF8FB1" opacity=".55"/>
    <ellipse cx="86" cy="78" rx="7" ry="4.5" fill="#FF8FB1" opacity=".55"/>
    ${eyes}${mouth}
  </svg>`;
}

export const moodFor = (score) => (score >= 6 ? 3 : score >= 4 ? 2 : score >= 2 ? 1 : 0);

export const RANK_COLORS = {
  bronze: ['#C9773C', '#E9A36E'],
  silver: ['#8D98AC', '#C9D0DC'],
  gold: ['#D99A00', '#F7CD4A'],
  diamond: ['#1E9ED6', '#7FD6F5'],
  master: ['#5B47F5', '#A99FFF'],
};

/** ランク章 */
export function medal(rank = 'bronze', cls = 'medal') {
  const [a, b] = RANK_COLORS[rank] || RANK_COLORS.bronze;
  const glyph = rank === 'diamond'
    ? `<path d="M24 15h12l4 6-10 12-10-12z" fill="#fff"/><path d="M20 21h20M27 15l3 18 3-18" stroke="${a}" stroke-width="1.4" fill="none"/>`
    : rank === 'master'
      ? `<path d="M19 30l-2-12 7 5 6-8 6 8 7-5-2 12z" fill="#fff"/><rect x="19" y="31" width="22" height="3" rx="1.5" fill="#fff"/>`
      : `<path d="M30 14l4.2 8.6 9.4 1.4-6.8 6.6 1.6 9.4L30 35.6 21.6 40l1.6-9.4-6.8-6.6 9.4-1.4z" fill="#fff" transform="translate(0 -2) scale(1)"/>`;
  return `<svg class="${cls}" viewBox="0 0 60 60" aria-hidden="true">
    <path d="M20 44l-5 14 8-3 5 5 4-14zM40 44l5 14-8-3-5 5-4-14z" fill="${a}" opacity=".85"/>
    <circle cx="30" cy="27" r="22" fill="${a}"/>
    <circle cx="30" cy="27" r="17" fill="${b}"/>
    <circle cx="30" cy="27" r="17" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.5"/>
    ${glyph}
  </svg>`;
}

/** 7分割ダイヤル（score 0..7）。animateFrom を指定すると on 区間を 0 から描く */
export function dial(score, max = 7) {
  const r = 58, c = 2 * Math.PI * r, seg = 360 / max, gap = 11;
  const len = (c * (seg - gap)) / 360;
  let s = '';
  for (let i = 0; i < max; i++) {
    const rot = -90 + i * seg + gap / 2;
    const on = i < score;
    s += `<circle class="seg seg--off" cx="68" cy="68" r="${r}" stroke-dasharray="${len} ${c}" transform="rotate(${rot} 68 68)"/>`;
    if (on) s += `<circle class="seg seg--on" data-len="${len}" style="transition-delay:${i * 60}ms" cx="68" cy="68" r="${r}" stroke-dasharray="${len} ${c}" stroke-dashoffset="0" transform="rotate(${rot} 68 68)"/>`;
  }
  return `<svg viewBox="0 0 136 136" aria-hidden="true">${s}</svg>`;
}

/** 週ストリップ用の小リング */
export function miniRing(score, max = 7) {
  const r = 8, c = 2 * Math.PI * r;
  const off = c * (1 - Math.min(score, max) / max);
  return `<svg class="day__ring" viewBox="0 0 22 22" aria-hidden="true"><circle class="trk" cx="11" cy="11" r="${r}"/><circle class="val" cx="11" cy="11" r="${r}" stroke-dasharray="${c}" stroke-dashoffset="${score ? off : c}"/></svg>`;
}

/** 空状態の絵 */
export const art = {
  bowl: `<svg class="art" viewBox="0 0 140 110" aria-hidden="true">
    <ellipse cx="70" cy="98" rx="46" ry="6" fill="currentColor" opacity=".08"/>
    <path d="M34 44c8-14 22-20 36-20s28 6 36 20" fill="#F7CD4A"/>
    <circle cx="52" cy="38" r="7" fill="#19B88E"/><circle cx="66" cy="32" r="6" fill="#E64A22"/><circle cx="82" cy="35" r="7" fill="#19B88E"/><circle cx="93" cy="42" r="5" fill="#E64A22"/>
    <path d="M24 46h92c0 26-20 44-46 44S24 72 24 46z" fill="#D9860A"/>
    <path d="M24 46h92" stroke="#B26B00" stroke-width="4" stroke-linecap="round"/>
    <path d="M40 60c4 10 12 17 22 20" stroke="#fff" stroke-opacity=".45" stroke-width="4" fill="none" stroke-linecap="round"/>
  </svg>`,
  scale: `<svg class="art" viewBox="0 0 140 110" aria-hidden="true">
    <ellipse cx="70" cy="100" rx="44" ry="6" fill="currentColor" opacity=".08"/>
    <rect x="28" y="30" width="84" height="66" rx="18" fill="#C2408F"/>
    <rect x="44" y="42" width="52" height="22" rx="8" fill="#fff"/>
    <path d="M58 58a12 12 0 0 1 24 0" stroke="#C2408F" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M70 58l6-8" stroke="#121829" stroke-width="3" stroke-linecap="round"/>
    <circle cx="70" cy="80" r="4" fill="#fff" opacity=".5"/>
    <path d="M100 14l2.4 5.6 5.6 2.4-5.6 2.4-2.4 5.6-2.4-5.6-5.6-2.4 5.6-2.4z" fill="#F5B301"/>
  </svg>`,
  plane: `<svg class="art" viewBox="0 0 140 110" aria-hidden="true">
    <path d="M20 84c18 6 34 2 46-10" stroke="currentColor" stroke-opacity=".25" stroke-width="3" stroke-dasharray="2 8" fill="none" stroke-linecap="round"/>
    <path d="M60 60l64-38-30 70-14-22z" fill="#5B47F5"/>
    <path d="M60 60l64-38-44 48z" fill="#A99FFF"/>
    <path d="M80 70l-4 18 18-20z" fill="#4433D6"/>
    <circle cx="26" cy="30" r="4" fill="#19B88E"/><circle cx="110" cy="92" r="3" fill="#F5B301"/>
  </svg>`,
};
