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
    main.innerHTML = `<div class="lvl"><div><h1>Before you build: which one?</h1><p class="brief">In your own game there are many coins and enemies, so blocks need to be told which one to work on.</p></div></div><section class="card" id="card">${lessonHtml("target", "h2")}<div class="bar"><button class="btn main" id="next">Start building</button></div></section>`;
    bindLesson("target", $("#card")); $("#next").onclick = () => { S.gameIntro = true; go("game"); };
    world = null; return;
  }
  main.innerHTML = `<div class="lvl"><div><div class="ttl"><h1 id="gTitle">${esc(G().cfg.title)}</h1></div><p class="brief">${gu ? (info ? esc(info.how) : `${gu.by ? `Made by ${esc(gu.by)}. ` : ""}This is your own copy, so you can look inside and change anything.`) : "You are the programmer now. Give each event a rule, and put any job you repeat in a function. Add blocks, drag them where you like, wire them up, and play to test. Select ? on any block to see what it does."}</p></div>
      <div class="acts ${gu && !gu.inside ? "shut" : ""}">${gu ? `<button class="btn" id="lookIn" aria-expanded="${gu.inside}">${gu.inside ? "Hide the blocks" : "Look inside"}</button><button class="btn deep" id="keepIt" ${gameOpen() ? "" : 'disabled title="Opens after level 8"'}>Use it as My Game</button><button class="btn deep" id="fresh">Reset this game</button><button class="btn" id="toArc">Back to the arcade</button>` : `<button class="btn" id="shareBtn">Share my game</button>${S.kept ? '<button class="btn" id="swapBtn">Swap to my other game</button>' : ""}`}</div></div>
    ${jamStrip()}<div class="studio ${gu && !gu.inside ? "shut" : ""}"><div><div class="editor" id="editor"><nav class="cb" id="tabs" aria-label="Everything in your game"></nav><div class="strip" id="strip" role="status"></div><div id="rule"></div></div>
      ${gu ? "" : `<div class="field"><label for="gNote">What did you improve, and why?</label><p class="note" id="gNoteN">Name one change that went past the goals. You could start with: I noticed that players…</p><textarea id="gNote" aria-describedby="gNoteN">${esc(G().note)}</textarea></div>
      <div class="bar">${testOpen() ? '<button class="btn main" id="toTest">Take the test</button>' : '<button class="btn main" id="toLevel">Back to the levels</button>'}</div>`}</div>
    <aside><div class="play" id="gStage"><div class="fires" id="fires" aria-hidden="true"></div><div class="view" id="gView"><canvas id="cv" width="1440" height="960" tabindex="0" role="img" aria-label="Your game. Press Play, then use the arrow keys to move, and Space and F for your own actions."></canvas></div>
      <div class="hud" id="hud"></div><p class="tipline" id="gTip" role="status"></p><div class="bar" style="margin-top:0"><button class="btn main" id="gPlay">Play</button><button class="btn" id="gPause" hidden>Pause</button><button class="btn" id="gSize">Enlarge</button><button class="btn" id="gRings" aria-pressed="${rings}">Show colliders</button><button class="btn" id="gMute" aria-pressed="${!S.mute}">Sound</button></div>
      <p class="note keys">Arrow keys or WASD to move, Space and F for your own actions, P to pause.<span id="fnKeys"></span></p><section class="tweak" id="tweak" aria-label="Change the game while it is paused" hidden></section>
      <div class="pad" aria-label="Move">${[["Up",0,-1],["Left",-1,0],["Down",0,1],["Right",1,0]].map(([t, x, y]) => `<button class="btn" data-d="${x},${y}">${t}</button>`).join("")}<button class="btn" id="padAct">Action</button><button class="btn" id="padFire">Fire</button></div><div class="padk" id="padKeys"></div></div>
      <div id="goalBox"><h2 style="font-size:1.15rem;margin-top:14px">${gu ? "Try this" : "Goals"}</h2><ol class="goals ${gu ? "tryst" : ""}" id="goals"></ol></div></aside></div>${gu && !info ? feedHtml() : ""}`;
  if (gu && !info) bindFeed();
  if ($("#jamEnd")) $("#jamEnd").onclick = () => { S.jam.on = false; go("game"); };
  if (gu) {
    $("#lookIn").onclick = () => { stopGame(); showInside(!S.guest.inside); }; $("#toArc").onclick = () => go("arcade");
    $("#fresh").onclick = () => { const on = gu.inside, tab = G().tab; info ? openGuest(info.id) : openGuest(null, clone(gu.first), gu.by); if (on) { G().tab = tab; showInside(true); } };
    $("#keepIt").onclick = keepGuest;
  } else {
    $("#shareBtn").onclick = openShare;
    if ($("#swapBtn")) $("#swapBtn").onclick = () => { [S.game, S.kept] = [S.kept, S.game]; go("game"); };
  }
  if ($("#gNote")) $("#gNote").oninput = e => { G().note = e.target.value; save(); };
  if ($("#toTest")) $("#toTest").onclick = () => go("test");
  if ($("#toLevel")) $("#toLevel").onclick = () => { const i = S.l.findIndex(d => !d.solved); go(i < 0 ? 0 : i); };
  $("#gMute").onclick = () => { S.mute = !S.mute; $("#gMute").setAttribute("aria-pressed", !S.mute); save(); if (!S.mute) beep([[880,1320,0,.09]]); };
  $("#gRings").onclick = () => { rings = !rings; $("#gRings").setAttribute("aria-pressed", rings); drawGame(); if (playing) $("#cv").focus({preventScroll:true}); };
  $("#gPause").onclick = () => setPause(!paused);
  $("#padAct").onpointerdown = e => { e.preventDefault(); pressed = true; tapKey(" "); }; $("#padFire").onpointerdown = e => { e.preventDefault(); fired = true; tapKey("f"); };
  [["#padAct", " "], ["#padFire", "f"]].forEach(([b, k]) => $(b).onpointerup = $(b).onpointerleave = $(b).onpointercancel = () => tapKey(k, true));
  $("#gSize").onclick = () => { setBig(!big); if (playing) $("#cv").focus({preventScroll:true}); };
  big = full = false; cover();
  $("#gPlay").onclick = () => { if (playing) { stopGame(); refresh(); } else if (performance.now() - overAt > 500) startGame(); };   // a key held at the end must not restart by accident
  $$("[data-d]").forEach(b => { b.onpointerdown = e => { e.preventDefault(); held["pad" + b.dataset.d] = b.dataset.d.split(",").map(Number); }; b.onpointerup = b.onpointerleave = b.onpointercancel = () => delete held["pad" + b.dataset.d]; });
  $("#cv").onclick = () => { if (!playing && performance.now() - overAt > 500) startGame(); };
  $("#cv").onkeydown = e => { if (!playing && (e.key === " " || e.key === "Enter")) { e.preventDefault(); e.stopPropagation(); if (!e.repeat && performance.now() - overAt > 500) startGame(); } };
  $("#cv").onblur = () => { Object.keys(held).forEach(k => { if (!k.startsWith("pad")) delete held[k]; }); keysDown.forEach(k => tapKey(k, true)); };   // a key held while the game loses focus counts as let go
  snap = JSON.stringify([G().cfg, G().rules]); undo = [];
  world = freshWorld(G().cfg); hudWas = {}; paused = false; ran = {}; tip = null;
  renderRule(); drawGame();
}
function openTab(k) {
  if (isFn(k) && !fnOf(G().cfg, k)) { if (!G().cfg.funcs.length) { folder = "funcs"; return drawTabs(); } k = G().cfg.funcs[0].id; }
  folder = null; stopGame(); const map = k === "map" || G().tab === "map"; G().tab = k; gameErr = null; picked = null; palOpen = false; save(); if (map) world = freshWorld(G().cfg); renderRule(); drawGame();
}
const isRule = k => k !== "set" && k !== "map", TAB = k => k === "set" ? "Settings" : k === "map" ? "Level" : ruleName(G().cfg, k);

