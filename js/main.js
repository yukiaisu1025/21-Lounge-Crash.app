// 起動とつなぎ込み
import { S, save } from './state.js';
import * as audio from './audio.js';
import { installCursor } from './cursor.js';
import * as world from './world.js';
import * as battle from './battle.js';
import * as story from './story.js';
import { AREAS } from './data.js';
import { $, fmt, refreshHUD, openNotebook, openSettings, openHelp, anyPanelOpen, closeTopPanel, confirmBox } from './ui.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let playing = false;

installCursor();
refreshHUD();

const blocked = () => anyPanelOpen() || battle.inBattle() || document.body.classList.contains('busy');

const resumeArea = AREAS[S.area] ? S.area : 'main';
const ok = world.init($('#view'), { blocked, onInteract: story.handle, markerState: story.markerState });

battle.setHooks({
  onEnter: () => world.setMode('table'),
  onExit: () => { world.setMode('play'); world.refreshMarkers(); },
});

if (!ok) {
  $('#title-go').disabled = true;
  $('#title-msg').textContent = 'このブラウザでは3D表示（WebGL）が使えません。別のブラウザでお試しください。';
} else {
  await Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), sleep(1500)]);
  world.loadArea('main');
  S.area = resumeArea;
  save();
  world.refreshMarkers();
}

if (S.stats.sets > 0 || S.medals > 0) {
  $('#title-msg').textContent = `おかえりなさい。メダル ${fmt(S.medals)} 枚 ／ チップ ${fmt(S.chips)} 枚`;
}

$('#title-go').addEventListener('click', async () => {
  audio.init();
  audio.setVolumes(S.settings.bgm, S.settings.sfx);
  audio.setStyle(S.settings.style);
  audio.setMood('explore');
  audio.sfx.ding();
  document.body.classList.add('busy');
  $('#title').classList.add('out');
  if (resumeArea !== 'main') {
    await sleep(300);
    world.loadArea(resumeArea);
    world.refreshMarkers();
  } else {
    world.loadArea('main');
    world.refreshMarkers();
  }
  await sleep(500);
  $('#title').remove();
  world.setMode('play');
  playing = true;
  document.body.classList.remove('busy');
  document.body.classList.add('playing');
  const a = AREAS[world.currentArea()];
  $('#area-name').textContent = `${a.floor}　${a.name}`;
  if (!S.seenHelp) {
    S.seenHelp = true;
    save();
    openHelp();
  }
});

$('#btn-note').addEventListener('click', () => { audio.sfx.click(); openNotebook(); });
$('#btn-set').addEventListener('click', () => { audio.sfx.click(); openSettings(); });
$('#btn-help').addEventListener('click', () => { audio.sfx.click(); openHelp(); });
$('#act-btn').addEventListener('click', () => world.interactFocus());

addEventListener('keydown', (e) => {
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
