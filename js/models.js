// 3D モデル（家具・キャラクター）と組み立て用ヘルパー
import * as THREE from '../vendor/three.module.min.js';
import * as TX from './textures.js';

const std = (o) => { const m = new THREE.MeshStandardMaterial(o); m.userData.shared = true; return m; };
const basic = (color) => { const m = new THREE.MeshBasicMaterial({ color, toneMapped: false }); m.userData.shared = true; return m; };

export const MAT = {
  gold: std({ color: 0xd9b45a, metalness: 0.85, roughness: 0.3 }),
  chrome: std({ color: 0xbfc0d0, metalness: 0.9, roughness: 0.22 }),
  black: std({ color: 0x0f0a16, roughness: 0.55 }),
  gloss: std({ color: 0x120c1a, metalness: 0.35, roughness: 0.22 }),
  plum: std({ color: 0x2c1442, roughness: 0.7 }),
  velvet: std({ color: 0x5b1c80, roughness: 0.92 }),
  steel: std({ color: 0x3a3a46, metalness: 0.7, roughness: 0.45 }),
  crate: std({ color: 0x7a5a3a, roughness: 0.9 }),
  leaf: std({ color: 0x2f6b4a, roughness: 0.8 }),
  skin: std({ color: 0xf0d2c4, roughness: 0.6 }),
  hair: std({ color: 0xf07fb2, roughness: 0.48, metalness: 0.06 }),
  vest: std({ color: 0x17121f, roughness: 0.5 }),
  shirt: std({ color: 0xf2eef8, roughness: 0.6 }),
  paper: std({ color: 0xf1ead8, roughness: 0.9 }),
  nPurple: basic(0xc77dff),
  nCyan: basic(0x5ef2ff),
  nPink: basic(0xff5fb8),
  nGold: basic(0xffd98a),
  nRed: basic(0xff3355),
  nWhite: basic(0xfff6e8),
};

export function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  return m;
}

export const boxG = (w, h, d) => new THREE.BoxGeometry(w, h, d);
export const cylG = (rt, rb, h, s = 20) => new THREE.CylinderGeometry(rt, rb, h, s);

// 加算合成の光の玉（ネオンのにじみ）
export function glowSprite(color, size, x, y, z, opacity = 0.8) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({
    map: TX.glow(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  }));
  s.scale.set(size, size, 1);
  s.position.set(x, y, z);
  return s;
}

// ネオンサイン（板＋にじみ）
export function sign(text, color, height, opts = {}) {
  const t = TX.neonSign(text, color, opts);
  const w = height * t.userData.aspect;
  const g = new THREE.Group();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, height), new THREE.MeshBasicMaterial({
    map: t, transparent: true, depthWrite: false, toneMapped: false,
  }));
  g.add(m);
  const gl = glowSprite(color, w * 0.9, 0, 0, -0.05, 0.28);
  gl.scale.set(w * 1.05, height * 1.6, 1);
  g.add(gl);
  g.userData.width = w;
  return g;
}

// 文字の板
export function panel(tex, w, h, frame = true) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({
    map: tex, roughness: 0.8, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.35,
  })));
  if (frame) {
    const f = 0.06;
    for (const [x, y, ww, hh] of [[0, h / 2 + f / 2, w + f * 2, f], [0, -h / 2 - f / 2, w + f * 2, f], [w / 2 + f / 2, 0, f, h], [-w / 2 - f / 2, 0, f, h]]) {
      g.add(mesh(boxG(ww, hh, 0.04), MAT.gold, x, y, 0.01));
    }
  }
  return g;
}

// ---------- 家具 ----------
export function stool() {
  const g = new THREE.Group();
  g.add(mesh(cylG(0.24, 0.22, 0.09, 24), MAT.velvet, 0, 0.78, 0));
  g.add(mesh(new THREE.TorusGeometry(0.23, 0.015, 6, 24), MAT.gold, 0, 0.78, 0));
  g.children[1].rotation.x = Math.PI / 2;
  g.add(mesh(cylG(0.035, 0.035, 0.74, 10), MAT.chrome, 0, 0.37, 0));
  g.add(mesh(cylG(0.2, 0.24, 0.04, 20), MAT.chrome, 0, 0.02, 0));
  return g;
}

