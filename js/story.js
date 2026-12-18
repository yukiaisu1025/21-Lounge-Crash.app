// 「調べる」の中身：会話、アイテム、謎解き、ショップ、エレベーター
import { S, save, addTrick, giveClue, clearCount } from './state.js';
import { TRICKS, TRICK_ORDER, AREAS, AREA_ORDER, CLUES, SAFE_CODE, SAFE_COLORS, COCKTAILS, COURSES } from './data.js';
import * as audio from './audio.js';
import * as noa from './noa.js';
import * as battle from './battle.js';
import * as world from './world.js';
import { dialog, openPanel, toast, refreshHUD, fade, fmt, chipIcon, medalIcon, trickCardHTML, confirmBox } from './ui.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const JIN = 'ジン（バーテンダー・ロボ）';

function once(id) {
  if (S.found[id]) return false;
  S.found[id] = true;
  save();
  return true;
}
const seen = (id) => { S.found['seen_' + id] = true; save(); };

function gainChips(n, what = 'チップ') {
  S.chips += n;
  save(); refreshHUD();
  audio.sfx.coins(Math.min(10, 3 + Math.floor(n / 50)));
  toast(`${what} +${fmt(n)}`, 'gold');
}
function gainTrick(id, n = 1) {
  addTrick(id, n);
  audio.sfx.pickup();
  toast(`トリックカード「${TRICKS[id].name}」×${n} を手に入れた`, 'gold');
}
function gainClue(id) {
  if (giveClue(id)) {
    audio.sfx.unlock();
    toast(`手帳に書き留めた：${CLUES[id].title}`, 'clue');
  }
}
const say = (speaker, text, choices) => dialog({ speaker, text, choices });