/* ---------- My Game: the browser. Folders are on the left, and what is inside the open one is on the right. ---------- */
const FOLDERS = {game:"Game", events:"Events", funcs:"Functions", vars:"Variables"}, folderOf = k => !isRule(k) ? "game" : isFn(k) ? "funcs" : "events";
const icon = (d, line) => `<svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><path d="${d}" ${line ? 'fill="none" stroke="currentColor" stroke-width="2"' : 'fill="currentColor"'}/></svg>`;
const ICONS = {folder:icon("M1 3h5l2 2h7v9H1z"), set:icon("M1 4h9M14 4h1M1 12h2M7 12h8M12 2v4M5 10v4", true), map:icon("M1 1h6v6H1zM9 1h6v6H9zM1 9h6v6H1zM9 9h6v6H9z"), event:icon("M9 0L2 9h5l-1 7 8-10H8z"), func:icon("M12 2.500C9 1 8 3 7.600 5L6.400 12c-.4 2-1.400 3-3.400 2M4.500 7h6", true), plus:icon("M8 2v12M2 8h12", true)};
let folder = null, moreEvents = false;   // folder: the one being looked into. null means the folder that holds whatever is open
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
/* What starts a function, short enough for a tile. */
function startNote(g, f) {
  const own = [f.key && `${keyName(f.key)} key`, f.on && "event"].filter(Boolean), n = callers(g, f.id).length;
  return own.length ? own.join(" and ").replace(/^e/, "E") : n ? `Called by ${plural(n, "rule")}` : "Nothing starts it";
}
const callers = (g, id) => ruleKeys(g.cfg).filter(k => callsIn(g, k).includes(id));
function drawTabs() {
  const g = G(), box = $("#tabs"), at = folder || folderOf(g.tab), vs = g.cfg.vars, fs = g.cfg.funcs, board = isRule(g.tab);
  const rare = MORE.filter(k => g.rules[k].nodes.length < 2 && g.tab !== k), shown = EVENTS.filter(k => moreEvents || !rare.includes(k)), size = k => g.rules[k].nodes.length - 1;
  const tile = (k, kind, name, note, dim) => `<button class="tile k-${kind} ${dim ? "dim" : ""}" data-tab="${k}" ${g.tab === k ? 'aria-current="true"' : ""}><i>${ICONS[kind]}</i><span>${esc(name)}<small>${esc(note)}</small></span></button>`;
  const inside = {
    game:() => tile("set", "set", "Settings", "Title, player, look, variables") + tile("map", "map", "Level", g.cfg.rooms.length ? plural(g.cfg.rooms.length, "room") : "Rooms, walls, trigger boxes"),
    events:() => shown.map(k => tile(k, "event", RULES[k], size(k) ? plural(size(k), "block") : "Empty", !size(k))).join("") + (rare.length ? `<button class="tile add" id="moreEv" aria-expanded="${moreEvents}">${moreEvents ? "Show fewer events" : plural(rare.length, "more event")}</button>` : ""),
    funcs:() => fs.map(f => tile(f.id, "func", f.name, size(f.id) ? startNote(g, f) : "Empty", !size(f.id))).join("") + (fs.length < MAX_FUNCS ? `<button class="tile add" id="fnNew"><i>${ICONS.plus}</i><span>New function</span></button>` : `<p class="note">${MAX_FUNCS} functions is the limit.</p>`) + (board && fs.length ? '<p class="note tipdrag">Open one to change it, or drag it onto the canvas to call it.</p>' : ""),
    vars:() => vs.map(v => `<button class="tile t-${v.type}" data-vgo="${v.id}">${glyph(v.type)}<span>${esc(v.name)}<small>${TYPES[v.type].name}</small></span></button>`).join("") + (vs.length < MAX_VARS ? `<button class="tile add" id="varNew"><i>${ICONS.plus}</i><span>New variable</span></button>` : `<p class="note">${MAX_VARS} variables is the limit.</p>`) + (board && vs.length ? '<p class="note tipdrag">Open one to change it, or drag it onto the canvas to read it.</p>' : "")
  }[at]();
  const count = {game:"", events:EVENTS.filter(k => size(k)).length || "", funcs:fs.length || "", vars:vs.length || ""};
  const html = `<div class="cbf" role="group" aria-label="Folders">${Object.entries(FOLDERS).map(([k, t]) => `<button data-fo="${k}" aria-pressed="${at === k}">${ICONS.folder}<span>${t}</span><b>${count[k]}</b></button>`).join("")}</div><div class="cbi" role="group" aria-label="${FOLDERS[at]}">${inside}</div>`;
  if (box._h !== html) {
    const y = box._at === at && $(".cbi", box) ? $(".cbi", box).scrollTop : null; box._h = html; box._at = at; box.innerHTML = html;
    const list = $(".cbi", box), open = $("[aria-current]", box); if (y != null) list.scrollTop = y; if (open && (open.offsetTop < list.scrollTop || open.offsetTop + open.offsetHeight > list.scrollTop + list.clientHeight)) list.scrollTop = open.offsetTop - 8;
    $$("[data-fo]", box).forEach(b => b.onclick = () => { folder = b.dataset.fo; drawTabs(); $(`[data-fo="${folder}"]`).focus({preventScroll:true}); });
    $$("[data-tab]", box).forEach(b => { b.onclick = () => { if (justDragged) return; openTab(b.dataset.tab); focusTab(); }; if (isFn(b.dataset.tab)) dragOut(b, b.dataset.tab === "func" ? "call" : "call:" + b.dataset.tab); });
    $$("[data-vgo]", box).forEach(b => { b.onclick = () => { if (!justDragged) showVar(b.dataset.vgo); }; dragOut(b, "get:" + b.dataset.vgo); });
    if ($("#moreEv")) $("#moreEv").onclick = () => { moreEvents = !moreEvents; drawTabs(); $("#moreEv").focus({preventScroll:true}); };
    if ($("#fnNew")) $("#fnNew").onclick = () => newFunc();
    if ($("#varNew")) $("#varNew").onclick = () => { showVar(); $("#varAdd").click(); };
  }
  $("#fires").innerHTML = shown.filter(k => !rare.includes(k)).concat(fs.filter(f => isWired(g, f.id)).map(f => f.id)).map(k => `<span data-ev="${k}">${esc(TAB(k))}</span>`).join("");
  const mine = [...new Set(fs.filter(ownKey).map(f => f.key))].map(k => [k, fs.filter(f => ownKey(f) && f.key === k).map(f => f.name).join(" and ")]);
  $("#fnKeys").textContent = mine.map(([k, n]) => ` ${keyName(k)} runs ${n}.`).join("");
  $("#padFire").hidden = !isUsed(g, "fire") && g.rules.fire.nodes.length < 2 && !fs.some(f => f.key === "f");
  const pad = mine.filter(([k]) => k !== " " && k !== "f"); $("#padKeys").innerHTML = pad.map(([k, n]) => `<button class="btn" data-fk="${k}">${esc(n)}</button>`).join("");
  $$("[data-fk]").forEach(b => { b.onpointerdown = e => { e.preventDefault(); tapKey(b.dataset.fk); }; b.onpointerup = b.onpointerleave = b.onpointercancel = () => tapKey(b.dataset.fk, true); });
}
function focusTab() { const t = $(`[data-tab="${G().tab}"]`) || $("#fnNew") || $("[data-fo]"); if (t) t.focus({preventScroll:true}); }
/* Opens Settings at one variable, or at the whole list. */
function showVar(id) {
  setFull(false); openTab("set"); const f = $(id ? `[data-vn="${id}"]` : "#varAdd"); if (f) f.focus({preventScroll:true}); (id ? f.closest(".vrow") : $("#varH")).scrollIntoView({block:"center", behavior:"instant"});
}

