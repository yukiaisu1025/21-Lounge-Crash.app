// 勝負の準備（ターン数・賭け金）と 21カードバトル
// ルール：決めたターン数のあいだに、ノアに何回勝てるか。最後に勝利数で配当が決まる。
import { S, save, playStyle } from './state.js';
import { TRICKS, TRICK_ORDER, MIN_BET, MAX_LOADOUT, JUST21_BONUS, CHEAT, TELL_ORDER, RESCUE_CHIPS,
  COURSES, COURSE_TIME, payMult, medalsFor, RHYTHM_WINS } from './data.js';
import * as audio from './audio.js';
import * as noa from './noa.js';
import { $, esc, fmt, openPanel, dialog, confirmBox, toast, refreshHUD, chipIcon, medalIcon, trickCardHTML } from './ui.js';

const SUITS = [
  { s: '◆', c: '#8b3df0' }, { s: '●', c: '#0aa5b5' }, { s: '▲', c: '#e0307f' }, { s: '★', c: '#b8871f' },
];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pick = (a) => a[Math.floor(Math.random() * a.length)];

let hooks = { onEnter() {}, onExit() {} };
export function setHooks(h) { hooks = { ...hooks, ...h }; }

let set = null;   // 1回の勝負（n ターン）
let R = null;     // 1ターン
let busy = false;
let root = null;
let last = { bet: 50, n: 5 };

// 今の勝利数での配当倍率（ジャスト21のボーナス込み）
const multNow = (m = set) => Math.round((payMult(m.n, m.wins) + m.just21s * JUST21_BONUS) * 100) / 100;
const fmtMult = (x) => `×${+x.toFixed(2)}`;

export const inBattle = () => !!root;

function newDeck() {
  const d = [];
  let id = 0;
  for (const su of SUITS) for (const r of RANKS) {
    d.push({ r, su, id: id++, v: r === 'A' ? 11 : 'JQK'.includes(r) ? 10 : +r });
  }
  for (let i = d.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [d[i], d[j]] = [d[j], d[i]];
  }
  return d;
}

export function total(hand) {
  let t = 0, a = 0;
  for (const c of hand) { t += c.v; if (c.r === 'A') a++; }
  while (t > 21 && a) { t -= 10; a--; }
  return { t, soft: a > 0 };
}

// ============ テーブルに話しかけたとき ============
export async function openTable() {
  const choice = await dialog({
    speaker: noa.NAME, portrait: noa.portrait('calm'), text: noa.line('greet'),
    choices: [
      { label: '勝負する', value: 'play', primary: true },
      { label: '話す', value: 'talk' },
      { label: '立ち去る', value: null },
    ],
  });
  if (choice === 'play') return openBet();
  if (choice === 'talk') {
    await dialog({ speaker: noa.NAME, portrait: noa.portrait('smirk'), text: noa.nextTalk() });
    save();
  }
}

