// ディーラー「ノア」：設定・セリフ・立ち絵（SVG）
//
// 設定：会員制ラウンジ「21 LOUNGE」専属のディーラー。桃色のふわふわロングヘアに小さな黒い角、
// 黒×グレーのゴシックな服。いつも片手にカクテルグラス。右耳にだけ三日月のイヤリング。
// 丁寧語で少し小悪魔っぽい皮肉屋。
// かつては客として、旧ルール（連勝宣言）で「7連勝」に挑み、6勝目のあとでクラッシュした元プレイヤー。
// 負債を返すためにオーナーの下でディーラーをしている。客が勝ちすぎると、
// オーナーの命令でイカサマ（ボトムディール）を使うことがある。
// 勝負に挑む客が本当は好きで、屋上テラスで話を重ねると心を開いていく。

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
    new: ['いらっしゃいませ、{name}様。21 LOUNGE へようこそ。……今夜は何ターン、私と遊びますか？', '{name}様ですね。ルールは簡単です。決めたターンのあいだに、私に何回勝てるか。それだけ。'],
    safe: ['{name}様。また手堅く稼ぎに来たんですね。……嫌いじゃありませんよ、そういう人。', '慎重なお客様。退屈なほどに、ね。'],
    balanced: ['こんばんは、{name}様。今夜は何勝していきますか？', 'あなたの勝負勘、少しずつ見えてきました。'],
    reckless: ['来ましたね、{name}様。今夜もチップを山ほど積むつもりですか？', 'その目……また全部賭ける気ですね。'],
  },
  course: {
    3: ['3ターン。軽く一杯、ですね。', '短い夜も、悪くありません。'],
    5: ['5ターン。ちょうどいい長さです。', '5回のうち、何回笑えるでしょうね。'],
    10: ['10ターン。……長い夜になりそうです。', '10回。運だけでは、勝ち越せませんよ。'],
    15: ['15ターン。……本気ですか？ 最後まで、目を離さないでくださいね。', '15回の勝負。全部勝てたら、私から乾杯しましょう。'],
  },
  roundStart: {
    first: ['では、1ターン目を。', 'カードを配ります。'],
    mid: ['次のカードです。', 'さあ、続けましょう。', 'まだ勝負の途中ですよ。'],
    hot: ['……少し、空気が変わりましたね。', 'ここからは、私も本気です。', 'ラウンジ中が、あなたを見ていますよ。'],
    last: ['最後のターンです。', 'これで、最後。……手が震えていませんか？'],
  },
  hit: ['もう一枚、ですね。', 'どうぞ。', '欲張りですね。'],
  stand: ['そこで止まりますか。', 'いい判断……かどうかは、これから分かります。'],
  playerBust: ['22。夢は、一つ多いだけで壊れるんです。', 'バースト。……欲は、いつも一枚多い。'],
  noaBust: ['……引きすぎました。私の負けです。', 'あら。今夜のカードは、あなたの味方みたいですね。'],
  win: ['あなたの勝ちです。', 'お見事。……次も同じようにいくといいですね。'],
  winHigh: ['また勝ちましたね、{name}様。……その顔、好きですよ。', 'ここまで勝たれるのは、久しぶりです。'],
  just21: ['ジャスト21……見事です。', 'ぴったり21。カードに愛されていますね。'],
  push: ['引き分け。このターンは、誰のものでもありません。', '同点。……次で決めましょう。'],
  noaWin: ['私の勝ちです。', '……残念でした。まだ夜は続きますよ。'],
  crash: {
    new: ['クラッシュ。一度も勝てませんでしたね。……またいらしてください。'],
    safe: ['珍しいですね、あなたが全部落とすなんて。', '慎重な人ほど、崩れた音は大きいんですよ。'],
    balanced: ['クラッシュ。……でも、悪くない勝負でした。', '今夜のカードは、私の味方でした。また組み立てましょう。'],
    reckless: ['その賭けっぷり、嫌いじゃありませんでした。また来てください。', '高く積んだグラスほど、きれいに砕けるんです。'],
  },
  result: ['お疲れさまでした。……次は、もう少し勝てますよ。', '悪くない夜でした。少しだけ、ね。', '勝ち越しまで、あと一歩でしたね。'],
  clear: ['勝ち越しですね。……今夜はあなたの勝ちです。', 'お見事です、{name}様。チップをお受け取りください。'],
  perfect: ['全勝……。ラウンジ中が拍手していますよ。', 'パーフェクト。……私、何か間違えましたか？', 'おめでとうございます、{name}様。完璧な夜です。乾杯しましょう。'],
  cheatCaught: ['……見えていましたか。失礼、指が滑りました。', 'ふふ。よく見ていますね。お詫びに、これを。'],
  trick: {
    peek: '……覗き見は趣味が悪いですよ。',
    reverse: '小さな数字がお好きなんですね。',
    swap: '手癖の悪いお客様。',
    double: '2倍。いい度胸です。',
    lastcall: 'ラストコール……今夜はもう注げませんね。',
    mirror: '結果を塗り替える鏡なんて、ずるいですね。',
  },
  aggressive: 'ノアの目つきが変わった。',
  rescue: ['チップが尽きましたか。……夢を見る権利だけは、差し上げます。', 'どうぞ、再起のチップです。返さなくていいですよ。……今夜は。'],
  talk: [
    'このラウンジは「21階建てのビル」の1階なんです。屋上からの景色は、とてもきれいですよ。',
    '勝負の前のお客様の顔を見るのが好きなんです。みんな、子どもみたいな目をしますから。',
    'このグラス？ 中身は秘密です。……勝ち越したら、教えてあげてもいいですよ。',
    'この角？ ……生まれつきです。触らないでくださいね。',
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
  if (key === 'course') return pick(L[sub] || L[5]);
  if (key === 'roundStart') {
    const { turn = 0, n = 1, wins = 0 } = sub || {};
    return pick(L[turn === 0 ? 'first' : turn === n - 1 ? 'last' : wins >= 3 ? 'hot' : 'mid']);
  }
  if (key === 'trick') return L[sub];
  if (typeof L === 'string') return L;
  return pick(L);
}

