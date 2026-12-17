# Lanyard Rush

A 3D roller coaster through a conference park at golden hour. One ride lasts about a minute: a chain lift, a 36-metre
drop, a loop, a helix over a lake, a tunnel and twelve lane gates, with the light going from golden hour to dusk as you
ride.

- **Lean** (left and right, or A and D) to line up a lane through each gate. Lit lanes pay, closed lanes bump and break
  the combo.
- **Hands up** (Space, Enter, X or Z, or the Hands up button) on the drops builds the scream multiplier. Keep them up
  into a sharp banked turn and it is gone. Hands up also makes leaning slower, so pick the lane first.
- **Boost** (up, or W) spends a meter that gates and screams refill. Above 100 km/h the speed scores on its own.
- The finish shows the score, the gates hit, the top speed, the best combo and the longest scream. 10,000 points is a
  gold pass.

## Whose ride it is

The game is its own ride by default. A host may hand it an identity as plain data, `ctx.brand`
([framework/README.md](../../framework/README.md#whose-game-it-is-brand)): a name, a tagline, five colours, a logo and
up to twelve sponsors, each with an optional logo. They are drawn on the entrance sign, the billboards along the track
and the results panel, and the colours paint the train, the gates and the HUD. The game loads nothing: a logo is a
picture the host hands the runtime under the name the brand gives, and the game only names it.

## Run locally

From the GamezPlug root: `npm run dev`, then http://localhost:8787/play/lanyard-rush. Try a made-up brand with
`?brand=demo`. Check with `npm run check -- games/lanyard-rush`.

## How it is drawn

Everything is shapes from `draw(state)`: the world is built once at load (the track from a list of elements, the park
around it), and each frame the visible parts are transformed into the camera's view and rendered with `kit.d3.render`
in passes (sky, far ground and mountains, the ground, the park and the track, the lit lanes, the train), then the
riders, the words and logos, the sparks and the HUD are painted on top. The camera sits on the track's own frame behind
the train, so it banks with the turns and rolls through the loop.

MIT. The game, its track, its park and its cover are original work made for this repository.