// ============ 勝負の準備（ターン数と賭け金） ============
export async function openBet(fromBattle = false) {
  if (S.chips < MIN_BET) {
    await dialog({ speaker: noa.NAME, portrait: noa.portrait('smile'), text: [noa.line('rescue'), `再起チップ ${RESCUE_CHIPS} 枚を受け取った。`] });
    S.chips += RESCUE_CHIPS;
    S.stats.rescues++;
    save(); refreshHUD();
    audio.sfx.coins(5);
  }
  let bet = Math.max(MIN_BET, Math.min(last.bet, S.chips));
  let n = COURSES.includes(last.n) ? last.n : 5;
  let started = false;
  const load = {};
  const loadCount = () => Object.values(load).reduce((a, b) => a + b, 0);

  const p = openPanel(`
    <h2 class="ph">勝負の準備</h2>
    <p class="note bet-rule">決めたターン数のあいだに、ノアに<b>何回勝てるか</b>。最後に勝った回数で配当が決まる。</p>
    <div class="bet-grid">
      <section>
        <h3>ターン数</h3>
        <div class="courses">${COURSES.map((c) => `<button class="tgt" data-c="${c}"><b>${c}</b><small>ターン</small><em>${S.stats.best[c] ? `ベスト ${S.stats.best[c]}勝` : COURSE_TIME[c]}</em></button>`).join('')}</div>
      </section>
      <section>
        <h3>賭けるチップ</h3>
        <div class="bet-amt">
          <button class="btn round" data-b="-" aria-label="減らす">−</button>
          <output id="bet-v"></output>
          <button class="btn round" data-b="+" aria-label="増やす">＋</button>
        </div>
        <div class="presets">
          <button class="btn small" data-p="10">10</button><button class="btn small" data-p="50">50</button>
          <button class="btn small" data-p="100">100</button><button class="btn small" data-p="half">半分</button>
          <button class="btn small" data-p="all">オールイン</button>
        </div>
        <p class="note">所持 ${chipIcon}<b id="bet-have"></b></p>
      </section>
      <section class="full">
        <h3>勝った回数ごとの配当 <small>賭け金 × 倍率 が戻ってくる</small></h3>
        <div class="paytable" id="bet-pay"></div>
        <p class="note">ジャスト21で勝つたびに、倍率 +${JUST21_BONUS}。途中でやめると、残りのターンは負け扱い。</p>
      </section>
      <section class="full">
        <h3>持ち込むトリック <small id="bet-load"></small></h3>
        <div class="loadout" id="bet-tricks"></div>
      </section>
    </div>
    <div class="noa-say"><div class="mini-p">${noa.portrait('calm')}</div><p id="bet-noa"></p></div>
    <button class="btn primary big wide-btn" id="bet-go">勝負開始！</button>
  `, { cls: 'wide bet', onClose: () => { if (fromBattle && !started) hooks.onExit(); } });
  const el = p.el;

  const render = (talk = false) => {
    bet = Math.max(MIN_BET, Math.min(bet, S.chips));
    el.querySelector('#bet-v').textContent = fmt(bet);
    el.querySelector('#bet-have').textContent = fmt(S.chips);
    el.querySelectorAll('[data-c]').forEach((b) => b.classList.toggle('on', +b.dataset.c === n));
    el.querySelector('#bet-pay').innerHTML = Array.from({ length: n + 1 }, (_, w) => {
      const m = payMult(n, w);
      const cls = w === n ? 'perfect' : m >= 1 ? 'up' : m > 0 ? '' : 'zero';
      return `<div class="pt ${cls}"><span>${w === n ? '全勝' : `${w}勝`}</span><b>${fmtMult(m)}</b><small>${m ? fmt(Math.floor(bet * m)) : '—'}</small></div>`;
    }).join('');
    const owned = TRICK_ORDER.filter((id) => S.tricks[id] > 0);
    el.querySelector('#bet-load').textContent = `${loadCount()} / ${MAX_LOADOUT}`;
    el.querySelector('#bet-tricks').innerHTML = owned.length
      ? owned.map((id) => `<button class="lt ${load[id] ? 'on' : ''}" data-l="${id}" aria-label="${TRICKS[id].name}">
          ${trickCardHTML(id, null)}<span class="lt-k">${load[id] || 0} / ${S.tricks[id]}</span></button>`).join('')
      : '<p class="note">トリックカードを持っていない。バーのジンから買うか、ラウンジで探そう。</p>';
    if (talk) el.querySelector('#bet-noa').textContent = noa.line('course', n);
  };
  const step = () => (bet < 100 ? 10 : bet < 500 ? 50 : bet < 2000 ? 100 : 500);

  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-b],[data-p],[data-c],[data-l],#bet-go');
    if (!b) return;
    audio.sfx.click();
    if (b.dataset.b) {
      bet = b.dataset.b === '+' ? bet + step() : bet - (bet <= 100 ? 10 : step());
      bet = Math.round(bet / 10) * 10;
      audio.sfx.chip();
    } else if (b.dataset.p) {
      const v = b.dataset.p;
      bet = v === 'half' ? Math.floor(S.chips / 20) * 10 : v === 'all' ? S.chips : +v;
      audio.sfx.chip();
    } else if (b.dataset.c) {
      n = +b.dataset.c;
      render(true);
      return;
    } else if (b.dataset.l) {
      const id = b.dataset.l;
      const cur = load[id] || 0;
      if (cur < S.tricks[id] && loadCount() < MAX_LOADOUT) load[id] = cur + 1;
      else load[id] = 0;
    } else if (b.id === 'bet-go') {
      if (S.chips < MIN_BET) return;
      bet = Math.max(MIN_BET, Math.min(bet, S.chips));
      last = { bet, n };
      S.stats.betRatioSum += bet / S.chips;
      S.chips -= bet;
      S.stats.matches++;
      for (const id in load) S.tricks[id] -= load[id];
      save(); refreshHUD();
      set = { bet, n, turn: 0, wins: 0, results: [], just21s: 0, load: { ...load }, doubled: false, done: false };
      started = true;
      p.close();
      startBattle();
      return;
    }
    render();
  });
  el.querySelector('#bet-noa').textContent = noa.line('course', n);
  render();
}

