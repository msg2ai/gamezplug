// The bridge to a chat app. It does nothing on an ordinary web page: the plug-in build sets window.GLIDE_HOST.
// ChatGPT gives the card window.openai; MCP Apps hosts speak JSON-RPC over postMessage.
// It connects before the canyon is built, because a chat gives up on a card that is slow to answer.
export function connectHost() {
  if (!window.GLIDE_HOST) return { ready() {} };
  const button = document.getElementById("full"), oa = () => window.openai, waiting = {};
  let next = 1, app = false, mode = "inline", modes = [];
  const post = (m) => window.parent.postMessage({ jsonrpc: "2.0", ...m }, "*");
  const ask = (method, params) => new Promise((ok, no) => { waiting[next] = { ok, no }; post({ id: next++, method, params }); });
  const height = () => (innerWidth < 560 ? 640 : 500);
  const size = () => {
    if (mode === "fullscreen") return;
    if (oa()?.notifyIntrinsicHeight) try { oa().notifyIntrinsicHeight(height()); } catch {}
    if (app) post({ method: "ui/notifications/size-changed", params: { height: height() } });
  };
  const draw = () => { button.hidden = !(oa()?.requestDisplayMode || (app && modes.includes("fullscreen"))); button.textContent = mode === "fullscreen" ? "Exit full screen" : "Full screen"; };
  const setMode = (m) => { if (m && m !== mode) { mode = m; size(); } draw(); };
  const change = async (m) => {
    try { const r = oa()?.requestDisplayMode ? await oa().requestDisplayMode({ mode: m }) : await ask("ui/request-display-mode", { mode: m }); setMode(r?.mode); } catch {} // the chat may say no: the game plays on in the card
  };
  const context = (c) => { if (Array.isArray(c?.availableDisplayModes)) modes = c.availableDisplayModes; setMode(c?.displayMode); };
  let opened = "", game = null, held = null;
  const open = (data) => { const key = JSON.stringify(data ?? null); if (!data || key === opened) return; opened = key; if (game) game.open(data); else held = data; };

  button.addEventListener("click", () => change(mode === "fullscreen" ? "inline" : "fullscreen"));
  addEventListener("message", (e) => {
    const m = e.data; if (e.source !== window.parent || !m || m.jsonrpc !== "2.0") return;
    if (!m.method) { const w = waiting[m.id]; delete waiting[m.id]; if (w) m.error ? w.no(new Error(m.error.message || "Refused")) : w.ok(m.result || {}); return; }
    if (m.method === "ui/notifications/tool-result") open(m.params?.structuredContent);
    else if (m.method === "ui/notifications/host-context-changed") context(m.params);
    else if (m.id !== undefined && m.id !== null) post(m.method === "ping" || m.method === "ui/resource-teardown" ? { id: m.id, result: {} } : { id: m.id, error: { code: -32601, message: "Method not found" } });
  });
  if (oa()) {
    const o = oa(); mode = o.displayMode || "inline"; open(o.toolOutput); size(); draw();
    addEventListener("openai:set_globals", (e) => { const g = e.detail?.globals || {}; setMode(g.displayMode); if (g.toolOutput) open(g.toolOutput); });
    if (o.userAgent?.device?.type === "mobile" && mode !== "fullscreen" && o.requestDisplayMode) change("fullscreen"); // a phone card is too small to steer in
  }
  if (window.parent !== window) {
    ask("ui/initialize", { appInfo: { name: "Canyon Glide 2.0", version: "2.0.0" }, appCapabilities: { availableDisplayModes: ["inline", "fullscreen"] }, protocolVersion: "2026-01-26" })
      .then((r) => { app = true; post({ method: "ui/notifications/initialized" }); context(r.hostContext); size(); }, () => {});
  }
  addEventListener("resize", size);
  return { ready(g) { game = g; if (held) g.open(held); held = null; } };
}
