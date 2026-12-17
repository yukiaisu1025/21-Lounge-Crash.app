// 3D ラウンジのエンジン：描画、移動、当たり判定、調べる対象の判定、エリア移動
import * as THREE from '../vendor/three.module.min.js';
import { EffectComposer, RenderPass, UnrealBloomPass, OutputPass, ShaderPass } from '../vendor/three-post.min.js';
import * as TX from './textures.js';
import { AREA_BUILDERS } from './areas.js';
import { S, save } from './state.js';

let renderer, scene, camera, clock, holder;
let composer = null, glowComp = null, curAA = null, lastDraw = 0;
let area = null, areaId = null;
let blocked = () => false;               // UI が開いているときは操作しない
let onInteract = () => {};
let markerState = () => 'done';
let ready = false;
let mode = 'title';                      // title | play | table
const P = { x: 0, z: 0, yaw: 0, pitch: -0.05, vx: 0, vz: 0, bob: 0 };
const keys = new Set();
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const isTouch = matchMedia('(pointer: coarse)').matches;
let focus = null, hover = null, hoverXY = null, hoverDirty = false;
const joy = { id: null, x0: 0, y0: 0, dx: 0, dy: 0 };
const look = { id: null, x: 0, y: 0, sx: 0, sy: 0, moved: false, t0: 0 };
let tableCam = null;
let frame = 0;
const markers = [];

// ---------- 画質 ----------
// scale: 画面の解像度の倍率 / maxRatio: 高精細画面での上限 / aa: ギザギザ除去 / bloom: 光のにじみ / fps: 描画の上限
export const QUALITY = {
  low: { label: '低', desc: '解像度を下げ、30fps で動かします。電池と発熱を抑えたいとき・古い端末向け。', scale: 0.7, maxRatio: 1, aa: false, bloom: false, fps: 30 },
  mid: { label: '中', desc: 'なめらかさと見た目のバランス。多くのスマホ向け。', scale: 1, maxRatio: 1.25, aa: true, bloom: false, fps: 60 },
  high: { label: '高', desc: '高解像度に加えて、ネオンの光がにじむ演出（ブルーム）が付きます。パソコン・高性能なスマホ向け。', scale: 1, maxRatio: 2, aa: true, bloom: true, fps: 60 },
};
export const autoQuality = () => (isTouch || (navigator.deviceMemory && navigator.deviceMemory < 4) ? 'mid' : 'high');
export const currentQuality = () => {
  const q = S.settings.quality || 'auto';
  return QUALITY[q] ? q : autoQuality();
};
let Q = QUALITY.high;

function createRenderer(aa) {
  try {
    const r = new THREE.WebGLRenderer({ antialias: aa, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.2;
    return r;
  } catch (e) {
    return null;
  }
}

// 画質「高」：ネオンなど光る物だけをにじませる（それ以外を一時的に黒くして描いた画像をぼかし、元の画像に足す）
const darkMat = new THREE.MeshBasicMaterial({ color: 0x000000, fog: false });
const stash = new Map();
// 光る物：トーンマップを外した素材（ネオン管・看板・画面など）。ふんわりした光の玉（加算合成）はそれ自体がにじみなので除く
const glows = (m) => !Array.isArray(m) && m.toneMapped === false && !m.userData.noGlow && m.blending !== THREE.AdditiveBlending;
function darken(o) {
  const m = o.material;
  if (!m || !o.visible || !(o.isMesh || o.isLine || o.isSprite || o.isPoints) || glows(m)) return;
  stash.set(o, m);
  if ((o.isMesh || o.isLine) && !m.transparent) o.material = darkMat;   // 不透明な物は黒にして、奥の光をさえぎる
  else o.visible = false;                                                 // 半透明・スプライトは一時的に消す
}

function setupComposer() {
  if (composer) { composer.dispose(); glowComp.dispose(); composer = glowComp = null; }
  if (!Q.bloom) return;
  glowComp = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }));
  glowComp.renderToScreen = false;
  glowComp.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.9, 0.2, 0);
  bloom.bloomTintColors[2].setScalar(0.6);   // 広すぎるにじみは弱めて、部屋全体がかすまないようにする
  bloom.bloomTintColors[3].setScalar(0.2);
  bloom.bloomTintColors[4].setScalar(0);
  glowComp.addPass(bloom);
  const mix = new ShaderPass(new THREE.ShaderMaterial({
    uniforms: { baseTexture: { value: null }, glowTexture: { value: glowComp.renderTarget2.texture } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D baseTexture; uniform sampler2D glowTexture; varying vec2 vUv; void main() { gl_FragColor = texture2D(baseTexture, vUv) + texture2D(glowTexture, vUv) * 0.8; }',
  }), 'baseTexture');
  mix.needsSwap = true;
  composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(mix);
  composer.addPass(new OutputPass());
}

