"use strict";
// The My Game editor: folders, functions, variables, the level editor and the canvas.
/* ---------- My Game: screen ---------- */
let keyTaps = [];   // the keys that functions listen to, as [key, let go], until the next step of the game
const keysDown = new Set(), tapKey = (k, up) => { if (up ? keysDown.delete(k) : !keysDown.has(k) && keysDown.add(k)) keyTaps.push([k, !!up]); };
let paused = false, pressed = false, fired = false, rings = false, hudWas = {}, mark = null, big = false, full = false, views = {}, world = null, playing = false, last = 0, gameErr = null, undo = [], snap = "", met = [], palOpen = false, palAt = "";   // palAt: the folder of blocks that was open last
const held = {};
const G = () => S.guest ? S.guest.game : S.game;   // a guest is an arcade game or a classmate's game

function renderGame() {
  const gu = S.guest, info = guestInfo(); document.title = `${gu ? G().cfg.title : "My Game"} | State & Pins`;
  if (!gu && !S.gameIntro) {
    main.innerHTML = `<div class="lvl"><div><h1>Before you build: which one?</h1><p class="brief">In your own game there are many coins and enemies, so nodes need to be told which one to work on.</p></div></div><section class="card" id="card">${lessonHtml("target", "h2")}<div class="bar"><button class="btn main" id="next">Start building</button></div></section>`;
    bindLesson("target", $("#card")); $("#next").onclick = () => { S.gameIntro = true; go("game"); };
    world = null; return;
  }
  main.innerHTML = `<div class="lvl"><div><div class="ttl"><h1 id="gTitle">${esc(G().cfg.title)}</h1></div><p class="brief">${gu ? (info ? esc(info.how || info.is + " Try it, then look inside to see how it works.") : `${gu.by ? `Made by ${esc(gu.by)}. ` : ""}This is your own copy, so you can look inside and change anything.`) : "You are the programmer now. This editor works like Unreal’s Blueprints. Everything in your game is made from a class, and each class has its own components, events and functions. Add nodes to an event, wire them up, and play to test. Select ? on any node to see what it does."}</p></div>
      <div class="acts ${gu && !gu.inside ? "shut" : ""}">${gu ? `<button class="btn" id="lookIn" aria-expanded="${gu.inside}">${gu.inside ? "Hide the nodes" : "Look inside"}</button><button class="btn deep" id="keepIt" ${gameOpen() ? "" : 'disabled title="Opens after level 8"'}>Use it as My Game</button><button class="btn deep" id="fresh">Reset this game</button><button class="btn" id="toArc">${info && isRecipe(info.id) ? "Back to My Game" : "Back to the arcade"}</button>` : `<button class="btn" id="shareBtn">Share my game</button>${S.kept ? '<button class="btn" id="swapBtn">Swap to my other game</button>' : ""}`}</div></div>
    ${jamStrip()}<div class="studio ${gu && !gu.inside ? "shut" : ""}"><div><div class="editor" id="editor"><nav class="cb" id="tabs" aria-label="Everything in your game"></nav><div class="strip" id="strip" role="status"></div><div id="rule"></div></div>
      ${gu ? "" : `<div class="field"><label for="gNote">What did you improve, and why?</label><p class="note" id="gNoteN">Name one change that went past the goals. You could start with: I noticed that players…</p><textarea id="gNote" aria-describedby="gNoteN">${esc(G().note)}</textarea></div>
      <div class="bar">${testOpen() ? '<button class="btn main" id="toTest">Take the test</button>' : '<button class="btn main" id="toLevel">Back to the levels</button>'}</div>`}</div>
    <aside><div class="play" id="gStage"><div class="fires" id="fires" aria-hidden="true"></div><div class="view" id="gView"><canvas id="cv" width="1440" height="960" tabindex="0" role="img" aria-label="Your game. Press Play, then use the arrow keys to move, and Space and F for your own actions."></canvas></div>
      <div class="hud" id="hud"></div><p class="tipline" id="gTip" role="status"></p><div class="bar" style="margin-top:0"><button class="btn main" id="gPlay">Play</button><button class="btn" id="gPause" hidden>Pause</button><button class="btn" id="gSize">Enlarge</button><button class="btn" id="gRings" aria-pressed="${rings}">Show colliders</button>${sndBtn("gMute")}</div>
      <p class="note keys">Arrow keys or WASD to move, Space and F for your own actions, P to pause.<span id="fnKeys"></span></p><section class="tweak" id="tweak" aria-label="Change the game while it is paused" hidden></section><section class="askbox" id="askBox" role="dialog" aria-labelledby="askQ" tabindex="-1" hidden></section></div>
      <div id="goalBox">${gu ? "" : `<div class="mechs"><div><h2>Mechanics</h2><p class="note">A dash, a shop, guards that can see. Choose one and build it.</p><p class="note"><b id="mechN"></b></p></div><button class="btn" id="mechBtn" aria-label="Open Mechanics">Open</button></div>`}<h2 style="font-size:1.15rem;margin-top:14px">${gu ? "Try this" : "Goals"}</h2><ol class="goals ${gu ? "tryst" : ""}" id="goals"></ol></div></aside></div>${gu && !info ? feedHtml() : ""}`;
  if (gu && !info) bindFeed();
  if ($("#jamEnd")) $("#jamEnd").onclick = () => { S.jam.on = false; go("game"); };
  if (gu) {
    $("#lookIn").onclick = () => { stopGame(); showInside(!S.guest.inside); }; $("#toArc").onclick = () => { if (!info || !isRecipe(info.id)) return go("arcade"); const id = info.id; go("game"); if (S.gameIntro) openMech(id); };
    $("#fresh").onclick = () => { const on = gu.inside, tab = G().tab; info ? openGuest(info.id) : openGuest(null, clone(gu.first), gu.by); if (on) { G().tab = tab; showInside(true); } };
    $("#keepIt").onclick = keepGuest;
  } else {
    $("#shareBtn").onclick = openShare; $("#mechBtn").onclick = () => openMech();
    if ($("#swapBtn")) $("#swapBtn").onclick = () => { [S.game, S.kept] = [S.kept, S.game]; go("game"); };
  }
  if ($("#gNote")) $("#gNote").oninput = e => { G().note = e.target.value; save(); };
  if ($("#toTest")) $("#toTest").onclick = () => go("test");
  if ($("#toLevel")) $("#toLevel").onclick = () => { const i = S.l.findIndex(d => !d.solved); go(i < 0 ? 0 : i); };
  $("#gRings").onclick = () => { rings = !rings; $("#gRings").setAttribute("aria-pressed", rings); drawGame(); if (playing) $("#cv").focus({preventScroll:true}); };
  $("#gPause").onclick = () => setPause(!paused);
  $("#gSize").onclick = () => { setBig(!big); if (playing) $("#cv").focus({preventScroll:true}); };
  big = full = false; cover();
  $("#gPlay").onclick = () => { if (playing) { stopGame(); refresh(); } else if (performance.now() - overAt > 500) startGame(); };   // a key held at the end must not restart by accident
  $$("[data-d]").forEach(b => { b.onpointerdown = e => { e.preventDefault(); held["pad" + b.dataset.d] = b.dataset.d.split(",").map(Number); }; b.onpointerup = b.onpointerleave = b.onpointercancel = () => delete held["pad" + b.dataset.d]; });
  $("#cv").onclick = () => { if (!playing && performance.now() - overAt > 500) startGame(); };
  $("#cv").onkeydown = e => { if (!playing && (e.key === " " || e.key === "Enter")) { e.preventDefault(); e.stopPropagation(); if (!e.repeat && performance.now() - overAt > 500) startGame(); } };
  $("#cv").onblur = () => { Object.keys(held).forEach(k => { if (!k.startsWith("pad")) delete held[k]; }); keysDown.forEach(k => tapKey(k, true)); };   // a key held while the game loses focus counts as let go
  snap = JSON.stringify([G().cfg, G().rules]); undo = []; redoStack = []; tileCopy = ""; mapMode = "Paint";
  world = freshWorld(G().cfg); hudWas = {}; paused = false; ran = {}; tip = null;
  renderRule(); drawGame();
}
function openTab(k) {
  if (isFn(k) && !fnOf(G().cfg, k)) { const f = gameFns(G())[0]; if (!f) { folder = "funcs"; return drawTabs(); } k = f.id; }
  folder = null; stopGame(); const map = k === "map" || G().tab === "map"; G().tab = k; gameErr = null; picked = null; palOpen = false; save(); if (map) world = freshWorld(G().cfg); renderRule(); drawGame();
}
/* What the editor shows is named by a key: set, map, kit (the ready-mades), ob1 (an object's own page), is:enemy (a built-in one), or else a rule or a function. */
const isBuilt = k => /^is:/.test(k) && has(BUILT, k.slice(3)), isRule = k => !["set","map","kit","snd","col"].includes(k) && !isOb(k) && !isBuilt(k), gameFns = g => g.cfg.funcs.filter(f => !f.of);
const TAB = k => k === "set" ? "Settings" : k === "map" ? "Level" : k === "snd" ? "Sounds" : k === "col" ? "Colours" : k === "kit" ? "New class" : isOb(k) ? kindName(G().cfg, k) : isBuilt(k) ? obTitle(k.slice(3)) : ruleName(G().cfg, k);

/* ---------- My Game: how an object looks ----------
   Each shape is its usual colour, then layers of [path in a 24 by 24 square, fill, line width, line colour]. m is the object's own colour and d is a darker one. */
const SHAPE_ART = {
  crate:["#b9803f", ["M2 2h20v20H2z","m",1.5], ["M6 6h12v12H6z","d",1.5], ["M6 6l12 12M18 6L6 18","",1.8]],
  barrel:["#c0502e", ["M6 2h12q4 10 0 20H6Q2 12 6 2z","m",1.5], ["M4.800 7h14.400M4.800 17h14.400","",2]],
  chest:["#a8672e", ["M2 11q0-7 6-7h8q6 0 6 7v10H2z","m",1.5], ["M2 11.500h20","",2], ["M10 9.500h4v5h-4z","#ffc42e",1.5]],
  spikes:["#8d99a8", ["M1 21L5 6l3.500 11L12 3l3.500 14L19 6l4 15z","m",1.5]],
  pad:["#2aa6c9", ["M2 17h20v5H2z","d",1.5], ["M12 2l6 7h-3.500v5h-5V9H6z","m",1.5]],
  turret:["#7b8a9e", ["M4 22v-5h16v5z","d",1.5], ["M10 1h4v8h-4z","d",1.5], ["M12 7a5.500 5.500 0 1 0 .01 0z","m",1.5], ["M12 10.500a2 2 0 1 0 .01 0z","#e0452f",0]],
  bolt:["#ffc42e", ["M14 1L4 14h6l-2 9 12-14h-7z","m",1.5]],
  person:["#3f7fd6", ["M4 22v-4q0-6 8-6t8 6v4z","m",1.5], ["M12 2a4.800 4.800 0 1 0 .01 0z","#f0c9a0",1.5]],
  gem:["#b04be0", ["M6 3h12l5 7-11 12L1 10z","m",1.5], ["M1 10h22M8 10l4 12 4-12-4-7z","",1]],
  orb:["#35b5a0", ["M12 3a9 9 0 1 0 .01 0z","m",1.5], ["M8.500 6.500a2 2 0 1 0 .01 0z","#fff",0]],
  disc:["#2aa6c9", ["M12 3a9 9 0 1 0 .01 0z","m",1.5], ["M12 6.500a5.500 5.500 0 1 0 .01 0z","d",1], ["M12 10a2 2 0 1 0 .01 0z","#fff",1], ["M5 9.500a7.500 7.500 0 0 1 4-4","",1.6,"#fff"]],
  coin:["#ffc42e", ["M12 4a8 8 0 1 0 .01 0z","m",1.5], ["M12 8.500v7","",2.5]],
  enemy:["#e0452f", ["M12 2l3 4.500 5-1-1 5L23 12l-4 1.500 1 5-5-1L12 22l-3-4.500-5 1 1-5L1 12l4-1.500-1-5 5 1z","m",1.5], ["M9.500 10.500v3M14.500 10.500v3","",2]],
  medkit:["#ffffff", ["M3 5h18v14H3z","m",1.5], ["M12 8v8M8 12h8","",3,"#0b8a57"]],
  key:["#ffc42e", ["M7.500 7.500a4.500 4.500 0 1 0 .01 0zM12 12h10M18 12v4.500M21.500 12v3.500","",5.5], ["M7.500 7.500a4.500 4.500 0 1 0 .01 0zM12 12h10M18 12v4.500M21.500 12v3.500","",2.8,"m"]],
  door:["#8a5a2f", ["M1.500 1.500h21v21h-21z","m",1.5], ["M8.500 2v20M15.500 2v20","",1], ["M12 9a3 3 0 1 0 .01 0z","#ffc42e",1]],
  wall:["#7c8796", ["M1.500 1.500h21v21h-21z","m",1.5], ["M2 8.500h20M2 16h20M8 2v6.500M16 2v6.500M12 8.500V16M6 16v6M18 16v6","",1.2]]
};
const cssOf = c => `rgb(${c.map(v => Math.round(v * 255))})`, colourOf = (shape, tint, cfg) => hueOf(cfg, tint) || rgb(SHAPE_ART[shape][0]);
const artOf = (shape, tint, cfg) => { const c = colourOf(shape, tint, cfg), own = {m:cssOf(c), d:cssOf(blend(c, [0, 0, 0], .28))}; return SHAPE_ART[shape].slice(1).map(([d, fill, w, line]) => ({d, w, fill:own[fill] || fill || "none", line:own[line] || line || "#16202e"})); };
const shapeSvg = o => o.shape === "own" && o.model ? `<svg viewBox="0 0 24 24" aria-hidden="true"><image href="${modelIcon(o, G().cfg)}" width="24" height="24"/></svg>` : `<svg viewBox="0 0 24 24" aria-hidden="true">${artOf(o.shape, o.tint, G().cfg).map(l => `<path d="${l.d}" fill="${l.fill}" ${l.w ? `stroke="${l.line}" stroke-width="${l.w}" stroke-linejoin="round"` : ""}/>`).join("")}</svg>`;
/* The same shape on a canvas, for the flat view. A solid one fills its square. Turning on Y looks like getting thinner and wider from here. */
const drawnPaths = new Map();
function drawShape(x, t, y, w) {
  const pose = t.anims ? poseNow(w, t, calm.matches) : null, all = pose && pose.all;
  if (t.model) { x.save(); if (t.comps.Collider && !t.comps.Collider.on) x.globalAlpha = .4; flatModel(x, {shape:"own", model:t.tint ? {parts:t.model.parts.map(p => ({...p, tint:t.tint}))} : t.model}, w.cfg, pose, t.x, y, t.block ? 1 : .82); x.restore(); return; }
  const u = t.block ? 40 / 24 : 30 / 24; x.save(); if (all) { x.translate(t.x, y + 14); x.translate(all.m[0], -all.m[1]); x.rotate(-all.r[2] * RAD); x.scale(all.s[0] * (Math.cos(all.r[1] * RAD) || .02), all.s[1] * Math.max(.2, Math.abs(Math.cos(all.r[0] * RAD)))); x.translate(-t.x, -y - 14); }
  x.translate(t.x, y); x.scale(u, u); x.translate(-12, -12); x.lineJoin = "round"; if (t.comps.Collider && !t.comps.Collider.on) x.globalAlpha = .4;
  artOf(t.shape, t.tint, w.cfg).forEach(l => { let p = drawnPaths.get(l.d); if (!p) drawnPaths.set(l.d, p = new Path2D(l.d)); if (l.fill !== "none") { x.fillStyle = l.fill; x.fill(p); } if (l.w) { x.strokeStyle = l.line; x.lineWidth = l.w; x.stroke(p); } });
  x.restore();
}

/* ---------- My Game: the browser. Folders are on the left, and what is inside the open one is on the right. ---------- */
const FOLDERS = {game:"Project", objs:"Classes", events:"Event Graph", funcs:"Functions", vars:"Variables"}, folderOf = k => ["set", "map", "snd", "col"].includes(k) ? "game" : !isRule(k) || ownerOf(G().cfg, k) ? "objs" : isFn(k) && !isEv(fnOf(G().cfg, k)) ? "funcs" : "events";
const icon = (d, line) => `<svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><path d="${d}" ${line ? 'fill="none" stroke="currentColor" stroke-width="2"' : 'fill="currentColor"'}/></svg>`;
const ICONS = {folder:icon("M1 3h5l2 2h7v9H1z"), set:icon("M1 4h9M14 4h1M1 12h2M7 12h8M12 2v4M5 10v4", true), map:icon("M1 1h6v6H1zM9 1h6v6H9zM1 9h6v6H1zM9 9h6v6H9z"), event:icon("M9 0L2 9h5l-1 7 8-10H8z"), func:icon("M12 2.500C9 1 8 3 7.600 5L6.400 12c-.4 2-1.400 3-3.400 2M4.500 7h6", true), col:icon("M8 1q5 6 5 9a5 5 0 0 1-10 0q0-3 5-9z"), snd:icon("M1 5h3l5-4v14l-5-4H1zM11 5q2 3 0 6M13 3q3.500 5 0 10"), plus:icon("M8 2v12M2 8h12", true), back:icon("M10 2L4 8l6 6", true), parts:icon("M1 3h14v4H1zM1 9h14v4H1z")};
let folder = null, moreEvents = false, moreObs = false, moreMarks = false, moreOwn = false;   // folder: the one being looked into. null means the folder that holds whatever is open
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
/* What starts an event or a function that a learner made, short enough for a tile. */
function startNote(g, f) {
  const own = [f.key && `${keyName(f.key)} key`, f.on && evName(f.on)].filter(Boolean), n = callers(g, f.id).length;
  return own.length ? own.join(" and ") : n ? `Called ${n === 1 ? "once" : `from ${n} places`}` : "Not called yet";
}
/* The events of a class that are always in its Event Graph. The others wait behind More until they are used. */
const plainEvent = (o, e) => ({begin:true, tick:true, touch:o.comps.includes("Collider"), foe:o.comps.includes("Collider") && (o.comps.includes("Damage") || !!o.fly), hit:o.comps.includes("Collider") && !o.fly, dead:o.comps.includes("Health"), wall:!!o.fly})[e] || false;
const callers = (g, id) => ruleKeys(g.cfg).filter(k => callsIn(g, k).includes(id));
function drawTabs() {
  const g = G(), box = $("#tabs"), at = folder || folderOf(g.tab), vs = g.cfg.vars, all = g.cfg.funcs, fs = gameFns(g).filter(f => !f.ev), es = gameFns(g).filter(isEv), room = gameFns(g).length < MAX_FUNCS, board = isRule(g.tab), ob = !folder && objOf(g.cfg, isOb(g.tab) ? g.tab : board ? ownerOf(g.cfg, g.tab) : "");   // ob: the object whose own events and functions are listed
  const rare = MORE.filter(k => g.rules[k].nodes.length < 2 && g.tab !== k && !inPlay(g, k)), shown = EVENTS.filter(k => !rare.includes(k)), hid = MORE_OBS.filter(k => g.tab !== "is:" + k && !inPlay(g, k)), size = k => g.rules[k].nodes.length - 1;
  const tile = (k, kind, name, note, dim, art, n) => `<button class="tile k-${kind} ${dim ? "dim" : ""}" data-tab="${k}" ${g.tab === k ? 'aria-current="true"' : ""}><i>${art || ICONS[kind]}</i><span>${esc(name)}<small>${esc(note)}</small></span>${n ? `<b title="${plural(n, "node")}">${n}<span class="vh"> ${n === 1 ? "node" : "nodes"}</span></b>` : ""}</button>`;
  const obTile = (k, art, name, note) => tile(k, "ob", name, note, false, art), fnTiles = l => l.map(f => tile(f.id, f.ev ? "event" : "func", f.name, startNote(g, f), !size(f.id), "", size(f.id))).join("");
  const more = (id, open, n, word, tiles, many = word + "s") => !n ? "" : (open ? `<p class="cbh">More ${many}. These are optional.</p>` + tiles() : "") + `<button class="tile add" id="${id}" aria-expanded="${open}">${open ? `Show fewer ${many}` : `More: ${n} ${n === 1 ? word : many}`}</button>`;
  const evTile = k => tile(k, "event", evName(k), evIs(k), !size(k), "", size(k)), head = t => `<p class="cbh big">${t}</p>`, adder = (id, t) => `<button class="tile add" id="${id}"><i>${ICONS.plus}</i><span>${t}</span></button>`, limit = n => `<p class="note">${n} events and functions of your own is the limit.</p>`, inTile = k => obTile("is:" + k, builtSvg(k), obTitle(k), "Built in");
  const inside = {
    game:() => tile("set", "set", "Settings", "Title, player, look, variables") + tile("map", "map", "Level", g.cfg.rooms.length ? plural(g.cfg.rooms.length, "room") : "Rooms, walls, trigger boxes") + tile("snd", "snd", "Sounds", soundsOf(g.cfg).length || g.cfg.tune ? [soundsOf(g.cfg).length && plural(soundsOf(g.cfg).length, "sound"), g.cfg.tune && "a tune"].filter(Boolean).join(" and ") : "Optional: make your own") + tile("col", "col", "Colours", matsOf(g.cfg).length ? plural(matsOf(g.cfg).length, "colour") : "Optional: make your own"),
    events:() => shown.map(evTile).join("") + fnTiles(es) + (room ? adder("evNew", "Add a custom event") : limit(MAX_FUNCS)) + more("moreEv", moreEvents, rare.length, "event", () => rare.map(evTile).join("")) + '<p class="note tipdrag">These events belong to the whole game. Every class also has an Event Graph of its own.</p>',
    objs:() => { if (ob) {
        const own = all.filter(f => f.of === ob.id), evs = Object.keys(OB_EVENTS).map(e => ob.id + "_" + e), wait = evs.filter(k => !size(k) && g.tab !== k && !plainEvent(ob, obEvent(k).on)), free = own.length < MAX_OWN;
        return `<button class="tile k-back" data-fo="objs"><i>${ICONS.back}</i><span>All classes</span></button>` + obTile(ob.id, shapeSvg(ob), ob.name, plural(ob.comps.length, "component"))
          + head("Event Graph") + evs.filter(k => !wait.includes(k)).map(evTile).join("") + fnTiles(own.filter(isEv)) + (free ? adder("evNew", "Add a custom event") : "") + more("moreOwn", moreOwn, wait.length, "event", () => wait.map(evTile).join(""))
          + head("Functions") + fnTiles(own.filter(f => !f.ev)) + (free ? adder("fnNew", "Add a function") : limit(MAX_OWN)); }
      return objsOf(g.cfg).map(o => obTile(o.id, shapeSvg(o), o.name, "Made by you")).join("") + (objsOf(g.cfg).length < MAX_OBJS ? `<button class="tile add" data-tab="kit" ${g.tab === "kit" ? 'aria-current="true"' : ""}><i>${ICONS.plus}</i><span>New class</span></button>` : `<p class="note">${MAX_OBJS} classes is the limit.</p>`) + Object.keys(BUILT).filter(k => !hid.includes(k)).map(inTile).join("") + more("moreOb", moreObs, hid.length, "class", () => hid.map(inTile).join(""), "classes") + (board ? '<p class="note tipdrag">Open one to see inside it, or drag it onto the canvas to get a reference to it.</p>' : ""); },
    funcs:() => fnTiles(fs) + (room ? adder("fnNew", "Add a function") : limit(MAX_FUNCS)) + `<p class="note tipdrag">A function runs when an event calls it.${board && fs.length ? " Drag one onto the canvas to call it." : ""}</p>`,
    vars:() => vs.map(v => `<button class="tile t-${v.type}" data-vgo="${v.id}">${glyph(v.type)}<span>${esc(v.name)}<small>${TYPES[v.type].name}</small></span></button>`).join("") + (vs.length < MAX_VARS ? `<button class="tile add" id="varNew"><i>${ICONS.plus}</i><span>New variable</span></button>` : `<p class="note">${MAX_VARS} variables is the limit.</p>`) + (board && vs.length ? '<p class="note tipdrag">Open one to change it, or drag it onto the canvas to read it.</p>' : "")
  }[at]();
  const count = {game:"", objs:objsOf(g.cfg).length || "", events:EVENTS.filter(k => size(k)).length + es.filter(f => size(f.id)).length || "", funcs:fs.length || "", vars:vs.length || ""};
  const html = `<div class="cbf" role="group" aria-label="Folders">${Object.entries(FOLDERS).map(([k, t]) => `<button data-fo="${k}" aria-pressed="${at === k}">${ICONS.folder}<span>${t}</span><b>${count[k]}</b></button>`).join("")}</div><div class="cbi" role="group" aria-label="${FOLDERS[at]}">${inside}</div>`;
  if (box._h !== html) {
    const where = at + (ob ? ob.id : ""), y = box._at === where && $(".cbi", box) ? $(".cbi", box).scrollTop : null; box._h = html; box._at = where; box.dataset.at = at; box.innerHTML = html;
    const list = $(".cbi", box), open = $("[aria-current]", box); if (y != null) list.scrollTop = y; if (open && (open.offsetTop < list.scrollTop || open.offsetTop + open.offsetHeight > list.scrollTop + list.clientHeight)) list.scrollTop = open.offsetTop - 8;
    $$("[data-fo]", box).forEach(b => b.onclick = () => { folder = b.dataset.fo; drawTabs(); $(`[data-fo="${folder}"]`).focus({preventScroll:true}); });
    $$("[data-tab]", box).forEach(b => { b.onclick = () => { if (justDragged) return; openTab(b.dataset.tab); focusTab(); }; const k = b.dataset.tab; if (isFn(k)) dragOut(b, k === "func" ? "call" : "call:" + k); else if (k === "is:player") dragOut(b, "player"); else if (isOb(k) || isBuilt(k)) dragOut(b, "getob", isOb(k) ? k : k.slice(3)); });
    $$("[data-vgo]", box).forEach(b => { b.onclick = () => { if (!justDragged) showVar(b.dataset.vgo); }; dragOut(b, "get:" + b.dataset.vgo); });
    if ($("#moreEv")) $("#moreEv").onclick = () => { moreEvents = !moreEvents; drawTabs(); $("#moreEv").focus({preventScroll:true}); };
    if ($("#moreOb")) $("#moreOb").onclick = () => { moreObs = !moreObs; drawTabs(); $("#moreOb").focus({preventScroll:true}); };
    if ($("#moreOwn")) $("#moreOwn").onclick = () => { moreOwn = !moreOwn; drawTabs(); $("#moreOwn").focus({preventScroll:true}); };
    if ($("#fnNew")) $("#fnNew").onclick = () => newFunc(ob ? ob.id : ""); if ($("#evNew")) $("#evNew").onclick = () => newFunc(ob ? ob.id : "", true);
    if ($("#varNew")) $("#varNew").onclick = () => { showVar(); $("#varAdd").click(); };
  }
  $("#fires").innerHTML = shown.concat(objsOf(g.cfg).filter(o => obKeys(g.cfg, o.id).concat(all.filter(f => f.of === o.id).map(f => f.id)).some(k => isWired(g, k))).map(o => o.id), gameFns(g).filter(f => isWired(g, f.id)).map(f => f.id)).map(k => `<span data-ev="${k}">${esc(TAB(k))}</span>`).join("");
  const mine = [...new Set(all.filter(ownKey).map(f => f.key))].map(k => [k, all.filter(f => ownKey(f) && f.key === k).map(f => f.name).join(" and ")]);
  $("#fnKeys").textContent = mine.map(([k, n]) => ` ${keyName(k)} runs ${n}.`).join("");
}
function focusTab() { const t = $(`[data-tab="${G().tab}"]`) || $("#fnNew") || $("#evNew") || $("[data-fo]"); if (t) t.focus({preventScroll:true}); }
/* Opens Settings at one variable, or at the whole list. */
function showVar(id) {
  setFull(false); openTab("set"); const f = $(id ? `[data-vn="${id}"]` : "#varAdd"); if (f) f.focus({preventScroll:true}); (id ? f.closest(".vrow") : $("#varH")).scrollIntoView({block:"center", behavior:"instant"});
}

