"use strict";
// Where learners make sounds, colours, models and animations of their own for My Game.
/* ---------- My Game: sounds, colours, models and animations ----------
   The screens where learners make their own things to see and hear. What they make is checked in game-rules.js (see tidyArt and cleanFile), and drawn in play.js. */
/* ---- sounds that are recorded or come from a file ---- */
const roomNote = g => { const n = fileUsed(g.cfg); return n ? `${show(Math.round(n * 10) / 10)} of ${FILE_ALL} seconds are used in this game.` : ""; };
function fileRow(g, o) {
  const all = Math.floor(fileLen(o) * 100) / 100, slide = (k, label, lo, hi, step, say) => `<label>${label}<output>${say}</output><input type="range" data-fk="${k}" data-fi="${o.id}" min="${lo}" max="${hi}" step="${step}" value="${o[k]}"></label>`, tick = (k, label) => `<label class="ck"><input type="checkbox" data-fk="${k}" data-fi="${o.id}" ${o[k] ? "checked" : ""}>${label}</label>`;
  return `<div class="srow frow" role="group" aria-label="${esc(o.name)}"><label>Name<input class="txt" type="text" maxlength="20" data-sk="name" data-si="${o.id}" value="${esc(o.name)}"></label><canvas class="wave" data-fw="${o.id}" width="1200" height="150" role="img" aria-label="The shape of ${esc(o.name)}. The part that is heard is ${show(Math.round((o.b - o.a) * 100) / 100)} seconds long."></canvas>
    ${slide("a", "Starts at", 0, all, .01, o.a + " s")}${slide("b", "Stops at", 0, all, .01, o.b + " s")}${slide("rate", "Speed and pitch", .5, 2, .05, "\u00d7 " + o.rate)}${slide("vol", "Volume", .1, 2, .1, "\u00d7 " + o.vol)}
    <div class="cks">${tick("fade", "Fades out")}${tick("rev", "Backwards")}</div>
    <div class="bar"><button class="btn main" data-sp="${o.id}" aria-label="Play ${esc(o.name)}">Play</button><button class="btn" data-ft="${o.id}" aria-label="Cut off the quiet ends of ${esc(o.name)}">Trim the silence</button><button class="btn" data-sw="${o.id}" aria-label="Save ${esc(o.name)} as a WAV file">Save as WAV</button><button class="btn" data-sd="${o.id}" aria-label="Delete ${esc(o.name)}">Delete</button></div>${usedIn(g, o.id, "Not used yet. Add a Play Sound 2D node to an event, and choose it there.")}</div>`;
}
function drawWave(cv, o) {
  const x = cv.getContext("2d"), d = rawOf(o), css = getComputedStyle(document.documentElement), W = cv.width, H = cv.height, all = d.length / FILE_RATE; x.clearRect(0, 0, W, H); x.fillStyle = css.getPropertyValue("--board"); x.fillRect(0, 0, W, H);
  x.fillStyle = css.getPropertyValue("--paper"); x.fillRect(o.a / all * W, 0, (o.b - o.a) / all * W, H); const cut = samplesOf(o), n = Math.round((o.b - o.a) / all * W / 4);
  for (let i = 0; i < W / 4; i++) { let top = 0; for (let j = Math.floor(i * 4 / W * d.length); j < (i + 1) * 4 / W * d.length; j++) top = Math.max(top, Math.abs(d[j] || 0)); x.fillStyle = css.getPropertyValue("--line"); x.fillRect(i * 4, H / 2 - top * H * .46, 3, Math.max(2, top * H * .92)); }
  for (let i = 0; i < n; i++) { let top = 0; for (let j = Math.floor(i / n * cut.length); j < (i + 1) / n * cut.length; j++) top = Math.max(top, Math.abs(cut[j] || 0)); top = Math.min(1, top * o.vol); x.fillStyle = css.getPropertyValue("--ink"); x.fillRect(Math.round(o.a / all * W / 4) * 4 + i * 4, H / 2 - top * H * .46, 3, Math.max(2, top * H * .92)); }
}
/* Where the first and the last loud sample are, in seconds, with a little left on each side. */
function loudPart(d) { let top = 0; d.forEach(v => top = Math.max(top, Math.abs(v))); const on = v => Math.abs(v) > Math.max(.02, top * .08); let a = d.findIndex(on), b = d.length - 1; if (a < 0) return [0, d.length / FILE_RATE]; while (b > a && !on(d[b])) b--; return [Math.max(0, a / FILE_RATE - .02), Math.min(d.length, b + 1) / FILE_RATE + .04]; }
let taking = null;   // the recording that is going on
function bindFiles(g, done, tell) {
  const get = id => soundsOf(g.cfg).find(o => o.id === id); $$("[data-fw]").forEach(cv => drawWave(cv, get(cv.dataset.fw)));
  $$("[data-fk]").forEach(i => { const k = i.dataset.fk, o = get(i.dataset.fi), said = {a:v => v + " s", b:v => v + " s", rate:v => "\u00d7 " + v, vol:v => "\u00d7 " + v}[k], put = () => { if (i.type === "checkbox") o[k] = i.checked; else { let v = +i.value; if (k === "a") v = Math.min(v, o.b - .05); if (k === "b") v = Math.max(v, o.a + .05); o[k] = Math.round(v * 100) / 100; i.value = o[k]; $("output", i.parentNode).textContent = said(o[k]); } drawWave($(`[data-fw="${o.id}"]`), o); }; if (i.type === "range") i.oninput = put; i.onchange = () => { put(); edited(); sfx(o.id, {cfg:g.cfg}); }; });
  $$("[data-ft]").forEach(b => b.onclick = () => { const o = get(b.dataset.ft), [x, y] = loudPart(rawOf(o)), all = Math.floor(fileLen(o) * 100) / 100; o.a = Math.round(x * 100) / 100; o.b = Math.min(all, Math.max(o.a + .05, Math.round(y * 100) / 100)); done(`[data-ft="${o.id}"]`, `${o.name} is trimmed.`, `It is ${show(Math.round((o.b - o.a) * 100) / 100)} seconds long now.`); sfx(o.id, {cfg:g.cfg}); });
  /* Takes any sound that the browser can read, and keeps the first few seconds from where it gets loud. */
  const keep = async (blob, name) => {
    const left = FILE_ALL - fileUsed(g.cfg); if (left < .2) return tell("There is no room for another recorded sound.", `A game can hold ${FILE_ALL} seconds of them. Delete one first.`); let d;
    try { const ctx = new OfflineAudioContext(1, 1, 44100), b = await ctx.decodeAudioData(await blob.arrayBuffer()), secs = Math.min(b.duration, 120), off = new OfflineAudioContext(1, Math.max(1, Math.ceil(secs * FILE_RATE)), FILE_RATE), src = off.createBufferSource(); src.buffer = b; src.connect(off.destination); src.start(); d = (await off.startRendering()).getChannelData(0); } catch (e) { return tell("That sound could not be read.", "Use an MP3, WAV, OGG or M4A file."); }
    if (S.at !== "game" || G() !== g || g.tab !== "snd") return; const [from] = loudPart(d), most = Math.min(FILE_MOST, left), was = d.length / FILE_RATE; d = d.slice(Math.floor(from * FILE_RATE), Math.floor((from + most) * FILE_RATE)); let top = 0; d.forEach(v => top = Math.max(top, Math.abs(v))); if (top < .004 || d.length < 400) return tell("That was silent.", "Check that the microphone is on, then try again."); d = d.map(v => v / top * .9);
    const l = g.cfg.sounds = g.cfg.sounds || [], id = Array.from({length:MAX_SOUNDS}, (_, i) => "sn" + (i + 1)).find(k => !get(k)), [a, b] = loudPart(d), o = cleanFile({id, name, data:packSound(d), a, b, rate:1, vol:1}, l); if (!id || !o) return tell("There is no room for that sound.", "Delete one first."); l.push(o); l.sort((x, y) => x.id < y.id ? -1 : 1);
    done(`[data-sk="name"][data-si="${id}"]`, `${o.name} is ready.`, was - from > most + .1 ? `Only the first ${show(Math.round(most * 10) / 10)} seconds were kept, so that your game stays small.` : "Change it here. It is now in the menu on Play Sound 2D."); sfx(id, {cfg:g.cfg});
  };
  $("#sndFile").onclick = () => $("#sndPick").click(); $("#sndPick").onchange = e => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; if (f.size > 3e7) return tell("That file is too big.", "Choose one under 30 MB."); keep(f, plainText(f.name.replace(/\.\w+$/, ""), 20) || "My sound"); };
  $("#sndRec").onclick = async () => {
    if (taking) return taking.stop(); if (!navigator.mediaDevices || !window.MediaRecorder) return tell("This browser does not let the page use a microphone.", "Use a sound file instead."); let live;
    try { live = await navigator.mediaDevices.getUserMedia({audio:true}); } catch (e) { return tell("The page could not use a microphone.", "Allow it if your browser asks, or use a sound file."); }
    const btn = $("#sndRec"), end = () => live.getTracks().forEach(t => t.stop()); if (!btn) return end(); quietAll(); const bits = [], r = new MediaRecorder(live), t0 = performance.now(); taking = r; r.ondataavailable = e => bits.push(e.data); r.onstop = () => { taking = null; end(); if ($("#sndRec")) { $("#sndRec").textContent = "Record a sound"; keep(new Blob(bits, {type:r.mimeType}), "My recording"); } };
    r.start(); btn.focus(); const tick = () => { if (taking !== r) return; const n = (performance.now() - t0) / 1000; if (n > FILE_MOST + .4 || !btn.isConnected) return r.stop(); btn.textContent = `Stop recording (${Math.max(0, FILE_MOST - n).toFixed(1)} s left)`; setTimeout(tick, 100); }; tell("Recording.", "Make your sound now."); tick();
  };
}