function renderGlow(dt) {
  const bg = scene.background;
  scene.background = null;
  scene.traverse(darken);
  glowComp.render(dt);
  for (const [o, m] of stash) { if (o.material === darkMat) o.material = m; else o.visible = true; }
  stash.clear();
  scene.background = bg;
  composer.render(dt);
}

// 設定画面から呼ぶ。ギザギザ除去の有無が変わるときは描画器を作り直す
export function applyQuality() {
  Q = QUALITY[currentQuality()];
  if (!renderer) return;
  if (curAA !== Q.aa) {
    const nr = createRenderer(Q.aa);
    if (nr) {
      const old = renderer;
      old.setAnimationLoop(null);
      holder.replaceChild(nr.domElement, old.domElement);
      old.dispose();
      renderer = nr;
      curAA = Q.aa;
      bindCanvas(renderer.domElement);
      renderer.setAnimationLoop(loop);
    }
  }
  setupComposer();
  resize();
}

export function init(container, opts) {
  ({ blocked, onInteract, markerState } = opts);
  holder = container;
  Q = QUALITY[currentQuality()];
  renderer = createRenderer(Q.aa);
  if (!renderer) return false;
  curAA = Q.aa;
  container.appendChild(renderer.domElement);
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(70, 1, 0.05, 400);
  camera.rotation.order = 'YXZ';
  clock = new THREE.Clock();
  setupComposer();
  resize();
  addEventListener('resize', resize);
  bindWindow();
  bindCanvas(renderer.domElement);
  renderer.setAnimationLoop(loop);
  return true;
}

function resize() {
  const w = innerWidth, h = innerHeight;
  const pr = Math.min(window.devicePixelRatio || 1, Q.maxRatio) * Q.scale;
  renderer.setPixelRatio(pr);
  renderer.setSize(w, h);
  if (composer) {
    composer.setPixelRatio(pr); composer.setSize(w, h);
    glowComp.setPixelRatio(pr * 0.5); glowComp.setSize(w, h);   // にじみは半分の解像度で十分
  }
  camera.aspect = w / h;
  camera.fov = w < h ? 82 : 70;
  camera.updateProjectionMatrix();
}

// ---------- エリア ----------
function dispose(obj) {
  obj.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    for (const m of ms) {
      if (m.userData.shared) continue;
      for (const k of ['map', 'emissiveMap']) if (m[k] && !m[k].userData.keep) m[k].dispose();
      m.dispose();
    }
  });
}

export function loadArea(id, { spawn = true } = {}) {
  if (area) { scene.remove(area.group); dispose(area.group); }
  markers.length = 0;
  area = AREA_BUILDERS[id]();
  areaId = id;
  scene.add(area.group);
  scene.background = new THREE.Color(area.bg);
  scene.fog = new THREE.Fog(...area.fog);
  for (const it of area.interactables) {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: TX.diamond(), color: 0xffd98a, transparent: true, depthWrite: false, toneMapped: false }));
    if (it.markerPos) s.position.copy(it.markerPos);
    else s.position.copy(it.point).add(new THREE.Vector3(0, it.markerY, 0));
    s.scale.set(0.16, 0.16, 1);
    s.userData.base = s.position.y;
    s.userData.it = it;
    area.group.add(s);
    markers.push(s);
  }
  if (spawn) {
    P.x = area.spawn.x; P.z = area.spawn.z; P.yaw = area.spawn.yaw; P.pitch = -0.05;
    P.vx = P.vz = 0;
  }
  S.area = id;
  save();
  ready = true;
  syncTitleProps();
  placeCamera(0);
}