/* ---------- My Game: making events and functions ---------- */
function newFunc(of, ev) {   // of: the class it belongs to, or nothing for one that the whole game can use. ev: a custom event, not a function
  const g = G(), f = cleanFunc({id:"fn" + g.next++, name:ev ? "New event" : "New function", ins:[], ...(ev ? {ev:true} : {}), ...(of ? {of} : {})}, g.cfg.funcs, g.cfg.objs); if (!f) return;
  g.cfg.funcs.push(f); g.rules[f.id] = blankRule(); gameEdited(); openTab(f.id); $("#fnName").focus({preventScroll:true}); $("#fnName").select();
}
/* Where the open graph is, as the bar above a graph in Unreal says it. */
function crumbHtml(g, k) {
  const of = ownerOf(g.cfg, k), f = isFn(k) && fnOf(g.cfg, k), on = f && !f.ev ? "Functions" : "Event Graph", arrow = icon("M5 2l6 6-6 6", true);
  return `<nav class="crumb" aria-label="Where this graph is">${of ? `<button data-go="${of}">${esc(kindName(g.cfg, of))}</button>${arrow}<span>${on}</span>` : `<button data-go="${f && !f.ev ? "funcs" : "events"}">${on}</button>`}${arrow}<b>${esc(f ? f.name : evName(k))}</b></nav>`;
}
function funcBar(g, id) {
  const f = fnOf(g.cfg, id), E = obEvent(f.on), of = f.of && kindName(g.cfg, f.of), by = callers(g, id).filter(k => k !== id), opt = (v, t, on) => `<option value="${v}" ${on ? "selected" : ""}>${esc(t)}</option>`, thing = E ? {foe:"the enemy", hit:"the shot", hear:"whatever"}[E.on] || "the player" : f.on && TOUCHED[f.on] ? "the " + LABEL[{shot:"enemy", ouch:"shot", defeat:"enemy", hear:"enemy"}[f.on] || f.on].toLowerCase() : "the player";
  const touched = f.key && f.on && thing !== "the player" ? `${thing} that was touched, or the player for the key` : thing + (thing === "the player" ? "" : E ? E.on === "hear" ? " made the noise" : E.on === "foe" ? " that touched it" : " that hit it" : f.on === "defeat" ? " that lost" : f.on === "hear" ? " that heard it" : f.on === "shot" ? " that was hit" : " that was touched"), first = f.ins.find(p => p.type === "ref");
  const then = listed(f.ins.map(p => `${p.name} is ${p.type !== "ref" ? show(p.val) : p === first ? touched : "the player"}`).map(esc));
  const from = by.map(k => `<button class="link" data-vr="${k}">${esc(ruleName(g.cfg, k))}</button>`).join(" ");
  const word = f.ev ? "event" : "function", slow = isSlow(g.rules[id]), mine = of ? `It belongs to ${esc(of)}, so Self is the ${esc(of)} that runs it.${f.key ? ` The key runs it on every ${esc(of)} in the room.` : ""} ` : "";
  const say = f.key || f.on ? `${esc(startsOn(g.cfg, id))}. ${then ? `Then ${then}.` : ""}${from ? ` Also called from: ${from}` : ""}` : from ? `Called from: ${from}. ${f.ins.length ? `Each call hands over its own ${listed(f.ins.map(p => esc(p.name)))}.` : ""}` : f.ev ? `Nothing starts this event yet. Choose an input key, bind it to another event, or add Call ${esc(f.name)} somewhere else.` : `Nothing calls this function yet. Add Call ${esc(f.name)} to an event.`;
  return `<section class="fnbar" aria-label="About this ${word}"><label>${f.ev ? "Custom event" : "Function"}<input class="txt" type="text" id="fnName" maxlength="20" aria-label="Name of this ${word}" value="${esc(f.name)}"></label>
    ${f.ev ? `<label>Input key<select class="txt" id="fnKey">${opt("", "None", !f.key)}${FN_KEYS.map(k => opt(k, keyName(k), f.key === k)).join("")}</select></label>
    ${f.key ? `<label>When<select class="txt" id="fnUp">${opt("", "Pressed", !f.up)}${opt("1", "Released", f.up)}</select></label>` : ""}
    <label>Bind to event<select class="txt" id="fnOn">${opt("", "None", !f.on)}${(f.of ? obKeys(g.cfg, f.of) : FN_EVENTS).map(k => opt(k, evName(k), f.on === k)).join("")}</select></label>` : ""}
    <div class="end"><button class="btn" id="fnTurn" ${slow ? 'disabled title="It has a node that takes time, and a function has to finish straight away"' : ""}>Convert to ${f.ev ? "function" : "event"}</button><button class="btn" id="fnDel" aria-label="Delete ${esc(f.name)}">Delete</button></div>
    ${insHtml(f)}
    <p class="note" id="fnNote">${mine}${say}</p>${f.ev ? "" : '<p class="note">A function finishes straight away. Delay, Move Actor To and Ask Player take time, so they only work in events.</p>'}</section>`;
}
/* The inputs of a function: a name, a type and a default for each. */
function insHtml(f) {
  const val = p => { const at = `class="txt" data-iv="${p.id}" aria-label="Default for ${esc(p.name)}"`;
    return p.type === "ref" ? "" : `<span class="fid">Default ${p.type === "bool" ? `<select ${at}>${[true, false].map(b => `<option ${p.val === b ? "selected" : ""}>${b}</option>`).join("")}</select>` : p.type === "string" ? `<input ${at} type="text" maxlength="40" value="${esc(p.val)}">` : `<input ${at} type="number" min="-1000" max="1000" step="${p.type === "float" ? .1 : 1}" value="${p.val}">`}</span>`; };
  return `<div class="fnins" role="group" aria-labelledby="insH"><h3 id="insH">Inputs</h3><p class="note">What this ${f.ev ? "event" : "function"} is handed when it starts. Each one is a pin on its first node, and on every Call ${esc(f.name)}.</p>
    <div class="fnlist">${f.ins.map(p => { const an = `${/^[IOE]/.test(TYPES[p.type].name) ? "an" : "a"} ${TYPES[p.type].name}`; return `<div class="fin t-${p.type}" role="group" aria-label="Input ${esc(p.name)}"><button class="tq" data-ih="${p.type}" title="What is ${an}?" aria-label="What is ${an}?">${glyph(p.type)}</button>
      <input class="txt" type="text" maxlength="20" data-in="${p.id}" aria-label="Input name" value="${esc(p.name)}"><select class="txt" data-it="${p.id}" aria-label="Type of ${esc(p.name)}">${IN_TYPES.map(t => `<option value="${t}" ${p.type === t ? "selected" : ""}>${TYPES[t].name}</option>`).join("")}</select>${val(p)}
      <button class="rem" data-id="${p.id}" aria-label="Remove ${esc(p.name)}" title="Remove this input">\u00d7</button></div>`; }).join("")}
      <button class="btn" id="insAdd" ${f.ins.length < MAX_INS ? "" : "disabled"}>${f.ins.length < MAX_INS ? "Add an input" : `${MAX_INS} inputs is the limit`}</button></div></div>`;
}
/* Every Call block for one function, as [the rule it is in, the block]. */
const callsTo = (g, id) => ruleKeys(g.cfg).flatMap(k => g.rules[k].nodes.filter(n => callee(n.b) === id).map(n => [k, n]));
function bindIns(g, f) {
  const get = pid => f.ins.find(p => p.id === pid), tell = (focus, title, text) => { edited(); renderRule(); const e = $(focus); if (e) e.focus({preventScroll:true}); if (title) say("", title, text); }, a = t => (/^[IOE]/.test(TYPES[t].name) ? "an " : "a ") + TYPES[t].name;
  const own = g.rules[f.id], names = ks => [...new Set(ks)].map(k => ruleName(g.cfg, k)).join(", "), slot = (n, p) => n.id + (isNum(p.type) ? "#" : "$") + callPin(p);   // slot: where a Call block keeps what was typed for p
  $$("[data-ih]").forEach(b => b.onclick = () => openGuide(b.dataset.ih));
  $("#insAdd").onclick = () => {
    let i = 1; while (get("in" + i)) i++; const p = {id:"in" + i, name:varName(f.ins, "New input"), type:"int", val:0}; f.ins.push(p);
    tell(`[data-in="${p.id}"]`, `${p.name} is added.`, "Give it a name that says what it holds, then choose its type. Its pin is on the first node now, and on every Call node."); $(`[data-in="${p.id}"]`).select();
  };
  $$("[data-in]").forEach(e => e.onchange = () => { const p = get(e.dataset.in), n = varName(f.ins, e.value.trim() || p.name, p); if (n === p.name) { e.value = n; return; } p.name = n; tell(); });
  $$("[data-iv]").forEach(e => e.onchange = () => { const p = get(e.dataset.iv); p.val = p.type === "bool" ? e.value === "true" : p.type === "string" ? e.value : convert(e.value === "" ? p.val : p.type === "int" ? Math.round(+e.value) : +e.value, p.type); tell(`[data-iv="${p.id}"]`); });
  /* The wires stay when a type changes, so that learners can find and fix the ones that no longer fit. */
  $$("[data-it]").forEach(e => e.onchange = () => {
    const p = get(e.dataset.it), was = {...p}, calls = callsTo(g, f.id); p.type = e.value; p.val = convert(was.val, p.type);
    calls.forEach(([k, n]) => { const o = g.rules[k].ops, at = slot(n, was), v = o[at]; delete o[at]; if (v != null && was.type !== "ref" && p.type !== "ref") { const to = convert(v, p.type); o[slot(n, p)] = p.type === "bool" ? String(to) : to; } });
    const bad = ruleKeys(g.cfg).filter(k => { const lv = ruleLevel(k, g.rules[k], g.cfg), mine = calls.filter(c => c[0] === k).map(c => `${c[1].id}.${callPin(p)}`); return g.rules[k].wires.some(w => { const [x, y] = w.split(">"); return (k === f.id && x === "ev." + p.id || mine.includes(y)) && !fits(pinIn(lv, x).p.type, pinIn(lv, y).p.type); }); });
    tell(`[data-it="${p.id}"]`, `${p.name} is now ${a(p.type)}.`, (p.type === "ref" ? "It holds an actor from the game." : `Its default is ${show(p.val)}.`) + (bad.length ? ` Check your wires in: ${names(bad)}. The new type does not fit there.` : ""));
  });
  $$(".fin [data-id]").forEach(b => b.onclick = () => {
    const p = get(b.dataset.id), at = f.ins.indexOf(p), cut = [], drop = (k, test) => { const r = g.rules[k], left = r.wires.filter(w => !test(w)); if (left.length < r.wires.length) cut.push(k); r.wires = left; };
    f.ins.splice(at, 1); drop(f.id, w => w.startsWith(`ev.${p.id}>`)); callsTo(g, f.id).forEach(([k, n]) => { drop(k, w => w.endsWith(`>${n.id}.${callPin(p)}`)); delete g.rules[k].ops[slot(n, p)]; });
    picked = null; const next = f.ins[Math.min(at, f.ins.length - 1)]; tell(next ? `[data-id="${next.id}"]` : "#insAdd", `${p.name} is removed.`, cut.length ? `Its wires were removed from: ${names(cut)}. Select Undo to bring everything back.` : "Select Undo to bring it back.");
  });
}
function bindFunc(g, id) {
  const f = fnOf(g.cfg, id), done = focus => { edited(); renderRule(); $(focus).focus({preventScroll:true}); };
  $("#fnName").onchange = e => { const n = varName(g.cfg.funcs.filter(x => (x.of || "") === (f.of || "")), e.target.value.trim() || f.name, f); if (n === f.name) { e.target.value = n; return; } f.name = n; edited(); renderRule(); };
  if (f.ev) { $("#fnOn").onchange = e => { f.on = e.target.value; done("#fnOn"); }; $("#fnKey").onchange = e => { f.key = e.target.value; if (!f.key) f.up = false; done("#fnKey"); }; }
  $("#fnTurn").onclick = () => {
    if (f.ev) { const had = f.on || f.key; f.on = f.key = ""; f.up = false; delete f.ev; done("#fnTurn"); say("", `${f.name} is a function now.`, `It runs when an event calls it.${had ? " It no longer has an input key, and it is not bound to an event." : ""}`); }
    else { f.ev = true; done("#fnTurn"); say("", `${f.name} is an event now.`, "It can have an input key, be bound to another event, and hold a Delay. It can still be called."); }
  };
  if ($("#fnUp")) $("#fnUp").onchange = e => { f.up = !!e.target.value; done("#fnUp"); };
  bindIns(g, f);
  $$(".fnbar [data-vr]").forEach(b => b.onclick = () => { openTab(b.dataset.vr); focusTab(); });
  $("#fnDel").onclick = () => {
    const by = callers(g, id).filter(k => k !== id).map(k => ruleName(g.cfg, k)); g.cfg.funcs = g.cfg.funcs.filter(x => x !== f); if (id === "func") g.rules.func = blankRule(); else delete g.rules[id];
    dropCalls(g, id);
    const next = gameFns(g).find(x => !x.ev === !f.ev); g.tab = f.of || (next ? next.id : "coin"); folder = f.of ? null : f.ev ? "events" : "funcs"; picked = null; views[id] = null; gameEdited(); save(); renderRule(); focusTab();
    say("", `${f.name} is deleted.`, by.length ? `Its Call nodes were removed from: ${by.join(", ")}. Select Undo to bring everything back.` : "Select Undo to bring it back.");
  };
}

/* ---------- My Game: making objects ---------- */
const PART_IS = {Transform:"Where it is, and how big. Every actor has one.", Mesh:"What you see.", Collider:"Lets it be touched and shot.", Movement:"Lets it walk around by itself.", Projectile:"Lets it fly in a straight line, like a bullet, a ball or a disc.", Health:"Gives it HP to lose.", Damage:"How much harm it does. Get Damage reads it."};
const compName = p => COMP[p] || p;
/* The Objects folder calls a shot a Bullet, which is the word most learners look for. Blocks, events and lessons say shot. */
const obTitle = k => k === "shot" ? "Bullet" : LABEL[k];
const builtSvg = k => k === "shot" ? shapeSvg({shape:"orb", tint:"yellow"}) : SHAPE_ART[k] ? shapeSvg({shape:k, tint:""}) : `<svg viewBox="0 0 24 24" aria-hidden="true">${MARK_ART[k === "player" ? "p" : "x"]}</svg>`;
const compsOf = (o, k) => o.comps.map(p => k === "shot" && p === "Movement" ? "Projectile" : p), kitParts = (o, k) => compsOf(o, k).map(compName).join(", ");
function kitHtml(g) {
  const full = objsOf(g.cfg).length >= MAX_OBJS, card = (at, art, name, is, o, k) => `<button ${at} ${full ? "disabled" : ""}>${art}<span>${esc(name)}</span><small>${esc(is)}</small><small>${esc(kitParts(o, k))}</small></button>`;
  const kits = want => Object.entries(KITS).filter(([k]) => want(k)).map(([k, x]) => card(`data-kit="${k}"`, shapeSvg({...x.obj, tint:x.obj.tint || ""}), x.name, x.is, x.obj)).join("");
  return `<section class="obj" aria-labelledby="obH"><h2 id="obH">New class</h2><p class="note">A class is the design for one kind of actor. It has its own components, events and functions, and all of them can be changed afterwards.${full ? ` ${MAX_OBJS} classes is the limit, so delete one first.` : ""}</p>
    <div class="kits">${kits(k => k === "empty")}</div>
    <details class="vcode" id="kitMore" ${S.kitMore ? "open" : ""}><summary>More: ${Object.keys(KITS).length - 1} ready-made classes, and copies of the built-in ones</summary><p class="note">These are optional. Each one comes with events that you can open, take apart and change.</p>
    <div class="kits">${kits(k => k !== "empty")}</div>
    <h3>Copy one that the game already has</h3><p class="note">The copy starts with events that do what most games do with it. The built-in one stays as it is.</p>
    <div class="kits">${Object.keys(BUILT).filter(k => BUILT[k].copy).map(k => card(`data-copy="${k}"`, builtSvg(k), obTitle(k), BUILT[k].copy.rules ? `With events for: ${Object.keys(BUILT[k].copy.rules).map(e => OB_EVENTS[e]).join(", ")}.` : "No events yet.", BUILT[k], k)).join("")}</div></details></section><div class="bar"><button class="btn" id="undo">Undo</button></div>`;
}
/* ---------- My Game: how to get hold of an object ----------
   Every object's page says which blocks give a reference to it. Each line is [when, which pin or block]. */
