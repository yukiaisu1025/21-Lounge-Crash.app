// 起動演出（YUKIGROUP ロゴ）、タイトル画面、はじめての人向けチュートリアル
import { S, save, hasProgress, cleanName, setName, ensureMemberNo } from './state.js';
import { VERSION, PUBLISHER, NAME_MAX, MAX_LOADOUT, COURSES, payMult, JUST21_BONUS } from './data.js';
import { $, esc, fmt, openPanel, toast, chipIcon, medalIcon } from './ui.js';
import { logoSVG } from './brand.js';
import * as audio from './audio.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const isTouch = matchMedia('(pointer: coarse)').matches;

// ---------- 起動ロゴ ----------
// ready が終わり、かつロゴを見せる最低時間が過ぎたら消す。タップで早送り
export async function runSplash(ready) {
  const el = $('#splash');
  if (!el) { await ready; return; }
  let skip = false;
  const onSkip = () => { skip = true; };
  el.addEventListener('pointerdown', onSkip);
  addEventListener('keydown', onSkip, { once: true });
  const minEnd = 2600;
  await ready;
  while (!skip && performance.now() < minEnd) await sleep(50);
  el.classList.add('out');
  await sleep(650);
  el.remove();
}

// ---------- タイトル ----------
export function initTitle({ webgl, onStart, onSettings, onTerms, onCredits }) {
  $('#t-ver').textContent = VERSION;
  $('#t-pub').innerHTML = `${logoSVG({ layout: 'row' })}<small>© 2026 ${PUBLISHER}</small>`;
  const menu = $('#title-menu');
  const start = $('#title-start');
  const msg = (t) => { $('#title-msg').textContent = t; };
  let opened = false;

  const renderMenu = () => {
    const cont = hasProgress();
    const who = S.profile.name ? `${esc(S.profile.name)}様` : 'おかえりなさい';
    menu.innerHTML = `
      ${cont ? `<button class="t-item main" data-m="continue"><span>つづきから</span><small>${who} ／ ${medalIcon}${fmt(S.medals)} ／ ${chipIcon}${fmt(S.chips)}</small></button>
        <button class="t-item" data-m="new"><span>はじめから</span></button>`
        : `<button class="t-item main" data-m="new"><span>はじめる</span><small>会員登録とチュートリアルから</small></button>`}
      <button class="t-item" data-m="settings"><span>設定</span></button>
      <button class="t-item" data-m="terms"><span>利用規約</span></button>
      <button class="t-item" data-m="credits"><span>クレジット</span></button>`;
    if (!webgl) menu.querySelectorAll('[data-m="continue"],[data-m="new"]').forEach((b) => { b.disabled = true; });
  };

  const open = () => {
    if (opened) return;
    opened = true;
    audio.init();
    audio.setVolumes(S.settings.bgm, S.settings.sfx);
    audio.setStyle(S.settings.style);
    audio.setMood('explore');
    audio.sfx.ding();
    start.hidden = true;
    renderMenu();
    menu.hidden = false;
    $('#title').classList.add('menu-on');
    if (!webgl) msg('このブラウザでは3D表示（WebGL）が使えないため、遊ぶことができません。別のブラウザでお試しください。');
    if (matchMedia('(any-pointer: fine)').matches) menu.querySelector('button:not(:disabled)')?.focus({ preventScroll: true });
  };
  $('#title').addEventListener('click', (e) => { if (!opened && !e.target.closest('.t-foot')) open(); });
  addEventListener('keydown', (e) => {
    if (!opened && $('#title') && !$('#splash') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(); }
  });

  menu.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-m]');
    if (!b || b.disabled || document.body.classList.contains('busy')) return;
    audio.sfx.click();
    const m = b.dataset.m;
    if (m === 'settings') onSettings();
    else if (m === 'terms') onTerms();
    else if (m === 'credits') onCredits();
    else {
      msg('');
      const r = await onStart(m);
      if (r === 'declined') msg('利用規約に同意いただくと、遊ぶことができます。');
      renderMenu();
    }
  });
  return { refresh: renderMenu };
}