export function nextTalk() {
  const t = LINES.talk[S.talkIndex % LINES.talk.length];
  S.talkIndex++;
  return named(t);
}

// 屋上テラスでの会話（章ごと）。need = 必要な勝ち越し回数
export const ROOF_CHAPTERS = [
  { need: 0, text: [
    'あら……ここまで来たんですね。休憩中のディーラーに話しかけるお客様は、珍しい。',
    'ここから見える街のネオン、好きなんです。どの光も、誰かの夢みたいで。',
  ] },
  { need: 1, text: [
    '……私も昔は、あのテーブルの向こう側にいました。お客様として。',
    '当時のルールは今と違いました。「何連勝するか」を宣言して、1敗ですべてを失う。',
    '毎晩通って、毎晩夢を宣言して。……今のあなたみたいに、目を輝かせて。',
  ] },
  { need: 2, text: [
    '私が宣言したのは、7連勝。6勝目までは、本当に夢みたいでした。',
    '7戦目。最後の一枚で22。……グラスが割れる音って、自分の中からも聞こえるんですね。',
    'これ、あげます。私が最後に使えなかったカードです。',
  ], gift: 'lastcall' },
  { need: 3, text: [
    'あの夜の負けで、私はオーナーに大きな借りを作りました。だから今は、ここで配っています。',
    'お客様が勝ちすぎると、オーナーから合図が来るんです。「底から抜け」って。……知っていましたか？',
    '今のルール——何ターンで何回勝てるか——に変わったのも、私の事件のあとです。「一度で壊れる客は、長持ちしない」って。',
  ] },
  { need: 5, text: [
    '決めました。あなたには、もうイカサマはしません。',
    '正々堂々、{name}様の夢を壊してあげます。……だから、壊されないでくださいね。',
  ], fair: true },
];

