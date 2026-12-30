"use strict";
// What blocks do when they run, My Game's world, blocks, functions, goals, the arcade and sharing (BLOCKS, GOALS, ARCADE).
/* ---------- Runner: follows whatever wires the learner built ----------
   Shared by the levels, My Game and the test. ops holds the choices made on blocks:
   ops[id] is a menu choice, ops[id+"#"] a number, ops[id+"$"] some text, ops[id+"#x"] the number typed beside pin x. */
const nodeIn = (L, id) => L.nodes.find(n => n.id === id);
function pinIn(L, ref) {
  const [a, b] = ref.split("."), n = nodeIn(L, a);
  const i = n.ins.find(p => p.id === b);
  return {n, p:i || n.outs.find(p => p.id === b), dir:i ? "in" : "out"};
}
const fits = (from, to) => from === to || (from === "int" && to === "float");
const whole = (n, pid, v) => { const p = n.ins.find(x => x.id === pid); return p && p.type === "int" ? Math.round(v) : v; };   // a decimal typed while the pin was a Float
const numOf = (n, ops) => n.num ? whole(n, n.num.pin, Number(ops[n.id + "#"] ?? n.num.def)) : n.lit;
const pinNum = (n, pid, ops) => whole(n, pid, Number(ops[n.id + "#" + pid] ?? n.ins.find(p => p.id === pid).num.def));
const textOf = (n, ops) => ops[n.id + "$"] ?? n.text;

function runner(L, wires, ops, st, emit) {
  const W = wires.map(w => { const [f, t] = w.split(">"); return {id:w, f, t}; });
  const r = {visited:[], ends:[], vals:{}, made:{}, item:{}, sent:{}, args:null, seen:{}}, work = st.work || {n:0};   // work: how much one event has done, shared with any function it calls
  let used = [], count = 0, depth = 0;
  const push = (node, msg, more) => { emit(Object.assign({node, msg, wires:used}, more)); used = []; };
  const halt = (at, why) => { throw {at, why, wires:used}; };

  const read = (n, pid) => {
    const p = n.ins.find(x => x.id === pid), w = W.find(x => x.t === n.id + "." + pid);
    if (!w) halt(n.id + "." + pid, `${p.label} on ${n.title} has nothing wired to it. It needs ${TYPES[p.type].is} before this block can work.${p.tip ? " " + p.tip : ""}`);
    const {n:sn, p:sp} = pinIn(L, w.f);
    if (!fits(sp.type, p.type)) {
      used.push(w.id);
      if (p.no && p.no[sp.type]) halt(n.id + "." + pid, p.no[sp.type]);
      halt(n.id + "." + pid, `${p.label} needs ${TYPES[p.type].is} (${TYPES[p.type].name}). ${sn.title} ${sn.kind === "value" ? "is" : "sends"} ${/^[IOE]/.test(TYPES[sp.type].name) ? "an" : "a"} ${TYPES[sp.type].name}. The data does not fit, so the game cannot use it.${p.fix || (L.edit && sp.type === "float" && p.type === "int" ? " Send it through Round first, which turns a Float into a whole number." : "")}`);
    }
    if (++depth > 20) halt(n.id + "." + pid, "These data wires go round in a circle, so no block ever gets a value to start from. Trace them back and remove one.");
    const v = r.seen[w.f] = compute(sn, sp);
    depth--;
    used.push(w.id);
    return v;
  };
  /* A number typed on the block, unless a wire supplies it. */
  const wired = (n, pid) => W.some(x => x.t === n.id + "." + pid);
  const numIn = n => n.num && n.num.pin && wired(n, n.num.pin) ? read(n, n.num.pin) : numOf(n, ops);
  const numAt = (n, pid) => wired(n, pid) ? read(n, pid) : pinNum(n, pid, ops);   // for blocks with several numbers, each typed beside its own pin
  const textIn = n => n.pin && wired(n, n.pin) ? read(n, n.pin) : textOf(n, ops);
  const stop = n => (pid, why) => halt(pid ? n.id + "." + pid : n.id, why);
  const compute = (n, p) => {
    if (n.kind === "value") return n.val;
    if (n.kind === "getp") {
      const v = n.from(pid => read(n, pid), stop(n), st, {at:pid => numAt(n, pid), opt:ops[n.id], pid:p.id});
      if (n.say) { r.vals[n.id] = v; push(n.id, n.say(v)); } return v;
    }
    if (n.kind === "all") { if (!ops[n.id]) halt(n.id, "This block does not know what to collect. Choose one from its menu."); return st.things.filter(t => t.k === ops[n.id] && !t.spent); }
    if (n.kind === "action") {
      if (!r.made[n.id]) halt(n.id + "." + p.id, `${p.label} only holds something after ${n.title} has run. Send the event flow through that block first.`);
      return r.made[n.id];
    }
    if (n.kind === "get") return n.vid ? varOf(st, n.vid) : st[n.key];
    if (n.kind === "event") return st[p.id];
    if (n.kind === "entry") {
      if (!r.args) halt(n.id + "." + p.id, `${p.label} is empty, because nothing has called ${n.title}. It only holds a value while the function is running.`);
      return r.args[p.id];
    }
    if (n.kind === "rand") {
      const top = Math.max(1, Math.round(numIn(n))), v = 1 + Math.floor((st.dice ? st.dice() : Math.random()) * top); r.vals[n.id] = v;
      push(n.id, `The random number from 1 to ${top} is ${v}.`); return v;
    }
    if (n.kind === "join") {
      const v = read(n, "a"), t = (textIn(n) + (typeof v === "string" ? v : show(v))).slice(0, 80);
      push(n.id, `The joined text is ${show(t)}.`); return t;
    }
    if (n.kind === "logic") {
      if (n.ins.length > 1 && !ops[n.id]) halt(n.id, "This block does not know which question to ask. Choose \"both are true\" or \"at least one is true\" from its menu.");
      const a = read(n, "a"), v = n.ins.length < 2 ? !a : ops[n.id] === "and" ? [a, read(n, "b")].every(Boolean) : [a, read(n, "b")].some(Boolean); r.vals[n.id] = v;
      push(n.id, `${n.title}: the answer is ${v}.`); return v;
    }
    if (n.kind === "loop") {
      if (r.item[n.id] == null) halt(n.id + ".el", p.label + " only holds something while the loop is running. This block asked for it after the loop had finished.");
      return r.item[n.id];
    }
    if (n.kind === "getc") {
      const want = n.want || ops[n.id], a = read(n, "a");
      if (!want) halt(n.id, "This block does not know which component to look for. Choose one from its menu.");
      if (!a) halt(n.id + ".a", "There is no object here to look inside. The wire is giving this block nothing.");
      if (a.kind === "comp") halt(n.id + ".a", `Get component searches inside a whole object, but it was given the ${a.label}. Give it the object that owns the component.`);
      const v = a.comps[want] || null;
      push(n.id, v ? `The ${a.label} has a ${want} component.` : `The ${a.label} has no ${want} component, so this gives back nothing.`);
      return v;
    }
    if (n.kind === "valid") {
      const a = read(n, "a"), o = a && (a.owner || a), v = a != null && !(L.edit && o.kind === "actor" && o !== st.player && !st.things.includes(o)); r.vals[n.id] = v;   // an object that has left the game does not count
      push(n.id, `Is it there? The answer is ${v}.`);
      return v;
    }
    const a = n.key ? st[n.key] : read(n, "a"), b = n.two ? read(n, "b") : n.text != null ? textIn(n) : numIn(n), op = n.op || (n.ops && ops[n.id] in n.ops ? ops[n.id] : "");
    if (!op) halt(n.id, `${n.title} does not know what to do with ${show(a)} and ${show(b)} yet. Choose an operator from its menu.`);
    if ((op === "/" || op === "%") && b === 0) halt(n.id, "A number cannot be divided by 0. Change the second number.");
    let v = {">":a > b, "<":a < b, "==":a === b, "!=":a !== b, ">=":a >= b, "<=":a <= b, "+":a + b, "-":a - b, "*":a * b, "/":n.dec ? a / b : Math.trunc(a / b), "%":a % b + 0, min:a < b ? a : b, max:a > b ? a : b}[op];
    if (typeof v === "number") v = cap(Math.round(v * 1000) / 1000);
    r.vals[n.id] = v;
    push(n.id, n.kind === "cmp" ? `${show(a)} ${sign(op)} ${show(b)} is ${v}.` : op === "min" || op === "max" ? `The ${op === "min" ? "smaller" : "larger"} of ${show(a)} and ${show(b)} is ${show(v)}.` : `${show(a)} ${sign(op)} ${show(b)} = ${show(v)}.`);
    return v;
  };
  const fire = (n, pid) => {
    const w = W.find(x => x.f === n.id + "." + pid);
    if (!w) { r.ends.push(n.id + "." + pid); return; }
    run(nodeIn(L, w.t.split(".")[0]), w.id);
  };
  const run = (n, via) => {
    if (++count > 60) halt(n.id, "The signal keeps coming back to this block and never finishes. Look for a wire that leads backwards.");
    if (++work.n > 3000) halt(n.id, "This rule is trying to do thousands of things at once. Lower the number on a loop, or use fewer loops inside each other.");
    r.visited.push(n.id);
    const done = msg => { used.push(via); push(n.id, msg); };
    if (n.kind === "branch") {
      const v = read(n, "c"); r.vals[n.id] = v;
      done(`${n.title} got ${v}. The signal leaves through ${v ? "True" : "False"}.`);
      fire(n, v ? "t" : "f");
    } else if (n.kind === "setup") {
      n.ins.slice(1).forEach(p => { const v = read(n, p.id); st[p.id] = v; done(`${p.label} is set to ${show(v)}.`); });
    } else if (n.kind === "loop") {
      const list = read(n, "l");
      done(`The loop starts. The list holds ${list.length} ${list.length === 1 ? "item" : "items"}.`);
      const base = count;
      list.forEach((it, i) => { r.item[n.id] = it; count = base; if (!L.edit) { st.item = it; st.idx = i; } push(n.id, `Item ${i + 1} of ${list.length} is ${show(it)}.`); fire(n, "body"); });
      r.item[n.id] = null; if (!L.edit) { st.item = null; st.idx = -1; }
      push(n.id, "No items left. The signal leaves through Completed.");
      fire(n, "done");
    } else if (n.kind === "repeat") {
      const times = Math.max(0, Math.min(20, numIn(n)));
      done(`Repeat ${times} times.`);
      const base = count;
      for (let i = 0; i < times; i++) { count = base; fire(n, "body"); }
      fire(n, "done");
    } else if (n.kind === "switch") {
      const v = read(n, n.ins[1].id), to = n.which(v); r.vals[n.id] = v;
      done(`${n.title} got ${show(v)}. The signal leaves through ${n.outs.find(p => p.id === to).label}.`);
      fire(n, to);
    } else if (n.kind === "wait") {   // the signal is parked here until enough time has gone by, then resume() carries on from the same block
      const secs = Math.max(0, n.num ? numIn(n) : read(n, "n")), list = st.later || (st.later = []);
      if (r.args) halt(n.id, "A function has to finish straight away, so it cannot wait. Put the Wait in the rule that calls it, after the Call block.");
      if (list.some(x => x.id === n.id && x.key === L.key)) return done("This Wait is still counting, so the new signal is ignored.");
      list.push(Object.assign({id:n.id, key:L.key, at:Math.round(((st.clock || 0) + secs) * 1000) / 1000}, n.keep && n.keep(st, r)));
      done(`The signal waits here for ${show(secs)} ${secs === 1 ? "second" : "seconds"}. The rest of the game carries on.`);
    } else if (n.kind === "once") {
      const had = st.once || (st.once = {}), key = L.key + " " + n.id;
      if (had[key]) return done("This has already happened once, so the signal stops here.");
      had[key] = true; done("This is the first time, so the signal carries on."); fire(n, "out");
    } else if (n.kind === "message") {
      const t = read(n, "t"), f = t.reply && nodeIn(L, t.reply), arg = {}; n.ins.slice(2).forEach(p => arg[p.id] = read(n, p.id));
      done(`${n.title}: the message goes to the ${t.label}.`);
      if (!f) return push(n.id, `The ${t.label} has no reply to this message, so nothing happens.`);
      r.args = arg; push(f.id, `${f.title} starts.`); fire(f, "out"); r.args = null;
    } else if (n.kind === "cast") {
      const list = n.list(st).slice();
      done(`${n.title}: ${list.length ? `${list.length} ${list.length === 1 ? "thing is" : "things are"} listening` : "nothing is listening"}.`);
      list.forEach(id => { const f = nodeIn(L, id); push(f.id, `${f.title}.`); fire(f, "out"); });
    } else if (n.kind === "call") {
      const f = nodeIn(L, n.fn), arg = {}; n.ins.slice(1).forEach(p => arg[p.id] = read(n, p.id));
      if (r.args) halt(n.id, `${f.title} is calling itself from the inside, so it would never finish. Keep the Call blocks outside the function.`);
      done(`The call hands over ${n.ins.slice(1).map(p => `${p.label} = ${show(arg[p.id])}`).join(" and ")}.`);
      r.sent[n.id] = r.args = arg; push(f.id, `${f.title} starts.`); fire(f, "out");
      r.args = null; push(n.id, `${f.title} has finished, so the signal goes back to the call.`); fire(n, "out");
    } else {
      done(n.run(st, pid => read(n, pid), {num:numIn(n), text:textIn(n), opt:ops[n.id], at:pid => numAt(n, pid), wired:pid => wired(n, pid), from:(W.find(x => x.t === n.id + ".n") || {}).f, id:n.id, out:v => r.made[n.id] = r.seen[n.id + ".made"] = v, halt:stop(n)}));
      if (n.outs.length) fire(n, "out");
    }
  };
  return {r, push, event:id => { const n = nodeIn(L, id); count = depth = 0; if (!st.work) work.n = 0; push(id, `Event: ${n.title}.`); fire(n, "out"); },
    resume:x => { count = depth = 0; if (!st.work) work.n = 0; push(x.id, "The wait is over, so the signal carries on."); fire(nodeIn(L, x.id), "out"); }};
}
/* Lets time go by for a level, and wakes any Wait blocks that are due, in order. */
function pass(st, R, secs) {
  const end = Math.round(((st.clock || 0) + secs) * 1000) / 1000;
  for (let x; x = (st.later || []).filter(x => x.at <= end).sort((a, b) => a.at - b.at)[0];) { st.later.splice(st.later.indexOf(x), 1); st.clock = x.at; R.resume(x); }
  st.clock = end; R.push(null, `The time is now ${show(end)} seconds.`);
}

function simulate(L, wires, ops) {
  const steps = [];
  for (let ci = 0; ci < L.cases.length; ci++) {
    const c = L.cases[ci], st = clone(c.init), R = runner(L, wires, ops, st, s => steps.push(Object.assign(s, {ci, st:clone(st)})));
    let fail = null;
    try { c.events.forEach(e => typeof e === "string" ? R.event(e) : typeof e === "number" ? pass(st, R, e) : (Object.assign(st, clone(e.set)), R.push(null, e.say))); fail = c.goal && c.goal(st, R.r); }
    catch (x) { if (!x.why) throw x; fail = Object.assign(x, {halt:true}); }
    if (fail) { R.push(fail.at.split(".")[0], "Stopped. See the message above the board.", {fail, wires:fail.wires || []}); return {steps, cases:L.cases, ok:false}; }
    R.push(null, c.goal ? "Test passed." : "Finished.", {pass:!!c.goal});
  }
  return {steps, cases:L.cases, ok:true};
}
/* The components level checks which parts are switched on instead of following wires. */
function simulateParts(L, have) {
  const steps = [], add = s => steps.push(Object.assign({wires:[], st:{}}, s));
  for (const [ci, o] of L.nodes.entries()) {
    const h = have[o.id], names = Object.keys(L.comps);
    add({ci, node:o.id, msg:`${o.title} has ${h.length ? h.join(", ") : "no components"}.`});
    const bad = names.find(c => o.need.includes(c) && !h.includes(c)) || names.find(c => h.includes(c) && !o.need.includes(c));
    if (bad) { add({ci, node:o.id, msg:"Stopped. See the message above the objects.", fail:{at:o.id, why:o.why[bad]}}); return {steps, cases:L.cases, ok:false}; }
    add({ci, node:null, msg:"Test passed.", pass:true});
  }
  return {steps, cases:L.cases, ok:true};
}