/* ---------- My Game: making functions ---------- */
function newFunc() {
  const g = G(), f = cleanFunc({id:"fn" + g.next++, name:"New function"}, g.cfg.funcs); if (!f) return;
  g.cfg.funcs.push(f); g.rules[f.id] = blankRule(); gameEdited(); openTab(f.id); $("#fnName").focus({preventScroll:true}); $("#fnName").select();
}
function funcBar(g, id) {
  const f = fnOf(g.cfg, id), by = callers(g, id).filter(k => k !== id), opt = (v, t, on) => `<option value="${v}" ${on ? "selected" : ""}>${esc(t)}</option>`, thing = f.on && TOUCHED[f.on] ? "the " + LABEL[{shot:"enemy", ouch:"shot", defeat:"enemy"}[f.on] || f.on].toLowerCase() : "the player";
  const from = by.map(k => `<button class="link" data-vr="${k}">${esc(ruleName(g.cfg, k))}</button>`).join(" ");
  return `<section class="fnbar" aria-label="About this function"><label>Name<input class="txt" type="text" id="fnName" maxlength="20" value="${esc(f.name)}"></label>
    <label>Start on an event<select class="txt" id="fnOn">${opt("", "No event", !f.on)}${FN_EVENTS.map(k => opt(k, RULES[k], f.on === k)).join("")}</select></label>
    <label>Start on a key<select class="txt" id="fnKey">${opt("", "No key", !f.key)}${FN_KEYS.map(k => opt(k, keyName(k), f.key === k)).join("")}</select></label>
    ${f.key ? `<label>When<select class="txt" id="fnUp">${opt("", "It is pressed", !f.up)}${opt("1", "It is let go", f.up)}</select></label>` : ""}${f.key || f.on ? `<label>Number it gets<input class="txt" type="number" id="fnNum" min="-1000" max="1000" step="1" value="${f.num}"></label>` : ""}
    <button class="btn" id="fnDel" aria-label="Delete ${esc(f.name)}">Delete</button>
    <p class="note">${f.key || f.on ? `${esc(startsOn(g.cfg, id))}. Number is then ${show(f.num)}, and Object is ${f.key && f.on && thing !== "the player" ? `${thing} that was touched, or the player for the key` : thing + (thing === "the player" ? "" : f.on === "defeat" ? " that lost" : f.on === "shot" ? " that was hit" : " that was touched")}.${from ? ` Also called from: ${from}` : ""}` : from ? `Called from: ${from}. Each call hands over its own Number and Object.` : `Nothing starts this function yet. Choose an event or a key, or add Call ${esc(f.name)} to another rule.`}</p></section>`;
}
function bindFunc(g, id) {
  const f = fnOf(g.cfg, id), done = focus => { edited(); renderRule(); $(focus).focus({preventScroll:true}); };
  $("#fnName").onchange = e => { const n = varName(g.cfg.funcs, e.target.value.trim() || f.name, f); if (n === f.name) { e.target.value = n; return; } f.name = n; edited(); renderRule(); };
  $("#fnOn").onchange = e => { f.on = e.target.value; done("#fnOn"); }; $("#fnKey").onchange = e => { f.key = e.target.value; if (!f.key) f.up = false; done("#fnKey"); };
  if ($("#fnUp")) $("#fnUp").onchange = e => { f.up = !!e.target.value; done("#fnUp"); };
  if ($("#fnNum")) $("#fnNum").onchange = e => { f.num = e.target.value === "" ? f.num : Math.max(-1000, Math.min(1000, Math.round(+e.target.value))); done("#fnNum"); };
  $$(".fnbar [data-vr]").forEach(b => b.onclick = () => { openTab(b.dataset.vr); focusTab(); });
  $("#fnDel").onclick = () => {
    const by = callers(g, id).filter(k => k !== id).map(k => ruleName(g.cfg, k)); g.cfg.funcs = g.cfg.funcs.filter(x => x !== f); if (id === "func") g.rules.func = blankRule(); else delete g.rules[id];
    Object.values(g.rules).forEach(r => { const gone = r.nodes.filter(n => callee(n.b) === id).map(n => n.id); r.nodes = r.nodes.filter(n => !gone.includes(n.id)); r.wires = r.wires.filter(w => !w.split(">").some(q => gone.includes(q.split(".")[0]))); Object.keys(r.ops).filter(k => gone.includes(k.split(/[#$]/)[0])).forEach(k => delete r.ops[k]); });
    const next = g.cfg.funcs[0]; g.tab = next ? next.id : "coin"; folder = "funcs"; picked = null; views[id] = null; gameEdited(); save(); renderRule(); focusTab();
    say("", `${f.name} is deleted.`, by.length ? `Its Call blocks were removed from: ${by.join(", ")}. Select Undo to bring everything back.` : "Select Undo to bring it back.");
  };
}

function renderRule() {
  const g = G(); if (isFn(g.tab) && !fnOf(g.cfg, g.tab)) g.tab = g.cfg.funcs.length ? g.cfg.funcs[0].id : "coin";   // Undo can take the open function away
  const k = g.tab, fn = isFn(k); drawTabs();
  if (k === "map") { L = {nodes:[], cols:1}; D = {wires:[], ops:{}}; $("#rule").innerHTML = levelHtml(g); bindLevel(g); }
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
    const groups = paletteOf(g), first = groups.findIndex(([t]) => t === palAt), openAt = first < 0 ? groups.findIndex(([t]) => t.startsWith("Get")) : first;
    const blockBtn = b => { const d = defOf(b, g.cfg), v = d.vid && g.cfg.vars.find(x => x.id === d.vid); return `<button data-add="${b}" class="c-${catOf(d)}">${v ? `<span class="t-${v.type}">${glyph(v.type)}</span>` : ""}${b.startsWith("get:") ? "Get " : ""}${esc(d.title)}<small>${esc(d.does || d.info)}</small></button>`; };
    $("#rule").innerHTML = `${fn ? funcBar(g, k) : ""}<div class="kit"><button class="btn main" id="addBtn" aria-expanded="${palOpen}" aria-controls="pal">Add a block</button><button class="btn" id="undo">Undo</button><button class="btn" id="tidy">Tidy up</button><button class="link" id="clearRule">${fn ? "Clear the blocks" : "Clear this rule"}</button><span class="end"><button class="btn" id="fullPlay">Play</button><button class="btn" id="fullBtn">${full ? "Exit full screen" : "Full screen"}</button></span></div>
      <div class="frame">${boardHtml("edit")}<div class="palette" id="pal" ${palOpen ? "" : "hidden"}><label class="pfind">Find a block<input class="txt" type="search" id="palFind" autocomplete="off"></label>
        <div class="pcat" role="group" aria-label="Folders of blocks">${groups.map(([t, l], i) => `<button data-pc="${i}" aria-pressed="${i === openAt}">${ICONS.folder}<span>${t.split(":")[0]}</span><b>${l.length || ""}</b></button>`).join("")}</div>
        <div class="plist"><p class="note" id="palNone" hidden>No block has that name.</p>${groups.map(([t, l], i) => `<div data-pg="${i}" ${i === openAt ? "" : "hidden"}><h3>${t}</h3>${l.map(blockBtn).join("")}${t === "Your variables" && !l.length ? '<button class="btn" id="palVar">Make a variable</button>' : t === "Your functions" ? `${l.length ? "" : '<p class="note">A function cannot call itself, so there is nothing to call yet.</p>'}<button class="btn" id="palFn" ${g.cfg.funcs.length < MAX_FUNCS ? "" : "disabled"}>New function</button>` : ""}</div>`).join("")}</div></div></div>
      <details class="vcode" id="ruleCode" ${S.ruleCode ? "open" : ""}><summary>See this ${fn ? "function" : "rule"} in Unreal and Unity</summary><div id="ruleRows"></div></details>`;
    if (fn) bindFunc(g, k); if ($("#palFn")) $("#palFn").onclick = () => newFunc();
    $("#ruleCode").ontoggle = e => { if (!e.target.isConnected) return; S.ruleCode = e.target.open; save(); drawCode(); };
    if ($("#palVar")) $("#palVar").onclick = () => showVar();
    layOut(); bindBoard(); bindCanvas(k);
    $("#addBtn").onclick = () => { palOpen = !palOpen; $("#pal").hidden = !palOpen; $("#addBtn").setAttribute("aria-expanded", palOpen); seeCat(); };
    const seeCat = () => { const row = $(".pcat"), b = $("[aria-pressed=true]", row); if (b) row.scrollLeft += b.getBoundingClientRect().left - row.getBoundingClientRect().left - 8; };   // on a phone the folders slide sideways
    seeCat();
    /* A search looks in every folder. With nothing typed, one folder is open. */
    const showCat = q => { let n = 0; $$("[data-pg]").forEach(d => { const own = +d.dataset.pg === catAt; let any = false; $$("[data-add]", d).forEach(b => { b.hidden = !!q && !b.textContent.toLowerCase().includes(q); if (!b.hidden) { any = true; n++; } }); d.hidden = q ? !any : !own; }); $$("[data-pc]").forEach(b => b.setAttribute("aria-pressed", !q && +b.dataset.pc === catAt)); $("#palNone").hidden = !q || n > 0; $(".plist").scrollTop = 0; seeCat(); };
    let catAt = openAt; $("#palFind").oninput = e => showCat(e.target.value.trim().toLowerCase());
    $$("[data-pc]").forEach(b => b.onclick = () => { catAt = +b.dataset.pc; palAt = groups[catAt][0]; $("#palFind").value = ""; showCat(""); });
    $("#palFind").onkeydown = e => { const b = e.key === "Enter" && e.target.value.trim() && $("[data-pg]:not([hidden]) [data-add]:not([hidden])"); if (b) { e.preventDefault(); b.click(); } };
    $("#tidy").onclick = () => { tidy(); moved(); views[k] = null; renderRule(); $("#tidy").focus(); };
    $("#fullBtn").onclick = () => setFull(!full);
    $("#fullPlay").onclick = () => startGame();
    $("#clearRule").onclick = () => { g.rules[k] = blankRule(); D = g.rules[k]; edited(); renderRule(); };
    $$("[data-add]").forEach(b => { b.onclick = () => { if (!justDragged) addBlock(b.dataset.add); }; dragOut(b, b.dataset.add); });
    $$("[data-del]").forEach(b => b.onclick = () => { const id = b.dataset.del; D.nodes = D.nodes.filter(n => n.id !== id); D.wires = D.wires.filter(w => !w.split(">").some(r => r.startsWith(id + "."))); Object.keys(D.ops).filter(k => k.split(/[#$]/)[0] === id).forEach(k => delete D.ops[k]); picked = null; edited(); renderRule(); $("#addBtn").focus(); });
  }
  $("#undo").onclick = () => { if (!undo.length) return; stopGame(); const [cfg, rules] = JSON.parse(undo.pop()); Object.assign(g, {cfg, rules}); snap = JSON.stringify([cfg, rules]); gameErr = null; picked = null; save(); $("#gTitle").textContent = cfg.title; world = freshWorld(cfg); renderRule(); drawGame(); $("#undo").focus(); };
  refresh();
}

/* ---------- My Game: making variables, in Settings ---------- */
const VAR_IDEAS = [["Lives","int",3],["Has key","bool",false],["Boost","float",0.5],["Boss name","string","Grub"],["Last enemy","ref",null]];
const usesOf = (g, id) => ruleKeys(g.cfg).filter(k => g.rules[k].nodes.some(n => n.b && n.b.split(":")[1] === id));
function varsHtml(g) {
  const vs = g.cfg.vars, start = v => v.type === "ref" ? '<span class="note">Empty until a rule sets it</span>'
    : v.type === "bool" ? `<select class="txt" data-vs="${v.id}" aria-label="Starting value of ${esc(v.name)}">${["true","false"].map(b => `<option ${String(v.start) === b ? "selected" : ""}>${b}</option>`).join("")}</select>`
    : v.type === "string" ? `<input class="txt" type="text" maxlength="40" data-vs="${v.id}" aria-label="Starting value of ${esc(v.name)}" value="${esc(v.start)}">`
    : `<input class="txt" type="number" min="-1000" max="1000" step="${v.type === "float" ? .1 : 1}" data-vs="${v.id}" aria-label="Starting value of ${esc(v.name)}" value="${v.start}">`;
  return `<section class="myvars" aria-labelledby="varH"><h2 id="varH">Your variables</h2><p class="note">Add anything your game needs to remember. Each variable gets its own blocks, and you can use them in every rule.</p><p class="varmsg" id="varMsg" role="status"></p>
    ${vs.length ? `<div class="vrow vhead" aria-hidden="true"><span></span><span>Name</span><span>Type</span><span>Starting value</span><span>On screen</span><span></span></div>` : ""}
    ${vs.map(v => { const u = usesOf(g, v.id); return `<div class="vrow t-${v.type}" role="group" aria-label="${esc(v.name)}">${`<button class="tq" data-vh="${v.type}" title="What is ${v.type === "int" || v.type === "ref" ? "an" : "a"} ${TYPES[v.type].name}?" aria-label="What is ${v.type === "int" || v.type === "ref" ? "an" : "a"} ${TYPES[v.type].name}?">${glyph(v.type)}</button>`}
      <input class="txt" type="text" maxlength="20" data-vn="${v.id}" aria-label="Variable name" value="${esc(v.name)}">
      <select class="txt" data-vt="${v.id}" aria-label="Type of ${esc(v.name)}">${Object.keys(VAR_TYPES).map(t => `<option value="${t}" ${v.type === t ? "selected" : ""}>${TYPES[t].name}</option>`).join("")}</select>
      <span class="vstart">${start(v)}</span><label class="vshow"><input type="checkbox" data-vo="${v.id}" ${v.show ? "checked" : ""} aria-label="Show ${esc(v.name)} on screen"><span>On screen</span></label>
      <button class="btn" data-vd="${v.id}" aria-label="Delete ${esc(v.name)}">Delete</button>
      <p class="note vuse">${TYPES[v.type].name}: ${TYPES[v.type].is}. ${u.length ? "Used in: " + u.map(k => `<button class="link" data-vr="${k}">${esc(ruleName(g.cfg, k))}</button>`).join(" ") : "Not used in a rule yet."}</p></div>`; }).join("")}
    <div class="bar"><button class="btn main" id="varAdd" ${vs.length >= MAX_VARS ? "disabled" : ""}>Add a variable</button>${vs.length >= MAX_VARS ? `<span class="note">${MAX_VARS} is the limit.</span>` : `<span class="note">or try</span>${VAR_IDEAS.map(([n, t], i) => vs.some(v => v.name.toLowerCase() === n.toLowerCase()) ? "" : `<button class="btn idea t-${t}" data-vi="${i}">${glyph(t)}${n}</button>`).join("")}`}</div>
    ${vs.length ? `<details class="vcode" ${S.varCode ? "open" : ""}><summary>See these variables in Unity and Unreal</summary><div class="pair head"><div>Unreal Engine 5 variables</div><div>Unity C#</div></div><div class="pair"><div class="bp">${vs.map(v => `<div class="t-${v.type}">${glyph(v.type)}<span style="color:var(--ink)">${esc(ueLine(v, refKind(g, v.id)))}</span></div>`).join("")}</div><pre><code>${vs.map(v => esc(csLine(v, refKind(g, v.id)))).join("\n")}</code></pre></div></details>` : ""}</section>`;
}
function bindVars(g) {
  const vs = g.cfg.vars, get = id => vs.find(v => v.id === id);
  const done = (focus, title, text) => { edited(); world = freshWorld(g.cfg); renderRule(); drawGame(); const f = focus && $(focus); if (f) f.focus({preventScroll:true}); if (title) $("#varMsg").innerHTML = `<b>${esc(title)}</b> ${esc(text)}`; };
  const add = (name, type, start, show) => {
    const v = {id:"v" + g.next++, name:varName(vs, name), type, start, show:show !== false}; vs.push(v);
    done(`[data-vn="${v.id}"]`, `${v.name} is ready.`, `It is ${v.type === "int" || v.type === "ref" ? "an" : "a"} ${TYPES[v.type].name}. Open any rule and select Add a block. Its blocks are at the top.`); $(`[data-vn="${v.id}"]`).select();
  };
  $("#varAdd").onclick = () => add("My variable", "int", 0);
  $$("[data-vi]").forEach(b => b.onclick = () => add(...VAR_IDEAS[b.dataset.vi]));
  $$("[data-vh]").forEach(b => b.onclick = () => openGuide(b.dataset.vh));
  $$("[data-vr]").forEach(b => b.onclick = () => { openTab(b.dataset.vr); focusTab(); });
  $$("[data-vn]").forEach(i => i.onchange = () => { const v = get(i.dataset.vn), old = v.name; v.name = varName(vs, i.value, v); if (v.name === old) { i.value = old; return; } done(null, `${old} is now called ${v.name}.`, usesOf(g, v.id).length ? "Its blocks changed their names too, in every rule." : ""); });
  $$("[data-vo]").forEach(i => i.onchange = () => { get(i.dataset.vo).show = i.checked; done(`[data-vo="${i.dataset.vo}"]`); });
  $$("[data-vs]").forEach(i => i.onchange = () => { const v = get(i.dataset.vs); v.start = v.type === "bool" ? i.value === "true" : v.type === "string" ? i.value : convert(i.value === "" ? v.start : +i.value, v.type); done(`[data-vs="${v.id}"]`); });
  $$("[data-vt]").forEach(i => i.onchange = () => {
    const v = get(i.dataset.vt), was = v.start, old = v.type; v.type = i.value; v.start = convert(was, v.type);
    /* Change blocks only make sense for numbers. Wires stay, so learners can find and fix a type that no longer fits. */
    let cut = 0; if (!isNum(v.type)) Object.values(g.rules).forEach(r => r.nodes.filter(n => n.b === "add:" + v.id).forEach(n => { cut++; r.nodes = r.nodes.filter(x => x !== n); r.wires = r.wires.filter(w => !w.split(">").some(q => q.startsWith(n.id + "."))); }));
    const bad = misfits(g, v.id), told = v.type === "ref" ? "It starts empty, and a rule can put an object in it." : old === "ref" ? `It starts at ${show(v.start)}.` : show(was) === show(v.start) ? `The starting value is still ${show(was)}.` : `The starting value ${show(was)} became ${show(v.start)}.`;
    done(`[data-vt="${v.id}"]`, `${v.name} is now ${v.type === "int" || v.type === "ref" ? "an" : "a"} ${TYPES[v.type].name}.`, told + (cut ? ` ${cut === 1 ? "A Change block was" : cut + " Change blocks were"} removed, because only numbers can be added to.` : "") + (bad.length ? ` Check your wires in: ${bad.map(k => ruleName(g.cfg, k)).join(", ")}. The new type does not fit there.` : ""));
  });
  $$("[data-vd]").forEach(b => b.onclick = () => {
    const v = get(b.dataset.vd), u = usesOf(g, v.id); g.cfg.vars = vs.filter(x => x !== v);
    Object.values(g.rules).forEach(r => { const gone = r.nodes.filter(n => n.b && n.b.split(":")[1] === v.id).map(n => n.id); r.nodes = r.nodes.filter(n => !gone.includes(n.id)); r.wires = r.wires.filter(w => !w.split(">").some(q => gone.includes(q.split(".")[0]))); });
    done("#varAdd", `${v.name} is deleted.`, u.length ? `Its blocks were removed from: ${u.map(k => ruleName(g.cfg, k)).join(", ")}. Select Undo to bring everything back.` : "Select Undo to bring it back.");
  });
  const c = $(".myvars .vcode"); if (c) c.ontoggle = () => { S.varCode = c.open; save(); };
}
/* ---------- My Game: drawing the level ----------
   A room is kept as 96 letters (see MARKS). Painting changes letters, and the small view beside it is built from them. */
let atRoom = 1, brush = "#", atSquare = 0, stroke = null;
const BRUSH = {"#":["Wall","Blocks the player, enemies and shots"], c:["Coin","Fires Player touches a coin"], e:["Enemy","Has 20 HP and 10 Damage"], m:["Medkit","Fires Player touches a medkit"], k:["Key","Does nothing until a rule uses it"], d:["Door","Solid, until a rule removes it"], p:["Player start","One for each room"], x:["Exit","One for each room"], ".":["Eraser","Clears a square"]};
const MARK_ART = {
  "#":'<path d="M1 1h22v22H1z" fill="var(--w)"/><path d="M1 8.500h22M1 16h22M8 1v7.500M16 1v7.500M12 8.500V16M6 16v7M18 16v7" stroke="var(--card)" stroke-width="1.500"/>',
  c:'<circle cx="12" cy="12" r="7" fill="var(--gold)" stroke="var(--ink)" stroke-width="2"/>', e:'<path d="M12 2l3 4.500 5-1-1 5L23 12l-4 1.500 1 5-5-1L12 22l-3-4.500-5 1 1-5L1 12l4-1.500-1-5 5 1z" fill="var(--fire)" stroke="var(--ink)" stroke-width="1.500"/>',
  m:'<rect x="3" y="5" width="18" height="14" rx="2" fill="#fff" stroke="#16202e" stroke-width="2"/><path d="M12 8v8M8 12h8" stroke="#0b8a57" stroke-width="3"/>', k:'<circle cx="7.500" cy="12" r="4.500" fill="none" stroke="var(--gold)" stroke-width="3"/><path d="M12 12h10M18 12v4.500M21.500 12v3.500" stroke="var(--gold)" stroke-width="3" fill="none"/>',
  d:'<path d="M1 1h22v22H1z" fill="#8a5a2f"/><path d="M8.500 1v22M15.500 1v22" stroke="#5f3c1d" stroke-width="1.500"/><circle cx="12" cy="12" r="3" fill="#ffc42e"/>', p:'<path d="M6 21V10a6 6 0 0 1 12 0v11z" fill="var(--ref)"/><path d="M10 9h7v4h-7z" fill="var(--card)"/>', x:'<path d="M5 22V3h14v19" fill="var(--card)" stroke="var(--ink)" stroke-width="2.500"/><circle cx="15" cy="13" r="1.800" fill="var(--ink)"/>',
  ".":'<path d="M5 5l14 14M19 5L5 19" stroke="var(--muted)" stroke-width="2.500"/>'
};
const markSvg = c => `<svg viewBox="0 0 24 24" aria-hidden="true">${MARK_ART[c]}</svg>`;
const FIRST_ROOM = "............" + ".c......c..." + "....##......" + "p...#...e..x" + "....#......." + "....##..c..." + ".c.........." + "............";
const roomNow = g => atRoom = Math.max(1, Math.min(atRoom, g.cfg.rooms.length || 1));
const squareName = (i, c) => `X ${i % WIDE + .5}, Y ${Math.floor(i / WIDE) + .5}: ${c === "." ? "empty" : MARKS[c] === "player" ? "player start" : MARKS[c]}`;
const squareCls = (i, c) => ((i % WIDE + Math.floor(i / WIDE)) % 2 ? "o " : "") + (c === "#" ? "w" : ""), EXTRAS = ["coins","enemies","medkits"];
function levelHtml(g) {
  const rs = g.cfg.rooms, n = roomNow(g), r = rs[n - 1];
  if (!r) return `<section class="myvars first" aria-labelledby="lvH"><h2 id="lvH">Draw your own level</h2><p class="note">For now, this game is one open room, and everything lands at random. Draw it yourself to choose where the walls, coins, enemies, keys and doors go.</p>
    <div class="bar"><button class="btn main" id="mapNew">Draw the level</button></div><p class="note">Coins, Enemies and Medkits in Settings change to 0, so that only what you place appears. Undo brings them back.</p></section>${boxesHtml(g)}<div class="bar"><button class="btn" id="undo">Undo</button></div>`;
  const extra = EXTRAS.filter(k => g.cfg[k]);
  return `<section class="myvars first" aria-labelledby="lvH"><h2 id="lvH">Room ${n}</h2>
    <div class="bar rooms" role="group" aria-label="Rooms">${rs.map((_, i) => `<button class="btn" data-room="${i + 1}" aria-pressed="${i + 1 === n}">Room ${i + 1}</button>`).join("")}${rs.length < MAX_ROOMS ? '<button class="btn" id="mapAdd">Add a room</button>' : `<span class="note">${MAX_ROOMS} rooms is the limit.</span>`}</div>
    <div class="brushes" role="group" aria-label="What to place">${Object.entries(BRUSH).map(([c, [t, d]]) => `<button data-br="${esc(c)}" aria-pressed="${brush === c}" title="${esc(d)}">${markSvg(c)}<span>${t}</span></button>`).join("")}</div>
    <p class="note" id="brushSay">${esc(brushText())}</p>
    <div class="squares" id="squares" role="group" aria-label="Room ${n}, ${WIDE} squares wide and ${DEEP} deep. Use the arrow keys to move and Enter to place.">${[...r].map((c, i) => `<button data-sq="${i}" class="${squareCls(i, c)}" tabindex="${i === atSquare ? 0 : -1}" aria-label="${squareName(i, c)}">${c === "." ? "" : markSvg(c)}</button>`).join("")}</div>
    <p class="varmsg" id="mapMsg" role="status"></p>
    <div class="bar"><button class="btn main" id="mapPlay">Play from this room</button><button class="btn" id="undo">Undo</button><button class="btn" id="mapClear">Clear this room</button><button class="btn" id="mapDel">Delete this room</button></div>
    ${extra.length ? `<div class="bar extra"><span class="note">Settings also adds ${extra.map(k => `${g.cfg[k]} ${g.cfg[k] === 1 ? {coins:"coin", enemies:"enemy", medkits:"medkit"}[k] : k}`).join(", ").replace(/, ([^,]*)$/, " and $1")} to every room, at random.</span><button class="btn" id="mapOnly">Only use what I place</button></div>` : ""}</section>${boxesHtml(g)}`;
}
const brushText = () => `${BRUSH[brush][0]}: ${BRUSH[brush][1][0].toLowerCase() + BRUSH[brush][1].slice(1)}. ${"px".includes(brush) ? "Click a square to move it there." : brush === "." ? "Click or drag across the squares." : "Click or drag across the squares. Click the same thing again to remove it."}`;
/* Says whether the level can be finished. A learner can still play it either way. */
function mapSay(text) {
  const g = G(), box = $("#mapMsg"); if (!box) return;
  box.textContent = text || (wayOut(g, atRoom) ? "" : "Walls shut the player off from the exit. Leave a gap, or use a door.");
}
function bindLevel(g) {
  const rs = g.cfg.rooms, done = focus => { edited(); world = freshWorld(g.cfg); renderRule(); drawGame(); const f = focus && $(focus); if (f) f.focus({preventScroll:true}); };
  bindBoxes(g);
  if ($("#mapNew")) { $("#mapNew").onclick = () => { rs.push(cleanRoom(FIRST_ROOM)); EXTRAS.forEach(k => g.cfg[k] = 0); atRoom = 1; done("#squares [tabindex='0']"); }; return; }
  $$("[data-room]").forEach(b => b.onclick = () => { stopGame(); atRoom = +b.dataset.room; world = freshWorld(g.cfg); renderRule(); drawGame(); $(`[data-room="${atRoom}"]`).focus(); });
  if ($("#mapAdd")) $("#mapAdd").onclick = () => { rs.push(cleanRoom("")); atRoom = rs.length; done(`[data-room="${atRoom}"]`); mapSay(`Room ${atRoom} is ready. The player only gets here through Go to room, so add that block to a rule.`); };
  $("#mapPlay").onclick = () => startGame(atRoom);
  $("#mapClear").onclick = () => { rs[atRoom - 1] = cleanRoom(""); done("#mapClear"); };
  $("#mapDel").onclick = () => { rs.splice(atRoom - 1, 1); g.cfg.boxes = g.cfg.boxes.filter(b => (b.room || 1) !== atRoom || !rs.length).map(b => cleanBox(Object.assign({}, b, {room:Math.max(1, (b.room || 1) - ((b.room || 1) > atRoom ? 1 : 0))}))); done(rs.length ? "[data-room]" : "#mapNew"); };
  if ($("#mapOnly")) $("#mapOnly").onclick = () => { EXTRAS.forEach(k => g.cfg[k] = 0); done("#mapPlay"); };
  $$("[data-br]").forEach(b => b.onclick = () => { brush = b.dataset.br; $$("[data-br]").forEach(x => x.setAttribute("aria-pressed", x === b)); $("#brushSay").textContent = brushText(); });
  const box = $("#squares"), cell = i => $(`[data-sq="${i}"]`), draw = i => { const c = rs[atRoom - 1][i], b = cell(i); b.className = squareCls(i, c); b.innerHTML = c === "." ? "" : markSvg(c); b.setAttribute("aria-label", squareName(i, c)); };
  const paintAt = (i, c) => {
    const r = [...rs[atRoom - 1]], was = r[i]; if (was === c) return; let also = -1;
    if (was === "p" || was === "x") return mapSay(`${was === "p" ? "The player starts" : "The exit is"} there. Choose ${BRUSH[was][0]} and click another square to move it.`);
    if (c === "p" || c === "x") { also = r.indexOf(c); r[also] = "."; }
    else if (ROOM_MOST[c] && r.filter(x => x === c).length >= ROOM_MOST[c]) return mapSay(`${ROOM_MOST[c]} is the limit for one room.`);
    r[i] = c; rs[atRoom - 1] = r.join(""); draw(i); if (also >= 0) draw(also); world = freshWorld(g.cfg); drawGame(); mapSay();
  };
  const focusOn = i => { cell(atSquare).tabIndex = -1; atSquare = i; cell(i).tabIndex = 0; cell(i).focus({preventScroll:true}); };
  let was = null; const start = i => { stopGame(); const c = rs[atRoom - 1][i]; stroke = c === brush && c !== "p" && c !== "x" ? "." : brush; paintAt(i, stroke); };
  const end = () => { if (stroke === null) return; stroke = null; if (JSON.stringify([g.cfg, g.rules]) !== snap) { edited(); world = freshWorld(g.cfg); drawGame(); } };
  box.onpointerdown = e => { const b = e.target.closest("[data-sq]"); if (!b || e.button) return; e.preventDefault(); if (b.hasPointerCapture && b.hasPointerCapture(e.pointerId)) b.releasePointerCapture(e.pointerId); was = [e.clientX, e.clientY]; focusOn(+b.dataset.sq); start(+b.dataset.sq); addEventListener("pointerup", end, {once:true}); addEventListener("pointercancel", end, {once:true}); };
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
  const bs = g.cfg.boxes, num = (b, i, k, t) => `<label><span>${t}</span><input class="txt" type="number" data-bx="${i}.${k}" min="${BOX[k][0]}" max="${BOX[k][1]}" step="0.5" value="${b[k]}"></label>`;
  return `<section class="myvars" aria-labelledby="boxH"><h2 id="boxH">Your trigger boxes</h2><p class="note">A trigger box is an area that notices the player. The floor is ${WIDE} squares wide and ${DEEP} deep. X counts from the left and Y from the back, to the middle of the box.</p>
    ${bs.map((b, i) => (b.room || 1) !== atRoom ? `<p class="note">Box ${i + 1} is in room ${b.room || 1}.</p>` : `<div class="brow" role="group" aria-label="Trigger box ${i + 1}"><b>Box ${i + 1}</b>${num(b, i, "x", "X")}${num(b, i, "y", "Y")}${num(b, i, "w", "Width")}${num(b, i, "d", "Depth")}<label class="bsee"><input type="checkbox" data-bx="${i}.show" ${b.show ? "checked" : ""}><span>Visible</span></label><button class="btn" data-bd="${i}" aria-label="Delete trigger box ${i + 1}">Delete</button></div>`).join("")}
    <div class="bar"><button class="btn main" id="boxAdd" ${bs.length >= MAX_BOXES ? "disabled" : ""}>Add a trigger box</button>${bs.length >= MAX_BOXES ? `<span class="note">${MAX_BOXES} is the limit for one game.</span>` : ""}${bs.length ? '<button class="btn" id="boxRule">Open its rule</button>' : ""}<button class="btn" id="boxHelp">What is a trigger box?</button></div></section>`;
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
const paletteOf = g => [["Your variables", g.cfg.vars.flatMap(v => ["get:" + v.id, "set:" + v.id].concat(isNum(v.type) ? ["add:" + v.id] : []))], ["Your functions", g.cfg.funcs.filter(f => f.id !== g.tab).map(f => f.id === "func" ? "call" : "call:" + f.id)]].concat(PALETTE.filter(([t]) => t !== "Functions"));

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
    if (fresh.length < D.nodes.length || S.guest) tidy();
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
  undo.push(snap); if (undo.length > 40) undo.shift(); snap = now; save(); $("#undo").disabled = false;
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
      const from = [n.x, n.y], o = $("#board").getBoundingClientRect(), grip = [e.clientX - o.left - n.x, e.clientY - o.top - n.y];
      let m = null, tick = 0, was = 0;
      const follow = () => {
        const now = performance.now(), go = was ? Math.min(40, now - was) * .6 : 0; was = now;   // near an edge, the canvas scrolls along with the block
        const b = box.getBoundingClientRect(), push = (v, a, z) => v < a + 36 ? -go : v > z - 36 ? go : 0;
        box.scrollLeft += push(m.clientX, b.left, b.right); box.scrollTop += push(m.clientY, b.top, b.bottom);
        const q = $("#board").getBoundingClientRect(); place(n, m.clientX - q.left - grip[0], m.clientY - q.top - grip[1]); sizeBoard(); drawWires();
        tick = requestAnimationFrame(follow);
      };
      drag = {x:e.clientX, y:e.clientY, on:false, move:ev => { m = ev; if (!tick) { raise(n); el.classList.add("moving"); follow(); } },
        drop:ev => { cancelAnimationFrame(tick); el.classList.remove("moving"); if (ev) { m = ev; const q = $("#board").getBoundingClientRect(); place(n, ev.clientX - q.left - grip[0], ev.clientY - q.top - grip[1]); } else place(n, ...from); sizeBoard(); drawWires(); moved(); }};
    };
  });
  /* Drag the empty background to look around. Touch screens scroll it natively. */
  $("#board").onpointerdown = e => {
    if (e.button || e.pointerType === "touch" || e.target !== $("#board")) return;
    const x = box.scrollLeft, y = box.scrollTop; e.preventDefault();
    drag = {x:e.clientX, y:e.clientY, on:false, move:m => { box.classList.add("pan"); box.scrollLeft = x - m.clientX + e.clientX; box.scrollTop = y - m.clientY + e.clientY; }, drop:() => box.classList.remove("pan")};
  };
}
/* Scrolls the canvas, not the page, until a block can be seen. */
function reveal(el) {
  const b = $("#canvas"), pad = 20, left = palOpen && b.clientWidth > 700 ? $("#pal").offsetWidth : 0;
  b.scrollLeft = Math.min(el.offsetLeft - left - pad, Math.max(b.scrollLeft, el.offsetLeft + el.offsetWidth + pad - b.clientWidth));
  b.scrollTop = Math.min(el.offsetTop - pad, Math.max(b.scrollTop, el.offsetTop + el.offsetHeight + pad - b.clientHeight));
}
/* A block can also be dragged out of a folder and dropped where it is wanted. On a touch screen, dragging scrolls the list instead. */
function dragOut(el, b) {
  el.onpointerdown = e => {
    if (e.button || e.pointerType === "touch" || !$("#canvas") || !defOf(b, G().cfg) || callee(b) === G().tab) return;
    let ghost = null; if (el.hasPointerCapture && el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    drag = {x:e.clientX, y:e.clientY, on:false,
      move:m => { if (!ghost) { ghost = document.createElement("div"); ghost.className = "ghost c-" + catOf(defOf(b, G().cfg)); ghost.textContent = (b.startsWith("get:") ? "Get " : "") + defOf(b, G().cfg).title; document.body.append(ghost); } ghost.style.left = m.clientX + 6 + "px"; ghost.style.top = m.clientY + 6 + "px"; },
      drop:u => { if (ghost) ghost.remove(); const t = u && document.elementFromPoint(u.clientX, u.clientY); if (t && t.closest("#canvas")) addBlock(b, [u.clientX, u.clientY]); }};
  };
}
function addBlock(b, at) {
  if (D.nodes.length >= 24) return say("", "This rule is full.", "24 blocks is the limit for one rule. Delete one you do not need.");
  const box = $("#canvas"), id = "b" + G().next++, wide = box.clientWidth > 700, roomy = !!defOf(b, G().cfg).big, W = roomy ? 300 : 220, H = roomy ? 390 : 210;
  if (!wide) palOpen = false;
  const l = box.scrollLeft + (palOpen ? $("#pal").offsetWidth : 0) + 40, t = box.scrollTop + 30, right = Math.max(l, box.scrollLeft + box.clientWidth - W - 20);
  const free = (x, y) => D.nodes.every(n => { const e = boxOf(n); return x + W + 20 < n.x || x > n.x + e.offsetWidth + 20 || y + H + 10 < n.y || y > n.y + e.offsetHeight + 20; });
  const o = $("#board").getBoundingClientRect(); let spot = at ? [at[0] - o.left - 20, at[1] - o.top - 14] : null;   // where it was dropped, or the first gap in view, reading left to right and then down
  for (let y = t; !spot && y < t + 6000; y += 30) for (let x = l; !spot && x <= right; x += 30) if (free(x, y)) spot = [x, y];
  const [x, y] = (spot || [l, t]).map(snapTo);
  D.nodes.push({id, b, x, y}); if (defOf(b, G().cfg).pre) D.ops[id] = defOf(b, G().cfg).pre; edited(); renderRule();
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
  $("#gSize").textContent = big ? (S.guest && !S.guest.inside ? "Make it smaller" : playing ? "Watch the blocks" : "Back to the editor") : "Enlarge";
}
function setBig(v) { if (big === v) return; big = v; cover(); const b = $(full && $("#fullPlay") ? "#fullPlay" : "#gPlay"); if (!v && b) b.focus({preventScroll:true}); drawGame(); }
function setFull(v) { full = v; cover(); const b = $("#fullBtn"); if (b) { b.textContent = v ? "Exit full screen" : "Full screen"; b.focus({preventScroll:true}); } }
addEventListener("keydown", e => {
  if (e.key !== "Escape" || $("dialog[open]")) return;
  if (big) { stopGame(); refresh(); } else if (full && !picked && !drag) setFull(false);
}, true);

function gameEdited() {
  stopGame(); gameErr = null; ran = {}; tip = null; G().best = null; if (S.guest) S.guest.edited = true;   // a best score only counts for the rules it was set with
  undo.push(snap); if (undo.length > 40) undo.shift();
  snap = JSON.stringify([G().cfg, G().rules]);
}
function refreshGame() {
  met = S.guest ? [] : goalsMet(G());
  const next = met.indexOf(false);
  showRan(); refreshPins(gameErr || (tip && tip.ev === G().tab ? {node:tip.id, wires:[], fail:{at:tip.pin || tip.id}} : null));
  $("#undo").disabled = !undo.length;
  if (gameErr) say("stop", `${nodeIn(L, gameErr.node).title}: this is where it went off course`, gameErr.fail.why);
  else if (picked) sayPicked("");
  else if (playing) say("", "Your game is running.", "Each rule lights up when it runs. Pause to look at the values, or change them.");
  else if (tip) say("stop", tip.title, tip.text, tip.ev === G().tab ? null : ["Show me", () => openTab(tip.ev)]);
  else if (S.guest) { const a = guestInfo(), v = a && G().cfg.vars[0]; say("", S.guest.edited ? "You have changed this game." : a ? `${a.runs} runs this game.` : "Each event has its own rule.", S.guest.edited ? "Play it and see what happened. Reset this game returns it to how it was." : v ? `It is ${/^[IO]/.test(TYPES[v.type].name) ? "an" : "a"} ${TYPES[v.type].name}. Open the rules and look for the blocks that read it and change it.` : "Open the rules and follow the white wires from each event."); }
  else if (next < 0) say("win", "Every goal and challenge is met. Now make it yours.", "Try one: " + IDEAS[G().next % IDEAS.length]);
  else say("", `${next < MAIN_GOALS ? `Goal ${next + 1}` : `${next === MAIN_GOALS ? `All ${MAIN_GOALS} goals are met. ` : ""}Challenge ${next - MAIN_GOALS + 1}`}: ${GOALS[next].title}`, GOALS[next].text);
  S.guest ? drawTries() : drawGoals(next); drawHud(); drawCode();
}
const MAIN_GOALS = GOALS.filter(o => !o.more).length;   // the rest are challenges
let goalShown = null, goalHint = {}, goalGroup = null;   // goalGroup: the set of goals that is open. null follows the next one
function drawGoals(next) {
  const openI = goalShown ?? next, kinds = [["The basics", o => !o.more], ["Challenges", o => o.more === true], ["Chapter 2 challenges", o => o.more === 2]], groupOf = i => i < 0 ? -1 : kinds.findIndex(([, is]) => is(GOALS[i])), openG = goalGroup ?? Math.max(0, groupOf(next));
  const item = (o, i) => `<li class="${met[i] ? "ok" : ""}"><button data-g="${i}" aria-expanded="${openI === i}">${esc(o.title)}</button>${met[i] ? '<span class="vh"> (met)</span>' : ""}${openI === i ? `<div class="more"><p>${esc(o.text)}</p>${!met[i] && o.tell && o.tell(G()) ? `<p style="margin-top:6px">${esc(o.tell(G()))}</p>` : ""}${goalHint[i] ? `<p style="margin-top:6px"><b>Hint:</b> ${esc(o.hint)}</p>` : ""}<button class="btn" data-go="${o.rule}">${isFn(o.rule) ? "Open Functions" : isRule(o.rule) ? "Open the rule" : "Open " + TAB(o.rule)}</button>${goalHint[i] ? "" : `<button class="btn" data-hint="${i}">Hint</button>`}</div>` : ""}</li>`;
  $("#goals").innerHTML = kinds.map(([name, is], k) => { const mine = GOALS.map((o, i) => [o, i]).filter(([o]) => is(o)); return `<li class="gsub"><button data-gg="${k}" aria-expanded="${openG === k}">${name}<small>${mine.filter(([, i]) => met[i]).length} of ${mine.length}</small></button></li>${openG === k ? mine.map(([o, i]) => item(o, i)).join("") : ""}`; }).join("");
  $$("[data-gg]").forEach(b => b.onclick = () => { const k = +b.dataset.gg; goalGroup = openG === k ? -1 : k; drawGoals(next); $(`[data-gg="${k}"]`).focus(); });
  $$("[data-g]").forEach(b => b.onclick = () => { const i = +b.dataset.g; goalShown = openI === i ? -1 : i; drawGoals(next); $(`[data-g="${i}"]`).focus(); });
  $$("[data-go]").forEach(b => b.onclick = () => { const k = b.dataset.go; openTab(k); if (k === "set") $("#varAdd").focus(); else focusTab(); });
  $$("[data-hint]").forEach(b => b.onclick = () => { goalHint[b.dataset.hint] = true; drawGoals(next); });
}

/* ---------- My Game: feedback ----------
   Compares the game before and after each event, so learners see and hear what their own rules changed. */
const FX = {bits:[], words:[], shake:0, flash:0, pop:0, room:0};
const clearFx = () => Object.assign(FX, {bits:[], words:[], shake:0, flash:0, pop:0, room:0});
const freshWorld = cfg => { clearFx(); return makeWorld(cfg, S.at === "game" && G().tab === "map" ? roomNow(G()) : 1); };
const calm = matchMedia("(prefers-reduced-motion: reduce)");
let audio = null;
function beep(notes, type) {
  if (S.mute) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === "suspended") audio.resume();
    notes.forEach(([f0, f1, at, len]) => {
      const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + at;
      o.type = type || "sine"; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.07, t + .006); g.gain.linearRampToValueAtTime(0, t + len);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len + .02);
    });
  } catch (e) { S.mute = true; }
}
/* What Play sound can play: [start pitch, end pitch, delay, length] for each note. */
const SOUNDS = {coin:[[[880,1320,0,.09]]], laser:[[[980,220,0,.14]],"square"], hit:[[[220,90,0,.12]],"square"], power:[[[440,440,0,.08],[660,660,.08,.08],[880,880,.16,.16]],"triangle"], door:[[[160,240,0,.12],[240,320,.12,.16]],"triangle"], alarm:[[[700,700,0,.12],[520,520,.14,.12],[700,700,.28,.12]],"square"], low:[[[120,50,0,.25]]]};
const look = w => ({room:w.room, hps:new Map(w.things.filter(t => t.k === "enemy").map(t => [t, t.comps.Health.hp])), vars:{...w.vars}, jumps:w.jumps || 0, score:w.score, hp:w.hp, over:w.over, msg:w.msgT, things:w.things.slice(), on:[w.player, ...w.things].map(t => Object.values(t.comps).map(c => c.on).join() + t.size + t.mind + t.damage + t.tint).join()});
const dust = (x, y, c, n) => { if (!calm.matches && FX.bits.length < 160) for (let i = 0; i < n; i++) { const d = Math.random() * 6.28, v = 30 + Math.random() * 60; FX.bits.push({x, y, y0:y, vx:Math.cos(d) * v, vy:Math.sin(d) * v, t:.3, c}); } };
/* quiet: the Every frame rule, which would otherwise fill the screen with words sixty times a second. */
function react(a, w, quiet) {
  const own = w.heard.splice(0); own.forEach(n => beep(...SOUNDS[n])); if (w.shook) { if (!calm.matches) FX.shake = Math.max(FX.shake, w.shook * .11); w.shook = 0; }
  if (w.room !== a.room) { clearFx(); FX.room = 1.3; hudWas = {}; if (get3D()) get3D().reset(); if (!own.length) beep(...SOUNDS.door); return; }
  const p = w.player, k = Object.assign({key:"#ffc42e", door:"#9a6233"}, LOOKS[G().cfg.look] || LOOKS.ink), burst = (x, y, c, n) => { if (!calm.matches && FX.bits.length < 160) for (let i = 0; i < n; i++) { const d = Math.random() * 6.28, v = 40 + Math.random() * 90; FX.bits.push({x, y, y0:y, vx:Math.cos(d) * v, vy:Math.sin(d) * v, t:.5, c}); } };
  const word = (s, dy, at = p, tag) => { if (quiet) return; if (tag) FX.words = FX.words.filter(o => o.tag !== tag); if (FX.words.length < 12) FX.words.push({s, x:at.x, y:at.y - 24 - dy, y0:at.y, t:.8, tag}); };
  const plus = n => (n > 0 ? "+" : "") + show(n), ds = w.score - a.score, dh = w.hp - a.hp; let struck = false;
  a.hps.forEach((hp, t) => { const d = t.comps.Health.hp - hp; if (d) { word(plus(d), 0, t); struck = struck || d < 0; } });
  if (ds) word(plus(ds), 0);
  if (dh && !quiet) { word(plus(dh) + " HP", ds ? 16 : 0); FX.flash = .25; if (dh < 0 && !calm.matches) FX.shake = Math.max(FX.shake, .22); }
  const told = G().cfg.vars.filter(v => v.show && w.vars[v.id] !== a.vars[v.id]);
  told.slice(0, 3).forEach((v, i) => word(isNum(v.type) ? `${plus(Math.round((w.vars[v.id] - a.vars[v.id]) * 1000) / 1000)} ${v.name}` : `${v.name}: ${v.type === "string" ? w.vars[v.id] : show(w.vars[v.id])}`, (i + (ds ? 1 : 0) + (dh ? 1 : 0)) * 16, p, isNum(v.type) ? null : v.id));
  a.things.filter(t => !w.things.includes(t)).slice(0, 8).forEach(t => burst(t.x, t.y, k[t.k] || "#fff", 10));
  w.things.filter(t => t.k !== "shot" && !a.things.includes(t)).slice(0, 8).forEach(t => burst(t.x, t.y, k.ink, 6));
  if (w.over && !a.over) { FX.pop = .35; if (w.over === "win") { burst(240, 150, k.coin, 40); beep([[523,523,0,.14],[659,659,.12,.14],[784,784,.24,.3]], "triangle"); } else beep([[330,220,0,.2],[220,110,.18,.4]], "triangle"); }
  else if (own.length || quiet) return;
  else if (dh < 0) beep([[200,90,0,.16]], "square");
  else if (struck) beep(...SOUNDS.hit);
  else if (dh > 0) beep([[440,880,0,.18]]);
  else if (ds || a.things.some(t => !w.things.includes(t))) { const v = .94 + Math.random() * .12; beep([[880 * v,1320 * v,0,.09]]); }
  else if (w.things.length > a.things.length) w.things[w.things.length - 1].k === "shot" ? beep([[760,300,0,.08]], "triangle") : beep([[260,520,0,.12]]);
  else if (look(w).on !== a.on) beep([[600,400,0,.08]]);
  else if ((w.jumps || 0) !== a.jumps) beep([[300,620,0,.13]]);
  else if (told.length) beep([[700,900,0,.07]]);
}
function stepFx(dt) {
  FX.shake = Math.max(0, FX.shake - dt); FX.flash = Math.max(0, FX.flash - dt); FX.pop = Math.max(0, FX.pop - dt); FX.room = Math.max(0, FX.room - dt);
  FX.bits.forEach(b => { b.t -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 120 * dt; }); FX.bits = FX.bits.filter(b => b.t > 0);
  FX.words.forEach(b => { b.t -= dt; b.y -= 34 * dt; }); FX.words = FX.words.filter(b => b.t > 0);
}
const fxBusy = () => FX.bits.length || FX.words.length || FX.shake || FX.flash || FX.pop;
/* Lets the last burst finish after a win or KO. */
function settle(t) { if (playing || S.at !== "game" || !world) return; stepFx(Math.min(.05, Math.max(0, (t - last) / 1000))); last = t; drawGame(); if (fxBusy()) requestAnimationFrame(settle); }