// ============ メインフロア ============
const H = {
  table: () => battle.openTable(),

  async bartender() {
    const c = await say(JIN, pick([
      'いらっしゃい。今夜のトリックは仕入れたてだよ。',
      'ノアに勝ちたいなら、道具と情報。どっちもここで手に入る……半分はね。',
      'ピピッ。お客さん、いい顔してる。大勝負の前の顔だ。',
    ]), [
      { label: 'トリックカードを買う', value: 'shop', primary: true },
      { label: '話を聞く', value: 'talk' },
      { label: 'また今度', value: null },
    ]);
    if (c === 'shop') openShop();
    if (c === 'talk') await say(JIN, jinHint());
  },

  async barmemo() {
    if (S.clues.earring && S.clues.d_blue) return say('バーカウンターのメモ', '常連Kのメモ。内容はもう手帳に書き留めた。');
    await say('バーカウンターのメモ', [
      'グラスの下に、ナプキンの走り書きがある。',
      '「ノアは伏せ札が強い（10かA）とき、無意識に三日月のイヤリングに触れる。——常連K」',
      '裏返すと、青いインクで小さく「青 = 4」。……何の数字だろう？',
    ]);
    gainClue('earring');
    gainClue('d_blue');
  },

  async barmenu() {
    await say('バーの黒板メニュー', [
      '今宵の一杯：ゴールド・ラッシュ、ヴァイオレット・クラッシュ、シアン・リバー、ピンク・ネオン。',
      '隅に小さく「オーナーのお気に入りは、紫に輝く一杯」と書いてある。',
    ]);
    gainClue('menu');
  },

  async records() {
    await say('過去の対戦記録', [
      'ノアの過去の勝負が並んでいる。17で止まった試合、追いかけて21を引いた試合……',
      '誰かの赤ペンの書き込み：「ノアは16以下なら必ず引く。17以上でも、こっちの合計に負けていれば追ってくる」',
    ]);
    gainClue('chase');
  },

  async blindspot() {
    if (once('blindspot')) {
      await say('監視カメラの死角', [
        '天井のカメラはテーブルの方を向いている。この隅はちょうど死角だ。',
        '床の隙間に、誰かが隠したチップの束が挟まっていた！',
        '壁には紫のスプレーで落書き。「紫=7」「ここは見えてない」',
      ]);
      gainChips(100);
      gainClue('d_purple');
    } else {
      await say('監視カメラの死角', 'カメラの死角。紫の落書き「紫=7」が残っている。');
      gainClue('d_purple');
    }
  },

  async jukebox() {
    const c = await say('ジュークボックス', `今かかっているのは「${S.settings.style === 'jazz' ? 'ジャズ' : 'ローファイ・ヒップホップ'}」。勝負が終盤になるほど、勝つほど、テンポと緊張感が上がっていく。`, [
      { label: 'ローファイにする', value: 'lofi', primary: S.settings.style !== 'lofi' },
      { label: 'ジャズにする', value: 'jazz', primary: S.settings.style !== 'jazz' },
      { label: 'そのまま', value: null },
    ]);
    if (c) {
      S.settings.style = c;
      audio.setStyle(c);
      audio.sfx.chip();
      save();
      toast(c === 'jazz' ? 'BGM：ジャズ' : 'BGM：ローファイ');
    }
  },

  async coffee() {
    if (once('coffee')) {
      await say('ソファ席のテーブル', 'グラスの下に、誰かが忘れていったチップがある。');
      gainChips(40);
    } else await say('ソファ席のテーブル', 'グラスの跡だけが残っている。');
  },

  async plant() {
    if (once('plant')) {
      await say('観葉植物', ['鉢の土の中で、何かが紫に光っている……', 'トリックカード「ピーク・グラス」だ！']);
      gainTrick('peek');
    } else await say('観葉植物', 'よく手入れされた観葉植物。葉の先がネオンの色に染まっている。');
  },

  async entrance() {
    seen('entrance');
    await say('ラウンジの入口', ['重い扉の向こうは、ネオンの雨が降る街。', '……今夜は、まだ帰れない。']);
  },

  async hall() {
    seen('hall');
    const st = S.stats;
    const best = COURSES.map((n) => `${n}ターン：${st.best[n] ? `${st.best[n]}勝` : '—'}`).join('　');
    await say('HALL OF DREAMS', [
      `あなたの獲得メダル：${fmt(S.medals)} 枚\n勝ち越し：${st.clears} 回　全勝：${st.perfects} 回`,
      `自己ベスト（最多勝利数）\n${best}`,
      '「獲得メダル ランキング」は準備中。メダルは勝った数だけ増え、減ることはない。',
    ]);
  },

  elevator: () => openElevator(),

  // ============ 地下倉庫 ============
  async pinkcrate() {
    await say('桃色の字が書かれた木箱', '木箱にピンクのステンシルで「桃 = 3」。中身は空っぽだ。');
    gainClue('d_pink');
  },

  async poster() {
    await say('古いポスター', ['色あせた「LUCKY 7」のポスター。', '大きな「7」だけが、金色に輝いている。']);
    gainClue('d_gold');
  },

  async shuffler() {
    if (once('shuffler')) {
      await say('古いシャッフル機', ['昔の自動シャッフル機。側面に注意書き：「底のカードは混ざりにくい」', '機械の隙間から、チップがこぼれ落ちてきた！']);
      gainChips(60);
    } else await say('古いシャッフル機', '注意書き：「底のカードは混ざりにくい」');
  },

  async manual() {
    seen('manual');
    await say('埃をかぶった本', [
      '『ディーラー教本』。何度も読み返した跡がある。',
      '余白に几帳面な字：「お客様の夢は、最後の一枚まで壊さないこと。——N」',
      '最後のページに走り書き。「金庫の番号は、色で覚えた」',
    ]);
  },

  async oldcrate() {
    if (once('oldcrate')) {
      await say('開いたままの木箱', ['古いカードの束の中に、模様の違う2枚が混ざっている。', 'トリックカード「リバース・ドロー」だ！']);
      gainTrick('reverse', 2);
    } else await say('開いたままの木箱', '古いカードの束。もう使えそうなものはない。');
  },

  async safe() {
    if (S.safeOpen) return say('ノアの古い金庫', '開いた金庫。中はもう空っぽだ。');
    gainClue('safe_rule');
    openSafe();
  },

  // ============ オーナー室 ============
  async terminal() {
    if (S.terminalOpen) return say('オーナーの端末', NOA_FILE);
    openTerminal();
  },

  async drawer() {
    if (once('drawer')) {
      await say('机の引き出し', ['引き出しの奥に、金の縁取りのカード。', 'トリックカード「ダブル・ダウン宣言」だ！']);
      gainTrick('double');
    } else await say('机の引き出し', '空の引き出し。高そうな万年筆が転がっている。');
  },

  async portrait() {
    await say('オーナーの肖像画', ['グラスを掲げた男の肖像画。顔は影になって見えない。', '金の銘板：「我が鍵は、我が愛した一杯の名。その杯は、紫に輝く」']);
    gainClue('plaque');
  },

  async books() {
    seen('books');
    await say('本棚', [
      '『21 LOUNGE 創業記』を手に取った。',
      '「このラウンジは、夢を宣言する者のためにある。夢が砕ける音こそ、最高の音楽だ」',
      '……趣味の悪いオーナーだ。',
    ]);
  },

  async globe() {
    seen('globe');
    await say('地球儀型のバー', ['地球儀の中はバーになっていた。', '紫色のリキュールの瓶にラベル：「ヴァイオレット・クラッシュ用」。オーナーの大好物らしい。']);
  },

  // ============ 屋上テラス ============
  async roofnoa() {
    const ch = S.roofChapter;
    if (ch >= noa.ROOF_CHAPTERS.length) {
      return dialog({ speaker: noa.NAME, portrait: noa.portrait('smile'), text: pick(['……今夜も、いい夜景ですね。', 'テーブルで待っています。正々堂々、ね。']) });
    }
    const c = noa.ROOF_CHAPTERS[ch];
    if (clearCount() < c.need) {
      return dialog({
        speaker: noa.NAME, portrait: noa.portrait('calm'),
        text: ['……今は、黙って夜景を見ていたい気分です。', `（勝負で勝ち越し（配当が賭け金以上）をあと${c.need - clearCount()}回重ねたら、また話しかけてみよう）`],
      });
    }
    await dialog({ speaker: noa.NAME, portrait: noa.portrait(ch >= 4 ? 'smile' : ch === 2 ? 'sad' : 'calm'), text: c.text.map(noa.named) });
    S.roofChapter++;
    save();
    if (c.gift) gainTrick(c.gift);
    if (c.fair) {
      S.noTrickery = true;
      save();
      audio.sfx.unlock();
      toast('ノアはもう、あなたにイカサマをしない', 'gold');
    }
  },

  async telescope() {
    seen('telescope');
    await say('望遠鏡', pick([
      ['遠くのビルの電光掲示板に、古い記録が流れている。', '「NOA 6連勝 → 7戦目 CRASH」……ずいぶん昔の日付だ。'],
      ['月がやけに近い。', 'レンズの縁に、誰かの指紋。銀色の髪が一本、引っかかっている。'],
      ['街中のネオンが、どれも誰かの夢みたいに瞬いている。'],
    ]));
  },

  async bench() {
    if (once('bench')) {
      await say('ベンチ', ['ベンチの隙間に、鏡のように光るチップが挟まっている。', 'トリックカード「ミラー・チップ」だ！']);
      gainTrick('mirror');
    } else await say('ベンチ', '夜風が気持ちいい。ここはノアの指定席らしい。');
  },

  async fountain() {
    const c = await say('ネオンの噴水', '紫に光る水面。チップを投げ入れると、願いが叶うらしい。', [
      { label: 'チップを10枚投げる', value: true, primary: true, disabled: S.chips < 10 },
      { label: 'やめておく', value: false },
    ]);
    if (!c) return;
    S.chips -= 10;
    save(); refreshHUD();
    audio.sfx.chip();
    if (Math.random() < 0.15) {
      const id = pick(['peek', 'reverse', 'swap']);
      await say('ネオンの噴水', '水面がきらりと光り、カードが一枚浮かび上がった！');
      gainTrick(id);
    } else {
      await say('ネオンの噴水', pick(['水面に紫のネオンが揺れている……何も起きない。', '夢は、チップ10枚では買えないらしい。', '小さな波紋が広がって、消えた。']));
    }
  },
};

