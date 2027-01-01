"use strict";
// Saving, moving around, and every screen except My Game and the test.
/* ---------- Saved progress ---------- */
const KEY = "state-and-pins-v3";
let canSave = true;
const blank = () => ({theme:null, mute:false, gameIntro:false, level:0, at:"home", open:0, openGame:false, openTest:false, openTest2:false, exam:1, chap:0, eng:"ue", work:{}, workId:null, duel:{}, duelAt:null, jam:null, lesson:null, tickets:[], name:"", hat:null, seen:null, arcade:{}, asks:{}, warm:null, bugs:{}, bug:null, openBugs:false, guest:null, kept:null, allBlocks:false, idea:null, mech:{}, build:null, mapAt:null, trace:false, voice:false, game:blankGame(), test:{tries:0, i:0, marks:[], done:null}, test2:{tries:0, i:0, marks:[], done:null},
  l:LEVELS.map(() => ({stage:"learn", card:0, learnt:false, guess:null, solved:false, skip:false, wires:null, parts:null, ops:{}, built:null, exp:false, hints:0, fails:0, sure:0, got:null, match:null, just:"", refl:""}))});
let S = blank();
try {
  const raw = localStorage.getItem(KEY);
  if (raw) { const d = JSON.parse(raw); if (d && Array.isArray(d.l) && d.l.length <= LEVELS.length && d.game && d.test) {
    const b = blank(); S = Object.assign(b, d, {l:b.l.map((x, i) => Object.assign(x, d.l[i]))});   // levels added since then start fresh
    if (d.l.length < CH1 && d.l.every(x => x.solved)) S.openTest = true;   // a test that was open stays open
  } }
  else {   // bring levels over from the version before the lessons were added
    const o = JSON.parse(localStorage.getItem("state-and-pins-v2") || "null");
    if (o && Array.isArray(o.l) && o.l.length <= LEVELS.length) {
      S.l = S.l.map((d, i) => !o.l[i] ? d : Object.assign(d, o.l[i], {learnt:!!(o.l[i].solved || o.l[i].guess != null)}, o.l[i].guess == null && !o.l[i].solved ? {stage:"learn"} : {}));
      S.name = o.name || ""; S.level = o.level || 0; S.open = o.open || 0;
      if (o.game && o.game.cfg) { Object.assign(S.game.cfg, o.game.cfg); S.game.note = o.game.note || ""; }
    }
  }
  [["test", QUIZ], ["test2", QUIZ2]].forEach(([k, q]) => {
    const t = S[k]; if (!t || t.i > q.length || (t.i === q.length && !t.done) || (t.done && t.done.marks.length > q.length)) { S[k] = blank()[k]; return; }
    if (t.done && t.done.marks.length < q.length) { const m = t.done.marks; t.done.of = m.length; if (t.i === m.length) t.i = q.length; while (m.length < q.length) m.push(null); }   // questions added since then show as new
  });
  fixGame(S.game); if (S.kept) fixGame(S.kept);
  try { if (S.guest) fixGame(S.guest.game); } catch (e) { S.guest = null; if (S.at === "game") S.at = "arcade"; }
  localStorage.setItem(KEY + "-test", "1"); localStorage.removeItem(KEY + "-test");
} catch (e) { canSave = false; }
["work", "duel", "mech"].forEach(k => { if (!S[k] || typeof S[k] !== "object") S[k] = {}; }); if (S.eng !== "cs") S.eng = "ue";
S.tickets = Array.isArray(S.tickets) ? S.tickets.filter(t => t && ["title", "q", "a"].every(k => typeof t[k] === "string")) : [];
if (!Array.isArray(S.seen)) S.seen = HATS.filter(h => h.lv != null ? S.l[h.lv].solved : h.id === "wizard" && S.test.done).map(h => h.id);   // outfits already earned before outfits existed
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { canSave = false; } };

/* ---------- Light and dark ---------- */
const sys = matchMedia("(prefers-color-scheme: dark)");
const dark = () => S.theme ? S.theme === "dark" : sys.matches;
function setTheme() { document.documentElement.dataset.theme = dark() ? "dark" : "light"; const b = document.getElementById("themeBtn"); if (b) b.setAttribute("aria-pressed", dark()); }
sys.addEventListener("change", setTheme); setTheme();

/* ---------- Moving around ---------- */
const $ = (q, el) => (el || document).querySelector(q), $$ = (q, el) => [...(el || document).querySelectorAll(q)];
const main = $("#main");
let L, D;                                   // the board on screen, and the learner's saved wires for it
let picked = null, sim = null, pos = -1, timer = null, drag = null, justDragged = false, watcher = null, assist = null;   // assist: the one step that a learner has asked for help with

const solvedCount = () => S.l.filter(d => d.solved).length;
const gameOpen = () => S.openGame || S.l.slice(0, CORE).every(d => d.solved);
/* Each level opens the next. Chapter 3 is different: all of it opens with My Game. */
const levelOpen = i => S.l[i].solved || S.l[i].skip || (chapterOf(i) === 2 ? gameOpen() : i <= S.open || (i > 0 && S.l[i - 1].solved)), unlock = i => { if (chapterOf(i) === 2) S.l[i].skip = true; else S.open = Math.max(S.open, i); };
const chapterDone = c => S.l.slice(CHAPTERS[c].from, CHAPTERS[c].to).filter(d => d.solved).length, chapterSize = c => CHAPTERS[c].to - CHAPTERS[c].from;
const testOpen = (k = 1) => k === 2 ? S.openTest2 || !!S.test2.done || chapterDone(1) === chapterSize(1) : S.openTest || !!S.test.done || chapterDone(0) === CH1;
const stageOpen = s => s === "learn" || (s === "predict" ? D.learnt || D.guess != null || D.skip || D.solved : 0) || (s === "build" ? D.guess != null || D.skip || D.solved : D.solved);

function go(where, stage) {
  stopRun(); stopGame(); stopTalk(); picked = null; gameErr = null; assist = null;
  if (typeof where === "number") { S.at = "level"; S.level = where; S.chap = chapterOf(where); if (stage) S.l[where].stage = stage; }
  else S.at = where === "guest" ? "game" : where;
  if (where !== "guest") S.guest = null;
  save(); render();
  const h = $("h1", main); if (h) { h.tabIndex = -1; h.focus({preventScroll:true}); }
  window.scrollTo({top:0, behavior:"instant"});
}

function render() {
  if (watcher) watcher.disconnect();
  renderTop(); drawLessonBar();
  if (S.at === "home") return renderHome();
  if (S.at === "arcade") return renderArcade();
  listWords(S.at === "game"); if (S.at === "game") return renderGame();
  if (S.at === "test") return renderTest();
  if (S.at === "bug") return S.bug == null ? renderBugs() : renderBug();
  if (S.at === "warm") return renderWarm();
  const page = {work:renderWork, duel:renderDuel, jam:renderJam, lesson:renderLesson, teach:renderTeach, vote:renderVote, map:renderMap}[S.at]; if (page) return page();
  L = LEVELS[S.level]; D = S.l[S.level];
  const real = ref => { const [a, b] = ref.split("."), n = nodeIn(L, a); return n && n.ins.concat(n.outs).some(p => p.id === b); };
  D.wires = (D.wires || L.start).filter(w => w.split(">").every(real));   // ignore damaged or out-of-date saves
  if (L.type === "parts" && !D.parts) D.parts = clone(L.startParts);
  if (!stageOpen(D.stage)) D.stage = "learn";
  document.title = `Level ${S.level + 1}: ${L.title} | State & Pins`;
  main.innerHTML = `<div class="lvl"><div><div class="ttl"><h1>${S.level + 1}. ${esc(L.title)}</h1><p class="concept">${esc(L.concept)}</p></div><p class="brief">${esc(L.brief)}</p></div>
    <nav aria-label="Steps in this level"><ol class="stages">${[["learn","Learn"],["predict","Predict"],["build","Build"],["reflect","Reflect"]].map(([k, t]) =>
      `<li><button data-stage="${k}" ${D.stage === k ? 'aria-current="step"' : ""} ${stageOpen(k) ? "" : "disabled"}>${t}</button></li>`).join("")}</ol></nav></div><div id="stage"></div>`;
  $$("[data-stage]").forEach(b => b.onclick = () => go(S.level, b.dataset.stage));
  ({learn:() => renderLearn(), predict:renderPredict, build:renderBuild, reflect:renderReflect})[D.stage]();
}

function renderTop() {
  const cur = k => (S.at === "game" && S.guest && !isRecipe(S.guest.id) ? "arcade" : S.at) === k ? 'aria-current="page"' : "";
  $("#top").innerHTML = `<button class="btn" id="homeBtn" ${cur("home")}>Main menu</button><nav aria-label="Levels in chapter ${S.chap + 1}: ${CHAPTERS[S.chap].name}"><ol class="levels">${LEVELS.map((l, i) => {
    if (chapterOf(i) !== S.chap) return "";
    const o = levelOpen(i), d = S.l[i].solved;
    return `<li><button data-l="${i}" class="${d ? "done" : ""}" ${o ? "" : "disabled"} ${S.at === "level" && S.level === i ? 'aria-current="page"' : ""} title="${esc(l.title)}" aria-label="Level ${i + 1}: ${esc(l.title)}${d ? ", solved" : o ? "" : ", locked"}">${i + 1}</button></li>`;
  }).join("")}${CHAPTERS.map((c, k) => k === S.chap ? "" : `<li class="chap"><button data-chap="${k}" title="Chapter ${k + 1}: ${c.name}" aria-label="Show chapter ${k + 1}: ${c.name}">${c.from + 1}\u2013${c.to}</button></li>`).join("")}</ol></nav><nav class="navs" aria-label="Play, make and test"><button class="btn" id="arcBtn" ${cur("arcade")}>Arcade</button><button class="btn" id="bugBtn" ${cur("bug")}>Bug lab</button><button class="btn" id="gameBtn" ${cur("game")} ${gameOpen() ? "" : 'disabled aria-label="My Game, opens after level 8" title="Opens after level 8"'}>My Game</button><button class="btn" id="testBtn" ${cur("test")} ${testOpen() || testOpen(2) ? "" : `disabled aria-label="Test, opens after level ${CH1}" title="Opens after level ${CH1}"`}>Test</button></nav>
  <div class="end"><button class="btn" id="guideBtn">Node guide</button><button class="btn" id="themeBtn" aria-pressed="${dark()}">Dark mode</button>${sndBtn()}<button class="btn" id="sumBtn">My summary</button></div>`;
  $("#guideBtn").onclick = () => openGuide();
  $("#themeBtn").onclick = () => { S.theme = dark() ? "light" : "dark"; save(); setTheme(); if (S.at === "home" && show3) { if ($("[data-hat]")) drawHats(); show3.paint(); } };
  $("#homeBtn").onclick = () => { go("home"); $("#homeBtn").focus({preventScroll:true}); tapMenu(); };
  $("#arcBtn").onclick = () => go("arcade");
  $("#bugBtn").onclick = () => openBug(null);
  $("#gameBtn").onclick = () => go("game");
  $("#testBtn").onclick = () => openTest(testOpen(2) && (S.test.done || !testOpen()) ? 2 : 1);
  $$("[data-chap]").forEach(b => b.onclick = () => { S.chap = +b.dataset.chap; save(); renderTop(); ($("[data-l]:not(:disabled)") || $("[data-chap]")).focus(); });
  $("#sumBtn").onclick = openSummary;
  $$("[data-l]").forEach(b => b.onclick = () => go(+b.dataset.l));
}

/* ---------- Main menu ---------- */
const nextLevel = () => { const i = S.l.findIndex((d, k) => !d.solved && levelOpen(k)); return i < 0 ? S.level : i; };
function renderHome() {
  document.title = "Main menu | State & Pins";
  const n = solvedCount(), i = nextLevel(), begun = S.l.some(d => d.learnt || d.guess != null || d.solved), won = ARCADE.filter(a => wonArcade(a.id)).length;
  const item = (id, t, note, off) => `<li><button data-m="${id}" ${off ? "disabled" : ""}><span class="t-exec">${glyph("exec")}</span><b>${t}</b><small>${esc(note)}</small></button></li>`;
  main.innerHTML = `<div class="home">
    <section class="menu"><div class="view"><canvas id="hv" width="1440" height="960" tabindex="0" role="img" aria-label="A live 3D level. A robot collects coins while enemies wander. Focus it and use the arrow keys to take over, and Space to jump."></canvas></div>
      <div class="in"><div class="front"><h1>State &amp; Pins</h1>
        <p class="lead">Learn how games think. Wire up rules with nodes, watch them run, then make a game of your own. The same ideas work in Unreal Engine and Unity.</p>
        <nav aria-label="Main menu"><ul class="mm">
          ${S.lesson ? item("lesson", "Today's lesson", S.lesson.title) : ""}
          ${item("play", n === LEVELS.length ? "Replay a level" : begun ? `Continue level ${i + 1}` : "Start level 1", n === LEVELS.length ? "Every level solved" : LEVELS[i].title)}
          ${warmPool().length > 2 ? item("warm", "Warm-up", "Three questions to keep it fresh") : ""}
          ${item("arcade", "Arcade", won ? `${won} of ${ARCADE.length} games won` : "Ten small games to play and open up")}
          ${item("bug", "Bug lab", bugsFixed() ? `${bugsFixed()} of ${BUGS.length} bugs fixed` : "Broken games for you to fix")}
          ${item("game", "My Game", gameOpen() ? S.game.cfg.title : "Opens after level 8", !gameOpen())}
          ${item("test", "Test", testOpen() || testOpen(2) ? (T(1).done ? `Best: ${T(1).done.best} of ${T(1).done.of || QUIZ.length}${T(2).done ? `, and ${T(2).done.best} of ${T(2).done.of || QUIZ2.length} in chapter 2` : testOpen(2) ? ". Chapter 2 is open" : ""}` : "Show what you know") : `Opens after level ${CH1}`, !testOpen() && !testOpen(2))}
          ${item("more", "Take it further", "Unreal, Unity and a game jam")}
          ${item("about", "What is this site for?", "A one-minute answer")}</ul></nav></div>
        <aside class="live" aria-labelledby="heroH"><h2 id="heroH">This scene runs on five values</h2>
          <div class="dials"><label class="t-float" for="hSpeed">${glyph("float")}<span>Speed <small>Float</small></span><b id="hSpeedV">4.5</b><input type="range" id="hSpeed" min="0" max="9" step="0.5" value="4.5"></label>
          <label class="t-int" for="hCoins">${glyph("int")}<span>Coins <small>Integer</small></span><b id="hCoinsV">6</b><input type="range" id="hCoins" min="0" max="15" value="6"></label>
          <div class="t-bool dial">${glyph("bool")}<span>Enemies chase <small>Boolean</small></span><b id="hChaseV">false</b><button class="sw" role="switch" aria-checked="false" id="hChase" aria-label="Enemies chase"></button></div>
          <label class="t-string" for="hText">${glyph("string")}<span>Name tag <small>String</small></span><input class="txt" type="text" id="hText" maxlength="14" value="Hello!"></label>
          <div class="t-exec dial">${glyph("exec")}<span>Jump <small>Event flow</small></span><button class="btn" id="hJump">Send the signal</button></div></div>
          <div class="bar"><b id="hvN">Score 0</b><button class="btn" id="hPause">Pause</button></div><p class="note" id="hTip">Select the scene, then use the arrow keys to take over.</p></aside></div></section>
    ${canSave ? "" : '<p class="note pad1">This page cannot save progress here. Copy your summary before you close it.</p>'}
    <section class="sect" id="about" aria-labelledby="aboutH"><div class="two"><div><h2 id="aboutH" tabindex="-1">What this site is for</h2>
        <p>Every game runs on rules, such as "when the player touches a coin, add 1 to the score". This site teaches you to build those rules yourself. It is made for Level 3 Games Development, and you do not need to have coded before.</p>
        <p>You build with nodes and wires, so you can see the logic run one step at a time. When a rule goes wrong, the site shows you the exact node and tells you why.</p></div>
      <ol class="route"><li><b>Play</b><span>Try ten small games in the arcade and look inside them.</span></li><li><b>Learn</b><span>Solve ${LEVELS.length} levels in three chapters. Each one teaches its ideas first.</span></li><li><b>Fix</b><span>Find out why a game is broken in the Bug lab, then repair it.</span></li><li><b>Make</b><span>Draw your own level, program the rules, and share the game with a classmate.</span></li><li><b>Build</b><span>Take the same ideas into Unreal Engine or Unity, with help when you want it.</span></li><li><b>Show</b><span>Take the test, then copy a summary into your coursework.</span></li></ol></div>
      <h3>One rule, three places</h3><p class="note">Learn it here and you can read it in both engines.</p>
      <div class="three"><figure><figcaption>Here</figcaption>${row(mini("event", "Player touches a coin", ""), link("exec", true, ""), mini("act", "Add to score", "+ 1"))}</figure>
        <figure><figcaption>Unreal Engine 5 Blueprint</figcaption>${row(mini("event", "On Component Begin Overlap", ""), link("exec", true, ""), mini("act", "Set Score", "Score + 1"))}</figure>
        <figure><figcaption>Unity C#</figcaption><pre><code>void OnTriggerEnter(Collider other)
{
    score += 1;
}</code></pre></figure></div></section>
    <section class="sect" id="levels" aria-labelledby="levH"><h2 id="levH" tabindex="-1">Choose a level</h2><p class="note">${n} of ${LEVELS.length} solved. Each level opens the next. Chapter 3 opens together with My Game. <button class="link" id="mapBtn">See how the ideas fit together</button></p>
      ${CHAPTERS.map((c, ci) => `<div class="chapt"><h3>Chapter ${ci + 1}: ${c.name}</h3><p>${c.is}</p><b>${chapterDone(ci)} of ${chapterSize(ci)}</b><button class="link" data-tr="${ci}" aria-label="Watch the trailer for chapter ${ci + 1}">Watch the trailer</button></div>
      <ol class="lvs">${LEVELS.map((l, k) => { if (chapterOf(k) !== ci) return ""; const o = levelOpen(k), d = S.l[k].solved; return `<li><button data-lv="${k}" ${o ? "" : "disabled"} class="${d ? "done" : ""}"><svg class="scene" viewBox="${l.type === "parts" ? "0 0 220 110" : "0 0 300 128"}" aria-hidden="true">${l.type === "parts" ? partPreview("player", ["Mesh","Collider","Movement","Health"]) : l.scene(l.cases[0].init)}</svg><b>${k + 1}. ${esc(l.title)}</b><span>${esc(l.concept)}</span><i>${d ? "Solved" : o ? (S.l[k].learnt ? "In progress" : "Open") : `Opens after level ${ci === 2 ? CORE : k}`}</i></button></li>`; }).join("")}</ol>`).join("")}</section>
    <section class="sect" aria-labelledby="moreH"><h2 id="moreH" tabindex="-1">Take it further</h2><p class="note">None of this is needed for the levels or the tests.</p>
      <ul class="plist">${[["work", "Engine workshop", "Build a coin, a locked door, a fire trap and a guard in Unreal Engine 5 or Unity. The first projects show every step, and the later ones leave more to you."], ["duel", "Two ways to build it", "Two answers that both work. Which one suits the job? Choose, give your reason, then see what happens when the situation changes."], ["jam", "Game jam", "Draw three cards and make a game that fits them. Good on your own, and better with a group."]].map(([k, t, d]) => `<li><div><h2>${t}</h2><p>${d}</p></div><button class="btn" data-m="${k}" aria-label="Open: ${t}">Open</button></li>`).join("")}</ul></section>
    ${get3D() ? `<section class="sect" aria-labelledby="hatH"><h2 id="hatH">Dress your player</h2><p class="note">Earn an outfit for every level you solve. You wear it in every game you play.</p>
      <ul class="hats">${[{id:null, name:"No outfit"}, ...HATS].map(h => { const o = !h.id || hatOpen(h); return `<li><button data-hat="${h.id || ""}" aria-pressed="${(S.hat || null) === h.id}" ${o ? "" : "disabled"}><canvas width="240" height="240" aria-hidden="true"></canvas><b>${h.name}</b><span>${h.id ? (o ? "Earned" : h.how) : "Just the robot"}</span></button></li>`; }).join("")}</ul></section>` : ""}</div>`;
  const jump = id => { const h = $(id); h.scrollIntoView({block:"start"}); h.focus({preventScroll:true}); };
  $$("[data-m]").forEach(b => b.onclick = () => ({play:() => n === LEVELS.length ? jump("#levH") : go(i), arcade:() => go("arcade"), bug:() => openBug(null), warm:startWarm, game:() => go("game"), test:() => $("#testBtn").click(), about:() => jump("#aboutH"), more:() => jump("#moreH"), lesson:() => go("lesson"), work:() => openWork(null), duel:() => openDuel(null), jam:() => go("jam")})[b.dataset.m]());
  $(".mm").onkeydown = e => { const l = $$("[data-m]:not(:disabled)"), at = l.indexOf(document.activeElement), d = {ArrowDown:1, ArrowUp:-1}[e.key]; if (d) { e.preventDefault(); l[(at + d + l.length) % l.length].focus(); } };
  $$("[data-lv]").forEach(b => b.onclick = () => go(+b.dataset.lv));
  $$("[data-tr]").forEach(b => b.onclick = () => openTrailer(+b.dataset.tr));
  $("#mapBtn").onclick = () => go("map");
  $$("[data-hat]").forEach(b => b.onclick = () => { S.hat = b.dataset.hat || null; save(); $$("[data-hat]").forEach(x => x.setAttribute("aria-pressed", x === b)); sfx("appear"); });
  drawHats(); homeStage();
}

