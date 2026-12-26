// Navigace, postupné zobrazování fotek, filtr sérií a prohlížení fotek
(function () {
  var nav = document.querySelector('.nav');
  var hero = document.querySelector('.hero');
  if (nav && hero) {
    var onScroll = function () { nav.classList.toggle('solid', window.scrollY > hero.offsetHeight - 80); };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }

  var tiles = Array.prototype.slice.call(document.querySelectorAll('.tile'));
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -40px 0px' });
    tiles.forEach(function (t) { io.observe(t); });
  } else {
    tiles.forEach(function (t) { t.classList.add('in'); });
  }

  var buttons = document.querySelectorAll('.series-btn');
  buttons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var s = btn.getAttribute('data-serie');
      buttons.forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
      tiles.forEach(function (t) { t.hidden = s !== '' && t.getAttribute('data-serie') !== s; });
    });
  });
  if (buttons.length) buttons[0].click();

  // Rozmístění galerie: na počítači volně po ploše, na mobilu pod sebou
  var grid = document.querySelector('.grid');
  function ratio(t) {
    var r = parseFloat(t.getAttribute('data-ratio'));
    if (r > 0) return r;
    var im = t.querySelector('img');
    return (im && im.naturalWidth) ? im.naturalWidth / im.naturalHeight : 1;
  }
  function justify() {
    if (!grid) return;
    var vis = tiles.filter(function (t) { return !t.hidden && grid.contains(t); });
    vis.forEach(function (t) { ['marginLeft', 'marginRight', 'order', 'position', 'left', 'top', 'width', 'height'].forEach(function (k) { t.style[k] = ''; }); });
    grid.style.height = '';
    var W = grid.clientWidth - 1;
    var gap = parseFloat(getComputedStyle(grid).columnGap) || 14;
    // Série (stejná "skupina") drží pohromadě v jedné řadě
    var units = [];
    vis.forEach(function (t) {
      var g = t.getAttribute('data-skup') || '';
      var last = units[units.length - 1];
      if (g && last && last.g === g) last.t.push(t); else units.push({ g: g, t: [t] });
    });
    var ord = 0;
    function groupRow(u, maxH, g2) {
      var s = 0; u.t.forEach(function (t) { s += ratio(t); });
      var ig = (g2 === undefined) ? gap : g2;
      var free = W - ig * (u.t.length - 1);
      var h = Math.min(free / s, maxH);
      var m = (free - s * h) / 2;
      u.t.forEach(function (t, i) {
        t.style.order = ord++;
        t.style.setProperty('height', h + 'px', 'important'); t.style.setProperty('width', (ratio(t) * h) + 'px', 'important');
        if (i === 0) t.style.marginLeft = m + 'px'; else if (ig !== gap) t.style.marginLeft = (ig - gap) + 'px';
        if (i === u.t.length - 1) t.style.marginRight = m + 'px';
      });
    }
    if (window.innerWidth < 700) {
      units.forEach(function (u) {
        if (u.g && u.t.length > 1) { groupRow(u, 9999, 6); u.t.forEach(function (t) { t.classList.add('skup'); }); }
        else u.t.forEach(function (t) { t.style.order = ord++; t.style.width = ''; t.style.height = ''; t.classList.remove('skup'); });
      });
      return;
    }
    // Počítač: volné rozmístění po ploše. Pole "umisteni" u fotky = "zleva šířka" (části celé šířky),
    // třetí hodnota 1 = nic vedle ní. Bez pole se místo vybere samo. Fotky se nikdy nepřekryjí.
    var auto = { one: [[0.64, 0.3], [0.05, 0.36], [0.36, 0.32]], more: [[0.02, 0.54], [0.42, 0.56], [0.1, 0.58], [0.38, 0.6]] };
    var n1 = 0, n2 = 0, placed = [], prevTop = 0, total = 0;
    var air = W * 0.06, inner = 14, maxH = Math.max(420, Math.min(820, window.innerHeight * 0.85));
    units.forEach(function (u, k) {
      var p = (u.t[0].getAttribute('data-pos') || '').trim().split(/\s+/).map(Number);
      if (!(p[1] > 0)) p = u.t.length > 1 ? auto.more[n2++ % 4] : auto.one[n1++ % 3];
      var s = 0; u.t.forEach(function (t) { s += ratio(t); });
      var full = p[1] * W, gaps = inner * (u.t.length - 1);
      var h = Math.min((full - gaps) / s, maxH), w = s * h + gaps;
      var x = Math.max(0, Math.min(W - w, p[0] * W + (full - w) / 2));
      var alone = p[2] === 1, top = k ? prevTop + W * 0.08 : 0;
      placed.forEach(function (q) {
        if (alone || q.alone || (x < q.x + q.w + W * 0.045 && x + w + W * 0.045 > q.x)) top = Math.max(top, q.y + q.h + (alone || q.alone ? air * 1.4 : air));
      });
      placed.push({ x: x, y: top, w: w, h: h, alone: alone }); prevTop = top; total = Math.max(total, top + h);
      u.t.forEach(function (t) {
        var tw = ratio(t) * h;
        t.classList.remove('skup');
        t.style.position = 'absolute'; t.style.left = x + 'px'; t.style.top = top + 'px'; t.style.width = tw + 'px'; t.style.height = h + 'px';
        x += tw + inner;
      });
    });
    grid.style.position = 'relative'; grid.style.height = total + 'px';
  }
  justify();
  var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(justify, 120); });
  buttons.forEach(function (b) { b.addEventListener('click', justify); });
  tiles.forEach(function (t) { if (!t.getAttribute('data-ratio')) { var im = t.querySelector('img'); if (im) im.addEventListener('load', justify); } });

  var box = document.querySelector('.lightbox');
  if (!box || typeof box.showModal !== 'function') return;
  var img = box.querySelector('.lb-img');
  var cap = box.querySelector('.lb-cap');
  var list = [], cur = 0;
  function show(i) {
    cur = (i + list.length) % list.length;
    var t = list[cur];
    img.src = t.getAttribute('data-src');
    img.alt = t.getAttribute('data-caption');
    cap.textContent = (cur + 1) + ' / ' + list.length + '   ·   ' + t.getAttribute('data-caption');
  }
  tiles.forEach(function (t) {
    t.addEventListener('click', function () {
      list = tiles.filter(function (x) { return !x.hidden; });
      show(list.indexOf(t));
      box.showModal();
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    });
  });
  box.querySelector('.lb-close').addEventListener('click', function () { box.close(); });
  box.querySelector('.lb-prev').addEventListener('click', function () { show(cur - 1); });
  box.querySelector('.lb-next').addEventListener('click', function () { show(cur + 1); });
  box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
  document.addEventListener('keydown', function (e) {
    if (!box.open) return;
    if (e.key === 'ArrowLeft') show(cur - 1);
    if (e.key === 'ArrowRight') show(cur + 1);
  });
})();

// Listování básněmi klávesnicí a přejetím prstem
(function () {
  function link(rel) {
    var all = document.querySelectorAll('a[rel="' + rel + '"]');
    for (var i = 0; i < all.length; i++) { if (all[i].offsetParent !== null) return all[i]; }
    return null;
  }
  document.addEventListener('keydown', function (e) {
    var box = document.querySelector('.lightbox');
    if (box && box.open) return;
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var a = e.key === 'ArrowLeft' ? link('prev') : e.key === 'ArrowRight' ? link('next') : null;
    if (a) { e.preventDefault(); a.click(); }
  });
  var x0 = null, y0 = null;
  document.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    var box = document.querySelector('.lightbox');
    if (box && box.open) { box.querySelector(dx < 0 ? '.lb-next' : '.lb-prev').click(); return; }
    var a = link(dx < 0 ? 'next' : 'prev');
    if (a) a.click();
  }, { passive: true });
})();