/* ---------- My Game: the world ---------- */
const VIEWS = {"3d":"3D, whole level", follow:"3D, follow the player", "2d":"Flat 2D"}, MAX_VARS = 12;
const ARENA = {w:480, h:320}, SIZE = {player:13, enemy:13, coin:9, medkit:13, exit:20, key:11, shot:5, wall:20, door:20};
/* Learners place things in squares. The floor is 12 squares wide and 8 deep, and X and Y count from its back left corner. */
const SQ = 40, WIDE = ARENA.w / SQ, DEEP = ARENA.h / SQ, MAX_BOXES = 4;
const LABEL = {zone:"Trigger box", player:"Player", enemy:"Enemy", coin:"Coin", medkit:"Medkit", key:"Key", wall:"Wall", door:"Door", shot:"Shot", exit:"Exit"};
const LOOKS = {
  ink:   {sky:"#f3f7fa", land:"#dbe4ea", props:"desk", name:"Paper", bg:"#e4ebf0", grid:"#d3dde5", ink:"#16202e", player:"#16202e", eye:"#ffffff", enemy:"#a63a17", coin:"#f2b705", wall:"#8d9cab"},
  meadow:{sky:"#d9eefc", land:"#9cc98a", props:"trees", name:"Meadow", bg:"#cfe6c4", grid:"#bfdab2", ink:"#1f3d2b", player:"#1f3d2b", eye:"#ffffff", enemy:"#9c2f1c", coin:"#f7c71a", wall:"#5f8f57"},
  cave:  {sky:"#181321", land:"#231d2d", props:"crystals", name:"Cave", bg:"#2d2638", grid:"#3a3248", ink:"#f3ecff", player:"#f3ecff", eye:"#2d2638", enemy:"#ff7d5c", coin:"#ffd166", wall:"#6a5b85"},
  night: {sky:"#0a1230", land:"#0b1535", props:"city", name:"Night city", bg:"#0e1c40", grid:"#182a57", ink:"#dff6ff", player:"#7fe3ff", eye:"#0e1c40", enemy:"#ff6394", coin:"#ffe66d", wall:"#3f5fa8"}
};
/* A room is 96 letters, one for each square, row by row. An empty list of rooms means one open room with everything at random. */
const MAX_ROOMS = 4, CELLS = WIDE * DEEP, MARKS = {"#":"wall", c:"coin", e:"enemy", m:"medkit", k:"key", d:"door", p:"player", x:"exit"};
const ROOM_MOST = {e:20, c:40, m:10, k:10, d:20};
function cleanRoom(r) {
  const had = {}, out = Array.from({length:CELLS}, (_, i) => { const c = String(r || "")[i]; if (!Object.prototype.hasOwnProperty.call(MARKS, c)) return "."; had[c] = (had[c] || 0) + 1; return had[c] > (c === "p" || c === "x" ? 1 : ROOM_MOST[c] || CELLS) ? "." : c; });
  const from = 4 * WIDE, to = from + WIDE - 1; if (!had.p) out[from + (out[from] === "x" ? 1 : 0)] = "p"; if (!had.x) out[to - (out[to] === "p" ? 1 : 0)] = "x"; return out.join("");
}
const NEXT = Array.from({length:CELLS}, (_, i) => [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([a, b]) => [i % WIDE + a, Math.floor(i / WIDE) + b]).filter(([x, y]) => x >= 0 && x < WIDE && y >= 0 && y < DEEP).map(([x, y]) => y * WIDE + x));   // the squares beside each square
const midOf = i => [(i % WIDE + .5) * SQ, (Math.floor(i / WIDE) + .5) * SQ], cellOf = o => Math.max(0, Math.min(WIDE - 1, Math.floor(o.x / SQ))) + WIDE * Math.max(0, Math.min(DEEP - 1, Math.floor(o.y / SQ)));
/* HP lives in the Health component and speed in the Movement component, as it would in an engine. */
const EXTRA = {player:["Movement","Health"], enemy:["Movement","Health"], shot:["Movement"]};
function thing(k, x, y) {
  const names = ["Mesh","Collider"].concat(EXTRA[k] || []);
  const t = {kind:"actor", k, x, y, z:0, vz:0, label:LABEL[k], vx:0, vy:0, fx:1, fy:0, kx:0, ky:0, touching:false, size:1, damage:k === "enemy" || k === "shot" ? 10 : null, mind:null, tint:null, say:"", sayT:0, top:20, w:80, d:80, no:1,   // w, d and no are for trigger boxes. fx and fy: the way it faces. kx and ky: a push that is still sliding
    comps:Object.fromEntries(names.map(n => [n, Object.assign({kind:"comp", name:n, label:`${n} component on the ${LABEL[k]}`, on:true}, n === "Movement" ? {speed:k === "shot" ? 9 : 2} : n === "Health" ? {hp:k === "enemy" ? 20 : 100} : {})]))};
  Object.values(t.comps).forEach(c => Object.defineProperty(c, "owner", {value:t}));   // hidden, so saving and copying never go in circles
  return t;
}
/* Walls and doors block the way for as long as their Collider is on. */
const solid = t => (t.k === "wall" || t.k === "door") && t.comps.Collider.on;
/* How many steps every square is from an object, going round the walls. Doors only count as walls if shut is true. */
function flood(w, from, shut) {
  const d = Array(CELLS).fill(Infinity), no = new Set(w.things.filter(t => solid(t) && (shut || t.k === "wall")).map(cellOf)), start = cellOf(from), todo = [start]; d[start] = 0;
  for (let a = 0; a < todo.length; a++) NEXT[todo[a]].forEach(j => { if (d[j] === Infinity && !no.has(j)) { d[j] = d[todo[a]] + 1; todo.push(j); } });
  return d;
}
function spot(w) {
  const busy = (x, y) => Math.hypot(x - w.player.x, y - w.player.y) < 95 || w.things.some(t => t.k !== "zone" && t.k !== "wall" && Math.hypot(t.x - x, t.y - y) < 34); let x, y, i = 0;
  if (w.things.some(t => t.k === "wall" || t.k === "door")) {   // only squares that the player can get to
    const shut = new Set(w.things.filter(t => t.k === "wall" || t.k === "door").map(cellOf)), open = flood(w, w.player).map((v, j) => v < Infinity && !shut.has(j) ? j : -1).filter(j => j >= 0);
    if (!open.length) return [w.player.x, w.player.y];
    do { [x, y] = midOf(open[Math.floor(Math.random() * open.length)]).map(v => v + Math.random() * 12 - 6); } while (++i < 60 && busy(x, y));
    return [x, y];
  }
  do { x = 30 + Math.random() * (ARENA.w - 100); y = 30 + Math.random() * (ARENA.h - 60); } while (++i < 40 && busy(x, y));
  return [x, y];
}
const setSpot = (t, x, y) => { t.x = Math.max(0, Math.min(WIDE, x)) * SQ; t.y = Math.max(0, Math.min(DEEP, y)) * SQ; };
/* True while the edge of an object is inside a trigger box. */
const gapTo = (t, a, d, o) => Math.hypot(Math.max(0, Math.abs(o.x - t.x) - a / 2), Math.max(0, Math.abs(o.y - t.y) - d / 2));
const inBox = (b, t) => gapTo(b, b.w * b.size, b.d * b.size, t) < 12 * t.size;
const crowded = w => w.things.filter(t => t.k !== "wall" && t.k !== "shot").length >= 60;
function addThing(w, t) {
  if (t.k === "enemy") { const a = Math.random() * 6.28; t.vx = Math.cos(a); t.vy = Math.sin(a); }
  w.things.push(t); w.left = w.things.filter(o => o.k === "coin").length; return t;
}
const spawn = (w, k) => addThing(w, thing(k, ...spot(w)));
function makeWorld(cfg, room) {
  const w = {score:0, time:0, left:0, msg:"", msgT:0, over:null, touched:null, by:null, spawned:0, switched:0, fired:0, acc:0, clock:0, delta:0, later:[], once:{}, heard:[], marks:[], solid:[], unheard:{}, open:[], inside:[], num:0, obj:null, shook:0, room:1, cfg, chase:cfg.chase, things:[], player:thing("player", 44, 160),
    get no() { return this.touched ? this.touched.no : 0; }, get hp() { return this.player.comps.Health.hp; }, set hp(v) { this.player.comps.Health.hp = v; }};
  w.vars = Object.fromEntries((cfg.vars || []).map(v => [v.id, v.start]));
  w.hp = cfg.hp; w.player.comps.Movement.speed = cfg.speed;
  enterRoom(w, room || 1); return w;
}
/* Clears the room and builds the next one from its drawing. Score, HP and variables stay as they are. */
function enterRoom(w, n) {
  const c = w.cfg, map = (c.rooms || [])[n - 1], p = w.player; Object.assign(w, {room:n, things:[], left:0, path:null}); Object.assign(p, {x:44, y:160, z:0, vz:0, kx:0, ky:0});
  if (map) {
    [p.x, p.y] = midOf(map.indexOf("p"));
    [...map].forEach((m, i) => { if (m === "." || m === "p") return; const t = addThing(w, thing(MARKS[m], ...midOf(i))); if (m === "x") t.x = Math.min(452, Math.max(28, t.x)); });
  } else w.things.push(thing("exit", 446, 160));
  for (let i = 0; i < c.coins; i++) spawn(w, "coin");
  for (let i = 0; i < c.enemies; i++) spawn(w, "enemy");
  for (let i = 0; i < c.medkits; i++) spawn(w, "medkit");
  (c.boxes || []).forEach((b, i) => { if ((b.room || 1) !== n) return; const t = thing("zone", b.x * SQ, b.y * SQ); Object.assign(t, {w:b.w * SQ, d:b.d * SQ, no:i + 1, label:"Trigger box " + (i + 1)}); t.comps.Mesh.on = b.show; w.things.push(t); });
}
/* Moves a round object in small steps, so nothing fast can jump through a wall, and slides it along any wall it meets.
   Gives back the way the wall pushed it, or null. m keeps it that far from the edge of the floor. */
function travel(w, t, dx, dy, r, m) {
  const n = w.solid.length ? Math.ceil(Math.hypot(dx, dy) / 10) || 1 : 1, lim = (v, z) => Math.max(m, Math.min(z - m, v)); let hit = null;
  for (let i = 0; i < n; i++) {
    t.x = lim(t.x + dx / n, ARENA.w); t.y = lim(t.y + dy / n, ARENA.h);
    w.solid.filter(s => s !== t && Math.abs(s.x - t.x) < 40 * s.size + 20 && Math.abs(s.y - t.y) < 40 * s.size + 20).sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y)).forEach(s => {   // nearest first, so a row of walls feels smooth
      const h = SQ / 2 * s.size, x = Math.max(s.x - h, Math.min(s.x + h, t.x)), y = Math.max(s.y - h, Math.min(s.y + h, t.y)), a = t.x - x, b = t.y - y, d = Math.hypot(a, b); if (d >= r) return;
      if (d > .001) { t.x = x + a / d * r; t.y = y + b / d * r; hit = [a / d, b / d]; return; }
      const [ox, oy] = [[s.x - h - r - t.x, 0], [s.x + h + r - t.x, 0], [0, s.y - h - r - t.y], [0, s.y + h + r - t.y]].sort((p, q) => Math.abs(p[0] + p[1]) - Math.abs(q[0] + q[1]))[0]; t.x += ox; t.y += oy; hit = [Math.sign(ox), Math.sign(oy)];   // it was put inside a wall
    });
  }
  return hit;
}
/* True when nothing solid stands between two objects. */
const clearWay = (w, a, b) => !w.solid.some(s => {
  const h = SQ / 2 * s.size + 11; let t0 = 0, t1 = 1;
  for (const [o, d, c] of [[a.x, b.x - a.x, s.x], [a.y, b.y - a.y, s.y]]) { if (Math.abs(d) < 1e-6) { if (Math.abs(o - c) >= h) return false; } else { const u = (c - h - o) / d, v = (c + h - o) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } }
  return t0 < t1;
});
/* Where a chasing enemy heads next: straight at the player if it can, or else round the walls, square by square. null means there is no way through. */
function chaseTo(w, t) {
  const p = w.player; if (!w.solid.length || clearWay(w, t, p)) return p;
  if (!w.path || w.clock - w.path.at > .2) w.path = {at:w.clock, d:flood(w, p, true)};
  const d = w.path.d, i = cellOf(t), to = NEXT[i].filter(j => d[j] < d[i]).sort((a, b) => d[a] - d[b])[0];
  if (to == null) return d[i] === 0 ? p : null; const [a, b] = midOf(to); return {x:a, y:b};
}
/* Moves everything, then reports which events happened, each as [event, object, shot]. */
function moveWorld(w, dt, dir) {
  const on = (t, c) => t.comps[c] && t.comps[c].on, p = w.player, edge = t => 14 * Math.max(1, t.size), wide = t => Math.min(17, 12 * t.size), out = [];
  if (w.things.some(t => t.spent)) w.things = w.things.filter(t => !t.spent);   // a shot goes once the rule for its hit has run
  w.clock = Math.round((w.clock + dt) * 1e5) / 1e5; w.delta = dt; w.solid = w.things.filter(solid);
  if (on(p, "Movement") && (dir.x || dir.y)) {
    const l = Math.hypot(dir.x, dir.y), v = p.comps.Movement.speed * 36 * dt; p.fx = dir.x / l; p.fy = dir.y / l;
    travel(w, p, p.fx * v, p.fy * v, wide(p), edge(p));
  }
  [p, ...w.things].forEach(t => {
    if (t.z > 0) { t.vz -= 420 * dt; t.z = Math.max(0, t.z + t.vz * dt); } if (t.sayT > 0) t.sayT -= dt;
    if (t.kx || t.ky) { const f = Math.exp(-7 * dt), g = (1 - f) / 7; travel(w, t, t.kx * g, t.ky * g, t === p || t.k === "enemy" ? wide(t) : 10, edge(t)); t.kx *= f; t.ky *= f; if (Math.hypot(t.kx, t.ky) < 6) t.kx = t.ky = 0; }
  });
  w.things.forEach(t => {
    if (t.k === "shot") {
      const x = t.x, y = t.y, v = on(t, "Movement") ? t.comps.Movement.speed * 36 * dt : 0; t.x += t.fx * v; t.y += t.fy * v; t.life -= dt;
      const gap = o => { const a = t.x - x, b = t.y - y, u = Math.max(0, Math.min(1, ((o.x - x) * a + (o.y - y) * b) / (a * a + b * b || 1))); return Math.hypot(o.x - x - a * u, o.y - y - b * u); };
      if (t.life <= 0 || t.x < 0 || t.y < 0 || t.x > ARENA.w || t.y > ARENA.h || w.solid.some(s => Math.max(Math.abs(s.x - t.x), Math.abs(s.y - t.y)) < SQ / 2 * s.size + 2)) { t.spent = true; w.marks.push([x, y]); return; }
      const hit = !on(t, "Collider") ? null : (t.from && t.from.k === "enemy" ? [p] : w.things.filter(o => o.k === "enemy")).filter(o => on(o, "Collider") && Math.abs(o.z) < 18 * o.size && gap(o) < 13 * o.size + 5 * t.size).sort((a, b) => gap(a) - gap(b))[0];
      if (hit) { t.spent = true; out.push(hit === p ? ["ouch", t] : ["shot", hit, t]); } return;
    }
    if (t.k === "wall") return;
    if (t.k === "enemy" && on(t, "Movement")) {
      const v = t.comps.Movement.speed * 36 * dt, mind = t.mind || (w.chase ? "chase" : "wander"), m = edge(t), to = mind === "chase" ? chaseTo(w, t) : mind === "flee" ? {x:2 * t.x - p.x, y:2 * t.y - p.y} : null;
      if (to) { const l = Math.hypot(to.x - t.x, to.y - t.y) || 1; if (l > 4) { t.fx = (to.x - t.x) / l; t.fy = (to.y - t.y) / l; travel(w, t, t.fx * v * .8, t.fy * v * .8, wide(t), mind === "flee" ? m : 0); } }
      else if (mind !== "still") {   // wandering, and also chasing when there is no way through to the player
        const n = travel(w, t, t.vx * v, t.vy * v, wide(t), m), q = n ? t.vx * n[0] + t.vy * n[1] : 0; if (q < 0) { t.vx -= 2 * q * n[0]; t.vy -= 2 * q * n[1]; }
        if (t.x <= m || t.x >= ARENA.w - m) t.vx = Math.abs(t.vx) * (t.x <= m ? 1 : -1); if (t.y <= m || t.y >= ARENA.h - m) t.vy = Math.abs(t.vy) * (t.y <= m ? 1 : -1);
        t.fx = t.vx; t.fy = t.vy;
      }
    }
    const hit = on(p, "Collider") && on(t, "Collider") && (t.k === "zone" ? inBox(t, p) : t.k === "door" ? gapTo(t, SQ * t.size, SQ * t.size, p) < wide(p) + 2.5 : Math.hypot(p.x - t.x, p.y - t.y) < SIZE[t.k] * t.size + 12 * p.size && (t.k !== "enemy" || Math.abs(p.z - t.z) < 18 * t.size));
    if (hit && !t.touching) out.push([t.k, t]);
    t.touching = hit;
    if (t.k === "enemy") { const hp = t.comps.Health.hp; t.top = Math.max(t.top, hp); if (hp <= 0 && !t.beaten) out.push(["defeat", t]); t.beaten = hp <= 0; }
  });
  w.msgT = Math.max(0, w.msgT - dt);
  w.acc += dt;
  if (w.acc >= 1) { w.acc -= 1; w.time++; out.push(["tick", null]); }
  w.later.filter(x => x.at <= w.clock + 1e-6).sort((a, b) => a.at - b.at).forEach(x => out.push(["later", x]));   // Wait blocks that have finished counting
  if (w.game && isUsed(w.game, "frame")) out.push(["frame", null]);
  return out;
}

