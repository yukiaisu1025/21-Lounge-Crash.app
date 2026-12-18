// 画面まわり：パネル、会話ウィンドウ、通知、HUD、手帳、設定、遊び方
import { S, save, playStyle, STYLE_LABEL, resetSave, cleanName, setName } from './state.js';
import { TRICKS, TRICK_ORDER, CLUES, TELL_ORDER, NOTE_ORDER, MAX_LOADOUT, JUST21_BONUS, VERSION, PUBLISHER, NAME_MAX, COURSES, payMult } from './data.js';
import * as audio from './audio.js';
import * as world from './world.js';
import { openTerms, openCredits } from './terms.js';

export const $ = (s, r = document) => r.querySelector(s);
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmt = (n) => Math.floor(n).toLocaleString('ja-JP');

export const chipIcon = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#7a1fd6" stroke="#f3d58a" stroke-width="2"/><circle cx="12" cy="12" r="5.5" fill="none" stroke="#f3d58a" stroke-width="1.5" stroke-dasharray="2.2 2"/><circle cx="12" cy="12" r="2.2" fill="#f3d58a"/></svg>`;
export const medalIcon = `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 2h4l1 6H8zM13 2h4l-1 6h-4z" fill="#b56bff"/><circle cx="12" cy="15" r="7" fill="#f3d58a" stroke="#8a6a1f" stroke-width="1.2"/><path d="M12 10.5l1.4 2.9 3.1.4-2.3 2.1.6 3.1-2.8-1.6-2.8 1.6.6-3.1-2.3-2.1 3.1-.4z" fill="#8a6a1f"/></svg>`;

// ---------- パネル ----------
export function openPanel(html, { cls = '', onClose, closable = true } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'scrim';
  wrap.innerHTML = `<div class="panel ${cls}" role="dialog" aria-modal="true">${closable ? '<button class="x" data-close aria-label="閉じる">×</button>' : ''}${html}</div>`;
  $('#layer').appendChild(wrap);
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    wrap.remove();
    onClose && onClose();
  };
  wrap.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) { audio.sfx.click(); close(); }
  });
  return { el: wrap.querySelector('.panel'), close, wrap };
}

export function anyPanelOpen() { return $('#layer').children.length > 0; }

// 一番上のパネルを閉じる（Esc キー・Android の戻るボタン）
export function closeTopPanel() {
  const top = $('#layer').lastElementChild;
  if (!top) return false;
  const x = top.querySelector('[data-close]');
  if (x) { x.click(); return true; }
  return true;
}

// ---------- 会話ウィンドウ ----------
export function dialog({ speaker = '', portrait = '', text, choices }) {
  return new Promise((resolve) => {
    const pages = Array.isArray(text) ? text : [text];
    const opts = choices && choices.length ? choices : [{ label: '閉じる', value: null }];
    let i = 0, typing = null;
    const p = openPanel(
      `<div class="dlg ${portrait ? 'has-p' : ''}">
        ${portrait ? `<div class="dlg-p">${portrait}</div>` : ''}
        <div class="dlg-body">
          ${speaker ? `<div class="dlg-name">${esc(speaker)}</div>` : ''}
          <div class="dlg-text" aria-live="polite"></div>
          <div class="dlg-ch"></div>
        </div>
      </div>`, { cls: 'dlg-panel', closable: false });
    const tEl = p.el.querySelector('.dlg-text');
    const cEl = p.el.querySelector('.dlg-ch');

    const finish = () => {
      clearInterval(typing); typing = null;
      tEl.textContent = pages[i];
      if (i < pages.length - 1) cEl.innerHTML = `<button class="btn" data-next>次へ ▸</button>`;
      else cEl.innerHTML = opts.map((c, k) =>
        `<button class="btn ${c.primary ? 'primary' : ''}" data-k="${k}" ${c.disabled ? 'disabled' : ''}>${esc(c.label)}</button>`).join('');
      const first = cEl.querySelector('button:not(:disabled)');
      if (first && matchMedia('(any-pointer: fine)').matches) first.focus({ preventScroll: true });
    };
    const show = () => {
      const chars = [...pages[i]];
      let n = 0;
      cEl.innerHTML = '';
      tEl.textContent = '';
      clearInterval(typing);
      typing = setInterval(() => {
        n += 2;
        tEl.textContent = chars.slice(0, n).join('');
        if (n >= chars.length) finish();
      }, 24);
    };
    p.el.addEventListener('click', (e) => {
      if (typing) { finish(); return; }
      if (e.target.closest('[data-next]')) { audio.sfx.click(); i++; show(); return; }
      const b = e.target.closest('[data-k]');
      if (b && !b.disabled) {
        audio.sfx.click();
        p.close();
        resolve(opts[+b.dataset.k].value);
      }
    });
    p.wrap.dataset.dialog = '1';
    show();
  });
}

