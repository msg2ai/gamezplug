# Stone Garden

A pushing puzzle in twelve gardens: stones onto gold plates, across ponds, over ice and through a gate.

- Play: `npm run dev`, then http://localhost:8787/play/stone-garden
- Shows: `kit.rules`. The whole game is six rewrite rules in the way of PuzzleScript (push, a pond that a stone
  fills, ice that a stone slides over, a gate held open by weight on a switch), and its levels are text.
- Also: `kit.tween` (the gardener and the stones glide), `kit.ui` (the map of gardens, the menu and the panel after a
  garden), `kit.pointer` (swipes, taps on the board and on buttons), `kit.music`, and `state.save` (stars and best
  move counts, as numbers).
- Stars: three for the fewest moves possible plus an eighth, two for half as many again plus two. `PAR` in `game.js`
  holds the fewest moves of each garden, found by a breadth-first search over the rules.
- Every level is solved by the framework's tests, so a change to the rules or a level that makes one impossible fails.
  A new level needs its solution in `test/framework.test.js` and its fewest moves in `PAR`.
- Pictures: `images/ground-light.webp`, `images/ground-dark.webp` (the lawn, the planted bed and the gravel path) and
  `images/tiles.webp` (hedges, pond, ice, stepping stone and gate sill, by day and by night), drawn from the SVG sources
  in `artwork/stone-garden/` with `npm run art -- stone-garden --quality 88`. Plates, the switch, the lantern and the
  fireflies are lit with `glow` shapes; stones and the gardener stay pixel sprites.
- Bot: `bot` follows `SOLVE`, the shortest solution of each garden (the same ones the tests replay), and presses
  Next on the panel, so "Watch a demo" tends all twelve gardens with three stars each.
- Cover art and pictures: made for this repository, MIT.