function waysTo(g, k) {
  const own = objOf(g.cfg, k), n = own ? own.name : kindWord(k), menu = own ? n : BLOCKS.getob.ops[k];
  if (k === "player") return [["Any time", "Get Player Character"], ["On Hit (Player)", "Player again. The Shot pin on that event is the bullet"]];
  return [...(own ? [["In its own events and functions", "Self"]] : []),
    ...(k === "shot" ? [["You fire one", "The New Shot pin on Spawn Projectile"], ["One hits an enemy", "The Shot pin on On Hit (Enemy)"], ["One hits the player", "The Shot pin on On Hit (Player)"]] : own ? [] : TOUCHED[k] ? [["The player touches one", `The ${TOUCHED[k]} pin on ${RULES[k]}`]] : []),
    ...(k === "enemy" ? [["A shot hits one", "The Enemy hit pin on On Hit (Enemy)"]] : []), ["An event makes one", `The New actor pin on Spawn Actor from Class, set to ${menu}`],
    ["You want the closest one", `Find Nearest Actor, set to ${menu}`], ["You want any one that is there", `Get Actor of Class, set to ${menu}`], ["You want all of them", `Get All Actors of Class, set to ${own ? n : MANY[k]}, then For Each Loop`]];
}
function refsHtml(g, k) {
  return `<h3>How to get a reference to it</h3><table class="refs"><thead><tr><th scope="col">When</th><th scope="col">Use</th></tr></thead><tbody>${waysTo(g, k).map(([a, b]) => `<tr><td>${esc(a)}</td><td class="t-ref">${glyph("ref")}<span>${esc(b)}</span></td></tr>`).join("")}</tbody></table>
    <p class="note">${k === "shot" ? "Nodes and events call it a shot. To change a bullet after you fire it, wire New Shot into Set Damage, Set Actor Scale, Set Material or Look at Actor. To change its speed or its direction, wire New Shot into Set Velocity." : "Open an event or a function, then drag this class from the Classes folder onto the canvas."} <button class="link" id="obRef">What is a reference?</button></p>`;
}
function builtHtml(k) {
  const b = BUILT[k];
  return `<section class="obj" aria-labelledby="obH"><div class="obhead"><span class="obpic">${builtSvg(k)}</span><div><h2 id="obH">${obTitle(k)}</h2><p class="note" style="margin:0">${esc(b.is)}</p></div>${b.copy ? '<div class="end"><button class="btn main" id="obMake">Make your own from this</button></div>' : ""}</div>
    <h3>Components</h3><div class="obparts">${["Transform", ...compsOf(b, k)].map(p => `<div class="part"><h4>${compName(p)}</h4><p>${p === "Collider" ? b.solid ? "It blocks the way." : "The player walks through it, and it notices." : PART_IS[p]}</p></div>`).join("")}</div>
    ${b.on.length ? `<h3>Events about it</h3><div class="addparts">${b.on.map(e => `<button class="btn" data-goev="${e}">${esc(RULES[e])}</button>`).join("")}</div>` : ""}
    ${refsHtml(G(), k)}
    <p class="note">This one is built in, so its components stay as they are.${b.copy ? " Your own copy can be changed in every way." : ""}</p></section><div class="bar"><button class="btn" id="undo">Undo</button></div>`;
}
function obHtml(g, o) {
  const val = k => k.startsWith("fly.") ? o.fly[k.slice(4)] : o[k], list = Object.entries;
  const num = (k, a, b, st, label) => `<label>${label}<input class="txt" type="number" data-ok="${k}" min="${a}" max="${b}" step="${st}" value="${val(k)}"></label>`, sel = (k, list, label) => `<label>${label}<select class="txt" data-ok="${k}">${list.map(([v, t]) => `<option value="${v}" ${String(val(k)) === String(v) ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label>`;
  const part = (p, body) => `<div class="part ${p === "Mesh" ? "wide" : p === "Projectile" ? "wide stack" : ""}" role="group" aria-label="${compName(p)}"><h4>${compName(p)}</h4><p>${PART_IS[p]}</p>${body}${p === "Transform" ? "" : `<button class="rem" data-off="${p}" aria-label="Remove ${compName(p)}" title="Remove this component">\u00d7</button>`}</div>`, letter = markOf(o.id), placed = g.cfg.rooms.reduce((n, r) => n + r.split(letter).length - 1, 0);
  const body = {Mesh:() => `${o.shape === "own" ? `<p style="margin:0">Your own model, with ${plural(o.model.parts.length, "part")}. Each part has its own colour.</p>` : sel("tint", [["", "Its usual colour"], ...COLOURS.map(c => [c, c[0].toUpperCase() + c.slice(1)]), ...matsOf(g.cfg).map(m => [m.id, m.name])], "Colour")}<div class="shapes" role="group" aria-label="Shape">${o.model ? `<button data-shape="own" aria-pressed="${o.shape === "own"}" aria-label="Your own model" title="Your own model">${shapeSvg({shape:"own", model:o.model})}</button>` : ""}${Object.entries(SHAPES).map(([k, t]) => `<button data-shape="${k}" aria-pressed="${o.shape === k}" aria-label="${t}" title="${t}">${shapeSvg({shape:k, tint:o.tint})}</button>`).join("")}</div><div class="obmake"><button class="btn" id="obModel">${o.model ? "Change your model" : "Make your own model"}</button><button class="btn" id="obAnims">${(o.anims || []).length ? `Animations: ${o.anims.length}` : "Animations"}</button></div>`,
    Collider:() => sel("solid", [["false", "Walks through it"], ["true", "Is blocked by it"]], "The player"), Projectile:() => num("speed", 0, 20, .5, "Initial speed") + sel("fly.dir", list(FLY.dir), "Direction when it is spawned") + sel("fly.hit", list(FLY.hit), "When it hits a wall") + (o.fly.hit === "bounce" ? num("fly.keep", 0, 1, .1, "Bounciness, from 0 to 1") : "") + num("fly.drag", 0, 5, .1, "Friction, 0 for none") + num("fly.life", 0, 30, .5, "Life span in seconds, 0 for ever"),
    Movement:() => num("speed", 0, 12, .5, "Speed") + sel("mind", Object.entries(MINDS).map(([k, t]) => [k, t[0].toUpperCase() + t.slice(1)]), "Behaviour"),
    Health:() => num("hp", 1, 1000, 1, "Starting HP"), Damage:() => num("damage", 0, 1000, 1, "Amount") + sel("against", [["player", "The player"], ["enemy", "Enemies"]], "Its shots can hit")}, off = PARTS.filter(p => !o.comps.includes(p));
  const own = g.cfg.funcs.filter(f => f.of === o.id), evs = obKeys(g.cfg, o.id), full = own.length >= MAX_OWN, used = evs.filter(k => g.rules[k].nodes.length > 1), go = (k, t, ic) => `<button class="btn" data-goev="${k}">${ICONS[ic]}${esc(t)}</button>`;
  return `<section class="obj" aria-label="${esc(o.name)}"><div class="obhead"><span class="obpic">${shapeSvg(o)}</span><label>Name<input class="txt" type="text" id="obName" maxlength="20" value="${esc(o.name)}"></label><div class="end"><button class="btn" id="obTwin" ${objsOf(g.cfg).length < MAX_OBJS ? "" : "disabled"}>Make a copy</button><button class="btn" id="obDel" aria-label="Delete ${esc(o.name)}">Delete</button></div></div>
    <p class="note">This page is the class, which is the design. In Unreal it would be a Blueprint class, and in Unity a prefab. Every ${esc(o.name)} in the game is an actor made from it.</p>
    <h3>Components</h3><div class="obparts">${part("Transform", num("size", .5, 4, .5, "Size"))}${o.comps.map(p => part(p, body[p]())).join("")}</div>
    <div class="addparts">${off.map(p => `<button class="btn" data-on="${p}" title="${PART_IS[p]}">Add ${compName(p)}</button>`).join("")}<button class="link" id="obHelp">What is a component?</button></div>
    <h3>Event Graph</h3><p class="note">What makes it do something. Self is the ${esc(o.name)} that the event is running on.</p><div class="addparts">${used.map(k => go(k, evName(k), "event")).join("")}${own.filter(isEv).map(f => go(f.id, f.name, "event")).join("")}<label class="obadd"><span class="vh">Add an event</span><select class="txt" id="obEv"><option value="">Add an event</option>${evs.filter(k => !used.includes(k)).map(k => `<option value="${k}">${esc(evName(k))}: ${esc(evIs(k)[0].toLowerCase() + evIs(k).slice(1))}</option>`).join("")}${full ? "" : '<option value="new">Custom event: you choose what starts it</option>'}</select></label></div>
    <h3>Functions</h3><p class="note">Steps with a name, which any of its events can call.</p><div class="addparts">${own.filter(f => !f.ev).map(f => go(f.id, f.name, "func")).join("")}<button class="btn" id="obFn" ${full ? "disabled" : ""}>Add a function</button></div>
    <h3>In the game</h3><div class="addparts"><label class="obcount">How many land at random <input class="txt" type="number" data-ok="count" min="0" max="10" step="1" value="${o.count}" style="width:74px"></label><button class="btn" id="obPlace">Choose where they go</button>${placed ? `<span class="note">${placed} placed in your level.</span>` : ""}</div>
    <p class="note">An event can also make one while the game runs, with Spawn Actor from Class.</p>
    ${refsHtml(g, o.id)}</section>
    <details class="vcode" id="obCode" ${S.obCode ? "open" : ""}><summary>See this class in Unreal and Unity</summary>${obCode(g, o)}</details><div class="bar"><button class="btn" id="undo">Undo</button></div>`;
}
/* The same object in each engine: what its components are called there, and where their values go. */
function obCode(g, o) {
  const C = className(g.cfg, o.id), hard = isHard(g.cfg, o.id), y = o.fly, has = p => o.comps.includes(p), row = ([p, ue, cs]) => `<div class="pair"><div class="bp"><b>${esc(ue[0])}</b>${ue.slice(1).map(t => `<div>${esc(t)}</div>`).join("")}</div><div class="bp"><b>${esc(cs[0])}</b>${cs.slice(1).map(t => `<div>${esc(t)}</div>`).join("")}</div></div>`;
  const own = g.cfg.funcs.filter(f => f.of === o.id), mine = own.filter(f => !f.ev).map(f => fnName(g.cfg, f.id)), rules = obKeys(g.cfg, o.id).filter(k => isWired(g, k)).map(evName).concat(own.filter(isEv).map(f => fnName(g.cfg, f.id)));
  const rows = [["", [`BP_${C}, an Actor Blueprint`, `Scale: ${o.size}`], [`${C}, a prefab`, `Transform, Scale: ${o.size}`, `Tag: ${o.name}`]], has("Mesh") && (o.shape === "own" ? ["", ["Static Mesh components, one for each part", ...o.model.parts.map(p => p.name + (p.on ? `, attached to ${o.model.parts.find(q => q.id === p.on).name}` : ""))], ["Child actors, each with a Mesh Renderer", ...o.model.parts.map(p => p.name + (p.on ? `, a child of ${o.model.parts.find(q => q.id === p.on).name}` : ""))]] : ["", ["Static Mesh component", `Mesh: ${SHAPES[o.shape]}`], ["Mesh Renderer", `Mesh: ${SHAPES[o.shape]}`]]),
    (o.anims || []).length && ["", ["Animations", ...o.anims.map(a => `${a.name}, ${show(a.len)} s${a.end === "loop" ? ", looping" : ""}`), "For parts like these, a Timeline that sets Relative Rotation"], ["Animator, with a clip for each one", ...o.anims.map(a => `${a.name}, ${show(a.len)} s${a.end === "loop" ? ", Loop Time on" : ""}`)]],
    has("Collider") && ["", ["Box Collision component", `Collision Preset: ${hard ? "BlockAll" : "OverlapAll"}`], ["Box Collider", `Is Trigger: ${hard ? "off" : "on"}`]], has("Movement") && ["", ["Character Movement, or your own BP_Movement", `Max Speed: from ${o.speed}`, `Move State: ${o.mind[0].toUpperCase() + o.mind.slice(1)}`], ["Movement, a script that you write", `Speed: ${o.speed}`, `State: ${o.mind[0].toUpperCase() + o.mind.slice(1)}`]],
    y && ["", ["Projectile Movement component", `Initial Speed: ${o.speed}, Max Speed: 20`, `Should Bounce: ${y.hit === "bounce"}${y.hit === "bounce" ? `, Bounciness: ${y.keep}, Friction: ${y.drag}` : ""}`, "Projectile Gravity Scale: 0, so that it flies level", `Initial Life Span, in the class defaults: ${y.life}`, `Direction: ${FLY.dir[y.dir][0].toLowerCase() + FLY.dir[y.dir].slice(1)}`], ["Projectile, a script that you write", `Speed: ${o.speed}`, `On Wall: ${{bounce:"Bounce", stop:"Stop", gone:"Gone"}[y.hit]}`, `Bounciness: ${y.keep}, Friction: ${y.drag}`, `Life Span: ${y.life}`, "Rigidbody, with Use Gravity off"]],
    has("Health") && ["", ["BP_Health, an Actor Component", `HP: ${o.hp}`], ["Health, a script that you write", `Hp: ${o.hp}`]], has("Damage") && ["", ["BP_Damage, an Actor Component", `Amount: ${o.damage}`], ["Damage, a script that you write", `Amount: ${o.damage}`]],
    ["", ["Event Graph and Functions", ...(rules.length ? ["Events: " + rules.join(", ")] : []), ...(mine.length ? ["Functions: " + mine.join(", ")] : []), ...(rules.length + mine.length ? [] : ["Nothing yet"])], [`${C}, a script for its own events`, ...(rules.length ? ["Events: " + rules.join(", ")] : []), ...(mine.length ? ["Functions: " + mine.join(", ")] : []), ...(rules.length + mine.length ? [] : ["Nothing yet"])]]].filter(Boolean);
  return `<p class="note">Components work the same way in both engines: small parts, each with one job. Open one of its events to see that event as nodes and as C#.</p><div class="pair head"><div>Unreal Engine 5 Blueprint</div><div>Unity prefab</div></div>${rows.map(row).join("")}`;
}
/* Rules and functions of an object that ask for a component it no longer has. */
const needing = (g, id, part) => obKeys(g.cfg, id).concat(g.cfg.funcs.filter(f => f.of === id).map(f => f.id)).filter(k => { const r = g.rules[k], mine = r.nodes.filter(n => n.b === "self").map(n => n.id + "."); return r.nodes.some(n => (n.b === "getc" ? r.ops[n.id] === part : part === "Damage" ? /^[gs]etdmg$/.test(n.b) : part === "Movement" && n.b === "mind" || part === "Projectile" && n.b === "vel") && r.wires.some(w => { const [a, b] = w.split(">"); return b.startsWith(n.id + ".") && mine.some(m => a.startsWith(m)); })); });
function bindOb(g, k) {
  const go = (id, r, title, more) => { gameEdited(); world = null; openTab(id); world = freshWorld(g.cfg); drawGame(); $("#obName").focus({preventScroll:true}); $("#obName").select(); say("", title, more); };
  const add = (kit, name) => { const r = addObject(g, kit); if (!r) return kit.vars && say("", "There is no room for its variable.", `A game can hold ${MAX_VARS} variables. Delete one in Settings first.`); const evs = g.cfg.funcs.filter(f => f.of === r.o.id && f.ev).length, own = g.cfg.funcs.filter(f => f.of === r.o.id && !f.ev).length, on = obKeys(g.cfg, r.o.id).filter(e => isWired(g, e)).length;
    go(r.o.id, r, `${r.o.name} is in your game.`, `${on ? `It came with ${plural(on + evs, "event")}${own ? ` and ${plural(own, "function")}` : ""}. ` : "It has no events yet. "}${r.also.length ? `The game\u2019s Event Graph also has new nodes in: ${r.also.map(e => RULES[e]).join(", ")}. ` : ""}${g.cfg.rooms.length ? "Choose where it goes to see it." : r.o.count ? "Press Play to try it, or give it a name first." : "Use Spawn Actor from Class in an event to make one."}`); };
  if ($("#kitMore")) $("#kitMore").ontoggle = () => { S.kitMore = $("#kitMore").open; save(); };
  $$("[data-kit]").forEach(b => b.onclick = () => add(KITS[b.dataset.kit])); $$("[data-copy]").forEach(b => b.onclick = () => add(copyOf(b.dataset.copy)));
  if ($("#obMake")) $("#obMake").onclick = () => add(copyOf(k.slice(3)));
  if ($("#obRef")) $("#obRef").onclick = () => openGuide("ref");
  $$("[data-goev]").forEach(b => b.onclick = () => { openTab(b.dataset.goev); focusTab(); });
  const o = isOb(k) && objOf(g.cfg, k); if (!o) return;
  const done = (focus, title, more) => { edited(); world = freshWorld(g.cfg); renderRule(); drawGame(); const f = $(focus); if (f) f.focus({preventScroll:true}); if (title) say("", title, more); };
  $("#obName").onchange = e => { const n = obName(g.cfg.objs, e.target.value.trim() || o.name, o); if (n === o.name) { e.target.value = n; return; } o.name = n; done("#obName"); };
  $$("[data-ok]").forEach(i => i.onchange = () => {
    const f = i.dataset.ok; let v = i.value; if (i.type === "number") { v = v === "" ? o[f] : +v; } else if (f === "solid") v = v === "true";
    Object.assign(o, cleanOb(f.startsWith("fly.") ? {...o, fly:{...o.fly, [f.slice(4)]:v}} : {...o, [f]:v}, []), {name:o.name}); done(`[data-ok="${f}"]`);
  });
  $$("[data-shape]").forEach(b => b.onclick = () => { o.shape = b.dataset.shape; done(`[data-shape="${o.shape}"]`); });
  /* A class moves in one way, so Character Movement and Projectile Movement take each other's place. */
  const rebuild = comps => { const was = !!o.fly, n = cleanOb({...o, comps, ...(was === comps.includes("Projectile") ? {} : {speed:was ? 3 : 9})}, []); delete o.fly; Object.assign(o, n, {name:o.name}); };
  $$("[data-on]").forEach(b => b.onclick = () => { const p = b.dataset.on, not = {Movement:"Projectile", Projectile:"Movement"}[p], swap = o.comps.includes(not); rebuild(PARTS.filter(x => x !== not && (x === p || o.comps.includes(x)))); done(`[data-off="${p}"]`, `${COMP[p]} is added.`, (swap ? `It takes the place of ${COMP[not]}, because a class moves in one way. ` : "") + {Mesh:"Choose a shape and a colour for it.", Collider:"On Begin Overlap (Player) and On Hit (Shot) can start now.", Movement:"It walks around by itself. Choose how.", Projectile:"Choose which way it flies. To launch one, use Spawn Actor from Class in an event, and wire Get Player Character into At actor.", Health:"An event can change its HP now, and On Death can start.", Damage:"Nothing happens by itself. An event reads the amount and uses it, for example with Take Damage."}[p]); });
  $$("[data-off]").forEach(b => b.onclick = () => { const p = b.dataset.off, by = needing(g, o.id, p); rebuild(o.comps.filter(x => x !== p));
    done(`[data-on="${p}"]`, `${COMP[p]} is removed.`, `${{Mesh:"It is still in the game, but nobody can see it.", Collider:"Nothing can touch it or shoot it now.", Movement:"It stays where it is.", Projectile:"It stays where it is.", Health:"It has no HP, so it cannot run out.", Damage:"It has no damage amount for an event to read."}[p]}${by.length ? ` Some of its events still ask for ${COMP[p]}: ${by.map(x => isFn(x) ? fnOf(g.cfg, x).name : evName(x)).join(", ")}.` : ""}`); });
  $("#obEv").onchange = e => { const v = e.target.value; if (v === "new") newFunc(o.id, true); else if (v) { openTab(v); focusTab(); } }; $("#obFn").onclick = () => newFunc(o.id);
  $("#obHelp").onclick = () => openGuide("comp"); if ($("#obModel")) { $("#obModel").onclick = () => openMaker(g, o.id, "model"); $("#obAnims").onclick = () => openMaker(g, o.id, "anim"); }
  $("#obPlace").onclick = () => { brush = markOf(o.id); openTab("map"); focusTab(); };
  $("#obTwin").onclick = () => add(outOf(g, o.id));
  $("#obDel").onclick = () => { const by = dropObject(g, o.id).map(x => ruleName(g.cfg, x)); g.tab = "kit"; folder = "objs"; picked = null; done(`.cbi [data-tab]`, `${o.name} is deleted.`, by.length ? `These events used it, so check them: ${by.join(", ")}. Select Undo to bring everything back.` : "Select Undo to bring it back."); };
  $("#obCode").ontoggle = e => { if (e.target.isConnected) { S.obCode = e.target.open; save(); } };
}

function renderRule() {
  const g = G(), of = isOb(g.tab) ? g.tab : (obEvent(g.tab) || {}).of; if (of && !objOf(g.cfg, of)) g.tab = objsOf(g.cfg).length ? g.cfg.objs[0].id : "kit";   // Undo can take the open object or function away
  if (isFn(g.tab) && !fnOf(g.cfg, g.tab)) g.tab = gameFns(g).length ? gameFns(g)[0].id : "coin";
  const k = g.tab, fn = isFn(k); drawTabs();
  if (k === "kit" || isOb(k) || isBuilt(k)) { L = {nodes:[], cols:1}; D = {wires:[], ops:{}}; $("#rule").innerHTML = k === "kit" ? kitHtml(g) : isOb(k) ? obHtml(g, objOf(g.cfg, k)) : builtHtml(k.slice(3)); bindOb(g, k); } else
  if (k === "map") { L = {nodes:[], cols:1}; D = {wires:[], ops:{}}; $("#rule").innerHTML = levelHtml(g); bindLevel(g); }
  else if (k === "snd") { L = {nodes:[], cols:1}; D = {wires:[], ops:{}}; $("#rule").innerHTML = soundsHtml(g); bindSounds(g); }
  else if (k === "col") { L = {nodes:[], cols:1}; D = {wires:[], ops:{}}; $("#rule").innerHTML = coloursHtml(g); bindColours(g); }
  else if (k === "set") {
    L = {nodes:[], cols:1}; D = {wires:[], ops:{}};
    const f = (key, t, label, input) => `<label class="t-${t}">${glyph(t)}<span>${label}<small>${TYPES[t].name}</small></span>${input}</label>`;
    const num = (key, a, b, s) => `<input class="txt" type="number" data-cfg="${key}" min="${a}" max="${b}" step="${s || 1}" value="${g.cfg[key]}">`;
    $("#rule").innerHTML = `<div class="set">${f("title", "string", "Game title", `<input class="txt" type="text" maxlength="40" data-cfg="title" value="${esc(g.cfg.title)}">`)}
      ${f("speed", "float", "Player speed", num("speed", 1, 10, .5))}${f("hp", "int", "Starting HP", num("hp", 1, 100))}${f("coins", "int", "Coins", num("coins", 0, 15))}${f("enemies", "int", "Enemies", num("enemies", 0, 8))}${f("medkits", "int", "Medkits", num("medkits", 0, 4))}
      ${f("chase", "bool", "Enemies chase", `<input type="checkbox" data-cfg="chase" ${g.cfg.chase ? "checked" : ""}>`)}
      ${f("view", "string", "Camera", `<select class="txt" data-cfg="view">${Object.entries(VIEWS).map(([v, t]) => `<option value="${v}" ${g.cfg.view === v ? "selected" : ""}>${t}</option>`).join("")}</select>`)}
      ${f("look", "string", "Look", `<select class="txt" data-cfg="look">${Object.entries(LOOKS).map(([v, o]) => `<option value="${v}" ${g.cfg.look === v ? "selected" : ""}>${o.name}</option>`).join("")}</select>`)}</div>
      ${g.cfg.rooms.length ? '<p class="note" style="margin-top:12px">You have drawn your own level, so the coins, enemies and medkits here are extras. They land at random.</p>' : ""}${varsHtml(g)}<div class="bar"><button class="btn" id="undo">Undo</button></div>`;
    bindVars(g);
    $$("[data-cfg]").forEach(i => i.onchange = () => {
      const key = i.dataset.cfg;
      if (i.type === "checkbox") g.cfg[key] = i.checked;
      else if (i.type === "number") { let v = i.value === "" ? g.cfg[key] : Math.max(+i.min, Math.min(+i.max, +i.value)); if (i.step === "1") v = Math.round(v); g.cfg[key] = v; i.value = v; }
      else g.cfg[key] = i.value.trim() || "My first game";
      const best = g.best; edited(); if (["view","look","title"].includes(key)) { g.best = best; save(); }
      $("#gTitle").textContent = g.cfg.title; if (key !== "view" && key !== "title") world = freshWorld(g.cfg); drawGame();
      if (key === "view" && g.cfg.view !== "2d" && !get3D()) say("", "This computer cannot show 3D here.", "Your game stays in flat 2D. It plays in exactly the same way.");
    });
  } else {
    D = g.rules[k]; L = ruleLevel(k, D, g.cfg);
    const groups = paletteOf(g), first = groups.findIndex(([t, l]) => t === palAt && (S.allBlocks || !l.length || l.some(b => !isExtra(g, b)))), openAt = first < 0 ? groups.findIndex(([t]) => t.startsWith("Get")) : first;
    const all = !!S.allBlocks, isX = b => isExtra(g, b), only = l => l.length > 0 && l.every(isX), hidden = groups.flatMap(([, l]) => l).filter(isX).length;
    const blockBtn = b => { const d = defOf(b, g.cfg), v = d.vid && g.cfg.vars.find(x => x.id === d.vid), x = isX(b); return `<button data-add="${b}" ${x ? `data-x ${all ? "" : "hidden"}` : ""} class="c-${catOf(d)}">${v ? `<span class="t-${v.type}">${glyph(v.type)}</span>` : ""}${b.startsWith("get:") ? "Get " : ""}${esc(d.title)}<small>${esc(d.does || d.info)}</small></button>`; };
    $("#rule").innerHTML = `${fn ? funcBar(g, k) : ""}<div class="kit"><button class="btn main" id="addBtn" aria-expanded="${palOpen}" aria-controls="pal">Add a node</button><button class="btn" id="undo">Undo</button><button class="btn" id="tidy">Tidy up</button><button class="link" id="clearRule">Clear the nodes</button><span class="end"><button class="btn" id="fullPlay">Play</button><button class="btn" id="fullBtn">${full ? "Exit full screen" : "Full screen"}</button></span></div>
      ${crumbHtml(g, k)}<div class="frame">${boardHtml("edit")}<div class="palette" id="pal" ${palOpen ? "" : "hidden"}><label class="pfind">Find a node<input class="txt" type="search" id="palFind" autocomplete="off"></label>
        <div class="pcat" role="group" aria-label="Folders of nodes">${groups.map(([t, l], i) => `<button data-pc="${i}" aria-pressed="${i === openAt}" ${!all && only(l) ? "hidden" : ""}>${ICONS.folder}<span>${t.split(":")[0]}</span><b>${l.filter(b => all || !isX(b)).length || ""}</b></button>`).join("")}${hidden ? `<button class="pmore" id="palMore" aria-expanded="${all}">${all ? "" : ICONS.plus}<span>${all ? "Show fewer nodes" : "More nodes"}</span><b>${all ? "" : hidden}</b></button>` : ""}</div>
        <div class="plist"><p class="note" id="palNone" hidden>No node has that name.</p>${groups.map(([t, l], i) => `<div data-pg="${i}" ${i === openAt ? "" : "hidden"}><h3>${t}</h3>${l.filter(b => !isX(b)).map(blockBtn).join("")}${all && l.some(isX) && !only(l) ? '<h4 class="cbh">More nodes</h4>' : ""}${l.filter(isX).map(blockBtn).join("")}${!all && l.some(isX) ? `<button class="btn" data-pm>Show ${plural(l.filter(isX).length, "more node")}</button>` : ""}${t === "Your variables" && !l.length ? '<button class="btn" id="palVar">Make a variable</button>' : t === "Your events and functions" ? `${l.length ? "" : '<p class="note">There is nothing to call yet.</p>'}<button class="btn" id="palFn" ${(ownerOf(g.cfg, k) ? g.cfg.funcs.filter(f => f.of === ownerOf(g.cfg, k)).length < MAX_OWN : gameFns(g).length < MAX_FUNCS) ? "" : "disabled"}>Add a function${ownerOf(g.cfg, k) ? ` for ${esc(kindName(g.cfg, ownerOf(g.cfg, k)))}` : ""}</button>` : ""}</div>`).join("")}</div></div></div>
      <details class="vcode" id="ruleCode" ${S.ruleCode ? "open" : ""}><summary>See this ${fn && !isEv(fnOf(g.cfg, k)) ? "function" : "event"} in Unreal and Unity</summary><div id="ruleRows"></div></details>`;
    $$(".crumb [data-go]").forEach(b => b.onclick = () => { const to = b.dataset.go; if (to in FOLDERS) { folder = to; drawTabs(); $(`[data-fo="${to}"]`).focus({preventScroll:true}); } else { openTab(to); focusTab(); } });
    if (fn) bindFunc(g, k); if ($("#palFn")) $("#palFn").onclick = () => newFunc(ownerOf(g.cfg, k));
    $("#ruleCode").ontoggle = e => { if (!e.target.isConnected) return; S.ruleCode = e.target.open; save(); drawCode(); };
    if ($("#palVar")) $("#palVar").onclick = () => showVar();
    $("#undo").insertAdjacentHTML('afterend', '<button class="btn" id="redo">Redo</button><button class="btn" id="actions">Quick add</button><button class="btn" id="findGraph">Find in graph</button>');
    layOut(); bindBoard(); bindCanvas(k); bindGraphActions(groups); bindStudio(k);
    $("#addBtn").onclick = () => { palOpen = !palOpen; $("#pal").hidden = !palOpen; $("#addBtn").setAttribute("aria-expanded", palOpen); seeCat(); };
    const seeCat = () => { const row = $(".pcat"), b = $("[aria-pressed=true]", row); if (b) row.scrollLeft += b.getBoundingClientRect().left - row.getBoundingClientRect().left - 8; };
    seeCat();
    /* A search looks in every folder. With nothing typed, one folder is open. */
    const showCat = q => { let n = 0; $$("[data-pg]").forEach(d => { const own = +d.dataset.pg === catAt; let any = false; $$("[data-add]", d).forEach(b => { b.hidden = q ? !b.textContent.toLowerCase().includes(q) : "x" in b.dataset && !all; if (!b.hidden) { any = true; n++; } }); d.hidden = q ? !any : !own; }); $$("[data-pc]").forEach(b => b.setAttribute("aria-pressed", !q && +b.dataset.pc === catAt)); $("#palNone").hidden = !q || n > 0; $(".plist").scrollTop = 0; seeCat(); };
    let catAt = openAt; $("#palFind").oninput = e => showCat(e.target.value.trim().toLowerCase());
    $$("[data-pc]").forEach(b => b.onclick = () => { catAt = +b.dataset.pc; palAt = groups[catAt][0]; $("#palFind").value = ""; showCat(""); });
    const seeAll = (v, then) => { S.allBlocks = v; save(); renderRule(); const f = $(then); if (f) f.focus({preventScroll:true}); };
    if ($("#palMore")) $("#palMore").onclick = () => seeAll(!all, "#palMore");
    $$("[data-pm]").forEach(b => b.onclick = () => seeAll(true, "[data-pg]:not([hidden]) [data-x]"));
    $("#palFind").onkeydown = e => { const b = e.key === "Enter" && e.target.value.trim() && $("[data-pg]:not([hidden]) [data-add]:not([hidden])"); if (b) { e.preventDefault(); b.click(); } };
    $("#tidy").onclick = () => { tidy(); moved(); views[k] = null; renderRule(); $("#tidy").focus(); };
    $("#fullBtn").onclick = () => setFull(!full);
    $("#fullPlay").onclick = () => startGame();
    $("#clearRule").onclick = () => { g.rules[k] = blankRule(); D = g.rules[k]; edited(); renderRule(); };
    $$("[data-add]").forEach(b => { b.onclick = () => { if (!justDragged) addBlock(b.dataset.add); }; dragOut(b, b.dataset.add); });
    $$("[data-del]").forEach(b => b.onclick = () => { const id = b.dataset.del; D.nodes = D.nodes.filter(n => n.id !== id); D.wires = D.wires.filter(w => !w.split(">").some(r => r.startsWith(id + "."))); Object.keys(D.ops).filter(k => k.split(/[#$]/)[0] === id).forEach(k => delete D.ops[k]); picked = null; edited(); renderRule(); $("#addBtn").focus(); });
  }
  const restore = (from, to) => {
    if (!from.length) return;
    stopGame(); to.push(snap);
    const [cfg, rules] = JSON.parse(from.pop()); Object.assign(g, {cfg, rules}); snap = JSON.stringify([cfg, rules]); gameErr = null; picked = null; save(); $("#gTitle").textContent = cfg.title; world = freshWorld(cfg); renderRule(); drawGame(); ($("#undo").disabled ? $("#redo") || $("#undo") : $("#undo")).focus(); };
  $("#undo").onclick = () => restore(undo, redoStack);
  if ($("#redo")) $("#redo").onclick = () => restore(redoStack, undo);
  refresh();
}

/* ---------- My Game: making variables, in Settings ---------- */
const VAR_IDEAS = [["Lives","int",3],["Has key","bool",false],["Boost","float",0.5],["Boss name","string","Grub"],["State","enum",STATES],["Last enemy","ref",null],["Bag","list",["Torch","Map"]]];
const usesOf = (g, id) => ruleKeys(g.cfg).filter(k => g.rules[k].nodes.some(n => n.b && n.b.split(":")[1] === id));
/* The list of names behind an Enum, and who keeps the value. */
const namesHtml = v => `<div class="vnames" role="group" aria-label="Names on the list of ${esc(v.name)}"><span class="note">Names on the list</span>${v.names.map((n, i) => `<span class="vname"><input class="txt" type="text" maxlength="16" data-nn="${v.id} ${n.id}" aria-label="Name ${i + 1}" value="${esc(n.name)}"><button data-nx="${v.id} ${n.id}" aria-label="Take ${esc(n.name)} off the list" title="Take it off the list" ${v.names.length < 3 ? "disabled" : ""}>\u00d7</button></span>`).join("")}${v.names.length < MAX_NAMES ? `<button class="btn" data-na="${v.id}">Add a name</button>` : `<span class="note">${MAX_NAMES} is the limit.</span>`}
      <label class="vkeep"><span class="note">Who keeps it</span><select class="txt" data-ve="${v.id}"><option value="">The whole game shares one</option><option value="1" ${v.each ? "selected" : ""}>Each actor has its own</option></select></label></div>`;
function varsHtml(g) {
  const vs = g.cfg.vars, start = v => v.type === "ref" ? '<span class="note">Empty until an event sets it</span>' : v.type === "refs" ? '<span class="note">Empty until an event adds to it</span>'
    : isList(v.type) ? `<input class="txt" type="text" maxlength="200" data-vs="${v.id}" aria-label="Starting items of ${esc(v.name)}, with commas between them" placeholder="${v.type === "ints" ? "1, 2, 3" : "Torch, Map"}" value="${esc(v.start.join(", "))}">`
    : v.type === "enum" ? `<select class="txt" data-vs="${v.id}" aria-label="Starting value of ${esc(v.name)}">${v.names.map(n => `<option value="${n.id}" ${v.start === n.id ? "selected" : ""}>${esc(n.name)}</option>`).join("")}</select>`
    : v.type === "bool" ? `<select class="txt" data-vs="${v.id}" aria-label="Starting value of ${esc(v.name)}">${["true","false"].map(b => `<option ${String(v.start) === b ? "selected" : ""}>${b}</option>`).join("")}</select>`
    : v.type === "string" ? `<input class="txt" type="text" maxlength="40" data-vs="${v.id}" aria-label="Starting value of ${esc(v.name)}" value="${esc(v.start)}">`
    : `<input class="txt" type="number" min="-1000" max="1000" step="${v.type === "float" ? .1 : 1}" data-vs="${v.id}" aria-label="Starting value of ${esc(v.name)}" value="${v.start}">`;
  return `<section class="myvars" aria-labelledby="varH"><h2 id="varH">Your variables</h2><p class="note">Add anything your game needs to remember. Each variable gets its own nodes, and you can use them in every event.</p><p class="varmsg" id="varMsg" role="status"></p>
    ${vs.length ? `<div class="vrow vhead" aria-hidden="true"><span></span><span>Name</span><span>Type</span><span>Starting value</span><span>On screen</span><span></span></div>` : ""}
    ${vs.map(v => { const u = usesOf(g, v.id); return `<div class="vrow t-${v.type}" role="group" aria-label="${esc(v.name)}">${`<button class="tq" data-vh="${v.type}" title="What is ${anType(v.type)}?" aria-label="What is ${anType(v.type)}?">${glyph(v.type)}</button>`}
      <input class="txt" type="text" maxlength="20" data-vn="${v.id}" aria-label="Variable name" value="${esc(v.name)}">
      <select class="txt" data-vt="${v.id}" aria-label="Type of ${esc(v.name)}">${Object.keys(VAR_TYPES).map(t => `<option value="${t}" ${v.type === t ? "selected" : ""}>${TYPES[t].name}</option>`).join("")}</select>
      <span class="vstart">${start(v)}</span><label class="vshow"><input type="checkbox" data-vo="${v.id}" ${v.show ? "checked" : ""} aria-label="Show ${esc(v.name)} on screen"><span>On screen</span></label>
      <button class="btn" data-vd="${v.id}" aria-label="Delete ${esc(v.name)}">Delete</button>
      ${v.type === "enum" ? namesHtml(v) : ""}<p class="note vuse">${TYPES[v.type].name}: ${TYPES[v.type].is}. ${u.length ? "Used in: " + u.map(k => `<button class="link" data-vr="${k}">${esc(ruleName(g.cfg, k))}</button>`).join(" ") : "Not used in an event yet."}</p></div>`; }).join("")}
    <div class="bar"><button class="btn main" id="varAdd" ${vs.length >= MAX_VARS ? "disabled" : ""}>Add a variable</button>${vs.length >= MAX_VARS ? `<span class="note">${MAX_VARS} is the limit.</span>` : `<span class="note">or try</span>${VAR_IDEAS.map(([n, t], i) => vs.some(v => v.name.toLowerCase() === n.toLowerCase()) ? "" : `<button class="btn idea t-${t}" data-vi="${i}">${glyph(t)}${n}</button>`).join("")}`}</div>
    ${vs.length ? `<details class="vcode" ${S.varCode ? "open" : ""}><summary>See these variables in Unity and Unreal</summary><div class="pair head"><div>Unreal Engine 5 variables</div><div>Unity C#</div></div><div class="pair"><div class="bp">${vs.map(v => `<div class="t-${v.type}">${glyph(v.type)}<span style="color:var(--ink)">${esc(ueLine(v, refKind(g, v.id), g.cfg))}</span></div>`).join("")}</div><pre><code>${vs.map(v => esc(csLine(v, refKind(g, v.id), g.cfg))).join("\n")}</code></pre></div></details>` : ""}${Object.keys(g.saved || {}).length ? `<div class="bar"><span class="note">Kept by Save Game to Slot: ${esc(Object.entries(g.saved).map(([k, v]) => `${k} is ${show(v)}`).join(", "))}.</span><button class="btn" id="savedClear">Forget them</button></div>` : ""}</section>`;
}
function bindVars(g) {
  if ($("#savedClear")) $("#savedClear").onclick = () => { g.saved = {}; save(); renderRule(); $("#varAdd").focus(); };
  const vs = g.cfg.vars, get = id => vs.find(v => v.id === id);
  const done = (focus, title, text) => { edited(); world = freshWorld(g.cfg); renderRule(); drawGame(); const f = focus && $(focus); if (f) f.focus({preventScroll:true}); if (title) $("#varMsg").innerHTML = `<b>${esc(title)}</b> ${esc(text)}`; };
  const add = (name, type, start, show) => {
    const v = tidyVar({id:"v" + g.next++, name:varName(vs, name), type, start, show:show !== false, ...(type === "enum" ? {names:namesFrom(start)} : {})}); vs.push(v);
    done(`[data-vn="${v.id}"]`, `${v.name} is ready.`, `It is ${anType(v.type)}.${type === "enum" ? " Change the names on its list to anything you like." : ""} Open any event and select Add a node. Its nodes are at the top.`); $(`[data-vn="${v.id}"]`).select();
  };
  $("#varAdd").onclick = () => add("My variable", "int", 0);
  $$("[data-vi]").forEach(b => b.onclick = () => add(...VAR_IDEAS[b.dataset.vi]));
  $$("[data-vh]").forEach(b => b.onclick = () => openGuide(b.dataset.vh));
  $$("[data-vr]").forEach(b => b.onclick = () => { openTab(b.dataset.vr); focusTab(); });
  $$("[data-vn]").forEach(i => i.onchange = () => { const v = get(i.dataset.vn), old = v.name; v.name = varName(vs, i.value, v); if (v.name === old) { i.value = old; return; } done(null, `${old} is now called ${v.name}.`, usesOf(g, v.id).length ? "Its nodes changed their names too, in every event." : ""); });
  $$("[data-vo]").forEach(i => i.onchange = () => { get(i.dataset.vo).show = i.checked; done(`[data-vo="${i.dataset.vo}"]`); });
  $$("[data-vs]").forEach(i => i.onchange = () => { const v = get(i.dataset.vs); v.start = v.type === "bool" ? i.value === "true" : v.type === "string" || v.type === "enum" ? i.value : isList(v.type) ? convert(i.value, v.type) : convert(i.value === "" ? v.start : +i.value, v.type); done(`[data-vs="${v.id}"]`); });
  $$("[data-vt]").forEach(i => i.onchange = () => {
    const v = get(i.dataset.vt), was = startOf(v), old = v.type; v.type = i.value; v.start = was; if (v.type === "enum") v.names = namesFrom(STATES); tidyVar(v);
    if (v.type === "enum") Object.values(g.rules).forEach(r => r.nodes.filter(n => n.b === "set:" + v.id).forEach(n => { r.ops[n.id] = v.names[0].id; }));
    /* Change blocks only make sense for numbers, and Add to only for lists. Other wires stay, so learners can find and fix a type that no longer fits. */
    let cut = 0; Object.values(g.rules).forEach(r => r.nodes.filter(n => n.b && n.b.split(":")[1] === v.id && VAR_KINDS.includes(n.b.split(":")[0]) && !defOf(n.b, g.cfg)).forEach(n => { cut++; r.nodes = r.nodes.filter(x => x !== n); r.wires = r.wires.filter(w => !w.split(">").some(q => q.startsWith(n.id + "."))); }));
    const bad = misfits(g, v.id), told = v.type === "enum" ? "Write your own names on its list. It has a Switch node with one route for each name." : v.type === "ref" ? "It starts empty, and an event can put an actor in it." : isList(v.type) ? `It starts with ${v.start.length ? spell(v.start) : "nothing in it"}. Its new nodes can add items and take them out.` : old === "ref" ? `It starts at ${show(v.start)}.` : show(was) === show(v.start) ? `The starting value is still ${show(was)}.` : `The starting value ${show(was)} became ${show(v.start)}.`;
    done(`[data-vt="${v.id}"]`, `${v.name} is now ${anType(v.type)}.`, told + (cut ? ` ${cut === 1 ? "One node was" : cut + " nodes were"} removed, because ${cut === 1 ? "it does" : "they do"} not work on ${anType(v.type)}.` : "") + (bad.length ? ` Check your wires in: ${bad.map(k => ruleName(g.cfg, k)).join(", ")}. The new type does not fit there.` : ""));
  });
  const parts = at => { const [a, b] = at.split(" "); return [get(a), b]; };
  $$("[data-nn]").forEach(i => i.onchange = () => {
    const [v, k] = parts(i.dataset.nn), n = v.names.find(x => x.id === k), old = n.name, want = plainText(i.value, 16).replace(/\s+/g, " "); if (!want || want === old) { i.value = old; return; }
    v.names = cleanNames(v.names.filter(x => x !== n).concat({id:k, name:want})).sort((a, b) => v.names.findIndex(x => x.id === a.id) - v.names.findIndex(x => x.id === b.id));
    done(null, `${old} is now called ${nameOf(v, k)}.`, usesOf(g, v.id).length ? "The nodes that use it changed too." : "");
  });
  $$("[data-na]").forEach(b => b.onclick = () => { const v = get(b.dataset.na), k = "e" + Array.from({length:99}, (_, i) => i + 1).find(i => !v.names.some(n => n.id === "e" + i)); v.names = cleanNames(v.names.concat({id:k, name:STATES.concat("Search", "Flee", "Stunned").find(s => !v.names.some(n => n.name.toLowerCase() === s.toLowerCase())) || "Name"})); done(`[data-nn="${v.id} ${k}"]`, `${nameOf(v, k)} is on the list.`, `Switch on ${v.name} has a route for it.`); $(`[data-nn="${v.id} ${k}"]`).select(); });
  $$("[data-nx]").forEach(b => b.onclick = () => {
    const [v, k] = parts(b.dataset.nx), name = nameOf(v, k), by = [];
    ruleKeys(g.cfg).forEach(rk => { const r = g.rules[rk]; let hit = false; r.nodes.forEach(n => { if ((n.b === "set:" + v.id || n.b === "is:" + v.id) && r.ops[n.id] === k) { delete r.ops[n.id]; hit = true; } if (n.b === "switch:" + v.id) { const l = r.wires.length; r.wires = r.wires.filter(w => !w.startsWith(`${n.id}.${k}>`)); hit = hit || l !== r.wires.length; } }); if (hit) by.push(ruleName(g.cfg, rk)); });
    v.names = v.names.filter(n => n.id !== k); tidyVar(v); done(`[data-na="${v.id}"]`, `${name} is off the list.`, by.length ? `Check these, because they used it: ${by.join(", ")}. Select Undo to bring it back.` : "");
  });
  $$("[data-ve]").forEach(i => i.onchange = () => {
    const v = get(i.dataset.ve), used = usesOf(g, v.id); if (i.value) v.each = true; else delete v.each;
    if (!v.each) Object.values(g.rules).forEach(r => { const mine = r.nodes.filter(n => n.b && n.b.split(":")[1] === v.id).map(n => n.id + ".t"); r.wires = r.wires.filter(w => !mine.includes(w.split(">")[1])); });
    done(`[data-ve="${v.id}"]`, v.each ? `Each actor has its own ${v.name} now.` : `The whole game shares one ${v.name} now.`, v.each ? `Its nodes have a pin called Which actor. In an actor's own events you can leave it empty.${used.length ? ` Check: ${used.map(k => ruleName(g.cfg, k)).join(", ")}.` : ""}` : "");
  });
  $$("[data-vd]").forEach(b => b.onclick = () => {
    const v = get(b.dataset.vd), u = usesOf(g, v.id); g.cfg.vars = vs.filter(x => x !== v);
    Object.values(g.rules).forEach(r => { const gone = r.nodes.filter(n => n.b && n.b.split(":")[1] === v.id).map(n => n.id); r.nodes = r.nodes.filter(n => !gone.includes(n.id)); r.wires = r.wires.filter(w => !w.split(">").some(q => gone.includes(q.split(".")[0]))); });
    done("#varAdd", `${v.name} is deleted.`, u.length ? `Its nodes were removed from: ${u.map(k => ruleName(g.cfg, k)).join(", ")}. Select Undo to bring everything back.` : "Select Undo to bring it back.");
  });
  const c = $(".myvars .vcode"); if (c) c.ontoggle = () => { S.varCode = c.open; save(); };
}
/* ---------- My Game: the Sounds page ----------
   Learners make their own sounds and a tune here. Both are kept in the game's cfg, so they travel with it when it is shared. */
const SOUND_IDEAS = [["Zap","sawtooth",1800,300,.15,1],["Boing","sine",200,900,.25,1],["Drip","sine",1600,700,.1,2],["Rumble","n",300,60,.8,1],["Phone","square",900,900,.1,4]];
const TUNE_IDEA = {bpm:110, wave:"triangle", notes:[0,null,2,null,4,null,2,null,3,null,5,4,null,2,0,null], bass:true, beat:true};
const usesSound = (g, id) => ruleKeys(g.cfg).filter(k => g.rules[k].nodes.some(n => g.rules[k].ops[n.id] === id && (id === "mine" ? n.b === "music" : SOUND_MENUS.includes(n.b))));
const fromHz = hz => Math.round(Math.log(hz / 40) / Math.log(100) * 100), toHz = v => Math.round(4 * 100 ** (v / 100)) * 10;   // the pitch sliders move in equal musical steps
let editTuneKey = "mine";
let tuneCell = [0, 0], listening = false;   // tuneCell: the square of the grid that the arrow keys are on
const usedIn = (g, id, none) => { const u = usesSound(g, id); return `<p class="note vuse">${u.length ? "Used in: " + u.map(k => `<button class="link" data-vr="${k}">${esc(ruleName(g.cfg, k))}</button>`).join(" ") : none}</p>`; };
function soundsHtml(g) {
  const l = soundsOf(g.cfg), t = slotTune(g.cfg,editTuneKey), opt = (list, v) => Object.entries(list).map(([k, n]) => `<option value="${k}" ${k === v ? "selected" : ""}>${n}</option>`).join("");
  const slide = (o, k, label, lo, hi, step, v, say) => `<label>${label}<output>${say}</output><input type="range" data-sk="${k}" data-si="${o.id}" min="${lo}" max="${hi}" step="${step}" value="${v}"></label>`;
  return `<section class="snds" aria-labelledby="sndH"><h2 id="sndH">Your sounds</h2><p class="note">Make up to ${MAX_SOUNDS} sounds. Each one joins the menu on the Play Sound 2D nodes, in every event.</p><p class="varmsg" id="varMsg" role="status"></p>
    ${l.map(o => o.wave === "file" ? fileRow(g, o) : `<div class="srow" role="group" aria-label="${esc(o.name)}"><label>Name<input class="txt" type="text" maxlength="20" data-sk="name" data-si="${o.id}" value="${esc(o.name)}"></label>
      <label>Kind of sound<select class="txt" data-sk="wave" data-si="${o.id}">${opt(WAVES, o.wave)}</select></label>
      ${slide(o, "from", "Starts at", 0, 100, 1, fromHz(o.from), o.from + " Hz")}${slide(o, "to", "Ends at", 0, 100, 1, fromHz(o.to), o.to + " Hz")}${slide(o, "len", "Length", .05, 1, .05, o.len, o.len + " s")}${slide(o, "times", "Repeats", 1, 8, 1, o.times, String(o.times))}
      <div class="bar"><button class="btn main" data-sp="${o.id}" aria-label="Play ${esc(o.name)}">Play</button><button class="btn" data-sw="${o.id}" aria-label="Save ${esc(o.name)} as a WAV file">Save as WAV</button><button class="btn" data-sd="${o.id}" aria-label="Delete ${esc(o.name)}">Delete</button></div>${usedIn(g, o.id, "Not used yet. Add a Play Sound 2D node to an event, and choose it there.")}</div>`).join("")}
    <div class="bar"><button class="btn ${l.length ? "" : "main"}" id="sndAdd" ${l.length >= MAX_SOUNDS ? "disabled" : ""}>Add a sound</button>${l.length >= MAX_SOUNDS ? `<span class="note">${MAX_SOUNDS} is the limit.</span>` : `<span class="note">or try</span>${SOUND_IDEAS.map(([n], i) => l.some(o => o.name === n) ? "" : `<button class="btn idea" data-sn="${i}">${n}</button>`).join("")}`}</div>
    <div class="bar"><button class="btn" id="sndRec" ${l.length >= MAX_SOUNDS ? "disabled" : ""}>Record a sound</button><button class="btn" id="sndFile" ${l.length >= MAX_SOUNDS ? "disabled" : ""}>Use a sound file</button><input type="file" id="sndPick" accept="audio/*" hidden><span class="note" id="sndRoom">Up to ${FILE_MOST} seconds each. ${roomNote(g)}</span></div><p class="note">A recording stays in this browser. It only leaves if you share your game. Ask before you record somebody else, and only use sounds that you are allowed to use.</p>
    <h2 id="tuneH">Your tune</h2><p class="note">Choose a slot. Play Music switches tunes during play. Adjust Music → Speed changes playback from 0.5× to 2×.</p><p class="varmsg" id="tuneMsg" role="status"></p>
    <label>Tune slot <select class="txt" id="tuneSlot">${tuneKeys.map(k=>`<option value="${k}" ${k===editTuneKey?'selected':''}>${esc(tuneLabel(g.cfg,k))}${slotTune(g.cfg,k)?'':' (empty)'}</option>`).join('')}</select></label>
    ${!t ? '<div class="bar"><button class="btn" id="tuneAdd">Create tune</button></div>' : `<div class="bar"><label>Name <input id="tuneName" class="txt" maxlength="32" value="${esc(t.name || '')}"></label><label>Loop length <select id="tuneLength" class="txt">${Array.from({length:8},(_,i)=>(i+1)*16).map(n=>`<option ${n===t.notes.length?'selected':''} value="${n}">${n} steps</option>`).join('')}</select></label></div><div style="overflow-x:auto"><div class="tgrid" style="grid-template-columns: auto repeat(${t.notes.length},minmax(24px,1fr))" id="tgrid" role="group" aria-labelledby="tuneH"><span class="tl">Index</span>${t.notes.map((_, i) => `<span class="ti" data-tc="${i}">${i}</span>`).join("")}
      ${NOTES.map((_, k) => 7 - k).map(r => `<span class="tl">${NOTES[r]}</span>${t.notes.map((n, i) => `<button data-tn="${r},${i}" data-tc="${i}" class="${i % 4 ? "" : "b"}" aria-pressed="${n === r}" aria-label="Index ${i}, ${NOTES[r]}" tabindex="${tuneCell[0] === r && tuneCell[1] === i ? 0 : -1}"></button>`).join("")}`).join("")}
      <span class="tl">Value</span>${t.notes.map((n, i) => `<b class="tv" data-tc="${i}" data-tv="${i}">${n == null ? "\u2013" : n}</b>`).join("")}</div></div>
      <p class="note" id="tuneNow">Select a square to put a note there. Arrow keys move around the grid. A dash is a rest.</p>
      <div class="srow"><label class="two2">Speed<output>${t.bpm} beats a minute</output><input type="range" id="tuneBpm" min="60" max="200" step="5" value="${t.bpm}"></label><label>Kind of sound<select class="txt" id="tuneWave">${opt(Object.fromEntries(Object.entries(WAVES).filter(([k]) => k !== "n")), t.wave)}</select></label>
      <label class="ck"><input type="checkbox" id="tuneBass" ${t.bass ? "checked" : ""}>Bass</label><label class="ck"><input type="checkbox" id="tuneBeat" ${t.beat ? "checked" : ""}>Drums</label>
      <div class="bar"><button class="btn main" id="tunePlay">Play</button><button class="btn" id="tuneClear">Clear the notes</button><button class="btn" id="tuneWav">Save as WAV</button><button class="btn" id="tuneDel">Delete the tune</button></div>${usedIn(g, editTuneKey, "Not used yet. Add a Play Music node to Event BeginPlay, and choose this slot.")}</div>
      <details class="vcode" ${S.tuneCode ? "open" : ""}><summary>See this tune in Unity and Unreal</summary><div class="pair head"><div>Unreal Engine 5</div><div>Unity C#</div></div><div class="pair"><div class="bp"><b>Set Timer by Event</b><div class="t-float">${glyph("float")}<span style="color:var(--ink)">Time: <span id="tuneSec"></span></span></div><b>Get (a copy), from Notes</b><div class="t-int">${glyph("int")}<span style="color:var(--ink)">Index: Step % ${t.notes.length}</span></div><b>Branch: is Note at least 0?</b><div>True: Play Sound 2D, with the sound for that note</div><b>Set Step</b><div class="t-int">${glyph("int")}<span style="color:var(--ink)">Step + 1</span></div></div><pre><code id="tuneCs"></code></pre></div></details>`}
    <p class="note">A WAV file works in both engines. In Unreal, drag it into the Content Browser. In Unity, drag it into the Assets folder.</p></section><div class="bar"><button class="btn" id="undo">Undo</button></div>`;
}
const tuneSecs = t => Math.round(t.notes.length * 60 / t.bpm * 1000) / 1000;
const tuneCs = t => `public AudioClip[] sounds;   // one for each note\npublic AudioSource speaker;\n// \u22121 is a rest\nint[] notes = { ${t.notes.map(n => n == null ? -1 : n).join(", ")} };\nint step = 0;\nvoid Start()\n{\n    InvokeRepeating("PlayStep", 0f, ${tuneSecs(t)}f);\n}\nvoid PlayStep()\n{\n    int note = notes[step % notes.Length];\n    if (note >= 0)\n        speaker.PlayOneShot(sounds[note]);\n    step++;\n}`;
function bindSounds(g) {
  const get = id => soundsOf(g.cfg).find(o => o.id === id), tell = (a, b, at) => $(at || "#varMsg").innerHTML = `<b>${esc(a)}</b> ${esc(b || "")}`, silent = at => S.mute && (tell("Sound is switched off.", "Select Sound at the top of the page to hear it.", at), true), T_MSG = "#tuneMsg";
  const done = (focus, a, b, at) => { edited(); renderRule(); const f = focus && $(focus); if (f) f.focus({preventScroll:true}); if (a) tell(a, b, at); };
  const add = (name, wave, from, to, len, times) => {
    const l = g.cfg.sounds = g.cfg.sounds || [], id = Array.from({length:MAX_SOUNDS}, (_, i) => "sn" + (i + 1)).find(k => !get(k)); if (!id) return; const o = {id, name:soundTitle(l, name), wave, from, to, len, times}; l.push(o); l.sort((a, b) => a.id < b.id ? -1 : 1);
    done(`[data-sk="name"][data-si="${id}"]`, `${o.name} is ready.`, "Move the sliders to change it. It is now in the menu on Play Sound 2D."); sfx(id, {cfg:g.cfg});
  };
  listening = false; if (tuneOn) quietAll(); bindFiles(g, done, tell);
  $("#sndAdd").onclick = () => add("My sound", "triangle", 600, 900, .2, 1); $$("[data-sn]").forEach(b => b.onclick = () => add(...SOUND_IDEAS[b.dataset.sn]));
  $$("[data-vr]").forEach(b => b.onclick = () => { openTab(b.dataset.vr); focusTab(); });
  $$("[data-sp]").forEach(b => b.onclick = () => silent() || sfx(b.dataset.sp, {cfg:g.cfg}));
  $$("[data-sk]").forEach(i => {
    const k = i.dataset.sk, o = get(i.dataset.si), read = () => k === "from" || k === "to" ? toHz(+i.value) : +i.value;
    if (i.type === "range") i.oninput = () => $("output", i.parentNode).textContent = read() + {from:" Hz", to:" Hz", len:" s"}[k] || read();
    i.onchange = () => {
      if (k === "name") { const was = o.name; o.name = soundTitle(g.cfg.sounds, i.value, o); return done(`[data-sk="name"][data-si="${o.id}"]`, o.name === was ? "" : `${was} is now called ${o.name}.`, "The menus on your nodes changed too."); }
      o[k] = i.type === "range" ? read() : i.value; edited(); sfx(o.id, {cfg:g.cfg});
    };
    if (i.type === "range" && k === "times") i.oninput = () => $("output", i.parentNode).textContent = i.value;
  });
  $$("[data-sd]").forEach(b => b.onclick = () => {
    const o = get(b.dataset.sd), u = usesSound(g, o.id); g.cfg.sounds = g.cfg.sounds.filter(x => x !== o); if (!g.cfg.sounds.length) delete g.cfg.sounds; Object.values(g.rules).forEach(r => r.nodes.forEach(n => { if (SOUND_MENUS.includes(n.b) && r.ops[n.id] === o.id) delete r.ops[n.id]; }));
    done("#sndAdd", `${o.name} is deleted.`, u.length ? `Choose another sound in: ${u.map(k => ruleName(g.cfg, k)).join(", ")}. Or select Undo to bring it back.` : "Select Undo to bring it back.");
  });
  $$("[data-sw]").forEach(b => b.onclick = () => { const o = get(b.dataset.sw); saveWav(o.name, (o.wave === "file" ? fileSecs(o) : (o.len + .04) * o.times) + .15, ctx => ring(ctx, ctx.destination, ownLayers(o), .01, 1, 1)).then(ok => tell(ok ? `${o.name}.wav is saved.` : "The file could not be made.", ok ? "Look in your Downloads folder." : "This browser does not allow it.")); });
  const prop=tuneProp(editTuneKey);
  $('#tuneSlot').onchange=e=>{listening=false;if(tuneOn)quietAll(); editTuneKey=e.target.value;tuneCell=[0,0];renderRule();$('#tuneSlot').focus();};
  if ($("#tuneAdd")) $("#tuneAdd").onclick = () => { g.cfg[prop] = cleanTune({notes:Array(16).fill(null)}); done("#tunePlay", "Your slot is ready.", "Select squares to add notes.", T_MSG); };
  if (!g.cfg[prop]) return;
  const t = g.cfg[prop], grid = $("#tgrid"), code = () => { $("#tuneSec").textContent = tuneSecs(t); $("#tuneCs").textContent = tuneCs(t); }; code();
  $('#tuneName').onchange=e=>{t.name=e.target.value.trim().slice(0,32); done('#tuneName');};
  $('#tuneLength').onchange=e=>{const n=+e.target.value;if(n<t.notes.length && t.notes.slice(n).some(v=>v!=null) && !confirm('Remove notes beyond step '+n+'? Undo can restore them.')){e.target.value=t.notes.length;return;}stop();t.notes=Array.from({length:n},(_,i)=>t.notes[i]??null);tuneCell[1]=Math.min(n-1,tuneCell[1]);done('#tuneLength');};
  const drawNotes = i => { $$(`button[data-tc="${i}"]`, grid).forEach(b => b.setAttribute("aria-pressed", t.notes[i] === +b.dataset.tn.split(",")[0])); $(`[data-tv="${i}"]`, grid).textContent = t.notes[i] == null ? "\u2013" : t.notes[i]; };
  const stop = () => { listening = false; if (tuneOn) quietAll(); if ($("#tunePlay")) $("#tunePlay").textContent = "Play"; $$(".now", grid).forEach(x => x.classList.remove("now")); };
  $$("[data-tn]", grid).forEach(b => {
    const [r, i] = b.dataset.tn.split(",").map(Number);
    b.onclick = () => { t.notes[i] = t.notes[i] === r ? null : r; edited(); drawNotes(i); code(); move(r, i); if (!listening && t.notes[i] != null) { const f = 110 * 2 ** ((SCALE[r] + 15) / 12), ctx = speakers(); if (ctx) ring(ctx, desk, [[t.wave, f, f, 0, .25, .2]], ctx.currentTime + .004, 1, 1); } };
    b.onkeydown = e => { const d = {ArrowUp:[1, 0], ArrowDown:[-1, 0], ArrowLeft:[0, -1], ArrowRight:[0, 1], Home:[0, -t.notes.length], End:[0, t.notes.length]}[e.key]; if (!d) return; e.preventDefault(); move(Math.max(0, Math.min(7, r + d[0])), Math.max(0, Math.min(t.notes.length-1, i + d[1])), true); };
  });
  const move = (r, i, focus) => { const a = $('[data-tn][tabindex="0"]', grid), b = $(`[data-tn="${r},${i}"]`, grid); if (a) a.tabIndex = -1; b.tabIndex = 0; tuneCell = [r, i]; if (focus) b.focus(); };
  $("#tunePlay").onclick = () => {
    if (listening) { stop(); $("#tuneNow").textContent = "Stopped."; return; } if (silent(T_MSG)) return; $(T_MSG).textContent = ""; listening = true; $("#tunePlay").textContent = "Stop"; let at = -1;
    const go = () => {
      if (!listening) return; if (!grid.isConnected || S.mute || playing) return stop(); playTune("mine", 1, .9, t); const now = audio ? tuneStep - Math.ceil((tuneAt - audio.currentTime) / (15 / t.bpm)) : 0;
      if (now >= 0 && now !== at) { at = now; const i = at % t.notes.length, n = t.notes[i]; $$(".now", grid).forEach(x => x.classList.remove("now")); $$(`[data-tc="${i}"]`, grid).forEach(x => x.classList.add("now")); $("#tuneNow").textContent = `Step ${at}. ${at} % ${t.notes.length} is ${i}, so it plays index ${i}: ${n == null ? "a rest" : `${n}, which is ${NOTES[n]}`}.`; }
      requestAnimationFrame(go);
    }; tuneOn = null; go();
  };
  $("#tuneBpm").oninput = e => { $("output", e.target.parentNode).textContent = e.target.value + " beats a minute"; }; $("#tuneBpm").onchange = e => { t.bpm = +e.target.value; edited(); code(); };
  $("#tuneWave").onchange = e => { t.wave = e.target.value; edited(); }; $("#tuneBass").onchange = e => { t.bass = e.target.checked; edited(); }; $("#tuneBeat").onchange = e => { t.beat = e.target.checked; edited(); };
  $("#tuneClear").onclick = () => { t.notes.fill(null); edited(); t.notes.forEach((_, i) => drawNotes(i)); code(); tell("The notes are cleared.", "Select Undo to bring them back.", T_MSG); };
  $("#tuneDel").onclick = () => { const u = usesSound(g, editTuneKey); stop(); delete g.cfg[prop]; Object.values(g.rules).forEach(r => r.nodes.forEach(n => { if (n.b === "music" && r.ops[n.id] === editTuneKey) delete r.ops[n.id]; })); done("#tuneAdd", "The tune is deleted.", u.length ? `Choose other music in: ${u.map(k => ruleName(g.cfg, k)).join(", ")}. Or select Undo to bring it back.` : "Select Undo to bring it back.", T_MSG); };
  $("#tuneWav").onclick = () => { const len = t.notes.length * 60 / t.bpm; saveWav(g.cfg.title + " tune", len * t.notes.length * 2, ctx => { for (let i = 0; i < t.notes.length * 2; i++) tuneNotes(ctx, ctx.destination, ownTune(t), i, .002 + i * len, len, 1); }).then(ok => tell(ok ? "The tune is saved as a WAV file." : "The file could not be made.", ok ? "It is in your Downloads folder, and it loops." : "This browser does not allow it.", T_MSG)); };
  const c = $(".snds .vcode"); if (c) c.ontoggle = () => { S.tuneCode = c.open; save(); };
}
/* Works a sound out without playing it, and saves it as a 16-bit WAV file. write(ctx) puts the sound in. */
async function saveWav(name, secs, write) {
  try {
    const rate = 44100, ctx = new OfflineAudioContext(1, Math.ceil(secs * rate), rate); write(ctx); const d = (await ctx.startRendering()).getChannelData(0), v = new DataView(new ArrayBuffer(44 + d.length * 2)); let top = 0; d.forEach(x => top = Math.max(top, Math.abs(x)));
    const word = (at, s) => [...s].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0))); word(0, "RIFF"); v.setUint32(4, 36 + d.length * 2, true); word(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); word(36, "data"); v.setUint32(40, d.length * 2, true);
    d.forEach((x, i) => v.setInt16(44 + i * 2, Math.round(x / (top || 1) * 29000), true));
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([v], {type:"audio/wav"})); a.download = (name.replace(/[^\w -]/g, "").trim() || "sound") + ".wav"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return true;
  } catch (e) { return false; }
}

/* ---------- My Game: drawing the level ----------
   A room is kept as one letter per square (see MARKS). Painting changes letters, and the small view beside it is built from them. */
let redoStack = [], mapMode = 'Paint', tileCopy = '', tileZoom = 32;
let atRoom = 1, brush = "#", atSquare = 0, stroke = null;
const BRUSH = {"#":["Wall","Blocks the player, enemies and shots"], c:["Coin","Fires On Begin Overlap (Coin)"], e:["Enemy","Has 20 HP and 10 Damage"], m:["Medkit","Fires On Begin Overlap (Medkit)"], k:["Key","Does nothing until an event uses it"], d:["Door","Solid, until an event removes it"], p:["Player start","One for each room"], x:["Exit","One for each room"], ".":["Eraser","Clears a square"]};
const MARK_ART = {
  "#":'<path d="M1 1h22v22H1z" fill="var(--w)"/><path d="M1 8.500h22M1 16h22M8 1v7.500M16 1v7.500M12 8.500V16M6 16v7M18 16v7" stroke="var(--card)" stroke-width="1.500"/>',
  c:'<circle cx="12" cy="12" r="7" fill="var(--gold)" stroke="var(--ink)" stroke-width="2"/>', e:'<path d="M12 2l3 4.500 5-1-1 5L23 12l-4 1.500 1 5-5-1L12 22l-3-4.500-5 1 1-5L1 12l4-1.500-1-5 5 1z" fill="var(--fire)" stroke="var(--ink)" stroke-width="1.500"/>',
  m:'<rect x="3" y="5" width="18" height="14" rx="2" fill="#fff" stroke="#16202e" stroke-width="2"/><path d="M12 8v8M8 12h8" stroke="#0b8a57" stroke-width="3"/>', k:'<circle cx="7.500" cy="12" r="4.500" fill="none" stroke="var(--gold)" stroke-width="3"/><path d="M12 12h10M18 12v4.500M21.500 12v3.500" stroke="var(--gold)" stroke-width="3" fill="none"/>',
  d:'<path d="M1 1h22v22H1z" fill="#8a5a2f"/><path d="M8.500 1v22M15.500 1v22" stroke="#5f3c1d" stroke-width="1.500"/><circle cx="12" cy="12" r="3" fill="#ffc42e"/>', p:'<path d="M6 21V10a6 6 0 0 1 12 0v11z" fill="var(--ref)"/><path d="M10 9h7v4h-7z" fill="var(--card)"/>', x:'<path d="M5 22V3h14v19" fill="var(--card)" stroke="var(--ink)" stroke-width="2.500"/><circle cx="15" cy="13" r="1.800" fill="var(--ink)"/>',
  ".":'<path d="M5 5l14 14M19 5L5 19" stroke="var(--muted)" stroke-width="2.500"/>'
};
const ownMark = c => objOf(G().cfg, obOf(c)), brushOf = c => BRUSH[c] || [(ownMark(c) || {name:"Class"}).name, "A class that you made"];
const markSvg = c => ownMark(c) ? shapeSvg(ownMark(c)) : `<svg viewBox="0 0 24 24" aria-hidden="true">${MARK_ART[c] || ""}</svg>`;
const FIRST_ROOM = "............" + ".c......c..." + "....##......" + "p...#...e..x" + "....#......." + "....##..c..." + ".c.........." + "............";
const roomNow = g => atRoom = Math.max(1, Math.min(atRoom, g.cfg.rooms.length || 1));
const squareName = (i, c, WIDE) => `X ${i % WIDE + .5}, Y ${Math.floor(i / WIDE) + .5}: ${c === "." ? "empty" : MARKS[c] === "player" ? "player start" : MARKS[c] || brushOf(c)[0]}`;
const squareCls = (i, c, WIDE) => ((i % WIDE + Math.floor(i / WIDE)) % 2 ? "o " : "") + (c === "#" ? "w" : ""), EXTRAS = ["coins","enemies","medkits"];
/* Keys and doors are not part of the base game, so their brushes wait behind More until a room has one. */
const rareMark = (g, c) => "kd".includes(c) && !moreMarks && brush !== c && !g.cfg.rooms.some(r => r.includes(c));
function levelHtml(g) {
  const rs = g.cfg.rooms, n = roomNow(g), r = rs[n - 1]; if (!BRUSH[brush] && !ownMark(brush)) brush = "#";
  if (!r) return `<section class="myvars first" aria-labelledby="lvH"><h2 id="lvH">Draw your own level</h2><p class="note">For now, this game is one open room, and everything lands at random. Draw it yourself to choose where the walls, coins, enemies, keys and doors go, and any classes that you made.</p>
    <div class="bar"><button class="btn main" id="mapNew">Draw the level</button></div><p class="note">Coins, Enemies and Medkits in Settings change to 0${objsOf(g.cfg).length ? ", and your own classes stop landing at random" : ""}, so that only what you place appears. Undo brings them back.</p></section>${boxesHtml(g)}<div class="bar"><button class="btn" id="undo">Undo</button></div>`;
  const {cols:WIDE, rows:DEEP, name} = roomInfo(g.cfg, n);
  atSquare = Math.min(atSquare, r.length - 1);
  const extra = EXTRAS.filter(k => g.cfg[k]);
  return `<section class="myvars first" aria-labelledby="lvH"><h2 id="lvH">Room ${n}${name ? ": " + esc(name) : ""} · ${WIDE} × ${DEEP}</h2>
    <div class="bar rooms" role="group" aria-label="Rooms">${rs.map((_, i) => `<button class="btn" data-room="${i + 1}" aria-pressed="${i + 1 === n}">${i + 1}. ${esc(roomInfo(g.cfg, i + 1).name || "Room")}</button>`).join("")}${rs.length < MAX_ROOMS ? '<button class="btn" id="mapAdd">Add a room</button>' : `<span class="note">${MAX_ROOMS} rooms is the limit.</span>`}</div>
    <form class="bar roomForm" id="roomForm">
      <label>Room name<input class="txt" id="roomName" maxlength="32" value="${esc(name)}" placeholder="Room ${n}"></label>
      <label>Width<input class="txt" type="number" id="roomWidth" required min="6" max="${MAX_COLS}" value="${WIDE}"></label>
      <label>Depth<input class="txt" type="number" id="roomDepth" required min="6" max="${MAX_ROWS}" value="${DEEP}"></label>
      <button class="btn main">Apply</button><button type="button" class="btn" id="duplicateRoom" ${rs.length >= MAX_ROOMS ? 'disabled' : ''}>Duplicate layout</button>
    </form>
    <div class="brushes" role="group" aria-label="What to place">${Object.entries(BRUSH).filter(([c]) => !rareMark(g, c)).map(([c, [t, d]]) => `<button data-br="${esc(c)}" aria-pressed="${brush === c}" title="${esc(d)}">${markSvg(c)}<span>${t}</span></button>`).join("")}${objsOf(g.cfg).map(o => { const c = markOf(o.id); return `<button data-br="${c}" aria-pressed="${brush === c}" title="A class that you made">${markSvg(c)}<span>${esc(o.name)}</span></button>`; }).join("")}<button class="add" id="mapOb">New class</button>${["k","d"].some(c => moreMarks || rareMark(g, c)) ? `<button class="add" id="mapMore" aria-expanded="${moreMarks}">${moreMarks ? "Show fewer" : "More"}</button>` : ""}</div>
    <p class="note" id="brushSay">${esc(brushText())}</p>
    <div class="bar mapTools">${['Paint','Inspect','Fill','Rectangle'].map(t => `<button class="btn" data-mode="${t}" aria-pressed="${mapMode === t}">${t}</button>`).join('')}
      <button class="btn" id="undo">Undo</button><button class="btn" id="redo">Redo</button>
      <label>Zoom <input id="tileZoom" type="range" min="24" max="64" step="4" value="${tileZoom}"></label></div>
    <div class="mapScroll"><div class="squares" style="grid-template-columns:repeat(${WIDE},1fr);width:${WIDE * tileZoom + 6}px" id="squares" role="group" aria-label="Room ${n}, ${WIDE} squares wide and ${DEEP} deep. Use the arrow keys to move and Enter to place.">${[...r].map((c, i) => `<button data-sq="${i}" class="${squareCls(i, c, WIDE)}" tabindex="${i === atSquare ? 0 : -1}" aria-label="${squareName(i, c, WIDE)}">${c === "." ? "" : markSvg(c)}</button>`).join("")}</div>
    </div><div class="bar"><output id="tileInfo"></output><button class="btn" id="copyTile">Copy tile</button><button class="btn" id="pasteTile">Paste tile</button><button class="btn" id="playTile">Play from tile</button><button class="btn" id="tileRule">Open rule</button></div>
    <p class="varmsg" id="mapMsg" role="status"></p>
    <div class="bar"><button class="btn main" id="mapPlay">Play from this room</button><button class="btn" id="mapClear">Clear this room</button><button class="btn" id="mapDel">Delete this room</button></div>
    ${extra.length ? `<div class="bar extra"><span class="note">Settings also adds ${extra.map(k => `${g.cfg[k]} ${g.cfg[k] === 1 ? {coins:"coin", enemies:"enemy", medkits:"medkit"}[k] : k}`).join(", ").replace(/, ([^,]*)$/, " and $1")} to every room, at random.</span><button class="btn" id="mapOnly">Only use what I place</button></div>` : ""}</section>${boxesHtml(g)}`;
}
const brushText = () => `${brushOf(brush)[0]}: ${brushOf(brush)[1][0].toLowerCase() + brushOf(brush)[1].slice(1)}. ${"px".includes(brush) ? "Click a square to move it there." : brush === "." ? "Click or drag across the squares." : "Click or drag across the squares. Click the same thing again to remove it."}`;
/* Says whether the level can be finished. A learner can still play it either way. */
function mapSay(text) {
  const g = G(), box = $("#mapMsg"); if (!box) return;
  box.textContent = text || (wayOut(g, atRoom) ? "" : "Walls shut the player off from the exit. Leave a gap, or use a door.");
}
function bindLevel(g) {
  const rs = g.cfg.rooms, done = focus => { edited(); world = freshWorld(g.cfg); renderRule(); drawGame(); const f = focus && $(focus); if (f) f.focus({preventScroll:true}); };
  bindBoxes(g);
  const meta = g.cfg.roomInfo ||= rs.map((_, i) => roomInfo(g.cfg, i + 1));
  const idx = atRoom - 1, size = roomInfo(g.cfg, atRoom), {cols:WIDE, rows:DEEP} = size;
  const NEXT = roomGrid(size).next;
  if ($("#mapNew")) { $("#mapNew").onclick = () => { meta.push(roomInfo({}, 1)); rs.push(cleanRoom(FIRST_ROOM)); EXTRAS.forEach(k => g.cfg[k] = 0); g.cfg.objs.forEach(o => o.count = 0); atRoom = 1; done("#squares [tabindex='0']"); }; return; }
  $$("[data-room]").forEach(b => b.onclick = () => { stopGame(); atRoom = +b.dataset.room; world = freshWorld(g.cfg); renderRule(); drawGame(); $(`[data-room="${atRoom}"]`).focus(); });
  $("#roomForm").onsubmit = e => {
    e.preventDefault();
    const cols = +$("#roomWidth").value, rows = +$("#roomDepth").value;
    const next = {cols, rows, name:$("#roomName").value.trim()};
    const cells = Array(cols * rows).fill('.'), lost = {};
    [...rs[idx]].forEach((c, i) => {
      const x = i % WIDE, y = Math.floor(i / WIDE);
      if (x < cols && y < rows) cells[y * cols + x] = c;
      else if (c !== '.') lost[c] = (lost[c] || 0) + 1;
    });
    const boxes = g.cfg.boxes.filter(b => (b.room || 1) === atRoom && (b.x > cols || b.y > rows));
    const changes = Object.entries(lost).map(([c, count]) => count + ' × ' + brushOf(c)[0]);
    if (boxes.length) changes.push(boxes.length + ' trigger centres moved inside');
    if (changes.length && !confirm('Outside the new room: ' + changes.join(', ') + '. Cropped items will be removed. The start and exit will be moved if needed. Continue?')) return;
    for (const c of ['p','x']) if (!cells.includes(c)) {
      const free = c === 'p' ? cells.indexOf('.') : cells.lastIndexOf('.');
      if (free < 0) return mapSay('Leave space for the player and exit before shrinking.');
      cells[free] = c;
    }
    boxes.forEach(b => { b.x = Math.min(b.x, cols - .5); b.y = Math.min(b.y, rows - .5); });
    meta[idx] = next; rs[idx] = cells.join(''); atSquare = 0; done('#roomName');
  };
  $("#duplicateRoom").onclick = () => {
    rs.push(rs[idx]); meta.push({...size, name:(size.name || 'Room ' + atRoom).slice(0, 27) + ' copy'});
    atRoom = rs.length; done('#roomName'); mapSay('Layout copied. Add trigger boxes separately and use Open Level to reach this room.');
  };
  if ($("#mapAdd")) $("#mapAdd").onclick = () => { meta.push(roomInfo({}, 1)); rs.push(cleanRoom("")); atRoom = rs.length; done(`[data-room="${atRoom}"]`); mapSay(`Room ${atRoom} is ready. The player only gets here through Open Level, so add that node to an event.`); };
  if ($("#mapMore")) $("#mapMore").onclick = () => { moreMarks = !moreMarks; if (!moreMarks && "kd".includes(brush)) brush = "#"; renderRule(); $("#mapMore").focus({preventScroll:true}); };
  $("#mapPlay").onclick = () => startGame(atRoom); $("#mapOb").onclick = () => { openTab("kit"); focusTab(); };
  $("#mapClear").onclick = () => { rs[atRoom - 1] = cleanRoom("", [], size); done("#mapClear"); };
  $("#mapDel").onclick = () => { meta.splice(idx, 1); rs.splice(atRoom - 1, 1); g.cfg.boxes = g.cfg.boxes.filter(b => (b.room || 1) !== atRoom || !rs.length).map(b => cleanBox(Object.assign({}, b, {room:Math.max(1, (b.room || 1) - ((b.room || 1) > atRoom ? 1 : 0))}))); done(rs.length ? "[data-room]" : "#mapNew"); };
  if ($("#mapOnly")) $("#mapOnly").onclick = () => { EXTRAS.forEach(k => g.cfg[k] = 0); done("#mapPlay"); };
  $$("[data-br]").forEach(b => b.onclick = () => { brush = b.dataset.br; $$("[data-br]").forEach(x => x.setAttribute("aria-pressed", x === b)); $("#brushSay").textContent = brushText(); });
  const box = $("#squares"), cell = i => $(`[data-sq="${i}"]`), draw = i => { const c = rs[atRoom - 1][i], b = cell(i); b.className = squareCls(i, c, WIDE); b.innerHTML = c === "." ? "" : markSvg(c); b.setAttribute("aria-label", squareName(i, c, WIDE)); };
  const paintAt = (i, c) => {
    const r = [...rs[atRoom - 1]], was = r[i]; if (was === c) return; let also = -1;
    if (was === "p" || was === "x") return mapSay(`${was === "p" ? "The player starts" : "The exit is"} there. Choose ${BRUSH[was][0]} and click another square to move it.`);
    if (c === "p" || c === "x") { also = r.indexOf(c); r[also] = "."; }
    else if (c !== "." && r.filter(x => x === c).length >= mostOf(c)) return mapSay(`${mostOf(c)} is the limit for one room.`);
    r[i] = c; rs[atRoom - 1] = r.join(""); draw(i); inspect(); if (also >= 0) draw(also); world = freshWorld(g.cfg); drawGame(); mapSay();
  };
  const focusOn = i => { cell(atSquare).tabIndex = -1; atSquare = i; cell(i).tabIndex = 0; cell(i).focus({preventScroll:true}); cell(i).scrollIntoView({block:"nearest",inline:"nearest"}); inspect(); };
  let corner = null;
  const inspect = () => {
    const c = rs[idx][atSquare], key = ({c:'coin', e:'enemy', m:'medkit', x:'exit', p:'start'})[c] || ownMark(c)?.id;
    $("#tileInfo").textContent = squareName(atSquare, c, WIDE);
    $("#tileRule").hidden = !(key && (g.rules[key] || ownMark(c)));
    $("#tileRule").onclick = () => { openTab(key); focusTab(); };
    $("#playTile").disabled = !'.p'.includes(c);
    $("#pasteTile").disabled = !tileCopy || !(BRUSH[tileCopy] || ownMark(tileCopy));
  };
  $("#playTile").onclick = () => startGame(atRoom, atSquare);
  $("#copyTile").onclick = () => { tileCopy = rs[idx][atSquare]; inspect(); mapSay('Copied ' + brushOf(tileCopy)[0] + '. Select a destination with Inspect.'); };
  $("#pasteTile").onclick = () => { paintAt(atSquare, tileCopy); stroke = tileCopy; end(); inspect(); };
  $("#tileZoom").oninput = e => { tileZoom = +e.target.value; box.style.width = WIDE * tileZoom + 6 + 'px'; };
  const modeHelp = {Paint:brushText(), Inspect:'Select a tile to inspect, copy or play from it.', Rectangle:'Choose two opposite corners to paint the area.', Fill:'Replace a connected area with the selected brush.'};
  const mode = t => {
    corner = null; mapMode = t; $("#brushSay").textContent = modeHelp[t];
    $$('[data-mode]').forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === t));
  };
  $$('[data-mode]').forEach(b => b.onclick = () => mode(b.dataset.mode));
  mode(mapMode); inspect();
  const batch = i => {
    const cells = [...rs[idx]], targets = new Set();
    if ('px'.includes(brush)) return mapSay('Use Paint to move the player or exit.');
    if (mapMode === 'Fill') {
      targets.add(i);
      for (const pos of targets) NEXT[pos].forEach(j => { if (cells[j] === cells[i]) targets.add(j); });
    } else {
      if (corner === null) { corner = i; return mapSay('Choose the opposite corner.'); }
      const a = corner % WIDE, b = i % WIDE;
      for (let y = Math.floor(Math.min(corner, i) / WIDE); y <= Math.floor(Math.max(corner, i) / WIDE); y++)
        for (let x = Math.min(a,b); x <= Math.max(a,b); x++) targets.add(y * WIDE + x);
      corner = null;
    }
    targets.forEach(j => { if (!'px'.includes(cells[j])) cells[j] = brush; });
    if (cells.filter(c => c === brush).length > mostOf(brush)) return mapSay('Too many for this brush. Try a smaller area.');
    rs[idx] = cells.join(''); done('[data-sq="' + i + '"]');
  };
  let was = null; const start = i => { stopGame();
    if (mapMode === 'Inspect') return inspect();
    if (mapMode !== 'Paint') return batch(i); const c = rs[atRoom - 1][i]; stroke = c === brush && c !== "p" && c !== "x" ? "." : brush; paintAt(i, stroke); };
  const end = () => { if (stroke === null) return; stroke = null; if (JSON.stringify([g.cfg, g.rules]) !== snap) { edited(); world = freshWorld(g.cfg); drawGame(); } };
  box.onpointerdown = e => { const b = e.target.closest("[data-sq]"); if (!b || e.button) return; e.preventDefault(); if (b.hasPointerCapture && b.hasPointerCapture(e.pointerId)) b.releasePointerCapture(e.pointerId); was = [e.clientX, e.clientY]; focusOn(+b.dataset.sq); start(+b.dataset.sq); if (stroke === null) return; addEventListener("pointerup", end, {once:true}); addEventListener("pointercancel", end, {once:true}); };
  box.onpointermove = e => { if (stroke === null || stroke === "p" || stroke === "x") return; const [a, c] = was, n = Math.max(1, Math.ceil(Math.hypot(e.clientX - a, e.clientY - c) / 8)); was = [e.clientX, e.clientY];
    for (let k = 1; k <= n; k++) { const b = document.elementFromPoint(a + (e.clientX - a) * k / n, c + (e.clientY - c) * k / n), q = b && b.closest("[data-sq]"); if (q) paintAt(+q.dataset.sq, stroke); } };
  box.onkeydown = e => {
    const d = {ArrowLeft:-1, ArrowRight:1, ArrowUp:-WIDE, ArrowDown:WIDE}[e.key], i = atSquare;
    if (d) { e.preventDefault(); if (NEXT[i].includes(i + d)) focusOn(i + d); } else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (!e.repeat) { start(i); end(); } } else if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); stroke = "."; paintAt(i, "."); end(); }
  };
  mapSay();
}
/* ---------- My Game: trigger boxes, on the Level tab ---------- */
function boxesHtml(g) {
  const {cols:WIDE, rows:DEEP} = roomInfo(g.cfg, atRoom);
  const bs = g.cfg.boxes, num = (b, i, k, t) => `<label><span>${t}</span><input class="txt" type="number" data-bx="${i}.${k}" min="${BOX[k][0]}" max="${BOX[k][1]}" step="0.5" value="${b[k]}"></label>`;
  const inside = `<p class="note">A trigger box is an area that notices the player. The floor is ${WIDE} squares wide and ${DEEP} deep. X counts from the left and Y from the back, to the middle of the box.</p>
    ${bs.map((b, i) => (b.room || 1) !== atRoom ? `<p class="note">Box ${i + 1} is in room ${b.room || 1}.</p>` : `<div class="brow" role="group" aria-label="Trigger box ${i + 1}"><b>Box ${i + 1}</b>${num(b, i, "x", "X")}${num(b, i, "y", "Y")}${num(b, i, "w", "Width")}${num(b, i, "d", "Depth")}<label class="bsee"><input type="checkbox" data-bx="${i}.show" ${b.show ? "checked" : ""}><span>Visible</span></label><button class="btn" data-bd="${i}" aria-label="Delete trigger box ${i + 1}">Delete</button></div>`).join("")}
    <div class="bar"><button class="btn main" id="boxAdd" ${bs.length >= MAX_BOXES ? "disabled" : ""}>Add a trigger box</button>${bs.length >= MAX_BOXES ? `<span class="note">${MAX_BOXES} is the limit for one game.</span>` : ""}${bs.length ? '<button class="btn" id="boxRule">Open its event</button>' : ""}<button class="btn" id="boxHelp">What is a trigger box?</button></div>`;
  return bs.length ? `<section class="myvars" aria-labelledby="boxH"><h2 id="boxH">Your trigger boxes</h2>${inside}</section>` : `<details class="myvars vcode"><summary>More: trigger boxes</summary>${inside}</details>`;
}
function bindBoxes(g) {
  const bs = g.cfg.boxes, done = focus => { edited(); world = freshWorld(g.cfg); renderRule(); drawGame(); const f = $(focus); if (f) f.focus({preventScroll:true}); };
  $("#boxAdd").onclick = () => { bs.push(cleanBox({y:[4, 1.5, 6.5, 4][bs.length], x:[6, 9, 9, 2.5][bs.length], room:atRoom})); done(`[data-bx="${bs.length - 1}.x"]`); };
  $("#boxHelp").onclick = () => openGuide("trigger"); if ($("#boxRule")) $("#boxRule").onclick = () => { openTab("zone"); focusTab(); };
  $$("[data-bx]").forEach(i => i.onchange = () => { const [n, k] = i.dataset.bx.split("."), b = bs[n]; if (k === "show") b.show = i.checked; else bs[n] = cleanBox(Object.assign({}, b, {[k]:i.value === "" ? b[k] : +i.value})); done(`[data-bx="${n}.${k}"]`); });
  $$("[data-bd]").forEach(b => b.onclick = () => { bs.splice(+b.dataset.bd, 1); done("#boxAdd"); });
}
/* Rules where a wire to or from this variable now joins two types that do not fit. */
const misfits = (g, id) => ruleKeys(g.cfg).filter(k => {
  const l = ruleLevel(k, g.rules[k], g.cfg), mine = r => (g.rules[k].nodes.find(n => n.id === r.split(".")[0]).b || "").split(":")[1] === id;
  return g.rules[k].wires.some(w => { const [f, t] = w.split(">"); return (mine(f) || mine(t)) && !fits(pinIn(l, f).p.type, pinIn(l, t).p.type); });
});
const paletteOf = g => {
  const of = ownerOf(g.cfg, g.tab), quick = isFn(g.tab) && !isEv(fnOf(g.cfg, g.tab)), can = b => (of || b !== "self") && !(quick && SLOW.includes(b));   // a function has to finish straight away
  return [["Your variables", g.cfg.vars.flatMap(v => VAR_KINDS.map(k => k + ":" + v.id).filter(b => defOf(b, g.cfg)))], ["Your events and functions", g.cfg.funcs.filter(f => f.id !== g.tab).sort((a, b) => (b.of === of) - (a.of === of)).map(f => f.id === "func" ? "call" : "call:" + f.id)]].concat(PALETTE.filter(([t]) => t !== "Functions").map(([t, l]) => [t, l.filter(can)]));
};

