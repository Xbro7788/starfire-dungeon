/* 星烬骑士 - 界面：菜单 / 提示 / HUD 文字 */
(function () {
  'use strict';
  const K = window.K, G = K.G;
  const $ = (id) => document.getElementById(id);
  const UI = K.ui = { cur: 'title' };
  const MENUS = ['title', 'class', 'perk', 'pause', 'over', 'set', 'help'];
  let toastT = 0, titleT = 0, back = 'title', promptKey = '', cdKey = '', wasPlay = false;

  /** 按整数倍放大显示，避免非整数缩放造成的像素错位 */
  function fitCanvas(cv, maxPx) {
    const k = Math.max(1, Math.floor(maxPx / cv.width));
    cv.style.width = (cv.width * k) + 'px';
    cv.style.height = (cv.height * k) + 'px';
    return cv;
  }
  function iconCanvas(name) {
    const s = K.S(name);
    const cv = K.canvas(s.aw, s.ah);
    const g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(s.c, 0, 0);
    cv.className = 'px';
    return cv;
  }

  UI.show = function (name) {
    for (const m of MENUS) $('menu-' + m).classList.toggle('on', m === name);
    UI.cur = name || '';
  };

  function act(a) {
    if (a === 'play' || a === 'again') { UI.show('class'); }
    else if (a === 'back') UI.show('title');
    else if (a === 'help') { back = UI.cur; UI.show('help'); }
    else if (a === 'helpback') UI.show(back);
    else if (a === 'set') { back = UI.cur; syncSettings(); UI.show('set'); }
    else if (a === 'setback') { K.persist(); UI.show(back); }
    else if (a === 'resume') K.resume();
    else if (a === 'quit') K.toTitle();
    else if (a === 'fs') {
      const d = document;
      if (d.fullscreenElement) d.exitFullscreen && d.exitFullscreen();
      else { const el = d.documentElement; (el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen || function () {}).call(el); }
    }
  }

  function buildClassCards() {
    const box = $('classCards');
    box.innerHTML = '';
    K.CLASSES.forEach((c) => {
      const b = document.createElement('button');
      b.className = 'card';
      b.appendChild(fitCanvas(K.heroCanvas(c.id, 1), window.innerHeight < 420 ? 56 : 112));
      const nm = document.createElement('div'); nm.className = 'nm'; nm.textContent = c.name;
      const st = document.createElement('div'); st.className = 'st';
      st.textContent = '生命 ' + c.hp + ' · 护盾 ' + c.shield + ' · 能量 ' + c.energy;
      const ds = document.createElement('div'); ds.className = 'ds';
      ds.innerHTML = '<b style="color:#9af3ea">' + c.skill.name + '</b><br>' + c.skill.desc;
      b.append(nm, st, ds);
      b.addEventListener('click', () => { K.audio.init(); K.audio.resume(); K.audio.sfx('click'); K.startGame(c.id); });
      box.appendChild(b);
    });
  }

  function syncSettings() {
    const s = K.settings;
    $('volMus').value = Math.round(s.mus * 100);
    $('volSfx').value = Math.round(s.sfx * 100);
    $('tgLight').textContent = s.light ? '开' : '关';
    $('tgShake').textContent = s.shake ? '开' : '关';
    $('tgVib').textContent = s.vib ? '开' : '关';
  }
  function buildSettings() {
    const s = K.settings;
    $('volMus').addEventListener('input', (e) => { s.mus = e.target.value / 100; K.audio.setVol(s.mus, s.sfx); });
    $('volSfx').addEventListener('input', (e) => { s.sfx = e.target.value / 100; K.audio.setVol(s.mus, s.sfx); K.audio.sfx('coin'); });
    const tg = (id, key) => $(id).addEventListener('click', () => { s[key] = !s[key]; K.audio.sfx('click'); syncSettings(); if (key === 'shake') K.shakeAdd(6); });
    tg('tgLight', 'light'); tg('tgShake', 'shake'); tg('tgVib', 'vib');
  }

  UI.init = function () {
    document.querySelectorAll('canvas[data-ic]').forEach((cv) => {
      const s = K.S(cv.dataset.ic);
      cv.width = s.c.width; cv.height = s.c.height;
      const g = cv.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.drawImage(s.c, 0, 0);
    });
    document.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => {
      K.audio.init(); K.audio.resume(); K.audio.sfx('click'); act(b.dataset.act);
    }));
    buildClassCards();
    buildSettings();
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Enter' && UI.cur === 'title') { K.audio.init(); act('play'); }
      else if (e.code === 'Escape' && UI.cur === 'class') act('back');
      else if (e.code === 'Escape' && UI.cur === 'help') act('helpback');
      else if (e.code === 'Escape' && UI.cur === 'set') act('setback');
    });
    UI.refreshBest();
  };

  UI.refreshBest = function () {
    const s = K.save;
    $('best').textContent = s.runs ? '最远 ' + (Math.floor((s.best - 1) / 3) + 1) + '-' + ((s.best - 1) % 3 + 1) + ' · 累计击杀 ' + s.kills + (s.wins ? ' · 通关 ' + s.wins + ' 次' : '') : '';
  };

  UI.toast = function (text) {
    const el = $('toast');
    el.textContent = text; el.classList.add('on');
    toastT = 1.7;
  };
  UI.titleCard = function (big, sub) {
    const el = $('titlecard');
    el.querySelector('.big').textContent = big;
    el.querySelector('.sub').textContent = sub;
    el.classList.add('on');
    titleT = 2.4;
  };
  UI.bossBar = function (name) {
    const el = $('bossbar');
    el.classList.toggle('on', !!name);
    if (name) { el.querySelector('.nm').textContent = name; el.querySelector('.bar i').style.width = '100%'; }
  };
  UI.setSkillIcon = function (cls) {
    const cv = $('btnSkill').querySelector('canvas');
    const s = K.S(cls.skill.icon);
    cv.width = s.c.width; cv.height = s.c.height;
    const g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(s.c, 0, 0);
  };

  UI.perkChoice = function (picks, cb) {
    const box = $('perkCards');
    box.innerHTML = '';
    picks.forEach((pk) => {
      const b = document.createElement('button');
      b.className = 'card';
      b.appendChild(fitCanvas(iconCanvas(pk.icon), window.innerHeight < 420 ? 56 : 88));
      const nm = document.createElement('div'); nm.className = 'nm'; nm.textContent = pk.name;
      const ds = document.createElement('div'); ds.className = 'ds'; ds.textContent = pk.desc;
      b.append(nm, ds);
      b.addEventListener('click', () => { UI.show(null); cb(pk); });
      box.appendChild(b);
    });
    UI.show('perk');
  };

  UI.showOver = function (win) {
    const st = G.stats, p = G.player;
    $('overTitle').textContent = win ? '通关！星烬重燃' : '你倒下了';
    $('overTitle').style.color = win ? '#ffd95a' : '#ef7d57';
    const mm = Math.floor(st.time / 60), ss = Math.floor(st.time % 60);
    const rows = [
      ['到达', (Math.floor((G.depth - 1) / 3) + 1) + '-' + ((G.depth - 1) % 3 + 1) + ' ' + G.level.biome.name],
      ['击杀', st.kills], ['金币', st.coins], ['等级', p.lvl],
      ['强化', p.perks.length], ['用时', mm + ' 分 ' + (ss < 10 ? '0' : '') + ss + ' 秒']
    ];
    $('overStats').innerHTML = rows.map((r) => '<b>' + r[0] + '</b><span>' + r[1] + '</span>').join('');
    UI.show('over');
  };

  const SHOP_NAME = { heal: '生命药水', energy: '能量水晶', shield: '护盾碎片', weapon: '武器箱', perk: '神秘强化' };
  function promptText(n) {
    const p = G.player;
    if (n.kind === 'weapon') {
      const w = n.ref.w, d = w.d;
      const dmg = Math.round(w.dmg * 10) / 10;
      return '拾取 ' + w.name + '　伤害 ' + dmg + (d.pellets > 1 ? '×' + d.pellets : '') + '　耗能 ' + w.energy;
    }
    if (n.kind === 'chest') return '打开宝箱';
    if (n.kind === 'portal') return '进入传送门';
    if (n.kind === 'shop') return '购买 ' + SHOP_NAME[n.ref.kind] + '（' + K.shopPrice(n.ref) + ' 金币）';
    if (n.kind === 'shrine') return '向神龛祈祷（免费强化 + 回复生命）';
    return '';
  }

  UI.update = function (dt) {
    if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.remove('on'); }
    if (titleT > 0) { titleT -= dt; if (titleT <= 0) $('titlecard').classList.remove('on'); }
    const p = G.player, play = G.state === 'play';
    if (G.boss && play) {
      const w = Math.max(0, G.boss.hp / G.boss.maxHp * 100).toFixed(1) + '%';
      const bar = $('bossbar').querySelector('.bar i');
      if (bar.style.width !== w) bar.style.width = w;
    }
    let key = '';
    if (play && G.near) key = G.near.kind + (G.near.kind === 'weapon' ? G.near.ref.w.id + G.near.ref.w.rar : '') + (G.near.kind === 'shop' ? G.near.ref.kind + G.near.ref.price : '');
    if (key !== promptKey) {
      promptKey = key;
      const el = $('prompt');
      el.classList.toggle('on', !!key);
      if (key) el.textContent = promptText(G.near);
      $('btnInteract').classList.toggle('show', !!key);
    }
    if (p) {
      const max = p.cls.skill.cd * p.cdMul;
      const cd = p.skillCd > 0 ? p.skillCd : 0;
      const ck = p.skillT > 0 ? 'A' + Math.ceil(p.skillT) : Math.ceil(cd * 10);
      if (ck !== cdKey) {
        cdKey = ck;
        const btn = $('btnSkill');
        btn.style.setProperty('--cd', (cd / max).toFixed(3));
        btn.querySelector('.cdt').textContent = cd > 0 ? Math.ceil(cd) : '';
      }
    }
    $('btnPause').style.visibility = (G.state === 'play' || G.state === 'pause') ? 'visible' : 'hidden';
    if (play !== wasPlay) { wasPlay = play; document.body.classList.toggle('playing', play); }
  };
})();