/* ---------- My Game: the blocks learners can add ---------- */
const RULES = {start:"Game starts", action:"Player presses Space", fire:"Player presses F", coin:"Player touches a coin", enemy:"Player touches an enemy", medkit:"Player touches a medkit", key:"Player touches a key", door:"Player touches a door", exit:"Player touches the exit", zone:"Player enters a trigger box",
  shot:"A shot hits an enemy", ouch:"A shot hits the player", defeat:"An enemy runs out of HP", tick:"Every second", frame:"Every frame", func:"My function"};
const EVENTS = Object.keys(RULES).filter(k => k !== "func");
const MORE = ["fire","key","door","shot","ouch","defeat","frame"];   // these events stay out of the way until a game uses them
/* Functions belong to one game. They live in cfg.funcs as {id, name, on, key, up, num}, and their blocks are in rules under the same id.
   on is an event and key is a key on the keyboard. Either one starts the function, and so does a Call block. up means "when the key is let go",
   and num is the Number it gets when nothing calls it. The first function is always "func", because games made before there could be several use it. */
const MAX_FUNCS = 10, FN_KEYS = [" ","e","q","r","f","g","t","c","x","z","v","b","1","2","3","4"], keyName = k => k === " " ? "Space" : k.toUpperCase();
const FN_EVENTS = EVENTS.filter(k => k !== "action" && k !== "fire");   // Space and F are in the list of keys instead
const isFn = k => k === "func" || /^fn\d+$/.test(k), funcsOf = cfg => cfg.funcs || [cleanFunc({id:"func"}, [])], fnOf = (cfg, id) => funcsOf(cfg).find(f => f.id === id);
const ruleKeys = cfg => EVENTS.concat(funcsOf(cfg).map(f => f.id)), ruleName = (cfg, k) => isFn(k) ? (fnOf(cfg, k) || {name:RULES.func}).name : RULES[k];
function cleanFunc(f, had) {
  if (!f || typeof f !== "object" || typeof f.id !== "string" || !isFn(f.id) || had.length >= MAX_FUNCS || had.some(x => x.id === f.id)) return null;
  const n = typeof f.num === "number" && isFinite(f.num) ? Math.max(-1000, Math.min(1000, Math.round(f.num))) : 1;
  return {id:f.id, name:varName(had, typeof f.name === "string" && f.name.trim() || RULES.func, null), on:FN_EVENTS.includes(f.on) ? f.on : "", key:FN_KEYS.includes(f.key) ? f.key : "", up:f.up === true, num:n};
}
const cleanFuncs = list => (Array.isArray(list) ? list : [{id:"func"}]).reduce((all, f) => { const c = cleanFunc(f, all); return c ? all.concat(c) : all; }, []);
/* What each event hands over: the name of its object pin. */
const TOUCHED = {coin:"Touched coin", enemy:"Touched enemy", medkit:"Touched medkit", key:"Touched key", door:"Touched door", exit:"Touched exit", zone:"Touched box", shot:"Enemy hit", ouch:"Shot", defeat:"Enemy"}, TOUCH = Object.keys(TOUCHED);
const evPins = ev => [OUT].concat(TOUCHED[ev] ? P("touched", "ref", TOUCHED[ev]) : [], ev === "zone" ? P("no", "int", "Box number") : ev === "shot" ? P("by", "ref", "Shot") : ev === "frame" ? P("delta", "float", "Delta seconds") : isFn(ev) ? [P("num", "int", "Number"), P("obj", "ref", "Object")] : []);
const isWired = (g, k) => g.rules[k].wires.some(w => w.startsWith("ev.out>"));
/* The functions that one event starts. Space and F are events as well as keys. */
const listeners = (g, ev) => funcsOf(g.cfg).filter(f => (f.on === ev || !f.up && (ev === "action" ? f.key === " " : ev === "fire" && f.key === "f")) && isWired(g, f.id));
const ownKey = f => !!f.key && (f.up || f.key !== " " && f.key !== "f");   // a key that no event stands for
const isUsed = (g, ev) => isWired(g, ev) || !isFn(ev) && listeners(g, ev).length > 0;
const busyRules = g => EVENTS.filter(ev => isUsed(g, ev)).concat(funcsOf(g.cfg).filter(f => ownKey(f) && isWired(g, f.id)).map(f => f.id));
const act = (title, does, run, extra) => Object.assign({title, does, kind:"action", col:3, ins:[IN], outs:[OUT], run}, extra);
const getter = (title, type, key, does) => ({title, kind:"get", key, col:1, info:does, ins:[], outs:[P("v", type, "Value")]});
const amount = (type, label) => Object.assign(P("n", type, label), {opt:true});
/* Target pins say which object, or which component, a block works on. */
const TIP = {
  object:"Wire in an object, such as the Touched pin on the event, or Player.",
  Health:"Wire Player into Get component, choose Health, and wire that in here.",
  Movement:"Wire an object into Get component, choose Movement, and wire that in here."
};
const target = want => Object.assign(P("t", "ref", want === "object" ? "Target object" : want ? `Target ${want}` : "Target component"), {tip:TIP[want] || TIP.Movement});
function theComp(read, halt, want, title) {
  const c = read("t");
  if (!c) halt("t", `${title} was given nothing, because that object has no such component. In a real game this is an error. Check with "Is it there?" first, or choose an object that has one.`);
  if (c.kind === "actor") halt("t", `${title} works on a component, but it was given the whole ${c.label}. Use Get component${want ? `, set to ${want},` : ""} and wire its answer in here.`);
  if (want && c.name !== want) halt("t", `This is the ${c.label}. ${want === "Health" ? "HP is kept in the Health component" : "Speed is kept in the Movement component"}, so choose ${want} on Get component.`);
  return c;
}
function theObject(read, halt, title) {
  const o = read("t");
  if (!o) halt("t", `${title} was given nothing, so it does not know which object to work on.`);
  if (o.kind === "comp") halt("t", `${title} works on a whole object, but it was given only the ${o.label}. Wire in the object itself.`);
  return o;
}
const beside = (id, type, label, def, min, max, step) => Object.assign(P(id, type, label), {opt:true, num:{def, min, max, step}});   // a number typed beside its pin
const AT = () => [beside("x", "float", "X", 6, 0, WIDE, .5), beside("y", "float", "Y", 4, 0, DEEP, .5)];
const where = o => `X ${show(Math.round(o.x / SQ * 10) / 10)}, Y ${show(Math.round(o.y / SQ * 10) / 10)}`, sized = v => Math.max(.5, Math.min(4, v));
function theHarm(read, halt, title) {
  const o = theObject(read, halt, title); if (o.damage == null) halt("t", `${title} works on enemies and shots, but this is the ${o.label}, which has no Damage value.`);
  return o;
}
/* Each function makes its own Call block, stored in rules as "call:fn7", or just "call" for the first one. A function may call another,
   but not one that is still running, because then neither of them could finish. */