// ---------- チュートリアル ----------
const ICON = {
  explore: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="21" cy="21" r="12" fill="none" stroke="currentColor" stroke-width="3.5"/><path d="M30 30l11 11" stroke="currentColor" stroke-width="4.5" stroke-linecap="round"/><path d="M21 14l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="currentColor"/></svg>',
  declare: '<svg viewBox="0 0 48 48" aria-hidden="true"><ellipse cx="24" cy="34" rx="15" ry="5" fill="none" stroke="currentColor" stroke-width="3"/><path d="M9 34v-6M39 34v-6" stroke="currentColor" stroke-width="3"/><ellipse cx="24" cy="28" rx="15" ry="5" fill="none" stroke="currentColor" stroke-width="3"/><path d="M24 4l3 6 6 1-4.5 4 1 6.5L24 18l-5.5 3.5 1-6.5L15 11l6-1z" fill="currentColor"/></svg>',
  battle: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="6" y="10" width="20" height="28" rx="3" transform="rotate(-10 16 24)" fill="none" stroke="currentColor" stroke-width="3"/><rect x="20" y="8" width="20" height="28" rx="3" transform="rotate(8 30 22)" fill="currentColor" opacity=".9"/><text x="30" y="27" text-anchor="middle" font-size="12" font-weight="700" fill="#1a0b2c" transform="rotate(8 30 22)">21</text></svg>',
  mouse: '<svg viewBox="0 0 48 48" aria-hidden="true"><rect x="14" y="6" width="20" height="34" rx="10" fill="none" stroke="currentColor" stroke-width="3"/><path d="M24 6v12M14 18h20" stroke="currentColor" stroke-width="2.4"/><path d="M4 22h6M38 22h6M4 22l3-3M4 22l3 3M44 22l-3-3M44 22l-3 3" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
  tap: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="20" cy="14" r="7" fill="none" stroke="currentColor" stroke-width="2.4" opacity=".6"/><path d="M20 14v16l-4-3c-2-1.5-4.5 1-3 3l7 9h14l3-11c.5-2-1-3.5-3-3.5H27v-3c0-2-3-2-3 0v3-10.5c0-2.5-4-2.5-4 0z" fill="currentColor"/></svg>',
};

const card = (r, s = '♠', c = '#2a1b3d') => `<span class="mini-card" style="--sc:${c}"><b>${r}</b><i>${s}</i></span>`;

function stepName() {
  const no = ensureMemberNo();
  return `
    <p class="tut-lead">ようこそ、<b>21 LOUNGE</b> へ。<br>会員証にお名前を刻みます。</p>
    <div class="tut-name">
      <div class="member-card" aria-hidden="true">
        <div class="mc-top"><span class="mc-brand">21 LOUNGE</span><span class="mc-tag">MEMBER'S CARD</span></div>
        <div class="mc-chip"></div>
        <div class="mc-name" id="mc-name">${S.profile.name ? esc(S.profile.name) : 'YOUR NAME'}</div>
        <div class="mc-bot"><span>No. ${no}</span><span>MEMBERS ONLY</span></div>
      </div>
      <label class="tut-field">
        <span>お名前<small>（${NAME_MAX}文字まで）</small></span>
        <input id="tut-name" maxlength="${NAME_MAX * 2}" value="${esc(S.profile.name || '')}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="next" placeholder="例：ユキ">
      </label>
      <p class="note">ディーラーのノアが、この名前であなたを呼びます。あとから設定で変えられます。<br>本名・住所などの個人情報は入れないでください。</p>
    </div>`;
}

