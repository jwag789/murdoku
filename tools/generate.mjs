/* Builds levels.js from tools/maps.mjs.

   Shape of a case, copied from how the real game reads: one clue per suspect,
   worded concretely ("she was beside a shrub", "he was sitting in a chair"),
   plus at most a couple of general clues. The board does the heavy lifting —
   props are dense enough that rows and columns run out of room quickly.

   Every case shipped must be solvable by deduction alone: engine.propagate()
   has to crack it without ever guessing.

   Usage: node tools/generate.mjs [--seed 1] [--only <id>] [--debug]            */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { MAPS } from './maps.mjs';
import { nameCast } from './names.mjs';
import { faults } from './style.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
await import(pathToFileURL(path.join(ROOT, 'engine.js')).href);
const E = globalThis.MurdokuEngine;

/* ---------- plumbing ---------- */
function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (rnd, arr) => arr[(rnd() * arr.length) | 0];
/* enough English to keep a job title from reading "Railwaymans" */
function plural(w) {
  if (/man$/.test(w)) return w.slice(0, -3) + 'men';
  if (/(s|x|z|ch|sh)$/.test(w)) return w + 'es';
  if (/[^aeiou]y$/.test(w)) return w.slice(0, -1) + 'ies';
  return w + 's';
}
function shuffle(rnd, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = (rnd() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* Concrete, physical clues are what the real puzzles lean on; lines and
   relations are fine in moderation but a board of nothing but "she was in the
   fifth column" reads like a spreadsheet. Lower rank = preferred. */
const FAMILY = {
  onObj: 'object', besideObj: 'object', onlyOneOn: 'object', onlyGenderOn: 'object',
  objInAreaNotBeside: 'object', someoneElseBesideObj: 'object', sitting: 'object',
  lineHasObj: 'object', besideTwo: 'object', besideNothing: 'object',
  area: 'room', areaOr: 'room', alone: 'room', aloneWithSomeone: 'room', corner: 'room',
  withGender: 'social', sameArea: 'social', aloneWith: 'social',
  dir: 'relation', rowOffset: 'relation', colOffset: 'relation', colAdjacent: 'relation',
  offsetSomeoneOn: 'relation', offsetSomeoneBeside: 'relation',
  row: 'line', col: 'line', lineOneOf: 'line'
};
const FAMILY_RANK = { object: 0, room: 1, social: 2, relation: 3, line: 4 };
const famRank = (cl) => FAMILY_RANK[FAMILY[cl.t]] ?? 2;

/* how many candidate sentences one suspect is costed on; every one of them
   costs a full domain sweep, so this is the generator's hot loop */
const POOL_CAP = 150;

const REASONS = {};
const bail = (why) => { REASONS[why] = (REASONS[why] || 0) + 1; return null; };

/* can every row be paired with a distinct column using only free squares? */
function hasSeating(n, free) {
  const colFor = new Array(n).fill(-1);
  const tryRow = (r, seen) => {
    for (let c = 0; c < n; c++) {
      if (!free[r * n + c] || seen[c]) continue;
      seen[c] = true;
      if (colFor[c] < 0 || tryRow(colFor[c], seen)) { colFor[c] = r; return true; }
    }
    return false;
  };
  for (let r = 0; r < n; r++) if (!tryRow(r, new Array(n).fill(false))) return false;
  return true;
}

function randomSeating(rnd, n, free) {
  const out = new Array(n).fill(-1), usedC = new Array(n).fill(false);
  const rows = shuffle(rnd, [...Array(n).keys()]);
  const rec = (k) => {
    if (k === n) return true;
    const r = rows[k];
    for (const c of shuffle(rnd, [...Array(n).keys()])) {
      if (usedC[c] || !free[r * n + c]) continue;
      usedC[c] = true; out[r] = r * n + c;
      if (rec(k + 1)) return true;
      usedC[c] = false; out[r] = -1;
    }
    return false;
  };
  return rec(0) ? out.filter(x => x >= 0) : null;
}

/* ---------- scene assembly ---------- */
function buildScene(map, rnd) {
  const n = map.layout.length, N = n * n;
  const keys = Object.keys(map.areas);
  const areas = keys.map(k => map.areas[k]);
  const areaOf = new Array(N);
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) areaOf[r * n + c] = keys.indexOf(map.layout[r][c]);
  }

  // A well-furnished crime scene is what makes "beside a shrub" worth anything
  // and what squeezes the rows and columns. Bigger grids need proportionally
  // more clutter before one clue per suspect can pin everything down.
  const count = Math.round(N * (n >= 9 ? 0.44 : n === 8 ? 0.38 : 0.32));

  for (let attempt = 0; attempt < 300; attempt++) {
    const objects = new Array(N).fill(null);
    // one of everything in the palette, then fill out with the props a room
    // can plausibly hold several of
    const fillers = map.props.filter(E.repeatable);
    const want = map.props.concat(
      fillers.length
        ? Array.from({ length: Math.max(0, count - map.props.length) }, () => pick(rnd, fillers))
        : []
    );
    const cells = shuffle(rnd, [...Array(N).keys()]);
    want.forEach((prop, k) => { if (k < cells.length) objects[cells[k]] = prop; });

    const free = objects.map(o => !o || !!E.objDef(o).sit);
    if (!hasSeating(n, free)) continue;

    // every room needs somewhere to stand, or its name never appears in a clue
    const room = new Array(areas.length).fill(0);
    for (let i = 0; i < N; i++) if (free[i]) room[areaOf[i]]++;
    if (room.some(x => x === 0)) continue;

    return { n, areas, areaOf, objects, free };
  }
  return null;
}

