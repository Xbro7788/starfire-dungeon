/* 星烬骑士 - 无头自检：不需要浏览器，直接在 Node 里跑玩法逻辑
   用法：node tools/selftest.js            （全部检查）
        node tools/selftest.js --baseline  （额外复现旧版摇杆速度塌陷） */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.join(__dirname, '..', 'js');

function fakeCanvas() {
  const ctx = {
    createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
    putImageData() {}, drawImage() {}, fillRect() {}, clearRect() {}, save() {}, restore() {},
    translate() {}, scale() {}, rotate() {}, setTransform() {}, createRadialGradient: () => ({ addColorStop() {} }),
    createLinearGradient: () => ({ addColorStop() {} }), getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) })
  };
  return { width: 16, height: 16, style: {}, classList: { add() {}, remove() {}, toggle() {} }, getContext: () => ctx };
}
const sandbox = { console, Math, Date, JSON, Set, Map, Object, Array, String, Number, Boolean, Error, Promise, RegExp,
  Uint8Array, Uint8ClampedArray, Int16Array, Float32Array, isNaN, parseInt, parseFloat };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
sandbox.document = { createElement: () => fakeCanvas(), addEventListener() {}, querySelector: () => null };
sandbox.navigator = { vibrate: null, userActivation: null };
sandbox.localStorage = { getItem: () => null, setItem() {} };
sandbox.requestAnimationFrame = () => {};
// 固定随机种子，保证每次自检跑的是同一批关卡
let seed = 20240607;
sandbox.Math = Object.create(Math);
sandbox.Math.random = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
sandbox.addEventListener = () => {};
vm.createContext(sandbox);
for (const f of ['util.js', 'art.js', 'art2.js', 'data.js', 'dungeon.js', 'entities.js', 'ai2.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, f), 'utf8'), sandbox, { filename: f });
}
const K = sandbox.K, G = K.G;
K.settings = { mus: 0, sfx: 0, light: true, shake: true, vib: false };
K.view = { x: 0, y: 0, w: 420, h: 200, scale: 2 };
K.audio = new Proxy({}, { get: () => () => {} });
K.ui = { perkChoice: (picks, cb) => cb(picks[0]), show() {}, toast() {}, bossBar() {}, titleCard() {}, setSkillIcon() {}, showOver() {} };
K.input = { mx: 0, my: 0, jx: 0, jy: 0, kx: 0, ky: 0, fire: false, touch: false, touchFire: false, keyFire: false, mouseMoved: false,
  touchAim: false, tAimX: 0, tAimY: 0, mouseX: 0, mouseY: 0, skill: false, swap: false, interact: false, pause: false,
  poll() { let x = this.jx + this.kx, y = this.jy + this.ky; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.mx = x; this.my = y; this.fire = this.mouseFire || this.keyFire || this.touchFire; },
  clearEdges() { this.skill = this.swap = this.interact = this.pause = false; } };

let fails = 0;
function ok(cond, msg, extra) {
  if (cond) console.log('  ✔ ' + msg + (extra ? '  ' + extra : ''));
  else { fails++; console.log('  ✘ ' + msg + (extra ? '  ' + extra : '')); }
}
const DT = 1 / 60;
function step(n, mx, my) {
  for (let i = 0; i < n; i++) { K.input.jx = mx; K.input.jy = my; K.update(DT); }
}
function solidAtPx(L, x, y, r) {
  const x0 = Math.floor((x - r) / 16), x1 = Math.floor((x + r - 0.01) / 16), y0 = Math.floor((y - r) / 16), y1 = Math.floor((y + r - 0.01) / 16);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (K.solidAt(L, tx, ty)) return true;
  return false;
}

console.log('== 1. 摇杆向量 ==');
if (process.argv.includes('--baseline')) {
  const MAXR = 44;
  const old = (dx, dy) => { const d = Math.hypot(dx, dy); if (d > MAXR) { dx = dx / d * MAXR; dy = dy / d * MAXR; } if (d < MAXR * 0.12) return 0; const k = Math.min(1, (d - MAXR * 0.12) / (MAXR * 0.7)); return Math.hypot(dx / d * k, dy / d * k); };
  console.log('  旧实现：手指偏移 30/44/88/132px 时的速度比例 =', [30, 44, 88, 132].map((d) => old(d, 0).toFixed(2)).join(' / '));
}
if (K.joyVec) {
  const mags = [4, 8, 20, 30, 44, 88, 132, 200].map((d) => K.joyVec(d, 0, 44, {}).x.toFixed(2));
  ok(mags[0] === '0.00' && mags.slice(3).every((m) => +m >= 0.99) && +mags[1] >= 0.45 && +mags[2] >= 0.45,
    '滑出半径后速度不再塌陷（死区内为 0，死区外≥45%，62% 以上满速）', mags.join(' / '));
  const st = {};
  K.joyVec(40, 0, 44, st); K.joyVec(20, 0, 44, st);
  ok(st.locked === true && K.joyVec(20, 0, 44, st).x === 1, '满速锁定：回落到 42% 以下才解除，不会忽快忽慢');
  const diag = K.joyVec(60, 60, 44, {});
  ok(Math.abs(Math.hypot(diag.x, diag.y) - 1) < 1e-6, '斜向输入保持单位长度', Math.hypot(diag.x, diag.y).toFixed(3));
} else { ok(false, '缺少 K.joyVec（摇杆纯函数）'); }

console.log('== 2. 基础移动 ==');
K.newRun('knight');
let p = G.player, L = G.level;
ok(G.state === 'play' && !!L, '开局生成关卡', '房间 ' + L.rooms.length + ' 个');
const startRoom = L.rooms.find((r) => r.type === 'start');
const cx = (startRoom.x0 + (startRoom.w >> 1)) * 16 + 8, cy = (startRoom.y0 + (startRoom.h >> 1)) * 16 + 8;
p.x = cx; p.y = cy;
step(30, 0, 0);
let x0 = p.x; step(30, 1, 0);
let v = (p.x - x0) / (30 * DT);
ok(Math.abs(v - p.speed) < 1, '空地直线速度 = 角色速度', v.toFixed(1) + ' / ' + p.speed);
p.x = cx; p.y = cy; step(5, 0, 0);
x0 = p.x; let y0 = p.y; step(30, 1, 1);
v = Math.hypot(p.x - x0, p.y - y0) / (30 * DT);
ok(Math.abs(v - p.speed) < 1, '斜向速度不被放大或缩小', v.toFixed(1));

console.log('== 3. 随机游走（防卡死 / 防穿墙 / 速度异常） ==');
let stuckFrames = 0, inWall = 0, nan = 0, minRatio = 9, frames = 0, dirT = 0, mx = 0, my = 0;
const samples = [], wallSamples = [];
let wallRun = 0, maxWallRun = 0;
for (let run = 0; run < 6; run++) {
  K.newRun('knight');
  p = G.player; L = G.level;
  for (let i = 0; i < 9000; i++) {
    if (--dirT <= 0) { const a = Math.random() * 6.283; mx = Math.cos(a); my = Math.sin(a); dirT = 10 + ((Math.random() * 90) | 0); if (Math.random() < 0.1) { mx = 0; my = 0; } }
    K.input.jx = mx; K.input.jy = my; K.input.touchFire = Math.random() < 0.5;
    L = G.level;
    const bx = p.x, by = p.y, preStop = G.hitStop, preState = G.state;
    const snap = { w: L.w, h: L.h, tiles: L.tiles.slice(), blocked: L.blocked.slice(), propAt: new Map(L.propAt) };
    const log = [];
    const orig = K.moveEnt;
    K.moveEnt = function (L2, e, dx, dy, gh) { const r = orig(L2, e, dx, dy, gh); if (e === p) log.push({ dx: +dx.toFixed(3), dy: +dy.toFixed(3), x: +e.x.toFixed(2), y: +e.y.toFixed(2), hit: r }); return r; };
    K.update(DT);
    K.moveEnt = orig;
    frames++;
    if (!isFinite(p.x) || !isFinite(p.y)) nan++;
    if (solidAtPx(L, p.x, p.y, p.r - 0.5)) {
      inWall++; wallRun++; if (wallRun > maxWallRun) maxWallRun = wallRun;
      if (wallSamples.length < 6) {
        const x0 = Math.floor((p.x - p.r) / 16), x1 = Math.floor((p.x + p.r - 0.01) / 16), y0 = Math.floor((p.y - p.r) / 16), y1 = Math.floor((p.y + p.r - 0.01) / 16);
        const cells = [];
        for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (K.solidAt(L, tx, ty)) { const pr = L.propAt.get(ty * L.w + tx); cells.push({ tx, ty, tile: L.tiles[ty * L.w + tx], prop: pr ? pr.type : null, room: L.roomId[ty * L.w + tx] }); }
        wallSamples.push({ x: +p.x.toFixed(2), y: +p.y.toFixed(2), cells, state: G.state, hitStop: +G.hitStop.toFixed(3), roomActive: G.room ? G.room.active : null });
      }
    } else wallRun = 0;
    if ((mx || my) && !p.dead && Math.hypot(p.kx, p.ky) < 5) {
      // 期望速度：只算没被挡住的轴；被挡住时应当沿另一轴滑行而不是停下
      const fx = !solidAtPx(snap, bx + mx * p.speed * DT, by, p.r), fy = !solidAtPx(snap, bx, by + my * p.speed * DT, p.r);
      const expect = Math.hypot(fx ? mx : 0, fy ? my : 0) * p.speed;
      const moved = Math.hypot(p.x - bx, p.y - by) / DT;
      if (expect > 20 && moved < expect * 0.5) {
        stuckFrames++;
        if (samples.length < 3) {
          const tx = Math.floor(bx / 16), ty = Math.floor(by / 16);
          let map = '';
          for (let j = -2; j <= 2; j++) { for (let i = -2; i <= 2; i++) { const t = K.solidAt(snap, tx + i, ty + j); map += (i === 0 && j === 0) ? '@' : t ? '#' : '.'; } map += '|'; }
          // 隔离复现：只用 moveEnt 从同一位置再走一次，确认是碰撞问题还是别的东西
          const cl = { x: bx, y: by, r: p.r };
          const hitR = K.moveEnt(snap, cl, mx * p.speed * DT, my * p.speed * DT);
          samples.push({ bx: +bx.toFixed(2), by: +by.toFixed(2), mx: +mx.toFixed(2), my: +my.toFixed(2), expect: +expect.toFixed(0), moved: +moved.toFixed(0), replay: +(Math.hypot(cl.x - bx, cl.y - by) / DT).toFixed(0), hitR, kx: +p.kx.toFixed(1), ky: +p.ky.toFixed(1), dead: p.dead, inv: +p.invuln.toFixed(2), st: G.state, preState, preStop: +preStop.toFixed(3), hitStop: +G.hitStop.toFixed(2), dash: +p.dashT.toFixed(2), inRoom: G.room ? G.room.type + (G.room.active ? '*' : '') : null, log, map });
        }
      }
    }
    if (G.state !== 'play') break;
  }
}
ok(nan === 0, '坐标无 NaN', '帧数 ' + frames);
ok(maxWallRun <= 2 && inWall <= frames * 0.001, '不会卡在墙体/实心物里（最长连续 ' + maxWallRun + ' 帧）', '违规帧 ' + inWall + (wallSamples.length ? '  样本 ' + JSON.stringify(wallSamples) : ''));
ok(stuckFrames / frames < 0.01, '贴墙/贴物时仍能滑行（不该莫名停住）', (stuckFrames / frames * 100).toFixed(2) + '%' + (samples.length ? '  样本 ' + JSON.stringify(samples) : ''));

console.log('== 3b. 碰撞（合成房间，完全确定） ==');
const mkRoom = () => {
  const W = 24, H = 16, tiles = new Uint8Array(W * H), blocked = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) tiles[y * W + x] = (x < 2 || y < 2 || x >= W - 2 || y >= H - 2) ? 2 : 1;
  return { w: W, h: H, tiles, blocked, propAt: new Map() };
};
const ent = (x, y) => ({ x, y, r: 5 });
const run = (L2, e, dx, dy, n) => { for (let i = 0; i < n; i++) K.moveEnt(L2, e, dx * DT, dy * DT); };
{
  const L2 = mkRoom();
  const e = ent(80, 80);
  run(L2, e, 110 * 0.7071, -110 * 0.7071, 30);
  ok(Math.abs(Math.hypot(e.x - 80, e.y - 80) - 110 * 0.5) < 1.5, '空地斜走：位移 = 速度 × 时间', Math.hypot(e.x - 80, e.y - 80).toFixed(1) + ' / 55.0');
}
{
  const L2 = mkRoom();
  const e = ent(80, 40);
  run(L2, e, 110 * 0.7071, -110 * 0.7071, 40);
  const vx = (e.x - 80) / (40 * DT);
  ok(Math.abs(vx - 110 * 0.7071) < 2 && e.y > 32 - 5.05, '贴上墙斜走：沿墙分量不掉速', 'x 速度 ' + vx.toFixed(1) + '（应为 77.8），y=' + e.y.toFixed(2));
}
{
  const L2 = mkRoom();
  const e = ent(80, 37.5);          // 上边离墙只有 0.5px，纯向上走应被墙角辅助推进房间
  run(L2, e, 0, -110, 20);
  ok(e.y >= 32 + 5 - 0.05, '纯单轴顶墙：贴住墙面不抖不穿', 'y=' + e.y.toFixed(3));
}
{
  const L2 = mkRoom();
  const e = ent(60, 60);
  // 在正前方放一个箱子（实心），纯向右走应被转角辅助推开而不是卡死
  L2.blocked[60 / 16 * L2.w + 68 / 16 | 0] = 1;
  const before = e.x;
  run(L2, e, 110, 0, 30);
  ok(e.x > before + 3 || e.y !== 60, '正对箱子：能绕过而不是原地卡死', 'x ' + before + ' → ' + e.x.toFixed(1) + '，y=' + e.y.toFixed(1));
}
{
  const L2 = mkRoom();
  const e = ent(80, 40);              // 人为塞进墙里
  e.y = 20;
  run(L2, e, 0, 0, 1);
  ok(!solidAtPx(L2, e.x, e.y, e.r), '被塞进墙里：一次调用就脱困', 'y=' + e.y.toFixed(2));
}