function stepControls(tab) {
  const pc = `
    <div class="ctl-grid">
      <div class="ctl"><div class="ctl-fig keys"><span></span><kbd>W</kbd><span></span><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></div><b>歩く</b><small>矢印キーでもOK。Shift を押しながらで走る</small></div>
      <div class="ctl"><div class="ctl-fig">${ICON.mouse}</div><b>見回す</b><small>画面をドラッグ</small></div>
      <div class="ctl"><div class="ctl-fig"><kbd class="w">E</kbd><em>／</em><kbd class="w">クリック</kbd></div><b>調べる・話す</b><small>光るひし形が目印</small></div>
      <div class="ctl"><div class="ctl-fig"><kbd>H</kbd><kbd>S</kbd></div><b>ヒット／スタンド</b><small>カード勝負のとき</small></div>
      <div class="ctl"><div class="ctl-fig"><kbd>N</kbd></div><b>手帳</b><small>手がかり・トリックカード・記録</small></div>
      <div class="ctl"><div class="ctl-fig"><kbd class="w">Esc</kbd></div><b>閉じる</b><small>開いている画面を閉じる</small></div>
    </div>`;
  const phone = `
    <div class="phone-demo" aria-hidden="true">
      <div class="pd-zone l"><span class="pd-ring"><i></i></span><b>移動</b><small>左側をなぞる</small></div>
      <div class="pd-zone r"><span class="pd-swipe"></span><b>見回す</b><small>右側をなぞる</small></div>
      <span class="pd-btn">調べる</span>
      <span class="pd-dia"></span>
    </div>
    <ul class="tut-list">
      <li>${ICON.tap}<span><b>光るひし形の物をタップ</b>すると調べられます。近くにいると右下に「調べる」ボタンが出ます。</span></li>
      <li><span class="li-k">手帳</span><span>画面右上のボタンで、手がかり・トリックカード・記録を見られます。</span></li>
      <li><span class="li-k">戻る</span><span>Android の戻るボタンで、開いている画面を閉じます。</span></li>
    </ul>`;
  return `
    <div class="tabs pill-tabs" role="tablist">
      <button class="tab ${tab === 'pc' ? 'on' : ''}" data-ctl="pc">パソコン</button>
      <button class="tab ${tab === 'phone' ? 'on' : ''}" data-ctl="phone">スマホ</button>
    </div>
    ${tab === 'pc' ? pc : phone}`;
}

function stepHowTo() {
  return `
    <div class="flow">
      <div class="flow-c"><span class="fn">1</span><div class="fi">${ICON.explore}</div><b>探索</b><p>ラウンジを歩いて、ノアの癖（手がかり）、隠れたチップ、トリックカードを集める。</p></div>
      <div class="flow-c"><span class="fn">2</span><div class="fi">${ICON.declare}</div><b>ターン数を決める</b><p>ノアのテーブルで、勝負するターン数（${COURSES.join('・')}）と賭けるチップを決める。</p></div>
      <div class="flow-c"><span class="fn">3</span><div class="fi">${ICON.battle}</div><b>21バトル</b><p>決めたターン数だけ勝負。ノアと交互にカードを引き、21に近いほうが勝ち。22以上はバースト（負け）。</p></div>
    </div>
    <div class="rule-row">
      <div class="rule"><div class="cards">${card('A')}<em>= 1 か 11</em></div></div>
      <div class="rule"><div class="cards">${card('J', '♥', '#c2185b')}${card('Q', '♦', '#c2185b')}${card('K')}<em>= 10</em></div></div>
      <div class="rule"><div class="cards">${card('2〜10', '♣')}<em>= 数字どおり</em></div></div>
    </div>
    <div class="result-row">
      <div class="res dream"><b>WIN ×${payMult(5, 3)}〜</b><p><strong>勝った回数</strong>で配当が決まる。勝ち越せばチップが増え、全勝なら大当たり（5ターン全勝で ×${payMult(5, 5)}）。</p></div>
      <div class="res crash"><b>CRASH</b><p>負けても勝負は続く。でも<strong>1勝もできない</strong>と、賭けたチップはすべて砕ける。長い勝負ほど、勝ち数が少ないと配当は出ない。</p></div>
    </div>
    <p class="note center">トリックカードは1回の勝負に${MAX_LOADOUT}枚まで。ちょうど21で勝つと「ジャスト21」で配当倍率 +${JUST21_BONUS}。</p>`;
}

