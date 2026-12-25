# Urban Living Run

A 3D run through London in about a minute and a half, from Canary Wharf to a festival stage in Hammersmith, with an
endless mode. Its theme is the [Urban Living Festival](https://www.urbanlivingfestival.com): Stay, Live and Work, and
people over cookie-cutter places. It uses the festival's name and date, not its logo.

This is a **page game** ([framework/README.md](../../framework/README.md#page-games)): the run is a Three.js program,
built from [pages/urban-living-run](../../pages/urban-living-run/) into `data.txt`. `game.js` is the simple street run
that plays where a browser has no WebGL 2.

Do not edit `data.txt` by hand. After a change in `pages/urban-living-run/src`:

```bash
cd pages/urban-living-run && npm ci && npm run build   # writes data.txt and prints its hash
```

then put the hash in `PAGE_GAMES` in `framework/card.js`, raise `version` in `game.json`, and run
`npm run check -- games/urban-living-run` and `npm test` from the root.

three.js is MIT (its notice is in the packed script). The fonts are Hammersmith One and Cabin, under the SIL Open Font
License: `pages/urban-living-run/src/fonts/OFL.txt`. Every model, sound and picture is made in code.

`cover.svg` holds a frame of the game's own menu scene, without the title and buttons.