/* ---------- Outfits ---------- */
const wonArcade = id => !!(S.arcade[id] && S.arcade[id].time != null);
const hatOpen = h => h.lv != null ? S.l[h.lv].solved : h.id === "wizard" ? !!T(1).done : h.id === "sleuth" ? firstBugs() : h.id === "gear" ? builtMechs().length >= 5 : ARCADE.filter(a => wonArcade(a.id)).length >= 5;
const homeLook = () => dark() ? "night" : "meadow";
/* Draws one still picture with the shared 3D canvas, then copies it on to a small one. */
function still(cv, w, o) {
  const r3 = o.view === "2d" ? null : get3D(), x = cv.getContext("2d");
  if (!r3) { x.setTransform(cv.width / ARENA.w, 0, 0, cv.width / ARENA.w, 0, 0); return flat(x, w, lookOf(o.look, w.cfg), "sans-serif", o); }
  r3.draw(w, Object.assign({size:Math.round(cv.height * 1.5)}, o)); const g = r3.canvas; x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(g, (g.width - g.height * cv.width / cv.height) / 2, 0, g.height * cv.width / cv.height, g.height, 0, 0, cv.width, cv.height);
}
const alone = () => ({player:thing("player", 240, 160), things:[], over:null});
function drawHats() { $$("[data-hat]").forEach(b => still($("canvas", b), alone(), {look:homeLook(), cam:[262, 252, 62, 240, 160, 32], fov:42, hat:b.dataset.hat || null, dim:b.disabled})); }
/* A short celebration when something new is earned. It opens once for each outfit. */
function celebrate(title, id) {
  const h = HATS.find(x => x.id === id); if (!hatOpen(h) || S.seen.includes(h.id) || !get3D() || $("dialog[open]")) return;
  S.seen.push(h.id); save();
  const d = $("#pop"), w = alone(), back = document.activeElement, k = LOOKS[homeLook()];
  d.innerHTML = `<h2 id="popH">${esc(title)}</h2><p>You earned a new outfit: <b>${h.name}</b>.</p><div class="view"><canvas id="pv" width="1440" height="960" role="img" aria-label="Your robot jumps for joy, wearing the ${h.name.toLowerCase()}"></canvas></div><div class="row"><button class="btn main" id="popYes">Wear it</button><button class="btn" id="popNo">Not now</button></div>`;
  d.className = "cheer"; d.onclose = () => { if (back && back.isConnected) back.focus({preventScroll:true}); else main.focus({preventScroll:true}); if (S.at === "game") drawGame(); };
  $("#popYes").onclick = () => { S.hat = h.id; save(); d.close(); }; $("#popNo").onclick = () => d.close();
  if (S.at === "game" && world) still($("#cv"), world, {look:G().cfg.look, view:G().cfg.view});   // leaves a picture behind while the 3D canvas is borrowed
  d.showModal(); clearFx(); get3D().reset(); sfx("tada");
  if (!calm.matches) for (let i = 0; i < 90; i++) FX.bits.push({x:150 + Math.random() * 180, y:90 - Math.random() * 120, y0:120 + Math.random() * 70, vx:(Math.random() - .5) * 60, vy:-20 - Math.random() * 60, t:.8 + Math.random() * 1.6, c:[k.coin, k.enemy, "#3ddbd9", "#7aa7ff", "#ff86d6"][i % 5]});
  let was = performance.now(); const loop = t => {
    if (!d.open || !$("#pv")) return; const dt = Math.min(.05, Math.max(0, (t - was) / 1000)), p = w.player; was = t;
    if (!calm.matches) { if (!p.z) { p.vz = 120; p.z = .01; } p.vz -= 420 * dt; p.z = Math.max(0, p.z + p.vz * dt); stepFx(dt); }
    paint($("#pv"), w, {look:homeLook(), view:"3d", live:!calm.matches, hat:h.id, cam:[262, 330, 78, 240, 150, 34], fov:40}); if (!calm.matches) requestAnimationFrame(loop);
  }; requestAnimationFrame(loop);
}

/* ---------- Arcade ---------- */
function renderArcade() {
  document.title = "Arcade | State & Pins";
  main.innerHTML = `<div class="arc"><h1>Arcade</h1><p class="brief">Ten small games, built from the same nodes you learn here. One variable runs each of them. Play it, look inside, then change it. You cannot break anything.</p>
    <ul class="cabs">${ARCADE.map(a => { const b = S.arcade[a.id] || {}; return `<li><canvas width="720" height="480" data-shot="${a.id}" aria-hidden="true"></canvas><div class="cab"><h2>${a.cfg.title}</h2><p>${esc(a.how)}</p>
      <p class="runs t-${a.type}">${glyph(a.type)}<span>Run by <b>${a.runs}</b>, ${/^[IOE]/.test(TYPES[a.type].name) ? "an" : "a"} ${TYPES[a.type].name}</span></p><div class="bar"><button class="btn main" data-ar="${a.id}" aria-label="Play ${a.cfg.title}">Play</button><span class="note">${b.time != null ? `Won in ${b.time} s` : b.score != null ? `Best score ${b.score}` : ""}</span></div></div></li>`; }).join("")}
      <li class="swap"><div class="cab"><h2>Play a classmate's game</h2><p>Ask them for the code or the file from <b>Share my game</b>, then paste it or open it here. It opens as a copy, so you can look inside and change it.</p>
        <label for="codeIn">Game code</label><textarea id="codeIn" spellcheck="false" autocomplete="off" placeholder="SP1-"></textarea><div class="bar"><button class="btn main" id="codeGo">Open the game</button><button class="btn" id="codeFile">Open a file</button><input type="file" id="codePick" accept=".txt,text/plain" hidden></div><p class="varmsg" id="codeMsg" role="alert"></p></div></li></ul></div>`;
  $$("[data-shot]").forEach(cv => { const a = ARCADE.find(x => x.id === cv.dataset.shot), g = arcadeGame(a), w = makeWorld(g.cfg); still(cv, w, {look:g.cfg.look, cam:[240, 520, 330, 240, 128, 0], fov:38}); });
  $$("[data-ar]").forEach(b => b.onclick = () => openGuest(b.dataset.ar));
  $("#codeFile").onclick = () => $("#codePick").click(); $("#codePick").onchange = async e => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; if (f.size > 1e6) { $("#codeMsg").textContent = "That file is too big to be a game."; return; } $("#codeIn").value = await f.text(); $("#codeGo").click(); };
  $("#codeGo").onclick = () => {
    const t = $("#codeIn").value.trim(), got = t && unpackGame(t);
    if (got) return openGuest(null, got.game, got.by);
    $("#codeMsg").textContent = !t ? "Paste a code first." : t.includes(CODE) ? "Part of this code is missing. Copy it again, from SP1- to the very end." : "This is not a game code. A code starts with SP1- and is one long line of letters and numbers."; $("#codeIn").focus();
  };
}
/* A guest is somebody else's game, open on the My Game screen as a copy. The learner's own game is never touched. */
function openGuest(id, game, by) {
  const a = demoOf(id), g = a ? arcadeGame(a) : game; g.best = a && S.arcade[id] ? clone(S.arcade[id]) : null;
  S.guest = {id:a ? id : null, by:by || "", game:g, inside:false, edited:false, first:a ? null : clone(g)}; goalShown = null; go("guest");
}
const guestInfo = () => S.guest && demoOf(S.guest.id);
function showInside(v) { S.guest.inside = v; save(); $(".studio").classList.toggle("shut", !v); $(".acts").classList.toggle("shut", !v); $("#lookIn").textContent = v ? "Hide the nodes" : "Look inside"; $("#lookIn").setAttribute("aria-expanded", v); if (v) renderRule(); drawGame(); }
function keepGuest(sure) {
  if (S.kept && sure !== true) {   // there is room for two games, so say which one would go
    const d = $("#pop"); d.className = ""; d.onclose = null;
    d.innerHTML = `<h2 id="popH">Replace ${esc(S.kept.cfg.title)}?</h2><p>You can keep two games. ${esc(S.game.cfg.title)} becomes your other game, and ${esc(S.kept.cfg.title)} is removed. To save it first, swap to it in My Game and copy its code with Share my game.</p><div class="row"><button class="btn main" id="popNo">Keep it</button><button class="btn" id="popYes">Replace it</button></div>`;
    $("#popNo").onclick = () => d.close(); $("#popYes").onclick = () => { d.close(); keepGuest(true); }; d.showModal(); return;
  }
  S.kept = S.game; S.game = Object.assign(clone(S.guest.game), {best:null, note:"", played:true, had:RECIPES.filter(r => mechPasses(S.guest.game, r)).map(r => r.id)}); S.build = null; S.gameIntro = true; go("game"); $("#strip").scrollIntoView({block:"nearest"});
}
function drawTries() {
  const a = guestInfo(), list = a ? a.tries : [["start", "Which variables does this game use? Find the rule that changes each one."], ["exit", "How do you win? Find the node that decides."], ["enemy", "Change one number to make the game harder, then play it again."]];
  $("#goals").innerHTML = list.map(([k, t]) => `<li><p>${esc(t)}</p><button class="btn" data-go="${k}">Open "${esc(ruleName(G().cfg, k))}"</button></li>`).join("");
  $$("[data-go]").forEach(b => b.onclick = () => { if (!S.guest.inside) showInside(true); openTab(b.dataset.go); focusTab(); });
}
function openShare() {
  if (playing) { stopGame(); refresh(); }
  const d = $("#pop"), g = S.game; d.className = ""; d.onclose = null;
  d.innerHTML = `<h2 id="popH">Share ${esc(g.cfg.title)}</h2><p>Copy this code and send it to a classmate. They paste it into the arcade to play your game, look inside it and change their own copy.</p>
    <label for="by">Made by (optional, and anyone with the code can see it)</label><input class="txt" id="by" maxlength="24" autocomplete="off" value=""><p class="note" id="codeLong" hidden></p><label for="codeOut">Game code</label><textarea id="codeOut" readonly spellcheck="false"></textarea>
    <div class="row"><button class="btn main" id="codeCopy">Copy the code</button><button class="btn" id="codeSave">Save as a file</button>${canLink ? '<button class="btn" id="linkCopy">Copy a link</button>' : ""}<button class="btn" id="popNo">Close</button><span role="status" id="codeSaid"></span></div>`;
  const fill = () => { const c = $("#codeOut").value = packGame(g, $("#by").value.trim()), long = c.length > 12000; $("#codeSaid").textContent = ""; $("#codeLong").hidden = !long; if (long) $("#codeLong").textContent = `This code is ${Math.round(c.length / 1000)} thousand letters long, because models and recorded sounds need a lot of numbers. A file is easier to send.`; if ($("#linkCopy")) $("#linkCopy").hidden = long; }; fill(); $("#by").oninput = fill;
  $("#codeSave").onclick = () => { saveText((g.cfg.title.replace(/[^\w -]/g, "").trim() || "my game") + ".txt", $("#codeOut").value); $("#codeSaid").textContent = "Saved. It is in your Downloads folder."; };
  $("#popNo").onclick = () => d.close(); $("#codeCopy").onclick = async () => { const ok = await copyFrom($("#codeOut")); $("#codeSaid").textContent = ok ? "Copied. Paste it into a message." : "Your browser blocked copying. The code is selected, so press Ctrl+C (Cmd+C on a Mac)."; };
  if ($("#linkCopy")) $("#linkCopy").onclick = async () => $("#codeSaid").textContent = await copyText(linkTo("play=" + $("#codeOut").value)) ? "Copied. The link is long, so if an app cuts it short, send the code." : "Your browser blocked copying. Send the code instead.";
  d.showModal();
}
function saveText(name, text) { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], {type:"text/plain"})); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
async function copyText(text) { const a = document.createElement("textarea"); a.value = text; a.style.cssText = "position:fixed;opacity:0"; ($("dialog[open]") || document.body).append(a); const ok = await copyFrom(a); a.remove(); return ok; }
async function copyFrom(t) {
  try { await navigator.clipboard.writeText(t.value); return true; }
  catch (e) { t.focus(); t.select(); try { return document.execCommand("copy"); } catch (x) { return false; } }
}

const SURE = ["", "Just guessing", "Fairly sure", "Certain"];
function renderPredict() {
  const p = L.predict;
  $("#stage").innerHTML = `<section class="focus"><h2>${esc(p.q)}</h2><p class="note">A guess is fine. You will find out by building it.</p>
    <div class="opts">${mixed(p.q, p.opts.length).map(i => `<button aria-pressed="${D.guess === i}" data-o="${i}">${esc(p.opts[i])}</button>`).join("")}</div>
    <div class="sure" id="sure" ${D.guess == null ? "hidden" : ""}><h3 id="sureH">How sure are you?</h3><div class="row" role="group" aria-labelledby="sureH">${[1, 2, 3].map(i => `<button class="btn" aria-pressed="${D.sure === i}" data-su="${i}">${SURE[i]}</button>`).join("")}</div></div></section>`;
  $$("[data-o]").forEach(b => b.onclick = () => { D.guess = +b.dataset.o; save(); $$("[data-o]").forEach(x => x.setAttribute("aria-pressed", x === b)); $("#sure").hidden = false; $('[data-stage="build"]').disabled = false; $("#sure").scrollIntoView({block:"nearest"}); });
  $$("[data-su]").forEach(b => b.onclick = () => { D.sure = +b.dataset.su; go(S.level, "build"); });
}

function renderReflect() {
  const i = S.level, end1 = i === CH1 - 1, end2 = i === CH2 - 1, end3 = i === LEVELS.length - 1, last = end1 || end2, half = i === CORE - 1;
  if (last || half) S.openGame = true; if (end1) S.openTest = true; if (end2) S.openTest2 = true;
  const f = (id, q, v) => `<div class="field"><label for="${id}">${esc(q[0])}</label><p class="note" id="${id}N">${esc(q[1])}</p><textarea id="${id}" aria-describedby="${id}N">${esc(v)}</textarea></div>`;
  $("#stage").innerHTML = `<section class="focus"><h2>Put it in your own words</h2><p class="note">One or two sentences each. They go into your summary, ready for your coursework or blog.</p>
    ${f("just", L.just, D.just)}<div id="other"></div>${f("refl", L.reflect, D.refl)}
    ${gameOpen() ? `<div class="mine"><h3>Use it in your own game</h3><p>${esc(MINE[i][1])}</p><button class="btn" id="mineBtn">Try it in My Game</button></div>` : ""}
    <div class="bar"><button class="btn main" id="nextBtn">${end1 ? "Take the test" : end2 ? "Take the chapter 2 test" : end3 ? "Back to the main menu" : "Go to level " + (i + 2)}</button>${last ? `<button class="btn" id="chapNow">Start chapter ${end1 ? 2 : 3}: ${CHAPTERS[end1 ? 1 : 2].name}</button>` : ""}${half ? `<button class="btn" id="extNow">See chapter 3: ${CHAPTERS[2].name}</button><span class="note">My Game is open now, and so is chapter 3, which is full of ideas for it. Two more levels open the test.</span>` : ""}</div>${(() => { const w = WORKS.find(x => x.lv === i), d = DUELS.findIndex(x => x.lv === i); return w || d > -1 ? `<p class="note">Want more on this? ${w ? `<button class="link" id="toWork">Build it in ${ENG[S.eng]}: ${esc(w.title.toLowerCase())}</button>` : ""} ${d > -1 ? `<button class="link" id="toDuel">Two ways to build it: ${esc(DUELS[d].title)}</button>` : ""}</p>` : ""; })()}</section>`;
  if ($("#toWork")) $("#toWork").onclick = () => openWork(WORKS.find(x => x.lv === i).id); if ($("#toDuel")) $("#toDuel").onclick = () => openDuel(DUELS.findIndex(x => x.lv === i));
  $("#just").oninput = e => { D.just = e.target.value; save(); drawOther(); }; drawOther();
  $("#refl").oninput = e => { D.refl = e.target.value; save(); };
  $("#nextBtn").onclick = () => last ? openTest(end2 ? 2 : 1) : end3 ? go("home") : go(i + 1); if (last) $("#chapNow").onclick = () => go(i + 1);
  if (last || half) renderTop(); if (half) $("#extNow").onclick = () => { S.chap = 2; go(CH2); };
  if ($("#mineBtn")) $("#mineBtn").onclick = () => { S.idea = i; go("game"); openTab(MINE[i][0]); };
}

/* Learners write first. Then they can read another answer, and check their own against the two points that it makes. */
function drawOther() {
  const el = $("#other"), [text, pts] = MODEL[S.level], n = D.just.trim().length;
  if (D.got) {
    if (el.dataset.open) return; el.dataset.open = 1;
    el.innerHTML = `<section class="other" aria-labelledby="otH"><h3 id="otH">Another good answer</h3><p>${esc(text)}</p><fieldset><legend>Which of these does your answer say?</legend>${pts.map((t, i) => `<label><input type="checkbox" data-got="${i}" ${D.got[i] ? "checked" : ""}> ${esc(t[0].toUpperCase() + t.slice(1))}</label>`).join("")}</fieldset><p class="note" id="otSay" role="status"></p></section>`;
    const tell = () => $("#otSay").textContent = D.got.every(Boolean) ? "Yours covers both. Does it say anything that this one misses?" : "Add what is missing to your answer above, in your own words.";
    $$("[data-got]", el).forEach(c => c.onchange = () => { D.got[+c.dataset.got] = c.checked; save(); tell(); }); return tell();
  }
  if (!$("#otBtn")) { el.innerHTML = '<div class="bar"><button class="btn" id="otBtn">Compare with another answer</button><span class="note" id="otWhy"></span></div>'; $("#otBtn").onclick = () => { D.got = [false, false]; save(); drawOther(); const h = $("#otH"); h.tabIndex = -1; h.focus({preventScroll:true}); }; }
  $("#otBtn").disabled = n < 25; $("#otWhy").textContent = n < 25 ? "Write your own first." : "";
}
/* ---------- Bug lab: screens ----------
   Three steps, in the order a programmer works: make the bug happen, find the block to blame, fix it. Until the
   block is found, a failed test says only that something is wrong, never where. */
