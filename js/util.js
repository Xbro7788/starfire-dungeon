/* 星烬骑士 - 基础工具与像素精灵系统 */
(function () {
  'use strict';
  const K = window.K = {};
  K.TILE = 16;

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

  // ---------- 调色板 ----------
  const PAL = K.PAL = {
    k: '#14121f', K: '#2b2738', u: '#3a2a4a', d: '#3d3a52', s: '#5a5872', S: '#8b8fa3',
    w: '#c9cfe0', W: '#f6f7fb', e: '#6e6e6e', E: '#a8abb5',
    r: '#8f2d3c', R: '#d2434b', o: '#e8733a', O: '#f7a440', y: '#ffd95a', Y: '#fff2a6',
    g: '#2e6b3f', G: '#4faa4b', L: '#9be05a', t: '#1f5a5e', T: '#2fa089', c: '#4fd3c4', C: '#9af3ea',
    b: '#27356e', B: '#3b5dc9', a: '#4fa4f4', A: '#8fd3ff',
    p: '#5b2a6b', P: '#9a4bc2', m: '#d57ae0', M: '#ffb3e6',
    n: '#5a3a2a', N: '#8f5b34', h: '#c48a52', H: '#e8c58f', v: '#7a3b2e'
  };
  const PALRGB = K.PALRGB = {};
  for (const key in PAL) PALRGB[key] = K.hex(PAL[key]);

  // ---------- 精灵构建 ----------
  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  K.canvas = canvas;

  /** rows: 字符串数组；opt: {noOutline, outline:'k', ax, ay} 返回 {c,w,h,ox,oy} */
  K.makeSprite = function (rows, opt) {
    opt = opt || {};
    const h = rows.length;
    let w = 0;
    for (let i = 0; i < h; i++) w = Math.max(w, rows[i].length);
    const pad = opt.noOutline ? 0 : 1;
    const cw = w + pad * 2, ch = h + pad * 2;
    const c = canvas(cw, ch);
    const g = c.getContext('2d');
    const img = g.createImageData(cw, ch);
    const d = img.data;
    const solid = new Uint8Array(cw * ch);
    const oc = K.PALRGB[opt.outline || 'k'];
    const put = (x, y, col) => {
      const i = (y * cw + x) * 4;
      d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255;
      solid[y * cw + x] = 1;
    };
    for (let y = 0; y < h; y++) {
      const row = rows[y];
      for (let x = 0; x < row.length; x++) {
        const ch2 = row[x];
        if (ch2 === '.' || ch2 === ' ') continue;
        const col = PALRGB[ch2];
        if (!col) { console.warn('未知调色板字符', ch2, '行', y); continue; }
        put(x + pad, y + pad, col);
      }
    }
    if (pad) {
      const src = solid.slice();
      for (let y = 0; y < ch; y++) {
        for (let x = 0; x < cw; x++) {
          if (src[y * cw + x]) continue;
          const up = y > 0 && src[(y - 1) * cw + x];
          const dn = y < ch - 1 && src[(y + 1) * cw + x];
          const lf = x > 0 && src[y * cw + x - 1];
          const rt = x < cw - 1 && src[y * cw + x + 1];
          if (up || dn || lf || rt) put(x, y, oc);
        }
      }
    }
    g.putImageData(img, 0, 0);
    return {
      c, w, h, ox: pad + (opt.ax !== undefined ? opt.ax : w / 2), oy: pad + (opt.ay !== undefined ? opt.ay : h / 2),
      ax: opt.ax, ay: opt.ay
    };
  };

  K.ART = {};
  K._S = {};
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
    if (v === '_g') s = K.makeSprite(a.rows, Object.assign({}, a.opt, { outline: 'y' }));
    else if (v === '_o') s = K.makeSprite(a.rows, Object.assign({}, a.opt, { outline: 'C' }));
    else s = K.makeSprite(a.rows, a.opt);
    if (v === '_f') s = flipH(s);
    else if (v === '_w') s = whiteOf(s);
    K._S[key] = s;
    return s;
  };

  function flipH(s) {
    const c = canvas(s.c.width, s.c.height);
    const g = c.getContext('2d');
    g.translate(c.width, 0); g.scale(-1, 1);
    g.drawImage(s.c, 0, 0);
    return Object.assign({}, s, { c, ox: c.width - s.ox });
  }
  function whiteOf(s) {
    const c = canvas(s.c.width, s.c.height);
    const g = c.getContext('2d');
    g.drawImage(s.c, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    return Object.assign({}, s, { c });
  }

  /** 以锚点绘制（默认锚点为精灵中心） */
  K.draw = function (g, s, x, y) {
    g.drawImage(s.c, Math.round(x - s.ox), Math.round(y - s.oy));
  };

  // ---------- 径向光斑缓存 ----------
  const glowCache = new Map();
  K.glow = function (color, r) {
    r = Math.max(2, Math.round(r));
    const key = color + '|' + r;
    let c = glowCache.get(key);
    if (c) return c;
    c = canvas(r * 2, r * 2);
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(r, r, 0, r, r, r);
    const col = K.hex(color);
    gr.addColorStop(0, K.rgb(col, 1));
    gr.addColorStop(0.35, K.rgb(col, 0.55));
    gr.addColorStop(1, K.rgb(col, 0));
    g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2);
    if (glowCache.size > 400) glowCache.clear();
    glowCache.set(key, c);
    return c;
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
    U: '101101101101111', V: '101101101101010', W: '101101111111101', X: '101101010101101',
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
})();
