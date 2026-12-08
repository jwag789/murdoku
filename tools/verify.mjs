/* Independent check on levels.js: every case must have exactly one arrangement,
   and that arrangement must be the one recorded. Uses a plain brute-force over
   seatings rather than the engine's search, so a bug in the search cannot hide. */
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

import { faults } from './style.mjs';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
await import(pathToFileURL(path.join(ROOT, 'engine.js')).href);
await import(pathToFileURL(path.join(ROOT, 'levels.js')).href);
const E = globalThis.MurdokuEngine;
const LEVELS = globalThis.MURDOKU_LEVELS;

let bad = 0;
const fail = (id, msg) => { console.log('  FAIL ' + id + ': ' + msg); bad++; };

for (const L of LEVELS) {
  const n = L.n, N = n * n;

  if (L.areaOf.length !== N || L.objects.length !== N) fail(L.id, 'grid length');
  if (L.chars.length !== n) fail(L.id, 'cast size');

  // the recorded seating must be legal and satisfy every clue
  const rows = new Set(), cols = new Set();
  for (const i of L.solution) {
    rows.add((i / n) | 0); cols.add(i % n);
    if (!E.occupiable(L, i)) fail(L.id, 'someone stands on scenery at ' + i);
  }
  if (rows.size !== n || cols.size !== n) fail(L.id, 'row/column clash');
  for (const cl of L.clues) {
    if (!E.evalClue(L, cl, L.solution)) fail(L.id, 'clue false: ' + cl.text);
    if (cl.text !== E.clueText(L, cl)) fail(L.id, 'clue text drift: ' + cl.text);
  }

  // house style: variety, no bare "sitting", no victim by name, no offset
  // clue that is really a line clue in disguise
  for (const f of faults(E, L)) fail(L.id, 'house style: ' + f);

  // every suspect gets a card
  for (let ci = 0; ci < n; ci++) {
    if (!L.clues.some(c => c.who === ci)) fail(L.id, 'no clue for ' + L.chars[ci].name);
  }

  // murderer = the one sharing the victim's room
  const vArea = L.areaOf[L.solution[L.victim]];
  const roommates = L.solution.map((i, ci) => [i, ci])
    .filter(([i, ci]) => ci !== L.victim && L.areaOf[i] === vArea).map(([, ci]) => ci);
  if (roommates.length !== 1) fail(L.id, 'victim has ' + roommates.length + ' roommates');
  else if (roommates[0] !== L.murderer) fail(L.id, 'wrong murderer recorded');

  // brute force every seating; count those that satisfy all clues
  const free = [];
  for (let r = 0; r < n; r++) {
    free.push([]);
    for (let c = 0; c < n; c++) if (E.occupiable(L, r * n + c)) free[r].push(r * n + c);
  }
  /* Squares a suspect's own card rules out, worked out here with evalClue and
     nothing else, so the search below does not wander through seatings that
     were never possible. Each test is a necessary condition only:
       - a clue about one person alone must hold on that square;
       - a clue about "someone" needs at least one square where that someone
         could stand, in another row and column. */
  const ALONE = ['area', 'areaOr', 'besideObj', 'onObj', 'row', 'col', 'corner',
                 'objInAreaNotBeside', 'lineOneOf', 'sitting',
                 'lineHasObj', 'besideTwo', 'besideNothing'];
  const SOMEONE = ['offsetSomeoneOn', 'offsetSomeoneBeside', 'someoneElseBesideObj'];
  const cells = free.flat();
  const allowed = L.chars.map((_, ci) => {
    const ok = new Array(N).fill(false);
    const other = ci === 0 ? 1 : 0;
    for (const i of cells) {
      const p = new Array(n).fill(-1);
      p[ci] = i;
      ok[i] = L.clues.every(cl => {
        if (cl.who !== ci) return true;
        if (ALONE.includes(cl.t)) return E.evalClue(L, cl, p);
        if (cl.t === 'onlyOneOn' || cl.t === 'onlyGenderOn') return L.objects[i] === cl.obj;
        if (SOMEONE.includes(cl.t)) {
          return cells.some(y => {
            if (((y / n) | 0) === ((i / n) | 0) || y % n === i % n) return false;
            p[other] = y;
            const yes = E.evalClue(L, cl, p);
            p[other] = -1;
            return yes;
          });
        }
        return true;
      });
    }
    return ok;
  });
  const PAIR = ['dir', 'rowOffset', 'colOffset', 'colAdjacent', 'sameArea'];
  const counts = L.clues.filter(cl => cl.t === 'countOn' || cl.t === 'countBeside');
  const tooMany = (pos) => counts.some(cl => {
    let k = 0;
    for (const x of pos) {
      if (x >= 0 && (cl.t === 'countOn' ? L.objects[x] === cl.obj : E.besideObj(L, x, cl.obj))) k++;
    }
    return k > cl.k;
  });

  let count = 0, witness = null;
  const pos = new Array(n).fill(-1), usedC = new Array(n).fill(false);
  (function place(r) {
    if (count > 1) return;
    if (r === n) {
      for (const cl of L.clues) if (!E.evalClue(L, cl, pos)) return;
      count++; witness = pos.slice();
      return;
    }
    for (const i of free[r]) {
      const c = i % n;
      if (usedC[c]) continue;
      for (let ci = 0; ci < n; ci++) {
        if (pos[ci] >= 0 || !allowed[ci][i]) continue;
        pos[ci] = i; usedC[c] = true;
        // prune: a clue naming two people, both now seated, must already hold;
        // and a "exactly k people" clue cannot already be over its number
        let ok = !tooMany(pos);
        for (const cl of L.clues) {
          if (!ok) break;
          const who = cl.who, oth = cl.other;
          if (who == null || oth == null || pos[who] < 0 || pos[oth] < 0) continue;
          if (PAIR.includes(cl.t) && !E.evalClue(L, cl, pos)) ok = false;
        }
        if (ok) place(r + 1);
        pos[ci] = -1; usedC[c] = false;
        if (count > 1) return;
      }
    }
  })(0);

  if (count === 0) fail(L.id, 'brute force finds no solution');
  else if (count > 1) fail(L.id, 'brute force finds more than one solution');
  else if (witness.join() !== L.solution.join()) fail(L.id, 'brute force disagrees with recorded solution');

  // and it must come out by reasoning alone, with no guessing
  const logic = E.propagate(L, 80);
  if (!logic.solved) fail(L.id, 'cannot be solved by deduction alone');
  else if (logic.doms.map(d => d[0]).join() !== L.solution.join()) {
    fail(L.id, 'deduction reaches a different answer than the recorded one');
  }
  // nobody's card may hand over their square before any deduction is made
  const least = Math.min(...E.domains(L).filter((_, ci) => ci !== L.victim).map(d => d.length));
  const floor = { easy: 3, medium: 4, hard: 6 }[L.difficulty];
  if (least < floor) fail(L.id, 'a card leaves only ' + least + ' square(s) on its own; ' + L.difficulty + ' needs ' + floor);

  const twoLine = L.chars.filter((_, ci) => L.clues.filter(c => c.who === ci).length > 1).length;

  console.log('  ok   ' + L.id.padEnd(15) + L.difficulty.padEnd(7) + L.n + 'x' + L.n +
    String(L.clues.length).padStart(4) + ' clues  ' + logic.rounds + ' rounds  ' +
    twoLine + ' two-line  killer: ' + L.chars[L.murderer].name);
}
console.log(bad ? '\n' + bad + ' PROBLEM(S)' : '\nall ' + LEVELS.length + ' cases verified');
process.exit(bad ? 1 : 0);
