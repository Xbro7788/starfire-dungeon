/* 星烬骑士 - 输入：键盘 / 鼠标 / 触屏摇杆与按钮 */
(function () {
  'use strict';
  const K = window.K;
  const I = K.input = {
    mx: 0, my: 0, fire: false, mouseFire: false, keyFire: false, touchFire: false,
    mouseX: 0, mouseY: 0, mouseMoved: false, touchAim: false, tAimX: 0, tAimY: 0,
    skill: false, swap: false, interact: false, pause: false, touch: false, anyKey: false
  };
  const keys = {};
  const MOVE = {
    KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1],
    KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0]
  };
  function updMove() {
    let x = 0, y = 0;
    for (const k in MOVE) if (keys[k]) { x += MOVE[k][0]; y += MOVE[k][1]; }
    I.kx = x; I.ky = y;
  }
  window.addEventListener('keydown', (e) => {
    if (e.repeat) { if (MOVE[e.code] || e.code === 'Space' || e.code === 'Tab') e.preventDefault(); return; }
    K.audio.init(); K.audio.resume();
    keys[e.code] = true;
    I.anyKey = true;
    if (MOVE[e.code]) { updMove(); e.preventDefault(); }
    else if (e.code === 'KeyJ') { I.keyFire = true; e.preventDefault(); }
    else if (e.code === 'Space' || e.code === 'KeyK') { I.skill = true; e.preventDefault(); }
    else if (e.code === 'KeyQ' || e.code === 'Tab') { I.swap = true; e.preventDefault(); }
    else if (e.code === 'KeyE' || e.code === 'KeyF') { I.interact = true; e.preventDefault(); }
    else if (e.code === 'Escape' || e.code === 'KeyP') { I.pause = true; e.preventDefault(); }
  });
  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
    if (MOVE[e.code]) updMove();
    else if (e.code === 'KeyJ') I.keyFire = false;
  });
  window.addEventListener('blur', () => {
    for (const k in keys) keys[k] = false;
    updMove(); I.keyFire = false; I.mouseFire = false;
  });

  function setupMouse(cv) {
    cv.addEventListener('mousemove', (e) => { I.mouseX = e.clientX; I.mouseY = e.clientY; I.mouseMoved = true; });
    cv.addEventListener('mousedown', (e) => {
      if (e.button !== 0) return;
      K.audio.init(); K.audio.resume();
      I.mouseX = e.clientX; I.mouseY = e.clientY; I.mouseFire = true; I.mouseMoved = true;
    });
    window.addEventListener('mouseup', (e) => { if (e.button === 0) I.mouseFire = false; });
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  function setupTouch() {
    const $ = (id) => document.getElementById(id);
    const zone = $('joyZone'), base = $('joyBase'), knob = $('joyKnob');
    let jid = null, ox = 0, oy = 0;
    const MAXR = 44;
    zone.addEventListener('pointerdown', (e) => {
      if (jid !== null) return;
      jid = e.pointerId;
      try { zone.setPointerCapture(jid); } catch (err) { /* ignore */ }
      ox = e.clientX; oy = e.clientY;
      base.style.display = 'block';
      base.style.left = (ox - 56) + 'px'; base.style.top = (oy - 56) + 'px';
      knob.style.transform = 'translate(0px,0px)';
      setTouch(true);
      e.preventDefault();
    });
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== jid) return;
      let dx = e.clientX - ox, dy = e.clientY - oy;
      const d = Math.hypot(dx, dy);
      if (d > MAXR) { dx = dx / d * MAXR; dy = dy / d * MAXR; }
      knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      if (d < MAXR * 0.12) { I.jx = 0; I.jy = 0; } else { const k = Math.min(1, (d - MAXR * 0.12) / (MAXR * 0.7)); I.jx = dx / d * k; I.jy = dy / d * k; }
      e.preventDefault();
    });
    const jend = (e) => {
      if (e.pointerId !== jid) return;
      jid = null; I.jx = 0; I.jy = 0;
      base.style.display = 'none';
    };
    zone.addEventListener('pointerup', jend);
    zone.addEventListener('pointercancel', jend);
    zone.addEventListener('lostpointercapture', jend);

    const hold = (el, down, up) => {
      el.addEventListener('pointerdown', (e) => { try { el.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ } setTouch(true); down(e); e.preventDefault(); e.stopPropagation(); });
      if (up) {
        el.addEventListener('pointerup', (e) => { up(e); e.preventDefault(); });
        el.addEventListener('pointercancel', (e) => { up(e); });
      }
    };
    const atk = $('btnAttack');
    let aid = null, ax = 0, ay = 0;
    hold(atk, (e) => {
      aid = e.pointerId;
      const r = atk.getBoundingClientRect();
      ax = r.left + r.width / 2; ay = r.top + r.height / 2;
      I.touchFire = true; I.touchAim = false;
      atk.classList.add('on');
    }, (e) => {
      if (e.pointerId !== aid) return;
      aid = null; I.touchFire = false; I.touchAim = false;
      atk.classList.remove('on');
    });
    atk.addEventListener('pointermove', (e) => {
      if (e.pointerId !== aid) return;
      const dx = e.clientX - ax, dy = e.clientY - ay;
      if (Math.hypot(dx, dy) > 18) { I.touchAim = true; I.tAimX = dx; I.tAimY = dy; } else I.touchAim = false;
      e.preventDefault();
    });
    hold($('btnSkill'), () => { I.skill = true; });
    hold($('btnSwap'), () => { I.swap = true; });
    hold($('btnInteract'), () => { I.interact = true; });
    hold($('btnPause'), () => { I.pause = true; });

    window.addEventListener('touchstart', () => setTouch(true), { passive: true });
  }
  function setTouch(v) {
    if (I.touch === v) return;
    I.touch = v;
    document.body.classList.toggle('touch', v);
  }
  I.jx = 0; I.jy = 0; I.kx = 0; I.ky = 0;

  /** 每帧调用：汇总移动向量与开火状态 */
  I.poll = function () {
    let x = I.jx + I.kx, y = I.jy + I.ky;
    const l = Math.hypot(x, y);
    if (l > 1) { x /= l; y /= l; }
    I.mx = x; I.my = y;
    I.fire = I.mouseFire || I.keyFire || I.touchFire;
  };
  I.clearEdges = function () { I.skill = false; I.swap = false; I.interact = false; I.pause = false; };

  K.initInput = function (canvas) { setupMouse(canvas); setupTouch(); };
})();