const bugOpen = i => S.openBugs || S.l[BUGS[i].lv].solved, bugsFixed = () => BUGS.filter((b, i) => S.bugs[i] && S.bugs[i].solved).length, firstBugs = () => BUGS.slice(0, BUGS1).every((b, i) => S.bugs[i] && S.bugs[i].solved);
const bugAt = i => S.bugs[i] || (S.bugs[i] = {played:false, miss:[], found:false, solved:false, wires:BUGS[i].start.slice(), ops:clone(BUGS[i].ops)});
let blamed = null;
function openBug(i) { blamed = null; S.bug = i; go("bug"); }
function renderBugs() {
  document.title = "Bug lab | State & Pins";
  main.innerHTML = `<div class="arc"><h1>Bug lab</h1><p class="brief">These games are broken on purpose. Read what the player says, make it happen yourself, find the node to blame, then put it right. You will do the same job in Unreal and Unity.</p>
    <div class="bar"><button class="btn" id="howBug">How to find a bug</button><b>${bugsFixed()} of ${BUGS.length} fixed</b></div>
    <ul class="cabs">${BUGS.map((b, i) => { const l = LEVELS[b.lv], o = bugOpen(i), d = S.bugs[i]; return `<li class="${o ? "" : "off"}"><svg class="scene" viewBox="0 0 300 128" aria-hidden="true">${l.scene(l.cases[0].init)}</svg><div class="cab"><h2>${esc(b.title)}</h2><p class="said">${esc(b.report)}</p>
      <div class="bar"><button class="btn main" data-bug="${i}" ${o ? "" : "disabled"} aria-label="${esc(b.title)}: ${d && d.solved ? "look again" : "investigate"}">${!d || !d.played ? "Investigate" : d.solved ? "Look again" : "Carry on"}</button><span class="note">${!o ? `Opens after level ${b.lv + 1}` : !d ? "" : d.solved ? `Fixed: ${esc(b.kind.toLowerCase())}` : d.found ? "Cause found" : ""}</span></div></div></li>`; }).join("")}</ul></div>`;
  $("#howBug").onclick = () => openGuide("debug");
  $$("[data-bug]").forEach(b => b.onclick = () => openBug(+b.dataset.bug));
}
function renderBug() {
  const i = S.bug, b = BUGS[i]; if (!b || !bugOpen(i)) { S.bug = null; return renderBugs(); }
  L = bugLevel(b); D = bugAt(i);
  D.wires = D.wires.filter(w => w.split(">").every(ref => { const [a, p] = ref.split("."), n = nodeIn(L, a); return n && n.ins.concat(n.outs).some(x => x.id === p); }));
  document.title = `${b.title} | State & Pins`;
  main.innerHTML = `<div class="lvl"><div><div class="ttl"><h1>${esc(b.title)}</h1><p class="concept">Bug ${i + 1} of ${BUGS.length}</p></div><p class="brief said">${esc(b.report)}</p></div><ol class="stages steps" id="bugSteps" aria-label="Steps"></ol></div>
    ${workHtml(boardHtml(D.found ? "play" : "suspect"), false)}<div id="bugEnd"></div>`;
  bindBoard(); bindRun();
  $$("[data-ch]").forEach(x => x.onclick = () => blame(x.dataset.ch));
  $("#resetBoard").hidden = !D.found;
  $("#resetBoard").onclick = () => { D.wires = b.start.slice(); D.ops = clone(b.ops); picked = null; stopRun(); save(); renderBug(); };
  refresh();
}
function blame(id) {
  const b = BUGS[S.bug]; stopRun();
  if (!id || b.at.includes(id)) { D.found = true; blamed = null; save(); renderBug(); $("#play").focus({preventScroll:true}); if (id) sfx("right"); return; }
  if (!D.miss.includes(id)) D.miss.push(id); blamed = id; save(); refresh();
}
/* Hides which block failed. A crash still names the block that was running, as a real error message does. */
function veil(s) {
  const z = s.steps[s.steps.length - 1]; if (!z.fail) return s;
  Object.assign(z, z.fail.halt ? {crash:true, msg:`Error: the game stopped while running ${nodeIn(L, z.node).title}.`} : {node:null, msg:"The game ran to the end, but this test did not pass."}, {bug:true, fail:null, wires:[]}); return s;
}
function refreshBug() {
  const b = BUGS[S.bug], cur = curStep(), end = sim && pos === sim.steps.length - 1, at = D.found ? 2 : D.played ? 1 : 0;
  refreshPins(cur, null); drawState(cur);
  $("#bugSteps").innerHTML = ["Make it happen", "Find the cause", "Fix it"].map((t, k) => `<li ${at === k && !D.solved ? 'aria-current="step"' : ""} class="${k < at || D.solved ? "was" : ""}">${t}</li>`).join("");
  $$("[data-ch]").forEach(x => { x.disabled = !D.played; x.closest(".node").classList.toggle("ruled", D.miss.includes(x.dataset.ch)); });
  if (D.found) {
    if (cur && cur.fail) say("stop", `${nodeIn(L, cur.node).title}: this is where it went off course`, cur.fail.why);
    else if (end && sim.ok) say("win", "Fixed. Every test passed.", "You made it happen, found the cause, and tested the fix. That is debugging.", ["See what to remember", () => { $("#bugEnd").scrollIntoView({block:"nearest"}); $("#bugEnd .btn").focus({preventScroll:true}); }]);
    else if (cur) say("", `Test ${cur.ci + 1} of ${L.cases.length}`, cur.msg);
    else if (picked) sayPicked("");
    else if (D.solved) say("win", `Fixed: ${b.kind.toLowerCase()}`, b.why);
    else say("guide", `You found it. ${b.why}`, "Now put it right. Change a wire or a setting, then press Play. Every test must pass, not only the one that failed.");
  }
  else if (cur && cur.bug) say("stop", cur.crash ? "The game stopped with an error. That is the bug." : "There it is. That is the bug.", `This test did not pass: "${L.cases[cur.ci].label}". Now select the node you think is to blame. Press Step to go through it again slowly.`);
  else if (cur) say("", `Test ${cur.ci + 1} of ${L.cases.length}`, cur.msg);
  else if (blamed) { const n = nodeIn(L, blamed); say("", `It is not ${n.title}.`, b.near[blamed] || NEAR[n.kind] || NEAR[n.kind === "entry" ? "event" : "action"], D.miss.length > 2 ? ["Show me the cause", () => blame(null)] : null); }
  else if (D.played) say("", "Which node is to blame?", "Select it on the board. Press Step to watch the game again, one node at a time.");
  else say("", "First, make it happen.", "Press Play and watch the nodes run. Look for the moment that matches what the player said.");
  const next = BUGS.findIndex((x, k) => bugOpen(k) && !(S.bugs[k] && S.bugs[k].solved));
  $("#bugEnd").innerHTML = !D.solved ? "" : `<section class="exp" aria-labelledby="memH"><h2 id="memH">What to remember: ${esc(b.kind.toLowerCase())}</h2><p>${esc(b.learn)}</p><p class="eng"><b>To find it in Unreal:</b> ${esc(b.ue)}.<br><b>To find it in Unity:</b> ${esc(b.cs)}.</p><div class="bar">${next < 0 ? "" : '<button class="btn main" id="bugNext">Next bug</button>'}<button class="btn ${next < 0 ? "main" : ""}" id="bugAll">Back to the Bug lab</button></div></section>`;
  if ($("#bugNext")) $("#bugNext").onclick = () => openBug(next);
  if ($("#bugAll")) $("#bugAll").onclick = () => openBug(null);
}

/* ---------- Warm-up: three questions from earlier levels ----------
   Remembering an idea after a gap is what makes it stick, so questions that went wrong come back first, then the oldest. */
const warmPool = () => LEARN.flatMap((l, i) => S.l[i].learnt || S.l[i].solved ? l : []).filter(k => LESSONS[k].ask);
function startWarm() {
  const rank = k => { const a = S.asks[k]; return !a ? 0 : a.ok ? a.at : a.at - 1e14; };
  S.warm = {list:mix(warmPool()).sort((a, b) => rank(a) - rank(b)).slice(0, 3), i:0, miss:[]}; go("warm");
}
function renderWarm() {
  document.title = "Warm-up | State & Pins"; const w = S.warm; if (!w || !w.list.length) { S.at = "home"; return renderHome(); }
  const n = w.list.length;
  if (w.i >= n) {
    const more = nextLevel(), left = solvedCount() < LEVELS.length;
    main.innerHTML = `<div class="quiz"><h1>Warm-up done</h1><p class="brief" style="margin-top:8px">${w.miss.length ? `${n - w.miss.length} of ${n} right first time. The others will come back in your next warm-up.` : `All ${n} right first time.`}</p>
      <ul class="res">${w.list.map(k => `<li><b>${esc(LESSONS[k].name)}</b><span>${w.miss.includes(k) ? "To revisit" : "Remembered"}</span>${w.miss.includes(k) ? `<button class="btn" data-again="${k}">Read it again</button>` : ""}</li>`).join("")}</ul>
      <div class="bar"><button class="btn main" id="wOn">${left ? `Continue level ${more + 1}` : "Back to the main menu"}</button><button class="btn" id="wMore">Three more questions</button></div></div>`;
    $$("[data-again]").forEach(b => b.onclick = () => openGuide(b.dataset.again)); $("#wOn").onclick = () => go(left ? more : "home"); $("#wMore").onclick = startWarm; return;
  }
  const k = w.list[w.i];
  main.innerHTML = `<div class="quiz"><h1>Warm-up: question ${w.i + 1} of ${n}</h1><ol class="dots" aria-hidden="true">${w.list.map((_, j) => `<li class="${j < w.i ? "was" : j === w.i ? "is" : ""}"></li>`).join("")}</ol><div id="warmQ">${askHtml(k, mix(LESSONS[k].ask[1].map((_, j) => j)))}</div>
    <div class="bar"><button class="btn main" id="wNext" hidden>${w.i === n - 1 ? "Finish" : "Next question"}</button></div></div>`;
  bindAsk(k, $("#warmQ"), first => { if (!first) w.miss.push(k); $("#wNext").hidden = false; $("#wNext").focus({preventScroll:true}); });
  $("#wNext").onclick = () => { w.i++; go("warm"); };
}

/* ---------- Take it further: the engine workshop, two ways to build it, and the game jam ---------- */
const box = (o, k, v) => o[k] && typeof o[k] === "object" && !Array.isArray(o[k]) ? o[k] : (o[k] = v);   // a damaged save starts that part again
const workOf = id => { const w = box(S.work, id, {}); if (typeof w.plan !== "string") w.plan = ""; if (typeof w.note !== "string") w.note = ""; ["ue", "cs"].forEach(e => { const x = box(w, e, {}); box(x, "s", {}); box(x, "t", {}); box(x, "g", {}); }); return w; };
const workDone = id => { const w = workOf(id), x = WORKS.find(p => p.id === id); return ["ue", "cs"].some(e => x.test.every((_, i) => w[e].t[i])); };
const workBegun = id => { const w = workOf(id); return !!w.plan.trim() || !!w.note.trim() || ["ue", "cs"].some(e => ["s", "t", "g"].some(k => Object.keys(w[e][k]).some(i => w[e][k][i]))); };
const duelOf = i => { const d = box(S.duel, i, {}); if (!Array.isArray(d.p)) d.p = []; if (typeof d.note !== "string") d.note = ""; return d; };
const duelDone = i => DUELS[i].cases.every((_, k) => duelOf(i).p[k]);
const ENG = {ue:"Unreal Engine 5", cs:"Unity"};
const area = (id, label, note, v) => `<div class="field"><label for="${id}">${esc(label)}</label>${note ? `<p class="note" id="${id}N">${esc(note)}</p>` : ""}<textarea id="${id}" ${note ? `aria-describedby="${id}N"` : ""}>${esc(v)}</textarea></div>`;
const backBar = (id, t) => `<div class="bar"><button class="btn" id="${id}">${t}</button></div>`;

function openWork(id) { S.workId = id; go("work"); }
function renderWork() {
  const x = WORKS.find(p => p.id === S.workId); if (!x) { S.workId = null; return renderWorks(); }
  const e = S.eng, w = workOf(x.id), st = w[e], p = x[e]; document.title = `${x.title} | State & Pins`;
  /* Every gap in this plan, in reading order */
  const gaps = [], put = t => esc(t).replace(/\{\{(.+?)\}\}/g, (_, g) => {
    const k = gaps.length, [o, hint] = g.split("::"), opts = o.split(/(?<!\\)\|/); gaps.push({hint, text:opts[0]});
    return `<select class="gap" data-g="${k}" aria-label="Gap ${k + 1}"><option value="">Gap ${k + 1}</option>${mixed(x.id + e + k, opts.length).map(i => `<option value="${i}" ${String(st.g[k]) === String(i) ? "selected" : ""}>${opts[i]}</option>`).join("")}</select>`;
  });
  const part = (k, list) => `<ol class="ticks">${list.map((s, i) => `<li><label><input type="checkbox" data-${k}="${i}" ${st[k][i] ? "checked" : ""}><span>${esc(Array.isArray(s) ? s[0] : s)}${Array.isArray(s) && s[1] ? `<small>${esc(s[1])}</small>` : ""}</span></label></li>`).join("")}</ol>`;
  const node = ([c, t, b]) => `<li class="c-${c}"><b>${put(t)}</b>${b ? `<span>${put(b)}</span>` : ""}</li>`;
  const files = (p.files || []).map(([n, c]) => { const at = gaps.length, html = put(c); return {n, c, at, to:gaps.length, html}; });
  const graph = (p.graph || []).map(([l, ns]) => `${l ? `<h3>${esc(l)}</h3>` : ""}<ol class="bpl">${ns.map(node).join("")}</ol>`).join("");
  const right = (a, b) => gaps.slice(a, b).every((_, i) => String(st.g[a + i]) === "0"), planned = () => w.plan.trim().length >= 20;
  const code = f => `<figure class="file"><figcaption><b>${f.n}.cs</b><button class="btn" data-copy="${files.indexOf(f)}">Copy</button><span role="status"></span></figcaption><pre><code>${f.html}</code></pre></figure>`;
  main.innerHTML = `<div class="arc proj"><div class="bar noprint"><button class="btn" id="wkAll">All projects</button><button class="btn" id="wkPrint">Print</button></div><h1>${esc(x.title)}</h1><p class="brief">${esc(x.make)}</p>
    <p class="note">${SUPPORT[x.mode]}. ${esc(x.time)}.${x.lv != null ? ` Uses what you learned in level ${x.lv + 1}.` : ""} You need ${e === "ue" ? "Unreal Engine 5" : "Unity 6"} on this computer.</p>
    <div class="exams" role="group" aria-label="Engine">${Object.keys(ENG).map(k => `<button class="btn" data-eng="${k}" aria-pressed="${k === e}">${ENG[k]}</button>`).join("")}</div>
    ${area("wkPlan", "Think first: " + x.plan, "", w.plan)}
    <section><h2>Build it</h2>${part("s", p.steps)}</section>
    ${graph || files.length ? `<section><h2>${e === "ue" ? "The Blueprint" : files.length > 1 ? "The scripts" : "The script"}</h2>${gaps.length ? '<p class="note">Choose what belongs in each gap, then check your answers.</p>' : ""}${graph}${files.map(code).join("")}
      ${gaps.length ? '<div class="bar"><button class="btn main" id="wkCheck">Check the gaps</button></div><div id="wkSaid" role="status"></div>' : ""}</section>` : ""}
    ${p.hints ? `<section><h2>Hints</h2><p class="note" id="wkLock">Write a sentence or two of your plan first. Then the hints open, one at a time if you like.</p><div id="wkHints">${p.hints.map(([t, b, c]) => `<details><summary>${esc(t)}</summary><p>${esc(b)}</p>${c ? `<pre><code>${esc(c)}</code></pre>` : ""}</details>`).join("")}</div></section>` : ""}
    <section><h2>Test it like a tester</h2><p class="note">Tick each one only after you have seen it happen.</p>${part("t", x.test)}<p role="status" id="wkDone"></p></section>
    <section><h2>If it does not work</h2>${(x.fix[e] || []).map(([a, b]) => `<details><summary>${esc(a)}</summary><p>${esc(b)}</p></details>`).join("")}</section>
    <section><h2>Go further</h2><p>${esc(x.more)}</p></section>
    ${area("wkNote", x.think, "This goes into your summary. A screenshot next to it makes good evidence.", w.note)}</div>`;
  $("#wkAll").onclick = () => openWork(null); $("#wkPrint").onclick = printPage;
  $$("[data-eng]").forEach(b => b.onclick = () => { S.eng = b.dataset.eng; save(); renderWork(); $(`[data-eng="${S.eng}"]`).focus({preventScroll:true}); });
  const lock = () => { if (p.hints) { $("#wkHints").hidden = !planned(); $("#wkLock").hidden = planned(); } }; lock();
  $("#wkPlan").oninput = ev => { w.plan = ev.target.value; save(); lock(); }; $("#wkNote").oninput = ev => { w.note = ev.target.value; save(); };
  const done = () => $("#wkDone").textContent = x.test.every((_, i) => st.t[i]) ? "Every check passed. You have built this in a real engine." : ""; done();
  ["s", "t"].forEach(k => $$(`[data-${k}]`, $(".proj")).forEach(c => c.onchange = () => { st[k][c.dataset[k]] = c.checked; save(); if (k === "t") { done(); if ($("#wkDone").textContent) sfx("tada"); } }));
  const shut = () => files.forEach((f, i) => { const b = $(`[data-copy="${i}"]`); b.disabled = !right(f.at, f.to); b.textContent = b.disabled ? "Fill the gaps to copy" : "Copy"; }); shut();
  $$("[data-copy]").forEach(b => b.onclick = async () => { const f = files[b.dataset.copy]; b.nextElementSibling.textContent = await copyText(f.c.replace(/\{\{(.+?)\}\}/g, (_, g) => g.split("::")[0].split("|")[0])) ? "Copied." : "Your browser blocked copying. Select the code and press Ctrl+C."; });
  $$("[data-g]").forEach(g => g.onchange = () => { if (g.value === "") delete st.g[g.dataset.g]; else st.g[g.dataset.g] = +g.value; g.classList.remove("no", "yes"); save(); shut(); });
  if ($("#wkCheck")) $("#wkCheck").onclick = () => {
    const bad = gaps.map((g, i) => ({...g, i})).filter(g => String(st.g[g.i]) !== "0");
    $$("[data-g]").forEach(g => { const no = bad.some(q => q.i === +g.dataset.g); g.classList.toggle("no", no); g.classList.toggle("yes", !no); });
    $("#wkSaid").innerHTML = bad.length ? `<p><b>${gaps.length - bad.length} of ${gaps.length} right.</b> Look again at:</p><ul>${bad.map(g => `<li>Gap ${g.i + 1}. ${esc(g.hint)}</li>`).join("")}</ul>` : `<p><b>All ${gaps.length} right.</b> ${e === "ue" ? "Now build it in Unreal." : "Now you can copy the code into Unity."}</p>`;
  };
}
function renderWorks() {
  document.title = "Engine workshop | State & Pins";
  main.innerHTML = `<div class="arc"><h1>Engine workshop</h1><p class="brief">Build the same ideas in Unreal Engine 5 or Unity. These projects are optional, and you need the engine on your computer. The first ones show every step. The later ones leave more to you.</p>
    <div class="exams" role="group" aria-label="Engine">${Object.keys(ENG).map(k => `<button class="btn" data-eng="${k}" aria-pressed="${k === S.eng}">${ENG[k]}</button>`).join("")}</div>
    <ol class="plist">${WORKS.map((x, i) => `<li><div><h2>${i ? i + ". " : "Start here: "}${esc(x.title)}</h2><p>${esc(x.make)}</p><p class="note">${SUPPORT[x.mode]}. ${esc(x.time)}.${x.lv != null ? ` Follows level ${x.lv + 1}.` : ""}${workDone(x.id) ? " <b>Built and tested.</b>" : ""}</p></div><button class="btn ${i ? "" : "main"}" data-wk="${x.id}" aria-label="${esc(x.title)}: open">${workDone(x.id) ? "Look again" : workBegun(x.id) ? "Carry on" : "Open"}</button></li>`).join("")}</ol></div>`;
  $$("[data-eng]").forEach(b => b.onclick = () => { S.eng = b.dataset.eng; save(); $$("[data-eng]").forEach(o => o.setAttribute("aria-pressed", o === b)); });
  $$("[data-wk]").forEach(b => b.onclick = () => openWork(b.dataset.wk));
}

