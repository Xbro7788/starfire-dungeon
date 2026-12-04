/* 星烬骑士 - 基础工具与像素精灵系统（32×32 美术 / 16 逻辑像素） */
(function () {
  'use strict';
  const K = window.K = {};
  K.TILE = 16;          // 逻辑瓦片边长
  K.RS = 2;             // 美术像素 : 逻辑像素（全部精灵按 32×32 精度绘制）
  K.ART = {};
  K._S = {};

  K.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  K.lerp = (a, b, t) => a + (b - a) * t;
  K.rnd = (a, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
  K.rndi = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  K.pick = (a) => a[(Math.random() * a.length) | 0];
  K.chance = (p) => Math.random() < p;
  K.dist = (x1, y1, x2, y2) => Math.hypot(x2 - x1, y2 - y1);
  K.angDiff = (a, b) => {
    let d = (a - b) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  };
  K.shuffle = (a) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  };
  K.mulberry = (seed) => {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  K.hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  K.rgb = (c, a) => (a === undefined
    ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`
    : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`);
  K.mix = (c1, c2, t) => [K.lerp(c1[0], c2[0], t), K.lerp(c1[1], c2[1], t), K.lerp(c1[2], c2[2], t)];
  /** 逻辑坐标 → 对齐到美术像素网格（消除亚像素抖动） */
  K.snap = (v) => Math.round(v * K.RS) / K.RS;

  // ---------- 调色板 ----------
  const PAL = K.PAL = {
    k: '#14121f', K: '#2b2738', u: '#3a2a4a', d: '#3d3a52', s: '#5a5872', S: '#8b8fa3',
    w: '#c9cfe0', W: '#f6f7fb', e: '#6e6e6e', E: '#a8abb5',
    r: '#8f2d3c', R: '#d2434b', o: '#e8733a', O: '#f7a440', y: '#ffd95a', Y: '#fff2a6',
    g: '#2e6b3f', G: '#4faa4b', L: '#9be05a', t: '#1f5a5e', T: '#2fa089', c: '#4fd3c4', C: '#9af3ea',
    b: '#27356e', B: '#3b5dc9', a: '#4fa4f4', A: '#8fd3ff',
    p: '#5b2a6b', P: '#9a4bc2', m: '#d57ae0', M: '#ffb3e6',
    n: '#5a3a2a', N: '#8f5b34', h: '#c48a52', H: '#e8c58f', v: '#7a3b2e',
    x: '#3b2f2a', z: '#93a0b4', Z: '#dfe6f2', q: '#2c4a3e', Q: '#6b8f71'
  };
  const PALRGB = K.PALRGB = {};
  for (const key in PAL) PALRGB[key] = K.hex(PAL[key]);

  // ---------- 画布 ----------
  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  K.canvas = canvas;

  // ---------- 网格 → 像素 ----------
  /** 把字符网格栅格化；返回 {w,h,data,solid} */
  function raster(rows) {
    const h = rows.length;
    let w = 0;
    for (let i = 0; i < h; i++) w = Math.max(w, rows[i].length);
    const data = new Uint8ClampedArray(w * h * 4);
    const solid = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) {
      const row = rows[y];
      for (let x = 0; x < row.length; x++) {
        const ch = row[x];
        if (ch === '.' || ch === ' ') continue;
        const col = PALRGB[ch];
        if (!col) { console.warn('未知调色板字符', ch, '行', y); continue; }
        const i = (y * w + x) * 4;
        data[i] = col[0]; data[i + 1] = col[1]; data[i + 2] = col[2]; data[i + 3] = 255;
        solid[y * w + x] = 1;
      }
    }
    return { w, h, data, solid };
  }

  /** Scale2x / EPX：把 16×16 网格放大到 32×32，斜边变平滑而不是锯齿块 */
  function scale2x(rows) {
    const h = rows.length;
    let w = 0;
    for (let i = 0; i < h; i++) w = Math.max(w, rows[i].length);
    const g = (x, y) => (y < 0 || y >= h || x < 0 || x >= w ? '.' : (rows[y][x] || '.'));
    const out = [];
    for (let y = 0; y < h; y++) {
      let r1 = '', r2 = '';
      for (let x = 0; x < w; x++) {
        const P = g(x, y), A = g(x, y - 1), B = g(x + 1, y), C = g(x - 1, y), D = g(x, y + 1);
        let e1 = P, e2 = P, e3 = P, e4 = P;
        if (C === A && C !== D && A !== B) e1 = A;
        if (A === B && A !== C && B !== D) e2 = B;
        if (D === C && D !== B && C !== A) e3 = C;
        if (B === D && B !== A && D !== C) e4 = D;
        r1 += e1 + e2; r2 += e3 + e4;
      }
      out.push(r1, r2);
    }
    return out;
  }

  /** 自动体积感：左上受光提亮、右下背光压暗（只作用于暴露边缘，幅度克制） */
  function shade(px, amt) {
    const { w, h, data, solid } = px;
    const src = data.slice();
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : solid[y * w + x]);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!solid[y * w + x]) continue;
        const i = (y * w + x) * 4;
        const lum = src[i] * 0.3 + src[i + 1] * 0.59 + src[i + 2] * 0.11;
        if (lum < 46) continue;                     // 已经很暗的像素（眼、缝）不再动
        const up = at(x, y - 1), lf = at(x - 1, y), dn = at(x, y + 1), rt = at(x + 1, y);
        let k = 0;
        if (!up && !lf) k = amt * 1.5;
        else if (!up || !lf) k = amt;
        else if (!dn && !rt) k = -amt * 1.3;
        else if (!dn || !rt) k = -amt * 0.8;
        if (k > 0) {
          if (lum > 225) continue;
          data[i] = src[i] + (255 - src[i]) * k;
          data[i + 1] = src[i + 1] + (255 - src[i + 1]) * k;
          data[i + 2] = src[i + 2] + (255 - src[i + 2]) * k;
        } else if (k < 0) {
          const t = -k;
          data[i] = src[i] * (1 - t) + 20 * t;
          data[i + 1] = src[i + 1] * (1 - t) + 18 * t;
          data[i + 2] = src[i + 2] * (1 - t) + 31 * t;
        }
      }
    }
  }

  /** 描边 + 输出精灵。rows 已是美术分辨率网格 */
  function buildSprite(rows, opt) {
    opt = opt || {};
    const px = raster(rows);
    if (opt.shade !== false) shade(px, opt.shadeAmt === undefined ? 0.17 : opt.shadeAmt);
    const pad = opt.noOutline ? 0 : 1;
    const cw = px.w + pad * 2, ch = px.h + pad * 2;
    const fill = canvas(cw, ch);
    const fg = fill.getContext('2d');
    const fi = fg.createImageData(cw, ch);
    // 透明处保持 0
    for (let y = 0; y < px.h; y++) {
      for (let x = 0; x < px.w; x++) {
        const si = (y * px.w + x) * 4, di = ((y + pad) * cw + x + pad) * 4;
        if (!px.solid[y * px.w + x]) { fi.data[di + 3] = 0; continue; }
        fi.data[di] = px.data[si]; fi.data[di + 1] = px.data[si + 1]; fi.data[di + 2] = px.data[si + 2]; fi.data[di + 3] = 255;
      }
    }
    fg.putImageData(fi, 0, 0);
    let c = fill;
    if (pad) {
      c = canvas(cw, ch);
      const g = c.getContext('2d');
      const img = g.createImageData(cw, ch);
      img.data.set(fi.data);
      const oc = K.PALRGB[opt.outline || 'k'] || K.hex(opt.outline || '#14121f');
      const solid = new Uint8Array(cw * ch);
      for (let i = 0; i < cw * ch; i++) solid[i] = img.data[i * 4 + 3] ? 1 : 0;
      for (let y = 0; y < ch; y++) {
        for (let x = 0; x < cw; x++) {
          if (solid[y * cw + x]) continue;
          const up = y > 0 && solid[(y - 1) * cw + x], dn = y < ch - 1 && solid[(y + 1) * cw + x];
          const lf = x > 0 && solid[y * cw + x - 1], rt = x < cw - 1 && solid[y * cw + x + 1];
          if (up || dn || lf || rt) {
            const i = (y * cw + x) * 4;
            img.data[i] = oc[0]; img.data[i + 1] = oc[1]; img.data[i + 2] = oc[2]; img.data[i + 3] = 255;
          }
        }
      }
      g.putImageData(img, 0, 0);
    }
    const baseW = opt.native ? px.w / K.RS : px.w;   // 逻辑宽高
    const baseH = opt.native ? px.h / K.RS : px.h;
    const ax = opt.ax !== undefined ? opt.ax : baseW / 2;
    const ay = opt.ay !== undefined ? opt.ay : baseH / 2;
    return {
      c, fill, aw: cw, ah: ch,
      lw: cw / K.RS, lh: ch / K.RS,
      w: baseW, h: baseH,
      ox: (pad + ax * K.RS) / K.RS, oy: (pad + ay * K.RS) / K.RS,
      ax, ay, pad
    };
  }

  K.defArt = function (name, rows, opt) { K.ART[name] = { rows, opt: opt || {} }; };

  /** 取精灵；variant: '' | '_f' 水平翻转 | '_w' 纯白剪影 | '_g' 金色描边 | '_o' 冰蓝描边 */
  K.S = function (name, variant) {
    const key = name + (variant || '');
    let s = K._S[key];
    if (s) return s;
    const a = K.ART[name];
    if (!a) {
      console.warn('缺少精灵', name);
      if (name !== 'missing') {
        if (!K.ART.missing) K.defArt('missing', ['MMMMMMMM', 'MkkkkkkM', 'MkMMMMkM', 'MkMMMMkM', 'MkMMMMkM', 'MkMMMMkM', 'MkkkkkkM', 'MMMMMMMM']);
        return K.S('missing');
      }
      return null;
    }
    const v = variant || '';
    const o = a.opt;
    if (v === '_g') s = buildSprite(scale2xIf(o, a.rows), Object.assign({}, o, { outline: 'y' }));
    else if (v === '_o') s = buildSprite(scale2xIf(o, a.rows), Object.assign({}, o, { outline: 'C' }));
    else s = buildSprite(scale2xIf(o, a.rows), o);
    if (v === '_f') s = flipH(s);
    else if (v === '_w') s = whiteOf(s);
    K._S[key] = s;
    return s;
  };
  function scale2xIf(opt, rows) { return opt.native ? rows : scale2x(rows); }

  function flipH(s) {
    const c = canvas(s.aw, s.ah);
    const g = c.getContext('2d');
    g.translate(s.aw, 0); g.scale(-1, 1);
    g.drawImage(s.c, 0, 0);
    const f = canvas(s.aw, s.ah);
    const fg = f.getContext('2d');
    fg.translate(s.aw, 0); fg.scale(-1, 1);
    fg.drawImage(s.fill, 0, 0);
    return Object.assign({}, s, { c, fill: f, ox: s.lw - s.ox });
  }
  function whiteOf(s) {
    const c = canvas(s.aw, s.ah);
    const g = c.getContext('2d');
    g.drawImage(s.c, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#fff'; g.fillRect(0, 0, s.aw, s.ah);
    return Object.assign({}, s, { c });
  }

  // ---------- 绘制 ----------
  /** 以锚点绘制（默认锚点为精灵中心） */
  K.draw = function (g, s, x, y) {
    g.drawImage(s.c, K.snap(x - s.ox), K.snap(y - s.oy), s.lw, s.lh);
  };
  /** 以底边中点绘制（角色 / 敌人 / 物件） */
  K.drawB = function (g, s, x, y) {
    g.drawImage(s.c, K.snap(x - s.lw / 2), K.snap(y - s.lh), s.lw, s.lh);
  };
  /** 底边中点 + 挤压拉伸（sx,sy 为 1 时等同 drawB） */
  K.drawSquash = function (g, s, x, y, sx, sy) {
    const dw = Math.max(1, Math.round(s.aw * sx)) / K.RS, dh = Math.max(1, Math.round(s.ah * sy)) / K.RS;
    g.drawImage(s.c, K.snap(x - dw / 2), K.snap(y - dh), dw, dh);
  };

  // ---------- 预旋转精灵（武器 / 弹体）：4× 超采样旋转后重新描边，边缘干净 ----------
  const rotCache = {};
  const ROT_STEPS = 48;
  K.rot = function (name, ang, flip) {
    let step = Math.round(ang / (Math.PI * 2) * ROT_STEPS) % ROT_STEPS;
    if (step < 0) step += ROT_STEPS;
    const key = name + '@' + step + (flip ? 'f' : '');
    let s = rotCache[key];
    if (s) return s;
    const base = K.S(name);
    const a = step / ROT_STEPS * Math.PI * 2;
    const R = 4;
    // 以锚点为旋转中心：锚点恒落在输出画布正中，旋转后不裁切、不拉伸
    const axp = base.pad + base.ax * K.RS, ayp = base.pad + base.ay * K.RS;
    const far = Math.max(Math.hypot(axp, ayp), Math.hypot(base.aw - axp, ayp),
      Math.hypot(axp, base.ah - ayp), Math.hypot(base.aw - axp, base.ah - ayp));
    const half = Math.ceil(far) + 1;
    const size = half * 2;
    const big = canvas(size * R, size * R);
    const bg = big.getContext('2d');
    bg.imageSmoothingEnabled = true;
    bg.translate(big.width / 2, big.height / 2);
    bg.rotate(a);
    if (flip) bg.scale(1, -1);
    bg.drawImage(base.fill, -axp * R, -ayp * R, base.aw * R, base.ah * R);
    const out = canvas(size, size);
    const og = out.getContext('2d');
    og.imageSmoothingEnabled = true;
    og.drawImage(big, 0, 0, size * R, size * R, 0, 0, size, size);
    // 阈值化 alpha，去掉半透明毛边
    const img = og.getImageData(0, 0, size, size), d = img.data;
    for (let i = 0; i < d.length; i += 4) d[i + 3] = d[i + 3] > 110 ? 255 : 0;
    og.putImageData(img, 0, 0);
    s = outlineCanvas(out, base.pad ? (K.ART[name].opt.outline || 'k') : null);
    s.ox = s.lw / 2; s.oy = s.lh / 2;
    s.anchorOffset = { x: 0, y: 0 };
    s.size = size; s.far = far;
    // 精灵几何中心相对锚点的偏移（旋转后），给需要居中摆放的地方用
    const fx = base.aw / 2 - axp, fy = (base.ah / 2 - ayp) * (flip ? -1 : 1);
    const ca = Math.cos(a), sa = Math.sin(a);
    s.centerOffset = { x: (fx * ca - fy * sa) / K.RS, y: (fx * sa + fy * ca) / K.RS };
    rotCache[key] = s;
    return s;
  };

  function outlineCanvas(src, outlineChar) {
    const w = src.width, h = src.height;
    if (!outlineChar) return { c: src, fill: src, aw: w, ah: h, lw: w / K.RS, lh: h / K.RS, pad: 0 };
    const c = canvas(w, h);
    const g = c.getContext('2d');
    g.drawImage(src, 0, 0);
    const img = g.getImageData(0, 0, w, h), d = img.data;
    const solid = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) solid[i] = d[i * 4 + 3] ? 1 : 0;
    const oc = K.PALRGB[outlineChar] || K.hex('#14121f');
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (solid[y * w + x]) continue;
        const up = y > 0 && solid[(y - 1) * w + x], dn = y < h - 1 && solid[(y + 1) * w + x];
        const lf = x > 0 && solid[y * w + x - 1], rt = x < w - 1 && solid[y * w + x + 1];
        if (up || dn || lf || rt) {
          const i = (y * w + x) * 4;
          d[i] = oc[0]; d[i + 1] = oc[1]; d[i + 2] = oc[2]; d[i + 3] = 255;
        }
      }
    }
    g.putImageData(img, 0, 0);
    return { c, fill: src, aw: w, ah: h, lw: w / K.RS, lh: h / K.RS, pad: 1 };
  }

  // ---------- 像素图元（按美术像素绘制，线条不再带抗锯齿毛边） ----------
  function artRect(g, x, y, w, h) {
    const R = K.RS;
    g.fillRect(Math.round(x * R) / R, Math.round(y * R) / R, Math.max(1, Math.round(w * R)) / R, Math.max(1, Math.round(h * R)) / R);
  }
  K.artRect = artRect;
  /** Bresenham 像素线；w 为美术像素粗细 */
  K.pxLine = function (g, x1, y1, x2, y2, w) {
    const R = K.RS;
    let ax = Math.round(x1 * R), ay = Math.round(y1 * R), bx = Math.round(x2 * R), by = Math.round(y2 * R);
    const th = Math.max(1, Math.round((w || 1) * R));
    const dx = Math.abs(bx - ax), dy = -Math.abs(by - ay), sx = ax < bx ? 1 : -1, sy = ay < by ? 1 : -1;
    let err = dx + dy, n = 0;
    const o = (th - 1) >> 1;
    while (n++ < 4000) {
      g.fillRect((ax - o) / R, (ay - o) / R, th / R, th / R);
      if (ax === bx && ay === by) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; ax += sx; }
      if (e2 <= dx) { err += dx; ay += sy; }
    }
  };
  /** 像素圆环 */
  K.pxCircle = function (g, cx, cy, r, w) {
    const R = K.RS;
    const X = Math.round(cx * R), Y = Math.round(cy * R), RR = Math.max(1, Math.round(r * R));
    const th = Math.max(1, Math.round((w || 1) * R));
    const steps = Math.max(8, Math.round(RR * 6.5));
    let px = 0, py = 0;
    for (let i = 0; i <= steps; i++) {
      const a = i / steps * Math.PI * 2;
      const x = Math.round(X + Math.cos(a) * RR), y = Math.round(Y + Math.sin(a) * RR);
      if (x === px && y === py) continue;
      px = x; py = y;
      g.fillRect((x - ((th - 1) >> 1)) / R, (y - ((th - 1) >> 1)) / R, th / R, th / R);
    }
  };
  /** 像素圆弧（用于斩击） */
  K.pxArc = function (g, cx, cy, r, a0, a1, w) {
    const R = K.RS;
    const X = Math.round(cx * R), Y = Math.round(cy * R), RR = Math.max(1, Math.round(r * R));
    const th = Math.max(1, Math.round((w || 1) * R));
    let span = a1 - a0;
    const steps = Math.max(6, Math.round(Math.abs(span) * RR * 0.9));
    const o = (th - 1) >> 1;
    let px = -9999, py = -9999;
    for (let i = 0; i <= steps; i++) {
      const a = a0 + span * (i / steps);
      const x = Math.round(X + Math.cos(a) * RR), y = Math.round(Y + Math.sin(a) * RR);
      if (x === px && y === py) continue;
      px = x; py = y;
      g.fillRect((x - o) / R, (y - o) / R, th / R, th / R);
    }
  };
  /** 像素实心椭圆（阴影） */
  K.pxEllipse = function (g, cx, cy, rx, ry) {
    const R = K.RS;
    const X = Math.round(cx * R), Y = Math.round(cy * R), RX = Math.max(1, Math.round(rx * R)), RY = Math.max(1, Math.round(ry * R));
    for (let dy = -RY; dy <= RY; dy++) {
      const k = 1 - (dy * dy) / ((RY + 0.5) * (RY + 0.5));
      if (k <= 0) continue;
      const half = Math.round(RX * Math.sqrt(k));
      g.fillRect((X - half) / R, (Y + dy) / R, (half * 2 + 1) / R, 1 / R);
    }
  };

  // ---------- 量化光斑（分级 + 有序抖动，和像素画风统一） ----------
  const glowCache = new Map();
  const BAYER = [0, 2, 3, 1];
  K.glow = function (color, r) {
    const R = Math.max(2, Math.round(r * K.RS));
    const key = color + '|' + R;
    let c = glowCache.get(key);
    if (c) return c;
    const n = R * 2 + 1;
    c = canvas(n, n);
    const g = c.getContext('2d');
    const img = g.createImageData(n, n), d = img.data;
    const col = K.hex(color);
    const BANDS = 8;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const dx = x - R, dy = y - R, dist = Math.sqrt(dx * dx + dy * dy) / R;
        if (dist > 1) continue;
        const jit = (BAYER[(y & 1) * 2 + (x & 1)] + 0.5) / 4 - 0.5;
        const v = 1 - dist;
        const q = Math.floor(v * BANDS + 0.5 + jit * 0.85);
        if (q <= 0) continue;
        const i = (y * n + x) * 4;
        d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2];
        d[i + 3] = Math.min(255, Math.round(q / BANDS * 255));
      }
    }
    g.putImageData(img, 0, 0);
    if (glowCache.size > 500) glowCache.clear();
    glowCache.set(key, c);
    return c;
  };
  /** 以逻辑半径 r 绘制光斑 */
  K.drawGlow = function (g, color, x, y, r) {
    const c = K.glow(color, r);
    const d = (c.width) / K.RS;
    g.drawImage(c, K.snap(x - d / 2), K.snap(y - d / 2), d, d);
  };

  // ---------- 3x5 像素字体 ----------
  const F = {
    '0': '111101101101111', '1': '010110010010111', '2': '111001111100111', '3': '111001111001111',
    '4': '101101111001001', '5': '111100111001111', '6': '111100111101111', '7': '111001001001001',
    '8': '111101111101111', '9': '111101111001111', '+': '000010111010000', '-': '000000111000000',
    'x': '000101010101000', '.': '000000000000010', '/': '001001010100100', '%': '101001010100101',
    ':': '000010000010000', '!': '010010010000010', ' ': '000000000000000',
    A: '111101111101101', B: '110101110101110', C: '111100100100111', D: '110101101101110',
    E: '111100111100111', F: '111100111100100', G: '111100101101111', H: '101101111101101',
    I: '111010010010111', J: '001001001101111', K: '101101110101101', L: '100100100100111',
    M: '101111111101101', N: '111101101101101', O: '111101101101111', P: '111101111100100',
    Q: '111101101111001', R: '111101110101101', S: '111100111001111', T: '111010010010010',
    U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '111101010101101',
    Y: '101101010010010', Z: '111001010100111'
  };
  K.textWidth = (str, sc) => str.length * 4 * (sc || 1) - (sc || 1);
  /** 像素字：左对齐；sc 缩放；带 1px 暗影 */
  K.text = function (g, str, x, y, color, sc, align) {
    sc = sc || 1;
    str = String(str).toUpperCase();
    const w = K.textWidth(str, sc);
    if (align === 'center') x -= w / 2;
    else if (align === 'right') x -= w;
    x = Math.round(x); y = Math.round(y);
    const pass = (ox, oy, col) => {
      g.fillStyle = col;
      for (let i = 0; i < str.length; i++) {
        const gl = F[str[i]];
        if (!gl) continue;
        for (let r = 0; r < 5; r++) {
          for (let q = 0; q < 3; q++) {
            if (gl[r * 3 + q] === '1') g.fillRect(x + ox + (i * 4 + q) * sc, y + oy + r * sc, sc, sc);
          }
        }
      }
    };
    pass(sc, sc, '#14121f');
    pass(0, 0, color || '#f6f7fb');
  };

  // ---------- 摇杆向量（纯函数，便于测试） ----------
  /**
   * 触屏摇杆：把手指相对摇杆中心的偏移换成移动向量。
   * - 方向永远取真实方向；幅度只取决于“离死区多远”，手指滑出半径也不会变慢
   * - once 超过 62% 即锁定满速，直到回落到 42% 以下才解除（避免走着走着忽快忽慢）
   */
  K.joyVec = function (dx, dy, maxR, state) {
    const d = Math.hypot(dx, dy);
    const st = state || {};
    if (d < 1e-4) { st.locked = false; return { x: 0, y: 0, d: 0 }; }
    const dead = maxR * 0.14;
    if (d <= dead) { st.locked = false; return { x: 0, y: 0, d }; }
    if (d >= maxR * 0.62) st.locked = true;
    else if (d < maxR * 0.42) st.locked = false;
    const mag = st.locked ? 1 : K.clamp((d - dead) / (maxR * 0.62 - dead), 0.45, 1);
    return { x: dx / d * mag, y: dy / d * mag, d };
  };
})();