/* ---------- candidate clues ----------
   Everything here is true of `sol`. Ordered so the concrete, physical clues
   the real game favours get picked first. */
function candidates(puz, sol, rnd) {
  const n = puz.n, nc = puz.chars.length;
  const props = [...new Set(puz.objects.filter(Boolean))];
  const murderer = E.murdererOf(puz, sol);
  const victimArea = puz.areaOf[sol[puz.victim]];

  const perChar = [];
  for (let ci = 0; ci < nc; ci++) {
    if (ci === puz.victim) continue;
    const i = sol[ci], r = (i / n) | 0, c = i % n, a = puz.areaOf[i];
    const here = E.headcount(puz, sol, a);
    const mine = [];
    const add = (cl) => mine.push(cl);

    // on something
    if (puz.objects[i]) {
      add({ t: 'onObj', who: ci, obj: puz.objects[i] });
      const alone = !sol.some((x, k) => k !== ci && puz.objects[x] === puz.objects[i]);
      if (alone) add({ t: 'onlyOneOn', who: ci, obj: puz.objects[i] });
    }
    // beside something
    for (const p of props) if (E.besideObj(puz, i, p)) add({ t: 'besideObj', who: ci, obj: p });
    for (const p of shuffle(rnd, props.filter(p => !E.besideObj(puz, i, p))).slice(0, 3)) {
      add({ t: 'besideObj', who: ci, obj: p, neg: true });
    }
    for (const p of props) {
      if (E.areaHasObj(puz, a, p) && !E.besideObj(puz, i, p)) {
        add({ t: 'objInAreaNotBeside', who: ci, obj: p });
      }
    }
    // two things at once, or nothing at all
    const near = props.filter(p => E.besideObj(puz, i, p));
    for (let x = 0; x < near.length; x++) {
      for (let y = x + 1; y < near.length; y++) add({ t: 'besideTwo', who: ci, objs: [near[x], near[y]] });
    }
    if (E.besideNothing(puz, i)) add({ t: 'besideNothing', who: ci });
    // what else stood along their row or column, walls or no walls
    for (const axis of ['row', 'col']) {
      const there = props.filter(p => E.lineHasObj(puz, axis, i, p));
      const absent = props.filter(p => !E.lineHasObj(puz, axis, i, p));
      for (const p of shuffle(rnd, there).slice(0, 2)) add({ t: 'lineHasObj', who: ci, axis, obj: p });
      for (const p of shuffle(rnd, absent).slice(0, 2)) add({ t: 'lineHasObj', who: ci, axis, obj: p, neg: true });
    }
    // rooms
    add({ t: 'area', who: ci, area: a });
    const others = [...Array(puz.areas.length).keys()].filter(x => x !== a);
    if (others.length) {
      add({ t: 'area', who: ci, area: pick(rnd, others), neg: true });
      add({ t: 'areaOr', who: ci, areas: shuffle(rnd, [a, pick(rnd, others)]) });
    }
    if (here === 1) add({ t: 'alone', who: ci, area: a });
    // the murderer announcing "alone with someone" all but names them
    if (here === 2 && ci !== murderer) add({ t: 'aloneWithSomeone', who: ci, area: a });
    if (E.isCorner(puz, i)) add({ t: 'corner', who: ci });
    else add({ t: 'corner', who: ci, neg: true });
    /* no bare "she was sitting": a card names the thing — in a chair, on a
       bench — which onObj above already says */
    // whichever of their own gender shared the prop they were on
    if (puz.objects[i]) {
      const obj = puz.objects[i];
      const sameG = sol.some((x, k) => k !== ci && puz.objects[x] === obj && puz.chars[k].g === puz.chars[ci].g);
      const otherG = sol.some((x, k) => k !== ci && puz.objects[x] === obj);
      if (!sameG && otherG) add({ t: 'onlyGenderOn', who: ci, obj });
    }
    // lines
    add({ t: 'row', who: ci, r });
    add({ t: 'col', who: ci, c });
    for (const [axis, v] of [['row', r], ['col', c]]) {
      if (v === 0 || v === n - 1) add({ t: 'lineOneOf', who: ci, axis, ks: [0, n - 1] });
      else add({ t: 'lineOneOf', who: ci, axis, ks: [0, n - 1], neg: true });
      const spare = [...Array(n).keys()].filter(x => x !== v);
      add({ t: 'lineOneOf', who: ci, axis, ks: [v, pick(rnd, spare)].sort((x, y) => x - y) });
    }
    // other people
    for (let cj = 0; cj < nc; cj++) {
      if (cj === ci) continue;
      const j = sol[cj], dr = r - ((j / n) | 0), dc = c - (j % n);
      const d = (dr < 0 ? 'N' : 'S') + (dc < 0 ? 'W' : 'E');
      const same = puz.areaOf[j] === a;
      /* the victim is who the case is about, not a landmark: no card places
         a suspect by naming them. (Unnamed "someone" clues below may still
         happen to be about the victim.) */
      const named = cj !== puz.victim;
      if (!named) { /* fall through to the unnamed clues */ }
      else if (dr !== 0 && dc !== 0) {
        add({ t: 'dir', who: ci, other: cj, d });
        add({ t: 'dir', who: ci, other: cj, d, same });
      } else {
        const one = dr !== 0 ? d[0] : d[1];
        add({ t: 'dir', who: ci, other: cj, d: one });
        add({ t: 'dir', who: ci, other: cj, d: one, same });
      }
      if (named) {
        if (Math.abs(dr) <= 2 && dr !== 0) add({ t: 'rowOffset', who: ci, other: cj, k: dr });
        if (Math.abs(dc) <= 3 && dc !== 0) add({ t: 'colOffset', who: ci, other: cj, k: dc });
        add(Math.abs(dc) === 1
          ? { t: 'colAdjacent', who: ci, other: cj }
          : { t: 'colAdjacent', who: ci, other: cj, neg: true });
      }
      // "he was with Basil" / "she was not with Clara" — but never a sentence
      // that would hand over the victim's room-mate
      if (!named) { /* nothing */ }
      else if (a !== victimArea && puz.areaOf[j] !== victimArea) {
        add({ t: 'sameArea', who: ci, other: cj, neg: !same });
        if (same && here === 2) add({ t: 'aloneWith', who: ci, other: cj });
      } else if (!same) {
        add({ t: 'sameArea', who: ci, other: cj, neg: true });
      }
      /* "exactly two columns east of her, someone was beside a statue" — one
         offset clue per neighbour, not one per neighbour per prop, or a 12x12
         board generates tens of thousands of candidates to cost */
      const axes = shuffle(rnd, [['row', dr], ['col', dc]]);
      for (const [axis, k] of axes) {
        if (k === 0 || Math.abs(k) > 3) continue;
        const off = -k;                   // from ci's square to cj's square
        const near = props.filter(pr => E.besideObj(puz, j, pr));
        if (puz.objects[j]) add({ t: 'offsetSomeoneOn', who: ci, axis, k: off, obj: puz.objects[j] });
        if (near.length) add({ t: 'offsetSomeoneBeside', who: ci, axis, k: off, obj: pick(rnd, near) });
        break;                            // one axis per neighbour is plenty
      }
    }
    // who else was in the room
    if (a !== victimArea || ci === murderer) {
      for (const g of ['m', 'f']) {
        if (sol.some((x, k) => k !== ci && puz.areaOf[x] === a && puz.chars[k].g === g)) {
          add({ t: 'withGender', who: ci, g });
        }
      }
      for (const p of props) {
        if (sol.some((x, k) => k !== ci && puz.areaOf[x] === a && E.besideObj(puz, x, p))) {
          add({ t: 'someoneElseBesideObj', who: ci, obj: p });
        }
      }
    }
    perChar.push(shuffle(rnd, mine).slice(0, POOL_CAP));
  }

  const general = [];
  const counts = puz.areas.map((_, a) => E.headcount(puz, sol, a));
  if (!counts.some(k => k === 1)) general.push({ t: 'noAreaWithOne' });
  puz.areas.forEach((_, a) => {
    const inThere = sol.map((x, k) => [x, k]).filter(([x]) => puz.areaOf[x] === a).map(([, k]) => k);
    if (inThere.some(k => puz.chars[k].g === 'm') && inThere.some(k => puz.chars[k].g === 'f')) {
      general.push({ t: 'manAndWomanIn', area: a });
    }
    if (counts[a] === 0) general.push({ t: 'emptyArea', area: a });
    else if (counts[a] <= 5) general.push({ t: 'countArea', area: a, k: counts[a] });
  });
  if (counts.every(k => k > 0)) general.push({ t: 'noEmptyArea' });

  // "there was exactly one person beside a table"
  for (const p of props) {
    const on = sol.filter(x => puz.objects[x] === p).length;
    if (on >= 1 && on <= 3) general.push({ t: 'countOn', obj: p, k: on });
    const by = sol.filter(x => E.besideObj(puz, x, p)).length;
    if (by >= 1 && by <= 3) general.push({ t: 'countBeside', obj: p, k: by });
  }

  /* The faction rule the real expert puzzles lean on: the first few names on
     the list hold a job, and only they were allowed in certain rooms. The cast
     is already lettered A, B, C… so "everyone from Annika to Edda" is a clean
     way to name a prefix of it. */
  const byName = [...Array(nc).keys()].sort((x, y) =>
    puz.chars[x].name < puz.chars[y].name ? -1 : 1);
  const [roleName, otherName] = puz.roles || ['Curator', 'Visitor'];
  const art = (w) => ('AEIOU'.indexOf(w[0]) >= 0 ? 'an' : 'a');
  const rolePl = (puz.roles && puz.roles[2]) || plural(roleName);
  for (let m = 2; m <= nc - 2; m++) {
    const members = byName.slice(0, m);
    if (members.indexOf(puz.victim) >= 0) continue;          // the victim holds no job
    const inSet = (k) => members.indexOf(k) >= 0;
    const only = [], withOne = [];
    puz.areas.forEach((_, a) => {
      const here = sol.map((x, k) => [x, k]).filter(([x]) => puz.areaOf[x] === a).map(([, k]) => k);
      if (here.some(k => !inSet(k))) return;                 // an outsider stood there
      only.push(a);
      if (here.length) withOne.push(a);
    });
    // it has to shut somebody out, and it cannot shut out the whole board
    if (!only.length || only.length >= puz.areas.length) continue;
    const base = { members, areas: only, role: roleName, other_role: otherName,
                   rolePl, a: art(roleName), b: art(otherName) };
    general.push({ t: 'roleOnly', ...base });
    if (withOne.length) general.push({ t: 'roleMin', members, areas: withOne, role: roleName });
  }
  return { perChar, general: shuffle(rnd, general) };
}

