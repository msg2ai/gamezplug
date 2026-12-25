import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { server } from "./server.mjs";

let at;
before(() => new Promise((r) => server.listen(0, () => { at = `http://localhost:${server.address().port}`; r(); })));
after(() => server.close());
const rpc = async (method, params = {}, agent = "test") => { const r = await fetch(at + "/mcp", { method: "POST", headers: { "content-type": "application/json", "user-agent": agent }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) }); return { status: r.status, ...(await r.json()) }; };

test("a host can start, list the tools and open the card each kind of host expects", async () => {
  assert.equal((await rpc("initialize", { protocolVersion: "2025-06-18" })).result.serverInfo.name, "canyon-glide-2");
  for (const [agent, mime] of [["openai-mcp/1.0", "text/html+skybridge"], ["Claude-User", "text/html;profile=mcp-app"]]) {
    const { tools } = (await rpc("tools/list", {}, agent)).result, uri = tools[0]._meta.ui.resourceUri;
    const [c] = (await rpc("resources/read", { uri }, agent)).result.contents;
    assert.equal(c.mimeType, mime); assert.match(c.text, /GLIDE_HOST=1/); assert.doesNotMatch(c.text, /<script[^>]+src=/);
  }
});
test("the newest protocol works without initialize", async () => {
  assert.ok((await rpc("server/discover")).result.supportedVersions.includes("2026-07-28"));
  const r = await rpc("tools/list", { _meta: { "io.modelcontextprotocol/protocolVersion": "2026-07-28" } });
  assert.equal(r.result.resultType, "complete"); assert.equal(r.result.tools.length, 2);
});
test("play takes a canyon and a camera, and ignores ones that do not exist", async () => {
  assert.deepEqual((await rpc("tools/call", { name: "play_canyon_glide", arguments: { canyon: "jade", camera: "cockpit" } })).result.structuredContent, { canyon: "jade", camera: "cockpit" });
  assert.deepEqual((await rpc("tools/call", { name: "play_canyon_glide", arguments: { canyon: "constructor" } })).result.structuredContent, {});
});
test("an old card address gets today's card; unknown things get errors", async () => {
  assert.ok((await rpc("resources/read", { uri: "ui://canyon-glide/0123456789.html" })).result.contents[0].text);
  assert.equal((await rpc("resources/read", { uri: "ui://other/x.html" })).error.code, -32602); assert.equal((await rpc("nope")).error.code, -32601);
  assert.equal((await fetch(at + "/mcp")).status, 405); assert.equal((await fetch(at + "/mcp", { method: "POST", body: "{" })).status, 400);
  assert.equal((await fetch(at + "/mcp", { method: "POST", body: '{"jsonrpc":"2.0","method":"notifications/initialized"}' })).status, 202);
});
test("the game plays in a browser at /", async () => { const r = await fetch(at + "/"); assert.equal(r.status, 200); assert.match(await r.text(), /<title>Canyon Glide/); });