export const confirmBox = (text, yes = 'はい', no = 'やめる') =>
  dialog({ text, choices: [{ label: yes, value: true, primary: true }, { label: no, value: false }] });

// ---------- 通知・HUD・暗転 ----------
export function toast(msg, kind = '') {
  const t = document.createElement('div');
  t.className = 'toast ' + kind;
  t.textContent = msg;
  $('#toasts').appendChild(t);
  setTimeout(() => t.classList.add('out'), 2600);
  setTimeout(() => t.remove(), 3200);
}

export function refreshHUD() {
  $('#hud-chips').textContent = fmt(S.chips);
  $('#hud-medals').textContent = fmt(S.medals);
}

export function fade(on) {
  return new Promise((r) => {
    $('#fade').classList.toggle('on', on);
    setTimeout(r, 420);
  });
}

// ---------- 手帳 ----------
export function trickCardHTML(id, count, extra = '') {
  const t = TRICKS[id];
  return `<div class="tcard ${count ? '' : 'none'}" style="--c:${t.color}" ${extra}>
    <div class="tc-g">${t.glyph}</div><div class="tc-n">${t.name}</div>
    ${count != null ? `<div class="tc-k">×${count}</div>` : ''}
  </div>`;
}

export function openNotebook(tab = 'tricks') {
  const p = openPanel(`
    <h2 class="ph">手帳</h2>
    <div class="tabs" role="tablist">
      <button class="tab" data-tab="tricks">トリック</button>
      <button class="tab" data-tab="clues">手がかり</button>
      <button class="tab" data-tab="record">記録</button>
    </div>
    <div class="tabbody"></div>`, { cls: 'wide' });
  const body = p.el.querySelector('.tabbody');
  const render = (t) => {
    p.el.querySelectorAll('.tab').forEach((b) => b.classList.toggle('on', b.dataset.tab === t));
    if (t === 'tricks') {
      body.innerHTML = `<p class="note">勝負の前に最大${MAX_LOADOUT}枚までテーブルに持ち込める。ショップはバーテンダーの「ジン」。</p>
        <div class="tlist">${TRICK_ORDER.map((id) => `
          <div class="trow ${S.tricks[id] ? '' : 'dim'}">${trickCardHTML(id, S.tricks[id] || 0)}
            <div><b>${TRICKS[id].name}</b><p>${TRICKS[id].desc}</p></div></div>`).join('')}</div>`;
    } else if (t === 'clues') {
      const tells = TELL_ORDER.map((id) => {
        const c = CLUES[id];
        return S.clues[id]
          ? `<li class="clue got"><b>${c.title}</b><p>${c.text}</p><small>${c.where}</small></li>`
          : `<li class="clue"><b>？？？</b><p>まだ見つけていない。手がかりは「${c.where.split('／')[0]}」のどこかにある。</p></li>`;
      }).join('');
      const notes = NOTE_ORDER.filter((id) => S.clues[id]).map((id) =>
        `<li class="clue got"><b>${CLUES[id].title}</b><p>${CLUES[id].text}</p><small>${CLUES[id].where}</small></li>`).join('');
      body.innerHTML = `<h3>ノアの癖とイカサマ</h3><ul class="clues">${tells}</ul>
        <h3>メモ</h3>${notes ? `<ul class="clues">${notes}</ul>` : '<p class="note">まだ何も書いていない。ラウンジを調べてみよう。</p>'}`;
    } else {
      const st = S.stats;
      const style = playStyle();
      const rows = [
        ['会員名', S.profile.name ? `${esc(S.profile.name)}` : '—'], ['会員番号', S.profile.memberNo || '—'],
        ['獲得メダル', fmt(S.medals)], ['所持チップ', fmt(S.chips)], ['プレイスタイル', STYLE_LABEL[style]],
        ['勝負した回数', `${st.matches} 回`], ['勝ち越し', `${st.clears} 回`], ['全勝（パーフェクト）', `${st.perfects} 回`],
        ['クラッシュ（0勝）', `${st.crashes} 回`], ['ジャスト21', `${st.just21} 回`], ['最高配当', `${fmt(st.biggestPayout)} チップ`],
        ['ターンの勝敗', `${st.wins}勝 ${st.losses}敗 ${st.pushes}分`], ['イカサマ指摘', `${st.cheatsCaught} 回`], ['再起チップ', `${st.rescues} 回`],
        ...COURSES.map((n) => [`自己ベスト（${n}ターン）`, st.best[n] ? `${st.best[n]}勝` : '—']),
      ];
      body.innerHTML = `<div class="stats">${rows.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>
        <p class="note">獲得メダルは勝った数だけ増え、減ることはない。今後つくる「獲得メダルランキング」に掲載される予定。</p>`;
    }
  };
  p.el.querySelector('.tabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-tab]');
    if (b) { audio.sfx.click(); render(b.dataset.tab); }
  });
  render(tab);
}