/* The fewest squares any suspect is left with after reading nothing but the
   cards on the table and looking at the board. A card that leaves one square
   ("beside a lamp", with one lamp and one free square next to it) is not a
   clue, it is the answer — no case may open with one. */
function opening(puz) {
  const doms = E.domains(puz);
  let least = Infinity;
  doms.forEach((d, ci) => { if (ci !== puz.victim) least = Math.min(least, d.length); });
  return least;
}

/* a case already on file that today's house style would not have dealt */
function offHouseStyle(puz) {
  return faults(E, puz).length > 0;
}

/* ---------- one attempt at a case ---------- */
function attempt(map, seed, cfg) {
  const rnd = rng(seed);
  const scene = buildScene(map, rnd);
  if (!scene) return bail('scene');
  const { n, areas, areaOf, objects, free } = scene;

  const seats = randomSeating(rnd, n, free);
  if (!seats) return bail('seats');
  const order = shuffle(rnd, [...Array(n).keys()]);
  const sol = new Array(n);
  order.forEach((ci, k) => { sol[ci] = seats[k]; });

  // the victim shared a room with exactly one other person
  const pairs = [];
  for (let ci = 0; ci < n; ci++) {
    if (E.headcount(scene, sol, areaOf[sol[ci]]) === 2) pairs.push(ci);
  }
  if (!pairs.length) return bail('no-pair');

  const puz = {
    id: map.id, title: map.title, difficulty: map.difficulty, blurb: map.blurb,
    n, areas, areaOf, objects, roles: map.roles,
    chars: map.cast.map(([name, g]) => ({ name, g })),
    clues: [], victim: pick(rnd, pairs), solution: sol
  };
  /* the cast is lettered A, B, C… in maps.mjs; now that we know who died,
     that one takes the V so the panel always names the victim last */
  nameCast(puz.chars.map(c => c.g), puz.victim, MAPS.indexOf(map))
    .forEach((name, ci) => { puz.chars[ci].name = name; });
  puz.clues = [{ t: 'victim', who: puz.victim }];
  const murderer = E.murdererOf(puz, sol);
  if (murderer < 0) return bail('no-killer');

  const pool = candidates(puz, sol, rnd);
  for (const cl of pool.perChar.flat().concat(pool.general)) {
    if (!E.evalClue(puz, cl, sol)) throw new Error('bad candidate ' + JSON.stringify(cl));
  }
  // a card that names its own square (or near enough) never reaches the table
  const alone = (cl) => {
    puz.clues = [{ t: 'victim', who: puz.victim }, cl];
    return E.domains(puz)[cl.who].length;
  };
  pool.perChar = pool.perChar.map(list => list.filter(cl => alone(cl) >= cfg.minOpen));

  // one clue per suspect to start with, each the strongest of a few
  const owner = [];                       // suspect index -> their slot in pool.perChar
  let slot = 0;
  for (let ci = 0; ci < n; ci++) owner[ci] = ci === puz.victim ? -1 : slot++;

  const chosen = new Map();               // suspect -> [clue, ...]
  const spoken = new Set();               // sentences already on a card
  const used = new Map();                 // clue shape -> how often it is on the board
  const strength = (cl) => {
    puz.clues = [{ t: 'victim', who: puz.victim }, cl];
    return E.domains(puz)[cl.who].length;
  };
  for (let ci = 0; ci < n; ci++) {
    if (ci === puz.victim) continue;
    const ranked = pool.perChar[owner[ci]]
      .filter(c => !spoken.has(E.clueText(puz, c)))
      .sort((x, y) => strength(x) - strength(y));
    if (!ranked.length) return bail('no-clue');
    /* take the sharpest handful, then favour a flavourful family — and one
       whose shape has not been used yet, so a case is not eight cards all
       saying "she was beside a ..." */
    /* Repeats get steadily dearer and never stop getting dearer, so a board
       cannot end up with five cards all reading "there was a X in her area,
       and she was not beside it" just because that shape ranks well. */
    const taste = (c) => famRank(c) * 3 + (used.get(c.t) || 0) * 2;
    const shortlist = ranked.slice(0, cfg.choice * 3).sort((x, y) => taste(x) - taste(y));
    /* and not a card that breaks house style with the ones already dealt */
    const sofar = [{ t: 'victim', who: puz.victim }].concat([...chosen.values()].flat());
    const clean = shortlist.filter(c => { puz.clues = sofar.concat([c]); return !faults(E, puz).length; });
    const got = pick(rnd, (clean.length ? clean : shortlist).slice(0, cfg.choice));
    spoken.add(E.clueText(puz, got));
    used.set(got.t, (used.get(got.t) || 0) + 1);
    chosen.set(ci, [got]);
  }

  let generals = [];
  const setClues = () => {
    puz.clues = [{ t: 'victim', who: puz.victim }]
      .concat([...chosen.values()].flat()).concat(generals);
  };
  const twoClued = () => [...chosen.values()].filter(v => v.length > 1).length;

  /* Grow the case by whatever move leaves a human with the least left to work
     out. Everything is judged with propagate(), the deduction-only solver, so
     a case is playable by construction instead of being checked afterwards.
     Uniqueness is proved independently by tools/verify.mjs. */
  setClues();
  let state = E.propagate(puz, 60);
  if (state.dead) throw new Error('clues contradict the solution');
  let flaws = faults(E, puz).length;

  for (let round = 0; !state.solved; round++) {
    if (round > (cfg.grow || 24)) return bail('too-long');

    const moves = [];
    const suspects = shuffle(rnd, [...chosen.keys()]);
    for (const ci of suspects) {
      if (chosen.get(ci).length !== 1) continue;
      const now = chosen.get(ci)[0];
      for (const c of pool.perChar[owner[ci]].slice(0, cfg.sample)) {
        if (c !== now) moves.push({ kind: 'swap', ci, clue: c });
      }
    }
    if (generals.length < cfg.generals) {
      for (const g of pool.general) if (!generals.includes(g)) moves.push({ kind: 'general', clue: g });
    }
    if (twoClued() < cfg.twoClued) {
      // a case that is being inched towards its answer burns through moves, so
      // let every suspect offer a second sentence rather than the first three
      for (const ci of suspects.slice(0, cfg.aimHard ? suspects.length : 3)) {
        if (chosen.get(ci).length !== 1) continue;
        for (const c of pool.perChar[owner[ci]].slice(0, cfg.sample)) {
          if (c !== chosen.get(ci)[0]) moves.push({ kind: 'add', ci, clue: c });
        }
      }
    }

    const apply = (mv) => {
      if (mv.kind === 'swap') { mv.prev = chosen.get(mv.ci); chosen.set(mv.ci, [mv.clue]); }
      else if (mv.kind === 'add') { mv.prev = chosen.get(mv.ci); chosen.set(mv.ci, mv.prev.concat([mv.clue])); }
      else generals.push(mv.clue);
      setClues();
    };
    const undo = (mv) => {
      if (mv.kind === 'general') generals = generals.filter(x => x !== mv.clue);
      else chosen.set(mv.ci, mv.prev);
      setClues();
    };

    const said = () => new Set([...chosen.values()].flat().concat(generals).map(c => E.clueText(puz, c)));

    let best = null;
    for (const mv of shuffle(rnd, moves).slice(0, cfg.moves)) {
      const before = said();
      if (mv.kind !== 'swap' && before.has(E.clueText(puz, mv.clue))) continue;
      if (mv.kind === 'swap') {
        const without = new Set([...chosen.entries()]
          .filter(([k]) => k !== mv.ci).map(([, v]) => v).flat()
          .concat(generals).map(c => E.clueText(puz, c)));
        if (without.has(E.clueText(puz, mv.clue))) continue;
      }
      apply(mv);
      // two cards, or a card and a general clue, must not add up to a giveaway
      // nor may a move make the board read worse than it already does
      const now = faults(E, puz).length;
      const tooOpen = now > flaws || opening(puz) < cfg.minOpen;
      const r = tooOpen ? null : E.propagate(puz, 60);
      undo(mv);
      if (tooOpen || r.dead) continue;
      const left = r.solved ? -1 : r.left;
      if (left >= state.left) continue;                 // that move settled nothing
      const sameShape = [...chosen.values()].flat().concat(generals)
        .filter(c => c.t === mv.clue.t).length;
      const tidy = (mv.kind === 'swap' ? 0 : 0.5) +
        famRank(mv.clue) * 0.01 + Math.max(0, sameShape - 1) * 0.35;
      /* Always take the clue that gets closest to the answer. (Inching towards
         it instead — the smallest step that is still a step — reads like the
         way to build a hard case, but the greedy search walks straight into a
         plateau where no single clue change settles anything, and nine cases
         in ten die there. Difficulty is bought by weaker candidate clues and
         by picking the hardest case out of many, not by crawling.) */
      const score = left + tidy;
      if (!best || score < best.score) best = { mv, score, r, now };
    }
    if (!best) return bail('no-move');
    apply(best.mv);
    state = best.r;
    flaws = best.now;
  }

  // drop anything the deduction no longer needs
  for (const g of generals.slice()) {
    const back = generals;
    generals = generals.filter(x => x !== g);
    setClues();
    if (!E.propagate(puz, 60).solved) { generals = back; setClues(); }
  }
  for (const ci of [...chosen.keys()]) {
    const list = chosen.get(ci);
    if (list.length < 2) continue;
    for (const cl of list.slice(1)) {
      chosen.set(ci, chosen.get(ci).filter(x => x !== cl));
      setClues();
      if (!E.propagate(puz, 60).solved) { chosen.set(ci, list); setClues(); }
    }
  }
  setClues();

  if (opening(puz) < cfg.minOpen) return bail('giveaway');
  if (faults(E, puz).length) return bail('style');
  const logic = E.propagate(puz, 60);
  if (!logic.solved) return bail('needs-guessing');
  if (logic.doms.map(d => d[0]).join() !== sol.join()) throw new Error('unsound propagation');
  if (logic.rounds < cfg.minRounds) return bail('too-easy');
  if (logic.rounds > cfg.maxRounds) return bail('too-hard');

  const chain = E.walk(puz);
  if (!chain.solved) return bail('no-chain');
  const peak = Math.max(...chain.steps.map(s => s.cuts.length));
  if (peak < cfg.minPeak) return bail('flat');
  if (peak > cfg.maxPeak) return bail('grindy');
  puz.peak = peak;

  puz.murderer = murderer;
  puz.rounds = logic.rounds;
  puz.blurb = puz.blurb.replace('{victim}', puz.chars[puz.victim].name);
  puz.clues.forEach(cl => { cl.text = E.clueText(puz, cl); });
  return puz;
}