/* ---------- My Game: the canvas. Blocks sit at any x and y, in steps of 10 so they are easy to line up. ---------- */
const STEP = 10, EDGE = 20, FAR = 4000, boxOf = n => $(`[data-n="${n.id}"]`), snapTo = v => Math.max(EDGE, Math.min(FAR, Math.round(v / STEP) * STEP));
function place(n, x, y) {
  n.x = snapTo(x); n.y = snapTo(y);
  const v = nodeIn(L, n.id), el = boxOf(n); v.x = n.x; v.y = n.y; el.style.left = n.x + "px"; el.style.top = n.y + "px";
}
/* The board is always bigger than what is on it, so there is room to drag into. */
function sizeBoard() {
  const b = $("#board"), far = D.nodes.reduce((a, n) => { const e = boxOf(n); return [Math.max(a[0], n.x + e.offsetWidth), Math.max(a[1], n.y + e.offsetHeight)]; }, [0, 0]);
  b.style.width = Math.max(1500, far[0] + 400) + "px"; b.style.height = Math.max(900, far[1] + 300) + "px";
}
/* New rules and older saves have no positions yet, only a column and a row. */
function layOut() {
  if (S.guest && !S.guest.inside) return;   // nothing can be measured while the blocks are hidden
  const fresh = D.nodes.filter(n => !Number.isFinite(n.x) || !Number.isFinite(n.y));
  if (fresh.length) {
    if (fresh.length < D.nodes.length || S.guest || fresh.some(n => !n.c)) tidy();   // the blocks of a ready-made have no column either
    else {
      const rows = [...new Set(fresh.map(n => n.r))].sort((a, b) => a - b); let y = 30;
      rows.forEach(r => { const l = fresh.filter(n => n.r === r); l.forEach(n => place(n, 30 + (n.c - 1) * 270, y)); y += Math.max(...l.map(n => boxOf(n).offsetHeight)) + 50; });
    }
    snap = JSON.stringify([G().cfg, G().rules]); save();
  }
  sizeBoard();
}
/* Columns follow the wires from left to right. Blocks with event flow go on top and the values they read go underneath. */
function tidy() {
  const col = Object.fromEntries(D.nodes.map(n => [n.id, 0])), pairs = D.wires.map(w => w.split(">").map(x => x.split(".")[0]));
  const flow = id => nodeIn(L, id).ins.concat(nodeIn(L, id).outs).some(p => p.type === "exec"), top = D.nodes.length;
  for (let i = 0; i < top; i++) pairs.forEach(([a, b]) => { if (col[b] <= col[a] && col[a] + 1 < top) col[b] = col[a] + 1; });
  for (let i = 0; i < top; i++) D.nodes.forEach(n => { if (flow(n.id)) return; const to = pairs.filter(p => p[0] === n.id).map(p => col[p[1]]); if (to.length) col[n.id] = Math.max(0, Math.min(...to) - 1); });
  const used = [...new Set(Object.values(col))].sort((a, b) => a - b), ends = {}, left = [30]; let low = 0;
  used.forEach((c, i) => left[i + 1] = left[i] + 60 + Math.max(210, ...D.nodes.filter(n => col[n.id] === c).map(n => boxOf(n).offsetWidth)));
  const put = (list, y0) => list.forEach(n => { const c = used.indexOf(col[n.id]), y = ends[c] ?? y0; place(n, left[c], y); ends[c] = n.y + boxOf(n).offsetHeight + 40; low = Math.max(low, ends[c]); });
  put(D.nodes.filter(n => flow(n.id)), 30);
  const y1 = low + 10; Object.keys(ends).forEach(c => delete ends[c]);
  put(D.nodes.filter(n => !flow(n.id)), y1);
}
/* The block you touched last goes on top. */
function raise(n) { D.nodes.push(D.nodes.splice(D.nodes.indexOf(n), 1)[0]); D.nodes.forEach((x, i) => boxOf(x).style.zIndex = i + 1); }
/* Moving a block changes the layout only, so it can be undone but it does not clear an error message. */
function moved() {
  const now = JSON.stringify([G().cfg, G().rules]); if (now === snap) return;
  redoStack = []; undo.push(snap); if (undo.length > 40) undo.shift(); snap = now; save(); $("#undo").disabled = false;
  if ($('#redo')) $('#redo').disabled = true;
}
function bindCanvas(k) {
  const box = $("#canvas"), at = views[k] || [0, 0]; box.scrollLeft = at[0]; box.scrollTop = at[1];
  box.onscroll = () => views[k] = [box.scrollLeft, box.scrollTop];
  $$(".node", box).forEach(el => {
    const n = D.nodes.find(x => x.id === el.dataset.n), h = $("[data-mv]", el);
    h.onkeydown = e => { const d = {ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1]}[e.key]; if (!d) return; e.preventDefault(); place(n, n.x + d[0] * 20, n.y + d[1] * 20); sizeBoard(); drawWires(); reveal(el); moved(); };
    el.onpointerdown = e => {
      if (e.button || e.target.closest("button,input,select")) return;
      if (el.hasPointerCapture && el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      const from = [n.x, n.y], move = $('#board').groupMove(n), grip = graphPoint(e).map((v,i)=>v-from[i]);
      const update = ev => move(...graphPoint(ev).map((v,i)=>v-grip[i]));
      let m = null, tick = 0, was = 0;
      const follow = () => {
        const now = performance.now(), go = was ? Math.min(40, now - was) * .6 : 0; was = now;   // near an edge, the canvas scrolls along with the block
        const b = box.getBoundingClientRect(), push = (v, a, z) => v < a + 36 ? -go : v > z - 36 ? go : 0;
        box.scrollLeft += push(m.clientX, b.left, b.right); box.scrollTop += push(m.clientY, b.top, b.bottom);
        update(m); sizeBoard(); drawWires();
        tick = requestAnimationFrame(follow);
      };
      drag = {x:e.clientX, y:e.clientY, on:false, move:ev => { m = ev; if (!tick) { raise(n); el.classList.add("moving"); follow(); } },
        drop:ev => { cancelAnimationFrame(tick); el.classList.remove("moving"); if (ev) update(ev); else move(...from); sizeBoard(); drawWires(); moved(); }};
    };
  });
  /* Drag the empty background to look around. */
  $("#board").onpointerdown = e => {
    if (e.button || e.pointerType === "touch" || e.target !== $("#board")) return;
    const x = box.scrollLeft, y = box.scrollTop; e.preventDefault();
    drag = {x:e.clientX, y:e.clientY, on:false, move:m => { box.classList.add("pan"); box.scrollLeft = x - m.clientX + e.clientX; box.scrollTop = y - m.clientY + e.clientY; }, drop:() => box.classList.remove("pan")};
  };
}
/* Scrolls the canvas, not the page, until a block can be seen. */
function reveal(el) {
  const b = $("#canvas"), pad = 20, left = palOpen && b.clientWidth > 700 ? $("#pal").offsetWidth : 0;
  const z = boardScale();
  b.scrollLeft = Math.min(el.offsetLeft*z - left - pad, Math.max(b.scrollLeft, (el.offsetLeft + el.offsetWidth)*z + pad - b.clientWidth));
  b.scrollTop = Math.min(el.offsetTop*z - pad, Math.max(b.scrollTop, (el.offsetTop + el.offsetHeight)*z + pad - b.clientHeight));
}
/* A block can also be dragged out of a folder and dropped where it is wanted. */
/* opt: what the block's menu should start on. */
function dragOut(el, b, opt) {
  el.onpointerdown = e => {
    if (e.button || e.pointerType === "touch" || !$("#canvas") || !defOf(b, G().cfg) || callee(b) === G().tab) return;
    let ghost = null; if (el.hasPointerCapture && el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    drag = {x:e.clientX, y:e.clientY, on:false,
      move:m => { if (!ghost) { ghost = document.createElement("div"); ghost.className = "ghost c-" + catOf(defOf(b, G().cfg)); ghost.textContent = (b.startsWith("get:") ? "Get " : "") + defOf(b, G().cfg).title + (opt ? ": " + defOf(b, G().cfg).ops[opt] : ""); document.body.append(ghost); } ghost.style.left = m.clientX + 6 + "px"; ghost.style.top = m.clientY + 6 + "px"; },
      drop:u => { if (ghost) ghost.remove(); const t = u && document.elementFromPoint(u.clientX, u.clientY); if (t && t.closest("#canvas")) addBlock(b, [u.clientX, u.clientY], opt); }};
  };
}
// Keep the popup local to this event. A new node and its wire share one undo entry.
function bindGraphActions(groups) {
  const board = $('#board'), frame = board.closest('.frame'), cfg = G().cfg;
  const menu = document.createElement('div');
  menu.className = 'graphActions'; menu.hidden = true;
  menu.innerHTML = `<strong></strong><input type="search" aria-label="Search graph actions" placeholder="Search nodes" autocomplete="off"><div class="graphResults"></div>`;
  frame.append(menu);
  const input = $('input', menu), results = $('.graphResults', menu);
  const close = () => { menu.hidden = true; board.focus({preventScroll:true}); };
  board.tabIndex = 0;
  board.setAttribute('aria-label','Event graph. Press Space to add a node, or Ctrl+F to find a node.');
  const open = (x, y, ref, find = false) => {
    if (palOpen) $('#addBtn').click();
    const bounds = frame.getBoundingClientRect(), origin = board.getBoundingClientRect();
    const spot = x == null ? null : [x - origin.left, y - origin.top];
    const source = ref && pinIn(L, ref), forward = source?.dir === 'out';
    const replacing = source && wiresOf(ref).length && (source.p.type === 'exec') === forward;
    $('strong', menu).textContent = find ? 'Find in this graph' : source ? `${replacing ? 'Replace link' : 'Connect'} · ${TYPES[source.p.type].name}` : 'Add a node';
    const entries = [];
    if (find) for (const n of L.nodes) {
      entries.push({title:n.title, note:n.does, run:() => {
        const el = boxOf(n); reveal(el); $('[data-mv]', el).focus({preventScroll:true});
      }});
    } else for (const b of new Set(groups.flatMap(([, list]) => list))) {
      const d = defOf(b, cfg), title = (b.startsWith('get:') ? 'Get ' : '') + d.title;
      const candidates = [d, ...pinChoices(d).map(type=>adapt([{...d,id:'candidate'}],[],{'candidate$type':type})[0])];
      const matches = new Map();
      if (source) for (const candidate of candidates) {
        for (const pin of forward ? candidate.ins : candidate.outs) {
          if (matches.has(pin.id) || !(forward ? fits(source.p.type,pin.type) : fits(pin.type,source.p.type))) continue;
          matches.set(pin.id,{...pin, preferred:!forward && candidate !== d ? pinChoices(d)[candidates.indexOf(candidate)-1] : null});
        }
      }
      const pins = source ? [...matches.values()] : [null];
      for (const p of pins) entries.push({title, note:p ? `${forward ? 'Input' : 'Output'}: ${p.label || TYPES[p.type].name}` : d.does || d.info,
        run:() => {
          const rect = board.getBoundingClientRect();
          const at = spot && [spot[0] + rect.left, spot[1] + rect.top];
          picked = null;
          addBlock(b, at, null, p && {ref, port:p.id, forward, preferred:p.preferred});
        }});
    }
    const filter = () => {
      const q = input.value.trim().toLowerCase();
      results.replaceChildren();
      const rank = item => item.title.toLowerCase().startsWith(q) ? 0 : 1;
      for (const item of entries.filter(a => `${a.title} ${a.note || ''}`.toLowerCase().includes(q)).sort((a,b) => rank(a)-rank(b))) {
        const button = document.createElement('button'); button.textContent = item.title;
        const note = document.createElement('small'); note.textContent = item.note || ''; button.append(note);
        button.onclick = () => { close(); item.run(); }; results.append(button);
      }
      if (!results.childElementCount) results.textContent = 'No matching nodes. Try a shorter name.';
      results.scrollTop = 0;
    };
    input.value = ''; input.oninput = filter; filter(); menu.hidden = false;
    const clamp = (v, max) => Math.max(6, Math.min(max - 6, v));
    menu.style.left = clamp(x == null ? 10 : x - bounds.left, frame.clientWidth - menu.offsetWidth) + 'px';
    menu.style.top = clamp(y == null ? 10 : y - bounds.top, frame.clientHeight - menu.offsetHeight) + 'px';
    input.focus({preventScroll:true});
  };
  board.openActions = open;
  board.oncontextmenu = e => { if (!e.target.closest('input,select,textarea')) { e.preventDefault(); open(e.clientX,e.clientY,e.target.closest('.pin')?.dataset.p); } };
  $('#actions').onclick = () => open(null,null,picked);
  $('#findGraph').onclick = () => open(null,null,null,true);
  menu.onfocusout = e => { if (!menu.contains(e.relatedTarget)) menu.hidden = true; };
  menu.onkeydown = e => {
    const items = [input,...$$('button',results)], i = items.indexOf(e.target);
    if (e.key === 'Escape') close();
    else if (e.key === 'Enter' && i === 0) items[1]?.click();
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') items[(i + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus();
    else return;
    e.preventDefault(); e.stopPropagation();
  };
  board.addEventListener('pointerdown', () => { menu.hidden = true; }, true);
  board.addEventListener('click', e => {
    const pin = e.target.closest('.pin');
    if (pin && e.altKey) { e.stopPropagation(); if (wiresOf(pin.dataset.p).length) unwire(pin.dataset.p); }
  },true);
  $('#rule').onkeydown = e => {
    if (!board.isConnected || e.target.closest('input,textarea,select,.graphActions')) return;
    const key = e.key.toLowerCase(), ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && key === 'f') open(null,null,null,true);
    else if (ctrl && (key === 'y' || key === 'z')) $(key === 'y' || e.shiftKey ? '#redo' : '#undo').click();
    else if (key === ' ' && e.target === board) open(null,null,picked);
    else return;
    e.preventDefault();
  };
}
function addBlock(b, at, opt, link) {
  if (D.nodes.length >= 24) return say("", "This event is full.", "24 nodes is the limit for one event. Delete one you do not need.");
  const box = $("#canvas"), id = "b" + G().next++, wide = box.clientWidth > 700, roomy = !!defOf(b, G().cfg).big, W = roomy ? 300 : 220, H = roomy ? 390 : 210;
  if (!wide) palOpen = false;
  const l = box.scrollLeft + (palOpen ? $("#pal").offsetWidth : 0) + 40, t = box.scrollTop + 30, right = Math.max(l, box.scrollLeft + box.clientWidth - W - 20);
  const free = (x, y) => D.nodes.every(n => { const e = boxOf(n); return x + W + 20 < n.x || x > n.x + e.offsetWidth + 20 || y + H + 10 < n.y || y > n.y + e.offsetHeight + 20; });
  const o = $("#board").getBoundingClientRect(); let spot = at ? [(at[0] - o.left)/boardScale() - 20, (at[1] - o.top)/boardScale() - 14] : null;
  if (spot && !free(...spot.map(snapTo))) {
    const src = link && pinIn(L, link.ref).n;
    const beside = src && [link.forward ? src.x + boxOf(src).offsetWidth + 70 : src.x - W - 70, src.y];
    spot = beside && free(...beside.map(snapTo)) ? beside : null;
  }
  for (let y = t; !spot && y < t + 6000; y += 30) for (let x = l; !spot && x <= right; x += 30) if (free(x, y)) spot = [x, y];
  const [x, y] = (spot || [l, t]).map(snapTo);
  D.nodes.push({id, b, x, y}); if (opt || defOf(b, G().cfg).pre) D.ops[id] = opt || defOf(b, G().cfg).pre;
  if (link) {
    if (link.preferred) D.ops[id+'$type'] = link.preferred;
    const port = `${id}.${link.port}`, source = pinIn(L, link.ref);
    if ((source.p.type === 'exec') === link.forward) D.wires = D.wires.filter(w => !w.split('>').includes(link.ref));
    D.wires.push(link.forward ? `${link.ref}>${port}` : `${port}>${link.ref}`);
    sfx('plug');
  }
  edited(); renderRule();
  const el = $(`[data-n="${id}"]`); reveal(el); $(".pin", el).focus({preventScroll:true});
}

