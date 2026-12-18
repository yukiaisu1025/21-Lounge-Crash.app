// ゲームデータ（数値・テキスト）。バランス調整はこのファイルで行う。

export const VERSION = 'Dev1.0.0';
export const PUBLISHER = 'YUKIGROUP';
export const TERMS_VERSION = '2026-12-17';   // 利用規約を変えたら日付を更新（もう一度同意を求める）
export const NAME_MAX = 10;

export const MIN_BET = 10;
export const MAX_LOADOUT = 3;          // 1回の勝負に持ち込めるトリックカードの上限
export const START_CHIPS = 300;
export const RESCUE_CHIPS = 100;       // チップが尽きたときにノアがくれる再起チップ
export const JUST21_BONUS = 0.2;       // ジャスト21で勝つたびに、最後の配当倍率に +0.2

// ---------- 勝負のルール：「n ターンで何回勝てるか」 ----------
// ターン数（コース）を選んでチップを賭け、決めたターン数だけ 21 で勝負する。
// 最後に「勝った回数」で配当倍率が決まる（賭け金 × 倍率 が戻ってくる）。
export const COURSES = [3, 5, 10, 15];
export const COURSE_TIME = { 3: '約1分', 5: '約2分', 10: '約4分', 15: '約6分' };
const CURVE = { 3: 4, 5: 4.6, 10: 5.2, 15: 5.4 };       // 勝率の2乗 × この値（勝ち越すと賭け金より増える）
const PERFECT = { 3: 4, 5: 8, 10: 30, 15: 100 };        // 全勝したときの倍率
export function payMult(n, w) {
  if (w >= n) return PERFECT[n];
  const m = CURVE[n] * (w / n) ** 2;
  return m < 0.1 ? 0 : Math.round(m * 10) / 10;
}
// 獲得メダル：勝った数だけ。全勝ならさらにターン数ぶん
export const medalsFor = (n, w) => w + (w >= n ? n : 0);

export const RHYTHM_WINS = 3;          // この勝負で3勝すると、ノアは17でも引くようになる
// イカサマ（ボトムディール）の発生条件：5ターン以上の勝負で、こちらが2勝以上しているとき
export const CHEAT = { minTurns: 5, minWins: 2, chance: 0.3 };

export const TRICKS = {
  peek:     { name: 'ピーク・グラス',     glyph: '◎', color: '#b56bff', price: 60,
              desc: 'ノアが伏せている1枚目のカードを透視する。' },
  reverse:  { name: 'リバース・ドロー',   glyph: '↓', color: '#ff7bc0', price: 80,
              desc: '次に山札から引くカードを「1〜3」の小さい数字（A・2・3）に限定する。' },
  swap:     { name: 'スワップ・ハンド',   glyph: '⇄', color: '#3ee6f0', price: 100,
              desc: '自分が最後に引いたカードと、ノアの公開カードを強制的に入れ替える。' },
  double:   { name: 'ダブル・ダウン宣言', glyph: '×2', color: '#f3d58a', price: 120,
              desc: 'この勝負の賭け金を2倍にする（配当も2倍）。代わりに、このターンはあと1枚しか引けない。' },
  lastcall: { name: 'ラストコール',       glyph: '■', color: '#ff5a7a', price: 160, shop: 'owner',
              desc: 'このターン、ノアはもうカードを引けない。' },
  mirror:   { name: 'ミラー・チップ',     glyph: '◇', color: '#e8e4f0', price: 320, shop: 'roof',
              desc: 'このターンの結果を1段階よくする（負け → 引き分け、引き分け → 勝ち）。' },
};
export const TRICK_ORDER = ['peek', 'reverse', 'swap', 'double', 'lastcall', 'mirror'];

export const AREAS = {
  main:     { name: 'メインフロア', floor: '1F',  pass: 0 },
  basement: { name: '地下倉庫',     floor: 'B1',  pass: 400 },
  owner:    { name: 'オーナー室',   floor: '21F', pass: 1200 },
  roof:     { name: '屋上テラス',   floor: 'RF',  pass: 3000 },
};
export const AREA_ORDER = ['roof', 'owner', 'main', 'basement'];

// 手帳に載る手がかり。battle: true はカードバトル中の「観察メモ」に表示される
export const CLUES = {
  chase:   { battle: true, title: 'ノアの癖①「追い込み」',
             text: '合計16以下なら必ず引く。17以上でも、こちらの合計に負けていれば追ってくる。',
             where: 'メインフロア／過去の対戦記録' },
  earring: { battle: true, title: 'ノアの癖②「三日月のイヤリング」',
             text: '伏せ札が強い（10・J・Q・K・A）とき、無意識に三日月のイヤリングに触れる。',
             where: 'メインフロア／バーカウンターのメモ' },
  rhythm:  { battle: true, title: 'ノアの癖③「攻めのリズム」',
             text: 'その勝負でこちらが3勝すると、ノアは17でも引くようになる。',
             where: 'オーナー室／端末' },
  bottom:  { battle: true, title: 'イカサマ「ボトムディール」',
             text: '山札の底から都合のいいカードを抜く手口。手首が不自然に返った瞬間に指摘すれば無効にできる。',
             where: '地下倉庫／ノアの古い金庫' },
  d_purple:  { title: '金庫の数字・紫', text: '壁の落書き「紫 = 7」', where: 'メインフロア／監視カメラの死角' },
  d_blue:    { title: '金庫の数字・青', text: 'メモの裏「青 = 4」', where: 'メインフロア／バーカウンターのメモ' },
  d_pink:    { title: '金庫の数字・桃', text: '木箱のステンシル「桃 = 3」', where: '地下倉庫／桃色の木箱' },
  d_gold:    { title: '金庫の数字・金', text: '古いポスター「LUCKY 7」の金文字', where: '地下倉庫／古いポスター' },
  safe_rule: { title: '金庫の刻印', text: '「色の順に。紫・青・桃・金。合計は、もちろん21」', where: '地下倉庫／ノアの古い金庫' },
  menu:      { title: 'バーのメニュー', text: 'ヴァイオレット・クラッシュ（紫）／ゴールド・ラッシュ（金）／シアン・リバー（青）／ピンク・ネオン（桃）',
               where: 'メインフロア／バーの黒板' },
  plaque:    { title: '肖像画の銘板', text: '「我が鍵は、我が愛した一杯の名。その杯は、紫に輝く」', where: 'オーナー室／肖像画' },
};
export const TELL_ORDER = ['chase', 'earring', 'rhythm', 'bottom'];
export const NOTE_ORDER = ['d_purple', 'd_blue', 'd_pink', 'd_gold', 'safe_rule', 'menu', 'plaque'];

export const SAFE_CODE = [7, 4, 3, 7];
export const SAFE_COLORS = [
  { key: 'd_purple', name: '紫', color: '#b56bff' },
  { key: 'd_blue',   name: '青', color: '#3ee6f0' },
  { key: 'd_pink',   name: '桃', color: '#ff7bc0' },
  { key: 'd_gold',   name: '金', color: '#f3d58a' },
];

export const COCKTAILS = [
  { name: 'ゴールド・ラッシュ',     color: '#f3d58a' },
  { name: 'ヴァイオレット・クラッシュ', color: '#b56bff', owner: true },
  { name: 'シアン・リバー',         color: '#3ee6f0' },
  { name: 'ピンク・ネオン',         color: '#ff7bc0' },
  { name: 'ブラック・ジャック',     color: '#9a9aa8' },
  { name: 'ミッドナイト・21',       color: '#7f8cff' },
];