/* ---------- drive ---------- */
const argN = (f, d) => process.argv.includes(f) ? Number(process.argv[process.argv.indexOf(f) + 1]) : d;
const seedArg = argN('--seed', 1);
const ONLY = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : null;
const DEBUG = process.argv.includes('--debug');
const TRIES = argN('--tries', 3000);
const MERGE = process.argv.includes('--merge');
/* --probe drops the difficulty gates and reports what the board actually
   produces, so the bands can be set from measurements instead of guesses */
const PROBE = process.argv.includes('--probe');

let existing = [];
{
  const f = path.join(ROOT, 'levels.js');
  if (fs.existsSync(f)) {
    await import(pathToFileURL(f).href + '?t=' + Date.now());
    existing = (globalThis.MURDOKU_LEVELS || []).slice();
  }
}
const lineCount = (p) => p.clues.filter(c => FAMILY[c.t] === 'line').length;
const WANT = argN('--want', 12);

/* minOpen is the fewest squares any one suspect's cards may leave before the
   first deduction: nobody gets handed their square. minRounds/maxRounds count
   passes of the deduction solver. minPeak/maxPeak count the eliminations the
   single hardest step needs — the thing that actually decides whether a case
   feels brisk or like a slog, and the reason hard used to play like medium. */
/* The bands used to overlap — a medium could peak as hard as a hard, and the
   tidiest-first sort then picked the gentlest case in the band, so hard played
   like medium on a bigger board. The peak ranges no longer meet, and the two
   top tiers pick the HARDEST case they found rather than the neatest. */
