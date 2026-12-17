// ディーラー「ノア」：設定・セリフ・立ち絵（SVG）
//
// 設定：会員制ラウンジ「21 LOUNGE」専属のディーラー。銀髪のボブ、紫のアイシャドウ、
// 左耳にだけ三日月のイヤリング。物静かで丁寧語、少し皮肉屋。
// かつては客として「7連勝」に挑み、6勝目のあとでクラッシュした元プレイヤー。
// 負債を返すためにオーナーの下でディーラーをしている。高い連勝がかかると、
// オーナーの命令でイカサマ（ボトムディール）を使うことがある。
// 夢を追う客が本当は好きで、屋上テラスで話を重ねると心を開いていく。

import { S, playStyle } from './state.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)];

// セリフの {name} をプレイヤーの会員名に置き換える
export function named(t) {
  const n = S.profile && S.profile.name;
  return String(t).replace(/\{name\}様/g, n ? `${n}様` : 'お客様').replace(/\{name\}/g, n || 'お客様');
}

export const NAME = 'ノア';

const LINES = {
  greet: {
    new: ['いらっしゃいませ、{name}様。21 LOUNGE へようこそ。……夢の値段、払えますか？', '{name}様ですね。会員証、拝見しました。ルールは簡単です。21を目指して、夢を宣言するだけ。'],
    safe: ['{name}様。また手堅く稼ぎに来たんですね。……嫌いじゃありませんよ、そういう人。', '慎重なお客様。退屈なほどに、ね。'],
    balanced: ['こんばんは、{name}様。今夜はどんな夢を見ますか？', 'あなたの勝負勘、少しずつ見えてきました。'],
    reckless: ['来ましたね、{name}様。今夜はどこまで行くつもりですか？', 'その目……また高い夢を宣言する気ですね。'],
  },
  declare: {
    low: ['1つ、2つ……手堅いですね。', '確実な一歩。賢明です。'],
    mid: ['悪くない夢です。', '3つ、4つ……ここからが本当の勝負ですよ。'],
    high: ['その夢、嫌いじゃありません。', '……本気ですか？ かつて同じ数字を言った人を知っています。', '7連勝。……ふふ。懐かしい響きです。'],
  },
  roundStart: [
    ['では、夢の一枚目を。', 'カードを配ります。'],
    ['まだ序章ですよ。', '次のカードです。'],
    ['……少し、空気が変わりましたね。', 'ここからは、私も本気です。'],
    ['手が震えていませんか？', 'ラウンジ中が、あなたを見ていますよ。'],
  ],
  hit: ['もう一枚、ですね。', 'どうぞ。', '欲張りですね。'],
  stand: ['そこで止まりますか。', 'いい判断……かどうかは、これから分かります。'],
  playerBust: ['22。夢は、一つ多いだけで壊れるんです。', 'バースト。……欲は、いつも一枚多い。'],
  noaBust: ['……引きすぎました。私の負けです。', 'あら。今夜のカードは、あなたの味方みたいですね。'],
  win: ['あなたの勝ちです。', 'お見事。……次も同じようにいくといいですね。'],
  winHigh: ['まだ続けるんですね、{name}様。……その顔、好きですよ。', 'ここまで来た人は、久しぶりです。'],
  just21: ['ジャスト21……見事です。', 'ぴったり21。カードに愛されていますね。'],
  push: ['引き分け。夢は保留です。', '同点。……もう一度、配り直しましょう。'],
  noaWin: ['私の勝ちです。', '……残念でした。'],
  crash: {
    new: ['クラッシュ。夢はここまでです。……またいらしてください。'],
    safe: ['珍しいですね、あなたが崩れるなんて。', '慎重な人ほど、崩れた音は大きいんですよ。'],
    balanced: ['クラッシュ。……でも、悪くない勝負でした。', '夢は砕けました。また、組み立てましょう。'],
    reckless: ['その夢、嫌いじゃありませんでした。また来てください。', '高く積んだグラスほど、きれいに砕けるんです。'],
  },
  dream: ['ドリーム達成。……今夜はあなたの勝ちです。', 'おめでとうございます、{name}様。夢を、叶えましたね。', '……見事です。ラウンジ中が拍手していますよ。'],
  cheatCaught: ['……見えていましたか。失礼、指が滑りました。', 'ふふ。よく見ていますね。お詫びに、これを。'],
  trick: {
    peek: '……覗き見は趣味が悪いですよ。',
    reverse: '小さな数字がお好きなんですね。',
    swap: '手癖の悪いお客様。',
    double: '2倍。いい度胸です。',
    lastcall: 'ラストコール……今夜はもう注げませんね。',
    mirror: '負けを映さない鏡なんて、ずるいですね。',
  },
  aggressive: 'ノアの目つきが変わった。',
  rescue: ['チップが尽きましたか。……夢を見る権利だけは、差し上げます。', 'どうぞ、再起のチップです。返さなくていいですよ。……今夜は。'],
  talk: [
    'このラウンジは「21階建てのビル」の1階なんです。屋上からの景色は、とてもきれいですよ。',
    '連勝を宣言する人の顔を見るのが好きなんです。みんな、子どもみたいな目をしますから。',
    'バーのジンは口が軽いので、あまり信用しないでくださいね。……特に、私のことは。',
    'オーナーは滅多に姿を見せません。最上階の部屋で、夢が砕ける音を聞いているそうです。',
    '地下倉庫には、昔のカードやシャッフル機が眠っています。……私の昔の物も、少し。',
    '「ジャスト21」は、カードがあなたを選んだ証拠です。少なくとも、私はそう思っています。',
    '私の三日月のイヤリング？ ……ただの飾りですよ。ええ、ただの。',
    '負けた人はみんな「あと1回だけ」と言います。あと1回で夢が叶うと、本気で思って。',
  ],
};