console.log('== 4. 内容完整性 ==');
ok(K.WEAPON_IDS.length >= 22, '武器数量', K.WEAPON_IDS.length + ' 把');
ok(Object.keys(K.ENEMIES).length >= 35, '敌人数量', Object.keys(K.ENEMIES).length + ' 种');
ok(Object.keys(K.BOSSES).length >= 4, 'Boss 数量', Object.keys(K.BOSSES).length + ' 个');
ok(K.BIOMES.length >= 4, '生态区数量', K.BIOMES.length + ' 个');
ok(K.PERKS.length >= 26, '强化数量', K.PERKS.length + ' 个');
const missingAI = [];
for (const id in K.ENEMIES) if (typeof K.AI[K.ENEMIES[id].ai] !== 'function') missingAI.push(id + ':' + K.ENEMIES[id].ai);
for (const id in K.BOSSES) if (typeof K.AI[K.BOSSES[id].ai] !== 'function') missingAI.push(id + ':' + K.BOSSES[id].ai);
ok(missingAI.length === 0, '每个敌人 / Boss 的 ai 都有实现', missingAI.join(',') || '共 ' + (Object.keys(K.ENEMIES).length + Object.keys(K.BOSSES).length) + ' 个');
const missingArt = [];
for (const id in K.ENEMIES) for (const f of K.ENEMIES[id].frames) if (!K.ART[f]) missingArt.push(f);
for (const id in K.BOSSES) for (const f of K.BOSSES[id].frames) if (!K.ART[f]) missingArt.push(f);
for (const id in K.WEAPONS) if (!K.ART[K.WEAPONS[id].spr]) missingArt.push(K.WEAPONS[id].spr);
for (const id in K.PROP) {
  const d = K.PROP[id];
  if (d.anim) { if (!K.ART[d.spr + '0'] || !K.ART[d.spr + '1']) missingArt.push(d.spr + '0/1'); }
  else if (!K.ART[d.spr]) missingArt.push(d.spr);
}
for (const id in K.HERO) { const h = K.HERO[id]; if (!K.ART[h.head] || !K.ART[h.body]) missingArt.push(id + ':hero'); }
ok(missingArt.length === 0, '所有敌人/Boss/武器/物件都有精灵', missingArt.join(','));

