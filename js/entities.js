/* 星烬骑士 - 玩法逻辑：玩家 / 敌人 / 子弹 / 掉落 / 特效 */
(function () {
  'use strict';
  const K = window.K;
  const T = K.T;

  const G = K.G = {
    state: 'title', time: 0, level: null, depth: 1, player: null, room: null, boss: null,
    enemies: [], bullets: [], pickups: [], parts: [], lights: [], zones: [], texts: [], slashes: [], beams: [],
    cam: { x: 0, y: 0 }, shake: 0, hitStop: 0, flash: 0, fade: 1, fadeTo: 0, fadeSpeed: 2.5,
    stats: { kills: 0, coins: 0, time: 0, dmg: 0, rooms: 0, depth: 1 },
    near: null, pendingPerks: 0, winT: 0, deadT: 0, bossT: 0, portalT: 0, god: false
  };

  // ================= 特效 =================
  K.part = function (o) {
    if (G.parts.length > 700) return;
    G.parts.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, life: 0.4, max: 0.4, col: '#fff', s: 1, g: 0, drag: 0, glow: false, ring: 0 }, o));
  };
  K.burst = function (x, y, n, col, sp, o) {
    o = o || {};
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, v = sp * (0.3 + Math.random() * 0.7);
      K.part({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: (o.life || 0.4) * (0.6 + Math.random() * 0.6), col: Array.isArray(col) ? K.pick(col) : col, s: o.s || 1, g: o.g || 0, drag: o.drag === undefined ? 3 : o.drag, glow: !!o.glow });
    }
  };
  K.floatText = function (x, y, str, col, sc) {
    G.texts.push({ x, y, vy: -34, life: 0.6, str: String(str), col: col || '#f6f7fb', sc: sc || 1 });
  };
  function addDecal(x, y, type, col) {
    const L = G.level;
    if (!L || L.decals.length > 160) L.decals.shift();
    L.decals.push({ x, y, type, col, seed: (Math.random() * 1000) | 0, life: 40 });
  }
  K.shakeAdd = function (v) { G.shake = Math.max(G.shake, v); };
  K.vibrate = function (ms) {
    if (!K.settings || !K.settings.vib || !navigator.vibrate) return;
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    try { navigator.vibrate(ms); } catch (e) { /* ignore */ }
  };

  // ================= 流程 =================
  K.newRun = function (clsId) {
    const c = K.CLASSES.find((x) => x.id === clsId) || K.CLASSES[0];
    G.player = {
      cls: c, x: 0, y: 0, r: 5, speed: c.speed, hp: c.hp, maxHp: c.hp, shield: c.shield, maxShield: c.shield, shieldT: 0,
      energy: c.energy, maxEnergy: c.energy, coins: 0, weapons: [K.makeWeapon(c.start, 0), c.start2 ? K.makeWeapon(c.start2, 0) : null], cur: 0,
      fireCd: 0, skillCd: 0, skillT: 0, dual: false, invuln: 0, aim: 0, face: 1, walkT: 0, moving: false, moveA: 0, vx: 0, vy: 0,
      kx: 0, ky: 0, dashT: 0, dashX: 0, dashY: 0, lvl: 1, xp: 0, xpNext: 32,
      dmgMul: 1, rateMul: 1, crit: 0.05, energyMul: 1, pierce: 0, bounce: 0, magnet: 1, leech: 0, cdMul: 1,
      shieldRegen: 1, revive: 0, killBoom: 0, coinMul: 1, perks: [], dead: false, recoil: 0, hurtFlash: 0, critBuff: 0, switchT: 0, target: null, noE: -10, slashT: 0,
      thorns: 0, shieldOnKill: 0, energyOnKill: 0, critMul: 1, boomHit: 0, luck: 0, discount: 1, rage: 0,
      // 动画状态（渲染层使用）
      blinkT: K.rnd(1, 3), squash: 0, stepT: 0, moveBlend: 0, headTilt: 0, idleT: 0, dustT: 0, lean: 0
    };
    G.stats = { kills: 0, coins: 0, time: 0, dmg: 0, rooms: 0, depth: 1 };
    G.pendingPerks = 0; G.winT = 0; G.deadT = 0;
    G.state = 'play';
    K.startLevel(1);
  };

  K.startLevel = function (depth) {
    G.depth = depth;
    G.stats.depth = Math.max(G.stats.depth, depth);
    const L = G.level = K.genLevel(depth);
    for (let i = 0; i < L.reveal.length; i++) L.reveal[i] = L.tiles[i] ? 1 : 0;
    const p = G.player;
    p.x = L.startX; p.y = L.startY; p.kx = p.ky = 0;
    G.enemies.length = 0; G.bullets.length = 0; G.pickups.length = 0; G.parts.length = 0;
    G.zones.length = 0; G.texts.length = 0; G.slashes.length = 0; G.beams.length = 0; G.lights.length = 0;
    G.boss = null; G.room = null; G.near = null; G.winT = 0; G.bossT = 0;
    const V = K.view;
    G.cam.x = p.x - V.w / 2; G.cam.y = p.y - V.h / 2 - 6;
    const r = L.rooms.find((x) => x.type === 'start');
    r.visited = true; r.cleared = true;
    K.revealRoom(L, r);
    G.room = r;
    G.fade = 1; G.fadeTo = 0;
    if (K.ui) {
      K.ui.titleCard((Math.floor((depth - 1) / 3) + 1) + '-' + ((depth - 1) % 3 + 1), L.biome.name);
      K.ui.bossBar(null);
    }
    K.audio.music(L.biome.music);
  };

  // ================= 房间 =================
  function makeWaves(mult) {
    const L = G.level, pool = L.biome.pools[Math.min(2, L.stage)];
    let budget = (4 + L.depth * 1.4 + K.rnd(0, 3)) * (mult || 1);
    const list = [];
    let guard = 0;
    while (budget > 0.5 && guard++ < 80) {
      const id = K.pick(pool)[0];
      const def = K.ENEMIES[id];
      if (def.cost > budget + 0.5) continue;
      list.push(id); budget -= def.cost;
    }
    if (list.length >= 5) { const h = Math.ceil(list.length / 2); return [list.slice(0, h), list.slice(h)]; }
    return [list];
  }
  function spawnWave(r) {
    const L = G.level, p = G.player, list = r.waves[r.wave];
    list.forEach((id, i) => {
      const f = K.roomFreeTile(L, r, p.x, p.y, 60);
      K.spawnEnemy(id, f[0], f[1], r, 0.45 + i * 0.1);
    });
    K.audio.sfx('spawn');
  }
  K.activateRoom = function (r) {
    r.active = true;
    K.sealRoom(G.level, r, [G.player].concat(G.enemies));
    K.audio.sfx('door');
    r.waves = makeWaves(r.type === 'exit' ? 1.7 : r.type === 'arena' ? 1.5 : 1);
    if (r.type === 'arena') r.waves.push(makeWaves(1.2)[0]);
    r.wave = 0;
    spawnWave(r);
  };
  K.activateBoss = function (r) {
    const L = G.level;
    r.active = true;
    K.sealRoom(L, r, [G.player].concat(G.enemies));
    K.audio.sfx('door');
    const cx = (r.x0 + (r.w >> 1)) * 16 + 8, cy = (r.y0 + (r.h >> 1)) * 16 + 8;
    G.boss = K.spawnEnemy(L.biome.boss, cx, cy, r, 1.6);
    G.bossT = 1.6;
    K.audio.sfx('roar');
    K.audio.music('boss');
    K.shakeAdd(8);
    if (K.ui) K.ui.bossBar(G.boss.def.name);
  };
  function clearRoom(r) {
    const L = G.level, p = G.player;
    r.active = false; r.cleared = true;
    K.setDoors(L, r, true);
    K.audio.sfx('door');
    const cx = (r.x0 + (r.w >> 1)) * 16 + 8, cy = (r.y0 + (r.h >> 1)) * 16 + 8;
    if (r.type === 'boss' || r.type === 'exit') {
      const isBoss = r.type === 'boss';
      G.boss = null;
      if (K.ui) K.ui.bossBar(null);
      K.audio.music(L.biome.music);
      const nc = isBoss ? 14 : 8, no = isBoss ? 6 : 3;
      for (let i = 0; i < nc; i++) K.drop('coin', cx + K.rnd(-30, 30), cy + K.rnd(-24, 24), isBoss ? 5 : 2);
      for (let i = 0; i < no; i++) K.drop('orb', cx + K.rnd(-30, 30), cy + K.rnd(-24, 24), 30);
      K.healPlayer(2);
      const f = K.roomFreeTile(L, r, cx, cy + 40, 10);
      K.addProp(L, 'chest', Math.floor(f[0] / 16), Math.floor(f[1] / 16), { opened: false, rar: isBoss ? (K.chance(0.5) ? 4 : 3) : K.rollRarity(L.depth, 1, p.luck) });
      if (isBoss && G.depth >= K.BIOMES.length * 3) G.winT = 2.6;
      else { L.portal = { x: cx, y: cy, t: 0 }; K.audio.sfx('portal'); if (K.ui) K.ui.toast('传送门已开启'); }
      return;
    }
    for (let i = 0; i < K.rndi(3, 6); i++) K.drop('coin', cx + K.rnd(-24, 24), cy + K.rnd(-18, 18), 1);
    K.drop('orb', cx + K.rnd(-20, 20), cy + K.rnd(-14, 14), 20);
    if (r.type === 'arena') {
      // 挑战房：必掉高稀有度宝箱
      for (let i = 0; i < 6; i++) K.drop('coin', cx + K.rnd(-24, 24), cy + K.rnd(-18, 18), 2);
      const f = K.roomFreeTile(L, r, p.x, p.y, 30);
      K.addProp(L, 'chest', Math.floor(f[0] / 16), Math.floor(f[1] / 16), { opened: false, rar: K.rollRarity(L.depth, 2, p.luck) });
    } else if (K.chance(0.24)) {
      const f = K.roomFreeTile(L, r, p.x, p.y, 30);
      K.addProp(L, 'chest', Math.floor(f[0] / 16), Math.floor(f[1] / 16), { opened: false, rar: K.rollRarity(L.depth, 0, p.luck) });
    }
    K.floatText(cx, cy - 20, 'CLEAR', '#9be05a', 2);
  }
  function updateRoom(dt) {
    const L = G.level, p = G.player;
    const r = K.roomAt(L, p.x, p.y);
    if (r && r !== G.room) {
      G.room = r;
      if (!r.visited) {
        r.visited = true;
        K.revealRoom(L, r);
        G.stats.rooms++;
        if ((r.type === 'normal' || r.type === 'exit' || r.type === 'arena') && !r.cleared) K.activateRoom(r);
        else if (r.type === 'boss' && !r.cleared) K.activateBoss(r);
      }
    }
    K.revealAround(L, p.x, p.y);
    const a = G.room;
    if (a && a.active) {
      let alive = false;
      for (const e of G.enemies) if (!e.dead && e.room === a) { alive = true; break; }
      if (!alive) {
        if (a.wave < a.waves.length - 1) { a.wave++; spawnWave(a); }
        else clearRoom(a);
      }
    }
    if (G.bossT > 0) G.bossT -= dt;
  }

  // ================= 敌人 =================
  K.spawnEnemy = function (id, x, y, room, delay) {
    const def = K.ENEMIES[id] || K.BOSSES[id];
    const hpMul = 1 + 0.22 * (G.depth - 1);
    const elite = !def.boss && !def.small && G.depth >= 2 && K.chance(0.06 + G.depth * 0.012);
    let hp = Math.round(def.hp * hpMul * (elite ? 3 : 1));
    let d2 = def;
    let affix = null;
    if (elite) {
      affix = K.pick(K.AFFIX);
      if (affix.id === 'tough') hp = Math.round(hp * 1.5);
      if (affix.id === 'swift' && def.speed) d2 = Object.assign({}, def, { speed: def.speed * 1.5 });
    }
    const e = {
      id, def: d2, x, y, ox: x, oy: y, velx: 0, vely: 0, r: elite ? Math.round(def.r * 1.25) : def.r, hp, maxHp: hp, affix,
      hidden: !!def.hidden, poison: null, poisonT: 0,
      dmg: def.dmg + (G.depth >= 7 && !def.boss ? 1 : 0), elite, kx: 0, ky: 0, z: 0, face: -1, t: Math.random() * 6,
      st: 'idle', stT: 0, cd: K.rnd(0.5, 1.5), cd2: K.rnd(2.5, 5), flash: 0, freeze: 0, spawnT: delay || 0.4, dead: false,
      room, sx: 1, sy: 1, squash: 0, wob: Math.random() * 6, strafe: 0, strafeT: 0, teleT: K.rnd(2, 4), rot: Math.random() * 6,
      castN: 0, slow: 0, anim: 0, aimA: 0, actI: 0, vol: 0, sub: 0, vx: 0, vy: 0, cx: 0, cy: 0, bsMul: 1 + 0.035 * G.depth
    };
    G.enemies.push(e);
    for (let i = 0; i < 10; i++) {
      const a = Math.random() * 6.283;
      K.part({ x: x + Math.cos(a) * 10, y: y + Math.sin(a) * 6, vx: -Math.cos(a) * 20, vy: -Math.sin(a) * 12, life: 0.5, col: def.col, s: 1, glow: true });
    }
    return e;
  };
  function emove(e, dx, dy) { return K.moveEnt(G.level, e, dx, dy, e.def.through); }
  function shot(e, ang, sp, dmg, o) {
    K.spawnBullet(Object.assign({ x: e.x, y: e.y - e.r * 0.4, vx: Math.cos(ang) * sp * e.bsMul, vy: Math.sin(ang) * sp * e.bsMul, dmg: dmg || 1, life: 4, r: 3, col: '#ff6b8b', team: 1 }, o || {}));
  }
  function ring(e, n, sp, dmg, col) {
    const off = Math.random() * 6.283;
    for (let i = 0; i < n; i++) shot(e, off + i / n * 6.283, sp, dmg, { col });
  }
  function aimAt(e, sp, spread) {
    const p = G.player;
    const d = Math.hypot(p.x - e.x, p.y - e.y);
    const tt = d / (sp * e.bsMul) * 0.55;
    const tx = p.x + p.vx * tt, ty = p.y + p.vy * tt;
    return Math.atan2(ty - e.y, tx - e.x) + (spread || 0);
  }
  function countSummons(e) {
    let n = 0;
    for (const o of G.enemies) if (!o.dead && o.room === e.room && !o.def.boss) n++;
    return n;
  }
  function summon(e, id, n, max) {
    const L = G.level;
    if (countSummons(e) >= max) return;
    for (let i = 0; i < n; i++) {
      const f = K.roomFreeTile(L, e.room, G.player.x, G.player.y, 50);
      K.spawnEnemy(id, f[0], f[1], e.room, 0.5);
      K.burst(f[0], f[1], 8, e.def.col, 60, { glow: true });
    }
    K.audio.sfx('spawn');
  }
  function teleport(e) {
    const L = G.level, p = G.player;
    const f = K.roomFreeTile(L, e.room, p.x, p.y, 70);
    K.burst(e.x, e.y, 14, e.def.col, 90, { glow: true });
    e.x = f[0]; e.y = f[1]; e.ox = e.x; e.oy = e.y;
    K.burst(e.x, e.y, 14, e.def.col, 90, { glow: true });
    K.audio.sfx('portal');
  }
  function addZone(x, y, r, delay, dmg, col) {
    G.zones.push({ x, y, r, t: delay, dur: delay, dmg, col: col || '#ff6b8b' });
    K.audio.sfx('warn');
  }

  const AI = {
    hop(e, dt, ux, uy, d) {
      if (e.st === 'idle') {
        e.stT -= dt;
        if (e.stT <= 0) {
          e.st = 'jump'; e.stT = 0.42;
          const a = Math.atan2(uy, ux) + K.rnd(-0.35, 0.35);
          const sp = e.def.small ? 100 : 118;
          e.vx = Math.cos(a) * sp; e.vy = Math.sin(a) * sp;
        }
      } else {
        e.stT -= dt;
        emove(e, e.vx * dt, e.vy * dt);
        e.z = Math.sin((1 - e.stT / 0.42) * Math.PI) * 9;
        if (e.stT <= 0) {
          e.st = 'idle'; e.stT = K.rnd(0.45, 0.9); e.z = 0; e.squash = 0.25;
          K.burst(e.x, e.y + e.r, 4, e.def.col, 40, { life: 0.25 });
        }
      }
    },
    fly(e, dt, ux, uy) {
      e.wob += dt * 5;
      const a = Math.atan2(uy, ux) + Math.sin(e.wob) * 0.9;
      const sp = e.def.speed * (e.slow > 0 ? 0.5 : 1);
      e.vx = K.lerp(e.vx, Math.cos(a) * sp, dt * 3);
      e.vy = K.lerp(e.vy, Math.sin(a) * sp, dt * 3);
      emove(e, e.vx * dt, e.vy * dt);
      e.z = 5 + Math.sin(e.t * 7) * 2;
    },
    shoot(e, dt, ux, uy, d) {
      const def = e.def, sp = def.speed * (e.slow > 0 ? 0.5 : 1);
      let mx = 0, my = 0;
      if (d > def.range + 20) { mx = ux; my = uy; }
      else if (d < def.range - 40) { mx = -ux; my = -uy; }
      e.strafeT -= dt;
      if (e.strafeT <= 0) { e.strafe = K.pick([-1, 1, 0]); e.strafeT = K.rnd(0.8, 1.8); }
      mx += -uy * e.strafe * 0.7; my += ux * e.strafe * 0.7;
      const l = Math.hypot(mx, my) || 1;
      if (e.st !== 'wind') emove(e, mx / l * sp * dt, my / l * sp * dt);
      e.aimA = Math.atan2(uy, ux);
      if (e.st === 'wind') {
        e.stT -= dt;
        if (e.stT <= 0) {
          const a = aimAt(e, def.bs);
          const n = def.spread || 1;
          for (let i = 0; i < n; i++) shot(e, a + (i - (n - 1) / 2) * 0.28, def.bs, e.dmg, { col: def.col === '#e8733a' || def.col === '#d2434b' ? '#ff9a3a' : '#ff6b8b' });
          K.audio.sfx('pistol');
          e.st = 'idle'; e.cd = def.cd * K.rnd(0.8, 1.3);
        }
      } else {
        e.cd -= dt;
        if (e.cd <= 0 && d < def.range * 1.7 && K.los(G.level, e.x, e.y, G.player.x, G.player.y)) { e.st = 'wind'; e.stT = 0.4; K.audio.sfx('warn'); }
      }
    },
    melee(e, dt, ux, uy, d) {
      const p = G.player, def = e.def, sp = def.speed * (e.slow > 0 ? 0.5 : 1);
      const reach = e.r + p.r + 12;
      e.aimA = Math.atan2(uy, ux);
      if (e.st === 'wind') {
        e.stT -= dt;
        if (e.stT <= 0) {
          e.st = 'strike'; e.stT = 0.28;
          G.slashes.push({ x: e.x, y: e.y - 1, a: e.aimA, arc: 1.8, reach: reach + 6, t: 0, dur: 0.28, hitT: 0.11, spr: 'w_sword', face: e.face, foe: true, dmg: e.dmg, done: false });
          K.audio.sfx('swing');
        }
      } else if (e.st === 'strike') {
        e.stT -= dt;
        if (e.stT <= 0) { e.st = 'idle'; e.cd = K.rnd(0.5, 0.9); }
      } else {
        if (d > e.r + p.r + 4) emove(e, ux * sp * dt, uy * sp * dt);
        e.cd -= dt;
        if (d < reach && e.cd <= 0) { e.st = 'wind'; e.stT = 0.38; }
        e.cd2 -= dt;
        if (e.cd2 <= 0 && d > 70 && d < 190 && K.los(G.level, e.x, e.y, p.x, p.y)) {
          shot(e, aimAt(e, 120), 120, 1, { col: '#f6f7fb', r: 2, rot: true });
          K.audio.sfx('throw');
          e.cd2 = K.rnd(3, 5.5);
        }
      }
    },
    charge(e, dt, ux, uy, d) {
      const def = e.def;
      if (e.st === 'idle') {
        emove(e, ux * def.speed * dt, uy * def.speed * dt);
        e.cd -= dt;
        if (e.cd <= 0 && d < 150 && K.los(G.level, e.x, e.y, G.player.x, G.player.y)) { e.st = 'wind'; e.stT = 0.65; e.cx = ux; e.cy = uy; K.audio.sfx('warn'); }
      } else if (e.st === 'wind') {
        e.stT -= dt;
        e.cx = K.lerp(e.cx, ux, dt * 3); e.cy = K.lerp(e.cy, uy, dt * 3);
        if (e.stT <= 0) { e.st = 'charge'; e.stT = 0.85; K.audio.sfx('dash'); }
      } else if (e.st === 'charge') {
        const hit = emove(e, e.cx * def.cs * dt, e.cy * def.cs * dt);
        e.stT -= dt;
        if (Math.random() < 0.5) K.part({ x: e.x, y: e.y + e.r, life: 0.25, col: '#c9cfe0', s: 2 });
        if (hit || e.stT <= 0) {
          e.st = 'stun'; e.stT = 1.1;
          if (hit) { K.shakeAdd(4); K.burst(e.x + e.cx * 8, e.y + e.cy * 8, 8, '#c9cfe0', 70); K.audio.sfx('hit'); }
        }
      } else {
        e.stT -= dt;
        if (e.stT <= 0) { e.st = 'idle'; e.cd = K.rnd(1.2, 2); }
      }
    },
    leap(e, dt, ux, uy, d) {
      const def = e.def, sp = def.speed * (e.slow > 0 ? 0.5 : 1);
      if (e.st === 'idle') {
        emove(e, ux * sp * dt, uy * sp * dt);
        e.cd -= dt;
        if (e.cd <= 0 && d < 72 && K.los(G.level, e.x, e.y, G.player.x, G.player.y)) { e.st = 'wind'; e.stT = 0.3; }
      } else if (e.st === 'wind') {
        e.stT -= dt;
        if (e.stT <= 0) { e.st = 'leap'; e.stT = 0.32; e.cx = ux; e.cy = uy; }
      } else {
        emove(e, e.cx * 230 * dt, e.cy * 230 * dt);
        e.z = Math.sin((1 - e.stT / 0.32) * Math.PI) * 8;
        e.stT -= dt;
        if (e.stT <= 0) { e.st = 'idle'; e.cd = K.rnd(1.2, 2); e.z = 0; }
      }
    },
    cast(e, dt, ux, uy, d) {
      const def = e.def;
      e.teleT -= dt;
      if (e.st === 'wind') {
        e.stT -= dt;
        if (e.stT <= 0) {
          e.castN++;
          if (e.castN % 2 === 1) {
            const a = aimAt(e, def.bs);
            for (let i = -1; i <= 1; i++) shot(e, a + i * 0.3, def.bs, e.dmg, { col: def.col === '#e8733a' ? '#ff9a3a' : '#d57ae0', r: 3 });
            K.audio.sfx('magic');
          } else {
            shot(e, aimAt(e, 60), 60, e.dmg, { col: '#ff6b8b', r: 4, homing: 3.2, life: 5 });
            K.audio.sfx('magic');
          }
          e.st = 'idle'; e.cd = def.cd * K.rnd(0.8, 1.2);
        }
      } else {
        if (d > 110) emove(e, ux * def.speed * dt, uy * def.speed * dt);
        else if (d < 60) emove(e, -ux * def.speed * dt, -uy * def.speed * dt);
        if (e.teleT <= 0) { teleport(e); e.teleT = K.rnd(3.5, 5.5); }
        e.cd -= dt;
        if (e.cd <= 0 && d < 230) { e.st = 'wind'; e.stT = 0.5; K.audio.sfx('warn'); }
      }
    },
    turret(e, dt, ux, uy, d) {
      const def = e.def;
      if (e.st === 'wind') {
        e.stT -= dt;
        if (e.stT <= 0) {
          ring(e, G.depth > 4 ? 12 : 8, def.bs, e.dmg, '#ff6b8b');
          K.audio.sfx('pistol');
          e.rot += 0.4; e.st = 'idle'; e.cd = def.cd;
        }
      } else {
        e.cd -= dt;
        if (e.cd <= 0 && d < 210) { e.st = 'wind'; e.stT = 0.6; K.audio.sfx('warn'); }
      }
    },
    bomber(e, dt, ux, uy, d) {
      if (e.st === 'fuse') {
        e.stT -= dt;
        e.tele = (Math.floor(e.stT * 22) % 2) ? 1 : 0;
        if (e.stT <= 0) { e.dead = true; K.explode(e.x, e.y, 40, 14, { pdmg: e.dmg, chain: true }); }
      } else {
        emove(e, ux * e.def.speed * dt, uy * e.def.speed * dt);
        if (d < 24) { e.st = 'fuse'; e.stT = 0.45; K.audio.sfx('warn'); }
      }
    },
    bossSlime(e, dt, ux, uy, d) {
      const rage = e.hp < e.maxHp * 0.45;
      if (e.st === 'idle') {
        e.stT -= dt;
        if (e.stT <= 0) {
          const seq = rage ? ['jump', 'spit', 'jump', 'ring', 'summon'] : ['jump', 'jump', 'spit', 'summon'];
          e.act = seq[e.actI = (e.actI + 1) % seq.length];
          if (e.act === 'jump') {
            e.st = 'jump'; e.stT = 0.62;
            const sp = Math.min(210, d / 0.62), a = Math.atan2(uy, ux);
            e.vx = Math.cos(a) * sp; e.vy = Math.sin(a) * sp;
            K.audio.sfx('dash');
          } else { e.st = 'wind'; e.stT = e.act === 'summon' ? 0.6 : 0.5; e.vol = 0; }
        }
      } else if (e.st === 'jump') {
        e.stT -= dt;
        emove(e, e.vx * dt, e.vy * dt);
        e.z = Math.sin((1 - e.stT / 0.62) * Math.PI) * 16;
        if (e.stT <= 0) {
          e.z = 0; e.st = 'idle'; e.stT = rage ? 0.45 : 0.75; e.squash = 0.3;
          K.shakeAdd(6);
          K.burst(e.x, e.y + e.r, 14, '#9be05a', 110, { life: 0.4, s: 2 });
          K.audio.sfx('door');
          ring(e, rage ? 18 : 12, 85, 1, '#9be05a');
          if (d < e.r + 16) K.hurtPlayer(e.dmg, e.x, e.y);
        }
      } else {
        e.stT -= dt;
        e.tele = (Math.floor(e.stT * 16) % 2) ? 1 : 0;
        if (e.stT <= 0) {
          if (e.act === 'spit') {
            e.vol++;
            const a = aimAt(e, 110);
            for (let i = -2; i <= 2; i++) shot(e, a + i * 0.2, 110, 1, { col: '#9be05a' });
            K.audio.sfx('pistol');
            if (e.vol >= (rage ? 3 : 2)) { e.st = 'idle'; e.stT = rage ? 0.5 : 0.9; } else e.stT = 0.28;
          } else if (e.act === 'ring') {
            ring(e, 20, 70, 2, '#9be05a');
            K.audio.sfx('pistol');
            e.st = 'idle'; e.stT = 0.8;
          } else {
            summon(e, 'slimeS', 3, 4);
            e.st = 'idle'; e.stT = 0.8;
          }
        }
      }
    },
    bossNecro(e, dt, ux, uy, d) {
      const rage = e.hp < e.maxHp * 0.5;
      const seq = rage ? ['volley', 'spiral', 'rain', 'summon', 'volley', 'tele'] : ['volley', 'tele', 'spiral', 'summon', 'rain'];
      if (e.st === 'idle') {
        if (d > 90) emove(e, ux * 24 * dt, uy * 24 * dt);
        e.z = 4 + Math.sin(e.t * 3) * 2;
        e.stT -= dt;
        if (e.stT <= 0) {
          e.act = seq[e.actI = (e.actI + 1) % seq.length];
          if (e.act === 'tele') { teleport(e); e.stT = 0.5; }
          else if (e.act === 'spiral') { e.st = 'spiral'; e.stT = rage ? 3 : 2.4; e.sub = 0; }
          else { e.st = 'wind'; e.stT = 0.5; e.vol = 0; }
        }
      } else if (e.st === 'wind') {
        e.stT -= dt;
        e.tele = (Math.floor(e.stT * 16) % 2) ? 1 : 0;
        if (e.stT <= 0) {
          if (e.act === 'volley') {
            e.vol++;
            const a = aimAt(e, 130);
            for (let i = -1; i <= 1; i++) shot(e, a + i * 0.26, 130, e.dmg, { col: '#d57ae0' });
            K.audio.sfx('magic');
            if (e.vol >= 3) { e.st = 'idle'; e.stT = rage ? 0.5 : 0.9; } else e.stT = 0.24;
          } else if (e.act === 'rain') {
            const p = G.player;
            for (let i = 0; i < (rage ? 7 : 5); i++) addZone(p.x + K.rnd(-56, 56), p.y + K.rnd(-44, 44), 17, 0.85 + i * 0.08, e.dmg, '#d57ae0');
            e.st = 'idle'; e.stT = 1.0;
          } else {
            summon(e, 'skeleton', rage ? 3 : 2, 4);
            e.st = 'idle'; e.stT = 0.9;
          }
        }
      } else {
        e.stT -= dt; e.sub -= dt;
        if (e.sub <= 0) {
          e.sub = 0.075; e.rot += 0.34;
          shot(e, e.rot, 85, 1, { col: '#d57ae0' });
          shot(e, e.rot + Math.PI, 85, 1, { col: '#d57ae0' });
          if (rage) shot(e, e.rot + Math.PI / 2, 85, 1, { col: '#d57ae0' });
        }
        if (e.stT <= 0) { e.st = 'idle'; e.stT = 0.8; }
      }
    },
    bossDemon(e, dt, ux, uy, d) {
      const ph = e.hp < e.maxHp * 0.33 ? 2 : e.hp < e.maxHp * 0.66 ? 1 : 0;
      const seqs = [['fan', 'charge', 'fan', 'ring'], ['fan', 'meteor', 'charge', 'ring', 'fan'], ['spiral', 'meteor', 'charge', 'fan', 'ring', 'summon']];
      const seq = seqs[ph];
      const fast = ph === 2 ? 0.7 : ph === 1 ? 0.85 : 1;
      if (e.st === 'idle') {
        if (d > 100) emove(e, ux * 30 * dt, uy * 30 * dt);
        e.stT -= dt;
        if (e.stT <= 0) {
          e.act = seq[e.actI = (e.actI + 1) % seq.length];
          if (e.act === 'charge') { e.st = 'wind'; e.stT = 0.65 * fast; e.cx = ux; e.cy = uy; K.audio.sfx('warn'); }
          else if (e.act === 'spiral') { e.st = 'spiral'; e.stT = 2.6; e.sub = 0; }
          else { e.st = 'wind'; e.stT = 0.5 * fast; e.vol = 0; }
        }
      } else if (e.st === 'wind') {
        e.stT -= dt;
        e.tele = (Math.floor(e.stT * 16) % 2) ? 1 : 0;
        if (e.stT <= 0) {
          if (e.act === 'fan') {
            e.vol++;
            const a = aimAt(e, 125);
            for (let i = -2; i <= 2; i++) shot(e, a + i * 0.19, 125, e.dmg, { col: '#ff9a3a' });
            K.audio.sfx('pistol');
            if (e.vol >= 3) { e.st = 'idle'; e.stT = 0.8 * fast; } else e.stT = 0.26;
          } else if (e.act === 'ring') {
            e.vol++;
            ring(e, 20, 80, 2, '#ff9a3a');
            K.audio.sfx('pistol');
            if (e.vol >= (ph === 2 ? 2 : 1)) { e.st = 'idle'; e.stT = 0.8 * fast; } else e.stT = 0.35;
          } else if (e.act === 'meteor') {
            const p = G.player, r = e.room, L = G.level;
            for (let i = 0; i < 3; i++) addZone(p.x + K.rnd(-46, 46), p.y + K.rnd(-38, 38), 17, 0.8 + i * 0.12, e.dmg, '#ff9a3a');
            for (let i = 0; i < 5; i++) {
              const tx = K.rndi(r.x0 + 1, r.x0 + r.w - 2), ty = K.rndi(r.y0 + 1, r.y0 + r.h - 2);
              if (!L.blocked[ty * L.w + tx]) addZone(tx * 16 + 8, ty * 16 + 8, 17, 0.9 + Math.random() * 0.6, e.dmg, '#ff9a3a');
            }
            e.st = 'idle'; e.stT = 1.0 * fast;
          } else if (e.act === 'summon') {
            summon(e, 'imp', 3, 3);
            e.st = 'idle'; e.stT = 0.9;
          } else { e.st = 'charge'; e.stT = 0.75; K.audio.sfx('dash'); }
        }
      } else if (e.st === 'charge') {
        const hit = emove(e, e.cx * 250 * dt, e.cy * 250 * dt);
        e.stT -= dt;
        K.part({ x: e.x + K.rnd(-8, 8), y: e.y + K.rnd(-4, 8), vy: -20, life: 0.35, col: K.pick(['#f7a440', '#e8733a', '#ffd95a']), s: 2, glow: true });
        if (hit || e.stT <= 0) {
          if (hit) K.shakeAdd(6);
          ring(e, 14, 90, 2, '#ff9a3a');
          e.st = 'idle'; e.stT = 0.7 * fast;
        }
      } else {
        e.stT -= dt; e.sub -= dt;
        if (e.sub <= 0) {
          e.sub = 0.09; e.rot += 0.29;
          for (let k = 0; k < 3; k++) shot(e, e.rot + k * 2.094, 90, 2, { col: '#ff9a3a' });
        }
        if (e.stT <= 0) { e.st = 'idle'; e.stT = 0.8; }
      }
    }
  };

  K.AI = AI;
  function updateEnemies(dt) {
    const p = G.player;
    for (const e of G.enemies) {
      if (e.dead) continue;
      e.t += dt;
      e.tele = 0;
      e.velx = (e.x - e.ox) / dt; e.vely = (e.y - e.oy) / dt;
      e.ox = e.x; e.oy = e.y;
      if (e.flash > 0) e.flash -= dt;
      if (e.squash > 0) { e.squash -= dt; const k = e.squash / 0.3; e.sx = 1 + k * 0.25; e.sy = 1 - k * 0.25; } else { e.sx = 1; e.sy = 1; }
      if (e.slow > 0) e.slow -= dt;
      if (e.spawnT > 0) { e.spawnT -= dt; continue; }
      if (e.freeze > 0) { e.freeze -= dt; continue; }
      if (e.hidden) {
        if (Math.hypot(p.x - e.x, p.y - e.y) < 46) {
          e.hidden = false;
          K.burst(e.x, e.y, 16, '#ffd95a', 90, { glow: true });
          K.audio.sfx('chest');
          K.floatText(e.x, e.y - 16, '!', '#d2434b', 2);
        } else continue;
      }
      if (e.poison) {
        e.poisonT -= dt;
        if (e.poisonT <= 0) {
          e.poisonT = 0.5;
          K.damageEnemy(e, e.poison / 6, false, e.x, e.y, 0);
          K.burst(e.x, e.y - 4, 3, '#9be05a', 30, { life: 0.3, glow: true });
          e.poison -= 0.5;
          if (e.poison <= 0) e.poison = null;
          if (e.dead) continue;
        }
      }
      const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1;
      const ux = dx / d, uy = dy / d;
      if (!e.def.boss && e.st !== 'charge') e.face = dx < 0 ? -1 : 1;
      const ai = AI[e.def.ai];
      if (ai) ai(e, dt, ux, uy, d);
      if (e.kx || e.ky) { K.moveEnt(G.level, e, e.kx * dt, e.ky * dt, e.def.through); const f = Math.pow(0.0006, dt); e.kx *= f; e.ky *= f; }
      if (!e.dead && d < e.r + p.r && e.st !== 'fuse') K.hurtPlayer(e.dmg, e.x, e.y);
    }
    // 互相分离
    const E = G.enemies;
    for (let i = 0; i < E.length; i++) {
      const a = E[i];
      if (a.dead || a.spawnT > 0) continue;
      for (let j = i + 1; j < E.length; j++) {
        const b = E[j];
        if (b.dead || b.spawnT > 0) continue;
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = a.r + b.r;
        if (d < min && d > 0.01) {
          const push = (min - d) * 0.5, ux = dx / d, uy = dy / d;
          if (!a.def.boss) K.moveEnt(G.level, a, -ux * push, -uy * push, true);
          if (!b.def.boss) K.moveEnt(G.level, b, ux * push, uy * push, true);
        }
      }
    }
    for (let i = E.length - 1; i >= 0; i--) if (E[i].dead) E.splice(i, 1);
  }

  K.damageEnemy = function (e, dmg, crit, sx, sy, knock) {
    if (e.dead || e.spawnT > 0.3 || e.hidden) return;
    e.hp -= dmg;
    e.flash = 0.1;
    K.floatText(e.x + K.rnd(-5, 5), e.y - e.r - 8, Math.max(1, Math.round(dmg)), crit ? '#ffd95a' : '#f6f7fb', crit ? 2 : 1);
    K.burst(e.x, e.y - e.r * 0.4, 4, e.def.col, 70, { life: 0.3 });
    if (knock && !e.def.boss) {
      const dx = e.x - sx, dy = e.y - sy, d = Math.hypot(dx, dy) || 1;
      e.kx += dx / d * knock; e.ky += dy / d * knock;
    }
    K.audio.sfx('hit');
    if (e.hp <= 0) K.killEnemy(e, sx, sy);
  };

  K.killEnemy = function (e, sx, sy, depth) {
    if (e.dead) return;
    e.dead = true;
    const p = G.player, def = e.def;
    G.stats.kills++;
    K.burst(e.x, e.y - e.r * 0.4, def.boss ? 60 : 14, [def.col, '#f6f7fb'], def.boss ? 160 : 100, { life: 0.5, s: def.boss ? 3 : 2 });
    addDecal(e.x, e.y + e.r * 0.5, 'splat', def.col);
    K.audio.sfx(def.boss ? 'boom' : 'kill');
    if (def.ai === 'bomber') { K.explode(e.x, e.y, 36, 10, { pdmg: 2, chain: true, depth: (depth || 0) + 1 }); return; }
    if (def.boss) { K.shakeAdd(12); G.flash = 0.5; G.hitStop = 0.12; }
    if (e.affix && e.affix.id === 'boom' && (depth || 0) < 2) K.explode(e.x, e.y, 34, 10, { pdmg: 1, chain: true, depth: (depth || 0) + 1, quiet: true });
    if (p.shieldOnKill > 0 && K.chance(p.shieldOnKill) && p.shield < p.maxShield) { p.shield++; K.audio.sfx('shield'); }
    if (p.energyOnKill > 0) p.energy = Math.min(p.maxEnergy, p.energy + p.energyOnKill);
    if (e.affix && e.affix.id === 'boom' && (depth || 0) < 2) K.explode(e.x, e.y, 34, 10, { pdmg: 1, chain: true, depth: (depth || 0) + 1, quiet: true });
    if (p.shieldOnKill > 0 && K.chance(p.shieldOnKill) && p.shield < p.maxShield) { p.shield++; K.audio.sfx('shield'); }
    if (p.energyOnKill > 0) p.energy = Math.min(p.maxEnergy, p.energy + p.energyOnKill);
    if (def.hidden) for (let i = 0; i < 6; i++) K.drop('coin', e.x, e.y, 2);
    const coinN = Math.round(def.coin * p.coinMul * (e.elite ? 4 : 1));
    for (let i = 0; i < Math.min(coinN, 12); i++) K.drop('coin', e.x, e.y, coinN > 12 ? Math.ceil(coinN / 12) : 1);
    if (def.orb) K.drop('orb', e.x, e.y, Math.round(def.orb * (e.elite ? 2 : 1)));
    if (!def.boss && K.chance(e.elite ? 0.5 : 0.035)) K.drop('heal', e.x, e.y, 2);
    if (e.elite && K.chance(0.35)) K.drop('weapon', e.x, e.y, K.rollWeapon(G.depth, 1, p.luck));
    if (def.hidden) { for (let i = 0; i < 6; i++) K.drop('coin', e.x, e.y, 2); }
    if (p.leech > 0 && K.chance(p.leech)) K.healPlayer(1);
    if (p.killBoom > 0 && (depth || 0) < 3) K.explode(e.x, e.y, 30, 8, { pdmg: 0, noPlayer: true, depth: (depth || 0) + 1, quiet: true });
    K.addXp(Math.round(def.xp * (e.elite ? 3 : 1)));
  };

  K.addXp = function (n) {
    const p = G.player;
    p.xp += n;
    while (p.xp >= p.xpNext) {
      p.xp -= p.xpNext; p.lvl++; p.xpNext = Math.round(16 + p.lvl * 16);
      G.pendingPerks++;
      K.audio.sfx('levelup');
      K.burst(p.x, p.y - 6, 20, '#ffd95a', 90, { glow: true, life: 0.6 });
      K.floatText(p.x, p.y - 22, 'LEVEL UP', '#ffd95a', 2);
    }
  };

  // ================= 玩家 =================
  K.findTarget = function (x, y, maxR) {
    const L = G.level, p = G.player;
    let best = null, bd = maxR;
    for (const e of G.enemies) {
      if (e.dead || e.spawnT > 0) continue;
      let d = Math.hypot(e.x - x, e.y - y);
      if (e === p.target) d -= 24;
      if (d < bd && K.los(L, x, y, e.x, e.y)) { bd = d; best = e; }
    }
    return best;
  };

  function computeAim(p, moving) {
    const I = K.input;
    if (I.touchFire && I.touchAim) { p.aim = Math.atan2(I.tAimY, I.tAimX); p.target = null; return; }
    if (!I.keyFire && !I.touch && I.mouseMoved) {
      const wx = (I.mouseX - K.view.x) / K.view.scale + G.cam.x, wy = (I.mouseY - K.view.y) / K.view.scale + G.cam.y;
      p.aim = Math.atan2(wy - (p.y - 3), wx - p.x);
      p.target = null;
      return;
    }
    const t = K.findTarget(p.x, p.y - 3, 240);
    p.target = t;
    if (t) {
      const w = p.weapons[p.cur];
      const sp = w && w.d.speed ? w.d.speed : 300;
      const d = Math.hypot(t.x - p.x, t.y - p.y), tt = d / sp * 0.85;
      p.aim = Math.atan2(t.y + t.vely * tt - (p.y - 3), t.x + t.velx * tt - p.x);
    } else if (moving) p.aim = p.moveA;
  }

  function fireOne(p, w, side) {
    const d = w.d, L = G.level;
    const cost = p.dual ? 0 : w.energy * p.energyMul;
    if (p.energy < cost) return false;
    p.energy -= cost;
    const crit = Math.random() < p.crit || p.critBuff > 0;
    const rage = 1 + p.rage * 0.6 * (1 - K.clamp(p.hp / p.maxHp, 0, 1));
    const dmg = w.dmg * p.dmgMul * rage * (crit ? 1 + p.critMul : 1);
    const a = p.aim;
    const hx = p.x + p.face * (side ? -3 : 2), hy = p.y - 3;
    const c = Math.cos(a), s = Math.sin(a);
    if (d.type === 'melee') {
      G.slashes.push({ owner: p, x: p.x, y: p.y - 1, a, arc: d.arc, reach: d.reach, t: 0, dur: 0.24, hitT: 0.09, spr: d.spr, face: p.face, dmg, crit, knock: 110 * (d.knock || 1), done: false });
      p.slashT = 0.24;
      p.kx += c * 70; p.ky += s * 70;
      if (d.quake) {
        K.shakeAdd(5); K.audio.sfx('quake');
        K.part({ x: p.x, y: p.y, life: 0.3, max: 0.3, ring: d.quake, col: '#e8c58f' });
        for (const e of G.enemies.slice()) {
          if (e.dead || e.hidden) continue;
          if (Math.hypot(e.x - p.x, e.y - p.y) < d.quake + e.r) K.damageEnemy(e, dmg * 0.45, false, p.x, p.y, 130);
        }
      }
    } else if (d.type === 'beam') {
      let x = hx, y = hy, len = 0;
      while (len < d.range) {
        x += c * 4; y += s * 4; len += 4;
        const tx = Math.floor(x / 16), ty = Math.floor(y / 16);
        if (tx < 0 || ty < 0 || tx >= L.w || ty >= L.h) break;
        const t = L.tiles[ty * L.w + tx];
        if (t === T.WALL || t === T.VOID || t === T.DOOR) break;
        const pr = L.propAt.get(ty * L.w + tx);
        if (pr && pr.solid) { if (pr.hp) K.damageProp(pr, dmg); break; }
      }
      for (const e of G.enemies) {
        if (e.dead) continue;
        const px = e.x - hx, py = (e.y - e.r * 0.3) - hy;
        const proj = px * c + py * s;
        if (proj < 0 || proj > len) continue;
        if (Math.abs(px * s - py * c) < e.r + 3) {
          K.damageEnemy(e, dmg, crit, p.x, p.y, 20);
          if (d.chain) chain(e, { chain: d.chain, dmg });
        }
      }
      G.beams.push({ x1: hx, y1: hy, x2: x, y2: y, t: 0.09, max: 0.09, col: d.col });
    } else {
      const sp = d.type === 'flame' ? 135 : d.speed;
      const n = d.pellets || 1;
      for (let i = 0; i < n; i++) {
        const aa = a + K.rnd(-d.spread, d.spread);
        let mx = hx + Math.cos(aa) * (d.mx * 0.75), my = hy + Math.sin(aa) * (d.mx * 0.75);
        if (K.solidAt(L, Math.floor(mx / 16), Math.floor(my / 16))) { mx = hx; my = hy; }
        K.spawnBullet({
          x: mx, y: my, vx: Math.cos(aa) * sp, vy: Math.sin(aa) * sp, dmg, crit, life: d.range / sp, r: d.type === 'flame' ? 4 : (d.br || 2),
          col: d.col, team: 0, pierce: d.type === 'flame' ? 99 : w.pierce + p.pierce, bounce: w.bounce + p.bounce, explode: d.explode,
          spr: d.spr, slow: d.slow, chain: d.chain, rot: d.rot, flame: d.type === 'flame', hit: null,
          poison: d.poison, homing: d.homing, boomerang: d.boomerang
        });
        // 贴脸时枪口已在敌人身后：补一次近身判定
        const nb = G.bullets[G.bullets.length - 1];
        for (const e of G.enemies) {
          if (e.dead || e.spawnT > 0.3) continue;
          if (Math.hypot(e.x - mx, (e.y - e.r * 0.3) - my) < e.r + nb.r + 5) {
            if (nb.explode) { K.explode(mx, my, nb.explode, nb.dmg, {}); nb.life = 0; break; }
            K.damageEnemy(e, dmg, crit, p.x, p.y, 45);
            if (nb.slow) e.slow = Math.max(e.slow, nb.slow);
            if (nb.chain) chain(e, nb);
            if (nb.pierce > 0) { nb.pierce--; (nb.hit || (nb.hit = new Set())).add(e); }
            else { nb.life = 0; break; }
          }
        }
      }
      G.lights.push({ x: hx + c * 8, y: hy + s * 8, r: 26, col: d.col, life: 0.06, max: 0.06 });
      if (d.type !== 'flame') K.burst(hx + c * 8, hy + s * 8, 2, d.col, 50, { life: 0.1, glow: true });
    }
    K.audio.sfx(d.sfx);
    p.recoil = 1;
    return true;
  }
  function tryFire(p) {
    if (p.fireCd > 0) return;
    const w = p.weapons[p.cur];
    if (!w) return;
    if (!p.dual && p.energy < w.energy * p.energyMul) {
      const o = p.weapons[1 - p.cur];
      if (o && p.energy >= o.energy * p.energyMul) { p.cur = 1 - p.cur; p.fireCd = 0.18; K.audio.sfx('swap'); return; }
      if (G.time - p.noE > 2) {
        p.noE = G.time;
        K.audio.sfx('noenergy');
        if (K.ui) K.ui.toast('能量不足');
      }
      return;
    }
    const ok = fireOne(p, w, 0);
    if (p.dual && p.weapons[1 - p.cur]) fireOne(p, p.weapons[1 - p.cur], 1);
    if (ok) p.fireCd = 1 / (w.rate * p.rateMul * (p.dual ? 0.75 : 1));
  }
  function useSkill(p) {
    if (p.skillCd > 0 || p.dead) return;
    const id = p.cls.id;
    if (id === 'knight') {
      p.dual = true; p.skillT = 5;
      K.audio.sfx('skill');
      K.burst(p.x, p.y - 4, 16, '#f7a440', 90, { glow: true });
    } else if (id === 'rogue') {
      const I = K.input;
      const a = Math.hypot(I.mx, I.my) > 0.2 ? Math.atan2(I.my, I.mx) : p.aim;
      p.dashT = 0.2; p.dashX = Math.cos(a); p.dashY = Math.sin(a);
      p.invuln = Math.max(p.invuln, 0.4); p.critBuff = 3;
      K.audio.sfx('dash');
      K.burst(p.x, p.y, 10, '#8fd3ff', 60, { glow: true });
    } else {
      const r = G.room;
      for (const e of G.enemies) {
        if (e.dead || e.spawnT > 0 || (r && e.room !== r)) continue;
        e.freeze = e.def.boss ? 1.6 : 4;
        K.burst(e.x, e.y - 4, 8, '#9af3ea', 50, { glow: true });
        K.damageEnemy(e, 6 * p.dmgMul, false, p.x, p.y, 0);
      }
      K.audio.sfx('freeze');
      G.flash = Math.max(G.flash, 0.2);
    }
    p.skillCd = p.cls.skill.cd * p.cdMul;
  }
  function updatePlayer(dt) {
    const p = G.player, I = K.input, L = G.level;
    if (p.dead) return;
    if (p.invuln > 0) p.invuln -= dt;
    if (p.hurtFlash > 0) p.hurtFlash -= dt;
    if (p.critBuff > 0) p.critBuff -= dt;
    if (p.fireCd > 0) p.fireCd -= dt;
    if (p.skillCd > 0) p.skillCd = Math.max(0, p.skillCd - dt);
    if (p.recoil > 0) p.recoil = Math.max(0, p.recoil - dt * 9);
    if (p.slashT > 0) p.slashT -= dt;
    if (p.skillT > 0) { p.skillT -= dt; if (p.skillT <= 0) p.dual = false; }
    if (p.shield < p.maxShield) {
      p.shieldT -= dt;
      if (p.shieldT <= 0) { p.shield++; p.shieldT = 1.3 / p.shieldRegen; }
    }
    const mx = I.mx, my = I.my;
    const moving = Math.hypot(mx, my) > 0.12;
    if (p.dashT > 0) {
      p.dashT -= dt;
      K.moveEnt(L, p, p.dashX * 330 * dt, p.dashY * 330 * dt);
      K.part({ x: p.x, y: p.y - 2, life: 0.22, col: '#8fd3ff', s: 3, glow: true });
    } else {
      const sp = p.speed;
      K.moveEnt(L, p, (mx * sp + p.kx) * dt, (my * sp + p.ky) * dt);
      const f = Math.pow(0.0008, dt);
      p.kx *= f; p.ky *= f;
      p.vx = mx * sp; p.vy = my * sp;
    }
    if (moving) {
      p.walkT += dt * 9; p.moveA = Math.atan2(my, mx);
      p.dustT -= dt;
      if (p.dustT <= 0) {
        p.dustT = 0.26;
        K.part({ x: p.x - Math.sign(mx || p.face) * 3, y: p.y + p.r - 1, vx: -mx * 14, vy: -7, life: 0.28, col: '#c9cfe0', s: 1 });
      }
    } else p.walkT = 0;
    p.moving = moving;
    // 动画状态（渲染层使用）：移动混合、步伐相位、眨眼、倾斜、受击挤压
    p.moveBlend = K.lerp(p.moveBlend, moving ? 1 : 0, Math.min(1, dt * 14));
    p.stepT = moving ? p.walkT : 0;
    p.lean = K.lerp(p.lean, moving ? K.clamp(mx, -1, 1) : 0, Math.min(1, dt * 10));
    p.blinkT -= dt;
    if (p.blinkT <= 0) p.blinkT = K.rnd(2.2, 4.6);
    if (p.squash > 0) p.squash -= dt;
    computeAim(p, moving);
    const ca = Math.cos(p.aim);
    if (ca > 0.15) p.face = 1; else if (ca < -0.15) p.face = -1;
    if (I.skill) useSkill(p);
    if (I.swap && !p.dual) {
      const o = 1 - p.cur;
      if (p.weapons[o]) { p.cur = o; p.fireCd = Math.max(p.fireCd, 0.18); K.audio.sfx('swap'); }
    }
    if (I.fire) tryFire(p);
  }

  K.hurtPlayer = function (dmg, sx, sy) {
    const p = G.player;
    if (!p || p.dead || p.invuln > 0 || G.state !== 'play' || G.god) return;
    let d = dmg;
    p.shieldT = 4.2 / p.shieldRegen;
    let absorbed = 0;
    while (d > 0 && p.shield > 0) { p.shield--; d--; absorbed++; }
    if (absorbed) { K.audio.sfx('shield'); K.burst(p.x, p.y - 4, 8, '#8fd3ff', 80, { glow: true }); }
    if (d > 0) { p.hp -= d; K.audio.sfx('hurt'); K.burst(p.x, p.y - 4, 10, '#d2434b', 90); }
    p.invuln = 0.75; p.hurtFlash = 0.25; p.squash = 0.22;
    if (p.thorns > 0) {
      for (const e of G.enemies.slice()) {
        if (e.dead || e.hidden) continue;
        if (Math.hypot(e.x - p.x, e.y - p.y) < 44 + e.r) K.damageEnemy(e, p.thorns, false, p.x, p.y, 90);
      }
      K.part({ x: p.x, y: p.y, life: 0.25, max: 0.25, ring: 40, col: '#9be05a' });
    }
    G.stats.dmg += dmg;
    K.shakeAdd(5 + dmg);
    K.vibrate(40 + dmg * 20);
    const dx = p.x - sx, dy = p.y - sy, dd = Math.hypot(dx, dy) || 1;
    p.kx += dx / dd * 150; p.ky += dy / dd * 150;
    if (p.hp <= 0) {
      if (p.revive > 0) {
        p.revive--; p.hp = p.maxHp; p.shield = p.maxShield; p.invuln = 2.2;
        K.audio.sfx('levelup');
        K.burst(p.x, p.y - 4, 40, '#ffd95a', 140, { glow: true, life: 0.8 });
        G.flash = 0.5;
        if (K.ui) K.ui.toast('不屈！');
      } else {
        p.hp = 0; p.dead = true; G.deadT = 1.6;
        K.audio.sfx('dead'); K.audio.stopMusic();
        K.burst(p.x, p.y - 4, 30, '#d2434b', 120, { life: 0.8, s: 2 });
        G.shake = 12;
      }
    }
  };
  K.healPlayer = function (n) {
    const p = G.player;
    const before = p.hp;
    p.hp = Math.min(p.maxHp, p.hp + n);
    if (p.hp > before) { K.floatText(p.x, p.y - 18, '+' + (p.hp - before), '#9be05a', 1); K.audio.sfx('heal'); K.burst(p.x, p.y - 4, 8, '#9be05a', 50, { glow: true }); }
  };

  // ================= 子弹 =================
  K.spawnBullet = function (o) {
    if (G.bullets.length > 500) return;
    o.ang = Math.random() * 6;
    G.bullets.push(o);
  };
  function hitWall(b, x, y) {
    K.burst(x, y, b.flame ? 2 : 4, b.col, 60, { life: 0.2 });
    if (b.explode) K.explode(x, y, b.explode, b.dmg, {});
  }
  function updateBullets(dt) {
    const L = G.level, p = G.player;
    for (let i = G.bullets.length - 1; i >= 0; i--) {
      const b = G.bullets[i];
      b.life -= dt;
      if (b.life <= 0) { if (b.explode) K.explode(b.x, b.y, b.explode, b.dmg, {}); G.bullets.splice(i, 1); continue; }
      if (b.rot) b.ang += dt * 18;
      if (b.boomerang) {
        b.bt = (b.bt || 0) + dt;
        if (b.bt > 0.36) {
          const dx = p.x - b.x, dy = p.y - 3 - b.y, d = Math.hypot(dx, dy) || 1;
          b.vx = K.lerp(b.vx, dx / d * 300, dt * 9); b.vy = K.lerp(b.vy, dy / d * 300, dt * 9);
          if (d < 9) { G.bullets.splice(i, 1); continue; }
        }
      } else if (b.homing && b.team === 0 && b.life > 0.12) {
        const t = K.findTarget(b.x, b.y, 140);
        if (t) {
          const sp = Math.hypot(b.vx, b.vy), cur = Math.atan2(b.vy, b.vx), want = Math.atan2(t.y - b.y, t.x - b.x);
          const na = cur + K.clamp(K.angDiff(want, cur), -b.homing * dt, b.homing * dt);
          b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp;
        }
      }
      if (b.homing && b.team === 1 && b.life > 0.4) {
        const sp = Math.hypot(b.vx, b.vy), cur = Math.atan2(b.vy, b.vx), want = Math.atan2(p.y - b.y, p.x - b.x);
        const na = cur + K.clamp(K.angDiff(want, cur), -b.homing * dt, b.homing * dt);
        b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp;
      }
      const dist = Math.hypot(b.vx, b.vy) * dt;
      const steps = Math.max(1, Math.ceil(dist / 3));
      const sx = b.vx * dt / steps, sy = b.vy * dt / steps;
      let gone = false;
      for (let k = 0; k < steps && !gone; k++) {
        const ox = b.x, oy = b.y;
        b.x += sx; b.y += sy;
        const tx = Math.floor(b.x / 16), ty = Math.floor(b.y / 16);
        if (tx < 0 || ty < 0 || tx >= L.w || ty >= L.h) { gone = true; break; }
        const t = L.tiles[ty * L.w + tx];
        const wall = t === T.WALL || t === T.VOID || t === T.DOOR;
        const pr = wall ? null : L.propAt.get(ty * L.w + tx);
        if (wall || (pr && pr.solid)) {
          if (pr && pr.hp && b.team === 0) K.damageProp(pr, b.dmg);
          if (b.bounce > 0 && !pr) {
            b.bounce--;
            const wx = K.solidAt(L, Math.floor(ox / 16), ty), wy = K.solidAt(L, tx, Math.floor(oy / 16));
            if (wx || !wy) b.vx = -b.vx;
            if (wy || !wx) b.vy = -b.vy;
            b.x = ox; b.y = oy;
            continue;
          }
          if (!b.flame) hitWall(b, ox, oy);
          gone = true; break;
        }
        if (b.team === 0) {
          for (const e of G.enemies) {
            if (e.dead || e.spawnT > 0.3) continue;
            if (b.hit && b.hit.has(e)) continue;
            if (Math.hypot(e.x - b.x, (e.y - e.r * 0.3) - b.y) < e.r + b.r) {
              if (e.def.shield && !b.flame && b.vx * e.face < 0) {
                K.burst(b.x, b.y, 4, '#f6f7fb', 70, { life: 0.2 });
                K.audio.sfx('shield');
                e.squash = 0.12;
                gone = true; break;
              }
              if (b.explode) { K.explode(b.x, b.y, b.explode, b.dmg, {}); gone = true; break; }
              K.damageEnemy(e, b.dmg, b.crit, b.x - b.vx, b.y - b.vy, 45);
              if (b.poison) { e.poison = Math.max(e.poison || 0, b.poison); if (!e.poisonT) e.poisonT = 0.5; }
              if (p.boomHit > 0 && Math.random() < p.boomHit) K.explode(b.x, b.y, 24, b.dmg, { noPlayer: true, quiet: true });
              if (b.slow) e.slow = Math.max(e.slow, b.slow);
              if (b.chain) chain(e, b);
              if (b.pierce > 0) { b.pierce--; (b.hit || (b.hit = new Set())).add(e); }
              else { gone = true; break; }
            }
          }
        } else if (Math.hypot(p.x - b.x, (p.y - 2) - b.y) < p.r + b.r) {
          K.hurtPlayer(b.dmg, b.x - b.vx, b.y - b.vy);
          K.burst(b.x, b.y, 4, b.col, 50, { life: 0.2 });
          gone = true;
        }
      }
      if (gone) G.bullets.splice(i, 1);
    }
  }
  function chain(from, b) {
    let cur = from, used = new Set([from]);
    for (let n = 0; n < b.chain; n++) {
      let best = null, bd = 70;
      for (const e of G.enemies) {
        if (e.dead || used.has(e) || e.spawnT > 0) continue;
        const d = Math.hypot(e.x - cur.x, e.y - cur.y);
        if (d < bd) { bd = d; best = e; }
      }
      if (!best) break;
      G.beams.push({ x1: cur.x, y1: cur.y - 4, x2: best.x, y2: best.y - 4, t: 0.12, max: 0.12, col: '#fff2a6', zig: true });
      used.add(best);
      K.damageEnemy(best, b.dmg * 0.6, false, cur.x, cur.y, 20);
      cur = best;
    }
  }

  K.explode = function (x, y, r, dmg, o) {
    o = o || {};
    if ((o.depth || 0) > 3) return;
    if (o.noChain) o.depth = 3;
    K.shakeAdd(o.quiet ? 3 : 7);
    if (!o.quiet) { G.flash = Math.max(G.flash, 0.22); K.audio.sfx('boom'); }
    G.lights.push({ x, y, r: r * 1.9, col: o.col || '#ffb04a', life: 0.28, max: 0.28 });
    K.burst(x, y, 18, ['#f7a440', '#e8733a', '#ffd95a'], 130, { life: 0.5, s: 2, glow: true });
    K.burst(x, y, 8, '#fff2a6', 60, { life: 0.3 });
    K.part({ x, y, life: 0.25, max: 0.25, ring: r, col: '#ffd95a' });
    addDecal(x, y, 'scorch', '#14121f');
    const p = G.player;
    if (!o.noPlayer && p && Math.hypot(p.x - x, p.y - y) < r + p.r) K.hurtPlayer(o.pdmg === undefined ? dmg : o.pdmg, x, y);
    if (!o.playerOnly) {
      for (const e of G.enemies.slice()) {
        if (e.dead) continue;
        if (Math.hypot(e.x - x, e.y - y) < r + e.r) K.damageEnemy(e, dmg, false, x, y, 90);
      }
    }
    const L = G.level;
    for (let ty = Math.floor((y - r) / 16); ty <= Math.floor((y + r) / 16); ty++) {
      for (let tx = Math.floor((x - r) / 16); tx <= Math.floor((x + r) / 16); tx++) {
        const pr = L.propAt.get(ty * L.w + tx);
        if (pr && pr.hp && Math.hypot(pr.x - x, pr.y - y) < r) K.damageProp(pr, 99);
      }
    }
  };

  K.damageProp = function (pr, dmg) {
    if (pr.dead || !pr.hp) return;
    pr.hp -= dmg; pr.flash = 0.08;
    K.burst(pr.x, pr.y, 3, '#c48a52', 50, { life: 0.25 });
    if (pr.hp <= 0) {
      const L = G.level, i = pr.ty * L.w + pr.tx;
      pr.dead = true;
      L.blocked[i] = 0; L.propAt.delete(i);
      for (const l of L.lights) if (l.prop === pr) l.dead = true;
      K.burst(pr.x, pr.y, 12, ['#c48a52', '#8f5b34', '#e8c58f'], 90, { life: 0.45, s: 2, g: 200 });
      K.audio.sfx('kill');
      const def = K.PROP[pr.type];
      if (def.explode) K.explode(pr.x, pr.y, def.explode, 14, { pdmg: 2 });
      else if (K.chance(def.drop || 0)) {
        const r = Math.random();
        if (r < 0.55) K.drop('coin', pr.x, pr.y, 1);
        else if (r < 0.9) K.drop('orb', pr.x, pr.y, 10);
        else K.drop('heal', pr.x, pr.y, 1);
      }
    }
  };

  // ================= 掉落与交互 =================
  K.drop = function (type, x, y, val) {
    const a = Math.random() * 6.283, sp = K.rnd(30, 80);
    const k = { type, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, val, mag: false };
    if (type === 'weapon') k.w = val;
    if (type === 'perk') k.perk = val;
    G.pickups.push(k);
    return k;
  };
  function updatePickups(dt) {
    const p = G.player;
    for (let i = G.pickups.length - 1; i >= 0; i--) {
      const k = G.pickups[i];
      k.t += dt;
      if (k.type === 'weapon' || k.type === 'perk') continue;
      const dx = p.x - k.x, dy = p.y - k.y, d = Math.hypot(dx, dy) || 1;
      if (!k.mag && k.t > 0.4 && d < 44 * p.magnet) k.mag = true;
      if (k.mag && !p.dead) {
        k.x += dx / d * 260 * dt; k.y += dy / d * 260 * dt;
        if (d < 9) { collect(k); G.pickups.splice(i, 1); }
      } else {
        k.x += k.vx * dt; k.y += k.vy * dt;
        const f = Math.pow(0.002, dt);
        k.vx *= f; k.vy *= f;
      }
    }
  }
  function collect(k) {
    const p = G.player;
    if (k.type === 'coin') { p.coins += k.val; G.stats.coins += k.val; K.audio.sfx('coin'); K.burst(k.x, k.y, 3, '#ffd95a', 40, { life: 0.2, glow: true }); }
    else if (k.type === 'orb') { p.energy = Math.min(p.maxEnergy, p.energy + k.val); K.audio.sfx('orb'); K.burst(k.x, k.y, 3, '#8fd3ff', 40, { life: 0.2, glow: true }); }
    else if (k.type === 'heal') K.healPlayer(k.val);
    else if (k.type === 'shard') { p.shield = Math.min(p.maxShield, p.shield + 1); K.audio.sfx('pickup'); }
  }

  function updateInteract() {
    const p = G.player, L = G.level, I = K.input;
    let best = null, bd = 20;
    for (const k of G.pickups) {
      if (k.type !== 'weapon' && k.type !== 'perk') continue;
      const d = Math.hypot(k.x - p.x, k.y - p.y);
      if (d < bd) { bd = d; best = { kind: k.type, ref: k }; }
    }
    for (const pr of L.props) {
      if (pr.dead || pr.type !== 'chest' || pr.opened) continue;
      const d = Math.hypot(pr.x - p.x, pr.y - p.y);
      if (d < bd + 4) { bd = d; best = { kind: 'chest', ref: pr }; }
    }
    for (const pr of L.props) {
      if (pr.dead || pr.type !== 'shrine' || pr.used) continue;
      const d = Math.hypot(pr.x - p.x, pr.y - p.y);
      if (d < bd + 6) { bd = d; best = { kind: 'shrine', ref: pr }; }
    }
    for (const s of L.shop) {
      if (s.sold) continue;
      const d = Math.hypot(s.x - p.x, s.y + 6 - p.y);
      if (d < bd + 6) { bd = d; best = { kind: 'shop', ref: s }; }
    }
    if (L.portal) {
      const d = Math.hypot(L.portal.x - p.x, L.portal.y - p.y);
      if (d < bd + 8) best = { kind: 'portal', ref: L.portal };
    }
    G.near = best;
    if (I.interact && best) doInteract(best);
  }
  K.shopPrice = function (s) { return Math.max(1, Math.round(s.price * (G.player ? G.player.discount : 1))); };
  function doInteract(n) {
    const p = G.player, L = G.level;
    if (n.kind === 'weapon') {
      const k = n.ref, w = k.w;
      let slot = p.weapons.indexOf(null);
      if (slot < 0) { slot = p.cur; K.drop('weapon', p.x, p.y + 8, p.weapons[slot]); p.weapons[slot] = null; }
      p.weapons[slot] = w;
      G.pickups.splice(G.pickups.indexOf(k), 1);
      p.cur = slot;
      K.audio.sfx('pickup');
      if (K.ui) K.ui.toast('获得 ' + w.name);
      K.burst(p.x, p.y - 4, 10, K.RARITY[w.rar].color, 70, { glow: true });
    } else if (n.kind === 'chest') {
      const pr = n.ref;
      pr.opened = true;
      K.audio.sfx('chest');
      K.burst(pr.x, pr.y - 4, 20, '#ffd95a', 100, { glow: true, life: 0.6 });
      K.drop('weapon', pr.x, pr.y + 10, K.rollWeapon(L.depth, pr.rar));
      for (let i = 0; i < K.rndi(4, 8); i++) K.drop('coin', pr.x, pr.y, 1);
      K.drop('orb', pr.x, pr.y, 25);
    } else if (n.kind === 'shop') {
      const s = n.ref, price = K.shopPrice(s);
      if (p.coins < price) { K.audio.sfx('noenergy'); if (K.ui) K.ui.toast('金币不足'); return; }
      p.coins -= price; s.sold = true;
      K.audio.sfx('coin');
      if (s.kind === 'heal') K.healPlayer(4);
      else if (s.kind === 'energy') { p.energy = p.maxEnergy; K.audio.sfx('orb'); }
      else if (s.kind === 'shield') { p.maxShield += 1; p.shield = p.maxShield; K.audio.sfx('pickup'); }
      else if (s.kind === 'weapon') K.drop('weapon', s.x, s.y + 8, K.rollWeapon(L.depth, 2, p.luck));
      else if (s.kind === 'perk') {
        const pk = K.pick(K.PERKS.filter((x) => !x.once || !p.perks.includes(x.id)));
        pk.apply(p); p.perks.push(pk.id);
        if (K.ui) K.ui.toast('强化：' + pk.name);
        K.audio.sfx('levelup');
      }
      K.burst(s.x, s.y, 12, '#ffd95a', 80, { glow: true });
    } else if (n.kind === 'shrine') {
      const pr = n.ref;
      pr.used = true;
      const pool = K.PERKS.filter((x) => !x.once || !p.perks.includes(x.id));
      const pk = K.pick(pool);
      pk.apply(p); p.perks.push(pk.id);
      K.audio.sfx('levelup');
      K.burst(pr.x, pr.y - 6, 24, '#ffd95a', 100, { glow: true, life: 0.7 });
      if (K.ui) K.ui.toast('神龛赐福：' + pk.name);
      K.healPlayer(2);
    } else if (n.kind === 'portal') {
      K.audio.sfx('portal');
      G.fadeTo = 1; G.fadeSpeed = 3; G.nextLevel = true;
    }
  }

  // ================= 每帧 =================
  function applySlash(s) {
    const L = G.level;
    if (s.foe) {
      const p = G.player;
      if (Math.hypot(p.x - s.x, p.y - s.y) < s.reach) K.hurtPlayer(s.dmg, s.x, s.y);
      return;
    }
    const p = s.owner;
    for (const e of G.enemies.slice()) {
      if (e.dead) continue;
      const dx = e.x - p.x, dy = e.y - p.y;
      if (Math.hypot(dx, dy) < s.reach + e.r && Math.abs(K.angDiff(Math.atan2(dy, dx), s.a)) < s.arc / 2 + 0.35) K.damageEnemy(e, s.dmg, s.crit, p.x, p.y, s.knock);
    }
    const tx = Math.floor((p.x + Math.cos(s.a) * s.reach * 0.7) / 16), ty = Math.floor((p.y + Math.sin(s.a) * s.reach * 0.7) / 16);
    const pr = L.propAt.get(ty * L.w + tx);
    if (pr && pr.hp) K.damageProp(pr, s.dmg);
    K.shakeAdd(s.knock > 150 ? 3 : 1.5);
  }

  function updateFx(dt) {
    for (let i = G.parts.length - 1; i >= 0; i--) {
      const q = G.parts[i];
      q.life -= dt;
      if (q.life <= 0) { G.parts.splice(i, 1); continue; }
      if (q.drag) { const f = Math.exp(-q.drag * dt); q.vx *= f; q.vy *= f; }
      q.vy += q.g * dt;
      q.x += q.vx * dt; q.y += q.vy * dt;
    }
    for (let i = G.texts.length - 1; i >= 0; i--) {
      const t = G.texts[i];
      t.life -= dt; t.y += t.vy * dt; t.vy *= Math.exp(-4 * dt);
      if (t.life <= 0) G.texts.splice(i, 1);
    }
    for (let i = G.slashes.length - 1; i >= 0; i--) {
      const s = G.slashes[i];
      s.t += dt;
      if (!s.done && s.t >= s.hitT) { s.done = true; applySlash(s); }
      if (s.t >= s.dur) G.slashes.splice(i, 1);
    }
    for (let i = G.beams.length - 1; i >= 0; i--) { G.beams[i].t -= dt; if (G.beams[i].t <= 0) G.beams.splice(i, 1); }
    for (let i = G.lights.length - 1; i >= 0; i--) { G.lights[i].life -= dt; if (G.lights[i].life <= 0) G.lights.splice(i, 1); }
    for (let i = G.zones.length - 1; i >= 0; i--) {
      const z = G.zones[i];
      z.t -= dt;
      if (z.t <= 0) {
        G.zones.splice(i, 1);
        K.explode(z.x, z.y, z.r, 0, { playerOnly: true, pdmg: z.dmg, col: z.col, quiet: true, noChain: true });
        K.audio.sfx('boom');
      }
    }
    const L = G.level;
    if (L) {
      for (const d of L.decals) d.life -= dt;
      for (const pr of L.props) { if (pr.flash > 0) pr.flash -= dt; pr.t += dt; }
      if (L.portal) L.portal.t += dt;
    }
    if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 28);
    if (G.flash > 0) G.flash = Math.max(0, G.flash - dt * 2.2);
  }
  function updateCamera(dt) {
    const p = G.player, V = K.view;
    if (!p || G.state === 'title') return;
    const tx = p.x - V.w / 2, ty = p.y - V.h / 2 - 6;
    const f = 1 - Math.exp(-16 * dt);
    G.cam.x += (tx - G.cam.x) * f; G.cam.y += (ty - G.cam.y) * f;
  }

  K.update = function (dt) {
    G.time += dt;
    const I = K.input;
    I.poll();
    if (G.hitStop > 0) { G.hitStop -= dt; I.clearEdges(); return; }
    if (G.state === 'play') {
      G.stats.time += dt;
      updatePlayer(dt);
      updateEnemies(dt);
      updateBullets(dt);
      updatePickups(dt);
      updateRoom(dt);
      updateInteract();
      if (G.pendingPerks > 0 && G.state === 'play' && !G.player.dead && G.bossT <= 0) K.offerPerks();
      if (G.player.dead) { G.deadT -= dt; if (G.deadT <= 0) K.gameOver(); }
      if (G.winT > 0) { G.winT -= dt; if (G.winT <= 0) K.victory(); }
      if (G.nextLevel && G.fade >= 1) { G.nextLevel = false; K.startLevel(G.depth + 1); }
    }
    updateFx(dt);
    updateCamera(dt);
    if (G.fade !== G.fadeTo) {
      const d = G.fadeSpeed * dt;
      G.fade = G.fade < G.fadeTo ? Math.min(G.fadeTo, G.fade + d) : Math.max(G.fadeTo, G.fade - d);
    }
    if (I.pause) {
      if (G.state === 'play') K.pause();
      else if (G.state === 'pause') K.resume();
    }
    I.clearEdges();
  };

  K.offerPerks = function () {
    const p = G.player;
    const pool = K.PERKS.filter((x) => !x.once || !p.perks.includes(x.id));
    const picks = K.shuffle(pool.slice()).slice(0, 3);
    G.pendingPerks--;
    G.state = 'perk';
    K.ui.perkChoice(picks, (pk) => {
      pk.apply(p); p.perks.push(pk.id);
      K.audio.sfx('pickup');
      if (G.pendingPerks > 0) K.offerPerks(); else { G.state = 'play'; }
    });
  };
})();