export function line(key, sub) {
  return named(rawLine(key, sub));
}

function rawLine(key, sub) {
  const L = LINES[key];
  if (key === 'greet' || key === 'crash') return pick(L[playStyle()] || L.new);
  if (key === 'declare') return pick(L[sub <= 2 ? 'low' : sub <= 4 ? 'mid' : 'high']);
  if (key === 'roundStart') return pick(L[Math.min(3, sub)]);
  if (key === 'trick') return L[sub];
  if (typeof L === 'string') return L;
  return pick(L);
}

export function nextTalk() {
  const t = LINES.talk[S.talkIndex % LINES.talk.length];
  S.talkIndex++;
  return named(t);
}

// 屋上テラスでの会話（章ごと）。need = 必要なドリーム達成回数
export const ROOF_CHAPTERS = [
  { need: 0, text: [
    'あら……ここまで来たんですね。休憩中のディーラーに話しかけるお客様は、珍しい。',
    'ここから見える街のネオン、好きなんです。どの光も、誰かの夢みたいで。',
  ] },
  { need: 1, text: [
    '……私も昔は、あのテーブルの向こう側にいました。お客様として。',
    '毎晩通って、毎晩夢を宣言して。今のあなたみたいに。',
  ] },
  { need: 2, text: [
    '私が宣言したのは、7連勝。6勝目までは、本当に夢みたいでした。',
    '7戦目。最後の一枚で22。……グラスが割れる音って、自分の中からも聞こえるんですね。',
    'これ、あげます。私が最後に使えなかったカードです。',
  ], gift: 'lastcall' },
  { need: 3, text: [
    'あの夜の負けで、私はオーナーに大きな借りを作りました。だから今は、ここで配っています。',
    '連勝が高くなると、オーナーから合図が来るんです。「底から抜け」って。……知っていましたか？',
  ] },
  { need: 5, text: [
    '決めました。あなたには、もうイカサマはしません。',
    '正々堂々、{name}様の夢を壊してあげます。……だから、壊されないでくださいね。',
  ], fair: true },
];