function openDuel(i) { S.duelAt = i; go("duel"); }
function renderDuel() {
  const i = S.duelAt, x = DUELS[i]; if (!x) { S.duelAt = null; return renderDuels(); }
  const d = duelOf(i), n = x.cases.findIndex((_, k) => !d.p[k]), all = n < 0; document.title = `${x.title} | State & Pins`;
  const side = k => `<div class="way"><h2>${esc(x[k][0])}</h2><p>${esc(x[k][1])}</p></div>`;
  main.innerHTML = `<div class="arc duel"><div class="bar"><button class="btn" id="duAll">All questions</button></div><h1>${esc(x.title)}</h1><p class="brief">${esc(x.q)} Both of these work.</p><div class="ways">${side("a")}${side("b")}</div>
    <ol class="cases">${x.cases.map(([s, best, why], k) => k > n && !all ? "" : `<li><h3>${esc(s)}</h3>${d.p[k] ? `<p>You chose <b>${esc(x[d.p[k]][0])}</b>. ${d.p[k] === best ? "Most programmers would too." : `Most programmers would choose <b>${esc(x[best][0])}</b>.`} ${esc(why)}</p>${d.p[k] === best ? "" : '<p class="note">If you still disagree, say why below. A good reason can beat the usual answer.</p>'}`
      : `<p class="note">Say your reason out loud, or to the person next to you, before you choose.</p><div class="bar">${["a", "b"].map(o => `<button class="btn" data-du="${o}">${esc(x[o][0])}</button>`).join("")}</div>`}</li>`).join("")}</ol>
    ${all ? `<section class="exp"><h2>A question to take with you</h2><p>${esc(x.ask)}</p></section>${area("duNote", "What did the situation have to be like for your answer to change?", "You could start with: I would switch when… This goes into your summary.", d.note)}<div class="bar">${i + 1 < DUELS.length ? '<button class="btn main" id="duNext">Next question</button>' : ""}<button class="btn" id="duAgain">Choose again</button></div>` : ""}</div>`;
  $("#duAll").onclick = () => openDuel(null);
  $$("[data-du]").forEach(b => b.onclick = () => { d.p[n] = b.dataset.du; save(); renderDuel(); const t = $("[data-du]") || $("#duNote"); if (t) { t.focus({preventScroll:true}); $$(".cases li")[n].scrollIntoView({block:"nearest"}); } });
  if (all) { $("#duNote").oninput = e => { d.note = e.target.value; save(); }; $("#duAgain").onclick = () => { d.p = []; save(); renderDuel(); $("[data-du]").focus({preventScroll:true}); }; if ($("#duNext")) $("#duNext").onclick = () => openDuel(i + 1); }
}
function renderDuels() {
  document.title = "Two ways to build it | State & Pins";
  main.innerHTML = `<div class="arc"><h1>Two ways to build it</h1><p class="brief">Programmers rarely ask whether something works. They ask which way suits the job. Each question gives you two ways that both work, then changes the situation. There is no score.</p>
    <ol class="plist">${DUELS.map((x, i) => `<li><div><h2>${esc(x.title)}</h2><p>${esc(x.a[0])}, or ${esc(x.b[0][0].toLowerCase() + x.b[0].slice(1))}?</p><p class="note">Easier after level ${x.lv + 1}.</p></div><button class="btn" data-duel="${i}" aria-label="${esc(x.title)}: open">${duelDone(i) ? "Look again" : duelOf(i).p.length ? "Carry on" : "Open"}</button></li>`).join("")}</ol></div>`;
  $$("[data-duel]").forEach(b => b.onclick = () => openDuel(+b.dataset.duel));
}

/* The jam: three cards. Each can be swapped once, so learners have to work with what they get. */
/* Cards that would contradict each other are never dealt together: [card, number, card, number]. */
const CLASH = [["theme", 2, "limit", 0], ["theme", 7, "limit", 0], ["must", 4, "limit", 0], ["theme", 3, "limit", 2], ["must", 4, "limit", 5]];
const clash = j => CLASH.some(([a, i, b, k]) => j[a] === i && j[b] === k);
const pickCard = (k, j, not) => mix(JAM[k].map((_, i) => i)).find(i => i !== not && !clash({...j, [k]:i}));
const jamOk = j => j && JAMS.every(([k]) => JAM[k][j[k]]) && j.used && typeof j.used === "object";
const jamText = j => `${JAM.theme[j.theme]}. Use ${JAM.must[j.must]}. ${JAM.limit[j.limit]}.`;
function renderJam() {
  document.title = "Game jam | State & Pins"; const j = jamOk(S.jam) ? S.jam : null;
  main.innerHTML = `<div class="arc"><h1>Game jam</h1><p class="brief">Draw three cards and make a small game that fits them. Professional studios run jams too, because limits push people towards ideas they would not have had. You can swap each card once.</p>
    ${j ? `<ul class="cards3">${JAMS.map(([k, t]) => `<li><h2>${t}</h2><p>${esc(JAM[k][j[k]][0].toUpperCase() + JAM[k][j[k]].slice(1))}</p><button class="btn" data-swap="${k}" ${j.used[k] ? "disabled" : ""} aria-label="Swap the card: ${t}">${j.used[k] ? "Swapped" : "Swap this card"}</button></li>`).join("")}</ul>
      ${gameOpen() ? `<div class="bar">${S.kept ? "" : '<button class="btn main" id="jamNew">Start with an empty game</button>'}<button class="btn ${S.kept ? "main" : ""}" id="jamOld">Use the game I have now</button><button class="btn" id="jamAll">Draw three new cards</button></div>
      <p class="note">${S.kept ? "You already have two games, so this one builds on the game you have open. You can swap games on the My Game screen." : "An empty game does not delete the one you have. You can swap back on the My Game screen."}</p>` : '<p class="note">My Game opens after level 8. Until then, plan your game on paper: what triggers each rule, what it checks, and what it changes.</p><div class="bar"><button class="btn" id="jamAll">Draw three new cards</button></div>'}
      <h2 class="mt">A plan that works</h2><ol class="route jamr"><li><b>5 min</b><span>Say your idea in one sentence. If you cannot, make it smaller.</span></li><li><b>Half way</b><span>Have something that can be played, even if it is ugly.</span></li><li><b>Then</b><span>Watch somebody play it. Do not explain anything.</span></li><li><b>Last</b><span>Change the one thing that confused them most. Stop adding.</span></li></ol>`
      : '<div class="bar"><button class="btn main" id="jamAll">Draw three cards</button></div>'}</div>`;
  $("#jamAll").onclick = () => { S.jam = {used:{}, on:false, note:""}; JAMS.forEach(([k]) => S.jam[k] = pickCard(k, S.jam)); save(); renderJam(); sfx("power"); const s = $("[data-swap]"); if (s) s.focus({preventScroll:true}); };
  $$("[data-swap]").forEach(b => b.onclick = () => { const k = b.dataset.swap; j[k] = pickCard(k, j, j[k]); j.used[k] = true; save(); renderJam(); });
  const start = fresh => { if (fresh) { S.kept = S.game; S.game = blankGame(); } j.on = true; S.gameIntro = true; go("game"); };
  if ($("#jamNew")) $("#jamNew").onclick = () => start(true); if ($("#jamOld")) $("#jamOld").onclick = () => start(false);
}
const jamStrip = () => jamOk(S.jam) && S.jam.on && !S.guest ? `<section class="jamon" aria-label="Game jam"><p><b>Game jam:</b> ${esc(jamText(S.jam))}</p><button class="btn" id="jamEnd">End the jam</button></section>` : "";

/* Notes for a classmate, on a game opened from their code */
const FEED = [["good", "What worked, and what made it work?"], ["stuck", "Where did you get stuck or confused?"], ["next", "What one change would help most? Which node or number would you change?"]];
const feedHtml = () => { const f = box(S.guest, "fb", {}); return `<section class="feed"><h2>Playtest notes</h2><p class="note">Play it at least twice first. Then copy your notes and send them to the person who made it.</p>${FEED.map(([k, q]) => area("fb-" + k, q, "", typeof f[k] === "string" ? f[k] : "")).join("")}<div class="bar"><button class="btn" id="fbCopy">Copy my notes</button><span role="status" id="fbSaid"></span></div></section>`; };
function bindFeed() {
  FEED.forEach(([k]) => $("#fb-" + k).oninput = e => { S.guest.fb[k] = e.target.value; save(); });
  $("#fbCopy").onclick = async () => $("#fbSaid").textContent = await copyText([`Playtest notes: ${G().cfg.title}`, ...FEED.flatMap(([k, q]) => ["", q, (S.guest.fb[k] || "").trim() || "(nothing yet)"])].join("\n")) ? "Copied." : "Your browser blocked copying.";
}

/* ---------- Lessons: a list of parts to do in one sitting ----------
   A link carries the whole lesson, so nothing has to be stored anywhere. */
function partInfo(c) {
  const [, k, v] = /^([lbdt])(\d{1,2})$/.exec(c) || /^([ea])-([a-z]+)$/.exec(c) || /^([wgj])()$/.exec(c) || [], i = v - 1;
  if (k === "l" && LEVELS[i]) return {t:`Level ${v}: ${LEVELS[i].title}`, done:() => S.l[i].solved, go:() => { unlock(i); go(i); }};
  if (k === "b" && BUGS[i]) return {t:`Bug lab: ${BUGS[i].title}`, done:() => !!(S.bugs[i] && S.bugs[i].solved), go:() => { S.openBugs = true; openBug(i); }};
  if (k === "d" && DUELS[i]) return {t:`Two ways to build it: ${DUELS[i].title}`, done:() => duelDone(i), go:() => openDuel(i)};
  if (k === "t" && (i === 0 || i === 1)) return {t:`Chapter ${v} test`, done:() => !!T(+v).done, go:() => { S[i ? "openTest2" : "openTest"] = true; openTest(+v); }};
  if (k === "e") { const w = WORKS.find(x => x.id === v); return w && {t:`Engine workshop: ${w.title}`, done:() => workDone(v), go:() => openWork(v)}; }
  if (k === "a") { const a = ARCADE.find(x => x.id === v); return a && {t:`Arcade: play ${a.cfg.title}`, done:() => wonArcade(v), go:() => openGuest(v)}; }
  if (k === "w") return {t:"Warm-up", seen:true, go:() => warmPool().length ? startWarm() : go("home")};
  if (k === "g") return {t:"My Game", seen:true, go:() => { S.openGame = true; go("game"); }};
  if (k === "j") return {t:"Draw your game jam cards", seen:true, go:() => { S.openGame = true; go("jam"); }};
  return null;
}
const lessonOk = x => x && typeof x === "object" && Array.isArray(x.parts) ? {title:String(x.title || "Today's lesson").slice(0, 60), exit:String(x.exit || "What is one thing you can do now that you could not do before?").slice(0, 200), parts:[...new Set(x.parts.map(String))].filter(partInfo).slice(0, 12), seen:x.seen && typeof x.seen === "object" ? x.seen : {}, note:typeof x.note === "string" ? x.note : ""} : null;
const packLesson = x => "lesson=" + x.parts.join(".") + "~" + encodeURIComponent(x.title) + (x.exit ? "~" + encodeURIComponent(x.exit) : "");
const unpackLesson = h => { const [p, t, e] = h.split("~"); return lessonOk({parts:p.split("."), title:t, exit:e}); };
const ofSession = i => ({title:SESSIONS[i].title, parts:SESSIONS[i].do.map(p => p[0]), exit:SESSIONS[i].exit});
const partDone = (x, c) => { const p = partInfo(c); return p.seen ? !!x.seen[c] : p.done(); };
function openLesson(x) { x = lessonOk(x); if (!x || !x.parts.length) return false; if (S.lesson && S.lesson.title === x.title) { x.note = S.lesson.note; x.seen = S.lesson.seen; } S.lesson = x; go("lesson"); return true; }
function goPart(c) { S.lesson.seen[c] = true; partInfo(c).go(); }
function renderLesson() {
  const x = S.lesson; if (!x) { S.at = "home"; return renderHome(); }
  document.title = `${x.title} | State & Pins`; const next = x.parts.find(c => !partDone(x, c));
  main.innerHTML = `<div class="arc lesson"><h1>${esc(x.title)}</h1><p class="brief">Work down the list. Everything on it is open for this lesson, even if you have not reached it yet.</p>
    <ol class="plist">${x.parts.map(c => { const d = partDone(x, c); return `<li class="${d ? "was" : ""}"><div><h2>${esc(partInfo(c).t)}</h2>${d ? `<p class="note">${partInfo(c).seen ? "Opened" : "Done"}</p>` : ""}</div><button class="btn ${c === next ? "main" : ""}" data-part="${c}" aria-label="${esc(partInfo(c).t)}: open">${d ? "Open again" : "Open"}</button></li>`; }).join("")}</ol>
    ${area("exitT", "Before you leave: " + x.exit, "One or two sentences. This goes into your summary.", x.note)}
    <div class="bar"><button class="btn main" id="lsSum">Open my summary</button><button class="btn" id="lsEnd">Leave this lesson</button></div></div>`;
  $$("[data-part]").forEach(b => b.onclick = () => goPart(b.dataset.part));
  $("#exitT").oninput = e => { x.note = e.target.value; save(); }; $("#lsSum").onclick = openSummary;
  $("#lsEnd").onclick = () => { if (x.note.trim()) S.tickets.push({title:x.title, q:x.exit, a:x.note.trim()}); S.lesson = null; go("home"); };
}
/* A thin line under the header, so learners can always get back to the list */
function drawLessonBar() {
  const el = $("#lsBar"), x = S.lesson; el.hidden = !x || ["home", "lesson", "teach", "vote"].includes(S.at); if (el.hidden) return;
  el.innerHTML = `<b>${esc(x.title)}</b><span>${x.parts.filter(c => partDone(x, c)).length} of ${x.parts.length} done</span><button class="btn" id="lsBack">Back to the lesson</button>`; $("#lsBack").onclick = () => go("lesson");
}

/* ---------- For lecturers: plans, a class vote and a timer ---------- */
let staff = false, plan = null, vote = {i:0, n:[], was:null, shown:false}, mine = {title:"", exit:"", parts:[]};
function printPage() { document.documentElement.dataset.theme = "light"; $$("details", main).forEach(d => { if (!d.closest("[hidden]")) d.open = true; }); print(); setTheme(); }
function renderTeach() {
  document.title = "Lesson plans | State & Pins"; const x = SESSIONS[plan];
  if (x) {
    const used = x.do.reduce((n, p) => n + p[1], 0), first = x.vote == null ? 0 : 5, end = x.mins - used - first;
    const line = (m, t, b) => `<li><b>${m} min</b><div><h3>${t}</h3>${b}</div></li>`;
    main.innerHTML = `<div class="arc plan"><div class="bar noprint"><button class="btn" id="plAll">All lesson plans</button><button class="btn" id="plPrint">Print this plan</button></div><h1>${esc(x.title)}</h1><p class="brief">${esc(x.aim)}</p><p class="note">${x.mins} minutes. Change the times to suit your group.</p>
      <div class="bar noprint">${canLink ? '<button class="btn main" id="plLink">Copy the class link</button>' : ""}<button class="btn" id="plSee">Open it as a learner</button><span role="status" id="plSaid">${canLink ? "" : "To send a class link, put this page on a web address."}</span></div>
      <ol class="times">${first ? line(first, "Class vote", `<p>${esc(LEVELS[x.vote].predict.q)}</p><p class="note">Let everybody choose alone first. If about half are right, give pairs two minutes to convince each other, then vote again.</p><button class="btn noprint" id="plVote">Show the vote</button>`) : ""}
        ${x.do.map(([c, m]) => line(m, esc(partInfo(c).t), "")).join("")}
        ${line(end, "Talk, then write", `<dl>${x.talk.map(([q, l]) => `<dt>${esc(q)}</dt><dd>Listen for: ${esc(l)}</dd>`).join("")}</dl><p><b>Exit question:</b> ${esc(x.exit)}</p>`)}</ol>
      <h2 class="mt">Look out for</h2><p>${esc(x.watch)}</p><h2 class="mt">For anybody who finishes early</h2><p>${x.more.map(c => esc(partInfo(c).t)).join(". ")}.</p>
      <h2 class="mt">What to collect</h2><p>Each learner selects My summary, then copies the text into their coursework or your submission box. It holds their predictions, their working logic and their written answers. This site sends nothing to you or to anybody else.</p></div>`;
    $("#plAll").onclick = () => { plan = null; go("teach"); }; $("#plPrint").onclick = printPage; $("#plSee").onclick = () => openLesson(ofSession(plan));
    if ($("#plVote")) $("#plVote").onclick = () => openVote(x.vote);
    if (canLink) $("#plLink").onclick = async () => { const u = linkTo("lesson-" + (plan + 1)); $("#plSaid").textContent = await copyText(u) ? "Copied. It opens every part of this lesson." : `Copy this link: ${u}`; };
    return;
  }
  const all = [["Start", ["w"]], ["Levels", LEVELS.map((_, i) => "l" + (i + 1))], ["Bug lab", BUGS.map((_, i) => "b" + (i + 1))], ["Two ways to build it", DUELS.map((_, i) => "d" + (i + 1))], ["Arcade", ARCADE.map(a => "a-" + a.id)], ["Engine workshop", WORKS.map(w => "e-" + w.id)], ["Make and test", ["j", "g", "t1", "t2"]]];
  main.innerHTML = `<div class="arc"><h1>Lesson plans</h1><p class="brief">Each plan has timings, a question for the whole class, things to listen for, and one link that opens the right parts for your learners. You do not need to have used this site before.</p>
    <div class="bar roomForm"><label>Find a concept<input type="search" class="txt" id="planSearch" placeholder="Try variables"></label>
      <label>Time available<select class="txt" id="planTime"><option value="999">Any duration</option>${[...new Set(SESSIONS.map(s => s.mins))].sort((a,b) => a-b).map(m => `<option value="${m}">Up to ${m} min</option>`).join('')}</select></label><output id="planCount"></output></div>
    <details class="myvars"><summary>Room design challenge · 25 minutes</summary><p>Start with the Level editor in My Game. Predict which route is shortest, build a second room and use Open Level to reach it. Try one blocked route and one clear route.</p><p>Submit your game file and a short explanation: which event changed rooms, what did you expect, and what happened? Check that a partner can reopen the file and reach both exits.</p><button class="btn" id="teachGame">Open My Game</button></details>
    <ol class="plist">${SESSIONS.map((x, i) => `<li><div><h2>${esc(x.title)}</h2><p>${esc(x.aim)}</p><p class="note">${x.mins} minutes</p></div><button class="btn" data-plan="${i}" aria-label="${esc(x.title)}: open the plan">Open the plan</button></li>`).join("")}</ol>
    <h2 class="mt" id="ownH">Make your own</h2><p class="note">Choose up to 12 parts. Learners see them in the order you add them.</p>
    <div class="own"><div><label for="ownT">Lesson title</label><input class="txt" id="ownT" maxlength="60" autocomplete="off" value="${esc(mine.title)}"><label for="ownX">Exit question (optional)</label><input class="txt" id="ownX" maxlength="200" autocomplete="off" value="${esc(mine.exit)}">
      <label for="ownP">Add a part</label><select class="txt" id="ownP"><option value="">Choose a part</option>${all.map(([g, l]) => `<optgroup label="${g}">${l.map(c => `<option value="${c}">${esc(partInfo(c).t)}</option>`).join("")}</optgroup>`).join("")}</select></div>
      <div><ol id="ownL"></ol><div class="bar">${canLink ? '<button class="btn main" id="ownLink">Copy the class link</button>' : ""}<button class="btn" id="ownSee">Open it as a learner</button></div><p role="status" id="ownSaid">${canLink ? "" : "To send a class link, put this page on a web address."}</p></div></div></div>`;
  $("#teachGame").onclick = () => { S.openGame = true; S.game.tab = 'map'; go('game'); };
  const filterPlans = () => {
    const query = $("#planSearch").value.trim().toLowerCase(); let count = 0;
    $$("[data-plan]").forEach(b => {
      const s = SESSIONS[+b.dataset.plan], show = s.mins <= +$("#planTime").value && [s.title, s.aim, s.exit, ...s.do.map(p => partInfo(p[0]).t)].join(' ').toLowerCase().includes(query);
      b.closest('li').hidden = !show; if (show) count++;
    });
    $("#planCount").textContent = count + ' of ' + SESSIONS.length + ' plans';
  };
  $("#planSearch").oninput = $("#planTime").onchange = filterPlans; filterPlans();
  $$("[data-plan]").forEach(b => b.onclick = () => { plan = +b.dataset.plan; go("teach"); });
  const draw = () => {
    $("#ownL").innerHTML = mine.parts.map((c, i) => `<li><span>${esc(partInfo(c).t)}</span><button class="btn" data-off="${i}" aria-label="Remove ${esc(partInfo(c).t)}">Remove</button></li>`).join("") || '<li class="note none">Nothing added yet.</li>';
    $$("[data-off]").forEach(b => b.onclick = () => { mine.parts.splice(+b.dataset.off, 1); draw(); $("#ownP").focus(); }); ["#ownLink", "#ownSee"].forEach(q => { if ($(q)) $(q).disabled = !mine.parts.length; });
  }; draw();
  $("#ownT").oninput = e => mine.title = e.target.value; $("#ownX").oninput = e => mine.exit = e.target.value;
  $("#ownP").onchange = e => { const c = e.target.value; e.target.value = ""; if (!c) return; if (mine.parts.includes(c)) $("#ownSaid").textContent = "That part is already in the list."; else if (mine.parts.length >= 12) $("#ownSaid").textContent = "Twelve parts is the most a lesson can hold."; else { mine.parts.push(c); $("#ownSaid").textContent = ""; } draw(); };
  if ($("#ownLink")) $("#ownLink").onclick = async () => { const u = linkTo(packLesson({parts:mine.parts, title:mine.title.trim() || "Today's lesson", exit:mine.exit.trim()})); $("#ownSaid").textContent = await copyText(u) ? "Copied. The link holds the whole lesson." : `Copy this link: ${u}`; };
  $("#ownSee").onclick = () => openLesson({parts:mine.parts, title:mine.title.trim(), exit:mine.exit.trim()});
}
function openVote(i) { vote = {i, n:[], was:null, shown:false}; go("vote"); }
function renderVote() {
  const p = LEVELS[vote.i].predict, order = mixed(p.q, p.opts.length); document.title = "Class vote | State & Pins";
  const sum = a => a.reduce((x, y) => x + (y || 0), 0), pc = (a, k) => sum(a) ? Math.round((a[k] || 0) / sum(a) * 100) : 0;
  main.innerHTML = `<div class="arc vote"><div class="bar"><label for="vtQ">Question from</label><select class="txt" id="vtQ">${LEVELS.map((l, i) => `<option value="${i}" ${i === vote.i ? "selected" : ""}>Level ${i + 1}: ${esc(l.title)}</option>`).join("")}</select></div>
    <h1>${esc(p.q)}</h1><ol class="vopts">${order.map((o, k) => `<li class="${vote.shown ? (o === p.right ? "yes" : "dim") : ""}"><b class="let">${"ABCD"[k]}</b><div><p>${esc(p.opts[o])}</p><div class="meter" aria-hidden="true"><i style="width:${pc(vote.n, k)}%"></i>${vote.was ? `<u style="left:${pc(vote.was, k)}%"></u>` : ""}</div></div>
      <div class="cnt"><button class="btn" data-less="${k}" aria-label="One vote fewer for ${"ABCD"[k]}">−</button><b aria-live="polite">${vote.n[k] || 0}</b><button class="btn" data-more="${k}" aria-label="One vote more for ${"ABCD"[k]}">+</button></div></li>`).join("")}</ol>
    <p class="vsay" role="status">${vote.shown ? esc(p.after) : vote.was ? "Second vote. The marks show where the first vote was." : "Choose alone first. No talking yet."}</p>
    <div class="bar"><button class="btn main" id="vtShow">${vote.shown ? "Hide the answer" : "Show the answer"}</button><button class="btn" id="vtTwo" ${sum(vote.n) && !vote.was ? "" : "disabled"}>Talk in pairs, then vote again</button><button class="btn" id="vtZero">Clear the votes</button></div></div>`;
  const again = q => { renderVote(); const t = $(q); if (t && !t.disabled) t.focus({preventScroll:true}); };
  $("#vtQ").onchange = e => { vote = {i:+e.target.value, n:[], was:null, shown:false}; again("#vtQ"); };
  [["more", 1], ["less", -1]].forEach(([d, by]) => $$(`[data-${d}]`).forEach(b => b.onclick = () => { const k = b.dataset[d]; vote.n[k] = Math.max(0, Math.min(99, (vote.n[k] || 0) + by)); again(`[data-${d}="${k}"]`); }));
  $("#vtShow").onclick = () => { vote.shown = !vote.shown; again("#vtShow"); }; $("#vtTwo").onclick = () => { vote.was = vote.n; vote.n = []; again('[data-more="0"]'); }; $("#vtZero").onclick = () => { vote.n = []; vote.was = null; vote.shown = false; again("#vtZero"); };
}
let clockEnd = 0, clockTick = null;
function startClock(mins) {
  clearInterval(clockTick); const el = $("#clock"); if (!mins) { el.hidden = true; return; }
  clockEnd = Date.now() + mins * 60000; el.hidden = false; el.classList.remove("up");
  el.innerHTML = '<b role="timer" aria-label="Time left"></b><button class="btn" id="clockAdd">1 more minute</button><button class="btn" id="clockOff">Stop</button>';
  const draw = () => { const s = Math.max(0, Math.ceil((clockEnd - Date.now()) / 1000)), up = !s; $("b", el).textContent = up ? "Time is up" : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; if (up && !el.classList.contains("up")) sfx("win"); el.classList.toggle("up", up); };
  draw(); clockTick = setInterval(draw, 250); $("#clockOff").onclick = () => startClock(0); $("#clockAdd").onclick = () => { clockEnd = Math.max(clockEnd, Date.now()) + 60000; draw(); };
}
/* Three quick presses of Main menu show or hide the lecturer controls. */
let taps = [];
function tapMenu() { const t = performance.now(); taps = taps.filter(x => t - x < 1200).concat(t); if (taps.length < 3) return; taps = []; showStaff(!staff); }
function showStaff(on) {
  staff = on; $("#lect").hidden = !on; if (!on) { if (S.at === "teach" || S.at === "vote") go("home"); return; }
  drawLecturer(false); window.scrollTo({top:0, behavior:"instant"}); $("#lect h2").focus({preventScroll:true});
}

