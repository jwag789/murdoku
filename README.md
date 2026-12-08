# Murdoku

Sudoku meets murder mystery. Place every suspect on the crime scene — one per row,
one per column — and the room where the victim is *not* alone holds the murderer.

Inspired by [Murdoku by Manuel Garand](https://murdoku.com). This is an independent
implementation with its own engine, its own crime scenes and its own cases.

## Play

Double-click `index.html`. That's it — no build, no install, no server.

If you'd rather play over http://:

```bash
python3 serve.py
```

then open <http://localhost:8777>.

## The cases

| Case | Difficulty | Size |
| --- | --- | --- |
| Trouble at the Bakery | easy | 6×6 |
| The Campsite | easy | 6×6 |
| Death at the Dinner Party | medium | 9×9 |
| The Walled Garden | medium | 8×8 |
| Last Train to Wexford | medium | 9×9 |
| The Rooftop Pool | medium | 8×8 |
| Midnight at the Observatory | medium | 9×9 |
| The Ski Lodge | medium | 9×9 |
| Interval at the Opera | hard | 10×10 |
| The Night Ferry | hard | 10×10 |
| Closing Time at the Museum | hard | 10×10 |
| The Grand Hotel | expert | 12×12 |
| The Night Market | expert | 12×12 |
| A Weekend in the Country | expert | 12×12 |
| Cut! on Stage Nine | expert | 12×12 |
| The Last Night of the Circus | expert | 12×12 |
| The Harvest Supper | expert | 12×12 |
| End of the Pier | expert | 12×12 |
| Compline at the Abbey | expert | 12×12 |
| Dinner Aboard the Zephyr | expert | 12×12 |

The two 6×6s are there to teach the wording; the six medium cases are the real
ones, the three 10×10s are for when those stop putting up a fight, and the three
12×12s — twelve suspects, six rooms — are an evening's work.
Progress, timings and part-finished boards are kept in `localStorage`.

## Rules

* Exactly **one person per row** and **one per column**.
* Nobody stands on scenery — trees, tables, boulders. They *can* sit on benches,
  stools, loungers and armchairs.
* **beside** means directly above, below, left or right **and in the same room**.
* The victim was **alone with the murderer**, so the one suspect sharing the
  victim's room is guilty.

Every suspect gets **one clue**, and every clue is true. A card always names the
seat ("sitting in an armchair", never just "sitting") and never places anyone by
naming the victim. Each case has exactly one
arrangement satisfying all of them, and that arrangement can always be reached by
plain deduction — you never have to guess and backtrack.

### What a clue can say

| | |
| --- | --- |
| props | sitting in a chair; beside a shrub; *not* beside the statue; there was a tree in her area and she was not beside it; the only person on a bench; the only man on a stool; beside a vase *and* a shelf; nothing beside him at all; there was a piano anywhere in her row; there was no statue anywhere in his column |
| rooms | in the Gallery; in the Gallery or the Workshop; alone in the Woods; alone with someone; in a corner of his area; *not* in a corner |
| lines | the second column; the top or the bottom row; *not* in the first or the last column |
| other people | north-west of Finn; south of Hazel, in a different area; with Basil; *not* with Clara; alone with Mara; exactly two rows north of Ira; exactly three columns west of Edda; his column was next to Dmitri's |
| someone unnamed | with a woman; someone else in her area was beside a fountain; exactly two columns east of her, someone was beside a statue; exactly one row south of someone on a carpet |
| general | no area held exactly one person; no area was empty; there was a man and a woman in the Kitchen; exactly two people in the Study; exactly one person beside a table; exactly one person sitting in a chair |
| factions | everyone from Annika to Edda was a Curator, everyone else a Visitor, and only Curators could be in the Gallery or the Mineral Room — with each of those rooms holding at least one Curator |

## Controls

| | |
| --- | --- |
| Click a suspect | select them and light up the squares their clue names |
| Press & hold a square | seat them there (shift-click or double-click also work) |
| Click a square | small pencil note; drag to paint several |
| Right-click, or the ✕ tool | rule a square out |
| Hold the erase button | wipe the board |
| Click a general clue | light up the squares it names |
| `1`–`9` | select a suspect |
| `X` | toggle the rule-out tool |
| `⌘Z` / `Ctrl-Z` | undo |

## Files

```
index.html     the page
styles.css     the look, light and dark
engine.js      puzzle model, clue language, solver — shared by game and generator
icons.js       the scenery, drawn as flat floor-plan SVG (one glyph per prop)
game.js        board, interaction, progress
levels.js      the cases (generated — do not edit by hand)
tools/maps.mjs     the hand-drawn crime scenes: rooms, props, cast
tools/generate.mjs builds levels.js
tools/names.mjs    the cast: one letter per suspect, V for the victim
tools/verify.mjs   independently re-checks levels.js
tools/explain.mjs  prints a case's deduction chain in plain English
tools/rebake.mjs   re-words every clue from the model, puzzles untouched
```

## Making new cases

```bash
node tools/generate.mjs --seed 12    # rewrites levels.js
node tools/verify.mjs                # proves each case has one solution
node tools/rebake.mjs                # after a wording fix, keeps the cases
```

No dependencies; Node 18+.

`maps.mjs` holds the scenes — an ASCII room layout, a list of props and a cast.
The generator furnishes the scene (a third to nearly half the squares, which is
what makes "beside a shrub" worth anything), picks a seating, then gives each
suspect a single clue chosen from the sharpest few available that still leave
them a real choice of squares. While more than one
arrangement still fits, it takes a rival arrangement and **swaps** some suspect's
clue for one that rules the rival out — swapping rather than piling on, so the
cards stay one line each the way the real puzzles read. Only if swapping fails
does it reach for a general clue or a second sentence.

Clues are deliberately concrete: on a chair, beside a boulder, in the Pantry,
alone in the Loft, southwest of Blaine, the only person on a carpet. Abstract
relations like "same diagonal as" are not used.

`tools/style.mjs` is the house style, shared by the generator and the verifier.
No shape of sentence appears more than twice on a board (and "not beside" in
either of its wordings counts as one shape); at most one card names a row or
column outright; and an exact offset — "one column west of Henry" — is never
dealt when either person's row or column is already given away by the cards,
because that is just a line clue with extra reading.

`engine.propagate()` is a **deduction-only solver** — it narrows each suspect by
their own clue, applies the one-per-row and one-per-column rule, reads what the
relation clues force, and counts rooms, but never guesses. A case only ships if
propagate cracks it. Two numbers set the difficulty: the passes propagate needs,
and the *peak* — how many separate eliminations the single hardest step asks for,
which is what actually decides whether a case feels brisk or like a slog.

| | passes | peak | opening |
|---|---|---|---|
| easy | 3–6 | 2–7 | 3+ |
| medium | 4–9 | 7–11 | 4+ |
| hard | 5–18 | 13–34 | 6+ |
| expert | 5–40 | 15–80 | 7+ |

The *opening* is the fewest squares any one suspect's card may leave before a
single deduction has been made. "Beside a lamp" on a board with one lamp and one
free square next to it is not a clue, it is the answer; a card like that is never
dealt, and `verify.mjs` fails any case that contains one.

The peak ranges do not meet, which they used to: a medium was allowed up to 17
and a hard only had to clear 11, so the two tiers landed on top of each other.
Worse, the generator picked the *tidiest* of the cases it found, which quietly
selected for the gentlest one in the band. The two hard tiers now keep the
hardest case they found instead, and start from a looser shortlist of candidate
clues (`choice`), so the sentences they get handed are less sharp to begin with.
`node tools/generate.mjs --probe` drops the gates and reports what a board
actually produces, which is how these numbers were set.

`engine.walk()` runs the same rules as `propagate()`, but one conclusion at a
time, and every square a suspect loses remembers the single reason that took it
out. That is what the **Hint** button asks for: it works from the board as it
stands, names the squares the suspect's own card allows, says what rules each of
the others out, and places nobody until you press *Place them*. **Walk me through
it** replays the whole chain from an empty board. `tools/explain.mjs` prints the
same thing in a terminal:

```bash
node tools/explain.mjs walled-garden
```

Squares are named by column letter and row number (B6 = column B, row 6), and the
board carries matching rulers so a hint can point at one.

`verify.mjs` deliberately does **not** use either solver for the uniqueness check.
It brute-forces every legal seating and counts, so a bug in the search cannot hide
a case with two answers — or none. It then separately confirms the case is
solvable by deduction.
