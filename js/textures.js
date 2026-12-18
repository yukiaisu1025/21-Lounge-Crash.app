// canvas で描くテクスチャ（画像ファイルを使わない）
import * as THREE from '../vendor/three.module.min.js';

const cache = new Map();
const JP = "'Zen Kaku Gothic New', 'Hiragino Sans', 'Noto Sans JP', 'Yu Gothic', sans-serif";
const DECO = "'Poiret One', 'Zen Kaku Gothic New', sans-serif";

function cv(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function toTex(c, repeat) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  t.userData.keep = true;
  return t;
}

const memo = (key, fn) => {
  if (!cache.has(key)) cache.set(key, fn());
  return cache.get(key);
};

function noise(g, w, h, amt, alpha = 0.06) {
  for (let i = 0; i < amt; i++) {
    g.fillStyle = Math.random() < 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha * 1.5})`;
    g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2);
  }
}

// アール・デコ調の床
export const decoFloor = (rx, ry, tint = '#140c22') => memo(`floor${rx}${ry}${tint}`, () => {
  const [c, g] = cv(256, 256);
  g.fillStyle = tint; g.fillRect(0, 0, 256, 256);
  noise(g, 256, 256, 1600, 0.03);
  g.strokeStyle = 'rgba(217,180,90,.55)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(128, 0); g.lineTo(256, 128); g.lineTo(128, 256); g.lineTo(0, 128); g.closePath(); g.stroke();
  g.strokeStyle = 'rgba(217,180,90,.25)'; g.lineWidth = 1;
  for (let r = 20; r <= 80; r += 15) { g.beginPath(); g.arc(128, 256, r, Math.PI, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(128, 0, r, 0, Math.PI); g.stroke(); }
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + (i / 8) * Math.PI;
    g.beginPath(); g.moveTo(128, 256); g.lineTo(128 + Math.cos(a) * 90, 256 + Math.sin(a) * 90); g.stroke();
  }
  g.fillStyle = 'rgba(181,107,255,.7)';
  for (const [x, y] of [[0, 0], [256, 0], [0, 256], [256, 256], [128, 128]]) {
    g.beginPath(); g.moveTo(x, y - 7); g.lineTo(x + 7, y); g.lineTo(x, y + 7); g.lineTo(x - 7, y); g.fill();
  }
  return toTex(c, [rx, ry]);
});

// 壁パネル
export const wallPanel = (rx, tint = ['#1f1033', '#0f0819']) => memo(`wall${rx}${tint}`, () => {
  const [c, g] = cv(256, 512);
  const gr = g.createLinearGradient(0, 0, 0, 512);
  gr.addColorStop(0, tint[0]); gr.addColorStop(1, tint[1]);
  g.fillStyle = gr; g.fillRect(0, 0, 256, 512);
  noise(g, 256, 512, 1200, 0.025);
  g.strokeStyle = 'rgba(217,180,90,.55)'; g.lineWidth = 3;
  g.strokeRect(14, 70, 228, 400);
  g.lineWidth = 1; g.strokeStyle = 'rgba(217,180,90,.3)';
  g.strokeRect(24, 80, 208, 380);
  for (let i = 0; i <= 12; i++) {
    const a = Math.PI + (i / 12) * Math.PI;
    g.beginPath(); g.moveTo(128, 70); g.lineTo(128 + Math.cos(a) * 110, 70 + Math.sin(a) * 60); g.stroke();
  }
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 0, 4, 512); g.fillRect(252, 0, 4, 512);
  return toTex(c, [rx, 1]);
});

export const concrete = (rx, ry) => memo(`conc${rx}${ry}`, () => {
  const [c, g] = cv(256, 256);
  g.fillStyle = '#26222b'; g.fillRect(0, 0, 256, 256);
  noise(g, 256, 256, 5000, 0.05);
  g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2;
  g.strokeRect(0, 0, 256, 256);
  g.beginPath(); g.moveTo(40, 0); g.bezierCurveTo(60, 60, 30, 120, 80, 200); g.lineWidth = 0.8; g.stroke();
  return toTex(c, [rx, ry]);
});

export const brick = (rx) => memo(`brick${rx}`, () => {
  const [c, g] = cv(256, 256);
  g.fillStyle = '#1a1418'; g.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    for (let col = -1; col < 5; col++) {
      const x = col * 64 + (row % 2 ? 32 : 0), y = row * 32;
      const v = 38 + Math.random() * 18;
      g.fillStyle = `rgb(${v + 14},${v},${v + 8})`;
      g.fillRect(x + 2, y + 2, 60, 28);
    }
  }
  noise(g, 256, 256, 3000, 0.05);
  return toTex(c, [rx, 1.2]);
});

export const wood = (rx, ry, base = '#2a1812') => memo(`wood${rx}${ry}${base}`, () => {
  const [c, g] = cv(256, 256);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 60; i++) {
    g.strokeStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,220,180'},${0.04 + Math.random() * 0.06})`;
    g.lineWidth = 1 + Math.random() * 2;
    const y = Math.random() * 256;
    g.beginPath(); g.moveTo(0, y);
    g.bezierCurveTo(80, y + Math.random() * 10 - 5, 170, y + Math.random() * 10 - 5, 256, y);
    g.stroke();
  }
  g.fillStyle = 'rgba(0,0,0,.4)';
  for (let y = 0; y < 256; y += 64) g.fillRect(0, y, 256, 2);
  return toTex(c, [rx, ry]);
});

