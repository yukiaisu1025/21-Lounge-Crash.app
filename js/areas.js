// 4つのエリアの3D配置。interact() で登録した物が「調べる」対象になる。
import * as THREE from '../vendor/three.module.min.js';
import * as TX from './textures.js';
import { MAT, mesh, boxG, cylG, glowSprite, sign, panel, stool, sofa, roundTable, plant, pillar, bottle, chipStack, crate, elevatorDoor, makeNoa, noaBlink, makeBartender, cocktailGlass } from './models.js';
import { COCKTAILS } from './data.js';

// エリア組み立て用の道具
function builder() {
  const group = new THREE.Group();
  const A = {
    group, obstacles: [], interactables: [], updaters: [], bounds: null, spawn: { x: 0, z: 0, yaw: 0 },
    add(o, x, y, z, ry) {
      if (x !== undefined) o.position.set(x, y, z);
      if (ry !== undefined) o.rotation.y = ry;
      group.add(o);
      return o;
    },
    box(minX, maxX, minZ, maxZ) { A.obstacles.push({ t: 'b', minX, maxX, minZ, maxZ }); },
    circle(x, z, r) { A.obstacles.push({ t: 'c', x, z, r }); },
    interact(id, label, obj, point, range = 2.4, markerY = 0.45, markerPos = null) {
      obj.traverse((o) => { o.userData.iid = id; });
      A.interactables.push({ id, label, obj, point: new THREE.Vector3(...point), range, markerY, markerPos: markerPos && new THREE.Vector3(...markerPos) });
    },
    light(color, intensity, distance, x, y, z) {
      const l = new THREE.PointLight(color, intensity, distance, 1.6);
      l.position.set(x, y, z);
      group.add(l);
      return l;
    },
    room(w, d, h, floorMat, wallMat, ceilColor = 0x08050e) {
      const f = mesh(new THREE.PlaneGeometry(w, d), floorMat);
      f.rotation.x = -Math.PI / 2;
      group.add(f);
      const c = mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color: ceilColor, roughness: 0.9 }), 0, h, 0);
      c.rotation.x = Math.PI / 2;
      group.add(c);
      const walls = [[0, -d / 2, 0, w], [0, d / 2, Math.PI, w], [-w / 2, 0, Math.PI / 2, d], [w / 2, 0, -Math.PI / 2, d]];
      for (const [x, z, ry, len] of walls) {
        const m = wallMat(len);
        const p = mesh(new THREE.PlaneGeometry(len, h), m, x, h / 2, z);
        p.rotation.y = ry;
        group.add(p);
      }
      A.bounds = { minX: -w / 2, maxX: w / 2, minZ: -d / 2, maxZ: d / 2 };
    },
    neonRim(w, d, y, mat) {
      for (const [x, z, ww, dd] of [[0, -d / 2 + 0.03, w, 0.05], [0, d / 2 - 0.03, w, 0.05], [-w / 2 + 0.03, 0, 0.05, d], [w / 2 - 0.03, 0, 0.05, d]]) {
        group.add(mesh(boxG(ww, 0.05, dd), mat, x, y, z));
      }
    },
    update(fn) { A.updaters.push(fn); },
  };
  return A;
}

const wallStd = (tint) => (len) => new THREE.MeshStandardMaterial({ map: TX.wallPanel(Math.max(1, Math.round(len / 2)), tint), roughness: 0.75 });

function noaLook(noa, camPos, dt, baseYaw = 0) {
  noaBlink(noa, performance.now() / 1000);
  const head = noa.userData.head;
  const wp = new THREE.Vector3();
  head.getWorldPosition(wp);
  const dx = camPos.x - wp.x, dz = camPos.z - wp.z;
  let target = Math.atan2(dx, dz) - noa.rotation.y;
  target = Math.atan2(Math.sin(target), Math.cos(target));
  target = Math.max(-0.7, Math.min(0.7, target));
  head.rotation.y += (target - head.rotation.y) * Math.min(1, dt * 3);
}

