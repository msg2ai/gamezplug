// The game's own style and markup, put in a shadow root by game.js, so they never meet the style of the page around it.
export const CSS = `
:host{color-scheme:dark;--ink:#fff6ea;--dim:#fff6eac4;--sun:#ffb545;--ice:#5fd6ff;--hot:#ff6a3c;--night:#1b1226;--t:env(safe-area-inset-top,0px);--r:env(safe-area-inset-right,0px);--b:env(safe-area-inset-bottom,0px);--l:env(safe-area-inset-left,0px)}
*{box-sizing:border-box;min-width:0}[hidden]{display:none!important}
#cg{position:relative;height:100%;overflow:hidden;container-type:size;transform:translateZ(0);background:#3a2440;color:var(--ink);font:500 18px/1.35 "Saira Condensed","Arial Narrow",system-ui,sans-serif;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
#view{position:fixed;inset:0;width:100%;height:100%;display:block;touch-action:none}
button,select{font:inherit;color:inherit;border:0;cursor:pointer;min-height:44px}button:focus-visible,select:focus-visible,input:focus-visible{outline:3px solid var(--ice);outline-offset:3px}
h1,h2,p,dl,dd,dt{margin:0}
.scr{position:fixed;inset:0;display:none;pointer-events:none;padding:calc(20px + var(--t)) calc(24px + var(--r)) calc(22px + var(--b)) calc(24px + var(--l))}.scr>*{pointer-events:auto}
#cg[data-state=menu] #menu,#cg[data-state=race] #hud,#cg[data-state=pause] #paused,#cg[data-state=over] #over,#cg[data-state=hangar] #hang{display:flex}
#load{position:fixed;inset:0;display:grid;place-content:center;text-align:center;z-index:9;background:linear-gradient(#2a3f7a,#c8747a 55%,#ffb070);padding:24px}#load h1{font-size:clamp(48px,11cqw,104px)}#load p{max-width:34ch;margin:8px auto 0}
h1{font:italic 800 clamp(52px,9.4cqw,118px)/.84 "Saira Condensed","Arial Narrow",sans-serif;letter-spacing:-.015em;text-shadow:0 3px 30px #1b122680}
h2{font:italic 800 clamp(40px,6cqw,68px)/.95 "Saira Condensed","Arial Narrow",sans-serif}
.go1{background:var(--sun);color:#2a1405;font-weight:700;font-size:22px;padding:10px 26px;border-radius:4px;transition:background .15s,transform .15s}.go1:hover{background:#ffd07e}.go1:active{transform:scale(.97)}.go1:disabled{background:#6b5a4c;color:#fff6ea;cursor:default}
.alt{background:#1b1226b8;font-weight:600;padding:8px 18px;border-radius:4px;transition:background .15s}.alt:hover{background:#3b2a4ee0}
/* menu */
#menu{flex-direction:column;justify-content:space-between;background:linear-gradient(#1b122673,#0000 26%,#0000 48%,#1b1226b0)}
#menu header{display:flex;justify-content:space-between;align-items:flex-start;gap:16px}#menu header nav{display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:flex-end}#credits{font-weight:600;padding:0 8px;text-shadow:0 1px 8px #000}
.foot{display:grid;gap:14px}#canyons{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;max-width:940px}
#canyons button{position:relative;display:grid;text-align:left;align-content:end;padding:46px 14px 10px;border-radius:5px;overflow:hidden;background:linear-gradient(var(--a),var(--b) 62%);isolation:isolate;opacity:.86;transition:opacity .15s,box-shadow .15s}#canyons button:hover{opacity:1}
#canyons i{position:absolute;inset:0;z-index:-1;background:linear-gradient(#0000 30%,#1b1226e6 78%),conic-gradient(from 158deg at 18% 20%,var(--c) 44deg,#0000 0),conic-gradient(from 160deg at 84% 8%,var(--c) 40deg,#0000 0)}
#canyons b{font:italic 800 26px/1 "Saira Condensed",sans-serif}#canyons span{font-size:16px;line-height:1.2;color:var(--dim);margin-top:3px}#canyons em{font-style:normal;font-weight:600;font-size:16px;color:#ffd79a;margin-top:4px}
#canyons [aria-pressed=true]{opacity:1;box-shadow:0 0 0 3px var(--ink)}
.acts{display:flex;gap:10px;flex-wrap:wrap}.acts button{padding-inline:28px}.acts .alt{display:grid;line-height:1.05;align-content:center;text-align:left}.acts .alt span{font-size:15px;font-weight:500;color:var(--dim)}.acts .go1{font-size:28px;padding-inline:44px;min-height:60px}
/* in flight */
#hud{pointer-events:none}#hud>*{position:absolute;pointer-events:none;text-shadow:0 1px 8px #1b1226c0}
#rank{left:calc(24px + var(--l));top:calc(14px + var(--t));font:italic 800 76px/.9 "Saira Condensed",sans-serif}#rank small{font-size:26px;font-weight:600}
#mid{top:calc(16px + var(--t));left:50%;transform:translateX(-50%);text-align:center;font-weight:600;font-size:32px;line-height:1;font-variant-numeric:tabular-nums}
#pts{right:calc(24px + var(--r));top:calc(66px + var(--t));text-align:right;font-variant-numeric:tabular-nums}#score{font:italic 800 38px/1 "Saira Condensed",sans-serif;display:block}#chain{color:#ffd079;font-weight:600}#score2{display:block;font-weight:600}
#tools{right:calc(16px + var(--r));top:calc(12px + var(--t));display:flex;gap:6px}#tools button{pointer-events:auto;background:#1b122680;border-radius:4px;width:46px;height:44px;padding:0;display:grid;place-items:center}#tools svg{width:22px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
#gauge{left:50%;bottom:calc(20px + var(--b));transform:translateX(-50%);width:min(400px,52cqw);text-align:center}#gauge p{font:italic 800 62px/.8 "Saira Condensed",sans-serif;font-variant-numeric:tabular-nums}#gauge p small{font-size:20px;font-weight:600;margin-left:6px}
.bar{height:10px;background:#1b122699;transform:skewX(-24deg);margin-top:9px;overflow:hidden}.bar i{display:block;height:100%;transform-origin:0 50%;background:var(--ice)}#hullbox{height:5px;margin-top:5px;width:62%;margin-inline:auto}#hullbox i{background:var(--ink)}#hullbox.low i{background:var(--hot)}#boostbox.on i{background:var(--sun)}#boostbox.ready{box-shadow:0 0 0 2px var(--ice)}
#rail{left:calc(30px + var(--l));bottom:calc(30px + var(--b));height:36cqh;width:3px;background:#fff6ea59}#rail i{position:absolute;left:-4px;width:11px;height:5px;margin-bottom:-2px}#me{background:var(--ink);width:21px!important;left:-9px!important;height:7px!important}
#say{left:0;right:0;top:27%;text-align:center;font:italic 800 clamp(64px,13cqw,150px)/1 "Saira Condensed",sans-serif;opacity:0}#say.go{animation:say 1s ease-out}@keyframes say{0%{opacity:0;transform:scale(1.7)}18%{opacity:1;transform:scale(1)}65%{opacity:1}100%{opacity:0}}
#warn{left:0;right:0;top:calc(66px + var(--t));text-align:center;font-weight:700;font-size:26px;opacity:0}#warn.go{animation:warn 2.1s}@keyframes warn{0%{opacity:0;transform:translateY(-8px)}10%,75%{opacity:1;transform:none}100%{opacity:0}}
#pop{left:0;right:0;top:59%;display:grid;justify-items:center;font:italic 800 30px/1.08 "Saira Condensed",sans-serif}#pop p{animation:pop 1.3s ease-out forwards}.gold{color:#ffd079}.cool{color:#9be8ff}.hot{color:#ff9d6e;font-size:38px}.bad{color:#ffc0b0}@keyframes pop{0%{opacity:0;transform:translateY(14px) scale(.8)}14%{opacity:1;transform:none}70%{opacity:1}100%{opacity:0;transform:translateY(-22px)}}
#hint{left:0;right:0;bottom:calc(150px + var(--b));text-align:center;font-weight:600}#hint .touch{display:none}
#hud .tb{pointer-events:auto;display:none;border-radius:50%;width:92px;height:92px;background:#ffb545b8;color:#2a1405;font-weight:700;touch-action:none;text-shadow:none}#t-boost{right:calc(22px + var(--r));bottom:calc(30px + var(--b))}#hud #t-brake{width:68px;height:68px;background:#1b1226a8;color:var(--ink);right:calc(120px + var(--r));bottom:calc(24px + var(--b))}
#stick{position:fixed;width:110px;height:110px;margin:-55px;border:2px solid #fff6ea80;border-radius:50%;pointer-events:none;z-index:3;display:grid;place-items:center}#stick i{width:42px;height:42px;border-radius:50%;background:#fff6eab0}
#cg.pit #gauge{opacity:0}#cg.pit[data-state=race] #pop{top:50%}
/* panels */
#paused,#over{align-items:center;justify-content:flex-start;background:linear-gradient(90deg,#1b1226e8,#1b122694 46%,#0000 78%)}.pane{display:grid;gap:14px;width:min(440px,100%)}#paused .pane button{justify-self:start;min-width:220px}
#o-sub{font-size:20px}#o-rows{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px 18px;margin:6px 0}#o-rows dt{color:var(--dim);font-size:16px}#o-rows dd{font:italic 800 28px/1 "Saira Condensed",sans-serif;font-variant-numeric:tabular-nums}#o-earn{color:#ffd079;font-weight:700;font-size:24px}
#hang{justify-content:flex-end;padding:0}#hang .side{width:min(400px,100%);height:100%;overflow-y:auto;background:#1b1226e6;padding:calc(20px + var(--t)) calc(20px + var(--r)) calc(20px + var(--b)) 20px;display:grid;gap:14px;align-content:start}#hang .top{display:flex;justify-content:space-between;align-items:center;gap:8px}#hang h2{font-size:42px}
#h-buy{position:sticky;bottom:0;box-shadow:0 14px 0 14px #1b1226,0 -12px 14px 8px #1b1226;margin-top:10px}#hang h3{margin:0 0 6px;font-size:18px;font-weight:600}.pick{display:grid;gap:6px;grid-template-columns:repeat(2,minmax(0,1fr))}.pick.three{grid-template-columns:repeat(3,minmax(0,1fr))}.pick button{background:#3a2b4a;border-radius:4px;padding:8px 10px;text-align:left;display:grid;line-height:1.15}.pick button:hover{background:#4b3a5e}.pick b{font-weight:700}.pick span{font-size:15px;color:var(--dim)}.pick i{height:18px;border-radius:2px;margin-bottom:6px}.pick [aria-pressed=true]{box-shadow:0 0 0 2px var(--ink)}
.stats{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;align-items:center}.stats .bar{margin:0;transform:none;background:#3a2b4a}
dialog{background:#2a1d38;color:var(--ink);border:0;border-radius:6px;width:min(400px,calc(100vw - 32px));padding:22px}dialog::backdrop{background:#1b1226a0}dialog h2{font-size:38px;margin-bottom:8px}dialog label{display:flex;justify-content:space-between;align-items:center;min-height:48px;gap:12px}dialog input{width:26px;height:26px;accent-color:var(--sun)}dialog select{background:#453455;border-radius:4px;padding:0 10px;font-size:18px}dialog .keys{color:var(--dim);font-size:16px;margin:8px 0 14px}
@media(pointer:coarse){#hud .tb{display:block}#hint .touch{display:inline}#hint .key{display:none}#rail{height:28cqh;bottom:auto;top:calc(110px + var(--t))}#gauge{width:36cqw;left:42%}#gauge p{font-size:46px}}
@media(max-width:640px){#menu header{flex-direction:column-reverse;gap:10px}#menu header nav{align-self:stretch;gap:6px}#menu header nav button{padding-inline:10px}#canyons{gap:6px}#canyons button{padding:34px 9px 8px}#canyons span{display:none}#canyons b{font-size:20px}#credits{width:100%;text-align:right;order:3}.acts .go1{flex:1 0 100%}.acts .alt{flex:1;text-align:center}#rank{font-size:56px}#mid{top:calc(18px + var(--t));font-size:26px}#hang{align-items:flex-end}#hang .side{height:58%;width:100%}#pop{font-size:24px}#warn{top:calc(120px + var(--t))}#hint{bottom:calc(170px + var(--b))}}
@media(pointer:coarse) and (max-width:640px){#gauge{bottom:calc(136px + var(--b));left:50%;width:56cqw}#hint{bottom:calc(230px + var(--b))}}
@media(max-height:520px){h1{font-size:52px}#canyons button{padding-top:18px}#canyons span{display:none}.foot{gap:8px}#rank{font-size:52px}#gauge p{font-size:42px}.pane{gap:8px}#o-rows{margin:0}}
@media(prefers-reduced-motion:reduce){#say.go,#warn.go,#pop p{animation-timing-function:steps(1)}}
#cg.pit #hint{bottom:44%}
`;