// ---------- 立ち絵（SVG） ----------
// expr: calm | smile | smirk | surprised | sad
// 銀髪のボブ（前髪は右から左へ流す）、紫の瞳、左耳だけ髪をかけて三日月のイヤリング
let pid = 0;

const EXPR = {
  calm:      { l: { open: 0.88 }, r: { open: 0.88 }, brow: [0, 0, 0, 0], mouth: 'M93 147 Q100 150 107 146.5' },
  smile:     { l: { closed: true }, r: { closed: true }, brow: [-1, 0, -1, 0], mouth: 'M90.5 145 Q100 154 109.5 145', blush: 0.4 },
  smirk:     { l: { open: 0.66 }, r: { open: 0.95 }, brow: [1.5, 1, -2.5, -1], mouth: 'M92 148 Q101 149.5 109 143' },
  surprised: { l: { open: 1.15, iris: 5.4 }, r: { open: 1.15, iris: 5.4 }, brow: [-5, -3, -5, -3], mouth: 'o' },
  sad:       { l: { open: 0.74, look: 1.6 }, r: { open: 0.74, look: 1.6 }, brow: [2, -4, 2, -4], mouth: 'M93 150 Q100 146.5 107 150' },
};

// side: -1 = 画面の左の目、1 = 右の目（外側の端がどちらにあるか）
function eye(cx, cy, side, o, u) {
  const out = cx + side * 12, inn = cx - side * 10.5;
  if (o.closed) {
    return `<path d="M${inn} ${cy + 1} Q${cx} ${cy - 6} ${out} ${cy + 1}" stroke="#2a1238" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <path d="M${out} ${cy + 1} l${side * 3.5} -2.5" stroke="#2a1238" stroke-width="1.8" stroke-linecap="round"/>`;
  }
  const op = o.open, top = cy - 12.5 * op, ir = o.iris || 7, look = o.look || 0;
  const sclera = `M${inn} ${cy + 2} Q${cx + side} ${top} ${out} ${cy} Q${cx} ${cy + 8} ${inn} ${cy + 2} Z`;
  const id = `ne${u}${side < 0 ? 'l' : 'r'}`;
  return `
    <path d="M${inn} ${cy - 1.5} Q${cx + side} ${top - 3.5} ${out + side * 1.5} ${cy - 2.5}" stroke="url(#nsh${u})" stroke-width="4.5" fill="none" stroke-linecap="round" opacity=".32"/>
    <clipPath id="${id}"><path d="${sclera}"/></clipPath>
    <path d="${sclera}" fill="#fdfbff"/>
    <g clip-path="url(#${id})">
      <circle cx="${cx + side * 0.5}" cy="${cy + 0.8 + look}" r="${ir}" fill="url(#nir${u})"/>
      <ellipse cx="${cx + side * 0.5}" cy="${cy + 1.2 + look}" rx="${ir * 0.42}" ry="${ir * 0.52}" fill="#1c0535"/>
      <circle cx="${cx - 2.4}" cy="${cy - 2 + look}" r="2.2" fill="#fff"/>
      <circle cx="${cx + 2.6}" cy="${cy + 3.4 + look}" r=".9" fill="#fff" opacity=".85"/>
      <path d="M${inn} ${cy - 3} Q${cx} ${top + 1} ${out} ${cy - 3}" stroke="#5b2a8a" stroke-width="3" fill="none" opacity=".35"/>
    </g>
    <path d="M${inn} ${cy + 2} Q${cx + side} ${top} ${out} ${cy}" stroke="#2a1238" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <path d="M${out} ${cy} l${side * 4} -3.2 M${out - side * 2} ${cy - 2.6} l${side * 3.4} -3.6" stroke="#2a1238" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M${out - side * 1} ${cy + 1.5} Q${cx} ${cy + 7.2} ${inn + side * 3} ${cy + 3.6}" stroke="#7a5a8c" stroke-width=".9" fill="none" opacity=".7"/>`;
}

