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
  // Spy: Ecosystem while the hero fills most of the screen; after that, the last section whose top passed mid-screen.
  var links = nav.querySelectorAll('[data-spy]');
  var secs = ['opportunities', 'partners', 'team'].map(function (id) { return document.getElementById(id); }).filter(Boolean);
  var inEvents = false;
  function spy() {
    var on = 'top';
    if (inEvents) {
      on = 'events';
      secs.forEach(function (el) { if (el.getBoundingClientRect().top < innerHeight / 2) on = el.id; });
    }
    links.forEach(function (a) {
      if (a.dataset.spy === on) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }
  new IntersectionObserver(function (en) {
    inEvents = en[0].isIntersecting;
    spy();
    if (inEvents && window.closeMapPanels) window.closeMapPanels();
  }, { rootMargin: '0px 0px -50% 0px' }).observe(events);
  var io = new IntersectionObserver(spy, { rootMargin: '0px 0px -50% 0px' });
  secs.forEach(function (el) { io.observe(el); });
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
      [guests, 'RSVPs'],
      [Object.keys(cities).length, 'cities'],
      [weekly.length, 'co-working days']
    ];
    var dl = document.getElementById('ev-stats');
    stats.forEach(function (s) {
      var d = h('div', 'ev-stat');
      d.appendChild(h('dt', null, esc(s[1])));
      d.appendChild(h('dd', null, esc(s[0].toLocaleString('en-GB'))));
      dl.appendChild(d);
    });
    dl.setAttribute('aria-label', 'Since ' + first);
    // Count up once when the strip scrolls into view (final values are already in the DOM).
    if (!window.IntersectionObserver || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var dds = dl.querySelectorAll('dd');
    dds.forEach(function (dd) { dd.style.minWidth = dd.offsetWidth + 'px'; });   // no width jitter while counting
    var io = new IntersectionObserver(function (en) {
      if (!en[0].isIntersecting) return;
      io.disconnect();
      var t0 = performance.now(), D = 1400;
      (function step(now) {
        var k = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - k, 4);
        dds.forEach(function (dd, i) { dd.textContent = Math.round(stats[i][0] * e).toLocaleString('en-GB'); });
        if (k < 1) requestAnimationFrame(step);
      })(t0);
    }, { threshold: .6 });
    io.observe(dl);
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
    box.hidden = false;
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

// Hero → events: the events' dot grid continues the hero's exactly (same pitch/phase, hero fade carried over).
(function () {
  var hero = document.querySelector('.hero');
  var sec = document.getElementById('events');
  if (!hero || !sec) return;
  function syncGrid() {
    var cs = getComputedStyle(hero);
    ['--dp', '--ds', '--dx', '--dy'].forEach(function (k) { var v = cs.getPropertyValue(k).trim(); if (v) sec.style.setProperty(k, v); });
    var w = hero.offsetWidth, h = hero.offsetHeight;
    sec.style.setProperty('--hh', h + 'px');
    sec.style.setProperty('--rx', w * .75 + 'px');
    sec.style.setProperty('--ry', h * .7 + 'px');
  }
  syncGrid();
  var t;
  addEventListener('resize', function () { clearTimeout(t); t = setTimeout(syncGrid, 150); });
  addEventListener('load', syncGrid);
  var map = document.querySelector('.map');
  if (window.ResizeObserver && map) new ResizeObserver(syncGrid).observe(map);
})();

// Backers band: the hero's backers pill detaches on scroll and morphs into the full-width band (FLIP-style).
// At p=0 the band is clipped to the pill's exact rect and translated onto it, showing a white skin + a copy of
// the pill's contents; by p=1 it has slid into its own slot at full width with the logo carousel. The real pill
// is hidden while the band stands in for it. The logo list is cloned once so the carousel loops seamlessly.
(function () {
  var bk = document.getElementById('bk');
  if (!bk) return;
  var band = bk.querySelector('.bk-band');
  var list = bk.querySelector('.bk-list');
  var clone = list.cloneNode(true);
  clone.setAttribute('aria-hidden', 'true');
  clone.querySelectorAll('a').forEach(function (a) { a.tabIndex = -1; });
  list.parentNode.appendChild(clone);
  var pill = document.querySelector('.hero .backers');
  if (!pill || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var skin = bk.querySelector('.bk-skin');
  var face = pill.cloneNode(true);
  face.removeAttribute('role');
  face.removeAttribute('aria-label');
  face.classList.add('bk-face');
  face.setAttribute('aria-hidden', 'true');
  face.inert = true;
  band.appendChild(face);

  var m = null;   // geometry in document coordinates
  function measure() {
    // Tuck the band up under the hero so its top lines up with the pill's top: short slide, it grows downward.
    var pr = pill.getBoundingClientRect(), hr = document.querySelector('.hero').getBoundingClientRect();
    bk.style.marginTop = -Math.max(0, hr.bottom - pr.top) + 'px';
    var br = bk.getBoundingClientRect(), bh = bk.offsetHeight;
    m = {
      pw: pr.width, ph: pr.height, w: br.width, bh: bh,
      dy: (pr.top + pr.height / 2) - (br.top + bh / 2),                        // pill centre → band centre
      end: Math.max(200, br.top + scrollY + bh / 2 - innerHeight * .55)       // band settles a bit above mid-screen
    };
    face.style.setProperty('--pw', m.pw + 'px');
    face.style.setProperty('--ph', m.ph + 'px');
  }
  function ease(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function seg(t, a, b) { return Math.min(1, Math.max(0, (t - a) / (b - a))); }
  var raf = 0;
  function draw() {
    raf = 0;
    if (!m) measure();
    var t = Math.min(1, Math.max(0, scrollY / m.end));
    // Three beats: drop (white pill slides into the band's slot) → charge (brand gradient wipes through it,
    // like a loading bar) → burst (gradient pill expands to full width, then title + carousel come in).
    var drop = ease(seg(t, 0, .45)), wipe = ease(seg(t, .42, .62)), grow = ease(seg(t, .6, 1)), q = 1 - grow;
    var v = Math.max(0, (m.bh - m.ph) / 2) * q, h = Math.max(0, (m.w - m.pw) / 2) * q;
    band.style.clipPath = 'inset(' + v.toFixed(1) + 'px ' + h.toFixed(1) + 'px round ' + (m.ph / 2 * Math.min(1, q / .12)).toFixed(1) + 'px)';
    band.style.transform = drop < 1 ? 'translateY(' + (m.dy * (1 - drop)).toFixed(1) + 'px)' : '';
    bk.style.setProperty('--p', seg(t, .82, 1).toFixed(4));
    var hw = (m.w - m.pw) / 2;
    skin.style.clipPath = 'inset(0 0 0 ' + (hw + m.pw * wipe).toFixed(1) + 'px)';
    skin.style.opacity = wipe < 1 ? 1 : 0;
    face.style.opacity = (1 - seg(t, .4, .55)).toFixed(3);
    // Swap: the real pill (interactive) at rest, the band's copy once scrolling starts.
    var resting = t === 0;
    pill.style.visibility = resting ? '' : 'hidden';
    band.style.visibility = resting ? 'hidden' : '';
  }
  function queue() { if (!raf) raf = requestAnimationFrame(draw); }
  function remeasure() {
    // Measure from the top of the page's layout, independent of the current morph state.
    m = null; queue();
  }
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', remeasure);
  addEventListener('load', remeasure);
  if (window.ResizeObserver) new ResizeObserver(remeasure).observe(document.body);
  draw();
})();

// Bands: offset each band's dot grid by its position so it lands on the page grid exactly.
(function () {
  var sec = document.getElementById('events');
  var bands = sec ? sec.querySelectorAll('.band') : [];
  if (!bands.length) return;
  function sync() {
    var a = sec.getBoundingClientRect();
    bands.forEach(function (el) {
      var b = el.getBoundingClientRect();
      el.style.setProperty('--tx', (b.left - a.left) + 'px');
      el.style.setProperty('--ty', (b.top - a.top) + 'px');
    });
  }
  new ResizeObserver(sync).observe(sec);
  addEventListener('resize', sync);
  sync();
})();

// Dark zone edges: dithered voxel dissolve, one full-size SVG mask so nothing repeats. Voxels sit on the page
// dot grid (7px over the 5px dots, 9px pitch); density rises toward the core in clumps (1-D value noise),
// innermost row solid. Rows must match --fz in CSS (12 desktop, 8 mobile).
(function () {
  var band = document.querySelector('.dz');
  if (!band) return;
  var P = 9, S = 7, lastW = 0, lastH = 0;
  function hash(x, y) { var n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); }
  function noise(x) { var i = Math.floor(x), f = x - i; f = f * f * (3 - 2 * f); return hash(i, 7) * (1 - f) + hash(i + 1, 7) * f; }
  function mod(a, n) { return ((a % n) + n) % n; }
  function build() {
    var w = band.offsetWidth, h = band.offsetHeight;
    if (w === lastW && h === lastH) return;
    lastW = w; lastH = h;
    var R = innerWidth <= 640 ? 8 : 12;
    var cs = getComputedStyle(band);
    var tx = parseFloat(cs.getPropertyValue('--tx')) || 0, ty = parseFloat(cs.getPropertyValue('--ty')) || 0;
    var ox = mod(-tx, P) - 1, oy = mod(-ty, P) - 1;
    var cols = Math.ceil((w - ox) / P), K = Math.floor((h - oy - S) / P);
    var d = '';
    for (var c = 0; c < cols; c++) {
      var x = ox + c * P;
      for (var e = 0; e < 2; e++) {
        var n = noise(c / 6 + e * 50) * .65 + noise(c / 2 + e * 90) * .35;
        for (var r = 0; r < R - 1; r++) {
          var t = (r + 1) / R, p = r === R - 2 ? 1 : Math.min(.94, Math.pow(t, 1.3) + (n - .5) * .7 * (1 - t));
          if (hash(c + e * 977, r) < p) d += 'M' + x + ' ' + (oy + (e ? K - r : r) * P) + 'h' + S + 'v' + S + 'h-' + S + 'z';
        }
      }
    }
    var top = oy + (R - 2) * P + S, bot = oy + (K - R + 2) * P;
    d += 'M0 ' + top + 'h' + w + 'v' + (bot - top) + 'h-' + w + 'z';
    var url = 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '"><path d="' + d + '"/></svg>') + '") 0 0/100% 100% no-repeat';
    band.style.webkitMask = url;
    band.style.mask = url;
    band.style.setProperty('--fz', (oy + R * P) + 'px');
  }
  if (window.ResizeObserver) new ResizeObserver(function () { requestAnimationFrame(build); }).observe(band);
  addEventListener('resize', build);
  build();
})();

// Opportunity cards: spotlight + border glow follow the cursor.
(function () {
  var grid = document.querySelector('.op-grid');
  if (!grid || !matchMedia('(hover: hover)').matches) return;
  grid.addEventListener('pointermove', function (e) {
    var a = e.target.closest('.op-card a');
    if (!a) return;
    var r = a.getBoundingClientRect();
    a.style.setProperty('--mx', (e.clientX - r.left) + 'px');
    a.style.setProperty('--my', (e.clientY - r.top) + 'px');
  });
})();

// Join: dithered voxel fields sized to their boxes, one off each window edge — dense at the edge, scattering
// toward the text and toward the top and bottom. The right one has a heart cut out. The gradient spans the
// window, so the left field is cyan and the right one runs blue → red. Rebuilt when the size changes.
(function () {
  var heart = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000'];
  function ease(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }
  function field(box, left) {
    var last = '';
    function draw() {
      var w = box.clientWidth, h = box.clientHeight;
      if (!w || !h || w + 'x' + h === last) return;
      last = w + 'x' + h;
      var S = w < 700 && !left ? 14 : 18, C = Math.ceil(w / S), R = Math.floor(h / S), seed = left ? 3 : 7;
      var hx = left ? -99 : C - Math.round(Math.min(C * 0.35, 14)), hy = Math.round((R - 6) / 2);
      var span = left ? 0.85 : 0.6, gx = box.getBoundingClientRect().left;
      function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
      var rects = '';
      for (var y = 0; y < R; y++) for (var x = 0; x < C; x++) {
        var r = rnd(), hr = heart[y - hy];
        if (hr && hr[x - hx] === '1') continue;
        var t = x / (C - 1);
        var p = ease(((left ? 1 - t : t) - 0.05) / span) * ease(Math.min(y + 1, R - y) / 4);
        if (r > p) continue;
        var g = p > 0.6 ? S - 4 : p > 0.3 ? S - 7 : S - 10, o = (S - g) / 2;
        var px = left ? w - (C - x) * S + o : x * S + o;
        rects += '<rect x="' + px + '" y="' + (y * S + o + (h - R * S) / 2) + '" width="' + g + '" height="' + g + '" rx="2" opacity="' + (0.35 + 0.65 * p).toFixed(2) + '"/>';
      }
      var id = 'g-jn-' + (left ? 'l' : 'r');
      box.innerHTML = '<svg viewBox="0 0 ' + w + ' ' + h + '"><defs><linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" x1="' + -gx + '" y1="0" x2="' + (innerWidth - gx) + '" y2="' + h + '">' +
        '<stop offset="0" stop-color="#2CC0EE"/><stop offset=".35" stop-color="#0A6FE0"/><stop offset=".55" stop-color="#2340D8"/><stop offset=".78" stop-color="#7B2FF7"/><stop offset="1" stop-color="#E8103A"/></linearGradient></defs>' +
        '<g fill="url(#' + id + ')">' + rects + '</g></svg>';
    }
    new ResizeObserver(draw).observe(box);
    draw();
  }
  document.querySelectorAll('.jn-vox').forEach(function (b) { field(b, b.classList.contains('l')); });
})();

// Background doodles stop above the Join section, so nothing shows through the voxel fields or the footer.
(function () {
  var sec = document.getElementById('events'), deco = document.getElementById('ev-deco'), jn = document.getElementById('join');
  if (!sec || !deco || !jn) return;
  function sync() { deco.style.bottom = (sec.getBoundingClientRect().bottom - jn.getBoundingClientRect().top) + 'px'; }
  new ResizeObserver(sync).observe(sec);
  sync();
})();