/* ---------- My Game: the Colours page ----------
   A learner's own colours are kept in cfg.mats, and cfg.wear says which of them the level uses. */
const toHsv = ([r, g, b]) => { const hi = Math.max(r, g, b), d = hi - Math.min(r, g, b), h = !d ? 0 : hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4; return [Math.round(h * 60) % 360, Math.round(hi ? d / hi * 100 : 0), Math.round(hi * 100)]; };
const hexOf = c => "#" + c.map(v => Math.round(Math.max(0, Math.min(1, v)) * 255).toString(16).padStart(2, "0")).join(""), fromHsv = ([h, s, v]) => hexOf([5, 3, 1].map(n => { const k = (n + h / 60) % 6; return v / 100 * (1 - s / 100 * Math.max(0, Math.min(k, 4 - k, 1))); }));
const COLOUR_IDEAS = [["Lava","#ff5a1f","glow"],["Ice","#a8e4ff","shiny"],["Moss","#5f8a3c","plain"],["Gold","#ffc02e","shiny"],["Slate","#46536b","plain"],["Neon pink","#ff4fb0","glow"]];
const wearIs = (g, k) => (g.cfg.wear || {})[k] || "";
/* Everything that uses one of the learner's colours, as [what it is called, the page to open]. */
function usesColour(g, id) {
  const l = Object.keys(WEAR).filter(k => wearIs(g, k) === id).map(k => [WEAR[k], ""]); objsOf(g.cfg).forEach(o => { if (o.tint === id && o.shape !== "own" || o.shape === "own" && o.model && o.model.parts.some(p => p.tint === id)) l.push([o.name, o.id]); });
  ruleKeys(g.cfg).forEach(k => { if (g.rules[k].nodes.some(n => n.b === "tint" && g.rules[k].ops[n.id] === id)) l.push([ruleName(g.cfg, k), k]); }); return l;
}
/* Which things would be hard to see on the floor, as it is now. */
function lostOnFloor(g) { const k = lookOf(g.cfg.look, g.cfg), a = rgb(k.bg), far = h => { const b = rgb(h); return Math.hypot((a[0] - b[0]) * .55, (a[1] - b[1]) * .77, (a[2] - b[2]) * .34) + Math.abs(lightOf(k.bg) - lightOf(h)); }; return ["wall", "player", "enemy", "coin"].filter(n => (wearIs(g, n) || wearIs(g, "floor")) && far(k[n]) < .2).map(n => WEAR[n]); }
const threeOf = hex => rgb(hex).map(v => v.toFixed(2)).join(", ");
function colourPicture(cv, m) { const N = cv.width * 2, r = softPicture([{m:SAME, geo:partGeo({kind:"ball", size:[30, 30, 30], tint:m.id}, {mats:[m]})}], N, N, eyeOf(20, 24, N / 33, N / 2, N / 2)), x = cv.getContext("2d"); x.clearRect(0, 0, cv.width, cv.height); x.imageSmoothingQuality = "high"; x.drawImage(r.cv, 0, 0, cv.width, cv.height); }
function coloursHtml(g) {
  const l = matsOf(g.cfg), lost = lostOnFloor(g), slide = (m, k, label, hi, v, unit) => `<label>${label}<output>${v}${unit}</output><input type="range" data-ck="${k}" data-ci="${m.id}" min="0" max="${hi}" value="${v}"></label>`;
  const code = m => { const c = rgb(m.hex).map(v => (Math.round(v * 100) / 100)), f = c.map(v => v + "f").join(", "); return `<div class="pair"><div class="bp"><b>M_${esc(m.name.replace(/[^\w]/g, "") || "Colour")}, a Material</b><div>${m.fx === "glow" ? "Emissive Color" : "Base Color"}: R ${c[0]}, G ${c[1]}, B ${c[2]}</div><div>Roughness: ${m.fx === "shiny" ? .15 : .8}</div></div><pre><code>${esc(`// ${m.name}, a Material\nmaterial.color = new Color(${f});${m.fx === "glow" ? `\nmaterial.EnableKeyword("_EMISSION");\nmaterial.SetColor("_EmissionColor", new Color(${f}));` : `\nmaterial.SetFloat("_Smoothness", ${m.fx === "shiny" ? "0.85f" : "0.2f"});`}`)}</code></pre></div>`; };
  return `<section class="snds cols" aria-labelledby="colH"><h2 id="colH">Your colours</h2><p class="note">Make up to ${MAX_MATS} colours. Each one joins the colour menus on your classes, on the parts of your models and on the Set Material node. In Unreal and Unity, this is called a Material. <button class="link" id="colHelp">What is a material?</button></p><p class="varmsg" id="varMsg" role="status"></p>
    ${l.map(m => { const [h, s, v] = toHsv(rgb(m.hex)), u = usesColour(g, m.id); return `<div class="srow crow" role="group" aria-label="${esc(m.name)}"><canvas width="84" height="84" data-cp="${m.id}" aria-hidden="true"></canvas><label>Name<input class="txt" type="text" maxlength="20" data-ck="name" data-ci="${m.id}" value="${esc(m.name)}"></label>
      <label>Any colour<input class="pickc" type="color" data-ck="hex" data-ci="${m.id}" value="${m.hex}"></label><label>Finish<select class="txt" data-ck="fx" data-ci="${m.id}">${Object.entries(FINISHES).map(([k, t]) => `<option value="${k}" ${m.fx === k ? "selected" : ""}>${t}</option>`).join("")}</select></label>
      ${slide(m, "h", "Hue", 359, h, "\u00b0")}${slide(m, "s", "Strength", 100, s, "%")}${slide(m, "v", "Brightness", 100, v, "%")}
      <div class="bar"><button class="btn" data-cc="${m.id}" aria-label="Copy ${esc(m.name)}" ${l.length < MAX_MATS ? "" : "disabled"}>Copy</button><button class="btn" data-cd="${m.id}" aria-label="Delete ${esc(m.name)}">Delete</button></div>
      <p class="note vuse">Red, green and blue as Floats: <b data-cf="${m.id}">${threeOf(m.hex)}</b>. ${u.length ? "Used by: " + u.map(([t, k]) => k ? `<button class="link" data-vr="${k}">${esc(t)}</button>` : esc(t)).join(" ") : "Not used yet."}</p></div>`; }).join("")}
    <div class="bar"><button class="btn ${l.length ? "" : "main"}" id="colAdd" ${l.length >= MAX_MATS ? "disabled" : ""}>Add a colour</button>${l.length >= MAX_MATS ? `<span class="note">${MAX_MATS} is the limit.</span>` : `<span class="note">or try</span>${COLOUR_IDEAS.map(([n, hex], i) => l.some(o => o.name === n) ? "" : `<button class="btn idea" data-cn="${i}"><i class="dot" style="background:${hex}"></i>${n}</button>`).join("")}`}</div>
    ${l.length ? `<h2>Where they go in the level</h2><p class="note">The rest of the level keeps the colours of its look, which is in Settings.</p><div class="set wear">${Object.entries(WEAR).map(([k, t]) => `<label><span>${t}</span><select class="txt" data-cw="${k}"><option value="">The look\u2019s own colour</option>${l.map(m => `<option value="${m.id}" ${wearIs(g, k) === m.id ? "selected" : ""}>${esc(m.name)}</option>`).join("")}</select></label>`).join("")}</div>
    <p class="note warn" id="colWarn" ${lost.length ? "" : "hidden"}>${lostNote(lost)}</p><details class="vcode" ${S.matCode ? "open" : ""}><summary>See these colours in Unreal and Unity</summary><div class="pair head"><div>Unreal Engine 5</div><div>Unity C#</div></div>${l.map(code).join("")}</details>` : ""}</section><div class="bar"><button class="btn" id="undo">Undo</button></div>`;
}
const lostNote = l => l.length ? `Hard to see on this floor: ${esc(listed(l.map(t => t.toLowerCase())))}. Make one much lighter or darker, so every player can tell them apart.` : "";
function bindColours(g) {
  const get = id => matOf(g.cfg, id), seen = () => { world = freshWorld(g.cfg); drawGame(); }, tell = (a, b) => $("#varMsg").innerHTML = `<b>${esc(a)}</b> ${esc(b || "")}`;
  const done = (focus, a, b) => { tidyArt(g.cfg); edited(); seen(); renderRule(); const f = focus && $(focus); if (f) f.focus({preventScroll:true}); if (a) tell(a, b); };
  const add = (name, hex, fx) => {
    const l = g.cfg.mats = g.cfg.mats || [], id = Array.from({length:MAX_MATS}, (_, i) => "m" + (i + 1)).find(k => !get(k)); if (!id) return; const m = {id, name:varName(COLOURS.map(name => ({name})).concat(l), name), hex, fx}; l.push(m); l.sort((a, b) => a.id < b.id ? -1 : 1);
    done(`[data-ck="name"][data-ci="${id}"]`, `${m.name} is ready.`, "Change it here, then choose it for an actor or for part of the level."); $(`[data-ck="name"][data-ci="${id}"]`).select();
  };
  $$("[data-cp]").forEach(cv => colourPicture(cv, get(cv.dataset.cp))); $("#colHelp").onclick = () => openGuide("mat");
  $("#colAdd").onclick = () => add("My colour", "#2f8fe0", "plain"); $$("[data-cn]").forEach(b => b.onclick = () => add(...COLOUR_IDEAS[b.dataset.cn])); $$("[data-cc]").forEach(b => b.onclick = () => { const m = get(b.dataset.cc); add(m.name, m.hex, m.fx); });
  $$("[data-vr]").forEach(b => b.onclick = () => { openTab(b.dataset.vr); focusTab(); });
  $$("[data-ck]").forEach(i => {
    const k = i.dataset.ck, m = get(i.dataset.ci), row = i.closest(".crow"), at = s => $(`[data-ck="${s}"]`, row);
    const show3 = () => { if (k === "h" || k === "s" || k === "v") { m.hex = fromHsv(["h", "s", "v"].map(s => +at(s).value)); at("hex").value = m.hex; } else { m.hex = i.value; const c = toHsv(rgb(m.hex)); ["h", "s", "v"].forEach((s, j) => at(s).value = c[j]); }
      [["h", "\u00b0"], ["s", "%"], ["v", "%"]].forEach(([s, u]) => $("output", at(s).parentNode).textContent = at(s).value + u); $(`[data-cf="${m.id}"]`).textContent = threeOf(m.hex); colourPicture($("canvas", row), m); const l = lostOnFloor(g); $("#colWarn").hidden = !l.length; $("#colWarn").textContent = lostNote(l); };
    if (["h", "s", "v", "hex"].includes(k)) { i.oninput = () => { show3(); seen(); }; i.onchange = () => { show3(); edited(); seen(); }; }
    else i.onchange = () => { if (k === "fx") { m.fx = i.value; return done(`[data-ck="fx"][data-ci="${m.id}"]`); } const was = m.name; m.name = varName(COLOURS.map(name => ({name})).concat(g.cfg.mats), i.value.trim() || was, m); done(`[data-ck="name"][data-ci="${m.id}"]`, m.name === was ? "" : `${was} is now called ${m.name}.`, "The menus on your nodes changed too."); };
  });
  $$("[data-cw]").forEach(i => i.onchange = () => { g.cfg.wear = {...(g.cfg.wear || {}), [i.dataset.cw]:i.value}; done(`[data-cw="${i.dataset.cw}"]`); });
  $$("[data-cd]").forEach(b => b.onclick = () => {
    const m = get(b.dataset.cd), u = usesColour(g, m.id); g.cfg.mats = g.cfg.mats.filter(x => x !== m); Object.values(g.rules).forEach(r => r.nodes.forEach(n => { if (n.b === "tint" && r.ops[n.id] === m.id) delete r.ops[n.id]; }));
    done("#colAdd", `${m.name} is deleted.`, u.length ? `These used it: ${u.map(x => x[0]).join(", ")}. Select Undo to bring it back.` : "Select Undo to bring it back.");
  });
  const c = $(".cols .vcode"); if (c) c.ontoggle = () => { S.matCode = c.open; save(); };
}

/* ---------- My Game: the model maker and the animation editor ----------
   One large window with a view of the object, and two pages beside it. Model puts parts together, and Animation moves them with keys.
   mk holds a copy of the object while the window is open, and closing the window puts it back in the game as one step for Undo. */
let mk = null;
const AXES = ["X", "Y", "Z"], SIDES = {free:["Any side", 32, 20], front:["Front", 0, 0], side:["Side", 90, 0], top:["Top", 0, 90]};
const mkCfg = () => ({...mk.g.cfg, meshes:mk.meshes}), mkPart = () => mk.o.model && mk.o.shape === "own" ? mk.o.model.parts.find(p => p.id === mk.sel) : null, mkAnim = () => mk.o.anims.find(a => a.id === mk.anim) || null, mkRow = () => mk.tab === "anim" && (mk.sel === "all" || !mkPart()) ? "all" : mk.sel;
const mkPose = () => { const a = mk.tab === "anim" && mkAnim(); return a ? poseAt({...a, end:"stay"}, mk.t) : null; }, secs = v => show(Math.round(v * 100) / 100) + " s";
function openMaker(g, id, tab) {
  const o = objOf(g.cfg, id); stopGame(); quietAll();
  mk = {g, id, name:o.name, o:clone({shape:o.shape, tint:o.tint, model:o.model || null, anims:o.anims || []}), meshes:clone(g.cfg.meshes || []), tab, sel:"p1", side:"free", yaw:SIDES.free[1], pitch:SIDES.free[2], t:0, anim:(o.anims || [{}])[0] && ((o.anims || [])[0] || {}).id, playing:false, back:[], tool:tab === "anim" ? "turn" : "move", first:JSON.stringify([o.shape, o.model || null, o.anims || []])};
  if (tab === "model") startModel(); if (mk.o.shape !== "own") mk.sel = "all"; else if (!mkPart()) mk.sel = mk.o.model.parts[0].id; if (tab === "anim") mkMoving();
  const d = $("#maker"), back = document.activeElement; d.innerHTML = `<div class="mkhead"><h2 id="makerH">${esc(o.name)}</h2><div class="seg" role="group" aria-label="What to work on"><button data-mt="model">Model</button><button data-mt="anim">Animation</button></div><p class="varmsg" id="mkMsg" role="status"></p><button class="btn" id="mkUndo">Undo</button><button class="btn main" id="mkDone">Done</button></div>
    <div class="mkbody"><div class="mkview"><canvas id="mkCv" tabindex="0" role="application" aria-label="The actor"></canvas><div class="mkbar"><div class="seg" role="group" aria-label="Look from">${Object.entries(SIDES).map(([k, [t]]) => `<button data-mv="${k}">${t}</button>`).join("")}</div><div class="seg" role="group" aria-label="Dragging a part will"><button data-mo="move">Move it</button><button data-mo="turn">Turn it</button></div></div><p class="note" id="mkHow"></p></div><div class="mkpanel" id="mkPanel"></div></div><div id="mkTime"></div><input type="file" id="mkFile" accept=".glb,.obj,.stl" hidden>`;
  $$("[data-mt]", d).forEach(b => b.onclick = () => { mk.tab = b.dataset.mt; mk.playing = false; mk.t = 0; if (mk.tab === "model") { if (mk.o.shape !== "own") mkKeep(); startModel(); if (!mkPart()) mk.sel = mk.o.model.parts[0].id; mk.tool = "move"; } else { mk.tool = "turn"; mkMoving(); } drawMaker(); $(`[data-mt="${mk.tab}"]`).focus(); });
  $$("[data-mv]", d).forEach(b => b.onclick = () => { mk.side = b.dataset.mv; [, mk.yaw, mk.pitch] = SIDES[mk.side]; mkBar(); drawModel(); }); $$("[data-mo]", d).forEach(b => b.onclick = () => { mk.tool = b.dataset.mo; mkBar(); });
  $("#mkUndo").onclick = () => { if (!mk.back.length) return; Object.assign(mk, JSON.parse(mk.back.pop())); mkFix(); drawMaker(); $("#mkUndo").focus(); }; $("#mkDone").onclick = () => d.close();
  d.onclose = () => { const now = mk; mk = null; closeMaker(now); if (back && back.isConnected) back.focus({preventScroll:true}); }; $("#mkFile").onchange = e => { const f = e.target.files[0]; e.target.value = ""; if (f) bringIn(f); };
  bindModelView($("#mkCv")); d.showModal(); drawMaker(); $("#mkCv").focus({preventScroll:true});
}
/* The first time, the learner's model starts as one box. A model that they made before is still there. */
function startModel() { if (mk.o.shape === "own" && mk.o.model) return; if (!mk.o.model) mk.o.model = {parts:clone(STARTERS.block.parts)}; mk.o.shape = "own"; mk.sel = "p1"; mk.o.anims = cleanAnims(mk.o.anims, mk.o.model); }
function closeMaker(m) {
  const g = m.g, o = objOf(g.cfg, m.id); if (!o || JSON.stringify([m.o.shape, m.o.model, m.o.anims]) === m.first) return;
  const gone = (o.anims || []).filter(a => !m.o.anims.some(b => b.id === a.id)).map(a => animKey(o, a)); g.cfg.meshes = m.meshes; o.shape = m.o.shape; if (m.o.model) o.model = m.o.model; if (m.o.anims.length) o.anims = m.o.anims; else delete o.anims;
  if (gone.length) Object.values(g.rules).forEach(r => r.nodes.forEach(n => { if (n.b === "anim" && gone.includes(r.ops[n.id])) delete r.ops[n.id]; }));
  tidyArt(g.cfg); edited(); world = freshWorld(g.cfg); renderRule(); drawGame(); const quiet = m.o.anims.find(a => !a.auto && Object.keys(a.keys).length); say("", `${o.name} is updated.`, quiet ? `Play its ${quiet.name} animation from an event, with the Play Animation node.` : "Select Undo to go back to how it was.");
}
/* Chooses the first row that the animation moves, so that there is something to look at. */
const mkMoving = () => { const a = mkAnim(), l = a ? Object.keys(a.keys) : []; if (l.length && !l.includes(mkRow())) mk.sel = l[0]; };
const mkKeep = () => { mk.back.push(JSON.stringify({o:mk.o, meshes:mk.meshes, sel:mk.sel, anim:mk.anim, t:mk.t, tab:mk.tab})); if (mk.back.length > 60) mk.back.shift(); };
function mkFix() { if (mk.o.model) mk.o.model = cleanModel(mk.o.model); mk.o.anims = cleanAnims(mk.o.anims, mk.o.model); if (!mkAnim()) mk.anim = (mk.o.anims[0] || {}).id; if (mk.sel !== "all" && !mkPart()) mk.sel = mk.o.shape === "own" ? mk.o.model.parts[0].id : "all"; if (mkAnim()) mk.t = Math.min(mk.t, mkAnim().len); }
/* Makes one change that Undo can take back, then puts the keyboard where it was. */
function mkDo(change, focus, a, b) { mk.playing = false; mkKeep(); change(); mkFix(); drawMaker(); const now = v => typeof v === "function" ? v() : v, f = focus && $(now(focus), $("#maker")); if (f) f.focus({preventScroll:true}); mkSay(a, now(b)); }
const mkSay = (a, b) => { $("#mkMsg").innerHTML = a ? `<b>${esc(a)}</b> ${esc(b || "")}` : ""; };
const mkBar = () => { $$("[data-mt]").forEach(b => b.setAttribute("aria-pressed", mk.tab === b.dataset.mt)); $$("[data-mv]").forEach(b => b.setAttribute("aria-pressed", mk.side === b.dataset.mv)); $$("[data-mo]").forEach(b => b.setAttribute("aria-pressed", mk.tool === b.dataset.mo)); $("#mkUndo").disabled = !mk.back.length; };
function drawMaker() {
  mkBar(); const p = $("#mkPanel"), y = p.scrollTop; p.innerHTML = mk.tab === "model" ? modelHtml() : animHtml(); p.scrollTop = y; $("#mkTime").innerHTML = mk.tab === "anim" && mkAnim() ? timeHtml() : ""; $("#mkTime").className = mk.tab === "anim" && mkAnim() ? "mktime" : "";
  $("#mkHow").textContent = mk.tab === "anim" && !mkAnim() ? "Drag an empty space to look around." : "Drag a part to change it, or an empty space to look around. With the keyboard, use the arrow keys here."; mk.tab === "model" ? bindModel() : bindAnim(); drawModel();
}
/* ---- the view ---- */
function drawModel() {
  const cv = $("#mkCv"); if (!mk || !cv) return; const box = cv.getBoundingClientRect(), W = Math.max(200, Math.round(box.width)), H = Math.max(200, Math.round(box.height)), x = cv.getContext("2d"), Q = 2; if (cv.width !== W * Q || cv.height !== H * Q) { cv.width = W * Q; cv.height = H * Q; }
  const o = {...mk.o}, l = piecesOf(o, mkCfg(), mkPose()), s = Math.min(W, H) / 78, eye = eyeOf(mk.yaw, mk.pitch, s * Q, W * Q / 2, H * Q * (mk.pitch > 60 ? .5 : .78)), css = getComputedStyle(document.documentElement), line = css.getPropertyValue("--line"), ink = css.getPropertyValue("--ink"); mk.eye = eye; mk.pieces = l;
  x.fillStyle = css.getPropertyValue("--board"); x.fillRect(0, 0, cv.width, cv.height); const path = (...p) => { x.beginPath(); p.forEach(q => x.lineTo(...eye.at(q).slice(0, 2))); }; x.lineWidth = 2; x.strokeStyle = line; for (let i = -60; i <= 60; i += 20) { path([i, 0, -60], [i, 0, 60]); x.stroke(); path([-60, 0, i], [60, 0, i]); x.stroke(); }
  x.strokeStyle = ink; x.lineWidth = 3; path([-20, 0, -20], [20, 0, -20], [20, 0, 20], [-20, 0, 20], [-20, 0, -20]); x.stroke();   // one square of the level
  if (mk.pitch > 4) { const [a, b] = eye.at([0, 0, 25]); x.font = `600 ${13 * Q}px ${getComputedStyle(document.body).fontFamily}`; x.textAlign = "center"; x.textBaseline = "middle"; x.fillStyle = ink; x.fillText("Front", a, b + 4 * Q); }
  const at = mk.sel === "all" ? -1 : l.findIndex(q => q.id === mk.sel), r = softPicture(l, W * Q, H * Q, eye, at); mk.who = r.who; mk.wide = W * Q; x.drawImage(r.cv, 0, 0);
  if (at >= 0 && (mk.tool === "turn" || mk.tab === "anim")) { const [a, b] = eye.at(l[at].at); x.lineWidth = 7; x.strokeStyle = "#16202e"; [0, 1].forEach(k => { x.beginPath(); x.arc(a, b, 11, 0, 7); x.moveTo(a - 17, b); x.lineTo(a + 17, b); x.moveTo(a, b - 17); x.lineTo(a, b + 17); x.stroke(); x.lineWidth = 3; x.strokeStyle = "#fff"; }); }
}
/* A direction on the screen, as a movement of the part that is chosen, in the space of the part it hangs from. */
function mkShift(a, b) {
  const e = mk.eye, flat = v => { const k = v.reduce((m, n, i) => Math.abs(n) > Math.abs(v[m]) ? i : m, 0); return v.map((n, i) => i === k ? Math.sign(n) : 0); }, across = flat(e.right), up = mk.pitch > 60 ? flat(e.up) : [0, 1, 0], v = across.map((n, i) => n * a + up[i] * b), p = mkPart(), on = p && p.on && mk.o.model.parts.find(x => x.id === p.on); if (!on) return v;
  const q = placed(mk.o.model, mkPose()).find(x => x.id === p.on), pin = PINS[q.p.pin] || PINS.mid; const m = joinM(q.m, poseM(q.p.size.map((n, i) => pin[i + 1] * n / 2), [0, 0, 0])); return [0, 1, 2].map(i => { const c = [m[i * 4], m[i * 4 + 1], m[i * 4 + 2]]; return vec.dot(v, c) / (vec.dot(c, c) || 1); });
}
/* Which of its own axes a part turns around when it is dragged: the one that points most towards the viewer. */
function mkAxis() { const q = mk.pieces.find(x => x.id === mk.sel), m = q ? q.m : SAME, d = [0, 1, 2].map(i => vec.dot(vec.unit([m[i * 4], m[i * 4 + 1], m[i * 4 + 2]]), mk.eye.to)), k = d.reduce((a, v, i) => Math.abs(v) > Math.abs(d[a]) + 1e-6 ? i : a, 0); return [k, Math.sign(d[k]) || 1]; }
/* What dragging changes: the part itself on the Model page, or its key at this time on the Animation page. */
function mkTarget() {
  if (mk.tab === "model") { const p = mkPart(); return p && {move:p.at, turn:p.turn}; } const a = mkAnim(); if (!a) return null; const row = mkRow(), k = keyHere(a, row); return {move:k.m, turn:k.r};
}
/* The key at the playhead. If there is none, one is made that holds what the object looks like at that moment. */
function keyHere(a, row) {
  const l = a.keys[row] = a.keys[row] || [], t = Math.round(mk.t * 20) / 20; mk.t = t; let k = l.find(x => Math.abs(x.t - t) < .025); if (k) return k;
  if (!l.length && t > 0) l.push(stand(0)); k = l.length ? clone(keyAt(l, t, a.ease)) : stand(t); k.t = t; l.push(k); l.sort((x, y) => x.t - y.t); return k;
}
const roomFor = (a, row) => { const l = a.keys[row] || []; return l.length < MAX_KEYS - 1 || l.some(k => Math.abs(k.t - mk.t) < .025); };
function bindModelView(cv) {
  const at = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) * 2, (e.clientY - b.top) * 2]; };
  cv.onpointerdown = e => {
    if (e.button) return; const [x, y] = at(e), hit = mk.who[Math.floor(y) * mk.wide + Math.floor(x)], id = hit ? mk.pieces[hit - 1].id : null, can = id && (mk.tab === "model" || mkAnim() && roomFor(mkAnim(), id)); cv.setPointerCapture(e.pointerId); mk.playing = false;
    if (id && id !== mk.sel) { mk.sel = id; drawMaker(); } const from = {x, y, yaw:mk.yaw, pitch:mk.pitch}; let was = null, goal = null, moved = false;
    cv.onpointermove = q => {
      const [a, b] = at(q); if (!moved && Math.hypot(a - x, b - y) < 6) return;
      if (!can) { moved = true; mk.side = "free"; mk.yaw = Math.round(from.yaw - (a - x) * .25); mk.pitch = Math.round(Math.max(-10, Math.min(90, from.pitch + (b - y) * .22))); mkBar(); return drawModel(); }
      if (!moved) { moved = true; mkKeep(); goal = mkTarget(); was = clone(goal); from.axis = mkAxis(); from.mid = mk.eye.at(mk.pieces.find(z => z.id === id).at); }
      if (mk.tool === "move") { const v = mkShift((a - x) / mk.eye.s, (y - b) / mk.eye.s); goal.move.splice(0, 3, ...was.move.map((n, i) => Math.max(-60, Math.min(60, Math.round(n + v[i]))))); }
      else { const ang = (u, v) => Math.atan2(from.mid[1] - v, u - from.mid[0]) / RAD, [k, sign] = from.axis; let d = ang(a, b) - ang(x, y); d = ((d + 540) % 360 - 180) * sign; const lim = mk.tab === "model" ? 180 : 720; let n = Math.round((was.turn[k] + d) / 5) * 5; if (lim === 180) n = ((n + 540) % 360) - 180; goal.turn[k] = Math.max(-lim, Math.min(lim, n)); }
      mkNumbers(); drawModel();
    };
    cv.onpointerup = cv.onpointercancel = () => { cv.onpointermove = cv.onpointerup = cv.onpointercancel = null; if (moved && can) { mkFix(); drawMaker(); } };
  };
  cv.onkeydown = e => {
    const d = {ArrowLeft:[-1, 0], ArrowRight:[1, 0], ArrowUp:[0, 1], ArrowDown:[0, -1]}[e.key]; if (!d || e.ctrlKey || e.altKey || e.metaKey) return; e.preventDefault(); if (mk.tab === "anim" && (!mkAnim() || !roomFor(mkAnim(), mkRow()))) return; if (!e.repeat) mkKeep(); mk.playing = false; const goal = mkTarget(); if (!goal) return;
    if (mk.tool === "move") { const v = mkShift(...d.map(n => n * (e.shiftKey ? 5 : 1))); goal.move.forEach((n, i) => goal.move[i] = Math.max(-60, Math.min(60, Math.round((n + v[i]) * 2) / 2))); } else { const [k, sign] = mkAxis(), lim = mk.tab === "model" ? 180 : 720; goal.turn[k] = Math.max(-lim, Math.min(lim, goal.turn[k] - (d[0] - d[1]) * (e.shiftKey ? 15 : 5) * sign)); }
    mkFix(); drawMaker(); cv.focus({preventScroll:true});
  };
}
/* ---- the Model page ---- */
const trio = (f, v, names, lo, hi, step, label) => `<div class="trio" role="group" aria-label="${label}"><span>${label}</span>${names.map((n, i) => `<label>${n}<input class="txt" type="number" data-mf="${f}.${i}" min="${lo}" max="${hi}" step="${step}" value="${Math.round(v[i] * 100) / 100}" aria-label="${label}, ${n}"></label>`).join("")}</div>`;
function mkNumbers() { const p = mkPart(), k = mk.tab === "anim" && mkAnim() ? nowKey() : null, by = k ? {m:k.m, r:k.r, s:k.s} : p ? {at:p.at, size:p.size, turn:p.turn} : {}; $$("[data-mf]").forEach(i => { const [f, n] = i.dataset.mf.split("."); if (by[f]) i.value = Math.round(by[f][n] * 100) / 100; }); }
const swatches = (now, cfg) => `<div class="sws" role="group" aria-label="Colour">${COLOURS.concat(matsOf(cfg).map(m => m.id)).map(k => `<button data-mc="${k}" aria-pressed="${now === k}" title="${esc(colourName(cfg, k))}" aria-label="${esc(colourName(cfg, k))}" style="background:${cssOf(hueOf(cfg, k))}"></button>`).join("")}<label title="Any colour"><input type="color" data-mc2 value="${isHex(now) ? now : hexOf(hueOf(cfg, now) || PLAIN)}" aria-label="Any colour"></label></div>`;
function modelHtml() {
  const all = mk.o.model.parts, p = mkPart(), cfg = mkCfg(), deep = q => q.on ? 1 + deep(all.find(x => x.id === q.on)) : 0, inside = (q, id) => q.on === id || !!q.on && inside(all.find(x => x.id === q.on), id), full = all.length >= MAX_PARTS;
  const order = [], put = q => { order.push(q); all.filter(x => x.on === q.id).forEach(put); }; all.filter(q => !q.on).forEach(put);
  return `<h3>Parts <small>${all.length} of ${MAX_PARTS}</small></h3><div class="mklist" role="group" aria-label="Parts">${order.map(q => `<button data-mp="${q.id}" aria-pressed="${q.id === mk.sel}" style="margin-left:${Math.min(4, deep(q)) * 16}px"><i class="dot" style="background:${cssOf(partHue(q, cfg))}"></i>${esc(q.name)}</button>`).join("")}</div>
    <p class="mkadd"><span>Add</span>${Object.entries(KINDS).map(([k, t]) => `<button class="btn" data-ma="${k}" ${full ? "disabled" : ""}>${t}</button>`).join("")}<button class="btn" id="mkIn" ${full ? "disabled" : ""}>3D file</button></p>
    ${p ? `<div class="mkone"><label class="wide">Name<input class="txt" type="text" id="mkName" maxlength="20" value="${esc(p.name)}"></label>${p.kind === "mesh" ? "" : `<label class="wide">Shape<select class="txt" id="mkKind">${Object.entries(KINDS).map(([k, t]) => `<option value="${k}" ${p.kind === k ? "selected" : ""}>${t}</option>`).join("")}</select></label>`}
      ${swatches(p.tint, cfg)}${trio("at", p.at, AXES, -60, 60, 1, "Position")}${trio("size", p.size, ["Wide", "Tall", "Deep"], .5, 60, 1, "Size")}${trio("turn", p.turn, AXES, -180, 180, 5, "Rotation")}
      <p class="note">X goes across, Y goes up and Z comes to the front, as in Unity. In Unreal, Z goes up. The square on the ground is one square of your level.</p>
      <div class="mkadd"><button class="btn" id="mkCopy" ${full ? "disabled" : ""}>Copy</button><button class="btn" id="mkFlip" ${full ? "disabled" : ""}>Copy to the other side</button><button class="btn" id="mkDel" ${all.length > 1 ? "" : "disabled"}>Delete</button></div>
      <details class="more" id="mkJoin" ${S.mkJoin ? "open" : ""}><summary>More: joints, for animation</summary><label class="wide">Attached to<select class="txt" id="mkOn"><option value="">Nothing</option>${all.filter(q => q !== p && !inside(q, p.id)).map(q => `<option value="${q.id}" ${p.on === q.id ? "selected" : ""}>${esc(q.name)}</option>`).join("")}</select></label><p class="note">A part goes wherever the part it is attached to goes, as a hand goes with an arm. Engines call them child and parent.</p>
        <label class="wide">Pivot<select class="txt" id="mkPin">${Object.entries(PINS).map(([k, [t]]) => `<option value="${k}" ${p.pin === k ? "selected" : ""}>${t}</option>`).join("")}</select></label><p class="note">The pivot is the point that stays still when the part turns, like the hinge of a door.</p></details></div>` : ""}
    <details class="more" id="mkStart" ${S.mkStart ? "open" : ""}><summary>More: start from a ready-made model</summary><p class="note">It takes the place of this one. Some bring their own animations. Undo brings yours back.</p><div class="mkstarts">${Object.entries(STARTERS).map(([k, x]) => `<button data-ms="${k}"><img src="${modelIcon({shape:"own", model:x}, null)}" alt="">${esc(x.name)}</button>`).join("")}</div></details>`;
}
function bindModel() {
  const all = mk.o.model.parts, p = mkPart(), slot = () => Array.from({length:MAX_PARTS}, (_, i) => "p" + (i + 1)).find(k => !mk.o.model.parts.some(q => q.id === k)), one = `[data-mp="${mk.sel}"]`;
  const add = (q, a, b) => mkDo(() => { const id = slot(); mk.o.model.parts.push({...clone(q), id, name:varName(mk.o.model.parts, q.name)}); mk.sel = id; }, "#mkName", a, b);
  $$("[data-mp]").forEach(b => b.onclick = () => { mk.sel = b.dataset.mp; drawMaker(); $(`[data-mp="${mk.sel}"]`).focus({preventScroll:true}); });
  $$("[data-ma]").forEach(b => b.onclick = () => { const top = p ? Math.min(50, reachOf(mk.pieces)[1][1]) : 0; add({name:KINDS[b.dataset.ma], kind:b.dataset.ma, at:[0, Math.round(top), 0], size:[12, 12, 12], turn:[0, 0, 0], tint:p ? p.tint : "blue", pin:"low", on:""}, `${KINDS[b.dataset.ma]} is added, on top.`, "Drag it to where it belongs."); });
  $("#mkIn").onclick = () => $("#mkFile").click(); $$("[data-ms]").forEach(b => b.onclick = () => { const x = STARTERS[b.dataset.ms]; mkDo(() => { mk.o.model = {parts:clone(x.parts)}; mk.sel = "p1"; if (x.anims) { mk.o.anims = clone(x.anims); mk.anim = "a1"; } }, `[data-ms="${b.dataset.ms}"]`, `${x.name} is ready to change.`, x.anims ? `It has ${x.anims.length === 1 ? "an animation" : x.anims.length + " animations"}: ${listed(x.anims.map(a => a.name))}.` : ""); });
  [["mkJoin"], ["mkStart"]].forEach(([k]) => { const d = $("#" + k); if (d) d.ontoggle = () => { if (d.isConnected) { S[k] = d.open; save(); } }; }); if (!p) return;
  $("#mkName").onchange = e => { const v = e.target.value.trim() || p.name; mkDo(() => p.name = varName(all, v, p), "#mkName"); }; if ($("#mkKind")) $("#mkKind").onchange = e => mkDo(() => p.kind = e.target.value, "#mkKind");
  $$("[data-mf]").forEach(i => i.onchange = () => { const [f, n] = i.dataset.mf.split("."), v = i.value === "" ? p[f][n] : Math.max(+i.min, Math.min(+i.max, +i.value)); mkDo(() => p[f][n] = v, `[data-mf="${i.dataset.mf}"]`); });
  $$("[data-mc]").forEach(b => b.onclick = () => mkDo(() => p.tint = b.dataset.mc, `[data-mc="${b.dataset.mc}"]`)); const c = $("[data-mc2]"); let kept = false; c.oninput = () => { if (!kept) { mkKeep(); kept = true; } p.tint = c.value; $(one + " .dot").style.background = c.value; drawModel(); }; c.onchange = () => { if (!kept) mkKeep(); p.tint = c.value; kept = false; drawMaker(); };
  $("#mkCopy").onclick = () => add({...p, at:[Math.min(60, p.at[0] + 4), p.at[1], p.at[2]]}, "Copied.", "The copy is a little to the right."); $("#mkFlip").onclick = () => add({...p, at:[-p.at[0], p.at[1], p.at[2]], turn:[p.turn[0], -p.turn[1], -p.turn[2]], pin:{left:"right", right:"left"}[p.pin] || p.pin}, "Copied to the other side.", p.at[0] ? "" : "This part is in the middle, so the copy is in the same place. Move it.");
  $("#mkDel").onclick = () => mkDo(() => { const up = p.on; all.filter(q => q.on === p.id).forEach(q => { q.on = up; if (up || p.at.some(Boolean)) q.at = q.at.map((v, i) => Math.max(-60, Math.min(60, v + p.at[i]))); }); mk.o.model.parts = all.filter(q => q !== p); mk.sel = mk.o.model.parts[0].id; }, "[data-mp]", `${p.name} is deleted.`, "Select Undo to bring it back.");
  $("#mkOn").onchange = e => mkDo(() => { const spot = id => { const q = id && placed(mk.o.model).find(x => x.id === id); return q ? q.at : [0, 0, 0]; }, now = spot(p.id), up = spot(e.target.value); p.on = e.target.value; p.at = now.map((v, i) => Math.max(-60, Math.min(60, Math.round((v - up[i]) * 2) / 2))); }, "#mkOn", e.target.value ? `${p.name} now goes with ${all.find(q => q.id === e.target.value).name}.` : `${p.name} stands by itself.`);
  $("#mkPin").onchange = e => mkDo(() => { const a = PINS[p.pin], b = PINS[e.target.value], turned = poseM([0, 0, 0], p.turn), d = throughM(turned, p.size.map((v, i) => (b[i + 1] - a[i + 1]) * v / 2)); p.at = p.at.map((v, i) => v + d[i]); p.pin = e.target.value; }, "#mkPin");   // the part stays where it was, and only the pivot moves
}
/* ---- the Animation page ---- */
const nowKey = () => { const a = mkAnim(), l = (a && a.keys[mkRow()]) || []; return l.length ? keyAt(l, mk.t, a.ease) : stand(mk.t); }, rowName = r => r === "all" ? "Whole actor" : (mk.o.model.parts.find(p => p.id === r) || {name:r}).name;
/* What is happening at the playhead, in words. */
function betweenNote() {
  const a = mkAnim(), l = a.keys[mkRow()] || [], i = l.findIndex(k => k.t > mk.t + .001), here = l.find(k => Math.abs(k.t - mk.t) < .025), n = rowName(mkRow()); if (!l.length) return `${n} has no keys yet, so it does not move. Go to a time, then change a number or drag it, and a key is made there.`;
  if (here) return `This is a key. You decided how ${n === "Whole actor" ? "the actor" : n} looks at ${secs(here.t)}.`; if (i <= 0) return i ? `The last key is at ${secs(l[l.length - 1].t)}, so nothing changes after it.` : `The first key is at ${secs(l[0].t)}, so nothing changes before it.`;
  const q = (mk.t - l[i - 1].t) / (l[i].t - l[i - 1].t), axis = [["r", "Rotation", "\u00b0"], ["m", "Position", ""], ["s", "Size", ""]].flatMap(([f, t, u]) => [0, 1, 2].map(j => [f, j, t, u])).sort((x, y) => Math.abs(l[i][y[0]][y[1]] - l[i - 1][y[0]][y[1]]) / (y[0] === "s" ? .02 : 1) - Math.abs(l[i][x[0]][x[1]] - l[i - 1][x[0]][x[1]]) / (x[0] === "s" ? .02 : 1))[0], [f, j, t, u] = axis, v = k => show(Math.round(k[f][j] * 100) / 100) + u;
  return `Between two keys, ${Math.round(q * 100)}% of the way. ${t} ${AXES[j]} goes from ${v(l[i - 1])} to ${v(l[i])}, and the computer works out ${v(keyAt(l, mk.t, a.ease))} for now.`;
}
function animHtml() {
  const a = mkAnim(), l = mk.o.anims, sel = (id, list, v) => `<select class="txt" id="${id}">${Object.entries(list).map(([k, t]) => `<option value="${k}" ${v === k ? "selected" : ""}>${t}</option>`).join("")}</select>`, k = a && nowKey(), row = a && mkRow(), here = a && (a.keys[row] || []).some(x => Math.abs(x.t - mk.t) < .025);
  const ideas = `<p class="mkadd"><span>Add</span>${Object.keys(ANIM_IDEAS).map(n => `<button class="btn" data-ai="${n}" ${l.length >= MAX_ANIMS ? "disabled" : ""}>${n}</button>`).join("")}</p>`;
  if (!a) return `<h3>Animations</h3><p>An animation is a short list of keys. A key says how something looks at one moment. The computer works out every moment in between.</p><p class="note">Start with one of these, then change it. Empty has no keys yet.</p>${ideas}<p class="note">An animation only changes what you see. The Collider stays where it is.</p>`;
  return `<h3>Animations <small>${l.length} of ${MAX_ANIMS}</small></h3><div class="mklist" role="group" aria-label="Animations">${l.map(x => `<button data-aa="${x.id}" aria-pressed="${x === a}">${esc(x.name)}</button>`).join("")}</div>${ideas}
    <div class="mkone"><h4>${esc(rowName(row))} at ${secs(mk.t)}</h4><p class="note" id="mkNote" role="status">${esc(betweenNote())}</p>${trio("m", k.m, AXES, -60, 60, 1, "Position")}${trio("r", k.r, AXES, -720, 720, 5, "Rotation")}${trio("s", k.s, AXES, .1, 3, .1, "Size")}
      <p class="note">These are added to how it usually stands. All 0, with size 1, means no change.</p><div class="mkadd"><button class="btn" id="akAdd" ${here || !roomFor(a, row) ? "disabled" : ""}>Add a key here</button><button class="btn" id="akDel" ${here ? "" : "disabled"}>Delete this key</button><button class="btn" id="akEnd" ${(a.keys[row] || []).length ? "" : "disabled"}>End like the start</button></div></div>
    <div class="mkone"><label class="wide">Name<input class="txt" type="text" id="aName" maxlength="20" value="${esc(a.name)}"></label><label class="wide">Length in seconds<input class="txt" type="number" id="aLen" min=".2" max="6" step=".1" value="${a.len}"></label><label class="wide">It plays<select class="txt" id="aAuto">${Object.entries(AUTO).map(([v, t]) => `<option value="${v}" ${a.auto === v ? "selected" : ""}>${t}</option>`).join("")}</select></label><label class="wide">At the end${sel("aEnd", ENDS, a.end)}</label><label class="wide">Between keys${sel("aEase", EASES, a.ease)}</label>
      <div class="mkadd"><button class="btn" id="aDel">Delete ${esc(a.name)}</button></div></div>`;
}
const atPct = q => `calc(8px + (100% - 16px) * ${Math.round(q * 1e4) / 1e4})`;
function timeHtml() {
  const a = mkAnim(), rows = ["all"].concat(mk.o.shape === "own" && mk.o.model ? mk.o.model.parts.map(p => p.id) : []), shown = rows.filter(r => S.mkRows || r === "all" || r === mkRow() || a.keys[r]), n = Math.round(a.len / .1), marks = Array.from({length:Math.floor(n / (n > 24 ? 10 : 5)) + 1}, (_, i) => Math.round(i * (n > 24 ? 10 : 5)) / 10);
  return `<div class="tlh"><button class="btn main" id="mkPlay">${mk.playing ? "Stop" : "Play"}</button><output id="mkAt">${secs(mk.t)}</output></div><div class="tlr"><div class="tlm" aria-hidden="true">${marks.map(v => `<i style="left:${atPct(v / a.len)}">${show(v)}</i>`).join("")}</div><input type="range" id="mkT" min="0" max="${a.len}" step=".05" value="${mk.t}" aria-label="Time in seconds"></div>
    ${shown.map(r => `<button class="tln" data-tr="${r}" aria-pressed="${r === mkRow()}">${esc(rowName(r))}</button><div class="tlr tlk ${r === mkRow() ? "on" : ""}">${(a.keys[r] || []).map(k => `<button data-tk="${r}" data-tt="${k.t}" class="${r === mkRow() && Math.abs(k.t - mk.t) < .025 ? "on" : ""}" style="left:${atPct(k.t / a.len)}" title="Key at ${secs(k.t)}" aria-label="${esc(rowName(r))}, key at ${secs(k.t)}"></button>`).join("")}</div>`).join("")}<i class="tlp" id="mkHead" aria-hidden="true"></i>${rows.length > shown.length || S.mkRows ? `<button class="link tlall" id="mkRows">${S.mkRows ? "Only show parts that move" : `Show all ${rows.length} rows`}</button>` : ""}`;
}
function mkTimeNow() { const a = mkAnim(); if (!a || !$("#mkT")) return; $("#mkT").value = mk.t; $("#mkAt").textContent = secs(mk.t); const h = $("#mkHead"), r = $("#mkT").getBoundingClientRect(), b = $("#mkTime").getBoundingClientRect(); h.style.left = `${r.left - b.left + 8 + (r.width - 16) * mk.t / a.len}px`; $$("[data-tk]").forEach(k => k.classList.toggle("on", k.dataset.tk === mkRow() && Math.abs(k.dataset.tt - mk.t) < .025)); }
function bindAnim() {
  const l = mk.o.anims, a = mkAnim(); $$("[data-ai]").forEach(b => b.onclick = () => { const n = b.dataset.ai; mkDo(() => { const id = Array.from({length:MAX_ANIMS}, (_, i) => "a" + (i + 1)).find(k => !l.some(x => x.id === k)); l.push({id, name:varName(l, n === "Empty" ? "My animation" : n), auto:"", ...clone(ANIM_IDEAS[n])}); mk.anim = id; mk.t = 0; if (n !== "Empty") mk.sel = "all"; }, "#mkPlay"); if (n !== "Empty") mkPlay(true); });
  if (!a) return; mkTimeNow(); const row = mkRow(), at = t => { mk.playing = false; mk.t = t; };
  $$("[data-aa]").forEach(b => b.onclick = () => { mk.anim = b.dataset.aa; at(0); mkMoving(); drawMaker(); $(`[data-aa="${mk.anim}"]`).focus({preventScroll:true}); });
  $$("[data-mf]").forEach(i => i.onchange = () => { if (!roomFor(a, row)) return mkSay(`${MAX_KEYS} keys is the limit for one row.`, "Delete one first."); const [f, n] = i.dataset.mf.split("."), v = i.value === "" ? nowKey()[f][n] : Math.max(+i.min, Math.min(+i.max, +i.value)); mkDo(() => keyHere(mkAnim(), row)[f][n] = v, `[data-mf="${i.dataset.mf}"]`); });
  $("#akAdd").onclick = () => mkDo(() => keyHere(mkAnim(), row), "#akDel"); $("#akDel").onclick = () => mkDo(() => { const x = mkAnim(); x.keys[row] = x.keys[row].filter(k => Math.abs(k.t - mk.t) > .025); if (!x.keys[row].length) delete x.keys[row]; }, "#mkT");
  $("#akEnd").onclick = () => mkDo(() => { const x = mkAnim(), k = clone(x.keys[row][0]); k.t = x.len; x.keys[row] = x.keys[row].filter(q => q.t < x.len - .025).slice(0, MAX_KEYS - 1).concat(k); mk.t = x.len; }, "#mkPlay", "The last key is now a copy of the first.", "A loop with no jump needs this.");
  $("#aName").onchange = e => { const v = e.target.value.trim() || a.name; mkDo(() => mkAnim().name = varName(mk.o.anims, v, mkAnim()), "#aName"); };
  $("#aLen").onchange = e => { const v = Math.max(.2, Math.min(6, Math.round((+e.target.value || a.len) * 10) / 10)); mkDo(() => { const x = mkAnim(), q = v / x.len; Object.values(x.keys).forEach(k => k.forEach(y => y.t = Math.round(y.t * q * 20) / 20)); x.len = v; mk.t = Math.min(mk.t * q, v); }, "#aLen", "The keys moved too, so it looks the same, only at another speed."); };
  [["aAuto", "auto"], ["aEnd", "end"], ["aEase", "ease"]].forEach(([id, f]) => $("#" + id).onchange = e => mkDo(() => { mkAnim()[f] = e.target.value; if (f === "auto" && e.target.value) mkAnim().end = "loop"; }, "#" + id, f === "auto" && e.target.value ? "It starts again at the end, so that it can go on." : ""));
  $("#aDel").onclick = () => mkDo(() => { mk.o.anims = l.filter(x => x !== a); mk.t = 0; }, "[data-ai]", `${a.name} is deleted.`, "Select Undo to bring it back.");
  $("#mkT").oninput = e => { at(+e.target.value); $("#mkPlay").textContent = "Play"; const p = $("#mkPanel"), y = p.scrollTop; p.innerHTML = animHtml(); p.scrollTop = y; const f = document.activeElement; bindAnim(); if (f && f.isConnected) f.focus({preventScroll:true}); drawModel(); };
  $$("[data-tr]").forEach(b => b.onclick = () => { mk.sel = b.dataset.tr; mk.playing = false; drawMaker(); $(`[data-tr="${mk.sel}"]`).focus({preventScroll:true}); }); $$("[data-tk]").forEach(b => b.onclick = () => { mk.sel = b.dataset.tk; at(+b.dataset.tt); drawMaker(); const f = $(`[data-tk="${b.dataset.tk}"][data-tt="${b.dataset.tt}"]`); if (f) f.focus({preventScroll:true}); });
  if ($("#mkRows")) $("#mkRows").onclick = () => { S.mkRows = !S.mkRows; save(); drawMaker(); $("#mkRows") && $("#mkRows").focus({preventScroll:true}); }; $("#mkPlay").onclick = () => mkPlay(!mk.playing);
}
function mkPlay(on) {
  mk.playing = on; if (!on) return drawMaker(); const me = mk, a = mkAnim(); let was = performance.now(), t = mk.t >= a.len ? 0 : mk.t; $("#mkPlay").textContent = "Stop";
  const step = now => {
    if (mk !== me || !mk.playing || mkAnim() !== a) return; t += Math.min(.05, Math.max(0, (now - was) / 1000)); was = now; if (a.end !== "loop" && t > a.len + (a.end === "stay" ? .7 : .25)) { mk.t = a.end === "stay" ? a.len : 0; mk.playing = false; return drawMaker(); }
    mk.t = a.end === "loop" ? t % a.len : Math.min(t, a.len); drawModel(); mkTimeNow(); if ($("#mkNote")) { mkNumbers(); $("#mkNote").textContent = "Playing. Stop it to change a key."; } requestAnimationFrame(step);
  }; requestAnimationFrame(step);
}
/* ---- 3D files ----
   A shape from a file is made small: up to 700 triangles for each part, and every point kept as three whole numbers from 0 to 255. */
