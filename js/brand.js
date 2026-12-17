// YUKIGROUP のロゴ（SVG）。
// エンブレム：雪の結晶の3本の腕で「Y」をかたどり、六角形で囲む。
// 文字：フォントに頼らず線で組んだ「YUKI GROUP」。どの端末でも同じ形に見える。
// このファイルは DOM を使わないので、node から読み込んで画像ファイルも書き出せる。

let uid = 0;
const f = (n) => +n.toFixed(2);
const pt = (a, r) => [f(Math.cos(a) * r), f(Math.sin(a) * r)];

// 線で組んだ文字（高さ 40、線の中心座標）
const GLYPH = {
  Y: { w: 28, d: 'M0 0 L14 17 L28 0 M14 17 L14 40' },
  U: { w: 26, d: 'M0 0 L0 27 A13 13 0 0 0 26 27 L26 0' },
  K: { w: 26, d: 'M0 0 L0 40 M25 0 L1 23 M9 15 L26 40' },
  I: { w: 0, d: 'M0 0 L0 40' },
  G: { w: 30, d: 'M26.8 7.7 A15 20 0 1 0 29.85 22.8 L29.85 21 L17 21' },
  R: { w: 24, d: 'M0 40 L0 0 L13 0 A11 11 0 0 1 13 22 L0 22 M11 22 L24 40' },
  O: { w: 30, d: 'M15 0 A15 20 0 1 0 15 40 A15 20 0 1 0 15 0' },
  P: { w: 23, d: 'M0 40 L0 0 L13 0 A11 11 0 0 1 13 22 L0 22' },
};

function word(text, x0, gap) {
  let x = x0;
  const parts = [];
  for (const ch of text) {
    const g = GLYPH[ch];
    parts.push(`<path d="${g.d}" transform="translate(${f(x)} 0)" pathLength="1"/>`);
    x += g.w + gap;
  }
  return { svg: parts.join(''), end: x - gap };
}

// エンブレム本体（中心 0,0、半径 46 の六角形に収まる）
function emblemBody(id) {
  const hex = (r) => [0, 1, 2, 3, 4, 5].map((i) => pt(-Math.PI / 2 + (i * Math.PI) / 3, r).join(' ')).join(' L');
  const main = [-Math.PI / 6, Math.PI / 2, (7 * Math.PI) / 6];    // 右上・下・左上 → 「Y」
  const minor = [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6];
  const arm = (a, len, ticks, tl) => {
    const [x, y] = pt(a, len);
    let d = `M0 0 L${x} ${y}`;
    for (const t of ticks) {
      const [px, py] = pt(a, t);
      for (const s of [-1, 1]) {
        const [qx, qy] = pt(a + (s * Math.PI) / 3, tl);
        d += ` M${px} ${py} l${qx} ${qy}`;
      }
    }
    return d;
  };
  const tips = main.map((a) => { const [x, y] = pt(a, 33); return `<circle cx="${x}" cy="${y}" r="2.6"/>`; }).join('');
  return `
    <g fill="none" stroke="url(#${id}g)" stroke-linecap="round" stroke-linejoin="round">
      <path class="yg-d" pathLength="1" d="M${hex(46)} Z" stroke-width="1.8"/>
      <path class="yg-d" pathLength="1" d="M${hex(41)} Z" stroke-width=".7" opacity=".55"/>
      ${minor.map((a) => `<path class="yg-d" pathLength="1" d="${arm(a, 19, [12], 4.5)}" stroke-width="1.8" opacity=".7"/>`).join('')}
      ${main.map((a) => `<path class="yg-d" pathLength="1" d="${arm(a, 31, [14, 23], 7)}" stroke-width="5"/>`).join('')}
    </g>
    <g fill="url(#${id}g)" class="yg-f">${tips}<path d="M${hex(4.4)} Z"/></g>`;
}

const defs = (id) => `<defs>
  <linearGradient id="${id}g" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#e3ccff"/><stop offset="1" stop-color="#b48cff"/>
  </linearGradient>
</defs>`;

// layout: 'row'（横並び）| 'stack'（縦積み）| 'emblem'（マークのみ）
export function logoSVG({ layout = 'row', label = 'YUKIGROUP', cls = '' } = {}) {
  const id = `yg${++uid}`;
  const emblem = (x, y, s) => `<g class="yg-emblem" transform="translate(${x} ${y}) scale(${s})">${emblemBody(id)}</g>`;
  const yuki = word('YUKI', 0, 10);
  const group = word('GROUP', yuki.end + 20, 12);
  const wordmark = (x, y, s) => `<g class="yg-word" transform="translate(${x} ${y}) scale(${s})" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <g stroke="#ffffff" stroke-width="5.6">${yuki.svg}</g>
      <g stroke="#d6bcff" stroke-width="2.6">${group.svg}</g>
    </g>`;
  let w, h, body;
  if (layout === 'emblem') {
    w = 100; h = 100; body = emblem(50, 50, 1);
  } else if (layout === 'stack') {
    const ww = group.end + 6;
    w = Math.max(ww, 130); h = 200;
    body = emblem(w / 2, 64, 1.3) + wordmark((w - ww) / 2 + 3, 152, 1);
  } else {
    const s = 0.62;
    w = 104 + group.end * s + 8; h = 100;
    body = emblem(50, 50, 1) + wordmark(110, 50 - 20 * s, s);
  }
  return `<svg class="yg-logo ${cls}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f(w)} ${h}" role="img" aria-label="${label}">${defs(id)}${body}</svg>`;
}
