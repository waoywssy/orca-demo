/* 首屏：八卦法阵 · 远山 · 金火粒子书法 */
(function () {
  'use strict';
  const X = window.XYJ, C = X.core;

  /* ---- 八卦法阵（首屏与终章共用）---- */
  // 文王八卦，自正上（南）起顺时针：离 坤 兑 乾 坎 艮 震 巽；每卦自下而上，1 为阳爻，0 为阴爻
  const BAGUA = [[1, 0, 1], [0, 0, 0], [1, 1, 0], [1, 1, 1], [0, 1, 0], [0, 0, 1], [1, 0, 0], [0, 1, 1]];
  X.buildMandala = function (svg) {
    if (!svg) return;
    const A = (tag, at, par) => C.svg(tag, Object.assign({ fill: 'none', stroke: 'currentColor' }, at), par);
    const pt = (r, deg) => { const a = (deg - 90) * Math.PI / 180; return [r * Math.cos(a), r * Math.sin(a)]; };

    const g1 = C.svg('g', { class: 'm-spin m-a' }, svg);
    A('circle', { r: 440, 'stroke-opacity': .55, 'stroke-width': 1.4 }, g1);
    A('circle', { r: 428, 'stroke-opacity': .28 }, g1);
    for (let i = 0; i < 120; i++) {
      const long = i % 5 === 0, p1 = pt(long ? 408 : 416, i * 3), p2 = pt(428, i * 3);
      A('line', { x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1], 'stroke-opacity': long ? .6 : .3 }, g1);
    }
    A('circle', { r: 330, 'stroke-opacity': .4 }, g1);
    BAGUA.forEach(function (yao, i) {
      const g = C.svg('g', { transform: 'rotate(' + i * 45 + ')' }, g1);
      yao.forEach(function (v, k) {
        const y = -(352 + k * 17);
        if (v) A('line', { x1: -30, y1: y, x2: 30, y2: y, 'stroke-width': 7, 'stroke-opacity': .85 }, g);
        else { A('line', { x1: -30, y1: y, x2: -7, y2: y, 'stroke-width': 7, 'stroke-opacity': .85 }, g); A('line', { x1: 7, y1: y, x2: 30, y2: y, 'stroke-width': 7, 'stroke-opacity': .85 }, g); }
      });
    });

    const g2 = C.svg('g', { class: 'm-spin m-b' }, svg);
    A('circle', { r: 300, 'stroke-opacity': .35, 'stroke-dasharray': '2 9' }, g2);
    A('circle', { r: 196, 'stroke-opacity': .4 }, g2);
    for (let i = 0; i < 12; i++) {
      A('path', { d: 'M0,-200C30,-232 32,-268 0,-306C-32,-268 -30,-232 0,-200Z', transform: 'rotate(' + i * 30 + ')', 'stroke-opacity': .5 }, g2);
      const p = pt(318, i * 30);
      A('circle', { cx: p[0], cy: p[1], r: 4, fill: 'currentColor', 'stroke-opacity': 0, 'fill-opacity': .7 }, g2);
    }

    const g3 = C.svg('g', { class: 'm-spin m-c' }, svg);
    const star = [0, 3, 6, 1, 4, 7, 2, 5].map(function (k) { const p = pt(180, k * 45); return p[0].toFixed(1) + ',' + p[1].toFixed(1); });
    A('polygon', { points: star.join(' '), 'stroke-opacity': .55 }, g3);
    A('circle', { r: 112, 'stroke-opacity': .5 }, g3);
    A('circle', { r: 72, 'stroke-opacity': .6, 'stroke-width': 1.6 }, g3);
    A('path', { d: 'M0,-72A36,36 0 0 1 0,0A36,36 0 0 0 0,72A72,72 0 0 1 0,-72Z', fill: 'currentColor', 'fill-opacity': .22, 'stroke-opacity': .6 }, g3);
    A('circle', { cx: 0, cy: -36, r: 7, fill: 'currentColor', 'fill-opacity': .0 }, g3);
    A('circle', { cx: 0, cy: 36, r: 7, fill: 'currentColor', 'fill-opacity': .7 }, g3);
  };
  X.buildMandala(C.$('#mandala'));

  /* ---- 远山 ---- */
  (function mountains() {
    const box = C.$('#heroMountains');
    if (!box) return;
    const W = 1600, H = 520;
    const svg = C.svg('svg', { viewBox: '0 0 ' + W + ' ' + H, preserveAspectRatio: 'xMidYMax slice' }, box);
    const defs = C.svg('defs', {}, svg);
    function ridge(seed, base, amp, freq, color, mist) {
      const rnd = C.seeded(seed), lat = [];
      for (let i = 0; i < 80; i++) lat.push(rnd());
      const sm = (t) => t * t * (3 - 2 * t);
      const nz = (x) => { const i = Math.floor(x), f = x - i; return C.lerp(lat[i % 80], lat[(i + 1) % 80], sm(f)); };
      let d = 'M0,' + H;
      for (let x = 0; x <= W; x += 10) {
        const n = nz(x * freq) + 0.5 * nz(x * freq * 2.3 + 11) + 0.25 * nz(x * freq * 5.1 + 29);
        d += ' L' + x + ',' + (base - (n / 1.75) * amp).toFixed(1);
      }
      d += ' L' + W + ',' + H + 'Z';
      const id = 'mg' + seed;
      const lg = C.svg('linearGradient', { id: id, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
      C.svg('stop', { offset: 0, 'stop-color': color, 'stop-opacity': mist }, lg);
      C.svg('stop', { offset: 1, 'stop-color': color, 'stop-opacity': 1 }, lg);
      C.svg('path', { d: d, fill: 'url(#' + id + ')' }, svg).setAttribute('class', 'mt');
    }
    ridge(11, 330, 230, 0.0046, '#6a1a12', 0.12);
    ridge(23, 380, 200, 0.0062, '#3a0e0b', 0.35);
    ridge(37, 440, 150, 0.0085, '#1a0707', 0.75);
    ridge(53, 505, 90, 0.012, '#050304', 1);
    const move = (e) => {
      if (C.reduced) return;
      const nx = e.clientX / innerWidth - .5;
      C.$$('.mt', svg).forEach(function (p, i) { p.style.transform = 'translateX(' + (-nx * (8 + i * 14)).toFixed(1) + 'px)'; });
    };
    addEventListener('pointermove', move, { passive: true });
  })();

  /* ---- 金火粒子书法 ---- */
  (function title() {
    const cv = C.$('#titleCanvas'), hero = C.$('#hero');
    if (!cv || !hero) return;
    const ctx = cv.getContext('2d');
    const FONT = '"Ma Shan Zheng","Xingkai SC","STXingkai","Kaiti SC","KaiTi",serif';
    const SHADES = ['#fff4cf', '#ffe08a', '#f6b64a', '#e58a2e', '#c4501f'];
    let W = 0, H = 0, P = [], ghost = null, glow = null, form = 0, t0 = -1, shock = null, started = false, top = 0, bot = 1;
    const mouse = { x: -999, y: -999 };

    function build() {
      const r = cv.getBoundingClientRect(), dpr = Math.min(1.5, devicePixelRatio || 1);
      W = Math.round(r.width); H = Math.round(r.height);
      if (!W || !H) return;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const portrait = W / H < 0.9;
      const fs = portrait ? Math.min(W * 0.6, H * 0.2) : Math.min(H * 0.62, W * 0.27);
      const gap = fs * 1.06, cy = portrait ? H * 0.5 : H * 0.52;
      const glyphs = Array.from('西游记').map(function (ch, i) {
        return portrait ? [ch, W / 2, cy + (i - 1) * gap] : [ch, W / 2 + (i - 1) * gap, cy];
      });
      top = glyphs[0][2] - fs * 0.5; bot = glyphs[2][2] + fs * 0.5;
      const paint = function (c, fill) {
        c.font = '400 ' + fs + 'px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = fill;
        glyphs.forEach(function (q) { c.fillText(q[0], q[1], q[2]); });
      };
      const off = document.createElement('canvas'); off.width = W; off.height = H;
      const o = off.getContext('2d');
      paint(o, '#fff');
      const px = o.getImageData(0, 0, W, H).data;
      ghost = document.createElement('canvas'); ghost.width = W; ghost.height = H;
      const g = ghost.getContext('2d'), gr = g.createLinearGradient(0, top, 0, bot);
      gr.addColorStop(0, '#ffe6a6'); gr.addColorStop(0.55, '#d8a64a'); gr.addColorStop(1, '#8a5a1e');
      paint(g, gr);
      glow = document.createElement('canvas'); glow.width = W; glow.height = H;      // 柔光底：一次渲染，逐帧只贴图
      const gl = glow.getContext('2d');
      if ('filter' in gl) gl.filter = 'blur(' + Math.round(fs * 0.07) + 'px)';
      paint(gl, '#ff8a2b');

      const LIM = (navigator.hardwareConcurrency || 8) <= 4 ? 3500 : 6000;
      let step = 3, pts;
      do {
        pts = [];
        for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) if (px[((y | 0) * W + (x | 0)) * 4 + 3] > 140) pts.push([x, y]);
        step++;
      } while (pts.length > LIM);
      const rnd = C.seeded(7);
      P = pts.map(function (p) {
        const a = rnd() * 6.283, d = 260 + rnd() * 700, k = 18 + rnd() * 34;
        return { hx: p[0], hy: p[1], x: W / 2 + Math.cos(a) * d, y: H / 2 + Math.sin(a) * d, vx: 0, vy: 0, k: k, c: 2 * Math.sqrt(k) * 0.62,
                 s: 1.6 + rnd() * 1.5, sh: C.clamp(Math.floor((p[1] - top) / (bot - top) * 5 + rnd() * 1.2 - 0.6), 0, 4), ph: rnd() * 6.283 };
      });
      if (C.reduced) { form = 1; started = true; }
    }

    C.frame(function (dt, t) {
      if (!P.length || !started || !C.visible(cv, 80)) return;
      if (t0 < 0) t0 = t;
      form = C.clamp((t - t0 - 0.6) / 2.2, 0, 1);
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.2 * form * form; ctx.drawImage(ghost, 0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = (0.34 + 0.08 * Math.sin(t * 1.6)) * form * form; ctx.drawImage(glow, 0, 0, W, H);
      ctx.globalAlpha = 1;
      const R = 96, R2 = R * R, sr = shock ? (shock.t += dt) * 720 : 0;
      if (shock && sr > 1400) shock = null;
      const buckets = [[], [], [], [], []], hot = [];
      for (let i = 0; i < P.length; i++) {
        const p = P[i];
        const tx = p.hx + Math.sin(t * 1.3 + p.ph) * 0.9, ty = p.hy + Math.cos(t * 1.1 + p.ph) * 0.9;
        let ax = (tx - p.x) * p.k, ay = (ty - p.y) * p.k;
        const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < R2) { const d = Math.sqrt(d2) + 0.01, f = (1 - d / R); ax += (dx / d) * f * f * 5200 - (dy / d) * f * 900; ay += (dy / d) * f * f * 5200 + (dx / d) * f * 900; }
        if (shock) { const sx = p.x - shock.x, sy = p.y - shock.y, sd = Math.sqrt(sx * sx + sy * sy) + 0.01, w = Math.abs(sd - sr); if (w < 60) { const f = (1 - w / 60) * 9000; ax += (sx / sd) * f; ay += (sy / sd) * f; } }
        p.vx += (ax - p.vx * p.c) * dt; p.vy += (ay - p.vy * p.c) * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        const sp = p.vx * p.vx + p.vy * p.vy;
        (sp > 22000 ? hot : buckets[p.sh]).push(p);
      }
      const a = C.lerp(0.35, 1, form);
      for (let b = 0; b < 5; b++) {
        ctx.fillStyle = SHADES[b]; ctx.globalAlpha = a;
        const L = buckets[b];
        for (let i = 0; i < L.length; i++) ctx.fillRect(L[i].x - L[i].s / 2, L[i].y - L[i].s / 2, L[i].s, L[i].s);
      }
      ctx.fillStyle = '#fff6da'; ctx.globalAlpha = 1;
      for (let i = 0; i < hot.length; i++) ctx.fillRect(hot[i].x - 1.6, hot[i].y - 1.6, 3.2, 3.2);
      ctx.globalAlpha = 1;
    });

    hero.addEventListener('pointermove', function (e) { const r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
    hero.addEventListener('pointerleave', function () { mouse.x = mouse.y = -999; });
    hero.addEventListener('pointerdown', function (e) {
      const r = cv.getBoundingClientRect();
      if (e.target.closest('a,button')) return;
      shock = { x: e.clientX - r.left, y: e.clientY - r.top, t: 0 };
      C.spark(e.clientX, e.clientY, 26, 1.2);
    });

    let rt = 0;
    addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(build, 200); });
    const ready = Promise.race([
      (document.fonts && document.fonts.load ? document.fonts.load('400 160px "Ma Shan Zheng"', '西游记') : Promise.resolve()).catch(function () {}),
      new Promise(function (r) { setTimeout(r, 1600); })
    ]);
    ready.then(function () {
      build();
      C.onOpen(function () { started = true; hero.classList.add('is-lit'); });
    });
  })();
})();
