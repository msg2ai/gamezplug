# Queen City Run

A 3D run through Charlotte, North Carolina, in about a minute and a half, from NoDa to the stadium, with an endless mode.
Its theme is [Seed the South](https://www.seedthesouth.com): Seed, Water and Sun. It is unofficial: it uses the event's
name and dates (May 17 and 18, 2027), not its logo.

This is a **page game** ([framework/README.md](../../framework/README.md#page-games)): the run is a Three.js program,
built from [pages/queen-city-run](../../pages/queen-city-run/) into `data.txt`. `game.js` is the simple street run
that plays where a browser has no WebGL 2.

Do not edit `data.txt` by hand. After a change in `pages/queen-city-run/src`:

```bash
cd pages/queen-city-run && npm ci && npm run build   # writes data.txt and prints its hash
```

then put the hash in `PAGE_GAMES` in `framework/card.js`, raise `version` in `game.json`, and run
`npm run check -- games/queen-city-run` and `npm test` from the root.

three.js is MIT (its notice is in the packed script). The fonts are Alfa Slab One and Public Sans, under the SIL Open Font
License: `pages/queen-city-run/src/fonts/OFL.txt`. Every model, sound and picture is made in code.

`cover.svg` holds a frame of the game's own menu scene, without the title and buttons.