export const carpet = (rx, ry) => memo(`carpet${rx}${ry}`, () => {
  const [c, g] = cv(256, 256);
  g.fillStyle = '#3a1252'; g.fillRect(0, 0, 256, 256);
  noise(g, 256, 256, 4000, 0.04);
  g.strokeStyle = 'rgba(243,213,138,.4)'; g.lineWidth = 2;
  for (const s of [0, 128]) {
    g.beginPath(); g.moveTo(s + 64, 0); g.lineTo(s + 128, 64); g.lineTo(s + 64, 128); g.lineTo(s, 64); g.closePath(); g.stroke();
    g.beginPath(); g.moveTo(s + 64, 128); g.lineTo(s + 128, 192); g.lineTo(s + 64, 256); g.lineTo(s, 192); g.closePath(); g.stroke();
  }
  return toTex(c, [rx, ry]);
});

// テーブルのフェルト（同心円の金ライン）
export const felt = () => memo('felt', () => {
  const [c, g] = cv(512, 512);
  g.fillStyle = '#3a1464'; g.fillRect(0, 0, 512, 512);
  noise(g, 512, 512, 9000, 0.035);
  g.strokeStyle = 'rgba(243,213,138,.75)'; g.lineWidth = 4;
  for (const r of [235, 150]) { g.beginPath(); g.arc(256, 256, r, 0, Math.PI * 2); g.stroke(); }
  g.lineWidth = 1.5; g.strokeStyle = 'rgba(243,213,138,.4)';
  for (const r of [225, 160, 60]) { g.beginPath(); g.arc(256, 256, r, 0, Math.PI * 2); g.stroke(); }
  return toTex(c);
});

// ネオンサイン（文字）
export function neonSign(text, color = '#c77dff', { font = DECO, size = 120, pad = 50, weight = '400' } = {}) {
  return memo(`sign${text}${color}${size}${font}`, () => {
    const [m, mg] = cv(10, 10);
    mg.font = `${weight} ${size}px ${font}`;
    const w = Math.ceil(mg.measureText(text).width) + pad * 2;
    const h = size + pad * 2;
    const [c, g] = cv(w, h);
    g.font = `${weight} ${size}px ${font}`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = color;
    for (const [blur, a] of [[40, 0.8], [18, 1], [6, 1]]) {
      g.shadowBlur = blur; g.globalAlpha = a;
      g.fillStyle = color; g.fillText(text, w / 2, h / 2);
    }
    g.shadowBlur = 0; g.globalAlpha = 1;
    g.fillStyle = 'rgba(255,255,255,.85)';
    g.fillText(text, w / 2, h / 2);
    const t = toTex(c);
    t.userData.aspect = w / h;
    return t;
  });
}

export const glow = () => memo('glow', () => {
  const [c, g] = cv(128, 128);
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.25, 'rgba(255,255,255,.45)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.userData.keep = true;
  return t;
});

export const diamond = () => memo('diamond', () => {
  const [c, g] = cv(64, 64);
  g.shadowColor = '#fff'; g.shadowBlur = 10;
  g.fillStyle = '#fff';
  g.beginPath(); g.moveTo(32, 6); g.lineTo(52, 32); g.lineTo(32, 58); g.lineTo(12, 32); g.closePath(); g.fill();
  g.shadowBlur = 0; g.fillStyle = 'rgba(0,0,0,.25)';
  g.beginPath(); g.moveTo(32, 18); g.lineTo(42, 32); g.lineTo(32, 46); g.lineTo(22, 32); g.closePath(); g.fill();
  const t = new THREE.CanvasTexture(c);
  t.userData.keep = true;
  return t;
});

