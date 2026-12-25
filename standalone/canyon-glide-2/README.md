# Canyon Glide 2.0

A 3D canyon race of about a minute, built with Three.js, as a plug-in of its own for ChatGPT, Claude and other MCP hosts.
It also plays in a browser. It is separate from [`games/canyon-glide`](../../games/canyon-glide/), which stays as it is.

It lives here and not in `games/` because it needs what the kit leaves out on purpose: shaders, motion blur, engine sound
and about a million triangles a frame. So it runs on a server of its own, and
[`plugins/canyon-glide-2.json`](../../plugins/canyon-glide-2.json) lists it in the directory's Plug-ins tab.

The server has no dependencies and keeps no data. A player's credits, gliders and ghosts stay in their own browser.

## Run it

You need Node.js 22.

```bash
npm install && npm run build    # src/ becomes public/
npm start                       # the game at http://localhost:8787, the plug-in address at /mcp
npm test
```

| Variable | What it does |
| --- | --- |
| `PORT` | The port, 8787 if not set. |
| `PUBLIC_URL` | This server's https address. Not needed on Vercel. |

## Host it

On Vercel, import this repository with `standalone/canyon-glide-2` as the root directory: `vercel.json` has the settings.
Any other host that runs Node works too: build, then `npm start`. The health check is `/health`.
A merge here does not update the hosted game by itself: deploy again after a change.

## Add it to ChatGPT or Claude

- **ChatGPT:** at chatgpt.com/plugins, the plus button, then Add custom MCP server, with the `/mcp` address and no authentication.
- **Claude:** Settings, Connectors, Add custom connector, with the same address.

Then ask "play Canyon Glide".

The typeface is Saira Condensed, under the SIL Open Font License (`src/fonts/OFL.txt`). Everything else is MIT.