export function sofa(len) {
  const g = new THREE.Group();
  g.add(mesh(boxG(len, 0.42, 0.85), MAT.velvet, 0, 0.21, 0));
  g.add(mesh(boxG(len, 0.62, 0.2), MAT.velvet, 0, 0.55, -0.34));
  g.add(mesh(boxG(0.18, 0.6, 0.85), MAT.velvet, len / 2, 0.3, 0));
  g.add(mesh(boxG(0.18, 0.6, 0.85), MAT.velvet, -len / 2, 0.3, 0));
  g.add(mesh(boxG(len + 0.2, 0.03, 0.03), MAT.gold, 0, 0.86, -0.44));
  return g;
}

export function roundTable(r = 0.5) {
  const g = new THREE.Group();
  g.add(mesh(cylG(r, r, 0.05, 32), MAT.gloss, 0, 0.62, 0));
  g.add(mesh(new THREE.TorusGeometry(r, 0.02, 6, 32), MAT.gold, 0, 0.62, 0));
  g.children[1].rotation.x = Math.PI / 2;
  g.add(mesh(cylG(0.05, 0.08, 0.6, 12), MAT.gold, 0, 0.3, 0));
  g.add(mesh(cylG(0.28, 0.3, 0.03, 24), MAT.gold, 0, 0.015, 0));
  return g;
}

export function plant(h = 1.3) {
  const g = new THREE.Group();
  g.add(mesh(cylG(0.28, 0.2, 0.55, 16), MAT.gold, 0, 0.275, 0));
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const leaf = mesh(new THREE.ConeGeometry(0.12, h * (0.6 + Math.random() * 0.4), 6), MAT.leaf, Math.cos(a) * 0.1, 0.55 + h * 0.35, Math.sin(a) * 0.1);
    leaf.rotation.z = Math.cos(a) * 0.45;
    leaf.rotation.x = Math.sin(a) * 0.45;
    g.add(leaf);
  }
  return g;
}

export function pillar(h) {
  const g = new THREE.Group();
  g.add(mesh(cylG(0.32, 0.32, h, 24), MAT.gloss, 0, h / 2, 0));
  for (const y of [0.08, h - 0.08, h * 0.48]) g.add(mesh(cylG(0.37, 0.37, 0.1, 24), MAT.gold, 0, y, 0));
  const ring = mesh(new THREE.TorusGeometry(0.34, 0.025, 6, 32), MAT.nCyan, 0, h * 0.62, 0);
  ring.rotation.x = Math.PI / 2;
  g.add(ring);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    g.add(mesh(boxG(0.03, h * 0.35, 0.03), MAT.nPurple, Math.cos(a) * 0.325, h * 0.25, Math.sin(a) * 0.325));
  }
  return g;
}

export function bottle(color) {
  const g = new THREE.Group();
  const lm = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, toneMapped: false });
  g.add(mesh(cylG(0.045, 0.045, 0.22, 10), lm, 0, 0.11, 0));
  g.add(mesh(cylG(0.015, 0.03, 0.1, 8), MAT.black, 0, 0.27, 0));
  return g;
}

export function chipStack(color, n) {
  const g = new THREE.Group();
  const m = std({ color, roughness: 0.5 });
  m.userData.shared = false;
  for (let i = 0; i < n; i++) g.add(mesh(cylG(0.035, 0.035, 0.012, 14), m, 0, i * 0.013 + 0.006, 0));
  return g;
}

export function crate(w = 1, h = 1, d = 1, mat = MAT.crate) {
  const g = new THREE.Group();
  g.add(mesh(boxG(w, h, d), mat, 0, h / 2, 0));
  const e = 0.05;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    g.add(mesh(boxG(e, h + 0.01, e), MAT.black, sx * (w / 2 - e / 2), h / 2, sz * (d / 2 - e / 2)));
  }
  return g;
}