console.log('== 5. 新敌人 AI 冒烟测试 ==');
{
  let err = null, acted = 0;
  const ids = Object.keys(K.ENEMIES);
  try {
    K.newRun('knight');
    G.god = true;
    const pl = G.player, r0 = G.level.rooms.find((x) => x.type === 'start');
    const ccx = (r0.x0 + (r0.w >> 1)) * 16 + 8, ccy = (r0.y0 + (r0.h >> 1)) * 16 + 8;
    pl.x = ccx; pl.y = ccy;
    for (const id of ids) {
      const e = K.spawnEnemy(id, ccx + 56, ccy, r0, 0);
      const ex = e.x, ey = e.y;
      for (let i = 0; i < 200; i++) { K.input.jx = 0; K.input.jy = 0; K.update(DT); if (e.dead) break; }
      if (Math.hypot(e.x - ex, e.y - ey) > 1 || G.bullets.length || G.zones.length || G.slashes.length) acted++;
      e.dead = true;
      G.bullets.length = 0; G.zones.length = 0; G.slashes.length = 0; G.beams.length = 0;
      for (let i = G.enemies.length - 1; i >= 0; i--) if (G.enemies[i].dead) G.enemies.splice(i, 1);
    }
  } catch (e2) { err = e2; }
  ok(!err, '新 AI 运行不抛异常', err ? String(err && err.stack || err).split(String.fromCharCode(10)).slice(0, 3).join(' | ') : acted + ' / ' + ids.length + ' 种产生了行动');
}

