# Moss Hopper

A platformer in five hand-drawn valleys: chain fireflies, bounce off beetles and dragonflies, and find three moss
stars in each.

- Play: `npm run dev`, then http://localhost:8787/play/moss-hopper
- Shows: `kit.physics` (the frog is a body with gravity; coyote time, jump buffering and a jump cut short when the
  button is let go are a few lines on top), `kit.tiles` (each valley is a tile map written as rows of text, seen
  through a camera with `tiles.view`), `kit.pixel` (the frog, the beetles, the urchins and the dragonflies are sprites
  written as text), `kit.music` (a tune for the map, two for the valleys, one for a cleared valley and one for the
  end), `kit.fx` and `kit.sfx`, and `state.save` (the valley reached and the stars found, as numbers).
- Pictures and light: every valley has a painted backdrop in two layers (`images/far-*.webp`, shared, see-through so
  the valley's sky tints it, and `images/v1-*.webp` to `images/v5-*.webp`), one set for dark and one for light. Each is
  480 units wide and meets itself at the edges, so `draw` puts two copies side by side and scrolls them at 0.2 and
  0.55 of the camera. On top come `kit.scene` (sky, stars, the moon's or sun's halo, rain in Bramble Pass), mist as
  `grad` shapes and real `glow`s for fireflies, stars, toadstools and the door. Sources: `artwork/moss-hopper/*.svg`
  (made for this repository, MIT); render with `node scripts/render-art.js moss-hopper --quality 60`.
- The bot (`bot` in `game.js`) plays a stored route: what to hold for every 8 steps of each valley, run-length
  encoded in `ROUTE` (about 440 characters). It reaches all 15 stars without a hurt and wins.
- The valleys are in `game.js` as rows: `#` ground, `-` plank, `^` thorns, `S` start, `D` door, `o` firefly, `*` moss
  star, `b` beetle, `u` urchin, `z` `x` dragonflies, `m` bounce mushroom, `h` `H` `v` lily pads that move. Change a
  row and the valley changes.
- Lily pads, mushrooms and creatures are not tiles: they are a few lines each in `step` (a pad carries a frog that
  lands on it from above; `kit.physics` only knows the map).
- Nothing in a valley depends on `rand`, so a run can be replayed: every valley has been finished, with all three
  stars and without a hurt, by a search that drives the game function itself. The demo replays that
  run. Change a valley and the route must be found again (the checker will say the bot no longer wins).
- Cover art: made for this repository, MIT.
