# Canyon Glide 2.0

Fly through at least 30 of 45 gates and survive all three sectors. Steer with arrows, WASD or the touch pad. The white dot projects your current position onto the nearest gate. Aim for its center. Steer around tall red-marked spires or climb above short ones.

Hold Space or Focus to slow the course while keeping full steering speed. A normal pass restores 10% of the meter and a centered pass restores 24%. Press P or Escape to pause.

Gold rings earn 100 points. Every fifth gate also offers a smaller cyan ring worth 300. A streak multiplies the base award up to 5×. Centered passes add 75 points after the multiplier. Misses and impacts break the streak. Finish with 30 or more rings to earn another 500 points per life left.

"Watch a demo" on the start screen lets the game's own pilot (`bot` in game.js) fly the whole course: it aims for the middle of every ring, takes the cyan ring at each fork and slows time only when a ring is out of reach.

## Run locally

From the GamezPlug root, run `npm run dev` and visit http://localhost:8787/play/canyon-glide. Validate with `npm run check -- games/canyon-glide`.

The canyon, gates, vapour trail and glider are one `kit.d3` scene: meshes, lines and sprites, with layers for what paints over what. The sky is two gradients, the sun's light is a glow, and the panels are flat shapes. No external assets or runtime dependencies are needed beyond the existing framework. The cover is rendered from the game. MIT license.