const CFG = {
  easy:   { choice: 2, generals: 1, twoClued: 1, sample: 14, moves: 40, minOpen: 3,
            minRounds: 3, maxRounds: 6,  minPeak: 2,  maxPeak: 7 },
  medium: { choice: 3, generals: 2, twoClued: 2, sample: 18, moves: 60, minOpen: 4,
            minRounds: 4, maxRounds: 9,  minPeak: 7,  maxPeak: 11 },
  hard:   { choice: 5, generals: 2, twoClued: 3, sample: 24, moves: 80, minOpen: 6,
            minRounds: 5, maxRounds: 18, minPeak: 13, maxPeak: 34, aimHard: true },
  expert: { choice: 6, generals: 3, twoClued: 4, sample: 28, moves: 90, minOpen: 7,
            minRounds: 5, maxRounds: 40, minPeak: 15, maxPeak: 80, aimHard: true }
};

const levels = [];
for (const map of (ONLY ? MAPS.filter(m => m.id === ONLY) : MAPS)) {
  const cfg = PROBE
    ? { ...CFG[map.difficulty], minRounds: 1, maxRounds: 99, minPeak: 1, maxPeak: 999 }
    : CFG[map.difficulty];
  const found = [];
  const t0 = Date.now();
  for (const k of Object.keys(REASONS)) delete REASONS[k];
  for (let s = 0; s < TRIES && found.length < WANT; s++) {
    let p = null;
    try { p = attempt(map, seedArg * 1000003 + s, cfg); } catch (e) { /* retry */ }
    if (p) found.push(p);
  }
  if (DEBUG) {
    console.log('  ' + ((Date.now() - t0) / 1000).toFixed(1) + 's  found ' + found.length +
      '  bail ' + JSON.stringify(REASONS));
  }
  if (PROBE && found.length) {
    const col = (f) => { const v = found.map(f).sort((a, b) => a - b);
      return v[0] + '-' + v[v.length - 1] + ' (mid ' + v[v.length >> 1] + ')'; };
    console.log('  ' + map.id.padEnd(15) + 'rounds ' + col(p => p.rounds).padEnd(18) +
      'peak ' + col(p => p.peak));
  }
  // a case already in the file only stands if it meets today's standard
  let prior = existing.find(x => x.id === map.id);
  if (prior && (opening(prior) < cfg.minOpen || offHouseStyle(prior))) prior = null;
  if (!found.length) {
    if (prior) { levels.push(prior); console.log(map.id.padEnd(15), 'kept existing case'); continue; }
    console.error('no case for ' + map.id); process.exit(1);
  }

  // prefer the tidiest card layout: one line each, few general clues
  const lineClues = (p) => p.clues.filter(c => FAMILY[c.t] === 'line').length;
  const flavour = (p) => new Set(p.clues.map(c => c.t)).size;
  const grind = (p) => p.peak * 10 + p.rounds;
  found.sort((a, b) => cfg.aimHard
    ? (grind(b) - grind(a)) ||
      (a.clues.length - b.clues.length) ||
      (flavour(b) - flavour(a))
    : (a.clues.length - b.clues.length) ||
      (flavour(b) - flavour(a)) ||
      (lineClues(a) - lineClues(b)) ||
      (a.rounds - b.rounds));
  let best = found[0];
  // only displace a case already in the file if this one reads better
  if (prior && lineCount(prior) <= lineCount(best) && prior.clues.length <= best.clues.length) {
    levels.push(prior);
    console.log(map.id.padEnd(15), 'kept existing case (' + lineCount(prior) + ' line clues)');
    continue;
  }
  levels.push(best);
  const twoLine = best.chars.filter((_, ci) => best.clues.filter(c => c.who === ci).length > 1).length;
  console.log(
    best.id.padEnd(15), best.difficulty.padEnd(7), best.n + 'x' + best.n,
    String(best.clues.length).padStart(2) + ' clues',
    'peak ' + String(best.peak).padStart(2),
    String(best.clues.filter(c => c.who == null).length) + ' general',
    twoLine + ' two-line',
    String(best.rounds).padStart(2) + ' rounds',
    'victim ' + best.chars[best.victim].name.padEnd(9),
    'killer ' + best.chars[best.murderer].name);
}

/* A run that only touches some maps must hand back the rest untouched —
   writing levels.js is a whole-file replacement. */
for (const old of existing) if (!levels.some(l => l.id === old.id)) levels.push(old);
levels.sort((a, b) => MAPS.findIndex(m => m.id === a.id) - MAPS.findIndex(m => m.id === b.id));
if (levels.length < existing.length) {
  throw new Error('refusing to write ' + levels.length + ' cases over ' + existing.length);
}

const body = levels.map(p => JSON.stringify({
  id: p.id, title: p.title, difficulty: p.difficulty, blurb: p.blurb,
  n: p.n, areas: p.areas, areaOf: p.areaOf, objects: p.objects,
  chars: p.chars, clues: p.clues, victim: p.victim,
  murderer: p.murderer, solution: p.solution, rounds: p.rounds, peak: p.peak
})).join(',\n');

fs.writeFileSync(path.join(ROOT, 'levels.js'),
  '/* Generated by tools/generate.mjs --seed ' + seedArg + ' — do not edit by hand. */\n' +
  'globalThis.MURDOKU_LEVELS = [\n' + body + '\n];\n');

console.log('\nwrote levels.js (' + levels.length + ' cases)');