export const HTML = `
<canvas id="view" aria-label="The canyon"></canvas>
<div id="load"><h1>Canyon Glide</h1><p>Carving the canyon…</p></div>

<section id="menu" class="scr">
  <header><h1>Canyon<br>Glide</h1><nav><span id="credits"></span><button class="alt" id="exit" type="button" hidden>Back</button><button class="alt" id="full" type="button" hidden>Full screen</button><button class="alt" id="hangar" type="button">Hangar</button><button class="alt" id="settings" type="button">Settings</button></nav></header>
  <div class="foot"><div id="canyons"></div><div class="acts"><button class="go1" id="race" type="button">Race</button><button class="alt" id="endless" type="button">Endless<span></span></button></div></div>
</section>

<section id="hud" class="scr" aria-label="Flight display">
  <div id="rank"><span id="place">6</span><small>/6</small></div>
  <div id="mid"><span id="clock">0:00.00</span></div>
  <div id="pts"><span id="score">0</span><span id="score2" hidden></span><span id="chain"></span></div>
  <div id="tools"><button id="b-cam" type="button" aria-label="Change camera (C)"><svg viewBox="0 0 24 24"><path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.6"/></svg></button><button id="b-pause" type="button" aria-label="Pause (P)"><svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg></button></div>
  <div id="rail"><div id="marks"></div><i id="me"></i></div>
  <div id="say" role="status"></div><div id="warn" role="status"></div><div id="pop"></div>
  <div id="hint"><span class="key">Arrows or WASD to fly, Space to boost, Shift to air brake, C for camera</span><span class="touch">Drag anywhere to fly</span></div>
  <div id="gauge"><p><span id="speed">0</span><small>km/h</small></p><div class="bar" id="boostbox"><i id="boost"></i></div><div class="bar" id="hullbox"><i id="hull"></i></div></div>
  <button class="tb" id="t-brake" type="button">Brake</button><button class="tb" id="t-boost" type="button">Boost</button>
</section>
<div id="stick" hidden><i></i></div>

<section id="paused" class="scr"><div class="pane"><h2>Paused</h2><button class="go1" id="resume" type="button">Resume</button><button class="alt" id="restart" type="button">Restart</button><button class="alt" id="p-settings" type="button">Settings</button><button class="alt" id="quit" type="button">Leave race</button></div></section>

<section id="over" class="scr"><div class="pane"><h2 id="o-title"></h2><p id="o-sub"></p><dl id="o-rows"></dl><p id="o-earn"></p><div class="acts"><button class="go1" id="again" type="button">Fly again</button><button class="alt" id="home" type="button">Menu</button><button class="alt" id="share" type="button" hidden>Share in chat</button></div></div></section>

<section id="hang" class="scr"><div class="side"><div class="top"><h2>Hangar</h2><button class="alt" id="h-back" type="button">Back</button></div><p id="h-credits"></p>
  <div class="stats"><span>Speed</span><div class="bar"><i id="st-speed"></i></div><span>Handling</span><div class="bar"><i id="st-turn"></i></div><span>Boost</span><div class="bar"><i id="st-boost"></i></div></div>
  <div><h3>Glider</h3><div class="pick" id="h-ship"></div></div><div><h3>Paint</h3><div class="pick three" id="h-paint"></div></div><div><h3>Engine</h3><div class="pick" id="h-trail"></div></div>
  <button class="go1" id="h-buy" type="button"></button></div></section>

<dialog id="sheet"><h2>Settings</h2>
  <label>Camera<select id="s-cam"><option value="0">Chase</option><option value="1">Cockpit</option><option value="2">Cinematic</option></select></label>
  <label>Graphics<select id="s-quality"><option value="-1">Automatic</option><option value="2">High</option><option value="1">Medium</option><option value="0">Low</option></select></label>
  <label>Sound<input type="checkbox" id="s-sound"></label><label>Music<input type="checkbox" id="s-music"></label><label>Invert climb and dive<input type="checkbox" id="s-invert"></label><label>Less motion (no blur, shake or slow motion)<input type="checkbox" id="s-calm"></label>
  <p class="keys">Arrows or WASD to fly, Space to boost, Shift to air brake, C for camera, P to pause, M for sound. A gamepad works too.</p><slot name="share"></slot><button class="go1" id="s-close" type="button">Done</button></dialog>
`;