/* ---------- My Game: large views ---------- */
function cover() {
  const on = big || full; document.documentElement.classList.toggle("covered", on);
  if (!$("#gStage")) { $("#top").inert = $("#lect").inert = $("#lsBar").inert = false; return; }
  $("#gStage").classList.toggle("large", big); $("#editor").classList.toggle("full", full);
  $("#top").inert = $("#lect").inert = $("#lsBar").inert = on;
  $("#editor").inert = big; $("#gStage").inert = !big && full; $("#goalBox").inert = on;
  $$(".studio .field, .studio .field + .bar").forEach(x => x.inert = on);
  $("#gSize").textContent = big ? (S.guest && !S.guest.inside ? "Make it smaller" : playing ? "Watch the nodes" : "Back to the editor") : "Enlarge";
}
function setBig(v) { if (big === v) return; big = v; cover(); const b = $(full && $("#fullPlay") ? "#fullPlay" : "#gPlay"); if (!v && b) b.focus({preventScroll:true}); drawGame(); }
function setFull(v) { full = v; cover(); const b = $("#fullBtn"); if (b) { b.textContent = v ? "Exit full screen" : "Full screen"; b.focus({preventScroll:true}); } }
addEventListener("keydown", e => {
  if (e.key !== "Escape" || $("dialog[open]")) return;
  if (big) { stopGame(); refresh(); } else if (full && !picked && !drag) setFull(false);
}, true);