// ============ バトル画面 ============
function startBattle() {
  if (!root) {
    root = document.createElement('div');
    root.id = 'battle';
    root.innerHTML = `
      <header class="b-top">
        <div class="b-info">
          <span>ターン <b id="b-turn"></b></span>
          <span>勝利 <b id="b-wins"></b></span>
          <span>配当 <b id="b-mult"></b></span>
          <span>賭け金 <b id="b-bet"></b></span>
          <span>所持 <b id="b-chips"></b></span>
        </div>
        <div class="pips" id="b-pips" aria-label="各ターンの結果"></div>
        <button class="btn small ghost" id="b-quit">やめる</button>
      </header>
      <section class="b-noa">
        <div class="b-portrait" id="b-portrait"></div>
        <div class="b-side">
          <div class="bubble" id="b-say"></div>
          <div class="hand" id="b-nhand"></div>
          <div class="total" id="b-ntotal"></div>
        </div>
      </section>
      <aside class="b-notes" id="b-notes"></aside>
      <div class="b-log" id="b-log" aria-live="polite"></div>
      <section class="b-me">
        <div class="hand" id="b-phand"></div>
        <div class="total" id="b-ptotal"></div>
      </section>
      <footer class="b-act" id="b-act"></footer>
      <div class="b-result" id="b-result"></div>`;
    $('#app').insertBefore(root, $('#layer'));
    root.addEventListener('click', onBattleClick);
    document.body.classList.add('in-battle');
    hooks.onEnter();
  }
  startRound();
}

function exitBattle() {
  if (!root) return;
  root.remove();
  root = null;
  set = null;
  R = null;
  busy = false;
  document.body.classList.remove('in-battle');
  audio.setMood('explore');
  hooks.onExit();
  save();
}

function returnLoadout() {
  if (!set) return;
  for (const id in set.load) S.tricks[id] = (S.tricks[id] || 0) + set.load[id];
  set.load = {};
  save();
}

async function onBattleClick(e) {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.id === 'b-hit') return onHit();
  if (b.id === 'b-stand') return onStand();
  if (b.dataset.trick) return trickPrompt(b.dataset.trick);
  if (b.dataset.next) {
    audio.sfx.click();
    const act = b.dataset.next;
    if (act === 'round') return startRound();
    if (act === 'again') { removeQuiet(); return openBet(true); }
    if (act === 'exit') return exitBattle();
  }
  if (b.id === 'b-quit') {
    audio.sfx.click();
    if (!set || set.done) return exitBattle();
    const m = multNow();
    const ok = await confirmBox(`ここで勝負をやめますか？ 残り ${set.n - set.turn} ターンは負け扱いで精算します（今 ${set.wins}勝 → 配当 ${fmtMult(m)}）。`, 'やめて精算', '続ける');
    if (ok && set && !set.done) {
      if (R) R.over = true;
      while (set.results.length < set.n) set.results.push('lose');
      set.turn = set.n;
      busy = true;
      finish(true);
    }
  }
}

// 「もう一度」：バトル画面だけ閉じ、カメラはテーブルのまま
function removeQuiet() {
  if (!root) return;
  root.remove();
  root = null;
  set = null;
  R = null;
  busy = false;
  document.body.classList.remove('in-battle');
}

export function battleKey(e) {
  if (!root || document.querySelector('#layer').children.length) return false;
  const k = e.key.toLowerCase();
  if (k === 'h') { onHit(); return true; }
  if (k === 's') { onStand(); return true; }
  if (k === 'enter') {
    const n = root.querySelector('[data-next]');
    if (n) { n.click(); return true; }
  }
  return false;
}

