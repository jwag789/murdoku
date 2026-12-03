/* Murdoku engine — puzzle model, clue language, solvers.
   Plain script: loads in the browser and in Node (sets globalThis.MurdokuEngine). */
(function (root) {
  'use strict';

  /* ---------- props ----------
     label carries its own article. `sit` is how a clue says someone was on it;
     anything with `sit` can be occupied, everything else blocks the square. */
  var OBJECTS = {
    chair:     { label: 'a chair',        icon: '🪑', sit: 'sitting in a chair', many: true },
    bench:     { label: 'a bench',        icon: '🪑', sit: 'sitting on a bench', many: true },
    stool:     { label: 'a stool',        icon: '🪑', sit: 'sitting on a stool', many: true },
    armchair:  { label: 'an armchair',    icon: '🛋️', sit: 'sitting in an armchair', many: true },
    carpet:    { label: 'a carpet',       icon: '🟫', sit: 'standing on a carpet', many: true },
    boat:      { label: 'a boat',         icon: '🛶', sit: 'on a boat', many: true },
    lounger:   { label: 'a lounger',      icon: '🏖️', sit: 'on a lounger', many: true },
    bed:       { label: 'a bed',          icon: '🛏️', sit: 'sitting on a bed' },
    rug:       { label: 'a rug',          icon: '🧶', sit: 'standing on a rug', many: true },

    tree:      { label: 'a tree',         icon: '🌳', many: true },
    shrub:     { label: 'a shrub',        icon: '🌿', many: true },
    boulder:   { label: 'a boulder',      icon: '🪨', many: true },
    flowers:   { label: 'some flowers',   icon: '💐', pl: true, many: true },
    plant:     { label: 'a plant',        icon: '🪴', many: true },
    table:     { label: 'a table',        icon: '🍽️', many: true },
    vase:      { label: 'a vase',         icon: '🏺', many: true },
    piano:     { label: 'a piano',        icon: '🎹' },
    clock:     { label: 'a clock',        icon: '🕰️' },
    fireplace: { label: 'a fireplace',    icon: '🔥' },
    shelf:     { label: 'a shelf',        icon: '📚', many: true },
    statue:    { label: 'a statue',       icon: '🗿' },
    fountain:  { label: 'a fountain',     icon: '⛲' },
    parasol:   { label: 'a parasol',      icon: '⛱️', many: true },
    cooler:    { label: 'a cooler',       icon: '🧊' },
    barrel:    { label: 'a barrel',       icon: '🛢️', many: true },
    box:       { label: 'a box',          icon: '📦', many: true },
    suitcase:  { label: 'a suitcase',     icon: '🧳', many: true },
    telescope: { label: 'a telescope',    icon: '🔭' },
    desk:      { label: 'a desk',         icon: '🖥️' },
    globe:     { label: 'a globe',        icon: '🌐' },
    skis:      { label: 'a ski rack',     icon: '🎿' },
    firewood:  { label: 'a woodpile',     icon: '🪵' },
    mixer:     { label: 'a mixer',        icon: '🥣' },
    sack:      { label: 'a flour sack',   icon: '🍞' },
    oven:      { label: 'an oven',        icon: '🍳' },
    tent:      { label: 'a tent',         icon: '⛺', many: true },
    campfire:  { label: 'a campfire',     icon: '🔥' },
    trolley:   { label: 'a trolley',      icon: '🛒' },
    easel:     { label: 'an easel',       icon: '🖼️' },
    lamp:      { label: 'a lamp',         icon: '💡', many: true },
    tv:        { label: 'a TV',           icon: '📺' }
  };

  var DIRTEST = {
    N:  function (dr, dc) { return dr < 0; },
    S:  function (dr, dc) { return dr > 0; },
    E:  function (dr, dc) { return dc > 0; },
    W:  function (dr, dc) { return dc < 0; },
    NE: function (dr, dc) { return dr < 0 && dc > 0; },
    NW: function (dr, dc) { return dr < 0 && dc < 0; },
    SE: function (dr, dc) { return dr > 0 && dc > 0; },
    SW: function (dr, dc) { return dr > 0 && dc < 0; }
  };
  var DIRNAME = { N: 'north', S: 'south', E: 'east', W: 'west',
                  NE: 'northeast', NW: 'northwest', SE: 'southeast', SW: 'southwest' };

  /* ---------- geometry ---------- */
  function objDef(key) { return OBJECTS[key] || { label: key, icon: '?' }; }
  /* a room can hold several shrubs; it should not hold five pianos */
  function repeatable(key) { return !!objDef(key).many; }
  function occupiable(puz, i) {
    var o = puz.objects[i];
    return !o || !!objDef(o).sit;
  }
  function rowOf(puz, i) { return (i / puz.n) | 0; }
  function colOf(puz, i) { return i % puz.n; }

  /* "beside" = orthogonally adjacent AND in the same room */
  function besides(puz, i) {
    var n = puz.n, r = (i / n) | 0, c = i % n, a = puz.areaOf[i], out = [];
    if (r > 0 && puz.areaOf[i - n] === a) out.push(i - n);
    if (r < n - 1 && puz.areaOf[i + n] === a) out.push(i + n);
    if (c > 0 && puz.areaOf[i - 1] === a) out.push(i - 1);
    if (c < n - 1 && puz.areaOf[i + 1] === a) out.push(i + 1);
    return out;
  }
  function besideObj(puz, i, obj) {
    var nb = besides(puz, i);
    for (var k = 0; k < nb.length; k++) if (puz.objects[nb[k]] === obj) return true;
    return false;
  }
  function isCorner(puz, i) {
    var n = puz.n, r = (i / n) | 0, c = i % n, a = puz.areaOf[i];
    function wall(rr, cc) {
      if (rr < 0 || cc < 0 || rr >= n || cc >= n) return true;
      return puz.areaOf[rr * n + cc] !== a;
    }
    return (wall(r - 1, c) || wall(r + 1, c)) && (wall(r, c - 1) || wall(r, c + 1));
  }
  /* does this area hold the given prop anywhere? */
  function areaHasObj(puz, area, obj) {
    for (var i = 0; i < puz.objects.length; i++) {
      if (puz.areaOf[i] === area && puz.objects[i] === obj) return true;
    }
    return false;
  }
  /* squares in this area, other than `self`, that sit beside the given prop */
  function areaCellsBesideObj(puz, area, obj, self) {
    var out = [];
    for (var i = 0; i < puz.objects.length; i++) {
      if (i !== self && puz.areaOf[i] === area && occupiable(puz, i) && besideObj(puz, i, obj)) out.push(i);
    }
    return out;
  }
  function headcount(puz, pos, area) {
    var k = 0;
    for (var j = 0; j < pos.length; j++) if (pos[j] >= 0 && puz.areaOf[pos[j]] === area) k++;
    return k;
  }

  /* ---------- clue evaluation ----------
     Clue kinds:
       local  — depends only on the squares of the people it names
       social — depends on who else ended up in the same room */
  var LOCAL = { area: 1, areaOr: 1, besideObj: 1, onObj: 1, row: 1, col: 1,
                dir: 1, rowOffset: 1, corner: 1, objInAreaNotBeside: 1 };

  function evalClue(puz, cl, pos) {
    var n = puz.n, i = cl.who != null ? pos[cl.who] : -1, j = cl.other != null ? pos[cl.other] : -1;
    var yes, k;
    switch (cl.t) {
      case 'area':      yes = puz.areaOf[i] === cl.area; break;
      case 'areaOr':    return cl.areas.indexOf(puz.areaOf[i]) >= 0;
      case 'besideObj': yes = besideObj(puz, i, cl.obj); break;
      case 'onObj':     return puz.objects[i] === cl.obj;
      case 'row':       return ((i / n) | 0) === cl.r;
      case 'col':       return (i % n) === cl.c;
      case 'corner':    return isCorner(puz, i);
      case 'dir':       return DIRTEST[cl.d](((i / n) | 0) - ((j / n) | 0), (i % n) - (j % n));
      case 'rowOffset': return ((i / n) | 0) - ((j / n) | 0) === cl.k;
      case 'objInAreaNotBeside':
        return areaHasObj(puz, puz.areaOf[i], cl.obj) && !besideObj(puz, i, cl.obj);

      case 'alone':          return puz.areaOf[i] === cl.area && headcount(puz, pos, cl.area) === 1;
      case 'aloneWithSomeone': return puz.areaOf[i] === cl.area && headcount(puz, pos, cl.area) === 2;
      case 'victim':         return headcount(puz, pos, puz.areaOf[i]) === 2;
      case 'withGender':
        for (k = 0; k < pos.length; k++) {
          if (k !== cl.who && puz.areaOf[pos[k]] === puz.areaOf[i] && puz.chars[k].g === cl.g) return true;
        }
        return false;
      case 'someoneElseBesideObj':
        for (k = 0; k < pos.length; k++) {
          if (k !== cl.who && puz.areaOf[pos[k]] === puz.areaOf[i] && besideObj(puz, pos[k], cl.obj)) return true;
        }
        return false;
      case 'onlyOneOn':
        if (puz.objects[i] !== cl.obj) return false;
        for (k = 0; k < pos.length; k++) if (k !== cl.who && puz.objects[pos[k]] === cl.obj) return false;
        return true;

      case 'noAreaWithOne':
        for (k = 0; k < puz.areas.length; k++) if (headcount(puz, pos, k) === 1) return false;
        return true;
      case 'manAndWomanIn': {
        var m = false, f = false;
        for (k = 0; k < pos.length; k++) {
          if (puz.areaOf[pos[k]] !== cl.area) continue;
          if (puz.chars[k].g === 'f') f = true; else m = true;
        }
        return m && f;
      }
      case 'emptyArea': return headcount(puz, pos, cl.area) === 0;
      case 'countArea': return headcount(puz, pos, cl.area) === cl.k;
      default: throw new Error('unknown clue ' + cl.t);
    }
    return cl.neg ? !yes : yes;
  }

  /* ---------- wording ---------- */
  /* you stand *on* a deck or a platform but *in* a kitchen */
  var ON_AREAS = { 'Lakeshore': 1, 'Terrace': 1, 'Sun Terrace': 1, 'Deck': 1,
                   'Platform': 1, 'Dock': 1, 'Beach': 1 };
  function inArea(puz, a) {
    var name = puz.areas[a];
    return (ON_AREAS[name] ? 'on the ' : 'in the ') + name;
  }

  function He(puz, ci) { return puz.chars[ci].g === 'f' ? 'She' : 'He'; }
  function his(puz, ci) { return puz.chars[ci].g === 'f' ? 'her' : 'his'; }
  function ordinal(k, n, what) {
    if (k === 0) return what === 'row' ? 'top row' : 'first column';
    if (k === n - 1) return what === 'row' ? 'bottom row' : 'last column';
    var w = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'][k];
    return w + ' ' + what;
  }
  var NUMWORD = ['nobody', 'one person', 'two people', 'three people', 'four people', 'five people'];

  function clueText(puz, cl) {
    var S = cl.who != null ? He(puz, cl.who) : '', p = cl.who != null ? his(puz, cl.who) : '';
    var not = cl.neg ? ' not' : '';
    switch (cl.t) {
      case 'area':      return S + ' was' + not + ' ' + inArea(puz, cl.area) + '.';
      case 'areaOr':    return S + ' was ' + inArea(puz, cl.areas[0]) + ' or ' + inArea(puz, cl.areas[1]) + '.';
      case 'besideObj': return S + ' was' + not + ' beside ' + objDef(cl.obj).label + '.';
      case 'onObj':     return S + ' was ' + objDef(cl.obj).sit + '.';
      case 'row':       return S + ' was in the ' + ordinal(cl.r, puz.n, 'row') + '.';
      case 'col':       return S + ' was in the ' + ordinal(cl.c, puz.n, 'column') + '.';
      case 'corner':    return S + ' was in a corner of ' + p + ' area.';
      case 'dir':       return S + ' was ' + DIRNAME[cl.d] + ' of ' + puz.chars[cl.other].name + '.';
      case 'rowOffset': return S + ' was exactly ' + (Math.abs(cl.k) === 1 ? 'one row' : Math.abs(cl.k) + ' rows') +
                               ' ' + (cl.k < 0 ? 'north' : 'south') + ' of ' + puz.chars[cl.other].name + '.';
      case 'objInAreaNotBeside': {
        var o = objDef(cl.obj);
        return 'There ' + (o.pl ? 'were ' : 'was ') + o.label + ' in ' + p + ' area. ' +
          S + ' was not beside ' + (o.pl ? 'them' : 'it') + '.';
      }
      case 'alone':     return S + ' was alone ' + inArea(puz, cl.area) + '.';
      case 'aloneWithSomeone': return S + ' was alone with someone ' + inArea(puz, cl.area) + '.';
      case 'victim':    return 'The Victim. ' + S + ' was alone with the murderer.';
      case 'withGender': return S + ' was with ' + (cl.g === 'f' ? 'a woman' : 'a man') + '.';
      case 'someoneElseBesideObj':
        return 'Someone else was beside ' + objDef(cl.obj).label + ' in ' + p + ' area.';
      case 'onlyOneOn': return S + ' was the only person ' + objDef(cl.obj).sit + '.';
      case 'noAreaWithOne': return 'No area contained exactly one person.';
      case 'manAndWomanIn': return 'There was a man and a woman ' + inArea(puz, cl.area) + '.';
      case 'emptyArea': return 'Nobody was ' + inArea(puz, cl.area) + '.';
      case 'countArea': return 'There ' + (cl.k === 1 ? 'was ' : 'were ') + NUMWORD[cl.k] + ' ' + inArea(puz, cl.area) + '.';
      default: return '?';
    }
  }

  /* ---------- what a clue says about one square on its own ---------- */
  function unaryAllows(puz, cl, ci, i) {
    if (cl.who !== ci) return true;
    var yes;
    switch (cl.t) {
      case 'area':      yes = puz.areaOf[i] === cl.area; break;
      case 'areaOr':    return cl.areas.indexOf(puz.areaOf[i]) >= 0;
      case 'besideObj': yes = besideObj(puz, i, cl.obj); break;
      case 'onObj':     return puz.objects[i] === cl.obj;
      case 'onlyOneOn': return puz.objects[i] === cl.obj;
      case 'row':       return rowOf(puz, i) === cl.r;
      case 'col':       return colOf(puz, i) === cl.c;
      case 'corner':    return isCorner(puz, i);
      case 'alone':
      case 'aloneWithSomeone': return puz.areaOf[i] === cl.area;
      case 'objInAreaNotBeside':
        return areaHasObj(puz, puz.areaOf[i], cl.obj) && !besideObj(puz, i, cl.obj);
      case 'someoneElseBesideObj':
        return areaCellsBesideObj(puz, puz.areaOf[i], cl.obj, i).length > 0;
      default: return true;
    }
    return cl.neg ? !yes : yes;
  }
  function globalAllows(puz, cl, i) {
    if (cl.t === 'emptyArea') return puz.areaOf[i] !== cl.area;
    return true;
  }

  function domains(puz) {
    var N = puz.n * puz.n, open = [], i, ci, u;
    for (i = 0; i < N; i++) {
      if (!occupiable(puz, i)) continue;
      var fine = true;
      for (u = 0; u < puz.clues.length; u++) if (!globalAllows(puz, puz.clues[u], i)) { fine = false; break; }
      if (fine) open.push(i);
    }
    var doms = [];
    for (ci = 0; ci < puz.chars.length; ci++) {
      var d = [];
      for (var t = 0; t < open.length; t++) {
        var cell = open[t], ok = true;
        for (u = 0; u < puz.clues.length; u++) {
          if (!unaryAllows(puz, puz.clues[u], ci, cell)) { ok = false; break; }
        }
        if (ok) d.push(cell);
      }
      doms.push(d);
    }
    return doms;
  }

  /* how many people a room could hold, and how many it must */
  function areaBounds(puz, doms, area) {
    var can = 0, must = 0;
    for (var ci = 0; ci < doms.length; ci++) {
      var any = false, all = doms[ci].length > 0;
      for (var t = 0; t < doms[ci].length; t++) {
        if (puz.areaOf[doms[ci][t]] === area) any = true; else all = false;
      }
      if (any) can++;
      if (all) must++;
    }
    return { can: can, must: must };
  }

  /* ---------- deduction-only solver ----------
     Applies the moves a person would: narrow each suspect by their own clue,
     use the one-per-row/column rule, read off what the relation clues force,
     and count rooms. Never guesses. A case is only shipped if this cracks it. */
  function propagate(puz, limitRounds) {
    var n = puz.n, nc = puz.chars.length, clues = puz.clues;
    var doms = domains(puz).map(function (d) { return d.slice(); });
    var rounds = 0, changed = true, dead = false;

    var keep = function (ci, fn) {
      var before = doms[ci].length;
      doms[ci] = doms[ci].filter(fn);
      if (doms[ci].length !== before) changed = true;
      if (!doms[ci].length) dead = true;
    };

    while (changed && !dead && rounds < (limitRounds || 60)) {
      changed = false; rounds++;

      /* relation clues: keep only squares with a partner that still works */
      for (var q = 0; q < clues.length; q++) {
        var cl = clues[q];
        if (cl.other == null) continue;
        var a = cl.who, b = cl.other;
        var pos = new Array(nc).fill(-1);
        var supported = function (x, y, ax, by) {
          pos[ax] = x; pos[by] = y;
          var ok = evalClue(puz, cl, pos);
          pos[ax] = -1; pos[by] = -1;
          return ok;
        };
        keep(a, function (x) { return doms[b].some(function (y) { return x !== y && supported(x, y, a, b); }); });
        if (dead) break;
        keep(b, function (y) { return doms[a].some(function (x) { return x !== y && supported(x, y, a, b); }); });
        if (dead) break;
      }
      if (dead) break;

      /* a square, a row and a column each belong to exactly one person */
      for (var ci = 0; ci < nc; ci++) {
        if (doms[ci].length !== 1) continue;
        var only = doms[ci][0];
        for (var cj = 0; cj < nc; cj++) {
          if (cj === ci) continue;
          keep(cj, function (x) {
            return x !== only &&
              ((x / n) | 0) !== ((only / n) | 0) &&
              (x % n) !== (only % n);
          });
        }
      }
      if (dead) break;

      ['row', 'col'].forEach(function (axis) {
        var of = axis === 'row' ? function (x) { return (x / n) | 0; } : function (x) { return x % n; };
        var lines = [];
        for (var ci2 = 0; ci2 < nc; ci2++) {
          var set = {};
          doms[ci2].forEach(function (x) { set[of(x)] = 1; });
          lines.push(Object.keys(set).map(Number));
        }
        /* pinned to one line → nobody else may use it */
        lines.forEach(function (ls, ci3) {
          if (ls.length !== 1) return;
          for (var cj2 = 0; cj2 < nc; cj2++) {
            if (cj2 === ci3) continue;
            keep(cj2, function (x) { return of(x) !== ls[0]; });
          }
        });
        /* a line only one person can use → that person is on it */
        for (var L = 0; L < n; L++) {
          var who = -1, many = false;
          for (var ci4 = 0; ci4 < nc; ci4++) {
            if (lines[ci4].indexOf(L) < 0) continue;
            if (who >= 0) { many = true; break; }
            who = ci4;
          }
          if (!many && who >= 0) keep(who, function (x) { return of(x) === L; });
          if (!many && who < 0) dead = true;
        }
      });
      if (dead) break;

      /* room counts */
      var want = {};             // area -> exact number of people
      var atLeastTwo = {};       // area -> someone said they were not alone there
      clues.forEach(function (c) {
        if (c.t === 'alone') want[c.area] = 1;
        if (c.t === 'aloneWithSomeone') want[c.area] = 2;
        if (c.t === 'countArea') want[c.area] = c.k;
        if (c.t === 'emptyArea') want[c.area] = 0;
      });
      var noLoners = clues.some(function (c) { return c.t === 'noAreaWithOne'; });

      for (var ar = 0; ar < puz.areas.length; ar++) {
        var b = areaBounds(puz, doms, ar);
        /* nobody is ever the only one in a room, so a room that could hold at
           most one person held none */
        if (noLoners && b.can <= 1) want[ar] = 0;
        if (!(ar in want)) continue;
        var k = want[ar];
        if (b.can < k || b.must > k) { dead = true; break; }
        if (b.must === k) {                      // room is full, keep others out
          (function (area, full) {
            for (var ci5 = 0; ci5 < nc; ci5++) {
              var allIn = doms[ci5].every(function (x) { return puz.areaOf[x] === area; });
              if (allIn && doms[ci5].length) continue;
              keep(ci5, function (x) { return puz.areaOf[x] !== area; });
            }
          })(ar, k);
        }
      }
      if (dead) break;

      /* "he was with a man / a woman / someone else" → not a room for one */
      clues.forEach(function (c) {
        if (dead) return;
        if (c.t !== 'withGender' && c.t !== 'someoneElseBesideObj') return;
        keep(c.who, function (x) {
          var bb = areaBounds(puz, doms, puz.areaOf[x]);
          return bb.can >= 2;
        });
      });
      if (dead) break;

      /* "the only person sitting in a chair" → everyone else is off the chairs */
      clues.forEach(function (c) {
        if (dead || c.t !== 'onlyOneOn') return;
        for (var ci6 = 0; ci6 < nc; ci6++) {
          if (ci6 === c.who) continue;
          keep(ci6, function (x) { return puz.objects[x] !== c.obj; });
        }
      });
      if (dead) break;

      /* a man and a woman were in there: if only one of a gender can be, they are */
      clues.forEach(function (c) {
        if (dead || c.t !== 'manAndWomanIn') return;
        ['m', 'f'].forEach(function (g) {
          var who = -1, many = false;
          for (var ci7 = 0; ci7 < nc; ci7++) {
            if (puz.chars[ci7].g !== g) continue;
            if (!doms[ci7].some(function (x) { return puz.areaOf[x] === c.area; })) continue;
            if (who >= 0) { many = true; break; }
            who = ci7;
          }
          if (!many && who >= 0) keep(who, function (x) { return puz.areaOf[x] === c.area; });
          if (!many && who < 0) dead = true;
        });
      });
    }

    var solved = !dead && doms.every(function (d) { return d.length === 1; });
    return { doms: doms, rounds: rounds, solved: solved, dead: dead,
             left: doms.reduce(function (s, d) { return s + d.length; }, 0) };
  }

  /* ---------- exact solver, used to prove uniqueness ---------- */
  function partialOk(puz, cl, pos) {
    if (LOCAL[cl.t]) {
      if (cl.who != null && pos[cl.who] < 0) return true;
      if (cl.other != null && pos[cl.other] < 0) return true;
      return evalClue(puz, cl, pos);
    }
    var cap = -1, area = -1;
    if (cl.t === 'alone') { cap = 1; area = cl.area; }
    else if (cl.t === 'aloneWithSomeone') { cap = 2; area = cl.area; }
    else if (cl.t === 'countArea') { cap = cl.k; area = cl.area; }
    else if (cl.t === 'emptyArea') { cap = 0; area = cl.area; }
    else if (cl.t === 'victim' && pos[cl.who] >= 0) { cap = 2; area = puz.areaOf[pos[cl.who]]; }
    if (cap < 0) return true;
    if ((cl.t === 'alone' || cl.t === 'aloneWithSomeone') && pos[cl.who] >= 0 &&
        puz.areaOf[pos[cl.who]] !== cl.area) return false;
    return headcount(puz, pos, area) <= cap;
  }

  /* `startDoms` lets a caller hand in already-narrowed domains (propagate's,
     typically) so the search does not redo that work. */
  function solve(puz, limit, stats, budget, startDoms) {
    limit = limit || 2;
    stats = stats || {};
    stats.nodes = 0;
    stats.aborted = false;

    var n = puz.n, nc = puz.chars.length, clues = puz.clues, q;
    var mentions = [], caps = [];
    for (q = 0; q < nc; q++) mentions.push([]);
    for (q = 0; q < clues.length; q++) {
      var cl = clues[q];
      if (cl.who != null) mentions[cl.who].push(cl);
      if (cl.other != null && cl.other !== cl.who) mentions[cl.other].push(cl);
      if (!LOCAL[cl.t]) caps.push(cl);
    }
    var pos = new Array(nc).fill(-1), usedR = 0, usedC = 0, sols = [];

    function fits(ci, i) {
      var r = (i / n) | 0, c = i % n, k;
      if (usedR & (1 << r)) return false;
      if (usedC & (1 << c)) return false;
      pos[ci] = i;
      var ok = true;
      for (k = 0; k < mentions[ci].length; k++) if (!partialOk(puz, mentions[ci][k], pos)) { ok = false; break; }
      if (ok) for (k = 0; k < caps.length; k++) if (!partialOk(puz, caps[k], pos)) { ok = false; break; }
      pos[ci] = -1;
      return ok;
    }

    function rec(doms, depth) {
      if (sols.length >= limit || stats.aborted) return;
      if (depth === nc) {
        for (var z = 0; z < clues.length; z++) if (!evalClue(puz, clues[z], pos)) return;
        sols.push(pos.slice());
        return;
      }
      var pick = -1, best = null, ci;
      for (ci = 0; ci < nc; ci++) {
        if (pos[ci] >= 0) continue;
        if (!best || doms[ci].length < best.length) { pick = ci; best = doms[ci]; }
      }
      for (var t = 0; t < best.length; t++) {
        var i = best[t], r = (i / n) | 0, c = i % n;
        if (!fits(pick, i)) continue;
        stats.nodes++;
        if (budget && stats.nodes > budget) { stats.aborted = true; return; }
        pos[pick] = i; usedR |= (1 << r); usedC |= (1 << c);
        var next = doms.slice(), bad = false;
        for (ci = 0; ci < nc && !bad; ci++) {
          if (pos[ci] >= 0) continue;
          var keep2 = [];
          for (var u = 0; u < doms[ci].length; u++) if (fits(ci, doms[ci][u])) keep2.push(doms[ci][u]);
          if (!keep2.length) bad = true;
          next[ci] = keep2;
        }
        if (!bad) rec(next, depth + 1);
        pos[pick] = -1; usedR &= ~(1 << r); usedC &= ~(1 << c);
        if (sols.length >= limit || stats.aborted) return;
      }
    }
    rec(startDoms || domains(puz), 0);
    return sols;
  }

  function murdererOf(puz, sol) {
    var v = puz.victim, area = puz.areaOf[sol[v]];
    for (var k = 0; k < sol.length; k++) if (k !== v && puz.areaOf[sol[k]] === area) return k;
    return -1;
  }
  function violations(puz, pos) {
    var bad = [];
    for (var q = 0; q < puz.clues.length; q++) if (!evalClue(puz, puz.clues[q], pos)) bad.push(q);
    return bad;
  }

  /* ---------- explaining solver ----------
     The same rules as propagate(), but one conclusion at a time, each with a
     note of what forced it — so the game can say WHY a square is the only one
     left rather than just handing over the answer. */

  function colName(c) { return String.fromCharCode(65 + c); }
  function cellName(puz, i) { return colName(i % puz.n) + (((i / puz.n) | 0) + 1); }
  function rowName(r) { return 'row ' + (r + 1); }
  function colLabel(c) { return 'column ' + colName(c); }

  function describeCell(puz, i) {
    var o = puz.objects[i], where = inArea(puz, puz.areaOf[i]), nm = cellName(puz, i);
    if (o && objDef(o).sit) return objDef(o).sit + ' ' + where + ' (' + nm + ')';
    return 'at ' + nm + ', ' + where;
  }
  function cellList(puz, list) {
    var names = list.map(function (x) { return cellName(puz, x); });
    if (names.length < 2) return names.join('');
    return names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
  }

  function walk(puz, placed) {
    var n = puz.n, nc = puz.chars.length, clues = puz.clues;
    var doms = domains(puz).map(function (d) { return d.slice(); });
    var own = [], base = [], killer = [], order = [], fixed = [];
    var steps = [], dead = false, changed = true, k;
    for (k = 0; k < nc; k++) {
      own[k] = []; base[k] = doms[k].slice(); killer[k] = {}; order[k] = []; fixed[k] = false;
    }
    clues.forEach(function (c) {
      if (c.who != null && c.t !== 'victim') own[c.who].push(c.text || clueText(puz, c));
    });

    /* every square a suspect loses remembers the one reason that took it out,
       so an explanation can name a reason per square instead of a pile of them */
    function cut(ci, fn, reason) {
      if (fixed[ci] || dead) return;
      var kept = [], lost = [];
      doms[ci].forEach(function (x) { (fn(x) ? kept : lost).push(x); });
      if (!lost.length) return;
      doms[ci] = kept;
      changed = true;
      if (reason) {
        if (order[ci].indexOf(reason) < 0) order[ci].push(reason);
        lost.forEach(function (x) { if (killer[ci][x] == null) killer[ci][x] = reason; });
      }
      if (!kept.length) dead = true;
    }
    function emit(ci) {
      fixed[ci] = true;
      var cell = doms[ci][0], groups = [];
      order[ci].forEach(function (reason) {
        var cells = base[ci].filter(function (x) { return killer[ci][x] === reason; });
        if (cells.length) groups.push({ reason: reason, cells: cells });
      });
      steps.push({
        who: ci, cell: cell, clues: own[ci].slice(),
        start: base[ci].slice(), cuts: groups,
        why: groups.map(function (g) { return g.reason; })
      });
    }

    /* someone pinned to one square owns that square, row and column */
    function ruleSingles() {
      for (var ci = 0; ci < nc; ci++) {
        if (doms[ci].length !== 1) continue;
        var only = doms[ci][0];
        var reason = puz.chars[ci].name + ' is on ' + cellName(puz, only) +
          ', so nobody else can use that square, ' + rowName((only / n) | 0) +
          ' or ' + colLabel(only % n) + '.';
        for (var cj = 0; cj < nc; cj++) {
          if (cj === ci) continue;
          (function (fixedCell, rsn) {
            cut(cj, function (x) {
              return x !== fixedCell &&
                ((x / n) | 0) !== ((fixedCell / n) | 0) &&
                (x % n) !== (fixedCell % n);
            }, rsn);
          })(only, reason);
        }
      }
    }

    /* clues that tie two people together */
    function ruleRelations() {
      clues.forEach(function (cl) {
        if (cl.other == null || dead) return;
        var a = cl.who, b = cl.other, pos = new Array(nc).fill(-1);
        var txt = cl.text || clueText(puz, cl);
        function supported(x, y) {
          pos[a] = x; pos[b] = y;
          var ok = evalClue(puz, cl, pos);
          pos[a] = -1; pos[b] = -1;
          return ok;
        }
        /* once the other person is pinned the clue reads much more directly:
           "Elspeth is on G7, so he can only be southeast of G7" */
        function why(from, to, pin) {
          return pin >= 0
            ? puz.chars[from].name + ' is on ' + cellName(puz, pin) + ', and "' + txt +
              '" only leaves ' + puz.chars[to].name + ' the squares that fit from there.'
            : '"' + txt + '" still has to be true, and from the other squares there ' +
              'would be nowhere left for ' + puz.chars[from].name + ' to stand.';
        }
        function cutA() {
          var pin = doms[b].length === 1 ? doms[b][0] : -1;
          cut(a, function (x) {
            return doms[b].some(function (y) { return x !== y && supported(x, y); });
          }, why(b, a, pin));
        }
        function cutB() {
          var pin = doms[a].length === 1 ? doms[a][0] : -1;
          cut(b, function (y) {
            return doms[a].some(function (x) { return x !== y && supported(x, y); });
          }, why(a, b, pin));
        }
        /* narrow the tighter side first: it often pins, which lets the other
           side be explained as "she is on G7, so he can only be ..." */
        if (doms[a].length <= doms[b].length) { cutA(); cutB(); } else { cutB(); cutA(); }
      });
    }

    /* one person per row and per column */
    function ruleLines() {
      ['row', 'col'].forEach(function (axis) {
        var isRow = axis === 'row';
        var of = isRow ? function (x) { return (x / n) | 0; } : function (x) { return x % n; };
        var name = isRow ? rowName : colLabel;
        var lines = [], ci;
        for (ci = 0; ci < nc; ci++) {
          var set = {};
          doms[ci].forEach(function (x) { set[of(x)] = 1; });
          lines.push(Object.keys(set).map(Number));
        }
        lines.forEach(function (ls, owner) {
          if (ls.length !== 1) return;
          var reason = puz.chars[owner].name + ' has to be in ' + name(ls[0]) +
            ', so nobody else may use it.';
          for (var cj = 0; cj < nc; cj++) {
            if (cj === owner) continue;
            (function (line, rsn) {
              cut(cj, function (x) { return of(x) !== line; }, rsn);
            })(ls[0], reason);
          }
        });
        for (var line = 0; line < n; line++) {
          var who = -1, many = false;
          for (ci = 0; ci < nc; ci++) {
            if (lines[ci].indexOf(line) < 0) continue;
            if (who >= 0) { many = true; break; }
            who = ci;
          }
          if (many) continue;
          if (who < 0) { dead = true; return; }
          (function (w, L) {
            cut(w, function (x) { return of(x) === L; },
              'Somebody stood in ' + name(L) + ', and ' + puz.chars[w].name +
              ' is the only one who can.');
          })(who, line);
        }
      });
    }

    /* how many people each room held */
    function ruleRooms() {
      var want = {};
      clues.forEach(function (c) {
        if (c.t === 'alone') want[c.area] = 1;
        if (c.t === 'aloneWithSomeone') want[c.area] = 2;
        if (c.t === 'countArea') want[c.area] = c.k;
        if (c.t === 'emptyArea') want[c.area] = 0;
      });
      var noLoners = clues.some(function (c) { return c.t === 'noAreaWithOne'; });
      for (var ar = 0; ar < puz.areas.length; ar++) {
        var b = areaBounds(puz, doms, ar);
        if (noLoners && b.can <= 1) want[ar] = 0;
        if (!(ar in want)) continue;
        var cap = want[ar];
        if (b.can < cap || b.must > cap) { dead = true; return; }
        if (b.must !== cap) continue;
        var reason = cap === 0
          ? 'Nobody was ' + inArea(puz, ar) + '.'
          : 'The ' + puz.areas[ar] + ' held exactly ' + cap + ' ' +
            (cap === 1 ? 'person' : 'people') + ', already accounted for.';
        (function (area, rsn) {
          for (var ci = 0; ci < nc; ci++) {
            if (doms[ci].length && doms[ci].every(function (x) { return puz.areaOf[x] === area; })) continue;
            cut(ci, function (x) { return puz.areaOf[x] !== area; }, rsn);
          }
        })(ar, reason);
      }
    }

    /* the remaining clue shapes */
    function ruleExtras() {
      clues.forEach(function (c) {
        if (dead) return;
        var txt = c.text || clueText(puz, c);
        if (c.t === 'withGender' || c.t === 'someoneElseBesideObj') {
          cut(c.who, function (x) {
            return areaBounds(puz, doms, puz.areaOf[x]).can >= 2;
          }, '"' + txt + '" needs a room that can hold two.');
        }
        if (c.t === 'onlyOneOn') {
          for (var ci = 0; ci < nc; ci++) {
            if (ci === c.who) continue;
            (function (obj) {
              cut(ci, function (x) { return puz.objects[x] !== obj; },
                '"' + txt + '" keeps everybody else off ' + objDef(obj).label + '.');
            })(c.obj);
          }
        }
        if (c.t === 'manAndWomanIn') {
          ['m', 'f'].forEach(function (g) {
            var who = -1, many = false;
            for (var cj = 0; cj < nc; cj++) {
              if (puz.chars[cj].g !== g) continue;
              if (!doms[cj].some(function (x) { return puz.areaOf[x] === c.area; })) continue;
              if (who >= 0) { many = true; break; }
              who = cj;
            }
            if (many) return;
            if (who < 0) { dead = true; return; }
            cut(who, function (x) { return puz.areaOf[x] === c.area; },
              '"' + txt + '" needs ' + (g === 'm' ? 'a man' : 'a woman') + ' there, and ' +
              puz.chars[who].name + ' is the only one left who can be.');
          });
        }
      });
    }

    if (placed) {
      for (k = 0; k < nc; k++) {
        var at = placed[k];
        if (at == null || at < 0) continue;
        if (doms[k].indexOf(at) < 0) return { steps: [], conflict: k, solved: false, dead: true };
        doms[k] = [at]; fixed[k] = true; order[k] = []; killer[k] = {};
      }
    }

    var guard = 0;
    while (!dead && guard++ < 500) {
      var pick = -1;
      for (k = 0; k < nc; k++) {
        if (fixed[k] || doms[k].length !== 1) continue;
        if (pick < 0 || order[k].length < order[pick].length) pick = k;
      }
      if (pick >= 0) { emit(pick); continue; }
      changed = false;
      ruleSingles(); ruleRelations(); ruleLines(); ruleRooms(); ruleExtras();
      if (!changed) break;
    }

    return {
      steps: steps, doms: doms, dead: dead, conflict: -1,
      solved: !dead && fixed.every(function (f) { return f; })
    };
  }

  /* the sentences of an explanation, in reading order. Big candidate sets are
     counted rather than listed — "44 squares" helps, naming all 44 does not. */
  function stepLines(puz, step) {
    var nm = puz.chars[step.who].name, out = [], left = step.start.slice();
    if (step.clues.length) out.push(step.clues.join(' '));
    if (step.start.length > 1) {
      var lead = step.clues.length ? 'That fits ' : 'Start with ';
      out.push(step.start.length > 10
        ? lead + step.start.length + ' squares.'
        : lead + step.start.length + ' squares: ' + cellList(puz, step.start) + '.');
    }
    step.cuts.forEach(function (g) {
      left = left.filter(function (x) { return g.cells.indexOf(x) < 0; });
      if (g.cells.length <= 4) {
        out.push(g.reason + ' Out: ' + cellList(puz, g.cells) + '.');
      } else {
        out.push(g.reason + ' That rules out ' + g.cells.length + ' of them' +
          (left.length > 1 && left.length <= 8 ? ', leaving ' + cellList(puz, left) : '') + '.');
      }
    });
    out.push((step.start.length > 1 ? 'That leaves one square. ' : '') +
      nm + ' was ' + describeCell(puz, step.cell) + '.');
    return out;
  }
  function stepText(puz, step) { return stepLines(puz, step).join(' '); }

  root.MurdokuEngine = {
    OBJECTS: OBJECTS, objDef: objDef, occupiable: occupiable,
    repeatable: repeatable, inArea: inArea,
    besides: besides, besideObj: besideObj, isCorner: isCorner,
    areaHasObj: areaHasObj, areaCellsBesideObj: areaCellsBesideObj,
    headcount: headcount, evalClue: evalClue, clueText: clueText,
    domains: domains, propagate: propagate, solve: solve,
    murdererOf: murdererOf, violations: violations,
    walk: walk, stepText: stepText, stepLines: stepLines,
    cellName: cellName, colName: colName, describeCell: describeCell, cellList: cellList,
    rowOf: rowOf, colOf: colOf
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
