# Canyon Glide 2.0

A 60-second race through three canyons in 3D, with rivals, a ghost, branching routes, near misses, three cameras, a
hangar and an endless mode. It stands beside the first [Canyon Glide](../canyon-glide/), which stays as it is.

This is a **page game** ([framework/README.md](../../framework/README.md#page-games)): the race is a Three.js program,
built from [pages/canyon-glide-2](../../pages/canyon-glide-2/) into `data.txt`. `game.js` is the simple flight that
plays where a browser has no WebGL 2.

Do not edit `data.txt` by hand. After a change in `pages/canyon-glide-2/src`:

```bash
cd pages/canyon-glide-2 && npm ci && npm run build   # writes data.txt and prints its hash
```

then put the hash in `PAGE_GAMES` in `framework/card.js`, raise `version` in `game.json`, and run
`npm run check -- games/canyon-glide-2` and `npm test` from the root.

`cover.svg` holds a frame of the desert race as the game draws it on High, without the score and buttons.

three.js is MIT (its notice is in the packed script). The font is Saira Condensed, cut down to the letters the game
uses, under the SIL Open Font License: `pages/canyon-glide-2/src/fonts/OFL.txt`.
