# Marble Chimes

Flick a glass marble round a felt table and ring every brass bell before the shots run out. Ten tables, three stars
each.

- Play: `npm run dev`, then http://localhost:8787/play/marble-chimes
- Shows: `kit.balls` (the marble, loose stones, and bells and posts that never move, in one list: `step` with
  `bounce`, `drag`, `bounds`, `boxes` for the cushions and `gravity` on the tilted tables; `rest` ends a shot; the
  hits list rings the bells and pitches the sounds by speed). The dotted line is the same step run ahead on a copy of
  the list, so it is always right. Also `kit.fx`, `kit.sfx`, `kit.music`, `kit.tween`, `kit.ui` (the table picker and
  the panels) and saved progress (`state.save` keeps the stars of each table as numbers).
- Aiming: `pointer: true`, a drag that can start anywhere on the board (the finger never covers the marble), or the
  arrows and the action key. Keyboard aim moves in whole degrees and twentieths of the power, so a shot can be
  written down and replayed.
- Pictures: `images/table-dark.webp`, `images/table-light.webp` (the rail and the felt, one for each mode) and
  `images/bits.webp` (a sheet of eight pieces: bell, ringing bell, spring post, stone, marble, its gloss, a hole, a
  star). Their sources are `artwork/marble-chimes/*.svg`; `npm run art -- marble-chimes` draws them again. The
  marble is three layers: the glass, a twist of two discs that turns with the roll, and the gloss on top. The light
  of a ringing bell is a `glow` shape over the picture; the aim line, the trail and the counters stay shapes.
- The bot (`bot`) is the demo and the proof: a stored three-star line for every table, as angle and power pairs,
  played with the same keys as a person (turn, set the power, wait a beat, shoot). It clears all ten tables with 30
  of 30 stars in about 7,500 steps (two minutes).
- Game, pictures and cover art: made for this repository, MIT.
