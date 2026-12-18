// 起動とつなぎ込み：ロゴ → タイトル →（利用規約・チュートリアル）→ ラウンジ
import { S, save, hasProgress, resetSave } from './state.js';
import * as audio from './audio.js';
import { installCursor } from './cursor.js';
import * as world from './world.js';
import * as battle from './battle.js';
import * as story from './story.js';
import { AREAS } from './data.js';
import { $, refreshHUD, openNotebook, openSettings, openHelp, anyPanelOpen, closeTopPanel, confirmBox, fade } from './ui.js';
import { runSplash, initTitle, runTutorial } from './intro.js';
import { openTerms, openCredits, termsAccepted } from './terms.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let playing = false;

installCursor();
refreshHUD();

// 縦画面では遊べない（横向きにするよう案内を出し、操作も止める）
const portraitMQ = matchMedia('(orientation: portrait)');
const isPortrait = () => portraitMQ.matches;
const syncRotate = () => document.body.classList.toggle('rotate-lock', isPortrait());
portraitMQ.addEventListener('change', syncRotate);
syncRotate();
const blocked = () => isPortrait() || anyPanelOpen() || battle.inBattle() || document.body.classList.contains('busy');

let resumeArea = AREAS[S.area] ? S.area : 'main';
const webgl = world.init($('#view'), { blocked, onInteract: story.handle, markerState: story.markerState });

battle.setHooks({
  onEnter: () => world.setMode('table'),
  onExit: () => { world.setMode('play'); world.refreshMarkers(); },
});

// ロゴを見せている間に、フォントとタイトル背景のラウンジを用意する
const ready = (async () => {
  await Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), sleep(1500)]);
  if (webgl) {
    world.loadArea('main');
    S.area = resumeArea;
    save();
    world.refreshMarkers();
  }
})();

initTitle({
  webgl,
  onStart: start,
  onSettings: () => openSettings({ inGame: false }),
  onTerms: () => openTerms(),
  onCredits: () => openCredits(),
});

// タイトルの「はじめる／つづきから／はじめから」
async function start(kind) {
  if (!webgl) return;
  if (!termsAccepted()) {
    const ok = await openTerms({ agree: true });
    if (!ok) return 'declined';
  }
  if (kind === 'new' && hasProgress()) {
    const ok = await confirmBox('今のセーブデータ（チップ・メダル・手がかり・会員名）を消して、最初から遊びますか？', '消して最初から', 'やめる');
    if (!ok) return;
    resetSave();
    resumeArea = 'main';
    refreshHUD();
  }
  if (!S.profile.name || !S.tutorialDone) await runTutorial();
  await enterLounge();
}

async function enterLounge() {
  document.body.classList.add('busy');
  audio.sfx.ding();
  $('#title').classList.add('out');
  await fade(true);
  world.loadArea(resumeArea);
  world.refreshMarkers();
  world.setMode('play');
  $('#title').remove();
  refreshHUD();
  const a = AREAS[world.currentArea()];
  $('#area-name').textContent = `${a.floor}　${a.name}`;
  await sleep(150);
  await fade(false);
  playing = true;
  document.body.classList.remove('busy');
  document.body.classList.add('playing');
}

$('#btn-note').addEventListener('click', () => { audio.sfx.click(); openNotebook(); });
$('#btn-set').addEventListener('click', () => { audio.sfx.click(); openSettings(); });
$('#btn-help').addEventListener('click', () => { audio.sfx.click(); openHelp(); });
$('#act-btn').addEventListener('click', () => world.interactFocus());

addEventListener('keydown', (e) => {
  if (isPortrait()) { e.preventDefault(); return; }
  if (e.key === 'Escape') { closeTopPanel(); return; }
  if (battle.battleKey(e)) { e.preventDefault(); return; }
  if (!playing || anyPanelOpen() || battle.inBattle()) return;
  if (e.key === 'n' || e.key === 'N' || e.key === 'Tab') { e.preventDefault(); openNotebook(); }
});

// Android アプリ：戻るボタン
const App = window.Capacitor?.Plugins?.App;
if (App) {
  App.addListener('backButton', async () => {
    if (anyPanelOpen()) { closeTopPanel(); return; }
    if (battle.inBattle()) { document.getElementById('b-quit')?.click(); return; }
    if (await confirmBox('ゲームを終了しますか？（進行は自動で保存されています）', '終了する', '続ける')) App.exitApp();
  });
}

await runSplash(ready);