async function bringIn(file) {
  const no = (a, b) => mkSay(a, b); if (file.size > 3e7) return no("That file is too big.", "Choose one under 30 MB."); let got; mkSay("Reading the file.", "");
  try { got = read3D(file.name, await file.arrayBuffer()); } catch (e) { return no("That file could not be read.", e.why || "Use a .glb, .obj or .stl file. Blender can export all three."); }
  if (!mk) return; const many = got.reduce((n, x) => n + x.f.length / 3, 0); if (!many) return no("There are no triangles in that file.", "Check that the export has a mesh in it.");
  got.sort((a, b) => b.f.length - a.f.length); const fresh = mk.o.model.parts.length === 1 && JSON.stringify(mk.o.model.parts) === JSON.stringify(STARTERS.block.parts), room = Math.min(4, MAX_MESHES - mk.meshes.filter(m => mk.g.cfg.objs.some(o => o.id !== mk.id && o.model && o.model.parts.some(p => p.mesh === m.id)) || mk.o.model.parts.some(p => p.mesh === m.id)).length, MAX_PARTS - (fresh ? 0 : mk.o.model.parts.length));
  if (room < 1) return no("There is no room for another 3D file.", `A game can hold ${MAX_MESHES} shapes from files. Delete one first.`); got.slice(room).forEach(x => { const to = got[room - 1], n = to.v.length / 3; to.v = to.v.concat(x.v); to.f = to.f.concat(x.f.map(i => i + n)); }); got.length = Math.min(got.length, room);
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; got.forEach(x => x.v.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); })); const s = 36 / (Math.max(...hi.map((v, i) => v - lo[i])) || 1); let left = 0;
  mkDo(() => {
    const used = new Set(mk.g.cfg.objs.filter(o => o.id !== mk.id).concat(mk.o).flatMap(o => o.model ? o.model.parts.map(p => p.mesh) : [])); mk.meshes = mk.meshes.filter(m => used.has(m.id)); if (fresh) mk.o.model.parts = []; const base = plainText(file.name.replace(/\.\w+$/, ""), 16) || "Model";
    got.forEach((x, i) => {
      const small2 = fewer(x, Math.max(40, Math.min(MESH_TRIS, Math.round(1200 * x.f.length / 3 / many)))), a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; small2.v.forEach((v, j) => { a[j % 3] = Math.min(a[j % 3], v); b[j % 3] = Math.max(b[j % 3], v); }); const size = b.map((v, j) => Math.max(1e-6, v - a[j]));
      const bytes = small2.v.map((v, j) => Math.round((v - a[j % 3]) / size[j % 3] * 255)), at = j => bytes.slice(j * 3, j * 3 + 3).join(), f = []; for (let j = 0; j < small2.f.length; j += 3) { const t = small2.f.slice(j, j + 3); if (new Set(t.map(at)).size === 3) f.push(...t); } if (!f.length) return; left += f.length / 3;
      const id = Array.from({length:MAX_MESHES}, (_, j) => "h" + (j + 1)).find(k => !mk.meshes.some(m => m.id === k)), pid = Array.from({length:MAX_PARTS}, (_, j) => "p" + (j + 1)).find(k => !mk.o.model.parts.some(p => p.id === k)); mk.meshes.push({id, v:toText(bytes), f:toText(f.flatMap(n => [n & 255, n >> 8]))});
      mk.o.model.parts.push({id:pid, name:varName(mk.o.model.parts, base), kind:"mesh", mesh:id, at:[0, 1, 2].map(j => ((a[j] + b[j]) / 2 - (j === 1 ? lo[1] : (lo[j] + hi[j]) / 2)) * s), size:size.map(v => Math.max(.5, v * s)), turn:[0, 0, 0], tint:x.hex || "", pin:"mid", on:""}); if (!i) mk.sel = pid;
    }); if (!mk.o.model.parts.length) mk.o.model.parts = clone(STARTERS.block.parts);
  }, () => `[data-mp="${mk.sel}"]`, `${file.name} is in.`, () => many > left ? `It had ${many.toLocaleString("en-GB")} triangles, and now it has ${left}. A game draws every triangle on every frame, so fewer is faster.` : `It has ${many} triangles.`);
}
const toText = l => { let s = ""; for (let i = 0; i < l.length; i += 8000) s += String.fromCharCode(...l.slice(i, i + 8000)); return btoa(s); };
/* Joins points that are close together until few enough triangles are left. */
function fewer({v, f}, most) {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; v.forEach((n, i) => { lo[i % 3] = Math.min(lo[i % 3], n); hi[i % 3] = Math.max(hi[i % 3], n); }); const big = Math.max(...hi.map((n, i) => n - lo[i])) || 1; let n = f.length / 3 > most ? 64 : 4096;
  for (let go = 0; go < 24; go++) {
    const cell = new Map(), to = [], pts = [], k = n / big; for (let i = 0; i < v.length; i += 3) { const key = Math.round((v[i] - lo[0]) * k) * 67108864 + Math.round((v[i + 1] - lo[1]) * k) * 8192 + Math.round((v[i + 2] - lo[2]) * k); let c = cell.get(key); if (c == null) { c = pts.length; cell.set(key, c); pts.push([0, 0, 0, 0]); } const p = pts[c]; p[0] += v[i]; p[1] += v[i + 1]; p[2] += v[i + 2]; p[3]++; to.push(c); }
    const seen = new Set(), out = []; for (let i = 0; i < f.length; i += 3) { const a = to[f[i]], b = to[f[i + 1]], c = to[f[i + 2]]; if (a === b || b === c || a === c) continue; const key = [a, b, c].sort((x, y) => x - y).join(); if (seen.has(key)) continue; seen.add(key); out.push(a, b, c); }
    if (out.length / 3 <= most && pts.length < 65536) { const use = new Map(), pv = [], pf = out.map(i => { let j = use.get(i); if (j == null) { j = use.size; use.set(i, j); const p = pts[i]; pv.push(p[0] / p[3], p[1] / p[3], p[2] / p[3]); } return j; }); return {v:pv, f:pf}; }
    n = Math.max(2, Math.min(n - 1, Math.floor(n * Math.sqrt(most / (out.length / 3)) * .98)));
  }
  return {v:[], f:[]};
}
/* Reads the triangles out of a .obj, .stl or .glb file, as a list of {v, f, hex}. */
function read3D(name, buf) {
  const no = why => { throw Object.assign(Error(why), {why}); }, view = new DataView(buf), kind = view.byteLength > 12 && view.getUint32(0, true) === 0x46546c67 ? "glb" : (name.toLowerCase().match(/\.(\w+)$/) || [])[1];
  if (kind === "obj") {
    const v = [], f = []; new TextDecoder().decode(buf).split(/\r?\n/).forEach(l => { const w = l.trim().split(/\s+/); if (w[0] === "v") v.push(+w[1] || 0, +w[2] || 0, +w[3] || 0); else if (w[0] === "f") { const at = w.slice(1).map(q => { const i = parseInt(q); return i < 0 ? v.length / 3 + i : i - 1; }).filter(i => i >= 0 && i < v.length / 3); for (let i = 2; i < at.length; i++) f.push(at[0], at[i - 1], at[i]); } }); return [{v, f}];
  }
  if (kind === "stl") {   // Z is up in these files
    const v = [], n = view.byteLength > 84 ? view.getUint32(80, true) : -1; if (view.byteLength === 84 + n * 50) for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const at = 84 + i * 50 + 12 + j * 12, g = k => view.getFloat32(at + k * 4, true); v.push(g(0), g(2), -g(1)); }
    else new TextDecoder().decode(buf).replace(/vertex\s+(\S+)\s+(\S+)\s+(\S+)/g, (_, a, b, c) => { v.push(+a, +c, -b); return ""; }); return [{v, f:v.filter((_, i) => i % 3 === 0).map((_, i) => i).slice(0, Math.floor(v.length / 9) * 3)}];
  }
  if (kind !== "glb") no("Use a .glb, .obj or .stl file. Blender can export all three.");
  let doc = null, bin = 0; for (let at = 12; at + 8 <= view.byteLength;) { const len = view.getUint32(at, true), t = view.getUint32(at + 4, true); if (t === 0x4e4f534a) doc = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, at + 8, len))); else if (t === 0x004e4942 && !bin) bin = at + 8; at += 8 + len; }
  if (!doc) no("This file is damaged. Export it again."); if ((doc.extensionsRequired || []).some(x => /draco|meshopt/i.test(x))) no("This file is compressed. Export it again with compression switched off.");
  const read = i => { const a = doc.accessors[i], b = doc.bufferViews[a.bufferView], [size, get] = {5126:[4, "getFloat32"], 5125:[4, "getUint32"], 5123:[2, "getUint16"], 5121:[1, "getUint8"], 5122:[2, "getInt16"], 5120:[1, "getInt8"]}[a.componentType], n = {SCALAR:1, VEC2:2, VEC3:3, VEC4:4}[a.type], step = b.byteStride || size * n, from = bin + (b.byteOffset || 0) + (a.byteOffset || 0), most = {5123:65535, 5121:255, 5122:32767, 5120:127}[a.componentType], out = []; for (let j = 0; j < a.count; j++) for (let k = 0; k < n; k++) { const v = view[get](from + j * step + k * size, true); out.push(a.normalized && most ? v / most : v); } return out; };
  const turnM = q => { const [x, y, z, w] = q; return [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0, 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0, 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0, 0, 0, 0, 1]; }, by = new Map();
  const walk = (i, up, deep) => {
    const n = doc.nodes[i]; if (!n || deep > 40) return; const s = n.scale || [1, 1, 1], r = turnM(n.rotation || [0, 0, 0, 1]).map((v, j) => j < 12 ? v * s[Math.floor(j / 4)] : v), t = n.translation || [0, 0, 0]; r[12] = t[0]; r[13] = t[1]; r[14] = t[2]; const m = joinM(up, n.matrix || r);
    if (n.mesh != null) doc.meshes[n.mesh].primitives.forEach(p => { if ((p.mode ?? 4) !== 4 || p.attributes.POSITION == null) return; const pts = read(p.attributes.POSITION), idx = p.indices != null ? read(p.indices) : pts.slice(0, pts.length / 3).map((_, j) => j), c = (((doc.materials || [])[p.material] || {}).pbrMetallicRoughness || {}).baseColorFactor, hex = c ? hexOf(c.slice(0, 3).map(v => v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055)) : ""; if (!by.has(hex)) by.set(hex, {v:[], f:[], hex}); const g = by.get(hex), base = g.v.length / 3; for (let j = 0; j < pts.length; j += 3) throughM(m, [pts[j], pts[j + 1], pts[j + 2]]).forEach(v => g.v.push(v)); idx.slice(0, idx.length - idx.length % 3).forEach(j => g.f.push(j + base)); });
    (n.children || []).forEach(j => walk(j, m, deep + 1));
  };
  const scene = (doc.scenes || [])[doc.scene || 0]; (scene ? scene.nodes : (doc.nodes || []).map((_, i) => i)).forEach(i => walk(i, SAME, 0)); return [...by.values()].filter(x => x.f.length);
}

