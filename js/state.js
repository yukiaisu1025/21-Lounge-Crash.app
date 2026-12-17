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
    sets: 0, dreams: 0, crashes: 0, rounds: 0, wins: 0, losses: 0, pushes: 0,
    just21: 0, bestStreak: 0, bestDream: 0, biggestPayout: 0, cheatsCaught: 0,
    rescues: 0, targetSum: 0,
  },
  settings: { bgm: 0.55, sfx: 0.8, style: 'lofi', sens: 1 },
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

export function resetSave() {
  const f = fresh();
  for (const k of Object.keys(S)) delete S[k];
  Object.assign(S, f);
  save();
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

// プレイスタイル（宣言した目標連勝数の平均で判定）
export function playStyle() {
  if (S.stats.sets < 2) return 'new';
  const avg = S.stats.targetSum / S.stats.sets;
  if (avg <= 2) return 'safe';
  if (avg >= 4) return 'reckless';
  return 'balanced';
}

export const STYLE_LABEL = {
  new: 'まだ見えない',
  safe: '堅実派',
  balanced: '勝負師',
  reckless: '無謀な夢追い人',
};
