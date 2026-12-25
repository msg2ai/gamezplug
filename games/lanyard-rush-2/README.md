# Lanyard Rush 2.0

A 75-second coaster ride in 3D through three conference parks, with a rival train, a ghost, a wild and a smooth route,
near misses, three cameras, a garage and endless laps. It stands beside the first [Lanyard Rush](../lanyard-rush/),
which stays as it is.

This is a **page game** ([framework/README.md](../../framework/README.md#page-games)): the ride is a Three.js program,
built from [pages/lanyard-rush-2](../../pages/lanyard-rush-2/) into `data.txt`. `game.js` is the simple coaster that
plays where a browser has no WebGL 2.

Like the first Lanyard Rush it can be a host's own ride: a `brand` puts its name, tagline, colours, logo and sponsors on
the station, the train, the riders' badges, the boards along the track and the airship. Try it with `npm run dev` and
`/play/lanyard-rush-2?brand=demo`.

`cover.svg` holds a frame of the harbour ride as the game draws it on High, without the score and buttons.

The train slows three times a lap for a row of big sponsors' boards (`rows` in `src/js/rides.js`). The game's own boards
show invented sponsors, marked "Sample sponsor" (`SAMPLES` in `src/js/signs.js`). A host's `sponsors` replace them all; a
host without sponsors gets its own name and tagline there.

Do not edit `data.txt` by hand. After a change in `pages/lanyard-rush-2/src`:

```bash
cd pages/lanyard-rush-2 && npm ci && npm run build   # writes data.txt and prints its hash
```

then put the hash in `PAGE_GAMES` in `framework/card.js`, raise `version` in `game.json`, and run
`npm run check -- games/lanyard-rush-2` and `npm test` from the root.

three.js is MIT (its notice is in the packed script). The fonts are Dela Gothic One and Figtree, cut down to the letters
the game uses, under the SIL Open Font License: `pages/lanyard-rush-2/src/fonts/OFL.txt`.
