/* Re-words every clue in levels.js from the model, without touching a single
   puzzle. Use it after a wording fix in engine.js, so verified cases are not
   thrown away just because a sentence read badly.

   Usage: node tools/rebake.mjs                                             */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { MAPS } from './maps.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, '..');
await import(pathToFileURL(path.join(ROOT, 'engine.js')).href);
await import(pathToFileURL(path.join(ROOT, 'levels.js')).href);
const E = globalThis.MurdokuEngine;
const levels = globalThis.MURDOKU_LEVELS;

const art = (w) => ('AEIOU'.indexOf(w[0]) >= 0 ? 'an' : 'a');
function plural(w) {
  if (/man$/.test(w)) return w.slice(0, -3) + 'men';
  if (/(s|x|z|ch|sh)$/.test(w)) return w + 'es';
  if (/[^aeiou]y$/.test(w)) return w.slice(0, -1) + 'ies';
  return w + 's';
}
let changed = 0;
for (const L of levels) {
  const map = MAPS.find(m => m.id === L.id);
  const [role, other] = (map && map.roles) || ['Curator', 'Visitor'];
  for (const c of L.clues) {
    if (c.t === 'roleOnly') {
      c.role = role; c.other_role = other; c.a = art(role); c.b = art(other);
      c.rolePl = (map && map.roles && map.roles[2]) || plural(role);
    }
    if (c.t === 'roleMin') c.role = role;
    const text = E.clueText(L, c);
    if (text !== c.text) { console.log(L.id.padEnd(15), text); changed++; }
    c.text = text;
    if (!E.evalClue(L, c, L.solution)) throw new Error('clue no longer true: ' + text);
  }
}

const body = levels.map(p => JSON.stringify({
  id: p.id, title: p.title, difficulty: p.difficulty, blurb: p.blurb,
  n: p.n, areas: p.areas, areaOf: p.areaOf, objects: p.objects,
  chars: p.chars, clues: p.clues, victim: p.victim,
  murderer: p.murderer, solution: p.solution, rounds: p.rounds
})).join(',\n');
const head = fs.readFileSync(path.join(ROOT, 'levels.js'), 'utf8').split('\n')[0];
fs.writeFileSync(path.join(ROOT, 'levels.js'),
  head + '\nglobalThis.MURDOKU_LEVELS = [\n' + body + '\n];\n');
console.log('\nreworded ' + changed + ' clues across ' + levels.length + ' cases');