const NOA_FILE = [
  '【ディーラー・ファイル No.21：ノア】',
  '元・常連客。旧ルール（連勝宣言）の時代に7連勝を宣言し、6勝目のあとでクラッシュ。負債を肩代わりする条件で専属ディーラーとなる。',
  '指示①：その勝負で客が3勝したら攻めに転じること。17でも引け。\n指示②：5ターン以上の勝負で客が2勝したら“底”を使え。',
  '備考：勝負に挑む客を見ているときの本人が、一番楽しそうにしている。',
];

export async function handle(id) {
  const fn = H[id];
  if (!fn) return;
  audio.sfx.click();
  await fn();
  world.refreshMarkers();
}

// 調べる対象の印の色：new（金）= まだ何かある、npc（水色）= 何度でも使える、done（紫）= 調べ済み
export function markerState(id) {
  const c = S.clues, f = S.found;
  const map = {
    barmemo: c.earring && c.d_blue, barmenu: c.menu, records: c.chase, blindspot: f.blindspot, coffee: f.coffee,
    plant: f.plant, entrance: f.seen_entrance, pinkcrate: c.d_pink, poster: c.d_gold, shuffler: f.shuffler,
    manual: f.seen_manual, oldcrate: f.oldcrate, safe: S.safeOpen, terminal: S.terminalOpen, drawer: f.drawer,
    portrait: c.plaque, books: f.seen_books, globe: f.seen_globe, telescope: f.seen_telescope, bench: f.bench,
  };
  if (id === 'roofnoa') {
    const ch = noa.ROOF_CHAPTERS[S.roofChapter];
    return ch && clearCount() >= ch.need ? 'new' : 'npc';
  }
  if (id in map) return map[id] ? 'done' : 'new';
  return 'npc';
}

