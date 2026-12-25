// npm install && npm run build: src/ becomes public/index.html (browser) and public/card.html (chat).
// One self-contained HTML file (three.js, code and style inside), for hosts that allow no outside files, such as a ChatGPT card.
import { build } from "esbuild"; import fs from "node:fs";
const at = (f) => new URL(f, import.meta.url).pathname, src = at("./src");
const r = await build({ entryPoints: [src + "/js/game.js"], bundle: true, minify: true, format: "iife", write: false, target: "es2022", nodePaths: [at("./node_modules")] });
const js = r.outputFiles[0].text.replace(/<\/script/g, "<\\/script");
let h = fs.readFileSync(src + "/index.html", "utf8");
h = h.replace(/<script type="importmap">.*?<\/script>\n/s, "").replace(/url\((fonts\/[^)]+)\)/g, (_, f) => "url(data:font/woff2;base64," + fs.readFileSync(src + "/" + f).toString("base64") + ")").replace(/<script type="module" src="js\/game.js"><\/script>/, () => "<script>" + js + "</script>");
const write = (f, html) => { fs.mkdirSync(at("./public"), { recursive: true }); fs.writeFileSync(at("./public/" + f), html); console.log("public/" + f, (html.length / 1024).toFixed(0) + " KB"); };
h = h.replace(/<claude-share><\/claude-share>/, ""); write("index.html", h);
write("card.html", h.replace("<canvas", () => "<script>window.GLIDE_HOST=1</script>\n<canvas")); // the card that chats open