export function elevatorDoor(label = 'VIP') {
  const g = new THREE.Group();
  g.add(mesh(boxG(2.2, 3.0, 0.2), MAT.gold, 0, 1.5, -0.12));
  g.add(mesh(boxG(1.0, 2.6, 0.06), MAT.chrome, -0.505, 1.3, 0));
  g.add(mesh(boxG(1.0, 2.6, 0.06), MAT.chrome, 0.505, 1.3, 0));
  g.add(mesh(boxG(0.02, 2.6, 0.07), MAT.black, 0, 1.3, 0));
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (0.15 + (i / 6) * 0.7);
    const r = mesh(boxG(0.03, 0.5, 0.02), MAT.nGold, Math.cos(a) * 0.55, 2.75 + Math.sin(a) * 0.2, 0.02);
    r.rotation.z = a - Math.PI / 2;
    g.add(r);
  }
  const s = sign(label, '#ffd98a', 0.45);
  s.position.set(0, 3.35, 0.05);
  g.add(s);
  g.add(mesh(cylG(0.05, 0.05, 0.02, 12), MAT.nCyan, 1.25, 1.25, 0.05));
  g.children[g.children.length - 1].rotation.x = Math.PI / 2;
  return g;
}

// ---------- キャラクター ----------
// 頭の球をあご側だけ細くし、少し縦長にする（顔のテクスチャ面にも同じ変形をかける）
function deformHead(geo, r) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const ny = y / r;
    if (ny < 0) { const t = ny * ny; x *= 1 - 0.3 * t; z *= 1 - 0.08 * t; }
    p.setXYZ(i, x, y * 1.07, z);
  }
  geo.computeVertexNormals();
  return geo;
}