// ============ ラウンド進行 ============
async function startRound() {
  R = {
    deck: newDeck(), p: [], n: [], pStood: false, nStood: false, over: false, phase: 'deal',
    holeHidden: true, peeked: false, reverseNext: false, lastOnly: false, lastcall: false, mirror: false,
    cheatDone: false, holeHigh: false,
  };
  busy = true;
  root.querySelector('#b-result').className = 'b-result';
  root.classList.remove('has-result', 'shake');
  root.querySelector('#b-log').textContent = '';
  renderTop();
  renderAct();
  renderHands();
  say(noa.line('roundStart', { turn: set.turn, n: set.n, wins: set.wins }), set.wins >= RHYTHM_WINS ? 'smirk' : 'calm');
  audio.setMood('battle', set.turn / set.n, set.wins / set.n);
  await sleep(350);
  await deal('p'); await deal('n'); await deal('p'); await deal('n');
  R.holeHigh = R.n[0].v >= 10;
  if (S.clues.earring && R.holeHigh) log('ノアが三日月のイヤリングに、そっと触れた。');
  if (set.wins >= RHYTHM_WINS) log(noa.line('aggressive'));
  renderNotes();
  say(null);
  if (total(R.p).t === 21) {
    log('配られた2枚で21！ 自動でスタンド。');
    R.pStood = true;
    return noaTurn();
  }
  playerTurn();
}

function playerTurn() {
  R.phase = 'player';
  busy = false;
  renderAct();
}

async function deal(who) {
  const c = draw(who);
  (who === 'p' ? R.p : R.n).push(c);
  c.fresh = true;
  audio.sfx.card();
  renderHands();
  await sleep(320);
}

function draw(who) {
  if (who === 'p' && R.reverseNext) {
    R.reverseNext = false;
    for (let i = R.deck.length - 1; i >= 0; i--) {
      if (R.deck[i].r === 'A' || R.deck[i].v <= 3) return R.deck.splice(i, 1)[0];
    }
    log('山札に小さい数字が残っていなかった……');
  }
  return R.deck.pop();
}

async function onHit() {
  if (busy || !R || R.phase !== 'player') return;
  busy = true;
  renderAct();
  if (Math.random() < 0.3) say(noa.line('hit'));
  await deal('p');
  const pt = total(R.p).t;
  if (pt > 21) return endRound('lose', 'bust');
  if (pt === 21) { R.pStood = true; log('21！ 自動でスタンド。'); }
  else if (R.lastOnly) { R.pStood = true; log('ダブル・ダウン：これ以上は引けない。'); }
  return noaTurn();
}

async function onStand() {
  if (busy || !R || R.phase !== 'player') return;
  busy = true;
  audio.sfx.click();
  R.pStood = true;
  say(noa.line('stand'));
  renderAct();
  return noaTurn();
}

// ノアの思考パターン（手がかりで分かる癖）
function noaWantsHit() {
  if (R.lastcall) return false;
  const n = total(R.n).t;
  const p = total(R.p).t;
  if (n >= 21) return false;
  if (n <= 16) return true;                      // 癖①：16以下は必ず引く
  if (set.wins >= RHYTHM_WINS && n === 17) return true;  // 癖③：攻めのリズム
  if (p <= 21 && p > n) return true;             // 癖①：負けていれば追う
  return false;
}

async function noaTurn() {
  R.phase = 'noa';
  renderAct();
  for (;;) {
    if (R.over) return;
    if (!R.nStood) {
      await sleep(600);
      if (noaWantsHit()) {
        await noaDraw();
        if (R.over) return;
        const nt = total(R.n).t;
        if (nt > 21) return endRound('win', 'noabust');
        if (nt === 21) R.nStood = true;
      } else {
        R.nStood = true;
        log('ノアは「スタンド」と告げた。');
        renderHands();
      }
    }
    if (R.pStood && R.nStood) return resolve();
    if (!R.pStood) return playerTurn();
  }
}

