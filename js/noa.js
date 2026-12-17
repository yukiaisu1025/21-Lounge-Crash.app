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

export const NAME = 'ノア';

const LINES = {
  greet: {
    new: ['いらっしゃいませ。21 LOUNGE へようこそ。……夢の値段、払えますか？', '初めてのお客様ですね。ルールは簡単です。21を目指して、夢を宣言するだけ。'],
    safe: ['また手堅く稼ぎに来たんですね。……嫌いじゃありませんよ、そういう人。', '慎重なお客様。退屈なほどに、ね。'],
    balanced: ['今夜はどんな夢を見ますか？', 'あなたの勝負勘、少しずつ見えてきました。'],
    reckless: ['来ましたね、夢追い人さん。今夜はどこまで行くつもりですか？', 'その目……また高い夢を宣言する気ですね。'],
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
  winHigh: ['まだ続けるんですね。……その顔、好きですよ。', 'ここまで来た人は、久しぶりです。'],
  just21: ['ジャスト21……見事です。', 'ぴったり21。カードに愛されていますね。'],
  push: ['引き分け。夢は保留です。', '同点。……もう一度、配り直しましょう。'],
  noaWin: ['私の勝ちです。', '……残念でした。'],
  crash: {
    new: ['クラッシュ。夢はここまでです。……またいらしてください。'],
    safe: ['珍しいですね、あなたが崩れるなんて。', '慎重な人ほど、崩れた音は大きいんですよ。'],
    balanced: ['クラッシュ。……でも、悪くない勝負でした。', '夢は砕けました。また、組み立てましょう。'],
    reckless: ['その夢、嫌いじゃありませんでした。また来てください。', '高く積んだグラスほど、きれいに砕けるんです。'],
  },
  dream: ['ドリーム達成。……今夜はあなたの勝ちです。', 'おめでとうございます。夢を、叶えましたね。', '……見事です。ラウンジ中が拍手していますよ。'],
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
  return t;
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
    '正々堂々、あなたの夢を壊してあげます。……だから、壊されないでくださいね。',
  ], fair: true },
];

