# Canyon Glide 3.0

Fly through at least 30 of 45 gates and survive all three sectors. The white dot shows where you will cross the nearest gate if you hold your position: aim it at the middle of the ring. Steer around tall red-banded spires or climb above short ones.

## Controls

- **Keys:** arrows or WASD steer, climb and dive. Hold Space to slow time. P or Escape pauses.
- **Touch or mouse:** slide a finger on the board. The glider turns by how far the finger has slid from where it came down, like a stick: a small slide is a small correction, and only a slide of about a sixth of the board gives the arrows' full rate. Lift the finger and the glider levels out.
- **Focus by touch:** touch and hold the Focus bar at the bottom of the board to slow time; slide from there to steer at the same time. The Focus button under the board does the same as Space.

Holding Focus slows the course while steering keeps its full speed. A normal pass restores 10% of the meter and a centered pass restores 24%.

## Scoring

Gold rings earn 100 points. Every fifth gate also offers a smaller cyan ring worth 300. A streak multiplies the base award up to 5×. Centered passes add 75 points after the multiplier. Misses and impacts break the streak. Finish with 30 or more rings to earn another 500 points per life left.

"Watch a demo" on the start screen lets the game's own pilot (`bot` in game.js) fly the whole course: it aims for the middle of every ring, takes the cyan ring at each fork and slows time only when a ring is out of reach.

## How it is made

Version 3 keeps the rules, gates and scoring of version 2 and redraws the game with the kit's 3D (`kit.three`, WebGL):

- **The canyon** is one skin (plateau, cliffs with a ledge, floor and river) built once and slid towards the camera; it repeats every 96 units. Its shading is worked out once and kept in its colours, then tinted by the hour, so it is painted unlit: a software renderer or a modest phone draws it several times faster than lighting every pixel.
- **Gates** are real hoops (`T.torus`), **spires** are faceted rock (`T.geometry`) with a red band that warns.
- **The glider** is modelled in Blender by `artwork/canyon-glide/models.py`, exported as `glider.obj` + `glider.mtl`, and packed into `data.txt` by `npm run models -- canyon-glide`. If `data.txt` is missing the game flies a paper dart built in code.
- **Light:** a low sun ahead, haze that swallows the far canyon, and a sky that goes from sunset over dusk to starlight, one mood per sector. Light and dark mode have their own skies and board colours.
- **Shadows** are thrown by hand: every spire and ring is projected along the sun onto the canyon floor and painted between two views (the canyon, then the things in it). That is exact on a flat floor, costs almost nothing, and shows without WebGL too.
- **Effects and sound:** glows on the rings, the sun, the engine and the wing-tip vapour; sparks, a pop for the points, a shake and a flash on a hit (`kit.fx`); sounds (`kit.sfx`) and a tune written for the game (`kit.music`).

Without WebGL the same scene is painted as flat faces (`kit.three.shapes`), about 3,500 a frame.

## Run locally

From the GamezPlug root, run `npm run dev` and visit http://localhost:8787/play/canyon-glide. Validate with `npm run check -- games/canyon-glide`.

To change the glider: edit `artwork/canyon-glide/models.py` (or the model itself in Blender), run `blender --background --python artwork/canyon-glide/models.py`, then `npm run models -- canyon-glide`.

## Credits

Game, 3D model, tune and cover by BizPlug, made with the GamezPlug kit; the model was built with Blender. No other assets. The cover is rendered from the game. MIT license.