// ビルの窓
export const windows = (seed) => memo(`win${seed}`, () => {
  const [c, g] = cv(128, 256);
  g.fillStyle = '#07050c'; g.fillRect(0, 0, 128, 256);
  const cols = ['#ffd98a', '#7fe8ff', '#c99bff', '#ff9ccf', '#fff2d8'];
  for (let y = 6; y < 256; y += 12) {
    for (let x = 6; x < 128; x += 12) {
      if (Math.random() < 0.38) {
        g.fillStyle = cols[Math.floor(Math.random() * cols.length)];
        g.globalAlpha = 0.35 + Math.random() * 0.65;
        g.fillRect(x, y, 6, 7);
      }
    }
  }
  g.globalAlpha = 1;
  return toTex(c);
});

// 文字が書かれた板（掲示板・メニューなど）
export function board(key, w, h, draw) {
  return memo(key, () => {
    const [c, g] = cv(w, h);
    draw(g, w, h);
    return toTex(c);
  });
}

export function framedText(g, w, h, { title, lines, bg = '#120a1d', accent = '#f3d58a', lineColor = '#efe6ff', size = 30 }) {
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  noise(g, w, h, 2500, 0.03);
  g.strokeStyle = accent; g.lineWidth = 6; g.strokeRect(12, 12, w - 24, h - 24);
  g.lineWidth = 2; g.strokeRect(26, 26, w - 52, h - 52);
  g.fillStyle = accent; g.textAlign = 'center'; g.textBaseline = 'top';
  g.font = `400 ${size * 1.5}px ${DECO}`;
  g.fillText(title, w / 2, 44);
  g.textAlign = 'left';
  let y = 60 + size * 1.9;
  for (const l of lines) {
    const [text, color, sz] = Array.isArray(l) ? l : [l, lineColor, size];
    g.fillStyle = color;
    g.font = `500 ${sz}px ${JP}`;
    g.fillText(text, 60, y);
    y += sz * 1.45;
  }
}

export function graffiti() {
  return memo('graffiti', () => {
    const [c, g] = cv(256, 200);
    g.clearRect(0, 0, 256, 200);
    g.strokeStyle = 'rgba(181,107,255,.85)'; g.fillStyle = 'rgba(181,107,255,.85)';
    g.lineWidth = 7; g.lineCap = 'round';
    g.font = `700 64px ${JP}`;
    g.shadowColor = '#b56bff'; g.shadowBlur = 8;
    g.fillText('紫=7', 30, 90);
    g.lineWidth = 4;
    g.beginPath(); g.moveTo(170, 120); g.lineTo(230, 120); g.lineTo(200, 150); g.closePath(); g.stroke();
    g.beginPath(); g.moveTo(200, 150); g.lineTo(200, 180); g.moveTo(186, 182); g.lineTo(214, 182); g.stroke();
    g.font = `500 22px ${JP}`;
    g.fillText('ここは見えてない', 30, 150);
    return toTex(c);
  });
}

