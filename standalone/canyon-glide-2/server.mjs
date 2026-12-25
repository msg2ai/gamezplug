// Canyon Glide 2.0 as a plug-in of its own: a stateless MCP server (Streamable HTTP, POST only) with no dependencies.
//   POST /mcp      the plug-in address for ChatGPT, Claude and other MCP hosts
//   GET  /         the game in a browser
//   GET  /health   "ok", for the host's health check
// PORT sets the port. PUBLIC_URL is this server's https address, such as https://glide.example.com: with it, the card
// has a domain of its own (ChatGPT asks for one when a plug-in is submitted) and answers link to the browser version.
import http from "node:http";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";

const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
const card = read("./public/card.html"), web = gzipSync(read("./public/index.html"));
// Vercel names the project's public address itself.
const site = process.env.PUBLIC_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`);
const origin = site ? new URL(site).origin : "";
const PORT = Number(process.env.PORT || 8787), VERSION = "2.0.0", MODERN = "2026-07-28";
const INIT = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"], SUPPORTED = [MODERN, ...INIT];

// The address changes with the card, so chats load the new card after an update.
const key = createHash("sha256").update(card).digest("hex").slice(0, 10);
const APP = { uri: `ui://canyon-glide/${key}.app.html`, mimeType: "text/html;profile=mcp-app" };
// ChatGPT gets its own card type, which GamezPlug's plug-ins found to be the reliable one there; every other host gets the MCP Apps type.
const SKY = { uri: `ui://canyon-glide/${key}.html`, mimeType: "text/html+skybridge" };
const isChatGpt = (agent) => /openai|chatgpt/i.test(agent);
const CANYONS = { amber: "Amber Bend. Desert mesas at sundown. Wide turns, tall arches.", starfall: "Starfall Pass. Ice walls under the first stars. Narrow, fast, unforgiving.", jade: "Jade Narrows. Jungle karst and waterfalls. Tight, wet, crowded." };
const CAMERAS = ["chase", "cockpit", "cinematic"];
const HOW = "Fly through the gates to build a chain and fill the boost meter, skim rocks for near-miss points, and finish ahead of five rivals. Keyboard: arrows or WASD to fly, Space to boost, Shift to air brake, C for camera, P to pause. Touch: drag to fly, and hold Boost or Brake.";

const annotations = { readOnlyHint: true, destructiveHint: false, openWorldHint: false, idempotentHint: true };
const TOOLS = [
  {
    name: "play_canyon_glide",
    title: "Play Canyon Glide",
    description: "Opens Canyon Glide 2.0 in the chat: a 3D canyon race of about a minute in a jet glider. Use it when the person wants to play or race. It can open on a canyon and with a camera they ask for.",
    inputSchema: {
      type: "object",
      properties: {
        canyon: { type: "string", enum: Object.keys(CANYONS), description: Object.entries(CANYONS).map(([id, c]) => `${id}: ${c}`).join("; ") },
        camera: { type: "string", enum: CAMERAS, description: "chase (behind the glider), cockpit (first person) or cinematic" },
      },
      additionalProperties: false,
    },
    outputSchema: { type: "object", properties: { canyon: { type: "string" }, camera: { type: "string" }, url: { type: "string" } } },
    annotations,
    _meta: { ui: { resourceUri: APP.uri }, "openai/outputTemplate": SKY.uri, "openai/toolInvocation/invoking": "Opening the canyon", "openai/toolInvocation/invoked": "Ready to fly" },
  },
  { name: "how_to_fly", title: "How to fly", description: "The goal and the controls of Canyon Glide, as text.", inputSchema: { type: "object", properties: {}, additionalProperties: false }, annotations },
];
const INSTRUCTIONS = "Canyon Glide 2.0 is a 3D canyon racing game. Call play_canyon_glide to open it. The card has the game, its menu and results: add one short line at most, and never invent a time or a score.";
const INFO = { name: "canyon-glide-2", title: "Canyon Glide 2.0", version: VERSION, ...(origin ? { websiteUrl: origin } : {}) };

const resourceMeta = {
  ui: { prefersBorder: false, csp: { connectDomains: [], resourceDomains: [] }, ...(origin ? { domain: origin } : {}) },
  "openai/ui": { availableDisplayModes: ["inline", "fullscreen"] },
  "openai/widgetCSP": { connect_domains: [], resource_domains: [] },
  "openai/widgetDescription": "The game itself, with its menu, race and results.",
};

/** The play tool's _meta, for the host that asks. */
const toolMeta = (agent) => (isChatGpt(agent) ? { ...TOOLS[0]._meta, ui: { resourceUri: SKY.uri } } : TOOLS[0]._meta);

class RpcError extends Error { constructor(code, message, data) { super(message); this.code = code; this.data = data; } }

function call(name, args, agent) {
  if (name === "how_to_fly") return { content: [{ type: "text", text: HOW }] };
  if (name !== "play_canyon_glide") throw new RpcError(-32602, `Unknown tool: ${name}`);
  const out = {};
  if (Object.hasOwn(CANYONS, args.canyon ?? "")) out.canyon = args.canyon;
  if (CAMERAS.includes(args.camera)) out.camera = args.camera;
  if (origin) out.url = `${origin}/`;
  return { content: [{ type: "text", text: `Canyon Glide is open in the card. Press Race to start. ${HOW}${origin ? ` If no card appears, it plays at ${origin}/` : ""}` }], structuredContent: out, _meta: toolMeta(agent) };
}