function callBlock(f) {
  return act("Call " + f.name, `Runs the blocks in ${f.name}`, (w, read, x) => {
    const o = x.wired("obj") ? read("obj") : w.player, name = id => ruleName(w.game.cfg, id), at = w.open.indexOf(f.id);
    if (o && o.kind === "comp") x.halt("obj", `Object hands over a whole object, but it was given only the ${o.label}. Wire in the object itself.`);
    if (at === w.open.length - 1 && at >= 0) x.halt("", `${f.name} is calling itself from the inside, so it would never finish. Take this block out, or call ${f.name} from another rule.`);
    if (at >= 0) x.halt("", `These functions call each other in a circle, so they would never finish: ${w.open.slice(at).concat(f.id).map(name).join(", then ")}. Take one of the calls out.`);
    const was = [w.num, w.obj]; w.open.push(f.id); w.num = x.num; w.obj = o; let res;
    try { res = runRule(w.game, f.id, w); if (res.err) throw Object.assign(res.err, {rule:res.err.rule || f.id}); } finally { w.open.pop(); [w.num, w.obj] = was; }
    return `${f.name} ran with Number = ${show(x.num)}${x.wired("obj") ? ` and Object = ${show(o)}` : ""}.`;
  }, {num:{def:1, pin:"n"}, ins:[IN, amount("int","Number"), Object.assign(P("obj", "ref", "Object"), {opt:true})], help:"func", fn:f.id});
}
const spawner = (k, word) => act("Spawn " + word, "Adds one at a random spot", (w, read, x) => {
  if (crowded(w)) return "There are already 60 objects in the game, so nothing more was added.";
  x.out(spawn(w, k)); w.spawned++; return `One ${LABEL[k].toLowerCase()} appears.`;
}, {outs:[OUT, P("made", "ref", "New " + k)], help:"spawn"});
const MANY = {coin:"coins", enemy:"enemies", medkit:"medkits", key:"keys", door:"doors", wall:"walls", shot:"shots"};
const BLOCKS = {
  score:getter("Get score", "int", "score", "The game's own score. No target needed."), left:getter("Get coins left", "int", "left", "How many coins are still in the game."), time:getter("Get seconds", "int", "time", "How long this game has been running."),
  player:getter("Player", "ref", "player", "A reference to the player object."),
  hp:{title:"Get HP", does:"Reads HP from a Health component", kind:"getp", help:"get", col:2, ins:[target("Health")], outs:[P("v","int","HP")], from:(read, halt) => theComp(read, halt, "Health", "Get HP").hp},
  getspeed:{title:"Get speed", does:"Reads speed from a Movement component", kind:"getp", help:"get", col:2, ins:[target("Movement")], outs:[P("v","float","Speed")], from:(read, halt) => theComp(read, halt, "Movement", "Get speed").speed},
  all:{title:"Get all", does:"Makes a list of objects", kind:"all", help:"list", col:1, ops:MANY, plain:true, ins:[], outs:[P("v","refs","List")]},
  cmp:{title:"Compare", does:"Asks a question about two values", kind:"cmp", wild:true, col:2, ops:OPS, num:{def:0, pin:"n"}, ins:[P("a","int","Number"), amount("int","Compare with")], outs:[P("v","bool","Answer")]},
  logic:{title:"And, Or", does:"Joins two yes or no answers", kind:"logic", help:"logic", col:2, ops:{and:"both are true", or:"at least one is true"}, plain:true, ins:[P("a","bool","First"), P("b","bool","Second")], outs:[P("v","bool","Answer")]},
  not:{title:"Not", does:"Swaps true and false", kind:"logic", help:"logic", col:2, ins:[P("a","bool","Boolean")], outs:[P("v","bool","Opposite")]},
  rand:{title:"Random number", does:"Picks a whole number from 1 to this one", kind:"rand", help:"random", col:1, num:{def:6, min:1, max:1000, pin:"n"}, ins:[amount("int","Highest")], outs:[P("v","int","Number")]},
  join:{title:"Join text", does:"Puts a value after some text", kind:"join", help:"join", wild:true, col:2, text:"Score: ", pin:"n", ins:[P("a","string","Value"), amount("string","Text before it")], outs:[P("v","string","Text")]},
  dist:{title:"Get distance", does:"Squares from one object to another", kind:"getp", help:"position", col:2, ins:[Object.assign(P("t","ref","From object"), {tip:TIP.object}), Object.assign(P("b","ref","To object"), {tip:TIP.object})], outs:[P("v","float","Distance")],
    from:(read, halt) => { const a = theObject(read, halt, "Get distance"), b = read("b"); if (!b) halt("b", "Get distance was given nothing to measure to."); if (b.kind === "comp") halt("b", `Get distance measures to a whole object, but it was given only the ${b.label}.`); return Math.round(Math.hypot(a.x - b.x, a.y - b.y) / SQ * 100) / 100; }},
  getpos:{title:"Get position", does:"Where an object is, in squares", kind:"getp", help:"position", col:2, ins:[target("object")], outs:[P("x","float","X"), P("y","float","Y")], from:(read, halt, w, x) => Math.round(theObject(read, halt, "Get position")[x.pid] / SQ * 100) / 100},
  getdmg:{title:"Get damage", does:"Reads the Damage an enemy or a shot carries", kind:"getp", help:"damage", col:2, ins:[target("object")], outs:[P("v","int","Damage")], from:(read, halt) => theHarm(read, halt, "Get damage").damage},
  inside:{title:"Is it in the box?", does:"True while the target is in that trigger box", kind:"getp", help:"trigger", col:2, ops:{1:"trigger box 1", 2:"trigger box 2", 3:"trigger box 3", 4:"trigger box 4"}, plain:true, ins:[target("object")], outs:[P("v","bool","Answer")],
    from:(read, halt, w, x) => {
      const o = theObject(read, halt, "Is it in the box?"); if (!x.opt) halt("", "Choose which trigger box to check from the menu on this block.");
      if (+x.opt > (w.game ? w.game.cfg.boxes.length : 0)) halt("", `This game has no trigger box ${x.opt}. Add one in Level.`);
      const b = w.things.find(t => t.k === "zone" && t.no === +x.opt); return !!b && b.comps.Collider.on && inBox(b, o);
    }},
  /* ---- time ---- */
  wait:{title:"Wait", does:"Holds the signal, then lets it carry on", kind:"wait", col:2, num:{def:1, min:0, max:60, step:.1, pin:"n"}, ins:[IN, amount("float","Seconds")], outs:[OUT], keep:(w, r) => ({touched:w.touched, by:w.by, num:w.num, obj:w.obj, made:{...r.made}, item:{...r.item}})},
  once:{title:"Do once", does:"Lets one signal through, then no more", kind:"once", col:2, ins:[IN], outs:[OUT]},
  switch:{title:"Switch", does:"One route for each number", kind:"switch", col:2, ins:[IN, P("v","int","Number")], outs:[P("r1","exec","1"), P("r2","exec","2"), P("r3","exec","3"), P("r4","exec","4"), P("other","exec","Anything else")], which:v => v >= 1 && v <= 4 ? "r" + v : "other"},
  /* ---- fighting ---- */
  shoot:act("Fire a shot", "Sends a shot out from the target", (w, read, x) => {
    const o = theObject(read, x.halt, "Fire a shot"); if (!x.opt) x.halt("", "Choose which way to fire from the menu on this block.");
    if (w.things.filter(t => t.k === "shot").length >= 40) return "There are already 40 shots in the air, so nothing was fired.";
    const to = x.opt === "aim" ? read("b") : null, aim = to && (to.owner || to); if (aim === o) x.halt("b", `The ${o.label.toLowerCase()} is aiming at itself. Wire a different object into Aim at.`);
    const l = aim ? Math.hypot(aim.x - o.x, aim.y - o.y) || 1 : 1, a = Math.atan2(aim ? (aim.y - o.y) / l : o.fy, aim ? (aim.x - o.x) / l : o.fx) + x.at("turn") * Math.PI / 180, s = thing("shot", o.x, o.y);
    Object.assign(s, {fx:Math.cos(a), fy:Math.sin(a), life:4, from:o, damage:x.at("damage")}); s.comps.Movement.speed = Math.max(1, Math.min(20, x.at("speed")));
    w.things.push(s); if (o === w.player) w.fired++; x.out(s); return `A shot leaves the ${o.label.toLowerCase()}.${x.opt === "aim" && !aim ? " There was nothing to aim at, so it flies the way the " + o.label.toLowerCase() + " faces." : ""}`;
  }, {ins:[IN, target("object"), Object.assign(P("b","ref","Aim at"), {tip:"Get nearest is a good way to find something to aim at. To fire straight ahead, choose \"the way it faces\"."}), beside("speed","float","Speed",9,1,20,.5), beside("damage","int","Damage",10,0,1000), beside("turn","float","Turn",0,-180,180,5)], outs:[OUT, P("made","ref","New shot")], ops:{face:"the way it faces", aim:"at the Aim at object"}, pre:"face", plain:true, big:true, help:"shot"}),
  push:act("Push object", "Shoves the target a short way", (w, read, x) => {
    const o = theObject(read, x.halt, "Push object"); if (!x.opt) x.halt("", "Choose which way to push from the menu on this block.");
    if (o.k === "wall" || o.k === "door") return `The ${o.label.toLowerCase()} is fixed in place, so it does not move.`;
    const e = x.opt === "face" ? null : read("b"), b = e && (e.owner || e); if (b === o) x.halt("b", `The ${o.label.toLowerCase()} cannot be pushed away from itself. Wire a different object into Other object.`);
    let a = o.fx, c = o.fy; if (b) { const l = Math.hypot(o.x - b.x, o.y - b.y) || 1, s = x.opt === "away" ? 1 : -1; a = (o.x - b.x) / l * s; c = (o.y - b.y) / l * s; }
    const v = Math.max(-8, Math.min(8, x.num)) * SQ * 7; o.kx = a * v; o.ky = c * v; w.pushed = (w.pushed || 0) + 1; return `The ${o.label.toLowerCase()} is pushed ${show(Math.max(-8, Math.min(8, x.num)))} squares.`;
  }, {num:{def:2, min:0, max:8, step:.5, pin:"n"}, ins:[IN, target("object"), Object.assign(P("b","ref","Other object"), {tip:"This is what the target is pushed away from or towards. To push it the way it faces, choose that from the menu."}), amount("float","Squares")], ops:{face:"the way it faces", away:"away from the other object", to:"towards the other object"}, pre:"face", plain:true, help:"push"}),
  /* ---- finding things ---- */
  near:{title:"Get nearest", does:"Finds the closest one to the target", kind:"getp", help:"search", col:2, ops:{enemy:"enemy", coin:"coin", medkit:"medkit", key:"key", door:"door"}, pre:"enemy", plain:true, ins:[target("object")], outs:[P("v","ref","Nearest")],
    from:(read, halt, w, x) => { const o = theObject(read, halt, "Get nearest"); if (!x.opt) halt("", "Choose what to look for from the menu on this block."); return w.things.filter(t => t.k === x.opt && t !== o).sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y))[0] || null; }},
  count:{title:"Count objects", does:"How many are in the room now", kind:"getp", help:"list", col:1, ops:MANY, pre:"enemy", plain:true, ins:[], outs:[P("v","int","How many")], from:(read, halt, w, x) => { if (!x.opt) halt("", "Choose what to count from the menu on this block."); return w.things.filter(t => t.k === x.opt && !t.spent).length; }},
  /* ---- the level ---- */
  room:getter("Get room", "int", "room", "The number of the room the player is in."),
  goroom:act("Go to room", "Loads that room from the start", (w, read, x) => {
    const all = Math.max(1, (w.cfg.rooms || []).length); if (x.num < 1 || x.num > all) x.halt(x.wired("n") ? "n" : "", `There is no room ${show(x.num)}. ${all === 1 ? "This game only has room 1. Draw another in Level." : `This game has rooms 1 to ${all}. To stop at the last one, compare Get room with ${all} first.`}`);
    enterRoom(w, x.num); w.moves = (w.moves || 0) + 1; return `Room ${x.num} is loaded.`;
  }, {num:{def:2, min:1, max:MAX_ROOMS, pin:"n"}, ins:[IN, amount("int","Room")], help:"room"}),
  spawnat:act("Spawn object at", "Adds one at X and Y", (w, read, x) => {
    if (!x.opt) x.halt("", "Choose what to spawn from the menu on this block."); if (crowded(w) || w.things.length > 170) return "There are already 60 objects in the game, so nothing more was added.";
    const t = thing(x.opt, 0, 0); setSpot(t, x.at("x"), x.at("y")); addThing(w, t); x.out(t); w.spawned++; return `${/^[aeiou]/.test(x.opt) ? "An" : "A"} ${LABEL[x.opt].toLowerCase()} appears at ${where(t)}.`;
  }, {ins:[IN, ...AT()], outs:[OUT, P("made","ref","New object")], ops:{coin:"coin", medkit:"medkit", key:"key", enemy:"enemy", wall:"wall", door:"door"}, pre:"coin", plain:true, help:"spawn"}),
  /* ---- feedback for the player ---- */
  tint:act("Set colour", "Paints the target", (w, read, x) => { const o = theObject(read, x.halt, "Set colour"); if (!x.opt) x.halt("", "Choose a colour from the menu on this block."); o.tint = x.opt === "none" ? null : x.opt; return `The ${o.label.toLowerCase()} is ${x.opt === "none" ? "back to its own colour" : "now " + x.opt}.`; },
    {ins:[IN, target("object")], ops:{red:"red", orange:"orange", yellow:"yellow", green:"green", blue:"blue", purple:"purple", white:"white", none:"its own colour"}, pre:"red", plain:true, help:"feel"}),
  say:act("Say", "Shows text above the target", (w, read, x) => { const o = theObject(read, x.halt, "Say"); o.say = x.text; o.sayT = 2.5; return `The ${o.label.toLowerCase()} says ${show(x.text)}.`; }, {text:"Hello!", pin:"n", ins:[IN, target("object"), Object.assign(amount("string","Text"), {fix:" Send it through Join text first, which turns any value into text."})], help:"feel"}),
  sound:act("Play sound", "Plays one short sound", (w, read, x) => { if (!x.opt) x.halt("", "Choose a sound from the menu on this block."); if (w.heard.length < 6) w.heard.push(x.opt); return `The ${BLOCKS.sound.ops[x.opt]} sound plays.`; }, {ins:[IN], ops:{coin:"coin", laser:"laser", hit:"hit", power:"power-up", door:"door", alarm:"alarm", low:"low thud"}, pre:"coin", plain:true, help:"feel"}),
  shake:act("Shake the camera", "1 is small, 5 is very big", (w, read, x) => { w.shook = Math.max(0, Math.min(5, x.num)); return `The camera shakes with strength ${show(w.shook)}.`; }, {num:{def:2, min:0, max:5, step:.5, pin:"n"}, ins:[IN, amount("float","Strength")], help:"feel"}),
  round:{title:"Round", does:"Turns a Float into a whole number", kind:"getp", help:"round", col:2, ops:{near:"to the nearest", down:"down", up:"up"}, plain:true, ins:[P("a","float","Number")], outs:[P("v","int","Whole number")],
    from:(read, halt, w, x) => { const a = read("a"); if (!x.opt) halt("", "Choose which way to round from the menu on this block."); return cap({near:Math.round, down:Math.floor, up:Math.ceil}[x.opt](a) + 0); }},
  keep:{title:"Clamp number", does:"Keeps a number between two others", kind:"getp", help:"clamp", same:["a","lo","hi"], wild:true, col:2, ins:[P("a","int","Number"), beside("lo","int","Lowest",0,-1000,1000), beside("hi","int","Highest",100,-1000,1000)], outs:[P("v","int","Answer")],
    from:(read, halt, w, x) => { const a = read("a"), lo = x.at("lo"), hi = x.at("hi"); return a < lo ? lo : a > hi ? hi : a; }},
  math:{title:"Maths", does:"Works out a new number", kind:"math", wild:true, col:2, ops:MORE_MATHS, num:{def:1, pin:"n"}, ins:[P("a","int","Number"), amount("int","Second number")], outs:[P("v","int","Answer")]},
  branch:{title:"Branch", does:"Picks one of two routes", kind:"branch", col:2, ins:[IN, P("c","bool","Condition")], outs:[P("t","exec","True"), P("f","exec","False")]},
  repeat:{title:"Repeat", does:"Runs the loop body this many times", kind:"repeat", col:2, num:{def:3, min:1, max:20, pin:"n"}, ins:[IN, amount("int","Times")], outs:[P("body","exec","Loop body"), P("done","exec","Completed")]},
  each:{title:"For each object", does:"Runs the loop body once per object", kind:"loop", col:2, ins:[IN, P("l","refs","List")], outs:[P("body","exec","Loop body"), P("el","ref","Current object"), P("done","exec","Completed")]},
  points:act("Add to score", "Score = Score + number", (w, read, x) => { w.score = cap(w.score + x.num); return `Score is now ${show(w.score)}.`; }, {num:{def:1, pin:"n"}, ins:[IN, amount("int","Number")]}),
  setscore:act("Set score", "Score = number", (w, read, x) => { w.score = x.num; return `Score is now ${show(w.score)}.`; }, {num:{def:0, pin:"n"}, ins:[IN, amount("int","Number")]}),
  health:act("Change HP", "HP = HP + number", (w, read, x) => { const c = theComp(read, x.halt, "Health", "Change HP"); c.hp = cap(c.hp + x.num); return `HP is now ${show(c.hp)}.`; }, {num:{def:-10, pin:"n"}, ins:[IN, target("Health"), amount("int","Number")]}),
  sethp:act("Set HP", "HP = number", (w, read, x) => { const c = theComp(read, x.halt, "Health", "Set HP"); c.hp = x.num; return `HP is now ${show(c.hp)}.`; }, {num:{def:100, pin:"n"}, ins:[IN, target("Health"), amount("int","Number")]}),
  clamp:act("Clamp HP", "Keeps HP from 0 to 100", (w, read, x) => { const c = theComp(read, x.halt, "Health", "Clamp HP"); c.hp = Math.max(0, Math.min(100, c.hp)); return `HP is ${c.hp}.`; }, {ins:[IN, target("Health")], help:"clamp"}),
  speed:act("Set speed", "Speed = number", (w, read, x) => { const c = theComp(read, x.halt, "Movement", "Set speed"); c.speed = Math.max(0, Math.min(12, x.num)); return `The speed on the ${c.label} is now ${c.speed}.`; }, {num:{def:5, min:0, max:12, step:.5, pin:"n"}, ins:[IN, target("Movement"), amount("float","Number")]}),
  hurt:act("Take damage", "HP = HP \u2212 number", (w, read, x) => { const c = theComp(read, x.halt, "Health", "Take damage"); c.hp = cap(c.hp - x.num); return `HP is now ${show(c.hp)}.`; }, {num:{def:10, min:0, pin:"n"}, ins:[IN, target("Health"), amount("int","Damage")], help:"damage"}),
  setdmg:act("Set damage", "The Damage an enemy or a shot carries", (w, read, x) => { const o = theHarm(read, x.halt, "Set damage"); o.damage = x.num; return `The Damage on this ${o.label.toLowerCase()} is now ${show(o.damage)}.`; }, {num:{def:25, min:0, pin:"n"}, ins:[IN, target("object"), amount("int","Damage")], help:"damage"}),
  size:act("Set size", "1 is normal, 2 is twice as big", (w, read, x) => { const o = theObject(read, x.halt, "Set size"); o.size = sized(x.num); return `The ${o.label.toLowerCase()} is now size ${show(o.size)}.`; }, {num:{def:2, min:.5, max:4, step:.5, pin:"n"}, ins:[IN, target("object"), amount("float","Size")], help:"damage"}),
  mind:act("Set behaviour", "How an enemy moves", (w, read, x) => {
    const o = theObject(read, x.halt, "Set behaviour"); if (o.k !== "enemy") x.halt("t", `Set behaviour works on enemies, but this is the ${o.label}.`);
    if (!x.opt) x.halt("", "Choose a behaviour from the menu on this block."); o.mind = x.opt; return `This enemy will now ${BLOCKS.mind.ops[x.opt]}.`;
  }, {ins:[IN, target("object")], ops:{chase:"chase the player", wander:"wander around", still:"stand still", flee:"run away"}, plain:true, help:"state"}),
  setpos:act("Set position", "Puts the target at X and Y", (w, read, x) => { const o = theObject(read, x.halt, "Set position"); setSpot(o, x.at("x"), x.at("y")); return `The ${o.label.toLowerCase()} is now at ${where(o)}.`; }, {ins:[IN, target("object"), ...AT()], help:"position"}),
  enemyat:act("Spawn enemy at", "Adds one with your own values", (w, read, x) => {
    if (crowded(w)) return "There are already 60 objects in the game, so nothing more was added.";
    const v = Object.fromEntries(["x","y","size","speed","damage","hp"].map(k => [k, x.at(k)])), t = spawn(w, "enemy"); setSpot(t, v.x, v.y); t.size = sized(v.size); t.damage = v.damage; t.comps.Movement.speed = Math.max(0, Math.min(12, v.speed)); t.comps.Health.hp = t.top = v.hp;
    x.out(t); w.spawned++; return `An enemy appears at ${where(t)}.`;
  }, {ins:[IN, ...AT(), beside("size","float","Size",2,.5,4,.5), beside("speed","float","Speed",2,0,12,.5), beside("damage","int","Damage",25,0,1000), beside("hp","int","HP",20,1,1000)], outs:[OUT, P("made", "ref", "New enemy")], big:true, help:"damage"}),
  remove:act("Remove object", "Takes the target out of the game", (w, read, x) => {
    const o = theObject(read, x.halt, "Remove object");
    if (o === w.player) x.halt("t", "This would remove the player, and then nobody could play. To end the game, use Show KO screen.");
    if (!w.things.includes(o)) return `The ${o.label.toLowerCase()} was already gone.`;
    w.things = w.things.filter(t => t !== o); w.left = w.things.filter(t => t.k === "coin").length; return `The ${o.label.toLowerCase()} is gone.`;
  }, {ins:[IN, target("object")], help:"target"}),
  place:act("Move object", "Puts the target at a random spot", (w, read, x) => { const o = theObject(read, x.halt, "Move object"); [o.x, o.y] = spot(w); return `The ${o.label.toLowerCase()} moves somewhere else.`; }, {ins:[IN, target("object")], help:"target"}),
  jump:act("Jump", "The target hops over things", (w, read, x) => {
    const c = theComp(read, x.halt, "Movement", "Jump"), o = c.owner;
    if (!c.on) return `The ${c.label} is switched off, so nothing moves.`;
    if (o.z > 0) return `The ${o.label.toLowerCase()} is already in the air.`;
    o.vz = 155; o.z = .01; w.jumps = (w.jumps || 0) + 1; return `The ${o.label.toLowerCase()} jumps. Enemies cannot touch it at the top.`;
  }, {ins:[IN, target("Movement")], help:"target"}),
  message:act("Show message", "Appears for two seconds", (w, read, x) => { w.msg = x.text; w.msgT = 2; return `The message ${show(x.text)} appears.`; }, {text:"Nice!", pin:"n", ins:[IN, Object.assign(amount("string","Message"), {fix:" Send it through Join text first, which turns any value into text."})], help:"action"}),
  coin:spawner("coin", "a coin"), enemy:spawner("enemy", "an enemy"), medkit:spawner("medkit", "a medkit"),
  win:act("Win the game", "Ends the game with a win", w => { w.over = w.over || "win"; return "The player wins."; }, {outs:[], help:"action"}),
  lose:act("Show KO screen", "Ends the game with a loss", w => { w.over = w.over || "lose"; return "The KO screen appears."; }, {outs:[], help:"action"}),
  getc:{title:"Get component", does:"Finds one part of an object", kind:"getc", col:2, ops:{Health:"Health", Movement:"Movement", Mesh:"Mesh", Collider:"Collider"}, plain:true, ins:[Object.assign(P("a","ref","From object"), {tip:TIP.object})], outs:[P("v","ref","Component")]},
  valid:{title:"Is it there?", does:"True if the reference holds something", kind:"valid", col:3, ins:[P("a","ref","Object")], outs:[P("v","bool","Answer")]},
  call:callBlock({id:"func", name:RULES.func}),
  toggle:act("Switch component", "Turns the target on or off", (w, read, x) => {
    const c = theComp(read, x.halt, "", "Switch component");
    if (!x.opt) x.halt("", "Choose on or off from the menu on this block.");
    const to = x.opt === "on"; if (c.on === to) return `The ${c.label} was already ${x.opt}.`;
    c.on = to; w.switched++; return `The ${c.label} is switched ${x.opt}.`;
  }, {ins:[IN, target("")], ops:{off:"off", on:"on"}, plain:true, help:"comp"})
};
const PALETTE = [["Get: read a value", ["score","left","time","room","count","hp","getspeed","getdmg","getpos","dist"]], ["Set: change a value", ["points","setscore","health","hurt","sethp","clamp","speed"]],
  ["Decide", ["branch","switch","cmp","logic","not","valid","inside"]], ["Time", ["wait","once"]], ["Maths and text", ["math","round","keep","rand","join"]], ["Repeat", ["repeat","each","all"]], ["Functions", ["call"]],
  ["Objects and components", ["player","near","getc","toggle","jump","push","remove","place","setpos","size","setdmg","mind"]], ["Shoot and spawn", ["shoot","spawnat","enemyat","coin","enemy","medkit"]],
  ["Feedback", ["message","say","sound","shake","tint"]], ["Game", ["goroom","win","lose"]]];

