// Fit the map between the top and bottom bars.
(function () {
  var h = document.querySelector('.hero');
  var t = document.querySelector('.bar.top');
  var b = document.querySelector('.bar.bottom');
  var intro = document.querySelector('.intro');
  if (!h || !t || !b) return;

  function fit() {
    var r = h.getBoundingClientRect();
    var tr = t.getBoundingClientRect();
    var br = b.getBoundingClientRect();
    var g = Math.round(Math.max(10, Math.min(22, r.height * 0.02)));
    h.style.setProperty('--pt', (tr.bottom - r.top + g) + 'px');
    h.style.setProperty('--pb', (r.bottom - br.top + g) + 'px');
    // Portrait layout: pixel-art doodles sit beside the headline and halfway between the spotlight card and the footer.
    if (intro) {
      var q = intro.getBoundingClientRect();
      h.style.setProperty('--iy', (q.top + q.height / 2 - r.top) + 'px');
    }
    var sp = document.querySelector('.spot');
    if (sp) {
      var sr = sp.getBoundingClientRect();
      h.style.setProperty('--sy', ((sr.bottom + br.top) / 2 - r.top) + 'px');
      // Phone portrait (no footer): doodles sit behind the spotlight card.
      h.style.setProperty('--sc', (sr.top + sr.height / 2 - r.top) + 'px');
    }
  }

  fit();
  // Elements added later (spotlight card) can shift the layout without resizing the hero.
  window.fitHero = fit;
  if (window.ResizeObserver) {
    var o = new ResizeObserver(fit);
    o.observe(h);
    o.observe(t);
    o.observe(b);
    if (intro) o.observe(intro);
  } else {
    addEventListener('resize', fit);
  }
})();

// Mobile menu: hamburger toggles the nav links as a dropdown under the top bar.
(function () {
  var nav = document.querySelector('.bar.top');
  var btn = document.getElementById('menu-btn');
  if (!nav || !btn) return;
  function set(on) {
    nav.classList.toggle('menu-open', on);
    btn.setAttribute('aria-expanded', String(on));
    btn.setAttribute('aria-label', on ? 'Close menu' : 'Menu');
  }
  btn.addEventListener('click', function () { set(!nav.classList.contains('menu-open')); });
  nav.addEventListener('click', function (e) { if (e.target.closest('.links a')) set(false); });
  addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('menu-open')) { set(false); btn.focus(); }
  });
  document.addEventListener('pointerdown', function (e) { if (!nav.contains(e.target)) set(false); });
  matchMedia('(min-width: 901px)').addEventListener('change', function (m) { if (m.matches) set(false); });
})();

// Page dot grid: match the neighbour-dot pitch (9 units, 5-unit dots, origin 11) of the scaled map art.
(function () {
  var h = document.querySelector('.hero');
  var g = document.querySelector('.grid');
  var m = document.querySelector('.map');
  if (!h || !g || !m) return;
  // Vars live on .hero so the doodles can share the grid's pixel size.
  function sync() {
    var hr = h.getBoundingClientRect();
    var r = m.getBoundingClientRect();
    // Art is letterboxed inside .map (preserveAspectRatio meet).
    var w = Math.min(r.width, r.height * 1237 / 636);
    var s = w / 1237;
    var ox = r.left - hr.left + (r.width - w) / 2;
    var oy = r.top - hr.top + (r.height - 636 * s) / 2;
    var dp = 9 * s;
    h.style.setProperty('--dp', dp + 'px');
    h.style.setProperty('--ds', 5 * s + 'px');
    h.style.setProperty('--dx', ((ox + 11 * s) % dp) + 'px');
    h.style.setProperty('--dy', ((oy + 11 * s) % dp) + 'px');
  }
  sync();
  if (window.ResizeObserver) new ResizeObserver(sync).observe(m);
  addEventListener('resize', sync);
})();

