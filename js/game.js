/* 星烬骑士 - 启动 / 布局 / 主循环 / 存档 */
(function () {
  'use strict';
  const K = window.K, G = K.G;

  K.settings = { mus: 0.6, sfx: 0.8, light: true, shake: true, vib: true };
  K.view = { x: 0, y: 0, w: 320, h: 180, scale: 4 };
  const SAVE_KEY = 'starfire_knight_v1';
  K.save = { best: 0, kills: 0, runs: 0, wins: 0 };
  K.persist = function () {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify({ save: K.save, settings: K.settings })); } catch (e) { /* 忽略 */ }
  };
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
      if (s) { Object.assign(K.save, s.save || {}); Object.assign(K.settings, s.settings || {}); }
    } catch (e) { /* 忽略 */ }
  }
  const LEVELS = () => K.BIOMES.length * 3;

  // ---------- 布局：强制横屏 + 整数倍设备像素缩放（彻底消除毛刺） ----------
  const cv = document.getElementById('game');
  K.canvasEl = cv;
  const MIN_W = 310, MIN_H = 175, MAX_W = 480, MAX_H = 270;
  function layout() {
    const W = window.innerWidth, H = window.innerHeight;
    const portrait = H > W * 1.05;
    document.body.classList.toggle('portrait', portrait);
    const RS = K.RS;
    const gw = W, gh = H;
    // s = 每个美术像素占多少设备像素（整数）
    let s = Math.floor(Math.min(gw / (MIN_W * RS), gh / (MIN_H * RS)));
    if (s < 1) s = 1;
    const vw = K.clamp(Math.floor(gw / (s * RS)), MIN_W, MAX_W);
    const vh = K.clamp(Math.floor(gh / (s * RS)), MIN_H, MAX_H);
    const cw = vw * RS, ch = vh * RS;
    cv.width = cw; cv.height = ch;
    const cssW = cw * s, cssH = ch * s;
    const left = Math.round((gw - cssW) / 2), top = Math.round((gh - cssH) / 2);
    cv.style.width = cssW + 'px'; cv.style.height = cssH + 'px';
    cv.style.left = left + 'px'; cv.style.top = top + 'px';
    K.view = { x: left, y: top, w: vw, h: vh, scale: s * RS };
    K.ctx = cv.getContext('2d');
    K.ctx.imageSmoothingEnabled = false;
    if (portrait && G.state === 'play') K.pause();
  }
  K.layout = layout;
  /** 进入全屏后锁定横屏（浏览器支持时） */
  K.lockLandscape = function () {
    try {
      if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {});
    } catch (e) { /* 忽略 */ }
  };

  // ---------- 标题场景 ----------
  let tcT = 0, tcRoom = null;
  function titleScene() {
    G.state = 'title'; G.player = null;
    G.enemies.length = 0; G.bullets.length = 0; G.pickups.length = 0; G.parts.length = 0;
    G.zones.length = 0; G.texts.length = 0; G.lights.length = 0; G.slashes.length = 0; G.beams.length = 0;
    const L = G.level = K.genLevel(1 + ((Math.random() * K.BIOMES.length) | 0) * 3);
    for (let i = 0; i < L.reveal.length; i++) L.reveal[i] = L.tiles[i] ? 1 : 0;
    G.room = null; G.boss = null; G.near = null; G.pendingPerks = 0; G.nextLevel = false;
    G.cam.x = L.startX - K.view.w / 2; G.cam.y = L.startY - K.view.h / 2;
    G.fade = 1; G.fadeTo = 0; G.flash = 0; G.shake = 0;
    tcRoom = null; tcT = 0;
    if (K.ui) K.ui.bossBar(null);
  }
  function titleCam(dt) {
    const L = G.level;
    tcT -= dt;
    if (tcT <= 0 || !tcRoom) { tcRoom = K.pick(L.rooms); tcT = 5.5; }
    const tx = (tcRoom.x0 + tcRoom.w / 2) * 16 - K.view.w / 2, ty = (tcRoom.y0 + tcRoom.h / 2) * 16 - K.view.h / 2;
    const f = 1 - Math.exp(-1.1 * dt);
    G.cam.x += (tx - G.cam.x) * f; G.cam.y += (ty - G.cam.y) * f;
  }
  function ambient(dt) {
    const L = G.level;
    if (!L || Math.random() > dt * 9) return;
    const V = K.view, p = L.biome.particle;
    const x = G.cam.x + Math.random() * V.w, y = G.cam.y + Math.random() * V.h;
    if (p === 'leaf') K.part({ x, y, vx: K.rnd(-16, -5), vy: K.rnd(6, 16), life: 3, col: K.pick(['#9be05a', '#4faa4b', '#6fae5a']), s: 1 });
    else if (p === 'dust') K.part({ x, y, vx: K.rnd(-4, 4), vy: K.rnd(-3, 3), life: 3, col: '#c9cfe0', s: 1 });
    else if (p === 'star') K.part({ x, y, vx: K.rnd(-5, 5), vy: K.rnd(4, 14), life: 2.6, col: K.pick(['#8fd3ff', '#ffd95a', '#f6f7fb', '#d57ae0']), s: 1, glow: true });
    else K.part({ x, y, vx: K.rnd(-6, 6), vy: K.rnd(-22, -8), life: 2.5, col: K.pick(['#f7a440', '#e8733a', '#ffd95a']), s: 1, glow: true });
  }

  // ---------- 流程 ----------
  let wakeLock = null;
  function wake() {
    try { if ('wakeLock' in navigator && !wakeLock) navigator.wakeLock.request('screen').then((w) => { wakeLock = w; }).catch(() => {}); } catch (e) { /* 忽略 */ }
  }
  K.startGame = function (cls) {
    K.ui.show(null);
    K.newRun(cls);
    K.ui.setSkillIcon(G.player.cls);
    K.save.runs++; K.persist();
    wake();
  };
  K.pause = function () { if (G.state !== 'play') return; G.state = 'pause'; K.ui.show('pause'); };
  K.resume = function () { if (G.state !== 'pause') return; G.state = 'play'; K.ui.show(null); };
  K.gameOver = function () {
    G.state = 'dead';
    K.save.best = Math.max(K.save.best, G.depth); K.save.kills += G.stats.kills; K.persist();
    K.ui.showOver(false);
  };
  K.victory = function () {
    G.state = 'win';
    K.save.best = LEVELS(); K.save.wins++; K.save.kills += G.stats.kills; K.persist();
    K.audio.sfx('win');
    K.ui.showOver(true);
  };
  K.toTitle = function () { titleScene(); K.ui.show('title'); K.ui.refreshBest(); K.audio.music('title'); };

  // ---------- 自动演示（调试 / 测试用） ----------
  let botRoom = null, stuckT = 0, lastX = 0, lastY = 0, rndT = 0, rndA = 0, botHp = -1, botIdle = 0;
  function roomCenter(r) { return { x: (r.x0 + r.w / 2) * 16 + 8, y: (r.y0 + r.h / 2) * 16 + 8 }; }
  function doorNeighbor(L, r, d) {
    const gx = r.gx + (d.dir === 'E' ? 1 : d.dir === 'W' ? -1 : 0), gy = r.gy + (d.dir === 'S' ? 1 : d.dir === 'N' ? -1 : 0);
    return L.rooms.find((x) => x.gx === gx && x.gy === gy);
  }
  function nextStep(L, from) {
    const q = [], seen = new Set([from.id]);
    for (const n of from.nb) { q.push([n, n]); seen.add(n.id); }
    while (q.length) {
      const it = q.shift(), r = it[0], first = it[1];
      if (!r.visited || ((r.type === 'boss' || r.type === 'exit') && !r.cleared)) return first;
      for (const n of r.nb) if (!seen.has(n.id)) { seen.add(n.id); q.push([n, first]); }
    }
    return null;
  }
  function botDrive(dt) {
    const p = G.player, L = G.level, I = K.input;
    if (!p || G.state !== 'play' || p.dead) return;
    I.touchFire = true; I.touchAim = false;
    if (G.near) {
      const n = G.near;
      const ok = n.kind === 'chest' || n.kind === 'portal' || n.kind === 'shrine' || (n.kind === 'shop' && p.coins >= K.shopPrice(n.ref)) ||
        (n.kind === 'weapon' && (p.weapons.indexOf(null) >= 0 || n.ref.w.rar > p.weapons[p.cur].rar));
      if (ok) I.interact = true;
    }
    const t = K.findTarget(p.x, p.y, 210);
    if (t) {
      const d = Math.hypot(t.x - p.x, t.y - p.y), a = Math.atan2(t.y - p.y, t.x - p.x);
      let hpSum = 0;
      for (const e of G.enemies) hpSum += e.hp;
      if (hpSum !== botHp) { botHp = hpSum; botIdle = 0; } else botIdle += dt;
      if (botIdle > 2.2) { rndT = 0.6; rndA = Math.random() * 6.283; botIdle = 0; }
      if (rndT > 0) { rndT -= dt; I.jx = Math.cos(rndA); I.jy = Math.sin(rndA); }
      else if (!K.los(L, p.x, p.y - 3, t.x, t.y) && G.room) {
        const c = roomCenter(G.room), ca = Math.atan2(c.y - p.y, c.x - p.x);
        I.jx = Math.cos(ca); I.jy = Math.sin(ca);
      } else {
        const mv = d > 84 ? a : a + 2.4;
        I.jx = Math.cos(mv); I.jy = Math.sin(mv);
      }
      if (p.skillCd <= 0) I.skill = true;
      return;
    }
    const r = K.roomAt(L, p.x, p.y);
    let target = null;
    if (L.portal) target = L.portal;
    else if (r && !r.active) {
      if (botRoom === r) botRoom = null;
      const n = nextStep(L, r);
      if (n) {
        botRoom = n;
        const d = r.doors.find((dd) => doorNeighbor(L, r, dd) === n);
        target = d ? { x: d.x * 16 + 8, y: d.y * 16 + 8 } : roomCenter(n);
      } else botRoom = null;
    }
    if (!target && botRoom) target = roomCenter(botRoom);
    if (!target) { I.jx = 0; I.jy = 0; return; }
    const a = Math.atan2(target.y - p.y, target.x - p.x);
    I.jx = Math.cos(a); I.jy = Math.sin(a);
    stuckT += dt;
    if (stuckT > 0.5) {
      if (Math.hypot(p.x - lastX, p.y - lastY) < 3 && !t) { rndT = 0.45; rndA = Math.random() * 6.283; }
      stuckT = 0; lastX = p.x; lastY = p.y;
    }
    if (rndT > 0) { rndT -= dt; I.jx = Math.cos(rndA); I.jy = Math.sin(rndA); }
  }
  K.botDrive = botDrive;

  // ---------- 主循环 ----------
  let last = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    let dt = (t - last) / 1000;
    last = t;
    if (!(dt > 0)) dt = 0;
    const sp = K.speed || 1;
    let steps = sp;
    if (sp > 1) dt = 1 / 60;
    else { if (dt > 0.25) dt = 0.25; steps = Math.max(1, Math.ceil(dt * 60 - 0.01)); }
    const sdt = dt / steps;
    if (G.state === 'title') titleCam(dt);
    for (let i = 0; i < steps; i++) {
      if (K.botMode) {
        if (G.state === 'perk') { const c = document.querySelector('#perkCards .card'); if (c) c.click(); }
        else botDrive(sdt);
      }
      K.update(sdt);
    }
    if (!K.settings.shake) G.shake = 0;
    ambient(dt);
    K.ui.update(dt);
    K.render();
  }

  function boot() {
    load();
    layout();
    window.addEventListener('resize', layout);
    window.addEventListener('orientationchange', () => setTimeout(layout, 120));
    document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement) K.lockLandscape(); setTimeout(layout, 60); });
    K.initInput(cv);
    K.ui.init();
    K.audio.setVol(K.settings.mus, K.settings.sfx);
    titleScene();
    K.audio.music('title');
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && G.state === 'play') K.pause();
      wakeLock = null;
    });
    window.addEventListener('pointerdown', () => { K.audio.init(); K.audio.resume(); }, { passive: true });
    requestAnimationFrame(frame);
  }

  // 调试接口
  window.__xk = {
    K, G,
    start: (cls) => K.startGame(cls || 'knight'),
    bot: (on) => { K.botMode = !!on; if (!on) { K.input.touchFire = false; K.input.jx = 0; K.input.jy = 0; } },
    speed: (n) => { K.speed = n || 1; },
    god: (on) => { G.god = !!on; },
    goto: (depth) => { K.startLevel(depth); },
    give: (id, rar) => { G.player.weapons[G.player.cur] = K.makeWeapon(id, rar || 0); },
    state: () => ({
      state: G.state, depth: G.depth, hp: G.player ? G.player.hp : 0, shield: G.player ? G.player.shield : 0,
      energy: G.player ? Math.round(G.player.energy) : 0, coins: G.player ? G.player.coins : 0, lvl: G.player ? G.player.lvl : 0,
      kills: G.stats.kills, enemies: G.enemies.length, bullets: G.bullets.length, parts: G.parts.length,
      room: G.room ? G.room.type : null, active: G.room ? G.room.active : false, t: Math.round(G.stats.time),
      w: K.view.w, h: K.view.h, scale: K.view.scale, cw: cv.width, ch: cv.height
    }),
    warp: (type) => {
      const L = G.level, r = L.rooms.find((x) => x.type === type && !x.visited) || L.rooms.find((x) => x.type === type);
      if (!r) return false;
      const c = roomCenter(r);
      G.player.x = c.x; G.player.y = c.y;
      return true;
    },
    spawn: (id) => { const p = G.player; return K.spawnEnemy(id, p.x + 40, p.y, G.room, 0.2); },
    killAll: () => { for (const e of G.enemies.slice()) K.killEnemy(e, 0, 0); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
