/* 星烬骑士 - 渲染：地牢 / 实体 / 动态光照 / HUD */
(function () {
  'use strict';
  const K = window.K, G = K.G, T = K.T;

  const hash = (x, y) => {
    let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) ^ 0x5bf03635;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  };

  // ---------- 程序化地砖 ----------
  const tileCache = {};
  K.tiles = function (b) {
    if (tileCache[b.id]) return tileCache[b.id];
    const rng = K.mulberry(b.id.length * 7919 + b.floor[0].charCodeAt(1));
    const F = b.floor.map(K.hex), SP = b.speck.map(K.hex), BR = b.brick.map(K.hex), MO = K.hex(b.mortar), TP = b.top.map(K.hex);
    const mk = () => { const c = K.canvas(16, 16); return [c, c.getContext('2d')]; };
    const R = (n) => (rng() * n) | 0;
    const floor = [], front = [], top = [];
    for (let v = 0; v < 6; v++) {
      const [c, g] = mk();
      g.fillStyle = K.rgb(F[0]); g.fillRect(0, 0, 16, 16);
      for (let i = 0; i < 22; i++) { g.fillStyle = K.rgb(rng() < 0.5 ? F[1] : F[2]); g.fillRect(R(16), R(16), 1 + (rng() < 0.3 ? 1 : 0), 1); }
      g.fillStyle = K.rgb(F[1], 0.55); g.fillRect(0, 15, 16, 1); g.fillRect(15, 0, 1, 16);
      g.fillStyle = K.rgb(F[2], 0.35); g.fillRect(0, 0, 15, 1);
      if (v === 4) { g.fillStyle = K.rgb(SP[1]); for (let i = 0; i < 6; i++) g.fillRect(3 + i + R(2), 4 + i, 1, 1); g.fillRect(9, 10, 2, 1); }
      if (v === 5) { g.fillStyle = K.rgb(SP[0], 0.85); for (let i = 0; i < 9; i++) g.fillRect(2 + R(10), 2 + R(9), 1 + R(2), 1); }
      if (v === 3) { g.fillStyle = K.rgb(SP[2], 0.7); g.fillRect(4 + R(6), 5 + R(6), 2, 1); }
      floor.push(c);
    }
    for (let v = 0; v < 3; v++) {
      const [c, g] = mk();
      g.fillStyle = K.rgb(MO); g.fillRect(0, 0, 16, 16);
      for (let row = 0; row < 2; row++) {
        for (let bx = -1; bx < 2; bx++) {
          const x = bx * 8 + (row ? 4 : 0), y = row * 8;
          g.fillStyle = K.rgb(BR[R(3)]);
          g.fillRect(x + 1, y + 1, 7, 6);
          g.fillStyle = K.rgb(BR[2], 0.7); g.fillRect(x + 1, y + 1, 7, 1);
          g.fillStyle = K.rgb(BR[1], 0.8); g.fillRect(x + 1, y + 6, 7, 1);
        }
      }
      g.fillStyle = K.rgb(BR[2]); g.fillRect(0, 0, 16, 1);
      g.fillStyle = K.rgb(MO, 0.55); g.fillRect(0, 13, 16, 3);
      front.push(c);
    }
    for (let v = 0; v < 2; v++) {
      const [c, g] = mk();
      g.fillStyle = K.rgb(TP[0]); g.fillRect(0, 0, 16, 16);
      for (let i = 0; i < 16; i++) { g.fillStyle = K.rgb(rng() < 0.5 ? TP[1] : TP[2]); g.fillRect(R(16), R(16), 1 + R(2), 1); }
      g.fillStyle = K.rgb(TP[2]); g.fillRect(0, 15, 16, 1);
      top.push(c);
    }
    const gate = (vertical) => {
      const [c, g] = mk();
      g.fillStyle = 'rgba(12,10,20,0.9)'; g.fillRect(0, 0, 16, 16);
      const bar = (x, y, w, h) => {
        g.fillStyle = '#5a5872'; g.fillRect(x, y, w, h);
        g.fillStyle = '#a8abb5'; g.fillRect(x, y, vertical ? h : w, vertical ? w : 1);
      };
      for (let k = 0; k < 3; k++) {
        if (vertical) bar(0, 3 + k * 5, 16, 2); else bar(3 + k * 5, 0, 2, 16);
      }
      g.fillStyle = '#3d3a52';
      if (vertical) { g.fillRect(0, 0, 2, 16); g.fillRect(14, 0, 2, 16); } else { g.fillRect(0, 0, 16, 2); g.fillRect(0, 14, 16, 2); }
      g.fillStyle = b.torch; g.fillRect(7, 7, 2, 2);
      return c;
    };
    const sc = K.canvas(16, 6), sg = sc.getContext('2d');
    const gr = sg.createLinearGradient(0, 0, 0, 6);
    gr.addColorStop(0, 'rgba(8,6,14,0.55)'); gr.addColorStop(1, 'rgba(8,6,14,0)');
    sg.fillStyle = gr; sg.fillRect(0, 0, 16, 6);
    return (tileCache[b.id] = { floor, front, top, gateH: gate(false), gateV: gate(true), shadow: sc });
  };

  // ---------- 小型程序化贴图 ----------
  const bulletCache = {};
  K.bulletSpr = function (col, r) {
    const key = col + r;
    if (bulletCache[key]) return bulletCache[key];
    const n = r * 2 + 1, c = K.canvas(n, n), g = c.getContext('2d');
    const rgb = K.hex(col);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const dx = x - r, dy = y - r, d2 = dx * dx + dy * dy;
        if (d2 > r * r + 0.6) continue;
        g.fillStyle = d2 <= (r - 0.8) * (r - 0.8) * 0.45 ? '#ffffff' : (d2 > r * r - 1.2 ? K.rgb(K.mix(rgb, [20, 18, 31], 0.35)) : col);
        g.fillRect(x, y, 1, 1);
      }
    }
    return (bulletCache[key] = c);
  };
  const zoneCache = {};
  K.zoneSpr = function (col) {
    if (zoneCache[col]) return zoneCache[col];
    const n = 41, c = K.canvas(n, n), g = c.getContext('2d');
    const rgb = K.hex(col);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const dx = x - 20, dy = y - 20, d = Math.sqrt(dx * dx + dy * dy);
        if (d > 20) continue;
        if (d > 18.2) g.fillStyle = K.rgb(rgb, 0.95);
        else if (d > 16.4 && ((x + y) % 2 === 0)) g.fillStyle = K.rgb(rgb, 0.6);
        else g.fillStyle = K.rgb(rgb, 0.2);
        g.fillRect(x, y, 1, 1);
      }
    }
    return (zoneCache[col] = c);
  };

  let lightCv = null, lightCtx = null, vigCv = null, vigKey = '';
  function ensureCanvases() {
    const V = K.view;
    if (!lightCv) { lightCv = K.canvas(V.w, V.h); lightCtx = lightCv.getContext('2d'); }
    if (lightCv.width !== V.w || lightCv.height !== V.h) { lightCv.width = V.w; lightCv.height = V.h; }
    const key = V.w + 'x' + V.h;
    if (vigKey !== key) {
      vigKey = key;
      vigCv = K.canvas(V.w, V.h);
      const g = vigCv.getContext('2d');
      const r = Math.hypot(V.w, V.h) / 2;
      const gr = g.createRadialGradient(V.w / 2, V.h / 2, r * 0.55, V.w / 2, V.h / 2, r);
      gr.addColorStop(0, 'rgba(6,4,12,0)'); gr.addColorStop(1, 'rgba(6,4,12,0.42)');
      g.fillStyle = gr; g.fillRect(0, 0, V.w, V.h);
    }
  }

  function drawWeapon(g, name, x, y, ang, recoil) {
    const s = K.S(name);
    g.save();
    g.translate(Math.round(x), Math.round(y));
    g.rotate(ang);
    if (Math.cos(ang) < 0) g.scale(1, -1);
    g.drawImage(s.c, -Math.round(s.ax) - 1 - (recoil || 0), -Math.round(s.ay) - 1);
    g.restore();
  }
  function flameName(b) { return b.id === 'crypt' ? 'flameC' : b.id === 'magma' ? 'flameR' : 'flame'; }

  function drawEnemy(g, e, cx, cy) {
    const def = e.def, fr = def.frames;
    const spr = fr.length > 1 ? fr[Math.floor(e.t * (def.fly ? 9 : 5)) % fr.length] : fr[0];
    const feetY = e.y + e.r;
    let alpha = 1, sc = e.elite ? 1.25 : 1;
    if (e.spawnT > 0) {
      const k = K.clamp(1 - e.spawnT / 0.6, 0, 1);
      alpha = 0.15 + k * 0.85; sc *= 0.4 + 0.6 * k;
      const zs = K.zoneSpr(def.col);
      g.globalAlpha = 0.7 * (1 - k) + 0.2;
      g.drawImage(zs, Math.round(e.x - cx - e.r - 6), Math.round(e.y - cy - e.r * 0.6 - 5), e.r * 2 + 12, e.r * 1.2 + 10);
    } else {
      g.fillStyle = 'rgba(0,0,0,0.32)';
      g.fillRect(Math.round(e.x - cx - e.r), Math.round(feetY - cy - 1), e.r * 2, 2);
      g.fillRect(Math.round(e.x - cx - e.r + 1), Math.round(feetY - cy - 2), e.r * 2 - 2, 4);
    }
    g.save();
    g.globalAlpha = alpha;
    g.translate(Math.round(e.x - cx), Math.round(feetY - cy - e.z));
    g.scale((e.face < 0 ? -1 : 1) * e.sx * sc, e.sy * sc);
    const s = K.S(spr, e.elite ? '_g' : '');
    g.drawImage(s.c, -Math.floor(s.w / 2) - 1, -s.h - 1);
    if (e.flash > 0 || e.freeze > 0 || e.tele) {
      const w = K.S(spr, '_w');
      g.globalAlpha = e.flash > 0 ? 0.85 : e.freeze > 0 ? 0.5 : 0.38;
      g.drawImage(w.c, -Math.floor(w.w / 2) - 1, -w.h - 1);
    }
    g.restore();
    if (def.weapon && e.spawnT <= 0) drawWeapon(g, def.weapon, e.x - cx + e.face * 3, e.y - 3 - cy, e.aimA, 0);
    if (e.slow > 0 && e.spawnT <= 0) {
      g.fillStyle = 'rgba(79,164,244,0.35)';
      g.fillRect(Math.round(e.x - cx - e.r), Math.round(e.y - cy - e.r), e.r * 2, e.r * 2);
    }
  }

  function drawPlayer(g, p, cx, cy) {
    if (p.dead) return;
    if (p.invuln > 0 && p.dashT <= 0 && p.hurtFlash <= 0 && Math.floor(G.time * 22) % 2 === 0) return;
    const feetY = p.y + p.r;
    g.fillStyle = 'rgba(0,0,0,0.32)';
    g.fillRect(Math.round(p.x - cx - 5), Math.round(feetY - cy - 1), 10, 2);
    g.fillRect(Math.round(p.x - cx - 4), Math.round(feetY - cy - 2), 8, 4);
    const frame = p.moving ? [0, 1, 0, 2][Math.floor(p.walkT) % 4] : 0;
    const bob = p.moving ? 0 : (Math.floor(G.time * 2.5) % 2);
    const up = Math.sin(p.aim) < -0.25;
    const swing = p.slashT > 0;
    const hx = p.x - cx + p.face * 3, hy = p.y - cy;
    if (!swing) {
      if (up) drawWeapon(g, p.weapons[p.cur].d.spr, hx, hy, p.aim, p.recoil * 2);
      if (p.dual && p.weapons[1 - p.cur]) drawWeapon(g, p.weapons[1 - p.cur].d.spr, p.x - cx - p.face * 3, p.y - cy, p.aim, p.recoil * 2);
    }
    const name = p.cls.spr + frame;
    g.save();
    g.translate(Math.round(p.x - cx), Math.round(feetY - cy - bob));
    g.scale(p.face, 1);
    const s = K.S(name);
    g.drawImage(s.c, -Math.floor(s.w / 2) - 1, -s.h - 1);
    if (p.hurtFlash > 0) {
      const w = K.S(name, '_w');
      g.globalAlpha = 0.8;
      g.drawImage(w.c, -Math.floor(w.w / 2) - 1, -w.h - 1);
    }
    g.restore();
    if (!up && !swing) drawWeapon(g, p.weapons[p.cur].d.spr, hx, hy, p.aim, p.recoil * 2);
    if (p.skillT > 0) {
      g.globalAlpha = 0.5;
      g.drawImage(K.glow('#f7a440', 16), Math.round(p.x - cx - 16), Math.round(p.y - cy - 20));
      g.globalAlpha = 1;
    }
  }

  function drawPickup(g, k, cx, cy) {
    const x = Math.round(k.x - cx), y = Math.round(k.y - cy);
    if (k.type === 'coin') {
      const s = K.S(Math.floor(k.t * 8) % 2 ? 'coin1' : 'coin0');
      g.drawImage(s.c, x - 5, y - 6 - Math.round(Math.sin(k.t * 6) * 1.5));
    } else if (k.type === 'orb') {
      const s = K.S('orb');
      g.drawImage(s.c, x - 5, y - 7 - Math.round(Math.sin(k.t * 6) * 1.5));
    } else if (k.type === 'heal') {
      const s = K.S('potion');
      g.drawImage(s.c, x - 5, y - 9 - Math.round(Math.sin(k.t * 5) * 1.5));
    } else if (k.type === 'weapon') {
      const s = K.S(k.w.d.spr);
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x - 6, y + 2, 12, 2);
      g.save(); g.translate(x, y - 4 - Math.round(Math.sin(k.t * 3) * 1.5)); g.rotate(-0.5);
      g.drawImage(s.c, -Math.floor(s.w / 2) - 1, -Math.floor(s.h / 2) - 1);
      g.restore();
    } else if (k.type === 'perk') {
      const s = K.S('ic_perk');
      g.drawImage(s.c, x - 6, y - 8 - Math.round(Math.sin(k.t * 4) * 1.5));
    }
  }

  function drawHUD(g) {
    const p = G.player, V = K.view;
    if (!p) return;
    const hs = K.S('heart').c, hh = K.S('heartH').c, he = K.S('heartE').c;
    const n = Math.ceil(p.maxHp / 2);
    for (let i = 0; i < n; i++) {
      const full = p.hp >= (i + 1) * 2, half = !full && p.hp >= i * 2 + 1;
      g.drawImage(full ? hs : half ? hh : he, 4 + i * 10, 4);
    }
    const sh = K.S('shield').c, se = K.S('shieldE').c;
    for (let i = 0; i < p.maxShield; i++) g.drawImage(i < p.shield ? sh : se, 4 + i * 8, 14);
    const ew = 46, ey = 24;
    g.fillStyle = '#14121f'; g.fillRect(4, ey, ew + 2, 6);
    g.fillStyle = '#27356e'; g.fillRect(5, ey + 1, ew, 4);
    const fill = Math.round(ew * K.clamp(p.energy / p.maxEnergy, 0, 1));
    g.fillStyle = '#4fa4f4'; g.fillRect(5, ey + 1, fill, 4);
    g.fillStyle = '#8fd3ff'; g.fillRect(5, ey + 1, fill, 1);
    g.fillStyle = '#14121f'; g.fillRect(4, ey + 7, ew + 2, 3);
    g.fillStyle = '#9a4bc2'; g.fillRect(5, ey + 8, Math.round(ew * K.clamp(p.xp / p.xpNext, 0, 1)), 1);
    g.drawImage(K.S('coin0').c, 4, ey + 12);
    K.text(g, p.coins, 14, ey + 13, '#ffd95a');
    K.text(g, 'LV' + p.lvl, 5 + ew + 5, ey + 1, '#d57ae0');
    // 小地图
    const L = G.level, mx = V.w - 70, my = 4;
    g.fillStyle = 'rgba(20,18,31,0.55)'; g.fillRect(mx - 2, my - 2, 5 * 9 + 3, 3 * 7 + 3);
    for (const r of L.rooms) {
      const x = mx + r.gx * 9, y = my + r.gy * 7;
      if (r.visited) {
        g.fillStyle = r.type === 'boss' ? '#d2434b' : r.type === 'exit' ? '#d57ae0' : r.type === 'shop' ? '#ffd95a' : r.type === 'treasure' ? '#4fd3c4' : (r === G.room && Math.floor(G.time * 4) % 2 ? '#f6f7fb' : '#8b8fa3');
        g.fillRect(x, y, 7, 5);
      } else { g.fillStyle = '#3d3a52'; g.fillRect(x + 1, y + 1, 5, 3); }
      for (const nb of r.nb) {
        if (nb.id < r.id) continue;
        g.fillStyle = '#5a5872';
        if (nb.gx > r.gx) g.fillRect(x + 7, y + 2, 2, 1);
        else if (nb.gy > r.gy) g.fillRect(x + 3, y + 5, 1, 2);
      }
    }
    // 武器栏
    const sx = Math.floor(V.w / 2) - 20, sy = V.h - 21;
    for (let i = 0; i < 2; i++) {
      const w = p.weapons[i], x = sx + i * 21;
      g.fillStyle = '#14121f'; g.fillRect(x, sy, 19, 19);
      g.fillStyle = i === p.cur ? '#3d3a52' : '#221f2e'; g.fillRect(x + 1, sy + 1, 17, 17);
      if (w) {
        const ws = K.S(w.d.spr);
        const sc = Math.min(1, 15 / ws.w);
        const dw = Math.round(ws.c.width * sc), dh = Math.round(ws.c.height * sc);
        g.drawImage(ws.c, x + Math.round((19 - dw) / 2), sy + Math.round((19 - dh) / 2), dw, dh);
        if (w.rar > 0) { g.fillStyle = K.RARITY[w.rar].color; g.fillRect(x + 1, sy + 17, 17, 1); }
      }
      if (i === p.cur) { g.fillStyle = '#f6f7fb'; g.fillRect(x, sy, 19, 1); g.fillRect(x, sy, 1, 19); g.fillRect(x + 18, sy, 1, 19); g.fillRect(x, sy + 18, 19, 1); }
    }
  }

  K.render = function () {
    const g = K.ctx, V = K.view, L = G.level;
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#07060c';
    g.fillRect(0, 0, V.w, V.h);
    if (!L) return;
    ensureCanvases();
    const shx = G.shake > 0 ? (Math.random() - 0.5) * G.shake * 1.6 : 0;
    const shy = G.shake > 0 ? (Math.random() - 0.5) * G.shake * 1.6 : 0;
    const cx = Math.round(G.cam.x + shx), cy = Math.round(G.cam.y + shy);
    const TL = K.tiles(L.biome);
    const x0 = Math.max(0, cx >> 4), y0 = Math.max(0, cy >> 4);
    const x1 = Math.min(L.w - 1, (cx + V.w) >> 4), y1 = Math.min(L.h - 1, (cy + V.h) >> 4);
    // 地砖
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        const i = ty * L.w + tx;
        if (!L.reveal[i]) continue;
        const t = L.tiles[i];
        if (t === T.VOID) continue;
        const px = tx * 16 - cx, py = ty * 16 - cy;
        if (t === T.WALL) {
          const below = ty + 1 < L.h ? L.tiles[i + L.w] : T.VOID;
          const arr = (below === T.FLOOR || below === T.DOOR) ? TL.front : TL.top;
          g.drawImage(arr[hash(tx, ty) % arr.length], px, py);
        } else {
          g.drawImage(TL.floor[hash(tx, ty) % TL.floor.length], px, py);
          if (t === T.DOOR) {
            const up = ty > 0 ? L.tiles[i - L.w] : T.VOID;
            g.drawImage(up === T.WALL ? TL.gateV : TL.gateH, px, py);
          } else if (ty > 0 && L.tiles[i - L.w] === T.WALL && L.reveal[i - L.w]) g.drawImage(TL.shadow, px, py);
        }
      }
    }
    // 地面痕迹
    for (const d of L.decals) {
      const x = d.x - cx, y = d.y - cy;
      if (x < -12 || y < -12 || x > V.w + 12 || y > V.h + 12) continue;
      g.globalAlpha = Math.min(1, d.life / 5) * (d.type === 'scorch' ? 0.55 : 0.7);
      g.fillStyle = d.col;
      for (let k = 0; k < 6; k++) {
        const rx = ((d.seed * (k + 3) * 37) % 15) - 7, ry = ((d.seed * (k + 7) * 53) % 9) - 4;
        const sz = 1 + ((d.seed + k * 7) % 3);
        g.fillRect(Math.round(x + rx), Math.round(y + ry), sz, sz - (d.type === 'scorch' ? 0 : 1) + 1);
      }
    }
    g.globalAlpha = 1;
    // 预警圈
    for (const z of G.zones) {
      const k = 1 - z.t / z.dur, zs = K.zoneSpr(z.col), d = z.r * 2;
      g.globalAlpha = 0.45 + 0.5 * k;
      g.drawImage(zs, Math.round(z.x - cx - z.r), Math.round(z.y - cy - z.r * 0.75), d, d * 0.75);
      const r2 = z.r * (0.2 + 0.8 * k);
      g.globalAlpha = 0.9;
      g.drawImage(zs, Math.round(z.x - cx - r2), Math.round(z.y - cy - r2 * 0.75), r2 * 2, r2 * 1.5);
    }
    g.globalAlpha = 1;

    // Y 排序绘制
    const list = [];
    for (const pr of L.props) {
      if (pr.dead) continue;
      if (!L.reveal[pr.ty * L.w + pr.tx]) continue;
      list.push({ y: pr.y + 8, kind: 0, o: pr });
    }
    for (const k of G.pickups) list.push({ y: k.y, kind: 1, o: k });
    for (const e of G.enemies) if (!e.dead) list.push({ y: e.y + e.r, kind: 2, o: e });
    if (G.player && !G.player.dead && G.state !== 'title') list.push({ y: G.player.y + G.player.r, kind: 3, o: G.player });
    if (L.portal) list.push({ y: L.portal.y + 6, kind: 4, o: L.portal });
    list.sort((a, b) => a.y - b.y);
    const fl = flameName(L.biome);
    for (const it of list) {
      const o = it.o;
      if (it.kind === 0) {
        const def = K.PROP[o.type];
        const name = o.type === 'chest' ? (o.opened ? 'chest1' : 'chest0') : (def.anim ? def.spr + (Math.floor(o.t * 8) % 2) : def.spr);
        const s = K.S(name);
        const x = Math.round(o.x - cx - s.w / 2 - 1), y = Math.round(o.y + 8 - cy - s.h - 1);
        g.drawImage(s.c, x, y);
        if (o.flash > 0) g.drawImage(K.S(name, '_w').c, x, y);
      } else if (it.kind === 1) drawPickup(g, o, cx, cy);
      else if (it.kind === 2) drawEnemy(g, o, cx, cy);
      else if (it.kind === 3) drawPlayer(g, o, cx, cy);
      else {
        const ps = K.S('portal');
        g.save();
        g.translate(Math.round(o.x - cx), Math.round(o.y - cy));
        const sc = 1.25 + Math.sin(o.t * 3) * 0.1;
        g.scale(sc, sc); g.rotate(o.t * 1.6);
        g.drawImage(ps.c, -9, -9);
        g.restore();
      }
    }
    // 墙上火把
    for (const l of L.lights) {
      if (!l.wall) continue;
      const tx = Math.floor(l.x / 16), ty = Math.floor(l.y / 16);
      if (!L.reveal[ty * L.w + tx]) continue;
      const x = Math.round(l.x - cx), y = Math.round(l.y - cy);
      g.fillStyle = '#3d3a52'; g.fillRect(x - 1, y + 1, 3, 3);
      const fs = K.S(fl + (Math.floor(G.time * 9 + l.ph) % 2));
      g.drawImage(fs.c, x - 3, y - 6);
    }
    // 商店货物
    for (const s of L.shop) {
      if (s.sold) continue;
      const name = s.kind === 'heal' ? 'potion' : s.kind === 'energy' ? 'orb' : s.kind === 'shield' ? 'shard' : s.kind === 'weapon' ? 'ic_gun' : 'ic_perk';
      const sp = K.S(name);
      g.drawImage(sp.c, Math.round(s.x - cx - sp.c.width / 2), Math.round(s.y - cy - sp.c.height + 1 + Math.sin(G.time * 3 + s.x) * 1.5));
    }
    // 斩击
    for (const s of G.slashes) {
      const ws = K.S(s.spr), o = s.owner;
      const hx = Math.round((o ? o.x : s.x) - cx + s.face * 3), hy = Math.round((o ? o.y : s.y) - cy);
      const dir = s.face < 0 ? -1 : 1;
      const a0 = s.a - dir * s.arc / 2, a1 = s.a + dir * s.arc / 2;
      const t0 = 0.04, t1 = s.dur * 0.78;
      let u = (s.t - t0) / (t1 - t0);
      u = u < 0 ? 0 : u > 1 ? 1 : u;
      const cur = a0 - 0.35 * dir + (a1 - a0 + 0.35 * dir) * (1 - (1 - u) * (1 - u));
      const fade = 1 - Math.max(0, (s.t - t1) / (s.dur - t1));
      if (u > 0) {
        const col = s.foe ? '#ff6b8b' : '#f6f7fb';
        g.lineCap = 'round';
        const lay = [[6, 0.2, col], [3, 0.45, col], [1, 0.9, '#ffffff']];
        for (const l of lay) {
          g.globalAlpha = l[1] * fade;
          g.strokeStyle = l[2]; g.lineWidth = l[0];
          g.beginPath(); g.arc(hx, hy, s.reach * 0.92, a0, cur, a0 > cur); g.stroke();
        }
        g.lineCap = 'butt';
      }
      g.globalAlpha = fade;
      g.save();
      g.translate(hx, hy);
      g.rotate(cur);
      g.drawImage(ws.c, -Math.round(ws.ax) - 1, -Math.round(ws.ay) - 1);
      g.restore();
      g.globalAlpha = 1;
    }
    // 光束
    for (const b of G.beams) {
      const a = b.t / b.max;
      g.globalAlpha = a;
      g.strokeStyle = b.col; g.lineWidth = 3;
      g.beginPath();
      if (b.zig) {
        g.moveTo(b.x1 - cx, b.y1 - cy);
        const n = 5;
        for (let i = 1; i < n; i++) g.lineTo(b.x1 + (b.x2 - b.x1) * i / n - cx + K.rnd(-4, 4), b.y1 + (b.y2 - b.y1) * i / n - cy + K.rnd(-4, 4));
        g.lineTo(b.x2 - cx, b.y2 - cy);
      } else { g.moveTo(b.x1 - cx, b.y1 - cy); g.lineTo(b.x2 - cx, b.y2 - cy); }
      g.stroke();
      g.strokeStyle = '#ffffff'; g.lineWidth = 1; g.stroke();
      g.globalAlpha = 1;
    }
    // 子弹
    for (const b of G.bullets) {
      const bs = K.bulletSpr(b.col, b.r);
      const x = b.x - cx, y = b.y - cy;
      if (b.flame) { g.globalAlpha = Math.min(1, b.life * 5); g.drawImage(bs, Math.round(x - b.r), Math.round(y - b.r)); g.globalAlpha = 1; continue; }
      if (b.rot) {
        g.save(); g.translate(Math.round(x), Math.round(y)); g.rotate(b.ang);
        g.drawImage(bs, -b.r, -b.r); g.restore();
      } else g.drawImage(bs, Math.round(x - b.r), Math.round(y - b.r));
    }
    // 粒子
    for (const q of G.parts) {
      const a = q.life / q.max;
      if (q.ring) {
        g.globalAlpha = a * 0.8;
        g.strokeStyle = q.col; g.lineWidth = 2;
        g.beginPath(); g.arc(Math.round(q.x - cx), Math.round(q.y - cy), q.ring * (1 - a) + 2, 0, 6.283); g.stroke();
        continue;
      }
      g.globalAlpha = Math.min(1, a * 2);
      g.fillStyle = q.col;
      g.fillRect(Math.round(q.x - cx), Math.round(q.y - cy), q.s, q.s);
    }
    g.globalAlpha = 1;

    // ---------- 动态光照 ----------
    const lg = lightCtx;
    if (K.settings.light) {
      lg.globalCompositeOperation = 'source-over';
      lg.globalAlpha = 1;
      lg.fillStyle = K.rgb(L.biome.ambient);
      lg.fillRect(0, 0, V.w, V.h);
      lg.globalCompositeOperation = 'lighter';
      const add = (x, y, r, col, a) => {
        const gl = K.glow(col, r);
        lg.globalAlpha = a;
        lg.drawImage(gl, Math.round(x - cx - r), Math.round(y - cy - r));
      };
      for (const l of L.lights) {
        if (l.dead) continue;
        const tx = Math.floor(l.x / 16), ty = Math.floor(l.y / 16);
        if (!L.reveal[ty * L.w + tx]) continue;
        add(l.x, l.y, l.r * (0.93 + 0.07 * Math.sin(G.time * 11 + l.ph)), l.col, 1);
      }
      const p = G.player;
      if (p && !p.dead && G.state !== 'title') add(p.x, p.y - 4, 84, '#fff1d0', 1);
      if (L.portal) add(L.portal.x, L.portal.y, 60, '#d57ae0', 1);
      for (const b of G.bullets) add(b.x, b.y, 12 + b.r * 3, b.col, 0.75);
      for (const l of G.lights) add(l.x, l.y, l.r * (l.life / l.max), l.col, 1);
      lg.globalAlpha = 1;
      g.globalCompositeOperation = 'multiply';
      g.drawImage(lightCv, 0, 0);
      g.globalCompositeOperation = 'source-over';
    }
    // ---------- 泛光叠加 ----------
    g.globalCompositeOperation = 'lighter';
    for (const b of G.beams) {
      g.globalAlpha = (b.t / b.max) * 0.55;
      g.strokeStyle = b.col; g.lineWidth = 7;
      g.beginPath(); g.moveTo(b.x1 - cx, b.y1 - cy); g.lineTo(b.x2 - cx, b.y2 - cy); g.stroke();
    }
    for (const b of G.bullets) {
      const r = b.r * 3 + 5;
      g.globalAlpha = b.flame ? 0.25 : 0.5;
      g.drawImage(K.glow(b.col, r), Math.round(b.x - cx - r), Math.round(b.y - cy - r));
    }
    for (const l of G.lights) {
      const r = l.r * 0.45 * (l.life / l.max) + 3;
      g.globalAlpha = 0.32;
      g.drawImage(K.glow(l.col, r), Math.round(l.x - cx - r), Math.round(l.y - cy - r));
    }
    for (const q of G.parts) {
      if (!q.glow) continue;
      const r = q.s * 3 + 2;
      g.globalAlpha = Math.min(1, q.life / q.max) * 0.6;
      g.drawImage(K.glow(q.col, r), Math.round(q.x - cx - r), Math.round(q.y - cy - r));
    }
    for (const l of L.lights) {
      if (l.dead || l.wall) continue;
      const tx = Math.floor(l.x / 16), ty = Math.floor(l.y / 16);
      if (!L.reveal[ty * L.w + tx]) continue;
      const r = 14;
      g.globalAlpha = 0.45;
      g.drawImage(K.glow(l.col, r), Math.round(l.x - cx - r), Math.round(l.y - cy - r - 4));
    }
    for (const k of G.pickups) {
      if (k.type !== 'weapon') continue;
      const r = 12;
      g.globalAlpha = 0.5 + 0.2 * Math.sin(k.t * 5);
      g.drawImage(K.glow(K.RARITY[k.w.rar].color, r), Math.round(k.x - cx - r), Math.round(k.y - cy - r - 4));
    }
    if (L.portal) {
      const r = 30;
      g.globalAlpha = 0.6;
      g.drawImage(K.glow('#d57ae0', r), Math.round(L.portal.x - cx - r), Math.round(L.portal.y - cy - r));
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';

    // ---------- 文字（不受光照影响） ----------
    for (const s of L.shop) {
      if (s.sold) continue;
      const can = G.player && G.player.coins >= s.price;
      K.text(g, s.price, Math.round(s.x - cx), Math.round(s.y - cy - 22), can ? '#ffd95a' : '#d2434b', 1, 'center');
    }
    for (const t of G.texts) {
      g.globalAlpha = Math.min(1, t.life * 4);
      K.text(g, t.str, Math.round(t.x - cx), Math.round(t.y - cy), t.col, t.sc, 'center');
    }
    g.globalAlpha = 1;

    // 屏幕效果
    const p = G.player;
    g.drawImage(vigCv, 0, 0);
    if (p && !p.dead && p.hp <= 2 && G.state === 'play') {
      g.globalAlpha = 0.18 + 0.12 * Math.sin(G.time * 6);
      g.fillStyle = '#d2434b';
      g.fillRect(0, 0, V.w, 3); g.fillRect(0, V.h - 3, V.w, 3); g.fillRect(0, 0, 3, V.h); g.fillRect(V.w - 3, 0, 3, V.h);
      g.globalAlpha = 1;
    }
    if (G.flash > 0) { g.globalAlpha = Math.min(0.7, G.flash); g.fillStyle = '#ffffff'; g.fillRect(0, 0, V.w, V.h); g.globalAlpha = 1; }
    if (G.fade > 0) { g.globalAlpha = G.fade; g.fillStyle = '#07060c'; g.fillRect(0, 0, V.w, V.h); g.globalAlpha = 1; }
    if (G.state !== 'title') drawHUD(g);
  };
})();