// タイトル画面では、画面の文字と重なる奥のネオン看板を消しておく
function syncTitleProps() {
  const sign = area && area.group.getObjectByName('sign21');
  if (sign) sign.visible = mode !== 'title';
}

export const currentArea = () => areaId;

export function setMode(m) {
  mode = m;
  syncTitleProps();
  if (m === 'table') {
    tableCam = { t: 0, from: camera.position.clone(), fromQ: camera.quaternion.clone() };
  } else if (m === 'play' && tableCam) {
    tableCam = null;
  }
}

// ---------- 入力 ----------
function bindWindow() {
  addEventListener('keydown', (e) => {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    const k = e.key.toLowerCase();
    keys.add(k);
    if (mode === 'play' && !blocked() && (k === 'e' || k === ' ' || k === 'enter')) {
      if (focus) { e.preventDefault(); onInteract(focus.id); }
    }
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k) && mode === 'play' && !blocked()) e.preventDefault();
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  addEventListener('blur', () => { keys.clear(); joy.id = look.id = null; hideJoy(); });
}

function bindCanvas(el) {
  el.addEventListener('contextmenu', (e) => e.preventDefault());

  el.addEventListener('pointerdown', (e) => {
    if (mode !== 'play' || blocked()) return;
    el.setPointerCapture?.(e.pointerId);
    if (e.pointerType === 'touch' && e.clientX < innerWidth * 0.42 && joy.id === null) {
      joy.id = e.pointerId; joy.x0 = e.clientX; joy.y0 = e.clientY; joy.dx = joy.dy = 0;
      showJoy();
      return;
    }
    if (look.id === null) {
      look.id = e.pointerId;
      look.x = look.sx = e.clientX; look.y = look.sy = e.clientY;
      look.moved = false; look.t0 = performance.now();
    }
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId === joy.id) {
      joy.dx = e.clientX - joy.x0; joy.dy = e.clientY - joy.y0;
      const m = Math.hypot(joy.dx, joy.dy);
      if (m > 56) { joy.dx *= 56 / m; joy.dy *= 56 / m; }
      showJoy();
      return;
    }
    if (e.pointerId === look.id) {
      const dx = e.clientX - look.x, dy = e.clientY - look.y;
      look.x = e.clientX; look.y = e.clientY;
      if (Math.hypot(e.clientX - look.sx, e.clientY - look.sy) > 7) look.moved = true;
      const k = (e.pointerType === 'touch' ? 0.0062 : 0.0042) * (S.settings.sens || 1);
      P.yaw -= dx * k;
      P.pitch = Math.max(-1.15, Math.min(1.15, P.pitch - dy * k));
      document.body.classList.toggle('dragging', look.moved);
      return;
    }
    if (e.pointerType === 'mouse') { hoverXY = [e.clientX, e.clientY]; hoverDirty = true; }
  });
  const end = (e) => {
    if (e.pointerId === joy.id) { joy.id = null; joy.dx = joy.dy = 0; hideJoy(); return; }
    if (e.pointerId === look.id) {
      look.id = null;
      document.body.classList.remove('dragging');
      if (e.type === 'pointerup' && !look.moved && performance.now() - look.t0 < 450 && mode === 'play' && !blocked()) {
        const it = pickAt(e.clientX, e.clientY);
        if (it && it.inRange) onInteract(it.id);
        else if (it) flashHint(`${it.label}：もっと近づこう`);
      }
    }
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
  el.addEventListener('pointerleave', () => { hoverXY = null; setHover(null); });
}

function showJoy() {
  const j = document.getElementById('joy');
  j.style.display = 'block';
  j.style.left = joy.x0 + 'px';
  j.style.top = joy.y0 + 'px';
  document.getElementById('joy-knob').style.transform = `translate(${joy.dx}px, ${joy.dy}px)`;
}
function hideJoy() { const j = document.getElementById('joy'); if (j) j.style.display = 'none'; }

