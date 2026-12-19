# Four Lanterns

Four in a row at a night festival, against five keepers who each think further ahead.

- Play: `npm run dev`, then http://localhost:8787/play/four-lanterns
- Shows: `kit.think` (the opponent: the game is four small functions, the kit looks ahead), `kit.tween` (the falling
  lantern and its hop), `kit.music` (a tune that lifts in rounds 3 and 5, with drums in the last), `kit.fx` and saved progress (`state.save`
  keeps `round`, the furthest round `reach` and the stars `m` of each round, numbers only; `start(rand, saved)` gets
  them back).
- The keepers: Dozy looks 1 turn ahead, without forced moves, and plays a random column a quarter of the time; Wick
  looks 2, Ember 4, Soot up to 7 and Flint up to 12. A keeper thinks one turn deeper on every step while its lantern
  hovers (each look is one `kit.think.best` call, stopped after 15,000 positions and then thrown away), so the
  slowest step measured about 16 ms. `moves` lists a winning or a blocking column alone and leaves out columns that
  hand the other side four; `play` keeps the position's worth up to date from the lines the new lantern touches;
  `score` adds who will get the threes that cannot be filled yet (odd and even rows).
- Rounds 1 and 2 mark the hook where the keeper must be blocked, and round 1 the hook where you can make four.
- Three tries a game. A round is worth 100 times its number, plus 15 for every lantern under 21 that you needed;
  stars go by how few lanterns you needed, and a try left at the end is worth 100.
- The bot (`bot`, "Watch a demo"): a player that beats all five keepers with left, right and Drop. It is a searcher
  of its own, not `kit.think`: one board with undo instead of a copy for every move, line counts kept up to date (a
  four, a block and the worth of a position are read off them), a memory of positions (two numbers name one), forced
  answers that cost no depth, and a look that runs out of positions is taken up again on the next step. It thinks
  12,000 positions a step and 80,000 a turn at most. Its first five lanterns come from notes (`BOOK`): what this same
  search chooses for every run of answers, worked out once and kept as one number in three bits, so those turns
  cost nothing and it plays the same without them. The keepers are not asked and play as they do for a person. On 24
  seeds it won every game without losing a round (Ember held it to a full rack now and then).
- Pictures (`images/night.webp`, `images/dusk.webp`, from `artwork/four-lanterns/*.svg` with `npm run art -- four-lanterns`):
  the sky, the hills, far lamps out of focus and the rack with its grain and hooks. Plain colours lie underneath.
  On top, `glow` shapes: every lantern lights the wood around it, the string of lights and the rising paper lanterns
  shine, and when a round ends `kit.scene.dark` lets night fall and only the four in a row stay lit.
- The framework's tests check that the opponent takes a win and blocks one, and that the saved round is used.
- Game and cover art: made for this repository, MIT.
