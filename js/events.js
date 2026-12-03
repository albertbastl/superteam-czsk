// Events page: renders the Luma snapshot (js/events-data.js) and wires Luma's in-page checkout.

// Scrolled nav: appears once the hero's nav is out of view; own mobile menu; highlights the section in view.
(function () {
  var nav = document.getElementById('ev-nav');
  var heroNav = document.querySelector('.hero .bar.top');
  var btn = document.getElementById('ev-menu-btn');
  var events = document.getElementById('events');
  if (!nav || !heroNav || !events) return;
  function menu(on) {
    nav.classList.toggle('menu-open', on);
    btn.setAttribute('aria-expanded', String(on));
    btn.setAttribute('aria-label', on ? 'Close menu' : 'Menu');
  }
  function show(on) {
    nav.classList.toggle('show', on);
    nav.inert = !on;
    if (!on) menu(false);
  }
  new IntersectionObserver(function (en) { show(!en[0].isIntersecting); }).observe(heroNav);
  // Spy: Ecosystem while the hero fills most of the screen, Events after.
  var links = nav.querySelectorAll('[data-spy]');
  new IntersectionObserver(function (en) {
    var on = en[0].isIntersecting ? 'events' : 'top';
    links.forEach(function (a) {
      if (a.dataset.spy === on) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    if (en[0].isIntersecting && window.closeMapPanels) window.closeMapPanels();
  }, { rootMargin: '0px 0px -50% 0px' }).observe(events);
  btn.addEventListener('click', function () { menu(!nav.classList.contains('menu-open')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('.links a')) menu(false); });
  addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('menu-open')) { menu(false); btn.focus(); }
  });
  document.addEventListener('pointerdown', function (e) { if (!nav.contains(e.target)) menu(false); });
  matchMedia('(min-width: 901px)').addEventListener('change', function (m) { if (m.matches) menu(false); });
})();