// Voxel map pixels: [x, y, fill, _] from map-data.js.
// Lifted voxels get an overlay: socket + cast shadow stay put, the cube (top + side) rises as one piece.
(function () {
  var vox = document.getElementById('vox');
  var cells = window.MAP_CELLS;
  if (!vox || !cells) return;
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, cls) {
    var e = document.createElementNS(NS, tag);
    e.setAttribute('class', cls);
    return e;
  }
  function rect(x, y, fill, cls) {
    var r = el('rect', cls);
    r.setAttribute('x', x);
    r.setAttribute('y', y);
    r.setAttribute('width', 7.8);
    r.setAttribute('height', 7.8);
    r.setAttribute('rx', 1.2);
    r.setAttribute('fill', fill);
    return r;
  }
  // Static base pixels as one cached image (3.7k live <rect>s repaint on every lift frame).
  var svg = ['<svg xmlns="' + NS + '" viewBox="0 0 1237 636">'];
  cells.forEach(function (c) {
    svg.push('<rect x="' + c[0] + '" y="' + c[1] + '" width="7.8" height="7.8" rx="1.2" fill="' + c[2] + '"/>');
  });
  svg.push('</svg>');
  var base = new Image();
  base.className = 'vbase';
  base.alt = '';
  base.setAttribute('aria-hidden', 'true');
  base.decoding = 'async';
  base.src = URL.createObjectURL(new Blob([svg.join('')], { type: 'image/svg+xml' }));
  vox.parentNode.insertBefore(base, vox);
  var layer = el('g', 'lift');
  vox.appendChild(layer);

  var state = {};
  var dirty = {};
  var queued = false;
  // Lift sources (px): near = pin hover, rip = cursor, tr = cursor trail ripple, br = breathing, wv = pin pulse wave.
  function level(s) {
    return Math.max(s.near ? 8 : 0, s.rip || 0, s.tr || 0, s.br || 0, s.wv || 0);
  }
  function build(i) {
    var c = cells[i];
    var g = el('g', 'lc');
    g._i = i;
    g.appendChild(rect(c[0], c[1], '#06124a', 'hole'));
    g.appendChild(rect(c[0] + .6, c[1] + 1.2, '#0b1a8c', 'gs'));
    var cube = el('g', 'cube');
    cube.appendChild(rect(c[0], c[1] + 3, c[2], 'side'));
    cube.appendChild(rect(c[0], c[1] + 3, '#050f3c', 'side side-shade'));
    cube.appendChild(rect(c[0], c[1], c[2], 'top'));
    cube.appendChild(rect(c[0], c[1], '#fff', 'hl'));
    g.appendChild(cube);
    // Keep map order so southern cubes draw over northern ones.
    var next = null;
    for (var n = layer.firstChild; n; n = n.nextSibling) if (n._i > i) { next = n; break; }
    layer.insertBefore(g, next);
    return g;
  }
  // Batched per frame: build new cubes, one style flush, then set lift so it transitions from rest.
  function flush() {
    queued = false;
    var ids = Object.keys(dirty);
    dirty = {};
    var made = false;
    ids.forEach(function (i) {
      var s = state[i];
      if (s && level(s) > 0 && !s.g) { s.g = build(+i); made = true; }
    });
    if (made) layer.getBoundingClientRect();
    ids.forEach(function (i) {
      var s = state[i];
      if (!s) return;
      var h = level(s);
      if (h > 0) {
        clearTimeout(s.t);
        // Breathing alone rises slowly; anything interactive snaps.
        s.slow = !s.near && !s.rip && !s.tr && !s.wv;
        s.g.setAttribute('class', 'lc up' + (s.slow ? ' slow' : ''));
        s.g.style.setProperty('--l', h);
      } else if (s.g) {
        s.g.setAttribute('class', 'lc' + (s.slow ? ' slow' : ''));
        s.g.style.setProperty('--l', 0);
        clearTimeout(s.t);
        s.t = setTimeout(function () {
          if (level(s) > 0) return;
          s.g.remove();
          if (state[i] === s) delete state[i];
        }, s.slow ? 1500 : 600);
      } else {
        delete state[i];
      }
    });
  }
  function set(i, key, v) {
    var s = state[i];
    if (!s) { if (!v) return; s = state[i] = {}; }
    if (s[key] === v) return;
    s[key] = v;
    dirty[i] = 1;
    if (!queued) { queued = true; requestAnimationFrame(flush); }
  }

  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Viewbox coords of a client point (art is letterboxed inside the svg box).
  function toView(x, y) {
    var r = vox.getBoundingClientRect();
    var w = Math.min(r.width, r.height * 1237 / 636);
    var k = 1237 / w;
    return [(x - r.left - (r.width - w) / 2) * k, (y - r.top - (r.height - 636 / k) / 2) * k];
  }

  // Cells within r of (x, y): [[index, distance]].
  function around(x, y, r) {
    var out = [];
    for (var i = 0; i < cells.length; i++) {
      var dx = cells[i][0] + 3.9 - x;
      if (dx > r || dx < -r) continue;
      var dy = cells[i][1] + 3.9 - y;
      if (dy > r || dy < -r) continue;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < r) out.push([i, d]);
    }
    return out;
  }

  // Cursor: small dome under the mouse + ripple rings left behind as it moves.
  var RIP_R = 22, RIP_H = 5;
  var TRAIL_STEP = 12, TRAIL_R = 26, last = null;
  function trail(x, y) {
    around(x, y, TRAIL_R).forEach(function (e) {
      var i = e[0], d = e[1];
      var h = Math.round((1 + 2.5 * (1 - d / TRAIL_R)) * 2) / 2;
      setTimeout(function () { set(i, 'tr', h); }, d * 6);
      setTimeout(function () { set(i, 'tr', 0); }, d * 6 + 160);
    });
  }
  var rippled = [];
  var hero = document.querySelector('.hero');
  function ripple(p) {
    var next = {};
    if (p) around(p[0], p[1], RIP_R).forEach(function (e) {
      var f = 1 - (e[1] / RIP_R) * (e[1] / RIP_R);
      var h = Math.round(RIP_H * f * f * 2) / 2;
      if (h >= .5) next[e[0]] = h;
    });
    rippled.forEach(function (i) { if (!(i in next)) set(i, 'rip', 0); });
    rippled = Object.keys(next).map(Number);
    rippled.forEach(function (i) { set(i, 'rip', next[i]); });
  }
  if (!reduce && hero) {
    var ptr = null, ripQ = false;
    hero.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      // Over a pin: let its own lift read clearly.
      ptr = e.target.closest && e.target.closest('.pin, .mode, .bar, .panel, .spot, .bulb, .gn') ? null : [e.clientX, e.clientY];
      if (!ripQ) {
        ripQ = true;
        requestAnimationFrame(function () {
          ripQ = false;
          var p = ptr && toView(ptr[0], ptr[1]);
          ripple(p);
          if (!p) { last = null; return; }
          if (!last) { last = p; return; }
          var dx = p[0] - last[0], dy = p[1] - last[1];
          if (dx * dx + dy * dy >= TRAIL_STEP * TRAIL_STEP) { trail(p[0], p[1]); last = p; }
        });
      }
    });
    hero.addEventListener('pointerleave', function () { ptr = null; last = null; ripple(null); });
  }

  // Breathing: a few random cubes slowly rise and settle.
  if (!reduce) {
    var breathing = 0;
    setInterval(function () {
      if (document.hidden || breathing >= 9) return;
      var i = (Math.random() * cells.length) | 0;
      if (state[i]) return;
      breathing++;
      set(i, 'br', 3 + Math.round(Math.random() * 6) / 2);
      setTimeout(function () { set(i, 'br', 0); breathing--; }, 1500 + Math.random() * 900);
    }, 280);
  }

  // Pulse wave: ring of cubes pops outward from a point.
  function wave(x, y) {
    if (reduce) return;
    var R = 34;
    around(x, y, R).forEach(function (e) {
      var i = e[0], d = e[1];
      var h = Math.round((1.5 + 4 * (1 - d / R)) * 2) / 2;
      setTimeout(function () { set(i, 'wv', h); }, d * 9);
      setTimeout(function () { set(i, 'wv', 0); }, d * 9 + 260);
    });
  }

  window.VOX = { set: set, wave: wave };
})();

