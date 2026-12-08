/* House style for a finished case — the things that make a board read as a
   puzzle rather than a form. Shared by the generator, which steers by it, and
   the verifier, which refuses a case that breaks it.

   faults(E, puz) returns a list of plain-English complaints; empty is good. */

/* how often one shape of sentence may appear on a board */
const CAP = 2;
/* shapes that read alike to a player are counted together */
const GROUPS = {
  'not beside': (c) => c.t === 'objInAreaNotBeside' || (c.t === 'besideObj' && c.neg),
  'named row or column': (c) => c.t === 'row' || c.t === 'col',
  'exact offset from a named person': (c) => c.t === 'rowOffset' || c.t === 'colOffset' || c.t === 'colAdjacent'
};
const GROUP_CAP = { 'not beside': 2, 'named row or column': 1, 'exact offset from a named person': 3 };

export function faults(E, puz, doms) {
  const out = [];
  const cards = puz.clues.filter(c => c.t !== 'victim');

  if (cards.some(c => c.t === 'sitting')) out.push('a bare "sitting" clue');
  if (cards.some(c => c.other != null && c.other === puz.victim)) out.push('a clue names the victim');

  const tally = {};
  cards.forEach(c => { tally[c.t] = (tally[c.t] || 0) + 1; });
  Object.keys(tally).forEach(t => {
    if (tally[t] > CAP) out.push(tally[t] + ' clues of the shape "' + t + '"');
  });
  Object.keys(GROUPS).forEach(g => {
    const k = cards.filter(GROUPS[g]).length;
    if (k > GROUP_CAP[g]) out.push(k + ' "' + g + '" clues');
  });

  /* "Henry was in the seventh column" next to "she was one column west of
     Henry" is just "she was in the sixth column" with extra reading. An exact
     offset is only a deduction if neither end is already nailed to a line or
     two by what the cards say outright. */
  doms = doms || E.domains(puz);
  const lines = (ci, axis) => new Set(doms[ci].map(x => axis === 'row' ? (x / puz.n) | 0 : x % puz.n)).size;
  cards.forEach(c => {
    const axis = c.t === 'rowOffset' ? 'row' : (c.t === 'colOffset' || c.t === 'colAdjacent') ? 'col' : null;
    if (!axis) return;
    if (lines(c.who, axis) <= 2 || lines(c.other, axis) <= 2) {
      out.push('an offset clue hangs off someone whose ' + axis + ' is already given');
    }
  });
  return out;
}