// =============== メインフロア ===============
function main() {
  const A = builder();
  const W = 24, D = 18, H = 4.4;
  A.room(W, D, H, new THREE.MeshStandardMaterial({ map: TX.decoFloor(8, 6), roughness: 0.5, metalness: 0.12 }), wallStd(['#221038', '#0f0819']));
  A.neonRim(W, D, H - 0.25, MAT.nPurple);
  A.neonRim(W, D, 0.06, MAT.nCyan);
  A.spawn = { x: 0, z: 6.5, yaw: 0 };

  // 天井のネオンリング
  for (const [r, m] of [[3.2, MAT.nPurple], [2.6, MAT.nGold]]) {
    const ring = mesh(new THREE.TorusGeometry(r, 0.04, 6, 64), m, 0, H - 0.08, -1);
    ring.rotation.x = Math.PI / 2;
    A.add(ring);
  }
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    A.add(mesh(cylG(0.008, 0.008, 0.6, 4), MAT.gold, Math.cos(a) * 2.6, H - 0.4, -1 + Math.sin(a) * 2.6));
    A.add(glowSprite(0xffd98a, 0.45, Math.cos(a) * 2.6, H - 0.72, -1 + Math.sin(a) * 2.6, 0.9));
    A.add(mesh(new THREE.SphereGeometry(0.05, 8, 6), MAT.nGold, Math.cos(a) * 2.6, H - 0.72, -1 + Math.sin(a) * 2.6));
  }

  // 柱
  for (const [x, z] of [[-6, -6], [6, -6], [-6, 3.5], [6, 3.5]]) {
    A.add(pillar(H), x, 0, z);
    A.circle(x, z, 0.42);
  }

  // 21 テーブル
  const table = new THREE.Group();
  table.add(mesh(cylG(0.5, 0.7, 0.74, 24), MAT.gloss, 0, 0.37, -0.4));
  const top = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.1, 48, 1, false, -Math.PI / 2, Math.PI),
    [MAT.gold, new THREE.MeshStandardMaterial({ map: TX.felt(), roughness: 0.95 }), MAT.black]);
  top.position.y = 0.79;
  table.add(top);
  const rim = mesh(new THREE.TorusGeometry(1.7, 0.06, 8, 48, Math.PI), MAT.gold, 0, 0.84, 0);
  rim.rotation.x = Math.PI / 2;
  table.add(rim);
  table.add(mesh(boxG(3.5, 0.12, 0.14), MAT.gold, 0, 0.8, 0));
  const shoe = mesh(boxG(0.32, 0.16, 0.2), MAT.gloss, 0.95, 0.92, 0.25);
  shoe.rotation.y = -0.4;
  table.add(shoe);
  for (const [i, c] of [0x7a1fd6, 0xd9b45a, 0x3ee6f0, 0xff5fb8].entries()) table.add(chipStack(c, 6 + i * 3).translateX(-1.1 + i * 0.1).translateY(0.84).translateZ(0.25));
  for (let i = 0; i < 3; i++) {
    const card = mesh(new THREE.PlaneGeometry(0.12, 0.17), MAT.paper, -0.25 + i * 0.16, 0.846, 0.95);
    card.rotation.x = -Math.PI / 2;
    card.rotation.z = (i - 1) * 0.12;
    table.add(card);
  }
  table.add(cocktailGlass().translateX(-0.5).translateY(0.85).translateZ(0.16));   // ノアの一杯
  A.add(table, 0, 0, -4);
  const noa = makeNoa();
  A.add(noa, 0, 0, -4.75);
  A.box(-1.85, 1.85, -5.4, -2.3);
  A.circle(0, -4, 1.75);
  A.interact('table', 'ノアのテーブル（勝負する）', table, [0, 1.0, -2.2], 3.0, 0, [0, 2.15, -4.75]);
  noa.traverse((o) => { o.userData.iid = 'table'; });
  A.interactables[A.interactables.length - 1].extra = [noa];
  const spot = new THREE.SpotLight(0xffd7a8, 60, 10, 0.6, 0.55, 1.4);
  spot.position.set(0, H - 0.1, -3.2);
  spot.target.position.set(0, 0.8, -3.9);
  A.add(spot); A.add(spot.target);
  A.light(0xffe4f2, 2.6, 2.4, 0, 1.95, -3.7);   // ノアの顔を照らす弱い明かり
  const s21 = sign('21 LOUNGE CRASH', '#c77dff', 0.95);
  s21.name = 'sign21';
  A.add(s21, 0, 3.1, -D / 2 + 0.06);
  A.update((dt, t, cam) => {
    noa.userData.body.scale.y = 1 + Math.sin(t * 1.6) * 0.006;
    noaLook(noa, cam.position, dt);
  });

  // バーカウンター（西側）
  A.add(mesh(boxG(1.0, 1.08, 10), MAT.gloss, -9.1, 0.54, 0));
  A.add(mesh(boxG(1.2, 0.06, 10.2), MAT.gold, -9.1, 1.11, 0));
  A.add(mesh(boxG(0.03, 0.04, 10), MAT.nPurple, -8.58, 0.98, 0));
  A.add(mesh(boxG(0.03, 0.04, 10), MAT.nCyan, -8.58, 0.12, 0));
  for (const z of [-5.05, 5.05]) A.add(mesh(boxG(2.6, 1.1, 0.12), MAT.gloss, -10.7, 0.55, z));
  A.box(-12, -8.55, -5.12, 5.12);
  for (const y of [1.5, 2.05, 2.6]) A.add(mesh(boxG(0.45, 0.04, 8), MAT.gold, -11.75, y, 0));
  A.add(mesh(new THREE.PlaneGeometry(8, 1.8), new THREE.MeshStandardMaterial({ color: 0x2a1640, metalness: 0.9, roughness: 0.15, emissive: 0x1a0830 }), -11.97, 2.1, 0)).rotation.y = Math.PI / 2;
  const bcols = [0xb56bff, 0x5ef2ff, 0xff7bc0, 0xffd98a, 0x8affc1, 0xff9955];
  for (const y of [1.52, 2.07, 2.62]) for (let z = -3.7; z <= 3.7; z += 0.42) {
    if (Math.random() < 0.82) A.add(bottle(bcols[Math.floor(Math.random() * bcols.length)]), -11.72 + (Math.random() - 0.5) * 0.1, y + 0.02, z);
  }
  const bar = sign('BAR', '#ff7bc0', 0.7);
  A.add(bar, -11.95, 3.4, 0, Math.PI / 2);
  for (const z of [-4, -2, 0, 2, 4]) { A.add(stool(), -8.0, 0, z); A.circle(-8.0, z, 0.26); }
  const jin = makeBartender();
  A.add(jin, -10.6, 0, 0.6, Math.PI / 2);
  A.interact('bartender', 'バーテンダーの「ジン」（ショップ）', jin, [-8.6, 1.3, 0.6], 2.8, 0, [-10.6, 2.15, 0.6]);
  for (let z = -4.5; z <= 4.5; z += 1.5) {
    A.add(mesh(boxG(0.03, 0.8, 0.05), MAT.gold, -8.58, 0.55, z));
    A.add(mesh(boxG(0.02, 0.7, 1.2), MAT.plum, -8.59, 0.55, z + 0.75 > 4.9 ? z : z + 0.75));
  }
  A.update((dt, t) => {
    jin.position.y = Math.sin(t * 2) * 0.03;
    jin.userData.head.rotation.y = Math.sin(t * 0.7) * 0.4;
    jin.userData.tip.visible = Math.sin(t * 6) > -0.3;
  });
  const memo = mesh(new THREE.PlaneGeometry(0.22, 0.16), MAT.paper, -9.05, 1.145, 3.2);
  memo.rotation.x = -Math.PI / 2;
  memo.rotation.z = 0.3;
  A.add(memo);
  const memoGlass = mesh(cylG(0.05, 0.03, 0.12, 12), new THREE.MeshBasicMaterial({ color: 0xb56bff, transparent: true, opacity: 0.6, toneMapped: false }), -9.2, 1.2, 3.35);
  A.add(memoGlass);
  A.interact('barmemo', 'バーカウンターのメモ', memo, [-8.6, 1.15, 3.2], 2.4, 0.3);

  // メニューの黒板
  const menuTex = TX.board('menuBoard', 512, 680, (g, w, h) => {
    TX.framedText(g, w, h, {
      title: 'COCKTAILS', bg: '#141018', size: 30,
      lines: [
        ['今宵の一杯', '#bfb3d6', 26],
        ...COCKTAILS.slice(0, 4).map((c) => [`● ${c.name}`, c.color, 30]),
        ['', '#fff', 16],
        ['オーナーのお気に入りは', '#bfb3d6', 24],
        ['「紫に輝く一杯」', '#e2b6ff', 28],
      ],
    });
  });
  const menu = new THREE.Group();
  const mb = panel(menuTex, 0.9, 1.2);
  mb.position.y = 1.15;
  mb.rotation.x = -0.12;
  menu.add(mb);
  menu.add(mesh(boxG(0.05, 1.1, 0.05), MAT.gold, -0.4, 0.55, -0.15));
  menu.add(mesh(boxG(0.05, 1.1, 0.05), MAT.gold, 0.4, 0.55, -0.15));
  A.add(menu, -7.6, 0, -6.4, 0.6);
  A.circle(-7.6, -6.5, 0.5);
  A.interact('barmenu', 'バーの黒板メニュー', menu, [-7.2, 1.2, -5.9], 2.6, 0.95);

  // 過去の対戦記録（東の壁）
  const recTex = TX.board('records', 1024, 576, (g, w, h) => {
    TX.framedText(g, w, h, {
      title: 'NOA — MATCH RECORDS', size: 28,
      lines: [
        '#0398  5ターン勝負  ノア17でスタンド → 客の勝ち',
        '#0412  10ターン勝負  客18 vs ノア17 → ノアが引いて20',
        '#0455  3ターン勝負  ノア16 → 引いてバースト',
        '#0471  5ターン勝負  客19 vs ノア18 → ノアが引いて21',
        ['※ 赤ペンの書き込み：「16以下は必ず引く。負けてたら17以上でも追ってくる」', '#ff7bc0', 26],
      ],
    });
  });
  const rec = panel(recTex, 3.4, 1.9);
  A.add(rec, W / 2 - 0.04, 2.0, -3.5, -Math.PI / 2);
  A.interact('records', '過去の対戦記録', rec, [11.2, 1.6, -3.5], 3.4, 1.2);

  // 監視カメラと死角
  const cam = new THREE.Group();
  cam.add(mesh(boxG(0.3, 0.18, 0.45), MAT.chrome, 0, 0, 0));
  cam.add(mesh(cylG(0.07, 0.07, 0.08, 12), MAT.black, 0, 0, 0.26));
  cam.children[1].rotation.x = Math.PI / 2;
  const led = glowSprite(0xff2244, 0.18, 0.1, 0.1, 0.2, 1);
  cam.add(led);
  cam.add(mesh(boxG(0.06, 0.06, 0.4), MAT.chrome, 0, 0.12, -0.3));
  A.add(cam, 11.5, 4.0, -8.5);
  cam.lookAt(0, 0.8, -4);
  A.update((dt, t) => { led.visible = (t % 1.4) < 0.7; });
  const gf = mesh(new THREE.PlaneGeometry(1.0, 0.78), new THREE.MeshBasicMaterial({ map: TX.graffiti(), transparent: true, opacity: 0.38, toneMapped: false, depthWrite: false }), W / 2 - 0.03, 0.55, -8.1);
  gf.rotation.y = -Math.PI / 2;
  A.add(gf);
  const stash = glowSprite(0xffd98a, 0.25, 11.6, 0.1, -8.4, 0.9);
  A.add(stash);
  A.update((dt, t) => { stash.material.opacity = 0.4 + Math.sin(t * 3) * 0.35; });
  A.interact('blindspot', '監視カメラの死角', gf, [11.3, 0.8, -8.1], 2.4, 0.6);

  // ジュークボックス
  const jb = new THREE.Group();
  jb.add(mesh(boxG(1.0, 1.3, 0.6), MAT.gloss, 0, 0.65, 0));
  const arch = mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.6, 24, 1, false, -Math.PI / 2, Math.PI), MAT.gloss, 0, 1.3, 0);
  arch.rotation.z = Math.PI / 2;
  arch.rotation.y = Math.PI / 2;
  jb.add(arch);
  const jbArc = mesh(new THREE.TorusGeometry(0.42, 0.03, 6, 24, Math.PI), MAT.nPink, 0, 1.3, 0.31);
  jb.add(jbArc);
  jb.add(mesh(new THREE.PlaneGeometry(0.7, 0.5), MAT.nGold, 0, 0.95, 0.305));
  for (const x of [-0.42, 0.42]) jb.add(mesh(boxG(0.04, 1.2, 0.04), MAT.nCyan, x, 0.65, 0.3));
  A.add(jb, 10.9, 0, 7.6, -Math.PI / 2);
  A.add(glowSprite(0xff5fb8, 1.6, 10.5, 1.2, 7.6, 0.25));
  A.box(10.5, 11.5, 7.0, 8.2);
  A.interact('jukebox', 'ジュークボックス（BGM切替）', jb, [10.1, 1.1, 7.6], 2.6, 0.95);
  A.update((dt, t) => { jbArc.material === MAT.nPink && (jbArc.visible = Math.sin(t * 4) > -0.85); });

  // ソファ席
  A.add(sofa(2.4), 6.5, 0, 7.9, Math.PI);
  A.box(5.2, 7.8, 7.4, 8.4);
  A.add(sofa(2.0), 4.4, 0, 6.0, Math.PI / 2);
  A.box(3.9, 4.9, 4.9, 7.1);
  const ct = roundTable(0.55);
  A.add(ct, 6.5, 0, 6.0);
  ct.add(mesh(cylG(0.04, 0.03, 0.1, 10), new THREE.MeshBasicMaterial({ color: 0x5ef2ff, transparent: true, opacity: 0.6, toneMapped: false }), 0.15, 0.7, 0.1));
  A.circle(6.5, 6.0, 0.58);
  A.interact('coffee', 'ソファ席のテーブル', ct, [6.5, 0.8, 6.0], 2.2, 0.55);

  // 観葉植物
  const pl = plant(1.4);
  A.add(pl, -11.2, 0, -8.2);
  A.circle(-11.2, -8.2, 0.35);
  A.interact('plant', '観葉植物', pl, [-11.0, 0.8, -8.0], 2.2, 1.6);
  A.add(plant(1.2), -11.2, 0, 8.2); A.circle(-11.2, 8.2, 0.35);
  A.add(plant(1.2), -3.6, 0, 8.4); A.circle(-3.6, 8.4, 0.35);

  // スロット風の飾り
  for (const x of [-4.2, -2.9, 2.9, 4.2]) {
    const sl = new THREE.Group();
    sl.add(mesh(boxG(0.9, 1.6, 0.7), MAT.gloss, 0, 0.8, 0));
    sl.add(mesh(new THREE.PlaneGeometry(0.66, 0.5), x < 0 ? MAT.nPurple : MAT.nCyan, 0, 1.15, 0.351));
    sl.add(mesh(boxG(0.92, 0.05, 0.72), MAT.gold, 0, 1.62, 0));
    A.add(sl, x, 0, -8.5);
    A.box(x - 0.48, x + 0.48, -9, -8.1);
  }

  // エレベーター（東の壁）
  const ev = elevatorDoor('VIP');
  A.add(ev, W / 2 - 0.08, 0, 3.5, -Math.PI / 2);
  A.interact('elevator', 'VIPエレベーター', ev, [11.3, 1.3, 3.5], 2.7, 2.4);

  // 入口（南の壁）
  const ent = new THREE.Group();
  ent.add(mesh(boxG(3.2, 3.4, 0.2), MAT.gold, 0, 1.7, -0.1));
  ent.add(mesh(boxG(2.8, 3.0, 0.08), MAT.gloss, 0, 1.5, 0.02));
  ent.add(mesh(boxG(0.03, 3.0, 0.1), MAT.nGold, 0, 1.5, 0.03));
  const es = sign('ENTRANCE', '#5ef2ff', 0.38);
  es.position.set(0, 3.75, 0.05);
  ent.add(es);
  A.add(ent, 0, 0, D / 2 - 0.08, Math.PI);
  A.interact('entrance', 'ラウンジの入口', ent, [0, 1.3, 8.3], 2.6, 2.2);

  // 殿堂ボード（ランキング予定地）
  const hall = panel(TX.board('hall', 768, 512, (g, w, h) => TX.framedText(g, w, h, {
    title: 'HALL OF DREAMS', size: 30, lines: [['獲得メダル ランキング', '#f3d58a', 34], ['', '#fff', 20], ['COMING SOON', '#c77dff', 40], ['勝った数だけメダルが増える', '#bfb3d6', 26]],
  })), 2.4, 1.6);
  A.add(hall, -6.5, 2.1, D / 2 - 0.04, Math.PI);
  A.interact('hall', 'HALL OF DREAMS（記録）', hall, [-6.5, 1.5, 8.2], 3.2, 1.2);

  // 照明
  A.add(new THREE.HemisphereLight(0x7b5bc4, 0x120818, 1.1));
  A.light(0xb56bff, 26, 14, -9, 3.2, 0);
  A.light(0x3ee6f0, 22, 14, 9, 3.2, -3);
  A.light(0xff5fb8, 20, 12, 6, 3.0, 6.5);
  A.light(0xffd9a8, 18, 14, 0, 3.6, 4);
  A.fog = [0x0b0714, 14, 40];
  A.bg = 0x0b0714;
  return A;
}