function pickAt(x, y) {
  if (!area) return null;
  ndc.set((x / innerWidth) * 2 - 1, -(y / innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const objs = [];
  for (const it of area.interactables) { objs.push(it.obj); if (it.extra) objs.push(...it.extra); }
  const hits = ray.intersectObjects(objs, true);
  for (const h of hits) {
    const id = h.object.userData.iid;
    if (!id) continue;
    const it = area.interactables.find((i) => i.id === id);
    if (!it) continue;
    const d = Math.hypot(it.point.x - P.x, it.point.z - P.z);
    return { id, label: it.label, inRange: d <= it.range + 0.4 };
  }
  return null;
}

function setHover(h) {
  hover = h;
  const lab = document.getElementById('hover-label');
  document.body.classList.toggle('hot', !!(h && h.inRange));
  if (!h || !hoverXY) { lab.style.opacity = 0; return; }
  lab.textContent = h.inRange ? h.label : `${h.label}（近づいて調べる）`;
  lab.classList.toggle('far', !h.inRange);
  lab.style.opacity = 1;
  lab.style.transform = `translate(${hoverXY[0] + 22}px, ${hoverXY[1] + 18}px)`;
}

let hintTimer = 0;
function flashHint(t) {
  const el = document.getElementById('flash');
  el.textContent = t;
  el.classList.add('on');
  clearTimeout(hintTimer);
  hintTimer = setTimeout(() => el.classList.remove('on'), 1600);
}

// ---------- 移動と当たり判定 ----------
function collide(x, z) {
  const r = 0.34, b = area.bounds;
  x = Math.max(b.minX + r, Math.min(b.maxX - r, x));
  z = Math.max(b.minZ + r, Math.min(b.maxZ - r, z));
  for (let pass = 0; pass < 2; pass++) {
    for (const o of area.obstacles) {
      if (o.t === 'b') {
        const cx = Math.max(o.minX, Math.min(o.maxX, x)), cz = Math.max(o.minZ, Math.min(o.maxZ, z));
        const dx = x - cx, dz = z - cz, d2 = dx * dx + dz * dz;
        if (d2 < r * r) {
          if (d2 > 1e-8) { const d = Math.sqrt(d2); x = cx + (dx / d) * r; z = cz + (dz / d) * r; }
          else {
            const pen = [x - o.minX, o.maxX - x, z - o.minZ, o.maxZ - z];
            const m = Math.min(...pen);
            if (m === pen[0]) x = o.minX - r; else if (m === pen[1]) x = o.maxX + r;
            else if (m === pen[2]) z = o.minZ - r; else z = o.maxZ + r;
          }
        }
      } else {
        const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz), min = o.r + r;
        if (d < min && d > 1e-6) { x = o.x + (dx / d) * min; z = o.z + (dz / d) * min; }
      }
    }
  }
  return [x, z];
}

function move(dt) {
  let f = 0, s = 0;
  if (keys.has('w') || keys.has('arrowup')) f += 1;
  if (keys.has('s') || keys.has('arrowdown')) f -= 1;
  if (keys.has('a')) s -= 1;
  if (keys.has('d')) s += 1;
  if (keys.has('arrowleft') || keys.has('q')) P.yaw += 2.2 * dt;
  if (keys.has('arrowright')) P.yaw -= 2.2 * dt;
  if (joy.id !== null) { f -= joy.dy / 56; s += joy.dx / 56; }
  const len = Math.hypot(f, s);
  if (len > 1) { f /= len; s /= len; }
  const speed = keys.has('shift') ? 4.8 : 3.1;
  const sin = Math.sin(P.yaw), cos = Math.cos(P.yaw);
  const tx = (-sin * f + cos * s) * speed, tz = (-cos * f - sin * s) * speed;
  const k = Math.min(1, dt * 10);
  P.vx += (tx - P.vx) * k;
  P.vz += (tz - P.vz) * k;
  [P.x, P.z] = collide(P.x + P.vx * dt, P.z + P.vz * dt);
  P.bob += Math.hypot(P.vx, P.vz) * dt * 2.4;
}

function placeCamera(dt) {
  const sp = Math.hypot(P.vx, P.vz);
  camera.position.set(P.x, 1.62 + Math.sin(P.bob) * 0.022 * Math.min(1, sp / 3), P.z);
  camera.rotation.set(P.pitch, P.yaw, 0);
}

function computeFocus() {
  let best = null, bestScore = 1e9;
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
  for (const it of area.interactables) {
    const dx = it.point.x - P.x, dz = it.point.z - P.z;
    const d = Math.hypot(dx, dz);
    if (d > it.range) continue;
    const dot = d > 0.01 ? (dx * fx + dz * fz) / d : 1;
    if (dot < 0.55 && d > 0.9) continue;
    const score = d + (1 - dot) * 3;
    if (score < bestScore) { best = it; bestScore = score; }
  }
  return best;
}

function updateFocusUI(f) {
  if (f === focus) return;
  focus = f;
  const el = document.getElementById('prompt');
  if (f) {
    el.innerHTML = `<span class="pk">${isTouch ? '' : 'E'}</span>${f.label}`;
    el.classList.add('on');
  } else el.classList.remove('on');
  document.body.classList.toggle('has-focus', !!f);
}

export function interactFocus() { if (focus && mode === 'play' && !blocked()) onInteract(focus.id); }

export function refreshMarkers() {
  for (const m of markers) {
    const st = markerState(m.userData.it.id);
    m.material.color.set(st === 'new' ? 0xffd98a : st === 'npc' ? 0x5ef2ff : 0x9a6ad0);
    m.material.opacity = st === 'done' ? 0.55 : 1;
  }
}

// ---------- ループ ----------
function loop(now) {
  if (Q.fps < 60 && now - lastDraw < 1000 / Q.fps - 4) return;
  lastDraw = now;
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  if (!ready) return;
  frame++;
  if (document.body.classList.contains('in-battle') && tableCam && tableCam.t >= 1 && frame % 3) return;

  if (mode === 'title') {
    const a = t * 0.06;
    camera.position.set(Math.sin(a) * 5.5, 2.3, -1.5 + Math.cos(a) * 5.5);
    camera.lookAt(0, 1.2, -3.5);
  } else if (mode === 'debug') {
    // 開発用カメラ
  } else if (mode === 'table') {
    if (tableCam) {
      tableCam.t = Math.min(1, tableCam.t + dt * 1.6);
      const e = 1 - Math.pow(1 - tableCam.t, 3);
      const to = new THREE.Vector3(0, 1.38, -1.75);
      camera.position.lerpVectors(tableCam.from, to, e);
      const m = new THREE.Matrix4().lookAt(to, new THREE.Vector3(0, 1.45, -4.75), new THREE.Vector3(0, 1, 0));
      const q = new THREE.Quaternion().setFromRotationMatrix(m);
      camera.quaternion.slerpQuaternions(tableCam.fromQ, q, e);
    }
  } else {
    if (!blocked()) move(dt);
    else { P.vx *= 0.8; P.vz *= 0.8; }
    placeCamera(dt);
    updateFocusUI(blocked() ? null : computeFocus());
    if (hoverDirty && !blocked()) {
      hoverDirty = false;
      setHover(hoverXY ? pickAt(hoverXY[0], hoverXY[1]) : null);
    } else if (blocked() && hover) setHover(null);
  }

  for (const fn of area.updaters) fn(dt, t, camera);
  for (const m of markers) {
    m.visible = mode === 'play';
    const on = focus && m.userData.it === focus;
    m.position.y = m.userData.base + Math.sin(t * 2.4 + m.position.x) * 0.05;
    const near = Math.min(1, Math.max(0.3, camera.position.distanceTo(m.position) / 2.8));
    const s = (on ? 0.26 : 0.18) * near;
    m.scale.set(s, s * 1.2, 1);
  }
  if (composer) renderGlow(dt);
  else renderer.render(scene, camera);
}

export function getPlayer() { return P; }

// 開発用：カメラを任意の位置に置く
export function debugView(pos, look) {
  mode = 'debug';
  syncTitleProps();
  camera.position.set(...pos);
  camera.lookAt(...look);
}