// ============ ジンのヒント ============
function jinHint() {
  const c = S.clues;
  const hints = [];
  if (!c.earring) hints.push('カウンターの端に、常連のKさんがメモを置き忘れてったよ。ノアの癖が書いてあるって噂さ。');
  if (!c.chase) hints.push('東の壁の対戦記録、赤ペンの書き込みを見たかい？ ノアがいつ引くか、よく分かる。');
  if (!S.found.blindspot) hints.push('監視カメラにも死角がある。北東の隅、カメラの真下は映らないんだ。');
  if (!S.found.plant) hints.push('観葉植物の水やりをしてたら、鉢の中で何か光ってたなあ。北西の隅のやつ。');
  if (!S.passes.basement) hints.push('地下倉庫には昔の物が眠ってる。エレベーターでVIPパスを買えば行けるよ。');
  if (S.passes.basement && !S.safeOpen) hints.push('地下の金庫はノアの物さ。4桁、色の順番が鍵らしい。ラウンジ中に色の数字が散らばってる。');
  if (S.safeOpen && !S.passes.owner) hints.push('オーナー室には、ノアの秘密のファイルがあるとか。……ボクは何も言ってないよ。');
  if (S.passes.owner && !S.terminalOpen) hints.push('オーナーは、自分の好きなカクテルの名前を何にでも使うのさ。黒板のメニュー、見たかい？');
  if (S.passes.roof && S.roofChapter < 5) hints.push('ノアは休憩になると、屋上で夜景を見てる。勝ち越しを重ねた客には、少しだけ口が軽くなるらしい。');
  hints.push('ジャスト21で勝つと、最後の配当倍率に +0.2。ラッキーカードはAだね。');
  hints.push('長い勝負ほど、全勝したときの配当はとんでもない。15ターン全勝なら ×100 だってさ。');
  hints.push('トリックは1回の勝負に3枚まで。どれを持ち込むかも勝負のうちさ。');
  return hints[0];
}

