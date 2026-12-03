/* Prints the deduction chain for a case, in order, in plain English.
   Usage: node tools/explain.mjs [case-id]                              */
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
await import(pathToFileURL(path.join(ROOT, 'engine.js')).href);
await import(pathToFileURL(path.join(ROOT, 'levels.js')).href);
const E = globalThis.MurdokuEngine;

const want = process.argv[2];
const cases = globalThis.MURDOKU_LEVELS.filter(L => !want || L.id === want);
if (!cases.length) { console.error('no such case'); process.exit(1); }

const wrap = (s, pad) => {
  const out = [];
  let line = '';
  for (const word of s.split(' ')) {
    if ((line + ' ' + word).trim().length > 76) { out.push(line); line = word; }
    else line = (line ? line + ' ' : '') + word;
  }
  if (line) out.push(line);
  return out.map((l, i) => (i ? pad : '') + l).join('\n');
};

let bad = 0;
for (const L of cases) {
  const w = E.walk(L);
  console.log('\n=== ' + L.title + '  (' + L.id + ', ' + L.difficulty + ', ' +
              L.n + 'x' + L.n + ')');
  console.log(w.solved ? w.steps.length + ' deductions, in order:'
                       : '!! NOT SOLVABLE BY DEDUCTION ALONE');
  if (!w.solved) bad++;
  w.steps.forEach((s, k) => {
    console.log('\n' + String(k + 1).padStart(2) + '. ' + L.chars[s.who].name +
                '  ->  ' + E.cellName(L, s.cell) + '   (' + s.cuts.length + ' cuts)');
    E.stepLines(L, s).forEach(line => console.log('    ' + wrap(line, '    ')));
  });
  if (w.solved) {
    const wrong = w.steps.filter(s => L.solution[s.who] !== s.cell);
    if (wrong.length) { bad++; console.log('\ncheck: MISMATCH'); }
    else console.log('\ncheck: matches the recorded solution');
  }
}
process.exit(bad ? 1 : 0);
