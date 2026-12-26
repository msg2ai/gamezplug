// Every word in the world, drawn once into one picture: shop signs, murals, street names and the gates.
import * as THREE from "three";
import { U } from "./kit.js";
import { BRAND } from "./brand.js";
import { ROUTE, KIND, INK, GOLD } from "./route.js";
const S = 2048, D = '"Alfa Slab One",Rockwell,"Arial Black",serif', C = KIND.map((k) => k.color);
const jobs = [], rects = {};
function label(key, w, h, draw) { jobs.push({ key, w, h, draw }); }
const write = (c, str, x, y, w, size) => { c.font = `${size}px ${D}`; const k = Math.min(1, w / c.measureText(str).width); c.save(); c.translate(x, y + size * 0.03); c.scale(k, k); c.fillText(str, 0, 0); c.restore(); };
const text = (str, bg, fg, size) => (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; write(c, str, w / 2, h / 2, w - 40, size); };
const crown = (c, x, y, s, hex) => { c.fillStyle = hex; c.beginPath(); [[-1, 0.6], [-1.15, -0.45], [-0.5, 0.05], [0, -0.75], [0.5, 0.05], [1.15, -0.45], [1, 0.6]].forEach(([a, b], i) => c[i ? "lineTo" : "moveTo"](x + a * s, y + b * s)); c.fill(); };
/** A dogwood flower: four notched petals. */
const flower = (c, x, y, s, hex, turn = 0) => { for (let i = 0; i < 4; i++) { c.save(); c.translate(x, y); c.rotate(turn + i * Math.PI / 2); c.fillStyle = hex; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-s * 0.75, -s * 0.3, -s * 0.65, -s, -s * 0.12, -s); c.lineTo(0, -s * 0.86); c.lineTo(s * 0.12, -s); c.bezierCurveTo(s * 0.65, -s, s * 0.75, -s * 0.3, 0, 0); c.fill(); c.restore(); } c.fillStyle = "#d9b52c"; c.beginPath(); c.arc(x, y, s * 0.17, 0, 7); c.fill(); };
const leaf = (c, x, y, s, turn, hex) => { c.save(); c.translate(x, y); c.rotate(turn); c.fillStyle = hex; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(s * 0.5, -s * 0.5, 0, -s * 1.3); c.quadraticCurveTo(-s * 0.5, -s * 0.5, 0, 0); c.fill(); c.restore(); };
ROUTE.forEach((r, i) => label("gate" + i, 1024, 150, text(r.zone, INK, "#fff", 88)));
label("ad", 1024, 150, (c, w, h) => { KIND.forEach((k, i) => { c.save(); c.translate(i * w / 3, 0); text(k.name, k.color, INK, 84)(c, w / 3 + 1, h); c.restore(); }); });
label("camp", 1024, 150, text("Camp North End", "#f6efe0", "#1c2b3a", 92));
label("band", 1024, 64, (c, w, h) => { c.fillStyle = INK; c.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { const m = (i + 0.5) * w / 16; leaf(c, m, h - 8, 34, -0.75, C[i % 3]); leaf(c, m, h - 8, 34, 0.75, C[i % 3]); } });
label("low", 1024, 100, text("Low clearance", "#ffd21f", "#16120a", 78));
label("blind", 512, 100, text("Trade & Tryon", "#0d0d12", "#ffd23c", 58));
label("closed", 512, 100, text("Road closed", "#ff8a1f", "#16120a", 62));
label("crate", 512, 128, text("Term sheets", "#f4ead2", "#5b4a38", 66));
label("tea", 256, 100, text("Sweet tea", "#fff4dc", "#8c3a1c", 48));
label("num", 256, 128, (c, w, h) => { c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); c.fillStyle = INK; write(c, "704", w / 2, h / 2, w - 24, 108); });
label("bag", 256, 256, (c, w, h) => { KIND.forEach((k, i) => { c.save(); c.translate(0, i * h / 3); text(k.name, k.color, INK, 56)(c, w, h / 3 + 1); c.restore(); }); });
["Biscuits", "Barbecue", "Records", "Taproom", "Coffee", "Books", "Bike shop", "Pottery"].forEach((s, i) => label("shop" + i, 512, 90, text(s, ["#143a36", "#8c2a1c", "#1c2f63", "#3a2418", "#7d4a12", "#244a2d", "#33205e", "#1d1d22"][i], "#fff1d6", 56)));
ROUTE.forEach((r, i) => label("street" + i, 512, 110, (c, w, h) => { c.fillStyle = "#0b6b3f"; c.fillRect(0, 0, w, h); c.strokeStyle = c.fillStyle = "#fff"; c.lineWidth = 5; c.strokeRect(7, 7, w - 14, h - 14); write(c, r.street, w * 0.58, h / 2, w * 0.74, 52); crown(c, 62, h / 2 + 3, 27, "#fff"); }));
label("mural0", 640, 300, (c, w, h) => { c.fillStyle = "#ff8fae"; c.fillRect(0, 0, w, h); c.fillStyle = "#ffd7c2"; c.beginPath(); c.arc(w * 0.5, h * 1.1, h * 0.95, 0, 7); c.fill(); for (const [a, b, s] of [[0.2, 0.75, 90], [0.8, 0.7, 100]]) { leaf(c, a * w, b * h, s, -0.9, "#2e8b57"); leaf(c, a * w, b * h, s, 0.9, "#2e8b57"); } flower(c, w * 0.5, h * 0.52, 130, "#fff"); flower(c, w * 0.17, h * 0.36, 76, "#fff3f6", 0.5); flower(c, w * 0.84, h * 0.34, 76, "#fff3f6", 0.3); });
label("mural1", 640, 300, (c, w, h) => { [INK, "#1d5fa8", C[1], "#bfeaf7"].forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.moveTo(0, h); c.lineTo(0, i * h * 0.25); for (let q = 0; q <= w; q += 20) c.lineTo(q, i * h * 0.25 + (i ? Math.sin(q / 70 + i * 1.7) * 24 : 0)); c.lineTo(w, h); c.fill(); }); crown(c, w / 2, h * 0.5, 115, GOLD); });
label("mural2", 640, 300, (c, w, h) => { c.fillStyle = "#ffc531"; c.fillRect(0, 0, w, h); for (let i = 0; i < 18; i++) { c.fillStyle = i % 2 ? "#ff9b45" : "#ffd978"; c.beginPath(); c.moveTo(w / 2, h); const a = Math.PI * i / 18, b = Math.PI * (i + 1) / 18; c.lineTo(w / 2 - Math.cos(a) * w, h - Math.sin(a) * w); c.lineTo(w / 2 - Math.cos(b) * w, h - Math.sin(b) * w); c.fill(); } c.fillStyle = "#2c6e3f"; c.fillRect(w / 2 - 9, h * 0.4, 18, h); leaf(c, w / 2, h * 0.62, 145, -0.95, "#3f9a4f"); leaf(c, w / 2, h * 0.55, 145, 0.95, "#57b85c"); });
const logo = new Image(BRAND.w, BRAND.h);
label("event", ...BRAND.sign, (c, w, h) => { c.fillStyle = BRAND.ground; c.fillRect(0, 0, w, h); if (!logo.naturalWidth) return; const k = Math.min(w * 0.93 / BRAND.w, h * 0.88 / BRAND.h), a = BRAND.w * k, b = BRAND.h * k; c.drawImage(logo, (w - a) / 2, (h - b) / 2, a, b); });
label("day", 1024, 100, text(BRAND.line, BRAND.strip, BRAND.stripInk, 74));
label("finish", 1024, 150, (c, w, h) => { c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); c.fillStyle = INK; for (let i = 0; i < 28; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) c.fillRect(i * w / 28, j * h / 4, w / 28 + 1, h / 4 + 1); });
// Shelves, the tallest labels first
let x = 0, y = 0, row = 0;
for (const j of jobs.sort((a, b) => b.h - a.h)) {
  if (x + j.w > S) { x = 0; y += row; row = 0; }
  const e = 1.5; j.x = x; j.y = y; rects[j.key] = [(x + e) / S, 1 - (y + j.h - e) / S, (x + j.w - e) / S, 1 - (y + e) / S]; x += j.w; row = Math.max(row, j.h);
}
if (y + row > S) throw new Error("The picture of words is full");
export const R = rects;
export async function paintAtlas() {
  const cv = document.createElement("canvas"); cv.width = cv.height = S; const c = cv.getContext("2d"), t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; U.uAtlas.value = t;
  const paint = () => { for (const j of jobs) { c.save(); c.translate(j.x, j.y); c.beginPath(); c.rect(0, 0, j.w, j.h); c.clip(); c.textAlign = "center"; c.textBaseline = "middle"; j.draw(c, j.w, j.h); c.restore(); } t.needsUpdate = true; };
  const load = document.fonts.load('40px "Alfa Slab One"'); load.then(paint, () => {}); // where the font fails, the fallback letters stay
  logo.src = BRAND.src; const art = logo.decode().then(paint, () => {});
  await Promise.race([Promise.all([load, art]).catch(() => {}), new Promise((r) => setTimeout(r, 2500))]); paint();
}
