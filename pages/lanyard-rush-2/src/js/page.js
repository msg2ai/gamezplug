// What GamezPlug's card runs: it leaves the game's mount function where the card looks for it, with the fonts inside,
// because the card's page may not load anything from outside.
import { mount } from "./game.js";
import dela from "../fonts/dela-gothic-one.woff2";
import f500 from "../fonts/figtree-500.woff2";
import f700 from "../fonts/figtree-700.woff2";

window.GAME_PAGE = (el, page) => mount(el, { ...page, fonts: [["Dela Gothic One", "400", dela], ["Figtree", "500", f500], ["Figtree", "700", f700]] });