async function noaDraw() {
  let c = null, cheated = false;
  if (!S.noTrickery && set.n >= CHEAT.minTurns && set.wins >= CHEAT.minWins && !R.cheatDone && Math.random() < CHEAT.chance) {
    let best = -1, bi = -1;
    for (let i = 0; i < Math.min(6, R.deck.length); i++) {
      const t = total([...R.n, R.deck[i]]).t;
      if (t <= 21 && t > best) { best = t; bi = i; }
    }
    if (bi >= 0 && best >= 18) {
      c = R.deck.splice(bi, 1)[0];
      cheated = true;
      R.cheatDone = true;
    }
  }
  if (!c) c = R.deck.pop();
  R.n.push(c);
  c.fresh = true;
  audio.sfx.card();
  renderHands();
  log('ノアがカードを引いた。');
  await sleep(380);
  if (!cheated) return;
  if (S.clues.bottom) {
    audio.sfx.alert();
    const ans = await dialog({
      speaker: '観察メモ',
      text: '！ ノアの手首が不自然に返った——山札の底からカードを抜いた！',
      choices: [{ label: 'イカサマを指摘する', value: true, primary: true }, { label: '見逃す', value: false }],
    });
    if (ans && R && !R.over) {
      R.n.pop();
      R.deck.unshift(c);
      const nc = R.deck.pop();
      nc.fresh = true;
      R.n.push(nc);
      S.stats.cheatsCaught++;
      const gift = pick(['peek', 'reverse', 'swap']);
      set.load[gift] = (set.load[gift] || 0) + 1;
      save();
      audio.sfx.trick();
      say(noa.line('cheatCaught'), 'surprised');
      toast(`イカサマを見破った！ お詫びに「${TRICKS[gift].name}」を受け取った`, 'gold');
      log('抜いたカードは底に戻され、ノアは山札の上から引き直した。');
      renderHands();
      await sleep(600);
    }
  } else {
    log('……ノアの指先に、何か違和感が残った。');
  }
}

async function revealHole() {
  if (!R.holeHidden) return;
  R.holeHidden = false;
  audio.sfx.flip();
  renderHands();
  await sleep(520);
}

async function resolve() {
  await revealHole();
  const pt = total(R.p).t, nt = total(R.n).t;
  log(`あなた ${pt} ／ ノア ${nt}`);
  if (pt > nt) return endRound('win');
  if (pt < nt) return endRound('lose');
  return endRound('push');
}

async function endRound(result, why = '') {
  R.over = true;
  R.phase = 'over';
  busy = true;
  renderAct();
  await revealHole();
  if (R.mirror && result !== 'win') {
    result = result === 'lose' ? 'push' : 'win';
    log(result === 'win' ? 'ミラー・チップが引き分けを勝ちに映し返した！' : 'ミラー・チップが負けを引き分けに映し返した！');
    audio.sfx.trick();
  }
  if (!set || set.done) return;
  S.stats.rounds++;
  set.turn++;
  set.results.push(result);
  const pt = total(R.p).t;
  const lastTurn = set.turn >= set.n;
  const sub = `${set.turn} / ${set.n} ターン終了 ・ ${set.wins + (result === 'win' ? 1 : 0)}勝`;

  if (result === 'win') {
    S.stats.wins++;
    set.wins++;
    const just = pt === 21;
    if (just) { set.just21s++; S.stats.just21++; }
    save();
    renderTop();
    if (just) {
      audio.sfx.just21();
      say(noa.line('just21'), 'surprised');
      banner('JUST 21', `${sub} ・ 配当倍率 +${JUST21_BONUS}`, 'gold');
    } else {
      audio.sfx.win();
      say(why === 'noabust' ? noa.line('noaBust') : set.wins >= RHYTHM_WINS ? noa.line('winHigh') : noa.line('win'), why === 'noabust' ? 'sad' : 'smile');
      banner('WIN', sub, 'win');
    }
  } else if (result === 'push') {
    S.stats.pushes++;
    save();
    renderTop();
    audio.sfx.push();
    say(noa.line('push'), 'calm');
    banner('PUSH', `${sub} ・ 引き分け`, 'push');
  } else {
    S.stats.losses++;
    save();
    renderTop();
    if (why === 'bust') { audio.sfx.bust(); say(noa.line('playerBust'), 'smirk'); log(`バースト！ 合計 ${pt}`); }
    else { audio.sfx.push(); say(noa.line('noaWin'), 'smirk'); }
    banner('LOSE', sub, 'lose');
  }
  audio.setMood('battle', set.turn / set.n, set.wins / set.n);
  if (lastTurn) {
    await sleep(1300);
    return finish();
  }
  return showNext([{ label: `次のターンへ（${set.turn + 1} / ${set.n}）`, act: 'round', primary: true }]);
}