// Community pins: one pin per city (avatar stack + count), click opens a side panel.
(function () {
  var map = document.querySelector('.map');
  var wrap = document.getElementById('pins');
  var cities = window.CITIES;
  var members = window.COMMUNITY;
  var panel = document.getElementById('panel');
  if (!map || !wrap || !cities || !members || !panel) return;

  var W = 1237, H = 636, STACK = 3;
  var COLORS = ['#0A6FE0', '#2340D8', '#6A1FA0', '#E8103A', '#0d8aeb', '#4b2fd0'];

  // Linear lat/lon -> SVG viewBox, fitted to the CZ+SK voxel bounds.
  // A city may set x/y (viewBox units) to override.
  function project(c) {
    if (c.x != null && c.y != null) return [c.x, c.y];
    return [36.6 + (c.lon - 12.09) * 111.6, 36.2 + (51.06 - c.lat) * 169.9];
  }

  function initials(n) {
    var p = n.trim().split(/\s+/);
    return ((p[0] || '')[0] + (p.length > 1 ? p[p.length - 1][0] : (p[0] || '')[1] || '')).toUpperCase();
  }

  function color(n) {
    var h = 0;
    for (var i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) | 0;
    return COLORS[Math.abs(h) % COLORS.length];
  }

  // Default avatar for members without a picture: one pixel-art head & shoulders, same for everybody.
  var PIXEL_AV = '<svg viewBox="0 0 12 12" shape-rendering="crispEdges" aria-hidden="true">' +
    '<rect width="12" height="12" fill="#E6E9F7"/>' +
    '<path fill="#A3ABD6" d="M5 2h2v1h-2zM4 3h4v3h-4zM5 6h2v1h-2zM4 8h4v1h-4zM3 9h6v1h-6zM2 10h8v2h-8z"/></svg>';

  function avatar(m) {
    var el = document.createElement('span');
    el.className = 'av' + (m.type === 'project' ? ' sq' : '');
    el.style.setProperty('--c', color(m.name));
    if (m.type === 'person' && !m.img) {
      el.classList.add('idn');
      el.innerHTML = PIXEL_AV;
      return el;
    }
    el.textContent = initials(m.name);
    if (m.img) {
      var img = new Image();
      img.alt = '';
      img.decoding = 'async';
      img.onload = function () { el.textContent = ''; el.appendChild(img); };
      img.src = m.img;
    }
    return el;
  }

  // Group by city, featured first.
  var byCity = {};
  members.forEach(function (m) {
    if (!cities[m.city]) return;
    (byCity[m.city] = byCity[m.city] || []).push(m);
  });
  Object.keys(byCity).forEach(function (k) {
    byCity[k].sort(function (a, b) { return (b.featured ? 1 : 0) - (a.featured ? 1 : 0); });
  });

  // Pin size follows map width.
  function size() {
    var w = map.getBoundingClientRect().width;
    wrap.style.setProperty('--avb', Math.round(Math.max(24, Math.min(34, w * 0.027))) + 'px');
    // Small map: one avatar + total count per pin, so nearby cities don't collide.
    wrap.classList.toggle('compact', w < 640);
  }
  size();
  if (window.ResizeObserver) new ResizeObserver(size).observe(map);
  else addEventListener('resize', size);

  // Voxels around a hovered pin lift up.
  var cells = window.MAP_CELLS || [];
  var vox = window.VOX;
  var lifted = [];
  // One lifted voxel per visible member/project, nearest to the pin first.
  function lift(xy, n) {
    if (!vox) return;
    var d = [];
    for (var i = 0; i < cells.length; i++) {
      // Centre slightly below the dot so the pin bubble doesn't hide them.
      var dx = cells[i][0] + 3.9 - xy[0], dy = cells[i][1] + 3.9 - xy[1] - 10;
      d.push([dx * dx + dy * dy, i]);
    }
    d.sort(function (a, b) { return a[0] - b[0]; });
    var next = d.slice(0, n).map(function (e) { return e[1]; });
    lifted.forEach(function (i) { if (next.indexOf(i) < 0) vox.set(i, 'near', false); });
    next.forEach(function (i) { vox.set(i, 'near', true); });
    lifted = next;
  }
  function drop() {
    if (vox) lifted.forEach(function (i) { vox.set(i, 'near', false); });
    lifted = [];
  }

  // Phones: no filter switch (hidden in CSS), the map shows everyone.
  var PHONE = matchMedia('(max-width: 600px), (orientation: landscape) and (max-height: 520px)');

  // Map filter: 'all' | 'person' | 'project'.
  var mode = 'all';
  function visible(k) {
    return (byCity[k] || []).filter(function (m) { return mode === 'all' || m.type === mode; });
  }
  function noun(n) {
    var w = mode === 'person' ? ['builder', 'builders'] : mode === 'project' ? ['project', 'projects'] : ['member', 'members'];
    return n + ' ' + w[n === 1 ? 0 : 1];
  }

  var pins = {};
  function build() {
    wrap.textContent = '';
    pins = {};
    Object.keys(byCity)
    .map(function (k) { return [k, visible(k)]; })
    .filter(function (e) { return e[1].length; })
    .sort(function (a, b) { return b[1].length - a[1].length; })
    .forEach(function (e) {
      var k = e[0], list = e[1], c = cities[k], xy = project(c);
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pin' + (list.length >= 10 ? ' big' : '');
      b.style.left = (xy[0] / W * 100) + '%';
      b.style.top = (xy[1] / H * 100) + '%';
      b.style.zIndex = Math.round(xy[1]);
      b.setAttribute('aria-label', c.name + ': ' + noun(list.length));
      b.setAttribute('aria-controls', 'panel');
      b.setAttribute('aria-expanded', 'false');

      var stack = document.createElement('span');
      stack.className = 'stack';
      // Show everyone if only one would hide behind "+1".
      var shown = list.length === STACK + 1 ? list.length : STACK;
      list.slice(0, shown).forEach(function (m, i) {
        var a = avatar(m);
        a._m = m;
        a.style.zIndex = shown - i;
        stack.appendChild(a);
      });
      b.appendChild(stack);
      if (list.length > shown) {
        var more = document.createElement('span');
        more.className = 'more';
        more.textContent = '+' + (list.length - shown);
        b.appendChild(more);
      }
      if (list.length > 1) {
        var count = document.createElement('span');
        count.className = 'count';
        count.textContent = list.length;
        b.appendChild(count);
      }
      var label = document.createElement('span');
      label.className = 'pin-label';
      label.textContent = c.name;
      b.appendChild(label);
      var dot = document.createElement('span');
      dot.className = 'pin-dot';
      b.appendChild(dot);

      b.addEventListener('pointerenter', function () { lift(xy, list.length); });
      b.addEventListener('pointerleave', function () { if (current !== k) drop(); });
      b.addEventListener('focus', function () { lift(xy, list.length); });
      b.addEventListener('blur', function () { if (current !== k) drop(); });
      b.addEventListener('click', function () { current === k ? close() : open(k); });
      wrap.appendChild(b);
      if (k === current) { b.classList.add('on'); b.setAttribute('aria-expanded', 'true'); }
      pins[k] = { el: b, xy: xy, n: list.length };
    });
  }
  build();

  // Panel: city list, or one member's detail (desc + links).
  var title = document.getElementById('panel-title');
  var sub = document.getElementById('panel-sub');
  var listEl = document.getElementById('panel-list');
  var closeBtn = document.getElementById('panel-x');
  var info = document.getElementById('info');
  var infoTitle = document.getElementById('info-title');
  var infoSub = document.getElementById('info-sub');
  var detailEl = document.getElementById('info-body');
  var infoX = document.getElementById('info-x');
  var infoAv = document.getElementById('info-av');
  var infoKicker = document.getElementById('info-kicker');
  var infoBack = document.getElementById('info-back');
  var infoBackTo = document.getElementById('info-back-to');
  // Phones: city list is a bottom sheet; the detail covers it exactly, with a back arrow.
  var SHEET = matchMedia('(max-width: 700px)');
  var PIN_ICO = '<svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg>';
  var current = null, sel = null, hideTimer, infoTimer, night = null;

  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

  var LINK_LABEL = { website: 'Website', x: 'X', github: 'GitHub', telegram: 'Telegram', discord: 'Discord', linkedin: 'LinkedIn', docs: 'Docs' };
  function real(u) { return u && u !== '#'; }
  function links(m) {
    var out = [], l = m.links || {};
    if (real(m.url) && !l.website) out.push(['website', m.url]);
    Object.keys(l).forEach(function (k) { if (real(l[k])) out.push([k, l[k]]); });
    return out;
  }
  function host(u) {
    try { var h = new URL(u, location.href); return (h.hostname.replace(/^www\./, '') + h.pathname).replace(/\/$/, ''); }
    catch (e) { return u; }
  }

  function render() {
    var list = visible(current);
    listEl.textContent = '';
    list.forEach(function (m) {
      var li = document.createElement('li');
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'card';
      card.appendChild(avatar(m));
      var txt = document.createElement('span');
      txt.className = 'card-txt';
      var name = document.createElement('b');
      name.textContent = m.name;
      txt.appendChild(name);
      if (m.tagline) {
        var tag = document.createElement('small');
        tag.textContent = m.tagline;
        txt.appendChild(tag);
      }
      card.appendChild(txt);
      var kind = document.createElement('span');
      kind.className = 'kind';
      kind.textContent = m.type === 'project' ? 'Project' : 'Builder';
      card.appendChild(kind);
      card.addEventListener('click', function () { show(m); });
      li.appendChild(card);
      listEl.appendChild(li);
    });
  }

  function head() {
    var list = visible(current);
    var ppl = list.filter(function (m) { return m.type === 'person'; }).length;
    title.textContent = cities[current].name;
    sub.textContent = mode === 'all'
      ? plural(ppl, 'builder', 'builders') + ' · ' + plural(list.length - ppl, 'project', 'projects')
      : noun(list.length);
  }

  function renderDetail(m) {
    detailEl.textContent = '';
    if (m.desc) {
      var d = document.createElement('p');
      d.className = 'det-desc';
      d.textContent = m.desc;
      detailEl.appendChild(d);
    }

    var ls = links(m);
    var h = document.createElement('h3');
    h.className = 'det-h';
    h.textContent = 'Links';
    detailEl.appendChild(h);
    if (!ls.length) {
      var none = document.createElement('p');
      none.className = 'det-none';
      none.textContent = 'No links yet.';
      detailEl.appendChild(none);
      return;
    }
    var ul = document.createElement('ul');
    ul.className = 'det-links';
    ls.forEach(function (e) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = e[1];
      if (/^https?:/.test(e[1])) { a.target = '_blank'; a.rel = 'noopener'; }
      var lb = document.createElement('b');
      lb.textContent = LINK_LABEL[e[0]] || e[0];
      var hs = document.createElement('small');
      hs.textContent = host(e[1]);
      a.appendChild(lb);
      a.appendChild(hs);
      a.insertAdjacentHTML('beforeend', '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7"></path><path d="M8 7h9v9"></path></svg>');
      li.appendChild(a);
      ul.appendChild(li);
    });
    detailEl.appendChild(ul);
  }

  function slideIn(el) {
    el.hidden = false;
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('open'); }); });
  }
  function slideOut(el) {
    el.classList.remove('open');
    return setTimeout(function () { el.hidden = true; }, 350);
  }
  function quiet() {
    if (night) night.end();
    if (spot) spot.hold();
  }
  function idle() {
    if (!current && !sel && spot) spot.go();
  }

  // Member detail: left drawer (city list stays open on the right).
  var opener = null;
  function show(m) {
    if (!sel) opener = document.activeElement;
    sel = m;
    infoTitle.textContent = m.name;
    infoSub.textContent = m.tagline || '';
    infoAv.textContent = '';
    infoAv.appendChild(avatar(m));
    infoKicker.textContent = m.type === 'project' ? 'Project' : 'Builder';
    if (cities[m.city]) {
      var c = document.createElement('span');
      c.className = 'info-city';
      c.innerHTML = PIN_ICO;
      c.appendChild(document.createTextNode(cities[m.city].name));
      infoKicker.appendChild(c);
    }
    renderDetail(m);
    detailEl.scrollTop = 0;
    quiet();
    clearTimeout(infoTimer);
    var stack = SHEET.matches && !!current;
    info.classList.toggle('stacked', stack);
    infoBack.hidden = !stack;
    info.style.top = stack ? panel.getBoundingClientRect().top + 'px' : '';
    if (stack) {
      infoBackTo.textContent = cities[current] ? cities[current].name : 'Back';
      infoBack.setAttribute('aria-label', 'Back to ' + infoBackTo.textContent);
    }
    slideIn(info);
    (stack ? infoBack : infoX).focus({ preventScroll: true });
  }

  function closeInfo() {
    if (!sel) return;
    sel = null;
    idle();
    infoTimer = slideOut(info);
    if (info.contains(document.activeElement) && opener && document.contains(opener)) opener.focus({ preventScroll: true });
    opener = null;
  }

  function unpin() {
    if (current && pins[current]) {
      pins[current].el.classList.remove('on');
      pins[current].el.setAttribute('aria-expanded', 'false');
    }
    current = null;
    drop();
  }

  function open(k) {
    unpin();
    current = k;
    head();
    render();
    listEl.scrollTop = 0;
    pins[k].el.classList.add('on');
    pins[k].el.setAttribute('aria-expanded', 'true');
    lift(pins[k].xy, pins[k].n);
    quiet();
    clearTimeout(hideTimer);
    slideIn(panel);
  }

  function close() {
    if (!current) return;
    var pin = pins[current] && pins[current].el;
    unpin();
    idle();
    hideTimer = slideOut(panel);
    if (pin && panel.contains(document.activeElement)) pin.focus();
  }

  function closeAll() { closeInfo(); close(); }
  // Events section closes the map drawers when the user scrolls down to it.
  window.closeMapPanels = closeAll;

  closeBtn.addEventListener('click', close);
  infoX.addEventListener('click', closeInfo);
  infoBack.addEventListener('click', closeInfo);
  addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    sel ? closeInfo() : close();
  });
  document.addEventListener('pointerdown', function (e) {
    var t = e.target;
    if (sel && !info.contains(t) && !t.closest('.card, .spot')) closeInfo();
    if (current && !panel.contains(t) && !info.contains(t) && !t.closest('.pin, .mode, .spot')) close();
  });

  // Builders / Projects switch.
  var modeEl = document.getElementById('mode');
  function syncMode() {
    if (!modeEl) return;
    modeEl.querySelectorAll('button').forEach(function (x) {
      x.setAttribute('aria-pressed', String(x.dataset.m === mode));
    });
    modeEl.dataset.m = mode;
  }
  syncMode();
  if (modeEl) modeEl.addEventListener('click', function (e) {
    var t = e.target.closest('button');
    if (t) setMode(t.dataset.m);
  });
  PHONE.addEventListener('change', function (m) { if (m.matches) setMode('all'); });
  function setMode(m) {
    if (m === mode) return;
    mode = m;
    syncMode();
    drop();
    build();
    if (current) {
      if (!pins[current]) close();
      else {
        lift(pins[current].xy, pins[current].n);
        head(); render();
      }
    }
    if (night) night.redraw();
    spot.next();
  }

  // Spotlight: every 5s a floating card features one member (All/Projects: projects, Builders: builders).
  var spot = (function () {
    var hero = document.querySelector('.hero');
    var DUR = 5000;
    var card = document.createElement('button');
    card.type = 'button';
    card.className = 'spot';
    card.innerHTML = '<small class="spot-kind"></small><span class="spot-main"><span class="spot-av"></span><span class="spot-txt"><b></b><span class="spot-tag"></span></span></span><span class="spot-foot" aria-hidden="true">More info <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"></path><path d="M13 6l6 6-6 6"></path></svg><span class="spot-track"><span class="spot-bar"></span></span></span>';
    hero.appendChild(card);
    if (window.ResizeObserver && window.fitHero) new ResizeObserver(window.fitHero).observe(card);
    var avEl = card.querySelector('.spot-av');
    var kindEl = card.querySelector('.spot-kind');
    var nameEl = card.querySelector('b');
    var tagEl = card.querySelector('.spot-tag');
    var bar = card.querySelector('.spot-bar');
    var queue = [], shown = null, timer = null, left = DUR, started = 0, paused = false, swapT;

    function pool() {
      var t = mode === 'person' ? 'person' : 'project';
      return members.filter(function (m) { return m.type === t && cities[m.city]; });
    }
    function pick() {
      if (!queue.length || queue[0].type !== (mode === 'person' ? 'person' : 'project')) {
        queue = pool().sort(function () { return Math.random() - .5; });
        // Don't repeat the one just shown.
        if (queue.length > 1 && queue[0] === shown) queue.push(queue.shift());
      }
      return queue.shift();
    }
    // On the map: the member jumps to the front of its city's avatar stack and the bubble grows.
    var lit = null;
    function restore(el) {
      var st = el.querySelector('.stack');
      if (!st || !st._orig) return;
      [].slice.call(st.querySelectorAll('.added')).forEach(function (a) { a.remove(); });
      st._orig.forEach(function (a, i) {
        a.classList.remove('lead', 'bumped');
        a.style.zIndex = st._orig.length - i;
        st.appendChild(a);
      });
    }
    function lead(el, m) {
      var st = el.querySelector('.stack');
      if (!st) return;
      if (!st._orig) st._orig = [].slice.call(st.children);
      restore(el);
      var a = st._orig.filter(function (x) { return x._m === m; })[0];
      if (!a) {
        // Not in the visible stack: swap in for the last one (count stays right).
        a = avatar(m);
        a.classList.add('added');
        st._orig[st._orig.length - 1].classList.add('bumped');
      }
      st.insertBefore(a, st.firstChild);
      var vis = [].slice.call(st.children);
      vis.forEach(function (x, i) { x.style.zIndex = vis.length - i; });
      a.classList.remove('lead');
      a.offsetWidth;
      a.classList.add('lead');
    }
    function mark(on) {
      var p = on && shown && pins[shown.city];
      if (lit && (!p || p.el !== lit)) {
        lit.classList.remove('spotlit');
        restore(lit);
      }
      lit = p ? p.el : null;
      if (!p) return;
      lit.classList.add('spotlit');
      lead(lit, shown);
    }
    function fill(m) {
      avEl.textContent = '';
      avEl.appendChild(avatar(m));
      kindEl.textContent = m.type === 'project' ? 'Featured project' : 'Featured builder';
      nameEl.textContent = m.name;
      tagEl.textContent = m.tagline || '';
      card.setAttribute('aria-label', kindEl.textContent + ': ' + m.name + (m.tagline ? ', ' + m.tagline : ''));
    }
    function schedule(ms) {
      clearTimeout(timer);
      left = ms;
      started = Date.now();
      timer = setTimeout(next, ms);
    }
    var stopped = false;
    function next() {
      if (stopped) return;
      var m = pick();
      if (!m) { card.classList.remove('in'); mark(false); return; }
      card.classList.remove('in');
      clearTimeout(swapT);
      swapT = setTimeout(function () {
        shown = m;
        fill(m);
        // Restart the progress bar.
        bar.style.animation = 'none';
        bar.offsetWidth;
        bar.style.animation = '';
        card.classList.add('in');
        mark(true);
        var p = pins[m.city];
        if (p && window.VOX && VOX.wave) VOX.wave(p.xy[0], p.xy[1]);
      }, shown ? 320 : 0);
      schedule(DUR + (shown ? 320 : 0));
    }
    function pause() {
      if (paused) return;
      paused = true;
      clearTimeout(timer);
      left = Math.max(400, left - (Date.now() - started));
      card.classList.add('hold');
    }
    function resume() {
      if (!paused || stopped) return;
      paused = false;
      card.classList.remove('hold');
      schedule(left);
    }
    card.addEventListener('pointerenter', pause);
    card.addEventListener('pointerleave', resume);
    card.addEventListener('focus', pause);
    card.addEventListener('blur', resume);
    card.addEventListener('click', function () { if (shown) show(shown); });
    document.addEventListener('visibilitychange', function () { document.hidden ? pause() : resume(); });
    // Pins get rebuilt on mode change: re-mark after.
    return {
      next: function () { clearTimeout(timer); paused = false; card.classList.remove('hold'); next(); },
      start: function () { setTimeout(next, 900); },
      // Night view: hide the card and un-feature the pin until it ends.
      stop: function () {
        stopped = true;
        clearTimeout(timer);
        clearTimeout(swapT);
        paused = false;
        card.classList.remove('in', 'hold');
        mark(false);
      },
      // A panel is open: the card stays visible, just stops rotating (and un-features the pin).
      hold: function () {
        if (stopped) return;
        stopped = true;
        clearTimeout(timer);
        paused = false;
        card.classList.add('hold');
        mark(false);
      },
      go: function () {
        if (!stopped) return;
        stopped = false;
        clearTimeout(timer);
        card.classList.remove('hold');
        if (shown && card.classList.contains('in')) {
          mark(true);
          bar.style.animation = 'none';
          bar.offsetWidth;
          bar.style.animation = '';
          schedule(DUR);
        }
        else timer = setTimeout(next, 600);
      }
    };
  })();
  spot.start();

  // Night (via switch): the map goes dark and members show as lights; denser cities glow brighter.
  night = (function () {
    var hero = document.querySelector('.hero');
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var FADE = 2200;
    var dusk = document.createElement('div');
    dusk.className = 'dusk';
    var cv = document.createElement('canvas');
    cv.className = 'lights';
    cv.setAttribute('aria-hidden', 'true');
    wrap.parentNode.insertBefore(dusk, wrap);
    wrap.parentNode.insertBefore(cv, wrap);

    var base = document.createElement('canvas');
    var on = false, raf = 0, stopT, dots = [], k = 1, t0 = 0;

    // Soft warm glow under each lit square.
    var GLOW = (function () {
      var s = document.createElement('canvas');
      s.width = s.height = 64;
      var g = s.getContext('2d');
      var rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      rg.addColorStop(0, 'rgba(255,200,110,.9)');
      rg.addColorStop(.35, 'rgba(255,170,70,.25)');
      rg.addColorStop(1, 'rgba(255,150,60,0)');
      g.fillStyle = rg;
      g.fillRect(0, 0, 64, 64);
      return s;
    })();
    // Projects: pale cream, builders: amber. Two shades each so it reads like windows.
    var LIT = { project: ['#fff3c4', '#ffe08a'], person: ['#f7b54a', '#ec9a3a'] };

    function hash(s) {
      var h = 2166136261;
      for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
      return (h >>> 0) / 4294967296;
    }

    // Country outlines only: trace cell edges with no neighbour (state border) or a neighbour
    // from the other country (CZ/SK border). Country: east of the real CZ/SK border (approx lon/lat, Devín →
    // Morava → Hrčava tri-point), closed off far to the east/south.
    var STEP = 9;
    var SK = [[16.97, 48.0], [16.95, 48.17], [16.84, 48.40], [16.88, 48.55], [16.94, 48.61], [17.10, 48.82], [17.20, 48.87], [17.40, 48.84], [17.55, 48.89], [17.70, 48.90],
      [17.88, 48.98], [18.00, 49.07], [18.13, 49.21], [18.25, 49.30], [18.40, 49.37], [18.55, 49.48], [18.85, 49.52],
      [18.85, 52], [30, 52], [30, 40], [16.97, 40]].map(function (p) { return project({ lon: p[0], lat: p[1] }); });
    function isSK(x, y) {
      var r = false;
      for (var i = 0, j = SK.length - 1; i < SK.length; j = i++) {
        var a = SK[i], b = SK[j];
        if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) r = !r;
      }
      return r;
    }
    function outline(g) {
      var grid = {};
      cells.forEach(function (c) {
        grid[Math.round(c[0] / STEP) + ',' + Math.round(c[1] / STEP)] = isSK(c[0] + 3.9, c[1] + 3.9) ? 2 : 1;
      });
      var paths = { 1: new Path2D(), 2: new Path2D(), 3: new Path2D() };
      var SIDES = [[0, -1, 0, 0, 1, 0], [1, 0, 1, 0, 1, 1], [0, 1, 0, 1, 1, 1], [-1, 0, 0, 0, 0, 1]];
      cells.forEach(function (c) {
        var gx = Math.round(c[0] / STEP), gy = Math.round(c[1] / STEP);
        var me = grid[gx + ',' + gy];
        var x = c[0] - .6, y = c[1] - .6;
        SIDES.forEach(function (s) {
          var nb = grid[(gx + s[0]) + ',' + (gy + s[1])];
          if (nb === me) return;
          if (nb && me === 2) return; // shared border: draw once
          var p = paths[nb ? 3 : me];
          p.moveTo(x + s[2] * STEP, y + s[3] * STEP);
          p.lineTo(x + s[4] * STEP, y + s[5] * STEP);
        });
      });
      g.lineWidth = 1.4;
      g.lineCap = 'square';
      [[1, 'rgba(90,170,255,.75)'], [2, 'rgba(255,90,160,.75)'], [3, 'rgba(200,150,255,.55)']].forEach(function (o) {
        g.strokeStyle = o[1];
        g.shadowColor = o[1];
        g.shadowBlur = 6 * k;
        g.stroke(paths[o[0]]);
      });
      g.shadowBlur = 0;
    }
    function sq(g, x, y) {
      g.beginPath();
      if (g.roundRect) g.roundRect(x, y, 7.8, 7.8, 1.2);
      else g.rect(x, y, 7.8, 7.8);
      g.fill();
    }

    // Static layer: the whole map in night tones. Then one lit square per member, clustered
    // around its city (nearest cells first, jittered), so busier cities light up bigger patches.
    function paint() {
      var r = cv.getBoundingClientRect();
      if (!r.width) return;
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = base.width = Math.round(r.width * dpr);
      cv.height = base.height = Math.round(r.height * dpr);
      k = base.width / W;
      var g = base.getContext('2d');
      g.setTransform(k, 0, 0, k, 0, 0);
      g.clearRect(0, 0, W, H);
      outline(g);

      var taken = {};
      dots = [];
      Object.keys(byCity).forEach(function (ck) {
        var list = visible(ck);
        if (!list.length) return;
        var xy = project(cities[ck]);
        var near = [];
        for (var i = 0; i < cells.length; i++) {
          var dx = cells[i][0] + 3.9 - xy[0], dy = cells[i][1] + 3.9 - xy[1];
          var d = Math.sqrt(dx * dx + dy * dy);
          if (d < 90) near.push([d * (.25 + 1.6 * hash(ck + i) * hash(ck + '/' + i)), i]);
        }
        near.sort(function (a, b) { return a[0] - b[0]; });
        var j = 0;
        list.forEach(function (m) {
          while (j < near.length && taken[near[j][1]]) j++;
          if (j >= near.length) return;
          var i = near[j++][1];
          taken[i] = 1;
          var h = hash(m.name);
          dots.push({
            x: cells[i][0], y: cells[i][1],
            col: (LIT[m.type] || LIT.person)[h < .5 ? 0 : 1],
            at: 700 + hash(m.name + '@') * 1800,
            ph: h * 6.28,
            sp: .001 + hash(m.name + '^') * .002
          });
        });
      });
    }

    function frame(t) {
      var c = cv.getContext('2d');
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalCompositeOperation = 'source-over';
      c.globalAlpha = 1;
      c.clearRect(0, 0, cv.width, cv.height);
      c.drawImage(base, 0, 0);
      c.setTransform(k, 0, 0, k, 0, 0);
      var el = t - t0;
      // Lights switch on one by one, then flicker gently.
      dots.forEach(function (d) {
        var a = reduce ? 1 : Math.max(0, Math.min(1, (el - d.at) / 250));
        if (!a) return;
        d.a = a * (reduce ? 1 : .88 + .12 * Math.sin(t * d.sp + d.ph));
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = d.a * .45;
        c.drawImage(GLOW, d.x - 10, d.y - 10, 27.8, 27.8);
      });
      c.globalCompositeOperation = 'source-over';
      dots.forEach(function (d) {
        if (!d.a) return;
        c.globalAlpha = d.a;
        c.fillStyle = d.col;
        sq(c, d.x, d.y);
      });
      raf = reduce ? 0 : requestAnimationFrame(frame);
    }

    // Night only via the bulb; stays until switched off.
    var sw = document.getElementById('night-switch');
    function start() {
      closeAll();
      on = true;
      if (sw) sw.setAttribute('aria-pressed', 'true');
      clearTimeout(stopT);
      t0 = performance.now();
      paint();
      cancelAnimationFrame(raf);
      frame(performance.now());
      spot.stop();
      drop();
      hero.classList.add('night');
      if (said) said(true);
    }
    function end() {
      if (!on) return;
      on = false;
      if (sw) sw.setAttribute('aria-pressed', 'false');
      hero.classList.remove('night');
      if (!current && !sel) spot.go();
      stopT = setTimeout(function () { cancelAnimationFrame(raf); raf = 0; }, FADE);
      if (said) said(false);
    }

    function toggle() { on ? end() : start(); }
    if (sw) bulb(sw, toggle, reduce);
    // gn / gm: lights off / on, with a tug on the bulb cord as feedback.
    var said = chat(function () { return on; }, function (night) {
      if (night === on || (night && PHONE.matches)) return;
      night ? start() : end();
      if (sw && !reduce) { sw.classList.remove('tug'); sw.offsetWidth; sw.classList.add('tug'); }
    });
    // No night on phones: switch it off if the screen becomes phone-sized (rotate / resize).
    PHONE.addEventListener('change', function (m) { if (m.matches) end(); });
    if (window.ResizeObserver) new ResizeObserver(function () { if (on) { paint(); if (!raf) frame(performance.now()); } }).observe(cv);

    return {
      end: end,
      redraw: function () { if (on) { paint(); if (!raf) frame(performance.now()); } }
    };
  })();

  // gn / gm easter egg: a message box beside the bulb (or, with a keyboard, just type it anywhere).
  // The hint lives in the placeholder. Returns a notifier so it updates however the lights change.
  function chat(isOn, set) {
    var form = document.getElementById('gn');
    var input = document.getElementById('gn-in');
    var bar = form && form.querySelector('.gn-bar');
    if (!form || !input) return function () {};
    var nopeT, typeT, shown = false;
    var still = matchMedia('(prefers-reduced-motion: reduce)');

    function text() { return isOn() ? 'zzz… say gm here' : 'psst… say gn here'; }

    // Typewriter hint in the placeholder (type, blink caret, retype) so it reads as "type here".
    // Static while focused or with reduced motion.
    function typeOut(t) {
      clearTimeout(typeT);
      if (still.matches || document.activeElement === input || input.value) { input.placeholder = t; return; }
      var i = 0, b = 0;
      (function step() {
        if (i < t.length) { input.placeholder = t.slice(0, ++i) + '|'; typeT = setTimeout(step, 70 + Math.random() * 60); }
        else if (b < 8) { input.placeholder = t + (b++ % 2 ? '|' : ''); typeT = setTimeout(step, 450); }
        else { i = b = 0; input.placeholder = '|'; typeT = setTimeout(step, 500); }
      })();
    }

    function hint() {
      clearTimeout(nopeT);
      nopeT = 0;
      typeOut(text());
    }

    input.addEventListener('focus', function () {
      form.classList.add('used');
      clearTimeout(typeT);
      if (!nopeT) input.placeholder = text();
    });
    input.addEventListener('blur', function () { if (shown && !nopeT) hint(); });

    // Under the bulb: shorten the cord if it would hit the bottom bar, nudge left if it would leave the screen.
    var hang = form.parentNode, foot = document.querySelector('.bar.bottom');
    function place() {
      hang.style.removeProperty('--cl');
      form.style.removeProperty('--gn-dx');
      var r = form.getBoundingClientRect();
      if (foot && getComputedStyle(foot).display !== 'none') {
        var over = r.top + bar.offsetHeight + 12 - foot.getBoundingClientRect().top;
        if (over > 0) {
          var cl = parseFloat(getComputedStyle(hang).getPropertyValue('--cl')) || 64;
          hang.style.setProperty('--cl', Math.max(12, cl - over) + 'px');
        }
      }
      var hr = hang.getBoundingClientRect();
      var cx = hr.left + hr.width * parseFloat(getComputedStyle(hang).getPropertyValue('--ax')) / 100;
      var right = cx + form.offsetWidth / 2, max = document.documentElement.clientWidth - 12;
      if (right > max) form.style.setProperty('--gn-dx', (max - right) + 'px');
    }
    place();
    if (window.ResizeObserver) new ResizeObserver(place).observe(document.querySelector('.hero'));
    else addEventListener('resize', place);

    setTimeout(function () {
      hint();
      shown = true;
      form.classList.add('show');
    }, 3200);

    function word(w) {
      w = w.trim().toLowerCase().replace(/[^a-z]/g, '');
      if (w === 'gn') { set(true); return true; }
      if (w === 'gm') { set(false); return true; }
      return false;
    }

    form.addEventListener('animationend', function (e) { if (e.target === bar) bar.classList.remove('no'); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = input.value.trim();
      if (!v) return;
      input.value = '';
      if (word(v)) return; // keep focus: gm right after gn
      clearTimeout(typeT);
      input.placeholder = 'Hmm… try ' + (isOn() ? 'gm' : 'gn');
      clearTimeout(nopeT);
      nopeT = setTimeout(function () { nopeT = 0; hint(); }, 2200);
      bar.classList.remove('no');
      bar.offsetWidth;
      bar.classList.add('no');
    });

    var buf = '';
    addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey || !e.key || e.key.length !== 1) return;
      if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
      buf = (buf + e.key.toLowerCase()).slice(-2);
      if (word(buf)) buf = '';
    });

    return function () { if (shown) hint(); };
  }

  // Pull-cord bulb: drag the bulb down (rubber-band) and let go past the trip point, or just tap it.
  // Swings when the cursor brushes past; one swing shortly after load as a hint.
  function bulb(el, toggle, reduce) {
    var MAX = 46, TAP = 5, SWING = 60;
    var y0 = null, x0 = 0, pulled = 0, moved = 0, down = 0, id = null;
    var hang = el.querySelector('.bulb-hang'), px = 0, py = 0;
    var rot = 0, vel = 0, raf = 0;
    function pull(v) { el.style.setProperty('--pull', v + 'px'); }
    function tilt(a) { rot = a; el.style.setProperty('--rot', a.toFixed(2) + 'deg'); }
    function play(cls) {
      if (reduce) return;
      el.classList.remove(cls);
      el.offsetWidth;
      el.classList.add(cls);
    }
    // Damped pendulum back to rest after a side drag.
    function swing() {
      cancelAnimationFrame(raf);
      if (reduce) { tilt(0); return; }
      var last = performance.now();
      (function step(t) {
        var dt = Math.min(.032, (t - last) / 1000);
        last = t;
        vel += (-60 * rot - 2.2 * vel) * dt;
        tilt(rot + vel * dt);
        if (Math.abs(rot) < .05 && Math.abs(vel) < .5) { tilt(0); vel = 0; raf = 0; return; }
        raf = requestAnimationFrame(step);
      })(last);
    }
    el.addEventListener('animationend', function (e) {
      if (e.animationName === 'bulb-sway') el.classList.remove('sway');
      if (e.animationName === 'bulb-tug') el.classList.remove('tug');
    });
    el.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      cancelAnimationFrame(raf);
      tilt(0);
      vel = 0;
      el.classList.remove('sway');
      var r = hang.getBoundingClientRect();
      px = r.left + r.width / 2;
      py = r.top;
      y0 = e.clientY;
      x0 = e.clientX;
      id = e.pointerId;
      pulled = moved = down = 0;
      el.setPointerCapture(id);
      el.classList.add('drag');
    });
    // Listen on window too: if capture gets dropped, the bulb must still let go (never stay stuck to the cursor).
    addEventListener('pointermove', function (e) {
      if (y0 == null || e.pointerId !== id) return;
      if (!e.buttons) { release(true); return; }
      moved = Math.max(moved, Math.abs(e.clientX - x0), Math.abs(e.clientY - y0));
      var d = Math.max(0, e.clientY - y0);
      down = Math.max(down, d);
      // Ignore tiny jitter so a plain click never tilts or stretches it.
      if (moved < TAP) return;
      pulled = MAX * (1 - Math.exp(-d / MAX));
      pull(pulled);
      // Side drag: hang follows the pointer around the cord's top, rubber-banded past SWING degrees.
      var a = Math.atan2(x0 - px, y0 - py) - Math.atan2(e.clientX - px, Math.max(1, e.clientY - py));
      a = a * 180 / Math.PI;
      tilt(SWING * Math.tanh(a / SWING));
    });
    function release(fire) {
      if (y0 == null) return;
      y0 = null;
      if (el.hasPointerCapture && el.hasPointerCapture(id)) el.releasePointerCapture(id);
      el.classList.remove('drag');
      pull(0);
      swing();
      // Mouse/touch shouldn't leave focus on the bulb (typing gn/gm after would draw its focus ring).
      el.blur();
      if (!fire) return;
      // Any tap or pull with a downward component switches; only a purely sideways swing doesn't.
      if (moved < TAP) { play('tug'); toggle(); }
      else if (down >= TAP) toggle();
    }
    addEventListener('pointerup', function (e) { if (e.pointerId === id) release(true); });
    addEventListener('pointercancel', function (e) { if (e.pointerId === id) release(false); });
    addEventListener('blur', function () { release(false); });
    // Pointer clicks are handled above; keyboard (Enter/Space) clicks have detail 0.
    el.addEventListener('click', function (e) { if (e.detail === 0) { play('tug'); toggle(); } });

    if (reduce) return;
    var svg = el.querySelector('svg');
    document.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch' || y0 != null || raf || el.classList.contains('sway')) return;
      var r = svg.getBoundingClientRect();
      var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      if (dx * dx + dy * dy > 70 * 70 || !e.movementX) return;
      el.style.setProperty('--dir', e.movementX > 0 ? 1 : -1);
      play('sway');
    });
    setTimeout(function () { el.style.setProperty('--dir', 1); play('sway'); }, 2500);
  }
})();
