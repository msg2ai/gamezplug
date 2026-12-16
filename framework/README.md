# The game contract

A game is `games/<id>/game.js`: one function, `game(ctx)`, that returns an object. Nothing else may be in the file.

```js
function game(ctx) {
  var kit = ctx.kit; // pure helpers (below)
  return {
    width: 240,                      // the game's own units, 64 to 480; the runtime scales it to fit
    height: 320,                     // 64 to 640
    controls: ["left", "right", "a"], // the touch buttons: any of left, up, down, right, a
    action: "Jump",                  // the label of the "a" button (12 characters)
    help: "Left and right move, Jump jumps.",
    start: function (rand) {
      return { score: 0, over: false, x: 120 };
    },
    step: function (s, input, rand) { // 60 times a second
      if (input.left) s.x -= 2;
      if (input.hit.a) s.score += 1; // hit: pressed since the last step
      return s;
    },
    draw: function (s) {
      return [kit.shape.rect(0, 0, 240, 320, "bg"), kit.shape.circle(s.x, 300, 8, "a1")];
    },
  };
}
```

## Input

`input` has `left`, `right`, `up`, `down` and `a` (true while held) and `hit` (the same keys, true only on the step
after they were pressed). The keyboard maps arrows and WASD to directions, and space, Enter, X and Z to `a`. P and
Escape pause; the runtime handles that, the game never sees it.

## State and the HUD components

The state is yours, with a few fields the runtime reads and shows around the board:

| Field | Shown as |
| --- | --- |
| `score` (required) | Score, and Best (the highest this session) |
| `over` (required) | `true` ends the game: the runtime shows the final score and Play again |
| `won` | `true` with `over` says "You win" instead of "Game over" |
| `level` | Level |
| `lives` | Lives, as marks |
| `time` | A timer in m:ss (seconds; `kit.secondsLeft` gives it from a countdown). It turns to the accent colour under 5 s |
| `progress` | A progress bar, 0 to 1 |
| `status` | A line under the HUD (48 characters), such as "Wave 2" |

Pause, Restart and Back to the directory are buttons the runtime always shows.

## Drawing

`draw(state)` returns at most 4,000 shapes, painted in order:

| Shape | Values |
| --- | --- |
| `["rect", x, y, w, h, colour, radius?]` | a box, with rounded corners when `radius` is given |
| `["circle", x, y, r, colour]` | |
| `["poly", colour, x1, y1, x2, y2, x3, y3, ...]` | a filled polygon, three points or more |
| `["line", x1, y1, x2, y2, colour, width]` | |
| `["text", x, y, text, colour, size, align?]` | `align` is left, right or center (default); 60 characters |
| `["grad", x, y, w, h, from, to, dir?, radius?]` | a box filled with a gradient between two colours: `"down"` (default) or `"right"` |
| `["glow", x, y, r, colour, edge?]` | a soft light: `colour` at the centre, fading to nothing at `r`. With `edge`, it fades to that colour instead and everything beyond `r` is `edge` too: a vignette, or the dark around a lamp |
| `["ring", x, y, r, colour, width]` | the outline of a circle: a shockwave, a halo, an orbit |

`grad`, `glow` and `ring` came with kit 2.2. A glow costs more to paint than a circle: use circles with a see-through
colour for the hundreds of small things, and glows for the few lights that matter.

A colour is a hex colour (`#ffcf5a`, `#ffcf5a80`) or a theme colour by name: `bg`, `card`, `card2`, `line`, `fg`,
`muted`, `a1`, `a2`, `ink`. Theme colours follow the player's light or dark mode; `ctx.mode` says which, for your own
hex colours.

## The kit

`ctx.kit` (framework/kit.js) has pure helpers: `clamp`, `lerp`, `dist`, `overlap(a, b)` and `circleBox(cx, cy, r, box)`
for collisions, `grid(w, h, fill)`, `int(rand, lo, hi)`, `pick(rand, list)`, `shuffle(rand, list)`, `steps(seconds)`,
countdowns (`timer(s, key, seconds)`, `tick(s, key)`, `secondsLeft(s, key)`), and `shape.*` builders including
`shape.bar` (a progress bar on the board), `shape.banner` (a message panel) and `shape.grad`, `shape.glow` and
`shape.ring`, `colour.tint(c, t)`, `colour.mix(a, b, t)` and `colour.alpha(c, a)` for hex colours, `hash(n)` (a number
from 0 to 1 that is always the same for `n`: where a leaf or a star goes, without keeping it in the state), `fx`,
`sfx`, `tone` and `music`, effects, sounds and music (below), and `d3`, the 3D renderer (below). `kit.version` is 2.2;
a game that uses what 2.2 added can ask `kit.version >= 2.2` (or `kit.music`) and draw plainly without it.