(function () {
  var data = window.LUMA;
  if (!data) return;
  var TZ = 'Europe/Prague';
  var WEEKLY = /build\s*&\s*chill/i; // recurring co-working: one card, kept out of the lists
  var now = Date.now();

  var all = data.events.slice();
  var isWeekly = function (e) { return WEEKLY.test(e.name); };
  var ended = function (e) { return Date.parse(e.end || e.start) < now; };
  var upcoming = all.filter(function (e) { return !ended(e); });
  var next = upcoming.filter(function (e) { return !isWeekly(e); });
  var weekly = all.filter(isWeekly);
  var past = all.filter(function (e) { return ended(e) && !isWeekly(e); }).reverse();

  function fmt(d, o) { o.timeZone = TZ; return new Intl.DateTimeFormat('en-GB', o).format(new Date(d)); }
  function time(e) {
    var o = { hour: '2-digit', minute: '2-digit', hour12: false };
    return fmt(e.start, o) + (e.end ? ' – ' + fmt(e.end, o) : '');
  }
  function place(e) {
    if (e.online) return 'Online';
    return [e.venue, e.city].filter(Boolean).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(' · ') || 'TBA';
  }
  // Luma CDN resizes on the fly; ask for what the card needs.
  function img(url, w) {
    if (!url) return '';
    return 'https://images.lumacdn.com/cdn-cgi/image/format=auto,fit=cover,dpr=2,quality=80,width=' + w + '/' + url.replace(/^https:\/\/images\.lumacdn\.com\//, '');
  }
  function h(tag, cls, html) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (html != null) el.innerHTML = html;
    return el;
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; });
  }
  function relDay(e) {
    var day = function (t) { return fmt(t, { year: 'numeric', month: '2-digit', day: '2-digit' }); };
    var d = Math.round((Date.parse(day(e.start).split('/').reverse().join('-')) - Date.parse(day(now).split('/').reverse().join('-'))) / 864e5);
    if (Date.parse(e.start) <= now) return 'Happening now';
    if (d === 0) return 'Today';
    if (d === 1) return 'Tomorrow';
    if (d < 7) return 'In ' + d + ' days';
    return null;
  }

  var ICON = {
    clock: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"></circle><path d="M12 7v5l3 2"></path></svg>',
    pin: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"></path><circle cx="12" cy="9.5" r="2.5"></circle></svg>',
    out: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7"></path><path d="M8 7h9v9"></path></svg>',
    arrow: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"></path><path d="M13 6l6 6-6 6"></path></svg>',
    people: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"></circle><path d="M2.5 20a6.5 6.5 0 0 1 13 0"></path><path d="M16 4.5a3.5 3.5 0 0 1 0 7"></path><path d="M18 14a6.5 6.5 0 0 1 3.5 6"></path></svg>'
  };

  function dateTile(e, cls) {
    return '<span class="ev-date ' + (cls || '') + '" aria-hidden="true">' +
      '<i>' + fmt(e.start, { month: 'short' }) + '</i>' +
      '<b>' + fmt(e.start, { day: 'numeric' }) + '</b>' +
      '<small>' + fmt(e.start, { weekday: 'short' }) + '</small></span>';
  }

  function register(e, label) {
    if (!e.open || e.soldOut) return '<a class="join ev-reg" href="' + e.url + '" target="_blank" rel="noopener">' + (e.soldOut ? 'JOIN WAITLIST' : 'VIEW') + ' ' + ICON.out + '</a>';
    // data-luma-* → Luma's checkout script opens registration in an overlay, no leaving the site.
    return '<a class="join ev-reg" href="' + e.url + '" data-luma-action="checkout" data-luma-event-id="' + e.id + '">' + (label || 'REGISTER') + ' ' + ICON.arrow + '</a>';
  }

  // Stats.
  (function () {
    var cities = {};
    var guests = 0;
    all.forEach(function (e) { guests += e.guests; if (e.city) cities[e.city] = 1; });
    var first = new Date(all[0].start).getFullYear();
    var stats = [
      [all.length, 'events hosted'],
      [guests.toLocaleString('en-GB'), 'RSVPs'],
      [Object.keys(cities).length, 'cities'],
      [weekly.length, 'co-working days']
    ];
    var dl = document.getElementById('ev-stats');
    stats.forEach(function (s) {
      var d = h('div', 'ev-stat');
      d.appendChild(h('dt', null, esc(s[1])));
      d.appendChild(h('dd', null, esc(s[0])));
      dl.appendChild(d);
    });
    dl.setAttribute('aria-label', 'Since ' + first);
  })();

  // Up next: first one featured large, the rest as rows.
  (function () {
    var box = document.getElementById('ev-next');
    if (!next.length) {
      box.appendChild(h('div', 'ev-empty', '<b>Nothing scheduled yet.</b><span>New events drop on Luma first. Subscribe and you\'ll hear about them before anyone else.</span><a class="side" href="' + data.profile + '" target="_blank" rel="noopener">SUBSCRIBE ' + ICON.out + '</a>'));
      return;
    }
    next.forEach(function (e, i) {
      var rel = relDay(e);
      var a = h('article', 'ev-card' + (i === 0 ? ' lead' : ''));
      var faces = e.faces.map(function (f) { return '<img src="' + img(f, 64) + '" alt="" loading="lazy">'; }).join('');
      var tags = [];
      if (rel) tags.push('<span class="ev-tag hot">' + rel + '</span>');
      tags.push('<span class="ev-tag">' + (e.free ? 'Free' : 'Ticketed') + '</span>');
      if (e.soldOut) tags.push('<span class="ev-tag warn">Full</span>');
      else if (e.spots != null && e.spots <= 15) tags.push('<span class="ev-tag warn">' + e.spots + ' spots left</span>');
      a.innerHTML =
        '<a class="ev-cover" href="' + e.url + '" target="_blank" rel="noopener" tabindex="-1" aria-hidden="true">' +
          (e.cover ? '<img src="' + img(e.cover, i === 0 ? 640 : 360) + '" alt="" loading="' + (i === 0 ? 'eager' : 'lazy') + '">' : '') +
        '</a>' +
        '<div class="ev-body">' +
          '<div class="ev-top">' + dateTile(e) + '<div class="ev-tags">' + tags.join('') + '</div></div>' +
          '<h3><a href="' + e.url + '" target="_blank" rel="noopener">' + esc(e.name) + '</a></h3>' +
          '<ul class="ev-meta">' +
            '<li>' + ICON.clock + fmt(e.start, { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' + time(e) + '</li>' +
            '<li>' + ICON.pin + esc(place(e)) + (e.area && e.area !== e.city ? ' <span class="ev-dim">' + esc(e.area) + '</span>' : '') + '</li>' +
          '</ul>' +
          '<div class="ev-foot-row">' +
            (e.hideGuests ? '<span></span>' : e.guests ? '<span class="ev-going">' + (faces ? '<span class="ev-faces">' + faces + '</span>' : '') + '<b>' + e.guests + '</b> going</span>' : '<span class="ev-going ev-dim">Be the first to RSVP</span>') +
            '<span class="ev-actions">' + register(e) + '<a class="ev-ext" href="' + e.url + '" target="_blank" rel="noopener" aria-label="Open ' + esc(e.name) + ' on Luma">' + ICON.out + '</a></span>' +
          '</div>' +
        '</div>';
      box.appendChild(a);
    });
  })();

  // Weekly co-working strip.
  (function () {
    if (!weekly.length) return;
    var up = weekly.filter(function (e) { return !ended(e); })[0];
    var last = weekly[weekly.length - 1];
    var e = up || last;
    var box = document.getElementById('ev-weekly');
    document.getElementById('ev-weekly-sec').hidden = false;
    box.innerHTML =
      '<span class="ev-weekly-art" aria-hidden="true"><img src="assets/svg/laptop.svg" alt=""><img src="assets/svg/mug.svg" alt=""></span>' +
      '<div class="ev-weekly-txt">' +
        '<p class="ev-kicker">Every ' + fmt(e.start, { weekday: 'long' }) + ' · ' + time(e) + '</p>' +
        '<h3>Build &amp; Chill co-working</h3>' +
        '<p>Bring your laptop, ship your thing, hang out with other builders. ' + esc(place(e)) + '.' +
          (up ? ' Next one: <b>' + fmt(up.start, { weekday: 'short', day: 'numeric', month: 'short' }) + '</b>.' : '') + '</p>' +
      '</div>' +
      '<span class="ev-actions">' + (up ? register(up, 'SAVE A DESK') : '<a class="side" href="' + data.profile + '" target="_blank" rel="noopener">SEE ON LUMA ' + ICON.out + '</a>') + '</span>';
  })();

  // Past: latest 3 in a row; the rest live on Luma.
  (function () {
    var grid = document.getElementById('ev-past');
    var n = document.getElementById('ev-past-n');
    if (n) n.textContent = past.length;
    past.slice(0, 3).forEach(function (e, i) {
      var li = h('li', 'ev-tile');
      li.style.setProperty('--i', i);
      li.innerHTML =
        '<a href="' + e.url + '" target="_blank" rel="noopener">' +
          '<span class="ev-tile-img">' + (e.cover ? '<img src="' + img(e.cover, 360) + '" alt="" loading="lazy">' : '') + dateTile(e, 'sm') + '</span>' +
          '<span class="ev-tile-txt">' +
            '<b>' + esc(e.name) + '</b>' +
            '<small>' + fmt(e.start, { day: 'numeric', month: 'short', year: 'numeric' }) + ' · ' + esc(e.online ? 'Online' : (e.city || 'TBA')) + '</small>' +
          '</span>' +
          (e.guests ? '<span class="ev-tile-n" title="RSVPs">' + ICON.people + e.guests + '</span>' : '') +
        '</a>';
      grid.appendChild(li);
    });
  })();

  var up = document.getElementById('ev-updated');
  if (data.updated) up.textContent = ' · updated ' + fmt(data.updated, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hour12: false });

  if (window.luma && window.luma.initCheckout) window.luma.initCheckout();
})();

