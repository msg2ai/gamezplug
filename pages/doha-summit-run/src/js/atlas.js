// Every word in the world, drawn once into one picture: shop signs, bus blinds, street names and the gates.
import * as THREE from "three";
import { U } from "./kit.js";
import { BRAND } from "./brand.js";
import { ROUTE, KIND, INK, MAROON } from "./route.js";
const S = 2048, D = 'Lalezar,"Lalezar Arabic","Arial Black",sans-serif';
const jobs = [], rects = {};
function label(key, w, h, draw) { jobs.push({ key, w, h, draw }); }
const write = (c, str, x, y, w, size) => { c.font = `${size}px ${D}`; const k = Math.min(1, w / c.measureText(str).width); c.save(); c.translate(x, y + size * 0.05); c.scale(k, k); c.fillText(str, 0, 0); c.restore(); };
const text = (str, bg, fg, size) => (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; write(c, str, w / 2, h / 2, w - 40, size); };
/** English on the left, Arabic on the right. */
const both = (en, ar, bg, fg, size) => (c, w, h) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; write(c, en, w * 0.27, h / 2, w * 0.46, size); write(c, ar, w * 0.75, h / 2, w * 0.42, size); };
ROUTE.forEach((r, i) => label("gate" + i, 1024, 150, text(r.zone, INK, "#fff", 112)));
label("ad", 1024, 150, (c, w, h) => { KIND.forEach((k, i) => { c.save(); c.translate(i * w / 3, 0); text(k.name, k.color, INK, 112)(c, w / 3 + 1, h); c.restore(); }); });
// A band of woven triangles, after the Sadu weaving of the Gulf
label("sadu", 1024, 64, (c, w, h) => { c.fillStyle = MAROON; c.fillRect(0, 0, w, h); const n = 16, s = w / n; for (let i = 0; i < n; i++) { c.fillStyle = "#fff"; c.beginPath(); c.moveTo(i * s, h - 5); c.lineTo(i * s + s / 2, 5); c.lineTo(i * s + s, h - 5); c.fill(); c.fillStyle = KIND[i % 3].color; c.beginPath(); c.moveTo(i * s + s * 0.27, h - 5); c.lineTo(i * s + s / 2, h * 0.45); c.lineTo(i * s + s * 0.73, h - 5); c.fill(); } });
label("blind", 512, 100, both("West Bay", "الخليج الغربي", "#0d0d12", "#ffd23c", 70));
label("taxi", 256, 80, both("TAXI", "أجرة", "#0b3b3a", "#ffffff", 62));
label("flag", 256, 160, (c, w, h) => { c.fillStyle = MAROON; c.fillRect(0, 0, w, h); c.fillStyle = "#fff"; c.beginPath(); c.moveTo(0, 0); for (let i = 0; i < 9; i++) { c.lineTo(w * 0.29, i * h / 9); c.lineTo(w * 0.4, (i + 0.5) * h / 9); } c.lineTo(w * 0.29, h); c.lineTo(0, h); c.fill(); });
label("crate", 512, 128, text("Booth 404", "#e9e3d6", "#5b5148", 84));
label("closed", 512, 100, both("Closed", "مغلق", "#ffd21f", "#16120a", 74));
label("low", 1024, 100, text("Badge check", "#ffd21f", "#16120a", 92));
label("bag", 256, 256, (c, w, h) => { KIND.forEach((k, i) => { c.save(); c.translate(0, i * h / 3); text(k.name, k.color, INK, 72)(c, w, h / 3 + 1); c.restore(); }); });
[["Karak", "كرك"], ["Spices", "بهارات"], ["Pearls", "لؤلؤ"], ["Coffee", "قهوة"], ["Dates", "تمور"], ["Books", "كتب"], ["Tailor", "خياط"], ["Oud", "عود"]].forEach(([en, ar], i) => label("shop" + i, 512, 90, both(en, ar, ["#143a36", "#7a1631", "#1c2f63", "#3a2418", "#7d4a12", "#244a2d", "#33205e", "#1d1d22"][i], "#ffeecb", 66)));
ROUTE.forEach((r, i) => label("street" + i, 512, 130, (c, w, h) => { c.fillStyle = "#1557a8"; c.fillRect(0, 0, w, h); c.strokeStyle = c.fillStyle = "#fff"; c.lineWidth = 5; c.strokeRect(7, 7, w - 14, h - 14); write(c, r.ar, w / 2, h * 0.31, w - 50, 54); write(c, r.name, w / 2, h * 0.71, w - 50, 54); }));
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
  const load = Promise.all([document.fonts.load("40px Lalezar", "Doha"), document.fonts.load('40px "Lalezar Arabic"', "الدوحة")]); load.then(paint, () => {}); // where a font fails, the fallback letters stay
  logo.src = BRAND.src; const art = logo.decode().then(paint, () => {});
  await Promise.race([Promise.all([load, art]).catch(() => {}), new Promise((r) => setTimeout(r, 2500))]); paint();
}
