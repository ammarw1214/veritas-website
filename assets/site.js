(function () {
  var d = document, root = d.documentElement;
  root.classList.add('js');

  var lastY = 0;
  function onScroll() {
    var y = window.scrollY || window.pageYOffset || 0;
    root.classList.toggle('scrolled', y > Math.min(window.innerHeight * 0.55, 520) || (y > 40 && !d.querySelector('.pg-home')));
    var hdr = d.querySelector('.hdr'), max = d.documentElement.scrollHeight - window.innerHeight;
    if (hdr) hdr.style.setProperty('--sp', max > 0 ? Math.min(1, Math.max(0, y / max)).toFixed(4) : '0');
    var busy = root.classList.contains('menu-open') || d.querySelector('[data-menu].open');
    if (y < 160 || y < lastY - 6 || busy) root.classList.remove('hdr-up');
    else if (y > lastY + 6) root.classList.add('hdr-up');
    if (Math.abs(y - lastY) > 6 || y < 160) lastY = y;
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  var reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  function countUp(el) {
    if (el._done) return;
    el._done = true;
    var to = parseFloat(el.getAttribute('data-to')), suf = el.getAttribute('data-suf') || '';
    var tgt = el.querySelector('bdi') || el;
    if (reduce || !(to > 0)) return;
    var t0 = null, dur = to > 999 ? 1800 : 1200;
    function fmt(v) { return Math.round(v).toLocaleString('en-US') + suf; }
    tgt.textContent = fmt(0);
    function step(ts) {
      if (t0 === null) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      tgt.textContent = fmt(to * e);
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        e.target.querySelectorAll('[data-to]').forEach(countUp);
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' }) : null;

  function setupOrb(orb) {
    if (orb._ready) return;
    orb._ready = true;
    var nodes = [].slice.call(orb.querySelectorAll('.orb-n')), cur = 0, timer = null, held = false, seen = false;
    function show(i) {
      cur = i;
      nodes.forEach(function (n, k) { n.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
      orb.querySelectorAll('.o-sp, .o-sub, .orb-p').forEach(function (el) {
        el.classList.toggle('on', +el.getAttribute('data-i') === i);
      });
    }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function start() {
      if (reduce || held || timer || !seen) return;
      timer = setInterval(function () {
        if (!orb.isConnected) { stop(); return; }
        show((cur + 1) % nodes.length);
      }, 5200);
    }
    nodes.forEach(function (n, k) {
      n.addEventListener('click', function () { held = true; stop(); show(k); });
    });
    orb.addEventListener('keydown', function (e) {
      var b = e.target.closest ? e.target.closest('.orb-n') : null, i = nodes.indexOf(b);
      if (i < 0) return;
      var rtl = getComputedStyle(orb).direction === 'rtl';
      var step = { ArrowRight: rtl ? -1 : 1, ArrowDown: 1, ArrowLeft: rtl ? 1 : -1, ArrowUp: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      held = true; stop();
      var j = (i + step + nodes.length) % nodes.length;
      nodes[j].focus();
      show(j);
    });
    orb.addEventListener('mouseenter', stop);
    orb.addEventListener('mouseleave', start);
    orb.addEventListener('focusin', stop);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { seen = e.isIntersecting; if (seen) start(); else stop(); });
      }, { threshold: 0.4 }).observe(orb);
    }
  }

  function draw(c) {
    var w = c.clientWidth, h = c.clientHeight;
    if (!w || !h) return;
    var key = w + 'x' + h;
    if (c._key === key) return;
    c._key = key;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
    var x = c.getContext('2d');
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.clearRect(0, 0, w, h);
    var s = Math.max(w / 336, h / 192), ox = (w - 336 * s) / 2, oy = (h - 192 * s) / 2;
    var cx = ox + 168 * s, cy = oy + 430 * s, N = 96, A = 1.3 * s, dphi = 0.33;
    var sp = 2.7 * s * (parseFloat(c.getAttribute('data-density')) || 1);
    var rMin = cy - h - A - 4;
    var rMax = Math.sqrt(Math.pow(Math.max(cx, w - cx), 2) + cy * cy) + A + 4;
    x.strokeStyle = c.getAttribute('data-color') || 'rgba(255,255,255,0.06)';
    x.lineWidth = parseFloat(c.getAttribute('data-width')) || 1;
    x.beginPath();
    for (var R = rMin, k = 0; R <= rMax; R += sp, k++) {
      var c0 = Math.max(-1, Math.min(1, (-8 - cx) / R));
      var c1 = Math.max(-1, Math.min(1, (w + 8 - cx) / R));
      var t0 = 2 * Math.PI - Math.acos(c0), t1 = 2 * Math.PI - Math.acos(c1);
      var n = Math.max(8, Math.ceil((t1 - t0) * R / 2));
      for (var j = 0; j <= n; j++) {
        var th = t0 + (t1 - t0) * j / n, r = R + A * Math.sin(N * th + k * dphi);
        var px = cx + r * Math.cos(th), py = cy + r * Math.sin(th);
        if (j) x.lineTo(px, py); else x.moveTo(px, py);
      }
    }
    x.stroke();
  }
  function drawAll() { d.querySelectorAll('canvas.gl').forEach(draw); }

  function setupFilter(group) {
    if (group._ready) return;
    group._ready = true;
    var grid = d.getElementById(group.getAttribute('data-filter-group'));
    group.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-filter]');
      if (!b || !grid) return;
      var f = b.getAttribute('data-filter');
      group.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      grid.querySelectorAll('[data-f]').forEach(function (card) {
        card.hidden = !(f === 'all' || card.getAttribute('data-f') === f);
      });
    });
  }


  function heroPics(el) {
    var hero = el.closest('.hero'), pics = hero ? [].slice.call(hero.querySelectorAll('.hs-bg .pic')) : [];
    return function (i) { pics.forEach(function (p) { p.classList.toggle('on', +p.getAttribute('data-i') === i); }); };
  }

  function setupFilm(hero) {
    if (hero._film || hero.classList.contains('gb')) return;
    hero._film = true;
    var v = hero.querySelector('.hv-film'), items = [].slice.call(hero.querySelectorAll('.hc-i')), pics = heroPics(hero);
    var n = items.length, cur = -1, raf = 0, timer = null, t0 = 0, SEG = 4.8, started = false, onScreen = true;
    function show(i) {
      if (i === cur) return;
      cur = i;
      items.forEach(function (it, k) { it.classList.toggle('on', k === i); });
      pics(i);
    }
    function bars(i, p) {
      items.forEach(function (it, k) {
        var b = it.querySelector('.hc-p i');
        if (b) b.style.transform = 'scaleX(' + (k < i ? 1 : k > i ? 0 : p).toFixed(3) + ')';
      });
    }
    function tick() {
      raf = 0;
      if (!hero.isConnected || !onScreen) return;
      var d = v.duration || n * SEG, seg = d / n, t = v.currentTime, i = Math.min(n - 1, Math.floor(t / seg));
      show(i);
      bars(i, Math.min(1, (t - i * seg) / seg));
      raf = requestAnimationFrame(tick);
    }
    function stills() {
      if (timer || started || reduce) return;
      t0 = performance.now();
      timer = setInterval(function () {
        if (!hero.isConnected) { clearInterval(timer); return; }
        var t = (performance.now() - t0) / 1000, i = Math.floor(t / SEG) % n;
        show(i);
        bars(i, (t % SEG) / SEG);
      }, 80);
    }
    show(0);
    if (still || !v || !v.getAttribute('data-film')) { if (!still) stills(); return; }
    var tall = window.matchMedia && window.matchMedia('(max-width:900px) and (orientation:portrait)').matches && v.getAttribute('data-film-m');
    var src = v.getAttribute(tall ? 'data-film-m' : 'data-film'), alt = v.getAttribute(tall ? 'data-film-m-webm' : 'data-film-webm');
    if (alt && !v.canPlayType('video/mp4; codecs="avc1.640028"') && v.canPlayType('video/webm; codecs="vp9"')) src = alt;
    if (window.VX_A) src = window.VX_A[src] || (src.indexOf('video/') === 0 ? '' : src);
    if (!src) { stills(); return; }
    v.addEventListener('playing', function () {
      started = true;
      hero.classList.add('playing');
      if (timer) { clearInterval(timer); timer = null; }
      if (!raf) raf = requestAnimationFrame(tick);
    });
    v.addEventListener('error', stills);
    v.addEventListener('loadedmetadata', function () { try { if (v.currentTime < 0.6) v.currentTime = 0.667; } catch (e) { } }, { once: true });
    v.muted = true;
    v.src = src;
    var p = v.play();
    if (p && p.catch) p.catch(stills);
    setTimeout(function () { if (!started) stills(); }, 3500);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          onScreen = e.isIntersecting;
          if (!started) return;
          if (onScreen) { var q = v.play(); if (q && q.catch) q.catch(function () { }); if (!raf) raf = requestAnimationFrame(tick); }
          else v.pause();
        });
      }, { threshold: 0.02 }).observe(hero);
    }
  }

  function setupStack(wrap) {
    if (wrap._ready) return;
    wrap._ready = true;
    var cards = [].slice.call(wrap.querySelectorAll('.pf'));
    function update() {
      if (!wrap.isConnected || still) return;
      var vh = window.innerHeight, drift = wideFine.matches;
      cards.forEach(function (c, i) {
        if (drift) {
          var rc = c.getBoundingClientRect(), bg = c.querySelector('.pf-bg');
          if (bg && rc.bottom > -50 && rc.top < vh + 50) bg.style.setProperty('--py', ((Math.min(1, Math.max(0, (vh - rc.top) / (vh + rc.height))) - 0.5) * -70).toFixed(1) + 'px');
        }
        var next = cards[i + 1];
        if (!next) return;
        var r = next.getBoundingClientRect(), p = Math.min(1, Math.max(0, 1 - r.top / window.innerHeight));
        c.style.setProperty('--p', p.toFixed(3));
      });
    }
    function layout() {
      if (!wrap.isConnected) return;
      cards.forEach(function (c) { c.style.setProperty('--st', Math.min(0, window.innerHeight - c.offsetHeight) + 'px'); });
      update();
    }
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', function () { clearTimeout(wrap._t); wrap._t = setTimeout(layout, 150); });
    layout();
  }

  function setupTabs(wrap) {
    if (wrap._tabs) return;
    wrap._tabs = true;
    var bar = wrap.querySelector('.pft'), tabs = bar ? [].slice.call(bar.querySelectorAll('.pft-b')) : [], panels = [].slice.call(wrap.querySelectorAll('.pf'));
    var cn = wrap.querySelector('.cnp');
    if (!bar || !tabs.length || tabs.length !== panels.length) return;
    function show(i, focus) {
      i = Math.max(0, Math.min(tabs.length - 1, i | 0));
      tabs.forEach(function (t, k) {
        var on = k === i;
        t.classList.toggle('on', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
      });
      panels.forEach(function (p, k) { p.classList.toggle('on', k === i); });
      if (cn) cn.setAttribute('data-f', i);
      wrap._i = i;
      if (focus) tabs[i].focus();
      nudge();
    }
    panels.forEach(function (p, k) { p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', tabs[k].id); });
    bar.hidden = false;
    if (cn) {
      cn.hidden = false;
      tabs.forEach(function (t, k) {
        t.addEventListener('mouseenter', function () { cn.setAttribute('data-f', k); });
        t.addEventListener('mouseleave', function () { cn.setAttribute('data-f', wrap._i || 0); });
      });
    }
    wrap.classList.add('tb');
    wrap._show = show;
    bar.addEventListener('keydown', function (e) {
      var n = tabs.length, i = wrap._i || 0, rtl = getComputedStyle(bar).direction === 'rtl', to = -1;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') to = (i + ((e.key === 'ArrowRight') !== rtl ? 1 : -1) + n) % n;
      else if (e.key === 'Home') to = 0;
      else if (e.key === 'End') to = n - 1;
      if (to < 0) return;
      e.preventDefault();
      show(to, true);
    });
    var want = decodeURIComponent(location.hash || '').split(/---|#/).pop(), first = 0;
    panels.forEach(function (p, k) { if (want && p.id === want) first = k; });
    show(first);
  }
  d.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-pf]') : null, wrap = b && d.querySelector('.pfs.tb');
    if (!wrap || !wrap._show) return;
    e.preventDefault();
    wrap._show(+b.getAttribute('data-pf'));
    if (!b.classList.contains('pft-b')) wrap.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  });

  function setupParallax(hero) {
    if (hero._px || reduce || !fine.matches) return;
    hero._px = true;
    var bg = hero.querySelector('.hs-bg'), raf = 0, tx = 0, ty = 0;
    if (!bg) return;
    hero.addEventListener('mousemove', function (e) {
      var r = hero.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * -14;
      ty = ((e.clientY - r.top) / r.height - 0.5) * -9;
      if (!raf) raf = requestAnimationFrame(function () { raf = 0; bg.style.transform = 'translate3d(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px,0)'; });
    });
  }

  var wideFine = window.matchMedia ? window.matchMedia('(min-width: 1081px) and (hover: hover) and (pointer: fine)') : { matches: false };
  function setupGallery(pin) {
    if (pin._ready) return;
    pin._ready = true;
    var sec = pin.closest('.hx'), rail = pin.querySelector('.hx-rail'), bar = pin.querySelector('.hx-prog i'), dist = 0;
    function rtl() { return getComputedStyle(pin).direction === 'rtl'; }
    function update() {
      if (!pin.isConnected) return;
      var p;
      if (pin.classList.contains('pin')) {
        var r = pin.getBoundingClientRect();
        p = Math.min(1, Math.max(0, -r.top / Math.max(1, dist)));
        rail.style.transform = 'translate3d(' + ((rtl() ? 1 : -1) * p * dist).toFixed(1) + 'px,0,0)';
      } else {
        var max = rail.scrollWidth - rail.clientWidth;
        p = max > 0 ? Math.abs(rail.scrollLeft) / max : 0;
      }
      if (bar) bar.style.transform = 'scaleX(' + (0.14 + 0.86 * p).toFixed(3) + ')';
    }
    function layout() {
      if (!pin.isConnected) return;
      var on = wideFine.matches && !reduce;
      pin.classList.toggle('pin', on);
      rail.style.transform = '';
      if (on) {
        dist = Math.max(0, rail.scrollWidth - window.innerWidth);
        pin.style.height = (window.innerHeight + dist) + 'px';
      } else {
        pin.style.height = '';
      }
      update();
    }
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', function () { clearTimeout(pin._t); pin._t = setTimeout(layout, 150); });
    rail.addEventListener('scroll', update, { passive: true });
    if (sec && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es, ob) { es.forEach(function (e) { if (e.isIntersecting) { sec.classList.add('in-view'); ob.disconnect(); } }); }, { threshold: 0.15 }).observe(sec);
    } else if (sec) sec.classList.add('in-view');
    layout();
  }

  function setupNews(box) {
    if (box._ready) return;
    box._ready = true;
    var rail = box.querySelector('.nr-rail'), bar = box.querySelector('.nr-prog i'), sec = box.closest('section') || box,
      prev = sec.querySelector('.nr-prev'), next = sec.querySelector('.nr-next');
    if (!rail) return;
    function rtl() { return getComputedStyle(rail).direction === 'rtl'; }
    function update() {
      if (!rail.isConnected || !rail.clientWidth) return;
      var max = rail.scrollWidth - rail.clientWidth, x = Math.min(Math.max(0, max), Math.abs(rail.scrollLeft)),
        f = Math.min(1, rail.clientWidth / rail.scrollWidth), p = max > 0 ? x / max : 0;
      if (bar) { bar.style.width = (f * 100).toFixed(2) + '%'; bar.style.insetInlineStart = (p * (1 - f) * 100).toFixed(2) + '%'; }
      if (prev) prev.disabled = x < 4;
      if (next) next.disabled = x > max - 4;
      sec.classList.toggle('fits', max < 4);
    }
    function go(dir) {
      var it = rail.querySelector('.nr-i');
      if (!it) return;
      var cs = getComputedStyle(rail), w = it.getBoundingClientRect().width + (parseFloat(cs.columnGap) || 0),
        n = Math.max(1, Math.floor((rail.clientWidth - 2 * (parseFloat(cs.paddingLeft) || 0) + 2) / w));
      rail.scrollBy({ left: (rtl() ? -1 : 1) * dir * w * n, behavior: reduce ? 'auto' : 'smooth' });
    }
    if (prev) prev.addEventListener('click', function () { go(-1); });
    if (next) next.addEventListener('click', function () { go(1); });
    rail.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    if ('IntersectionObserver' in window) new IntersectionObserver(update).observe(rail);
    update();
  }

  function clocks() {
    d.querySelectorAll('time[data-tz]').forEach(function (t) {
      try { t.textContent = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: t.getAttribute('data-tz') }).format(new Date()); } catch (e) { }
    });
  }
  setInterval(clocks, 20000);

  function setupStrips(el) {
    if (el._ready) return;
    el._ready = true;
    var items = [].slice.call(el.querySelectorAll('.strip')), cur = 0, timer = null, held = false, pics = heroPics(el);
    var wide = window.matchMedia ? window.matchMedia('(min-width: 1081px)') : { matches: true };
    function show(i) { cur = i; items.forEach(function (s, k) { s.classList.toggle('on', k === i); }); pics(i); }
    function stop() { if (timer) { clearInterval(timer); timer = null; } }
    function start() {
      if (reduce || held || timer || !wide.matches) return;
      timer = setInterval(function () { if (!el.isConnected) { stop(); return; } show((cur + 1) % items.length); }, 4600);
    }
    items.forEach(function (s, k) {
      s.addEventListener('mouseenter', function () { held = true; stop(); show(k); });
      s.addEventListener('focus', function () { held = true; stop(); show(k); });
    });
    el.addEventListener('mouseleave', function () { held = false; start(); });
    start();
    if (!wide.matches && !reduce) {
      var t2 = setInterval(function () { if (!el.isConnected) { clearInterval(t2); return; } if (!wide.matches) show((cur + 1) % items.length); }, 5600);
    }
  }

  var fine = window.matchMedia ? window.matchMedia('(hover: hover) and (pointer: fine)') : { matches: false };
  function closeMenus(except) {
    d.querySelectorAll('[data-menu].open').forEach(function (m) {
      if (m === except) return;
      m.classList.remove('open');
      var b = m.querySelector('.nav-b');
      if (b) b.setAttribute('aria-expanded', 'false');
    });
  }
  function openMenu(m) {
    closeMenus(m);
    m.classList.add('open');
    var b = m.querySelector('.nav-b');
    if (b) b.setAttribute('aria-expanded', 'true');
  }
  function setupMenu(m) {
    if (m._ready) return;
    m._ready = true;
    var t = null;
    m.addEventListener('mouseenter', function () { if (!fine.matches) return; clearTimeout(t); t = setTimeout(function () { openMenu(m); }, 70); });
    m.addEventListener('mouseleave', function () { if (!fine.matches) return; clearTimeout(t); t = setTimeout(function () { closeMenus(); }, 220); });
    m.addEventListener('focusout', function (e) { if (!m.contains(e.relatedTarget)) { m.classList.remove('open'); var b = m.querySelector('.nav-b'); if (b) b.setAttribute('aria-expanded', 'false'); } });
    function pick(a) {
      var i = a.getAttribute('data-i');
      m.querySelectorAll('.mega-s').forEach(function (x) { x.classList.toggle('on', x === a); });
      m.querySelectorAll('.mega-p').forEach(function (p) { p.classList.toggle('on', p.getAttribute('data-i') === i); });
    }
    m.querySelectorAll('.mega-s').forEach(function (a) {
      a.addEventListener('mouseenter', function () { pick(a); });
      a.addEventListener('focus', function () { pick(a); });
    });
  }

  function setMenu(open) {
    root.classList.toggle('menu-open', open);
    d.querySelectorAll('.menu-btn').forEach(function (b) { b.setAttribute('aria-expanded', open ? 'true' : 'false'); });
  }
  d.addEventListener('click', function (e) {
    var nb = e.target.closest('.nav-b');
    if (nb) {
      var m = nb.closest('[data-menu]');
      if (m.classList.contains('open')) closeMenus(); else openMenu(m);
      return;
    }
    if (!e.target.closest('[data-menu]')) closeMenus();
    if (e.target.closest('[data-menu] a')) closeMenus();
    var mb = e.target.closest('.m-b');
    if (mb) {
      var open = mb.getAttribute('aria-expanded') !== 'true';
      mb.setAttribute('aria-expanded', open ? 'true' : 'false');
      mb.parentNode.classList.toggle('open', open);
      return;
    }
    if (e.target.closest('.menu-btn')) { setMenu(!root.classList.contains('menu-open')); return; }
    if (root.classList.contains('menu-open') && e.target.closest('.mnav a')) setMenu(false);
  });
  d.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var open = d.querySelector('[data-menu].open');
    if (open) { closeMenus(); var b = open.querySelector('.nav-b'); if (b) b.focus(); return; }
    if (root.classList.contains('menu-open')) setMenu(false);
  });

  var bot = navigator.webdriver === true, still = reduce || bot;
  var intro = d.querySelector('.intro');
  if (intro) {
    if (still || root.classList.contains('no-in')) intro.parentNode.removeChild(intro);
    else setTimeout(function () { if (intro.parentNode) intro.parentNode.removeChild(intro); }, 5400);
  }

  function split(el) {
    if (el._split || el.classList.contains('chrome') || !el.textContent.trim()) return;
    el._split = true;
    var frag = d.createDocumentFragment(), cur = null, i = 0;
    function word() {
      if (!cur) {
        var w = d.createElement('span');
        w.className = 'w';
        cur = d.createElement('span');
        cur.className = 'wi';
        cur.style.setProperty('--i', i++);
        w.appendChild(cur);
        frag.appendChild(w);
      }
      return cur;
    }
    [].slice.call(el.childNodes).forEach(function (n) {
      if (n.nodeType === 3) {
        n.nodeValue.split(/([ \t\n\r]+)/).forEach(function (p) {
          if (!p) return;
          if (/^[ \t\n\r]+$/.test(p)) { cur = null; frag.appendChild(d.createTextNode(p)); }
          else word().appendChild(d.createTextNode(p));
        });
      } else if (n.nodeName === 'BR') { cur = null; frag.appendChild(n); }
      else { var wd = word(); wd.appendChild(n); wd.parentNode.classList.add('wl'); }
    });
    while (el.firstChild) el.removeChild(el.firstChild);
    el.appendChild(frag);
    el.classList.add('wsplit');
  }

  var pend = [], tick = false;
  function inView(el) {
    var r = el.getBoundingClientRect();
    if (!r.width && !r.height) return true;
    return r.top < window.innerHeight * 0.94 && r.left < window.innerWidth && r.right > 0;
  }
  function play(el) { el.classList.remove('arm'); el.classList.add('play'); }
  function sweep() {
    tick = false;
    pend = pend.filter(function (el) {
      if (!el.isConnected) return false;
      if (inView(el)) { play(el); return false; }
      return true;
    });
  }
  function nudge() { if (!tick && pend.length) { tick = true; requestAnimationFrame(sweep); } }
  d.addEventListener('scroll', nudge, { passive: true, capture: true });
  window.addEventListener('resize', nudge);
  function reveal(el) {
    if (still || el._rev) return;
    el._rev = true;
    if (inView(el)) play(el); else { el.classList.add('arm'); pend.push(el); }
  }

  var VIEW = '.hx-c, a.pcard, a.gs-c, .ac-c, .pt';
  function cursor() {
    if (still || !fine.matches || !d.body || d.querySelector('.cur')) return;
    var c = d.createElement('div'), x = -200, y = -200, cx = x, cy = y, raf = 0, mode = '', lab;
    c.className = 'cur';
    c.setAttribute('aria-hidden', 'true');
    c.innerHTML = '<span class="cur-r"></span><span class="cur-t"></span>';
    d.body.appendChild(c);
    lab = c.querySelector('.cur-t');
    function loop() {
      cx += (x - cx) * 0.22;
      cy += (y - cy) * 0.22;
      if (Math.abs(x - cx) < 0.1 && Math.abs(y - cy) < 0.1) { cx = x; cy = y; raf = 0; } else raf = requestAnimationFrame(loop);
      c.style.transform = 'translate3d(' + cx.toFixed(2) + 'px,' + cy.toFixed(2) + 'px,0)';
    }
    function set(t) {
      var v = t && t.closest ? t.closest(VIEW) : null;
      var l = !v && t && t.closest ? t.closest('a, button, [role=button], label, select') : null;
      var g = !v && !l && t && t.closest ? t.closest('.hero.gb') : null;
      var m = v ? 'view' : (l ? 'link' : (g ? 'drag' : ''));
      if (m === mode) return;
      mode = m;
      c.classList.toggle('view', m === 'view');
      c.classList.toggle('link', m === 'link');
      c.classList.toggle('drag', m === 'drag');
      if (v || g) {
        var ar = ((v || g).closest('[lang]') || root).getAttribute('lang') === 'ar';
        lab.textContent = v ? (ar ? 'عرض' : 'View') : (ar ? 'اسحب' : 'Drag');
        lab.setAttribute('lang', ar ? 'ar' : 'en');
      }
    }
    d.addEventListener('mousemove', function (e) {
      x = e.clientX;
      y = e.clientY;
      if (!c.classList.contains('on')) { cx = x; cy = y; c.classList.add('on'); }
      set(e.target);
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });
    c._reset = function () { mode = ''; c.classList.remove('view', 'link', 'drag'); };
    d.addEventListener('mouseout', function (e) { if (!e.relatedTarget) c.classList.remove('on'); });
    d.addEventListener('mousedown', function () { c.classList.add('down'); });
    d.addEventListener('mouseup', function () { c.classList.remove('down'); });
  }

  function swap(fn) {
    if (still || !d.startViewTransition) { fn(); return; }
    try { d.startViewTransition(fn); } catch (e) { fn(); }
  }

  var prog = null;
  d.addEventListener('click', function (e) {
    if (still || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest ? e.target.closest('a[href]') : null, u;
    if (!a || a.target || a.hasAttribute('download')) return;
    try { u = new URL(a.href, location.href); } catch (x) { return; }
    if (!/^https?:$/.test(u.protocol) || u.origin !== location.origin || u.pathname === location.pathname) return;
    if (!prog) { prog = d.createElement('div'); prog.className = 'prog'; prog.setAttribute('aria-hidden', 'true'); d.body.appendChild(prog); }
    prog.classList.remove('go');
    void prog.offsetWidth;
    prog.classList.add('go');
  });
  window.addEventListener('pageshow', function () { if (prog) prog.classList.remove('go'); });

  var LKEY = 'vx-lsw';
  function blocks() {
    var list = [], m = d.querySelector('main');
    if (!m) return list;
    var prev = m.previousElementSibling;
    if (prev && prev.tagName === 'SECTION') list.push(prev);
    [].push.apply(list, [].slice.call(m.children));
    var f = d.querySelector('.ftr');
    if (f) list.push(f);
    return list;
  }
  function savePos(href) {
    var bl = blocks(), i = 0;
    for (var k = 0; k < bl.length; k++) { if (bl[k].getBoundingClientRect().bottom > 90) { i = k; break; } }
    var r = bl[i] ? bl[i].getBoundingClientRect() : null;
    var p = r && r.height ? Math.min(1, Math.max(0, (90 - r.top) / r.height)) : 0;
    try { sessionStorage.setItem(LKEY, JSON.stringify({ to: href, i: i, p: p, y: window.scrollY || 0, t: Date.now() })); } catch (e) { }
  }
  function sameTarget(to) {
    var u, norm = function (p) { return p.replace(/index\.html$/, ''); };
    try { u = new URL(to, location.href); } catch (e) { return false; }
    if (norm(u.pathname) !== norm(location.pathname)) return false;
    return u.hash.length > 1 ? decodeURIComponent(u.hash) === decodeURIComponent(location.hash) : true;
  }
  function restorePos() {
    var v = null;
    try { v = JSON.parse(sessionStorage.getItem(LKEY) || 'null'); } catch (e) { }
    if (!v || Date.now() - v.t > 20000 || !sameTarget(v.to)) return;
    try { sessionStorage.removeItem(LKEY); } catch (e) { }
    if (v.y < 40) return;
    var el = blocks()[v.i];
    if (!el) return;
    function go() { var r = el.getBoundingClientRect(); window.scrollTo({ top: Math.max(0, (window.scrollY || 0) + r.top + r.height * v.p - 90), behavior: 'instant' }); }
    go();
    requestAnimationFrame(go);
    setTimeout(go, 300);
    setTimeout(go, 900);
  }
  d.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[data-lsw]') : null;
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    savePos(a.href);
    var sw = a.closest('.lsw');
    if (!sw || still) return;
    e.preventDefault();
    sw.classList.add('go');
    setTimeout(function () { location.href = a.href; }, 280);
  });
  window.addEventListener('pageshow', function () { d.querySelectorAll('.lsw.go').forEach(function (x) { x.classList.remove('go'); }); });

  function setupMf(el) {
    if (el._ready) return;
    el._ready = true;
    if (still) return;
    var box = el.closest('.mf'), words = [].slice.call(el.querySelectorAll('.mf-w')), n = words.length, last = -1;
    box.classList.add('lit');
    function update() {
      if (!el.isConnected) return;
      var r = el.getBoundingClientRect(), vh = window.innerHeight;
      var p = Math.min(1, Math.max(0, (vh * 0.86 - r.top) / (r.height + vh * 0.36))), k = Math.round(p * n);
      if (k === last) return;
      last = k;
      for (var i = 0; i < n; i++) words[i].classList.toggle('on', i < k);
    }
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  function setupMq(sec) {
    if (sec._ready) return;
    sec._ready = true;
    if (still) return;
    var rows = [].slice.call(sec.querySelectorAll('.mq-r'));
    function update() {
      if (!sec.isConnected) return;
      var r = sec.getBoundingClientRect(), vh = window.innerHeight;
      if (r.bottom < -200 || r.top > vh + 200) return;
      var p = (vh - r.top) / (vh + r.height);
      rows.forEach(function (row) {
        var inn = row.firstElementChild, w = inn.scrollWidth / 3, dir = +row.getAttribute('data-d') || 1;
        inn.style.transform = 'translate3d(' + (-w + (p - 0.5) * window.innerWidth * 0.6 * dir).toFixed(1) + 'px,0,0)';
      });
    }
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  function setupFx(sec) {
    if (sec._ready) return;
    sec._ready = true;
    sec.addEventListener('click', function (e) {
      var b = e.target.closest('.fx-tg');
      if (!b) return;
      var it = b.closest('.fx-i'), open = !it.classList.contains('open');
      it.classList.toggle('open', open);
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    var f = sec.querySelector('.fx-f'), list = sec.querySelector('.fx-l');
    if (!f || !list || still || !fine.matches) return;
    var pics = [].slice.call(f.querySelectorAll('.pic')), x = 0, y = 0, cx = 0, cy = 0, raf = 0, on = false, cur = null;
    function loop() {
      cx += (x - cx) * 0.14;
      cy += (y - cy) * 0.14;
      f.style.transform = 'translate3d(' + cx.toFixed(1) + 'px,' + cy.toFixed(1) + 'px,0) rotate(' + Math.max(-6, Math.min(6, (x - cx) * 0.03)).toFixed(2) + 'deg)';
      if (on || Math.abs(x - cx) > 0.4 || Math.abs(y - cy) > 0.4) raf = requestAnimationFrame(loop); else raf = 0;
    }
    list.addEventListener('mousemove', function (e) {
      var r = sec.getBoundingClientRect();
      x = e.clientX - r.left + 24;
      y = e.clientY - r.top - f.offsetHeight - 28;
      if (x + f.offsetWidth > r.width - 8) x = e.clientX - r.left - f.offsetWidth - 24;
      if (!on) { cx = x; cy = y; }
      var it = e.target.closest('.fx-i');
      if (it && it !== cur) {
        cur = it;
        var i = it.getAttribute('data-i');
        pics.forEach(function (p) { p.classList.toggle('on', p.getAttribute('data-i') === i); });
      }
      on = true;
      f.classList.add('on');
      if (!raf) raf = requestAnimationFrame(loop);
    });
    list.addEventListener('mouseleave', function () { on = false; cur = null; f.classList.remove('on'); });
  }

  function setupClips(wrap) {
    if (wrap._clips) return;
    wrap._clips = true;
    if (still) return;
    wrap.querySelectorAll('.pf-bg[data-clip]').forEach(function (bg) {
      var src = bg.getAttribute(wideFine.matches ? 'data-clip' : 'data-clip-m');
      if (src && window.VX_A) src = window.VX_A[src] || '';
      if (!src || !('IntersectionObserver' in window)) return;
      var v = d.createElement('video'), loaded = false;
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      v.setAttribute('playsinline', '');
      v.setAttribute('muted', '');
      v.setAttribute('aria-hidden', 'true');
      v.setAttribute('disablepictureinpicture', '');
      v.preload = 'none';
      v.tabIndex = -1;
      bg.appendChild(v);
      v.addEventListener('playing', function () { bg.classList.add('vid'); });
      var cut = (bg.getAttribute('data-cut') || '').split(' ').map(parseFloat);
      if (cut.length === 2 && cut[0] > 0 && cut[1] > cut[0]) {
        v.addEventListener('timeupdate', function () { bg.classList.toggle('p2', v.currentTime >= cut[0] && v.currentTime < cut[1]); });
      }
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) {
            if (!loaded) { v.src = src; loaded = true; }
            var q = v.play();
            if (q && q.catch) q.catch(function () { });
          } else if (loaded) v.pause();
        });
      }, { rootMargin: '200px 0px' }).observe(bg);
    });
  }

  function setupPfilm(fig) {
    if (fig._pf) return;
    fig._pf = true;
    var v = fig.querySelector('video');
    if (!v || still || !('IntersectionObserver' in window)) return;
    var small = window.matchMedia && window.matchMedia('(max-width:900px)').matches && v.getAttribute('data-pfilm-m');
    var src = v.getAttribute(small ? 'data-pfilm-m' : 'data-pfilm'), loaded = false;
    if (window.VX_A && src) src = window.VX_A[src] || '';
    if (!src) return;
    v.muted = true;
    v.addEventListener('playing', function () { fig.classList.add('on'); });
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) {
          if (!loaded) { v.src = src; loaded = true; }
          var q = v.play();
          if (q && q.catch) q.catch(function () { });
        } else if (loaded) v.pause();
      });
    }, { rootMargin: '240px 0px' }).observe(fig);
  }

  function magnetic(scope) {
    if (still || !fine.matches) return;
    scope.querySelectorAll('.btn, .pf-brand, .hdr .lsw').forEach(function (el) {
      if (el._mag) return;
      el._mag = true;
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1) + 'px,' + ((e.clientY - r.top - r.height / 2) * 0.3).toFixed(1) + 'px)';
      });
      el.addEventListener('mouseleave', function () { el.style.transform = ''; });
    });
  }

  function setupReel(sec) {
    if (sec._ready) return;
    sec._ready = true;
    var cv = sec.querySelector('.rl-cv'), cx = cv && cv.getContext && cv.getContext('2d');
    var caps = [].slice.call(sec.querySelectorAll('.rl-c')), steps = [].slice.call(sec.querySelectorAll('.rl-steps li'));
    var labs = [].slice.call(sec.querySelectorAll('.rl-l')).map(function (el) {
      var t = el.getAttribute('data-t').split(' ').map(Number);
      return { el: el, k: el.getAttribute('data-k'), t0: t[0], t1: t[1], o: -1 };
    });
    var N = +sec.getAttribute('data-n') || 120, base = sec.getAttribute('data-base') || '', anchors = {};
    try { anchors = JSON.parse(sec.getAttribute('data-anchors') || '{}'); } catch (e) { }
    var WIN = [[0, 0.235], [0.285, 0.5], [0.55, 0.81], [0.85, 1.01]];
    if (still || !cx) { sec.classList.add('still'); return; }
    var A = window.VX_A || {}, mode = '', imgs = [], q = [], busy = 0, on = false, cur = -1, tgt = 0, raf = 0, capI = -2, stepI = -2, W = 0, H = 0, dpr = 1, gen = 0;
    function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
    function pick() { return window.innerWidth / Math.max(1, window.innerHeight) < 0.85 ? 'm' : 'd'; }
    function src(i) {
      var list = A['reel-' + mode];
      if (list) return i % 4 === 0 ? list[i / 4] : null;
      return base ? base + mode + '/' + ('00' + i).slice(-3) + '.webp' : null;
    }
    function load() {
      mode = pick();
      gen++;
      imgs = [];
      q = [];
      busy = 0;
      var seen = {}, stride = mode === 'm' ? 2 : 1, here = Math.round(cl(tgt) * (N - 1) / 16) * 16;
      q.push(Math.min(N - 1, here));
      seen[q[0]] = 1;
      [16, 8, 4, 2, 1].forEach(function (s) {
        if (s < stride) return;
        for (var i = 0; i < N; i += s) if (!seen[i]) { seen[i] = 1; q.push(i); }
      });
      if (!seen[N - 1]) q.push(N - 1);
      pump();
    }
    function pump() {
      var g = gen;
      while (busy < 5 && q.length) {
        var i = q.shift(), s = src(i);
        if (!s) continue;
        busy++;
        (function (i, im) {
          im.decoding = 'async';
          im.onload = function () {
            if (g !== gen) return;
            busy--;
            var done = function () { if (g !== gen) return; imgs[i] = im; kick(); pump(); };
            if (im.decode) im.decode().then(done, done); else done();
          };
          im.onerror = function () { if (g === gen) { busy--; pump(); } };
          im.src = s;
        })(i, new Image());
      }
    }
    function size() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
      if (w && h && (w !== cv.width || h !== cv.height)) { cv.width = w; cv.height = h; }
      W = cv.width;
      H = cv.height;
    }
    function near(f) {
      var lo = -1, hi = -1, i;
      for (i = Math.floor(f); i >= 0; i--) if (imgs[i]) { lo = i; break; }
      for (i = Math.ceil(f); i < N; i++) if (imgs[i]) { hi = i; break; }
      if (lo < 0) lo = hi;
      if (hi < 0) hi = lo;
      return [lo, hi];
    }
    function paint(f) {
      var n = near(f);
      if (n[0] < 0 || !W || !H) return null;
      var a = imgs[n[0]], b = imgs[n[1]], iw = a.naturalWidth, ih = a.naturalHeight, s = Math.max(W / iw, H / ih);
      var dw = iw * s, dh = ih * s, dx = (W - dw) / 2, dy = (H - dh) / 2;
      cx.globalAlpha = 1;
      cx.drawImage(a, dx, dy, dw, dh);
      if (n[1] !== n[0]) {
        var t = (f - n[0]) / (n[1] - n[0]);
        if (t > 0.02) { cx.globalAlpha = t; cx.drawImage(b, dx, dy, dw, dh); cx.globalAlpha = 1; }
      }
      if (!sec.classList.contains('ready')) sec.classList.add('ready');
      return [dx / dpr, dy / dpr, dw / dpr, dh / dpr];
    }
    function anchor(k, f) {
      var d = anchors[mode] && anchors[mode][k];
      if (!d) return null;
      var i = Math.floor(f) - d[0], a = d[1][i], b = d[1][i + 1];
      if (!a || !b) return a || b || null;
      var t = f - Math.floor(f);
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    }
    function place(p, f, box) {
      var sw = cv.clientWidth, sh = cv.clientHeight, sr = cv.getBoundingClientRect(), cap = capI >= 0 ? caps[capI].getBoundingClientRect() : null;
      labs.forEach(function (L) {
        var o = cl((p - L.t0) / 0.025) * cl((L.t1 - p) / 0.025), at = o > 0 ? anchor(L.k, f) : null;
        if (!at) o = 0;
        else {
          var x = box[0] + at[0] * box[2], y = box[1] + at[1] * box[3];
          if (!L.w) { L.w = L.el.offsetWidth; L.h = L.el.offsetHeight; }
          if (x - L.w / 2 < 12 || x + L.w / 2 > sw - 12 || y - L.h < 90 || y > sh - 40) o = 0;
          if (cap && o > 0) {
            var top = cap.top - sr.top, l = cap.left - sr.left - 16, r = cap.right - sr.left + 16;
            if (y > top - 12 && x + L.w / 2 > l && x - L.w / 2 < r) o = 0;
          }
          L.el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) translate(-50%,-100%)';
        }
        if (Math.abs(o - L.o) > 0.01 || (o === 0 && L.o !== 0)) { L.o = o; L.el.style.opacity = o.toFixed(3); }
      });
    }
    function caption(p) {
      var i = -1, s = 0, k;
      for (k = 0; k < WIN.length; k++) {
        if (p >= WIN[k][0] && p < WIN[k][1]) i = k;
        if (p >= WIN[k][0] - 0.02) s = k;
      }
      if (i !== capI) { capI = i; caps.forEach(function (c, n) { c.classList.toggle('on', n === i); }); }
      if (s !== stepI) { stepI = s; steps.forEach(function (c, n) { c.classList.toggle('on', n === s); }); }
    }
    function frame() {
      raf = 0;
      if (!sec.isConnected) return;
      var r = sec.getBoundingClientRect(), vh = window.innerHeight;
      tgt = cl(-r.top / Math.max(1, sec.offsetHeight - vh));
      if (r.bottom < -vh * 0.5 || r.top > vh * 1.5) return;
      if (!on) { begin(); }
      cur = cur < 0 ? tgt : cur + (tgt - cur) * 0.16;
      if (Math.abs(tgt - cur) < 0.0004) cur = tgt;
      size();
      var f = cur * (N - 1), box = paint(f);
      if (box) place(cur, f, box);
      caption(cur);
      sec.style.setProperty('--rp', cur.toFixed(4));
      if (cur !== tgt) raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf) raf = requestAnimationFrame(frame); }
    function begin() { if (!on) { on = true; load(); } }
    function soon() {
      var hero = d.querySelector('.hero.hv'), n = 0;
      if (!hero || hero.classList.contains('playing') || window.scrollY > 80) { begin(); return; }
      var t = setInterval(function () {
        if (++n > 16 || on || hero.classList.contains('playing') || window.scrollY > 80) { clearInterval(t); begin(); }
      }, 250);
    }
    steps.forEach(function (li, k) {
      var b = li.querySelector('button');
      if (b) b.addEventListener('click', function () {
        var top = sec.getBoundingClientRect().top + window.scrollY + (WIN[k][0] + 0.03) * (sec.offsetHeight - window.innerHeight);
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      });
    });
    if ('IntersectionObserver' in window) {
      var ob = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting && !on) { soon(); ob.disconnect(); } });
      }, { rootMargin: '150% 0px' });
      ob.observe(sec);
    }
    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', function () { if (on && pick() !== mode) load(); kick(); });
    kick();
  }

  function setupOrg(og) {
    if (og._ready) return;
    og._ready = true;
    var svg = og.querySelector('.og-svg'), par = og.querySelector('.og-p'), NS = 'http://www.w3.org/2000/svg';
    var cos = [].slice.call(og.querySelectorAll('.og-c')), secs = [].slice.call(og.querySelectorAll('.og-s')), paths = [], key = '';
    function pt(el, top, r) {
      var b = el.getBoundingClientRect();
      return [b.left - r.left + b.width / 2, (top ? b.top : b.bottom) - r.top];
    }
    function curve(a, b) {
      var my = (a[1] + b[1]) / 2;
      return 'M' + a[0].toFixed(1) + ',' + a[1].toFixed(1) + 'C' + a[0].toFixed(1) + ',' + my.toFixed(1) + ' ' + b[0].toFixed(1) + ',' + my.toFixed(1) + ' ' + b[0].toFixed(1) + ',' + b[1].toFixed(1);
    }
    function add(d, cls, co, sc, i) {
      var p = document.createElementNS(NS, 'path');
      p.setAttribute('d', d);
      p.setAttribute('pathLength', '1');
      p.setAttribute('class', 'og-l ' + cls);
      p.setAttribute('data-co', co);
      if (sc) p.setAttribute('data-sec', sc);
      p.style.transitionDelay = (i * 0.05).toFixed(2) + 's';
      svg.appendChild(p);
      paths.push(p);
    }
    function draw() {
      var r = og.getBoundingClientRect();
      while (svg.firstChild) svg.removeChild(svg.firstChild);
      paths = [];
      if (!r.width || window.innerWidth <= 760 || !par) return;
      svg.setAttribute('viewBox', '0 0 ' + r.width.toFixed(1) + ' ' + r.height.toFixed(1));
      var p0 = pt(par, false, r), i = 0;
      cos.forEach(function (c) { add(curve(p0, pt(c, true, r)), 'trunk', c.getAttribute('data-co'), '', i++); });
      secs.forEach(function (s) {
        var b = pt(s, true, r);
        s.getAttribute('data-cos').split(' ').forEach(function (k) {
          var c = og.querySelector('.og-c[data-co="' + k + '"]');
          if (c) add(curve(pt(c, false, r), b), 'link', k, s.getAttribute('data-sec'), i++);
        });
      });
      light(key);
    }
    function light(k) {
      key = k;
      var co = k.indexOf('co:') === 0 ? k.slice(3) : '', sc = k.indexOf('sec:') === 0 ? k.slice(4) : '', cset = {}, sset = {};
      if (co) {
        cset[co] = 1;
        secs.forEach(function (s) { if ((' ' + s.getAttribute('data-cos') + ' ').indexOf(' ' + co + ' ') >= 0) sset[s.getAttribute('data-sec')] = 1; });
      }
      if (sc) {
        sset[sc] = 1;
        var s0 = og.querySelector('.og-s[data-sec="' + sc + '"]');
        if (s0) s0.getAttribute('data-cos').split(' ').forEach(function (c) { cset[c] = 1; });
      }
      og.classList.toggle('hl', !!k);
      cos.forEach(function (c) { c.classList.toggle('on', !!cset[c.getAttribute('data-co')]); });
      secs.forEach(function (s) { s.classList.toggle('on', !!sset[s.getAttribute('data-sec')]); });
      paths.forEach(function (p) {
        var pc = p.getAttribute('data-co'), ps = p.getAttribute('data-sec');
        var on = p.classList.contains('trunk') ? !!cset[pc] : (co ? pc === co : sc ? ps === sc : false);
        p.classList.toggle('on', on);
      });
    }
    cos.forEach(function (c) {
      var k = 'co:' + c.getAttribute('data-co');
      c.addEventListener('mouseenter', function () { light(k); });
      c.addEventListener('focus', function () { light(k); });
    });
    secs.forEach(function (s) {
      var k = 'sec:' + s.getAttribute('data-sec');
      s.addEventListener('mouseenter', function () { light(k); });
      s.addEventListener('focus', function () { light(k); });
    });
    og.addEventListener('mouseleave', function () { light(''); });
    og.addEventListener('focusout', function (e) { if (!og.contains(e.relatedTarget)) light(''); });
    draw();
    if (still) og.classList.add('drawn', 'now');
    else if ('IntersectionObserver' in window) {
      var ob = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { draw(); requestAnimationFrame(function () { og.classList.add('drawn'); }); ob.disconnect(); } });
      }, { threshold: 0.25 });
      ob.observe(og);
    } else og.classList.add('drawn');
    var t;
    window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(function () { if (og.isConnected) { og.classList.add('now'); draw(); } }, 150); });
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { if (og.isConnected) draw(); });
  }

  var LAND_RLE = 'AQWgAQWgAQWgAQWgAQWgAQWgAQWgAQWgAQWgAQWgAQWgAQWgAQWgAQWgAQWgAQWgAQWgAQWgAQWgAQWgAQWgAQWgAQWgAQWgAQWgAQWgAwJVAAQDRwMCPAAmAz4FAZoAGwBvAEcDNQUBkAA3AEgAZQMsBQGFAFMAJACBAyMFAXoAWgAVAJ0DGgUBcABhAA0AsQMRBQFlAGkACwC/AwgFAWgAYgAKAMwDAAUBbQBaAAkAzQMDBQFxAFMABwDPAwYFAXYASgAGANIDCAUBdwBGAAYA0gMLBQF1AEUABgDTAw0HAXMAQwAHANMAhgAEAoYHAXEAQQAJANIAbwAgAoQHAW8AQAAJANQAcAAiAoIHAW0APgALANUAcQAjAoEHAWsAPAAMANgAcQAlAn8HAWkAOwAMANoAcgAnAn0HAWgAOQANANwAcwAoAnsHAWgAOAANANwAdgAmAnsHAWkANgAQANoAeAAhAn4JAWkANQATANcAewAdAVAAAwEtCQFpADMAGADUAH0AGAFNAA4BKAkBaQAyABsA0QCAABMBSgAbASELAWkAMQAeAM8AhQALAL4ADQB9ACcBGg0BYAAEAAYALwAiAMsAjQABALsADgB8ADQBEwsA/gAFAF0AGwBHAMQBRAAPAHsAPQEPCwD+ACoAOAAfAE4AuAE/ABAAegBFAQ0LAP8AKQA4ACwATACtATkAEgB2AFABCgsA/wApADgAMABQAKQBNQASAHQAWQEICwD/ACkAOQAvAFIAogEyABEAcABeAQsLAQAAKAA5AC8AUwCgATEADgBuAGMBDQsBEQAXADkALwBUAJ8BLwANAG0AZAEQCQFhAC8AVgCcAS4ADABvAGIBEwcB5wCbASwADABwAGABFgkA3QAPAPwAmQEqAA0AcQBeARkPAN0ADwBgABIAEAAIAHQAlgEpAAwAcgBdAA8AAgELDwDcABAAUwAmAAgAIwBbAJQBKAAMAGYAaAAFABUBBQ8A2wARAFEAJgAJACgAWACSAScADABgAJIAFgAWANERANsAEQBRACUACgArAFYAkAEnAAwANgAEACYAnAAHACAAzRMA2gARACoADwAYACQACwAvAFUAjQEnAA4AMQAPAAkAAQATAMgAyhMA2QARACUAHgAOACMADAA0AFIAiwEnAA8AMAASAAcABgANAMgAyxUA2QAQACEAJAANACIADwA1AE8AigEnABEALgATAAYACwAEAM0AKwAMAJQTANkADwAcACsACwAhABQANgBMAIkBJgATACwAFAAGANwAKgAYAIkVANoADQAXADIACQAZAAQAAQAcADUASgCHASYAFAArABUABQDcACsAHACFFQDaAAwAEwA5AAYACQAWAAEAHwA1AEYAhwElABYAKQAVAAYA3AAqACAAghMA3gAHABEAPQAkAAMAIAA1AEQAhgEnABQAKQAVAAYA3wANAD4AfhUAWQAMAJIAPQAjAAQAIwA1AEEAhQC9AAcAaAAQACcAFgAFAOMABwBFAHoVAFQAGQCKAD4AIwAFACUANAA+AIQAugARAGYADAAnABYABQDmAAIAaQBYEwBQACUAggBAACEABgAnADQAPACDALUAGwBmAAgAJgAVAAYBUwBWEwBMADEAVAACACUAQAAhAAcAKQA0ADkAgQCwACUAkQAUAAYBVQBUFQBJAEcAPwAGAAgAAgAZAEEAIAAIACwAMgA3AH4ArwAoAJMAEwAGAVYAUxcARQBTADUACgAFAAgAFQBBAB8ACgAtADEANgB7AK0AKgCWABIABgFYACQABQAoHQBBAF8AJAAUAAMADgAQAEIAHwAKABcABgATAC8ANQB4AKsAMgB1AAYAGAARAAYBXQAVABAADwAHABEZAD4AaQATADQACwBBAB0ADgAWAA4ADgAuADMAdQCrADgAcgAOAA8AEQAGAYMACQATAAsbADoAdAAHAD4ABwA7AB0AFAAUABAAEAAtADEAcwCqAD4ACQAFAGAAFQAGABQABgGEAAMAHQAGEwA3AMEAEQAnACAAFwATABEAEwArAC8AcQCqAFEAXQAwAAUBqQABFgAAAAQAMgDHACoABAAlABgAEgARABYAKgAtAGsArgBXAEwABAAIADQAAgGqFAAAAAoAKwDMAE8AGgAPABIAGQApACwAYgC0AFwAEwAHAAwAFwAEAfQSAAAADgAqAMoATgAbAA0AEwAdACcAKgBbALkAYgAPAAoACQIPFAAAABEAKwDHACYAGwAMAB0ACQAUACEAJgAoAFYAvQBkAA8ACQAIAhAQAAAAFAArATAABgAVACIAJwAmAFQAvgBmAA4ACgAHAhAQAAAAGAApATAAAgAXACIAKQAkAFEAwABoAA4ACQAFAhIOAAAAHQAmAUcAIQAsACIATwDAAGsADgAJAAECFQ4AAAAhACUBQwAiAC4AIABNAMEATAADAB4ADQIfDgAAACMAJQE/ACQALgAhAEkAwgBPAAcAGQANAh8UAAAAJgAkAS0ABQAJACYALQAjAEYANQABABMACQBwAFMADAAPABACHxgAAAACAAIAJQANAA0ABAEvADQALAAlAEQANQAKAAIAFgBsAFUAEgABAA0ABQAFAh8QAAUAIgAMAUIABQABAC8AKgAoAEAANQAmAGoAVgAgAikTAAYAHwALAUUABAAQACEAKAArAD0ANQApAGkAKQALACMAHgInAAMVAAcAHAAPAUIABAATABwAKQAuADoAQAAhAGcAKAANACQAEwAEAAUCJgAFFQAKABgAEgE/AAQAFAAZACsALwA4AD4AJQBlACgAEAAjAAwACwAEAiYABhUADAAVABYBOwAEABYAFQAuADAANQA8ACkAZAAoAA8AJgALAAwAAgIlAAgTAA8AEAAaATgABAAYABAAMgAxADMAQQAjAGQAKwALACoACwIwAAoRAEsBJQAEABoADAA1ADIAMABGAB4AZAAtAAoALQAKAjAACREATAEjAAYAGQALADYAMgAuAEgAGgBmAC0ACgAxAAkCMAAIDwBMASIABwAaAA4AMwAyACwASAAXAGgALQAKAmwACA8ATQEdAAwAAwAoAC8AMwAqAE8ADABrAC0ACgJvAAcLAEYBIAA+ACwANAAoAMUALAALAnIABgsAQgEhAEUAKAA1ACYAwwAtAAwCdAAFCwA/ASEATAAkADYAJADCAC0ADQJ1AAULADwBIwBRAB8AOAAjAL8ALgAOAncABA0AOgEkADoAAgAeABYAOgAhAL4ALgAQAngAAw8AOgEjADsACwAeAAwAPAAfAL0AMAARAjkAAQAwABAPADkBIwA8ABEAIAADAD8AHAC9ADEAEQI2AAMAKwAWDwA4ASMAPQAYAF0AGQC+ADAAEgIfABQAAQADACkAGg0AOQEgAD8AHABcABYAvgAxABECHQAZACgAHA0APAEcAEAAIABaABMAvwAxABECHAAZACYAHxEAPwA0AAIACwAIANAAPwAiAFwADwDAADEAEQIbABkAJQAhEwBCAC4AAwAKAAwAzwBAACEAXwALAMIAMQAQABoAAwH9ABkAJQAiEwBFACkABAAKAA8AzQBBACAAYQAIAMMAMwARAA8ADQH7ABgAJAAkFwBHACYABQAJABQAyQBCAB4AFQACAE4ABADEADUAEAAIABUB+AAXABAABgAPACUVAEcAJQAGAAgAGwDCAEMAHgATAAUAUAABAMUANgAQAAEAGwH2ABUADQBAEwBHACQABgAHACUAugBDAB8AEQAHARUAFAABACAAKAH6ABQADwBAEwBHACMABwADAC4AtQBCACAAEQAIARQANQAXAdsAIQANABQAEABBEQBHACMAOwCyAEIAIQAPAAoBEwATAAIAHgAVAdwARAARAEETAEgACQAIABAAPgCwAEEAIgAOAAsBEwARAAYAGQAYAdoARQARAEIRAFwADABCALEAPQAlAAYAEQETAA0ACQAYABkB1wBHABIAQhEAWwANAEQAsAA8AD0A5wAHACYACQAMABYAHgHRAEcAEwBDEQBaAAwASACuAD0APQDlAAcAKAAGAA8AFAAfAdAARgAVAEMPAFkACwBLAK4APAA9AOUABgA+ABMAIAHOAEQAGQBDFQBYAAkATwCuADwAPQDjAAYAAgAGADAAAgAGABIAFwACAAYBzgBDABoARBMAVwAIAFIArQA9ADwA4wAOAC4ABAAGABIAFAAFAAYBzQBDABsARBMAVgAHAFUArQA9ADwA4QAPACwABgAHABEAEwAHAAUBywBEABsARREAVQAGAFcArwA8ADsA4QAOACsACAAHABEAEwHWAEQAHABFEQBTAAYAWgCzADgAOwDgAA0AKwAJAAgADwATAdUARgAcAEURAFEABgBdALcAMgA9AOAADAArAAgACQAOABQB1ABHABsARhEATgAHAGAAugAtAEAA3QAMACwACAAKAAsAFgHSAEkAGwBGEwBMAAYAZAC9ACgAQgDcAA0AKwAHAAYABAABAAkAGAHRAEoAGgBHEwBJAAYAaAC/ACQARADbABAAKAAGAAUABgACAAUAGwHPAEwAGgBHFQBHAAYAawDCAB8ARwDSAAEABgABAAMADAApAAQABwAFACEBzgBOABkASBMARQADAHAAzwAQAEwAzAAJAAQADgAoAAUABwADACABzwBPABgASQ8AuQDOAA0AUQDJAAsACQAJACcABQApAc4AUgAVAEsPAMMAxAAKAFUAyAALAAkACwAlAAYAJQHRAFEAEQBQEQDGAMEACwBWAMYADAAIAAwAJAAHAAsAAwARAdgATwARAFARAMcAwAAMAFYAwQAOAAsADAAjAAkABAAJAAUB5gBMABEAUA8AyAC/AA0AVwC9AA8ADQAMACICAwAVAAEANAARAFAPAMkAvgANAFgAuwAQAA0ADAAiAgQAEwACADQAEQBQDwDKALwADgBZALsAEAAKAA8AGQISAA0AAwAzABEAUA8AygC8AA8AWQC9AAwABgAUABMCHgAHAAQAMgAPAFIPAMsAvAAOAFoAuwANAAYAGAAOAiAABQAFADEADQBVDwDNALsADQBbALkADgAHABkACwIiAAQABQAyAAsAVg8AzgC7AA0AWwC3AA8ACAAYAAoCJAADAAYAMQALAFYPAM8AuwAMAFsAtgAOAAgAGQAKAiUAAwAGADIACQBXDwDQALsACgBaALgACQALABoACwIkAAQABwAyAAcAWA8A0AC8AAkAWAC7AAQAFAAUAAsCJQAEAAcAMgAGAFkPANEAvAADAFsABAADANIAEgAIAiUABQAHADMABABaDQDQARkABQADAM8AFgAEAikABQAIADIAAgBcCwDPARcABgAFAMwAFAAGAiwABQAIAJALAM8BFQAHAAUAzAANAA4CKwAGAAgAkAsA0QEQAAkABQDMAAcAFAIsAAYACQCPCwDSAPQAIwAFAMsAAQAbAi0ABgAJAI8JANQA8QAjAAoA4QIvAAYACQCPCQDVAO8AIwAOANwCMQAGAAoAjgsA1wDsACMAEwDQAAIAAgI0AAcACgCODQDYAOcACAAEABoAFQDPAjgABwAFAAEABACODQDbAJMAAwBMAAUADAAWABcAzQI5AAcABACUDQDdAJAACgBFAAQADwAUABkAxAJAAAgABACUDQDdAI4ADgBCAAIAEAAVABoAwQJCAAkABACUDQDdAI0AEQA+AAMADAAbABkAwQJCAAkABACUDQDeAIoAFABLAAYAAQAVABoAwgI/AAoABACUDQDeAIgAFwBMAAEAAwAWABoAxgI6AAsAAwCVCwDfAIUAGQBQACMADQDJAjcACwADAJUPAN8AgwALAAMADgBOACQADADMAKEAAwGQAAwABACUEwDgAIAABQAFAAEABAAPAE4ALAAEAM0AnAAEADMACAFXAA0ABACUEwDgAIQAAQAMAAcABQABAE8ADwADAOsAmAAGADAACwFXAA4ABQCTDwDgAO4ADgADAOwAfwAIAAwACgAtAA0BVwAPAAUAkxEA4AChAAUASgALAAUA6wB/AAsACAAKACsADwFXABAAAwCVDwDgAJcAFQBHAAgABQDrAH4ADQAGAAoAKgAQAVcAqRMA4ACTAAIAAQAGAAIAEAA+AAEAEQDtAH0ADAAIAAkAKgAQAVcAqhUA4ACTAAkABgAOADkAAwARAO4ANwAFAEAACwAQAAEAKwAQAVYAEwACAJcXAOAAkgAHAAkADgA3AAQADgDyADcABQACAAIAOwANAAwABAArAA8BVgATAAYAlBcA4ACRAAcACwAHAAEABQA0AAYADAD1ADcACgA5AA8ACAAKACcADwFWABQACQCRFwDgAJAABwAMAAcAAgAEADMABgAJAPkANwAKADgAEgAEAA4AJQAPAVUAFgALAI4VAN8AkwAFAAwABwA2AAgACAD7ACgAAQANAAsANwAnACMADwFTABgADQCMFwDfAJIABQAMAAcAFAACAB0ADAAGAPwAKAAFAAsACwA2ACkAIgAPAVEAGQAOAIsZAN8AkgAFAAoAAwACAAQADAAKABoADwAEAP4AJgAIAAwACwA0ACoAIQAPAU8AGwAPAIoXAN8AkgAFABAAAwAJAAwAGQARAAMA/wAjAAwADQALADIALAAfAA8BTgAcAA8AihkA3wCSAAUAEAADAAgACwAaAPgAFwAEABYABQAHAA4ADgALADAALwAdABABTAAdAA8AihUA3gCTAAYADwABAC4A9wAyAAkAAQASAA0ADQArADQAGwASAUgAGQAUAIsVAN4AkwAGABwAAQAhAPYAMgAYAAEABAAOAA4AKQA2ABkAEwE9ACMAEgCNGQDeAJMABgAOAAEABQADAAIAAwAjAPUAMQAYAAIABQANABAAJgA4ABkAEwE7ACMAEgCOFwDeAJMABgANAAIAAwAJACIA+AAxABUABAAHAA0AEAAkADgAGgASATkAJQAQAJAXAN8AkgAFABIACAAlAPcAMQAWAAMACQAMABEAIwA3ABsAEQE4ACUABAAGAAUAkhcA3wCTAAMADgAKACsA9QAvABcAAwAKABEADAAjABQACgAYABwAEQE1ACgAAwCdFQDfAKQABwAuAPUALgAYAAIADQAOAA0AJQAPAA4AFwAdABABNAAqAAEAng8A3wDTAPsALAArAA0ADAAmAAoAFAATACAADwE0AMkTAN8A0gD8ACoAHQACABEADAALACYAAQAgAAsAJQAPATMAKwAEAJoVAN8AzwD/ACgAHAAFABIADgAIABQAAQALAAgAUAAOARAAAQAiACoABgCZFQDfAMwBAgAmAB4ABgAUAA0ABgATAAcABAAKAFEADQEOAAcAHAAsAAYAmRcA3gDKAQUAJQAfAAYAFQAIAAIAAwAFAA0AAQAEAAkAXwAMAQ0ABwAbAC0ABwCZFwDfAMkBBAAlACEABQAXAAUABQACAAQADQACAAIACgBeAA0BDAAHABoALwAHAJkXAOAAxwEFACQAIgAFABgAAwAHAAEABgALAA4AXgANAQoACAALAAEADQAxAAgAmBUA4ADHAQQAJAAjAAUAGAAEAA4ACgAOAF0ADwEHAAkABwAIAAoAMgAIAJgVAOEAxQEFACQAIwAFABkABAAOAAoADgBcAA8BBQALAAUACwAJADEACACZFQDhAMQBBgAlACIABAAaAAQADgAKAA8AWgARAQIADgACAA0ACQAxAAgAmREA4QDDAQYAJgBAAAQAEQAHAA8AWgASAQAAHgALAC4ACACaEQDiAMIBBwAlAD8ABAATAAgADgBYABMBAAAeAAwALQAHAJsRAOMAwQEJACIAQAADABUACAAMAFkAFAEAAB0ADQArAAcAnBEA5AC/AQoAIQA3AAwAFAALAAoAWgAUAQIAGwAOACoABwCcEwDlAL0BCgAiADQADAAXAAcAAwABAAwAWQATAQMAGgAOACkACACcEwDmALwBCgAhADUADAAXAAcAEQBZABIBBAAFAAUAEwALACMADQCcEwDnALoBCwAfADoACAAZAAcAEABaABEBBAADAAsAEAALACAADwCcFQDoALgBDAAGAAEAFgArAAcADQAFABkABwARAFsADwESABAADAAeABAAnBMA6AC4ARQAFAAlAA8ADwACABoABgATAFsADAETABAADAAdABEAnBMA6AC4ARYACAAaACMALgADABYACAAEAAsABQFYABQADAAdABEAnBEA6QC4ARcABAAYACcASAAHAAcABwAJAVIAFwAMABwAEgCcDQDqALcBMQApAFcAAwALAVIAGAAMABsAEwCcDQDqALgBGAABABQAKwBmAVEAGQAMABoAFACcDwDrALcBFgAHAA4ALgBeAAEABgFQABoACwAYABYAnREA7AC2ARYACwAIADEAMgAFACEABQAHAU8AGwALAA4AHwCeDwDtALQBFgBFADQACQAZAAYABwFPABwACgAOAB4AoA0A7QCzARcARQBWAAUACAFOAB0ABgAQAB4Aog0A7gCwARgARQBkAU4AHQADABIADAACAA4ApQsA8gCqARoARABlAVAALgAHAAkACACrDQD1AKUBGwBEAGUBUwArAAIACgACAAQABQCtDQD3AKEBHABFAGUBVAApAAEABgAJAAMAAwCvDQD4AJ4BHABIAGMBVQAnAAQABAAJAAUAAQCwCwD5AJsBHABLAGIBVgAlAAcAAQAJALcLAPoAmAEdAE4AYAFWACQACAACAAcAuA8A+wCWARwAUwAEAAEAIQABADUBVwAkAAgABAADALoLAPsAlQEcAF0AGwAHADEBWAAkAAcAwQsA/ACSAR0AYQAWAAoAMAFZACMABwDBCwD9AJABHQBjABQADgAsAVsAIwAGAMELAP4AjgEeAGQAEgASACkBXAAiAAUAwg0A/gAHAAIAhQEdAGUAEgAUACYBXgAiAAMAww8A/gAHAAQAggEeAGcAEAAdAA0ABgAJAV4AIwACAMQPAP8ABgAGAH8BHwBqAA0AIAAHAAoAAQAEAAEBYADpCwD/AAYABgB/AR8AbAALACMAAgFyAOkJAQAABgAGAH4BHwBvAAYBlwDrCwEAAAYABwBoAAEAFAEgAHEAAQGYAOwLAQEABgAHAF0ADgASAR4A6gADAR8A6w0BAgAGAAYAXQAPAAMABAAKAR0A6AAJAR4A6Q8BAwAFAAcASQAGAA0AFwAJAR0AqgABAD0ACgEeAOgNAQQABQAGAEcADAAJABgACQEbAOkACgEdAOkRAQQABgAGAEQAFgABABkACAEaAK0AAQAHAAEANAALARwA6Q0BBQAFAAYAQwAyAAgBGACuAAIAPAAKARsA6g0BBgAFAAYAPwA1AAgBFwCwAAIAOwALARkA6w8BBwAFAAYAPQA2AAkBFACyAAMAAwABADcACgEZAOsNAQcABQAHADoAOAAJARIAtQADADoACwEXAOwNAQQACQAHADgAOQAJAQ4AuQAHADcACwEVAO0NAQUACQAHADYAOgAKAQwAuwAIADYADQERAO4NAQYACQAHADUAOwAJAQsAvQAIADYADgEPAO4PAQcACAAIADQAOwAJAQoAvgAJADYADgAMAAIA/wDvDwEIAAgACAAzADwACQEJAL8ACAA3AA8ACAAFAP4A7w8BCwAGAAgAMgA8AAkBCADAAAkANwATAAEACAD8APANAQ0ABQAIADEAPQAIAQcAwgAJADcAHAD6APEPAQ8AAwAIADEAPgAHAQYAwwAJADcAGAABAAQA+QDxEQEPAAQACAAwAD4ABgEHAMQACQA2AAMAAQATAAIABAD4APIRAQ8ABQAIAC8APwAFAQYAxQAJADYAAgADABEAAwAFAPYA8xMBDwAFAAkALgBAAAQBBgDGAAkANQACAAMAEAAEAAwAGwABANMA8xMBDwAGAAkALQFKAMcACQA1AAEAAwAOAAYAFgADABAA0QAIAAEA6w8BEAAFAAoAKwFLAMcACQA5AA0ABwAqAM8ACAAEAOkPARAABgAKACoBSgDJAAkAOAAMAAkAKQDNAAoABADpDwERAAYACgApAUkAygAKADcACwAKACoAywALAAQA6Q0BEwAFAAoAJwFJAMwACgBMACkAygALAAUA6Q0BFAAFAAoAJgFIAM0ACwBOACcAyAAMAAQA6g0BFgADAAsAJQFHAM4ADABQACYAxQAMAAUA6g0BFwACAA0AIwFHAM4ADABRACgAwAAOAAUA6g0BGAACAA0AIgFGANAADABRACoAuwAQAAQA6w0BJwAiADoADQD/ANAADABTACsAtgASAAQA6w0BKAAhADgAEQD8ANIADABTACgAtgAUAAMA7BEBKQAgADcABwABAA0A+ADVAAoAUwAmAFUAAwBdABgAAgDsDwEpACAANQAEAAkADAD2ANYACQBTACUAVQAGAFYBCw0BKgAfAEYACgDzANcACQBSACcAUgAJAFIBDg8BKgAgAEgACgDwANgACQBRACgACwABAD8ADwBPARETASsAHwAhAAkAHwALAO4A2AAJAFEAKgAJAAIAOQAUAD8ABgAHARQTASsAIAAdAA0AIAALAOwA2QAJAE8ALAAIAAIAOQAVADwACQAEARYTASsAIAAcAA0AIgAMAOoA2QAKAE0ALwAEAAQAOAAWADsACwACARcRASsAIQAaAA0AJAANAOkA2AAKAEwAOAA4ABcAOQANAAEBFw8BKQAjABoADQAlAA4A6QDWAAsASgA5ADgAGAA3ASYPASoAIwAZAAwAJwANAOkA1gAMAEkAOQA3ABoANQEnEQErACMAGAAMADoAAQDiANYADQBHADoANQAdADMAEQACARURASwAIgAYAAwAOQAOANYA1gANAEcAOgAzACAAMQAQAAQBFREBLQAiABYADQA4ABAA1QDWAA4ARQA7ADEAIwAwAA0ABgEWEQEuACIAFAANADgAEwDTANYADwBDADwAMAAlAC8ADAAHARYRATAAIQARAA8ANwAVANIA1gAQAEIAPAAvACYALwAMAAcBFhEBMgAgAA0AEgA2ABcA0QDXAA8AQAA/AC4AJwAuAAwABgEXFwE0ACEABQAXACYAAQAPABMACQAFAMgA1wAPAD4AQAAtACgALwANAAIAKwAHAOcTATYAOgAoAAYADwAJAA0ABgDHANkADgA7AEIAKwAqADAAOQAHAOcRATgAOAArAAIAEwADAN0A2gANADkARAAqACwALwA5AAcA5w0BOgA1ASAA3AANADUASAAoAC0AMAA4AAcA5w0BPAAzASAA3AAOADIASgAnAC4AMQA3AAcA5w8BPgAxASAA3QAOAC8ATAAlADAACQABACgANgAHAOcPAUAALgEhAN0ADgAtAE4AJAAxAAgAAwAoADUABwDnDwFDACsBIADeAA8AKwBQACEAMgAIAAUAKAAzAAgA5w8BRgAnASEA3wAOACkAUgAgADMABwAGACkAMgAIAOcRAUkACQADABgBIQDfAA4AJwBUAB8ANAAFAAkAKgAwAAgA5xMBSwAFAAkAFAAJAAYBEgDgAA0AJQBXAB0ANwACAAoAKwAvAAgA5w0BWgAmAQ0A4QANACMAWQAbAEUAKwAvAAcA6A0BWwAmAQwA4gAMACEAWwAaAEYALAAuAAcA6A0BXAAnAQkA5AALAB8AXgAZAEYALQAsAAgA6A0BXgAlAQgA5gALABwAYAAZAEcALAAsAAgA6A0BXwAkAQcA6gAIABoAYwAYAEcALAAtAAYA6Q0BYAAjAQgA6gAHABcAZgAYAEcALAAtAAYA6Q0BYgAhAQkA6gAGABUAaQAWAEgALQAtAAUA6Q0BZQAdAQoA6wAFABIAbAAXAEgALAAuAAYA5w0BaAAaAQsA6wAFAA8AbgAXAEgALAAvAAcA5Q8BbAAWAQwA6wAEAAwAcgAWAEgACAADACEANAAEAOMPAXIAEAELAO0AAwAKAHQAFgBJAAYABQAgADcAAwDhDwFyABABCwDuAAMABwB2ABYASQAGAAYAHwA4AAMA4A0BcwAOAQwA7wCAABUASQAGAAcAHgA6AAEA4A0BdAANAQwA8AB/ABQASgAFAAoAHAA8AAIA3Q8BdQAMAC8AAgDeAO0AgAATAEoABQALABsAPAAFANoRAXYACwAtAAUABQABANkA6wCAABMASgAFAAwAGgA9AAQA2hUBdwAKACwABQAFAAMA2ADqAB4AAwBhABIASgAFAA0AGAA0AAEACQAEANoVAXgACQAqAAYABQAGANcA6gAXAAkAYQASAEoABAAOABYANgADAAcABADaFQF5AAgAJAAMAAMACwDVAOoAEQAOAGIAEQBKAAQADwAUADcABAAGAAQA2hUBeQAIACMADQABAA0A1gDqAAwAEgBiABEASgAEAA8AEwA4AAUABQAEANoVAXkACQAhAB0AFgACAL0A6wAHABcAYgAQAEoAAwARABAAOgAFAAUAAwDbEwF5AAoAHwAoAAQACQC/AQgAYgAQAEoAAwAVAAoAPAAFAAYAAgDbDwF5AAsAHgA1AMABBgBkAA4ASwADABcACAA9AAQA4w8BegALAB0ANgDAAQQAZQAOAEsAAwAXAAcAPgAFAOITAXsACwAcADgAvwEDAGUADQACAAEASQADABcABwA/AAQABwABANoVAX8ACAAMAAMACwA7AL0BAgBnAAsAAwACAEgAAwAXAAUAQwACAAUABADZEwGAAAkABQAKAAgAPQC9AQAAaAAJAAQABABGAAcAFAAEAEkABwDYEwGAAAsAAQANAAUAQAC8AQAAaQAGAAYABQBFAAcAEwADAEoACADYEQGBAA8ABAAIAAEAQgC8AP4AawAEAAcABgBEAAcAXgALANcPAYEADgAGAEwAuwD8AG0AAgAIAAcAQwAHAF0ADADXDwGDAAMAAgAHAAcATQC6APsAdwAHAEMACABbAA4A1g0BiQAGAAgATQC6APkAeAAHAEMACABaAA8A1g0BigAGAAcATgC6APcAeQAIAEMACABYABAA1g0BiwADAAoATgC6APYAeQAIAEQABwBXABEA1gsBmQBNALsA9AB6AAgARQAHAFUAEQDXCwGaAE0AuwDzAHsABgBHAAkAWgAJANcNAZoATgC7APEAfAAFAEkACQA7AAMAHAAIANcPAZoATwC7ADkAAgC1AHwABQBKAAkAOQAGABsABwDXDwGaAFAAvAAvAA4AsAB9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', landBits = null, globeData = null, GD = Math.PI / 180;
  var IRAQ = [42.36, 37.11, 42.8, 37.35, 43.5, 37.25, 44.2, 37.3, 44.6, 37.2, 44.8, 37.0, 44.85, 36.75, 45.4, 36.0, 46.3, 35.8, 46.0, 35.2, 45.7, 34.8,
    45.4, 34.3, 45.6, 33.95, 45.9, 33.6, 46.1, 33.1, 46.5, 32.9, 47.2, 32.45, 47.75, 32.2, 47.85, 31.8, 47.7, 31.4, 47.7, 31.0, 48.0, 30.95, 48.03, 30.45,
    48.4, 30.2, 48.55, 29.93, 47.95, 30.03, 47.7, 30.1, 47.35, 30.05, 47.1, 29.95, 46.55, 29.1, 44.72, 29.2, 42.08, 31.1, 40.4, 31.95, 39.2, 32.15,
    39.3, 32.25, 38.8, 33.37, 40.98, 34.42, 41.2, 34.8, 41.25, 35.5, 41.38, 36.0, 41.3, 36.35, 41.8, 36.6];
  var MICH_UP = [-90.42, 46.57, -89.1, 46.12, -88.1, 45.8, -87.8, 45.35, -87.6, 45.08, -87.3, 45.45, -86.3, 45.55, -84.9, 45.82, -83.9, 45.92, -83.4, 46.0,
    -83.6, 46.2, -84.1, 46.55, -84.6, 46.6, -85.0, 46.85, -87.7, 47.6, -88.3, 47.5];
  function landMask() {
    if (landBits) return landBits;
    var W = 1440, H = 720, m = new Uint8Array(W * H), s = '', p = 0, y, k, n, x, v, r, i;
    try { s = atob(LAND_RLE); } catch (e) { }
    for (y = 0; y < H && p < s.length; y++) {
      n = s.charCodeAt(p++); x = 0; v = 0;
      for (k = 0; k < n; k++) {
        r = (s.charCodeAt(p) << 8) | s.charCodeAt(p + 1); p += 2;
        if (v) for (i = y * W + x; i < y * W + x + r; i++) m[i] = 1;
        x += r; v ^= 1;
      }
    }
    return (landBits = m);
  }
  function gvec(lat, lon) { var c = Math.cos(lat * GD); return [c * Math.cos(lon * GD), c * Math.sin(lon * GD), Math.sin(lat * GD)]; }
  function inPoly(x, y, P) {
    var c = false, n = P.length / 2, i, j;
    for (i = 0, j = n - 1; i < n; j = i++) {
      if ((P[2 * i + 1] > y) !== (P[2 * j + 1] > y) && x < (P[2 * j] - P[2 * i]) * (y - P[2 * i + 1]) / (P[2 * j + 1] - P[2 * i + 1]) + P[2 * i]) c = !c;
    }
    return c;
  }
  function inMichigan(lat, lon) {
    if (lat > 41.72 && lat < 45.95 && lon < -82.42 && lon > (lat < 43.7 ? -86.85 : -86.6) && !(lon > -83.12 && lat < 42.32)) return true;
    return lat > 45 && lat < 47.7 && lon > -90.5 && lon < -83.3 && inPoly(lon, lat, MICH_UP);
  }
  function globeBuild() {
    if (globeData) return globeData;
    var m = landMask(), pos = [], flg = [], N = 60000, N2 = 440000, ga = Math.PI * (3 - Math.sqrt(5)), i, z, lat, lon, v, MIv = gvec(42.49, -83.38);
    var PATCH = [[44.6, -85.4, 32], [33.2, 43.9, 26]], pv = PATCH.map(function (c) { return gvec(c[0], c[1]); }), pc = PATCH.map(function (c) { return Math.cos(c[2] * GD); });
    function isLand(lat, lon) {
      var x = Math.floor((lon + 180) * 4), y = Math.floor((90 - lat) * 4);
      x = ((x % 1440) + 1440) % 1440;
      y = y < 0 ? 0 : y > 719 ? 719 : y;
      return m[y * 1440 + x] === 1;
    }
    function put(lat, lon, v, f) {
      if (inMichigan(lat, lon)) f |= 2;
      else if (lat > 29 && lat < 37.4 && lon > 38.7 && lon < 48.6 && inPoly(lon, lat, IRAQ)) f |= 4;
      pos.push(v[0], v[1], v[2]);
      flg.push(f);
    }
    function near(v, k) { return v[0] * pv[k][0] + v[1] * pv[k][1] + v[2] * pv[k][2] > pc[k]; }
    for (i = 0; i < N; i++) {
      z = 1 - (2 * i + 1) / N;
      lat = Math.asin(z) / GD;
      lon = ((i * ga / GD) % 360) - 180;
      if (!isLand(lat, lon)) continue;
      v = gvec(lat, lon);
      put(lat, lon, v, near(v, 0) || near(v, 1) ? 8 : 0);
    }
    PATCH.forEach(function (c, k) {
      var i0 = Math.max(0, Math.floor(((1 - Math.sin(Math.min(90, c[0] + c[2]) * GD)) * N2 - 1) / 2)),
        i1 = Math.min(N2 - 1, Math.ceil(((1 - Math.sin(Math.max(-90, c[0] - c[2]) * GD)) * N2 - 1) / 2));
      for (i = i0; i <= i1; i++) {
        z = 1 - (2 * i + 1) / N2;
        lat = Math.asin(z) / GD;
        lon = ((i * ga / GD) % 360) - 180;
        v = gvec(lat, lon);
        if (near(v, k) && isLand(lat, lon)) put(lat, lon, v, 1);
      }
    });
    var n = flg.length, P = new Float32Array(pos), rev = new Float32Array(n), grat = [], a, b, line;
    for (i = 0; i < n; i++) rev[i] = Math.acos(Math.max(-1, Math.min(1, P[3 * i] * MIv[0] + P[3 * i + 1] * MIv[1] + P[3 * i + 2] * MIv[2]))) / Math.PI;
    for (a = -180; a < 180; a += 15) { line = []; for (b = -84; b <= 84; b += 3) { z = gvec(b, a); line.push(z[0], z[1], z[2]); } grat.push(new Float32Array(line)); }
    for (b = -75; b <= 75; b += 15) { line = []; for (a = -180; a <= 180; a += 3) { z = gvec(b, a); line.push(z[0], z[1], z[2]); } grat.push(new Float32Array(line)); }
    line = [];
    for (i = 0; i <= IRAQ.length / 2; i++) { z = gvec(IRAQ[(2 * i + 1) % IRAQ.length], IRAQ[(2 * i) % IRAQ.length]); line.push(z[0], z[1], z[2]); }
    return (globeData = { n: n, pos: P, flg: new Uint8Array(flg), rev: rev, grat: grat, iraq: new Float32Array(line), fine: Math.sqrt(4 * Math.PI / N2) });
  }
  function qFromM(m) {
    var t = m[0] + m[4] + m[8], s;
    if (t > 0) { s = Math.sqrt(t + 1) * 2; return [s / 4, (m[7] - m[5]) / s, (m[2] - m[6]) / s, (m[3] - m[1]) / s]; }
    if (m[0] > m[4] && m[0] > m[8]) { s = Math.sqrt(1 + m[0] - m[4] - m[8]) * 2; return [(m[7] - m[5]) / s, s / 4, (m[1] + m[3]) / s, (m[2] + m[6]) / s]; }
    if (m[4] > m[8]) { s = Math.sqrt(1 + m[4] - m[0] - m[8]) * 2; return [(m[2] - m[6]) / s, (m[1] + m[3]) / s, s / 4, (m[5] + m[7]) / s]; }
    s = Math.sqrt(1 + m[8] - m[0] - m[4]) * 2;
    return [(m[3] - m[1]) / s, (m[2] + m[6]) / s, (m[5] + m[7]) / s, s / 4];
  }
  function mFromQ(q) {
    var w = q[0], x = q[1], y = q[2], z = q[3];
    return [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x),
      2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)];
  }
  function qMul(a, b) {
    return [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2],
      a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
  }
  function qNorm(q) { var l = Math.sqrt(q[0] * q[0] + q[1] * q[1] + q[2] * q[2] + q[3] * q[3]) || 1; return [q[0] / l, q[1] / l, q[2] / l, q[3] / l]; }
  function qSlerp(a, b, t) {
    var c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], s = 1, th, sa, wa, wb;
    if (c < 0) { c = -c; s = -1; }
    if (c > 0.9995) { wa = 1 - t; wb = t; } else { th = Math.acos(c); sa = Math.sin(th); wa = Math.sin((1 - t) * th) / sa; wb = Math.sin(t * th) / sa; }
    return qNorm([wa * a[0] + s * wb * b[0], wa * a[1] + s * wb * b[1], wa * a[2] + s * wb * b[2], wa * a[3] + s * wb * b[3]]);
  }
  function setupGlobe(root) {
    if (root._gb) return;
    root._gb = true;
    var cv = root.querySelector('.gb-cv'), cx = cv && cv.getContext ? cv.getContext('2d') : null;
    if (!cx) return;
    var isHero = root.classList.contains('hero'), isArc = !isHero && root.getAttribute('data-globe') === 'arch', G = globeBuild(), pos = G.pos, flg = G.flg, rev = G.rev, n = G.n;
    var MI = gvec(42.49, -83.38), BG = gvec(33.31, 44.37), MO = gvec(36.34, 43.13), LU = gvec(46.0, 8.95);
    var W = 0, H = 0, dpr = 1, V = {}, cam = { q: [1, 0, 0, 0], S: 100, cx: 0, cy: 0 }, wts = { arch: isHero || isArc ? 1 : 0, mi: isHero || isArc ? 0 : 1, iq: 0 }, to = isHero || isArc ? 'arch' : 'mi', from = null;
    var raf = 0, onScreen = true, t00 = performance.now(), delay = 0, sunV = [1, 0, 0], sunAt = -1e9, free = false, freeUntil = 0, drag = null, vel = [0, 0], lastT = 0;
    var seq = ['iq', 'arch', 'mi'], cur = -1, segT0 = 0, SEG = 7600, hold = -1, hintOff = false, laidAt = 0;
    var pool = { x: 0, y: 0, rx: 1, ry: 1, top: 0 }, zmin = 0, tilt = [0, 0], tiltTo = [0, 0], zoomed = false, side = false, LB = {};
    var tabs = isHero ? [].slice.call(root.querySelectorAll('.hc-i')) : [], hint = root.querySelector('.gb-hint');
    var PT = { mi: MI, bg: BG, mo: MO, lu: LU }, LV = { mi: { arch: 1, mi: 1, iq: 0 }, bg: { arch: 1, mi: 0, iq: 1 }, mo: { arch: 0, mi: 0, iq: 1 }, lu: { arch: 1, mi: 0, iq: 0 } };
    var labs = [].slice.call(root.querySelectorAll('.gb-l')).map(function (el) { return { el: el, k: el.getAttribute('data-k'), o: -1, w: 0, h: 0 }; });
    var HAS = { mo: false, lu: !isHero };
    labs.forEach(function (L) { HAS[L.k] = true; });
    var NB = 9, CAP = 30000, bx = [], bn = new Int32Array(NB), i;
    for (i = 0; i < NB; i++) bx.push(new Float32Array(2 * CAP));
    if (isHero && !still && d.querySelector('.intro') && !root.classList.contains('no-in')) delay = 2300;
    function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
    function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
    function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
    function unit(a) { var l = Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
    function matCenter(lat, lon) { var Z = gvec(lat, lon), X = unit(cross([0, 0, 1], Z)), Y = cross(Z, X); return [X[0], X[1], X[2], Y[0], Y[1], Y[2], Z[0], Z[1], Z[2]]; }
    function matArch(a, b, th) {
      var m = unit([a[0] + b[0], a[1] + b[1], a[2] + b[2]]), X = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), w = cross(X, m), c = Math.cos(th), s = Math.sin(th);
      return [X[0], X[1], X[2], s * m[0] - c * w[0], s * m[1] - c * w[1], s * m[2] - c * w[2], c * m[0] + s * w[0], c * m[1] + s * w[1], c * m[2] + s * w[2]];
    }
    function layout() {
      W = cv.clientWidth;
      H = cv.clientHeight;
      if (!W || !H) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      labs.forEach(function (L) { L.w = L.el.offsetWidth; L.h = L.el.offsetHeight; });
      if (isHero) {
        var st = root.querySelector('.hs-st'), hc = root.querySelector('.hc'), rr = root.getBoundingClientRect();
        var yText = st ? st.getBoundingClientRect().bottom - rr.top : H * 0.45, yTabs = hc ? hc.getBoundingClientRect().top - rr.top : H * 0.86;
        var hintH = hint && hint.offsetHeight ? hint.offsetHeight + 22 : 0, lh = function (k) { var h = 52; labs.forEach(function (L) { if (L.k === k && L.h) h = L.h; }); return h; };
        var th = 53 * GD, k = 0.713 * Math.sin(th), gap = yTabs - yText, low = yTabs - Math.max(clamp(H * 0.135, 62, 124), Math.max(lh('mi'), lh('bg')) + 23 + hintH);
        var S = Math.min(0.74 * H, 0.6 * W, Math.max(150, (low - yText - 8) / (1 - k))), yc = Math.min(low, yText + clamp(gap * 0.06, 8, 60) + (1 - k) * S);
        V.arch = { q: qFromM(matArch(MI, BG, th)), S: S, cx: W / 2, cy: yc + k * S };
        var top = yText + 14, A = yTabs - 10 - top, s1, s2, u1, u2;
        s1 = clamp((A - 13 - lh('mi')) / 5.01, 7, 36);
        u1 = 5.01 * s1 + 13 + lh('mi');
        V.mi = { q: qFromM(matCenter(44.75, -85.6)), S: s1 * 57.2958, cx: W / 2, cy: top + Math.max(0, (A - u1) / 2) + 2.75 * s1 };
        s2 = clamp(Math.min((A - 12) / 8.25, (A - 16 - lh('mo') / 2) / 7.24), 6, 36);
        var wl = function (k) { var w = 0; labs.forEach(function (L) { if (L.k === k) w = L.w; }); return w; };
        var lo = 8 + wl('mo') + 14 + 0.62 * s2, hi = W - 8 - wl('bg') - 14 - 0.39 * s2;
        side = lo <= hi;
        u2 = Math.max(4 * s2, 2.99 * s2 + lh('mo') / 2 + 4);
        if (side) V.iq = { q: qFromM(matCenter(33.35, 43.9)), S: s2 * 57.2958, cx: clamp(W / 2, lo, hi), cy: top + Math.max(0, (A - u2 - 4.25 * s2) / 2) + u2 };
        else {
          s2 = clamp(Math.min((A - 26 - lh('mo') - lh('bg')) / 3.03, (A - 13 - lh('mo')) / 7.24), 6, 36);
          u2 = 2.99 * s2 + 13 + lh('mo') + Math.max(0.04 * s2 + 13 + lh('bg'), 4.25 * s2);
          V.iq = { q: qFromM(matCenter(33.35, 43.9)), S: s2 * 57.2958, cx: W / 2, cy: top + Math.max(0, (A - u2) / 2) + 2.99 * s2 + 13 + lh('mo') };
        }
        if (A < 120 || Math.min(s1, s2) * 57.2958 < 1.45 * S) V.mi = V.iq = V.arch;
        zmin = Math.min(V.mi.S, V.iq.S);
        pool = { x: W / 2, y: 0, rx: Math.max(190, Math.min(0.58 * W, 23 * zmin / 57.2958)), ry: Math.max(110, gap * 0.62), top: yText };
      } else if (isArc) {
        var wideA = W > 760, rtl = getComputedStyle(root).direction === 'rtl', thA = 53 * GD, kA = 0.713 * Math.sin(thA);
        var SA = wideA ? clamp(0.265 * W, 190, 0.86 * H) : clamp(0.6 * W, 150, 0.62 * H), ycA = H * (wideA ? 0.6 : 0.8), fxA = wideA ? 0.765 : 0.6;
        V.arch = { q: qFromM(matArch(MI, BG, thA)), S: SA, cx: W * (rtl ? 1 - fxA : fxA), cy: ycA + kA * SA };
        V.mi = V.iq = V.arch;
        zmin = SA;
      } else {
        var wide = W > 980, pane = wide && root.parentNode ? root.parentNode.querySelector('.pf-r') : null, cr = cv.getBoundingClientRect(), pr = pane ? pane.getBoundingClientRect() : null;
        var zx = pr && pr.width ? pr.left + pr.width / 2 - cr.left : W * 0.7, zt = 96, zh = pr && pr.width ? pr.top - cr.top - 18 - zt : 0, sc;
        if (wide && zh >= 120) { sc = clamp(zh / 6.5, 15, 32); V.mi = { q: qFromM(matCenter(44.6, -85.6)), S: sc * 57.2958, cx: zx, cy: zt + zh / 2 }; }
        else if (wide) { sc = clamp(H / 24, 20, 34); V.mi = { q: qFromM(matCenter(44.75, -85.6)), S: sc * 57.2958, cx: zx, cy: H * 0.3 }; }
        else { sc = clamp(H / 11.5, 13, 30); V.mi = { q: qFromM(matCenter(44.75, -85.6)), S: sc * 57.2958, cx: W / 2, cy: H / 2 }; }
        V.arch = V.iq = V.mi;
        zmin = V.mi.S;
        pool = wide ? { x: V.mi.cx, y: V.mi.cy, rx: Math.min(0.5 * W, 23 * sc), ry: Math.max(zh >= 120 ? zh * 0.95 : 0, 11 * sc), top: 0 }
          : { x: W / 2, y: H / 2, rx: Math.max(0.7 * W, 200), ry: Math.max(0.62 * H, 90), top: 0 };
      }
      if (!from && !free) { cam.q = V[to].q.slice(); cam.S = V[to].S; cam.cx = V[to].cx; cam.cy = V[to].cy; }
      laidAt = performance.now();
    }
    function go(name, ms) {
      if (!V[name]) return;
      from = { q: cam.q.slice(), S: cam.S, cx: cam.cx, cy: cam.cy, w: { arch: wts.arch, mi: wts.mi, iq: wts.iq }, t0: performance.now(), ms: ms };
      to = name;
      free = false;
    }
    function show(i2) {
      tabs.forEach(function (it, k2) { it.classList.toggle('on', k2 === i2); });
    }
    function bars(i2, p) {
      tabs.forEach(function (it, k2) {
        var b = it.querySelector('.hc-p i');
        if (b) b.style.transform = 'scaleX(' + (k2 < i2 ? 1 : k2 > i2 ? 0 : p).toFixed(3) + ')';
      });
    }
    function sun(now) {
      if (now - sunAt < 60000) return;
      sunAt = now;
      var t = new Date(), doy = (Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()) - Date.UTC(t.getUTCFullYear(), 0, 0)) / 864e5;
      sunV = gvec(-23.44 * Math.cos(2 * Math.PI * (doy + 10) / 365), -15 * (t.getUTCHours() + t.getUTCMinutes() / 60 - 12));
    }
    function proj(M, v, lift) {
      var x = M[0] * v[0] + M[1] * v[1] + M[2] * v[2], y = M[3] * v[0] + M[4] * v[1] + M[5] * v[2], z = M[6] * v[0] + M[7] * v[1] + M[8] * v[2], r = lift || 1;
      return [(cam.cx + cam.S * x * r) * dpr, (cam.cy - cam.S * y * r) * dpr, z * r, x * r, y * r];
    }
    function arcPts(a, b, lift, upto) {
      var om = Math.acos(clamp(a[0] * b[0] + a[1] * b[1] + a[2] * b[2], -1, 1)), so = Math.sin(om) || 1, out = [], k, t, wa, wb;
      for (k = 0; k <= 96; k++) {
        t = k / 96;
        if (t > upto) break;
        wa = Math.sin((1 - t) * om) / so;
        wb = Math.sin(t * om) / so;
        out.push([wa * a[0] + wb * b[0], wa * a[1] + wb * b[1], wa * a[2] + wb * b[2], 1 + lift * Math.sin(Math.PI * t)]);
      }
      return out;
    }
    function strokeArc(M, pts, width, style) {
      var k, p, on = false;
      cx.beginPath();
      for (k = 0; k < pts.length; k++) {
        p = proj(M, pts[k], pts[k][3]);
        if (p[2] > 0 || p[3] * p[3] + p[4] * p[4] > 1) { if (on) cx.lineTo(p[0], p[1]); else { cx.moveTo(p[0], p[1]); on = true; } } else on = false;
      }
      cx.lineWidth = width * dpr;
      cx.strokeStyle = style;
      cx.stroke();
    }
    function pin(M, v, t, a, big) {
      var p = proj(M, v), ph;
      if (p[2] < 0.05 || a < 0.02) return;
      a *= clamp(p[2] * 4, 0, 1);
      ph = (t * 0.45 + v[0] * 3) % 1;
      cx.beginPath();
      cx.arc(p[0], p[1], (4 + 15 * ph) * dpr * (big ? 1 : 0.7), 0, 6.2832);
      cx.strokeStyle = 'rgba(226,58,66,' + (0.55 * (1 - ph) * a).toFixed(3) + ')';
      cx.lineWidth = 1.2 * dpr;
      cx.stroke();
      cx.beginPath();
      cx.arc(p[0], p[1], (big ? 3.6 : 2.6) * dpr, 0, 6.2832);
      cx.fillStyle = 'rgba(226,58,66,' + a.toFixed(3) + ')';
      cx.fill();
      cx.beginPath();
      cx.arc(p[0], p[1], (big ? 1.4 : 1) * dpr, 0, 6.2832);
      cx.fillStyle = 'rgba(255,240,226,' + a.toFixed(3) + ')';
      cx.fill();
    }
    function warm(w, a) { return 'rgba(255,' + Math.round(232 - 22 * w) + ',' + Math.round(214 - 70 * w) + ',' + clamp(a, 0, 1).toFixed(3) + ')'; }
    function draw(now) {
      var tI = still ? 1e9 : now - t00 - delay, S = cam.S, ccx = cam.cx * dpr, ccy = cam.cy * dpr, R = S * dpr, base = V.arch ? V.arch.S : S;
      var lean = base / S, ax = -tilt[0] * 0.15 * lean, ay = -tilt[1] * 0.085 * lean;
      var M = mFromQ(ax || ay ? qMul([Math.cos(ay / 2), Math.sin(ay / 2), 0, 0], qMul([Math.cos(ax / 2), 0, Math.sin(ax / 2), 0], cam.q)) : cam.q);
      var appear = clamp(tI / 500, 0, 1), wave = isHero ? clamp((tI - 150) / 2100, 0, 1) * 0.74 + (tI > 2250 ? 1 : 0) : 1, arcP = isHero ? clamp((tI - 1250) / 1750, 0, 1) : isArc ? 1 : 0;
      var labA = clamp((tI - 2800) / 700, 0, 1), t = now / 1000, g, k, p, j, x, y, z, sx, sy, f, b, tone, sz, fz, zf, den, ln, on, a, hMI, hIQ, mw, cw = cv.width + 4, ch = cv.height + 4;
      cx.setTransform(1, 0, 0, 1, 0, 0);
      cx.clearRect(0, 0, cv.width, cv.height);
      if (appear <= 0) return;
      cx.globalAlpha = appear;
      g = cx.createRadialGradient(ccx, ccy, R * 0.2, ccx, ccy, R);
      g.addColorStop(0, '#0f1219');
      g.addColorStop(0.82, '#0d1018');
      g.addColorStop(1, '#182033');
      cx.fillStyle = g;
      cx.beginPath();
      cx.arc(ccx, ccy, R, 0, 6.2832);
      cx.fill();
      g = cx.createRadialGradient(ccx, ccy, R * 0.985, ccx, ccy, R * 1.1);
      g.addColorStop(0, 'rgba(132,156,214,.30)');
      g.addColorStop(0.3, 'rgba(98,124,196,.11)');
      g.addColorStop(1, 'rgba(60,80,150,0)');
      cx.fillStyle = g;
      cx.beginPath();
      cx.arc(ccx, ccy, R * 1.1, 0, 6.2832);
      cx.arc(ccx, ccy, R * 0.985, 0, 6.2832, true);
      cx.fill();
      cx.beginPath();
      cx.arc(ccx, ccy, R, 0, 6.2832);
      cx.strokeStyle = 'rgba(196,210,244,.36)';
      cx.lineWidth = dpr;
      cx.stroke();
      cx.beginPath();
      for (k = 0; k < G.grat.length; k++) {
        ln = G.grat[k];
        on = false;
        for (j = 0; j < ln.length; j += 3) {
          z = M[6] * ln[j] + M[7] * ln[j + 1] + M[8] * ln[j + 2];
          if (z > 0.02) {
            sx = ccx + R * (M[0] * ln[j] + M[1] * ln[j + 1] + M[2] * ln[j + 2]);
            sy = ccy - R * (M[3] * ln[j] + M[4] * ln[j + 1] + M[5] * ln[j + 2]);
            if (on) cx.lineTo(sx, sy); else { cx.moveTo(sx, sy); on = true; }
          } else on = false;
        }
      }
      cx.strokeStyle = 'rgba(214,222,244,.06)';
      cx.lineWidth = dpr * 0.8;
      cx.stroke();
      zf = isArc ? 0 : !isHero ? 1 : zmin > base * 1.3 ? clamp((S / base - 1.22) / (zmin / base - 1.22), 0, 1) : 0;
      zf = zf * zf * (3 - 2 * zf);
      hMI = clamp(wts.mi + 0.55 * wts.arch, 0, 1);
      hIQ = clamp(wts.iq + 0.55 * wts.arch, 0, 1);
      for (k = 0; k < NB; k++) bn[k] = 0;
      for (k = 0; k < n; k++) {
        f = flg[k];
        if (f & 1) { if (zf < 0.02) continue; } else if ((f & 8) && zf > 0.98) continue;
        if (rev[k] > wave) continue;
        j = 3 * k;
        x = pos[j]; y = pos[j + 1]; z = pos[j + 2];
        den = M[6] * x + M[7] * y + M[8] * z;
        if (den < 0.03) continue;
        sx = ccx + R * (M[0] * x + M[1] * y + M[2] * z);
        if (sx < -4 || sx > cw) continue;
        sy = ccy - R * (M[3] * x + M[4] * y + M[5] * z);
        if (sy < -4 || sy > ch) continue;
        if (f & 1) b = (f & 2) ? 7 : (f & 4) ? 8 : 5;
        else if ((f & 2) && hMI > 0.03) b = 3;
        else if ((f & 4) && hIQ > 0.03) b = 4;
        else if ((f & 8) && zf > 0.02) b = 6;
        else {
          tone = (0.3 + 0.7 * Math.pow(den, 0.6)) * (0.7 + 0.3 * clamp((x * sunV[0] + y * sunV[1] + z * sunV[2] + 0.1) * 4, 0, 1));
          b = tone < 0.42 ? 0 : tone < 0.68 ? 1 : 2;
        }
        if (bn[b] < CAP) { bx[b][2 * bn[b]] = sx; bx[b][2 * bn[b] + 1] = sy; bn[b]++; }
      }
      sz = clamp(S / 350, 1.25, 2.3) * dpr;
      fz = clamp(G.fine * S * 0.27, 1.15, 2.9) * dpr;
      var cols = ['rgba(186,196,218,.40)', 'rgba(204,211,228,.64)', 'rgba(234,233,226,.92)',
        warm(hMI, (0.5 + 0.45 * hMI) * (1 - zf)), warm(hIQ, (0.5 + 0.45 * hIQ) * (1 - zf)),
        'rgba(190,199,220,' + (0.6 * zf).toFixed(3) + ')', 'rgba(204,211,228,' + (0.6 * (1 - zf)).toFixed(3) + ')',
        warm(wts.mi, (0.62 + 0.36 * wts.mi) * zf), warm(wts.iq, (0.62 + 0.36 * wts.iq) * zf)];
      for (b = 0; b < NB; b++) {
        if (!bn[b]) continue;
        cx.fillStyle = cols[b];
        cx.beginPath();
        if (b === 5 || b > 6) {
          a = (b > 6 ? fz * 1.08 : fz) / 2;
          if (a > 0.95 * dpr) for (k = 0; k < bn[b]; k++) { cx.moveTo(bx[b][2 * k] + a, bx[b][2 * k + 1]); cx.arc(bx[b][2 * k], bx[b][2 * k + 1], a, 0, 6.2832); }
          else for (k = 0; k < bn[b]; k++) cx.rect(bx[b][2 * k] - a, bx[b][2 * k + 1] - a, 2 * a, 2 * a);
        } else {
          a = (b === 3 || b === 4 ? sz * 1.12 : sz) / 2;
          for (k = 0; k < bn[b]; k++) cx.rect(bx[b][2 * k] - a, bx[b][2 * k + 1] - a, 2 * a, 2 * a);
        }
        cx.fill();
      }
      if (isHero && wts.iq > 0.03) {
        ln = G.iraq;
        cx.beginPath();
        for (j = 0; j < ln.length; j += 3) {
          sx = ccx + R * 1.001 * (M[0] * ln[j] + M[1] * ln[j + 1] + M[2] * ln[j + 2]);
          sy = ccy - R * 1.001 * (M[3] * ln[j] + M[4] * ln[j + 1] + M[5] * ln[j + 2]);
          if (j) cx.lineTo(sx, sy); else cx.moveTo(sx, sy);
        }
        cx.strokeStyle = 'rgba(255,226,180,' + (0.6 * wts.iq).toFixed(3) + ')';
        cx.lineWidth = 1.1 * dpr;
        cx.stroke();
      }
      if (isHero || isArc) {
        var lift = 0.16, pts = arcPts(MI, BG, lift, arcP), u, k0, k1;
        if (pts.length > 1) {
          strokeArc(M, pts, 7, 'rgba(214,46,56,.13)');
          strokeArc(M, pts, 1.7, 'rgba(226,58,66,.95)');
          if (arcP >= 1 && !still) {
            u = ((t * 0.2) % 1.5) - 0.12;
            for (k = 0; k < 7; k++) {
              k0 = Math.round(clamp(u - 0.11 + 0.11 * k / 7, 0, 1) * 96);
              k1 = Math.round(clamp(u - 0.11 + 0.11 * (k + 1) / 7, 0, 1) * 96);
              if (k1 > k0) strokeArc(M, pts.slice(k0, k1 + 1), 2.2, 'rgba(255,238,220,' + (0.14 + 0.12 * k).toFixed(2) + ')');
            }
          }
        }
        if (HAS.lu && wts.arch > 0.03 && arcP >= 1) strokeArc(M, arcPts(LU, BG, 0.05, 1), 1, 'rgba(226,58,66,' + (0.4 * wts.arch).toFixed(3) + ')');
      }
      var zs = wts.mi + wts.iq, pw = isHero ? zf : isArc ? 0 : 1, tw = isHero ? clamp((pool.top + 6 - (cam.cy - S)) / 60, 0, 1) : 0;
      var px0 = isHero && zs > 0.001 ? (wts.mi * V.mi.cx + wts.iq * V.iq.cx) / zs : pool.x, py0 = isHero ? (zs > 0.001 ? (wts.mi * V.mi.cy + wts.iq * V.iq.cy) / zs : V.mi.cy) : pool.y;
      if (pw > 0.004) {
        cx.save();
        cx.globalAlpha = 1;
        cx.globalCompositeOperation = 'destination-in';
        cx.translate(px0 * dpr, py0 * dpr);
        cx.scale(pool.rx * dpr, pool.ry * dpr);
        g = cx.createRadialGradient(0, 0, 0, 0, 0, 1);
        [0, 1, 0.46, 1, 0.6, 0.9, 0.72, 0.66, 0.84, 0.32, 0.93, 0.1, 1, 0].forEach(function (s2, i2, A) {
          if (i2 % 2 === 0) g.addColorStop(s2, 'rgba(0,0,0,' + (1 - pw * (1 - A[i2 + 1])).toFixed(3) + ')');
        });
        cx.fillStyle = g;
        cx.fillRect(-px0 / pool.rx - 1, -py0 / pool.ry - 1, W / pool.rx + 2, H / pool.ry + 2);
        cx.restore();
      }
      if (tw > 0.004) {
        cx.save();
        cx.globalAlpha = 1;
        cx.globalCompositeOperation = 'destination-in';
        g = cx.createLinearGradient(0, (pool.top - 2) * dpr, 0, (pool.top + 30) * dpr);
        g.addColorStop(0, 'rgba(0,0,0,' + (1 - tw).toFixed(3) + ')');
        g.addColorStop(0.55, 'rgba(0,0,0,' + (1 - 0.3 * tw).toFixed(3) + ')');
        g.addColorStop(1, 'rgba(0,0,0,1)');
        cx.fillStyle = g;
        cx.fillRect(0, 0, cv.width, cv.height);
        cx.restore();
      }
      if (isHero && (pw > 0.5) !== zoomed) { zoomed = pw > 0.5; root.classList.toggle('gb-z', zoomed); }
      if (isHero || isArc) {
        pin(M, MI, t, 1, true);
        pin(M, BG, t, arcP >= 1 ? 1 : 0, true);
        if (isHero && HAS.mo) pin(M, MO, t, wts.iq * (arcP >= 1 ? 1 : 0), true);
        if (HAS.lu) pin(M, LU, t, wts.arch * (arcP >= 1 ? 1 : 0), false);
      } else pin(M, MI, t, 1, true);
      cx.globalAlpha = 1;
      labs.forEach(function (L) {
        var q = proj(M, PT[L.k]);
        L.px = q[0] / dpr;
        L.py = q[1] / dpr;
        L.no = L.w ? (LV[L.k].arch * wts.arch + LV[L.k].mi * wts.mi + LV[L.k].iq * wts.iq) * labA * clamp((q[2] - 0.08) * 6, 0, 1) : 0;
        L.lx = clamp(L.px - L.w / 2, 10, W - L.w - 10);
        L.ly = L.k === 'mo' ? L.py - L.h - 13 : L.py + 13;
        if (side && L.k === 'mo') { L.lx = L.px - 14 - L.w; L.ly = L.py - L.h / 2; }
        if (side && L.k === 'bg' && wts.iq > 0.001) { L.lx += (L.px + 14 - L.lx) * wts.iq; L.ly += (L.py - L.h / 2 - L.ly) * wts.iq; }
        LB[L.k] = L;
      });
      if (hit(LB.mi, LB.bg)) LB.bg.ly = LB.bg.py - LB.bg.h - 13;
      if (hit(LB.lu, LB.mi) || hit(LB.lu, LB.bg)) LB.lu.no = 0;
      labs.forEach(function (L) {
        var o = L.no;
        if (o > 0.01) {
          if (L.px < -20 || L.px > W + 20 || L.ly < Math.max(70, pool.top + 2) || L.ly + L.h > H - 6) o = 0;
          else L.el.style.transform = 'translate3d(' + L.lx.toFixed(1) + 'px,' + L.ly.toFixed(1) + 'px,0)';
        }
        if (Math.abs(o - L.o) > 0.01 || (o < 0.01 && L.o !== 0)) {
          L.o = o < 0.01 ? 0 : o;
          L.el.style.opacity = L.o.toFixed(3);
          L.el.classList.toggle('on', L.o > 0.6);
        }
      });
    }
    function hit(a, b) {
      return a && b && a.no > 0.01 && b.no > 0.01 && a.lx < b.lx + b.w + 6 && b.lx < a.lx + a.w + 6 && a.ly < b.ly + b.h + 6 && b.ly < a.ly + a.h + 6;
    }
    function step(now) {
      var dt = Math.min(60, now - (lastT || now)), u, a, tI = now - t00 - delay, kT;
      lastT = now;
      sun(now);
      if (from) {
        u = clamp((now - from.t0) / from.ms, 0, 1);
        a = ease(u);
        cam.q = qSlerp(from.q, V[to].q, a);
        cam.S = from.S * Math.pow(V[to].S / from.S, a);
        cam.cx = from.cx + (V[to].cx - from.cx) * a;
        cam.cy = from.cy + (V[to].cy - from.cy) * a;
        ['arch', 'mi', 'iq'].forEach(function (k) { wts[k] = from.w[k] + ((k === to ? 1 : 0) - from.w[k]) * a; });
        if (u >= 1) from = null;
      } else if (free) {
        if (!drag) {
          if (Math.abs(vel[0]) + Math.abs(vel[1]) > 0.00002) {
            cam.q = qNorm(qMul([Math.cos(vel[1] * dt / 2), Math.sin(vel[1] * dt / 2), 0, 0], qMul([Math.cos(vel[0] * dt / 2), 0, Math.sin(vel[0] * dt / 2), 0], cam.q)));
            vel[0] *= Math.pow(0.94, dt / 16);
            vel[1] *= Math.pow(0.94, dt / 16);
          }
          if (now > freeUntil && !still) go(to, 1700);
          else if (still && Math.abs(vel[0]) + Math.abs(vel[1]) <= 0.00002) free = false;
        }
      } else if (!isHero && !still) {
        a = Math.sin(now / 9000) * (isArc ? 0.045 : 0.012);
        cam.q = qNorm(qMul([Math.cos(a / 2), 0, Math.sin(a / 2), 0], V[to].q));
      }
      kT = 1 - Math.exp(-dt / 320);
      tilt[0] += ((drag || free ? 0 : tiltTo[0]) - tilt[0]) * kT;
      tilt[1] += ((drag || free ? 0 : tiltTo[1]) - tilt[1]) * kT;
      if (isHero && !still && (tI > 6200 || (hold >= 0 && tI > 600)) && !free && !drag) {
        if (hold >= 0) {
          if (cur !== hold) { cur = hold; show(cur); go(seq[cur], 1500); }
          segT0 = now;
          bars(cur, 1);
        } else {
          if (cur < 0 || now - segT0 > SEG) { cur = (cur + 1) % seq.length; segT0 = now; show(cur); go(seq[cur], 2600); }
          bars(cur, clamp((now - segT0) / SEG, 0, 1));
        }
      }
      if (isHero && now - laidAt > 1500 && laidAt && now - t00 < 5000) layout();
      draw(now);
    }
    function loop(now) {
      raf = 0;
      if (!root.isConnected) return;
      step(now);
      if (onScreen && !d.hidden && (!still || drag || free)) raf = requestAnimationFrame(loop);
    }
    function kick() { if (!raf && root.isConnected) raf = requestAnimationFrame(loop); }
    layout();
    kick();
    window.addEventListener('resize', function () { layout(); kick(); });
    d.addEventListener('visibilitychange', kick);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) { es.forEach(function (e) { onScreen = e.isIntersecting; if (onScreen) { lastT = 0; kick(); } }); }, { rootMargin: '80px 0px' }).observe(root);
    }
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { layout(); kick(); });
    if (!isHero) return;
    root.addEventListener('pointerdown', function (e) {
      if (e.button || (e.target.closest && e.target.closest('a, button, .hc'))) return;
      drag = { x: e.clientX, y: e.clientY, id: e.pointerId, t: performance.now() };
      free = true;
      from = null;
      vel = [0, 0];
      root.classList.add('gb-drag');
      if (hint && !hintOff) { hintOff = true; hint.classList.add('off'); }
      kick();
    });
    window.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var now = performance.now(), dx = (e.clientX - drag.x) / cam.S, dy = (e.clientY - drag.y) / cam.S, dt = Math.max(1, now - drag.t);
      cam.q = qNorm(qMul([Math.cos(dy / 2), Math.sin(dy / 2), 0, 0], qMul([Math.cos(dx / 2), 0, Math.sin(dx / 2), 0], cam.q)));
      vel = [0.6 * vel[0] + 0.4 * dx / dt, 0.6 * vel[1] + 0.4 * dy / dt];
      drag.x = e.clientX;
      drag.y = e.clientY;
      drag.t = now;
      kick();
    });
    function drop(e) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      if (performance.now() - drag.t > 120) vel = [0, 0];
      drag = null;
      freeUntil = performance.now() + 3600;
      root.classList.remove('gb-drag');
      kick();
    }
    window.addEventListener('pointerup', drop);
    window.addEventListener('pointercancel', drop);
    root.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || still) return;
      var r = root.getBoundingClientRect();
      tiltTo = [clamp((e.clientX - r.left) / r.width - 0.5, -0.5, 0.5), clamp((e.clientY - r.top) / r.height - 0.5, -0.5, 0.5)];
    });
    root.addEventListener('pointerleave', function () { tiltTo = [0, 0]; });
    tabs.forEach(function (it, k) {
      function on() { hold = k; free = false; kick(); }
      function off() { if (hold === k) { hold = -1; segT0 = performance.now(); } }
      it.addEventListener('mouseenter', on);
      it.addEventListener('focus', on);
      it.addEventListener('mouseleave', off);
      it.addEventListener('blur', off);
    });
  }

  var lb = null, lbItems = [], lbAt = 0, lbFrom = null;
  function lbShow(k) {
    lbAt = (k + lbItems.length) % lbItems.length;
    var it = lbItems[lbAt], im = it.querySelector('img');
    lb.querySelector('img').src = im ? (im.currentSrc || im.src) : '';
    lb.querySelector('.lb-c').textContent = it.getAttribute('data-lb-cap') || '';
    lb.querySelector('.lb-n').textContent = lbItems.length > 1 ? (lbAt + 1 < 10 ? '0' : '') + (lbAt + 1) + ' / ' + (lbItems.length < 10 ? '0' : '') + lbItems.length : '';
    lb.classList.toggle('one', lbItems.length < 2);
  }
  function lbClose() {
    if (!lb || lb.hidden) return;
    lb.hidden = true;
    root.classList.remove('lb-on');
    if (lbFrom && lbFrom.isConnected) lbFrom.focus();
    lbFrom = null;
  }
  function lbOpen(el) {
    var ar = root.lang === 'ar' || root.getAttribute('dir') === 'rtl', L = ar ? ['إغلاق', 'السابق', 'التالي'] : ['Close', 'Previous', 'Next'];
    if (!lb) {
      lb = d.createElement('div');
      lb.className = 'lb';
      lb.hidden = true;
      lb.setAttribute('role', 'dialog');
      lb.setAttribute('aria-modal', 'true');
      lb.innerHTML = '<button class="lb-b lb-p" type="button"><span aria-hidden="true">\u2190</span></button><figure class="lb-f"><img alt=""><figcaption><span class="lb-n"></span><span class="lb-c"></span></figcaption></figure>' +
        '<button class="lb-b lb-nx" type="button"><span aria-hidden="true">\u2192</span></button><button class="lb-b lb-x" type="button"><span aria-hidden="true">\u00d7</span></button>';
      d.body.appendChild(lb);
      lb.addEventListener('click', function (e) {
        if (e.target.closest('.lb-x') || e.target === lb || e.target.classList.contains('lb-f')) lbClose();
        else if (e.target.closest('.lb-p')) lbShow(lbAt - 1);
        else if (e.target.closest('.lb-nx')) lbShow(lbAt + 1);
      });
      d.addEventListener('keydown', function (e) {
        if (!lb || lb.hidden) return;
        if (e.key === 'Escape') lbClose();
        else if (e.key === 'ArrowLeft') lbShow(lbAt - 1);
        else if (e.key === 'ArrowRight') lbShow(lbAt + 1);
        else if (e.key === 'Tab') { e.preventDefault(); lb.querySelector('.lb-x').focus(); }
      });
    }
    lb.querySelector('.lb-x').setAttribute('aria-label', L[0]);
    lb.querySelector('.lb-p').setAttribute('aria-label', L[1]);
    lb.querySelector('.lb-nx').setAttribute('aria-label', L[2]);
    lbItems = [].slice.call(d.querySelectorAll('[data-lb="' + el.getAttribute('data-lb') + '"]'));
    lbFrom = el;
    lb.hidden = false;
    root.classList.add('lb-on');
    lbShow(Math.max(0, lbItems.indexOf(el)));
    lb.querySelector('.lb-x').focus();
  }
  d.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-lb]') : null;
    if (el) { e.preventDefault(); lbOpen(el); }
  });

  var lwSmall = window.matchMedia ? window.matchMedia('(max-width:760px)') : null;
  function lwWant() { return decodeURIComponent(location.hash || '').split(/---|#/).pop(); }
  function setupLines(box) {
    var rows = [].slice.call(box.querySelectorAll('details.lw'));
    function lay() { var w = lwWant(), small = !!(lwSmall && lwSmall.matches); rows.forEach(function (r) { r.open = !small || r.id === w; }); }
    lay();
    if (lwSmall && lwSmall.matches) {
      var tgt = d.getElementById(lwWant());
      if (tgt && rows.indexOf(tgt) >= 0) setTimeout(function () { tgt.scrollIntoView({ block: 'start' }); }, 80);
    }
    if (box._lw) return;
    box._lw = 1;
    if (lwSmall) { if (lwSmall.addEventListener) lwSmall.addEventListener('change', lay); else if (lwSmall.addListener) lwSmall.addListener(lay); }
    box.addEventListener('click', function (e) {
      if (!(lwSmall && lwSmall.matches) && e.target.closest && e.target.closest('summary')) e.preventDefault();
    });
  }
  window.addEventListener('hashchange', function () {
    var w = lwWant(), el = w ? d.getElementById(w) : null;
    if (el && el.tagName === 'DETAILS' && !el.open) { el.open = true; el.scrollIntoView({ block: 'start' }); }
  });

  function init(scope) {
    scope = scope || d;
    scope.querySelectorAll('[data-lw]').forEach(setupLines);
    scope.querySelectorAll('.rv, .route').forEach(function (el) { if (io) io.observe(el); else el.classList.add('in'); });
    scope.querySelectorAll('canvas.gl').forEach(function (c) { c._key = null; draw(c); });
    scope.querySelectorAll('[data-filter-group]').forEach(setupFilter);
    scope.querySelectorAll('[data-orb]').forEach(setupOrb);
    scope.querySelectorAll('[data-strips]').forEach(setupStrips);
    scope.querySelectorAll('.hero.hv').forEach(setupFilm);
    scope.querySelectorAll('.pfs[data-pft]').forEach(setupTabs);
    scope.querySelectorAll('.pfs').forEach(setupStack);
    scope.querySelectorAll('[data-menu]').forEach(setupMenu);
    scope.querySelectorAll('.hero.hs').forEach(setupParallax);
    scope.querySelectorAll('[data-hx]').forEach(setupGallery);
    scope.querySelectorAll('[data-nr]').forEach(setupNews);
    scope.querySelectorAll('[data-mf]').forEach(setupMf);
    scope.querySelectorAll('[data-rl]').forEach(setupReel);
    scope.querySelectorAll('[data-og]').forEach(setupOrg);
    scope.querySelectorAll('[data-mq]').forEach(setupMq);
    scope.querySelectorAll('.fx').forEach(setupFx);
    scope.querySelectorAll('.pfs').forEach(setupClips);
    scope.querySelectorAll('.pfm, .rc-i.v, .bv-film, .nr-c.v').forEach(setupPfilm);
    scope.querySelectorAll('.hero.gb, [data-globe]').forEach(setupGlobe);
    lbClose();
    magnetic(scope);
    if (!still) {
      scope.querySelectorAll('.ph-t, .sec-h h2, .cp h2, .ap-t h2, .band > p, .pf-t, .mi-t h2').forEach(function (el) { split(el); reveal(el); });
      scope.querySelectorAll('img.pic').forEach(function (im) {
        if (im.closest('.hs-bg, .ph-img, .fx-f, .fx-im, .pf-bg')) return;
        im.classList.add('wipe');
        reveal(im);
      });
      scope.querySelectorAll('.gs, .mi-m').forEach(reveal);
    }
    cursor();
    var cu = d.querySelector('.cur');
    if (cu && cu._reset && scope !== d) cu._reset();
    clocks();
    closeMenus();
    setMenu(false);
    root.classList.remove('hdr-up');
    lastY = 0;
    onScroll();
    restorePos();
  }

  var timer;
  window.addEventListener('resize', function () { clearTimeout(timer); timer = setTimeout(drawAll, 120); });
  window.veritas = { init: init, draw: drawAll, swap: swap };
  init(d);
})();
