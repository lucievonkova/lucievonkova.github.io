// Navigace, postupné zobrazování fotek, filtr sérií a prohlížení fotek
(function () {
  // Horní lišta: po odscrollování se zúží; zvýrazňuje sekci, ve které návštěvník právě je
  var nav = document.querySelector('.nav');
  var links = Array.prototype.slice.call(document.querySelectorAll('.links a')).map(function (a) {
    return { a: a, s: document.getElementById((a.hash || '').slice(1)) };
  }).filter(function (x) { return x.s; });
  var ticking = false;
  function onScroll() {
    ticking = false;
    nav.classList.toggle('scrolled', window.scrollY > 24);
    if (!links.length) return;
    var line = window.innerHeight * 0.4, active = null;
    links.forEach(function (x) { if (x.s.getBoundingClientRect().top <= line) active = x; });
    if (window.scrollY <= 24) active = null;
    if (window.scrollY > 24 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) active = links[links.length - 1];
    links.forEach(function (x) { if (x === active) x.a.setAttribute('aria-current', 'true'); else x.a.removeAttribute('aria-current'); });
  }
  if (nav) {
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
    window.addEventListener('resize', onScroll);
    window.addEventListener('load', onScroll);
    onScroll();
    var logo = nav.querySelector('.logo');
    if (logo && logo.pathname === location.pathname) logo.addEventListener('click', function (e) {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      history.replaceState(null, '', location.pathname);
      window.scrollTo(0, 0);
    });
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
    requestAnimationFrame(function () { // prohlížeč si podle skutečné šířky vybere správně velkou kopii fotky
      vis.forEach(function (t) { var s = t.querySelector('source'); if (s) s.sizes = Math.ceil(t.getBoundingClientRect().width) + 'px'; });
    });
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
    var air = W * 0.045, inner = 14, maxH = Math.max(420, Math.min(820, window.innerHeight * 0.85));
    units.forEach(function (u, k) {
      var p = (u.t[0].getAttribute('data-pos') || '').trim().split(/\s+/).map(Number);
      if (!(p[1] > 0)) p = u.t.length > 1 ? auto.more[n2++ % 4] : auto.one[n1++ % 3];
      var s = 0; u.t.forEach(function (t) { s += ratio(t); });
      var full = p[1] * W, gaps = inner * (u.t.length - 1);
      var h = Math.min((full - gaps) / s, maxH), w = s * h + gaps;
      var x = Math.max(0, Math.min(W - w, p[0] * W + (full - w) / 2));
      var alone = p[2] === 1, top = k ? prevTop + W * 0.055 : 0;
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

  // Zvětšená fotka. Každá má vlastní adresu (#foto-79), kterou jde poslat dál.
  var box = document.querySelector('.lightbox');
  if (!box || typeof box.showModal !== 'function') return;
  var img = box.querySelector('.lb-img');
  var cap = box.querySelector('.lb-cap');
  var share = box.querySelector('.lb-share');
  var list = [], cur = 0, pushed = false, returning = false, keepY = 0, shareText = share.textContent, st;
  function id(t) { return t.getAttribute('data-id'); }
  function jump(y) { window.scrollTo({ top: y, behavior: 'instant' }); }
  function show(i) {
    cur = (i + list.length) % list.length;
    var t = list[cur];
    img.src = t.getAttribute('data-src');
    img.alt = t.querySelector('img').alt;
    cap.textContent = (cur + 1) + ' / ' + list.length;
    clearTimeout(st); share.textContent = shareText;
    history.replaceState(history.state, '', '#' + id(t));
    [1, -1].forEach(function (d) { new Image().src = list[(cur + d + list.length) % list.length].getAttribute('data-src'); });
  }
  function open(t, push) {
    list = tiles.filter(function (x) { return !x.hidden; });
    if (list.indexOf(t) < 0) return;
    keepY = window.scrollY;
    if (push) history.pushState({ foto: 1 }, '', '#' + id(t));
    pushed = push;
    show(list.indexOf(t));
    box.showModal(); box.focus();
    document.body.style.overflow = 'hidden';
  }
  function fromHash() {
    var h = location.hash.slice(1);
    return /^foto-/.test(h) ? tiles.filter(function (t) { return id(t) === h; })[0] : null;
  }
  tiles.forEach(function (t) { t.addEventListener('click', function () { open(t, true); }); });
  box.addEventListener('close', function () {
    document.body.style.overflow = '';
    if (fromHash()) { if (pushed) { returning = true; history.back(); } else history.replaceState(null, '', location.pathname); }
    pushed = false;
    jump(keepY); requestAnimationFrame(function () { jump(keepY); });
  });
  // Tlačítko Zpět (i na mobilu) zavře fotku, adresa s fotkou ji otevře
  window.addEventListener('popstate', function () {
    var t = fromHash();
    if (!t) { if (box.open) box.close(); else if (returning) jump(keepY); returning = false; }
    else if (!box.open) open(t, false);
    else show(list.indexOf(t));
  });
  var first = fromHash();
  if (first) {
    first.scrollIntoView({ block: 'center', behavior: 'instant' });
    open(first, false);
  }
  share.addEventListener('click', function () {
    var url = location.href.split('#')[0] + '#' + id(list[cur]);
    function done(ok) { share.textContent = ok ? 'Odkaz zkopírován' : 'Odkaz je v adresním řádku'; clearTimeout(st); st = setTimeout(function () { share.textContent = shareText; }, 2500); }
    if (navigator.share && window.matchMedia('(pointer: coarse)').matches) navigator.share({ title: document.title, url: url }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(url).then(function () { done(true); }, function () { done(false); });
    else done(false);
  });
  box.querySelector('.lb-close').addEventListener('click', function () { box.close(); });
  box.querySelector('.lb-prev').addEventListener('click', function () { show(cur - 1); });
  box.querySelector('.lb-next').addEventListener('click', function () { show(cur + 1); });
  box.addEventListener('click', function (e) { if (e.target === box) box.close(); });
  document.addEventListener('keydown', function (e) {
    if (!box.open || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === 'ArrowLeft') show(cur - 1);
    if (e.key === 'ArrowRight') show(cur + 1);
  });
})();

// Básně: přečtené, náhodná a návrat na stejné místo v seznamu
(function () {
  function get(store, key) { try { return JSON.parse(window[store].getItem(key)); } catch (e) { return null; } }
  function set(store, key, val) { try { window[store].setItem(key, JSON.stringify(val)); } catch (e) {} }
  var all = window.BASNE || [], here = location.pathname;
  var read = get('localStorage', 'precteno');
  if (!Array.isArray(read)) read = [];
  if (all.indexOf(here) >= 0 && read.indexOf(here) < 0) { read.push(here); set('localStorage', 'precteno', read); }

  var items = Array.prototype.slice.call(document.querySelectorAll('.poem-list a'));
  function mark() {
    var r = get('localStorage', 'precteno') || [];
    items.forEach(function (a) {
      if (r.indexOf(a.pathname) < 0 || a.classList.contains('prectena')) return;
      a.classList.add('prectena');
      var s = document.createElement('span'); s.className = 'jen-ctecka'; s.textContent = ' (přečteno)'; a.appendChild(s);
    });
  }
  mark();

  // Náhodná báseň – přednostně taková, kterou návštěvník ještě nečetl
  document.querySelectorAll('[data-nahodna]').forEach(function (a) {
    a.addEventListener('click', function () {
      var r = get('localStorage', 'precteno') || [];
      var rest = all.filter(function (u) { return u !== here; });
      var fresh = rest.filter(function (u) { return r.indexOf(u) < 0; });
      if (fresh.length) rest = fresh;
      if (rest.length) a.href = rest[Math.floor(Math.random() * rest.length)];
      if (items.length) remember(a);
    });
  });

  // Místo v seznamu si pamatujeme podle prvku, na který návštěvník klikl
  function remember(a) { set('sessionStorage', 'seznam', { u: a.hasAttribute('data-nahodna') ? '' : a.pathname, top: a.getBoundingClientRect().top }); }
  items.forEach(function (a) { a.addEventListener('click', function () { remember(a); }); });
  document.querySelectorAll('[data-zpet]').forEach(function (a) {
    a.addEventListener('click', function () { set('sessionStorage', 'navrat', 1); });
  });
  function restore() {
    var p = get('sessionStorage', 'seznam');
    set('sessionStorage', 'navrat', 0);
    if (!p) return;
    var el = p.u ? items.filter(function (a) { return a.pathname === p.u; })[0] : document.querySelector('#basne [data-nahodna]');
    if (!el) return;
    set('sessionStorage', 'seznam', null);
    window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - p.top, behavior: 'instant' });
  }
  if (items.length) {
    var n = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (get('sessionStorage', 'navrat') || (n && n.type === 'back_forward')) {
      var p = get('sessionStorage', 'seznam');
      restore();
      // ještě jednou po načtení, kdyby prohlížeč sám odskočil na začátek sekce
      if (p) window.addEventListener('load', function () { set('sessionStorage', 'seznam', p); restore(); });
    }
    window.addEventListener('pageshow', function (e) { if (e.persisted) { mark(); set('sessionStorage', 'seznam', null); } });
  }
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
  document.addEventListener('touchstart', function (e) {
    // dva prsty nebo přiblížená stránka = zvětšování, ne listování
    if (e.touches.length > 1 || (window.visualViewport && window.visualViewport.scale > 1.05)) { x0 = null; return; }
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
  }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    var box = document.querySelector('.lightbox'), open = box && box.open;
    if (open && dy > 90 && dy > Math.abs(dx) * 1.5) { box.close(); return; }
    if (Math.abs(dx) < (open ? 45 : 70) || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (open) { box.querySelector(dx < 0 ? '.lb-next' : '.lb-prev').click(); return; }
    var a = link(dx < 0 ? 'next' : 'prev');
    if (a) a.click();
  }, { passive: true });
})();
