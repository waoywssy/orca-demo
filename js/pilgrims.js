/* 取经五众：选项卡 · 换色 · 雷达图形变 */
(function () {
  'use strict';
  const X = window.XYJ, C = X.core;
  const tabs = C.$('#pilTabs'), stage = C.$('#pilStage'), root = C.$('#pil'), radar = C.$('#radar');
  if (!tabs || !stage || !root || !radar) return;
  const P = X.pilgrims, AX = X.axes, R = 130;
  const $ = (id) => document.getElementById(id);

  /* ---- 雷达底图 ---- */
  const ang = (i) => (-90 + i * 72) * Math.PI / 180;
  const xy = (i, r) => [Math.cos(ang(i)) * r, Math.sin(ang(i)) * r];
  [2, 4, 6, 8, 10].forEach(function (k) {
    const pts = AX.map(function (_, i) { return xy(i, R * k / 10).map((v) => v.toFixed(1)).join(','); }).join(' ');
    C.svg('polygon', { points: pts, fill: 'none', stroke: 'rgba(216,166,74,' + (k === 10 ? 0.5 : 0.2) + ')', 'stroke-width': k === 10 ? 1.4 : 1 }, radar);
  });
  AX.forEach(function (name, i) {
    const e = xy(i, R), l = xy(i, R + 26);
    C.svg('line', { x1: 0, y1: 0, x2: e[0], y2: e[1], stroke: 'rgba(216,166,74,.22)' }, radar);
    const t = C.svg('text', { x: l[0], y: l[1], 'text-anchor': 'middle', 'dominant-baseline': 'middle', fill: '#b8ab92', 'font-size': 14, 'letter-spacing': 3 }, radar);
    t.textContent = name;
  });
  const area = C.svg('path', { 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, radar);
  area.style.fill = 'color-mix(in srgb,var(--ac) 24%,transparent)';
  area.style.stroke = 'var(--ac)';
  area.style.filter = 'drop-shadow(0 0 10px var(--ac))';
  const dots = AX.map(function () {
    const d = C.svg('circle', { r: 4.5 }, radar);
    d.style.fill = 'var(--ac)'; d.style.stroke = '#050405'; d.style.strokeWidth = 2;
    return d;
  });
  const cur = [0, 0, 0, 0, 0];
  let tgt = [0, 0, 0, 0, 0];
  function drawRadar() {
    const pts = cur.map(function (v, i) { return xy(i, R * v / 10); });
    area.setAttribute('d', 'M' + pts.map((p) => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join('L') + 'Z');
    pts.forEach(function (p, i) { dots[i].setAttribute('cx', p[0].toFixed(1)); dots[i].setAttribute('cy', p[1].toFixed(1)); });
  }
  C.frame(function (dt) {
    let moving = false;
    for (let i = 0; i < 5; i++) {
      const d = tgt[i] - cur[i];
      if (Math.abs(d) > 0.005) { cur[i] = C.damp(cur[i], tgt[i], 7, dt); moving = true; }
    }
    if (moving) drawRadar();
  });

  /* ---- 选项卡 ---- */
  const btns = P.map(function (p, i) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'tab'; b.id = 'tab-' + p.id;
    b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'pilStage');
    b.style.setProperty('--tc', X.accent[p.id]);
    b.innerHTML = '<b>' + p.n + '</b><span>' + p.name + '</span>';
    b.addEventListener('click', function () { select(i); });
    b.addEventListener('keydown', function (e) {
      const k = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      let j = i;
      if (k) j = (i + k + P.length) % P.length;
      else if (e.key === 'Home') j = 0;
      else if (e.key === 'End') j = P.length - 1;
      else return;
      e.preventDefault(); select(j, true);
    });
    tabs.appendChild(b);
    return b;
  });
  tabs.setAttribute('aria-orientation', 'vertical');

  function select(i, focus) {
    const p = P[i];
    btns.forEach(function (b, j) { b.setAttribute('aria-selected', j === i); b.tabIndex = j === i ? 0 : -1; });
    if (focus) btns[i].focus();
    stage.setAttribute('aria-labelledby', 'tab-' + p.id);
    root.style.setProperty('--ac', X.accent[p.id]);
    $('pGlyph').textContent = p.glyph;
    $('pNo').textContent = p.en;
    $('pName').textContent = p.name;
    $('pAlias').textContent = p.alias;
    $('pTitle').textContent = p.title;
    $('pOrigin').textContent = p.origin;
    $('pGear').textContent = p.gear;
    const sk = $('pSkills'); sk.textContent = '';
    p.skills.forEach(function (s) { const c = document.createElement('span'); c.textContent = s; sk.appendChild(c); });
    const q = X.quotes[p.id], qb = $('pQuote');
    qb.hidden = !q;
    qb.textContent = '';
    if (q) {
      const t = document.createElement('p'), c = document.createElement('cite');
      t.textContent = '「' + q.t + '」'; c.textContent = '—— 《西游记》' + q.s;
      qb.append(t, c);
    }
    tgt = p.stats.slice();
    if (C.reduced) { cur.splice(0, 5, ...tgt); drawRadar(); }
    stage.classList.remove('swap');
    void stage.offsetWidth;
    stage.classList.add('swap');
  }
  select(1);   // 默认先见大圣
})();