/* ---------- Links straight to one part, such as #level-3, #bug-lab or #play=SP1-... ----------
   A lecturer can send a class to the same screen, and a learner can share a game. Following a link opens that part. */
const canLink = /^https?:$/.test(location.protocol) && self === top, linkTo = part => location.href.split("#")[0] + "#" + part;
function follow() {
  let h = location.hash.slice(1); try { h = decodeURIComponent(h); } catch (e) { return false; }
  const les = /^lesson-(\d+)$/.exec(h), less = les ? SESSIONS[les[1] - 1] && ofSession(les[1] - 1) : h.startsWith("lesson=") ? unpackLesson(h.slice(7)) : null;
  const [, part, num] = /^(level|bug)-(\d+)$/.exec(h) || [], i = num - 1, game = h.startsWith("play=") ? unpackGame(h.slice(5)) : null;
  if (!(part === "level" ? LEVELS[i] : part === "bug" ? BUGS[i] : ["arcade","bug-lab","game","mechanics","test","test-2","workshop","two-ways","jam","ideas"].includes(h) || h.startsWith("play=") || less)) return false;
  try { history.replaceState(null, "", location.pathname + location.search); } catch (e) { /* some embeds do not allow this */ }
  $$("dialog[open]").forEach(d => d.close());
  if (part === "level") { unlock(i); go(i); }
  else if (part === "bug") { S.openBugs = true; openBug(i); }
  else if (game) openGuest(null, game.game, game.by);
  else if (less) { if (!openLesson(less)) go("home"); }
  else if (h === "workshop") openWork(null);
  else if (h === "two-ways") openDuel(null);
  else if (h === "jam") go("jam");
  else if (h === "ideas") go("map");
  else if (h === "bug-lab") openBug(null);
  else if (h === "game") { S.openGame = true; go("game"); }
  else if (h === "mechanics") { S.openGame = S.gameIntro = true; go("game"); openMech(); }
  else if (h === "test") { S.openTest = true; openTest(1); }
  else if (h === "test-2") { S.openTest2 = true; openTest(2); }
  else { go("arcade"); if (h !== "arcade") $("#codeMsg").textContent = "Part of that game link is missing. Ask for the game code instead, and paste it here."; }
  return true;
}
addEventListener("hashchange", follow);

/* ---------- Links between ideas ---------- */
const chip = (k, extra) => `<button class="idea ${LESSONS[k].type ? "t-" + LESSONS[k].type : ""}" data-idea="${k}" ${extra || ""}>${LESSONS[k].type ? glyph(LESSONS[k].type) : ""}${esc(LESSONS[k].name)}</button>`;
const metIdea = k => taughtAt(k).some(i => S.l[i].learnt || S.l[i].solved) || !!S.asks[k], usedIdea = k => taughtAt(k).some(i => S.l[i].solved);
/* In a level, only what the idea builds on. In the Node guide, where it leads as well, and where to practise it. */
function linksHtml(k, full) {
  const back = NEEDS[k] || [], on = leadsTo(k), use = full ? placesFor(k) : [];
  const line = (t, l) => l.length ? `<p class="ideas"><span>${t}</span>${l.map(x => chip(x)).join("")}</p>` : "";
  return `<div class="linked">${line("Builds on", back)}${full ? line("Leads to", on) + (use.length ? `<p class="ideas"><span>Practise it in</span>${use.map(([, t], i) => `<button class="idea" data-place="${i}">${esc(t)}</button>`).join("")}</p>` : "") : ""}</div>`;
}
/* Everywhere an idea is put to work that this learner can open now. */
function placesFor(k) {
  const l = LEVELS.flatMap((x, i) => LEARN[i].includes(k) && levelOpen(i) ? [[() => go(i), `Level ${i + 1}: ${x.title}`]] : []), lv = taughtAt(k), b = BUGS.flatMap((x, i) => lv.includes(x.lv) && bugOpen(i) ? [[() => openBug(i), `Bug: ${x.title}`]] : []);
  return l.concat(b, gameOpen() ? RECIPES.filter(r => r.need.includes(k)).map(r => [() => { S.gameIntro = true; go("game"); openMech(r.id); }, `Mechanic: ${r.name}`]) : [], WORKS.filter(w => lv.includes(w.lv)).map(w => [() => openWork(w.id), `Project: ${w.title}`]));
}
function bindLinks(k, el) {
  $$("[data-idea]", el).forEach(b => b.onclick = () => openGuide(b.dataset.idea));
  const use = placesFor(k); $$("[data-place]", el).forEach(b => b.onclick = () => { $$("dialog[open]").forEach(d => d.close()); use[+b.dataset.place][0](); });
}
/* An idea from an earlier level comes back as one line and a question, not as the whole lesson again. */
const metBefore = k => taughtAt(k).find(i => i !== S.level && (S.l[i].learnt || S.l[i].solved));
function recapHtml(k) {
  const x = LESSONS[k];
  return `<div class="recap"><h2 class="lh ${x.type ? "t-" + x.type : ""}">${x.type ? glyph(x.type) : ""}${esc(x.name)}</h2><p class="is">${esc(x.is)}</p><p>You met this in level ${metBefore(k) + 1}, so here is a quick check in place of the whole lesson.</p>${askHtml(k)}<button class="link" id="recapAll">Show me the whole lesson again</button></div>`;
}

/* ---------- The idea map ----------
   Every idea in one place, in the same groups as the Node guide. Choosing one shows what it rests on, what it leads to and where to use it. */
function renderMap() {
  document.title = "Idea map | State & Pins";
  const all = Object.keys(LESSONS), k = LESSONS[S.mapAt] ? S.mapAt : LEARN[nextLevel()][0], x = LESSONS[k], under = restsOn(k), over = leadsTo(k), how = i => usedIdea(i) ? "used" : metIdea(i) ? "met" : "new", say = {used:"used in a level you solved", met:"met", new:"not met yet"};
  main.innerHTML = `<div class="imap"><div class="lvl"><div><div class="ttl"><h1>Idea map</h1><p class="concept">${all.filter(usedIdea).length} of ${all.length} ideas used</p></div><p class="brief">Nothing here stands alone. Choose an idea to see what it is built from, what it leads to, and where you can use it.</p></div></div>
    <div class="mapgrid"><div class="strands" id="strands"><svg id="mapWires" aria-hidden="true"></svg>${GROUPS.map(g => `<section aria-label="${g}"><h2>${g}</h2><div>${all.filter(i => LESSONS[i].group === g).map(i => `<button class="idea ${how(i)} ${LESSONS[i].type ? "t-" + LESSONS[i].type : ""} ${i === k ? "at" : under.has(i) ? "under" : over.includes(i) ? "over" : ""}" data-mi="${i}" ${i === k ? 'aria-current="true"' : ""}>${LESSONS[i].type ? glyph(LESSONS[i].type) : ""}${esc(LESSONS[i].name)}<span class="vh">, ${say[how(i)]}${under.has(i) ? `, ${x.name} rests on this` : over.includes(i) ? `, builds on ${x.name}` : ""}</span></button>`).join("")}</div></section>`).join("")}
      <p class="note mapkey"><span><i class="idea used"></i>Used in a level you solved</span><span><i class="idea met"></i>Met</span><span><i class="idea new"></i>Not met yet</span></p></div>
    <aside class="mapside" aria-live="polite"><h2>${esc(x.name)}</h2><p class="is">${esc(x.is)}</p>${linksHtml(k, true)}<div class="bar"><button class="btn main" id="mapOpen">Open the lesson</button><button class="btn" id="mapHome">Back to the levels</button></div></aside></div></div>`;
  const pickIdea = i => { S.mapAt = i; save(); const y = scrollY; renderMap(); window.scrollTo({top:y, behavior:"instant"}); $(`[data-mi="${i}"]`).focus({preventScroll:true}); };
  $$("[data-mi]").forEach(b => b.onclick = () => pickIdea(b.dataset.mi));
  bindLinks(k, $(".mapside")); $$(".mapside [data-idea]").forEach(b => b.onclick = () => pickIdea(b.dataset.idea));
  $("#mapOpen").onclick = () => openGuide(k); $("#mapHome").onclick = () => { go("home"); $("#levH").scrollIntoView({block:"start"}); $("#levH").focus({preventScroll:true}); };
  const box = $("#strands"), lines = () => {
    if (!box.isConnected) return; const o = box.getBoundingClientRect(), at = i => { const r = $(`[data-mi="${i}"]`).getBoundingClientRect(); return {x:r.left + r.width / 2 - o.left, y:r.top - o.top, h:r.height}; }, me = at(k);
    const line = (a, b, c) => { const down = b.y > a.y + 4, up = b.y < a.y - 4, y1 = down ? a.y + a.h : a.y, y2 = down ? b.y : up ? b.y + b.h : b.y, m = down || up ? (y1 + y2) / 2 : a.y - 22; return `<path class="${c}" d="M${a.x} ${y1}C${a.x} ${m} ${b.x} ${m} ${b.x} ${y2}"/>`; };
    $("#mapWires").innerHTML = (NEEDS[k] || []).map(i => line(at(i), me, "under")).join("") + over.map(i => line(me, at(i), "over")).join("");
  };
  lines(); if (watcher) watcher.disconnect(); watcher = new ResizeObserver(lines); watcher.observe(box);
}

/* ---------- Read aloud ----------
   Uses the voices that come with the browser, and picks one that is on this computer if there is one. Nothing is recorded. */
const canTalk = "speechSynthesis" in window && typeof SpeechSynthesisUtterance === "function"; let talking = null;
if (canTalk) speechSynthesis.getVoices();   // some browsers only load the list once it has been asked for
const aVoice = () => { const l = speechSynthesis.getVoices(), en = l.filter(v => /^en/i.test(v.lang)); return en.find(v => v.localService && /GB/i.test(v.lang)) || en.find(v => v.localService) || en[0] || null; };
function speak(text, done) {   // done is told false when the browser has no voice that works
 
  const u = new SpeechSynthesisUtterance(text.replace(/\u2026/g, ". ").replace(/\u00f7/g, " divided by ").replace(/\u00d7/g, " times ").replace(/\u2212/g, " minus ").replace(/\u03c0/g, " pi ")), v = aVoice(); if (v) u.voice = v; u.lang = v ? v.lang : "en-GB"; u.rate = 1; let began = 0; u.onstart = () => began = 1; u.onend = e => done(began > 0 || e.elapsedTime > 0); u.onerror = e => done(e.error === "canceled" || e.error === "interrupted"); speechSynthesis.speak(u); return u;
}
function stopTalk() { if (!talking) return; const t = talking; talking = null; speechSynthesis.cancel(); $$(".spoken").forEach(e => e.classList.remove("spoken")); if (t.btn) t.btn.textContent = t.label; }
/* Reads a list of elements, one after another, and marks the one that is being read. */
function readOut(list, btn) {
  if (talking) { const same = talking.btn === btn; stopTalk(); if (same) return; }
  const me = talking = {btn, label:btn.textContent}; btn.textContent = "Stop reading"; quietAll();
  const next = i => {
    $$(".spoken").forEach(e => e.classList.remove("spoken")); if (talking !== me) return; const e = list[i]; if (!e || !e.isConnected) return stopTalk();
    e.classList.add("spoken"); me.u = speak(e.innerText, ok => { if (ok) return next(i + 1); stopTalk(); btn.disabled = true; btn.textContent = "No voice in this browser"; });
  }; next(0);
}
const talkBtn = id => canTalk ? `<button class="btn talk" id="${id}">Read aloud</button>` : "";

/* ---------- Learn screen and block guide ---------- */
/* Answers are listed in a mixed order, so the right one is not always in the same place. The order is the same for
   everybody, so a class can still talk about "the first answer". */
