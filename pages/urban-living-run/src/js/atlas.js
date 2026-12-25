// Every word in the world, drawn once into one picture: shop signs, bus blinds, street names and the festival gates.
import * as THREE from "three";
import { U } from "./kit.js";
import { ROUTE, KIND } from "./route.js";
const S = 2048, D = '"Hammersmith One","Gill Sans",sans-serif', INK = "#1c1238";
const jobs = [], rects = {};
let x = 0, y = 0, row = 0;
function label(key, w, h, draw) {
  if (x + w > S) { x = 0; y += row; row = 0; }
  jobs.push({ x, y, w, h, draw }); const e = 1.5; rects[key] = [(x + e) / S, 1 - (y + h - e) / S, (x + w - e) / S, 1 - (y + e) / S]; x += w; row = Math.max(row, h);
}
const text = (str, bg, fg, size) => (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.font = `${size}px ${D}`; const m = c.measureText(str).width, k = Math.min(1, (w - 40) / m); c.save(); c.translate(w / 2, h / 2 + size * 0.04); c.scale(k, k); c.fillText(str, 0, 0); c.restore(); };
ROUTE.forEach((r, i) => label("gate" + i, 1024, 150, (c, w, h) => { text(i === 5 ? "Stay · Live · Work" : r.zone, INK, "#fff", 92)(c, w, h); }));
label("adA", 1024, 150, (c, w, h) => { KIND.forEach((k, i) => { c.save(); c.translate(i * w / 3, 0); text(k.name, k.color, INK, 104)(c, w / 3 + 1, h); c.restore(); }); });
label("adB", 1024, 150, text("No more cookie-cutter living", "#ffffff", INK, 78));
label("blind", 512, 100, text("Hammersmith", "#0d0d12", "#ffd23c", 70));
label("taxi", 256, 80, text("TAXI", "#2a1a02", "#ffb52e", 62));
label("same", 512, 128, text("Same again homes", "#d9dce0", "#6b7078", 54));
label("phone", 256, 64, text("TELEPHONE", "#fff7e4", "#22160f", 42));
label("closed", 512, 100, text("Road works", "#ffd21f", "#16120a", 74));
label("low", 1024, 100, text("Mind your head", "#ffd21f", "#16120a", 80));
label("bag", 256, 256, (c, w, h) => { KIND.forEach((k, i) => { c.save(); c.translate(0, i * h / 3); text(k.name, k.color, INK, 66)(c, w, h / 3 + 1); c.restore(); }); });
["Coliving kitchen", "Corner Coffee", "The Long Stay", "Desk & Deli", "Bakery", "Books", "Night Owl Hotel", "Bike repairs"].forEach((s, i) => label("shop" + i, 512, 90, text(s, ["#143a36", "#7a1631", "#1c2f63", "#3a2418", "#b8531b", "#244a2d", "#33205e", "#1d1d22"][i], "#fff4dc", 58)));
ROUTE.forEach((r, i) => label("street" + i, 512, 120, (c, w, h) => { text(r.name, "#fdfdfb", "#14141a", 72)(c, w, h); c.strokeStyle = "#14141a"; c.lineWidth = 5; c.strokeRect(6, 6, w - 12, h - 12); }));
label("fest", 1024, 260, (c, w, h) => { c.fillStyle = INK; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; c.font = `118px ${D}`; c.fillText("Urban Living", w / 2, 82); c.fillText("Festival", w / 2, 190); });
label("finish", 1024, 150, (c, w, h) => { c.fillStyle = "#fff"; c.fillRect(0, 0, w, h); c.fillStyle = INK; for (let i = 0; i < 28; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) c.fillRect(i * w / 28, j * h / 4, w / 28 + 1, h / 4 + 1); });
export const R = rects;
export async function paintAtlas(font) {
  const cv = document.createElement("canvas"); cv.width = cv.height = S; const c = cv.getContext("2d"), t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; U.uAtlas.value = t;
  const paint = () => { for (const j of jobs) { c.save(); c.translate(j.x, j.y); c.beginPath(); c.rect(0, 0, j.w, j.h); c.clip(); c.textAlign = "center"; c.textBaseline = "middle"; j.draw(c, j.w, j.h); c.restore(); } t.needsUpdate = true; };
  paint(); try { await Promise.race([document.fonts.load(`40px ${font}`), new Promise((r) => setTimeout(r, 2500))]); document.fonts.load(`40px ${font}`).then(paint, () => {}); } catch { /* the fallback letters stay */ }
  paint();
}