function run(method, params, agent) {
  switch (method) {
    case "initialize": return { protocolVersion: INIT.includes(params.protocolVersion) ? params.protocolVersion : "2025-06-18", capabilities: { tools: {}, resources: {} }, serverInfo: INFO, instructions: INSTRUCTIONS };
    case "ping": return {};
    case "tools/list": return { tools: TOOLS.map((t) => (t._meta ? { ...t, _meta: toolMeta(agent) } : t)) };
    case "tools/call": return call(params.name, params.arguments && typeof params.arguments === "object" ? params.arguments : {}, agent);
    case "resources/list": return { resources: [SKY, APP].map((r) => ({ ...r, name: r === SKY ? "card" : "card-app", title: "Canyon Glide 2.0", _meta: resourceMeta })) };
    case "resources/templates/list": return { resourceTemplates: [] };
    case "resources/read":
      // A chat keeps the address it was first given: an old one gets today's card, not an error.
      if (!/^ui:\/\/canyon-glide\/[0-9a-f]{10}(\.app)?\.html$/.test(params.uri ?? "")) throw new RpcError(-32602, "Resource not found");
      return { contents: [{ uri: params.uri, mimeType: params.uri.endsWith(".app.html") ? APP.mimeType : SKY.mimeType, text: card, _meta: resourceMeta }] };
    default: throw new RpcError(-32601, `Method not found: ${method}`);
  }
}

/** One JSON-RPC request. Newer clients name their protocol version in each request and never send initialize. */
function answer(m, agent) {
  const id = m?.id ?? null, fail = (status, code, message, data) => ({ status, body: { jsonrpc: "2.0", id, error: { code, message, ...(data ? { data } : {}) } } });
  if (!m || m.jsonrpc !== "2.0" || typeof m.method !== "string") return fail(400, -32600, "Invalid request");
  const params = m.params && typeof m.params === "object" ? m.params : {}, asked = params._meta?.["io.modelcontextprotocol/protocolVersion"];
  if (asked !== undefined && !SUPPORTED.includes(asked)) return fail(400, -32022, "Unsupported protocol version", { supported: SUPPORTED, requested: String(asked) });
  const discover = m.method === "server/discover", modern = discover || (asked === MODERN && m.method !== "initialize");
  try {
    const r = discover ? { supportedVersions: SUPPORTED, capabilities: { tools: {}, resources: {} }, instructions: INSTRUCTIONS } : run(m.method, params, agent);
    const extra = modern ? { resultType: "complete", ...(m.method === "tools/call" ? {} : { ttlMs: 60_000, cacheScope: "private" }), _meta: { ...r._meta, "io.modelcontextprotocol/serverInfo": INFO } } : {};
    return { status: 200, body: { jsonrpc: "2.0", id, result: { ...r, ...extra } } };
  } catch (e) {
    if (e instanceof RpcError) return fail(modern && e.code === -32601 ? 404 : 200, e.code, e.message, e.data);
    console.error(e); return fail(500, -32603, "Internal error");
  }
}

const CORS = { "access-control-allow-origin": "*", "access-control-allow-methods": "POST, GET, OPTIONS", "access-control-allow-headers": "content-type, accept, authorization, mcp-protocol-version, mcp-session-id, mcp-method, mcp-name" };

export const handler = async (req, res) => {
  const url = new URL(req.url, "http://x"), path = url.searchParams.has("health") ? "/health" : url.pathname.replace(/^\/api\/mcp$/, "/mcp"), agent = req.headers["user-agent"] || "", send = (status, body, headers = {}) => { res.writeHead(status, { ...CORS, ...headers }); res.end(body); };
  const json = ({ status, body }) => send(status, body ? JSON.stringify(body) : undefined, { "content-type": "application/json" });
  if (req.method === "OPTIONS") return send(204);
  if (path === "/health") return send(200, "ok", { "content-type": "text/plain" });
  if (path === "/" && (req.method === "GET" || req.method === "HEAD")) {
    const zipped = /\bgzip\b/.test(req.headers["accept-encoding"] || "");
    return send(200, req.method === "HEAD" ? undefined : zipped ? web : read("./public/index.html"), { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=300", vary: "accept-encoding", ...(zipped ? { "content-encoding": "gzip" } : {}) });
  }
  if (path !== "/mcp") return send(404, "Not found", { "content-type": "text/plain" });
  if (req.method !== "POST") return send(405, "Use POST", { allow: "POST", "content-type": "text/plain" });
  let text = "";
  req.setEncoding("utf8");
  try { for await (const part of req) { text += part; if (text.length > 100_000) { send(413, "Too large", { connection: "close" }); return req.destroy(); } } } catch { return; }
  let body;
  try { body = JSON.parse(text); } catch { return json({ status: 400, body: { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } } }); }
  if (!Array.isArray(body)) return body && body.id === undefined && typeof body.method === "string" ? json({ status: 202 }) : json(answer(body, agent));
  const out = body.filter((m) => m?.id !== undefined).map((m) => answer(m, agent).body);
  return json(out.length ? { status: 200, body: out } : { status: 202 });
};
export const server = http.createServer(handler);

if (process.argv[1] === fileURLToPath(import.meta.url)) server.listen(PORT, () => console.log(`Canyon Glide on http://localhost:${PORT} (plug-in address: ${origin || "https://<your host>"}/mcp)`));