## Effects and sounds

Both are kept in the state (`s.effects`, which the kit makes and looks after), so a game stays a pure function. Three
calls switch them on:

```js
function step(s, input, rand) {
  kit.fx.step(s);                                   // once, at the start of every step: ages the effects
  if (caught) {
    kit.fx.pop(s, x, y, "+100", { colour: "#ffe066" });
    kit.fx.burst(s, x, y, { colour: "#ffe066", count: 12 });
    kit.sfx(s, "coin");
  }
  return s;
}
function draw(s) {
  return kit.fx.draw(s, shapes);                    // the frame, with the effects on top
}
```

| Call | What it does |
| --- | --- |
| `fx.pop(s, x, y, text, { colour, size, seconds, rise })` | Text that rises and fades (24 characters) |
| `fx.burst(s, x, y, { colour or colours, count, speed, size, gravity, seconds, angle, spread })` | Particles that fly out: all round, or within `spread` radians of `angle` (up is `-Math.PI / 2`). At most 40 |
| `fx.burst` with `glow: true` or `kind: "spark"` | The same particles with a light under each, or drawn as streaks |
| `fx.ring(s, x, y, { colour, radius, width, seconds })` | A ring that grows to `radius` and fades: a shockwave |
| `fx.glow(s, x, y, { colour, radius, seconds })` | A flare of light that swells and fades |
| `fx.shake(s, strength, seconds)` | The whole board shakes, `strength` pixels at first (at most 12). The runtime skips it for players who ask for less motion |
| `fx.flash(s, colour, seconds)` | A faint colour over the board that fades out |
| `sfx(s, name, { pitch })` | A sound: `blip`, `coin`, `hit`, `power`, `jump`, `shoot`, `boom`, `win`, `lose`, `tick`, `laser`, `zap`, `pop`, `thud`, `chime`, `sweep`, `clear` or `warp` (`kit.sounds`). `pitch` is 0.5 to 2; at most 12 sounds a step, music included |
| `tone(s, hz, { wave, to, seconds, volume })` | A note of your own: `wave` is `square`, `triangle`, `sawtooth`, `sine` or `noise`, `to` the pitch it slides to |

- Use hex colours for effects: they fade out. A theme colour (`a1`) works too, but stays solid until it ends.
- At most 48 effects run at once; the oldest make way. Particles count towards the 4,000 shapes of a frame.
- The runtime makes the sounds itself, so there are no audio files. Nothing plays before the player starts the game,
  and the sound button next to Pause turns it off. Never rely on sound alone to tell the player something.
- Full examples: [Comet Watch](../games/comet-watch/), [Firefly Maze](../games/firefly-maze/), [Cargo Drop](../games/cargo-drop/)
  and the arcade template.

### Music

A tune is written as text and played by the game's own steps, so it pauses, restarts and replays with the game and
needs no files:

```js
var SONG = kit.song({                     // once, in game(ctx)
  bpm: 120,
  tracks: [
    { wave: "triangle", volume: 0.2, notes: "A2 . A2 . A3 . A2 . | F2 . F2 . F3 . F2 ." },
    { wave: "square", volume: 0.05, notes: "A4 C5 E5 C5 A4 C5 E5 A5 | F4 A4 C5 A4 F4 A4 C5 F5" },
    { wave: "drums", volume: 0.2, notes: "k . h . s . h ." },
  ],
});
function step(s, input, rand) {
  kit.fx.step(s);
  kit.music(s, SONG, { tempo: 1 + s.level * 0.05 });   // once in every step
  return s;
}
```

- Every token is a sixteenth note: a note (`C4`, `F#3`, `Bb2`), `-` to hold the note before it, `.` for a rest. `|`
  is ignored: put it between bars. A `drums` track takes `k` (kick), `s` (snare), `h` (hat) and `o` (open hat).
- Up to 6 tracks of up to 512 tokens. Each track loops on its own length, so a short bass line can run under a long
  melody. Keep the melody quiet (0.04 to 0.1) and the bass and drums around 0.2.
- `kit.music(s, song, { tempo, volume })`: `tempo` 0.5 to 2 speeds the tune up with the game, `volume` 0 to 1 turns
  it down for a moment. Another song starts from its beginning; `kit.music(s, null)` is silence.
- Write your own tune. A melody copied from another game or a song is not accepted (CONTRIBUTING.md).

## 3D games