export function portrait(expr = 'calm', { touch = false } = {}) {
  const u = ++pid;
  const E = EXPR[expr] || EXPR.calm;
  const b = E.brow;
  const brows = `M74 ${101 + b[0]} Q84 ${95.5 + b[1]} 94 ${99 + b[1] * 0.4} M106 ${99 + b[3] * 0.4} Q116 ${95.5 + b[3]} 126 ${101 + b[2]}`;
  const mouth = E.mouth === 'o'
    ? '<ellipse cx="100" cy="148" rx="3.2" ry="4" fill="#9c3a62"/><ellipse cx="100" cy="149.4" rx="1.8" ry="1.6" fill="#e47a9c"/>'
    : `<path d="${E.mouth}" stroke="#b8456f" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M97 151 Q100 152.4 103 151" stroke="#e8a3b8" stroke-width="1.2" fill="none" stroke-linecap="round" opacity=".8"/>`;
  return `<svg class="noa-svg" viewBox="0 0 200 240" role="img" aria-label="ディーラーのノア">
  <defs>
    <radialGradient id="nbg${u}" cx="50%" cy="38%" r="72%"><stop offset="0" stop-color="#6b2fa8"/><stop offset=".55" stop-color="#2e1052"/><stop offset="1" stop-color="#12071f"/></radialGradient>
    <linearGradient id="nhair${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf9ff"/><stop offset=".5" stop-color="#d9d2f0"/><stop offset="1" stop-color="#9c93c4"/></linearGradient>
    <linearGradient id="nhb${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9c1e4"/><stop offset="1" stop-color="#7d73a8"/></linearGradient>
    <linearGradient id="nskin${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbece4"/><stop offset=".7" stop-color="#f3d9cc"/><stop offset="1" stop-color="#e8c3b2"/></linearGradient>
    <linearGradient id="nir${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2d0a5c"/><stop offset=".45" stop-color="#7b2ff0"/><stop offset="1" stop-color="#e2b8ff"/></linearGradient>
    <linearGradient id="nsh${u}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b65cff"/><stop offset="1" stop-color="#e07cff"/></linearGradient>
    <linearGradient id="ngold${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1c2"/><stop offset=".5" stop-color="#e6bd5c"/><stop offset="1" stop-color="#a87a22"/></linearGradient>
  </defs>
  <rect width="200" height="240" fill="url(#nbg${u})"/>
  <path d="M30 0 L100 70 L170 0 M0 40 L100 140 L200 40" stroke="#e9d5ff" stroke-opacity=".1" fill="none"/>
  <circle cx="100" cy="104" r="78" fill="none" stroke="#e9d5ff" stroke-opacity=".08"/>
  <path d="M46 150 C38 112 40 72 62 50 C80 34 120 34 138 50 C160 72 162 112 154 150 C152 161 141 165 134 158 L132 136 L68 136 L66 158 C59 165 48 161 46 150 Z" fill="url(#nhb${u})"/>
  <path d="M88 148 L88 190 L112 190 L112 148 Z" fill="#e9c6b5"/>
  <path d="M88 152 Q100 168 112 152 L112 160 Q100 174 88 160 Z" fill="#c99a88" opacity=".55"/>
  <path d="M88 173 H112 V179 H88 Z" fill="#1d1230"/>
  <path d="M100 176 l3 3.4 -3 3.4 -3 -3.4z" fill="#c77dff"/>
  <path d="M12 240 C16 206 40 192 70 186 L100 204 L130 186 C160 192 184 206 188 240 Z" fill="#191226"/>
  <path d="M70 186 L96 240 M130 186 L104 240" stroke="url(#ngold${u})" stroke-width="2.2" fill="none"/>
  <path d="M82 186 L100 212 L118 186 L111 184 L100 199 L89 184 Z" fill="#f6f2fb"/>
  <path d="M100 198 L88 191 L88 205 Z M100 198 L112 191 L112 205 Z" fill="#a855f7"/>
  <circle cx="100" cy="198" r="3" fill="#7c3aed"/>
  <path d="M58 200 l10 6 M142 200 l-10 6 M54 216 l12 6 M146 216 l-12 6" stroke="#e9d5ff" stroke-opacity=".35" stroke-width="1.4"/>
  <ellipse cx="135.5" cy="113" rx="5" ry="9" fill="#f0d0c0"/>
  <path d="M134 108 q3 4 0 9" stroke="#d6a896" stroke-width="1.2" fill="none"/>
  <path d="M66 104 C66 134 78 156 100 166 C122 156 134 134 134 104 C134 76 120 62 100 62 C80 62 66 76 66 104 Z" fill="url(#nskin${u})"/>
  <ellipse cx="78" cy="133" rx="8.5" ry="4.2" fill="#ff8fb8" opacity="${E.blush || 0.22}"/>
  <ellipse cx="122" cy="133" rx="8.5" ry="4.2" fill="#ff8fb8" opacity="${E.blush || 0.22}"/>
  ${eye(84, 113, -1, E.l, u)}
  ${eye(116, 113, 1, E.r, u)}
  <path d="${brows}" stroke="#a79cc6" stroke-width="2.1" fill="none" stroke-linecap="round"/>
  <path d="M100.5 124 Q98.6 130 101.2 132.2" stroke="#cf9f8c" stroke-width="1.3" fill="none" stroke-linecap="round"/>
  <circle cx="124.5" cy="128" r="1.1" fill="#6b4a58"/>
  ${mouth}
  <path d="M64 104 C61 74 78 55 102 54 C126 54 141 70 138 96 C133 89 127 82 120 78 C121 87 118 94 112 98 C111 89 105 82 97 80 C97 90 92 96 84 100 C85 91 83 85 79 83 C75 92 70 99 64 104 Z" fill="url(#nhair${u})"/>
  <path d="M64 96 C57 120 59 146 70 164 C61 163 53 153 51 139 C49 118 54 101 64 96 Z" fill="url(#nhair${u})"/>
  <path d="M131 88 C138 93 141 100 138 106" stroke="url(#nhair${u})" stroke-width="5" fill="none" stroke-linecap="round"/>
  <path d="M76 66 Q100 54 126 66" stroke="#fff" stroke-width="3.2" fill="none" opacity=".55" stroke-linecap="round"/>
  <path d="M100 58 Q95 70 90 82 M115 60 Q118 73 113 86 M86 64 Q80 76 76 84 M60 112 Q57 132 64 152" stroke="#9f96c8" stroke-width="1" fill="none" opacity=".7"/>
  <path d="M137 121 L138 123" stroke="#a87a22" stroke-width="1.2"/>
  <g class="earring ${touch ? 'touch' : ''}" transform="translate(138.5 131)">
    <path d="M0 -8.5 a8.5 8.5 0 1 0 6.6 13.6 a6.6 6.6 0 1 1 -6.6 -13.6z" fill="url(#ngold${u})" stroke="#8a6a1f" stroke-width=".8"/>
    <circle cx="0" cy="-9.4" r="1.5" fill="#f3d58a"/>
  </g>
  ${touch ? `<path d="M145.5 160 C141 150 139.5 141 140.5 133.5 C141 129 143.6 127 145.6 128.4 C147 126.6 149.6 127.4 149.8 130.4 L151.6 143 C153.4 148 155.6 153 157.5 161 Z" fill="#f2d4c4" stroke="#cf9f8c" stroke-width=".8"/>
    <path d="M144.6 129.2 L145.4 140 M148.6 130 L149.6 141" stroke="#d9ad9b" stroke-width=".8" fill="none"/>
    <path d="M200 240 C190 212 172 184 157.5 161 L145.5 160 C149 184 158 214 164 240 Z" fill="#191226"/>
    <path d="M145.5 160 L157.5 161" stroke="url(#ngold${u})" stroke-width="2.4" stroke-linecap="round"/>` : ''}
</svg>`;
}
