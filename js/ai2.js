/* 星烬骑士 - 扩充 AI：孢子菇 / 萨满 / 盾卫 / 石像鬼 / 宝箱怪 / 巨像 / 精魂 / 刺客 / 星烬君主
   通过 K.AI 注入，不改动 entities.js 里已有的 AI 实现 */
(function () {
  'use strict';
  const K = window.K, G = K.G;
  if (!K.AI) return;

  // ---------- 与 entities.js 内部一致的辅助函数 ----------
  function emove(e, dx, dy) { return K.moveEnt(G.level, e, dx, dy, e.def.through); }
  function shot(e, ang, sp, dmg, o) {
    K.spawnBullet(Object.assign({
      x: e.x, y: e.y - e.r * 0.4, vx: Math.cos(ang) * sp * e.bsMul, vy: Math.sin(ang) * sp * e.bsMul,
      dmg: dmg || 1, life: 4, r: 3, col: '#ff6b8b', team: 1
    }, o || {}));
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
  function warpTo(e, x, y, minD) {
    const f = K.roomFreeTile(G.level, e.room, x, y, minD || 26);
    K.burst(e.x, e.y, 14, e.def.col, 90, { glow: true });
    e.x = f[0]; e.y = f[1]; e.ox = e.x; e.oy = e.y;
    K.burst(e.x, e.y, 14, e.def.col, 90, { glow: true });
    K.audio.sfx('portal');
  }
  function addZone(x, y, r, delay, dmg, col) {
    G.zones.push({ x, y, r, t: delay, dur: delay, dmg, col: col || '#ff6b8b' });
    K.audio.sfx('warn');
  }
  function foeSlash(e, reach, arc, dmg, spr) {
    G.slashes.push({
      x: e.x, y: e.y - 1, a: e.aimA, arc: arc, reach: reach, t: 0, dur: 0.3, hitT: 0.12,
      spr: spr || 'w_sword', face: e.face, foe: true, dmg: dmg, done: false
    });
  }
  const blink = (t, n) => (Math.floor(t * n) % 2) ? 1 : 0;
  const slowK = (e) => (e.slow > 0 ? 0.5 : 1);

  Object.assign(K.AI, {
    // 孢子菇：跳着靠近，周期性在玩家脚下放孢子圈并散出一圈孢子
    spore(e, dt, ux, uy, d) {
      K.AI.hop(e, dt, ux, uy, d);
      if (e.act === 'wind') {
        e.actT -= dt;
        e.tele = blink(e.actT, 14);
        if (e.actT <= 0) {
          const p = G.player;
          addZone(p.x + K.rnd(-10, 10), p.y + K.rnd(-8, 8), 16, 0.95, e.dmg, '#d2434b');
          ring(e, 5, 62, 1, '#d2434b');
          K.audio.sfx('pistol');
          e.act = ''; e.cd = K.rnd(2.6, 3.8);
        }
      } else {
        e.cd -= dt;
        if (e.cd <= 0 && d < 150 && K.los(G.level, e.x, e.y, G.player.x, G.player.y)) {
          e.act = 'wind'; e.actT = 0.55; K.audio.sfx('warn');
        }
      }
    },

    // 萨满：保持距离，优先治疗受伤最重的同伴，否则放追踪法球
    support(e, dt, ux, uy, d) {
      const def = e.def, sp = def.speed * slowK(e);
      let mx = 0, my = 0;
      if (d > 124) { mx = ux; my = uy; }
      else if (d < 72) { mx = -ux; my = -uy; }
      e.strafeT -= dt;
      if (e.strafeT <= 0) { e.strafe = K.pick([-1, 1, 0]); e.strafeT = K.rnd(1, 2); }
      mx += -uy * e.strafe * 0.6; my += ux * e.strafe * 0.6;
      const l = Math.hypot(mx, my) || 1;
      if (e.st !== 'wind') emove(e, mx / l * sp * dt, my / l * sp * dt);
      e.aimA = Math.atan2(uy, ux);
      if (e.st === 'wind') {
        e.stT -= dt;
        e.tele = blink(e.stT, 16);
        if (e.stT <= 0) {
          let worst = null, wf = 0.999;
          for (const o of G.enemies) {
            if (o.dead || o === e || o.hidden || o.spawnT > 0) continue;
            const f = o.hp / o.maxHp;
            if (f < wf) { wf = f; worst = o; }
          }
          if (worst) {
            const heal = Math.max(2, Math.round(worst.maxHp * 0.18));
            worst.hp = Math.min(worst.maxHp, worst.hp + heal);
            K.burst(worst.x, worst.y - worst.r * 0.4, 10, '#9be05a', 70, { glow: true });
            K.floatText(worst.x, worst.y - worst.r - 10, '+' + heal, '#9be05a', 1);
            G.beams.push({ x1: e.x, y1: e.y - 6, x2: worst.x, y2: worst.y - worst.r * 0.4, t: 0.3, max: 0.3, col: '#9be05a', zig: false });
            K.audio.sfx('heal');
          } else {
            shot(e, aimAt(e, def.bs), def.bs, e.dmg, { col: '#d57ae0', r: 3, homing: 2.2, life: 5 });
            K.audio.sfx('magic');
          }
          e.st = 'idle'; e.cd = def.cd * K.rnd(0.85, 1.2);
        }
      } else {
        e.cd -= dt;
        if (e.cd <= 0 && d < 210) { e.st = 'wind'; e.stT = 0.5; K.audio.sfx('warn'); }
      }
    },

    // 盾卫：正面格挡由子弹逻辑处理，这里只负责稳步推进 + 重挥砍
    guard(e, dt, ux, uy, d) {
      const p = G.player, sp = e.def.speed * slowK(e);
      const reach = e.r + p.r + 14;
      e.aimA = Math.atan2(uy, ux);
      if (e.st === 'wind') {
        e.stT -= dt;
        e.tele = blink(e.stT, 14);
        if (e.stT <= 0) {
          e.st = 'strike'; e.stT = 0.32;
          foeSlash(e, reach + 6, 1.5, e.dmg);
          K.audio.sfx('swing2');
        }
      } else if (e.st === 'strike') {
        e.stT -= dt;
        if (e.stT <= 0) { e.st = 'idle'; e.cd = K.rnd(0.9, 1.4); }
      } else {
        if (d > e.r + p.r + 4) emove(e, ux * sp * dt, uy * sp * dt);
        e.cd -= dt;
        if (d < reach && e.cd <= 0) { e.st = 'wind'; e.stT = 0.55; K.audio.sfx('warn'); }
      }
    },

    // 石像鬼：盘旋 → 后撤蓄力 → 俯冲
    swoop(e, dt, ux, uy, d) {
      const p = G.player, sp = e.def.speed * slowK(e);
      if (e.st === 'idle') {
        e.wob += dt * 3.2;
        const a = Math.atan2(uy, ux) + Math.sin(e.wob) * 1.1 + 0.5;
        e.vx = K.lerp(e.vx, Math.cos(a) * sp, dt * 3);
        e.vy = K.lerp(e.vy, Math.sin(a) * sp, dt * 3);
        emove(e, e.vx * dt, e.vy * dt);
        e.z = K.lerp(e.z, 9 + Math.sin(e.t * 5) * 2, dt * 6);
        e.cd -= dt;
        if (e.cd <= 0 && d < 130 && K.los(G.level, e.x, e.y, p.x, p.y)) {
          e.st = 'wind'; e.stT = 0.5; e.cx = ux; e.cy = uy; K.audio.sfx('warn');
        }
      } else if (e.st === 'wind') {
        e.stT -= dt;
        e.cx = K.lerp(e.cx, ux, dt * 4); e.cy = K.lerp(e.cy, uy, dt * 4);
        const l = Math.hypot(e.cx, e.cy) || 1;
        e.cx /= l; e.cy /= l;
        e.tele = blink(e.stT, 16);
        emove(e, -e.cx * 22 * dt, -e.cy * 22 * dt);
        e.z = K.lerp(e.z, 13, dt * 6);
        if (e.stT <= 0) { e.st = 'dive'; e.stT = 0.55; K.audio.sfx('dash'); }
      } else {
        emove(e, e.cx * 235 * dt, e.cy * 235 * dt);
        e.z = K.lerp(e.z, 0, dt * 9);
        e.stT -= dt;
        if (Math.random() < 0.5) K.part({ x: e.x, y: e.y - e.z, life: 0.22, col: '#8b8fa3', s: 1 });
        if (e.stT <= 0) { e.st = 'idle'; e.cd = K.rnd(1.6, 2.6); }
      }
    },

    // 宝箱怪：平时伪装成宝箱（hidden 由 updateEnemies 负责显形），显形后跃咬
    mimic(e, dt, ux, uy, d) {
      const sp = e.def.speed * slowK(e);
      if (e.st === 'idle') {
        emove(e, ux * sp * dt, uy * sp * dt);
        e.cd -= dt;
        if (e.cd <= 0 && d < 62) { e.st = 'wind'; e.stT = 0.34; K.audio.sfx('warn'); }
      } else if (e.st === 'wind') {
        e.stT -= dt;
        e.squash = Math.max(e.squash, 0.1);
        e.tele = blink(e.stT, 18);
        if (e.stT <= 0) { e.st = 'bite'; e.stT = 0.36; e.cx = ux; e.cy = uy; K.audio.sfx('dash'); }
      } else {
        emove(e, e.cx * 250 * dt, e.cy * 250 * dt);
        e.z = Math.sin((1 - e.stT / 0.36) * Math.PI) * 10;
        e.stT -= dt;
        if (e.stT <= 0) {
          e.st = 'idle'; e.z = 0; e.cd = K.rnd(0.9, 1.5); e.squash = 0.25;
          K.burst(e.x, e.y + e.r, 6, '#8f5b34', 60, { life: 0.25 });
        }
      }
    },

    // 巨像：缓慢逼近，蓄力后环形弹幕 + 落石预警圈 + 震屏
    golem(e, dt, ux, uy, d) {
      const def = e.def, p = G.player, sp = def.speed * slowK(e);
      if (e.st === 'wind') {
        e.stT -= dt;
        e.tele = blink(e.stT, 14);
        if (Math.random() < 0.4) {
          K.part({ x: e.x + K.rnd(-9, 9), y: e.y + K.rnd(-9, 9), vy: -30, life: 0.4, col: def.col, s: 2, glow: true });
        }
        if (e.stT <= 0) {
          ring(e, G.depth > 6 ? 16 : 12, 78, e.dmg, def.col);
          addZone(p.x, p.y, 22, 0.9, e.dmg, def.col);
          K.shakeAdd(5);
          K.part({ x: e.x, y: e.y, life: 0.3, max: 0.3, ring: 46, col: def.col });
          K.audio.sfx('boom');
          e.st = 'idle'; e.cd = K.rnd(2.6, 3.8);
        }
      } else {
        if (d > 40) emove(e, ux * sp * dt, uy * sp * dt);
        e.cd -= dt;
        if (e.cd <= 0 && d < 170) { e.st = 'wind'; e.stT = 0.9; K.audio.sfx('warn'); }
      }
    },

    // 烈焰精魂：飞行 + 三向弹 + 火星
    wisp(e, dt, ux, uy, d) {
      const def = e.def, sp = def.speed * slowK(e);
      e.wob += dt * 4;
      const a = Math.atan2(uy, ux) + Math.sin(e.wob) * 1.2 + (d < 60 ? Math.PI : 0);
      e.vx = K.lerp(e.vx, Math.cos(a) * sp, dt * 3.5);
      e.vy = K.lerp(e.vy, Math.sin(a) * sp, dt * 3.5);
      emove(e, e.vx * dt, e.vy * dt);
      e.z = 6 + Math.sin(e.t * 8) * 2;
      if (Math.random() < dt * 14) {
        K.part({ x: e.x + K.rnd(-3, 3), y: e.y - e.z + K.rnd(-3, 3), vy: 14, life: 0.35, col: K.pick(['#f7a440', '#e8733a', '#ffd95a']), s: 1, glow: true });
      }
      if (e.st === 'wind') {
        e.stT -= dt;
        e.tele = blink(e.stT, 18);
        if (e.stT <= 0) {
          const b = aimAt(e, 105);
          for (let i = -1; i <= 1; i++) shot(e, b + i * 0.32, 105, e.dmg, { col: '#ff9a3a', r: 2 });
          K.audio.sfx('magic');
          e.st = 'idle'; e.cd = K.rnd(1.6, 2.6);
        }
      } else {
        e.cd -= dt;
        if (e.cd <= 0 && d < 170 && K.los(G.level, e.x, e.y, G.player.x, G.player.y)) {
          e.st = 'wind'; e.stT = 0.42; K.audio.sfx('warn');
        }
      }
    },

    // 暗影刺客：近身挥砍 + 闪现到玩家身后立刻出手
    blink(e, dt, ux, uy, d) {
      const p = G.player, sp = e.def.speed * slowK(e);
      const reach = e.r + p.r + 12;
      e.aimA = Math.atan2(uy, ux);
      if (e.st === 'wind') {
        e.stT -= dt;
        e.tele = 1;
        if (e.stT <= 0) {
          e.st = 'strike'; e.stT = 0.3;
          foeSlash(e, reach + 8, 2.0, e.dmg);
          K.audio.sfx('swing');
        }
      } else if (e.st === 'strike') {
        e.stT -= dt;
        if (e.stT <= 0) { e.st = 'idle'; e.cd = K.rnd(0.6, 1.0); }
      } else {
        if (d > e.r + p.r + 4) emove(e, ux * sp * dt, uy * sp * dt);
        e.cd -= dt;
        if (d < reach && e.cd <= 0) { e.st = 'wind'; e.stT = 0.3; K.audio.sfx('warn'); }
        e.cd2 -= dt;
        if (e.cd2 <= 0 && d > 60 && d < 220) {
          warpTo(e, p.x - p.face * 26, p.y, 26);
          e.cd2 = K.rnd(3.2, 5);
          e.aimA = Math.atan2(p.y - e.y, p.x - e.x);
          e.st = 'wind'; e.stT = 0.28;
        }
      }
    },

    // 星烬君主：三阶段 —— 新星 / 冲锋 / 星雨 / 螺旋 / 召唤
    bossStar(e, dt, ux, uy, d) {
      const p = G.player;
      const ph = e.hp < e.maxHp * 0.34 ? 2 : e.hp < e.maxHp * 0.67 ? 1 : 0;
      const seqs = [
        ['nova', 'charge', 'starRain', 'spiral'],
        ['nova', 'charge', 'starRain', 'spiral', 'summon'],
        ['nova', 'charge', 'starRain', 'spiral', 'summon', 'nova']
      ];
      const seq = seqs[ph];
      const fast = ph === 2 ? 0.72 : ph === 1 ? 0.86 : 1;
      if (e.st === 'idle') {
        e.z = 5 + Math.sin(e.t * 3) * 2;
        if (d > 96) emove(e, ux * 34 * dt, uy * 34 * dt);
        e.stT -= dt;
        if (e.stT <= 0) {
          e.act = seq[e.actI = (e.actI + 1) % seq.length];
          if (e.act === 'charge') { e.st = 'wind'; e.stT = 0.6 * fast; e.cx = ux; e.cy = uy; K.audio.sfx('warn'); }
          else if (e.act === 'spiral') { e.st = 'spiral'; e.stT = 2.6 * fast; e.sub = 0; }
          else { e.st = 'wind'; e.stT = 0.5 * fast; e.vol = 0; }
        }
      } else if (e.st === 'wind') {
        e.stT -= dt;
        e.tele = blink(e.stT, 16);
        if (e.stT <= 0) {
          if (e.act === 'nova') {
            e.vol++;
            ring(e, ph === 2 ? 22 : 16, 86, e.dmg, '#ffd95a');
            if (ph >= 1) ring(e, 10, 60, e.dmg, '#8fd3ff');
            K.audio.sfx('magic');
            if (e.vol >= (ph === 2 ? 3 : 2)) { e.st = 'idle'; e.stT = 0.8 * fast; } else e.stT = 0.38;
          } else if (e.act === 'starRain') {
            const n = ph === 2 ? 9 : ph === 1 ? 7 : 5;
            for (let i = 0; i < n; i++) {
              addZone(p.x + K.rnd(-60, 60), p.y + K.rnd(-46, 46), 17, 0.8 + i * 0.07, e.dmg, i % 2 ? '#8fd3ff' : '#ffd95a');
            }
            e.st = 'idle'; e.stT = 1.0 * fast;
          } else if (e.act === 'summon') {
            summon(e, 'starBat', 3, 4);
            e.st = 'idle'; e.stT = 0.9;
          } else { e.st = 'charge'; e.stT = 0.7; K.audio.sfx('dash'); }
        }
      } else if (e.st === 'charge') {
        const hit = emove(e, e.cx * 255 * dt, e.cy * 255 * dt);
        e.stT -= dt;
        e.z = 3;
        K.part({ x: e.x + K.rnd(-8, 8), y: e.y + K.rnd(-6, 8), vy: -18, life: 0.35, col: K.pick(['#ffd95a', '#8fd3ff', '#f6f7fb']), s: 2, glow: true });
        if (hit || e.stT <= 0) {
          if (hit) K.shakeAdd(6);
          ring(e, 14, 92, 2, '#8fd3ff');
          K.audio.sfx('boom');
          e.st = 'idle'; e.stT = 0.75 * fast;
        }
      } else {
        e.stT -= dt; e.sub -= dt;
        if (e.sub <= 0) {
          e.sub = ph === 2 ? 0.07 : 0.09; e.rot += 0.31;
          for (let k = 0; k < 3; k++) shot(e, e.rot + k * 2.094, 92, 2, { col: k ? '#8fd3ff' : '#ffd95a' });
        }
        if (e.stT <= 0) { e.st = 'idle'; e.stT = 0.8; }
      }
    }
  });
})();
