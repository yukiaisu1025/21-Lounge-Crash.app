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
  hair: std({ color: 0xbdb2de, roughness: 0.5, metalness: 0.08 }),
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

export function makeNoa() {
  const g = new THREE.Group();
  const legM = std({ color: 0x110d17, roughness: 0.6 });
  for (const x of [-0.09, 0.09]) g.add(mesh(cylG(0.07, 0.06, 0.86, 10), legM, x, 0.43, 0));
  g.add(mesh(boxG(0.1, 0.05, 0.2), MAT.black, -0.09, 0.025, 0.04));
  g.add(mesh(boxG(0.1, 0.05, 0.2), MAT.black, 0.09, 0.025, 0.04));
  const body = new THREE.Group();
  body.position.y = 0.86;
  g.add(body);
  body.add(mesh(cylG(0.19, 0.17, 0.32, 16), MAT.vest, 0, 0.16, 0));
  body.add(mesh(cylG(0.22, 0.19, 0.32, 16), MAT.vest, 0, 0.46, 0));
  body.add(mesh(boxG(0.12, 0.44, 0.02), MAT.shirt, 0, 0.42, 0.185));
  body.add(mesh(boxG(0.38, 0.02, 0.36), MAT.gold, 0, 0.02, 0));
  const tie = mesh(new THREE.OctahedronGeometry(0.035), MAT.nPurple, 0, 0.6, 0.2);
  tie.scale.set(1.4, 0.8, 0.5);
  body.add(tie);
  body.add(mesh(new THREE.SphereGeometry(0.075, 12, 8), MAT.vest, -0.21, 0.6, 0));
  body.add(mesh(new THREE.SphereGeometry(0.075, 12, 8), MAT.vest, 0.21, 0.6, 0));
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    arm.position.set(s * 0.24, 0.58, 0);
    arm.rotation.x = -0.55;
    arm.rotation.z = s * 0.12;
    arm.add(mesh(cylG(0.055, 0.045, 0.56, 10), MAT.vest, 0, -0.28, 0));
    arm.add(mesh(new THREE.SphereGeometry(0.05, 10, 8), MAT.skin, 0, -0.58, 0));
    body.add(arm);
  }
  body.add(mesh(cylG(0.048, 0.055, 0.14, 14), MAT.skin, 0, 0.68, 0));
  // チョーカー
  const choker = mesh(new THREE.TorusGeometry(0.05, 0.008, 6, 24), MAT.black, 0, 0.705, 0);
  choker.rotation.x = Math.PI / 2;
  body.add(choker);
  const gem = mesh(new THREE.OctahedronGeometry(0.011), MAT.nPurple, 0, 0.7, 0.056);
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
  // 左耳（客から見て右）とイヤリング。こちら側だけ髪を耳にかけている
  const ear = mesh(new THREE.SphereGeometry(0.028, 12, 10), MAT.skin, 0.118, -0.008, 0.008);
  ear.scale.set(0.42, 0.82, 0.62);
  head.add(ear);
  const ring = mesh(new THREE.TorusGeometry(0.019, 0.0045, 8, 20, Math.PI * 1.45), MAT.nGold, 0.13, -0.055, 0.02);
  ring.rotation.set(0, Math.PI / 2, -0.4);
  head.add(ring);
  head.add(mesh(new THREE.SphereGeometry(0.004, 6, 4), MAT.nGold, 0.129, -0.033, 0.016));
  // 髪：つむじ側・後ろと横・ボブのすそ・前髪・顔まわりの毛束
  const hairD = MAT.hair.clone();
  hairD.side = THREE.DoubleSide;
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.129, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.4), hairD);
  cap.scale.y = 1.07;
  head.add(cap);
  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.133, 40, 24, Math.PI / 2 + 1.0, Math.PI * 2 - 2.0, 0, Math.PI * 0.66), hairD);
  shell.scale.y = 1.07;
  head.add(shell);
  const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.134, 0.15, 0.11, 40, 1, true, 1.42, Math.PI * 2 - 1.42 - 0.95), hairD);
  bob.position.y = -0.085;
  head.add(bob);
  const strands = [
    // [中心の角度, 幅, 上端θ, 毛先θ, 流れ]  角度は正面から、プラスが客から見て右
    [-0.72, 0.32, 0.16, 0.43, 0.10], [-0.45, 0.30, 0.15, 0.445, 0.13], [-0.18, 0.30, 0.15, 0.43, 0.14],
    [0.08, 0.28, 0.15, 0.41, 0.15], [0.32, 0.28, 0.16, 0.395, 0.16], [0.56, 0.30, 0.17, 0.38, 0.14],
    [0.80, 0.26, 0.19, 0.36, 0.10],
  ];
  for (const [ac, w, t0, t1, sw] of strands) head.add(new THREE.Mesh(hairStrand(0.1305, ac, w, t0, t1, sw), hairD));
  head.add(new THREE.Mesh(hairStrand(0.134, -0.98, 0.4, 0.28, 0.8, 0.16), hairD));   // 客から見て左：あごまでの毛束
  head.add(new THREE.Mesh(hairStrand(0.134, 1.02, 0.3, 0.26, 0.47, 0.32), hairD));   // 右：耳にかけた毛束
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
