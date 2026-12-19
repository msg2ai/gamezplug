# The Last Lamp

An illustrated interactive story: a dark lighthouse, a storm, and a ship steering for the reef.

- Play: `npm run dev`, then http://localhost:8787/play/last-lamp
- Shows: `kit.story`. The story is written in a subset of Ink's notation (knots, choices, conditions, variables and
  diverts) as a list of lines in `game.js`. Choices are taken by a tap (`pointer: true`) or with the keys.
- The page is the game's own: a picture for each place, a strip that shows how near the ship is to the reef, words
  that arrive a few letters at a time (any key or tap shows the rest), the choices as buttons laid out with
  `kit.story.wrap`, and on a short page a line of the places you have been and what you carry.
- Pictures: eight pre-rendered paintings in `images/` (the rock at night, the rock at dawn, the shed, the door, the
  cellar, the hall, the lamp room, and the lens on a clear ground), 300 by 136 units each. Their sources are the SVGs
  in `artwork/last-lamp/`; `npm run art -- last-lamp --quality 90` renders them. Everything that moves is drawn on
  top as shapes: the ship (as near as `miles` says), the reef, waves, rain (`kit.scene.rain`), lightning, the bell,
  the keeper, and the light itself as `glow` shapes (lantern, candle, window, lens, beam).
- `bot`: reads every path of the story ahead from a copy of the tale, keeps the choices that end best (`kept`, 135),
  and plays them at a reader's pace. It is what Watch a demo shows.
- Three endings, at the knots `saved`, `kept` and `wreck`. The last card shows which have been found; that is kept in
  `state.save` as three booleans (`saved`, `kept`, `wreck`). The best score is 135.
- `kit.music` plays four short tunes written for this game: the watch, the last miles, the light, and the morning
  after. `kit.sfx` and `kit.fx` mark the bell, the hatch, the rocket, the thunder and the lamp.
- The framework's tests walk every path of the story, so a divert to nowhere or a dead end fails. If you change the
  text, check that the longest page still fits between the picture and the buttons.
- Story, pictures, tunes and cover art: made for this repository, MIT.