function mixed(key, n) {
  let h = 2166136261; for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const a = Array.from({length:n}, (_, i) => i); for (let i = n - 1; i > 0; i--) { h = Math.imul(h ^ h >>> 15, 2246822507) >>> 0; const j = h % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a;
}
function askHtml(k, order) {
  const [q, opts] = LESSONS[k].ask;
  return `<section class="ask" aria-label="Quick check"><h3>Quick check: ${esc(q)}</h3><div class="answers">${(order || mixed(q, opts.length)).map(i => `<button class="btn" data-a="${i}">${esc(opts[i])}</button>`).join("")}</div><p class="fb" role="status"></p></section>`;
}
function bindAsk(k, el, done) {
  const x = LESSONS[k]; let tries = 0;
  $$("[data-a]", el).forEach(b => b.onclick = () => {
    const i = +b.dataset.a, ok = i === x.ask[2]; sfx(ok ? "right" : "wrong"); if (!tries++) { S.asks[k] = {ok, at:Date.now()}; save(); }   // the first answer is what the warm-up goes by
    $$("[data-a]", el).forEach(o => { o.classList.toggle("yes", ok && o === b); if (o === b && !ok) o.classList.add("tried"); });
    $(".fb", el).innerHTML = `<b>${ok ? "Yes." : "Not quite."}</b> ${esc(ok ? x.ask[3] : (x.no && x.no[i]) || "Have another go.")}`;
    if (ok && done) { done(tries === 1); done = null; }
  });
}
function lessonHtml(k, head) {
  const x = LESSONS[k], known = S.l[x.lv].solved;
  return `<div class="learn ${x.demo ? "" : "solo"}"><div class="tx"><${head} class="lh ${x.type ? "t-" + x.type : ""}">${x.type ? glyph(x.type) : ""}${esc(x.name)}</${head}>${talkBtn("talk" + head)}<p class="is">${esc(x.is)}</p><h3>What it is for</h3><ul>${x.use.map(u => `<li>${esc(u)}</li>`).join("")}</ul>
    ${head === "h2" ? "" : known ? `<p class="eng"><b>In Unreal:</b> ${esc(x.ue)}<br><b>In Unity:</b> ${esc(x.cs)}</p>` : `<p class="note">Solve level ${x.lv + 1} to see what Unreal and Unity call it.</p>`}${linksHtml(k, head !== "h2")}</div>
    ${x.demo ? `<section class="demo" aria-label="${FILMS[k] || CLIPS[k] ? "Watch, then try it" : "Try it"}">${FILMS[k] || CLIPS[k] ? `<div class="views" role="group" aria-label="Show"><button data-dv="film" aria-pressed="true">Watch</button><button data-dv="try" aria-pressed="false">Try it</button></div>${filmHtml(k)}<div class="try" hidden>` : '<h3>Try it</h3><div class="try">'}<div class="ctl"></div><div class="out" aria-live="polite"></div></div></section>` : ""}${x.ask ? askHtml(k) : ""}</div>`;
}
const filmHtml = k => `<div class="film">${CLIPS[k] ? `<video src="clips/${k}.mp4" muted playsinline preload="${/^chapter/.test(k) ? "auto" : "metadata"}" width="960" height="540" aria-hidden="true"></video>` : '<svg class="scene" viewBox="0 0 300 128" aria-hidden="true"></svg>'}<p class="cap" aria-live="polite"></p><div class="fbar"><button class="btn main" data-fp>Play</button><input type="range" min="0" max="100" step="1" value="0" aria-label="Move through the animation">${sndBtn()}${canTalk ? `<button class="btn" data-vo aria-pressed="${!!S.voice}" title="Read the captions aloud">Voice</button>` : ""}<button class="btn" data-ft hidden>Try it yourself</button></div></div>`;
/* Reads each caption as it appears. The picture waits if the voice is still talking when the next caption is due. */
function narrator(el, stopFilm) {
  const b = $("[data-vo]", el); let u = null;
  if (b) b.onclick = () => { S.voice = !S.voice; save(); b.setAttribute("aria-pressed", S.voice); if (!S.voice) hushed(); };
  const hushed = () => { if (u) { u = null; speechSynthesis.cancel(); } };
  return {say:t => { if (!S.voice || !canTalk) return; stopTalk(); hushed(); const me = u = speak(t, () => { if (u === me) u = null; }); }, busy:() => !!u, stop:hushed};
}
/* The same controls for a 3D film. gone runs if the file is not there. Returns a function that stops it. */
function bindClip(k, el, gone) {
  const f = CLIPS[k], box = $(".film .film", el) || $(".film", el), voice = narrator(el); let heard = -.01, want = false, held = false;
  const v = $("video", el), cap = $(".cap", el), btn = $("[data-fp]", el), bar = $(".fbar input", el), more = $("[data-ft]", el), stops = f.say.map((_, i) => (f.say[i + 1] ? f.say[i + 1][0] : f.len) - .1); let said = -1;
  const over = () => v.ended || v.currentTime >= f.len - .2;
  const draw = () => {
    const t = v.currentTime, i = f.say.filter(c => t >= c[0]).length - 1; if (i !== said) { if (voice.busy() && !v.paused && i === said + 1) { held = true; v.pause(); return; } said = i; cap.textContent = f.say[i][1]; if (!v.paused && !v.ended) voice.say(f.say[i][1]); }
    bar.value = Math.round(t / f.len * 100); bar.setAttribute("aria-valuetext", `${i + 1} of ${f.say.length}: ${f.say[i][1]}`);
    btn.textContent = !v.paused && !v.ended ? "Pause" : over() ? "Watch again" : calm.matches ? t > .1 ? "Next" : "Start" : t > .1 ? "Carry on" : "Play"; if (more) more.hidden = !over();
  };
  const busy = () => box.classList.toggle("loading", want && !v.error && v.readyState < 3);   // the picture stays empty until enough of the file has arrived, so say so
  const tick = () => { if (!v.isConnected || !el.isConnected) { v.pause(); return quietAll(); } draw(); if (v.currentTime !== heard) { playCues(k, heard, v.currentTime); heard = v.currentTime; } if (!v.paused && !v.ended) requestAnimationFrame(tick); };
  btn.onclick = () => {
    if (held) { held = false; return rest(); }
    if (!v.paused && !v.ended) return v.pause();
    if (calm.matches) { v.currentTime = over() ? 0 : stops.find(q => q > v.currentTime + .05) || stops[stops.length - 1]; return; }
    if (over()) v.currentTime = 0;
    want = true; busy(); v.play().catch(() => { want = false; busy(); draw(); });
  };
  const rest = () => {
    quietAll();
    if (held) { const go = () => { if (!held || !v.isConnected) return voice.stop(); if (voice.busy()) return setTimeout(go, 60); held = false; v.play().catch(() => {}); }; btn.textContent = "Pause"; return go(); }   // waiting for the voice to finish the caption
    voice.stop(); draw();
  };
  v.onplay = () => { heard = v.currentTime || -.01; tick(); }; v.onpause = v.onended = rest; v.onseeked = () => { heard = v.currentTime || -.01; draw(); }; v.onclick = () => btn.click(); v.onerror = () => { want = false; busy(); gone(); };
  v.onwaiting = v.onplaying = v.oncanplay = v.onloadeddata = busy;
  bar.oninput = () => { held = false; v.pause(); v.currentTime = Math.min(f.len - .05, bar.value / 100 * f.len); };
  draw(); drawMute(); return () => { held = false; v.pause(); voice.stop(); quietAll(); };
}
/* The trailer for a chapter, from the main menu. */
function openTrailer(ci) {
  const d = $("#clip"), k = "chapter" + (ci + 1); let stop = () => {}, tries = 0;
  const show = () => {
    d.innerHTML = `<div class="film"><div class="dhead"><h2 id="clipH">Chapter ${ci + 1}: ${esc(CHAPTERS[ci].name)}</h2><button class="btn" id="clipX">Close</button></div>${filmHtml(k)}</div>`;
    $("#clipX").onclick = () => d.close();
    stop = bindClip(k, d, () => {
      if (!d.open) return; if (!tries++) { show(); return setTimeout(() => { if (d.open && $("[data-fp]", d)) $("[data-fp]", d).click(); }, 400); }   // a slow or busy network often manages it the second time
      stop(); $("video", d).remove(); $(".fbar", d).innerHTML = '<button class="btn main" id="clipAgain">Try again</button>'; $(".cap", d).textContent = CHAPTERS[ci].is + " The film for it did not load. It is kept in the clips folder, which has to be next to this page."; $("#clipAgain").onclick = () => { tries = 0; show(); $("[data-fp]", d).focus(); $("[data-fp]", d).click(); }; $("#clipAgain").focus();
    });
  };
  show(); d.onclose = () => { stop(); d.innerHTML = ""; const b = $(`[data-tr="${ci}"]`); if (b) b.focus(); }; d.showModal(); $("[data-fp]", d).focus(); if (!calm.matches) $("[data-fp]", d).click();
}
/* Plays a film inside el. With reduced motion switched on, each press shows the next still picture instead. */
function bindFilm(k, el) {
  const f = FILMS[k], svg = $(".film .scene", el), cap = $(".cap", el), btn = $("[data-fp]", el), bar = $(".film input", el), stops = f.say.map((_, i) => (f.say[i + 1] ? f.say[i + 1][0] : f.len) - .05); const read = f.say.map(c => c[1].split(" ").length / 2.8 + .4); let t = 0, last = 0, on = false, said = -1, seen = 0; const voice = narrator(el);
  const draw = () => {
    svg.innerHTML = f.at(t); bar.value = Math.round(t / f.len * 100);
    const i = f.say.filter(c => t >= c[0]).length - 1; if (i !== said) { said = i; seen = 0; cap.textContent = f.say[i][1]; if (on) voice.say(f.say[i][1]); } if (!on) voice.stop(); bar.setAttribute("aria-valuetext", `${i + 1} of ${f.say.length}: ${f.say[i][1]}`);
    const end = t >= f.len - .06; btn.textContent = on ? "Pause" : end ? "Watch again" : calm.matches ? t ? "Next" : "Start" : t ? "Carry on" : "Play"; $("[data-ft]", el).hidden = !end;
  };
  const tick = now => { if (!on) return; if (!svg.isConnected) { on = false; voice.stop(); return quietAll(); } const was = t || -.01; const d = Math.max(0, Math.min(.1, (now - last) / 1000)), end = f.say[said + 1] ? f.say[said + 1][0] : f.len; last = now; seen += d; t = t + d < end || (seen >= read[said] && !voice.busy()) ? Math.min(f.len, t + d) : end - .001;   // wait on the last picture until the caption can be read
    playCues(k, was, t); if (t >= f.len) { on = false; quietAll(); } draw(); if (on) requestAnimationFrame(tick); };
  btn.onclick = () => {
    if (on) { on = false; quietAll(); return draw(); }
    if (t >= f.len - .06) t = 0;
    else if (calm.matches) t = stops.find(q => q > t + .01) || f.len;
    if (calm.matches) return draw();
    on = true; last = performance.now(); draw(); requestAnimationFrame(tick);
  };
  bar.oninput = () => { on = false; t = bar.value / 100 * f.len; draw(); };
  const view = v => { on = false; quietAll(); draw(); showView(el, v); };
  bindViews(el, view); draw(); drawMute();
}
const showView = (el, v) => { $$("[data-dv]", el).forEach(b => b.setAttribute("aria-pressed", b.dataset.dv === v)); $(".film", el).hidden = v !== "film"; $(".try", el).hidden = v === "film"; };
const bindViews = (el, view) => { $$("[data-dv]", el).forEach(b => b.onclick = () => view(b.dataset.dv)); $("[data-ft]", el).onclick = () => { view("try"); $('[data-dv="try"]', el).focus(); }; };
function bindLesson(k, el) {
  const x = LESSONS[k]; if (x.ask) bindAsk(k, el); bindLinks(k, el); const tb = $(".talk", el); if (tb) tb.onclick = () => readOut($$(".tx .is, .tx > ul li, .tx .eng", el), tb);
  if (!x.demo) return;
  if (FILMS[k]) bindFilm(k, el);
  else if (CLIPS[k]) { const stop = bindClip(k, el, () => { showView(el, "try"); $(".views", el).remove(); }); bindViews(el, v => { stop(); showView(el, v); }); }
  const s = clone(x.demo.s), out = $(".out", el), draw = () => out.innerHTML = x.demo.view(s), uid = "c" + el.id;
  $(".ctl", el).innerHTML = x.demo.ctl.map(([t, a, label, ...o], i) => {
    const id = `${uid}-${k}-${i}`, l = `<label for="${id}">${esc(label || "")}</label>`;
    return t === "do" ? `<button class="btn" data-i="${i}">${esc(a)}</button>`
      : t === "flip" ? `<button class="sw" role="switch" aria-checked="${s[a]}" data-i="${i}"><span>${esc(label)}</span></button>`
      : t === "pick" ? `<div>${l}<select id="${id}" data-i="${i}">${Object.entries(o[0]).map(([v, n]) => `<option value="${esc(v)}" ${s[a] === v ? "selected" : ""}>${esc(OPS[v] || MATHS[v] ? sign(v) + " " + n : n)}</option>`).join("")}</select></div>`
      : `<div>${l}<input id="${id}" data-i="${i}" type="${t === "num" ? "number" : t}" ${t === "text" ? 'maxlength="16"' : `min="${o[0]}" max="${o[1]}" step="${o[2] || 1}"`} value="${esc(s[a])}"></div>`;
  }).join("");
  $$("[data-i]", el).forEach(c => {
    const [t, a, fn, ...o] = x.demo.ctl[+c.dataset.i];
    if (t === "do") c.onclick = () => { fn(s, el); draw(); };
    else if (t === "flip") c.onclick = () => { s[a] = !s[a]; c.setAttribute("aria-checked", s[a]); if (o[0]) o[0](s); draw(); };
    else if (t === "pick") c.onchange = () => { s[a] = c.value; draw(); };
    else c.oninput = () => { if (t === "text") s[a] = c.value; else { if (c.value === "" || isNaN(c.value)) return; let v = Math.max(o[0], Math.min(o[1], +c.value)); if (!o[2]) v = Math.round(v); s[a] = v; if (o[3]) o[3](s); } draw(); };
    if (t === "num") c.onblur = () => c.value = s[a];
  });
  draw();
}
function renderLearn(whole) {
  const list = LEARN[S.level], i = Math.min(D.card || 0, list.length - 1), end = i === list.length - 1, again = metBefore(list[i]) != null && !whole; stopTalk();
  $("#stage").innerHTML = `<section class="card" id="card"><p class="note">${metBefore(list[i]) == null ? "New idea" : "Idea"} ${i + 1} of ${list.length}</p>${again ? recapHtml(list[i]) : lessonHtml(list[i], "h2")}
    <div class="bar">${i ? '<button class="btn" id="back">Back</button>' : ""}<button class="btn main" id="next">${end ? "Go to the prediction" : "Next: " + esc(LESSONS[list[i + 1]].name)}</button></div></section>`;
  if (again) { bindAsk(list[i], $("#card")); $("#recapAll").onclick = () => { renderLearn(true); const h = $("#card h2"); h.tabIndex = -1; h.focus({preventScroll:true}); }; } else bindLesson(list[i], $("#card"));
  const move = j => { D.card = j; save(); renderLearn(); const h = $("#card h2"); h.tabIndex = -1; h.focus({preventScroll:true}); window.scrollTo({top:0, behavior:"instant"}); };
  if (i) $("#back").onclick = () => move(i - 1);
  $("#next").onclick = () => { if (!end) return move(i + 1); D.learnt = true; D.card = 0; go(S.level, "predict"); };
}
function openGuide(k, block) {
  if (timer) pause();
  if (playing) { stopGame(); refresh(); }
  const d = $("#guide"); k = LESSONS[k] ? k : k in ELEM ? "list" : "variable";
  d.innerHTML = `<div class="gtop"><h2 id="guideH">Node guide</h2><button class="btn" id="gMap">Idea map</button><button class="btn" id="gClose">Close</button></div><div class="gwrap"><nav aria-label="Guide topics">${GROUPS.map(g => `<h3>${g}</h3>${Object.entries(LESSONS).filter(([, x]) => x.group === g).map(([id, x]) => `<button data-k="${id}" class="${x.type ? "t-" + x.type : ""}" ${id === k ? 'aria-current="true"' : ""}>${x.type ? glyph(x.type) : ""}${esc(x.name)}</button>`).join("")}`).join("")}
      <h3>Header colours</h3><p class="note swatches">${[["event","starts a chain"],["flow","decides or repeats"],["act","changes something"],["data","gives a value"]].map(([c, t]) => `<span><i class="c-${c}"></i>${t}</span>`).join("")}</p></nav>
    <div id="gBody" tabindex="-1">${block ? `<p class="this"><b>${esc(block.title)}</b>${block.does || block.info ? `: ${esc(block.does || block.info)}` : ""}.${IN_LEVELS[block.b] && L.edit ? ` In the levels it is called ${esc(IN_LEVELS[block.b])}.` : ""} It works like this:</p>` : ""}${lessonHtml(k, "h3")}</div></div>`;
  stopTalk(); bindLesson(k, $("#gBody")); d.addEventListener("close", stopTalk, {once:true});
  $("#gClose").onclick = () => d.close(); $("#gMap").onclick = () => { d.close(); S.mapAt = k; go("map"); };
  $$("[data-k]", d).forEach(b => b.onclick = () => { const y = $(".gwrap nav").scrollTop; openGuide(b.dataset.k); $(".gwrap nav").scrollTop = y; $("#gBody").focus(); });
  if (!d.open) { d.showModal(); const nv = $(".gwrap nav"), cu = $("[aria-current]", nv); if (cu) nv.scrollTop = cu.offsetTop - nv.offsetTop - 40; } else d.scrollTop = 0;
}

/* ---------- The block board (levels, My Game and the test all use this) ---------- */
function boardHtml(mode) {
  const still = mode === "suspect", off = mode === "choose" || still ? "disabled" : "";   // suspect: every block can be selected and nothing can be changed
  const pinHtml = (n, p) => `<button class="pin t-${p.type}" data-p="${n.id}.${p.id}" ${off}>${glyph(p.type)}<span>${esc(p.label)}${p.type === "exec" ? "" : `<small>${TYPES[p.type].name}</small>`}</span></button>`;
  const typedHtml = (n, p) => { const at = `data-lit="${n.id}.${p.id}" aria-label="${esc(p.label)} on ${esc(n.title)}"`, v = pinVal(n, p.id, D.ops);
    return `<div class="pn wide">${pinHtml(n, p)}${p.type === "bool" ? `<select ${at}>${[true, false].map(b => `<option ${v === b ? "selected" : ""}>${b}</option>`).join("")}</select>` : `<input type="text" maxlength="40" ${at} value="${esc(v)}">`}</div>`; };
  const rowHtml = (n, p) => p.typed != null && !off ? typedHtml(n, p) : !p.num || off ? pinHtml(n, p) : `<div class="pn">${pinHtml(n, p)}<input type="number" data-pin="${n.id}.${p.id}" aria-label="${esc(p.label)} on ${esc(n.title)}" value="${pinNum(n, p.id, D.ops)}" min="${p.num.min}" max="${p.num.max}" step="${p.num.step || 1}"></div>`;
  const opHtml = n => {
    if (still) { const t = settingOf(n, D.wires, D.ops); return t ? `<p class="does"><b>${esc(t)}</b></p>` : ""; }
    const sel = n.ops ? `<select data-op="${n.id}" aria-label="${esc(n.title)} choice"><option value="">Choose…</option>${Object.entries(n.ops).map(([k, t]) => `<option value="${esc(k)}" ${D.ops[n.id] === k ? "selected" : ""}>${n.plain ? "" : esc(sign(k)) + " "}${esc(t)}</option>`).join("")}</select>` : "";
    const num = n.num ? `<input type="number" data-num="${n.id}" aria-label="${esc(n.title)} number" value="${numOf(n, D.ops)}" min="${n.num.min ?? -1000}" max="${n.num.max ?? 1000}" step="${n.num.step || 1}">` : n.ops && n.lit != null ? `<span>${n.lit}</span>` : "";
    const text = n.text != null ? `<input type="text" data-text="${n.id}" aria-label="${esc(n.title)} text" maxlength="40" value="${esc(textOf(n, D.ops))}">` : "";
    return sel || num || text ? `<div class="op">${sel}${num}${text}</div>` : "";
  };
  const edit = mode === "edit", order = L.nodes.slice().sort((a, b) => edit ? a.x - b.x || a.y - b.y : a.c - b.c || a.r - b.r);
  return `<div class="scroll" ${edit ? 'id="canvas"' : ""}><div class="board ${edit ? "edit" : ""}" id="board" role="group" aria-label="Node board" style="${edit ? "" : `grid-template-columns:repeat(${L.cols},minmax(152px,1fr));row-gap:${L.gap || 46}px;min-width:${L.cols * 152 + (L.cols - 1) * 64 + 68}px`}">
    ${L.region ? `<div class="region" style="grid-area:${L.region.r}/1/span ${L.region.span}/-1"><b>${esc(L.region.title)}</b></div>` : ""}${order.map(n => { const t = esc(n.title); return `<section class="node ${n.kind === "ask" ? "asker" : n.kind} c-${catOf(n)} ${(n.kind === "get" || n.kind === "value") ? "slim" : ""} ${n.big ? "roomy" : ""} ${n.entry ? "entry" : ""}" data-n="${n.id}" aria-label="${t}" style="${edit ? `left:${n.x || 0}px;top:${n.y || 0}px;z-index:${L.nodes.indexOf(n) + 1}` : `grid-area:${n.r}/${n.c}/span ${n.span || 1}/auto`}">
      <h3 ${mode === "edit" ? `tabindex="0" role="button" data-mv="${n.id}" aria-label="Move ${t}. Use the arrow keys."` : ""}>${still || (mode === "choose" && n.kind === "action") ? `<button class="cover" data-ch="${n.id}" aria-pressed="false">${t}</button>` : t}</h3>
      ${n.does ? `<p class="does">${esc(n.does)}</p>` : ""}${edit && n.wild ? typePicker(n) : ''}${opHtml(n)}
      <div class="pins">${n.ins.length ? `<div class="ins">${n.ins.map(p => rowHtml(n, p)).join("")}</div>` : ""}${n.outs.length ? `<div class="outs">${n.outs.map(p => pinHtml(n, p)).join("")}</div>` : ""}</div>
      ${edit && n.kind === 'sequence' ? `<button class="btn" data-seq-add="${n.id}" ${n.outs.length>=MAX_SEQUENCE_PINS?'disabled':''}>${n.outs.length>=MAX_SEQUENCE_PINS?'24 outputs (limit)':'+ Add output pin'}</button>` : ''}
      ${mode === "choose" || (still && S.at === "test") ? "" : `<button class="q" data-help="${n.id}" aria-label="What is ${t}?" title="What is this?">?</button>`}
      ${mode === "edit" && n.id !== "ev" ? `<button class="del" data-del="${n.id}" aria-label="Delete ${t}">\u00d7</button>` : ""}</section>`; }).join("")}
    <svg class="wires" id="wires" aria-hidden="true"></svg>${L.edit ? '<div class="vals" id="vals" aria-hidden="true"></div>' : ""}</div></div>`;
}
function typePicker(n) {
  const type = n.ins.find(p=>p.id===(n.many?'l':'a')).type;
  return `<label class="pinChoice t-${type}">Pin type<select data-type-choice="${n.id}" aria-label="${esc(n.title)} pin type"><option value="">Auto: ${TYPES[type].name}</option>${pinChoices(n).map(t=>`<option value="${t}" ${D.ops[n.id+'$type']===t?'selected':''}>${TYPES[t].name}</option>`).join('')}</select></label>`;
}
function bindBoard() {
  $$('[data-seq-add]').forEach(b=>b.onclick=()=>{
    const id=b.dataset.seqAdd, i=nodeIn(L,id).outs.length;
    if(i>=MAX_SEQUENCE_PINS) return;
    D.ops[id+'$outputs']=i+1; edited(); if(b.isConnected) renderRule();
    $(`[data-p="${id}.then${i}"]`).focus();
  });
  $$('[data-type-choice]').forEach(select=>select.onchange=()=>{
    const id=select.dataset.typeChoice, key=id+'$type';
    if (select.value) D.ops[key]=select.value; else delete D.ops[key];
    const updated=ruleLevel(G().tab,D,G().cfg), n=nodeIn(updated,id);
    if (n.ops && D.ops[id] && !Object.hasOwn(n.ops,D.ops[id])) delete D.ops[id];
    const mismatch=D.wires.some(w=>{
      const [a,b]=w.split('>'); return !fits(pinIn(updated,a).p.type,pinIn(updated,b).p.type);
    });
    picked=null; edited(); if (select.isConnected) renderRule();
    $(`[data-type-choice="${id}"]`).focus({preventScroll:true});
    if (mismatch) say('', 'Some pin types differ.', 'Open Check graph to review the wires, or choose Auto to follow incoming values.');
  });
  $$(".pin").forEach(b => { b.onclick = () => { if (justDragged) { justDragged = false; return; } pick(b.dataset.p); }; b.onpointerdown = startDrag; });
  $$("[data-op]").forEach(s => s.onchange = () => { D.ops[s.dataset.op] = s.value; edited(); });
  $$("[data-num]").forEach(s => s.onchange = () => {
    const n = nodeIn(L, s.dataset.num).num, v = s.value === "" || isNaN(s.value) ? n.def : Math.max(n.min ?? -1000, Math.min(n.max ?? 1000, +s.value));
    s.value = D.ops[s.dataset.num + "#"] = n.step ? v : Math.round(v); edited();
  });
  $$("[data-pin]").forEach(s => {
    const [id, pid] = s.dataset.pin.split("."), xy = pid === "x" || pid === "y", spot = () => { mark = ["x","y"].map(k => +$(`[data-pin="${id}.${k}"]`).value); drawGame(); };
    s.onchange = () => { const n = nodeIn(L, id).ins.find(p => p.id === pid).num, v = s.value === "" || isNaN(s.value) ? n.def : Math.max(n.min, Math.min(n.max, +s.value)); s.value = D.ops[id + "#" + pid] = n.step ? v : Math.round(v); edited(); };
    if (xy && ['x','y'].every(k=>$(`[data-pin="${id}.${k}"]`))) { s.onfocus = s.oninput = spot; s.onblur = () => { mark = null; drawGame(); }; }
  });
  $$("[data-lit]").forEach(s => s.onchange = () => { D.ops[s.dataset.lit.replace(".", "$")] = s.value; edited(); });
  $$("[data-text]").forEach(s => s.onchange = () => { D.ops[s.dataset.text + "$"] = s.value; edited(); });
  $$("[data-help]").forEach(b => b.onclick = () => { const n = nodeIn(L, b.dataset.help); openGuide(D.ops[n.id] === "%" ? "remainder" : helpOf(n), n); });
  if (watcher) watcher.disconnect();
  watcher = new ResizeObserver(drawWires); watcher.observe($("#board"));
}
const curStep = () => S.at === "game" ? gameErr : (S.at === "level" || S.at === "bug") && sim && pos >= 0 ? sim.steps[pos] : null;

const wiresOf = ref => D.wires.filter(w => w.split(">").includes(ref));
const pinName = ref => { const {n, p} = pinIn(L, ref); return n.kind === "value" || n.kind === "get" ? n.title : `${p.label} on ${n.title}`; };
const partner = (w, ref) => { const [a, b] = w.split(">"); return a === ref ? b : a; };

const pinTypes = l => JSON.stringify(l.nodes.map(n => [n.id, n.ins.concat(n.outs).map(p => p.type)]));
function edited() {
  stopRun(); if (S.at === "game") gameEdited(); save();
  if (S.at === "game" && isRule(G().tab) && D === G().rules[G().tab] && pinTypes(ruleLevel(G().tab, D, G().cfg)) !== pinTypes(L)) {   // a wire changed the type of a Compare, Maths or Join text block
    const at = document.activeElement && document.activeElement.dataset.p; renderRule(); if (at && $(`[data-p="${at}"]`)) $(`[data-p="${at}"]`).focus({preventScroll:true}); return;
  }
  refresh();
}

function pick(ref) {
  if (sim) stopRun();
  if (S.at === "game") { stopGame(); gameErr = null; }
  if (picked === ref) { picked = null; return refresh(); }
  if (!picked) { picked = ref; return refresh(); }
  connect(picked, ref);
}
function connect(a, b) {
  const A = pinIn(L, a), B = pinIn(L, b);
  if (A.dir === B.dir) { picked = b; return refresh(); }
  const [f, t] = A.dir === "out" ? [a, b] : [b, a], F = pinIn(L, f).p, T = pinIn(L, t).p;
  if (A.n === B.n) return say("", "A node cannot be wired to itself.", "Choose a pin on a different node, or press Escape to cancel.");
  if ((F.type === "exec") !== (T.type === "exec")) return say("", "Those two pins do different jobs.", "Event flow pins (arrows) say when something happens. Data pins carry a value. Join an arrow to an arrow, or data to data.");
  D.wires = D.wires.filter(w => { const [x, y] = w.split(">"); return !(F.type === "exec" ? x === f : y === t); });
  D.wires.push(f + ">" + t); sfx("plug", {rate:F.type === "exec" ? 1 : 1.25});
  picked = null; edited();
}
function unwire(ref) { sfx("unplug"); D.wires = D.wires.filter(w => !w.split(">").includes(ref)); picked = null; edited(); const b = $(`[data-p="${ref}"]`); if (b) b.focus(); }

function startDrag(e) {
  if (e.button) return;
  justDragged = false;
  drag = {ref:e.currentTarget.dataset.p, x:e.clientX, y:e.clientY, on:false};
  if (e.currentTarget.hasPointerCapture && e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
}
addEventListener("pointermove", e => {
  if (!drag) return;
  if (!drag.on && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 7) {
    drag.on = true;
    if (drag.ref) { if (sim) stopRun(); if (S.at === "game") { stopGame(); gameErr = null; } picked = drag.ref; refresh(); }
  }
  if (!drag.on) return;
  if (drag.move) return drag.move(e);
  if ($("#board")) {
    const b = $("#board").getBoundingClientRect(), s = anchor(drag.ref);
    let p = $("#wires .temp");
    if (!p) { p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("class", "temp t-" + pinIn(L, drag.ref).p.type); $("#wires").append(p); }
    p.setAttribute("d", `M${s.x} ${s.y}L${(e.clientX - b.left)/boardScale()} ${(e.clientY - b.top)/boardScale()}`);
  }
});
addEventListener("pointerup", e => {
  if (!drag) return;
  const d = drag; drag = null;
  if (!d.on) return;
  justDragged = true; setTimeout(() => justDragged = false, 0);
  if (d.drop) return d.drop(e);
  const t = document.elementFromPoint(e.clientX, e.clientY), pin = t && t.closest(".pin");
  if (pin && pin.dataset.p !== d.ref) connect(d.ref, pin.dataset.p);
  else if (t === $("#board") && t?.classList.contains("edit") && S.at === "game") {
    picked = null; refresh(); t.openActions(e.clientX, e.clientY, d.ref);
  }
  else picked = null, refresh();
  const temp = $("#wires .temp"); if (temp) temp.remove();
});
addEventListener("pointercancel", e => { if (drag) { const d = drag; drag = null; picked = null; if (d.drop) d.drop(null); else if ($("#board")) refresh(); } });
addEventListener("keydown", e => {
  if (!$("#board") || $("dialog[open]")) return;
  if (e.key === "Escape" && picked) { picked = null; refresh(); }
  const p = document.activeElement && document.activeElement.dataset.p;
  if ((e.key === "Delete" || e.key === "Backspace") && p && wiresOf(p).length) { e.preventDefault(); unwire(p); }
});

/* Wires run along the gaps between blocks. Each tries many routes and keeps the one that is shortest and clearest. */
function anchor(ref) {
  const b = $("#board").getBoundingClientRect(), g = $(`[data-p="${ref}"] .g`).getBoundingClientRect(), out = pinIn(L, ref).dir === "out";
  return {x:((out ? g.right : g.left) - b.left)/boardScale(), y:(g.top + g.height / 2 - b.top)/boardScale()};
}
function route(a, b, rects, placed, net) {
  const opts = [], tidy = pts => pts.filter((p, i) => !i || Math.hypot(p[0] - pts[i-1][0], p[1] - pts[i-1][1]) > .5);
  const lanes = [12, 20, 28, 36, 44], tops = [...new Set(rects.map(r => Math.round(r.t)))], low0 = Math.max(...rects.map(r => r.b));
  if (b.x - a.x > 24) {
    if (Math.abs(a.y - b.y) < 2) opts.push([[a.x, a.y], [b.x, b.y]]);
    lanes.forEach(s => [a.x + s, b.x - s].forEach(m => { if (m > a.x + 9 && m < b.x - 9) opts.push([[a.x, a.y], [m, a.y], [m, b.y], [b.x, b.y]]); }));
  } else if (b.x - a.x > 4) { const m = (a.x + b.x) / 2; opts.push([[a.x, a.y], [m, a.y], [m, b.y], [b.x, b.y]]); }   // blocks placed close together
  lanes.slice(0, 4).forEach(s => lanes.slice(0, 4).forEach(q => [0, 7, 14].forEach(k => tops.map(t => t - 10 - k).concat(low0 + 10 + k)
    .forEach(y => opts.push([[a.x, a.y], [a.x + s, a.y], [a.x + s, y], [b.x - q, y], [b.x - q, b.y], [b.x, b.y]])))));
  let best, low = Infinity;
  opts.forEach(o => {
    let cost = 0;
    for (let i = 1; i < o.length; i++) {
      const [x1, y1] = o[i-1], [x2, y2] = o[i], l = Math.min(x1, x2), rr = Math.max(x1, x2), t = Math.min(y1, y2), bt = Math.max(y1, y2);
      cost += rr - l + bt - t + 12;
      rects.forEach(r => { if (rr > r.l + 12 && l < r.r - 12 && bt > r.t && t < r.b) cost += 5000; });
      placed.forEach(q => {
        if (q.net === net) return;
        const side = rr - l < 1 ? q.r - q.l < 1 && Math.abs(q.l - l) < 7 && q.t < bt && q.b > t : bt - t < 1 && q.b - q.t < 1 && Math.abs(q.t - t) < 7 && q.l < rr && q.r > l;
        if (side) cost += 400; else if (q.l < rr && q.r > l && q.t < bt && q.b > t) cost += 30;
      });
    }
    if (cost < low) { low = cost; best = o; }
  });
  for (let i = 1; i < best.length; i++) { const [x1, y1] = best[i-1], [x2, y2] = best[i]; placed.push({net, l:Math.min(x1, x2), r:Math.max(x1, x2), t:Math.min(y1, y2), b:Math.max(y1, y2)}); }
  const p = tidy(best); let d = `M${p[0]}`;
  for (let i = 1; i < p.length - 1; i++) {
    const [x0, y0] = p[i-1], [x, y] = p[i], [x2, y2] = p[i+1];
    const l1 = Math.hypot(x - x0, y - y0), l2 = Math.hypot(x2 - x, y2 - y), q = Math.min(8, l1 / 2, l2 / 2);
    d += `L${x - (x - x0) / l1 * q} ${y - (y - y0) / l1 * q}Q${x} ${y} ${x + (x2 - x) / l2 * q} ${y + (y2 - y) / l2 * q}`;
  }
  return d + `L${p[p.length - 1]}`;
}
function drawWires() {
  const board = $("#board"); if (!board || !$("#wires")) return;
  const o = board.getBoundingClientRect(), z=boardScale(), rects = $$(".node", board).map(n => { const r = n.getBoundingClientRect(); return {l:(r.left - o.left)/z, r:(r.right - o.left)/z, t:(r.top - o.top)/z, b:(r.bottom - o.top)/z}; });
  graphDecorations();
  const cur = curStep(), placed = [];
  const back = w => { const [f, t] = w.split(">"); return anchor(t).x - anchor(f).x > 24 ? 1 : 0; };   // wires that double back have fewer routes, so place them first
  $("#wires").innerHTML = D.wires.slice().sort((a, b) => back(a) - back(b)).map(w => {
    const [f,t]=w.split('>'), a=anchor(f), b=anchor(t), bend=D.bends?.[w], live=cur && cur.wires.includes(w);
    const d = bend ? `M${a.x} ${a.y} L${bend[0]} ${bend[1]} L${b.x} ${b.y}` : route(a,b,rects,placed,f);
    return `<g data-wire="${esc(w)}" class="t-${pinIn(L, f).p.type} ${live ? (cur.fail ? "bad" : "live") : ""}"><path class="halo" d="${d}"/><path class="core" d="${d}"/>${bend ? `<circle class="bend" cx="${bend[0]}" cy="${bend[1]}" r="7"/>` : ''}</g>`;
  }).join("");
  drawVals();
}
/* The value each output pin last gave, on a layer above the wires. */
function drawVals() {
  const el = $("#vals"); if (!el) return;
  el.innerHTML = $$(".pin[data-now]").map(b => { const a = anchor(b.dataset.p); return `<span class="t-${pinIn(L, b.dataset.p).p.type}" style="left:${Math.round(a.x + 5)}px;top:${Math.round(a.y)}px">${esc(b.dataset.now)}</span>`; }).join("");
}

function say(kind, title, text, btn) {
  const s = $("#strip"); if (!s) return;
  s.className = "strip " + kind;
  s.innerHTML = `<div>${title ? `<b>${esc(title)}</b>` : ""}${text ? `<span>${esc(text)}</span>` : ""}</div>${btn ? `<button class="btn" id="stripBtn">${esc(btn[0])}</button>` : ""}`;
  if (btn) $("#stripBtn").onclick = btn[1];
}
function sayPicked(kind, text) {
  say(kind, `${pinName(picked)} selected`, text || `Select ${pinIn(L, picked).dir === "out" ? "an input" : "an output"} pin to join it to, or press Escape to cancel.`, wiresOf(picked).length ? ["Remove wire", () => unwire(picked)] : null);
}
function refreshPins(cur, mark) {
  const pk = picked && pinIn(L, picked);
  $$(".pin").forEach(b => {
    const ref = b.dataset.p, {n, p, dir} = pinIn(L, ref), ws = wiresOf(ref);
    const cand = pk && pk.dir !== dir && pk.n !== n && (pk.p.type === "exec") === (p.type === "exec");
    b.classList.toggle("on", ws.length > 0);
    b.classList.toggle("picked", picked === ref);
    b.classList.toggle("cand", !!cand);
    b.classList.toggle("dim", !!pk && !cand && picked !== ref);
    b.classList.toggle("guide", mark === ref || !!(cur && cur.fail && cur.fail.at === ref));
    b.setAttribute("aria-pressed", picked === ref);
    b.setAttribute("aria-label", `${p.label}, ${TYPES[p.type].name} ${dir === "in" ? "input" : "output"} on ${n.title}. ${ws.length ? "Wired to " + ws.map(w => pinName(partner(w, ref))).join(" and ") : "Not wired"}${b.dataset.now ? `. It last gave ${b.dataset.now}` : ""}`);
  });
  $$("[data-num]").forEach(i => { const n = nodeIn(L, i.dataset.num), w = !!n.num.pin && wiresOf(n.id + "." + n.num.pin).length > 0; i.disabled = w; i.title = w ? "A wire supplies this number" : ""; });
  $$("[data-pin],[data-lit]").forEach(i => { const [id, pid] = (i.dataset.pin || i.dataset.lit).split("."), at = "xy".includes(pid) && $(`#canvas [data-p="${id}.made"]`) && $(`#canvas [data-p="${id}.b"]`) && wiresOf(id + ".b").length > 0, w = at || wiresOf(id + "." + pid).length > 0; i.disabled = w; i.title = at ? "Not used, because At actor says where it appears" : w ? `A wire supplies this ${i.dataset.pin ? "number" : "value"}` : ""; });
  $$("[data-text],[data-op]").forEach(i => { const n = nodeIn(L, i.dataset.text || i.dataset.op), w = !!n.pin && (i.dataset.text ? true : n.kind === "action") && wiresOf(n.id + "." + n.pin).length > 0; if (i.dataset.text || n.pin) { i.disabled = w; i.title = w ? "A wire supplies this value" : ""; } });
  $$(".node").forEach(el => {
    el.classList.toggle("active", !!cur && !cur.fail && cur.node === el.dataset.n);
    el.classList.toggle("halt", !!cur && !!cur.fail && cur.node === el.dataset.n);
  });
  drawWires();
}
function refresh() {
  if (S.at === "game") return refreshGame();
  if (S.at === "test") { refreshPins(null); if (picked) sayPicked(""); else say("", "", "Select a pin, then select the pin to join it to. You can also drag between them."); return; }
  if (S.at === "bug") return refreshBug();
  refreshLevel();
}

/* ---------- Level: build screen ---------- */
function workHtml(board, parts, more) {
  const types = ["exec","bool","int","float","string","enum","vec","list","ref"].filter(t => L.nodes.some(n => n.ins.concat(n.outs).some(p => p.type === t)));
  return `<div class="work"><div>
    <div class="strip" id="strip" role="status"></div>
    <div class="run"><button class="btn main" id="play">Play</button><button class="btn" id="step">Step</button><button class="btn" id="stop">Rewind</button></div>
    ${board}
    <div class="tools"><ul class="legend" aria-label="Pin types">${types.map(t => `<li><button class="t-${t}" data-lg="${t}" title="What is this type?">${glyph(t)}${TYPES[t].name}</button></li>`).join("")}</ul><button class="link" id="resetBoard">${parts ? "Reset components" : "Reset board"}</button></div>
    </div>
    <aside class="state" aria-label="Live game state"><h2>${parts ? "Check the objects" : "Live game state"}</h2>
      <ol class="tests" id="tests" aria-label="Tests"></ol>${parts ? "" : `<svg class="scene" id="scene" viewBox="0 0 300 128" aria-hidden="true"></svg>
      <table class="vars"><caption class="vh">Current values</caption><tbody id="vars"></tbody></table>`}
      <div class="lhead"><h3 id="logH">What happened</h3>${parts ? "" : `<div class="views" role="group" aria-label="Show it as"><button data-tv="" aria-pressed="${!S.trace}">Steps</button><button data-tv="1" aria-pressed="${!!S.trace}">Trace table</button></div>`}</div><ol class="log" id="log" tabindex="0" aria-labelledby="logH"></ol><div class="trace" id="trace" tabindex="0" role="region" aria-labelledby="logH" hidden></div></aside>
    ${more ? `<div class="more">${more}</div>` : ""}</div>`;
}
function bindRun() {
  $$("[data-lg]").forEach(b => b.onclick = () => openGuide(b.dataset.lg));
  $("#play").onclick = () => timer ? pause() : play();
  $("#step").onclick = () => { pause(); advance(); };
  $("#stop").onclick = () => { stopRun(); refresh(); };
  $$("[data-tv]").forEach(b => b.onclick = () => { S.trace = !!b.dataset.tv; save(); $$("[data-tv]").forEach(x => x.setAttribute("aria-pressed", x === b)); refresh(); });
}
/* A trace table: one row for each block that ran, and a value only where it changed. Programmers fill these in by hand to find a bug. */
function traceHtml(done) {
  const cell = (v, t) => v === "" ? "none" : v == null ? "not set" : esc(show(v)), rows = [], cols = L.vars; let was = null, ci = -1;
  done.forEach((s, i) => {
    if (s.ci !== ci) { ci = s.ci; was = sim.cases[ci].init; rows.push(`<tr class="start"><th scope="row">Test ${ci + 1} starts</th>${cols.map(([k]) => `<td>${cell(was[k])}</td>`).join("")}</tr>`); }
    const ch = cols.map(([k]) => JSON.stringify(s.st[k]) !== JSON.stringify(was[k])), name = s.node && nodeIn(L, s.node) ? nodeIn(L, s.node).title : ch.some(Boolean) ? "Something happens" : ""; const last = i === done.length - 1;
    if (name && !(rows.length && s.node && done[i - 1] && done[i - 1].node === s.node && !ch.some(Boolean))) rows.push(`<tr class="${last ? "now" : ""}"><th scope="row">${esc(name)}</th>${cols.map(([k], j) => `<td class="${ch[j] ? "chg" : ""}">${ch[j] ? cell(s.st[k]) : ""}</td>`).join("")}</tr>`);
    was = s.st;
  });
  return `<table><thead><tr><th scope="col">Node</th>${cols.map(([, n, t]) => `<th scope="col" class="t-${t}">${esc(n)}</th>`).join("")}</tr></thead><tbody>${rows.join("") || `<tr><td colspan="${cols.length + 1}">Press Play, and each node adds a row.</td></tr>`}</tbody></table>`;
}
function renderBuild() {
  const parts = L.type === "parts";
  const partsHtml = () => `<div class="parts">${L.nodes.map(n => `<section class="node" data-n="${n.id}" aria-label="${esc(n.title)}"><h3>${esc(n.title)}</h3><p>${esc(n.does)}</p><svg class="pre" viewBox="0 0 220 110" data-pre="${n.id}" aria-hidden="true"></svg><div>${Object.entries(L.comps).map(([c, t]) =>
    `<button class="sw" role="switch" data-sw="${n.id}.${c}"><span>${c}<small>${esc(t)}</small></span></button>`).join("")}</div></section>`).join("")}</div>`;
  $("#stage").innerHTML = workHtml(parts ? partsHtml() : boardHtml("play"), parts, `<div id="exp"></div>
    <section class="hints" aria-label="Hints"><div class="row"><span>Stuck?</span>${["Nudge","Concept","Specific fix"].map((t, i) => `${i === 2 && WAY[S.level + 1] ? '<button class="btn" id="oneStep">One step with me</button>' : ""}<button class="btn" data-h="${i}">${t}</button>`).join("")}</div><ol id="hintList" aria-live="polite"></ol></section>`) + '<section class="drawer" id="drawer"></section>';
  if (parts) $$("[data-sw]").forEach(b => b.onclick = () => {
    const [o, c] = b.dataset.sw.split("."), h = D.parts[o];
    D.parts[o] = h.includes(c) ? h.filter(x => x !== c) : h.concat(c); edited();
  });
  else bindBoard();
  bindRun();
  $("#resetBoard").onclick = () => { D.wires = L.start.slice(); D.ops = {}; if (parts) D.parts = clone(L.startParts); $$("[data-op]").forEach(s => s.value = ""); picked = null; edited(); };
  $$("[data-h]").forEach(b => b.onclick = () => { D.hints = Math.max(D.hints, +b.dataset.h + 1); save(); drawHints(); });
  if ($("#oneStep")) $("#oneStep").onclick = () => { stopRun(); picked = null; assist = nextStep(L, D.wires, D.ops) || {done:true}; refresh(); $("#strip").scrollIntoView({block:"nearest"}); };
  drawHints(); drawExp(); drawDrawer(false); refresh();
}

function drawHints() {
  const names = ["Nudge","Concept","Specific fix"];
  $$("[data-h]").forEach((b, i) => b.disabled = i !== D.hints); if ($("#oneStep")) { $("#oneStep").disabled = D.hints < 2; $("#oneStep").title = D.hints < 2 ? "Read the first two hints before this one" : ""; }
  $("#hintList").innerHTML = L.hints.slice(0, D.hints).map((h, i) => `<li><b>${names[i]}:</b> ${esc(h)}</li>`).join("");
}

/* After solving, every level has a stretch task. An experiment runs the learner's own starting values through their own logic.
   A twist changes what the designer wants, so learners change the board. Their solution is kept, and one button puts it back. */
const expHit = () => sim.twist ? sim.ok : sim.ok && L.exp.hit(sim.steps[pos].st, sim.exp, sim.steps);
function drawExp() {
  const x = L.exp, el = $("#exp"); if (!x || !D.solved) { el.innerHTML = ""; return; }
  const twist = !x.fields;
  el.innerHTML = `<section class="exp" aria-labelledby="expH"><h2 id="expH">${twist ? "Stretch: a change of plan" : "Stretch: an experiment"}</h2><p>${esc(x.q)}</p><form class="row">${twist ? "" : x.fields.map(([k, t, a, b, by]) => {
    const v = x.start || (x.from ? x.from[k] : L.cases[0].init[k]);
    return `<label for="x-${k}">${esc(t)}</label><input class="txt" id="x-${k}" ${a == null ? `type="text" maxlength="90" value="${esc(Array.isArray(v) ? v.join(", ") : v)}"` : `type="number" min="${a}" max="${b}" step="${by || 1}" value="${v}" required`}>`; }).join("")}<button class="btn">${twist ? "Test the new design" : "Run my values"}</button>${twist ? '<button type="button" class="btn" id="expBack">Put my solution back</button>' : ""}</form></section>`;
  if (twist) $("#expBack").onclick = () => { const b = D.built; if (b) { D.wires = b.wires.slice(); D.ops = clone(b.ops); if (b.parts) D.parts = clone(b.parts); } stopRun(); save(); renderBuild(); $("#expBack").focus({preventScroll:true}); };
  $("form", el).onsubmit = e => {
    e.preventDefault(); stopRun(); picked = null; assist = null;
    if (twist) {
      sim = x.need ? simulateParts(Object.assign({}, L, {nodes:L.nodes.map(n => Object.assign({}, n, {need:x.need[n.id], why:Object.assign({}, n.why, x.why[n.id])}))}), D.parts) : simulate(Object.assign({}, L, {cases:x.cases}), D.wires, D.ops);
      sim.exp = sim.twist = true;
    } else {
      const init = Object.assign(clone(L.cases[0].init), x.from ? clone(x.from) : null), vals = Object.fromEntries(x.fields.map(([k]) => [k, $("#x-" + k).value]));
      if (x.set) x.set(init, vals);
      else x.fields.forEach(([k, , a]) => { const v = vals[k], l = a == null && v.split(",").map(t => t.trim()).filter(Boolean).slice(0, 8); init[k] = !l ? +v : typeof init[k][0] === "number" ? l.map(Number).filter(Number.isInteger) : l; });
      if ("bar" in init) init.bar = init.hp;
      sim = simulate(Object.assign({}, L, {cases:[{label:"My own values", init, events:typeof x.events === "function" ? x.events(init) : x.events || L.cases[0].events}]}), D.wires, D.ops);
      sim.exp = init;
    }
    pos = -1; play();
    $("#strip").scrollIntoView({block:"nearest"});
  };
}

/* ---------- Engine translation: first match the lines, then read them side by side ---------- */
let mt = null;   // bank: the order the lines are listed in. at: which line sits on which row. ok: rows already right
const bare = c => { const l = c.split("\n").filter(x => !/^\s*[{}]\s*$/.test(x)), in0 = Math.min(...l.map(x => x.match(/^ */)[0].length)); return l.map(x => x.slice(in0)).join("\n"); };
function drawMatch(d, heads) {
  const n = L.rows.length; if (!mt || mt.lv !== S.level) mt = {lv:S.level, bank:mix(L.rows.map((_, i) => i)), at:{}, ok:{}, hold:null, note:""};
  while (n > 1 && mt.bank.every((j, i) => j === i)) mt.bank = mix(mt.bank);   // never listed in the finished order
  const free = mt.bank.filter(j => !Object.values(mt.at).includes(j)), again = q => { drawMatch(d, heads); const x = $(q, d) || $("#mCheck"); if (x) x.focus({preventScroll:true}); };
  const put = (i, j) => { Object.keys(mt.at).forEach(k => { if (mt.at[k] === j) delete mt.at[k]; }); mt.at[i] = j; mt.hold = null; mt.note = ""; again(`[data-s="${i}"]`); };
  $(".tr", d).innerHTML = `<h3>Match them up</h3><p class="note">Each row is part of the logic you just built, as it looks in Unreal. Find the Unity line that does the same job. Select the line, then select its row. You can also drag it.</p>
    <div class="match"><div><h4>${heads[0]}</h4><ol class="slots">${L.rows.map(([bp], i) => `<li class="${mt.ok[i] ? "ok" : ""}">${bpHtml(bp)}<button class="drop ${mt.at[i] == null ? "" : "has"}" data-s="${i}" ${mt.ok[i] ? "disabled" : ""} aria-label="${esc(bp[0])}: ${mt.at[i] == null ? "nothing here yet" : esc(bare(L.rows[mt.at[i]][1])) + (mt.ok[i] ? ", correct" : "")}">${mt.at[i] == null ? "Put a line here" : `<code>${esc(bare(L.rows[mt.at[i]][1]))}</code>`}</button></li>`).join("")}</ol></div>
      <div><h4>${heads[1]}</h4><div class="bank">${free.map(j => `<button class="chip" data-c="${j}" aria-pressed="${mt.hold === j}"><code>${esc(bare(L.rows[j][1]))}</code></button>`).join("") || '<p class="note">Every line is placed. Check your matches.</p>'}</div></div></div>
    <div class="bar"><button class="btn main" id="mCheck">Check my matches</button><button class="link" id="mShow">Show me the answers</button><span class="mnote" role="status">${esc(mt.note)}</span></div>`;
  $$("[data-c]", d).forEach(c => {
    const j = +c.dataset.c; c.onclick = () => { if (justDragged) return; mt.hold = mt.hold === j ? null : j; again(`[data-c="${j}"]`); };
    c.onpointerdown = e => { if (e.button) return; const x = e.clientX, y = e.clientY; drag = {x, y, on:false, move:m => { c.style.transform = `translate(${m.clientX - x}px,${m.clientY - y}px)`; c.classList.add("held"); },
      drop:m => { const t = m && document.elementFromPoint(m.clientX, m.clientY), s = t && t.closest(".drop:not(:disabled)"); if (s) put(+s.dataset.s, j); else drawMatch(d, heads); }}; };
  });
  $$("[data-s]", d).forEach(s => s.onclick = () => { if (justDragged) return; const i = +s.dataset.s; if (mt.hold != null) return put(i, mt.hold); if (mt.at[i] == null) { mt.note = "Select a line first, then the row it belongs to."; return again(`[data-s="${i}"]`); } mt.hold = mt.at[i]; delete mt.at[i]; again(`[data-c="${mt.hold}"]`); });
  const finish = how => { D.match = how; mt = null; save(); drawDrawer(true); $("#drawBtn").focus({preventScroll:true}); };
  $("#mShow").onclick = () => finish("shown");
  $("#mCheck").onclick = () => {
    if (!Object.keys(mt.at).length) { mt.note = "Put at least one line on a row first."; return again("#mCheck"); }
    Object.keys(mt.at).forEach(i => { if (mt.at[i] === +i) mt.ok[i] = true; else delete mt.at[i]; });
    const good = Object.keys(mt.ok).length; if (good === n) { sfx("tada"); return finish("done"); }
    sfx(good ? "plug" : "wrong");
    mt.hold = null; mt.note = `${good} of ${n} match so far. The others are back in the list. Look for a name that appears on both sides.`; again("#mCheck");
  };
}
const bpHtml = ([t, pins]) => `<div class="bp"><b>${esc(t)}</b>${pins.map(([k, s]) => `<div class="t-${k}">${glyph(k)}<span style="color:var(--ink)">${esc(s)}</span></div>`).join("")}</div>`;
function drawDrawer(open) {
  const d = $("#drawer"); d.classList.toggle("locked", !D.solved);
  const heads = L.heads || ["Unreal Engine 5 Blueprint", "Unity C#"];
  d.innerHTML = `<button id="drawBtn" aria-expanded="${open}" ${D.solved ? "" : "disabled"}>Engine translation <span>${D.solved ? (open ? "Close" : "Open") : "Unlocks when your logic works"}</span></button>${open ? '<div class="tr"></div>' : ""}`;
  $("#drawBtn").onclick = () => { drawDrawer(!open); $("#drawBtn").focus(); };
  if (!open) return; if (!D.match) return drawMatch(d, heads);
  $(".tr", d).innerHTML = `${D.match === "done" ? `<p class="mnote"><b>All ${L.rows.length} match.</b></p>` : ""}<p class="par">${esc(L.par)}</p><div class="pair head"><div>${heads[0]}</div><div>${heads[1]}</div></div>${L.rows.map(x => pairHtml(x)).join("")}
    <div class="bar"><button class="btn main" id="toReflect">Continue to reflect</button><button class="link" id="mAgain">Match them again</button></div>`;
  $("#toReflect").onclick = () => go(S.level, "reflect"); $("#mAgain").onclick = () => { D.match = null; mt = null; drawDrawer(true); $("#drawBtn").focus({preventScroll:true}); };
}

function partPreview(o, have) {
  const has = c => have.includes(c), seen = has("Mesh"), st = `fill="${seen ? (o === "player" ? "var(--hero)" : o === "crate" ? "var(--wood)" : "var(--card)") : "none"}" stroke="${seen ? "var(--ink)" : "var(--muted)"}" stroke-width="${seen ? 3 : 1.5}" ${seen ? "" : 'stroke-dasharray="4 5"'}`;
  const shape = o === "player" ? `<rect x="97" y="38" width="26" height="46" rx="13" ${st}/>${seen ? '<rect x="108" y="48" width="15" height="8" rx="4" fill="var(--card)"/>' : ""}`
    : o === "crate" ? `<rect x="88" y="40" width="44" height="44" ${st}/>${seen ? '<path d="M88 40l44 44M132 40l-44 44" stroke="var(--ink)" stroke-width="2"/>' : ""}` : `<rect x="70" y="30" width="80" height="54" ${st}/>`;
  const note = [seen ? "" : "not visible", has("Collider") ? "" : "falls through"].filter(Boolean).join(", ");
  return `<path d="M0 86h220" stroke="var(--muted)" stroke-width="2"/><g class="${has("Collider") ? "" : "sink"}"><g class="${has("Movement") ? "sway" : ""}">${shape}${has("Health") ? bar(80, 14, 60, 100) : ""}</g></g><text x="110" y="104" text-anchor="middle">${note}</text>`;
}

const guideStep = () => (L.guide || []).findIndex(g => g.done ? !g.done(D.wires, D.ops) : g.from ? !D.wires.includes(g.from + ">" + g.to) : !D.wires.some(w => w.endsWith(">" + g.to)));

function refreshLevel() {
  const cur = curStep(), gi = guideStep(), g0 = !sim && gi >= 0 ? L.guide[gi] : null;
  if (assist && !assist.done && (assist.op ? D.ops[assist.op] === assist.want : assist.cut ? !D.wires.includes(assist.cut) : D.wires.includes(assist.from + ">" + assist.to))) assist = {good:true};   // done, so hand the board back
  const g = !sim && assist && assist.text ? assist : g0;
  refreshPins(cur, !g ? null : picked ? (picked === g.from ? g.to : null) : g.from || g.to);
  $$("[data-op]").forEach(x => x.classList.toggle("look", !!g && g.op === x.dataset.op));
  if (L.type === "parts") {
    $$("[data-sw]").forEach(b => { const [o, c] = b.dataset.sw.split("."); b.setAttribute("aria-checked", D.parts[o].includes(c)); });
    $$("[data-pre]").forEach(v => { const h = partPreview(v.dataset.pre, D.parts[v.dataset.pre]); if (v.dataset.h !== h) { v.innerHTML = h; v.dataset.h = h; } });
  }
  drawState(cur);
  const end = sim && pos === sim.steps.length - 1;
  if (cur && cur.fail) say("stop", `${nodeIn(L, cur.node).title}: this is where it went off course`, cur.fail.why, sim.exp || S.l[S.level].solved || D.fails < 2 || D.hints > 2 ? null : [["Give me a nudge","Explain the idea","Show me the fix"][D.hints], () => { D.hints++; save(); drawHints(); const h = $("#hintList li:last-child"); h.tabIndex = -1; h.focus({preventScroll:true}); h.scrollIntoView({block:"center"}); }]);
  else if (end && sim.exp) { const hit = expHit(); say(hit ? "win" : "", hit ? (sim.twist ? "The new design works." : "You found it.") : L.exp.tell(cur.st, sim.exp, sim.steps), hit ? L.exp.yes : "Not the one yet. Change the value and run it again."); }
  else if (end && sim.ok) {
    const p = L.predict, ok = D.guess === p.right, gs = D.guess == null ? "" : `You predicted "${p.opts[D.guess]}". ${ok ? D.sure === 1 ? "You called that a guess, and it was right." : "That was right." : D.sure === 3 ? "You were certain, so this one is worth remembering." : "It turns out differently."} `;
    say("win", "It works. Every test passed.", gs + p.after, ["See it in Unreal and Unity", () => { drawDrawer(true); $("#drawer").scrollIntoView({block:"start"}); $("#drawBtn").focus({preventScroll:true}); }]);
  }
  else if (cur) say("", sim.twist ? `The twist, test ${cur.ci + 1} of ${sim.cases.length}` : sim.exp ? "Your own values" : `Test ${cur.ci + 1} of ${L.cases.length}`, cur.msg);
  else if (picked) g && picked === g.from ? sayPicked("guide", g.next) : sayPicked("");
  else if (g && g === assist) say("guide", "One step with me", g.text);
  else if (!sim && assist) say("guide", assist.good ? "Good. Carry on from there" : "Everything is in place", assist.good ? "Try the next step by yourself. If you are still stuck, ask for another." : "Press Play to test it.");
  else if (g) say("guide", L.after ? (L.guide.length > 1 ? `Step ${gi + 1} of ${L.guide.length}, and then it is your turn` : "The first step, and then it is your turn") : `Step ${gi + 1} of ${L.guide.length + 1}`, g.text);
  else if (L.after && !D.solved) say("guide", "Your turn", L.after);
  else if (L.guide && !L.after) say("guide", `Step ${L.guide.length + 1} of ${L.guide.length + 1}`, "Everything is wired. Press Play to test it, or Step to go one node at a time.");
  else say("", L.task, L.type === "parts" ? "" : "Select a pin, then select the pin to join it to. You can also drag between them.");
}

/* ---------- Level: running ---------- */
function drawState(cur) {
  const cases = sim ? sim.cases : L.cases;
  if ($("#scene")) {
    const st = cur ? cur.st : L.cases[0].init, first = cur && (pos === 0 || sim.steps[pos - 1].ci !== cur.ci), prev = first ? cases[cur.ci].init : cur ? sim.steps[pos - 1].st : st;
    $("#scene").innerHTML = L.scene(st);
    $("#scene").setAttribute("class", "scene" + (first ? " enter" : ""));
    $("#vars").innerHTML = L.vars.map(([k, n, t]) => `<tr class="t-${t} ${cur && JSON.stringify(st[k]) !== JSON.stringify(prev[k]) ? "chg" : ""}"><th scope="row">${esc(n)} <small>${TYPES[t].name}</small></th><td>${st[k] === "" ? "none" : st[k] == null ? "not set" : esc(isList(t) && t !== "refs" && st[k].length && spell(st[k]).length < 27 ? spell(st[k]) : show(st[k]))}</td></tr>`).join("");
  }
  $("#tests").innerHTML = cases.map((c, i) => {
    const s = !cur ? "" : i < cur.ci || (i === cur.ci && cur.pass) ? "ok" : i === cur.ci ? (cur.fail || cur.bug ? "stop" : "now") : "";
    return `<li class="${s}">${esc(c.label)}${s === "ok" ? '<span class="vh"> (passed)</span>' : s === "stop" ? '<span class="vh"> (stopped here)</span>' : ""}</li>`;
  }).join("");
  const log = $("#log"), done = sim ? sim.steps.slice(0, pos + 1) : [];
  log.className = "log" + (done.length ? "" : " empty");
  log.innerHTML = done.length ? done.map(s => `<li>${esc(s.msg)}</li>`).join("") : "<li>Press Play and each step appears here.</li>";
  log.scrollTop = log.scrollHeight;
  const tr = $("#trace"), on = S.trace && !!L.vars && L.type !== "parts"; log.hidden = on; tr.hidden = !on; if (on) { tr.innerHTML = traceHtml(done); tr.scrollTop = tr.scrollHeight; }
  $("#play").textContent = timer ? "Pause" : "Play";
  $("#stop").disabled = !sim;
}
const atEnd = () => sim && pos >= sim.steps.length - 1;
function advance() {
  if (!sim || atEnd()) { picked = null; sim = L.type === "parts" ? simulateParts(L, D.parts) : simulate(L, D.wires, D.ops); if (S.at === "bug" && !D.found) veil(sim); pos = -1; }
  pos++; const lit = sim.steps[pos];
  if (atEnd()) sfx(sim.ok ? "right" : "wrong"); else if (lit && lit.node) sfx("signal", {rate:2 ** ([0,2,4,7,9][pos % 5] / 12 + Math.min(1, Math.floor(pos / 5))), loud:.7});   // each block sounds a little higher than the one before, so the order can be heard
  if (atEnd()) {
    clearInterval(timer); timer = null;
    if (S.at === "bug") {
      if (!D.found) { D.played = true; blamed = null; } else if (sim.ok && !D.solved) { D.solved = true; setTimeout(() => { if (S.at === "bug" && firstBugs()) celebrate("Seven bugs fixed", "sleuth"); }, 900); }
      save();
    }
    else if (sim.exp) { if (expHit() && !D.exp) { D.exp = true; save(); sfx("tada"); } }
    else if (sim.ok) {
      const first = !D.solved;
      D.solved = true; D.built = {wires:D.wires.slice(), ops:clone(D.ops), parts:D.parts && clone(D.parts)};
      save();
      if (first) { renderTop(); drawDrawer(false); drawExp(); $('[data-stage="reflect"]').disabled = false; const at = S.level; setTimeout(() => { if (S.at === "level" && S.level === at) celebrate(`Level ${at + 1} solved`, HATS.find(h => h.lv === at).id); }, 900); }
    }
    else if (!D.solved) { D.fails = (D.fails || 0) + 1; save(); }
  }
  refresh();
}
function play() { timer = setInterval(advance, L.pace); advance(); }
function pause() { clearInterval(timer); timer = null; if (sim) refresh(); }
function stopRun() { clearInterval(timer); timer = null; sim = null; pos = -1; }