console.log('== 6. 整局模拟（bot 驱动，检验新内容不报错） ==');
if (K.botDrive) {
  let err = null, maxDepth = 1, kills = 0;
  try {
    K.newRun('knight');
    for (let i = 0; i < 40000 && G.state !== 'dead' && G.state !== 'win'; i++) {
      if (G.state === 'perk') { G.pendingPerks = 0; G.state = 'play'; }
      K.botDrive(DT); K.update(DT);
      maxDepth = Math.max(maxDepth, G.depth);
    }
    kills = G.stats.kills;
  } catch (e) { err = e; }
  ok(!err, '模拟未抛异常', err ? String(err && err.stack || err).split(String.fromCharCode(10)).slice(0, 3).join(' | ') : '深度 ' + maxDepth + ' 击杀 ' + kills + ' 状态 ' + G.state);
} else console.log('  （当前版本未导出 K.botDrive，跳过）');

console.log('== 7. 预旋转精灵几何（武器 / 弹体 / 传送门） ==');
{
  const names = [];
  for (const id in K.WEAPONS) names.push(K.WEAPONS[id].spr);
  names.push('portal');
  const bad = [];
  for (const n of names) {
    const base = K.S(n);
    if (!base) { bad.push(n + ':无精灵'); continue; }
    const axp = base.pad + base.ax * K.RS, ayp = base.pad + base.ay * K.RS;
    const far = Math.max(Math.hypot(axp, ayp), Math.hypot(base.aw - axp, ayp),
      Math.hypot(axp, base.ah - ayp), Math.hypot(base.aw - axp, base.ah - ayp));
    for (const ang of [0, 0.7, 2.4]) {
      const s = K.rot(n, ang, false), sf = K.rot(n, ang, true);
      if (s.size !== sf.size || s.size % 2 !== 0 || s.size < 2 * Math.ceil(far)) { bad.push(n + '@' + ang + ':尺寸' + s.size); break; }
      if (s.anchorOffset.x !== 0 || s.anchorOffset.y !== 0) { bad.push(n + '@' + ang + ':锚点未居中'); break; }
      if (!s.centerOffset || !isFinite(s.centerOffset.x) || !isFinite(s.centerOffset.y)) { bad.push(n + '@' + ang + ':中心偏移'); break; }
    }
  }
  ok(bad.length === 0, '旋转精灵以锚点为中心、方形、不裁切', bad.join(',') || names.length + ' 个精灵 × 3 个角度');
}

console.log(fails ? '结果：' + fails + ' 项未通过' : '结果：全部通过');
process.exit(fails ? 1 : 0);