// ============ ショップ ============
function openShop() {
  const p = openPanel(`
    <h2 class="ph">トリック・カウンター</h2>
    <p class="note">ジン「どれにする？」　所持 ${chipIcon}<b id="shop-have"></b></p>
    <div class="shop" id="shop-list"></div>`, { cls: 'wide' });
  const render = () => {
    p.el.querySelector('#shop-have').textContent = fmt(S.chips);
    p.el.querySelector('#shop-list').innerHTML = TRICK_ORDER.map((id) => {
      const t = TRICKS[id];
      const locked = t.shop && !S.passes[t.shop];
      return `<div class="srow ${locked ? 'dim' : ''}">
        ${trickCardHTML(id, S.tricks[id] || 0)}
        <div class="sdesc"><b>${t.name}</b><p>${locked ? `${AREAS[t.shop].name}のVIPパスを持っていると入荷する。` : t.desc}</p></div>
        <button class="btn ${locked ? '' : 'primary'}" data-buy="${id}" ${locked || S.chips < t.price ? 'disabled' : ''}>${chipIcon}${t.price}</button>
      </div>`;
    }).join('');
  };
  p.el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-buy]');
    if (!b || b.disabled) return;
    const id = b.dataset.buy, t = TRICKS[id];
    if (S.chips < t.price) return;
    S.chips -= t.price;
    S.tricks[id] = (S.tricks[id] || 0) + 1;
    save(); refreshHUD();
    audio.sfx.chip();
    toast(`「${t.name}」を買った`);
    render();
  });
  render();
}

// ============ エレベーター ============
function openElevator() {
  const p = openPanel(`<h2 class="ph">VIPエレベーター</h2><p class="note">所持 ${chipIcon}<b id="ev-have"></b></p><div class="floors" id="ev-list"></div>`);
  const render = () => {
    p.el.querySelector('#ev-have').textContent = fmt(S.chips);
    p.el.querySelector('#ev-list').innerHTML = AREA_ORDER.map((id) => {
      const a = AREAS[id];
      const here = id === world.currentArea();
      const open = !a.pass || S.passes[id];
      return `<button class="floor ${here ? 'here' : ''} ${open ? '' : 'locked'}" data-f="${id}" ${here ? 'disabled' : ''}>
        <span class="fl">${a.floor}</span><span class="fn">${a.name}</span>
        <span class="fs">${here ? '現在地' : open ? '行く ▸' : `VIPパス ${chipIcon}${fmt(a.pass)}`}</span></button>`;
    }).join('');
  };
  p.el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-f]');
    if (!b || b.disabled) return;
    const id = b.dataset.f, a = AREAS[id];
    if (!a.pass || S.passes[id]) {
      p.close();
      return travel(id);
    }
    if (S.chips < a.pass) {
      audio.sfx.alert();
      toast(`チップが足りない（あと ${fmt(a.pass - S.chips)}）`);
      return;
    }
    const ok = await confirmBox(`「${a.name}」のVIPパスを ${fmt(a.pass)} チップで買いますか？`, '買う', 'やめる');
    if (!ok) return;
    S.chips -= a.pass;
    S.passes[id] = true;
    save(); refreshHUD();
    audio.sfx.unlock();
    toast(`VIPパス「${a.name}」を手に入れた`, 'gold');
    render();
  });
  render();
}