// ノアの顔（目・眉・口・チーク）。頭の球の正面に貼る。
// 座標は「正面からの角度（ラジアン）」で描く：横 a = -0.85〜0.85、縦 θ = 0.30π〜0.76π
export const FACE_PATCH = { a: 0.85, th0: 0.30 * Math.PI, thLen: 0.46 * Math.PI };
export const noaFace = (closed = false) => memo(`noaface${closed ? 1 : 0}`, () => {
  const [c, g] = cv(512, 512);
  const P = FACE_PATCH;
  const SX = 512 / (2 * P.a), SY = 512 / P.thLen, E = Math.PI / 2;
  g.setTransform(SX, 0, 0, SY, 256, -P.th0 * SY);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  // チーク
  for (const s of [-1, 1]) {
    const gr = g.createRadialGradient(s * 0.44, E + 0.3, 0, s * 0.44, E + 0.3, 0.13);
    gr.addColorStop(0, 'rgba(255,130,170,.42)');
    gr.addColorStop(1, 'rgba(255,130,170,0)');
    g.fillStyle = gr;
    g.fillRect(s * 0.44 - 0.14, E + 0.16, 0.28, 0.28);
  }
  for (const s of [-1, 1]) {
    const out = s * 0.55, inn = s * 0.17, cx = s * 0.36;
    // 眉
    g.strokeStyle = '#c25389';
    g.lineWidth = 0.02;
    g.beginPath(); g.moveTo(s * 0.17, E - 0.27); g.quadraticCurveTo(s * 0.35, E - 0.34, s * 0.54, E - 0.25); g.stroke();
    if (closed) {
      g.strokeStyle = '#2a1238';
      g.lineWidth = 0.03;
      g.beginPath(); g.moveTo(inn, E + 0.02); g.quadraticCurveTo(cx, E - 0.05, out, E + 0.01); g.stroke();
      g.beginPath(); g.moveTo(out, E + 0.01); g.lineTo(out + s * 0.05, E - 0.03); g.stroke();
      continue;
    }
    const top = E - 0.2;
    const sclera = () => {
      g.beginPath();
      g.moveTo(inn, E + 0.025);
      g.quadraticCurveTo(cx + s * 0.02, top, out, E - 0.01);
      g.quadraticCurveTo(cx, E + 0.1, inn, E + 0.025);
      g.closePath();
    };
    // アイシャドウ
    g.strokeStyle = 'rgba(255,110,175,.4)';
    g.lineWidth = 0.06;
    g.beginPath(); g.moveTo(inn, E - 0.02); g.quadraticCurveTo(cx + s * 0.02, top - 0.05, out + s * 0.02, E - 0.04); g.stroke();
    // 白目と瞳
    g.save();
    sclera();
    g.fillStyle = '#fdfbff';
    g.fill();
    g.clip();
    const ix = cx + s * 0.01, iy = E + 0.01;
    const ir = g.createLinearGradient(0, iy - 0.11, 0, iy + 0.11);
    ir.addColorStop(0, '#4a0b3e');
    ir.addColorStop(0.5, '#d23c8c');
    ir.addColorStop(1, '#ffb3d8');
    g.fillStyle = ir;
    g.beginPath(); g.ellipse(ix, iy, 0.1, 0.1, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#2b0420';
    g.beginPath(); g.ellipse(ix, iy + 0.01, 0.042, 0.052, 0, 0, Math.PI * 2); g.fill();
    // ひし形のハイライト
    g.fillStyle = '#fff';
    const hx = ix - 0.035, hy = iy - 0.035;
    g.beginPath(); g.moveTo(hx, hy - 0.04); g.lineTo(hx + 0.026, hy); g.lineTo(hx, hy + 0.04); g.lineTo(hx - 0.026, hy); g.closePath(); g.fill();
    g.globalAlpha = 0.8;
    g.beginPath(); g.ellipse(ix + 0.04, iy + 0.05, 0.014, 0.014, 0, 0, Math.PI * 2); g.fill();
    g.globalAlpha = 1;
    g.strokeStyle = 'rgba(109,20,80,.32)';
    g.lineWidth = 0.04;
    g.beginPath(); g.moveTo(inn, E - 0.03); g.quadraticCurveTo(cx, top + 0.02, out, E - 0.04); g.stroke();
    g.restore();
    // まつ毛
    g.strokeStyle = '#2a1238';
    g.lineWidth = 0.034;
    g.beginPath(); g.moveTo(inn, E + 0.025); g.quadraticCurveTo(cx + s * 0.02, top, out, E - 0.01); g.stroke();
    g.lineWidth = 0.022;
    g.beginPath(); g.moveTo(out, E - 0.01); g.lineTo(out + s * 0.06, E - 0.06); g.stroke();
    g.beginPath(); g.moveTo(out - s * 0.03, E - 0.05); g.lineTo(out + s * 0.03, E - 0.11); g.stroke();
    g.strokeStyle = 'rgba(122,90,140,.7)';
    g.lineWidth = 0.012;
    g.beginPath(); g.moveTo(out - s * 0.02, E + 0.02); g.quadraticCurveTo(cx, E + 0.1, inn + s * 0.04, E + 0.05); g.stroke();
  }
  // 鼻・口・ひし形の泣きぼくろ
  g.strokeStyle = 'rgba(200,150,130,.9)';
  g.lineWidth = 0.014;
  g.beginPath(); g.moveTo(0.008, E + 0.25); g.quadraticCurveTo(-0.018, E + 0.32, 0.012, E + 0.345); g.stroke();
  g.strokeStyle = '#b8456f';
  g.lineWidth = 0.022;
  g.beginPath(); g.moveTo(-0.1, E + 0.5); g.quadraticCurveTo(0, E + 0.545, 0.1, E + 0.492); g.stroke();
  g.strokeStyle = 'rgba(232,163,184,.85)';
  g.lineWidth = 0.014;
  g.beginPath(); g.moveTo(-0.035, E + 0.55); g.quadraticCurveTo(0, E + 0.565, 0.035, E + 0.55); g.stroke();
  g.fillStyle = '#b56bff';
  g.beginPath(); g.moveTo(0.31, E + 0.175); g.lineTo(0.326, E + 0.2); g.lineTo(0.31, E + 0.225); g.lineTo(0.294, E + 0.2); g.closePath(); g.fill();
  const t = toTex(c);
  t.anisotropy = 8;
  return t;
});