// Side pixel art: fade in, then drift with a little parallax.
(function () {
  var deco = document.getElementById('ev-deco');
  if (!deco) return;
  requestAnimationFrame(function () { deco.classList.add('in'); });
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var raf = 0;
  var sec = document.getElementById('events');
  function upd() { raf = 0; deco.style.setProperty('--sy', String(Math.max(0, scrollY - (sec ? sec.offsetTop : 0)))); }
  addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(upd); }, { passive: true });
  upd();
})();

// Hero → events seam: shared dot grid + a dithered "pixel horizon" in the brand gradient that straddles the
// hero's bottom edge (behind the backers bar). Scrolling distorts it: the horizon ripples and slides down, rows
// glitch sideways and the voxels thin out above while spreading into the events.
(function () {
  var hero = document.querySelector('.hero');
  var sec = document.getElementById('events');
  var cv = document.getElementById('ev-seam');
  if (!sec || !cv) return;
  var div = cv.parentNode;
  var pill = div.querySelector('.ev-divide-pill');
  var g = cv.getContext('2d');
  var STOPS = [[44,192,238],[10,111,224],[35,64,216],[106,31,160],[181,21,122],[232,16,58]];
  // 8x8 Bayer matrix → ordered dithering, the classic pixel-art gradient.
  var BAYER = [0,32,8,40,2,34,10,42,48,16,56,24,50,18,58,26,12,44,4,36,14,46,6,38,60,28,52,20,62,30,54,22,
    3,35,11,43,1,33,9,41,51,19,59,27,49,17,57,25,15,47,7,39,13,45,5,37,63,31,55,23,61,29,53,21].map(function (v) { return (v + .5) / 64; });
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function syncGrid() {
    if (!hero) return;
    var cs = getComputedStyle(hero);
    ['--dp', '--ds', '--dx', '--dy'].forEach(function (k) { var v = cs.getPropertyValue(k).trim(); if (v) sec.style.setProperty(k, v); });
    var w = hero.offsetWidth, h = hero.offsetHeight;
    sec.style.setProperty('--hh', h + 'px');
    sec.style.setProperty('--rx', w * .75 + 'px');
    sec.style.setProperty('--ry', h * .7 + 'px');
  }
  function rgb(t, l) {
    var f = Math.min(.999, Math.max(0, t)) * (STOPS.length - 1), i = Math.floor(f), k = f - i;
    var a = STOPS[i], b = STOPS[i + 1];
    return 'rgb(' + a.map(function (v, j) { var c = v + (b[j] - v) * k; return Math.round(c + (255 - c) * l); }).join(',') + ')';
  }
  function rng(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }

  var W, H, UP, P, S, cols, rows, x0, rowGlitch, hole, range = [0, 1], time = 0;

  function setup() {
    var dpr = Math.min(2, devicePixelRatio || 1);
    W = cv.clientWidth; H = cv.clientHeight;
    if (!W) return;
    UP = parseFloat(getComputedStyle(div).getPropertyValue('--up')) || 240;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    P = W < 640 ? 8 : 10; S = W < 640 ? 5 : 6;   // wide gaps so each voxel reads as its own square
    cols = Math.ceil(W / P) + 1; rows = Math.ceil(H / P);
    x0 = Math.round((W - Math.floor(W / P) * P) / 2) - P;
    var r = rng(5);
    rowGlitch = [];
    for (var i = 0; i < rows; i++) rowGlitch.push(r() < .3 ? (r() - .5) * 2 : 0);
    var pr = pill.getBoundingClientRect(), br = cv.getBoundingClientRect();
    hole = [pr.left - br.left - 24, pr.top - br.top - 14, pr.right - br.left + 24, pr.bottom - br.top + 14];
    // Distortion runs from first scroll until the divider pill sits mid-screen.
    var top = sec.getBoundingClientRect().top + scrollY;
    var a = Math.max(0, top - innerHeight);
    range = [a, Math.max(a + 240, top + div.offsetHeight - innerHeight * .55)];
  }

  function draw() {
    if (!W) return;
    var p = reduce ? 0 : Math.min(1, Math.max(0, (scrollY - range[0]) / (range[1] - range[0])));
    var y0 = UP + p * 60;                         // horizon slides down into the events
    var upFall = 36 * (1 - .5 * p) + 6;          // voxels above thin out…
    var downFall = 44 + p * 46;                   // …and spill further down
    var amp = Math.sin(p * Math.PI) * 3;          // sideways glitch peaks mid-scroll
    var ph = p * 5 + time;
    g.clearRect(0, 0, W, H);
    for (var r = 0; r < rows; r++) {
      var y = r * P;
      var dy = y + P / 2 - y0;
      var base = .44 * Math.exp(-(dy < 0 ? -dy / upFall : dy / downFall));
      base *= Math.min(1, (H - y) / 80);           // fade out before the canvas edge, no hard cut
      if (base < .02) continue;
      var shift = Math.round(rowGlitch[r] * amp) * P;
      var lift = Math.min(.6, Math.abs(dy) / 220);
      for (var c = 0; c < cols; c++) {
        var x = x0 + c * P + shift;
        if (x < -P || x > W) continue;
        var d = base + .09 * Math.sin(c * .07 + 1.3 + ph) * Math.min(1, base * 3) + .05 * Math.sin(c * .19 - ph * 1.4) * Math.min(1, base * 3);
        if (x + S > hole[0] && x < hole[2] && y + S > hole[1] && y < hole[3]) d *= .15;
        if (d <= BAYER[(r & 7) * 8 + (c & 7)]) continue;
        g.globalAlpha = Math.min(.8, .18 + d);
        g.fillStyle = rgb((x + S / 2) / W, lift);
        g.fillRect(x, y, S, S);
      }
    }
    g.globalAlpha = 1;
  }

  syncGrid();
  setup();
  draw();

  var raf = 0;
  function queue() { if (!raf) raf = requestAnimationFrame(function () { raf = 0; draw(); }); }
  addEventListener('scroll', queue, { passive: true });
  var t;
  addEventListener('resize', function () { clearTimeout(t); t = setTimeout(function () { syncGrid(); setup(); draw(); }, 150); });
  addEventListener('load', function () { syncGrid(); setup(); draw(); });
  var map = document.querySelector('.map');
  if (window.ResizeObserver && map) new ResizeObserver(syncGrid).observe(map);

  // Gentle idle ripple while the horizon is on screen (~24 fps).
  if (reduce || !('IntersectionObserver' in window)) return;
  var live = false, last = 0;
  function tick(now) {
    if (!live) return;
    if (now - last > 42) { time = now / 1000 * .5; last = now; draw(); }
    requestAnimationFrame(tick);
  }
  new IntersectionObserver(function (en) {
    var was = live;
    live = en[0].isIntersecting;
    if (live && !was) requestAnimationFrame(tick);
  }).observe(cv);
})();
