/* 火眼金睛：光标即金睛，扫过之处现出真身 */
(function () {
  'use strict';
  const X = window.XYJ, C = X.core;
  const box = C.$('#demons'), hint = C.$('#eyeHint'), cur = C.$('#cursor');
  if (!box) return;
  const R = 108, OFF = 0.01;                       // 金睛半径；闭合时的极小半径
  if (!C.fine) hint.textContent = '点按卡片，看破皮相';

  const cards = X.demons.map(function (d, i) {
    const a = document.createElement('article');
    a.className = 'demon reveal';
    a.style.setProperty('--d', i % 3);
    a.tabIndex = 0;
    a.setAttribute('aria-label', d.mask + '，真身是' + d.real + '，' + d.realNote + '，' + d.ch);
    a.innerHTML =
      '<div class="dl dl-mask"><span class="big" aria-hidden="true">' + d.mg + '</span><span class="chip">皮相</span><strong>' + d.mask + '</strong><em>' + d.maskNote + '</em></div>' +
      '<div class="dl dl-real" aria-hidden="true"><span class="big">' + d.rg + '</span><span class="chip">真身</span><strong>' + d.real + '</strong><em>' + d.realNote + '</em><small>' + d.ch + '</small></div>';
    box.appendChild(a);
    C.reveal(a);

    const s = { el: a, x: 0, y: 0, r: OFF, tr: OFF, open: false };
    const local = (e) => { const b = a.getBoundingClientRect(); s.x = e.clientX - b.left; s.y = e.clientY - b.top; };
    const full = () => { const b = a.getBoundingClientRect(); return Math.hypot(b.width, b.height) * 1.15; };

    a.addEventListener('pointerenter', function (e) {
      if (e.pointerType !== 'mouse') return;
      local(e); s.r = Math.max(s.r, 1); s.tr = R;
      cur && cur.classList.add('is-eye'); cur && cur.style.setProperty('--eye-d', R * 2 + 'px');
      if (!C.reduced) C.spark(e.clientX, e.clientY, 10, 0.5);
    });
    a.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') local(e); });
    a.addEventListener('pointerleave', function (e) {
      if (e.pointerType !== 'mouse') return;
      s.tr = OFF; cur && cur.classList.remove('is-eye');
    });
    a.addEventListener('click', function (e) {     // 触屏：点按开合；键盘：回车
      if (e.pointerType === 'mouse' || (e.detail && matchMedia('(pointer:fine)').matches)) return;
      s.open = !s.open;
      if (s.open) { local(e.clientX ? e : { clientX: a.getBoundingClientRect().left + 10, clientY: a.getBoundingClientRect().top + 10 }); s.tr = full(); }
      else s.tr = OFF;
    });
    a.addEventListener('focus', function () { const b = a.getBoundingClientRect(); s.x = b.width / 2; s.y = b.height / 2; s.tr = full(); });
    a.addEventListener('blur', function () { s.tr = OFF; });
    return s;
  });

  C.frame(function (dt) {
    for (let i = 0; i < cards.length; i++) {
      const s = cards[i];
      if (Math.abs(s.tr - s.r) > 0.2) s.r = C.damp(s.r, s.tr, 12, dt);
      else s.r = s.tr;
      if (s.r > OFF + 0.2 || s.tr !== OFF) {
        s.el.style.setProperty('--x', s.x.toFixed(1) + 'px');
        s.el.style.setProperty('--y', s.y.toFixed(1) + 'px');
        s.el.style.setProperty('--r', Math.max(OFF, s.r).toFixed(1) + 'px');
      } else if (s.el.style.getPropertyValue('--r') !== OFF + 'px') {
        s.el.style.setProperty('--r', OFF + 'px');
      }
    }
  });
})();