// =============== 地下倉庫 ===============
function basement() {
  const A = builder();
  const W = 16, D = 12, H = 3.2;
  A.room(W, D, H, new THREE.MeshStandardMaterial({ map: TX.concrete(6, 4), roughness: 0.85 }),
    (len) => new THREE.MeshStandardMaterial({ map: TX.brick(Math.round(len / 2.5)), roughness: 0.9 }), 0x0c0a0e);
  A.spawn = { x: 6.2, z: 4.0, yaw: Math.PI / 2 };
  for (const [x, z] of [[-4, -2], [3, 0], [-2, 3.5]]) {
    A.add(mesh(cylG(0.006, 0.006, 0.6, 4), MAT.black, x, H - 0.3, z));
    A.add(mesh(new THREE.SphereGeometry(0.07, 10, 8), MAT.nGold, x, H - 0.62, z));
    A.add(glowSprite(0xffc070, 0.9, x, H - 0.62, z, 0.7));
    A.light(0xffb060, 9, 8, x, H - 0.7, z);
  }
  const staff = sign('STAFF ONLY', '#c77dff', 0.4);
  A.add(staff, 2.5, 2.4, -D / 2 + 0.05);
  A.update((dt, t) => { staff.visible = !(Math.sin(t * 13) > 0.92 || (t % 5 < 0.15)); });

  // 木箱
  for (const [x, z, s, r] of [[-6.6, -4.6, 1.1, 0.1], [-6.6, -4.6, 0.8, 0.4], [-5.2, -4.9, 0.9, 0], [5.6, -4.7, 1.0, 0.2], [6.8, -3.7, 0.9, 0.5], [-2.6, 4.8, 1.0, 0], [-1.4, 5.0, 0.8, 0.3], [2.2, 4.9, 1.0, 0.1]]) {
    const stacked = A.group.children.some((c) => c.userData.crateAt === `${x},${z}`);
    const c = crate(s, s, s);
    c.userData.crateAt = `${x},${z}`;
    A.add(c, x, stacked ? 1.1 : 0, z, r);
    if (!stacked) A.box(x - s / 2 - 0.1, x + s / 2 + 0.1, z - s / 2 - 0.1, z + s / 2 + 0.1);
  }
  // 棚
  for (const y of [0.6, 1.3, 2.0]) A.add(mesh(boxG(0.5, 0.05, 4), MAT.steel, -7.7, y, -0.5));
  for (let i = 0; i < 10; i++) A.add(crate(0.35, 0.3, 0.35), -7.7, [0.625, 1.325, 2.025][i % 3], -2.2 + i * 0.38);
  A.box(-8, -7.4, -2.6, 1.6);

  // 金庫
  const safe = new THREE.Group();
  safe.add(mesh(boxG(1.1, 1.3, 0.9), MAT.steel, 0, 0.65, 0));
  safe.add(mesh(boxG(0.9, 1.1, 0.04), MAT.gloss, 0, 0.65, 0.46));
  const dial = mesh(cylG(0.15, 0.15, 0.06, 24), MAT.gold, 0.1, 0.75, 0.5);
  dial.rotation.x = Math.PI / 2;
  safe.add(dial);
  safe.add(mesh(boxG(0.06, 0.32, 0.06), MAT.gold, -0.28, 0.65, 0.5));
  for (const [i, c] of [0xb56bff, 0x3ee6f0, 0xff7bc0, 0xffd98a].entries()) {
    safe.add(mesh(new THREE.SphereGeometry(0.025, 8, 6), new THREE.MeshBasicMaterial({ color: c, toneMapped: false }), -0.3 + i * 0.2, 1.12, 0.48));
  }
  A.add(safe, 0, 0, -5.4);
  A.box(-0.65, 0.65, -6, -4.85);
  A.add(glowSprite(0xb56bff, 1.4, 0, 1.0, -4.9, 0.2));
  A.interact('safe', 'ノアの古い金庫', safe, [0, 1.0, -4.6], 2.4, 0.9);

  // 桃色の木箱
  const pinkTex = TX.board('pinkCrate', 256, 256, (g, w, h) => {
    g.fillStyle = '#7a5a3a'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 42) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y, w, 3); }
    g.fillStyle = '#ff7bc0'; g.font = "700 64px 'Zen Kaku Gothic New', sans-serif"; g.textAlign = 'center';
    g.fillText('桃 = 3', w / 2, h / 2 + 22);
    g.font = "400 26px sans-serif"; g.fillText('FRAGILE', w / 2, h - 30);
  });
  const pc = crate(0.95, 0.95, 0.95, new THREE.MeshStandardMaterial({ map: pinkTex, roughness: 0.85 }));
  A.add(pc, -4.5, 0, -1.5, 0.5);
  A.box(-5.15, -3.85, -2.15, -0.85);
  A.interact('pinkcrate', '桃色の字が書かれた木箱', pc, [-4.5, 0.8, -1.5], 2.3, 0.9);

  // 古いポスター
  const poster = panel(TX.board('poster', 400, 560, (g, w, h) => {
    g.fillStyle = '#1b1020'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#d9b45a'; g.lineWidth = 8; g.strokeRect(16, 16, w - 32, h - 32);
    for (let i = 0; i < 14; i++) { const a = Math.PI + (i / 13) * Math.PI; g.beginPath(); g.moveTo(w / 2, 330); g.lineTo(w / 2 + Math.cos(a) * 170, 330 + Math.sin(a) * 170); g.lineWidth = 2; g.stroke(); }
    g.fillStyle = '#f3d58a'; g.textAlign = 'center';
    g.font = "400 64px 'Poiret One', sans-serif"; g.fillText('LUCKY', w / 2, 110);
    g.font = "700 200px 'Poiret One', serif"; g.fillText('7', w / 2, 330);
    g.font = "400 28px 'Zen Kaku Gothic New', sans-serif"; g.fillText('21 LOUNGE  since 2005', w / 2, 470);
    g.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 300; i++) g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }), 1.0, 1.4);
  A.add(poster, -W / 2 + 0.04, 1.7, 2.5, Math.PI / 2);
  A.interact('poster', '古いポスター', poster, [-7.4, 1.5, 2.5], 2.8, 0.9);

  // シャッフル機
  const bench = new THREE.Group();
  bench.add(mesh(boxG(2.0, 0.08, 0.8), MAT.crate, 0, 0.9, 0));
  for (const x of [-0.9, 0.9]) for (const z of [-0.33, 0.33]) bench.add(mesh(boxG(0.06, 0.9, 0.06), MAT.steel, x, 0.45, z));
  const sh = mesh(boxG(0.55, 0.35, 0.4), MAT.chrome, 0.2, 1.12, 0);
  bench.add(sh);
  bench.add(mesh(boxG(0.3, 0.02, 0.05), MAT.nCyan, 0.2, 1.3, 0.12));
  A.add(bench, 4.5, 0, -3.0);
  A.box(3.45, 5.55, -3.45, -2.55);
  A.interact('shuffler', '古いシャッフル機', bench, [4.5, 1.1, -2.4], 2.3, 0.6);

  // 教本の机
  const desk = new THREE.Group();
  desk.add(mesh(boxG(1.2, 0.06, 0.7), MAT.crate, 0, 0.78, 0));
  for (const x of [-0.55, 0.55]) desk.add(mesh(boxG(0.06, 0.78, 0.6), MAT.steel, x, 0.39, 0));
  const book = mesh(boxG(0.3, 0.06, 0.22), std2(0x5b1c80), 0.1, 0.84, 0);
  book.rotation.y = 0.3;
  desk.add(book);
  A.add(desk, -6.4, 0, 4.4);
  A.box(-7.05, -5.75, 4.0, 4.8);
  A.interact('manual', '埃をかぶった本', desk, [-6.4, 1.0, 3.8], 2.2, 0.6);

  // 開いた木箱
  const oc = crate(0.9, 0.6, 0.7);
  A.add(oc, 6.6, 0, 0.6, -0.3);
  A.box(6.1, 7.1, 0.15, 1.05);
  A.interact('oldcrate', '開いたままの木箱', oc, [6.0, 0.7, 0.6], 2.2, 0.6);

  const ev = elevatorDoor('B1');
  A.add(ev, W / 2 - 0.08, 0, 4.0, -Math.PI / 2);
  A.interact('elevator', 'VIPエレベーター', ev, [7.3, 1.3, 4.0], 2.7, 2.4);

  A.add(new THREE.HemisphereLight(0x5a4878, 0x0a0608, 1.3));
  A.light(0xb56bff, 8, 7, 2.5, 2.2, -5);
  A.fog = [0x0a080c, 8, 24];
  A.bg = 0x0a080c;
  return A;
}

