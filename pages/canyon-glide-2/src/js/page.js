// What GamezPlug's card runs: it leaves the game's mount function where the card looks for it, with the fonts inside,
// because the card's page may not load anything from outside.
import { mount } from "./game.js";
import f500 from "../fonts/saira-condensed-500.woff2";
import f600 from "../fonts/saira-condensed-600.woff2";
import f800 from "../fonts/saira-condensed-800.woff2";

window.GAME_PAGE = (el, page) => mount(el, { ...page, fonts: { 500: f500, 600: f600, 800: f800 } });