// ============ 精算（最後のターンのあと／途中でやめたとき） ============
async function finish(quit = false) {
  if (!set || set.done) return;
  set.done = true;
  const { n, wins, bet } = set;
  const mult = multNow();
  const payout = Math.floor(bet * mult);
  const medals = medalsFor(n, wins) + set.just21s;
  const st = S.stats;
  const newBest = wins > (st.best[n] || 0);
  if (newBest) st.best[n] = wins;
  S.chips += payout;
  S.medals += medals;
  st.biggestPayout = Math.max(st.biggestPayout, payout);
  const grade = wins >= n ? 'perfect' : mult >= 1 ? 'clear' : wins > 0 ? 'result' : 'crash';
  if (grade === 'perfect') st.perfects++;
  if (mult >= 1) st.clears++;
  if (wins === 0) st.crashes++;
  returnLoadout();
  save();
  refreshHUD();
  renderTop();

  const sub = `${n}ターンで ${wins}勝${quit ? '（途中でやめた）' : ''}`;
  const extra = `<div class="payout-big">${chipIcon}<b>+${fmt(payout)}</b><span>${medalIcon}<b>+${medals}</b> メダル</span></div>
    <div class="br-d">配当 ${fmtMult(mult)}（賭け金 ${fmt(bet)}）${newBest ? '<em>自己ベスト更新！</em>' : ''}</div>`;
  if (grade === 'crash') {
    audio.duck(2.4);
    audio.sfx.crash();
    root.classList.remove('shake');
    void root.offsetWidth;
    root.classList.add('shake');
    shards();
    say(noa.line('crash'), playStyle() === 'reckless' ? 'smile' : 'sad');
    banner('CRASH', `${sub} ……1勝もできなかった`, 'crash', extra);
  } else if (grade === 'result') {
    audio.sfx.push();
    say(noa.line('result'), 'calm');
    banner('RESULT', sub, 'push', extra);
  } else {
    audio.sfx.dream();
    confetti();
    say(noa.line(grade), 'smile');
    banner(grade === 'perfect' ? 'PERFECT' : 'CLEAR', grade === 'perfect' ? `${n}ターン 全勝！` : `${sub} ・ 勝ち越し！`, 'dream', extra);
  }
  audio.setMood('battle', 0, 0);
  showNext([{ label: 'もう一度勝負する', act: 'again', primary: true }, { label: 'ラウンジに戻る', act: 'exit' }]);
}

// ============ トリックカード ============
function trickBlock(id) {
  if (!R || R.over || R.phase !== 'player' || busy) return '自分の手番で使える。';
  switch (id) {
    case 'peek': return R.holeHidden && !R.peeked ? '' : 'もう伏せ札は見えている。';
    case 'reverse': return R.reverseNext ? 'すでに使っている。' : '';
    case 'swap': return R.n.length >= 2 && R.p.length >= 1 ? '' : '入れ替えるカードがない。';
    case 'double':
      if (set.doubled) return 'この勝負ではもう使った。';
      if (S.chips < set.bet) return `追加の賭け金（${fmt(set.bet)}チップ）が足りない。`;
      return R.lastOnly ? 'すでに使っている。' : '';
    case 'lastcall': return R.lastcall || R.nStood ? 'ノアはもう引かない。' : '';
    case 'mirror': return R.mirror ? 'すでに使っている。' : '';
  }
  return '';
}

async function trickPrompt(id) {
  if (!set.load[id]) return;
  audio.sfx.click();
  const block = trickBlock(id);
  const t = TRICKS[id];
  const ok = await dialog({
    speaker: t.name,
    text: t.desc + (block ? `\n\n（${block}）` : `\n\n残り ${set.load[id]} 枚`),
    choices: [{ label: '使う', value: true, primary: true, disabled: !!block }, { label: 'やめる', value: false }],
  });
  if (!ok || !R || trickBlock(id)) return;
  set.load[id]--;
  audio.sfx.trick();
  say(noa.line('trick', id), 'smirk');
  if (id === 'peek') {
    R.peeked = true;
    log(`透視：ノアの伏せ札は ${R.n[0].r}${R.n[0].su.s}`);
  } else if (id === 'reverse') {
    R.reverseNext = true;
    log('次に引くカードは A・2・3 のどれかになる。');
  } else if (id === 'swap') {
    const pi = R.p.length - 1, ni = R.n.length - 1;
    const a = R.p[pi];
    R.p[pi] = R.n[ni];
    R.n[ni] = a;
    R.p[pi].fresh = R.n[ni].fresh = true;
    log(`あなたの ${R.n[ni].r} と ノアの ${R.p[pi].r} を入れ替えた。`);
    renderHands();
    if (total(R.p).t > 21) return endRound('lose', 'bust');
    if (total(R.n).t > 21) return endRound('win', 'noabust');
  } else if (id === 'double') {
    S.chips -= set.bet;
    set.bet *= 2;
    set.doubled = true;
    R.lastOnly = true;
    refreshHUD();
    log(`賭け金が ${fmt(set.bet)} チップになった（配当も2倍）。このターンはあと1枚だけ引ける。`);
  } else if (id === 'lastcall') {
    R.lastcall = true;
    R.nStood = true;
    log('ラストコール：ノアはもうカードを引けない。');
  } else if (id === 'mirror') {
    R.mirror = true;
    log('ミラー・チップが光っている。このターンの結果が1段階よくなる。');
  }
  save();
  renderTop();
  renderHands();
  renderAct();
}

