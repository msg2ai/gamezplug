// What GamezPlug's card runs: it leaves the game's mount function where the card looks for it, with the fonts inside,
// because the card's page may not load anything from outside.
import { mount } from "./game.js";
import title from "../fonts/alfa-slab-one-400.woff2";
import text from "../fonts/public-sans-500.woff2";
import bold from "../fonts/public-sans-700.woff2";

window.GAME_PAGE = (el, page) => mount(el, { ...page, fonts: [["Alfa Slab One", "400", title], ["Public Sans", "500", text], ["Public Sans", "700", bold]] });
