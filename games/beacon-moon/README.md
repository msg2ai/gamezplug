# Beacon Moon

Lumi, a small round robot, walks round a tiny moon that has gone dark. Lumi never stops: steer it to every beacon,
and each one you pass lights up and shines on the ground around it. Keep out of the red rings, where a meteor is
about to land. Three nights (dusk, deep night, the hour before dawn), three lives.

Steer with left and right (A and D), hurry with up, go slowly with down, or tap the moon where Lumi should go.
"Watch a demo" on the start screen lets the game's own player (`bot` in game.js) light all three nights.

## How it is made

The whole scene is real 3D, described with `ctx.kit.three` and painted by the runtime with WebGL: a low-poly moon
built once from a ball of 1,280 triangles, a sun that casts shadows, up to four lamps (lit beacons, falling meteors,
Lumi's own light), shiny water, fog, and two small pictures as textures (Lumi's face and the beacon posts' stripes,
rendered from `artwork/beacon-moon/*.svg` with `npm run art -- beacon-moon`). On a device without WebGL the same scene is
painted with flat faces, without shadows or pictures.

Lumi's lander and the pine trees are **Blender models**. `artwork/beacon-moon/models.py` makes them in Blender and
saves `lander.obj` + `lander.mtl` (colours as materials) and `pine.obj` (colours painted on its points);
`npm run models -- beacon-moon` packs them into `data.txt`, and the game reads them with `kit.three.obj`. A model made
by hand in Blender and saved with File > Export > Wavefront (.obj) works the same way.

Everything in the world is kept as a direction from the moon's middle, so walking round a ball stays simple, and the
camera's `up` is the direction Lumi stands in, which keeps the horizon level all the way round.

## Run locally

From the GamezPlug root, run `npm run dev` and visit http://localhost:8787/play/beacon-moon. Validate with
`npm run check -- games/beacon-moon`. MIT license.