function std2(color) { return new THREE.MeshStandardMaterial({ color, roughness: 0.7 }); }

// =============== オーナー室 ===============
function owner() {
  const A = builder();
  const W = 12, D = 10, H = 3.6;
  A.room(W, D, H, new THREE.MeshStandardMaterial({ map: TX.carpet(4, 3), roughness: 0.95 }),
    (len) => new THREE.MeshStandardMaterial({ map: TX.wood(Math.round(len / 2), 1, '#2a1610'), roughness: 0.6 }), 0x0d0810);
  A.neonRim(W, D, H - 0.15, MAT.nGold);
  A.spawn = { x: 4, z: 3.4, yaw: 0.3 };

  // 窓（夜景）
  const city = mesh(new THREE.PlaneGeometry(8, 2.2), new THREE.MeshBasicMaterial({ map: TX.board('ownerCity', 1024, 280, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1a0b2e'); gr.addColorStop(1, '#3b1452');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) {
      const bw = 20 + Math.random() * 50, bh = 60 + Math.random() * 200, x = Math.random() * w;
      g.fillStyle = '#07050c'; g.fillRect(x, h - bh, bw, bh);
      for (let y = h - bh + 6; y < h; y += 10) for (let xx = x + 4; xx < x + bw - 4; xx += 8) if (Math.random() < 0.35) {
        g.fillStyle = ['#ffd98a', '#7fe8ff', '#c99bff', '#ff9ccf'][Math.floor(Math.random() * 4)]; g.fillRect(xx, y, 3, 4);
      }
    }
  }), toneMapped: false }), 0, 1.9, -D / 2 + 0.03);
  A.add(city);
  for (let x = -4; x <= 4; x += 2) A.add(mesh(boxG(0.08, 2.3, 0.08), MAT.gold, x, 1.9, -D / 2 + 0.06));
  A.add(mesh(boxG(8.2, 0.08, 0.1), MAT.gold, 0, 3.05, -D / 2 + 0.06));
  A.add(mesh(boxG(8.2, 0.08, 0.1), MAT.gold, 0, 0.78, -D / 2 + 0.06));

  // 机と端末
  const desk = new THREE.Group();
  desk.add(mesh(boxG(2.4, 0.08, 1.0), MAT.gloss, 0, 0.8, 0));
  desk.add(mesh(boxG(2.3, 0.72, 0.9), new THREE.MeshStandardMaterial({ map: TX.wood(2, 1, '#3a2014'), roughness: 0.5 }), 0, 0.38, 0));
  desk.add(mesh(boxG(2.42, 0.03, 1.02), MAT.gold, 0, 0.845, 0));
  for (let i = 0; i < 5; i++) desk.add(mesh(boxG(0.02, 0.6, 0.02), MAT.gold, -0.9 + i * 0.45, 0.38, 0.46));
  A.add(desk, 0, 0, -2.6);
  const term = new THREE.Group();
  term.add(mesh(boxG(0.55, 0.45, 0.45), MAT.gloss, 0, 1.08, 0));
  const scrTex = TX.board('ownerScreen', 256, 200, (g, w, h) => {
    g.fillStyle = '#1a0630'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#d6a6ff'; g.font = "700 22px monospace";
    g.fillText('OWNER TERMINAL', 18, 40); g.fillText('PASSWORD:', 18, 90); g.fillText('> _', 18, 130);
    for (let y = 0; y < h; y += 4) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y, w, 1); }
  });
  term.add(mesh(new THREE.PlaneGeometry(0.44, 0.34), new THREE.MeshBasicMaterial({ map: scrTex, toneMapped: false }), 0, 1.09, 0.228));
  term.add(mesh(boxG(0.5, 0.03, 0.2), MAT.black, 0, 0.86, 0.35));
  A.add(term, 0, 0, -2.75);
  A.add(glowSprite(0xb56bff, 1.2, 0, 1.1, -2.4, 0.35));
  A.box(-1.3, 1.3, -3.2, -2.0);
  A.interact('terminal', 'オーナーの端末', term, [0, 1.15, -1.8], 2.3, 0.4);
  const drawer = mesh(boxG(0.5, 0.18, 0.04), MAT.gold, 0.75, 0.6, -2.08);
  A.add(drawer);
  A.interact('drawer', '机の引き出し', drawer, [0.75, 0.7, -1.7], 2.0, 0.4);
  const chair = new THREE.Group();
  chair.add(mesh(boxG(0.7, 0.12, 0.7), MAT.velvet, 0, 0.5, 0));
  chair.add(mesh(boxG(0.7, 1.0, 0.12), MAT.velvet, 0, 1.0, -0.32));
  chair.add(mesh(cylG(0.05, 0.05, 0.45, 8), MAT.gold, 0, 0.22, 0));
  A.add(chair, 0, 0, -3.7);
  A.circle(0, -3.7, 0.45);

  // 肖像画
  const por = panel(TX.board('portrait', 420, 540, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h * 0.4, 20, w / 2, h * 0.4, 300);
    gr.addColorStop(0, '#4a2a5e'); gr.addColorStop(1, '#120818');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#0a0610';
    g.beginPath(); g.ellipse(w / 2, 170, 70, 85, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(60, h); g.quadraticCurveTo(80, 270, w / 2, 260); g.quadraticCurveTo(w - 80, 270, w - 60, h); g.fill();
    g.fillRect(w / 2 - 90, 90, 180, 18); g.fillRect(w / 2 - 55, 40, 110, 60);
    g.fillStyle = '#c77dff'; g.beginPath(); g.moveTo(270, 330); g.lineTo(340, 330); g.lineTo(305, 370); g.fill();
    g.strokeStyle = '#e8dcff'; g.lineWidth = 3; g.beginPath(); g.moveTo(305, 370); g.lineTo(305, 410); g.stroke();
    g.fillStyle = '#d9b45a'; g.fillRect(110, 470, 200, 40);
    g.fillStyle = '#1a1020'; g.font = "500 16px 'Zen Kaku Gothic New', sans-serif"; g.textAlign = 'center';
    g.fillText('THE OWNER', w / 2, 496);
  }), 1.4, 1.8);
  A.add(por, -W / 2 + 0.04, 2.0, 0, Math.PI / 2);
  A.interact('portrait', 'オーナーの肖像画', por, [-5.3, 1.6, 0], 3.0, 1.1);

  // 本棚
  const shelf = new THREE.Group();
  shelf.add(mesh(boxG(0.5, 2.6, 2.4), new THREE.MeshStandardMaterial({ map: TX.wood(1, 1, '#2a1610') }), 0, 1.3, 0));
  const bc = [0x5b1c80, 0x1e5a6b, 0x7a2040, 0x8a6a1f, 0x2a2a4a];
  for (const y of [0.35, 0.95, 1.55, 2.15]) for (let z = -1.05; z < 1.05; z += 0.09) {
    if (Math.random() < 0.85) shelf.add(mesh(boxG(0.3, 0.4 + Math.random() * 0.12, 0.07), std2(bc[Math.floor(Math.random() * bc.length)]), -0.12, y + 0.2, z));
  }
  A.add(shelf, W / 2 - 0.3, 0, -1.2);
  A.box(5.4, 6, -2.5, 0.1);
  A.interact('books', '本棚', shelf, [5.0, 1.4, -1.2], 2.4, 1.6);

  // 地球儀型のバー
  const globe = new THREE.Group();
  globe.add(mesh(new THREE.SphereGeometry(0.4, 24, 16), new THREE.MeshStandardMaterial({ color: 0x3a6a8a, roughness: 0.5, metalness: 0.2 }), 0, 1.0, 0));
  const gr = mesh(new THREE.TorusGeometry(0.46, 0.02, 6, 32), MAT.gold, 0, 1.0, 0);
  globe.add(gr);
  globe.add(mesh(cylG(0.04, 0.12, 0.6, 12), MAT.gold, 0, 0.3, 0));
  A.add(globe, -4.2, 0, 3.4);
  A.circle(-4.2, 3.4, 0.5);
  A.interact('globe', '地球儀型のバー', globe, [-4.2, 1.0, 3.4], 2.2, 0.8);
  A.update((dt, t) => { globe.children[0].rotation.y = t * 0.2; });

  A.add(sofa(2.0), -3.8, 0, -3.6, Math.PI / 2 + 0.3);
  A.box(-4.5, -3.0, -4.8, -2.4);

  const ev = elevatorDoor('21F');
  A.add(ev, 4, 0, D / 2 - 0.08, Math.PI);
  A.interact('elevator', 'VIPエレベーター', ev, [4, 1.3, 4.3], 2.7, 2.4);

  A.add(new THREE.HemisphereLight(0x7a5aa0, 0x100810, 1.0));
  A.light(0xffcf8a, 16, 9, 0, 3.0, -1);
  A.light(0xb56bff, 12, 9, -4, 2.6, 2);
  A.light(0x7fe8ff, 8, 8, 0, 2, -4.4);
  A.fog = [0x0d0810, 10, 26];
  A.bg = 0x0d0810;
  return A;
}