// ---------- 設定 ----------
export function openSettings({ inGame = true } = {}) {
  const s = S.settings;
  const qNow = () => world.QUALITY[world.currentQuality()].label;
  const qBtn = (id, label) => `<button class="seg-b ${s.quality === id ? 'on' : ''}" data-q="${id}">${label}</button>`;
  const p = openPanel(`
    <h2 class="ph">設定</h2>
    <div class="form">
      <section class="set-sec">
        <h3>画質</h3>
        <div class="segs" role="radiogroup" aria-label="画質">
          ${qBtn('auto', '自動')}${qBtn('low', '低')}${qBtn('mid', '中')}${qBtn('high', '高')}
        </div>
        <p class="note" id="q-desc"></p>
      </section>
      <section class="set-sec">
        <h3>サウンド</h3>
        <label class="rng"><span>BGM</span><input id="set-bgm" type="range" min="0" max="1" step="0.05" value="${s.bgm}"></label>
        <label class="rng"><span>効果音</span><input id="set-sfx" type="range" min="0" max="1" step="0.05" value="${s.sfx}"></label>
        <div class="segs" role="radiogroup" aria-label="BGM のスタイル">
          <button class="seg-b ${s.style === 'lofi' ? 'on' : ''}" data-style="lofi">ローファイ</button>
          <button class="seg-b ${s.style === 'jazz' ? 'on' : ''}" data-style="jazz">ジャズ</button>
        </div>
      </section>
      <section class="set-sec">
        <h3>操作</h3>
        <label class="rng"><span>視点の感度</span><input id="set-sens" type="range" min="0.4" max="2" step="0.1" value="${s.sens}"></label>
      </section>
      ${S.profile.name ? `<section class="set-sec">
        <h3>会員名</h3>
        <div class="name-row"><input id="set-name" maxlength="${NAME_MAX}" value="${esc(S.profile.name)}" autocomplete="off" aria-label="会員名"><button class="btn small" id="set-name-go">変更</button></div>
      </section>` : ''}
      <section class="set-sec links">
        <button class="btn ghost small" id="set-terms">利用規約</button>
        <button class="btn ghost small" id="set-credits">クレジット</button>
        ${inGame ? '<button class="btn danger small" id="set-reset">セーブデータを消す</button>' : ''}
      </section>
      <p class="ver">${PUBLISHER} ／ ${VERSION}</p>
    </div>`, { cls: 'settings' });
  const desc = () => {
    const q = world.QUALITY[world.currentQuality()];
    p.el.querySelector('#q-desc').textContent = (s.quality === 'auto' ? `この端末では「${qNow()}」で動いています。` : '') + q.desc;
  };
  desc();
  const upd = () => {
    s.bgm = +p.el.querySelector('#set-bgm').value;
    s.sfx = +p.el.querySelector('#set-sfx').value;
    s.sens = +p.el.querySelector('#set-sens').value;
    audio.setVolumes(s.bgm, s.sfx);
    save();
  };
  p.el.querySelectorAll('input[type=range]').forEach((r) => r.addEventListener('input', upd));
  p.el.addEventListener('click', async (e) => {
    const q = e.target.closest('[data-q]');
    if (q) {
      audio.sfx.click();
      s.quality = q.dataset.q;
      save();
      world.applyQuality();
      p.el.querySelectorAll('[data-q]').forEach((x) => x.classList.toggle('on', x === q));
      desc();
      return;
    }
    const b = e.target.closest('[data-style]');
    if (b) {
      audio.sfx.click();
      s.style = b.dataset.style;
      audio.setStyle(s.style);
      save();
      p.el.querySelectorAll('[data-style]').forEach((x) => x.classList.toggle('on', x === b));
      return;
    }
    const id = e.target.closest('button')?.id;
    if (id === 'set-name-go') {
      const n = cleanName(p.el.querySelector('#set-name').value, NAME_MAX);
      if (!n) { toast('名前を入力してください'); return; }
      setName(n);
      p.el.querySelector('#set-name').value = n;
      audio.sfx.ding();
      toast(`会員名を「${n}」にしました`, 'gold');
    } else if (id === 'set-terms') { audio.sfx.click(); openTerms(); }
    else if (id === 'set-credits') { audio.sfx.click(); openCredits(); }
    else if (id === 'set-reset') {
      const ok = await confirmBox('チップ・メダル・手がかり・会員名がすべて消えます。本当に最初からやり直しますか？', '消して最初から', 'やめる');
      if (ok) { resetSave(); location.reload(); }
    }
  });
}