// 頭の丸みに沿った、先がとがった毛束
function hairStrand(r, ac, w, t0, t1, sweep, segW = 6, segH = 10) {
  const pos = [], idx = [];
  for (let j = 0; j <= segH; j++) {
    const t = j / segH;
    const th = Math.PI * (t0 + (t1 - t0) * t);
    for (let i = 0; i <= segW; i++) {
      const u = i / segW - 0.5;
      const phi = Math.PI / 2 + ac + u * w * (1 - Math.pow(t, 1.6)) + sweep * t * t;
      const rr = r * (1 + 0.04 * (1 - Math.abs(u) * 2) * (1 - t));
      pos.push(-Math.cos(phi) * Math.sin(th) * rr, Math.cos(th) * rr * 1.07, Math.sin(phi) * Math.sin(th) * rr);
    }
  }
  for (let j = 0; j < segH; j++) for (let i = 0; i < segW; i++) {
    const a = j * (segW + 1) + i, b = a + segW + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// まばたき（エリアの毎フレーム処理から呼ぶ）
export function noaBlink(noa, t) {
  const f = noa.userData.face;
  if (!f) return;
  if (t > f.next) { f.until = t + 0.13; f.next = t + 2.5 + Math.random() * 3.5; }
  const shut = t < f.until;
  const m = shut ? f.shut : f.open;
  if (f.mat.map !== m) { f.mat.map = m; f.mat.emissiveMap = m; f.mat.needsUpdate = true; }
}

// 後ろ髪：行ごとに体の後ろ側を回る楕円の弧を作り、縦につなぐ。毛先にかけてピンク → ラベンダー、ゆるいウェーブ
function longHair() {
  // [y, 横の半径, 前後の半径, 中心z, 後ろから測った半角]  y は頭の中心が 0
  const K = [
    [-0.03, 0.139, 0.139, 0.0, 1.8],
    [-0.1, 0.15, 0.152, -0.01, 1.72],
    [-0.17, 0.165, 0.172, -0.02, 1.45],
    [-0.24, 0.2, 0.202, -0.01, 1.15],
    [-0.34, 0.215, 0.2, 0.0, 1.02],
    [-0.46, 0.2, 0.182, 0.0, 0.95],
    [-0.6, 0.175, 0.162, -0.01, 0.86],
  ];
  const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  const at = (u, k) => {
    const i = Math.min(K.length - 2, Math.floor(u)), f = u - i;
    const g = (n) => K[Math.max(0, Math.min(K.length - 1, n))][k];
    return cr(g(i - 1), g(i), g(i + 1), g(i + 2), f);
  };
  const rows = 40, cols = 48;
  const top = new THREE.Color(0xf07fb2), tip = new THREE.Color(0xc9b0f2);
  const pos = [], col = [], idx = [], c = new THREE.Color();
  for (let j = 0; j <= rows; j++) {
    const tt = j / rows, u = tt * (K.length - 1);
    const a = at(u, 1), b = at(u, 2), z0 = at(u, 3), h = at(u, 4);
    for (let i = 0; i <= cols; i++) {
      const s = (i / cols) * 2 - 1;
      // 客から見て右（x+）は耳にかけているので、上のほうだけ後ろへ引く
      const hh = s < 0 ? h * (1 - 0.28 * Math.max(0, 1 - tt * 2.2)) : h;
      const th = Math.PI + s * hh;
      const d = (0.004 + 0.012 * tt) * Math.sin(s * hh * 9 + tt * 2) + 0.012 * tt * Math.sin(tt * 18 + s * 2.4);
      let y = at(u, 0);
      y -= Math.pow(tt, 3) * 0.05 * (0.5 + 0.5 * Math.sin(s * 10.5 + 1.2));
      pos.push((a + d) * Math.sin(th), y * 1.0, z0 + (b + d) * Math.cos(th));
      c.copy(top).lerp(tip, Math.max(0, Math.min(1, (tt - 0.45) / 0.55)) ** 1.4);
      col.push(c.r, c.g, c.b);
    }
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const p = j * (cols + 1) + i, q = p + cols + 1;
    idx.push(p, q, p + 1, q, q + 1, p + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// 顔の横から肩の前へ落ちる毛束（平たい管。先がとがる）
function hairLock(pts, w, th, wave = 0) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const segs = 32, ring = 10;
  const pos = [], idx = [];
  const P = new THREE.Vector3(), T = new THREE.Vector3(), O = new THREE.Vector3(), S = new THREE.Vector3(), N = new THREE.Vector3();
  for (let j = 0; j <= segs; j++) {
    const t = j / segs;
    curve.getPointAt(t, P);
    curve.getTangentAt(t, T);
    O.set(P.x, 0, P.z).normalize();
    S.crossVectors(T, O).normalize();
    N.crossVectors(S, T).normalize();
    const ww = w * (1 - Math.pow(t, 2.4)) + 0.001, tk = th * (1 - 0.6 * t) + 0.001;
    P.addScaledVector(S, wave * Math.sin(t * Math.PI * 2.2) * t);
    for (let k = 0; k < ring; k++) {
      const a = (k / ring) * Math.PI * 2;
      pos.push(P.x + S.x * Math.cos(a) * ww + N.x * Math.sin(a) * tk,
        P.y + S.y * Math.cos(a) * ww + N.y * Math.sin(a) * tk,
        P.z + S.z * Math.cos(a) * ww + N.z * Math.sin(a) * tk);
    }
  }
  for (let j = 0; j < segs; j++) for (let k = 0; k < ring; k++) {
    const a = j * ring + k, b = j * ring + ((k + 1) % ring);
    idx.push(a, a + ring, b, b, a + ring, b + ring);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// 小さな角：根元から先へ細くなり、後ろへ反る
function hornGeo() {
  const h = 0.072;
  const geo = new THREE.ConeGeometry(0.0165, h, 12, 8);
  geo.translate(0, h / 2, 0);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / h;
    p.setZ(i, p.getZ(i) - 0.04 * t * t);
    p.setY(i, p.getY(i) * (1 - 0.12 * t * t));
  }
  geo.computeVertexNormals();
  return geo;
}

// カクテルグラス（ピンクの一杯とチェリー）
export function cocktailGlass() {
  const g = new THREE.Group();
  const glass = new THREE.MeshStandardMaterial({ color: 0xf6ecff, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.32, depthWrite: false });
  const drink = std({ color: 0xff6fb0, roughness: 0.2, emissive: 0x5a0a32 });
  g.add(mesh(cylG(0.026, 0.028, 0.004, 20), glass, 0, 0.002, 0));
  g.add(mesh(cylG(0.0035, 0.0035, 0.07, 8), glass, 0, 0.039, 0));
  const bowl = mesh(new THREE.ConeGeometry(0.046, 0.05, 24, 1, true), glass, 0, 0.099, 0);
  bowl.rotation.x = Math.PI;
  g.add(bowl);
  const liq = mesh(new THREE.ConeGeometry(0.036, 0.039, 20), drink, 0, 0.0935, 0);
  liq.rotation.x = Math.PI;
  g.add(liq);
  g.add(mesh(new THREE.SphereGeometry(0.0095, 10, 8), std({ color: 0xd41d4f, roughness: 0.3 }), 0.016, 0.118, 0.004));
  const st = mesh(cylG(0.0012, 0.0012, 0.03, 4), std({ color: 0x6b3a24, roughness: 0.8 }), 0.022, 0.13, 0.002);
  st.rotation.z = -0.5;
  g.add(st);
  return g;
}

export function makeNoa(opts = {}) {
  const g = new THREE.Group();
  const black = std({ color: 0x120c19, roughness: 0.45, metalness: 0.08 });
  const satin = std({ color: 0x150e1c, roughness: 0.42, metalness: 0.08 });
  const sleeve = std({ color: 0x1d1626, roughness: 0.6 });
  const blouse = std({ color: 0x7d748f, roughness: 0.75 });
  const lav = std({ color: 0xb39ce0, roughness: 0.55 });
  const pink = std({ color: 0xff6fae, roughness: 0.35, emissive: 0x3a0820 });
  const hornM = std({ color: 0x2c2436, roughness: 0.3, metalness: 0.25 });
  const legM = std({ color: 0x110d17, roughness: 0.6 });
  // 体は頭に合わせて細身（肩幅およそ 0.36m）
  for (const x of [-0.062, 0.062]) g.add(mesh(cylG(0.052, 0.04, 0.86, 10), legM, x, 0.43, 0));
  g.add(mesh(boxG(0.07, 0.045, 0.15), MAT.black, -0.062, 0.022, 0.03));
  g.add(mesh(boxG(0.07, 0.045, 0.15), MAT.black, 0.062, 0.022, 0.03));
  const body = new THREE.Group();
  body.position.y = 0.86;
  g.add(body);
  // 胴まわりは前後を少し薄くする
  const torso = new THREE.Group();
  torso.scale.z = 0.8;
  body.add(torso);
  // スカート（すそにラベンダーの縁）
  torso.add(new THREE.Mesh(new THREE.LatheGeometry([[0.128, 0.08], [0.15, -0.05], [0.182, -0.18], [0.196, -0.26]].map(([r, y]) => new THREE.Vector2(r, y)), 32), black));
  const hem = mesh(new THREE.TorusGeometry(0.196, 0.006, 6, 40), lav, 0, -0.26, 0);
  hem.rotation.x = Math.PI / 2;
  torso.add(hem);
  // 胴：ブラウスの上に黒のコルセット
  torso.add(mesh(cylG(0.128, 0.135, 0.32, 20), black, 0, 0.16, 0));
  torso.add(mesh(cylG(0.15, 0.128, 0.32, 20), blouse, 0, 0.46, 0));
  torso.add(mesh(cylG(0.138, 0.126, 0.34, 20), satin, 0, 0.27, 0));
  const lace = mesh(new THREE.TorusGeometry(0.138, 0.005, 6, 40), lav, 0, 0.44, 0);
  lace.rotation.x = Math.PI / 2;
  torso.add(lace);
  const waist = mesh(new THREE.TorusGeometry(0.129, 0.006, 6, 40), MAT.gold, 0, 0.1, 0);
  waist.rotation.x = Math.PI / 2;
  torso.add(waist);
  const dia = mesh(new THREE.OctahedronGeometry(0.017), MAT.gold, 0, 0.3, 0.106);
  dia.scale.set(0.7, 1.15, 0.35);
  body.add(dia);
  for (const s of [-1, 1]) body.add(mesh(new THREE.SphereGeometry(0.046, 12, 8), sleeve, s * 0.124, 0.592, 0));
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(s * 0.14, 0.585, 0);
    arm.rotation.x = -0.5;
    arm.rotation.z = s * 0.1;
    arm.add(mesh(cylG(0.034, 0.028, 0.5, 10), sleeve, 0, -0.25, 0));
    arm.add(mesh(cylG(0.031, 0.042, 0.05, 14, 1, true), lav, 0, -0.5, 0));
    arm.add(mesh(new THREE.SphereGeometry(0.034, 10, 8), MAT.skin, 0, -0.55, 0));
    body.add(arm);
    if (s === -1) g.userData.handArm = arm;
  }
  body.add(mesh(cylG(0.036, 0.041, 0.14, 14), MAT.skin, 0, 0.68, 0));
  // ケープ（前があいた短い肩掛け）と縁取り、金のスートの飾り
  const capeG = new THREE.Group();
  capeG.scale.z = 0.88;
  body.add(capeG);
  const CAPE = [[0.042, 0.712], [0.085, 0.7], [0.13, 0.674], [0.163, 0.632], [0.183, 0.572], [0.194, 0.51], [0.198, 0.46]];
  const OPEN = 0.5;
  const capeM = black.clone();
  capeM.side = THREE.DoubleSide;
  capeG.add(new THREE.Mesh(new THREE.LatheGeometry(CAPE.map(([r, y]) => new THREE.Vector2(r, y)), 48, OPEN, Math.PI * 2 - OPEN * 2), capeM));
  const hemGeo = new THREE.TorusGeometry(0.198, 0.005, 6, 56, Math.PI * 2 - OPEN * 2);
  hemGeo.rotateZ(OPEN - Math.PI / 2);
  hemGeo.rotateX(-Math.PI / 2);
  capeG.add(mesh(hemGeo, lav, 0, 0.46, 0));
  for (const s of [-1, 1]) {
    const edge = new THREE.CatmullRomCurve3(CAPE.map(([r, y]) => new THREE.Vector3(s * r * Math.sin(OPEN), y, r * Math.cos(OPEN))));
    capeG.add(new THREE.Mesh(new THREE.TubeGeometry(edge, 20, 0.0045, 5), lav));
  }
  const heart = new THREE.Shape();
  heart.moveTo(0, -0.5);
  heart.bezierCurveTo(-0.12, -0.33, -0.5, -0.1, -0.5, 0.18);
  heart.bezierCurveTo(-0.5, 0.46, -0.18, 0.56, 0, 0.32);
  heart.bezierCurveTo(0.18, 0.56, 0.5, 0.46, 0.5, 0.18);
  heart.bezierCurveTo(0.5, -0.1, 0.12, -0.33, 0, -0.5);
  for (const [s, kind] of [[1, 'dia'], [-1, 'heart']]) {
    const phi = s * 0.85, y = 0.535, r = 0.192;
    const em = kind === 'dia' ? new THREE.Mesh(new THREE.OctahedronGeometry(0.016), MAT.gold)
      : new THREE.Mesh(new THREE.ExtrudeGeometry(heart, { depth: 0.12, bevelEnabled: false }), MAT.gold);
    if (kind === 'dia') em.scale.set(0.7, 1.1, 0.3); else em.scale.setScalar(0.03);
    em.position.set(r * Math.sin(phi), y, r * Math.cos(phi));
    em.rotation.order = 'YXZ';
    em.rotation.y = phi;
    em.rotation.x = -0.42;
    capeG.add(em);
  }
  // 胸の大きなリボン（結び目にピンクの輪）
  const rib = new THREE.Group();
  rib.position.set(0, 0.6, 0.124);
  for (const s of [-1, 1]) {
    const loop = mesh(new THREE.SphereGeometry(1, 16, 10), satin, s * 0.033, 0.003, -0.002);
    loop.scale.set(0.031, 0.019, 0.01);
    loop.rotation.z = s * 0.28;
    rib.add(loop);
    const tail = mesh(new THREE.ConeGeometry(0.014, 0.075, 4), satin, s * 0.02, -0.042, 0.0);
    tail.scale.z = 0.3;
    tail.rotation.z = Math.PI + s * 0.4;
    rib.add(tail);
  }
  rib.add(mesh(new THREE.SphereGeometry(0.012, 12, 8), satin, 0, 0, 0.006));
  const knot = mesh(new THREE.TorusGeometry(0.012, 0.0035, 8, 20), pink, 0, 0, 0.01);
  rib.add(knot);
  body.add(rib);
  // チョーカーとピンクの宝石
  const choker = mesh(new THREE.TorusGeometry(0.038, 0.007, 6, 24), MAT.black, 0, 0.705, 0);
  choker.rotation.x = Math.PI / 2;
  body.add(choker);
  const gem = mesh(new THREE.OctahedronGeometry(0.01), MAT.nPink, 0, 0.698, 0.045);
  gem.scale.set(0.8, 1.2, 0.6);
  body.add(gem);

  const head = new THREE.Group();
  head.position.set(0, 0.8, 0);
  body.add(head);
  const R = 0.118;
  head.add(new THREE.Mesh(deformHead(new THREE.SphereGeometry(R, 40, 30), R), MAT.skin));
  // 顔（球の正面に沿わせた面に、目と口を描いたテクスチャを貼る）
  const FP = TX.FACE_PATCH;
  const faceGeo = deformHead(new THREE.SphereGeometry(R * 1.004, 48, 36, Math.PI / 2 - FP.a, FP.a * 2, FP.th0, FP.thLen), R * 1.004);
  const faceOpen = TX.noaFace(false), faceShut = TX.noaFace(true);
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceOpen, emissiveMap: faceOpen, emissive: 0x3a3340, transparent: true, depthWrite: false,
    roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });
  head.add(new THREE.Mesh(faceGeo, faceMat));
  // 左耳（客から見て右）と三日月のイヤリング。こちら側だけ髪を耳にかけている
  const ear = mesh(new THREE.SphereGeometry(0.028, 12, 10), MAT.skin, 0.118, -0.008, 0.008);
  ear.scale.set(0.42, 0.82, 0.62);
  head.add(ear);
  const ring = mesh(new THREE.TorusGeometry(0.019, 0.0045, 8, 20, Math.PI * 1.45), MAT.nGold, 0.13, -0.055, 0.02);
  ring.rotation.set(0, Math.PI / 2, -0.4);
  head.add(ring);
  head.add(mesh(new THREE.SphereGeometry(0.004, 6, 4), MAT.nGold, 0.129, -0.033, 0.016));
  // 髪：つむじ側・後ろと横・長い後ろ髪・前髪・顔まわりの毛束
  const hairD = MAT.hair.clone();
  hairD.side = THREE.DoubleSide;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.129, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.4), hairD);
  cap.scale.y = 1.07;
  head.add(cap);
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.133, 40, 24, Math.PI / 2 + 1.0, Math.PI * 2 - 2.0, 0, Math.PI * 0.66), hairD);
  shell.scale.y = 1.07;
  head.add(shell);
  const longM = MAT.hair.clone();
  longM.color.set(0xffffff);
  longM.vertexColors = true;
  longM.side = THREE.DoubleSide;
  head.add(new THREE.Mesh(longHair(), longM));
  const strands = [
    // [中心の角度, 幅, 上端θ, 毛先θ, 流れ]  角度は正面から、プラスが客から見て右
    [-0.72, 0.32, 0.16, 0.43, 0.10], [-0.45, 0.30, 0.15, 0.445, 0.13], [-0.18, 0.30, 0.15, 0.43, 0.14],
    [0.08, 0.28, 0.15, 0.41, 0.15], [0.32, 0.28, 0.16, 0.395, 0.16], [0.56, 0.30, 0.17, 0.38, 0.14],
    [0.80, 0.26, 0.19, 0.36, 0.10],
  ];
  for (const [ac, w, t0, t1, sw] of strands) head.add(new THREE.Mesh(hairStrand(0.1305, ac, w, t0, t1, sw), hairD));
  head.add(new THREE.Mesh(hairStrand(0.134, -0.98, 0.4, 0.28, 0.8, 0.16), hairD));   // 客から見て左：あごまでの毛束
  head.add(new THREE.Mesh(hairStrand(0.134, 1.02, 0.3, 0.26, 0.47, 0.32), hairD));   // 右：耳にかけた毛束
  // 客から見て左：肩の前へ長く落ちる毛束
  head.add(new THREE.Mesh(hairLock([[-0.112, 0.02, 0.04], [-0.122, -0.07, 0.062], [-0.126, -0.14, 0.1], [-0.126, -0.2, 0.13], [-0.13, -0.29, 0.158], [-0.124, -0.38, 0.152], [-0.112, -0.47, 0.122]], 0.028, 0.011, 0.01), hairD));
  // 小さな角（根元に金の輪）
  for (const s of [-1, 1]) {
    const horn = new THREE.Group();
    horn.position.set(s * 0.072, 0.108, 0.018);
    horn.rotation.order = 'YXZ';
    horn.rotation.z = -s * 0.5;
    horn.rotation.x = -0.15;
    horn.add(new THREE.Mesh(hornGeo(), hornM));
    const band = mesh(new THREE.TorusGeometry(0.0158, 0.0035, 6, 20), MAT.gold, 0, 0.014, -0.001);
    band.rotation.x = Math.PI / 2;
    horn.add(band);
    head.add(horn);
  }
  if (opts.glass) {
    const cg = cocktailGlass();
    cg.position.set(0.0, -0.58, 0.012);   // 手が脚をつまむ位置（体から見てまっすぐ立つように腕の傾きを打ち消す）
    cg.rotation.x = 0.5;
    cg.rotation.z = 0.1;
    g.userData.handArm.add(cg);
  }
  g.userData.face = { mat: faceMat, open: faceOpen, shut: faceShut, next: 2 + Math.random() * 3, until: 0 };
  g.userData.head = head;
  g.userData.body = body;
  return g;
}