export async function travel(id) {
  document.body.classList.add('busy');
  audio.sfx.ding();
  await fade(true);
  world.loadArea(id);
  world.refreshMarkers();
  await sleep(200);
  await fade(false);
  document.body.classList.remove('busy');
  const a = AREAS[id];
  document.getElementById('area-name').textContent = `${a.floor}　${a.name}`;
  toast(`${a.floor}　${a.name}`);
}

// ============ 金庫の謎解き ============
function openSafe() {
  const d = [0, 0, 0, 0];
  const p = openPanel(`
    <h2 class="ph">ノアの古い金庫</h2>
    <p class="note">扉の刻印：「色の順に。紫・青・桃・金。合計は、もちろん21」</p>
    <div class="dials">${SAFE_COLORS.map((c, i) => `
      <div class="dial" style="--c:${c.color}">
        <button class="btn round" data-up="${i}" aria-label="${c.name}を増やす">▲</button>
        <output data-d="${i}">0</output>
        <button class="btn round" data-dn="${i}" aria-label="${c.name}を減らす">▼</button>
        <small>${c.name}${S.clues[c.key] ? '（メモあり）' : ''}</small>
      </div>`).join('')}</div>
    <p class="note center" id="safe-sum"></p>
    <button class="btn primary big wide-btn" id="safe-open">開ける</button>`);
  const render = () => {
    d.forEach((v, i) => { p.el.querySelector(`[data-d="${i}"]`).textContent = v; });
    p.el.querySelector('#safe-sum').textContent = `合計 ${d.reduce((a, b) => a + b, 0)}`;
  };
  p.el.addEventListener('click', async (e) => {
    const up = e.target.closest('[data-up]'), dn = e.target.closest('[data-dn]');
    if (up) { d[+up.dataset.up] = (d[+up.dataset.up] + 1) % 10; audio.sfx.click(); render(); }
    if (dn) { d[+dn.dataset.dn] = (d[+dn.dataset.dn] + 9) % 10; audio.sfx.click(); render(); }
    if (e.target.id === 'safe-open') {
      if (d.every((v, i) => v === SAFE_CODE[i])) {
        p.close();
        S.safeOpen = true;
        save();
        audio.sfx.unlock();
        await say('ノアの古い金庫', [
          'ダイヤルが重い音を立てて回った——金庫が開いた！',
          '中には古いチップの束、トリックカード、そして黄ばんだメモ。',
          '「ボトムディール：山札の底から都合のいいカードを抜く。手首が返る、その一瞬だけが隙。——オーナーの指示で覚えさせられた。N」',
        ]);
        gainChips(300);
        gainTrick('swap');
        gainClue('bottom');
        world.refreshMarkers();
      } else {
        audio.sfx.alert();
        p.el.classList.remove('shake');
        void p.el.offsetWidth;
        p.el.classList.add('shake');
        toast('カチリともしない……');
      }
    }
  });
  render();
}

// ============ オーナーの端末 ============
function openTerminal() {
  const p = openPanel(`
    <h2 class="ph">OWNER TERMINAL</h2>
    <p class="note">PASSWORD を選んでください。</p>
    <div class="pw">${COCKTAILS.map((c, i) => `<button class="btn" data-pw="${i}" style="--c:${c.color}"><i class="dot"></i>${c.name}</button>`).join('')}</div>`);
  p.el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-pw]');
    if (!b) return;
    const c = COCKTAILS[+b.dataset.pw];
    if (c.owner) {
      p.close();
      S.terminalOpen = true;
      save();
      audio.sfx.unlock();
      await say('オーナーの端末', ['ACCESS GRANTED.', ...NOA_FILE]);
      gainClue('rhythm');
      gainChips(400, '端末に残っていた「経費」');
      world.refreshMarkers();
    } else {
      audio.sfx.alert();
      b.disabled = true;
      toast('ACCESS DENIED');
    }
  });
}