// ---------- 立ち絵（SVG） ----------
// expr: calm | smile | smirk | surprised | sad
export function portrait(expr = 'calm', { touch = false } = {}) {
  const eyes = {
    calm: `<path d="M74 118 q10 -8 20 0 q-10 6 -20 0z" fill="#fff"/><circle cx="84" cy="117.5" r="4.6" fill="#7a2fd0"/><circle cx="85.5" cy="116" r="1.4" fill="#fff"/>
           <path d="M106 118 q10 -8 20 0 q-10 6 -20 0z" fill="#fff"/><circle cx="116" cy="117.5" r="4.6" fill="#7a2fd0"/><circle cx="117.5" cy="116" r="1.4" fill="#fff"/>
           <path d="M72 117 q12 -11 24 -1 M104 116 q12 -10 24 1" stroke="#2b1636" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
    smile: `<path d="M74 119 q10 -9 20 0 M106 119 q10 -9 20 0" stroke="#2b1636" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
    smirk: `<path d="M74 119 q10 -6 20 0 q-10 4 -20 0z" fill="#fff"/><circle cx="85" cy="118.5" r="4" fill="#7a2fd0"/>
            <path d="M106 118 q10 -8 20 0 q-10 6 -20 0z" fill="#fff"/><circle cx="116" cy="117.5" r="4.6" fill="#7a2fd0"/><circle cx="117.5" cy="116" r="1.4" fill="#fff"/>
            <path d="M72 118 q12 -7 24 0 M104 116 q12 -10 24 1" stroke="#2b1636" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
    surprised: `<ellipse cx="84" cy="117" rx="9" ry="7" fill="#fff"/><circle cx="84" cy="117" r="4.2" fill="#7a2fd0"/>
                <ellipse cx="116" cy="117" rx="9" ry="7" fill="#fff"/><circle cx="116" cy="117" r="4.2" fill="#7a2fd0"/>
                <path d="M73 112 q11 -9 22 -1 M105 111 q11 -8 22 1" stroke="#2b1636" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
    sad: `<path d="M74 119 q10 -5 20 0 q-10 5 -20 0z" fill="#fff"/><circle cx="84" cy="119" r="3.8" fill="#7a2fd0"/>
          <path d="M106 119 q10 -5 20 0 q-10 5 -20 0z" fill="#fff"/><circle cx="116" cy="119" r="3.8" fill="#7a2fd0"/>
          <path d="M72 118 q12 -6 24 1 M104 119 q12 -7 24 -1" stroke="#2b1636" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
  }[expr] || '';
  const brows = {
    calm: 'M74 104 q10 -5 20 -1 M106 103 q10 -4 20 1',
    smile: 'M74 103 q10 -6 20 -1 M106 102 q10 -5 20 1',
    smirk: 'M74 106 q10 -3 20 -2 M106 101 q10 -6 20 0',
    surprised: 'M74 99 q10 -7 20 -2 M106 97 q10 -5 20 2',
    sad: 'M74 106 q10 -1 20 -6 M106 100 q10 5 20 6',
  }[expr];
  const mouth = {
    calm: 'M92 146 q8 3 16 0',
    smile: 'M90 144 q10 8 20 0',
    smirk: 'M91 146 q9 2 18 -4',
    surprised: 'M96 146 q4 -3 8 0 q-4 5 -8 0',
    sad: 'M91 148 q9 -4 18 0',
  }[expr];
  return `<svg class="noa-svg" viewBox="0 0 200 240" role="img" aria-label="ディーラーのノア">
  <defs>
    <radialGradient id="nbg" cx="50%" cy="40%" r="70%"><stop offset="0" stop-color="#5b2a8c"/><stop offset="1" stop-color="#140a22"/></radialGradient>
    <linearGradient id="nhair" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f1ff"/><stop offset="1" stop-color="#a9a3c4"/></linearGradient>
    <linearGradient id="nskin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6e3d8"/><stop offset="1" stop-color="#e8c8b8"/></linearGradient>
  </defs>
  <rect width="200" height="240" fill="url(#nbg)"/>
  <path d="M30 0 L100 70 L170 0 M0 40 L100 140 L200 40" stroke="#f3d58a" stroke-opacity=".12" fill="none"/>
  <path d="M42 112 Q38 52 100 46 Q162 52 158 112 L160 168 Q140 176 132 160 L68 160 Q60 176 40 168 Z" fill="url(#nhair)"/>
  <path d="M86 150 h28 v34 h-28z" fill="#e6c4b3"/>
  <path d="M10 240 Q16 192 62 180 L100 200 L138 180 Q184 192 190 240 Z" fill="#17121f"/>
  <path d="M84 182 L100 214 L116 182 L108 180 L100 194 L92 180 Z" fill="#f4f0fa"/>
  <path d="M62 180 L100 236 L138 180" stroke="#f3d58a" stroke-width="2.2" fill="none"/>
  <path d="M96 200 l4 -6 l4 6 l-4 6z" fill="#b56bff"/>
  <path d="M60 196 l10 6 M140 196 l-10 6 M56 212 l12 6 M144 212 l-12 6" stroke="#f3d58a" stroke-opacity=".7" stroke-width="1.6"/>
  <ellipse cx="100" cy="116" rx="38" ry="46" fill="url(#nskin)"/>
  <path d="M74 112 q10 -10 20 -2 M106 110 q10 -8 20 2" stroke="#b56bff" stroke-opacity=".35" stroke-width="7" fill="none" stroke-linecap="round"/>
  ${eyes}
  <path d="${brows}" stroke="#cfc8e6" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  <circle cx="126" cy="134" r="1.3" fill="#5b3a4a"/>
  <path d="M100 128 q-2 8 2 10" stroke="#d2a896" stroke-width="1.6" fill="none" stroke-linecap="round"/>
  <path d="${mouth}" stroke="#a8436b" stroke-width="2.6" fill="${expr === 'surprised' ? '#a8436b' : 'none'}" stroke-linecap="round"/>
  <path d="M60 104 Q64 58 104 58 Q146 60 142 98 Q126 74 104 80 Q96 92 74 96 Q66 98 60 104 Z" fill="url(#nhair)"/>
  <path d="M60 100 Q58 132 64 160 L54 158 Q46 124 52 96 Z M140 96 Q146 128 138 160 L148 158 Q156 122 148 92 Z" fill="url(#nhair)"/>
  <g class="earring ${touch ? 'touch' : ''}" transform="translate(56 150)">
    <path d="M0 -10 a10 10 0 1 0 8 16 a8 8 0 1 1 -8 -16z" fill="#f3d58a" stroke="#8a6a1f" stroke-width="1"/>
    <circle cx="0" cy="-12" r="1.6" fill="#f3d58a"/>
  </g>
  ${touch ? '<path d="M30 240 Q28 196 48 162 Q56 152 64 158 Q60 170 56 182 Q46 214 50 240Z" fill="#e8c8b8" stroke="#c9a492" stroke-width="1"/>' : ''}
</svg>`;
}