export function makeBartender() {
  const g = new THREE.Group();
  g.add(mesh(cylG(0.3, 0.34, 0.14, 24), MAT.chrome, 0, 0.35, 0));
  const ring = mesh(new THREE.TorusGeometry(0.3, 0.02, 6, 28), MAT.nCyan, 0, 0.3, 0);
  ring.rotation.x = Math.PI / 2;
  g.add(ring);
  g.add(mesh(cylG(0.2, 0.26, 0.9, 20), MAT.gloss, 0, 0.88, 0));
  g.add(mesh(boxG(0.16, 0.5, 0.02), MAT.shirt, 0, 1.05, 0.2));
  const tie = new THREE.Group();
  tie.position.set(0, 1.28, 0.22);
  tie.add(mesh(new THREE.ConeGeometry(0.05, 0.09, 4), MAT.nPink, -0.045, 0, 0));
  tie.add(mesh(new THREE.ConeGeometry(0.05, 0.09, 4), MAT.nPink, 0.045, 0, 0));
  tie.children[0].rotation.z = Math.PI / 2;
  tie.children[1].rotation.z = -Math.PI / 2;
  g.add(tie);
  for (const s of [-1, 1]) {
    const arm = mesh(cylG(0.05, 0.05, 0.6, 10), MAT.chrome, s * 0.28, 1.0, 0.12);
    arm.rotation.x = -0.7;
    g.add(arm);
  }
  const head = new THREE.Group();
  head.position.y = 1.55;
  g.add(head);
  head.add(mesh(new THREE.SphereGeometry(0.19, 24, 16), MAT.chrome, 0, 0, 0));
  const visor = mesh(new THREE.TorusGeometry(0.16, 0.035, 8, 24, Math.PI * 0.9), MAT.nCyan, 0, 0.02, 0);
  visor.rotation.set(0, Math.PI * 0.05, Math.PI * 1.05);
  visor.rotation.x = Math.PI / 2;
  visor.rotation.z = Math.PI * 0.05;
  head.add(visor);
  head.add(mesh(cylG(0.008, 0.008, 0.16, 6), MAT.chrome, 0.08, 0.24, 0));
  const tip = mesh(new THREE.SphereGeometry(0.025, 8, 6), MAT.nPink, 0.08, 0.33, 0);
  head.add(tip);
  g.userData.head = head;
  g.userData.tip = tip;
  return g;
}
