// セーブデータ（ブラウザ／アプリ内の localStorage に保存）
import { START_CHIPS } from './data.js';

const KEY = 'lounge21crash.save.v1';

const fresh = () => ({
  v: 1,
  chips: START_CHIPS,
  medals: 0,
  tricks: { peek: 0, reverse: 0, swap: 0, double: 0, lastcall: 0, mirror: 0 },
  passes: { basement: false, owner: false, roof: false },
  clues: {},      // 手がかり id -> true
  found: {},      // 一度きりのアイテム・調べ済みフラグ
  safeOpen: false,
  terminalOpen: false,
  roofChapter: 0, // 屋上でノアと話した章
  noTrickery: false,
  talkIndex: 0,
  stats: {
    matches: 0,          // 勝負した回数
    clears: 0,           // 勝ち越した回数（配当が賭け金以上）
    perfects: 0,         // 全勝した回数
    crashes: 0,          // 1勝もできなかった回数
    best: { 3: 0, 5: 0, 10: 0, 15: 0 },   // ターン数ごとの最多勝利数（自己ベスト）
    rounds: 0, wins: 0, losses: 0, pushes: 0,
    just21: 0, biggestPayout: 0, cheatsCaught: 0, rescues: 0,
    betRatioSum: 0,      // 賭け金 ÷ 所持チップ の合計（プレイスタイルの判定用）
    sets: 0, dreams: 0,  // 旧ルール（連勝宣言）時代の記録。古いセーブとの互換のために残す
  },
  settings: { bgm: 0.55, sfx: 0.8, style: 'lofi', sens: 1, quality: 'auto' },
  profile: { name: '', memberNo: '', joined: '' },
  agreedTerms: '',      // 同意した利用規約の版（日付）
  tutorialDone: false,
  seenHelp: false,
  area: 'main',
});

function merge(base, d) {
  for (const k in d) {
    const v = d[k];
    if (v && typeof v === 'object' && !Array.isArray(v) && base[k] && typeof base[k] === 'object') merge(base[k], v);
    else base[k] = v;
  }
  return base;
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return merge(fresh(), JSON.parse(raw));
  } catch (e) { /* 保存できない環境でも遊べる */ }
  return fresh();
}

export const S = load();

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ }
}

// 最初から遊び直す。設定と利用規約への同意は残す
export function resetSave() {
  const keep = { settings: { ...S.settings }, agreedTerms: S.agreedTerms };
  const f = fresh();
  for (const k of Object.keys(S)) delete S[k];
  Object.assign(S, f, keep);
  save();
}

export const hasProgress = () =>
  !!(S.profile.name || S.stats.matches > 0 || S.stats.sets > 0 || S.medals > 0 || Object.keys(S.found).length > 0);

// 屋上でノアが心を開く進み具合：勝ち越した回数（旧ルールのドリーム達成も数える）
export const clearCount = () => S.stats.clears + S.stats.dreams;

export function ensureMemberNo() {
  if (!S.profile.memberNo) S.profile.memberNo = `0021-${String(Math.floor(1000 + Math.random() * 9000))}`;
  return S.profile.memberNo;
}

export function setName(name) {
  S.profile.name = name;
  ensureMemberNo();
  if (!S.profile.joined) S.profile.joined = new Date().toISOString().slice(0, 10);
  save();
}

// 名前の入力チェック（空・長すぎ・制御文字を弾く）
export function cleanName(raw, max) {
  const t = String(raw).replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim();
  return [...t].slice(0, max).join('');
}

export function addChips(n) {
  S.chips = Math.max(0, Math.floor(S.chips + n));
  save();
}

export function addTrick(id, n = 1) {
  S.tricks[id] = (S.tricks[id] || 0) + n;
  save();
}

export function hasClue(id) { return !!S.clues[id]; }

export function giveClue(id) {
  if (S.clues[id]) return false;
  S.clues[id] = true;
  save();
  return true;
}

// プレイスタイル（所持チップのうち、毎回どれくらい賭けるかで判定）
export function playStyle() {
  if (S.stats.matches < 2) return 'new';
  const avg = S.stats.betRatioSum / S.stats.matches;
  if (avg <= 0.2) return 'safe';
  if (avg >= 0.6) return 'reckless';
  return 'balanced';
}

export const STYLE_LABEL = {
  new: 'まだ見えない',
  safe: '堅実派',
  balanced: '勝負師',
  reckless: '一発勝負の夢追い人',
};
