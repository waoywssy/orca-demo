/* 终章：九九归真 · 五众封号牌 */
(function () {
  'use strict';
  const X = window.XYJ, C = X.core;
  const sec = C.$('#fruit'), list = C.$('#titles');
  if (!sec || !list) return;
  X.buildMandala(C.$('#mandala2'));

  X.fruits.forEach(function (f, i) {
    const p = X.pilgrims[i];
    const li = document.createElement('li');
    li.className = 'reveal';
    li.style.setProperty('--d', i);
    li.innerHTML =
      '<div class="tc" style="--ac:' + X.accent[p.id] + ';--fs:' + f.fs + 'px">' +
        '<span class="tc-halo" aria-hidden="true"></span>' +
        '<span class="tc-nan" aria-hidden="true">南无</span>' +
        '<b class="tc-title">' + f.title + '</b>' +
        '<span class="tc-who">' + f.who + '</span>' +
      '</div>';
    list.appendChild(li);
    C.reveal(li);

    const tc = li.firstChild;
    if (!C.fine || C.reduced) return;
    tc.addEventListener('pointermove', function (e) {
      const b = tc.getBoundingClientRect(), nx = (e.clientX - b.left) / b.width, ny = (e.clientY - b.top) / b.height;
      tc.style.setProperty('--ry', ((nx - 0.5) * 22).toFixed(1) + 'deg');
      tc.style.setProperty('--rx', ((0.5 - ny) * 18).toFixed(1) + 'deg');
      tc.style.setProperty('--mx', (nx * 100).toFixed(1) + '%');
      tc.style.setProperty('--my', (ny * 100).toFixed(1) + '%');
    });
    tc.addEventListener('pointerleave', function () {
      tc.style.setProperty('--rx', '0deg'); tc.style.setProperty('--ry', '0deg');
      tc.style.setProperty('--mx', '50%'); tc.style.setProperty('--my', '50%');
    });
    tc.addEventListener('pointerenter', function (e) { C.spark(e.clientX, e.clientY, 8, 0.4); });
  });

  // 首次进入终章：金火腾起
  let burst = false;
  if (!C.reduced) {
    new IntersectionObserver(function (es, ob) {
      if (es[0].isIntersecting && !burst) {
        burst = true; C.emberBoost = 1;
        C.spark(innerWidth / 2, innerHeight * 0.55, 60, 1.3);
        ob.disconnect();
      }
    }, { threshold: 0.35 }).observe(sec);
  }
})();
