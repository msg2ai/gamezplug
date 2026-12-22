# Santa Runner

A lightweight, self-contained 2D side-scrolling endless runner built with GamezPlug's `ctx.kit` framework—zero external assets, images, or audio files.

## Gameplay

Dash as Santa across snowy landscapes and fiery Earth's Core realms for 60 seconds (capped at 99s) with 5 lives. The run ends when time reaches zero (**Midnight Reached!**) or all lives are lost (**Out of Lives!**).

- **Collectibles:** Red Gifts (10 pts), Green Gifts (20 pts), Gold Gifts (50 pts), Star Coins (5 pts), and Golden Time Bells (15 pts + 5s).
- **Gift Streak:** Every 10 gifts collected grants `+3s` bonus time.
- **Power-Ups:**
  - **Magnet** (`9s`): pulls nearby gifts and coins toward Santa.
  - **Shield** (`14s`): absorbs one obstacle hit.
  - **Speed Dash** (`6.5s`): faster scrolling and smashes obstacles for `+25` pts.
  - **2x Multiplier** (`10s`): doubles all earned points.
- **Wormholes:** First appears at `120m` (ground level), then every `+160m` (mid-air). Toggles between **Winter Night** and **Earth's Core** realms and awards `+50` pts.
- **Obstacles:** Snowman, Frosted Rock, Pine Tree, Ice Barrier (Zone 2+), and Hanging Icicles (slide underneath).
- **Zones:** North Pole Outskirts (`0+`), Frosty Pine Woods (`350+`), Crystal Glacier (`850+`), Starlight Village (`1500+`), and Midnight Sleigh Express (`2400+`).

## Controls

| Input | Action |
| --- | --- |
| `Left` / `Right` or `A` / `D` | Move horizontally |
| `Up` / `W` / `Space` / `Jump` / Swipe Up | Jump and double-jump |
| `Down` / `S` / Swipe Down | Slide under icicles (ground) or fast-fall (air) |
| `P` / `Escape` | Pause |

## Running Locally

`game.js` is a GamezPlug module (`function game(ctx)`) and cannot be opened directly in a browser without the GamezPlug runtime (`ctx.kit`, input loop, sound synth, and canvas renderer).

Run it from the repository root (`Node >= 22`):

```sh
npm run dev
```

Then open `http://localhost:8787/play/santa-runner` (or `http://localhost:8787/play/santa-runner?view=play&demo=1` to watch the built-in bot demo). Replace `8787` with whatever port `npm run dev` prints.

## License

MIT — © Akhilesh (`@akhileshp-builds`)