// =============== 屋上テラス ===============
function roof() {
  const A = builder();
  const W = 18, D = 14;
  const floor = mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: TX.wood(5, 4, '#3a2a24'), roughness: 0.8 }));
  floor.rotation.x = -Math.PI / 2;
  A.add(floor);
  A.add(mesh(boxG(W + 0.6, 0.6, D + 0.6), MAT.gloss, 0, -0.31, 0));
  A.bounds = { minX: -W / 2, maxX: W / 2, minZ: -D / 2, maxZ: D / 2 };
  A.spawn = { x: 6.5, z: 4.3, yaw: 0.2 };

  // 手すり
  const rails = [[0, -D / 2, W, 0], [0, D / 2, W, 0], [-W / 2, 0, D, Math.PI / 2], [W / 2, 0, D, Math.PI / 2]];
  for (const [x, z, len, ry] of rails) {
    const r = mesh(boxG(len, 0.04, 0.06), MAT.nCyan, x, 1.05, z);
    r.rotation.y = ry;
    A.add(r);
    const r2 = mesh(boxG(len, 0.03, 0.04), MAT.gold, x, 0.5, z);
    r2.rotation.y = ry;
    A.add(r2);
    for (let i = -len / 2; i <= len / 2; i += 1.5) {
      const p = mesh(boxG(0.05, 1.05, 0.05), MAT.gold, x + (ry ? 0 : i), 0.52, z + (ry ? i : 0));
      A.add(p);
    }
  }

  // 空と星
  const skyTex = TX.board('sky', 16, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#05030b'); gr.addColorStop(0.55, '#1a0b33'); gr.addColorStop(0.8, '#4a1a5e'); gr.addColorStop(1, '#7a2a6a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  const sky = mesh(new THREE.SphereGeometry(180, 32, 16), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, toneMapped: false, fog: false }));
  sky.material.userData.noGlow = true;
  sky.position.y = -20;
  A.add(sky);
  const sp = [];
  for (let i = 0; i < 700; i++) {
    const a = Math.random() * Math.PI * 2, e = 0.12 + Math.random() * 1.3, r = 160;
    sp.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r - 20, Math.sin(a) * Math.cos(e) * r);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  const stars = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xfff6e8, size: 0.7, sizeAttenuation: true, fog: false, toneMapped: false }));
  stars.material.userData.noGlow = true;   // 星はにじませると雪玉のようになる
  A.add(stars);
  const moon = glowSprite(0xf6eaff, 30, -50, 60, -110, 0.9);
  moon.material.fog = false;
  A.add(moon);
  const moonDisk = mesh(new THREE.CircleGeometry(5, 32), new THREE.MeshBasicMaterial({ color: 0xfff6e8, toneMapped: false, fog: false }), -50, 60, -110);
  moonDisk.lookAt(0, 0, 0);
  A.add(moonDisk);

  // 街並み
  for (let i = 0; i < 70; i++) {
    const a = Math.random() * Math.PI * 2, r = 32 + Math.random() * 70;
    const w = 6 + Math.random() * 12, h = 20 + Math.random() * 70 + (r > 70 ? 30 : 0), d = 6 + Math.random() * 12;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const t = TX.windows(i % 6).clone();
    t.needsUpdate = true;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(Math.max(1, Math.round(w / 8)), Math.max(1, Math.round(h / 16)));
    const b = mesh(boxG(w, h, d), new THREE.MeshBasicMaterial({ map: t, color: 0xb0a0d0, toneMapped: false }), x, -78 + h / 2, z);
    b.material.userData.noGlow = true;   // 窓の明かりまでにじませると、ぎらつきすぎる
    b.rotation.y = Math.random();
    A.add(b);
  }
  for (const [txt, col, x, y, z, s] of [['21', '#c77dff', -30, 14, -60, 9], ['HOTEL', '#5ef2ff', 40, 4, -50, 3], ['BAR', '#ff7bc0', 55, -4, 20, 3], ['DREAM', '#ffd98a', -55, 0, 30, 4]]) {
    const sg2 = sign(txt, col, s);
    sg2.position.set(x, y, z);
    sg2.lookAt(0, y, 0);
    sg2.traverse((o) => { if (o.material) o.material.fog = false; });
    A.add(sg2);
  }

  // ノア（休憩中。グラスを持っている）
  const noa = makeNoa({ glass: true });
  A.add(noa, 0.5, 0, -6.1, Math.PI);
  A.circle(0.5, -6.1, 0.4);
  A.interact('roofnoa', 'ノア（休憩中）', noa, [0.5, 1.3, -5.6], 2.6, 0, [0.5, 2.1, -6.1]);
  A.update((dt, t, cam) => {
    const d = Math.hypot(cam.position.x - 0.5, cam.position.z + 6.1);
    const want = d < 4.5 ? Math.atan2(cam.position.x - 0.5, cam.position.z + 6.1) : Math.PI;
    let diff = want - noa.rotation.y;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    noa.rotation.y += diff * Math.min(1, dt * 2);
    noa.userData.body.scale.y = 1 + Math.sin(t * 1.4) * 0.006;
    noaLook(noa, cam.position, dt);
  });

  // 望遠鏡
  const tel = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const leg = mesh(cylG(0.02, 0.02, 1.25, 6), MAT.gold, 0, 0.6, 0);
    leg.rotation.set(0.25 * Math.cos((i / 3) * Math.PI * 2), 0, 0.25 * Math.sin((i / 3) * Math.PI * 2));
    tel.add(leg);
  }
  const tube = mesh(cylG(0.07, 0.1, 0.9, 16), MAT.chrome, 0, 1.3, 0);
  tube.rotation.x = -1.1;
  tel.add(tube);
  A.add(tel, 6.5, 0, -5.8);
  A.circle(6.5, -5.8, 0.4);
  A.interact('telescope', '望遠鏡', tel, [6.5, 1.2, -5.3], 2.3, 0.6);

  // ベンチ
  const bench = new THREE.Group();
  bench.add(mesh(boxG(1.8, 0.08, 0.5), new THREE.MeshStandardMaterial({ map: TX.wood(1, 1, '#4a3020') }), 0, 0.46, 0));
  bench.add(mesh(boxG(1.8, 0.45, 0.06), new THREE.MeshStandardMaterial({ map: TX.wood(1, 1, '#4a3020') }), 0, 0.75, -0.24));
  for (const x of [-0.8, 0.8]) bench.add(mesh(boxG(0.06, 0.46, 0.5), MAT.gold, x, 0.23, 0));
  A.add(bench, -6, 0, -5.8);
  A.box(-7, -5, -6.15, -5.45);
  A.interact('bench', 'ベンチ', bench, [-6, 0.8, -5.2], 2.2, 0.6);

  // 噴水
  const ft = new THREE.Group();
  ft.add(mesh(cylG(1.1, 1.2, 0.5, 32), MAT.gloss, 0, 0.25, 0));
  ft.add(mesh(new THREE.TorusGeometry(1.1, 0.05, 6, 40), MAT.gold, 0, 0.5, 0));
  ft.children[1].rotation.x = Math.PI / 2;
  const water = mesh(new THREE.CircleGeometry(1.02, 32), new THREE.MeshBasicMaterial({ color: 0x8a3cf0, transparent: true, opacity: 0.75, toneMapped: false }), 0, 0.46, 0);
  water.rotation.x = -Math.PI / 2;
  ft.add(water);
  ft.add(mesh(cylG(0.08, 0.12, 0.9, 12), MAT.gold, 0, 0.7, 0));
  ft.add(glowSprite(0xb56bff, 2.4, 0, 0.8, 0, 0.45));
  A.add(ft, -5, 0, 3.5);
  A.circle(-5, 3.5, 1.25);
  A.interact('fountain', 'ネオンの噴水', ft, [-5, 0.8, 3.5], 2.6, 1.0);
  A.update((dt, t) => { water.material.opacity = 0.6 + Math.sin(t * 2) * 0.15; });

  // ガーランドライト
  const poles = [[-8.6, -6.6], [8.6, -6.6], [8.6, 6.6], [-8.6, 6.6]];
  for (const [x, z] of poles) A.add(mesh(cylG(0.04, 0.04, 2.8, 8), MAT.gold, x, 1.4, z));
  for (let k = 0; k < 4; k++) {
    const [x1, z1] = poles[k], [x2, z2] = poles[(k + 1) % 4];
    for (let i = 1; i < 12; i++) {
      const f = i / 12, sag = Math.sin(f * Math.PI) * 0.6;
      const col = [0xffd98a, 0xff7bc0, 0x5ef2ff, 0xc77dff][i % 4];
      A.add(mesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: col, toneMapped: false }), x1 + (x2 - x1) * f, 2.7 - sag, z1 + (z2 - z1) * f));
      if (i % 3 === 0) A.add(glowSprite(col, 0.5, x1 + (x2 - x1) * f, 2.7 - sag, z1 + (z2 - z1) * f, 0.6));
    }
  }
  for (const [x, z] of [[-7.5, 0], [7.5, -1]]) { A.add(plant(1.1), x, 0, z); A.circle(x, z, 0.35); }

  // エレベーター棟
  const booth = new THREE.Group();
  booth.add(mesh(boxG(2.4, 3.4, 1.8), MAT.gloss, 0, 1.7, 0.4));
  const ev = elevatorDoor('RF');
  ev.position.z = -0.52;
  booth.add(ev);
  A.add(booth, 6.5, 0, 6.4, Math.PI);
  A.box(5.25, 7.75, 5.4, 7);
  A.interact('elevator', 'VIPエレベーター', ev, [6.5, 1.3, 5.2], 2.7, 2.4);

  A.add(new THREE.HemisphereLight(0x6a5ab0, 0x0a0614, 1.2));
  const moonL = new THREE.DirectionalLight(0xbfc8ff, 1.0);
  moonL.position.set(-50, 60, -110);
  A.add(moonL);
  A.light(0xffcf8a, 14, 10, 0, 2.6, 0);
  A.light(0xb56bff, 12, 8, -5, 1.5, 3.5);
  A.light(0xff7bc0, 10, 10, 2, 2.4, -5);
  A.fog = [0x1a0b2e, 40, 170];
  A.bg = 0x05030b;
  return A;
}

export const AREA_BUILDERS = { main, basement, owner, roof };