// ============ 描画 ============
function cardHTML(c, hidden, peek) {
  const fresh = c.fresh ? ' deal' : '';
  c.fresh = false;
  if (hidden && !peek) return `<div class="card back${fresh}"><span>21</span></div>`;
  return `<div class="card${fresh}${hidden && peek ? ' peek' : ''}" style="--sc:${c.su.c}">
    <span class="cr">${c.r}</span><span class="cs">${c.su.s}</span><span class="cv">${c.su.s}</span></div>`;
}

function renderHands() {
  if (!root || !R) return;
  const hideHole = R.holeHidden;
  root.querySelector('#b-nhand').innerHTML = R.n.map((c, i) => cardHTML(c, i === 0 && hideHole, R.peeked)).join('');
  root.querySelector('#b-phand').innerHTML = R.p.map((c) => cardHTML(c, false, false)).join('');
  const p = total(R.p);
  root.querySelector('#b-ptotal').innerHTML = R.p.length
    ? `あなた <b>${p.t}</b>${p.soft && p.t < 21 ? '<small>（Aを11）</small>' : ''}${R.pStood && !R.over ? ' <em>スタンド</em>' : ''}`
    : '';
  let nt = '';
  if (R.n.length) {
    if (hideHole && !R.peeked) nt = `ノア <b>？＋${total(R.n.slice(1)).t}</b>`;
    else nt = `ノア <b>${total(R.n).t}</b>${hideHole ? '<small>（透視中）</small>' : ''}`;
    if (R.nStood && !R.over) nt += ' <em>スタンド</em>';
  }
  root.querySelector('#b-ntotal').innerHTML = nt;
  root.querySelector('#b-portrait').innerHTML = noa.portrait(root.dataset.expr || 'calm', {
    touch: S.clues.earring && R.holeHigh && hideHole && R.n.length >= 2,
  });
}

function renderTop() {
  if (!root || !set) return;
  const cur = Math.min(set.n, set.turn + (R && !R.over ? 1 : 0)) || 1;
  root.querySelector('#b-turn').textContent = `${cur} / ${set.n}`;
  root.querySelector('#b-wins').textContent = `${set.wins}勝`;
  root.querySelector('#b-mult').textContent = fmtMult(multNow());
  root.querySelector('#b-bet').textContent = fmt(set.bet);
  root.querySelector('#b-chips').textContent = fmt(S.chips);
  const label = { win: '勝ち', lose: '負け', push: '引き分け' };
  root.querySelector('#b-pips').innerHTML = Array.from({ length: set.n }, (_, i) => {
    const r = set.results[i];
    const now = !r && i === set.turn && !set.done;
    return `<i class="${r || ''}${now ? ' now' : ''}" title="${i + 1}ターン目${r ? '：' + label[r] : ''}"></i>`;
  }).join('');
  root.querySelector('#b-pips').classList.toggle('many', set.n > 10);
}