// ---------- 立ち絵（SVG） ----------
// expr: calm | smile | smirk | surprised | sad
// ふわふわに波打つ桃色のロングヘア（毛先は淡いラベンダー）、金の輪をはめた小さな黒い角、
// 赤紫の瞳にひし形のハイライト、目の下にひし形のほくろ。黒×グレーのゴシックなディーラー服に大きなリボン。
// 片手にカクテルグラス。右耳（画面の右）だけ髪をかけて、三日月のイヤリング（癖のヒント）。
let pid = 0;

const EXPR = {
  calm:      { l: { open: 0.86 }, r: { open: 0.86 }, brow: [0, 0, 0, 0], mouth: 'M93 146.5 Q100 151.5 107 146' },
  smile:     { l: { closed: true }, r: { closed: true }, brow: [-1.5, 0, -1.5, 0], mouth: 'open', blush: 0.5 },
  smirk:     { l: { open: 0.62 }, r: { open: 0.95 }, brow: [1.5, 1, -2.5, -1], mouth: 'M92 148 Q100 150.5 109 143.5', fang: true },
  surprised: { l: { open: 1.15, iris: 7.4 }, r: { open: 1.15, iris: 7.4 }, brow: [-5, -3, -5, -3], mouth: 'o' },
  sad:       { l: { open: 0.72, look: 1.6 }, r: { open: 0.72, look: 1.6 }, brow: [2, -4, 2, -4], mouth: 'M93 150 Q100 146.5 107 150' },
};

// side: -1 = 画面の左の目、1 = 右の目（外側の端がどちらにあるか）
function eye(cx, cy, side, o, u) {
  const out = cx + side * 12.5, inn = cx - side * 10.5;
  if (o.closed) {
    return `<path d="M${inn} ${cy + 1} Q${cx} ${cy - 7} ${out} ${cy + 1}" stroke="#3a0f2e" stroke-width="3" fill="none" stroke-linecap="round"/>
      <path d="M${out} ${cy + 1} l${side * 4} -3 M${out - side * 2.5} ${cy - 2} l${side * 3.5} -3.4" stroke="#3a0f2e" stroke-width="2" stroke-linecap="round"/>`;
  }
  const op = o.open, top = cy - 13.5 * op, ir = o.iris || 8.2, look = o.look || 0;
  const sclera = `M${inn} ${cy + 2} Q${cx + side} ${top} ${out} ${cy} Q${cx} ${cy + 9} ${inn} ${cy + 2} Z`;
  const id = `ne${u}${side < 0 ? 'l' : 'r'}`;
  const hx = cx - 2.6, hy = cy - 2.6 + look;
  return `
    <path d="M${inn} ${cy - 1.5} Q${cx + side} ${top - 3.5} ${out + side * 1.5} ${cy - 2.5}" stroke="#ff7ab6" stroke-width="5" fill="none" stroke-linecap="round" opacity=".28"/>
    <clipPath id="${id}"><path d="${sclera}"/></clipPath>
    <path d="${sclera}" fill="#fffafd"/>
    <g clip-path="url(#${id})">
      <ellipse cx="${cx + side * 0.6}" cy="${cy + 1 + look}" rx="${ir * 0.9}" ry="${ir}" fill="url(#nir${u})"/>
      <ellipse cx="${cx + side * 0.6}" cy="${cy + 1.6 + look}" rx="${ir * 0.36}" ry="${ir * 0.5}" fill="#2b0420"/>
      <path d="M${hx} ${hy - 3.2} l2.2 3.2 -2.2 3.2 -2.2 -3.2z" fill="#fff"/>
      <circle cx="${cx + 3}" cy="${cy + 4.2 + look}" r="1.1" fill="#fff" opacity=".9"/>
      <path d="M${cx - ir * 0.7} ${cy + 5 + look} Q${cx} ${cy + 9 + look} ${cx + ir * 0.7} ${cy + 5 + look}" stroke="#ffd0e6" stroke-width="1.4" fill="none" opacity=".7"/>
      <path d="M${inn} ${cy - 3} Q${cx} ${top + 1} ${out} ${cy - 3}" stroke="#6d1450" stroke-width="3.4" fill="none" opacity=".3"/>
    </g>
    <path d="M${inn} ${cy + 2} Q${cx + side} ${top} ${out} ${cy}" stroke="#3a0f2e" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M${out} ${cy} l${side * 4.6} -3 M${out - side * 2.2} ${cy - 2.8} l${side * 4} -4 M${out - side * 5} ${cy - 5} l${side * 2.6} -4" stroke="#3a0f2e" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M${out - side * 1} ${cy + 1.8} Q${cx} ${cy + 8} ${inn + side * 3} ${cy + 3.8}" stroke="#9a5a7c" stroke-width=".9" fill="none" opacity=".7"/>`;
}