/* ---------- My Game: the learner's own variables ----------
   They live in cfg.vars as {id, name, type, start, show}. Each one makes its own Get, Set and Change blocks,
   stored in rules as "get:v1", "set:v1" and "add:v1", so renaming or retyping it updates every rule at once. */
const VAR_TYPES = {int:0, float:0, bool:false, string:"", ref:null};
const isNum = t => t === "int" || t === "float";
/* A reference to something that has left the game counts as empty, as it does in both engines. */
function varOf(w, id) { const v = w.vars[id], o = v && typeof v === "object" ? v.owner || v : null; return o && o !== w.player && !w.things.includes(o) ? null : v; }
function varBlock(kind, v) {
  if (kind === "get") return {title:v.name, info:`Reads ${v.name}`, kind:"get", vid:v.id, ins:[], outs:[P("v", v.type, "Value")], help:"get"};
  const run = fn => (w, read, x) => {
    const was = w.vars[v.id], n = fn(w, read, x), now = w.vars[v.id] = typeof n === "number" ? cap(Math.round(n * 1000) / 1000) : n;
    const log = w.wrote = w.wrote || {}, at = w.rule + " " + x.id, l = log[at] = log[at] || {ev:w.rule, id:x.id, vid:v.id, kind, from:x.from, times:0, still:0};   // coach() reads this
    l.times++; if (was === now) l.still++; l.now = now; return `${v.name} is now ${show(now)}.`;
  };
  const pin = Object.assign(P("n", v.type, isNum(v.type) ? "Number" : "New value"), {opt:v.type !== "ref"}), extra = {vid:v.id, ins:[IN, pin], help:"set"}, step = v.type === "float" ? {step:.1} : {};
  if (kind === "add") return isNum(v.type) ? act("Change " + v.name, `${v.name} = ${v.name} + number. Use it to count.`, run((w, read, x) => w.vars[v.id] + x.num), Object.assign(extra, {num:{def:1, pin:"n", ...step}})) : null;
  if (kind !== "set") return null;
  const by = {
    int:[(w, read, x) => x.num, {num:{def:0, pin:"n"}}], float:[(w, read, x) => x.num, {num:{def:0, pin:"n", ...step}}], string:[(w, read, x) => x.text, {text:"", pin:"n"}],
    bool:[(w, read, x) => { if (x.wired("n")) return read("n"); if (!["true","false"].includes(x.opt)) x.halt("", "Choose true or false from the menu on this block, or wire a Boolean into it."); return x.opt === "true"; }, {ops:{true:"true", false:"false"}, plain:true, pin:"n"}],
    ref:[(w, read) => read("n"), {}]
  }[v.type];
  return act("Set " + v.name, `${v.name} = new value. The old one is replaced.`, run(by[0]), Object.assign(extra, by[1]));
}
/* from is the game's cfg, which holds its variables and functions. */
const defOf = (b, from) => {
  const [k, id] = String(b).split(":"); if (k === "call") { const f = fnOf(from || {}, id || "func"); return f ? callBlock(f) : null; }
  if (BLOCKS[b]) return BLOCKS[b]; const v = ((from || {}).vars || []).find(x => x.id === id); return v ? varBlock(k, v) : null;
};
/* Changing the type keeps as much of the starting value as the new type can hold, the way an engine converts it. */
function convert(v, to) {
  const text = typeof v === "string" ? v.trim() : "", n = typeof v === "string" ? (/^-?\d+(\.\d+)?$/.test(text) ? +text : null) : typeof v === "boolean" ? +v : v;
  if (to === "string") return v == null ? "" : String(v).slice(0, 40);
  if (to === "bool") return typeof v === "string" ? text.toLowerCase() === "true" : !!v;
  if (to === "ref") return null;
  const c = Math.max(-1000, Math.min(1000, n || 0)); return to === "int" ? Math.trunc(c) : c;
}
function varName(vars, want, self) {
  const base = String(want).replace(/\s+/g, " ").trim().slice(0, 20) || "My variable", used = n => vars.some(v => v !== self && v.name.toLowerCase() === n.toLowerCase());
  let n = base, i = 2; while (used(n)) n = `${base} ${i++}`; return n;
}
/* The same variable written in each engine. Some names already mean something in C#, or in the code around the rule. */
const TAKEN = new Set("abstract as base bool break byte case catch char checked class const continue decimal default delegate do double else enum event explicit extern false finally fixed float for foreach goto if implicit in int interface internal is lock long namespace new null object operator out override params private protected public readonly ref return sbyte sealed short sizeof static string struct switch this throw true try typeof uint ulong unchecked unsafe ushort using virtual void volatile while score coinsLeft seconds number touched hitEnemy hitShot lostEnemy target player newCoin newEnemy newMedkit newKey newDoor newWall newShot tag name enabled transform gameObject".split(" "));
const csName = n => { const w = n.replace(/[^A-Za-z0-9 ]/g, "").split(" ").filter(Boolean), t = w.map((x, i) => i ? x[0].toUpperCase() + x.slice(1) : x[0].toLowerCase() + x.slice(1)).join(""); return !/^[a-z]/.test(t) ? "value" + t : TAKEN.has(t) ? "my" + t[0].toUpperCase() + t.slice(1) : t; };
const csLine = (v, kind) => `public ${({int:"int", float:"float", bool:"bool", string:"string", ref:kind || "GameObject"})[v.type]} ${csName(v.name)}${v.type === "ref" ? "" : " = " + (v.type === "string" ? JSON.stringify(v.start) : v.type === "float" ? v.start + "f" : v.start)};`;
const REF_UE = {Health:"BP_Health", Movement:"Character Movement Component", MeshRenderer:"Static Mesh Component", Collider:"Primitive Component"};
const ueLine = (v, kind) => `${csName(v.name)[0].toUpperCase() + csName(v.name).slice(1)}: ${v.type === "ref" ? (REF_UE[kind] || "Actor") + ", Object Reference" : TYPES[v.type].name}${v.type === "ref" ? "" : `, default ${v.type === "string" ? show(v.start) : v.start}`}`;

/* Compare, Maths and Join text take on the type of whatever is wired in, as Unreal's operator nodes do. */
function adapt(nodes, wires) {
  const src = {}; wires.forEach(w => { const [f, t] = w.split(">"); src[t] = f; });
  const typeOf = ref => { const [a, b] = (src[ref] || "").split("."), n = nodes.find(x => x.id === a), p = n && n.outs.find(x => x.id === b); return p && p.type; };
  for (let pass = 0; pass < 4; pass++) nodes.forEach((n, i) => {
    if (!n.wild) return;
    if (n.same) { const t = n.same.some(k => typeOf(n.id + "." + k) === "float") ? "float" : "int"; nodes[i] = Object.assign({}, n, {ins:n.ins.map(p => Object.assign({}, p, {type:t}, p.num ? {num:Object.assign({}, p.num, t === "float" ? {step:.1} : {step:0})} : {})), outs:[P("v", t, "Answer")]}); return; }
    const got = ["a","n"].map(k => typeOf(n.id + "." + k)).filter(Boolean), as = (t, a, b) => { const o = n.ins.slice(); o[0] = Object.assign({}, o[0], {type:t}, a); if (o[1]) o[1] = Object.assign({}, o[1], {type:t}, b); return o; };
    if (n.kind === "join") { const t = typeOf(n.id + ".a"), o = n.ins.slice(); o[0] = Object.assign({}, o[0], {type:t && t !== "exec" ? t : "string"}); nodes[i] = Object.assign({}, n, {ins:o}); return; }
    const t = n.kind === "cmp" && got.includes("string") ? "string" : got.includes("float") ? "float" : "int", num = Object.assign({}, BLOCKS[n.kind].num, t === "float" ? {step:.1} : {});
    const no = {no:{bool:n.kind === "cmp" ? "A Boolean is already a yes or no answer, so there is nothing to compare. Wire it straight into Condition on a Branch." : "Maths needs numbers, but this is a Boolean, which is only true or false.", ...(n.kind === "cmp" ? {ref:"Compare works on numbers and text, but this is an object reference. To check whether it holds anything, use Is it there?"} : {})}};
    const o = Object.assign({}, n, {ins:as(t, {label:t === "string" ? "Text" : "Number", ...no}, no), outs:n.kind === "math" ? [P("v", t, "Answer")] : n.outs, dec:t === "float"});
    delete o.text; delete o.num; delete o.pin;
    if (t === "string") Object.assign(o, {text:"", pin:"n", ops:{"==":OPS["=="], "!=":OPS["!="]}}); else Object.assign(o, {num, ops:n.kind === "cmp" ? OPS : MORE_MATHS});
    nodes[i] = o;
  });
  return nodes;
}

const blankRule = () => ({nodes:[{id:"ev", b:null, c:1, r:1}], wires:[], ops:{}});
/* A finished rule to read, play with and take apart. */
const jumpRule = () => ({nodes:[{id:"ev", b:null, c:1, r:1}, {id:"j1", b:"player", c:1, r:2}, {id:"j2", b:"getc", c:2, r:2}, {id:"j3", b:"jump", c:3, r:1}], wires:["ev.out>j3.in", "j1.v>j2.a", "j2.v>j3.t"], ops:{j2:"Movement"}});
function blankGame() {
  const rules = Object.fromEntries(Object.keys(RULES).map(k => [k, blankRule()]));
  rules.coin = {nodes:[{id:"ev", b:null, c:1, r:1}, {id:"b1", b:"points", c:2, r:1}], wires:["ev.out>b1.in"], ops:{}};
  rules.enemy = {nodes:[{id:"ev", b:null, c:1, r:1}, {id:"b2", b:"player", c:1, r:2}, {id:"b3", b:"getc", c:2, r:2}], wires:["b2.v>b3.a"], ops:{b3:"Health"}};
  rules.action = jumpRule();
  return {cfg:{title:"My first game", speed:4.5, hp:100, coins:6, enemies:2, medkits:1, chase:false, look:"night", view:"3d", vars:[], boxes:[], rooms:[], funcs:cleanFuncs()}, best:null, rules, next:4, tab:"coin", open:0, note:"", played:false};
}
/* What starts a function, in a few words. */
function startsOn(cfg, id) {
  const f = fnOf(cfg, id) || {}, on = f.on && RULES[f.on].replace(/^(Player|Game)/, x => "the " + x.toLowerCase());
  const all = [f.key && `when ${keyName(f.key)} is ${f.up ? "let go" : "pressed"}`, on && (/^Every/.test(on) ? "" : "when ") + on[0].toLowerCase() + on.slice(1)].filter(Boolean);
  return all.length ? `Starts ${all.join(", and ")}` : "Starts when it is called";
}
/* Turns saved blocks into the same shape as a level, so the board and runner can use them. */
function ruleLevel(ev, rule, cfg) {
  return {cols:4, gap:34, edit:true, key:ev, nodes:adapt(rule.nodes.map(n => n.b ? Object.assign({}, defOf(n.b, cfg), {id:n.id, x:n.x, y:n.y}) : Object.assign(event("ev", ruleName(cfg, ev), 1, 1), {x:n.x, y:n.y, outs:evPins(ev)}, isFn(ev) ? {help:"func", does:startsOn(cfg, ev)} : {zone:{help:"trigger"}, shot:{help:"shot"}, ouch:{help:"shot"}, fire:{help:"shot"}}[ev])), rule.wires)};
}
const BOX = {x:[0, WIDE, 6], y:[0, DEEP, 4], w:[.5, WIDE, 3], d:[.5, DEEP, 2]};   // lowest, highest, and where a new one starts
function cleanBox(b) {
  if (!b || typeof b !== "object" || Array.isArray(b)) return null;
  const o = {}; Object.entries(BOX).forEach(([k, [lo, hi, def]]) => { const v = b[k]; o[k] = typeof v === "number" && isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v * 10) / 10)) : def; });
  o.show = b.show !== false; if (b.room > 1 && b.room <= MAX_ROOMS) o.room = Math.round(b.room); return o;
}
/* Brings games saved by earlier versions up to date, and drops anything damaged. */
function fixGame(g) {
  const c = g.cfg, d = blankGame(); c.view = VIEWS[c.view] ? c.view : "3d"; if (!LOOKS[c.look]) c.look = "night";
  c.vars = (Array.isArray(c.vars) ? c.vars : []).filter(v => v && v.id && v.type in VAR_TYPES).slice(0, MAX_VARS);
  c.boxes = (Array.isArray(c.boxes) ? c.boxes : []).map(cleanBox).filter(Boolean).slice(0, MAX_BOXES);
  c.rooms = (Array.isArray(c.rooms) ? c.rooms : []).filter(r => typeof r === "string").slice(0, MAX_ROOMS).map(cleanRoom);
  c.vars.forEach(v => { v.name = varName(c.vars, v.name || "", v); v.start = convert(v.start, v.type); });
  c.funcs = cleanFuncs(c.funcs); Object.keys(g.rules).forEach(k => { if (isFn(k) && k !== "func" && !fnOf(c, k)) delete g.rules[k]; });
  Object.keys(RULES).concat(c.funcs.map(f => f.id)).forEach(k => {
    const r = g.rules[k] = g.rules[k] || d.rules[k] || blankRule(); r.nodes = r.nodes.filter(n => !n.b || defOf(n.b, c));
    const L = ruleLevel(k, r, c), real = ref => { const [a, b] = ref.split("."), n = L.nodes.find(x => x.id === a); return n && n.ins.concat(n.outs).some(p => p.id === b); };
    r.wires = r.wires.filter(w => w.split(">").every(real));
  });
  g.best = g.best || null; return g;
}
/* item is a Wait that has finished counting. It carries on from there, with the same objects it had when it started. */
function runRule(game, ev, w, item) {
  if (!w.open.length) Object.assign(w, {game, work:{n:0}, inside:[]});   // open: the functions still running. inside: every function that ran, as {key, res}
  const outer = w.rule; w.rule = ev;
  const steps = [], rule = game.rules[ev], R = runner(ruleLevel(ev, rule, game.cfg), rule.wires, rule.ops, w, s => steps.push(s));
  let err = null;
  if (item) { w.touched = item.touched; w.by = item.by; w.num = item.num; w.obj = item.obj; Object.assign(R.r.made, item.made); Object.assign(R.r.item, item.item); }
  try { item ? R.resume(item) : R.event("ev"); } catch (x) { if (!x.why) throw x; err = x; }
  w.rule = outer; const res = {steps, err, r:R.r}; if (isFn(ev)) w.inside.push({key:ev, res});
  return res;
}
/* Starts a function from an event or a key. Object is whatever was touched, or the player if nothing was. */
function startFunc(game, id, w, obj) {
  Object.assign(w, {game, work:{n:0}, open:[id], num:(fnOf(game.cfg, id) || {}).num ?? 1, obj:obj || w.player});
  const res = runRule(game, id, w); w.open = []; if (res.err && !res.err.rule) res.err.rule = id; return res;
}
/* Runs whatever moveWorld reported, and says which rule it was. */
function playEvent(game, w, [ev, t, by]) {
  if (ev === "later") { w.later.splice(w.later.indexOf(t), 1); return Object.assign(runRule(game, t.key, w, t), {ev:t.key}); }
  w.touched = t || null; w.by = by || null;
  if (isFn(ev)) { w.inside = []; return Object.assign(startFunc(game, ev, w, t), {ev}); }
  if (!isUsed(game, ev)) w.unheard[ev] = true;   // coach() asks about events that nothing listened to
  const res = runRule(game, ev, w);
  for (const f of listeners(game, ev)) { if (res.err || w.over) break; res.err = startFunc(game, f.id, w, t).err; }   // the event's own rule goes first, then the functions that listen to it
  return Object.assign(res, {ev});
}
/* Nothing here is an error, so the game keeps running, but it is not doing what the learner hoped.
   Finds a variable that is written every second and never moves, or a block that no signal can reach, and says why. */
