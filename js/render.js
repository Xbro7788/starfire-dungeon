/* 星烬骑士 - 渲染：32×32 美术像素 / 整数倍缩放 / 分层英雄 / 量化光照
   画布 backing = 逻辑视野 × K.RS；所有绘制都落在美术像素网格上，没有亚像素毛边 */
(function () {
  'use strict';
  const K = window.K, G = K.G, T = K.T, RS = K.RS;
  const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  const hash = (x, y) => {
    let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) ^ 0x5bf03635;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (h ^ (h >>> 16)) >>> 0;
  };

  // ---------- 绘制辅助 ----------
  function blit(g, s, x, y) { g.drawImage(s.c, K.snap(x), K.snap(y), s.lw, s.lh); }
  /** 底边中点 + 挤压拉伸；sx 为负时水平翻转 */
  function drawSpr(g, s, x, y, sx, sy) {
    const W = Math.max(1, Math.round(Math.abs(s.aw * sx))) / RS, H = Math.max(1, Math.round(s.ah * sy)) / RS;
    if (sx < 0) g.drawImage(s.c, K.snap(x + W / 2), K.snap(y - H), -W, H);
    else g.drawImage(s.c, K.snap(x - W / 2), K.snap(y - H), W, H);
  }

  // ---------- 程序化地砖（32×32 美术像素） ----------
  const tileCache = {};
  K.tiles = function (b) {
    if (tileCache[b.id]) return tileCache[b.id];
    const rng = K.mulberry(b.id.length * 7919 + b.floor[0].charCodeAt(1));
    const F = b.floor.map(K.hex), SP = b.speck.map(K.hex), BR = b.brick.map(K.hex), MO = K.hex(b.mortar), TP = b.top.map(K.hex);
    const A = 16 * RS;
    const mk = () => { const c = K.canvas(A, A); const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; };
    const R = (n) => (rng() * n) | 0;
    const floor = [], front = [], top = [];
    for (let v = 0; v < 6; v++) {
      const [c, g] = mk();
      g.fillStyle = K.rgb(F[0]); g.fillRect(0, 0, A, A);
      for (let i = 0; i < 56; i++) {
        g.fillStyle = K.rgb(rng() < 0.5 ? F[1] : F[2]);
        g.fillRect(R(A), R(A), 1 + (rng() < 0.3 ? 1 : 0), 1);
      }
      // 石板缝：右下暗、左上亮
      g.fillStyle = K.rgb(F[1], 0.7); g.fillRect(0, A - 1, A, 1); g.fillRect(A - 1, 0, 1, A);
      g.fillStyle = K.rgb(F[2], 0.45); g.fillRect(0, 0, A - 1, 1); g.fillRect(0, 0, 1, A - 1);
      if (v === 3) {
        g.fillStyle = K.rgb(SP[2], 0.75);
        g.fillRect(6 + R(12), 8 + R(12), 3, 2); g.fillRect(7 + R(12), 11 + R(8), 2, 1);
      } else if (v === 4) {
        g.fillStyle = K.rgb(SP[1]);
        let x = 5 + R(6), y = 5 + R(4);
        for (let i = 0; i < 13; i++) {
          g.fillRect(x, y, 1, 1);
          x = Math.min(A - 3, x + 1);
          if (rng() < 0.55) y = K.clamp(y + (rng() < 0.5 ? 1 : -1), 3, A - 4);
        }
        g.fillRect(9, 12 + R(8), 3, 1);
      } else if (v === 5) {
        g.fillStyle = K.rgb(SP[0], 0.9);
        for (let i = 0; i < 12; i++) g.fillRect(3 + R(A - 8), 3 + R(A - 8), 1 + R(2), 1);
      }
      floor.push(c);
    }
    const bh = A / 2, bw = A / 2;
    for (let v = 0; v < 3; v++) {
      const [c, g] = mk();
      g.fillStyle = K.rgb(MO); g.fillRect(0, 0, A, A);
      for (let row = 0; row < 2; row++) {
        for (let bx = -1; bx < 2; bx++) {
          const x = bx * bw + (row ? bw / 2 : 0), y = row * bh;
          g.fillStyle = K.rgb(BR[R(3)]);
          g.fillRect(x + 1, y + 1, bw - 1, bh - 3);
          g.fillStyle = K.rgb(BR[2], 0.75); g.fillRect(x + 1, y + 1, bw - 1, 1);
          g.fillStyle = K.rgb(BR[1], 0.85); g.fillRect(x + 1, y + bh - 3, bw - 1, 1);
          g.fillStyle = K.rgb(BR[0], 0.45); g.fillRect(x + bw - 1, y + 1, 1, bh - 3);
          for (let i = 0; i < 6; i++) {
            g.fillStyle = K.rgb(rng() < 0.5 ? BR[1] : BR[2], 0.55);
            g.fillRect(x + 2 + R(bw - 5), y + 3 + R(bh - 8), 1, 1);
          }
        }
      }
      g.fillStyle = K.rgb(BR[2]); g.fillRect(0, 0, A, 2);
      g.fillStyle = K.rgb(MO, 0.6); g.fillRect(0, A - 5, A, 5);
      front.push(c);
    }
    for (let v = 0; v < 2; v++) {
      const [c, g] = mk();
      g.fillStyle = K.rgb(TP[0]); g.fillRect(0, 0, A, A);
      for (let i = 0; i < 34; i++) {
        g.fillStyle = K.rgb(rng() < 0.5 ? TP[1] : TP[2]);
        g.fillRect(R(A), R(A), 1 + R(3), 1);
      }
      g.fillStyle = K.rgb(TP[2]); g.fillRect(0, A - 1, A, 1);
      top.push(c);
    }
    const gate = (vertical) => {
      const [c, g] = mk();
      g.fillStyle = 'rgba(12,10,20,0.92)'; g.fillRect(0, 0, A, A);
      const t = 2 * RS;
      const bar = (x, y, w, h) => {
        g.fillStyle = '#5a5872'; g.fillRect(x, y, w, h);
        g.fillStyle = '#a8abb5';
        if (vertical) g.fillRect(x, y, w, 2); else g.fillRect(x, y, 2, h);
      };
      for (let k = 0; k < 3; k++) {
        if (vertical) bar(0, 3 * RS + k * 5 * RS, A, t); else bar(3 * RS + k * 5 * RS, 0, t, A);
      }
      g.fillStyle = '#3d3a52';
      if (vertical) { g.fillRect(0, 0, 2 * RS, A); g.fillRect(A - 2 * RS, 0, 2 * RS, A); }
      else { g.fillRect(0, 0, A, 2 * RS); g.fillRect(0, A - 2 * RS, A, 2 * RS); }
      g.fillStyle = b.torch; g.fillRect(A / 2 - RS, A / 2 - RS, 2 * RS, 2 * RS);
      return c;
    };
    const sc = K.canvas(A, 6 * RS), sg = sc.getContext('2d');
    for (let i = 0; i < 6; i++) {
      sg.fillStyle = 'rgba(8,6,14,' + (0.5 - i * 0.085).toFixed(3) + ')';
      sg.fillRect(0, i * RS, A, RS);
    }
    return (tileCache[b.id] = { floor, front, top, gateH: gate(false), gateV: gate(true), shadow: sc });
  };

  // ---------- 子弹（美术像素精度） ----------
  const bulletCache = {};
  K.bulletSpr = function (col, r) {
    const key = col + '|' + r;
    if (bulletCache[key]) return bulletCache[key];
    const A = Math.max(2, Math.round(r * RS));
    const n = A * 2 + 1, c = K.canvas(n, n), g = c.getContext('2d');
    const rgb = K.hex(col);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const dx = x - A, dy = y - A, d2 = dx * dx + dy * dy;
        if (d2 > A * A + 0.8) continue;
        g.fillStyle = d2 <= (A - 1) * (A - 1) * 0.4 ? '#ffffff' : (d2 > A * A - 2.2 ? K.rgb(K.mix(rgb, [20, 18, 31], 0.35)) : col);
        g.fillRect(x, y, 1, 1);
      }
    }
    return (bulletCache[key] = c);
  };
  const brotCache = {};
  function bulletRot(col, r, ang) {
    let step = Math.round(ang / (Math.PI * 2) * 16) % 16;
    if (step < 0) step += 16;
    const key = col + '|' + r + '@' + step;
    let c = brotCache[key];
    if (c) return c;
    const base = K.bulletSpr(col, r), n = base.width, m = Math.ceil(n * 1.45) + 2;
    c = K.canvas(m, m);
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.translate(m / 2, m / 2);
    g.rotate(step / 16 * Math.PI * 2);
    g.drawImage(base, -n / 2, -n / 2);
    g.setTransform(1, 0, 0, 1, 0, 0);
    const img = g.getImageData(0, 0, m, m), d = img.data;
    for (let i = 0; i < d.length; i += 4) d[i + 3] = d[i + 3] > 110 ? 255 : 0;
    g.putImageData(img, 0, 0);
    brotCache[key] = c;
    return c;
  }

  // ---------- 预警圈图元（像素化椭圆环 + 有序抖动填充） ----------
  function ellRing(g, cx, cy, rx, ry, th) {
    const X = Math.round(cx * RS), Y = Math.round(cy * RS), RX = Math.max(1, Math.round(rx * RS)), RY = Math.max(1, Math.round(ry * RS));
    const T2 = Math.max(1, Math.round((th || 1) * RS));
    const steps = Math.max(16, Math.round((RX + RY) * 3.2));
    const o = (T2 - 1) >> 1;
    let px = -9999, py = -9999;
    for (let i = 0; i <= steps; i++) {
      const a = i / steps * 6.2832;
      const x = Math.round(X + Math.cos(a) * RX), y = Math.round(Y + Math.sin(a) * RY);
      if (x === px && y === py) continue;
      px = x; py = y;
      g.fillRect((x - o) / RS, (y - o) / RS, T2 / RS, T2 / RS);
    }
  }
  function ellDither(g, cx, cy, rx, ry, level) {
    const X = Math.round(cx * RS), Y = Math.round(cy * RS), RX = Math.max(1, Math.round(rx * RS)), RY = Math.max(1, Math.round(ry * RS));
    const step = 2;
    for (let dy = -RY; dy <= RY; dy += step) {
      const k = 1 - (dy * dy) / ((RY + 0.5) * (RY + 0.5));
      if (k <= 0) continue;
      const half = Math.round(RX * Math.sqrt(k));
      for (let dx = -half; dx <= half; dx += step) {
        const b = (BAYER4[(((Y + dy) >> 1) & 3) * 4 + (((X + dx) >> 1) & 3)] + 0.5) / 16;
        if (b < level) g.fillRect((X + dx) / RS, (Y + dy) / RS, step / RS, step / RS);
      }
    }
  }

  // ---------- 光照 / 暗角画布（美术像素精度） ----------
  let lightCv = null, lightCtx = null, vigCv = null, vigKey = '';
  function ensureCanvases() {
    const V = K.view, w = Math.max(2, Math.round(V.w * RS)), h = Math.max(2, Math.round(V.h * RS));
    if (!lightCv) { lightCv = K.canvas(w, h); lightCtx = lightCv.getContext('2d'); }
    if (lightCv.width !== w || lightCv.height !== h) { lightCv.width = w; lightCv.height = h; }
    const key = w + 'x' + h;
    if (vigKey !== key) {
      vigKey = key;
      vigCv = K.canvas(w, h);
      const g = vigCv.getContext('2d');
      const img = g.createImageData(w, h), d = img.data;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const dx = (x - w / 2) / (w / 2), dy = (y - h / 2) / (h / 2);
          const dist = Math.sqrt(dx * dx + dy * dy);
          const v = K.clamp((dist - 0.55) / 0.85, 0, 1);
          const q = Math.floor(v * 6 + (BAYER4[(y & 3) * 4 + (x & 3)] + 0.5) / 16) / 6;
          const i = (y * w + x) * 4;
          d[i] = 6; d[i + 1] = 4; d[i + 2] = 12; d[i + 3] = Math.round(q * 0.46 * 255);
        }
      }
      g.putImageData(img, 0, 0);
    }
  }

  // ---------- 武器（预旋转缓存精灵，朝左时自动翻转） ----------
  function drawWeapon(g, name, x, y, ang, recoil) {
    const s = K.rot(name, ang, Math.cos(ang) < 0);
    const ao = s.anchorOffset, rc = recoil || 0;
    K.draw(g, s, x - ao.x - Math.cos(ang) * rc, y - ao.y - Math.sin(ang) * rc);
  }
  function flameName(b) {
    return b.id === 'crypt' ? 'flameC' : b.id === 'magma' ? 'flameR' : b.id === 'star' ? 'flameS' : 'flame';
  }

  // ---------- 敌人 ----------
  function drawEnemy(g, e, cx, cy) {
    const def = e.def, fr = def.frames;
    const spr = fr.length > 1 ? fr[Math.floor(e.t * (def.fly ? 9 : 5)) % fr.length] : fr[0];
    const feetY = e.y + e.r - cy;
    const sx = e.x - cx, sy = feetY - e.z;
    if (e.hidden) {
      g.fillStyle = 'rgba(0,0,0,0.3)';
      K.pxEllipse(g, sx, feetY, e.r + 1, 2.5);
      K.drawB(g, K.S('chest0'), sx, feetY);
      return;
    }
    let alpha = 1, sc = e.elite ? 1.25 : 1;
    if (e.spawnT > 0) {
      const k = K.clamp(1 - e.spawnT / 0.6, 0, 1);
      alpha = 0.15 + k * 0.85; sc *= 0.4 + 0.6 * k;
      g.globalAlpha = 0.75 * (1 - k) + 0.2;
      g.fillStyle = def.col;
      ellRing(g, sx, e.y - cy, e.r + 6, (e.r + 6) * 0.75, 1.5);
      g.globalAlpha = 1;
    } else {
      g.fillStyle = 'rgba(0,0,0,0.3)';
      K.pxEllipse(g, sx, feetY - 1, e.r * (def.fly ? 0.7 : 1), 2.5);
      if (e.elite && e.affix) {
        g.globalAlpha = 0.6;
        g.fillStyle = e.affix.col;
        ellRing(g, sx, feetY - 1, e.r + 3, 4, 1);
        g.globalAlpha = 1;
      }
    }
    const s = K.S(spr, e.elite ? '_g' : '');
    const fx = (e.face < 0 ? -1 : 1) * e.sx * sc;
    g.globalAlpha = alpha;
    drawSpr(g, s, sx, sy, fx, e.sy * sc);
    if (e.flash > 0 || e.freeze > 0 || e.tele) {
      g.globalAlpha = alpha * (e.flash > 0 ? 0.85 : e.freeze > 0 ? 0.5 : 0.38);
      drawSpr(g, K.S(spr, '_w'), sx, sy, fx, e.sy * sc);
    }
    g.globalAlpha = 1;
    if (def.weapon && e.spawnT <= 0) drawWeapon(g, def.weapon, sx + e.face * 3, e.y - 3 - cy, e.aimA, 0);
    if (e.poison && e.spawnT <= 0) {
      g.fillStyle = '#9be05a';
      const ph = e.t * 9;
      K.artRect(g, sx + Math.cos(ph) * e.r * 0.6, sy - e.r * 1.6 - Math.abs(Math.sin(ph)) * 3, 1, 1);
      K.artRect(g, sx - Math.cos(ph * 1.3) * e.r * 0.6, sy - e.r * 1.9 - Math.abs(Math.cos(ph)) * 3, 1, 1);
    }
    if (e.slow > 0 && e.spawnT <= 0) {
      g.globalAlpha = 0.5;
      g.fillStyle = '#4fa4f4';
      ellRing(g, sx, sy - e.r, e.r + 1, e.r + 1, 1);
      g.globalAlpha = 1;
    }
  }

  // ---------- 英雄：头 / 躯干分层 + 程序化腿、披风、盔缨、眨眼 ----------
  const eyeCache = {};
  function eyeRects(clsId) {
    if (eyeCache[clsId]) return eyeCache[clsId];
    const H = K.HERO[clsId], out = [];
    if (H) {
      try {
        const s = K.S(H.head), col = K.PALRGB[H.eyeCol];
        const d = s.c.getContext('2d').getImageData(0, 0, s.aw, s.ah).data;
        for (let y = s.pad; y < s.ah - s.pad; y++) {
          let run = null;
          for (let x = s.pad; x <= s.aw - s.pad; x++) {
            const i = (y * s.aw + x) * 4;
            const hit = x < s.aw - s.pad && d[i + 3] > 200 &&
              Math.abs(d[i] - col[0]) < 12 && Math.abs(d[i + 1] - col[1]) < 12 && Math.abs(d[i + 2] - col[2]) < 12;
            if (hit) { if (!run) run = { x, y, w: 0, h: 1 }; run.w++; }
            else if (run) { out.push(run); run = null; }
          }
        }
      } catch (err) { /* 读不到像素时退化为不眨眼 */ }
    }
    return (eyeCache[clsId] = out);
  }

  function drawHero(g, p, cx, cy, noShadow, noWeapon) {
    if (p.dead) return;
    if (!noShadow && p.invuln > 0 && p.dashT <= 0 && p.hurtFlash <= 0 && Math.floor(G.time * 22) % 2 === 0) return;
    const H = K.HERO[p.cls.id] || K.HERO.knight;
    const px = p.x - cx, py = p.y + p.r - cy;
    if (!noShadow) {
      g.fillStyle = 'rgba(0,0,0,0.32)';
      K.pxEllipse(g, px, py - 1, 6, 2.5);
    }
    const mv = K.clamp(p.moveBlend || 0, 0, 1);
    const ph = (p.stepT || 0) * 1.5708;
    const sinA = Math.sin(ph), cosA = Math.cos(ph);
    const legLen = 8;
    const top = -(H.hipY + legLen);
    const hurt = p.squash > 0 ? Math.min(1, p.squash / 0.22) : 0;
    const dash = p.dashT > 0 ? 1 : 0;
    const sx = (1 - hurt * 0.16) * (1 - dash * 0.14);
    const sy = (1 - hurt * 0.16) * (1 + dash * 0.2);
    const ox = Math.round(px * RS), oy = Math.round(py * RS);
    const f = p.face < 0 ? -1 : 1;
    const idle = Math.sin(G.time * 3.2) > 0.4 ? 1 : 0;
    const bob = mv > 0.4 ? (Math.sin(ph * 2) > 0 ? -1 : 0) : idle;
    const leanX = Math.round((p.lean || 0) * 1.5);
    const aimDy = Math.sin(p.aim) < -0.55 ? -1 : (Math.sin(p.aim) > 0.65 ? 1 : 0);

    const put = (dx, dy, w, h, col) => {
      const W = Math.max(1, Math.round(w * sx)), Hh = Math.max(1, Math.round(h * sy));
      const X0 = Math.round(dx * sx), Y = Math.round(dy * sy);
      g.fillStyle = col;
      g.fillRect((f < 0 ? ox - X0 - W : ox + X0) / RS, (oy + Y) / RS, W / RS, Hh / RS);
    };
    const spr = (name, dx, dy, variant) => {
      const s = K.S(name, variant || '');
      const W = Math.max(1, Math.round(s.aw * sx)), Hh = Math.max(1, Math.round(s.ah * sy));
      const X0 = Math.round(dx * sx), Y = Math.round(dy * sy);
      if (f < 0) g.drawImage(s.c, (ox - X0) / RS, (oy + Y) / RS, -W / RS, Hh / RS);
      else g.drawImage(s.c, (ox + X0) / RS, (oy + Y) / RS, W / RS, Hh / RS);
    };

    // 披风：在身体后面，移动时向后飘
    if (H.cape) {
      const c = H.cape;
      for (let i = 0; i < c.len; i += 2) {
        const k = i / c.len;
        const sway = Math.round(-mv * 5 * k + Math.sin(G.time * 6.5 + i * 0.7) * (0.5 + mv * 1.4) * k);
        put(-17 + sway, top + c.y + i, 6, 2, K.PAL[c.cols[0]]);
        put(-13 + sway, top + c.y + i, 2, 2, K.PAL[c.cols[1]]);
      }
    }
    // 盔缨 / 帽尖
    if (H.plume) {
      const pl = H.plume;
      for (let i = 0; i < pl.len; i++) {
        const sway = Math.round(-mv * 2.2 * (i / pl.len) + Math.sin(G.time * 7 + i * 1.1) * (0.4 + mv * 0.9));
        put(pl.x - 2 - i + sway, top + pl.y - i + bob, 2, 2, K.PAL[pl.cols[i % pl.cols.length]]);
      }
    }
    // 腿：走动时交替抬起并前后摆
    const leg = (dx, lift, xoff) => {
      const x = dx + Math.round(xoff), h = legLen - Math.round(lift);
      put(x, -h, H.legW, Math.max(1, h - 2), K.PAL[H.legCol[1]]);
      put(x, -h, 1, Math.max(1, h - 2), K.PAL[H.legCol[0]]);
      put(x, -2, H.legW + 1, 2, K.PAL[H.bootCol[0]]);
      put(x + H.legW, -2, 1, 1, K.PAL[H.bootCol[1]]);
    };
    leg(-4, Math.max(0, sinA) * 3 * mv, -cosA * 2 * mv);
    leg(1, Math.max(0, -sinA) * 3 * mv, cosA * 2 * mv);

    const up = Math.sin(p.aim) < -0.25;
    const w0 = p.weapons[p.cur], w1 = p.dual ? p.weapons[1 - p.cur] : null;
    const handX = (H.hand.x + leanX) / RS, handY = (top + H.hand.y + bob) / RS;
    const hx = px + f * handX, hy = py + handY, bx = px - f * handX;
    const swinging = p.slashT > 0 || noWeapon;
    if (!swinging) {
      if (up && w0) drawWeapon(g, w0.d.spr, hx, hy, p.aim, p.recoil * 2);
      if (w1) drawWeapon(g, w1.d.spr, bx, hy, p.aim, p.recoil * 2);
    }
    spr(H.body, -16, top + H.bodyY + bob);
    spr(H.head, -16 + leanX, top + H.headY + bob + aimDy);
    if (p.blinkT < 0.11) {
      const eyes = eyeRects(p.cls.id);
      for (const r of eyes) put(-16 + leanX + r.x, top + H.headY + bob + aimDy + r.y, r.w, r.h, K.PAL[H.lidCol]);
    }
    if (p.hurtFlash > 0) {
      g.globalAlpha = 0.8;
      spr(H.body, -16, top + H.bodyY + bob, '_w');
      spr(H.head, -16 + leanX, top + H.headY + bob + aimDy, '_w');
      g.globalAlpha = 1;
    }
    if (!swinging) {
      if (!up && w0) drawWeapon(g, w0.d.spr, hx, hy, p.aim, p.recoil * 2);
      put(H.hand.x + leanX - 1, top + H.hand.y + bob - 1, 3, 3, K.PAL[H.bootCol[0]]);
      if (w1) put(-H.hand.x - 2, top + H.hand.y + bob - 1, 3, 3, K.PAL[H.bootCol[0]]);
    }
    if (p.skillT > 0) {
      g.globalAlpha = 0.45;
      K.drawGlow(g, H.glow, px, py - 10, 16);
      g.globalAlpha = 1;
    }
  }

  /** 给 UI 用的静态英雄立绘（职业卡 / 头像） */
  K.heroCanvas = function (clsId, scale) {
    const c = K.CLASSES.find((x) => x.id === clsId) || K.CLASSES[0];
    const W = 56, Hh = 56;
    const cv = K.canvas(W, Hh);
    const g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    const fake = {
      cls: c, x: W / 2 / RS, y: (Hh - 6) / RS - 5, r: 5, face: 1, aim: 0, moveBlend: 0, stepT: 0, blinkT: 9,
      squash: 0, dashT: 0, lean: 0, invuln: 0, hurtFlash: 0, recoil: 0, skillT: 0, dead: false, slashT: 0, dual: false,
      weapons: [{ d: K.WEAPONS[c.start] }], cur: 0
    };
    drawHero(g, fake, 0, 0, true, true);
    if (!scale || scale === 1) return cv;
    const out = K.canvas(W * scale, Hh * scale);
    const og = out.getContext('2d');
    og.imageSmoothingEnabled = false;
    og.drawImage(cv, 0, 0, W * scale, Hh * scale);
    return out;
  };

  // ---------- 掉落 ----------
  function drawPickup(g, k, cx, cy) {
    const x = k.x - cx, y = k.y - cy;
    const bobY = Math.round(Math.sin(k.t * 6) * 1.5 * RS) / RS;
    if (k.type === 'coin') K.draw(g, K.S(Math.floor(k.t * 8) % 2 ? 'coin1' : 'coin0'), x, y - bobY);
    else if (k.type === 'orb') K.draw(g, K.S('orb'), x, y - bobY);
    else if (k.type === 'heal') K.draw(g, K.S('potion'), x, y - bobY);
    else if (k.type === 'weapon') {
      g.fillStyle = 'rgba(0,0,0,0.3)';
      K.pxEllipse(g, x, y + 3, 6, 1.5);
      const ws = K.rot(k.w.d.spr, -0.5);
      K.draw(g, ws, x + ws.centerOffset.x, y - 4 - bobY + ws.centerOffset.y);
    } else if (k.type === 'perk') K.draw(g, K.S('ic_perk'), x, y - bobY);
  }

  // ---------- HUD ----------
  function drawHUD(g) {
    const p = G.player, V = K.view;
    if (!p) return;
    const hs = K.S('heart'), hh = K.S('heartH'), he = K.S('heartE');
    const n = Math.ceil(p.maxHp / 2);
    for (let i = 0; i < n; i++) {
      const full = p.hp >= (i + 1) * 2, half = !full && p.hp >= i * 2 + 1;
      blit(g, full ? hs : half ? hh : he, 4 + i * 10, 4);
    }
    const sh = K.S('shield'), se = K.S('shieldE');
    for (let i = 0; i < p.maxShield; i++) blit(g, i < p.shield ? sh : se, 4 + i * 8, 14);
    const ew = 46, ey = 24;
    g.fillStyle = '#14121f'; K.artRect(g, 4, ey, ew + 2, 6);
    g.fillStyle = '#27356e'; K.artRect(g, 5, ey + 1, ew, 4);
    const fill = Math.round(ew * K.clamp(p.energy / p.maxEnergy, 0, 1));
    g.fillStyle = '#4fa4f4'; K.artRect(g, 5, ey + 1, fill, 4);
    g.fillStyle = '#8fd3ff'; K.artRect(g, 5, ey + 1, fill, 1);
    g.fillStyle = '#14121f'; K.artRect(g, 4, ey + 7, ew + 2, 3);
    g.fillStyle = '#9a4bc2'; K.artRect(g, 5, ey + 8, Math.round(ew * K.clamp(p.xp / p.xpNext, 0, 1)), 1);
    blit(g, K.S('coin0'), 4, ey + 12);
    K.text(g, p.coins, 14, ey + 13, '#ffd95a');
    K.text(g, 'LV' + p.lvl, 5 + ew + 5, ey + 1, '#d57ae0');
    // 小地图
    const L = G.level, mx = V.w - 70, my = 4;
    g.fillStyle = 'rgba(20,18,31,0.6)';
    K.artRect(g, mx - 2, my - 2, 5 * 9 + 3, 3 * 7 + 3);
    for (const r of L.rooms) {
      const x = mx + r.gx * 9, y = my + r.gy * 7;
      if (r.visited) {
        g.fillStyle = r.type === 'boss' ? '#d2434b' : r.type === 'exit' ? '#d57ae0' : r.type === 'shop' ? '#ffd95a'
          : r.type === 'treasure' ? '#4fd3c4' : r.type === 'arena' ? '#f7a440' : r.type === 'shrine' ? '#8fd3ff'
          : (r === G.room && Math.floor(G.time * 4) % 2 ? '#f6f7fb' : '#8b8fa3');
        K.artRect(g, x, y, 7, 5);
      } else { g.fillStyle = '#3d3a52'; K.artRect(g, x + 1, y + 1, 5, 3); }
      for (const nb of r.nb) {
        if (nb.id < r.id) continue;
        g.fillStyle = '#5a5872';
        if (nb.gx > r.gx) K.artRect(g, x + 7, y + 2, 2, 1);
        else if (nb.gy > r.gy) K.artRect(g, x + 3, y + 5, 1, 2);
      }
    }
    // 武器栏
    const sx = Math.floor(V.w / 2) - 20, sy = V.h - 21;
    for (let i = 0; i < 2; i++) {
      const w = p.weapons[i], x = sx + i * 21;
      g.fillStyle = '#14121f'; K.artRect(g, x, sy, 19, 19);
      g.fillStyle = i === p.cur ? '#3d3a52' : '#221f2e'; K.artRect(g, x + 1, sy + 1, 17, 17);
      if (w) {
        const ws = K.S(w.d.spr);
        const sc = Math.min(1, 30 / ws.aw);
        const dw = Math.max(1, Math.round(ws.aw * sc)) / RS, dh = Math.max(1, Math.round(ws.ah * sc)) / RS;
        g.drawImage(ws.c, K.snap(x + (19 - dw) / 2), K.snap(sy + (19 - dh) / 2), dw, dh);
        if (w.rar > 0) { g.fillStyle = K.RARITY[w.rar].color; K.artRect(g, x + 1, sy + 17, 17, 1); }
      }
      if (i === p.cur) {
        g.fillStyle = '#f6f7fb';
        K.artRect(g, x, sy, 19, 1); K.artRect(g, x, sy, 1, 19); K.artRect(g, x + 18, sy, 1, 19); K.artRect(g, x, sy + 18, 19, 1);
      }
    }
  }

  // ---------- 主渲染 ----------
  K.render = function () {
    const g = K.ctx, V = K.view, L = G.level;
    g.setTransform(RS, 0, 0, RS, 0, 0);
    g.imageSmoothingEnabled = false;
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = '#07060c';
    g.fillRect(0, 0, V.w, V.h);
    if (!L) return;
    ensureCanvases();
    const shx = G.shake > 0 ? (Math.random() - 0.5) * G.shake * 1.6 : 0;
    const shy = G.shake > 0 ? (Math.random() - 0.5) * G.shake * 1.6 : 0;
    const cx = Math.round((G.cam.x + shx) * RS) / RS, cy = Math.round((G.cam.y + shy) * RS) / RS;
    const TL = K.tiles(L.biome);
    const x0 = Math.max(0, Math.floor(cx / 16)), y0 = Math.max(0, Math.floor(cy / 16));
    const x1 = Math.min(L.w - 1, Math.floor((cx + V.w) / 16)), y1 = Math.min(L.h - 1, Math.floor((cy + V.h) / 16));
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
          g.drawImage(arr[hash(tx, ty) % arr.length], px, py, 16, 16);
        } else {
          g.drawImage(TL.floor[hash(tx, ty) % TL.floor.length], px, py, 16, 16);
          if (t === T.DOOR) {
            const up = ty > 0 ? L.tiles[i - L.w] : T.VOID;
            g.drawImage(up === T.WALL ? TL.gateV : TL.gateH, px, py, 16, 16);
          } else if (ty > 0 && L.tiles[i - L.w] === T.WALL && L.reveal[i - L.w]) g.drawImage(TL.shadow, px, py, 16, 6);
        }
      }
    }
    // 地面痕迹
    for (const d of L.decals) {
      const x = d.x - cx, y = d.y - cy;
      if (x < -12 || y < -12 || x > V.w + 12 || y > V.h + 12) continue;
      g.globalAlpha = Math.min(1, d.life / 5) * (d.type === 'scorch' ? 0.55 : 0.7);
      g.fillStyle = d.col;
      for (let k = 0; k < 7; k++) {
        const rx = ((d.seed * (k + 3) * 37) % 15) - 7, ry = ((d.seed * (k + 7) * 53) % 9) - 4;
        const sz = 1 + ((d.seed + k * 7) % 3);
        K.artRect(g, x + rx, y + ry, sz, sz);
      }
    }
    g.globalAlpha = 1;
    // 预警圈
    for (const z of G.zones) {
      const k = 1 - z.t / z.dur;
      const x = z.x - cx, y = z.y - cy;
      g.fillStyle = z.col;
      g.globalAlpha = 0.16;
      ellDither(g, x, y, z.r, z.r * 0.75, 0.5);
      g.globalAlpha = 0.55 + 0.4 * k;
      ellRing(g, x, y, z.r, z.r * 0.75, 1);
      const r2 = z.r * (0.2 + 0.8 * k);
      g.globalAlpha = 0.85;
      ellRing(g, x, y, r2, r2 * 0.75, 1);
      g.globalAlpha = 1;
    }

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
        let name;
        if (o.type === 'chest') name = o.opened ? 'chest1' : 'chest0';
        else if (o.type === 'shrine') name = o.used ? 'shrineUsed' : 'shrine';
        else if (def.anim) name = def.spr + (Math.floor(o.t * 8) % 2);
        else name = def.spr;
        const bx = o.x - cx, by = o.y + 8 - cy;
        K.drawB(g, K.S(name), bx, by);
        if (o.flash > 0) { g.globalAlpha = 0.8; K.drawB(g, K.S(name, '_w'), bx, by); g.globalAlpha = 1; }
        if (o.type === 'shrine' && !o.used) {
          g.globalAlpha = 0.3 + 0.14 * Math.sin(G.time * 4);
          K.drawGlow(g, '#ffd95a', bx, by - 8, 14);
          g.globalAlpha = 1;
        }
      } else if (it.kind === 1) drawPickup(g, o, cx, cy);
      else if (it.kind === 2) drawEnemy(g, o, cx, cy);
      else if (it.kind === 3) drawHero(g, o, cx, cy, false);
      else {
        const rs = K.rot('portal', o.t * 1.6);
        const sc = 1.25 + Math.sin(o.t * 3) * 0.1;
        const dw = Math.max(1, Math.round(rs.aw * sc)) / RS, dh = Math.max(1, Math.round(rs.ah * sc)) / RS;
        g.drawImage(rs.c, K.snap(o.x - cx - dw / 2), K.snap(o.y - cy - dh / 2), dw, dh);
      }
    }
    // 墙上火把
    for (const l of L.lights) {
      if (!l.wall) continue;
      const tx = Math.floor(l.x / 16), ty = Math.floor(l.y / 16);
      if (!L.reveal[ty * L.w + tx]) continue;
      const x = l.x - cx, y = l.y - cy;
      g.fillStyle = '#3d3a52'; K.artRect(g, x - 1, y + 1, 3, 3);
      K.draw(g, K.S(fl + (Math.floor(G.time * 9 + l.ph) % 2)), x, y - 2);
    }
    // 商店货物
    for (const s of L.shop) {
      if (s.sold) continue;
      const name = s.kind === 'heal' ? 'potion' : s.kind === 'energy' ? 'orb' : s.kind === 'shield' ? 'shard' : s.kind === 'weapon' ? 'ic_gun' : 'ic_perk';
      const bobY = Math.round(Math.sin(G.time * 3 + s.x) * 1.5 * RS) / RS;
      K.drawB(g, K.S(name), s.x - cx, s.y - cy + 1 + bobY);
    }
    // 斩击
    for (const s of G.slashes) {
      const o = s.owner;
      const hx = (o ? o.x : s.x) - cx + s.face * 3, hy = (o ? o.y : s.y) - cy;
      const dir = s.face < 0 ? -1 : 1;
      const a0 = s.a - dir * s.arc / 2, a1 = s.a + dir * s.arc / 2;
      const t0 = 0.04, t1 = s.dur * 0.78;
      let u = (s.t - t0) / (t1 - t0);
      u = u < 0 ? 0 : u > 1 ? 1 : u;
      const cur = a0 - 0.35 * dir + (a1 - a0 + 0.35 * dir) * (1 - (1 - u) * (1 - u));
      const fade = 1 - Math.max(0, (s.t - t1) / (s.dur - t1));
      if (u > 0) {
        const col = s.foe ? '#ff6b8b' : '#f6f7fb';
        const lay = [[5, 0.18, col], [3, 0.4, col], [1, 0.9, '#ffffff']];
        for (const l of lay) {
          g.globalAlpha = l[1] * fade;
          g.fillStyle = l[2];
          K.pxArc(g, hx, hy, s.reach * 0.92, a0, cur, l[0]);
        }
      }
      g.globalAlpha = fade;
      drawWeapon(g, s.spr, hx, hy, cur, 0);
      g.globalAlpha = 1;
    }
    // 光束
    for (const b of G.beams) {
      const a = K.clamp(b.t / b.max, 0, 1);
      g.globalAlpha = a;
      g.fillStyle = b.col;
      if (b.zig) {
        const n = 5;
        let px0 = b.x1 - cx, py0 = b.y1 - cy;
        for (let i = 1; i <= n; i++) {
          const t = i / n;
          const nx = b.x1 + (b.x2 - b.x1) * t - cx + (i < n ? K.rnd(-4, 4) : 0);
          const ny = b.y1 + (b.y2 - b.y1) * t - cy + (i < n ? K.rnd(-4, 4) : 0);
          K.pxLine(g, px0, py0, nx, ny, 2);
          px0 = nx; py0 = ny;
        }
      } else {
        K.pxLine(g, b.x1 - cx, b.y1 - cy, b.x2 - cx, b.y2 - cy, 1.5);
        g.fillStyle = '#ffffff';
        K.pxLine(g, b.x1 - cx, b.y1 - cy, b.x2 - cx, b.y2 - cy, 0.5);
      }
      g.globalAlpha = 1;
    }
    // 子弹
    for (const b of G.bullets) {
      const x = b.x - cx, y = b.y - cy;
      if (b.flame) {
        g.globalAlpha = Math.min(1, b.life * 5);
        const c = K.bulletSpr(b.col, b.r), d = c.width / RS;
        g.drawImage(c, K.snap(x - d / 2), K.snap(y - d / 2), d, d);
        g.globalAlpha = 1;
        continue;
      }
      if (b.rot && b.spr) {
        const s = K.rot(b.spr, b.ang);
        K.draw(g, s, x, y);
      } else if (b.rot) {
        const c = bulletRot(b.col, b.r, b.ang), d = c.width / RS;
        g.drawImage(c, K.snap(x - d / 2), K.snap(y - d / 2), d, d);
      } else {
        const c = K.bulletSpr(b.col, b.r), d = c.width / RS;
        g.drawImage(c, K.snap(x - d / 2), K.snap(y - d / 2), d, d);
      }
    }
    // 粒子
    for (const q of G.parts) {
      const a = q.life / q.max;
      if (q.ring) {
        g.globalAlpha = a * 0.8;
        g.fillStyle = q.col;
        K.pxCircle(g, q.x - cx, q.y - cy, q.ring * (1 - a) + 2, 2);
        continue;
      }
      g.globalAlpha = Math.min(1, a * 2);
      g.fillStyle = q.col;
      K.artRect(g, q.x - cx, q.y - cy, q.s, q.s);
    }
    g.globalAlpha = 1;

    // ---------- 动态光照（美术像素精度，量化抖动光斑） ----------
    if (K.settings.light) {
      const lg = lightCtx, lw = lightCv.width, lh = lightCv.height;
      lg.setTransform(1, 0, 0, 1, 0, 0);
      lg.globalCompositeOperation = 'source-over';
      lg.globalAlpha = 1;
      lg.fillStyle = K.rgb(L.biome.ambient);
      lg.fillRect(0, 0, lw, lh);
      lg.globalCompositeOperation = 'lighter';
      const add = (x, y, r, col, a) => {
        const c = K.glow(col, r), R = (c.width - 1) / 2;
        lg.globalAlpha = a;
        lg.drawImage(c, Math.round((x - cx) * RS - R), Math.round((y - cy) * RS - R));
      };
      for (const l of L.lights) {
        if (l.dead) continue;
        const tx = Math.floor(l.x / 16), ty = Math.floor(l.y / 16);
        if (!L.reveal[ty * L.w + tx]) continue;
        add(l.x, l.y, l.r * (0.93 + 0.07 * Math.sin(G.time * 11 + l.ph)), l.col, 1);
      }
      const pl = G.player;
      if (pl && !pl.dead && G.state !== 'title') add(pl.x, pl.y - 4, 84, '#fff1d0', 1);
      if (L.portal) add(L.portal.x, L.portal.y, 60, '#d57ae0', 1);
      for (const b of G.bullets) add(b.x, b.y, 12 + b.r * 3, b.col, 0.75);
      for (const l of G.lights) add(l.x, l.y, l.r * (l.life / l.max), l.col, 1);
      lg.globalAlpha = 1;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'multiply';
      g.drawImage(lightCv, 0, 0);
      g.globalCompositeOperation = 'source-over';
      g.setTransform(RS, 0, 0, RS, 0, 0);
    }

    // ---------- 泛光叠加 ----------
    g.globalCompositeOperation = 'lighter';
    for (const b of G.beams) {
      g.globalAlpha = K.clamp(b.t / b.max, 0, 1) * 0.3;
      g.fillStyle = b.col;
      K.pxLine(g, b.x1 - cx, b.y1 - cy, b.x2 - cx, b.y2 - cy, 4);
    }
    for (const b of G.bullets) {
      g.globalAlpha = b.flame ? 0.22 : 0.45;
      K.drawGlow(g, b.col, b.x - cx, b.y - cy, b.r * 3 + 5);
    }
    for (const l of G.lights) {
      g.globalAlpha = 0.3;
      K.drawGlow(g, l.col, l.x - cx, l.y - cy, l.r * 0.45 * (l.life / l.max) + 3);
    }
    for (const q of G.parts) {
      if (!q.glow) continue;
      g.globalAlpha = Math.min(1, q.life / q.max) * 0.55;
      K.drawGlow(g, q.col, q.x - cx, q.y - cy, q.s * 3 + 2);
    }
    for (const l of L.lights) {
      if (l.dead || l.wall) continue;
      const tx = Math.floor(l.x / 16), ty = Math.floor(l.y / 16);
      if (!L.reveal[ty * L.w + tx]) continue;
      g.globalAlpha = 0.4;
      K.drawGlow(g, l.col, l.x - cx, l.y - cy - 4, 14);
    }
    for (const k of G.pickups) {
      if (k.type !== 'weapon') continue;
      g.globalAlpha = 0.45 + 0.2 * Math.sin(k.t * 5);
      K.drawGlow(g, K.RARITY[k.w.rar].color, k.x - cx, k.y - cy - 4, 12);
    }
    if (L.portal) {
      g.globalAlpha = 0.55;
      K.drawGlow(g, '#d57ae0', L.portal.x - cx, L.portal.y - cy, 30);
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';

    // ---------- 文字（不受光照影响） ----------
    for (const s of L.shop) {
      if (s.sold) continue;
      const price = K.shopPrice ? K.shopPrice(s) : s.price;
      const can = G.player && G.player.coins >= price;
      K.text(g, price, Math.round(s.x - cx), Math.round(s.y - cy - 22), can ? '#ffd95a' : '#d2434b', 1, 'center');
    }
    for (const t of G.texts) {
      g.globalAlpha = Math.min(1, t.life * 4);
      K.text(g, t.str, Math.round(t.x - cx), Math.round(t.y - cy), t.col, t.sc, 'center');
    }
    g.globalAlpha = 1;

    // 屏幕效果
    const p = G.player;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(vigCv, 0, 0);
    g.setTransform(RS, 0, 0, RS, 0, 0);
    if (p && !p.dead && p.hp <= 2 && G.state === 'play') {
      g.globalAlpha = 0.18 + 0.12 * Math.sin(G.time * 6);
      g.fillStyle = '#d2434b';
      K.artRect(g, 0, 0, V.w, 3); K.artRect(g, 0, V.h - 3, V.w, 3); K.artRect(g, 0, 0, 3, V.h); K.artRect(g, V.w - 3, 0, 3, V.h);
      g.globalAlpha = 1;
    }
    if (G.flash > 0) { g.globalAlpha = Math.min(0.7, G.flash); g.fillStyle = '#ffffff'; g.fillRect(0, 0, V.w, V.h); g.globalAlpha = 1; }
    if (G.fade > 0) { g.globalAlpha = G.fade; g.fillStyle = '#07060c'; g.fillRect(0, 0, V.w, V.h); g.globalAlpha = 1; }
    if (G.state !== 'title') drawHUD(g);
  };
})();