A 3D game is still a pure function that returns shapes. `ctx.kit.d3` is a small software renderer: build a scene
from meshes, point a camera at it, and `kit.d3.render(camera, meshes, options)` returns the visible faces as `poly`
shapes, shaded by a light, faded into fog and sorted from far to near. Nothing changes in the runtime, the card or the
checks, so a 3D game plays in ChatGPT, Claude and the browser like any other, and its first frame is a picture.

```js
var cam = kit.d3.camera({ x: 0, y: 3, z: -6, pitch: -0.3, fov: 65, far: 60, width: 240, height: 320 });
var faces = kit.d3.render(cam, [
  kit.d3.plane(0, 0, 20, 8, 60, "#2b3556"),            // the floor
  kit.d3.box(s.x, 0.5, 0, 1, 1, 1, "#5fd4ff"),        // the player
  kit.d3.sphere(0, 0.6, 12, 0.4, "#ffd84a", { detail: 1 }),
], { fog: "#1e2742", fogStart: 20, fogEnd: 58 });
return [["rect", 0, 0, 240, 320, "#141a2e"]].concat(faces);
```

- **Axes:** x to the right, y up, z away from a camera with yaw 0. A camera has x, y, z, `yaw` (turn right),
  `pitch` (look up), `fov` in degrees, `near`, `far` and the board's `width` and `height`.
- **Meshes**, each centred on x, y, z, with options `yaw`, `pitch`, `roll`, `scale` and `colours` (one per face):
  `box(x, y, z, w, h, d, colour)`, `pyramid(x, y, z, w, h, d, colour)`, `cylinder(x, y, z, r, h, colour, { sides, top })`
  (a cone with `top: 0`), `sphere(x, y, z, r, colour, { detail })`, `plane(x, y, z, w, d, colour)` (flat on the ground),
  `ring(x, y, z, r, thickness, colour)` (an upright hoop), and `mesh(points, faces, colour, options)` for your own
  models (`twoSided: true` for flat ones, `convex: true` for closed convex solids).
- **render options:** `light` (the way light comes from, `[x, y, z]`), `ambient` (0 to 1), `fog` (a hex colour),
  `fogStart`, `fogEnd`, `maxFaces` (at most 3,000). Shading and fog need hex colours; a theme colour is painted flat.
- **Also:** `project(camera, x, y, z)` gives `[x, y, depth]` on the board (or null behind the camera), for shadows,
  labels and markers; `tint(colour, t)` and `mix(a, b, t)` for hex colours.
- **Budget:** a frame is still at most 4,000 shapes. Low-poly scenes of a few hundred faces play smoothly on a phone;
  `npm run check` reports the most shapes a frame used.

Start from the 3D template: `npm run new -- my-game --template 3d`. [Canyon Glide](../games/canyon-glide/) is a full
example.

## What a game may not do

Use the page or the browser (`document`, `window`, `globalThis`, storage, `navigator`...), the network, timers or
events, `eval`, `Function` or imports, the clock (`Date`, `performance`: count steps instead), `Math.random` (use
`rand`), prototypes, constructors or `Reflect`/`Proxy`, template literals or escaped names. `check.js` refuses them;
see [SECURITY.md](../SECURITY.md) for why.

## Metadata, themes and layouts

`game.json` ([game.schema.json](game.schema.json)) holds the name, summary, description, category, tags, author,
version, license, instructions (goal, controls, tips), theme, layout, minutes, artwork text and chat prompts.

- **Themes**: the standard ones in [themes/](themes/) are `nightfall` (default), `arcade`, `grove`, `synthwave` and
  `overclock`; community themes are in `community/themes/` ([THEMES.md](../THEMES.md)). Each sets the nine colours
  for dark and light and a font.
- **Layouts**: packages, the BizPlug way: `layout.json`, `layout.css` and `layout.js` (`function render(ctx)`, which
  returns the play screen as HTML with slots for the board, the scores, the buttons and the keys). The standard ones,
  in [layouts/](layouts/), are `stacked` (the default), `side`, `compact`, `arena` and `handheld`; community layouts
  are in `community/layouts/` ([LAYOUTS.md](../LAYOUTS.md)). The card adds the CSS and the render function of the
  layouts its games use.

## The other pieces

| File | What it is |
| --- | --- |
| `runtime.js`, `runtime.css` | Runs a game in a page: `GamesRuntime.player(element, { factory, mode, onExit, onEnd })` |
| `card-ui.js`, `card-ui.css` | The card: the directory, a game's page and the player, for ChatGPT, Claude and the browser |
| `card.js` | Builds the card's HTML from a bundle |
| `mcp.js` | The MCP server: `createServer(bundle, { kind: "directory" })` or `{ kind: "game", gameId }` |
| `catalog.js` | Reads the repository into a bundle (Node) |
| `check.js`, `svg.js` | The checks |