function coach(game, w) {
  const vars = game.cfg.vars, live = liveFns(game);
  for (const l of Object.values(w.wrote || {})) {
    const v = vars.find(x => x.id === l.vid); if (!v || !isNum(v.type) || !(l.ev === "tick" || isFn(l.ev)) || l.times < 3 || l.still < l.times - 1) continue;
    const n = v.name, title = `${n} is not changing.`, at = {ev:l.ev, id:l.id, pin:l.id + ".n"}, b = l.from && (game.rules[l.ev].nodes.find(x => x.id === l.from.split(".")[0]) || {}).b;
    if (l.kind === "add") return {title, text:`Change ${n} ran ${l.times} times and added 0 each time. Give it another number.`, ...at};
    if (b === "get:" + v.id) return {title, text:`Set ${n} was given ${n}'s own value ${l.times} times, so it stayed at ${show(l.now)}. Use Change ${n} to count, or put Maths in between to work out ${n} + 1.`, ...at};
    if (l.from) return {title, text:`Set ${n} ran ${l.times} times and was given ${show(l.now)} each time. Follow the wire back from its Number pin to see why.`, ...at};
    return {title, text:`Set ${n} ran ${l.times} times and wrote ${show(l.now)} each time, because Set replaces the old value. To count, use Change ${n}, or work out ${n} + 1 with Maths and wire that into Set.`, ...at};
  }
  const lost = [], none = {shot:["Your shots hit an enemy, but nothing happened.", "No rule says what a hit does. Wire Enemy hit into Get component, choose Health, and use Take damage."], defeat:["An enemy has run out of HP, but it is still there.", "No rule says what happens next. Add Remove object, and wire Enemy into it."],
    key:["The player touched a key, but nothing happened.", "No rule says what a key does. You could set a Boolean called Has key to true, and then remove the key."], door:["The player reached a door, but it stayed shut.", "No rule opens it. Remove object takes the door away, so check for the key with a Branch first."], ouch:["A shot hit the player, but nothing happened.", "No rule says what that does. Take damage needs the player's Health component."]};
  for (const ev in none) if (w.unheard && w.unheard[ev] && !isUsed(game, ev)) return {title:none[ev][0], text:none[ev][1], ev, id:"ev"};
  for (const ev of ruleKeys(game.cfg)) {
    const r = game.rules[ev], flow = id => { const b = (r.nodes.find(n => n.id === id) || {}).b, d = b && defOf(b, game.cfg); return d && d.ins.some(p => p.id === "in") ? d : null; };
    if (isFn(ev) && isWired(game, ev) && !live.has(ev)) { const n = ruleName(game.cfg, ev); lost.push({title:`${n} never ran.`, text:`Nothing starts it. Choose an event or a key for it above its blocks, or add Call ${n} to a rule that runs.`, ev, id:"ev"}); }
    r.nodes.forEach(n => {
      const d = n.b && flow(n.id); if (!d || r.wires.some(x => x.endsWith(`>${n.id}.in`))) return;
      lost.push({title:`${d.title} never ran.`, text:`Nothing is wired to its In pin, so no signal reaches it. Wire In to the event, or to Then on another block.`, ev, id:n.id, pin:n.id + ".in", mine:!!d.vid});
    });
  }
  return lost.find(x => x.mine) || lost[0] || null;
}

