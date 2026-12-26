# Doha Summit Run

A 3D run through Doha in about a minute and a half, from the National Museum of Qatar to the Doha Exhibition and
Convention Center, with an endless mode. Its theme is [Web Summit Qatar](https://qatar.websummit.com): Idea, Build and
Fund. It shows the event's logo at the start, in the menu and at the finish. The logo belongs to Web Summit and is used
with the organizers' permission; it is not covered by this game's license. The game is unofficial. The logo, its colours
and its dates (31 January to 3 February 2027) are in `src/js/brand.js`.

This is a **page game** ([framework/README.md](../../framework/README.md#page-games)): the run is a Three.js program,
built from [pages/doha-summit-run](../../pages/doha-summit-run/) into `data.txt`. `game.js` is the simple street run
that plays where a browser has no WebGL 2.

Do not edit `data.txt` by hand. After a change in `pages/doha-summit-run/src`:

```bash
cd pages/doha-summit-run && npm ci && npm run build   # writes data.txt and prints its hash
```

then put the hash in `PAGE_GAMES` in `framework/card.js`, raise `version` in `game.json`, and run
`npm run check -- games/doha-summit-run` and `npm test` from the root.

three.js is MIT (its notice is in the packed script). The fonts are Lalezar and Readex Pro, under the SIL Open Font
License: `pages/doha-summit-run/src/fonts/OFL.txt`. Every model, sound and picture is made in code.

`cover.svg` holds a frame of the game's own menu scene, without the title and buttons.
