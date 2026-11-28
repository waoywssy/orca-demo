/* 八十一难：滚动西行 · 难簿联动 · 点格跳转 · 自动渡劫 */
(function () {
  'use strict';
  const X = window.XYJ, C = X.core;
  const sec = C.$('#road'), jr = C.$('#journey'), grid = C.$('#grid81');
  if (!sec || !jr || !grid) return;
  const $ = (id) => document.getElementById(id);
  const lFar = $('lFar'), lMid = $('lMid'), lRoad = $('lRoad'), lFog = $('lFog'), trav = $('traveler'), hud = C.$('.hud', jr);
  const hStage = $('hudStage'), hNo = $('hudNo'), hName = $('hudName');
  const dNo = $('dNo'), dName = $('dName'), dMeta = $('dMeta'), count = $('ledgerCount');
  const STOPS = X.route, END = 0.94;           // 滚动进度 0~0.94 走完前八十难，其后为第八十一难
  const r1 = (v) => Math.round(v * 10) / 10;

  /* ---------- 天色：随进度渐变 ---------- */
  const SKY = [[0, '#1b0d0b', '#6a2a14', '#ffb85c'], [.2, '#071012', '#123a38', '#9fe8d6'], [.4, '#0c0b1c', '#4a2a56', '#ffb0a0'],
    [.58, '#1a0604', '#b03a12', '#ffd27a'], [.78, '#0d0a14', '#3a2650', '#e8c8ff'], [.94, '#1a1004', '#a8761c', '#ffe7a0'], [1, '#241606', '#d8a64a', '#ffdf8a']];
  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16));
  const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(C.lerp(v, B[i], t)).toString(16).padStart(2, '0')).join(''); };
  function skyAt(p) {
    let i = 0;
    while (i < SKY.length - 2 && p > SKY[i + 1][0]) i++;
    const a = SKY[i], b = SKY[i + 1], t = C.clamp((p - a[0]) / (b[0] - a[0]), 0, 1);
    return [mix(a[1], b[1], t), mix(a[2], b[2], t), mix(a[3], b[3], t)];
  }

  /* ---------- 图形：宝塔 · 山脊 · 瓦片 ---------- */
  const CLOUD = 'M12 62C8 44 28 32 46 40C50 22 76 14 90 28C102 10 134 12 140 32C160 26 180 38 174 56C192 56 198 72 178 74L26 74C10 74 6 68 12 62Z';
  function pagoda(x, y, s, tiers) {
    const th = s / (tiers + 1.4), w0 = s * 0.2;
    let d = '';
    for (let k = 0; k < tiers; k++) {
      const w = w0 * (1 - k * 0.1), yy = y - k * th, e = th * 0.45;
      d += 'M' + r1(x - w * .55) + ',' + r1(yy) + 'L' + r1(x - w * .55) + ',' + r1(yy - e) + 'L' + r1(x - w * 1.2) + ',' + r1(yy - e) +
           'L' + r1(x - w * .62) + ',' + r1(yy - th) + 'L' + r1(x + w * .62) + ',' + r1(yy - th) + 'L' + r1(x + w * 1.2) + ',' + r1(yy - e) +
           'L' + r1(x + w * .55) + ',' + r1(yy - e) + 'L' + r1(x + w * .55) + ',' + r1(yy) + 'Z';
    }
    return d + 'M' + r1(x - 1.4) + ',' + r1(y - tiers * th) + 'L' + r1(x) + ',' + r1(y - tiers * th - th * 1.4) + 'L' + r1(x + 1.4) + ',' + r1(y - tiers * th) + 'Z';
  }
  function ridge(T, H, sp) {                    // 周期噪声，首尾相接，可无缝平铺
    const rnd = C.seeded(sp.seed), mk = (n) => Array.from({ length: n }, () => rnd());
    const l1 = mk(sp.K), l2 = mk(sp.K * 2), l3 = mk(sp.K * 4), sm = (t) => t * t * (3 - 2 * t);
    const val = (l, x) => { const k = l.length, u = (x / T) * k, i = Math.floor(u), f = sm(u - i); return l[((i % k) + k) % k] * (1 - f) + l[(((i + 1) % k) + k) % k] * f; };
    return (x) => H * sp.base - Math.pow((val(l1, x) + 0.5 * val(l2, x) + 0.25 * val(l3, x)) / 1.75, sp.sharp) * H * sp.amp;
  }

  let Wj = 0, Hj = 0, x0 = 0, LEN = 0, WW = 0, tScale = 1, baseY = 0;
  const roadTop = (x) => Hj * 0.84 + Hj * 0.028 * Math.sin(x / 430) + Hj * 0.02 * Math.sin(x / 190 + 1.3);
  let tiles = [], stns = [], walkRect = null;

  function tile(el, f, T, rs, opt) {
    const H = Hj;
    let defs = '', body = '';
    rs.forEach(function (sp, i) {
      const y = ridge(T, H, sp), id = 'rg' + Math.round(f * 100) + '_' + i;
      let top = '';
      for (let x = 0; x <= T; x += 8) top += (x ? 'L' : 'M') + x + ',' + r1(y(x));
      defs += "<linearGradient id='" + id + "' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='" + sp.color + "' stop-opacity='" + sp.a0 + "'/><stop offset='1' stop-color='" + sp.color + "'/></linearGradient>";
      body += "<path d='" + top + 'L' + T + ',' + H + 'L0,' + H + "Z' fill='url(#" + id + ")'/>";
      body += "<path d='" + top + "' fill='none' stroke='" + sp.rim + "' stroke-opacity='" + sp.rimA + "' stroke-width='1.2'/>";
      (sp.pagodas || []).forEach(function (fx) { const px = fx * T; body += "<path d='" + pagoda(px, y(px) + 2, H * 0.2, 7) + "' fill='" + sp.color + "'/>"; });
    });
    if (opt.clouds) {
      [[.1, .1, .9], [.45, .2, .6], [.78, .08, 1.1]].forEach(function (c) {
        body += "<path transform='translate(" + c[0] * T + ',' + c[1] * H + ') scale(' + c[2] + ")' d='" + CLOUD + "' fill='none' stroke='#ffd9a0' stroke-opacity='.24' stroke-width='1.4'/>";
      });
    }
    if (opt.fog) {
      defs += "<radialGradient id='fg'><stop offset='0' stop-color='#f0b070' stop-opacity='.22'/><stop offset='1' stop-color='#f0b070' stop-opacity='0'/></radialGradient>";
      [[.1, .9, 380, 46], [.42, .84, 300, 38], [.7, .93, 420, 54], [.92, .8, 260, 34]].forEach(function (b) {
        [-T, 0, T].forEach(function (o) { body += "<ellipse cx='" + (b[0] * T + o) + "' cy='" + b[1] * H + "' rx='" + b[2] + "' ry='" + b[3] + "' fill='url(#fg)'/>"; });
      });
    }
    const svg = "<svg xmlns='http://www.w3.org/2000/svg' width='" + T + "' height='" + H + "' viewBox='0 0 " + T + ' ' + H + "'><defs>" + defs + '</defs>' + body + '</svg>';
    el.style.width = (Wj + T) + 'px';
    el.style.backgroundImage = 'url("data:image/svg+xml;utf8,' + encodeURIComponent(svg) + '")';
    el.style.backgroundSize = T + 'px 100%';
    el.style.backgroundRepeat = 'repeat-x';
    return { el: el, f: f, T: T };
  }

  /* ---------- 师徒皮影 ---------- */
  const FIG = '<svg viewBox="0 -142 460 152" xmlns="http://www.w3.org/2000/svg"><ellipse cx="230" cy="3" rx="214" ry="5" fill="rgba(0,0,0,.6)"/>' +
    '<g class="fig" style="--ph:0s"><g fill="#07050a" stroke="rgba(255,205,120,.85)" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round">' +
    '<path d="M62,-40L58,0M77,-40L81,0" fill="none" stroke-width="2.6"/><path d="M53,-44Q55,-84 70,-88Q85,-84 87,-44Z"/><circle cx="71" cy="-98" r="9.5"/>' +
    '<path d="M28,-88L114,-70" fill="none" stroke-width="2.6"/><ellipse cx="32" cy="-80" rx="8" ry="10"/><ellipse cx="110" cy="-61" rx="9" ry="11"/></g></g>' +
    '<g class="fig" style="--ph:.18s"><g fill="#07050a" stroke="rgba(255,205,120,.85)" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round">' +
    '<path d="M146,-26L141,0M171,-26L177,0" fill="none" stroke-width="3.6"/><ellipse cx="159" cy="-48" rx="24" ry="25"/><ellipse cx="169" cy="-84" rx="12.5" ry="11.5"/>' +
    '<path d="M161,-92Q150,-106 145,-88Q152,-84 161,-86Z"/><path d="M177,-86L192,-81L192,-74L177,-75Z"/>' +
    '<path d="M128,-56L198,-114" fill="none" stroke-width="3"/><path d="M192,-110L206,-121M192,-110L211,-113M192,-110L208,-104" fill="none" stroke-width="2.2"/></g></g>' +
    '<g class="fig" style="--ph:.36s"><g fill="#1a1613" stroke="rgba(240,232,214,.9)" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round">' +
    '<path d="M246,-44L242,0M257,-40L259,0M293,-40L291,0M303,-44L307,0" fill="none" stroke-width="3"/><ellipse cx="275" cy="-54" rx="39" ry="17"/>' +
    '<path d="M305,-62Q317,-84 323,-93L338,-89Q335,-76 319,-60Z"/><path d="M237,-58Q222,-48 226,-26" fill="none" stroke-width="3"/><path d="M308,-72Q318,-98 323,-93" fill="none"/></g>' +
    '<g fill="#2a0a06" stroke="#ff7a4a" stroke-width="1.1" stroke-linejoin="round"><path d="M262,-67Q262,-99 276,-103Q290,-99 290,-67Z"/><circle cx="277" cy="-111" r="8"/>' +
    '<path d="M267,-115L287,-115L283,-127L271,-127Z" stroke="#ffd77a"/></g></g>' +
    '<g class="fig" style="--ph:.54s"><g fill="#07050a" stroke="rgba(255,205,120,.9)" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round">' +
    '<path d="M389,-32L383,0M403,-32L409,0" fill="none" stroke-width="2.6"/><ellipse cx="396" cy="-51" rx="12" ry="20"/><circle cx="400" cy="-79" r="9.5"/>' +
    '<path d="M409,-81L419,-77L409,-72Z"/><path d="M391,-83A10,10 0 0 1 409,-85" fill="none" stroke="#ffd77a" stroke-width="2.2"/>' +
    '<path d="M385,-40Q365,-34 367,-57Q369,-67 377,-63" fill="none" stroke-width="2.4"/><path d="M399,-60L412,-52" fill="none" stroke-width="2.4"/>' +
    '<path d="M376,-12L428,-114" fill="none" stroke="#ffcf5a" stroke-width="3.4"/></g></g></svg>';
  trav.innerHTML = FIG;

  /* ---------- 难簿九乘九 ---------- */
  const cells = [];
  for (let k = 1; k <= 81; k++) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'cell' + (k === 81 ? ' is-last' : ''); b.dataset.k = k;
    b.setAttribute('aria-label', '第' + X.num(k) + '难 ' + X.trialName(k));
    b.innerHTML = '<i>' + k + '</i>';
    grid.appendChild(b); cells.push(b);
  }
  function showDetail(k) {
    const st = STOPS[X.stageOf(k)], note = X.trialNotes[k];
    dNo.textContent = '第 ' + X.num(k) + ' 难';
    dName.textContent = X.trialName(k);
    dMeta.textContent = st.name + '　' + (note ? (note.ch ? note.ch + ' · ' : '') + note.t : st.note);
  }

  /* ---------- 构建：窗口尺寸变化时重建 ---------- */
  let curN = 0, camM = 0, built = false;
  function build() {
    const r = jr.getBoundingClientRect();
    if (r.width < 80 || r.height < 80) return;
    Wj = Math.round(r.width); Hj = Math.round(r.height);
    x0 = Wj * 0.26; LEN = Math.max(6400, 80 * 96); WW = x0 + LEN + Wj;
    tiles = [
      tile(lFar, 0.1, 1800, [
        { base: .62, amp: .5, K: 4, color: '#7a2e1a', a0: .3, sharp: 1.5, seed: 3, rim: '#ffb070', rimA: .3 },
        { base: .72, amp: .42, K: 6, color: '#4a1a12', a0: .42, sharp: 1.35, seed: 9, rim: '#ff8a50', rimA: .25 }], { clouds: true }),
      tile(lMid, 0.3, 1600, [{ base: .8, amp: .46, K: 7, color: '#1e0a08', a0: .7, sharp: 1.3, seed: 21, rim: '#ffa860', rimA: .3, pagodas: [.22, .71] }], {}),
      tile(lFog, 1.45, 1500, [], { fog: true })
    ];
    if (!C.$('.jsun', jr)) { const s = document.createElement('div'); s.className = 'jsun'; jr.prepend(s); }

    lRoad.textContent = ''; lRoad.style.width = WW + 'px';
    const svg = C.svg('svg', { width: WW, height: Hj, viewBox: '0 0 ' + WW + ' ' + Hj }, lRoad);
    const defs = C.svg('defs', {}, svg), step = 24;
    let edge = '', ground = 'M0,' + Hj;
    for (let x = 0; x <= WW + step; x += step) { const y = r1(roadTop(x)); edge += (x ? 'L' : 'M') + x + ',' + y; ground += 'L' + x + ',' + y; }
    ground += 'L' + (WW + step) + ',' + Hj + 'Z';
    let band = edge;
    for (let x = WW + step - (WW % step || step); x >= 0; x -= step) band += 'L' + x + ',' + r1(roadTop(x) + 15);
    band += 'Z';
    let ticks = '';
    for (let k = 0; k <= 80; k++) { const x = x0 + (k / 80) * LEN, y = roadTop(x) + 21; ticks += 'M' + r1(x) + ',' + r1(y) + 'L' + r1(x) + ',' + r1(y + (k % 9 === 0 ? 13 : 6)); }
    C.svg('path', { d: ground, fill: '#070304' }, svg);
    C.svg('path', { d: band, fill: 'rgba(255,190,100,.10)' }, svg);
    C.svg('path', { d: edge, fill: 'none', stroke: 'rgba(255,200,120,.28)', 'stroke-width': 1.2 }, svg);
    C.svg('path', { d: ticks, fill: 'none', stroke: 'rgba(216,166,74,.3)', 'stroke-width': 1.4 }, svg);
    walkRect = C.svg('rect', { x: 0, y: 0, width: x0, height: Hj }, C.svg('clipPath', { id: 'walked' }, defs));
    const g = C.svg('g', { 'clip-path': 'url(#walked)' }, svg);
    C.svg('path', { d: band, fill: 'rgba(255,170,70,.24)' }, g);
    C.svg('path', { d: edge, fill: 'none', stroke: 'rgba(255,154,58,.32)', 'stroke-width': 8, 'stroke-linejoin': 'round' }, g);
    C.svg('path', { d: edge, fill: 'none', stroke: '#ffd98a', 'stroke-width': 2.2 }, g);
    C.svg('path', { d: ticks, fill: 'none', stroke: '#ffe6a6', 'stroke-width': 1.8 }, g);

    stns = STOPS.map(function (s, i) {
      const x = x0 + ((s.from - 1) / 80) * LEN, d = document.createElement('div');
      d.className = 'stn';
      d.style.left = r1(x) + 'px'; d.style.bottom = r1(Hj - roadTop(x)) + 'px';
      d.style.setProperty('--h', Math.round(Hj * (0.2 + (i % 3) * 0.05)) + 'px');   // 站牌高悬在人物头顶之上
      d.innerHTML = '<span class="lb">' + s.name + '</span><i class="st"></i><i class="dm"></i>';
      lRoad.appendChild(d);
      return d;
    });
    const ls = document.createElement('div'), ex = x0 + LEN;
    ls.className = 'lingshan'; ls.style.left = r1(ex) + 'px'; ls.style.bottom = r1(Hj - roadTop(ex) - 2) + 'px';
    ls.innerHTML = "<svg viewBox='-150 -330 300 340' width='300' height='340' xmlns='http://www.w3.org/2000/svg'><defs><radialGradient id='lsh'><stop offset='0' stop-color='#fff2c4' stop-opacity='.85'/>" +
      "<stop offset='.5' stop-color='#ffb85c' stop-opacity='.35'/><stop offset='1' stop-color='#ffb85c' stop-opacity='0'/></radialGradient></defs><circle cy='-190' r='150' fill='url(#lsh)'/>" +
      "<path d='" + pagoda(0, 0, 270, 9) + "' fill='#0a0504' stroke='#ffd98a' stroke-width='1.2'/></svg>";
    lRoad.appendChild(ls);

    const tw = trav.getBoundingClientRect().width || 440;
    tScale = tw / 460;
    baseY = roadTop(x0);
    trav.style.bottom = r1(Hj - baseY - 10 * tScale) + 'px';
    camM = x0; curN = 0; built = true; lastSky = -1; lastWq = -1;
  }
  let rt = 0;
  addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(build, 160); });

  /* ---------- 状态切换 ---------- */
  let hover = 0, lastDone = -1, lastSky = -1, lastWq = -1;
  function setN(n, prev) {
    for (let i = 0; i < 81; i++) {
      cells[i].classList.toggle('is-done', i < n - 1);
      cells[i].classList.toggle('is-cur', i === n - 1);
    }
    const si = X.stageOf(n);
    hStage.textContent = STOPS[si].name;
    hNo.textContent = '第 ' + X.num(n) + ' 难';
    hName.textContent = X.trialName(n);
    hud.classList.remove('pop'); void hud.offsetWidth; hud.classList.add('pop');
    stns.forEach(function (d, i) { d.classList.toggle('is-passed', n >= STOPS[i].from); d.classList.toggle('is-now', i === si); });
    if (!hover) showDetail(n);
    if (prev && Math.abs(n - prev) <= 2 && !C.reduced) {
      const r = cells[n - 1].getBoundingClientRect();
      C.spark(r.left + r.width / 2, r.top + r.height / 2, 7, 0.45);
    }
    if (n === 81 && prev !== 81 && !C.reduced) {
      const r = trav.getBoundingClientRect();
      C.spark(r.left + r.width * 0.5, r.top + r.height * 0.4, 70, 1.5);
      C.emberBoost = 1;
    }
    jr.classList.toggle('is-final', n === 81);
    curN = n;
  }

  grid.addEventListener('pointerover', function (e) { const b = e.target.closest('.cell'); if (b) { hover = +b.dataset.k; showDetail(hover); } });
  grid.addEventListener('pointerleave', function () { hover = 0; if (curN) showDetail(curN); });
  grid.addEventListener('focusin', function (e) { const b = e.target.closest('.cell'); if (b) { hover = +b.dataset.k; showDetail(hover); } });
  grid.addEventListener('focusout', function () { hover = 0; if (curN) showDetail(curN); });
  const pFor = (k) => (k >= 81 ? 0.975 : ((k - 0.5) / 80) * END);
  function jump(k) {
    stopAuto();
    const top = sec.getBoundingClientRect().top + scrollY, total = sec.offsetHeight - innerHeight;
    scrollTo({ top: top + pFor(k) * total, behavior: 'smooth' });
  }
  grid.addEventListener('click', function (e) { const b = e.target.closest('.cell'); if (b) jump(+b.dataset.k); });

  /* ---------- 自动渡劫 ---------- */
  const btn = $('autoPlay'), lab = $('autoLabel');
  let auto = false, autoY = 0, setY = 0;
  function stopAuto() { if (!auto) return; auto = false; lab.textContent = '自动渡劫'; }
  btn.addEventListener('click', function () {
    if (auto) { stopAuto(); return; }
    const top = sec.getBoundingClientRect().top + scrollY, total = sec.offsetHeight - innerHeight;
    let y = scrollY;
    if (y < top || y > top + total - 40) y = top;
    autoY = setY = y; auto = true; lab.textContent = '停　止';
    scrollTo({ top: y, behavior: 'instant' });
  });
  ['wheel', 'touchmove', 'keydown'].forEach(function (t) { addEventListener(t, stopAuto, { passive: true }); });

  /* ---------- 每帧 ---------- */
  C.frame(function (dt) {
    if (!built) { if (C.visible(sec, 600)) build(); return; }
    if (!C.visible(sec)) return;
    if (auto) {
      const total = sec.offsetHeight - innerHeight, top = sec.getBoundingClientRect().top + scrollY;
      if (Math.abs(scrollY - setY) > 6) stopAuto();                      // 用户拖动了滚动条
      else {
        autoY += (total / 38) * dt; setY = autoY;
        if (autoY >= top + total) stopAuto();
        scrollTo({ top: autoY, behavior: 'instant' });
      }
    }
    const p = C.pin(sec), q = C.clamp(p / END, 0, 1);
    const n = p >= END ? 81 : C.clamp(Math.floor(q * 80) + 1, 1, 80);
    if ((n >= 28 && n <= 30) || (n >= 47 && n <= 49)) C.emberBoost = Math.max(C.emberBoost, 0.7);   // 红孩儿、火焰山：火星翻涌
    if (n !== curN) setN(n, curN);
    const done = p > 0.995 ? 81 : n - 1;
    if (done !== lastDone) { count.textContent = X.num(done); lastDone = done; }
    if (Math.abs(p - lastSky) > 0.004) {
      const s = skyAt(p); lastSky = p;
      jr.style.setProperty('--sk1', s[0]); jr.style.setProperty('--sk2', s[1]); jr.style.setProperty('--sun', s[2]);
    }
    const mx = x0 + q * LEN;
    camM = C.damp(camM, mx, 9, dt);
    const camL = camM - x0;
    tiles.forEach(function (t) { t.el.style.transform = 'translate3d(' + (-(camL * t.f) % t.T).toFixed(1) + 'px,0,0)'; });
    lRoad.style.transform = 'translate3d(' + (-camL).toFixed(1) + 'px,0,0)';
    const TS = LEN / 80, wq = x0 + Math.floor((camM - x0) / TS + 0.001) * TS;   // 高亮路段按刻度推进，避免每帧重绘整条长路
    if (wq !== lastWq) { walkRect.setAttribute('width', wq.toFixed(1)); lastWq = wq; }
    trav.style.transform = 'translate(-46%,' + (roadTop(camM) - baseY).toFixed(1) + 'px)';
    const moving = Math.abs(camM - mx) > 1.5;
    trav.classList.toggle('is-moving', moving);
    if (moving && !C.reduced && Math.random() < 0.22) {
      const r = trav.getBoundingClientRect();
      C.spark(r.left + r.width * 0.42, r.bottom - 12 * tScale, 1, 0.16);
    }
  });
})();
