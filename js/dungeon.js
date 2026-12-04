/* 星烬骑士 - 地牢生成与碰撞 */
(function () {
  'use strict';
  const K = window.K;
  const VOID = 0, FLOOR = 1, WALL = 2, DOOR = 3;
  K.T = { VOID, FLOOR, WALL, DOOR };
  const CW = 21, CH = 17, GW = 5, GH = 3;

  K.PROP = {
    crate: { spr: 'crate', solid: true, hp: 8, drop: 0.45 },
    barrel: { spr: 'barrel', solid: true, hp: 8, drop: 0.45 },
    tnt: { spr: 'tnt', solid: true, hp: 6, explode: 40 },
    pot: { spr: 'pot', solid: true, hp: 4, drop: 0.35 },
    pillar: { spr: 'pillar', solid: true, hp: 0 },
    brazier: { spr: 'brazier', solid: true, hp: 0, light: 64, anim: true },
    crystal: { spr: 'crystal', solid: true, hp: 0, light: 46, lcol: '#7fe9ff' },
    bones: { spr: 'bones', solid: false },
    shroom: { spr: 'shroom', solid: false },
    shelf: { spr: 'shelf', solid: true, hp: 0 },
    table: { spr: 'table', solid: true, hp: 12, drop: 0.3 },
    chest: { spr: 'chest0', solid: true, hp: 0, chest: true },
    pedestal: { spr: 'pedestal', solid: true, hp: 0 },
    shrine: { spr: 'shrine', solid: true, hp: 0 }
  };

  K.addProp = function (L, type, tx, ty, extra) {
    const def = K.PROP[type];
    const p = Object.assign({ type, tx, ty, x: tx * 16 + 8, y: ty * 16 + 8, hp: def.hp || 0, solid: !!def.solid, dead: false, t: Math.random() * 6, flash: 0 }, extra || {});
    L.props.push(p);
    const i = ty * L.w + tx;
    if (p.solid) L.blocked[i] = 1;
    L.propAt.set(i, p);
    if (def.light) L.lights.push({ x: p.x, y: p.y - 6, r: def.light, col: def.lcol || L.biome.torch, ph: Math.random() * 6, prop: p });
    return p;
  };

  K.genLevel = function (depth) {
    const biome = K.BIOMES[Math.min(K.BIOMES.length - 1, Math.floor((depth - 1) / 3))];
    const stage = (depth - 1) % 3;
    const W = GW * CW + 1, H = GH * CH + 1;
    const L = {
      depth, stage, biome, w: W, h: H,
      tiles: new Uint8Array(W * H), roomId: new Int16Array(W * H).fill(-1),
      reveal: new Uint8Array(W * H), blocked: new Uint8Array(W * H),
      rooms: [], props: [], decals: [], lights: [], propAt: new Map(),
      shop: [], portal: null, startX: 0, startY: 0
    };
    const key = (x, y) => x + ',' + y;
    const cells = new Map();
    const add = (gx, gy, parent) => {
      const r = { id: L.rooms.length, gx, gy, nb: [], doors: [], type: 'normal', visited: false, cleared: false, active: false, waves: [], wave: 0, dist: 0, w: 11, h: 7, x0: 0, y0: 0 };
      L.rooms.push(r); cells.set(key(gx, gy), r);
      if (parent) { parent.nb.push(r); r.nb.push(parent); }
      return r;
    };
    const s = add(K.rndi(1, GW - 2), K.rndi(0, GH - 1), null);
    const want = Math.min(GW * GH, 5 + Math.floor(depth / 2));
    let guard = 0;
    while (cells.size < want && guard++ < 3000) {
      const r = K.pick(L.rooms);
      const d = K.pick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
      const nx = r.gx + d[0], ny = r.gy + d[1];
      if (nx < 0 || ny < 0 || nx >= GW || ny >= GH || cells.has(key(nx, ny))) continue;
      add(nx, ny, r);
    }
    // 额外连通（形成环路）
    for (const a of L.rooms) {
      for (const b of L.rooms) {
        if (b.id <= a.id) continue;
        const adj = Math.abs(a.gx - b.gx) + Math.abs(a.gy - b.gy) === 1;
        if (!adj || a.nb.includes(b)) continue;
        if (a.nb.length >= 3 || b.nb.length >= 3) continue;
        if (K.chance(0.3)) { a.nb.push(b); b.nb.push(a); }
      }
    }
    // 类型分配
    s.type = 'start';
    const q = [s], seen = new Set([s.id]);
    while (q.length) {
      const r = q.shift();
      for (const n of r.nb) if (!seen.has(n.id)) { seen.add(n.id); n.dist = r.dist + 1; q.push(n); }
    }
    let boss = L.rooms[0];
    for (const r of L.rooms) if (r.dist > boss.dist) boss = r;
    boss.type = stage === 2 ? 'boss' : 'exit';
    const rest = L.rooms.filter((r) => r.type === 'normal');
    const leaves = K.shuffle(rest.filter((r) => r.nb.length === 1));
    const t = leaves.shift() || K.pick(rest);
    if (t) t.type = 'treasure';
    const shop = leaves.shift() || K.pick(rest.filter((r) => r.type === 'normal'));
    if (shop) shop.type = 'shop';
    const shrine = leaves.shift() || null;
    if (shrine) shrine.type = 'shrine';
    const arenaCand = K.pick(L.rooms.filter((r) => r.type === 'normal' && r.nb.length <= 2));
    if (arenaCand && depth >= 2 && K.chance(0.55)) arenaCand.type = 'arena';
    for (const r of L.rooms) {
      if (r.type === 'boss' || r.type === 'exit') { r.w = 15; r.h = 11; }
      else if (r.type === 'start') { r.w = 11; r.h = 7; }
      else if (r.type === 'treasure') { r.w = 11; r.h = 9; }
      else if (r.type === 'shop') { r.w = 13; r.h = 9; }
      else if (r.type === 'shrine') { r.w = 11; r.h = 7; }
      else if (r.type === 'arena') { r.w = 15; r.h = 11; }
      else { r.w = K.pick([11, 13, 15]); r.h = K.pick([7, 9, 11]); }
      r.x0 = r.gx * CW + 2 + ((15 - r.w) >> 1);
      r.y0 = r.gy * CH + 2 + ((11 - r.h) >> 1);
    }
    // 挖房间
    const set = (x, y, t) => { if (x >= 0 && y >= 0 && x < W && y < H) L.tiles[y * W + x] = t; };
    for (const r of L.rooms) {
      for (let y = r.y0 - 1; y <= r.y0 + r.h; y++) {
        for (let x = r.x0 - 1; x <= r.x0 + r.w; x++) {
          const inside = x >= r.x0 && x < r.x0 + r.w && y >= r.y0 && y < r.y0 + r.h;
          if (inside) { set(x, y, FLOOR); L.roomId[y * W + x] = r.id; } else set(x, y, WALL);
        }
      }
    }
    // 走廊与门
    const addDoor = (r, x, y, dir) => {
      const d = { x, y, dir, open: true, tiles: [] };
      for (let k = -1; k <= 1; k++) d.tiles.push(dir === 'E' || dir === 'W' ? [x, y + k] : [x + k, y]);
      r.doors.push(d);
    };
    for (const a of L.rooms) {
      for (const b of a.nb) {
        if (b.id < a.id) continue;
        if (a.gy === b.gy) {
          const left = a.gx < b.gx ? a : b, right = a.gx < b.gx ? b : a;
          const cy = a.gy * CH + 7;
          const xa = left.x0 + left.w, xb = right.x0 - 1;
          for (let x = xa; x <= xb; x++) for (let y = cy - 1; y <= cy + 1; y++) { set(x, y, FLOOR); L.roomId[y * W + x] = -1; }
          addDoor(left, xa, cy, 'E'); addDoor(right, xb, cy, 'W');
        } else {
          const top = a.gy < b.gy ? a : b, bot = a.gy < b.gy ? b : a;
          const cx = a.gx * CW + 9;
          const ya = top.y0 + top.h, yb = bot.y0 - 1;
          for (let y = ya; y <= yb; y++) for (let x = cx - 1; x <= cx + 1; x++) { set(x, y, FLOOR); L.roomId[y * W + x] = -1; }
          addDoor(top, cx, ya, 'S'); addDoor(bot, cx, yb, 'N');
        }
      }
    }
    // 走廊两侧补墙
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        if (L.tiles[i] !== VOID) continue;
        let near = false;
        for (let dy = -1; dy <= 1 && !near; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const xx = x + dx, yy = y + dy;
            if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
            const t = L.tiles[yy * W + xx];
            if (t === FLOOR || t === DOOR) { near = true; break; }
          }
        }
        if (near) L.tiles[i] = WALL;
      }
    }

    // ---------- 布置 ----------
    const put = (type, tx, ty, extra) => K.addProp(L, type, tx, ty, extra);
    for (const r of L.rooms) {
      const cx = r.x0 + (r.w >> 1), cy = r.y0 + (r.h >> 1);
      const free = (tx, ty, noCenter) => {
        if (tx < r.x0 || ty < r.y0 || tx >= r.x0 + r.w || ty >= r.y0 + r.h) return false;
        if (L.blocked[ty * W + tx]) return false;
        for (const d of r.doors) {
          if (d.dir === 'E' || d.dir === 'W') { if (Math.abs(ty - cy) <= 1) return false; }
          else if (Math.abs(tx - cx) <= 1) return false;
        }
        if (noCenter !== false && Math.abs(tx - cx) <= 1 && Math.abs(ty - cy) <= 1) return false;
        return true;
      };
      const rndFree = (noCenter) => {
        for (let k = 0; k < 40; k++) {
          const tx = K.rndi(r.x0, r.x0 + r.w - 1), ty = K.rndi(r.y0, r.y0 + r.h - 1);
          if (free(tx, ty, noCenter)) return [tx, ty];
        }
        return null;
      };
      // 墙上火把
      const txs = [r.x0 + 1, r.x0 + r.w - 2];
      if (r.w >= 13) txs.push(cx);
      for (const tx of txs) {
        const ty = r.y0 - 1;
        if (L.tiles[ty * W + tx] === WALL) L.lights.push({ x: tx * 16 + 8, y: ty * 16 + 10, r: 58, col: biome.torch, ph: Math.random() * 6, wall: true });
      }
      const destruct = () => K.pick(['crate', 'crate', 'barrel', 'barrel', 'pot', 'pot', 'tnt']);
      if (r.type === 'start') {
        const n = K.rndi(2, 4);
        for (let i = 0; i < n; i++) { const f = rndFree(); if (f) put(destruct(), f[0], f[1]); }
        const f = rndFree();
        if (f && L.depth > 3) put('crystal', f[0], f[1]);
      } else if (r.type === 'boss' || r.type === 'exit') {
        put('brazier', r.x0 + 1, r.y0 + 1); put('brazier', r.x0 + r.w - 2, r.y0 + 1);
        put('brazier', r.x0 + 1, r.y0 + r.h - 2); put('brazier', r.x0 + r.w - 2, r.y0 + r.h - 2);
        for (let i = 0; i < 4; i++) { const f = rndFree(); if (f) put('bones', f[0], f[1]); }
      } else if (r.type === 'treasure') {
        put('chest', cx, cy, { opened: false, rar: Math.min(4, 1 + Math.floor(L.depth / 3) + (K.chance(0.25) ? 1 : 0)) });
        for (let i = 0; i < 3; i++) { const f = rndFree(); if (f) put(destruct(), f[0], f[1]); }
        put('brazier', r.x0, r.y0); put('brazier', r.x0 + r.w - 1, r.y0);
      } else if (r.type === 'shop') {
        const kinds = K.shuffle(['heal', 'energy', 'shield', 'perk']);
        const items = [{ kind: 'weapon', price: 55 + L.depth * 8 }, { kind: kinds[0], price: 20 + L.depth * 3 }, { kind: kinds[1], price: 30 + L.depth * 4 }];
        const xs = [cx - 3, cx, cx + 3];
        items.forEach((it, i) => {
          const tx = xs[i], ty = cy - 1;
          put('pedestal', tx, ty);
          L.shop.push({ x: tx * 16 + 8, y: ty * 16 - 2, kind: it.kind, price: it.price, sold: false, tx, ty });
        });
        put('brazier', r.x0, r.y0); put('brazier', r.x0 + r.w - 1, r.y0);
        put('shelf', r.x0, r.y0 + r.h - 1); put('shelf', r.x0 + r.w - 1, r.y0 + r.h - 1);
        put('table', cx - 1, r.y0 + r.h - 1); put('table', cx + 1, r.y0 + r.h - 1);
      } else if (r.type === 'shrine') {
        put('shrine', cx, cy, { used: false });
        put('brazier', r.x0 + 1, r.y0 + 1); put('brazier', r.x0 + r.w - 2, r.y0 + 1);
        put('brazier', r.x0 + 1, r.y0 + r.h - 2); put('brazier', r.x0 + r.w - 2, r.y0 + r.h - 2);
      } else if (r.type === 'arena') {
        put('brazier', r.x0 + 1, r.y0 + 1); put('brazier', r.x0 + r.w - 2, r.y0 + 1);
        put('brazier', r.x0 + 1, r.y0 + r.h - 2); put('brazier', r.x0 + r.w - 2, r.y0 + r.h - 2);
        for (let i = 0; i < 4; i++) { const f = rndFree(); if (f) put(destruct(), f[0], f[1]); }
      } else {
        if (K.chance(0.4)) {
          const px = cx - K.rndi(3, 5), py = cy - K.rndi(2, 3);
          const pts = [[px, py], [2 * cx - px, py], [px, 2 * cy - py], [2 * cx - px, 2 * cy - py]];
          for (const p of pts) if (free(p[0], p[1])) put('pillar', p[0], p[1]);
        }
        const clusters = K.rndi(2, 4);
        for (let i = 0; i < clusters; i++) {
          const f = rndFree();
          if (!f) continue;
          const n = K.rndi(1, 3);
          let tx = f[0], ty = f[1];
          for (let k = 0; k < n; k++) {
            if (free(tx, ty)) put(destruct(), tx, ty);
            const d = K.pick([[1, 0], [-1, 0], [0, 1], [0, -1]]);
            tx += d[0]; ty += d[1];
          }
        }
        const decor = K.rndi(1, 3);
        for (let i = 0; i < decor; i++) {
          const f = rndFree();
          if (f) put(L.biome.id === 'forest' ? 'shroom' : 'bones', f[0], f[1]);
        }
        if (K.chance(0.35)) { const f = rndFree(); if (f) put('crystal', f[0], f[1]); }
        if (K.chance(0.3)) { const f = rndFree(); if (f) put('brazier', f[0], f[1]); }
        if (K.chance(0.25)) { const f = rndFree(); if (f) put(K.pick(['table', 'shelf']), f[0], f[1]); }
      }
      if (r.type === 'start') { L.startX = cx * 16 + 8; L.startY = cy * 16 + 8; }
    }
    return L;
  };

  K.solidAt = function (L, tx, ty) {
    if (tx < 0 || ty < 0 || tx >= L.w || ty >= L.h) return true;
    const i = ty * L.w + tx;
    const t = L.tiles[i];
    return t === WALL || t === VOID || t === DOOR || L.blocked[i] === 1;
  };

  function boxSolid(L, x, y, r) {
    const x0 = Math.floor((x - r) / 16), x1 = Math.floor((x + r - 0.01) / 16);
    const y0 = Math.floor((y - r) / 16), y1 = Math.floor((y + r - 0.01) / 16);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (K.solidAt(L, tx, ty)) return true;
    return false;
  }

  /**
   * 精确脱困：实体卡进实心格时，沿穿透最浅的方向一次推到位。
   * （旧实现每帧只挪 1px，贴着门/物件走时会突然变得极慢）
   */
  function depenetrate(L, e) {
    const r = e.r;
    for (let iter = 0; iter < 6; iter++) {
      if (!boxSolid(L, e.x, e.y, r)) return true;
      const x0 = Math.floor((e.x - r) / 16), x1 = Math.floor((e.x + r - 0.01) / 16);
      const y0 = Math.floor((e.y - r) / 16), y1 = Math.floor((e.y + r - 0.01) / 16);
      let best = null, bd = 1e9;
      for (let ty = y0; ty <= y1; ty++) {
        for (let tx = x0; tx <= x1; tx++) {
          if (!K.solidAt(L, tx, ty)) continue;
          const L0 = tx * 16, T0 = ty * 16;
          const opt = [
            [-(e.x + r - L0 + 0.02), 0], [L0 + 16 - (e.x - r) + 0.02, 0],
            [0, -(e.y + r - T0 + 0.02)], [0, T0 + 16 - (e.y - r) + 0.02]
          ];
          for (const o of opt) {
            const depth = Math.abs(o[0]) + Math.abs(o[1]);
            if (depth >= bd) continue;
            if (boxSolid(L, e.x + o[0], e.y + o[1], r)) continue;
            bd = depth; best = o;
          }
        }
      }
      if (!best) break;
      e.x += best[0]; e.y += best[1];
    }
    if (boxSolid(L, e.x, e.y, r)) {
      for (let k = 1; k <= 24; k++) {
        const d = [[k, 0], [-k, 0], [0, k], [0, -k]];
        for (let i = 0; i < 4; i++) {
          if (!boxSolid(L, e.x + d[i][0], e.y + d[i][1], r)) { e.x += d[i][0]; e.y += d[i][1]; return true; }
        }
      }
      return false;
    }
    return true;
  }
  K.depenetrate = function (L, e) { if (boxSolid(L, e.x, e.y, e.r)) depenetrate(L, e); };

  /** 二分求“刚好贴住”的最大可移动比例，避免离墙 1px 的抖动空隙 */
  function contact(L, x, y, r, dx, dy) {
    let lo = 0, hi = 1;
    for (let i = 0; i < 7; i++) {
      const m = (lo + hi) / 2;
      if (boxSolid(L, x + dx * m, y + dy * m, r)) hi = m; else lo = m;
    }
    return lo;
  }

  /**
   * 按 AABB 分轴移动；被挡住时贴到接触面，并尝试沿垂直方向滑移（转角辅助 ≤3px）。
   * 返回是否发生碰撞。
   */
  K.moveEnt = function (L, e, dx, dy, ghost) {
    if (boxSolid(L, e.x, e.y, e.r)) depenetrate(L, e);
    const r = e.r;
    const fx = dx ? contact(L, e.x, e.y, r, dx, 0) : 1;
    const fy = dy ? contact(L, e.x, e.y, r, 0, dy) : 1;
    if (fx >= 0.999 && fy >= 0.999) { e.x += dx; e.y += dy; return false; }
    e.x += dx * fx; e.y += dy * fy;
    let hit = true;
    if (!ghost) {
      // 转角辅助：只对输入较大的那个被挡轴做一次垂直微移（≤3px），且一次调用只做一次，
      // 避免两个轴互相把对方推回去（那会让角色在墙角原地抖动、看起来像卡住）
      // 只在“纯单轴输入”被墙角挡住时做辅助；斜向输入本身就能沿空轴滑行，不需要额外推
      const ax = fx < 0.999 && Math.abs(dy) < 1e-6, ay = fy < 0.999 && Math.abs(dx) < 1e-6;
      const tryX = () => {
        const nx = e.x + dx * (1 - fx);
        for (let k = 1; k <= 2; k++) {
          for (const s of [1, -1]) {
            if (!boxSolid(L, nx, e.y + s * k, r)) { e.x = nx; e.y += s * k; return true; }
          }
        }
        return false;
      };
      const tryY = () => {
        const ny = e.y + dy * (1 - fy);
        for (let k = 1; k <= 2; k++) {
          for (const s of [1, -1]) {
            if (!boxSolid(L, e.x + s * k, ny, r)) { e.y = ny; e.x += s * k; return true; }
          }
        }
        return false;
      };
      if (ax && tryX()) hit = false;
      else if (ay && tryY()) hit = false;
      else if (ax && tryY()) hit = false;
      else if (ay && tryX()) hit = false;
    }
    return hit;
  };

  /**
   * 封门：先把压在门格上的实体推进房间，再关门。
   * （否则玩家会被关在门外，或卡在门格里走不动）
   */
  K.sealRoom = function (L, r, ents) {
    const inward = { E: [-1, 0], W: [1, 0], S: [0, -1], N: [0, 1] };
    for (const e of ents) {
      if (!e || e.dead) continue;
      for (const d of r.doors) {
        const n = inward[d.dir];
        for (let k = 0; k < 20; k++) {
          let over = false;
          for (const t of d.tiles) {
            if (boxSolid2(L, e, t[0], t[1])) { over = true; break; }
          }
          if (!over) break;
          const nx = e.x + n[0], ny = e.y + n[1];
          if (boxSolid(L, nx, ny, e.r)) break;
          e.x = nx; e.y = ny;
        }
      }
    }
    K.setDoors(L, r, false);
  };
  function boxSolid2(L, e, tx, ty) {
    const r = e.r;
    return e.x + r > tx * 16 && e.x - r < tx * 16 + 16 && e.y + r > ty * 16 && e.y - r < ty * 16 + 16;
  }

  K.los = function (L, x1, y1, x2, y2) {
    const d = Math.hypot(x2 - x1, y2 - y1);
    const n = Math.max(1, Math.ceil(d / 8));
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const x = x1 + (x2 - x1) * t, y = y1 + (y2 - y1) * t;
      const tx = Math.floor(x / 16), ty = Math.floor(y / 16);
      if (tx < 0 || ty < 0 || tx >= L.w || ty >= L.h) return false;
      const idx = ty * L.w + tx;
      const tt = L.tiles[idx];
      if (tt === WALL || tt === VOID || tt === DOOR) return false;
    }
    return true;
  };

  K.roomAt = function (L, x, y) {
    const tx = Math.floor(x / 16), ty = Math.floor(y / 16);
    if (tx < 0 || ty < 0 || tx >= L.w || ty >= L.h) return null;
    const id = L.roomId[ty * L.w + tx];
    return id >= 0 ? L.rooms[id] : null;
  };

  K.setDoors = function (L, r, open) {
    for (const d of r.doors) {
      d.open = open;
      for (const t of d.tiles) L.tiles[t[1] * L.w + t[0]] = open ? FLOOR : DOOR;
    }
  };

  K.revealRoom = function (L, r) {
    for (let y = r.y0 - 1; y <= r.y0 + r.h; y++) for (let x = r.x0 - 1; x <= r.x0 + r.w; x++) L.reveal[y * L.w + x] = 1;
    for (const d of r.doors) {
      for (let k = -8; k <= 8; k++) {
        for (let j = -2; j <= 2; j++) {
          const x = (d.dir === 'E' || d.dir === 'W') ? d.x + k : d.x + j;
          const y = (d.dir === 'E' || d.dir === 'W') ? d.y + j : d.y + k;
          if (x < 0 || y < 0 || x >= L.w || y >= L.h) continue;
          const i = y * L.w + x;
          if (L.tiles[i] === VOID) continue;
          if (L.roomId[i] >= 0 && L.roomId[i] !== r.id) continue;
          L.reveal[i] = 1;
        }
      }
    }
  };

  K.revealAround = function (L, x, y) {
    const tx = Math.floor(x / 16), ty = Math.floor(y / 16);
    for (let j = -2; j <= 2; j++) {
      for (let i = -2; i <= 2; i++) {
        const xx = tx + i, yy = ty + j;
        if (xx < 0 || yy < 0 || xx >= L.w || yy >= L.h) continue;
        const idx = yy * L.w + xx;
        if (L.tiles[idx] !== VOID) L.reveal[idx] = 1;
      }
    }
  };

  K.roomFreeTile = function (L, r, px, py, minD) {
    for (let k = 0; k < 60; k++) {
      const tx = K.rndi(r.x0 + 1, r.x0 + r.w - 2), ty = K.rndi(r.y0 + 1, r.y0 + r.h - 2);
      if (L.blocked[ty * L.w + tx]) continue;
      const x = tx * 16 + 8, y = ty * 16 + 8;
      if (px !== undefined && Math.hypot(x - px, y - py) < minD) continue;
      return [x, y];
    }
    return [r.x0 * 16 + 8, r.y0 * 16 + 8];
  };
})();