const STEPS = [
  { key: 'name', title: '会員登録', label: '名前' },
  { key: 'ctl', title: '操作方法', label: '操作方法' },
  { key: 'how', title: 'プレイの仕方', label: 'プレイの仕方' },
];

export function runTutorial() {
  return new Promise((resolve) => {
    let step = 0;
    let ctlTab = isTouch ? 'phone' : 'pc';
    const p = openPanel(`
      <ol class="steps">${STEPS.map((s, i) => `<li data-i="${i}"><span>${i + 1}</span>${s.label}</li>`).join('')}</ol>
      <h2 class="ph tut-h"></h2>
      <div class="tut-body"></div>
      <div class="tut-nav">
        <button class="btn ghost" data-nav="back">戻る</button>
        <span class="sp"></span>
        <button class="btn ghost" data-nav="skip">スキップ</button>
        <button class="btn primary" data-nav="next">次へ</button>
      </div>`, { cls: 'wide tut', closable: false });
    const body = p.el.querySelector('.tut-body');
    const nameOk = () => !!cleanName(p.el.querySelector('#tut-name')?.value || '', NAME_MAX);

    const render = () => {
      const st = STEPS[step];
      p.el.querySelectorAll('.steps li').forEach((li, i) => {
        li.classList.toggle('on', i === step);
        li.classList.toggle('done', i < step);
      });
      p.el.querySelector('.tut-h').textContent = st.title;
      body.innerHTML = st.key === 'name' ? stepName() : st.key === 'ctl' ? stepControls(ctlTab) : stepHowTo();
      body.scrollTop = 0;
      body.classList.remove('in'); void body.offsetWidth; body.classList.add('in');
      const back = p.el.querySelector('[data-nav="back"]');
      const skip = p.el.querySelector('[data-nav="skip"]');
      const next = p.el.querySelector('[data-nav="next"]');
      back.style.visibility = step > 0 ? 'visible' : 'hidden';
      skip.hidden = step === 0 || step === STEPS.length - 1;
      next.textContent = step === STEPS.length - 1 ? 'ラウンジへ入る' : '次へ';
      if (st.key === 'name') {
        const inp = p.el.querySelector('#tut-name');
        const sync = () => {
          const n = cleanName(inp.value, NAME_MAX);
          p.el.querySelector('#mc-name').textContent = n || 'YOUR NAME';
          next.disabled = !n;
        };
        inp.addEventListener('input', sync);
        inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && nameOk()) { e.preventDefault(); go(1); } });
        sync();
        if (!isTouch) inp.focus({ preventScroll: true });
      } else next.disabled = false;
      p.el.scrollTop = 0;
    };

    const go = (d) => {
      if (STEPS[step].key === 'name' && d > 0) {
        const n = cleanName(p.el.querySelector('#tut-name').value, NAME_MAX);
        if (!n) { toast('名前を入力してください'); return; }
        setName(n);
        audio.sfx.chip();
      } else audio.sfx.click();
      step += d;
      if (step >= STEPS.length) {
        S.tutorialDone = true;
        S.seenHelp = true;
        save();
        p.close();
        resolve(true);
        return;
      }
      render();
    };

    p.el.addEventListener('click', (e) => {
      const c = e.target.closest('[data-ctl]');
      if (c) { audio.sfx.click(); ctlTab = c.dataset.ctl; render(); return; }
      const n = e.target.closest('[data-nav]');
      if (!n || n.disabled) return;
      if (n.dataset.nav === 'next') go(1);
      else if (n.dataset.nav === 'back') go(-1);
      else if (n.dataset.nav === 'skip') { audio.sfx.click(); step = STEPS.length - 1; render(); }
    });
    render();
  });
}