/* ---------- My Game: goals. Each one tests the learner's rules in a scratch copy of the game. ---------- */
const roomsOf = g => Array.from({length:Math.max(1, g.cfg.rooms.length)}, (_, i) => i + 1);
function trial(game, ev, setup, room) {
  const w = makeWorld(game.cfg, room), on = isFn(ev) ? (fnOf(game.cfg, ev) || {}).on : ev;
  w.dice = () => .5; if (TOUCH.includes(on)) { const k = {shot:"enemy", ouch:"shot", defeat:"enemy"}[on] || on, find = q => w.things.find(o => o.k === q) || spawn(w, q); w.touched = find(k); if (on === "shot") w.by = find("shot"); if (on === "defeat") w.touched.comps.Health.hp = 0; }
  if (setup) setup(w);
  const t = w.touched, res = playEvent(game, w, [ev, t, w.by]), kinds = (rule, ids) => ids.map(id => (game.rules[rule].nodes.find(n => n.id === id) || {}).b).filter(Boolean), deep = () => w.inside.flatMap(x => kinds(x.key, x.res.r.visited)), ran = kinds(ev, res.r.visited).concat(deep());
  res.inside = w.inside.slice();
  for (let i = 0; i < 12 && w.later.length && !res.err; i++) {   // time passes, so that Wait blocks can finish
    const x = w.later.sort((a, b) => a.at - b.at)[0]; w.clock = Math.max(w.clock, x.at); const more = playEvent(game, w, ["later", x]); res.err = more.err; ran.push(...kinds(more.ev, more.r.visited), ...deep()); res.inside.push(...w.inside);
  }
  return Object.assign(res, {w, t, gone:t && !w.things.includes(t), ran});
}
/* Plays the game with nobody at the controls for some seconds. False if a rule broke. */
function letPass(g, w, secs) {
  for (let i = 0; i < secs * 10; i++) for (const e of moveWorld(w, .1, {x:0, y:0})) if (["later", "tick", "frame"].includes(e[0])) { if (playEvent(g, w, e).err) return false; w.over = null; }
  return true;
}
/* The event that makes the player fire, tried on a fresh game. */
const gunOf = g => ["fire", "action"].concat(busyRules(g)).find(ev => isUsed(g, ev) && (a => !a.err && a.w.fired > 0)(trial(g, ev, w => g.cfg.vars.forEach(v => { if (v.type === "int" && !v.start) w.vars[v.id] = 5; }))));
const wayOut = (g, n) => { const w = makeWorld(g.cfg, n), e = w.things.find(t => t.k === "exit"); return !!e && flood(w, w.player)[cellOf(e)] < Infinity; };
const GOALS = [
  {title:"Collect each coin once", rule:"coin", text:"Coins already add 1 to the score, but they stay there and can be taken again and again. Make each one disappear.",
    hint:"Add Remove object and wire it after Add to score. It needs to know which coin, so wire Touched coin on the event into its Target object.",
    test:g => { const a = trial(g, "coin"); return !a.err && a.w.score > 0 && a.gone; }},
  {title:"Make enemies dangerous", rule:"enemy", text:"Touching an enemy does nothing yet. Take some HP away from the player. A reference to the player's Health component is ready for you.",
    hint:"Add Change HP and set a negative number, such as \u221225. Wire the event to it, then wire Component on Get component into its Target Health.",
    test:g => { const a = trial(g, "enemy", w => w.hp = 100); return !a.err && a.w.hp < 100; }},
  {title:"End the game at 0 HP", rule:"enemy", text:"HP can now fall below 0. When it runs out, show the KO screen, but only then.",
    hint:"After Change HP, add a Branch. Add Get HP and wire the same Health component into it. Wire HP into Compare, set it to \"at most\" 0, wire the Answer to Condition, and True to Show KO screen.",
    test:g => { const hit = hp => { const a = trial(g, "enemy", w => w.hp = hp); return a.err ? "err" : a.w.over; }; return hit(1) === "lose" && hit(100) === null; }},
  {title:"Give the player a way to win", rule:"exit", text:"The exit should win the game, but only once every coin has been collected.",
    hint:"Use a Branch again. Add Get coins left and Compare, and check that it is equal to 0.",
    test:g => roomsOf(g).some(n => {   // the last of several rooms may be the one that wins
      const early = trial(g, "exit", w => { if (!w.left) spawn(w, "coin"); }, n); if (early.err || early.w.over) return false;
      const late = trial(g, "exit", w => { for (let i = 0; i < 80 && w.left; i++) { const t = w.touched; w.touched = w.things.find(o => o.k === "coin"); if (playEvent(g, w, ["coin", w.touched]).err) break; w.touched = t; } w.over = null; }, n);
      return !late.err && late.w.left === 0 && late.w.over === "win"; })},
  {title:"Add a fair medkit", rule:"medkit", text:"A medkit should heal the player and then disappear. HP must never go above 100.",
    hint:"First get the target: wire Player into Get component and choose Health. Then run Change HP with a positive number, Clamp HP, and Remove object. The first two need the Health component. Remove object needs Touched medkit.",
    test:g => [50, 95].every(hp => { const a = trial(g, "medkit", w => w.hp = hp); return !a.err && a.w.hp > hp && a.w.hp <= 100 && a.gone; })},
  {title:"Send in a wave", rule:"start", text:"Add at least three more coins or enemies, using a single Spawn block and a loop. You can use any rule you like.",
    hint:"Add Repeat, and wire its Loop body to a Spawn block. The number on Repeat sets how many.",
    test:g => busyRules(g).some(ev => { const a = trial(g, ev); return !a.err && a.w.spawned >= 3 && a.ran.some(b => b === "repeat" || b === "each"); })},
  {title:"Control a component", rule:"enemy", text:"Reach into an object and switch one of its components off. For example, an enemy that hits you could freeze, or vanish but stay dangerous.",
    hint:"Wire Touched enemy to a new Get component and choose Movement. Wire that to Switch component, set to off. Then wire the event flow through it.",
    test:g => busyRules(g).some(ev => { const a = trial(g, ev); return !a.err && a.w.switched > 0; })},
  {title:"Make your own variable", rule:"set", text:"Your game can only remember what you give it a variable for. In Settings, add one of your own, such as Lives. Then use its Set or Change block in any rule.",
    hint:"Open Settings and select Add a variable. Then open a rule, select Add a block, and your variable is at the top of the list. Wire the event flow through its Set or Change block.",
    test:g => g.cfg.vars.length > 0 && busyRules(g).some(ev => { const a = trial(g, ev); return !a.err && a.ran.some(b => /^(set|add):/.test(b)); })},
  {title:"Let your variable decide", rule:"coin", text:"Now make the game act on what it remembers. Read your variable in a rule and let its value choose between two routes.",
    hint:"Add your variable's own block to read it. A Boolean can go straight into Condition on a Branch. A number or some text goes through Compare first. Something must also change the variable, or it always picks the same route.",
    test:g => EVENTS.filter(ev => isWired(g, ev)).concat([...liveFns(g)]).some(ev => decides(g, ev))},
  {title:"Write your own function", rule:"func", text:"Some of your blocks do the same job in more than one place. Build that job once in a function, then call it from two places, handing over a different Number each time.",
    hint:"Damage is a good one. Open My function and name it Hurt. Wire its Number into Change HP, then check for 0 HP. Add Call Hurt to Player touches an enemy with \u221225, and to Every second with \u22121. Remember to take the old damage blocks out.",
    test:g => { const runs = busyRules(g).map(ev => [ev, trial(g, ev)]).filter(([, a]) => !a.err), from = (k, f, ids) => ids.filter(id => g.rules[k].nodes.some(n => n.id === id && callee(n.b) === f)).map(id => k + " " + id);
      return g.cfg.funcs.some(({id:f}) => g.rules[f].wires.some(w => w.startsWith("ev.num>")) && new Set(runs.filter(([, a]) => a.inside.some(x => x.key === f && x.res.r.visited.length)).flatMap(([ev, a]) => from(ev, f, a.r.visited).concat(a.inside.flatMap(x => from(x.key, f, x.res.r.visited))))).size > 1); }},
  {more:true, title:"Make a clock", rule:"tick", text:"Count the minutes and seconds in two Integers of your own, Minutes and Seconds. After 125 seconds they should read 2 and 5.",
    hint:"There are two ways. Add 1 to Seconds every second, and when it is at least 60, add 1 to Minutes and set Seconds to 0. Or work both out from Get seconds: divide by 60 for Minutes, and use the remainder after dividing by 60 for Seconds.",
    test:g => { const a = clockAt(g, 125), b = clockAt(g, 190), n = Object.keys(a || {}); return !!a && !!b && n.some(m => n.some(k => m !== k && a[m] === 2 && a[k] === 5 && b[m] === 3 && b[k] === 10)); },
    tell:g => { const a = clockAt(g, 125); return a && Object.keys(a).length > 1 ? `Right now, after 125 seconds: ${g.cfg.vars.filter(v => v.id in a).map(v => `${v.name} is ${show(a[v.id])}`).join(", ")}.` : ""; }},
  {more:true, title:"Let each enemy carry its own damage", rule:"enemy", text:"A big enemy should hurt more than a small one. Take away the Damage of the enemy that was touched, not a number typed on the block.",
    hint:"Wire Touched enemy into Get damage, then wire Damage into the number on Take damage. Take damage also needs the player's Health component. Take the old Change HP block out, so a hit does not count twice.",
    test:g => { const hit = d => { const a = trial(g, "enemy", w => { w.hp = 100; w.touched.damage = d; }); return a.err ? NaN : 100 - a.w.hp; }; return hit(10) > 0 && hit(40) > hit(10); }},
  {more:true, title:"Send in a boss", rule:"tick", text:"Bring in one enemy that is bigger and hits harder than the rest, at a spot you choose. You could wait until 10 seconds have passed.",
    hint:"Add Spawn enemy at. X and Y choose the spot, and Size and Damage make it a boss. For the wait, put a Branch before it, and use Compare to check that Get seconds is equal to 10.",
    test:g => { const boss = w => w.things.some(t => t.k === "enemy" && t.size >= 1.5 && t.damage > 10); return busyRules(g).some(ev => { const a = trial(g, ev); return !a.err && boss(a.w); }) || (g.rules.tick.nodes.some(n => ["enemyat","size","call"].includes(n.b)) && !!clockAt(g, 60, boss)); }},
  {more:true, title:"Set a trigger box", rule:"zone", text:"Place a trigger box in Level, then make something happen when the player walks into it. It could be a trap, a safe place or a secret.",
    hint:"Open Level and select Add a trigger box. Then open Player enters a trigger box and wire anything to it. For a trap that works only once, finish with Remove object, and wire Touched box into it.",
    test:g => { const a = trial(g, "zone"); return g.cfg.boxes.length > 0 && !a.err && a.ran.some(b => (defOf(b, g.cfg) || {}).kind === "action"); }},
  {more:2, title:"Draw your own level", rule:"map", text:"Draw a room with at least 6 squares of wall, and leave the player a way through to the exit.",
    hint:"Open Level and select Draw the level. Choose Wall, then click or drag across the squares. Doors count as a way through.",
    test:g => g.cfg.rooms.some((r, i) => r.split("#").length > 6 && wayOut(g, i + 1)),
    tell:g => { const i = g.cfg.rooms.findIndex((r, n) => r.split("#").length > 6 && !wayOut(g, n + 1)); return i < 0 ? "" : `Right now, walls shut the player off from the exit in room ${i + 1}.`; }},
  {more:2, title:"Fight back", rule:"fire", text:"Let the player fire a shot, and make a hit take away some of the enemy's HP. That is two rules: one sends the shot, and the other waits for it to hit.",
    hint:"In Player presses F, add Fire a shot and wire Player into its Target object. Then open A shot hits an enemy, wire Enemy hit into Get component, choose Health, and add Take damage.",
    test:g => { if (!gunOf(g)) return false; const a = trial(g, "shot"); return !a.err && (a.gone || a.t.comps.Health.hp < 20); }},
  {more:2, title:"Clear away the defeated", rule:"defeat", text:"An enemy at 0 HP keeps walking, because no rule says otherwise. Take it out of the game when its HP runs out, and give the player something for it.",
    hint:"Open An enemy runs out of HP, and add Remove object with Enemy wired into it. Then add to the score, or use Spawn object at to drop a coin.",
    test:g => { const a = trial(g, "defeat"); return !a.err && a.gone && a.ran.length > a.ran.filter(b => b === "remove" || b === "player").length; }},
  {more:2, title:"Add a cooldown", rule:"fire", text:"Holding a trigger should not empty the whole gun at once. After a shot, make the player wait before the next one.",
    hint:"Make a Boolean called Ready that starts as true. When F is pressed, check it with a Branch. On True: set Ready to false, fire, Wait, and then set Ready back to true.",
    test:g => { const ev = gunOf(g); if (!ev) return false; const w = makeWorld(g.cfg), press = () => { w.over = null; return !playEvent(g, w, [ev, null]).err; }; if (playEvent(g, w, ["start", null]).err || !press() || !w.fired) return false; const n = w.fired; if (!press() || w.fired > n) return false; return letPass(g, w, 6) && w.fired === n && press() && w.fired > n; }},
  {more:2, title:"Give the player a new move", rule:"func", text:"Make a function that starts on a key you choose, such as a dash on E or a sprint on Q.",
    hint:"In Functions, select New function and name it Dash. Set its key to E. Then add Push object, wire Object into Target object, and choose the way it faces. For a sprint, use Set speed, and make a second function that slows the player when the key is let go.",
    test:g => g.cfg.funcs.some(f => ownKey(f) && isWired(g, f.id) && (a => !a.err && a.ran.some(b => !/^(player|getc|branch|cmp|math|get:.*)$/.test(b)))(trial(g, f.id)))},
  {more:2, title:"Build a function out of functions", rule:"func", text:"Let one function call another. A big job, such as Game over, can be made of small ones that each do one thing.",
    hint:"Make a function called Hurt, which takes away HP and plays a sound. Then make one called Trap that calls Hurt and also shows a message. Start Trap from an event, and look at which blocks run.",
    test:g => busyRules(g).some(ev => { const a = trial(g, ev), ran = a.inside.filter(x => x.res.r.visited.length); return !a.err && ran.some(x => x.res.r.visited.some(id => { const f = callee((g.rules[x.key].nodes.find(n => n.id === id) || {}).b); return f && ran.some(y => y.key === f); })); })},
  {more:2, title:"Lock a door", rule:"door", text:"Put a door and a key in your level. The door should only open for a player who has picked up the key.",
    hint:"Make a Boolean called Has key. Touching a key sets it to true and removes the key. Touching a door checks it with a Branch, and True goes to Remove object with Touched door wired in.",
    test:g => { const w = makeWorld(g.cfg); let d = w.things.find(t => t.k === "door"), k = w.things.find(t => t.k === "key"); if (!d) d = spawn(w, "door"); if (!k) k = spawn(w, "key"); const shut = () => w.things.includes(d) && d.comps.Collider.on, go = (ev, t) => { w.over = null; return !playEvent(g, w, [ev, t]).err && letPass(g, w, 3); }; return go("door", d) && shut() && go("key", k) && (!shut() || (go("door", d) && !shut())); }},
  {more:2, title:"Build a second room", rule:"exit", text:"Draw another room, and make a rule that takes the player there.",
    hint:"Open Level and select Add a room. Then open Player touches the exit and use Go to room. Get room and a Branch can tell the first exit from the last one.",
    test:g => g.cfg.rooms.length > 1 && busyRules(g).some(ev => [null, w => { w.things = w.things.filter(t => t.k !== "coin" && t.k !== "enemy"); w.left = 0; }, w => { w.things = w.things.filter(t => t.k !== "coin" && t.k !== "enemy"); w.left = 0; g.cfg.vars.forEach(v => { if (v.type === "bool") w.vars[v.id] = true; }); }].some(f => { const a = trial(g, ev, f); return !a.err && a.w.room > 1; }))}
];
/* Lets some seconds pass in a scratch copy of the game and gives back the learner's whole numbers. With until, it stops as soon as that is true. */
function clockAt(g, secs, until) {
  const ints = g.cfg.vars.filter(v => v.type === "int"); if (!until && ints.length < 2) return null;
  const w = makeWorld(g.cfg); w.dice = () => .5; if (playEvent(g, w, ["start", null]).err) return null;
  for (let i = 1; i <= secs; i++) { w.time = i; w.over = null; if (playEvent(g, w, ["tick", null]).err) return null; if (until && until(w)) return w; }
  return until ? null : Object.fromEntries(ints.map(v => [v.id, w.vars[v.id]]));
}
const callee = b => /^call(:|$)/.test(b || "") ? b.split(":")[1] || "func" : null;   // the function that a Call block runs
const callsIn = (g, k) => [...new Set(g.rules[k].nodes.filter(n => callee(n.b) && g.rules[k].wires.some(w => w.endsWith(`>${n.id}.in`))).map(n => callee(n.b)))].filter(f => fnOf(g.cfg, f));
/* The functions that something can start: an event, a key, or a call from a rule that can run itself. */
function liveFns(g) {
  const live = new Set(funcsOf(g.cfg).filter(f => f.on || f.key).map(f => f.id)), look = EVENTS.concat([...live]);
  for (const k of look) callsIn(g, k).forEach(f => { if (!live.has(f)) { live.add(f); look.push(f); } });
  return live;
}
/* True when a Branch takes both routes depending on a variable that some rule changes. */
function decides(g, ev) {
  const r = g.rules[ev], changed = new Set(Object.values(g.rules).flatMap(x => x.nodes.filter(n => /^(set|add):/.test(n.b || "") && x.wires.some(w => w.endsWith(`>${n.id}.in`))).map(n => n.b.split(":")[1])));
  const feeds = id => r.wires.filter(w => w.split(">")[1].split(".")[0] === id && !/\.in$/.test(w)).map(w => w.split(">")[0].split(".")[0]);
  return r.nodes.filter(n => n.b === "branch").some(br => {
    const seen = new Set(), todo = [br.id]; while (todo.length) feeds(todo.pop()).forEach(x => { if (!seen.has(x)) { seen.add(x); todo.push(x); } });
    return r.nodes.filter(n => seen.has(n.id) && /^get:/.test(n.b || "")).map(n => g.cfg.vars.find(v => "get:" + v.id === n.b)).filter(v => v && changed.has(v.id)).some(v => {
      const nums = [-1, 0, 1, 2, 5, 10, 100, 1000].concat(...Object.entries(r.ops).filter(([k]) => /#$/.test(k)).map(([, n]) => [n - 1, +n, +n + 1])), words = ["", "a", v.start].concat(Object.entries(r.ops).filter(([k]) => /\$$/.test(k)).map(([, t]) => t));
      const vals = {int:nums, float:nums, bool:[true, false], string:words, ref:[null, "player"]}[v.type];
      return [null, w => { w.left = 0; }, w => { w.hp = 0; }].some(also => {
        const got = new Set(); for (const x of vals) { const a = trial(g, ev, w => { if (also) also(w); w.vars[v.id] = x === "player" ? w.player : x; }); if (!a.err && a.r.visited.includes(br.id)) got.add(a.r.vals[br.id]); if (got.size > 1) return true; }
      });
    });
  });
}
const IDEAS = ["Make a turret: an enemy that stands still and fires at the player every second. Aim at takes any object.",
  "Fire in every direction at once. Use Repeat 8 times, and add 45 to a variable that is wired into Turn.",
  "Give the player a dash: Push object, the way it faces, with a cooldown.",
  "Make somebody to talk to. Paint an enemy blue, make it stand still, and use Say when the player comes near.",
  "Flash an enemy white when it is hit. Set colour, Wait 0.1 seconds, then set it back to its own colour.",
  "Hide a trap: a trigger box that builds walls behind the player with Spawn object at.",
  "Make the game harder over time. Use the remainder of Get seconds divided by 10, and spawn an enemy each time it is equal to 0.",
  "Make a boss that starts to chase the player when they come closer than 3 squares. Use Get distance and Set behaviour.",
  "Place a trigger box over some lava. Every second, use Is it in the box? to hurt a player who is still standing there.",
  "Make a String called Clock and fill it with Join text, so the screen shows the minutes and seconds together.",
  "Make a String called Mood that starts as \"calm\". Touching a medkit sets it to \"angry\", and enemies only hurt the player when it is \"angry\". You have made a state.",
  "Make an Integer called Lives. Take one away at 0 HP, set HP back to 100, and only show the KO screen when Lives is 0.",
  "Make a Boolean called Has key. A medkit sets it to true, and the exit only opens when it is true.",
  "Make an Integer called Combo that goes up with every coin and resets when an enemy hits. Add Combo to the score.",
  "Make an Object reference called Last enemy. Remember the enemy that hit you, then remove it when the player presses Space.",
  "Use Random number and Compare to give coins a 1 in 6 chance of spawning an enemy.",
  "Make a Float called Boost. Grow it by 0.5 with each coin and use it to set the player's speed.",
  "Freeze every enemy when the player gets a medkit, using Get all and For each object.",
  "Take away 1 HP every second, so standing still is risky."];
const goalsMet = g => GOALS.map(o => { try { return !!o.test(g); } catch (e) { return false; } });

/* ---------- Arcade: eight finished games. The first five each run on a different type of variable. The sixth uses spawning, maths and a trigger box, and the last two use what chapter 2 teaches: rooms, locked doors, shots and a cooldown. ----------
   They are made from the same blocks learners use, so every one can be opened, changed and kept. */
const rule = (list, wires, ops) => ({nodes:[{id:"ev", b:null, c:1, r:1}, ...list.split(" ").map((b, i) => ({id:"n" + (i + 1), b, c:2, r:i + 1}))], wires:wires.split(" "), ops:ops || {}});
const HURT = (n, at = "ev.out") => `${at}>n1.in n2.v>n3.a n3.v>n1.t n1.out>n4.in n3.v>n6.t n6.v>n5.a n5.v>n4.c n4.t>n7.in`;   // Change HP, then the KO screen at 0
const HURTS = "health player getc branch cmp hp lose", HURTOPS = n => ({"n1#":n, n3:"Health", n5:"<=", "n5#":0});
const ARCADE = [
  {id:"rush", type:"int", runs:"Time left", how:"Grab every coin, then reach the exit before the time runs out. Each coin gives you a second. Each enemy steals three.",
    cfg:{title:"Coin rush", speed:5, coins:15, enemies:5, medkits:0, look:"meadow", vars:[["Time left", "int", 6]]},
    rules:{
      coin:rule("points remove add:v1", "ev.out>n1.in n1.out>n2.in n2.out>n3.in ev.touched>n2.t", {"n1#":1, "n3#":1}),
      enemy:rule("add:v1 message", "ev.out>n1.in n1.out>n2.in", {"n1#":-3, "n2$":"3 seconds stolen"}),
      tick:rule("add:v1 branch cmp get:v1 lose", "ev.out>n1.in n1.out>n2.in n4.v>n3.a n3.v>n2.c n2.t>n5.in", {"n1#":-1, n3:"<=", "n3#":0}),
      exit:rule("branch cmp left win message", "ev.out>n1.in n3.v>n2.a n2.v>n1.c n1.t>n4.in n1.f>n5.in", {n2:"==", "n2#":0, "n5$":"Get every coin first"})},
    tries:[["tick", "Which block takes a second away? Which one decides that the game is over?"], ["coin", "Set Change Time left to 3. Play again. Is the game still exciting?"], ["enemy", "Make each enemy steal 5 seconds, then try to win anyway."]]},
  {id:"key", type:"bool", runs:"Has key", how:"One of the coins hides the key. Find it, then get to the exit without losing all your HP. A medkit gives you 50 back.",
    cfg:{title:"Key hunt", speed:4, coins:14, enemies:7, medkits:1, look:"cave", vars:[["Has key", "bool", false]]},
    rules:{
      coin:rule("points remove branch get:v1 branch logic cmp rand cmp left set:v1 message", "ev.out>n1.in n1.out>n2.in ev.touched>n2.t n2.out>n3.in n4.v>n3.c n3.f>n5.in n8.v>n7.a n10.v>n9.a n7.v>n6.a n9.v>n6.b n6.v>n5.c n5.t>n11.in n11.out>n12.in", {"n1#":1, n6:"or", n7:"==", "n7#":1, "n8#":10, n9:"==", "n9#":0, n11:"true", "n12$":"You found the key!"}),
      enemy:rule(HURTS, HURT(), HURTOPS(-34)),
      medkit:rule("health player getc clamp remove", "ev.out>n1.in n2.v>n3.a n3.v>n1.t n1.out>n4.in n3.v>n4.t n4.out>n5.in ev.touched>n5.t", {"n1#":50, n3:"Health"}),
      exit:rule("branch get:v1 win message", "ev.out>n1.in n2.v>n1.c n1.t>n3.in n1.f>n4.in", {"n4$":"Locked. Find the key."})},
    tries:[["exit", "Follow the Branch. What does Has key have to be for you to win?"], ["coin", "Change Random number from 10 to 2. How soon do you find the key now?"], ["enemy", "Make a hit take the key away. Add Set Has key and choose false."]]},
  {id:"chase", type:"float", runs:"Boost", how:"Every coin makes you faster. Every enemy takes your speed away. Collect 15 coins, then catch the exit, which runs off until you have them.",
    cfg:{title:"Paper chase", speed:3, coins:3, enemies:3, medkits:0, look:"ink", vars:[["Boost", "float", 3]]},
    rules:{
      coin:rule("points remove add:v1 speed player getc get:v1 coin branch cmp rand enemy", "ev.out>n1.in n1.out>n2.in ev.touched>n2.t n2.out>n3.in n3.out>n4.in n5.v>n6.a n6.v>n4.t n7.v>n4.n n4.out>n8.in n8.out>n9.in n11.v>n10.a n10.v>n9.c n9.t>n12.in", {"n1#":1, "n3#":.4, n6:"Movement", n10:"==", "n10#":1, "n11#":4}),
      enemy:rule("set:v1 speed player getc get:v1 health getc branch cmp hp lose", "ev.out>n1.in n1.out>n2.in n3.v>n4.a n4.v>n2.t n5.v>n2.n n2.out>n6.in n3.v>n7.a n7.v>n6.t n6.out>n8.in n7.v>n10.t n10.v>n9.a n9.v>n8.c n8.t>n11.in", {"n1#":3, n4:"Movement", "n6#":-25, n7:"Health", n9:"<=", "n9#":0}),
      exit:rule("branch cmp score win place message", "ev.out>n1.in n3.v>n2.a n2.v>n1.c n1.t>n4.in n1.f>n5.in ev.touched>n5.t n5.out>n6.in", {n2:">=", "n2#":15, "n6$":"The exit ran away!"})},
    tries:[["coin", "Boost changes first and Set speed comes after. What would happen if you swapped them?"], ["coin", "Change 0.4 to 1.5. When does going faster stop being fun?"], ["enemy", "Make a hit take away only 1 from Boost, using a Change block in place of Set."]]},
  {id:"light", type:"string", runs:"Light", how:"Take coins only while the light is green. Touch one on red and it hurts. The light can change at any second. Clear them all, then leave.",
    cfg:{title:"Red light", speed:4.5, coins:14, enemies:0, medkits:0, look:"night", vars:[["Light", "string", "green"]]},
    rules:{
      start:rule("message", "ev.out>n1.in", {"n1$":"Only take coins on green"}),
      coin:rule("branch cmp get:v1 points remove health player getc branch cmp hp lose", "ev.out>n1.in n3.v>n2.a n2.v>n1.c n1.t>n4.in n4.out>n5.in ev.touched>n5.t n1.f>n6.in n7.v>n8.a n8.v>n6.t n6.out>n9.in n8.v>n11.t n11.v>n10.a n10.v>n9.c n9.t>n12.in", {n2:"==", "n2$":"green", "n4#":1, "n6#":-34, n8:"Health", n10:"<=", "n10#":0}),
      tick:rule("branch cmp rand branch cmp get:v1 set:v1 set:v1 message join get:v1", "ev.out>n1.in n3.v>n2.a n2.v>n1.c n1.t>n4.in n6.v>n5.a n5.v>n4.c n4.t>n7.in n4.f>n8.in n7.out>n9.in n8.out>n9.in n1.f>n9.in n11.v>n10.a n10.v>n9.n", {n2:"==", "n2#":1, "n3#":3, n5:"==", "n5$":"green", "n7$":"red", "n8$":"green", "n10$":"The light is "}),
      exit:rule("branch cmp left win message", "ev.out>n1.in n3.v>n2.a n2.v>n1.c n1.t>n4.in n1.f>n5.in", {n2:"==", "n2#":0, "n5$":"There are coins left"})},
    tries:[["tick", "What are the chances that the light changes each second?"], ["coin", "The word in Compare must match exactly. Change it to Green with a capital and see what breaks."], ["tick", "Add a third light. What should happen to a coin on amber?"]]},
  {id:"tag", type:"ref", runs:"Tagged", how:"Every enemy is after you. Touch one to freeze it, which costs 10 HP, then press Space to remove it before you touch the next. Clear six to win.",
    cfg:{title:"Tag out", speed:5, coins:0, enemies:6, medkits:2, chase:true, look:"meadow", view:"follow", vars:[["Tagged", "ref", null]]},
    rules:{
      enemy:rule("health player getc branch cmp hp lose set:v1 toggle getc message", HURT().replace("ev.out>n1.in", "ev.out>n8.in n8.out>n9.in n9.out>n11.in n11.out>n1.in") + " ev.touched>n8.n ev.touched>n10.a n10.v>n9.t", {...HURTOPS(-10), n9:"off", n10:"Movement", "n11$":"Tagged! Press Space"}),
      action:rule("branch valid get:v1 remove points branch cmp score win message", "ev.out>n1.in n3.v>n2.a n2.v>n1.c n1.t>n4.in n3.v>n4.t n4.out>n5.in n5.out>n6.in n8.v>n7.a n7.v>n6.c n6.t>n9.in n1.f>n10.in", {"n5#":1, n7:">=", "n7#":6, "n10$":"Nobody is tagged"}),
      medkit:rule("health player getc clamp remove", "ev.out>n1.in n2.v>n3.a n3.v>n1.t n1.out>n4.in n3.v>n4.t n4.out>n5.in ev.touched>n5.t", {"n1#":30, n3:"Health"}),
      exit:rule("message", "ev.out>n1.in", {"n1$":"Clear all six enemies"})},
    tries:[["enemy", "Tagged holds one enemy at a time. What happens to the first if you touch a second?"], ["action", "Why does this rule check Is it there? before it removes anything?"], ["enemy", "Swap Movement for Mesh. Now tagged enemies vanish. Is that easier or harder?"]]},
  {id:"wave", type:"int", runs:"Wave", how:"Every 8 seconds a new enemy arrives, bigger than the last, and it hits harder. Stand in the blue box to heal. The exit opens at wave 4.",
    cfg:{title:"Night watch", speed:5, coins:8, enemies:0, medkits:0, chase:true, look:"night", vars:[["Wave", "int", 0]], boxes:[{x:2, y:6.5, w:3, d:2, show:true}]},
    rules:{
      start:rule("message", "ev.out>n1.in", {"n1$":"Hold out until wave 4"}),
      coin:rule("points remove", "ev.out>n1.in n1.out>n2.in ev.touched>n2.t", {"n1#":1}),
      tick:rule("branch cmp math time add:v1 enemyat get:v1 math branch inside player getc health clamp", "ev.out>n1.in n4.v>n3.a n3.v>n2.a n2.v>n1.c n1.t>n5.in n5.out>n6.in n7.v>n6.size n7.v>n8.a n8.v>n6.damage n6.out>n9.in n1.f>n9.in n11.v>n10.t n10.v>n9.c n9.t>n13.in n11.v>n12.a n12.v>n13.t n13.out>n14.in n12.v>n14.t", {n2:"==", "n2#":0, n3:"%", "n3#":8, "n5#":1, "n6#x":10, "n6#y":1.5, "n6#speed":1.5, n8:"*", "n8#":10, n10:"1", n12:"Health", "n13#":8}),
      enemy:rule("hurt player getc getdmg branch cmp hp lose setpos", "ev.out>n1.in n2.v>n3.a n3.v>n1.t ev.touched>n4.t n4.v>n1.n n1.out>n5.in n3.v>n7.t n7.v>n6.a n6.v>n5.c n5.t>n8.in n5.f>n9.in ev.touched>n9.t", {n3:"Health", n6:"<=", "n6#":0, "n9#x":10, "n9#y":1.5}),
      zone:rule("message", "ev.out>n1.in", {"n1$":"Stay here to heal"}),
      exit:rule("branch cmp get:v1 win message", "ev.out>n1.in n3.v>n2.a n2.v>n1.c n1.t>n4.in n1.f>n5.in", {n2:">=", "n2#":4, "n5$":"The exit opens at wave 4"})},
    tries:[["tick", "Which blocks decide that a wave comes every 8 seconds? Change the 8 to 3 and play again."], ["tick", "Size is wired to Wave. What else could grow with each wave?"], ["enemy", "Each enemy carries its own Damage. What changes if you take out that wire and type 10?"]]},
  {id:"castle", type:"int", runs:"Keys", how:"Two rooms, five locked doors. Every key opens any one door. Find your way through both rooms, and keep clear of the guards.",
    cfg:{title:"Castle keys", speed:4.5, coins:0, enemies:0, medkits:0, look:"cave", vars:[["Keys", "int", 0]],
      rooms:[[
        "p..#....c...",
        ".c.#.##.....",
        ".c.#.#k...e.",
        "...d.####...",
        ".k.#.....c..",
        "...#.e..####",
        ".c.#....d..x",
        "...#.c..####"].join(""), [
        "...#c..#..c.",
        ".p.#.e.#.k..",
        "...#...#....",
        "...d...d..e.",
        "...#...#....",
        ".k.#.k.###d#",
        "...#...#...x",
        ".c.#.c.#..c."].join("")]},
    rules:{
      start:rule("say player", "ev.out>n1.in n2.v>n1.t", {"n1$":"I need keys"}),
      key:rule("add:v1 remove sound", "ev.out>n1.in n1.out>n2.in ev.touched>n2.t n2.out>n3.in", {"n1#":1, n3:"power"}),
      door:rule("branch cmp get:v1 add:v1 remove sound say player", "ev.out>n1.in n3.v>n2.a n2.v>n1.c n1.t>n4.in n4.out>n5.in ev.touched>n5.t n5.out>n6.in n1.f>n7.in n8.v>n7.t", {n2:">", "n2#":0, "n4#":-1, n6:"door", "n7$":"I need a key"}),
      coin:rule("points remove", "ev.out>n1.in n1.out>n2.in ev.touched>n2.t", {"n1#":1}),
      enemy:rule("health player getc push shake branch cmp hp lose", "ev.out>n1.in n2.v>n3.a n3.v>n1.t n1.out>n4.in n2.v>n4.t ev.touched>n4.b n4.out>n5.in n5.out>n6.in n3.v>n8.t n8.v>n7.a n7.v>n6.c n6.t>n9.in", {"n1#":-25, n3:"Health", n4:"away", "n4#":1.5, "n5#":2, n7:"<=", "n7#":0}),
      exit:rule("switch room goroom win", "ev.out>n1.in n2.v>n1.v n1.r1>n3.in n1.r2>n4.in", {"n3#":2})},
    tries:[["door", "Which block uses up a key? Take it out. What happens to the game when one key opens every door?"], ["exit", "Switch gives each room its own route. Add a third room in Level. Which routes have to change?"], ["enemy", "Push object knocks the player back. Try 4 squares. Is a hit now more dangerous, or less?"]]},
  {id:"stand", type:"bool", runs:"Ready", how:"Press F to fire at the nearest enemy. You have to wait before you can fire again, so keep moving. They get tougher as you go. Defeat 15.",
    cfg:{title:"Last stand", speed:5, coins:0, enemies:0, medkits:0, chase:true, look:"ink", vars:[["Ready", "bool", true]], rooms:["............" + "............" + "..#......#.." + "....#..#...." + "......p....." + "....#..#...." + "..#......#.." + "x..........."]},
    rules:{
      start:rule("message", "ev.out>n1.in", {"n1$":"Press F to fire"}),
      fire:rule("branch get:v1 set:v1 shoot player near sound wait set:v1", "ev.out>n1.in n2.v>n1.c n1.t>n3.in n3.out>n4.in n5.v>n4.t n5.v>n6.t n6.v>n4.b n4.out>n7.in n7.out>n8.in n8.out>n9.in", {n3:"false", n4:"aim", n6:"enemy", n7:"laser", "n8#":.4, n9:"true"}),
      shot:rule("hurt getc getdmg push player sound", "ev.out>n1.in ev.touched>n2.a n2.v>n1.t ev.by>n3.t n3.v>n1.n n1.out>n4.in ev.touched>n4.t n5.v>n4.b n4.out>n6.in", {n2:"Health", n4:"away", "n4#":1, n6:"hit"}),
      defeat:rule("points remove shake branch cmp score win", "ev.out>n1.in n1.out>n2.in ev.touched>n2.t n2.out>n3.in n3.out>n4.in n6.v>n5.a n5.v>n4.c n4.t>n7.in", {"n1#":1, "n3#":2, n5:">=", "n5#":15}),
      tick:rule("branch cmp math time enemyat rand math score", "ev.out>n1.in n4.v>n3.a n3.v>n2.a n2.v>n1.c n1.t>n5.in n6.v>n5.x n8.v>n7.a n7.v>n5.hp", {n2:"==", "n2#":0, n3:"%", "n3#":2, "n6#":11, "n5#y":.5, "n5#size":1, "n5#speed":2, "n5#damage":20, n7:"+", "n7#":8}),
      enemy:rule("hurt player getc getdmg push branch cmp hp lose", "ev.out>n1.in n2.v>n3.a n3.v>n1.t ev.touched>n4.t n4.v>n1.n n1.out>n5.in ev.touched>n5.t n2.v>n5.b n5.out>n6.in n3.v>n8.t n8.v>n7.a n7.v>n6.c n6.t>n9.in", {n3:"Health", n5:"away", "n5#":2, n7:"<=", "n7#":0}),
      exit:rule("message", "ev.out>n1.in", {"n1$":"Defeat 15 enemies"})},
    tries:[["fire", "Ready turns false, and Wait turns it back. Change 0.4 to 0.1. What is lost when there is no cooldown?"], ["fire", "Change the menu on Fire a shot to the way it faces. Now you have to turn towards each enemy."], ["defeat", "Add Spawn object at, so that a defeated enemy leaves a medkit behind. Then write the rule that uses it."]]}
];
function arcadeGame(a) {
  const g = blankGame(), {vars, ...cfg} = a.cfg; Object.assign(g.cfg, {enemies:0, chase:false, hp:100, view:"3d"}, clone(cfg), {vars:vars.map(([name, type, start], i) => ({id:"v" + (i + 1), name, type, start, show:true}))});
  Object.keys(RULES).forEach(k => g.rules[k] = a.rules[k] ? clone(a.rules[k]) : k === "action" ? jumpRule() : blankRule());
  return Object.assign(g, {next:50, tab:a.tries[0][0]});
}

/* ---------- Sharing: a whole game as one line of text ----------
   A code can come from anybody, so nothing in it is trusted. cleanGame builds a new game and copies across only
   the settings, blocks and wires that this app knows, with every name and number checked. */
const CODE = "SP1-", LIMITS = {speed:[1, 10], hp:[1, 100], coins:[0, 15], enemies:[0, 8], medkits:[0, 4]};
function packGame(g, by) {
  const {title, speed, hp, coins, enemies, medkits, chase, look, view, vars, boxes, rooms, funcs} = g.cfg, rules = {};
  ruleKeys(g.cfg).forEach(k => { const r = g.rules[k]; if (r.nodes.length > 1) rules[k] = {n:r.nodes.map(n => [n.id, n.b, n.x, n.y]), w:r.wires, o:r.ops}; });
  const bytes = new TextEncoder().encode(JSON.stringify({by:by || "", cfg:{title, speed, hp, coins, enemies, medkits, chase, look, view, vars, boxes, ...(rooms.length ? {rooms} : {}), ...(JSON.stringify(funcs) === JSON.stringify(cleanFuncs()) ? {} : {funcs})}, rules}));
  return CODE + btoa(Array.from(bytes, b => String.fromCharCode(b)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function unpackGame(text) {
  const t = String(text).replace(/\s+/g, ""), i = t.indexOf(CODE); if (i < 0 || t.length > 2e5) return null;
  try { const s = atob(t.slice(i + CODE.length).replace(/[^A-Za-z0-9_-].*$/, "").replace(/-/g, "+").replace(/_/g, "/")); return cleanGame(JSON.parse(new TextDecoder("utf-8", {fatal:true}).decode(Uint8Array.from(s, c => c.charCodeAt(0))))); }
  catch (e) { return null; }
}
function cleanGame(o) {
  if (!o || typeof o !== "object" || !o.cfg || !o.rules) return null;
  const own = (x, k) => Object.prototype.hasOwnProperty.call(x, k), words = (v, n) => typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, "").slice(0, n) : "";
  const g = blankGame(), c = g.cfg, from = o.cfg, ids = Object.create(null);
  c.title = words(from.title, 40).trim() || "A shared game";
  Object.entries(LIMITS).forEach(([k, [a, b]]) => { const v = from[k]; if (typeof v === "number" && isFinite(v)) c[k] = Math.max(a, Math.min(b, k === "speed" ? v : Math.round(v))); });
  c.chase = from.chase === true; if (own(LOOKS, from.look)) c.look = from.look; if (own(VIEWS, from.view)) c.view = from.view;
  (Array.isArray(from.vars) ? from.vars : []).slice(0, MAX_VARS).forEach((v, i) => {
    if (!v || typeof v.id !== "string" || !own(VAR_TYPES, v.type)) return;
    ids[v.id] = "v" + (i + 1); const start = ["number", "string", "boolean"].includes(typeof v.start) ? v.start : null;
    c.vars.push({id:ids[v.id], name:varName(c.vars, words(v.name, 20), null), type:v.type, start:convert(typeof start === "string" ? words(start, 40) : start, v.type), show:v.show === true});
  });
  c.boxes = (Array.isArray(from.boxes) ? from.boxes : []).slice(0, MAX_BOXES).map(cleanBox).filter(Boolean);
  c.rooms = (Array.isArray(from.rooms) ? from.rooms : []).filter(r => typeof r === "string").slice(0, MAX_ROOMS).map(cleanRoom);
  const fids = Object.create(null); if (Array.isArray(from.funcs)) c.funcs = [];
  (Array.isArray(from.funcs) ? from.funcs : []).slice(0, MAX_FUNCS).forEach((f, i) => { if (!f || typeof f.id !== "string" || own(fids, f.id)) return; const n = cleanFunc({...f, id:f.id === "func" ? "func" : "fn" + (i + 1), name:words(f.name, 20)}, c.funcs); if (n) { fids[f.id] = n.id; c.funcs.push(n); } });
  let next = 20; if (!Array.isArray(from.funcs)) fids.func = "func";
  EVENTS.map(k => [k, k]).concat(Object.entries(fids)).forEach(([was, k]) => {
    const r = g.rules[k] = blankRule(), src = own(o.rules, was) ? o.rules[was] : null, to = Object.assign(Object.create(null), {ev:"ev"}); if (!src || !Array.isArray(src.n)) return;
    src.n.slice(0, 25).forEach(n => {
      if (!Array.isArray(n)) return; const [id, b, x, y] = n, at = v => Number.isFinite(v) ? Math.max(20, Math.min(4000, Math.round(v))) : undefined;
      if (b == null) { Object.assign(r.nodes[0], {x:at(x), y:at(y)}); return; }
      if (typeof id !== "string" || typeof b !== "string" || own(to, id)) return;
      const [kind, v] = b.split(":"), name = own(BLOCKS, b) ? b : ["get","set","add"].includes(kind) && own(ids, v || "") ? `${kind}:${ids[v]}` : kind === "call" && own(fids, v || "") ? "call:" + fids[v] : null;
      if (!name || !defOf(name, c)) return;
      to[id] = "b" + next++; r.nodes.push({id:to[id], b:name, x:at(x), y:at(y)});
      const d = defOf(name, c), ops = src.o || {}, choice = own(ops, id) ? ops[id] : null, num = own(ops, id + "#") ? ops[id + "#"] : null, text = own(ops, id + "$") ? ops[id + "$"] : null;
      if (d.ops && typeof choice === "string" && own(d.ops, choice)) r.ops[to[id]] = choice;
      if (typeof num === "number" && isFinite(num) || typeof num === "string" && num.trim() && isFinite(+num)) r.ops[to[id] + "#"] = cap(+num);
      if (typeof text === "string") r.ops[to[id] + "$"] = words(text, 40);
      d.ins.forEach(p => { const k = id + "#" + p.id, v = p.num && own(ops, k) ? ops[k] : null; if (typeof v === "number" && isFinite(v)) r.ops[to[id] + "#" + p.id] = Math.max(p.num.min, Math.min(p.num.max, v)); });
    });
    const lv = ruleLevel(k, r, c), pin = (id, p, dir) => { const n = lv.nodes.find(x => x.id === id); return n && n[dir].find(x => x.id === p); }, used = new Set();
    (Array.isArray(src.w) ? src.w : []).slice(0, 120).forEach(w => {
      if (typeof w !== "string") return; const [[a, p], [b, q]] = w.split(">").concat("", "").slice(0, 2).map(x => x.split(".")); if (!own(to, a) || !own(to, b) || a === b) return;
      const A = pin(to[a], p, "outs"), B = pin(to[b], q, "ins"); if (!A || !B || (A.type === "exec") !== (B.type === "exec")) return;
      const f = `${to[a]}.${p}`, t = `${to[b]}.${q}`, key = A.type === "exec" ? f : t; if (used.has(key)) return; used.add(key); r.wires.push(f + ">" + t);
    });
  });
  g.next = next; g.tab = "set"; g.played = true; return {game:fixGame(g), by:words(o.by, 24).trim()};
}