function gameEdited() {
  stopGame(); gameErr = null; mechNew = null; ran = {}; tip = null; G().best = null; if (S.guest) S.guest.edited = true;   // a best score only counts for the rules it was set with
  redoStack = []; undo.push(snap); if (undo.length > 40) undo.shift();
  snap = JSON.stringify([G().cfg, G().rules]);
}
function refreshGame() {
  if (!S.guest) { if (S.build && !playing) checkMechs(S.build); drawMechs(); }
  met = S.guest ? [] : goalsMet(G());
  const next = met.indexOf(false);
  showRan(); refreshPins(gameErr || (tip && tip.ev === G().tab ? {node:tip.id, wires:[], fail:{at:tip.pin || tip.id}} : null));
  $("#undo").disabled = !undo.length;
  if ($("#redo")) $("#redo").disabled = !redoStack.length;
  if (gameErr) say("stop", `${nodeIn(L, gameErr.node).title}: this is where it went off course`, gameErr.fail.why);
  else if (picked) sayPicked("");
  else if (playing) say("", "Your game is running.", "Each event lights up when it runs. Pause to look at the values, or change them.");
  else if (tip) say("stop", tip.title, tip.text, tip.ev === G().tab ? null : ["Show me", () => openTab(tip.ev)]);
  else if (S.guest) { const a = guestInfo(), v = a && a.runs && G().cfg.vars[0]; say("", S.guest.edited ? "You have changed this game." : a ? a.runs ? `${a.runs} runs this game.` : `This is one way to make it: ${a.name}.` : "Each event has its own nodes.", S.guest.edited ? "Play it and see what happened. Reset this game returns it to how it was." : v ? `It is ${/^[IOE]/.test(TYPES[v.type].name) ? "an" : "a"} ${TYPES[v.type].name}. Open the events and look for the nodes that read it and change it.` : "Open the events and follow the white wires."); }
  else if ((mechNew || S.build) && sayMech()) { /* the message is already there */ }
  else if (S.idea != null && MINE[S.idea]) { const [ev, t] = MINE[S.idea], q = S.allBlocks ? [] : tucked(G(), t); say("", `From level ${S.idea + 1}, ${LEVELS[S.idea].title}`, t + (q.length ? ` You will find ${listed([...new Set(q)])} under More nodes.` : ""), ["Put this away", () => { S.idea = null; save(); refreshGame(); }]); }
  else if (next < 0) say("win", "Every goal and challenge is met. Now make it yours.", "Try one: " + IDEAS[G().next % IDEAS.length]);
  else say("", `${next < MAIN_GOALS ? `Goal ${next + 1}` : `${next === MAIN_GOALS ? `All ${MAIN_GOALS} goals are met. ` : ""}Challenge ${next - MAIN_GOALS + 1}`}: ${GOALS[next].title}`, GOALS[next].text);
  S.guest ? drawTries() : drawGoals(next); drawHud(); drawCode();
}
const MAIN_GOALS = GOALS.filter(o => !o.more).length;   // the rest are challenges
let goalShown = null, goalHint = {}, goalGroup = null;   // goalGroup: the set of goals that is open. null follows the next one
function drawGoals(next) {
  const openI = goalShown ?? next, kinds = [["The basics", o => !o.more], ["Challenges", o => o.more === true], ["Chapter 2 challenges", o => o.more === 2]], groupOf = i => i < 0 ? -1 : kinds.findIndex(([, is]) => is(GOALS[i])), openG = goalGroup ?? Math.max(0, groupOf(next));
  const item = (o, i) => `<li class="${met[i] ? "ok" : ""}"><button data-g="${i}" aria-expanded="${openI === i}">${esc(o.title)}</button>${met[i] ? '<span class="vh"> (met)</span>' : ""}${openI === i ? `<div class="more"><p>${esc(o.text)}</p>${!met[i] && o.tell && o.tell(G()) ? `<p style="margin-top:6px">${esc(o.tell(G()))}</p>` : ""}${goalHint[i] ? `<p style="margin-top:6px"><b>Hint:</b> ${esc(o.hint)}${S.allBlocks || !tucked(G(), o.hint).length ? "" : ` You will find ${esc(listed([...new Set(tucked(G(), o.hint))]))} under More nodes, when you add a node.`}</p>` : ""}<button class="btn" data-go="${o.rule}">${isFn(o.rule) ? "Open Functions" : isRule(o.rule) ? "Open the event" : "Open " + TAB(o.rule)}</button>${goalHint[i] ? "" : `<button class="btn" data-hint="${i}">Hint</button>`}</div>` : ""}</li>`;
  $("#goals").innerHTML = kinds.map(([name, is], k) => { const mine = GOALS.map((o, i) => [o, i]).filter(([o]) => is(o)); return `<li class="gsub"><button data-gg="${k}" aria-expanded="${openG === k}">${name}<small>${mine.filter(([, i]) => met[i]).length} of ${mine.length}</small></button></li>${openG === k ? mine.map(([o, i]) => item(o, i)).join("") : ""}`; }).join("");
  $$("[data-gg]").forEach(b => b.onclick = () => { const k = +b.dataset.gg; goalGroup = openG === k ? -1 : k; drawGoals(next); $(`[data-gg="${k}"]`).focus(); });
  $$("[data-g]").forEach(b => b.onclick = () => { const i = +b.dataset.g; goalShown = openI === i ? -1 : i; drawGoals(next); $(`[data-g="${i}"]`).focus(); });
  $$("#goals [data-go]").forEach(b => b.onclick = () => { const k = b.dataset.go; openTab(k); if (k === "set") $("#varAdd").focus(); else focusTab(); });
  $$("[data-hint]").forEach(b => b.onclick = () => { goalHint[b.dataset.hint] = true; drawGoals(next); });
}