// 片側の角（金の輪つき）。side: -1 = 画面の左、1 = 右
function horn(side, u) {
  const x = (v) => 100 + side * (v - 100);
  return `<path d="M${x(77)} 64 C${x(70)} 57 ${x(64)} 47 ${x(65)} 33 C${x(70)} 43 ${x(79)} 50 ${x(90)} 56 Z" fill="url(#nhorn${u})" stroke="#1a1422" stroke-width="1"/>
    <path d="M${x(68)} 42 C${x(70)} 48 ${x(74)} 53 ${x(80)} 57" stroke="#8e84a3" stroke-width="1.2" fill="none" opacity=".6"/>
    <path d="M${x(70.5)} 55.5 Q${x(76)} 54 ${x(81.5)} 50" stroke="url(#ngold${u})" stroke-width="3.2" fill="none" stroke-linecap="round"/>`;
}

export function portrait(expr = 'calm', { touch = false } = {}) {
  const u = ++pid;
  const E = EXPR[expr] || EXPR.calm;
  const b = E.brow;
  const brows = `M74 ${100 + b[0]} Q84 ${95 + b[1]} 94 ${98.5 + b[1] * 0.4} M106 ${98.5 + b[3] * 0.4} Q116 ${95 + b[3]} 126 ${100 + b[2]}`;
  let mouth;
  if (E.mouth === 'o') {
    mouth = '<ellipse cx="100" cy="148" rx="3.4" ry="4.2" fill="#8e1f4f"/><ellipse cx="100" cy="149.6" rx="2" ry="1.7" fill="#f07aa6"/>';
  } else if (E.mouth === 'open') {
    mouth = `<path d="M90.5 144.5 Q100 157 109.5 144.5 Q100 147.5 90.5 144.5 Z" fill="#8e1f4f"/>
      <path d="M95 151.5 Q100 155.6 105 151.5 Q100 149.6 95 151.5 Z" fill="#f07aa6"/>
      <path d="M103.5 145.6 l1.5 2.8 1.3 -3.1z" fill="#fff"/>`;
  } else {
    mouth = `<path d="${E.mouth}" stroke="#a83a6b" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      ${E.fang ? '<path d="M103 147.4 l1.5 3 1.4 -3.4z" fill="#fff" stroke="#a83a6b" stroke-width=".5"/>' : '<path d="M97 151.2 Q100 152.6 103 151.2" stroke="#f0a9c3" stroke-width="1.2" fill="none" stroke-linecap="round" opacity=".8"/>'}`;
  }
  const blush = E.blush || 0.3;
  return `<svg class="noa-svg" viewBox="0 0 200 240" role="img" aria-label="ディーラーのノア">
  <defs>
    <radialGradient id="nbg${u}" cx="50%" cy="38%" r="72%"><stop offset="0" stop-color="#6b2fa8"/><stop offset=".55" stop-color="#2e1052"/><stop offset="1" stop-color="#12071f"/></radialGradient>
    <linearGradient id="nhair${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb6d3"/><stop offset=".4" stop-color="#f784b2"/><stop offset=".78" stop-color="#f59cc4"/><stop offset="1" stop-color="#ead6ff"/></linearGradient>
    <linearGradient id="nhb${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2659b"/><stop offset=".7" stop-color="#d9789f"/><stop offset="1" stop-color="#cdb4ef"/></linearGradient>
    <linearGradient id="nskin${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0ea"/><stop offset=".7" stop-color="#fbdcd2"/><stop offset="1" stop-color="#f0c4b6"/></linearGradient>
    <linearGradient id="nir${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a0b3e"/><stop offset=".5" stop-color="#d23c8c"/><stop offset="1" stop-color="#ffb3d8"/></linearGradient>
    <linearGradient id="nhorn${u}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#2a2333"/><stop offset="1" stop-color="#5c536e"/></linearGradient>
    <linearGradient id="nblouse${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9d2e6"/><stop offset="1" stop-color="#9c92ad"/></linearGradient>
    <linearGradient id="ndrink${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9fcf"/><stop offset="1" stop-color="#c0307a"/></linearGradient>
    <linearGradient id="ngold${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1c2"/><stop offset=".5" stop-color="#e6bd5c"/><stop offset="1" stop-color="#a87a22"/></linearGradient>
  </defs>
  <rect width="200" height="240" fill="url(#nbg${u})"/>
  <path d="M30 0 L100 70 L170 0 M0 40 L100 140 L200 40" stroke="#e9d5ff" stroke-opacity=".1" fill="none"/>
  <circle cx="100" cy="104" r="80" fill="none" stroke="#e9d5ff" stroke-opacity=".08"/>
  <!-- 後ろ髪：大きく波打つロング -->
  <path d="M100 42 C70 42 52 58 50 80 C38 96 42 112 37 128 C30 146 42 158 34 176 C26 194 40 206 30 224 C27 231 28 236 25 240 L175 240 C172 236 173 231 170 224 C160 206 174 194 166 176 C158 158 170 146 163 128 C158 112 162 96 150 80 C148 58 130 42 100 42 Z" fill="url(#nhb${u})"/>
  <path d="M46 120 C40 140 50 154 44 172 M154 120 C160 140 150 154 156 172 M40 196 C46 208 38 220 40 232 M160 196 C154 208 162 220 160 232" stroke="#c24f86" stroke-width="1.4" fill="none" opacity=".55"/>
  ${horn(-1, u)}${horn(1, u)}
  <!-- 首とチョーカー -->
  <path d="M88 148 L88 190 L112 190 L112 148 Z" fill="#f2cfc1"/>
  <path d="M88 152 Q100 168 112 152 L112 160 Q100 174 88 160 Z" fill="#d29d8c" opacity=".5"/>
  <path d="M87 171 H113 V178 H87 Z" fill="#17101f"/>
  <path d="M100 172.5 l3.2 3.6 -3.2 3.6 -3.2 -3.6z" fill="#ff6fae" stroke="#fff" stroke-width=".6"/>
  <!-- 服：黒のケープ襟、グレーのブラウス、黒のコルセット -->
  <path d="M10 240 C14 206 40 190 70 184 L100 200 L130 184 C160 190 186 206 190 240 Z" fill="#1b1424"/>
  <path d="M80 186 Q100 197 120 186 L127 240 L73 240 Z" fill="url(#nblouse${u})"/>
  <path d="M100 200 V240" stroke="#7d7290" stroke-width="1"/>
  <circle cx="100" cy="214" r="1.8" fill="#2a2235"/><circle cx="100" cy="225" r="1.8" fill="#2a2235"/>
  <path d="M74 226 Q100 233 126 226 L129 240 L71 240 Z" fill="#120c19"/>
  <path d="M100 229.5 l3.4 4.2 -3.4 4.2 -3.4 -4.2z" fill="url(#ngold${u})"/>
  <path d="M70 184 C54 190 42 204 36 224 C52 218 68 214 84 212 C80 204 76 194 70 184 Z M130 184 C146 190 158 204 164 224 C148 218 132 214 116 212 C120 204 124 194 130 184 Z" fill="#0f0a16" stroke="#c9a8ff" stroke-width="1.2" stroke-opacity=".55"/>
  <path d="M52 208 c0 -3 4 -3 4 0 c0 -3 4 -3 4 0 c0 3 -4 5 -4 7 c0 -2 -4 -4 -4 -7z M144 206 l3 3.6 -3 3.6 -3 -3.6z" fill="url(#ngold${u})" opacity=".85"/>
  <!-- 大きなリボン -->
  <path d="M100 193 C90 181 74 183 76 194 C78 204 92 201 100 196 Z M100 193 C110 181 126 183 124 194 C122 204 108 201 100 196 Z" fill="#0d0912" stroke="#3a2d4b" stroke-width="1"/>
  <path d="M97 197 L89 220 L95 216 L99 222 Z M103 197 L111 220 L105 216 L101 222 Z" fill="#0d0912" stroke="#3a2d4b" stroke-width=".8"/>
  <circle cx="100" cy="194.5" r="4.2" fill="#17101f" stroke="#ff6fae" stroke-width="1.2"/>
  <!-- 耳と顔 -->
  <ellipse cx="135.5" cy="113" rx="5" ry="9" fill="#f6d3c6"/>
  <path d="M134 108 q3 4 0 9" stroke="#d9a796" stroke-width="1.2" fill="none"/>
  <path d="M66 104 C66 134 78 156 100 166 C122 156 134 134 134 104 C134 76 120 62 100 62 C80 62 66 76 66 104 Z" fill="url(#nskin${u})"/>
  <ellipse cx="78" cy="132" rx="9" ry="4.6" fill="#ff7fb3" opacity="${blush}"/>
  <ellipse cx="122" cy="132" rx="9" ry="4.6" fill="#ff7fb3" opacity="${blush}"/>
  <path d="M73 131 l2.4 -3 M77 131.5 l2.4 -3 M81 132 l2.4 -3 M117 132 l2.4 -3 M121 131.5 l2.4 -3 M125 131 l2.4 -3" stroke="#ff5a9a" stroke-width="1" stroke-linecap="round" opacity="${blush + 0.15}"/>
  ${eye(84, 113, -1, E.l, u)}
  ${eye(116, 113, 1, E.r, u)}
  <path d="${brows}" stroke="#c25389" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  <path d="M100.5 124 Q98.8 129.5 101.2 131.6" stroke="#d6a493" stroke-width="1.2" fill="none" stroke-linecap="round"/>
  <path d="M124.6 123.6 l1.7 2.3 -1.7 2.3 -1.7 -2.3z" fill="#b56bff"/>
  ${mouth}
  <!-- 前髪とサイドの髪 -->
  <path d="M64 104 C59 72 77 49 102 47 C128 47 143 67 138 98 C134 92 130 86 124 82 C126 92 122 100 115 105 C113 95 109 87 103 82 C103 93 97 101 89 105 C91 95 89 87 85 82 C81 93 75 100 64 104 Z" fill="url(#nhair${u})"/>
  <path d="M66 92 C57 118 61 140 56 160 C51 180 60 196 53 216 C64 208 71 192 69 172 C67 152 73 128 71 102 Z" fill="url(#nhair${u})"/>
  <path d="M133 120 C140 140 137 160 143 180 C147 196 141 207 146 220 C135 211 131 195 131 177 C131 159 127 140 129 124 Z" fill="url(#nhair${u})"/>
  <path d="M131 87 C138 92 141 100 138 107" stroke="url(#nhair${u})" stroke-width="5" fill="none" stroke-linecap="round"/>
  <path d="M100 47 C96 39 98 33 105 29 C103 37 105 43 109 47" fill="url(#nhair${u})"/>
  <path d="M79 60 Q88 54.5 97 53.5 M107 53.5 Q116 54.5 123 59" stroke="#fff" stroke-width="3" fill="none" opacity=".45" stroke-linecap="round"/>
  <path d="M100 56 Q94 70 89 84 M115 58 Q119 72 115 88 M86 62 Q80 75 76 86 M62 116 Q58 136 62 156 M137 130 Q140 152 141 172" stroke="#d65a92" stroke-width="1" fill="none" opacity=".7"/>
  <path d="M137 121 L138 123" stroke="#a87a22" stroke-width="1.2"/>
  <g class="earring ${touch ? 'touch' : ''}" transform="translate(138.5 131)">
    <path d="M0 -8.5 a8.5 8.5 0 1 0 6.6 13.6 a6.6 6.6 0 1 1 -6.6 -13.6z" fill="url(#ngold${u})" stroke="#8a6a1f" stroke-width=".8"/>
    <circle cx="0" cy="-9.4" r="1.5" fill="#f3d58a"/>
  </g>
  <!-- カクテルグラスを持つ手 -->
  <path d="M14 240 C20 216 32 196 44 180 L64 186 C56 204 48 222 46 240 Z" fill="#1b1424"/>
  <path d="M44 178 C48 182 58 186 65 186 L62 192 C54 191 46 188 41 184 Z" fill="#c9b8e0" stroke="#8f7fae" stroke-width=".7"/>
  <path d="M36.5 127 L71.5 127 L55.6 149.5 L52.4 149.5 Z" fill="#f6ecff" fill-opacity=".18" stroke="#f6ecff" stroke-width="1.2" stroke-opacity=".85"/>
  <path d="M40 130.5 L68 130.5 L55.2 148 L52.8 148 Z" fill="url(#ndrink${u})" opacity=".92"/>
  <path d="M43 132 L50 132" stroke="#fff" stroke-width="1.2" opacity=".7" stroke-linecap="round"/>
  <path d="M54 149.5 V166" stroke="#f6ecff" stroke-width="1.8" opacity=".85"/>
  <path d="M64 126 q2 -7 7 -9" stroke="#6b3a24" stroke-width="1" fill="none"/><circle cx="64" cy="127.5" r="3" fill="#d41d4f"/><circle cx="63" cy="126.4" r=".9" fill="#fff" opacity=".7"/>
  <path d="M46 159 C46 155 50 154 53 156 L60 157 C63 157 64.5 160 62.5 162 L63.5 165 C64.5 168 61.5 170 58.5 169.5 L59.5 172 C60 175 57 176 54 175 L48 175 C44.5 175 43 171 44 168 C42.5 165 43.5 161 46 159 Z" fill="#f7d6c9" stroke="#d6a493" stroke-width=".8"/>
  <path d="M50 160.5 L59 161.5 M49 165 L60 166 M48.5 169.5 L58 170.5" stroke="#d9ad9b" stroke-width=".8"/>
  ${touch ? `<path d="M145.5 160 C141 150 139.5 141 140.5 133.5 C141 129 143.6 127 145.6 128.4 C147 126.6 149.6 127.4 149.8 130.4 L151.6 143 C153.4 148 155.6 153 157.5 161 Z" fill="#f7d6c9" stroke="#d6a493" stroke-width=".8"/>
    <path d="M144.6 129.2 L145.4 140 M148.6 130 L149.6 141" stroke="#d9ad9b" stroke-width=".8" fill="none"/>
    <path d="M200 240 C190 212 172 184 157.5 161 L145.5 160 C149 184 158 214 164 240 Z" fill="#1b1424"/>
    <path d="M144 158 C148 162 154 163 159 161 L160 167 C154 169 147 167 143 164 Z" fill="#c9b8e0" stroke="#8f7fae" stroke-width=".7"/>` : ''}
</svg>`;
}
