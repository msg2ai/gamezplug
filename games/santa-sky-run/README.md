# Santa Sky Run

A lightweight, 3D-perspective endless sleigh runner built with GamezPlug's `ctx.kit` framework—zero external assets, images, or audio files.

## Gameplay

Pilot Santa's sleigh pulled by two galloping reindeer down a glowing starlight bridge across two realms. Survive as long as possible with 5 lives while grabbing gifts and dodging glowing ice crystal clusters.

- **Collectibles:** Standard Gifts (`+10 pts`) and Gold Gifts (`+30 pts`, 3x).
- **Obstacles:** Glowing ice crystal clusters (`-1` life on hit, `1.25s` blinking invulnerability, screen shake & flash).
- **Wormholes:** First appears at `120m`, then every `+160m`. Warps between **Space Solar System** and **Snowy Forest** realms with an FOV warp kick.
- **Progression:** Speed ramps smoothly from `26` to `48` with distance; double-crystal waves unlock after `320m`.
- **Saved Progress:** Best distance is stored in `state.save` (`bestDist`).

## Controls

| Input | Action |
| --- | --- |
| `Left` / `Right` or `A` / `D` | Steer Santa's sleigh |
| Mouse / Touch drag | Steer smoothly across the bridge |
| `P` / `Escape` | Pause |

## Running Locally

`game.js` is a GamezPlug module (`function game(ctx)`) and cannot be opened directly in a browser without the GamezPlug runtime (`ctx.kit`).

From the repository root (`Node >= 22`):

```sh
npm run dev
```

Then open `http://localhost:8787/play/santa-sky-run` (or `http://localhost:8787/play/santa-sky-run?view=play&demo=1` to watch the built-in bot demo). Replace `8787` with whatever port `npm run dev` prints.

## License

MIT — © Akhilesh (`@akhileshp-builds`)