/* ---------- My Game: the mechanics book ----------
   RECIPES holds the mechanics. S.mech keeps the ones that the learner's own game has shown it can do, and S.build is the one they are
   working on. A mechanic counts if the game does it, whichever blocks were used. */
const demoOf = id => ARCADE.find(a => a.id === id) || RECIPES.find(a => a.id === id), isRecipe = id => RECIPES.some(r => r.id === id);
const SIZES = [["Quick", "One idea, a few nodes"], ["Medium", "Two ideas working together"], ["Big", "Worth a whole lesson"]], mechHint = {};
let mechNew = null;
const mechPasses = (g, r) => { try { return r.test(g); } catch (e) { return false; } }, builtMechs = () => RECIPES.filter(r => S.mech[r.id]);
/* Looks for mechanics that work now and did not before. A game that was opened with one already in it does not earn that one. */
function checkMechs(only) {
  const g = S.game, had = Array.isArray(g.had) ? g.had : [], fresh = RECIPES.filter(r => !S.mech[r.id] && !had.includes(r.id) && (!only || r.id === only) && mechPasses(g, r));
  if (!fresh.length) return;
  fresh.forEach(r => S.mech[r.id] = true); mechNew = (fresh.find(r => r.id === S.build) || fresh[0]).id; if (S.mech[S.build]) S.build = null; save();
  sfx("tada");
  setTimeout(() => { if (S.at === "game" && !S.guest && !playing && builtMechs().length >= 5) celebrate("Five mechanics built", "gear"); }, 1200);
}
function drawMechs() { const n = $("#mechN"); if (n) n.textContent = `${builtMechs().length} of ${RECIPES.length} built`; }
/* The message above the blocks: something was just built, or is being built. */
function sayMech() {
  const r = RECIPES.find(x => x.id === (mechNew || S.build)); if (!r) return false;
  if (mechNew) say("win", `You built a mechanic: ${r.name}`, `Press Play and use it. Then try this: ${r.tries[0][1]}`, ["Open Mechanics", () => openMech(r.id)]);
  else say("", `You are building: ${r.name}`, `${r.is} It goes in ${listed(r.blocks.map(b => ruleName(S.game.cfg, b)))}.${r.also ? " " + r.also : ""}`, ["Hints and demo", () => openMech(r.id)]);
  return true;
}
function openMech(id, focus) {
  if (playing) stopGame();
  checkMechs(); refresh();
  const d = $("#mech"), r = RECIPES.find(x => x.id === id) || RECIPES.find(x => x.id === (mechNew || S.build)) || RECIPES.find(x => !S.mech[x.id]) || RECIPES[0], g = S.game, done = S.mech[r.id], had = !done && (g.had || []).includes(r.id), shown = mechHint[r.id] || 0, where = listed(r.blocks.map(b => ruleName(g.cfg, b)));
  d.innerHTML = `<div class="gtop"><h2 id="mechH">Mechanics <small>${builtMechs().length} of ${RECIPES.length} built</small></h2><button class="btn" id="mClose">Close</button></div><div class="gwrap"><nav aria-label="Mechanics">${SIZES.map(([t, is], k) => `<h3>${t}</h3><p class="note">${is}</p>${RECIPES.filter(x => x.size === k).map(x => `<button data-mc="${x.id}" class="${S.mech[x.id] ? "ok" : ""}" ${x === r ? 'aria-current="true"' : ""}>${esc(x.name)}${S.mech[x.id] ? '<span class="vh"> (built)</span>' : ""}</button>`).join("")}`).join("")}</nav>
    <div id="mBody" tabindex="-1"><h3>${esc(r.name)}</h3><p class="mis">${esc(r.is)}</p>
      <div class="mcols"><div><div class="view"><canvas id="mcv" width="960" height="640" role="img" aria-label="The demo game for ${esc(r.name)}"></canvas></div><div class="bar"><button class="btn main" id="mPlay">Play the demo</button><span class="note">You can look inside it too.</span></div></div>
      <div>${done ? `<p class="this"><b>You have built this.</b> Now make it yours:</p><ul class="mtry">${r.tries.map(([, t]) => `<li>${esc(t)}</li>`).join("")}</ul>` : `<p class="this"><b>Think first.</b> ${esc(r.think)}</p>`}${had ? '<p class="note">The game you opened could already do this. Build it again in a game of your own to earn it.</p>' : ""}
        <h4>Ideas it uses</h4><div class="mideas">${r.need.map(k => `<button class="btn" data-ml="${k}">${esc(LESSONS[k].name)}</button>`).join("")}</div>
        <h4>Build it</h4><p>It goes in <b>${esc(where)}</b>. Any way that works counts.${r.also ? " " + esc(r.also) : ""}</p>
        ${shown ? `<ol class="mhint">${r.hints.slice(0, shown).map(h => `<li>${esc(h)}</li>`).join("")}</ol>` : ""}
        <div class="bar">${shown < r.hints.length ? `<button class="btn" id="mHint">Hint ${shown + 1} of ${r.hints.length}</button>` : ""}<button class="btn" id="mPut">Put the nodes in my game</button>${S.build === r.id ? '<button class="btn" id="mStop">Stop building this</button>' : `<button class="btn" id="mGo">Start with nothing</button>`}</div>
        <p class="note" id="mMsg" role="status">${done ? "" : "The nodes arrive with nothing wired. The wiring is your job."}</p></div></div></div></div>`;
  const again = f => { const y = $(".gwrap nav", d).scrollTop; openMech(r.id, f); $(".gwrap nav", d).scrollTop = y; };
  $("#mClose").onclick = () => d.close(); d.onclose = () => { if (S.at === "game") drawGame(); };
  $$("[data-mc]", d).forEach(b => b.onclick = () => { const y = $(".gwrap nav", d).scrollTop; openMech(b.dataset.mc); $(".gwrap nav", d).scrollTop = y; $("#mBody").focus({preventScroll:true}); $("#mBody").scrollTop = 0; });
  $$("[data-ml]", d).forEach(b => b.onclick = () => openGuide(b.dataset.ml));
  $("#mPlay").onclick = () => { d.onclose = null; d.close(); openGuest(r.id); };
  if ($("#mHint")) $("#mHint").onclick = () => { mechHint[r.id] = shown + 1; again(shown + 1 < r.hints.length ? "#mHint" : "#mPut"); };
  $("#mPut").onclick = () => { const no = putBlocks(r); if (no) $("#mMsg").textContent = no; else d.close(); };
  if ($("#mStop")) $("#mStop").onclick = () => { S.build = null; save(); refresh(); again("#mGo"); };
  if ($("#mGo")) $("#mGo").onclick = () => { S.build = r.id; mechNew = null; save(); d.close(); openTab(r.blocks[0]); focusTab(); };
  if (world) still($("#cv"), world, {look:G().cfg.look, view:G().cfg.view});   // leaves a picture behind while the 3D canvas is borrowed
  if (!d.open) d.showModal();
  const demo = arcadeGame(r); still($("#mcv"), makeWorld(demo.cfg), {look:demo.cfg.look, cam:[240, 520, 330, 240, 128, 0], fov:38});
  if (focus && $(focus)) $(focus).focus();
}
/* Adds the blocks for a mechanic to the learner's own rules, with no wires. Blocks that are there already are used again. Returns a message if it cannot. */
function putBlocks(r) {
  const g = S.game, c = g.cfg, vars = r.cfg.vars || [], own = i => c.vars.find(v => v.type === vars[i][1] && v.name.toLowerCase() === vars[i][0].toLowerCase()), mine = b => { const m = /^(\w+):v(\d+)$/.exec(b); if (!m) return b; const v = own(m[2] - 1); return v ? `${m[1]}:${v.id}` : null; };
  const plan = r.blocks.map(ev => { const have = g.rules[ev].nodes.map(n => n.b); return {ev, add:r.rules[ev].nodes.filter(n => { if (!n.b) return false; const b = mine(n.b), at = b ? have.indexOf(b) : -1; if (at >= 0) { have.splice(at, 1); return false; } return true; })}; });
  const lack = vars.filter((_, i) => !own(i)), box = r.cfg.boxes && !c.boxes.length ? r.cfg.boxes[0] : null, full = plan.find(p => g.rules[p.ev].nodes.length + p.add.length > 24);
  if (c.vars.length + lack.length > MAX_VARS) return `This needs ${lack.length} more ${lack.length === 1 ? "variable" : "variables"}, and a game can hold ${MAX_VARS}. Delete one in Settings first.`;
  if (full) return `The event ${ruleName(c, full.ev)} would go over 24 nodes. Move some of its work into a function first.`;
  if (!plan.some(p => p.add.length)) { S.build = r.id; mechNew = null; save(); openTab(r.blocks[0]); return ""; }
  gameEdited();
  vars.forEach(([name, type, start], i) => { if (!own(i)) c.vars.push({id:"v" + g.next++, name:varName(c.vars, name), type, start, show:type !== "ref"}); });
  if (box) c.boxes.push(clone(box));
  plan.forEach(p => {
    const from = r.rules[p.ev], to = g.rules[p.ev]; p.ids = p.add.map(n => {
      const id = "b" + g.next++, b = mine(n.b), pre = defOf(b, c).pre; to.nodes.push({id, b}); if (pre) to.ops[id] = pre;
      Object.entries(from.ops).forEach(([k, v]) => { if (k === n.id || k.startsWith(n.id + "#") || k.startsWith(n.id + "$")) to.ops[id + k.slice(n.id.length)] = v; });
      return id;
    });
  });
  snap = JSON.stringify([c, g.rules]); S.build = r.id; mechNew = null; save(); world = freshWorld(c);
  plan.slice().reverse().forEach(p => { openTab(p.ev); setOut(p.ids); }); $(`[data-n="${plan[0].ids[0]}"] .pin`)?.focus({preventScroll:true});
  return "";
}
/* Sets new blocks out in rows, under whatever is there already. */
function setOut(ids) {
  const isNew = n => ids.includes(n.id), y0 = Math.max(0, ...D.nodes.filter(n => !isNew(n)).map(n => n.y + boxOf(n).offsetHeight)) + 40, ends = [y0, y0, y0, y0];
  D.nodes.filter(isNew).forEach(n => { const k = ends.indexOf(Math.min(...ends)); place(n, 30 + k * 320, ends[k]); ends[k] += boxOf(n).offsetHeight + 30; });
  sizeBoard(); snap = JSON.stringify([G().cfg, G().rules]); save(); refresh(); if (ids.length) reveal($(`[data-n="${ids[0]}"]`));
}

