/* Murdoku — board, interaction and bookkeeping. */
(function () {
  'use strict';

  var E = globalThis.MurdokuEngine;
  var LEVELS = globalThis.MURDOKU_LEVELS || [];
  var KEY = 'murdoku.v1';
  var AREA_HUES = [45, 152, 22, 200, 96, 326, 262, 8];
  var ICONS = globalThis.MURDOKU_ICONS || {};

  /* what the floor of a room is made of — the board should read as a plan,
     not a grid of coloured squares, so every room gets a surface */
  var FLOOR = {
    'Clearing': 'grass', 'Woods': 'grass', 'Orchard': 'grass',
    'Rose Garden': 'grass', 'Lakeshore': 'grass',
    'Terrace': 'stone', 'Sun Terrace': 'stone', 'Platform': 'stone',
    'Concourse': 'stone', 'Ticket Hall': 'stone', 'Courtyard': 'stone',
    'Vineyard': 'grass', 'Backlot': 'stone', 'Wagon Yard': 'grass', 'Ring': 'stone',
    'Herb Garden': 'grass', 'Cloister': 'stone', 'Beach': 'stone',
    'Promenade': 'deck', 'Observation Deck': 'deck',
    'Pool': 'water',
    'Deck': 'deck', 'Cabanas': 'deck'
  };
  var floorOf = function (name) { return FLOOR[name] || 'wood'; };

  var $ = function (s) { return document.querySelector(s); };
  var el = function (tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt != null) e.textContent = txt;
    return e;
  };
  var esc = function (s) { return s.replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); };
  var avatarHue = function (ci) { return (ci * 53 + 18) % 360; };
  var avatarColor = function (ci) { return 'hsl(' + avatarHue(ci) + ' 48% 42%)'; };
  var mmss = function (s) { return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  var cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };

  /* ───────── tooltips ─────────
     The browser's own title tooltip takes a second to show up and cannot be
     styled, which is no use on a board you sweep across. This one follows the
     pointer straight away. */
  var tipEl = null, tipFor = null;
  function tipShow(host, x, y) {
    if (!tipEl) { tipEl = el('div', 'tip'); document.body.appendChild(tipEl); }
    if (tipFor !== host) {
      tipEl.textContent = '';
      host.dataset.tip.split('\n').forEach(function (line, k) {
        tipEl.appendChild(el('span', k ? 'tip-sub' : null, line));
      });
      tipFor = host;
    }
    tipEl.classList.add('on');
    var w = tipEl.offsetWidth, h = tipEl.offsetHeight, pad = 10;
    var left = Math.min(Math.max(pad, x - w / 2), innerWidth - w - pad);
    var top = y - h - 14;
    if (top < pad) top = y + 22;
    tipEl.style.transform = 'translate(' + Math.round(left) + 'px,' + Math.round(top) + 'px)';
  }
  function tipHide() { if (tipEl) tipEl.classList.remove('on'); tipFor = null; }
  document.addEventListener('pointermove', function (ev) {
    if (ev.pointerType !== 'mouse') return;
    var host = ev.target.closest && ev.target.closest('[data-tip]');
    if (!host) return tipHide();
    tipShow(host, ev.clientX, ev.clientY);
  }, { passive: true });
  document.addEventListener('pointerdown', tipHide, { passive: true });
  addEventListener('scroll', tipHide, { passive: true, capture: true });
  addEventListener('blur', tipHide);

  /* ───────── storage ───────── */
  function loadStore() {
    try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; }
  }
  function saveStore(d) {
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { /* private mode */ }
  }
  var store = loadStore();
  store.done = store.done || {};
  /* a "solved" badge belongs to the case that was solved, not to whatever
     case later took over its slot in the file */
  LEVELS.forEach(function (lv) {
    var d = store.done[lv.id];
    if (d && d.sig !== fingerprint(lv)) delete store.done[lv.id];
  });
  store.boards = store.boards || {};

  /* ───────── theme ───────── */
  function setTheme(t) {
    document.documentElement.setAttribute('data-theme', t);
    store.theme = t; saveStore(store);
  }
  setTheme(store.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  $('#theme').onclick = function () {
    setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  };

  /* ───────── clue wording: bold the words that carry meaning ───────── */
  var KEYWORDS = ['alone with someone', 'alone with', 'alone', 'beside', 'not',
    'northeast', 'northwest', 'southeast', 'southwest', 'north', 'south', 'east', 'west',
    'corner', 'top row', 'bottom row', 'first column', 'last column',
    'the only person', 'sitting', 'standing', 'exactly', 'or',
    'a man', 'a woman', 'Nobody', 'No area', 'The Victim'];
  function decorate(level, text) {
    var terms = KEYWORDS.concat(level.areas).concat(level.chars.map(function (c) { return c.name; }));
    terms = terms.slice().sort(function (a, b) { return b.length - a.length; });
    var out = esc(text), done = [];
    terms.forEach(function (t) {
      if (!t || done.indexOf(t) >= 0) return;
      done.push(t);
      var re = new RegExp('(^|[^\\w<>])(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![\\w>])', 'g');
      out = out.replace(re, '$1<b>$2</b>');
    });
    return out;
  }

  /* ───────── case files ───────── */
  var filter = 'all';
  /* the card shows the crime scene itself — walls, floors and furniture —
     rather than a swatch of the room colours */
  function thumbFor(L) {
    var t = el('div', 'thumb'), n = L.n;
    t.style.gridTemplateColumns = 'repeat(' + n + ', 1fr)';
    for (var i = 0; i < n * n; i++) {
      var r = (i / n) | 0, c = i % n, a = L.areaOf[i];
      var cell = el('i');
      cell.style.setProperty('--h', AREA_HUES[a % AREA_HUES.length]);
      cell.dataset.floor = floorOf(L.areas[a]);
      var w = [];
      if (r === 0 || L.areaOf[i - n] !== a) w.push('inset 0 2px 0 0 var(--wall)');
      if (c === 0 || L.areaOf[i - 1] !== a) w.push('inset 2px 0 0 0 var(--wall)');
      if (r === n - 1 || L.areaOf[i + n] !== a) w.push('inset 0 -2px 0 0 var(--wall)');
      if (c === n - 1 || L.areaOf[i + 1] !== a) w.push('inset -2px 0 0 0 var(--wall)');
      if (w.length) cell.style.boxShadow = w.join(',');
      if (L.objects[i]) cell.innerHTML = ICONS[L.objects[i]] || '';
      t.appendChild(cell);
    }
    return t;
  }
  function renderMenu() {
    var wrap = $('#case-grid'); wrap.textContent = '';
    LEVELS.filter(function (L) { return filter === 'all' || L.difficulty === filter; })
      .forEach(function (L) {
        var b = el('button', 'case');
        b.appendChild(thumbFor(L));
        var m = el('div', 'meta');
        m.appendChild(el('h3', null, L.title));
        m.appendChild(el('p', null, L.blurb));
        var tags = el('div', 'tags');
        tags.appendChild(el('span', 'tag ' + L.difficulty, L.difficulty));
        tags.appendChild(el('span', 'tag', L.n + '×' + L.n));
        var d = store.done[L.id];
        if (d) tags.appendChild(el('span', 'tag done', 'solved ' + mmss(d.time)));
        m.appendChild(tags);
        b.appendChild(m);
        b.onclick = function () { openLevel(L.id); };
        wrap.appendChild(b);
      });
  }
  (function buildFilters() {
    var f = $('#filters');
    [['all', 'All cases'], ['easy', 'Easy'], ['medium', 'Medium'],
     ['hard', 'Hard'], ['expert', 'Expert']].forEach(function (p) {
      var b = el('button', null, p[1]);
      b.setAttribute('aria-pressed', String(filter === p[0]));
      b.onclick = function () {
        filter = p[0];
        [].forEach.call(f.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        renderMenu();
      };
      f.appendChild(b);
    });
  })();

  /* ───────── a game in progress ───────── */
  var L = null, st = null, cells = [], timer = null;

  function blank() {
    var N = L.n * L.n;
    return {
      seat: new Array(N).fill(-1),
      notes: Array.from({ length: N }, function () { return []; }),
      ruled: new Array(N).fill(false),
      sel: -1, mode: 'place', elapsed: 0, hints: 0, undo: []
    };
  }
  /* identifies a case's contents, so a board saved before the levels were
     regenerated is dropped rather than restored onto a different crime scene */
  function fingerprint(level) {
    var src = level.areaOf.join(',') + '|' + level.objects.join(',') + '|' +
      level.clues.map(function (c) { return c.text; }).join('|');
    var h = 5381;
    for (var i = 0; i < src.length; i++) h = ((h * 33) ^ src.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }

  function snapshot() {
    st.undo.push(JSON.stringify({ seat: st.seat, notes: st.notes, ruled: st.ruled }));
    if (st.undo.length > 250) st.undo.shift();
    $('#undo').disabled = false;
  }
  function persist() {
    store.boards[L.id] = { sig: fingerprint(L), seat: st.seat, notes: st.notes, ruled: st.ruled, elapsed: st.elapsed, hints: st.hints };
    saveStore(store);
  }

  function openLevel(id) {
    L = LEVELS.find(function (x) { return x.id === id; });
    if (!L) return showMenu();
    st = blank();
    var saved = store.boards[id];
    if (saved && saved.sig === fingerprint(L) && saved.seat && saved.seat.length === L.n * L.n) {
      st.seat = saved.seat.slice();
      st.notes = saved.notes.map(function (a) { return a.slice(); });
      st.ruled = saved.ruled.slice();
      st.elapsed = saved.elapsed || 0;
      st.hints = saved.hints || 0;
    }
    location.hash = id;
    $('#menu').hidden = true; $('#game').hidden = false;
    $('#back').hidden = false; $('#clock').hidden = false;
    $('#case-title').textContent = L.title;
    $('#case-size').textContent = L.difficulty + ' · ' + L.n + '×' + L.n;
    litClue = -1;
    buildGrid(); buildSuspects(); buildGeneral(); clearReason();
    setMode('place'); paint(); startClock();
    say('');
  }
  function showMenu() {
    stopClock(); if (L) persist();
    L = null; location.hash = '';
    $('#menu').hidden = false; $('#game').hidden = true;
    $('#back').hidden = true; $('#clock').hidden = true;
    $('#case-title').textContent = ''; $('#case-size').textContent = '';
    renderMenu();
  }
  $('#back').onclick = showMenu;

  function startClock() {
    stopClock();
    $('#clock').textContent = mmss(st.elapsed);
    timer = setInterval(function () {
      st.elapsed++; $('#clock').textContent = mmss(st.elapsed);
      if (st.elapsed % 10 === 0) persist();
    }, 1000);
  }
  function stopClock() { if (timer) clearInterval(timer); timer = null; }

  /* ───────── board ───────── */
  function buildGrid() {
    var g = $('#grid'), n = L.n, N = n * n;
    g.textContent = ''; g.style.setProperty('--n', n); cells = [];
    for (var i = 0; i < N; i++) {
      var r = (i / n) | 0, c = i % n, a = L.areaOf[i];
      var b = el('button', 'cell');
      b.dataset.i = i;
      b.style.setProperty('--h', AREA_HUES[a % AREA_HUES.length]);
      var w = [];
      if (r === 0 || L.areaOf[i - n] !== a) w.push('inset 0 3px 0 0 var(--wall)');
      if (r === n - 1 || L.areaOf[i + n] !== a) w.push('inset 0 -3px 0 0 var(--wall)');
      if (c === 0 || L.areaOf[i - 1] !== a) w.push('inset 3px 0 0 0 var(--wall)');
      if (c === n - 1 || L.areaOf[i + 1] !== a) w.push('inset -3px 0 0 0 var(--wall)');
      if (w.length) b.style.boxShadow = w.join(',');
      b.dataset.floor = floorOf(L.areas[a]);
      var o = L.objects[i], tip = L.areas[a] + '  \u00b7  ' + E.cellName(L, i);
      if (o) {
        var def = E.objDef(o);
        var art = el('span', 'obj');
        art.innerHTML = ICONS[o] || '';
        b.appendChild(art);
        // ask the engine, which knows a chair can be sat on and a tree cannot
        var sittable = E.occupiable(L, i);
        if (!sittable) b.classList.add('blocked');
        tip = cap(def.label) + '  \u00b7  ' + tip + '\n' +
          (sittable ? 'Someone can be here' : 'Nobody can stand here');
      }
      b.dataset.tip = tip;
      var ring = el('span', 'hold');
      ring.innerHTML = '<svg viewBox="0 0 36 36">' +
        '<circle class="track" cx="18" cy="18" r="15"/>' +
        '<circle class="fill" cx="18" cy="18" r="15"/></svg>';
      b.appendChild(ring);
      b.appendChild(el('span', 'spot'));
      b.appendChild(el('span', 'notes'));
      b.appendChild(el('span', 'ruled'));
      b.appendChild(el('span', 'seat'));
      cells.push(b); g.appendChild(b);
    }
    buildRuler();
    fitBoard();
    buildLabels();
  }

  /* A 12x12 will not fit the board column at the CSS clamp's top size on a
     narrower window, so the square size is measured rather than guessed. */
  function fitBoard() {
    var frame = $('#board-frame'), wrap = $('#board-wrap') || frame.parentNode;
    frame.style.removeProperty('--cell');
    var room = wrap.clientWidth - $('#ruler-rows').offsetWidth - 6;
    if (room <= 0) return;
    var now = parseFloat(getComputedStyle(frame).getPropertyValue('--cell')) || 56;
    var fit = Math.floor(room / L.n);
    if (fit < now) frame.style.setProperty('--cell', Math.max(22, fit) + 'px');
  }
  var fitTimer = null;
  window.addEventListener('resize', function () {
    if (!L) return;
    clearTimeout(fitTimer);
    fitTimer = setTimeout(function () { fitBoard(); buildLabels(); }, 120);
  });

  /* column letters across the top, row numbers down the side — hints name
     squares like B6, so the board has to show where B6 is */
  function buildRuler() {
    var n = L.n, cols = $('#ruler-cols'), rows = $('#ruler-rows');
    $('#board-frame').style.setProperty('--n', n);
    cols.textContent = ''; rows.textContent = '';
    for (var k = 0; k < n; k++) {
      cols.appendChild(el('span', null, E.colName(k)));
      rows.appendChild(el('span', null, String(k + 1)));
    }
  }

  /* Room names ride the bottom wall of their room, the way the printed plans
     do it, so they cover as little of the playable middle as possible. */
  function buildLabels() {
    var box = $('#labels'), grid = $('#grid'), n = L.n;
    // sit the name layer exactly over the playing area, inside the walls
    box.style.left = (grid.offsetLeft + grid.clientLeft) + 'px';
    box.style.top = (grid.offsetTop + grid.clientTop) + 'px';
    box.style.width = grid.clientWidth + 'px';
    box.style.height = grid.clientHeight + 'px';
    box.textContent = '';
    L.areas.forEach(function (name, a) {
      var row = -1, cols = [];
      for (var i = 0; i < n * n; i++) {
        if (L.areaOf[i] !== a) continue;
        var r = (i / n) | 0;
        if (r > row) { row = r; cols = []; }
        if (r === row) cols.push(i % n);
      }
      if (row < 0) return;
      var mid = (cols[0] + cols[cols.length - 1] + 1) / 2;
      var s = el('span', null, name);
      s.dataset.mid = mid;
      s.style.left = (mid / n * 100) + '%';
      s.style.top = ((row + 1) / n * 100) + '%';
      box.appendChild(s);
    });
    // nudge any name that would hang off the board back inside it
    requestAnimationFrame(function () {
      var w = box.clientWidth || 1;
      [].forEach.call(box.children, function (s) {
        var half = s.offsetWidth / 2 + 2;
        var x = (+s.dataset.mid) / n * w;
        s.style.left = Math.min(Math.max(half, x), w - half) + 'px';
      });
    });
  }

  function paint() {
    var n = L.n, on = litSet();
    for (var i = 0; i < n * n; i++) {
      var b = cells[i], ci = st.seat[i];
      var seat = b.querySelector('.seat'), notes = b.querySelector('.notes'), ruled = b.querySelector('.ruled');
      seat.textContent = '';
      if (ci >= 0) {
        var s = el('span', null, L.chars[ci].name[0]);
        s.style.setProperty('--av', avatarColor(ci));
        seat.appendChild(s);
      }
      notes.textContent = '';
      if (ci < 0) {
        st.notes[i].forEach(function (x) {
          // the selected suspect's marks grow, so you can pick their trail out
          var t = el('i', x === st.sel ? 'lit' : null, L.chars[x].name[0]);
          t.style.setProperty('--av', avatarColor(x));
          notes.appendChild(t);
        });
      }
      ruled.className = 'ruled' + ((ci < 0 && st.ruled[i]) ? ' on' : '');
      b.classList.remove('flag', 'wrong', 'right', 'checking');
      b.classList.toggle('spotted', !!(on && on[i]));
    }
    /* a whole room lit square by square is a wall of rings; past a handful
       the wash alone says it */
    $('#grid').classList.toggle('wide-spot', !!on && Object.keys(on).length > 12);
    var litNow = litClues();
    [].forEach.call(document.querySelectorAll('.cl'), function (tag) {
      tag.classList.toggle('on', litNow.indexOf(+tag.dataset.q) >= 0);
    });
    var seated = st.seat.filter(function (x) { return x >= 0; }).length;
    $('#submit').disabled = seated !== L.chars.length;
    $('#submit-note').textContent = seated === L.chars.length ? 'name the murderer' : 'place everyone first';
    $('#undo').disabled = !st.undo.length;
    [].forEach.call(document.querySelectorAll('.suspect'), function (card) {
      var ci = +card.dataset.ci;
      card.classList.toggle('seated', st.seat.indexOf(ci) >= 0);
      card.setAttribute('aria-pressed', String(st.sel === ci));
      card.classList.remove('broken', 'cleared', 'checking');
    });
    paintDock();
    persist();
  }

  /* ───────── a clue lights up what it names ─────────
     "She was beside a desk" is only useful once you can see where the desks
     are, so clicking the sentence marks them on the board. */
  var litClue = -1;
  function lightCells(cl) {
    var n = L.n, N = n * n, out = [], areas = null, i;
    function sweep(test) { for (i = 0; i < N; i++) if (test(i)) out.push(i); }
    switch (cl.t) {
      case 'besideObj': case 'onObj': case 'onlyOneOn': case 'onlyGenderOn':
      case 'objInAreaNotBeside': case 'someoneElseBesideObj':
      case 'countOn': case 'countBeside':
      case 'offsetSomeoneOn': case 'offsetSomeoneBeside':
        sweep(function (x) { return L.objects[x] === cl.obj; });
        break;
      case 'area': case 'alone': case 'aloneWithSomeone': case 'emptyArea':
      case 'countArea': case 'manAndWomanIn':
        areas = [cl.area]; break;
      case 'areaOr': case 'roleOnly': case 'roleMin':
        areas = cl.areas; break;
      case 'lineHasObj':
        sweep(function (x) { return L.objects[x] === cl.obj; });
        break;
      case 'besideTwo':
        sweep(function (x) { return cl.objs.indexOf(L.objects[x]) >= 0; });
        break;
      case 'row': sweep(function (x) { return ((x / n) | 0) === cl.r; }); break;
      case 'col': sweep(function (x) { return (x % n) === cl.c; }); break;
      case 'lineOneOf':
        sweep(function (x) {
          return cl.ks.indexOf(cl.axis === 'row' ? (x / n) | 0 : x % n) >= 0;
        });
        break;
      case 'sitting': sweep(function (x) { return !!L.objects[x] && E.occupiable(L, x); }); break;
      case 'corner':  sweep(E.isCorner.bind(null, L)); break;
      case 'noAreaWithOne': case 'noEmptyArea':
        areas = L.areas.map(function (_, a) { return a; }); break;
      default: break;
    }
    if (areas) sweep(function (x) { return areas.indexOf(L.areaOf[x]) >= 0; });
    // a clue that names somebody also points at wherever that person is sitting
    if (cl.other != null) {
      var at = st.seat.indexOf(cl.other);
      if (at >= 0 && out.indexOf(at) < 0) out.push(at);
    }
    return out;
  }
  /* Picking a suspect IS asking about their clue: one tap anywhere on the
     card selects them and lights every sentence on it. A general clue, which
     belongs to nobody, is lit by tapping it and takes over until dismissed. */
  function litClues() {
    if (litClue >= 0 && L.clues[litClue]) return [litClue];
    var out = [];
    if (st.sel >= 0) {
      L.clues.forEach(function (c, q) { if (c.who === st.sel) out.push(q); });
    }
    return out;
  }
  function litSet() {
    var on = {}, any = false;
    litClues().forEach(function (q) {
      lightCells(L.clues[q]).forEach(function (x) { on[x] = 1; any = true; });
    });
    return any ? on : null;
  }
  /* each sentence is its own chip so it can show that it is the one lit */
  function clueTags(host, list) {
    host.textContent = '';
    list.forEach(function (c) {
      var q = L.clues.indexOf(c);
      var tag = el('span', 'cl');
      tag.dataset.q = q;
      tag.innerHTML = decorate(L, c.text);
      if (lightCells(c).length) tag.classList.add('live');
      host.appendChild(tag);
      host.appendChild(document.createTextNode(' '));
    });
  }
  function toggleLit(q) { litClue = (litClue === q ? -1 : q); paint(); }

  /* ───────── suspect cards ───────── */
  function buildSuspects() {
    var wrap = $('#suspects'); wrap.textContent = '';
    var dock = $('#dock-who'); dock.textContent = '';
    // listed alphabetically, which puts the victim's V card last
    var order = L.chars.map(function (c, i) { return i; }).sort(function (x, y) {
      return L.chars[x].name < L.chars[y].name ? -1 : 1;
    });
    order.forEach(function (ci) {
      var ch = L.chars[ci];
      var card = el('button', 'suspect' + (ci === L.victim ? ' victim' : ''));
      card.dataset.ci = ci;
      var av = el('div', 'avatar', ci === L.victim ? '☠' : ch.name[0]);
      av.style.setProperty('--av', ci === L.victim ? '#3b3630' : avatarColor(ci));
      card.appendChild(av);
      var body = el('div');
      var nm = el('div', 'name');
      nm.appendChild(el('span', null, ch.name));
      nm.appendChild(el('span', 'pron', ch.g === 'f' ? 'she' : 'he'));
      body.appendChild(nm);
      var mine = L.clues.filter(function (c) { return c.who === ci; });
      var clue = el('div', 'clue');
      clueTags(clue, mine);
      body.appendChild(clue);
      card.appendChild(body);
      card.onclick = function () { pickSuspect(ci); };
      wrap.appendChild(card);

      var d = el('button', 'dock-av', ci === L.victim ? '☠' : ch.name[0]);
      d.dataset.ci = ci;
      d.setAttribute('aria-label', ch.name);
      d.style.setProperty('--av', ci === L.victim ? '#3b3630' : avatarColor(ci));
      d.onclick = function () { pickSuspect(ci); };
      dock.appendChild(d);
    });
  }
  /* the one thing a tap on a suspect does, wherever the tap landed: select
     them, and with that light their clue on the board */
  function pickSuspect(ci) {
    litClue = -1;
    st.sel = (st.sel === ci ? -1 : ci);
    if (st.sel >= 0 && st.mode !== 'place') setMode('place');
    paint();
  }
  function paintDock() {
    [].forEach.call(document.querySelectorAll('.dock-av'), function (d) {
      var ci = +d.dataset.ci;
      d.classList.toggle('seated', st.seat.indexOf(ci) >= 0);
      d.setAttribute('aria-pressed', String(st.sel === ci));
      d.classList.remove('broken', 'cleared');
    });
    var box = $('#dock-clue'); box.textContent = '';
    if (st.sel < 0) {
      box.textContent = 'Tap a suspect to read their clue, then press & hold a square to place them.';
      return;
    }
    box.appendChild(el('span', 'who', L.chars[st.sel].name));
    L.clues.forEach(function (c) {
      if (c.who !== st.sel) return;
      var t = el('span'); t.innerHTML = decorate(L, c.text);
      box.appendChild(t);
    });
  }
  function buildGeneral() {
    var gen = L.clues.filter(function (c) { return c.who == null; });
    $('#general-wrap').hidden = !gen.length;
    var ul = $('#general-clues'); ul.textContent = '';
    gen.forEach(function (c) {
      var li = el('li');
      clueTags(li, [c]);
      li.onclick = function () { toggleLit(L.clues.indexOf(c)); };
      ul.appendChild(li);
    });
  }

  /* ───────── mutations ───────── */
  function place(i, revealed) {
    if (cells[i].classList.contains('blocked')) return;
    if (st.sel < 0) { say('Pick a suspect first.', 'no'); return; }
    snapshot();
    var old = st.seat.indexOf(st.sel);
    if (old >= 0) st.seat[old] = -1;
    // once somebody is on the board, their own pencil marks have had their say
    var who = st.sel;
    st.notes = st.notes.map(function (ns) {
      return ns.filter(function (x) { return x !== who; });
    });
    st.seat[i] = st.sel; st.notes[i] = []; st.ruled[i] = false;
    if (shown && shown.who !== st.sel) clearReason();
    if ($('#autox').checked) {
      var n = L.n, r = (i / n) | 0, c = i % n;
      for (var k = 0; k < n; k++) {
        rule(r * n + k, i); rule(k * n + c, i);
      }
    }
    paint();
    if (revealed) cells[i].classList.add('revealed');
    say('');
  }
  /* crossing a square out also wipes the pencil marks on it — a square
     nobody can be on has no one left to note */
  function rule(at, except) {
    if (at === except || st.seat[at] >= 0) return;
    st.ruled[at] = true;
    st.notes[at] = [];
  }
  function clearCell(i) {
    snapshot();
    st.seat[i] = -1; st.notes[i] = []; st.ruled[i] = false;
    paint();
  }
  function toggleNote(i, force) {
    if (st.sel < 0 || st.seat[i] >= 0 || cells[i].classList.contains('blocked')) return null;
    var k = st.notes[i].indexOf(st.sel);
    var want = force == null ? k < 0 : force;
    if (want && k < 0) st.notes[i].push(st.sel);
    if (!want && k >= 0) st.notes[i].splice(k, 1);
    return want;
  }
  function toggleRuled(i, force) {
    if (st.seat[i] >= 0 || cells[i].classList.contains('blocked')) return null;
    var want = force == null ? !st.ruled[i] : force;
    st.ruled[i] = want;
    if (want) st.notes[i] = [];
    return want;
  }

  /* ───────── pointer handling ───────── */
  var down = -1, held = false, moved = false, paintVal = null, touched = null, holdTimer = null;
  /* The ring waits a beat before it appears, so a quick click to leave a
     pencil note never flashes one; once it shows it fills over half a second,
     which is time enough to slide off and call the placement off. */
  var holdCell = null, ringTimer = null;
  var RING_WAIT = 300, HOLD_MS = 800;
  function holdStart(c) {
    holdStop();
    ringTimer = setTimeout(function () {
      holdCell = c;
      void c.offsetWidth;          // restart the animation from zero
      c.classList.add('holding');
    }, RING_WAIT);
  }
  function holdStop() {
    clearTimeout(ringTimer); ringTimer = null;
    if (holdCell) holdCell.classList.remove('holding');
    holdCell = null;
  }

  function cellAt(x, y) {
    var e = document.elementFromPoint(x, y);
    var c = e && e.closest ? e.closest('.cell') : null;
    return c ? +c.dataset.i : -1;
  }
  function tap(i) {
    if (st.mode === 'x') return toggleRuled(i, paintVal);
    if (st.mode === 'erase') { clearCell(i); return null; }
    return toggleNote(i, paintVal);
  }

  var grid = $('#grid');
  grid.addEventListener('contextmenu', function (e) {
    var c = e.target.closest('.cell'); if (!c) return;
    e.preventDefault(); snapshot(); toggleRuled(+c.dataset.i); paint();
  });
  grid.addEventListener('pointerdown', function (e) {
    var c = e.target.closest('.cell'); if (!c || e.button === 2) return;
    e.preventDefault();
    down = +c.dataset.i; held = false; moved = false; paintVal = null; touched = new Set();
    try { grid.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    if (e.shiftKey) { held = true; place(down); return; }
    if (st.mode === 'place' && st.sel >= 0 && !c.classList.contains('blocked')) holdStart(c);
    holdTimer = setTimeout(function () {
      held = true; holdStop(); place(down);
    }, HOLD_MS);
  });
  grid.addEventListener('pointermove', function (e) {
    if (down < 0 || held) return;
    var i = cellAt(e.clientX, e.clientY);
    if (i < 0 || touched.has(i)) return;
    clearTimeout(holdTimer); holdStop();
    if (!moved) { moved = true; snapshot(); touched.add(down); paintVal = tap(down); }
    touched.add(i); tap(i); paint();
  });
  function finish() {
    clearTimeout(holdTimer); holdStop();
    if (down >= 0 && !held && !moved) { snapshot(); tap(down); paint(); }
    down = -1; held = false; moved = false; paintVal = null;
  }
  grid.addEventListener('pointerup', finish);
  grid.addEventListener('pointercancel', finish);
  grid.addEventListener('dblclick', function (e) {
    var c = e.target.closest('.cell'); if (!c) return;
    place(+c.dataset.i);
  });

  /* ───────── tools ───────── */
  function setMode(m) {
    st.mode = m;
    $('#tool-x').setAttribute('aria-pressed', String(m === 'x'));
    $('#tool-erase').setAttribute('aria-pressed', String(m === 'erase'));
  }
  $('#tool-x').onclick = function () { setMode(st.mode === 'x' ? 'place' : 'x'); };
  var eraseHold = null, erasedAll = false;
  $('#tool-erase').addEventListener('pointerdown', function () {
    erasedAll = false;
    eraseHold = setTimeout(function () {
      erasedAll = true; snapshot();
      st.seat.fill(-1); st.ruled.fill(false); clearReason();
      st.notes = st.notes.map(function () { return []; });
      paint(); say('Board cleared.');
    }, 650);
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
    $('#tool-erase').addEventListener(ev, function () {
      clearTimeout(eraseHold);
      if (!erasedAll && ev === 'pointerup') setMode(st.mode === 'erase' ? 'place' : 'erase');
      erasedAll = false;
    });
  });
  $('#undo').onclick = function () {
    if (!st.undo.length) return;
    var s = JSON.parse(st.undo.pop());
    st.seat = s.seat; st.notes = s.notes; st.ruled = s.ruled;
    paint(); say('');
  };

  function say(msg, cls) {
    var s = $('#status');
    s.textContent = msg || '';
    s.className = 'status' + (cls ? ' ' + cls : '');
  }

  /* ───────── hints that explain themselves ─────────
     The old hint simply read the answer out of the solution. This one asks the
     engine for the next deduction that follows from the board as it stands,
     shows the reasoning, and only places the suspect if you ask it to. */
  var shown = null;             // the deduction currently on screen

  function clearReason() {
    shown = null;
    $('#reason').hidden = true;
    cells.forEach(function (b) { b.classList.remove('cand', 'cand-out'); });
  }

  function markCandidates(step) {
    cells.forEach(function (b) { b.classList.remove('cand', 'cand-out'); });
    var gone = {};
    step.cuts.forEach(function (cut) { cut.cells.forEach(function (x) { gone[x] = 1; }); });
    step.start.forEach(function (x) {
      cells[x].classList.add(gone[x] ? 'cand-out' : 'cand');
    });
  }

  function showReason(step) {
    var lines = E.stepLines(L, step);
    shown = step;
    $('#reason-head').textContent = 'Next deduction \u2014 ' + L.chars[step.who].name;
    var box = $('#reason-lines');
    box.textContent = '';
    lines.slice(0, -1).forEach(function (t) { box.appendChild(el('li', null, t)); });
    $('#reason').hidden = false;
    markCandidates(step);
    say('');
    $('#reason').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function board() {                     // where the player has put people
    var pos = new Array(L.chars.length).fill(-1);
    st.seat.forEach(function (ci, i) { if (ci >= 0) pos[ci] = i; });
    return pos;
  }

  $('#reason-hide').onclick = clearReason;
  $('#reason-place').onclick = function () {
    if (!shown) return clearReason();
    var step = shown;
    clearReason();
    st.sel = step.who;
    place(step.cell, true);
    say(L.chars[step.who].name + ' was ' + E.describeCell(L, step.cell) + '.');
  };

  $('#hint').onclick = function () {
    var pos = board(), i;
    for (i = 0; i < L.chars.length; i++) {
      if (pos[i] >= 0 && L.solution[i] !== pos[i]) {
        clearReason();
        cells[pos[i]].classList.add('wrong');
        st.hints++; persist();
        say(L.chars[i].name + ' was not there.', 'no');
        return;
      }
    }
    var w = E.walk(L, pos);
    if (!w.steps.length) {
      clearReason();
      say(w.solved ? 'Everyone is in the right place \u2014 hit Submit.'
                   : 'Nothing more follows yet; check the cards again.', 'ok');
      return;
    }
    st.hints++; persist();
    showReason(w.steps[0]);
  };

  /* ───────── the whole chain, step by step ───────── */
  var walkSteps = [], walkShown = 0;

  function renderWalk() {
    var box = $('#walk-steps');
    box.textContent = '';
    walkSteps.slice(0, walkShown).forEach(function (s) {
      var li = el('li');
      var b = el('b', null, L.chars[s.who].name + ' \u2014 ' + E.cellName(L, s.cell));
      li.appendChild(b);
      li.appendChild(document.createElement('br'));
      li.appendChild(document.createTextNode(E.stepLines(L, s).join(' ')));
      box.appendChild(li);
    });
    var more = $('#walk-more');
    more.disabled = walkShown >= walkSteps.length;
    more.textContent = walkShown >= walkSteps.length ? 'That is the whole chain'
      : walkShown ? 'Show the next step' : 'Show the first step';
    $('#walk-all').hidden = walkShown >= walkSteps.length;
  }

  $('#walk').onclick = function () {
    var w = E.walk(L);
    walkSteps = w.steps;
    walkShown = 0;
    renderWalk();
    $('#walk-modal').hidden = false;
  };
  $('#walk-more').onclick = function () {
    if (walkShown < walkSteps.length) walkShown++;
    renderWalk();
  };
  $('#walk-all').onclick = function () { walkShown = walkSteps.length; renderWalk(); };

  /* ───────── submit ───────── */
  /* ───────── submitting: walk the scene, one suspect at a time ─────────
     A board either is or is not the answer, but being told so in one flash
     tells you nothing. So the check sweeps the board in reading order and
     rings each person green or red as it reaches them — green meaning every
     sentence that names them holds. All green and the case is closed, since
     only one arrangement can satisfy every clue. */
  var checking = false;
  function cardOf(ci) { return document.querySelector('.suspect[data-ci="' + ci + '"]'); }
  function clearVerdicts() {
    cells.forEach(function (c) { c.classList.remove('checking', 'right', 'wrong', 'flag'); });
    [].forEach.call(document.querySelectorAll('.suspect'), function (c) {
      c.classList.remove('broken', 'cleared', 'checking');
    });
    [].forEach.call(document.querySelectorAll('#general-clues li'), function (c) {
      c.classList.remove('broken');
    });
  }

  $('#submit').onclick = function () {
    if (checking) return;
    var pos = new Array(L.chars.length).fill(-1);
    st.seat.forEach(function (ci, i) { if (ci >= 0) pos[ci] = i; });
    if (pos.indexOf(-1) >= 0) return;
    runCheck(pos);
  };

  var CHECK_HOLD = 190, CHECK_GAP = 70;
  function runCheck(pos) {
    checking = true;
    litClue = -1;
    clearReason();
    paint();                       // paint wipes the last verdict for us
    clearVerdicts();
    document.body.classList.add('checking');
    $('#submit').disabled = true;
    $('#submit-note').textContent = 'checking the scene\u2026';

    var bad = E.violations(L, pos);
    var broken = bad.map(function (q) { return L.clues[q]; });
    function failed(ci) {
      return broken.some(function (cl) { return cl.who === ci || cl.other === ci; });
    }
    var order = [];
    for (var i = 0; i < L.n * L.n; i++) if (st.seat[i] >= 0) order.push(i);

    var k = 0, wrong = 0;
    function step() {
      if (k >= order.length) return finish();
      var at = order[k], ci = st.seat[at], cell = cells[at], card = cardOf(ci);
      cell.classList.add('checking');
      if (card) card.classList.add('checking');
      setTimeout(function () {
        var no = failed(ci);
        if (no) wrong++;
        cell.classList.remove('checking');
        cell.classList.add(no ? 'wrong' : 'right');
        if (card) {
          card.classList.remove('checking');
          card.classList.add(no ? 'broken' : 'cleared');
        }
        var dk = document.querySelector('.dock-av[data-ci="' + ci + '"]');
        if (dk) dk.classList.add(no ? 'broken' : 'cleared');
        k++;
        setTimeout(step, CHECK_GAP);
      }, CHECK_HOLD);
    }

    function finish() {
      // clues that belong to nobody get their turn at the end
      var gen = broken.filter(function (cl) { return cl.who == null; });
      var lis = document.querySelectorAll('#general-clues li');
      gen.forEach(function (cl) {
        var q = L.clues.indexOf(cl);
        [].forEach.call(lis, function (li) {
          var tag = li.querySelector('.cl');
          if (tag && +tag.dataset.q === q) li.classList.add('broken');
        });
      });
      document.body.classList.remove('checking');
      checking = false;
      $('#submit').disabled = false;
      if (!wrong && !gen.length) {
        $('#submit-note').textContent = 'every clue holds';
        setTimeout(win, 520);
        return;
      }
      $('#submit-note').textContent = 'try again';
      var parts = [];
      if (wrong) parts.push(wrong + (wrong === 1 ? ' person is' : ' people are') + ' in the wrong place');
      if (gen.length) parts.push(gen.length + ' general clue' + (gen.length > 1 ? 's do' : ' does') + ' not hold');
      say(parts.join(', ') + '.', 'no');
    }
    setTimeout(step, 220);
  }

  function win() {
    stopClock();
    var prev = store.done[L.id];
    if (!prev || prev.time > st.elapsed) store.done[L.id] = { time: st.elapsed, hints: st.hints, sig: fingerprint(L) };
    delete store.boards[L.id];
    saveStore(store);

    var m = L.murderer;
    var face = $('#win-face');
    face.textContent = L.chars[m].name[0];
    face.style.setProperty('--av', avatarColor(m));
    $('#win-name').textContent = L.chars[m].name + ' did it.';
    $('#win-line').textContent = 'Alone ' + E.inArea(L, L.areaOf[L.solution[L.victim]]) +
      ' with ' + L.chars[L.victim].name + '.';
    $('#win-stats').textContent = mmss(st.elapsed) + (st.hints ? '  ·  ' + st.hints + ' hint' + (st.hints > 1 ? 's' : '') : '  ·  no hints');
    $('#win-modal').hidden = false;
    say('Case closed.', 'ok');
  }
  $('#win-menu').onclick = function () { $('#win-modal').hidden = true; showMenu(); };
  $('#win-next').onclick = function () {
    $('#win-modal').hidden = true;
    var k = LEVELS.findIndex(function (x) { return x.id === L.id; });
    var next = LEVELS.slice(k + 1).concat(LEVELS.slice(0, k)).find(function (x) { return !store.done[x.id]; });
    if (next) openLevel(next.id); else showMenu();
  };

  /* ───────── modals & keys ───────── */
  $('#help').onclick = function () { $('#help-modal').hidden = false; };
  document.querySelectorAll('[data-close]').forEach(function (b) {
    b.onclick = function () { b.closest('.modal').hidden = true; };
  });
  document.querySelectorAll('.modal').forEach(function (m) {
    m.addEventListener('click', function (e) { if (e.target === m && m.id !== 'win-modal') m.hidden = true; });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      var open = document.querySelector('.modal:not([hidden])');
      if (open) { open.hidden = true; return; }
      if (L) showMenu();
    }
    if (!L || document.querySelector('.modal:not([hidden])')) return;
    if ((e.key === 'z' || e.key === 'Z') && (e.metaKey || e.ctrlKey)) { e.preventDefault(); $('#undo').click(); }
    if (e.key === 'x' || e.key === 'X') $('#tool-x').click();
    if (e.key >= '1' && e.key <= '9') {
      var ci = +e.key - 1;
      if (ci < L.chars.length) { litClue = -1; st.sel = st.sel === ci ? -1 : ci; paint(); }
    }
  });
  addEventListener('beforeunload', function () { if (L) persist(); });

  /* ───────── go ───────── */
  if (!LEVELS.length) {
    $('#menu').innerHTML = '<h1>No cases found</h1><p class="lede">Run <code>node tools/generate.mjs</code> to build <code>levels.js</code>.</p>';
  } else {
    renderMenu();
    var want = location.hash.slice(1);
    if (want && LEVELS.some(function (x) { return x.id === want; })) openLevel(want);
  }
})();
