/* Who the suspects are called.
   One letter per suspect, in order, so a card's initial is unambiguous on the
   board and the panel reads A, B, C… down the page. The victim is always the
   V — once you know that, you never have to hunt for whose case it is.
   Each letter carries a few names so the cases do not all read the same. */
export const POOL = {
  A: { f: ['Agatha', 'Agnes', 'Annika', 'Adele'],      m: ['Alistair', 'Ambrose', 'Arthur', 'Augustin'] },
  B: { f: ['Beatrix', 'Birdie', 'Bridget', 'Blanche'], m: ['Bertram', 'Barnaby', 'Basil', 'Bruno'] },
  C: { f: ['Cecily', 'Clara', 'Cosima', 'Constance'],  m: ['Cornelius', 'Caspar', 'Colm', 'Clement'] },
  D: { f: ['Delphine', 'Dorothea', 'Daphne', 'Doreen'], m: ['Desmond', 'Dermot', 'Dmitri', 'Duncan'] },
  E: { f: ['Esme', 'Elspeth', 'Edda', 'Eloise'],       m: ['Edgar', 'Eamon', 'Elliot', 'Emrys'] },
  F: { f: ['Faye', 'Flora', 'Fenella', 'Freda'],       m: ['Fergus', 'Felix', 'Finn', 'Fitz'] },
  G: { f: ['Greta', 'Georgina', 'Giselle', 'Golda'],   m: ['Gideon', 'Gus', 'Godfrey', 'Gaspard'] },
  H: { f: ['Hazel', 'Harriet', 'Hilda', 'Honora'],     m: ['Horace', 'Hugo', 'Halvor', 'Hamish'] },
  I: { f: ['Imogen', 'Ingrid', 'Iris', 'Isolde'],      m: ['Ignatius', 'Ivo', 'Ira', 'Idris'] },
  J: { f: ['Juno', 'Judith', 'Jessamy', 'Jolanda'],    m: ['Jasper', 'Jules', 'Jonas', 'Joachim'] },
  K: { f: ['Katya', 'Kerensa', 'Kirsa', 'Kazia'],      m: ['Konrad', 'Kaleb', 'Kester', 'Klaus'] },
  L: { f: ['Lenore', 'Lavinia', 'Liesel', 'Lucia'],    m: ['Lysander', 'Lorcan', 'Laszlo', 'Leander'] },
  M: { f: ['Mireille', 'Maeve', 'Mathilde', 'Marta'],  m: ['Mortimer', 'Magnus', 'Marek', 'Mathias'] },
  N: { f: ['Nerys', 'Noor', 'Natalya', 'Nadia'],       m: ['Nikolai', 'Nathaniel', 'Nestor', 'Niall'] },
  V: { f: ['Vera', 'Viola', 'Vivienne', 'Verity'],     m: ['Victor', 'Vaughn', 'Vernon', 'Val'] }
};
export const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J',
                        'K', 'L', 'M', 'N'];

function take(letter, g, variant) {
  var list = POOL[letter][g];
  return list[((variant % list.length) + list.length) % list.length];
}

/* Names a cast in index order. With a victim given, that one becomes the V and
   the rest take A, B, C… between them, so sorting by name lists the victim last.
   `variant` picks which name each letter lends to this case. */
export function nameCast(genders, victimIndex, variant) {
  var v = variant || 0, next = 0;
  return genders.map(function (g, i) {
    if (i === victimIndex) return take('V', g, v);
    var letter = LETTERS[next++];
    if (!letter) throw new Error('cast larger than the name pool');
    return take(letter, g, v);
  });
}