/* ---------- My Game: feedback ----------
   Compares the game before and after each event, so learners see and hear what their own rules changed. */
const FX = {bits:[], words:[], rings:[], shake:0, flash:0, pop:0, room:0};
const clearFx = () => Object.assign(FX, {bits:[], words:[], rings:[], shake:0, flash:0, pop:0, room:0});
const freshWorld = cfg => { clearFx(); return makeWorld(cfg, S.at === "game" && G().tab === "map" ? roomNow(G()) : 1); };
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const look = w => ({room:w.room, hps:new Map(w.things.filter(t => (t.k === "enemy" || t.own) && t.comps.Health).map(t => [t, t.comps.Health.hp])), vars:{...w.vars}, jumps:w.jumps || 0, score:w.score, hp:w.hp, over:w.over, msg:w.msgT, things:w.things.slice(), on:[w.player, ...w.things].map(t => Object.values(t.comps).map(c => c.on).join() + t.size + t.mind + t.damage + t.tint).join()});
const dust = (x, y, c, n) => { if (!calm.matches && FX.bits.length < 160) for (let i = 0; i < n; i++) { const d = Math.random() * 6.28, v = 30 + Math.random() * 60; FX.bits.push({x, y, y0:y, vx:Math.cos(d) * v, vy:Math.sin(d) * v, t:.3, c}); } };
/* What Play effect can show. n: how many pieces. v: how fast they fly. t: how long they last. g: how they fall, where a minus floats up. */
const EFFECTS = {
  boom:{n:26, v:150, t:.6, g:60, r:7, c:["#ffc42e","#ff8a1f","#ff5a3c","#5b5f6b"], ring:62, shake:.28}, sparks:{n:18, v:170, t:.45, g:160, r:3.5, c:["#fff3b0","#ffc42e"], ring:0},
  smoke:{n:12, v:34, t:1.1, g:-46, r:9, s:"puff", c:["#9aa3b2","#c3c9d4","#7d8696"]}, hearts:{n:8, v:46, t:1.1, g:-50, r:7, s:"heart", c:["#ff5d8f","#ff8fb1"]},
  stars:{n:10, v:92, t:.8, g:10, r:6.5, s:"star", c:["#ffc42e","#fff3b0"]}, confetti:{n:34, v:140, t:1.3, g:120, r:4.5, c:["#ff5d8f","#ffc42e","#3aa5ff","#49d17d","#9f6bff"]}
};
function blast({k, x, y, z, size}) {
  if (k === "noise") return void FX.rings.push({x, y, t:.45, r:size * SQ, c:"#3aa5ff"});   // shows how far Make a noise reaches
  const e = EFFECTS[k], few = calm.matches; if (!e) return; if (e.ring || few) FX.rings.push({x, y, t:.45, r:(e.ring || 30) * size, c:e.c[0]}); if (few) return;
  if (e.shake) FX.shake = Math.max(FX.shake, e.shake);
  for (let i = 0; i < e.n && FX.bits.length < 260; i++) { const d = Math.random() * 6.28, v = e.v * (.35 + Math.random() * .65); FX.bits.push({x, y:y - (z || 0), y0:y, vx:Math.cos(d) * v, vy:Math.sin(d) * v - (e.g < 0 ? 20 : 40), t:e.t * (.6 + Math.random() * .4), c:e.c[i % e.c.length], g:e.g, r:e.r * size ** .5, s:e.s}); }
}
/* One piece of an effect: a square, unless it is a puff of smoke, a heart or a star. */
function drawBit(x, b, a, c, z) {
  const r = (b.r || 2.5) * z; if (!b.s) return x.fillRect(a - r, c - r, r * 2, r * 2);
  x.beginPath(); if (b.s === "puff") x.arc(a, c, r * (1.6 - b.t * .6), 0, 7);
  else if (b.s === "heart") { x.moveTo(a, c + r); x.bezierCurveTo(a - r * 1.7, c - r * .2, a - r * .8, c - r * 1.4, a, c - r * .4); x.bezierCurveTo(a + r * .8, c - r * 1.4, a + r * 1.7, c - r * .2, a, c + r); }
  else for (let i = 0; i < 10; i++) { const q = i * Math.PI / 5 - Math.PI / 2, l = i % 2 ? r * .45 : r; x.lineTo(a + Math.cos(q) * l, c + Math.sin(q) * l); }
  x.fill();
}
/* The light that Set the light chose, laid over the level. The torch leaves a round hole around the player. */
function shade(x, w, at) {
  if (w.light === "dusk") { const g = x.createLinearGradient(0, 0, 0, ARENA.h); g.addColorStop(0, "#ff7a3c66"); g.addColorStop(1, "#7a2a6a4d"); x.fillStyle = g; x.fillRect(0, 0, ARENA.w, ARENA.h); return; }
  if (w.light === "night") { x.fillStyle = "#060c2c8c"; x.fillRect(0, 0, ARENA.w, ARENA.h); return; }
  const [a, b, z] = at(w.player.x, w.player.y, 14), r = 92 * Math.max(.8, z), g = x.createRadialGradient(a, b, r * .25, a, b, r); g.addColorStop(0, "#03060f00"); g.addColorStop(.6, "#03060f55"); g.addColorStop(1, "#03060ff2"); x.fillStyle = g; x.fillRect(0, 0, ARENA.w, ARENA.h);
}
/* Up to three bars at the bottom of the game, such as the HP of a boss. */
function drawBars(x, w, font) {
  Object.entries(w.bars || {}).forEach(([name, b], i, all) => { const y = ARENA.h - 14 - (all.length - 1 - i) * 26, l = 220, a = (ARENA.w - l) / 2; x.fillStyle = "#16202e"; x.fillRect(a - 3, y - 9, l + 6, 18); x.fillStyle = "#4a5568"; x.fillRect(a, y - 6, l, 12); x.fillStyle = "#ff6b4a"; x.fillRect(a, y - 6, l * b.v / b.top, 12); label(x, name, ARENA.w / 2, y, 12, font); });
}

/* ---------- My Game: a question for the player ----------
   Ask the player stops the game and leaves the question in world.asking. Picking an answer sends the signal on its way. */
function showAsk() {
  const box = $("#askBox"), q = world && playing ? world.asking : null; if (!box) return; box.hidden = !q; if (!q) return; Object.keys(held).forEach(k => delete held[k]); keysDown.clear();
  box.innerHTML = `<p id="askQ">${esc(q.q || "?")}</p><div class="bar">${[["r1", q.a], ["r2", q.b]].map(([r, t], i) => `<button class="btn" data-an="${r}"><b>${i + 1}</b> ${esc(t || "\u2026")}</button>`).join("")}</div><p class="note">Click an answer, or press 1 or 2.</p>`;
  $$("[data-an]").forEach(b => b.onclick = () => answerAsk(b.dataset.an)); box.focus({preventScroll:true});
}
function answerAsk(route) {
  if (!playing || paused || !world || !world.asking) return; $("#askBox").hidden = true; last = performance.now(); fireRules([["answer", route]]); if (playing && !world.asking) $("#cv").focus({preventScroll:true});
}
addEventListener("keydown", e => { if (playing && !paused && world && world.asking && (e.key === "1" || e.key === "2") && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); e.stopImmediatePropagation(); answerAsk("r" + e.key); } }, true);

/* quiet: the Every frame rule, which would otherwise fill the screen with words sixty times a second. */
function react(a, w, quiet) {
  const own = w.heard.splice(0); own.forEach(n => { if (typeof n === "string") return sfx(n, {cfg:G().cfg}); const e = n.x == null ? {loud:1, pan:0} : earsOf(w, n.x, n.y); sfx(n.n, {rate:n.rate, loud:(n.loud ?? 1) * e.loud, pan:e.pan, cfg:G().cfg}); }); if (w.shook) { if (!calm.matches) FX.shake = Math.max(FX.shake, w.shook * .11); w.shook = 0; }
  if (w.room !== a.room) { clearFx(); FX.room = 1.3; hudWas = {}; if (get3D()) get3D().reset(); if (!own.length) sfx("room"); return; }
  const lit = w.effects.splice(0); lit.forEach(blast); if (lit.some(e => e.k === "boom") && !own.length) sfx("boom");
  const p = w.player, k = Object.assign({key:"#ffc42e", door:"#9a6233"}, lookOf(G().cfg.look, G().cfg)), burst = (x, y, c, n) => { if (!calm.matches && FX.bits.length < 160) for (let i = 0; i < n; i++) { const d = Math.random() * 6.28, v = 40 + Math.random() * 90; FX.bits.push({x, y, y0:y, vx:Math.cos(d) * v, vy:Math.sin(d) * v, t:.5, c}); } };
  const word = (s, dy, at = p, tag) => { if (quiet) return; if (tag) FX.words = FX.words.filter(o => o.tag !== tag); if (FX.words.length < 12) FX.words.push({s, x:at.x, y:at.y - 24 - dy, y0:at.y, t:.8, tag}); };
  const plus = n => (n > 0 ? "+" : "") + show(n), ds = w.score - a.score, dh = w.hp - a.hp; let struck = false;
  a.hps.forEach((hp, t) => { const d = t.comps.Health.hp - hp; if (d) { word(plus(d), 0, t); struck = struck || d < 0; } });
  if (ds) word(plus(ds), 0);
  if (dh && !quiet) { word(plus(dh) + " HP", ds ? 16 : 0); FX.flash = .25; if (dh < 0 && !calm.matches) FX.shake = Math.max(FX.shake, .22); }
  const told = G().cfg.vars.filter(v => v.show && w.vars[v.id] !== a.vars[v.id]);
  told.slice(0, 3).forEach((v, i) => word(isNum(v.type) ? `${plus(Math.round((w.vars[v.id] - a.vars[v.id]) * 1000) / 1000)} ${v.name}` : `${v.name}: ${v.type === "string" ? w.vars[v.id] : showAs(v.type, w.vars[v.id])}`, (i + (ds ? 1 : 0) + (dh ? 1 : 0)) * 16, p, isNum(v.type) ? null : v.id));
  a.things.filter(t => !w.things.includes(t)).slice(0, 8).forEach(t => burst(t.x, t.y, t.own ? cssOf(t.model ? partHue(t.model.parts[0], w.cfg) : colourOf(t.shape, t.tint, w.cfg)) : k[t.k] || "#fff", 10));
  w.things.filter(t => t.k !== "shot" && !a.things.includes(t)).slice(0, 8).forEach(t => burst(t.x, t.y, k.ink, 6));
  if (w.over && !a.over) { FX.pop = .35; if (w.over === "win") { burst(240, 150, k.coin, 40); sfx("win"); } else sfx("lose"); }
  else if (own.length || quiet) return;
  else if (dh < 0) sfx("hurt");
  else if (struck) sfx("hit");
  else if (dh > 0) sfx("heal");
  else if (ds || a.things.some(t => !w.things.includes(t))) sfx("coin", {rate:.94 + Math.random() * .12});
  else if (w.things.length > a.things.length) w.things[w.things.length - 1].k === "shot" ? sfx("laser", {rate:.96 + Math.random() * .08, loud:.8}) : sfx("appear");
  else if (look(w).on !== a.on) sfx("click");
  else if ((w.jumps || 0) !== a.jumps) sfx("jump");
  else if (told.length) sfx("tick");
}
function stepFx(dt) {
  FX.shake = Math.max(0, FX.shake - dt); FX.flash = Math.max(0, FX.flash - dt); FX.pop = Math.max(0, FX.pop - dt); FX.room = Math.max(0, FX.room - dt);
  FX.bits.forEach(b => { b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += (b.g ?? 120) * dt; }); FX.bits = FX.bits.filter(b => b.t > 0);
  FX.words.forEach(b => { b.t -= dt; b.y -= 34 * dt; }); FX.words = FX.words.filter(b => b.t > 0);
  FX.rings.forEach(b => b.t -= dt); FX.rings = FX.rings.filter(b => b.t > 0);
}
const fxBusy = () => FX.bits.length || FX.words.length || FX.rings.length || FX.shake || FX.flash || FX.pop;
/* Lets the last burst finish after a win or KO. */
function settle(t) { if (playing || S.at !== "game" || !world) return; stepFx(Math.min(.05, Math.max(0, (t - last) / 1000))); last = t; drawGame(); if (fxBusy()) requestAnimationFrame(settle); }

