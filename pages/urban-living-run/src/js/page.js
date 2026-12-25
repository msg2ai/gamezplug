// What GamezPlug's card runs: it leaves the game's mount function where the card looks for it, with the fonts inside,
// because the card's page may not load anything from outside.
import { mount } from "./game.js";
import title from "../fonts/hammersmith-one-400.woff2";
import text from "../fonts/cabin-600.woff2";
import bold from "../fonts/cabin-700.woff2";

window.GAME_PAGE = (el, page) => mount(el, { ...page, fonts: [["Hammersmith One", "400", title], ["Cabin", "600", text], ["Cabin", "700", bold]] });