function renderNotes() {
  if (!root) return;
  const it = [];
  if (S.clues.earring) {
    it.push(R.holeHigh
      ? '<li class="hot"><b>イヤリング</b>触れた → 伏せ札は強い（10以上かA）</li>'
      : '<li><b>イヤリング</b>触れていない → 伏せ札は9以下</li>');
  }
  if (S.clues.chase) it.push('<li><b>追い込み</b>16以下は必ず引く。負けていれば17以上でも追う</li>');
  if (S.clues.rhythm) it.push(`<li class="${set.wins >= RHYTHM_WINS ? 'hot' : ''}"><b>攻めのリズム</b>${set.wins >= RHYTHM_WINS ? '発動中：17でも引く' : `この勝負で${RHYTHM_WINS}勝すると17でも引く`}</li>`);
  if (S.clues.bottom) it.push(`<li><b>ボトムディール</b>${S.noTrickery ? 'ノアはもうイカサマをしない' : '警戒中。手首の動きを見逃さない'}</li>`);
  const unknown = TELL_ORDER.filter((id) => !S.clues[id]).length;
  if (unknown) it.push(`<li class="dim"><b>？？？</b>あと${unknown}つの手がかりがラウンジに眠っている</li>`);
  root.querySelector('#b-notes').innerHTML = `<h4>観察メモ</h4><ul>${it.join('')}</ul>`;
}

function renderAct() {
  if (!root || !set) return;
  const act = root.querySelector('#b-act');
  if (R && R.over) return;
  const can = R && R.phase === 'player' && !busy;
  const tricks = TRICK_ORDER.filter((id) => set.load[id] > 0);
  act.innerHTML = `
    <div class="tray">${tricks.length
      ? tricks.map((id) => `<button class="tbtn" data-trick="${id}" ${can && !trickBlock(id) ? '' : 'aria-disabled="true"'} title="${TRICKS[id].name}">${trickCardHTML(id, set.load[id])}</button>`).join('')
      : '<span class="note">トリックなし</span>'}</div>
    <div class="btns">
      <button class="btn big" id="b-hit" ${can ? '' : 'disabled'}>ヒット<small>もう1枚</small></button>
      <button class="btn big primary" id="b-stand" ${can ? '' : 'disabled'}>スタンド<small>勝負</small></button>
    </div>`;
}

function showNext(list) {
  const act = root.querySelector('#b-act');
  act.innerHTML = `<div class="btns next">${list.map((b) =>
    `<button class="btn big ${b.primary ? 'primary' : ''}" data-next="${b.act}">${esc(b.label)}</button>`).join('')}</div>`;
  busy = false;
  const first = act.querySelector('button');
  if (first && matchMedia('(any-pointer: fine)').matches) first.focus({ preventScroll: true });
}

function say(text, expr) {
  if (!root) return;
  if (expr) root.dataset.expr = expr;
  const b = root.querySelector('#b-say');
  if (text) {
    b.textContent = text;
    b.classList.remove('pop');
    void b.offsetWidth;
    b.classList.add('pop');
  }
  root.querySelector('#b-portrait').innerHTML = noa.portrait(root.dataset.expr || 'calm', {
    touch: S.clues.earring && R && R.holeHigh && R.holeHidden && R.n.length >= 2,
  });
}

function log(text) {
  if (!root) return;
  const l = root.querySelector('#b-log');
  const d = document.createElement('div');
  d.textContent = text;
  l.appendChild(d);
  while (l.children.length > 3) l.firstChild.remove();
}

function banner(title, sub, kind, extra = '') {
  const r = root.querySelector('#b-result');
  r.className = `b-result show ${kind}`;
  root.classList.add('has-result');
  r.innerHTML = `<div class="br-t">${title}</div><div class="br-s">${esc(sub)}</div>${extra}`;
}

function shards() {
  const box = document.createElement('div');
  box.className = 'shards';
  for (let i = 0; i < 18; i++) {
    const s = document.createElement('i');
    const a = Math.random() * Math.PI * 2, d = 160 + Math.random() * 380;
    s.style.cssText = `--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;--r:${Math.random() * 720 - 360}deg;--s:${0.5 + Math.random()}`;
    box.appendChild(s);
  }
  root.appendChild(box);
  setTimeout(() => box.remove(), 1700);
}

function confetti() {
  const box = document.createElement('div');
  box.className = 'confetti';
  const cols = ['#f3d58a', '#b56bff', '#3ee6f0', '#ff7bc0'];
  for (let i = 0; i < 46; i++) {
    const s = document.createElement('i');
    s.style.cssText = `left:${Math.random() * 100}%;background:${cols[i % 4]};animation-delay:${Math.random() * 0.8}s;--x:${Math.random() * 120 - 60}px`;
    box.appendChild(s);
  }
  root.appendChild(box);
  setTimeout(() => box.remove(), 3600);
}
