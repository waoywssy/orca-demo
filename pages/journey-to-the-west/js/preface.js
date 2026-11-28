/* 开篇：随滚动逐字点亮第一回开篇诗，混沌收拢，落印 */
(function () {
  'use strict';
  const X = window.XYJ, C = X.core;
  const sec = C.$('#preface'), poem = C.$('#poem'), chaos = C.$('#chaos'), stamp = C.$('#stamp');
  if (!sec || !poem) return;

  // 拆成“分句 → 单字”，每个分句竖排成一列；朗读时仍给屏幕阅读器完整诗文
  const full = [];
  const chars = [];
  C.$$('p', poem).forEach(function (p) {
    const text = p.textContent.trim();
    full.push(text);
    p.textContent = '';
    p.setAttribute('aria-hidden', 'true');
    text.split(/(?<=[，。])/).forEach(function (clause) {
      const ln = document.createElement('span');
      ln.className = 'ln';
      Array.from(clause).forEach(function (ch) {
        const c = document.createElement('span');
        c.className = 'c';
        c.textContent = ch;
        ln.appendChild(c);
        chars.push(c);
      });
      p.appendChild(ln);
    });
  });
  const sr = document.createElement('p');
  sr.className = 'sr-only';
  sr.textContent = full.join('');
  poem.appendChild(sr);

  const N = chars.length;
  let lit = -1, stamped = false;

  function paint(p) {
    const n = Math.floor(C.clamp(p / 0.8, 0, 1) * N);   // 前 80% 的滚动点亮全部字
    if (n !== lit) {
      for (let i = 0; i < N; i++) {
        chars[i].classList.toggle('on', i < n);
        chars[i].classList.toggle('tip', i === n - 1 && n < N);
      }
      lit = n;
    }
    const s = p > 0.88;
    if (s !== stamped) { stamp.classList.toggle('is-on', s); stamped = s; }
  }

  if (C.reduced) {                       // 减弱动效：直接全部点亮
    chars.forEach(function (c) { c.classList.add('on'); });
    stamp.classList.add('is-on');
    chaos.style.setProperty('--k', 1);
    return;
  }
  C.frame(function () {
    if (!C.visible(sec)) return;
    const p = C.pin(sec);
    chaos.style.setProperty('--k', p.toFixed(3));
    paint(p);
  });
})();
