/* 内核：帧循环 · 滚动状态 · 火星 · 光标 · 南天门 · 导航 */
(function () {
  'use strict';
  const X = (window.XYJ = window.XYJ || {});
  const C = (X.core = {});
  const doc = document.documentElement;

  C.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  C.fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  C.clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  C.lerp = (a, b, t) => a + (b - a) * t;
  C.damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  C.rand = (a, b) => a + Math.random() * (b - a);
  C.$ = (s, r) => (r || document).querySelector(s);
  C.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  C.NS = 'http://www.w3.org/2000/svg';
  C.svg = function (tag, attrs, parent) {
    const n = document.createElementNS(C.NS, tag);
    for (const k in attrs || {}) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };
  C.seeded = function (a) { // mulberry32：固定种子，缩放重绘时山形不变
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  C.visible = function (el, m) {
    const r = el.getBoundingClientRect(), k = m || 0;
    return r.bottom > -k && r.top < innerHeight + k;
  };
  C.pin = function (el) { // 固定区段内的滚动进度 0..1
    const r = el.getBoundingClientRect();
    return C.clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1);
  };

  /* ---- 帧循环 ---- */
  const S = (C.scroll = { y: 0, v: 0, p: 0, max: 1 });
  const subs = [];
  C.frame = function (fn) { subs.push(fn); return fn; };
  const measure = () => { S.max = Math.max(1, doc.scrollHeight - innerHeight); };
  measure();
  addEventListener('resize', measure);
  addEventListener('load', measure);
  if ('ResizeObserver' in window) new ResizeObserver(measure).observe(document.body);
  const progEl = document.getElementById('progress');
  let last = performance.now(), lastY = scrollY, scrolled = false, shownProgress = -1;
  let frameId = 0;
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000) || 0.016;
    last = now;
    S.y = scrollY;
    S.p = C.clamp(S.y / S.max, 0, 1);
    S.v = C.damp(S.v, (S.y - lastY) / dt, 12, dt);
    lastY = S.y;
    const progress = Math.round(S.p * 10000);
    if (progEl && progress !== shownProgress) {
      shownProgress = progress;
      progEl.style.transform = 'scaleX(' + progress / 10000 + ')';
    }
    const sc = S.y > 80;
    if (sc !== scrolled) { scrolled = sc; doc.classList.toggle('is-scrolled', sc); }
    for (let i = 0; i < subs.length; i++) subs[i](dt, now / 1000);
    frameId = requestAnimationFrame(tick);
  }
  function syncFrames() {
    if (frameId) cancelAnimationFrame(frameId);
    frameId = 0;
    if (document.hidden) return;
    last = performance.now();
    lastY = scrollY;
    frameId = requestAnimationFrame(tick);
  }
  document.addEventListener('visibilitychange', syncFrames);
  syncFrames();

  /* ---- 入场显现 ---- */
  const io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });
  C.reveal = function (el) { io.observe(el); };
  C.$$('.reveal').forEach(C.reveal);

  /* ---- 火星 ---- */
  C.emberBoost = 0;
  const sparks = [];
  C.spark = function (x, y, n, power) {
    if (C.reduced) return;                 // 减弱动效：不产生火星，也不会在数组里堆积
    for (let i = 0; i < (n || 14); i++) {
      const a = Math.random() * 6.283, s = C.rand(60, 320) * (power || 1);
      sparks.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 90, life: C.rand(0.5, 1.2), r: C.rand(2, 6), t: 0, c: (Math.random() * 3) | 0 });
    }
  };
  (function embers() {
    const cv = C.$('#embers');
    if (!cv || C.reduced) return;
    const ctx = cv.getContext('2d'), tints = ['255,206,96', '255,128,44', '255,72,40'];
    const spr = tints.map(function (rgb) {
      const s = document.createElement('canvas'); s.width = s.height = 32;
      const g = s.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      gr.addColorStop(0, 'rgba(255,248,214,1)'); gr.addColorStop(0.25, 'rgba(' + rgb + ',.85)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
      g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
      return s;
    });
    let W = 0, H = 0, P = [];
    const born = function (p, init) {
      p.x = Math.random() * W; p.y = init ? Math.random() * H : H + 24;
      p.r = C.rand(2.5, 8); p.vy = C.rand(16, 64); p.sw = C.rand(0.4, 1.6);
      p.ph = Math.random() * 6.283; p.d = C.rand(0.3, 1); p.s = (Math.random() * 3) | 0;
      return p;
    };
    function size() {
      const dpr = Math.min(1.25, devicePixelRatio || 1);   // 火星是柔光点，无需高分辨率；降低全屏画布的上传开销
      W = innerWidth; H = innerHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(C.clamp((W * H) / 20000, 34, 100));
      while (P.length < n) P.push(born({}, true));
      P.length = n;
    }
    size(); addEventListener('resize', size);
    C.frame(function (dt, t) {
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      if (C.emberBoost > 0) C.emberBoost = Math.max(0, C.emberBoost - dt * 0.45);
      const boost = 1 + C.emberBoost * 2.4;
      for (let i = 0; i < P.length; i++) {
        const p = P[i];
        p.y -= (p.vy * boost + S.v * 0.55) * p.d * dt;
        p.x += Math.sin(t * p.sw + p.ph) * 14 * dt;
        if (p.y < -24 || p.y > H + 40) {
          const fellOut = p.y > H; // 向下出界（反向滚动）则从顶部重生
          born(p, false);
          p.y = fellOut ? -20 : H + 24;
        }
        ctx.globalAlpha = (0.3 + 0.7 * Math.abs(Math.sin(t * p.sw * 1.7 + p.ph))) * (0.35 + 0.65 * p.d);
        const r = p.r * (0.7 + 0.3 * p.d);
        ctx.drawImage(spr[p.s], p.x - r, p.y - r, r * 2, r * 2);
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const k = sparks[i]; k.t += dt;
        if (k.t > k.life) { sparks.splice(i, 1); continue; }
        k.vy += 260 * dt; k.vx *= 0.985; k.x += k.vx * dt; k.y += k.vy * dt;
        ctx.globalAlpha = 1 - k.t / k.life;
        ctx.drawImage(spr[k.c], k.x - k.r, k.y - k.r, k.r * 2, k.r * 2);
      }
      ctx.globalAlpha = 1;
    });
  })();

  /* ---- 光标 ---- */
  (function cursor() {
    const cur = C.$('#cursor');
    if (!cur || !C.fine) return;
    const ring = C.$('.cursor-ring', cur), dot = C.$('.cursor-dot', cur);
    let mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my;
    addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      mx = e.clientX; my = e.clientY; doc.classList.add('has-cursor');
    }, { passive: true });
    document.addEventListener('mouseleave', function () { doc.classList.remove('has-cursor'); });
    document.addEventListener('pointerover', function (e) {
      cur.classList.toggle('is-link', !!(e.target.closest && e.target.closest('a,button,[data-hot]')));
    });
    C.frame(function (dt) {
      rx = C.damp(rx, mx, 18, dt); ry = C.damp(ry, my, 18, dt);
      dot.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
      ring.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0)';
    });
  })();

  /* ---- 南天门 ---- */
  const waiters = [];
  C.opened = false;
  C.onOpen = function (fn) { if (C.opened) fn(); else waiters.push(fn); };
  (function gate() {
    const g = C.$('#gate');
    const fire = function () { C.opened = true; waiters.splice(0).forEach(function (f) { f(); }); };
    const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    const revisit = nav && (nav.type === 'reload' || nav.type === 'back_forward');   // 刷新或回退：不再重演开场
    if (!g || C.reduced || revisit || location.hash || scrollY > 60) {
      if (g) g.classList.add('is-gone');
      setTimeout(fire, 0);
      return;
    }
    doc.style.overflow = 'hidden';
    let done = false;
    function open() {
      if (done) return; done = true;
      g.classList.add('is-open');
      setTimeout(fire, 650);
      setTimeout(function () { doc.style.overflow = ''; }, 900);
      setTimeout(function () { g.classList.add('is-gone'); }, 2100);
    }
    g.addEventListener('click', open);
    addEventListener('keydown', open, { once: true });
    addEventListener('wheel', open, { once: true, passive: true });
    setTimeout(open, 3400);
  })();

  /* ---- 页内锚点：平滑滚动 ---- */
  document.addEventListener('click', function (e) {
    const a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a || a.getAttribute('href') === '#') return;
    const t = document.getElementById(a.getAttribute('href').slice(1));
    if (!t) return;
    e.preventDefault();
    scrollTo({ top: t.getBoundingClientRect().top + scrollY, behavior: C.reduced ? 'auto' : 'smooth' });
  });

  /* ---- 金箍棒导航 ---- */
  (function nav() {
    const links = C.$$('#staff a[data-sec]'), fill = C.$('#staffFill');
    const secs = links.map(function (a) { return document.getElementById(a.dataset.sec); });
    let tops = [], shown = -1, shownFill = -1;
    const layout = function () { const y = scrollY; tops = secs.map(function (s) { return s ? s.getBoundingClientRect().top + y : 1e9; }); };
    layout(); addEventListener('load', layout); addEventListener('resize', layout);
    if ('ResizeObserver' in window) new ResizeObserver(layout).observe(document.body);
    C.frame(function () {
      const progress = Math.round(S.p * 10000);
      if (fill && progress !== shownFill) {
        shownFill = progress;
        fill.style.transform = 'scaleY(' + progress / 10000 + ')';
      }
      let cur = 0;
      for (let i = 0; i < tops.length; i++) if (tops[i] - S.y <= innerHeight * 0.45) cur = i;   // 用缓存的位置，不在帧内读布局
      if (cur !== shown) { shown = cur; links.forEach(function (a, i) { a.classList.toggle('is-on', i === cur); }); }
    });
  })();
})();