// ---------- 遊び方 ----------
export function openHelp() {
  const rows = [3, 4, 5].map((w) => `<div><span>${w}勝</span><b>×${payMult(5, w)}</b><small>${w === 5 ? '全勝' : ''}</small></div>`).join('');
  openPanel(`
    <h2 class="ph">遊び方</h2>
    <div class="help">
      <h3>ラウンジを歩く</h3>
      <p><b>パソコン</b>：WASD／矢印キーで移動、マウスをドラッグして見回す。光るひし形のある物をクリック（または E キー）で調べる。</p>
      <p><b>スマホ</b>：画面左をなぞって移動、右をなぞって見回す。物をタップするか「調べる」ボタン。</p>
      <h3>勝負のルール：nターンで何回勝てるか</h3>
      <p>ノアのテーブルで「ターン数（${COURSES.join('・')}）」と賭けるチップを決める。決めたターン数だけ 21 で勝負し、最後に<b>勝った回数</b>で配当が決まる（賭け金 × 倍率）。負けても勝負は続く。勝ち越せばチップが増え、全勝すると倍率が大きく跳ね上がる。1勝もできないとクラッシュ。</p>
      <p class="note">例：5ターンの勝負</p>
      <div class="mult">${rows}</div>
      <h3>21バトル</h3>
      <p>A は 1 か 11、J・Q・K は 10。ノアと交互にカードを引き、21 に近い方が勝ち。22 以上はバースト負け。ちょうど 21 で勝つと「ジャスト21」で、最後の配当倍率に +${JUST21_BONUS}。</p>
      <h3>トリックカードと手がかり</h3>
      <p>トリックカードは1回の勝負に最大${MAX_LOADOUT}枚まで持ち込める。ラウンジにはノアの癖やイカサマの手口の手がかりが隠れている。見つけると、勝負中の「観察メモ」に表示される。</p>
      <p>VIPパスを買うと、エレベーターで地下倉庫・オーナー室・屋上テラスへ行ける。</p>
    </div>`, { cls: 'wide' });
}
