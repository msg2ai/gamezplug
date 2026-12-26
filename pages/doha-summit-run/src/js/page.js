// What GamezPlug's card runs: it leaves the game's mount function where the card looks for it, with the fonts inside,
// because the card's page may not load anything from outside.
import { mount } from "./game.js";
import title from "../fonts/lalezar-400.woff2";
import arabic from "../fonts/lalezar-arabic-400.woff2";
import text from "../fonts/readex-pro-500.woff2";
import bold from "../fonts/readex-pro-700.woff2";

window.GAME_PAGE = (el, page) => mount(el, { ...page, fonts: [["Lalezar", "400", title], ["Lalezar Arabic", "400", arabic], ["Readex Pro", "500", text], ["Readex Pro", "700", bold]] });
