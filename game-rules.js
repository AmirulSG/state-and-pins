"use strict";
// What blocks do when they run, My Game's world, blocks, functions, goals, the arcade and sharing (BLOCKS, GOALS, ARCADE).
/* ---------- Runner: follows whatever wires the learner built ----------
   Shared by the levels, My Game and the test. ops holds the choices made on blocks:
   ops[id] is a menu choice, ops[id+"#"] a number, ops[id+"$"] some text, ops[id+"#x"] the number typed beside pin x,
   and ops[id+"$x"] the text, or the true or false, set beside pin x. */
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
/* Whatever is set beside pin pid, of any type. typed is what the pin starts with when it holds text or a Boolean. */
const pinVal = (n, pid, ops) => { const p = n.ins.find(x => x.id === pid), v = ops[n.id + "$" + pid] ?? p.typed; return p.num ? pinNum(n, pid, ops) : p.type === "bool" ? String(v) === "true" : v; };

function runner(L, wires, ops, st, emit) {
  const W = wires.map(w => { const [f, t] = w.split(">"); return {id:w, f, t}; });
  const r = {visited:[], ends:[], vals:{}, made:{}, item:{}, sent:{}, args:null, seen:{}}, work = st.work || {n:0};   // work: how much one event has done, shared with any function it calls
  let used = [], count = 0, depth = 0;
  const push = (node, msg, more) => { emit(Object.assign({node, msg, wires:used}, more)); used = []; };
  const halt = (at, why) => { throw {at, why, wires:used}; };

  const read = (n, pid) => {
    const p = n.ins.find(x => x.id === pid), w = W.find(x => x.t === n.id + "." + pid);
    if (!w) halt(n.id + "." + pid, `${p.label} on ${n.title} has nothing wired to it. It needs ${TYPES[p.type].is} before this node can work.${p.tip ? " " + p.tip : ""}`);
    const {n:sn, p:sp} = pinIn(L, w.f);
    if (!fits(sp.type, p.type)) {
      used.push(w.id);
      if (p.no && p.no[sp.type]) halt(n.id + "." + pid, p.no[sp.type]);
      halt(n.id + "." + pid, `${p.label} needs ${TYPES[p.type].is} (${TYPES[p.type].name}). ${sn.title} ${sn.kind === "value" ? "is" : "sends"} ${/^[IOE]/.test(TYPES[sp.type].name) ? "an" : "a"} ${TYPES[sp.type].name}. The data does not fit, so the game cannot use it.${p.fix || (L.edit && sp.type === "float" && p.type === "int" ? " Send it through Round first, which turns a Float into a whole number." : "")}`);
    }
    if (p.of && sp.of && p.of !== sp.of) { used.push(w.id); halt(n.id + "." + pid, `This needs a name from the list of ${p.of}, but the wire brings one from ${sp.of}. Two Enums are two different types, even when the same name is on both lists.`); }
    if (++depth > 20) halt(n.id + "." + pid, "These data wires go round in a circle, so no node ever gets a value to start from. Trace them back and remove one.");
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
      const v = n.from(pid => read(n, pid), stop(n), st, {at:pid => numAt(n, pid), give:pid => wired(n, pid) ? read(n, pid) : pinVal(n, pid, ops), opt:ops[n.id], pid:p.id, wired:pid => wired(n, pid), halt:stop(n)});
      if (n.say) { r.vals[n.id] = v; push(n.id, n.say(v)); } return v;
    }
    if (n.kind === "all") { if (!ops[n.id]) halt(n.id, "This node does not know which class to collect. Choose one from its menu."); return st.things.filter(t => t.k === ops[n.id] && !t.spent); }
    if (n.kind === "action") {
      if (!r.made[n.id]) halt(n.id + "." + p.id, `${p.label} only holds something after ${n.title} has run. Send the event flow through that node first.`);
      return r.made[n.id];
    }
    if (n.kind === "get") return n.vid ? varOf(st, n.vid) : st[n.key];
    if (n.kind === "event") return p.arg ? (st.given || {})[p.id] : st[p.id];   // arg: an input of a function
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
      if (n.ins.length > 1 && !ops[n.id]) halt(n.id, "This node does not know which question to ask. Choose \"both are true\" or \"at least one is true\" from its menu.");
      const a = read(n, "a"), v = n.ins.length < 2 ? !a : ops[n.id] === "and" ? [a, read(n, "b")].every(Boolean) : [a, read(n, "b")].some(Boolean); r.vals[n.id] = v;
      push(n.id, `${n.title}: the answer is ${v}.`); return v;
    }
    if (n.kind === "loop") {
      if (!(n.id in r.item)) halt(n.id + "." + p.id, p.label + " only holds something while the loop is running. This node asked for it after the loop had finished.");
      return p.id === "i" ? r.item[n.id + ".i"] : r.item[n.id];
    }
    if (n.kind === "getc") {
      const want = n.want || ops[n.id], a = read(n, "a");
      if (!want) halt(n.id, "This node does not know which component to look for. Choose one from its menu.");
      if (!a) halt(n.id + ".a", `There is no ${L.edit ? "actor" : "object"} here to look inside. The wire is giving this node nothing.`);
      if (a.kind === "comp") halt(n.id + ".a", L.edit ? `${n.title} searches inside a whole actor, but it was given the ${a.label}. Give it the actor that owns the component.` : `Get component searches inside a whole object, but it was given the ${a.label}. Give it the object that owns the component.`);
      const v = a.comps[want] || null;
      const word = L.edit ? COMP[want] || want : want; push(n.id, v ? `The ${a.label} has a ${word} component.` : `The ${a.label} has no ${word} component, so this gives back nothing.`);
      return v;
    }
    if (n.kind === "valid") {
      const a = read(n, "a"), o = a && (a.owner || a), v = a != null && !(L.edit && o.kind === "actor" && o !== st.player && !st.things.includes(o)); r.vals[n.id] = v;   // an object that has left the game does not count
      push(n.id, `${L.edit ? n.title : "Is it there?"}${L.edit ? ":" : ""} The answer is ${v}.`);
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
    if (++count > 60) halt(n.id, "The signal keeps coming back to this node and never finishes. Look for a wire that leads backwards.");
    if (++work.n > 3000) halt(n.id, "This event is trying to do thousands of things at once. Lower the number on a loop, or use fewer loops inside each other.");
    r.visited.push(n.id);
    const done = msg => { used.push(via); push(n.id, msg); };
    if (n.kind === 'sequence') {
      done('Sequence starts its connected outputs from top to bottom.');
      for (const p of n.outs) if (W.some(w=>w.f===n.id+'.'+p.id)) fire(n,p.id);
    } else if (n.kind === "branch") {
      const v = read(n, "c"); r.vals[n.id] = v;
      done(`${n.title} got ${v}. The signal leaves through ${v ? "True" : "False"}.`);
      fire(n, v ? "t" : "f");
    } else if (n.kind === "setup") {
      n.ins.slice(1).forEach(p => { const v = read(n, p.id); st[p.id] = v; done(`${p.label} is set to ${show(v)}.`); });
    } else if (n.kind === "loop") {
      const list = read(n, "l");
      done(`The loop starts. The list holds ${list.length} ${list.length === 1 ? "item" : "items"}.`);
      const base = count;
      list.forEach((it, i) => { r.item[n.id] = it; r.item[n.id + ".i"] = i; count = base; if (!L.edit) { st.item = it; st.idx = i; } push(n.id, `Item ${i + 1} of ${list.length} is ${show(it)}.`); fire(n, "body"); });
      delete r.item[n.id]; if (!L.edit) { st.item = null; st.idx = -1; }
      push(n.id, "No items left. The signal leaves through Completed.");
      fire(n, "done");
    } else if (n.kind === "repeat") {
      const times = Math.max(0, Math.min(20, numIn(n)));
      done(L.edit ? `The loop body will run ${times} times.` : `Repeat ${times} times.`);
      const base = count;
      for (let i = 0; i < times; i++) { count = base; fire(n, "body"); }
      fire(n, "done");
    } else if (n.kind === "switch") {
      const v = n.value ? n.value(st, {opt:ops[n.id], wired:pid => wired(n, pid), give:pid => read(n, pid), halt:stop(n)}) : read(n, n.ins[1].id), to = n.which(v); r.vals[n.id] = v;
      done(`${n.title} got ${n.plain ? v : show(v)}. The signal leaves through ${n.outs.find(p => p.id === to).label}.`);
      fire(n, to);
    } else if (n.kind === "wait") {   // the signal is parked here until enough time has gone by, then resume() carries on from the same block
      const secs = Math.max(n.go ? .05 : 0, n.num ? numIn(n) : read(n, "n")), list = st.later || (st.later = []);
      if (r.args) halt(n.id, "A function has to finish straight away, so it cannot wait. Put the Wait in the rule that calls it, after the Call node.");
      if (list.some(x => x.id === n.id && x.key === L.key && x.self === st.self)) return done(n.go ? `${n.title} has not finished yet, so the new signal is ignored.` : "This Wait is still counting, so the new signal is ignored.");
      const told = n.go && n.go(st, pid => read(n, pid), {at:pid => numAt(n, pid), halt:stop(n), secs});   // go: a block that starts something and then waits for it, such as Glide to
      list.push(Object.assign({id:n.id, key:L.key, at:Math.round(((st.clock || 0) + secs) * 1000) / 1000}, n.keep && n.keep(st, r)));
      done(told || `The signal waits here for ${show(secs)} ${secs === 1 ? "second" : "seconds"}. The rest of the game carries on.`);
    } else if (n.kind === "cool") {
      const had = st.cools || (st.cools = {}), key = L.key + " " + n.id + (st.self ? " " + st.self.uid : ""), now = st.clock || 0, left = (had[key] ?? -1) - now, secs = Math.max(0, numIn(n));
      if (left > 1e-6) { done(`${show(Math.ceil(left * 10) / 10)} seconds of the cooldown are left, so the signal leaves through Not yet.`); return fire(n, "no"); }
      had[key] = now + secs; done(`Ready. The next signal has to wait ${show(secs)} ${secs === 1 ? "second" : "seconds"}.`); fire(n, "go");
    } else if (n.kind === "ask") {   // the signal is parked, as it is for a Wait, until the player picks an answer
      const q = textIn(n), [a, b] = ["a","b"].map(p => String(wired(n, p) ? read(n, p) : pinVal(n, p, ops)));
      if (st.asking) return done("Another question is already on the screen, so this one is not asked.");
      st.asking = Object.assign({id:n.id, key:L.key, q, a, b}, n.keep && n.keep(st, r)); done(`The game stops and asks ${show(q)}.`);
    } else if (n.kind === "once") {
      const had = st.once || (st.once = {}), key = L.key + " " + n.id + (st.self ? " " + st.self.uid : "");   // each object of a learner's keeps its own memory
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
      if (r.args) halt(n.id, `${f.title} is calling itself from the inside, so it would never finish. Keep the Call nodes outside the function.`);
      done(`The call hands over ${n.ins.slice(1).map(p => `${p.label} = ${show(arg[p.id])}`).join(" and ")}.`);
      r.sent[n.id] = r.args = arg; push(f.id, `${f.title} starts.`); fire(f, "out");
      r.args = null; push(n.id, `${f.title} has finished, so the signal goes back to the call.`); fire(n, "out");
    } else {
      done(n.run(st, pid => read(n, pid), {num:numIn(n), text:textIn(n), opt:ops[n.id], at:pid => numAt(n, pid), give:pid => wired(n, pid) ? read(n, pid) : pinVal(n, pid, ops), wired:pid => wired(n, pid), from:(W.find(x => x.t === n.id + ".n") || {}).f, id:n.id, out:v => r.made[n.id] = r.seen[n.id + ".made"] = v, halt:stop(n)}));
      if (n.outs.length) fire(n, "out");
    }
  };
  return {r, push, event:id => { const n = nodeIn(L, id); count = depth = 0; if (!st.work) work.n = 0; push(id, `Event: ${n.title}.`); fire(n, "out"); },
    resume:x => { count = depth = 0; if (!st.work) work.n = 0; push(x.id, x.pin ? `The player chose ${show(x.pin === "r1" ? x.a : x.b)}.` : "The wait is over, so the signal carries on."); fire(nodeIn(L, x.id), x.pin || "out"); }};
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
/* Learners place things in squares. The default floor is 12 squares wide and 8 deep, and X and Y count from its back left corner. */
const SQ = 40, WIDE = ARENA.w / SQ, DEEP = ARENA.h / SQ, MAX_BOXES = 4;
const LABEL = {zone:"Trigger box", player:"Player", enemy:"Enemy", coin:"Coin", medkit:"Medkit", key:"Key", wall:"Wall", door:"Door", shot:"Shot", exit:"Exit"};
const LOOKS = {
  ink:   {sky:"#f3f7fa", land:"#dbe4ea", props:"desk", name:"Paper", bg:"#e4ebf0", grid:"#d3dde5", ink:"#16202e", player:"#16202e", eye:"#ffffff", enemy:"#a63a17", coin:"#f2b705", wall:"#8d9cab"},
  meadow:{sky:"#d9eefc", land:"#9cc98a", props:"trees", name:"Meadow", bg:"#cfe6c4", grid:"#bfdab2", ink:"#1f3d2b", player:"#1f3d2b", eye:"#ffffff", enemy:"#9c2f1c", coin:"#f7c71a", wall:"#5f8f57"},
  cave:  {sky:"#181321", land:"#231d2d", props:"crystals", name:"Cave", bg:"#2d2638", grid:"#3a3248", ink:"#f3ecff", player:"#f3ecff", eye:"#2d2638", enemy:"#ff7d5c", coin:"#ffd166", wall:"#6a5b85"},
  night: {sky:"#0a1230", land:"#0b1535", props:"city", name:"Night city", bg:"#0e1c40", grid:"#182a57", ink:"#dff6ff", player:"#7fe3ff", eye:"#0e1c40", enemy:"#ff6394", coin:"#ffe66d", wall:"#3f5fa8"}
};
/* ---------- My Game: objects that learners make ----------
   They live in cfg.objs as {id, name, shape, tint, size, comps, solid, speed, mind, hp, damage, against, count}, and may have a model and anims as well. The id is ob1 to ob8, and it is
   also the kind (k) of every one in the level. So ob1 is the class, and each thing whose k is "ob1" is an instance of it.
   comps lists the components it starts with. count is how many land at random. In a drawn room, ob1 is the letter A, ob2 is B, and so on.
   The rules of an object are in rules as "ob1_touch" and so on (see OB_EVENTS), and its functions are in cfg.funcs with of:"ob1". */
/* COMP: what each component is called on the screen. Saved games use the short names. A class has Movement or Projectile, and never both. */
const COMP = {Mesh:"Static Mesh", Collider:"Box Collision", Movement:"Character Movement", Projectile:"Projectile Movement", Health:"Health", Damage:"Damage"};
/* Projectile Movement: dir is where it flies when it is spawned, hit is what a wall does to it, keep is its bounciness, drag is its friction, and life is its life span in seconds, where 0 means for ever. */
const FLY = {dir:{front:"Forward, the way its spawner faces", at:"Towards the player", away:"Away from the player", right:"Right", down:"Down", left:"Left", up:"Up", any:"A random direction"}, hit:{bounce:"It bounces", stop:"It stops", gone:"It is destroyed"}};
const MAX_OBJS = 8, PARTS = ["Mesh","Collider","Movement","Projectile","Health","Damage"], MINDS = {chase:"chase the player", wander:"wander around", still:"stand still", flee:"run away", patrol:"walk back and forth", guard:"stand guard, and chase if the player comes near", follow:"follow the player, but keep a little way back", search:"go to the last noise it heard", ahead:"go straight ahead"};
const SHAPES = {crate:"Crate", barrel:"Barrel", chest:"Chest", spikes:"Spikes", pad:"Pad", turret:"Turret", bolt:"Lightning bolt", person:"Person", gem:"Gem", orb:"Orb", disc:"Disc", coin:"Coin", enemy:"Spiky ball", medkit:"Medkit", key:"Key", door:"Door", wall:"Wall"};
const COLOURS = ["red","orange","yellow","green","blue","purple","white"], has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const isOb = k => /^ob[1-8]$/.test(k), objsOf = cfg => (cfg && cfg.objs) || [], objOf = (cfg, id) => objsOf(cfg).find(o => o.id === id);
const markOf = id => String.fromCharCode(64 + +id[2]), obOf = m => /^[A-H]$/.test(m) ? "ob" + (m.charCodeAt(0) - 64) : null;
const kindName = (cfg, k) => isOb(k) ? (objOf(cfg, k) || {name:"Actor"}).name : LABEL[k];
function cleanOb(o, had) {
  if (!o || typeof o !== "object" || typeof o.id !== "string" || !isOb(o.id) || had.length >= MAX_OBJS || had.some(x => x.id === o.id)) return null;
  const num = (v, lo, hi, def, step) => typeof v === "number" && isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v / step) * step)) : def, one = (k, list, def) => typeof k === "string" && has(list, k) ? k : def;
  const comps = PARTS.filter(p => Array.isArray(o.comps) && o.comps.includes(p) && !(p === "Movement" && o.comps.includes("Projectile"))), flies = comps.includes("Projectile"), y = o.fly && typeof o.fly === "object" ? o.fly : {};
  const model = o.model ? cleanModel(o.model) : null, anims = o.anims ? cleanAnims(o.anims, model) : [];
  return {id:o.id, name:obName(had, typeof o.name === "string" && o.name.trim() || "My class"), shape:o.shape === "own" && model ? "own" : one(o.shape, SHAPES, "orb"), tint:COLOURS.includes(o.tint) || /^m[1-8]$/.test(o.tint) ? o.tint : "", size:num(o.size, .5, 4, 1, .5),
    comps, solid:o.solid === true, speed:num(o.speed, 0, flies ? 20 : 12, 2, .5), mind:one(o.mind, MINDS, "wander"), hp:num(o.hp, 1, 1000, 30, 1), damage:num(o.damage, 0, 1000, 10, 1),
    against:o.against === "enemy" ? "enemy" : "player", count:num(o.count, 0, 10, 0, 1), ...(flies ? {fly:{dir:one(y.dir, FLY.dir, "front"), hit:one(y.hit, FLY.hit, "bounce"), keep:Math.round(num(y.keep, 0, 1, 1, .1) * 10) / 10, drag:Math.round(num(y.drag, 0, 5, 0, .1) * 10) / 10, life:num(y.life, 0, 30, 3, .5)}} : {}), ...(model ? {model} : {}), ...(anims.length ? {anims} : {})};
}
const cleanObs = list => (Array.isArray(list) ? list : []).reduce((all, o) => { const c = cleanOb(o, all); return c ? all.concat(c) : all; }, []);
/* A name that no other object has. Coin, Enemy and so on are taken, because the menus list them too. */
const obName = (had, want, self) => varName(Object.values(LABEL).map(name => ({name})).concat(had), want, self);

/* A room is 96 letters, one for each square, row by row. An empty list of rooms means one open room with everything at random. */
// Keep old room strings readable. Dimensions and labels travel alongside them.
const MAX_COLS = 30, MAX_ROWS = 24;
function roomInfo(cfg, n) {
  const m = cfg.roomInfo?.[n - 1] || {};
  const valid = (v, max, fallback) => Number.isInteger(v) && v >= 6 && v <= max ? v : fallback;
  return {cols:valid(m.cols, MAX_COLS, WIDE), rows:valid(m.rows, MAX_ROWS, DEEP), name:typeof m.name === 'string' ? m.name.trim().slice(0, 32) : ''};
}
function loadRooms(cfg, source) {
  const list = Array.isArray(source.rooms) ? source.rooms.slice(0, MAX_ROOMS) : [];
  const meta = [], rooms = [];
  list.forEach((text, i) => {
    if (typeof text !== 'string') return;
    const size = roomInfo(source, i + 1);
    meta.push(size); rooms.push(cleanRoom(text, cfg.objs, size));
  });
  cfg.roomInfo = meta; cfg.rooms = rooms;
}
const MAX_ROOMS = 4, CELLS = MAX_COLS * MAX_ROWS, MARKS = {"#":"wall", c:"coin", e:"enemy", m:"medkit", k:"key", d:"door", p:"player", x:"exit"};
const ROOM_MOST = {e:20, c:40, m:10, k:10, d:20};
const mostOf = c => ROOM_MOST[c] || (obOf(c) ? 20 : CELLS);
function cleanRoom(r, objs, {cols:WIDE = 12, rows:DEEP = 8} = {}) {
  const CELLS = WIDE * DEEP;
  const had = {}, known = c => has(MARKS, c) || (objs || []).some(o => o.id === obOf(c)), out = Array.from({length:CELLS}, (_, i) => { const c = String(r || "")[i]; if (!known(c)) return "."; had[c] = (had[c] || 0) + 1; return had[c] > (c === "p" || c === "x" ? 1 : mostOf(c)) ? "." : c; });
  const from = Math.floor(DEEP / 2) * WIDE, to = from + WIDE - 1; if (!had.p) out[from + (out[from] === "x" ? 1 : 0)] = "p"; if (!had.x) out[to - (out[to] === "p" ? 1 : 0)] = "x"; return out.join("");
}
function roomGrid({cols:WIDE, rows:DEEP}) {
const NEXT = Array.from({length:WIDE * DEEP}, (_, i) => [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([a, b]) => [i % WIDE + a, Math.floor(i / WIDE) + b]).filter(([x, y]) => x >= 0 && x < WIDE && y >= 0 && y < DEEP).map(([x, y]) => y * WIDE + x));   // the squares beside each square
const midOf = i => [(i % WIDE + .5) * SQ, (Math.floor(i / WIDE) + .5) * SQ], cellOf = o => Math.max(0, Math.min(WIDE - 1, Math.floor(o.x / SQ))) + WIDE * Math.max(0, Math.min(DEEP - 1, Math.floor(o.y / SQ)));
return {next:NEXT, midOf, cellOf, w:WIDE * SQ, h:DEEP * SQ, cols:WIDE, rows:DEEP};
}
/* HP lives in the Health component, speed in Movement and damage in Damage, as they would in an engine. */
const EXTRA = {player:["Movement","Health"], enemy:["Movement","Health","Damage"], shot:["Movement","Damage"]};
let lastUid = 0;   // every object made from a learner's design gets its own number, so that Wait and Do once can tell two crates apart
function thing(k, x, y, cfg) {
  const o = isOb(k) ? objOf(cfg, k) : null, names = o ? o.comps : ["Mesh","Collider"].concat(EXTRA[k] || []), label = o ? o.name : LABEL[k];
  const t = {kind:"actor", k, x, y, z:0, vz:0, label, vx:0, vy:0, fx:1, fy:0, kx:0, ky:0, touching:false, size:1, mind:null, tint:null,
    get damage() { const c = this.comps.Damage; return c ? c.on ? c.amount : 0 : null; }, set damage(v) { if (this.comps.Damage) this.comps.Damage.amount = v; }, say:"", sayT:0, top:20, w:80, d:80, no:1,   // w, d and no are for trigger boxes. fx and fy: the way it faces. kx and ky: a push that is still sliding
    comps:Object.fromEntries(names.map(n => [n, Object.assign({kind:"comp", name:n, label:`${COMP[k === "shot" && n === "Movement" ? "Projectile" : n]} component on the ${label}`, on:true}, n === "Movement" || n === "Projectile" ? {speed:o ? o.speed : k === "shot" ? 9 : 2} : n === "Health" ? {hp:o ? o.hp : k === "enemy" ? 20 : 100} : n === "Damage" ? {amount:o ? o.damage : 10} : {})]))};
  /* side: whose shots it fires, and whose it ignores. paint: its colour in the design. block: the player cannot walk through it. */
  if (k === "shot") Object.defineProperty(t.comps, "Projectile", {value:t.comps.Movement});   // a shot flies, so it answers to both names
  if (o) Object.assign(t, {own:true, uid:++lastUid, ...(o.fly ? {fly:o.fly} : {}), shape:o.shape, tint:o.shape === "own" ? null : o.tint || null, paint:o.shape === "own" ? null : o.tint || null, ...(o.shape === "own" ? {model:o.model} : {}), ...((o.anims || []).some(a => Object.keys(a.keys).length) ? {anims:o.anims, anim:null} : {}), size:o.size, mind:o.mind, top:o.hp, fx:0, fy:1, block:o.solid && names.includes("Collider"), side:!names.includes("Damage") ? "" : o.against === "player" ? "them" : "us"});
  Object.values(t.comps).forEach(c => Object.defineProperty(c, "owner", {value:t}));   // hidden, so saving and copying never go in circles
  return t;
}
/* The way an object faces, in degrees. 0 is right, 90 is down, 180 is left and 270 is up, which is how Unreal counts it from above. */
const turnOf = o => (Math.round(Math.atan2(o.fy, o.fx) * 1800 / Math.PI) / 10 + 360) % 360, turnTo = (o, deg) => { const a = deg * Math.PI / 180; o.fx = Math.cos(a); o.fy = Math.sin(a); o.sent = o.turned = true; };   // sent: its first direction has been decided
const isOn = (t, c) => !!t.comps[c] && t.comps[c].on, low = t => t.own ? t.label : t.label.toLowerCase(), sizeOf = t => t.own ? 14 : SIZE[t.k];   // low: its name in the middle of a sentence. sizeOf: how close counts as touching
const kindWord = k => k === "zone" ? "trigger box" : LABEL[k].toLowerCase();
/* Walls and doors block the way for as long as their Collider is on, and so do solid objects that learners make. */
const blocks = t => t.k === "wall" || t.k === "door" || !!t.block, solid = t => blocks(t) && isOn(t, "Collider") && !t.heldBy;
/* An enemy, for the event An enemy touches it: a built-in one, or an object that moves and carries Damage against the player. */
const isFoe = t => t.k === "enemy" || (!!t.own && t.side === "them" && !!t.comps.Movement);
const sideOf = o => !o ? "us" : o.k === "enemy" ? "them" : o.own ? o.side || "any" : "us";
/* How many steps every square is from an object, going round the walls. Doors, and solid objects that learners make, only count as walls if shut is true. */
function flood(w, from, shut) {
  const d = Array(w.next.length).fill(Infinity), no = new Set(w.things.filter(t => solid(t) && (shut || t.k === "wall")).map(w.cellOf)), start = w.cellOf(from), todo = [start]; d[start] = 0;
  for (let a = 0; a < todo.length; a++) w.next[todo[a]].forEach(j => { if (d[j] === Infinity && !no.has(j)) { d[j] = d[todo[a]] + 1; todo.push(j); } });
  return d;
}
function spot(w) {
  const busy = (x, y) => Math.hypot(x - w.player.x, y - w.player.y) < 95 || w.things.some(t => t.k !== "zone" && t.k !== "wall" && Math.hypot(t.x - x, t.y - y) < 34); let x, y, i = 0;
  if (w.things.some(blocks)) {   // only squares that the player can get to
    const shut = new Set(w.things.filter(blocks).map(w.cellOf)), open = flood(w, w.player).map((v, j) => v < Infinity && !shut.has(j) ? j : -1).filter(j => j >= 0);
    if (!open.length) return [w.player.x, w.player.y];
    do { [x, y] = w.midOf(open[Math.floor(Math.random() * open.length)]).map(v => v + Math.random() * 12 - 6); } while (++i < 60 && busy(x, y));
    return [x, y];
  }
  do { x = 30 + Math.random() * (w.w - 100); y = 30 + Math.random() * (w.h - 60); } while (++i < 40 && busy(x, y));
  return [x, y];
}
const setSpot = (w, t, x, y) => { t.x = Math.max(0, Math.min(w.cols, x)) * SQ; t.y = Math.max(0, Math.min(w.rows, y)) * SQ; };
/* True while the edge of an object is inside a trigger box. */
const gapTo = (t, a, d, o) => Math.hypot(Math.max(0, Math.abs(o.x - t.x) - a / 2), Math.max(0, Math.abs(o.y - t.y) - d / 2));
const inBox = (b, t) => gapTo(b, b.w * b.size, b.d * b.size, t) < 12 * t.size;
const crowded = w => w.things.filter(t => t.k !== "wall" && t.k !== "shot").length >= 60;
function addThing(w, t) {
  if (t.k === "enemy" || t.own) { const a = Math.random() * 6.28; t.vx = Math.cos(a); t.vy = Math.sin(a); }
  w.things.push(t); w.left = w.things.filter(o => o.k === "coin").length; return t;
}
const spawn = (w, k) => addThing(w, thing(k, ...spot(w), w.cfg));
function makeWorld(cfg, room) {
  const w = {score:0, time:0, left:0, msg:"", msgT:0, over:null, touched:null, by:null, self:null, spawned:0, switched:0, fired:0, rate:1, tune:null, light:null, cam:null, asking:null, bars:{}, effects:[], cools:{}, saved:{}, keys:null, arrived:0, acc:0, clock:0, delta:0, later:[], once:{}, heard:[], noises:[], tuneLoud:1, tuneFast:1, marks:[], solid:[], unheard:{}, open:[], inside:[], num:0, obj:null, shook:0, room:1, cfg, chase:cfg.chase, things:[], player:thing("player", 44, 160),
    get no() { return this.touched ? this.touched.no : 0; }, get hp() { return this.player.comps.Health.hp; }, set hp(v) { this.player.comps.Health.hp = v; }};
  w.vars = Object.fromEntries((cfg.vars || []).map(v => [v.id, startOf(v)]));
  w.hp = cfg.hp; w.player.comps.Movement.speed = cfg.speed;
  enterRoom(w, room || 1); return w;
}
/* Clears the room and builds the next one from its drawing. Score, HP and variables stay as they are. */
function enterRoom(w, n) {
  const c = w.cfg, map = (c.rooms || [])[n - 1], p = w.player; Object.assign(w, {room:n, things:[], left:0, path:null, cam:null, bars:{}, arrived:n}); Object.assign(p, {x:44, y:160, z:0, vz:0, kx:0, ky:0, gl:null, heldBy:null});
  Object.assign(w, roomGrid(roomInfo(c, n)));
  if (map) {
    [p.x, p.y] = w.midOf(map.indexOf("p"));
    [...map].forEach((m, i) => { if (m === "." || m === "p" || !MARKS[m] && !objOf(c, obOf(m))) return; const t = addThing(w, thing(MARKS[m] || obOf(m), ...w.midOf(i), c)); if (m === "x") t.x = Math.min(w.w - 28, Math.max(28, t.x)); });
  } else w.things.push(thing("exit", 446, 160));
  for (let i = 0; i < c.coins; i++) spawn(w, "coin");
  for (let i = 0; i < c.enemies; i++) spawn(w, "enemy");
  for (let i = 0; i < c.medkits; i++) spawn(w, "medkit");
  objsOf(c).forEach(o => { for (let i = 0; i < o.count; i++) spawn(w, o.id); });
  (c.boxes || []).forEach((b, i) => { if ((b.room || 1) !== n) return; const t = thing("zone", b.x * SQ, b.y * SQ); Object.assign(t, {w:b.w * SQ, d:b.d * SQ, no:i + 1, label:"Trigger box " + (i + 1)}); t.comps.Mesh.on = b.show; w.things.push(t); });
}
/* A projectile starts on top of whatever spawned it, so the two ignore each other until they are apart. After that, it can come back and hit. */
const leaving = (t, o) => !!t.fly && t.from === o && !t.clear;
/* Moves a round object in small steps, so nothing fast can jump through a wall, and slides it along any wall it meets.
   Gives back the way the wall pushed it, or null. m keeps it that far from the edge of the floor. */
function travel(w, t, dx, dy, r, m) {
  const n = w.solid.length ? Math.ceil(Math.hypot(dx, dy) / 10) || 1 : 1, lim = (v, z) => Math.max(m, Math.min(z - m, v)); let hit = null; w.bump = null;   // bump: the solid thing that it met
  for (let i = 0; i < n; i++) {
    t.x = lim(t.x + dx / n, w.w); t.y = lim(t.y + dy / n, w.h);
    w.solid.filter(s => s !== t && !leaving(t, s) && Math.abs(s.x - t.x) < 40 * s.size + 20 && Math.abs(s.y - t.y) < 40 * s.size + 20).sort((a, b) => Math.hypot(a.x - t.x, a.y - t.y) - Math.hypot(b.x - t.x, b.y - t.y)).forEach(s => {   // nearest first, so a row of walls feels smooth
      const h = SQ / 2 * s.size, x = Math.max(s.x - h, Math.min(s.x + h, t.x)), y = Math.max(s.y - h, Math.min(s.y + h, t.y)), a = t.x - x, b = t.y - y, d = Math.hypot(a, b); if (d >= r) return;
      if (d > .001) { t.x = x + a / d * r; t.y = y + b / d * r; hit = [a / d, b / d]; w.bump = s; return; }
      const [ox, oy] = [[s.x - h - r - t.x, 0], [s.x + h + r - t.x, 0], [0, s.y - h - r - t.y], [0, s.y + h + r - t.y]].sort((p, q) => Math.abs(p[0] + p[1]) - Math.abs(q[0] + q[1]))[0]; t.x += ox; t.y += oy; hit = [Math.sign(ox), Math.sign(oy)]; w.bump = s;   // it was put inside a wall
    });
  }
  return hit;
}
/* True when nothing solid stands between two objects. */
const clearWay = (w, a, b, slack = 11) => !w.solid.some(s => {   // slack: how wide the thing is that has to fit past
  if (s === a || s === b) return false;
  const h = SQ / 2 * s.size + slack; let t0 = 0, t1 = 1;
  for (const [o, d, c] of [[a.x, b.x - a.x, s.x], [a.y, b.y - a.y, s.y]]) { if (Math.abs(d) < 1e-6) { if (Math.abs(o - c) >= h) return false; } else { const u = (c - h - o) / d, v = (c + h - o) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } }
  return t0 < t1;
});
/* Where a chasing enemy heads next: straight at the player if it can, or else round the walls, square by square. null means there is no way through. */
function chaseTo(w, t) {
  const p = w.player; if (!w.solid.length || clearWay(w, t, p)) return p;
  if (!w.path || w.clock - w.path.at > .2) w.path = {at:w.clock, d:flood(w, p, true)};
  const d = w.path.d, i = w.cellOf(t), to = w.next[i].filter(j => d[j] < d[i]).sort((a, b) => d[a] - d[b])[0];
  if (to == null) return d[i] === 0 ? p : null; const [a, b] = w.midOf(to); return {x:a, y:b};
}
/* The way an object faces, as one step long. */
const facing = o => { const l = Math.hypot(o.fx, o.fy) || 1; return [o.fx / l, o.fy / l]; };
/* What a line drawn from an object, the way it faces, meets first. Unreal calls this a line trace and Unity calls it a raycast. */
function firstAhead(w, o, far) {
  const [a, b] = facing(o); let best = null, at = far;
  [w.player, ...w.things].forEach(t => {
    if (t === o || t.k === "zone" || t.k === "shot" || t.spent || t.heldBy === o || !isOn(t, "Collider")) return;
    const x = t.x - o.x, y = t.y - o.y, along = x * a + y * b, off = Math.abs(x * b - y * a), r = (blocks(t) ? 20 : t.k === "player" ? 12 : sizeOf(t)) * t.size, d = along - Math.sqrt(Math.max(0, r * r - off * off));
    if (along > 0 && off < r && d <= at) { at = d; best = t; }
  });
  return best;
}
/* Keeps an object that is being carried in front of whatever carries it. The player rides on top instead. */
function carry(w, t) {
  const h = t.heldBy; if (!h) return; if (h !== w.player && !w.things.includes(h)) { t.heldBy = null; return; }
  const [a, b] = facing(h), r = t === w.player ? 0 : 15 * h.size + 11 * t.size; t.x = Math.max(6, Math.min(w.w - 6, h.x + a * r)); t.y = Math.max(6, Math.min(w.h - 6, h.y + b * r)); t.z = t === w.player ? 24 * h.size : h.z; t.fx = a; t.fy = b;
}
/* Behaviours that need to remember something. Each one says where to go next, or STAY. home is where the object was when the behaviour began. */
const STAY = {stay:true}, homeOf = t => t.home || (t.home = {x:t.x, y:t.y});
function headFor(w, t, g) {   // like chaseTo, but to any place
  if (!w.solid.length || clearWay(w, t, g)) return g;
  if (!t.route || w.clock - t.route.at > .5) t.route = {at:w.clock, d:flood(w, g, true)};
  const d = t.route.d, i = w.cellOf(t), to = w.next[i].filter(j => d[j] < d[i]).sort((a, b) => d[a] - d[b])[0]; if (to == null) return d[i] === 0 ? g : STAY; const [a, b] = w.midOf(to); return {x:a, y:b};
}
const WAYS = {
  patrol(w, t) { const h = homeOf(t), x = Math.max(24, Math.min(w.w - 24, h.x + (t.dir = t.dir || 1) * 2.5 * SQ)); if (Math.abs(x - t.x) < 5) t.dir = -t.dir; return {x, y:h.y, turn:true}; },
  guard(w, t) { const h = homeOf(t), p = w.player, d = Math.hypot(p.x - t.x, p.y - t.y) / SQ; t.awake = d < (t.awake ? 5.5 : 3.5) && (t.awake || clearWay(w, t, p, 1)); return t.awake ? chaseTo(w, t) || STAY : Math.hypot(h.x - t.x, h.y - t.y) < 5 ? STAY : headFor(w, t, h); },
  follow(w, t) { const p = w.player; if (Math.hypot(p.x - t.x, p.y - t.y) > 1.6 * SQ) return chaseTo(w, t) || STAY; t.fx = p.x - t.x; t.fy = p.y - t.y; return STAY; },
  ahead(w, t) { const [a, b] = facing(t); return {x:t.x + a * 400, y:t.y + b * 400}; },
  search(w, t) { const g = t.heardAt; return !g || Math.hypot(g.x - t.x, g.y - t.y) < 9 ? STAY : headFor(w, t, g); }
};
/* One step of Projectile Movement. Gives back true if it flew into something solid, or into the edge of the room. */
function flyOn(w, t, dt) {
  const f = t.fly, c = t.comps.Projectile, p = w.player, go = {right:0, down:90, left:180, up:270}[f.dir];
  if (!t.sent) {
    const x = p.x - t.x, y = p.y - t.y; if (go != null) turnTo(t, go); else if (f.dir === "any") [t.fx, t.fy] = [t.vx, t.vy]; else if (f.dir !== "front" && Math.hypot(x, y) > 1) turnTo(t, Math.atan2(y, x) * 180 / Math.PI + (f.dir === "away" ? 180 : 0)); t.sent = true;
  }
  t.age = (t.age || 0) + dt; if (f.life && t.age >= f.life) { t.spent = true; return false; }
  const [a, b] = facing(t), v = c.speed * 36 * dt, r = t.block ? 19 : Math.min(17, 12 * t.size), n = travel(w, t, a * v, b * v, r, r); let x = a, y = b, hit = false;
  for (const [i, j] of [n, t.x <= r && [1, 0], t.x >= w.w - r && [-1, 0], t.y <= r && [0, 1], t.y >= w.h - r && [0, -1]].filter(Boolean)) { const q = x * i + y * j; if (q < -.001) { hit = true; x -= 2 * q * i; y -= 2 * q * j; } }
  if (hit && v > 0) { if (f.hit === "gone") t.spent = true; else if (f.hit === "stop") c.speed = 0; else { t.fx = x; t.fy = y; c.speed *= f.keep; } }
  if (f.drag) c.speed *= Math.exp(-f.drag * dt); if ((f.drag || f.keep < 1) && c.speed < .2) c.speed = 0;
  const o = t.from; if (o && !t.clear && Math.hypot(o.x - t.x, o.y - t.y) > 14 * t.size + 12 * o.size + (t.block || o.block ? 14 : 4)) t.clear = true;
  return hit && v > 0;
}
/* Moves everything, then reports which events happened, each as [event, object, shot]. An event of a learner's object is [event, that object, whatever touched it]. */
function moveWorld(w, dt, dir) {
  const on = isOn, p = w.player, uses = {}, used = k => k in uses ? uses[k] : uses[k] = !w.game || isUsed(w.game, k), edge = t => 14 * Math.max(1, t.size), wide = t => Math.min(17, 12 * t.size), out = [];
  if (w.things.some(t => t.spent)) w.things = w.things.filter(t => !t.spent);   // a shot goes once the rule for its hit has run
  w.clock = Math.round((w.clock + dt) * 1e5) / 1e5; w.delta = dt; w.solid = w.things.filter(solid);
  if (w.arrived) { w.arrived = 0; if (used("newroom")) out.push(["newroom", null]); }
  if (on(p, "Movement") && !p.gl && !p.heldBy && (dir.x || dir.y)) {
    const l = Math.hypot(dir.x, dir.y), v = p.comps.Movement.speed * 36 * dt; p.fx = dir.x / l; p.fy = dir.y / l;
    travel(w, p, p.fx * v, p.fy * v, wide(p), edge(p));
  }
  w.noises.splice(0).forEach(n => w.things.forEach(t => {   // a noise goes through walls, and tells every enemy and object that is close enough
    if (t === n.from || t.k !== "enemy" && !t.own || Math.hypot(t.x - n.x, t.y - n.y) > n.r * SQ) return;
    t.heardAt = {x:n.x, y:n.y}; if (!t.own) out.push(["hear", t, n.from]); else if (used(t.k + "_hear")) out.push([t.k + "_hear", t, n.from]);
  }));
  w.things.forEach(t => { if (t.own && !t.begun) { t.begun = true; if (used(t.k + "_begin")) out.push([t.k + "_begin", t, null]); } });
  const foes = w.things.some(t => t.own) ? w.things.filter(isFoe) : [];
  [p, ...w.things].forEach(t => {
    if (t.z > 0) { t.vz -= 420 * dt; t.z = Math.max(0, t.z + t.vz * dt); } if (t.sayT > 0) t.sayT -= dt;
    if (t.gl) { const g = t.gl, q = Math.min(1, Math.max(0, (w.clock - g.at) / g.secs)); t.x = g.x0 + (g.x - g.x0) * q; t.y = g.y0 + (g.y - g.y0) * q; if (q === 1) t.gl = null; }
    if (t.heldBy) carry(w, t);
    if (t.kx || t.ky) { const f = Math.exp(-7 * dt), g = (1 - f) / 7; travel(w, t, t.kx * g, t.ky * g, t.block ? 19 : t === p || t.k === "enemy" || t.own ? wide(t) : 10, edge(t)); t.kx *= f; t.ky *= f; if (Math.hypot(t.kx, t.ky) < 6) t.kx = t.ky = 0; }
  });
  const meets = (t, e) => t.block && e.block ? Math.max(Math.abs(e.x - t.x), Math.abs(e.y - t.y)) < SQ / 2 * (t.size + e.size) + 2.5 : t.block ? gapTo(t, SQ * t.size, SQ * t.size, e) < wide(e) + 2.5 : e.block ? gapTo(e, SQ * e.size, SQ * e.size, t) < wide(t) + 2.5 : Math.hypot(e.x - t.x, e.y - t.y) < 14 * t.size + 13 * e.size && Math.abs(e.z - t.z) < 18 * t.size;
  const walls = (t, hit) => { if (!t.own) return; if (hit && (t.fly || !t.bumped) && used(t.k + "_wall")) out.push([t.k + "_wall", t, w.bump]); t.bumped = hit; };
  w.things.forEach(t => {
    if (t.k === "shot") {
      const x = t.x, y = t.y, v = on(t, "Movement") ? t.comps.Movement.speed * 36 * dt : 0; t.x += t.fx * v; t.y += t.fy * v; t.life -= dt;
      const gap = o => { const a = t.x - x, b = t.y - y, u = Math.max(0, Math.min(1, ((o.x - x) * a + (o.y - y) * b) / (a * a + b * b || 1))); return Math.hypot(o.x - x - a * u, o.y - y - b * u); };
      if (t.life <= 0 || t.x < 0 || t.y < 0 || t.x > w.w || t.y > w.h || w.solid.some(s => !s.own && Math.max(Math.abs(s.x - t.x), Math.abs(s.y - t.y)) < SQ / 2 * s.size + 2)) { t.spent = true; w.marks.push([x, y]); return; }
      const side = sideOf(t.from), may = o => o === p ? side !== "us" : o.k === "enemy" ? side !== "them" : !!o.own && o !== t.from && (o.block || (!o.side || o.side !== side) && (!!o.comps.Health || used(o.k + "_hit")));   // a solid object stops every shot
      const hit = !on(t, "Collider") ? null : [p, ...w.things].filter(o => may(o) && on(o, "Collider") && (o.block || Math.abs(o.z) < 18 * o.size) && gap(o) < (o.block ? 18 : 13) * o.size + 5 * t.size).sort((a, b) => gap(a) - gap(b))[0];
      if (hit) { t.spent = true; if (!hit.own) out.push(hit === p ? ["ouch", t] : ["shot", hit, t]); else { w.marks.push([x, y]); if (!hit.side || hit.side !== side) out.push([hit.k + "_hit", hit, t]); } } return;
    }
    if (t.k === "wall") return;
    if (t.fly && on(t, "Projectile") && !t.gl && !t.heldBy) { walls(t, flyOn(w, t, dt)); if (t.spent) return; }
    if ((t.k === "enemy" || t.own) && on(t, "Movement") && !t.gl && !t.heldBy) {
      const v = t.comps.Movement.speed * 36 * dt, mind = t.mind || (w.chase ? "chase" : "wander"), m = t.block ? 20 * t.size : edge(t), wd = t.block ? 19 : wide(t), to = mind === "chase" ? chaseTo(w, t) : mind === "flee" ? {x:2 * t.x - p.x, y:2 * t.y - p.y} : has(WAYS, mind) ? WAYS[mind](w, t) : null;
      if (to && to.stay) { /* it is where it wants to be */ }
      else if (to) { const l = Math.hypot(to.x - t.x, to.y - t.y) || 1; if (l > 4) { t.fx = (to.x - t.x) / l; t.fy = (to.y - t.y) / l; const bump = travel(w, t, t.fx * v * .8, t.fy * v * .8, wd, mind === "flee" ? m : 0); walls(t, !!bump); if (to.turn && bump) t.dir = -t.dir; } }
      else if (mind !== "still") {   // wandering, and also chasing when there is no way through to the player
        const n = travel(w, t, t.vx * v, t.vy * v, wd, m), q = n ? t.vx * n[0] + t.vy * n[1] : 0; if (q < 0) { t.vx -= 2 * q * n[0]; t.vy -= 2 * q * n[1]; }
        walls(t, !!n || t.x <= m || t.x >= w.w - m || t.y <= m || t.y >= w.h - m);
        if (t.x <= m || t.x >= w.w - m) t.vx = Math.abs(t.vx) * (t.x <= m ? 1 : -1); if (t.y <= m || t.y >= w.h - m) t.vy = Math.abs(t.vy) * (t.y <= m ? 1 : -1);
        t.fx = t.vx; t.fy = t.vy;
      }
    }
    const hit = leaving(t, p) ? false : t.heldBy ? t.touching : p.heldBy === t || on(p, "Collider") && on(t, "Collider") && (t.k === "zone" ? inBox(t, p) : blocks(t) ? gapTo(t, SQ * t.size, SQ * t.size, p) < wide(p) + 2.5 : Math.hypot(p.x - t.x, p.y - t.y) < sizeOf(t) * t.size + 12 * p.size && (t.k !== "enemy" && !t.own || Math.abs(p.z - t.z) < 18 * t.size));
    if (hit && !t.touching) out.push(t.own ? [t.k + "_touch", t, p] : [t.k, t]);
    t.touching = hit;
    if (t.own && foes.length && on(t, "Collider") && used(t.k + "_foe")) {
      const now = foes.filter(e => e !== t && !leaving(t, e) && !leaving(e, t) && on(e, "Collider") && meets(t, e)), met = t.met || [];
      now.forEach(e => { if (!met.includes(e)) out.push([t.k + "_foe", t, e]); }); t.met = now;
    }
    if (t.comps.Health) { const hp = t.comps.Health.hp; t.top = Math.max(t.top, hp); if (hp <= 0 && !t.beaten) out.push(t.own ? [t.k + "_dead", t, null] : ["defeat", t]); t.beaten = hp <= 0; }
  });
  /* Two of the learner's own classes meeting. Both are told, even if one of them was destroyed by the hit. */
  if (w.things.some(t => t.own && used(t.k + "_other"))) {
    const own = w.things.filter(t => t.own && on(t, "Collider")), now = new Map(own.map(t => [t, []]));
    own.forEach((a, i) => own.slice(i + 1).forEach(b => { if (!leaving(a, b) && !leaving(b, a) && meets(a, b)) { now.get(a).push(b); now.get(b).push(a); } }));
    own.forEach(t => { const had = t.near || []; if (used(t.k + "_other")) now.get(t).forEach(e => { if (!had.includes(e)) out.push([t.k + "_other", t, e]); }); t.near = now.get(t); });
  }
  if (!p.heldBy && !p.gl && w.solid.some(s => s.own || s.gl)) travel(w, p, 0, 0, wide(p), edge(p));   // a solid object that moved may be standing on the player
  if (w.things.some(t => t.anims)) stepAnims(w, dt);
  w.msgT = Math.max(0, w.msgT - dt);
  w.acc += dt;
  if (w.acc >= 1) { w.acc -= 1; w.time++; out.push(["tick", null]); w.things.forEach(t => { if (t.own && used(t.k + "_tick")) out.push([t.k + "_tick", t, null]); }); }
  w.later.filter(x => x.at <= w.clock + 1e-6).sort((a, b) => a.at - b.at).forEach(x => out.push(["later", x]));   // Wait blocks that have finished counting
  if (w.game) w.things.forEach(t => { if (t.own && t.begun && used(t.k + "_frame")) out.push([t.k + "_frame", t, null]); });
  if (w.game && isUsed(w.game, "frame")) out.push(["frame", null]);
  return out;
}

/* ---------- My Game: colours, models and animations that learners make ----------
   All of this is optional, and a game only has the parts that a learner made.
   cfg.mats    up to eight colours, as {id, name, hex, fx}. fx is the finish. An engine would call each one a material.
   cfg.wear    which of those colours the floor, walls, player, enemies and coins use.
   cfg.meshes  shapes brought in from a 3D file, made small. v holds points and f holds triangles, both as base64.
   ob.model    {parts}, the parts that a learner's own model is built from. Each is {id, name, kind, at, size, turn, tint, pin, on}.
               at is where its pivot goes, pin says where on the part the pivot is, and on is the part that it is attached to.
   ob.anims    up to four animations, as {id, name, len, end, auto, ease, keys}. keys has a list for each part that moves, or for "all".
               A key is {t, m, r, s}: at t seconds it is moved by m, turned by r and stretched by s, compared with how the model stands. */
const MAX_MATS = 8, FINISHES = {plain:"Matt", shiny:"Shiny", glow:"Glowing"}, WEAR = {floor:"Floor", wall:"Walls", player:"Player", enemy:"Enemies", coin:"Coins"};
const matsOf = cfg => (cfg && cfg.mats) || [], matOf = (cfg, id) => matsOf(cfg).find(m => m.id === id), colourName = (cfg, k) => (matOf(cfg, k) || {name:k}).name, isHex = v => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
const MAX_PARTS = 12, KINDS = {box:"Box", ball:"Ball", cyl:"Cylinder", cone:"Cone", wedge:"Ramp"}, PINS = {mid:["Its middle", 0, 0, 0], low:["The bottom", 0, -1, 0], top:["The top", 0, 1, 0], hinge:["The back edge, like a lid", 0, -1, -1], left:["The left side", -1, 0, 0], right:["The right side", 1, 0, 0], back:["The back", 0, 0, -1]};
const MAX_ANIMS = 4, MAX_KEYS = 12, ENDS = {loop:"It starts again", stay:"It stays like that", back:"It goes back to how it was"}, AUTO = {"":"Only when a node plays it", always:"All the time", move:"While the actor is moving"}, EASES = {smooth:"Smooth, slower at each key", steady:"Steady, the same all the way"};
const MAX_MESHES = 6, MESH_TRIS = 700;
const plainText = (v, n) => typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, "").trim().slice(0, n) : "";
const numIn = (v, lo, hi, def, step) => typeof v === "number" && isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(Math.round(v / step) * step * 100) / 100)) : def;
const three = (v, lo, hi, def, step) => [0, 1, 2].map(i => numIn(Array.isArray(v) ? v[i] : null, lo, hi, Array.isArray(def) ? def[i] : def, step));
function cleanModel(m) {
  const had = [], seen = v => typeof v === "string" && /^p([1-9]|1[0-2])$/.test(v) && !had.some(p => p.id === v);
  (m && Array.isArray(m.parts) ? m.parts : []).slice(0, MAX_PARTS).forEach(p => {
    if (!p || typeof p !== "object" || !seen(p.id)) return; const mesh = p.kind === "mesh" && /^h[1-6]$/.test(p.mesh);
    had.push({id:p.id, name:varName(had, plainText(p.name, 20) || "Part"), kind:mesh ? "mesh" : typeof p.kind === "string" && has(KINDS, p.kind) ? p.kind : "box", ...(mesh ? {mesh:p.mesh} : {}), at:three(p.at, -60, 60, 0, .5), size:three(p.size, .5, 60, 10, .5), turn:three(p.turn, -180, 180, 0, 1),
      tint:COLOURS.includes(p.tint) || /^m[1-8]$/.test(p.tint) ? p.tint : isHex(p.tint) ? p.tint.toLowerCase() : "", pin:typeof p.pin === "string" && has(PINS, p.pin) ? p.pin : "mid", on:typeof p.on === "string" ? p.on : ""});
  });
  had.forEach(p => { const up = id => had.find(x => x.id === id); let q = p, n = 0; while (q && q.on && n++ < 20) q = up(q.on); if (n > 19 || p.on && !up(p.on)) p.on = ""; });   // a part cannot hang from itself, however long the chain is
  return had.length ? {parts:had} : null;
}
const cleanKey = (k, len) => k && typeof k === "object" ? {t:numIn(k.t, 0, len, 0, .05), m:three(k.m, -60, 60, 0, .5), r:three(k.r, -720, 720, 0, 1), s:three(k.s, .1, 3, 1, .05)} : null;
function cleanAnims(list, model) {
  const out = [], ids = ["all"].concat(model ? model.parts.map(p => p.id) : []);
  (Array.isArray(list) ? list : []).slice(0, MAX_ANIMS).forEach(a => {
    if (!a || typeof a !== "object" || !/^a[1-4]$/.test(a.id) || out.some(x => x.id === a.id)) return; const len = numIn(a.len, .2, 6, 1, .1), keys = {}, one = (k, l, d) => typeof k === "string" && has(l, k) ? k : d;
    ids.forEach(p => { const l = a.keys && typeof a.keys === "object" && has(a.keys, p) && Array.isArray(a.keys[p]) ? a.keys[p].slice(0, MAX_KEYS).map(k => cleanKey(k, len)).filter(Boolean).sort((x, y) => x.t - y.t).filter((k, i, all) => !i || k.t !== all[i - 1].t) : []; if (l.length) keys[p] = l; });
    out.push({id:a.id, name:varName(out, plainText(a.name, 20) || "Animation"), len, end:one(a.end, ENDS, "back"), auto:one(a.auto, AUTO, ""), ease:one(a.ease, EASES, "smooth"), keys});
  });
  return out;
}
/* The points and triangles of a shape that came from a file, or null if they do not make sense. */
const bytesOf = t => { try { return typeof t === "string" && /^[A-Za-z0-9+/]*={0,2}$/.test(t) ? Uint8Array.from(atob(t), c => c.charCodeAt(0)) : null; } catch (e) { return null; } };
function readMesh(m) {
  const v = m && bytesOf(m.v), b = m && bytesOf(m.f); if (!v || !b || !v.length || v.length % 3 || !b.length || b.length % 6 || b.length > MESH_TRIS * 6) return null;
  const f = Array.from({length:b.length / 2}, (_, i) => b[i * 2] + b[i * 2 + 1] * 256); return f.some(i => i * 3 >= v.length) ? null : {v, f};
}
/* Puts all of this right in a game's cfg, and leaves out whatever is empty or not used. */
function tidyArt(c) {
  const mats = (Array.isArray(c.mats) ? c.mats : []).slice(0, MAX_MATS).reduce((all, m) => !m || typeof m !== "object" || !/^m[1-8]$/.test(m.id) || all.some(x => x.id === m.id) || !isHex(m.hex) ? all
    : all.concat({id:m.id, name:varName(COLOURS.concat("its own colour").map(name => ({name})).concat(all), plainText(m.name, 20) || "My colour"), hex:m.hex.toLowerCase(), fx:typeof m.fx === "string" && has(FINISHES, m.fx) ? m.fx : "plain"}), []);
  if (mats.length) c.mats = mats; else delete c.mats;
  const w = c.wear && typeof c.wear === "object" ? c.wear : {}, wear = Object.fromEntries(Object.keys(WEAR).filter(k => has(w, k) && matOf(c, w[k])).map(k => [k, w[k]])); if (Object.keys(wear).length) c.wear = wear; else delete c.wear;
  const parts = objsOf(c).flatMap(o => o.model ? o.model.parts : []), used = new Set(parts.map(p => p.mesh).filter(Boolean));
  const meshes = (Array.isArray(c.meshes) ? c.meshes : []).slice(0, MAX_MESHES).filter((m, i, all) => m && typeof m === "object" && /^h[1-6]$/.test(m.id) && used.has(m.id) && all.findIndex(x => x && x.id === m.id) === i && readMesh(m)).map(m => ({id:m.id, v:m.v, f:m.f}));
  if (meshes.length) c.meshes = meshes; else delete c.meshes;
  const gone = t => /^m\d$/.test(t) && !matOf(c, t); objsOf(c).forEach(o => { if (gone(o.tint)) o.tint = ""; });
  parts.forEach(p => { if (gone(p.tint)) p.tint = ""; if (p.mesh && !meshes.some(m => m.id === p.mesh)) { p.kind = "box"; delete p.mesh; } });
}
/* An animation, by the name that the Play animation menu uses for it: the object and then the animation, such as ob1a2. */
const animKey = (o, a) => o.id + a.id, allAnims = cfg => objsOf(cfg).flatMap(o => (o.anims || []).map(a => [animKey(o, a), a, o])), animOf = (cfg, k) => (allAnims(cfg).find(x => x[0] === k) || [])[1];
/* How a list of keys stands at u seconds. Between two keys, the computer works out every value in between. */
function keyAt(l, u, how) {
  const i = l.findIndex(k => k.t > u); if (i <= 0) return l[i ? l.length - 1 : 0];
  const a = l[i - 1], b = l[i]; let q = (u - a.t) / (b.t - a.t); if (how !== "steady") q = q * q * (3 - 2 * q); const mix = k => a[k].map((v, j) => v + (b[k][j] - v) * q); return {t:u, m:mix("m"), r:mix("r"), s:mix("s")};
}
const poseAt = (a, time) => { const u = a.end === "loop" ? time % a.len : Math.min(time, a.len); return Object.fromEntries(Object.entries(a.keys).map(([p, l]) => [p, keyAt(l, u, a.ease)])); };
/* How an object in the game stands now, or null if nothing is moving it. quiet leaves out the ones that run by themselves, for anyone who has asked for less movement. */
function poseNow(w, t, quiet) {
  if (!t.anims) return null; const at = w.clock || 0, own = t.anim && t.anims.find(a => a.id === t.anim.id); if (own) return poseAt(own, at - t.anim.at);
  if (quiet) return null; const a = t.going > 0 && t.anims.find(x => x.auto === "move") || t.anims.find(x => x.auto === "always"); return a ? poseAt(a, at) : null;
}
/* Notes which objects are moving, and ends the animations that go back. */
function stepAnims(w, dt) {
  w.things.forEach(t => {
    if (!t.anims) return; const d = t.was ? Math.hypot(t.x - t.was[0], t.y - t.was[1]) : 0; t.going = d > .02 ? .15 : Math.max(0, (t.going || 0) - dt); t.was = [t.x, t.y];
    const a = t.anim && t.anims.find(x => x.id === t.anim.id); if (t.anim && (!a || a.end === "back" && w.clock - t.anim.at >= a.len)) t.anim = null;
  });
}
/* The colours of a level, with the learner's own in place of the usual ones. */
Object.keys(LOOKS).forEach(k => LOOKS[k].key = k);
const lookBox = new Map(), nearHex = (h, to, q) => "#" + [1, 3, 5].map(i => Math.round(parseInt(h.slice(i, i + 2), 16) * (1 - q) + to * q).toString(16).padStart(2, "0")).join(""), lightOf = h => [.299, .587, .114].reduce((n, k, i) => n + k * parseInt(h.slice(1 + i * 2, 3 + i * 2), 16) / 255, 0);
function lookOf(name, cfg) {
  const id = has(LOOKS, name || "") ? name : "ink", base = LOOKS[id], at = Object.entries((cfg && cfg.wear) || {}).map(([k, id]) => [k, matOf(cfg, id)]).filter(x => x[1]); if (!at.length) return base;
  const key = id + at.map(([k, m]) => k + m.hex + m.fx).join(""), had = lookBox.get(key); if (had) return had; if (lookBox.size > 40) lookBox.clear();
  const l = {...base, key, fx:{}}; at.forEach(([k, m]) => { if (k === "floor") { l.bg = m.hex; l.grid = nearHex(m.hex, lightOf(m.hex) > .5 ? 0 : 255, .09); l.fx.bg = m.fx; } else { l[k] = m.hex; l.fx[k] = m.fx; if (k === "player") l.eye = lightOf(m.hex) > .5 ? "#16202e" : "#ffffff"; } });
  lookBox.set(key, l); return l;
}
/* Ready-made models. A learner can start from one and change every part of it. The ready-made objects use them too. */
const partList = l => l.map(([name, kind, at, size, tint, x], i) => ({id:"p" + (i + 1), name, kind, at, size, turn:(x && x.turn) || [0, 0, 0], tint, pin:(x && x.pin) || "mid", on:x && x.on ? "p" + x.on : ""}));
const stand = (t, r, m, s) => ({t, m:m || [0, 0, 0], r:r || [0, 0, 0], s:s || [1, 1, 1]});
const swing = (len, a) => [stand(0), stand(len / 4, [a, 0, 0]), stand(Math.round(len * 15) / 20, [-a, 0, 0]), stand(len)];
const STARTERS = {
  block:{name:"One box", parts:partList([["Body", "box", [0, 0, 0], [24, 24, 24], "blue", {pin:"low"}]])},
  chest:{name:"Chest with a lid", parts:partList([["Base", "box", [0, 0, 0], [34, 15, 24], "#a8672e", {pin:"low"}], ["Lid", "box", [0, 15, -12], [34, 9, 24], "#c07e3c", {pin:"hinge"}], ["Lock", "box", [0, 1, 25], [7, 9, 3], "#ffc42e", {on:2}], ["Left band", "box", [-12, 0, 0], [4, 15.5, 25], "#ffc42e", {pin:"low", on:1}], ["Right band", "box", [12, 0, 0], [4, 15.5, 25], "#ffc42e", {pin:"low", on:1}], ["Gold", "ball", [0, 12, 0], [26, 8, 17], "#ffd84a", {on:1}]]),
    anims:[{id:"a1", name:"Open", len:.6, end:"stay", auto:"", ease:"smooth", keys:{p2:[stand(0), stand(.6, [-105, 0, 0])]}}]},
  person:{name:"Robot that walks", parts:partList([["Body", "cyl", [0, 12, 0], [18, 17, 13], "#4a86e8", {pin:"low"}], ["Head", "box", [0, 18, 0], [15, 12, 12], "#dfe7f2", {pin:"low", on:1}], ["Eyes", "box", [0, 6, 6], [10, 4, 1.5], "#16202e", {on:2}], ["Left arm", "box", [-11.5, 15, 0], [4, 14, 5], "#2f62b8", {pin:"top", on:1}], ["Right arm", "box", [11.5, 15, 0], [4, 14, 5], "#2f62b8", {pin:"top", on:1}], ["Left leg", "box", [-4.5, 12, 0], [6, 12, 7], "#39465c", {pin:"top"}], ["Right leg", "box", [4.5, 12, 0], [6, 12, 7], "#39465c", {pin:"top"}]]),
    anims:[{id:"a1", name:"Walk", len:.8, end:"loop", auto:"move", ease:"smooth", keys:{p4:swing(.8, 32), p5:swing(.8, -32), p6:swing(.8, -30), p7:swing(.8, 30)}}, {id:"a2", name:"Wave", len:1.2, end:"back", auto:"", ease:"smooth", keys:{p5:[stand(0), stand(.3, [0, 0, 150]), stand(.6, [0, 0, 120]), stand(.9, [0, 0, 150]), stand(1.2)]}}]},
  slime:{name:"Slime", parts:partList([["Blob", "ball", [0, 0, 0], [32, 23, 30], "#4cc46a", {pin:"low"}], ["Left eye", "ball", [-6, 14, 12.5], [7, 8, 4], "#ffffff", {on:1}], ["Right eye", "ball", [6, 14, 12.5], [7, 8, 4], "#ffffff", {on:1}], ["Left pupil", "ball", [0, 0, 1.5], [3, 4, 2.5], "#16202e", {on:2}], ["Right pupil", "ball", [0, 0, 1.5], [3, 4, 2.5], "#16202e", {on:3}]]),
    anims:[{id:"a1", name:"Squash", len:.8, end:"loop", auto:"always", ease:"smooth", keys:{all:[stand(0), stand(.2, null, null, [1.2, .7, 1.2]), stand(.5, null, [0, 7, 0], [.85, 1.25, .85]), stand(.8)]}}]},
  windmill:{name:"Windmill", parts:partList([["Tower", "cone", [0, 0, 0], [30, 50, 30], "#efe3cc", {pin:"low"}], ["Roof", "ball", [0, 35, 0], [16, 13, 16], "#c04a38"], ["Hub", "ball", [0, 35, 10], [6, 6, 6], "#39465c"], ["Sail 1", "box", [0, 0, 2], [6, 21, 1.5], "#ffffff", {pin:"low", on:3}], ["Sail 2", "box", [0, 0, 2], [6, 21, 1.5], "#ffffff", {pin:"low", on:3, turn:[0, 0, 90]}], ["Sail 3", "box", [0, 0, 2], [6, 21, 1.5], "#ffffff", {pin:"low", on:3, turn:[0, 0, 180]}], ["Sail 4", "box", [0, 0, 2], [6, 21, 1.5], "#ffffff", {pin:"low", on:3, turn:[0, 0, -90]}], ["Door", "box", [0, 0, 13], [8, 12, 4], "#8a5a2f", {pin:"low"}]]),
    anims:[{id:"a1", name:"Spin", len:3, end:"loop", auto:"always", ease:"steady", keys:{p3:[stand(0), stand(3, [0, 0, 360])]}}]},
  car:{name:"Car", parts:partList([["Body", "box", [0, 5, 0], [20, 8, 36], "#e0452f", {pin:"low"}], ["Cabin", "box", [0, 8, -3], [16, 8, 17], "#bfe3f5", {pin:"low", on:1}], ["Wheel 1", "cyl", [-10, 5, 11], [10, 4, 10], "#16202e", {turn:[0, 0, 90]}], ["Wheel 2", "cyl", [10, 5, 11], [10, 4, 10], "#16202e", {turn:[0, 0, 90]}], ["Wheel 3", "cyl", [-10, 5, -11], [10, 4, 10], "#16202e", {turn:[0, 0, 90]}], ["Wheel 4", "cyl", [10, 5, -11], [10, 4, 10], "#16202e", {turn:[0, 0, 90]}], ["Left light", "ball", [-6, 4, 18], [4, 4, 2], "#ffe66d", {on:1}], ["Right light", "ball", [6, 4, 18], [4, 4, 2], "#ffe66d", {on:1}]]),
    anims:[{id:"a1", name:"Drive", len:.6, end:"loop", auto:"move", ease:"steady", keys:{p1:[stand(0), stand(.15, null, [0, .5, 0]), stand(.3), stand(.45, null, [0, .5, 0]), stand(.6)]}}]},
  tree:{name:"Tree", parts:partList([["Trunk", "cyl", [0, 0, 0], [7, 14, 7], "#8a5a2f", {pin:"low"}], ["Low leaves", "cone", [0, 11, 0], [32, 22, 32], "#2f8f4e", {pin:"low"}], ["Top leaves", "cone", [0, 24, 0], [23, 20, 23], "#3fae62", {pin:"low"}]]),
    anims:[{id:"a1", name:"Sway", len:3, end:"loop", auto:"always", ease:"smooth", keys:{all:[stand(0), stand(.75, [0, 0, 3]), stand(2.25, [0, 0, -3]), stand(3)]}}]},
  drone:{name:"Drone", parts:partList([["Body", "ball", [0, 18, 0], [17, 11, 17], "#39465c"], ["Eye", "ball", [0, 0, 8], [7, 6, 4], "#ff5a3c", {on:1}], ["Arm 1", "box", [0, 2, 0], [40, 2, 3], "#8d99a8", {on:1, turn:[0, 45, 0]}], ["Arm 2", "box", [0, 2, 0], [40, 2, 3], "#8d99a8", {on:1, turn:[0, -45, 0]}], ["Rotor 1", "box", [-19, 2, 0], [15, 1, 3], "#eef3f8", {on:3}], ["Rotor 2", "box", [19, 2, 0], [15, 1, 3], "#eef3f8", {on:3}], ["Rotor 3", "box", [-19, 2, 0], [15, 1, 3], "#eef3f8", {on:4}], ["Rotor 4", "box", [19, 2, 0], [15, 1, 3], "#eef3f8", {on:4}]]),
    anims:[{id:"a1", name:"Fly", len:.4, end:"loop", auto:"always", ease:"steady", keys:Object.fromEntries(["p5", "p6", "p7", "p8"].map((p, i) => [p, [stand(0), stand(.4, [0, i % 2 ? 360 : -360, 0])]]))}]}
};
const madeFrom = k => ({shape:"own", model:{parts:clone(STARTERS[k].parts)}, ...(STARTERS[k].anims ? {anims:clone(STARTERS[k].anims)} : {})});
/* Animations for the whole object, which work on every shape. */
const ANIM_IDEAS = {Spin:{len:2, end:"loop", ease:"steady", keys:{all:[stand(0), stand(2, [0, 360, 0])]}}, Bob:{len:1.6, end:"loop", ease:"smooth", keys:{all:[stand(0), stand(.8, null, [0, 9, 0]), stand(1.6)]}}, Pulse:{len:.5, end:"back", ease:"smooth", keys:{all:[stand(0), stand(.2, null, null, [1.35, 1.35, 1.35]), stand(.5)]}},
  Shake:{len:.4, end:"back", ease:"steady", keys:{all:[stand(0), stand(.1, null, [-3, 0, 0]), stand(.2, null, [3, 0, 0]), stand(.3, null, [-3, 0, 0]), stand(.4)]}}, Fall:{len:.7, end:"stay", ease:"smooth", keys:{all:[stand(0), stand(.7, [-90, 0, 0])]}}, Empty:{len:1, end:"back", ease:"smooth", keys:{}}};

/* ---------- My Game: the blocks learners can add ---------- */
/* The events of the whole game have the names that Unreal gives them. RULE_IS says what each one means in plain words. */
const RULES = {start:"Event BeginPlay", newroom:"On Level Loaded", action:"Input Space Bar", fire:"Input F", coin:"On Begin Overlap (Coin)", enemy:"On Begin Overlap (Enemy)", medkit:"On Begin Overlap (Medkit)", key:"On Begin Overlap (Key)", door:"On Hit (Door)", exit:"On Begin Overlap (Exit)", zone:"On Begin Overlap (Trigger Box)",
  shot:"On Hit (Enemy)", ouch:"On Hit (Player)", defeat:"On Death (Enemy)", hear:"On Hear Noise (Enemy)", tick:"Timer (Every Second)", frame:"Event Tick", func:"My function"};
const RULE_IS = {start:"The game starts", newroom:"The player arrives in a room", action:"The player presses Space", fire:"The player presses F", coin:"The player touches a coin", enemy:"The player touches an enemy", medkit:"The player touches a medkit", key:"The player touches a key", door:"The player walks into a door", exit:"The player touches the exit", zone:"The player enters a trigger box",
  shot:"A shot hits an enemy", ouch:"A shot hits the player", defeat:"An enemy runs out of HP", hear:"An enemy hears a noise", tick:"Runs once every second", frame:"Runs on every frame"};
const EVENTS = Object.keys(RULES).filter(k => k !== "func");
/* The base game is kept small on purpose. Everything else is optional, and stays behind a More button until a game uses it. */
const MORE = ["newroom","tick","frame","zone","key","door","fire","shot","ouch","defeat","hear"], MORE_OBS = ["key","door","wall","shot"];
const BASIC = new Set("score left hp points health clamp branch cmp valid math rand repeat each all call self player getc toggle jump remove place coin enemy medkit message win lose".split(" "));
/* True when the game already has the thing that an event, an object or a block is about, so it should be easy to find. */
function inPlay(g, k) {
  const drawn = m => g.cfg.rooms.some(r => r.includes(m)), has = b => Object.values(g.rules).some(r => r.nodes.some(n => b.includes(n.b)));
  return k === "zone" ? g.cfg.boxes.length > 0 : k === "key" ? drawn("k") : k === "door" ? drawn("d") : k === "wall" ? drawn("#") : ["shot", "ouch", "defeat"].includes(k) ? has(["shoot"]) || Object.values(g.rules).some(r => r.nodes.some(n => n.b === "spawnat" && r.ops[n.id] === "shot")) : k === "hear" ? has(["noise"]) : false;
}
const LIST_BLOCKS = ["len","item","pick","without","inlist","find"];
const isExtra = (g, b) => !b.includes(":") && !BASIC.has(b) && !(["spawnat", "vel"].includes(b) && objsOf(g.cfg).some(o => o.fly)) && !(b === "getob" && inPlay(g, "shot")) && !(/^anim/.test(b) && allAnims(g.cfg).length) && !(b === "tint" && matsOf(g.cfg).length) && !(LIST_BLOCKS.includes(b) && g.cfg.vars.some(v => isList(v.type))) && !(b === "rooms" && g.cfg.rooms.length > 1);
/* The optional blocks that some text names, so that a hint can say where they are. */
const tucked = (g, text) => PALETTE.flatMap(([, l]) => l).filter(b => isExtra(g, b)).map(b => BLOCKS[b].title).filter(t => new RegExp("\\b" + t.replace(/[^\w ,]/g, ".") + "(?!\\w)").test(text));
/* What can happen to an object that a learner made. Each object has a rule for every one of these, kept as "ob1_touch" and so on.
   In all of them, the block This object is the one it happened to. OB_PIN names whatever touched it. */
const OB_EVENTS = {begin:"Event BeginPlay", touch:"On Begin Overlap (Player)", foe:"On Begin Overlap (Enemy)", other:"On Begin Overlap (Class)", hit:"On Hit (Shot)", wall:"On Hit (Wall)", dead:"On Death", hear:"On Hear Noise", tick:"Timer (Every Second)", frame:"Event Tick"};
const OB_IS = {begin:"It appears in the game", touch:"The player touches it", foe:"An enemy touches it", other:"Another of your classes touches it", hit:"A shot hits it", wall:"It moves into something solid", dead:"It runs out of HP", hear:"It hears a noise", tick:"Runs once every second", frame:"Runs on every frame"};
const OB_PIN = {touch:"Player", foe:"Enemy", other:"Other Actor", hit:"Shot", wall:"Other Actor", hear:"Noise from"};
const obEvent = k => { const m = /^(ob[1-8])_([a-z]+)$/.exec(k); return m && has(OB_EVENTS, m[2]) ? {of:m[1], on:m[2]} : null; };
const obKeys = (cfg, id) => objsOf(cfg).filter(o => !id || o.id === id).flatMap(o => Object.keys(OB_EVENTS).map(e => o.id + "_" + e));
const evName = k => obEvent(k) ? OB_EVENTS[obEvent(k).on] : RULES[k], evIs = k => obEvent(k) ? OB_IS[obEvent(k).on] : RULE_IS[k], small = t => t[0].toLowerCase() + t.slice(1);
/* The object that a rule or a function belongs to. "" means it belongs to the whole game. */
const ownerOf = (cfg, k) => obEvent(k) ? obEvent(k).of : isFn(k) ? (fnOf(cfg, k) || {}).of || "" : "";
/* Functions belong to one game. They live in cfg.funcs as {id, name, on, key, up, ins}, and their blocks are in rules under the same id.
   As in Unreal, there are two kinds. ev:true is a custom event: it sits in the Event Graph, it may start on a key or on another event, and it can hold
   nodes that take time, such as Delay. One without it is a function: it only runs when it is called, and it has to finish straight away.
   One with of:"ob1" belongs to that object. It starts on that object's own events, and a Call block needs to know which one should run it.
   on is an event and key is a key on the keyboard. Either one starts the function, and so does a Call block. up means "when the key is let go".
   The first function is always "func", because games made before there could be several use it.
   ins are its inputs, as {id, name, type, val}. Each one is a pin on the function and on every Call block. val is the default: what the input
   holds when nothing hands it a value. Games made before inputs could be edited have none listed, and get Number and Object. */
const MAX_FUNCS = 16, MAX_OWN = 8, MAX_INS = 6, FN_KEYS = [" ","e","q","r","f","g","t","c","x","z","v","b","1","2","3","4"], keyName = k => k === " " ? "Space" : k.toUpperCase();
const FN_EVENTS = EVENTS.filter(k => k !== "action" && k !== "fire");   // Space and F are in the list of keys instead
const isFn = k => k === "func" || /^fn\d+$/.test(k), funcsOf = cfg => cfg.funcs || [cleanFunc({id:"func"}, [])], fnOf = (cfg, id) => funcsOf(cfg).find(f => f.id === id);
const ruleKeys = cfg => EVENTS.concat(obKeys(cfg), funcsOf(cfg).map(f => f.id));
const ruleName = (cfg, k) => { const of = ownerOf(cfg, k); return (of ? kindName(cfg, of) + ": " : "") + (isFn(k) ? (fnOf(cfg, k) || {name:RULES.func}).name : evName(k)); };
function cleanFunc(f, had, objs) {
  if (!f || typeof f !== "object" || typeof f.id !== "string" || !isFn(f.id) || had.some(x => x.id === f.id)) return null;
  const of = typeof f.of === "string" ? f.of : "", mates = had.filter(x => (x.of || "") === of), events = of ? Object.keys(OB_EVENTS).map(e => of + "_" + e) : FN_EVENTS;
  if (mates.length >= (of ? MAX_OWN : MAX_FUNCS) || of && (f.id === "func" || !(objs || []).some(o => o.id === of))) return null;
  return Object.assign({id:f.id, name:varName(mates, typeof f.name === "string" && f.name.trim() || RULES.func, null), on:events.includes(f.on) ? f.on : "", key:FN_KEYS.includes(f.key) ? f.key : "", up:f.up === true, ins:cleanIns(f)}, of ? {of} : {}, f.ev === true || events.includes(f.on) || FN_KEYS.includes(f.key) ? {ev:true} : {});
}
/* Nodes that take time. Unreal keeps these out of functions, so a function that has one is really a custom event. */
const SLOW = ["wait","glide","ask"], isSlow = r => !!r && r.nodes.some(n => SLOW.includes(n.b)), isEv = f => !!f && !!f.ev;
function cleanIns(f) {
  if (!Array.isArray(f.ins)) return [{id:"num", name:"Number", type:"int", val:typeof f.num === "number" && isFinite(f.num) ? Math.max(-1000, Math.min(1000, Math.round(f.num))) : 1}, {id:"obj", name:"Actor", type:"ref", val:null}];
  return f.ins.reduce((all, p) => {
    if (!p || typeof p.id !== "string" || !/^(num|obj|in\d{1,3})$/.test(p.id) || !IN_TYPES.includes(p.type) || all.length >= MAX_INS || all.some(x => x.id === p.id)) return all;
    return all.concat({id:p.id, name:varName(all, typeof p.name === "string" && p.name.trim() || "Input", null), type:p.type, val:convert(["number", "string", "boolean"].includes(typeof p.val) ? p.val : null, p.type)});
  }, []);
}
/* The pin on a Call block that feeds input p. Number was always called n there. */
const callPin = p => p.id === "num" ? "n" : p.id;
/* What the inputs hold when an event or a key starts the function. The first object input is whatever was touched, and any other is the player. */
function startWith(f, w, obj) {
  const first = f.ins.find(p => p.type === "ref"); return Object.fromEntries(f.ins.map(p => [p.id, p.type !== "ref" ? p.val : p === first && obj || w.player]));
}
const cleanFuncs = (list, objs) => (Array.isArray(list) ? list : [{id:"func"}]).reduce((all, f) => { const c = cleanFunc(f, all, objs); return c ? all.concat(c) : all; }, []);
/* What each event hands over: the name of its object pin. */
const TOUCHED = {coin:"Touched coin", enemy:"Touched enemy", medkit:"Touched medkit", key:"Touched key", door:"Touched door", exit:"Touched exit", zone:"Touched box", shot:"Enemy hit", ouch:"Shot", defeat:"Enemy", hear:"Enemy"}, TOUCH = Object.keys(TOUCHED);
const evPins = (ev, cfg) => [OUT].concat(TOUCHED[ev] || OB_PIN[(obEvent(ev) || {}).on] ? P("touched", "ref", TOUCHED[ev] || OB_PIN[obEvent(ev).on]) : [], ev === "zone" ? P("no", "int", "Box number") : ev === "newroom" ? P("room", "int", "Room number") : ev === "shot" ? P("by", "ref", "Shot") : ev === "hear" ? P("by", "ref", "Noise from") : (obEvent(ev) || {on:ev}).on === "frame" ? P("delta", "float", "Delta seconds") : isFn(ev) ? (fnOf(cfg, ev) || {ins:[]}).ins.map(p => Object.assign(P(p.id, p.type, p.name), {arg:true})) : []);
const isWired = (g, k) => !!g.rules[k] && g.rules[k].wires.some(w => w.startsWith("ev.out>"));
/* The functions that one event starts. Space and F are events as well as keys. */
const listeners = (g, ev) => funcsOf(g.cfg).filter(f => (f.on === ev || !f.up && (ev === "action" ? f.key === " " : ev === "fire" && f.key === "f")) && isWired(g, f.id));
const ownKey = f => !!f.key && (f.up || f.key !== " " && f.key !== "f");   // a key that no event stands for
const isUsed = (g, ev) => isWired(g, ev) || !isFn(ev) && listeners(g, ev).length > 0;
const busyRules = g => EVENTS.concat(obKeys(g.cfg)).filter(ev => isUsed(g, ev)).concat(funcsOf(g.cfg).filter(f => ownKey(f) && isWired(g, f.id)).map(f => f.id));
const act = (title, does, run, extra) => Object.assign({title, does, kind:"action", col:3, ins:[IN], outs:[OUT], run}, extra);
const getter = (title, type, key, does) => ({title, kind:"get", key, col:1, info:does, ins:[], outs:[P("v", type, "Value")]});
const amount = (type, label) => Object.assign(P("n", type, label), {opt:true});
/* Target pins say which object, or which component, a block works on. */
const TIP = {
  object:"Wire in an actor, such as the Touched pin on the event, or Player.",
  Health:"Wire Get Player Character into Get Component by Class, choose Health, and wire that in here.",
  Movement:"Wire an actor into Get Component by Class, choose Character Movement or Projectile Movement, and wire that in here.",
  flies:"Wire in an actor that has Projectile Movement, such as the New actor pin on Spawn Actor from Class, or Self."
};
/* What the sound menus list. SFX, LOOPS and TUNES, in the Sound section, say what each one sounds like. */
const SOUND_OPS = {coin:"coin", laser:"laser", hit:"hit", power:"power-up", door:"door", alarm:"alarm", low:"low thud", jump:"jump", boom:"explosion", whoosh:"whoosh", step:"footstep", heal:"heal", magic:"magic", growl:"growl", click:"click", win:"win fanfare", lose:"sad ending"};
const LOOP_OPS = {engine:"engine", fire:"crackling fire", heart:"heartbeat", wind:"wind", hum:"machine hum", clock:"ticking clock", off:"off"}, MIX_OPS = {fast:"speed", loud:"volume"};
const target = want => Object.assign(P("t", "ref", want === "object" || want === "flies" ? "Target actor" : want ? `Target ${want}` : "Target component"), {tip:TIP[want] || TIP.Movement});
function theComp(read, halt, want, title, also) {   // also: another component that will do
  const c = read("t");
  if (!c) halt("t", `${title} was given nothing, because that actor has no such component. In a real game this is an error. Check with "Is Valid" first, or choose an actor that has one.`);
  if (c.kind === "actor") halt("t", `${title} works on a component, but it was given the whole ${c.label}. Use Get Component by Class${want ? `, set to ${COMP[want]},` : ""} and wire its answer in here.`);
  if (want && c.name !== want && c.name !== also) halt("t", c.name === "Projectile" ? `This is the ${c.label}. A projectile only flies, so ${title} does not work on it.` : `This is the ${c.label}. ${want === "Health" ? "HP is kept in the Health component" : "Speed is kept in the movement component"}, so choose ${COMP[want]} on Get Component by Class.`);
  return c;
}
function theObject(read, halt, title) {
  const o = read("t");
  if (!o) halt("t", `${title} was given nothing, so it does not know which actor to work on.`);
  if (o.kind === "comp") halt("t", `${title} works on a whole actor, but it was given only the ${o.label}. Wire in the actor itself.`);
  return o;
}
function theOther(read, halt, title, todo) {   // the second object that some blocks need, on pin b
  const b = read("b"); if (!b) halt("b", `${title} was given nothing to ${todo}.`); if (b.kind === "comp") halt("b", `${title} needs a whole actor here, but it was given only the ${b.label}. Wire in the actor itself.`); return b;
}
const beside = (id, type, label, def, min, max, step) => Object.assign(P(id, type, label), {opt:true, num:{def, min, max, step}});   // a number typed beside its pin
const AT = () => [beside("x", "float", "X", 6, 0, MAX_COLS, .5), beside("y", "float", "Y", 4, 0, MAX_ROWS, .5)];
const where = o => `X ${show(Math.round(o.x / SQ * 10) / 10)}, Y ${show(Math.round(o.y / SQ * 10) / 10)}`, sized = v => Math.max(.5, Math.min(4, v));
function theHarm(read, halt, title) {
  const c = read("t"); if (c && c.kind === "comp" && c.name === "Damage") return c.owner;   // the component itself will do, too
  const o = theObject(() => c, halt, title); if (o.damage == null) halt("t", `${title} needs an actor that has a Damage component. The ${o.label} has none.${o.own ? " You can add one to it in Classes." : ""}`);
  return o;
}
/* Each function makes its own Call block, stored in rules as "call:fn7", or just "call" for the first one. A function may call another,
   but not one that is still running, because then neither of them could finish. */
const openKey = (id, me) => me ? id + "#" + me.uid : id;   // two crates can both be running Break at once, but one crate cannot run it twice
/* The object that runs a function of its own: whatever is wired into Target, or else the object that this rule belongs to. */
function whoRuns(f, w, x) {
  const name = kindName(w.cfg, f.of), me = x.wired("self") ? x.give("self") : w.self;
  if (!x.wired("self") && (!me || me.k !== f.of)) x.halt("self", `${f.name} belongs to the ${name}, and there can be several of them. Wire one into this pin, so the game knows which one should run it. Find Nearest Actor and For Each Loop can both find one.`);
  if (!me) x.halt("self", `${f.name} was given nothing, so there is no ${name} to run it. Check with "Is Valid" first.`);
  if (me.kind === "comp") x.halt("self", `${f.name} runs on a whole ${name}, but it was given only the ${me.label}. Wire in the actor itself.`);
  if (me.k !== f.of) x.halt("self", `This is the ${me.label}, which has no function called ${f.name}. That one belongs to the ${name}.`);
  return me;
}
function callBlock(f, cfg) {
  return act("Call " + f.name, f.of ? `Tells one ${kindName(cfg, f.of)} to run ${f.name}. In its own events, an empty target means Self` : `Runs the nodes in ${f.name}`, (w, read, x) => {
    const name = id => ruleName(w.game.cfg, id.split("#")[0]), me = f.of ? whoRuns(f, w, x) : null, key = openKey(f.id, me), at = w.open.indexOf(key), give = {};
    f.ins.forEach(p => {
      const pid = callPin(p), v = give[p.id] = p.type === "ref" && !x.wired(pid) ? w.player : x.give(pid);
      if (p.type === "ref" && v && v.kind === "comp") x.halt(pid, `${p.name} hands over a whole actor, but it was given only the ${v.label}. Wire in the actor itself.`);
    });
    if (at === w.open.length - 1 && at >= 0) x.halt("", `${f.name} is calling itself from the inside, so it would never finish. Take this node out, or call ${f.name} from another event.`);
    if (at >= 0) x.halt("", `These functions call each other in a circle, so they would never finish: ${w.open.slice(at).concat(key).map(name).join(", then ")}. Take one of the calls out.`);
    const was = w.given, self = w.self; w.open.push(key); w.given = give; w.self = me; let res;
    try { res = runRule(w.game, f.id, w); if (res.err) throw Object.assign(res.err, {rule:res.err.rule || f.id}); } finally { w.open.pop(); w.given = was; w.self = self; }
    const told = f.ins.filter(p => p.type !== "ref" || x.wired(callPin(p))).map(p => `${p.name} = ${show(give[p.id])}`);
    return `${f.name} ran${me ? ` on the ${me.label}` : ""}${told.length ? " with " + listed(told) : ""}.`;
  }, {ins:[IN, ...(f.of ? [Object.assign(P("self", "ref", `Target ${kindName(cfg, f.of)}`), {opt:true})] : []), ...f.ins.map(p => Object.assign(P(callPin(p), p.type, p.name), {opt:true}, p.type === "ref" ? {} : p.type === "int" || p.type === "float" ? {num:{def:p.val, min:-1000, max:1000, ...(p.type === "float" ? {step:.1} : {})}} : {typed:p.val}))], help:"func", fn:f.id});
}
const listed = a => a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`;
const spawner = (k, word) => act("Spawn " + word, "Adds one at a random spot", (w, read, x) => {
  if (crowded(w)) return "There are already 60 actors in the game, so nothing more was added.";
  x.out(spawn(w, k)); w.spawned++; return `One ${LABEL[k].toLowerCase()} appears.`;
}, {outs:[OUT, P("made", "ref", "New " + k)], help:"spawn"});
/* ---- lists ----
   Their pins take on the type of whatever list is wired in, or of the item, as Unreal's array nodes do. See adapt(). */
const NOT_A_LIST = {int:"This pin needs a whole array, but it was given one number. Count Actors of Class only says how many there are. Get All Actors of Class gives you the actors themselves, and then Get Array Item picks one of them.", ref:"This pin needs an array, but it was given one actor. Get All Actors of Class makes an array of actors."};
const itemPin = (id, e, label) => Object.assign(P(id, e, label), e === "ref" ? {tip:TIP.object} : {opt:true}, e === "int" ? {num:{def:1, min:-1000, max:1000}} : e === "string" ? {typed:""} : {});
const listPin = () => Object.assign(P("l", "refs", "List"), {no:NOT_A_LIST});
function noItem(l, i, halt) {
  if (!l.length) halt("i", "This array is empty, so there is no item to find. Check that its Length is greater than 0 first.");
  if (i < 0 || i >= l.length) halt("i", `This array has ${l.length === 1 ? "1 item, at index 0" : `${l.length} items, at index 0 to ${l.length - 1}`}. There is nothing at index ${show(i)}, so a real game would stop here with an error.`);
}
const listy = (title, does, from, ins, out, extra) => Object.assign({title, does, kind:"getp", col:2, wild:true, many:true, ins:[listPin(), ...ins], outs:[out], from, help:"index"}, extra);   // gives: whether the answer is one item, or another list
const theItem = (read, x, halt) => { const v = x.give("x"); if (v === undefined) return read("x"); if (v && v.kind === "comp") halt("x", `This array holds whole actors, but it was given only the ${v.label}. Wire in the actor itself.`); return v; };
const KEEP = (w, r) => ({touched:w.touched, by:w.by, self:w.self, given:w.given, made:{...r.made}, item:{...r.item}});   // what a parked signal has to remember
const MANY = {coin:"coins", enemy:"enemies", medkit:"medkits", key:"keys", door:"doors", wall:"walls", shot:"shots", exit:"exits", zone:"trigger boxes"};
const KIND_OPS = {enemy:"enemy", coin:"coin", medkit:"medkit", key:"key", door:"door", wall:"wall", shot:"shot", exit:"exit", zone:"trigger box"};
const MAX_SEQUENCE_PINS = 24;
const sequenceCount = v => Number.isInteger(v) ? Math.max(3, Math.min(MAX_SEQUENCE_PINS,v)) : 3;
const sequencePins = count => Array.from({length:sequenceCount(count)},(_,i)=>P('then'+i,'exec','Then '+i));
const BLOCKS = {
  sequence:{title:'Sequence', does:'Runs connected outputs from top to bottom. Empty outputs are skipped.', kind:'sequence', help:'exec', col:2, ins:[IN], outs:sequencePins(3)},
  score:getter("Get Score", "int", "score", "The game's own score. No target needed."), left:getter("Get Coins Left", "int", "left", "How many coins are still in the game."), time:getter("Get Game Time in Seconds", "int", "time", "How long this game has been running."),
  player:getter("Get Player Character", "ref", "player", "A reference to the player."),
  self:Object.assign(getter("Self", "ref", "self", "The actor that this event is running on."), {help:"self"}),
  hp:{title:"Get HP", does:"Reads HP from a Health component", kind:"getp", help:"get", col:2, ins:[target("Health")], outs:[P("v","int","HP")], from:(read, halt) => theComp(read, halt, "Health", "Get HP").hp},
  getspeed:{title:"Get Max Speed", does:"Reads how fast the target can move", kind:"getp", help:"get", col:2, ins:[target("Movement")], outs:[P("v","float","Speed")], from:(read, halt) => Math.round(theComp(read, halt, "Movement", "Get Max Speed", "Projectile").speed * 100) / 100},
  all:{title:"Get All Actors of Class", does:"An array of every one in the room", kind:"all", help:"list", col:1, ops:MANY, plain:true, ins:[], outs:[P("v","refs","List")]},
  rooms:{title:"Get All Rooms", does:"An array of every room number", kind:"getp", help:"room", col:1, ins:[], outs:[P("v","ints","List")], from:(read, halt, w) => Array.from({length:Math.max(1, (w.cfg.rooms || []).length)}, (_, i) => i + 1)},
  len:listy("Length", "How many items the array holds", read => read("l").length, [], P("v","int","Length")),
  item:listy("Get Array Item", "Reads the item at one index. The first is 0", (read, halt, w, x) => { const l = read("l"), i = x.at("i"); noItem(l, i, halt); return l[i]; }, [beside("i","int","Index",0,0,99)], P("v","ref","Item"), {gives:"item"}),
  pick:listy("Random Array Item", "Picks one item by chance", (read, halt, w) => { const l = read("l"); if (!l.length) halt("l", "This array is empty, so there is nothing to pick from. Check that its Length is greater than 0 first."); return l[Math.floor((w.dice ? w.dice() : Math.random()) * l.length)]; }, [], P("v","ref","Item"), {gives:"item", help:"pick"}),
  without:listy("Array Without Item", "A copy of the array with one item left out", (read, halt, w, x) => { const l = read("l"), o = theItem(read, x, halt); return l.filter(y => y !== o); }, [P("x","ref","Leave out")], P("v","refs","New array"), {gives:"list", help:"pick"}),
  inlist:listy("Contains Item", "True if the array holds this item", (read, halt, w, x) => { const l = read("l"); return l.includes(theItem(read, x, halt)); }, [P("x","ref","Item")], P("v","bool","Answer"), {help:"change"}),
  find:listy("Find Item", "The index of an item, or \u22121 if it is not there", (read, halt, w, x) => { const l = read("l"); return l.indexOf(theItem(read, x, halt)); }, [P("x","ref","Item")], P("v","int","Index")),
  cmp:{title:"Compare", does:"Asks a question about two values", kind:"cmp", wild:true, col:2, ops:OPS, num:{def:0, pin:"n"}, ins:[P("a","int","Number"), amount("int","Compare with")], outs:[P("v","bool","Answer")]},
  logic:{title:"AND, OR Boolean", does:"Joins two yes or no answers", kind:"logic", help:"logic", col:2, ops:{and:"both are true", or:"at least one is true"}, plain:true, ins:[P("a","bool","First"), P("b","bool","Second")], outs:[P("v","bool","Answer")]},
  not:{title:"NOT Boolean", does:"Swaps true and false", kind:"logic", help:"logic", col:2, ins:[P("a","bool","Boolean")], outs:[P("v","bool","Opposite")]},
  rand:{title:"Random Integer in Range", does:"Picks a whole number from 1 to this one", kind:"rand", help:"random", col:1, num:{def:6, min:1, max:1000, pin:"n"}, ins:[amount("int","Highest")], outs:[P("v","int","Number")]},
  join:{title:"Append", does:"Puts a value after some text", kind:"join", help:"join", wild:true, col:2, text:"Score: ", pin:"n", ins:[P("a","string","Value"), amount("string","Text before it")], outs:[P("v","string","Text")]},
  dist:{title:"Get Distance To", does:"Squares from one actor to another", kind:"getp", help:"position", col:2, ins:[Object.assign(P("t","ref","From actor"), {tip:TIP.object}), Object.assign(P("b","ref","To actor"), {tip:TIP.object})], outs:[P("v","float","Distance")],
    from:(read, halt) => { const a = theObject(read, halt, "Get Distance To"), b = read("b"); if (!b) halt("b", "Get Distance To was given nothing to measure to."); if (b.kind === "comp") halt("b", `Get Distance To measures to a whole actor, but it was given only the ${b.label}.`); return Math.round(Math.hypot(a.x - b.x, a.y - b.y) / SQ * 100) / 100; }},
  getpos:{title:"Get Actor Location", does:"Where an actor is, in squares", kind:"getp", help:"position", col:2, ins:[target("object")], outs:[P("x","float","X"), P("y","float","Y")], from:(read, halt, w, x) => Math.round(theObject(read, halt, "Get Actor Location")[x.pid] / SQ * 100) / 100},
  getdmg:{title:"Get Damage", does:"How much damage an actor carries", kind:"getp", help:"damage", col:2, ins:[target("object")], outs:[P("v","int","Damage")], from:(read, halt) => theHarm(read, halt, "Get Damage").damage},
  inside:{title:"Is Overlapping Trigger Box", does:"True while the target is in that trigger box", kind:"getp", help:"trigger", col:2, ops:{1:"trigger box 1", 2:"trigger box 2", 3:"trigger box 3", 4:"trigger box 4"}, plain:true, ins:[target("object")], outs:[P("v","bool","Answer")],
    from:(read, halt, w, x) => {
      const o = theObject(read, halt, "Is Overlapping Trigger Box"); if (!x.opt) halt("", "Choose which trigger box to check from the menu on this node.");
      if (+x.opt > (w.game ? w.game.cfg.boxes.length : 0)) halt("", `This game has no trigger box ${x.opt}. Add one in Level.`);
      const b = w.things.find(t => t.k === "zone" && t.no === +x.opt); return !!b && b.comps.Collider.on && inBox(b, o);
    }},
  /* ---- time ---- */
  wait:{title:"Delay", does:"Waits, then lets the signal carry on", kind:"wait", col:2, num:{def:1, min:0, max:60, step:.1, pin:"n"}, ins:[IN, amount("float","Seconds")], outs:[OUT], keep:KEEP},
  once:{title:"Do Once", does:"Lets one signal through, then no more", kind:"once", col:2, ins:[IN], outs:[OUT]},
  switch:{title:"Switch on Int", does:"One route for each number", kind:"switch", col:2, ins:[IN, Object.assign(P("v","int","Number"), {no:{enum:"This Switch works on numbers. An Enum has a Switch of its own, with one route for each name. Look under Your variables."}})], outs:[P("r1","exec","1"), P("r2","exec","2"), P("r3","exec","3"), P("r4","exec","4"), P("other","exec","Anything else")], which:v => v >= 1 && v <= 4 ? "r" + v : "other"},
  /* ---- fighting ---- */
  shoot:act("Spawn Projectile", "Fires a shot from the target. New Shot is a reference to it", (w, read, x) => {
    const o = theObject(read, x.halt, "Spawn Projectile"); if (!x.opt) x.halt("", "Choose which way to fire from the menu on this node.");
    if (w.things.filter(t => t.k === "shot").length >= 40) return "There are already 40 shots in the air, so nothing was fired.";
    const to = x.opt === "aim" ? read("b") : null, aim = to && (to.owner || to); if (aim === o) x.halt("b", `The ${low(o)} is aiming at itself. Wire a different actor into Aim at.`);
    const l = aim ? Math.hypot(aim.x - o.x, aim.y - o.y) || 1 : 1, a = Math.atan2(aim ? (aim.y - o.y) / l : o.fy, aim ? (aim.x - o.x) / l : o.fx) + x.at("turn") * Math.PI / 180, s = thing("shot", o.x, o.y);
    if (o.own && aim) { o.fx = (aim.x - o.x) / l; o.fy = (aim.y - o.y) / l; }   // it turns to look at what it fires at
    Object.assign(s, {fx:Math.cos(a), fy:Math.sin(a), life:4, from:o, damage:x.at("damage")}); s.comps.Movement.speed = Math.max(1, Math.min(20, x.at("speed")));
    w.things.push(s); if (o === w.player) w.fired++; x.out(s); return `A shot leaves the ${low(o)}.${x.opt === "aim" && !aim ? " There was nothing to aim at, so it flies the way the " + low(o) + " faces." : ""}`;
  }, {ins:[IN, target("object"), Object.assign(P("b","ref","Aim at"), {tip:"Find Nearest Actor is a good way to find something to aim at. To fire straight ahead, choose \"the way it faces\"."}), beside("speed","float","Speed",9,1,20,.5), beside("damage","int","Damage",10,0,1000), beside("turn","float","Turn",0,-180,180,5)], outs:[OUT, P("made","ref","New Shot")], ops:{face:"the way it faces", aim:"at the Aim at actor"}, pre:"face", plain:true, big:true, help:"shot"}),
  push:act("Launch Character", "Shoves the target a short way", (w, read, x) => {
    const o = theObject(read, x.halt, "Launch Character"); if (!x.opt) x.halt("", "Choose which way to push from the menu on this node.");
    if (o.k === "wall" || o.k === "door") return `The ${low(o)} is fixed in place, so it does not move.`;
    const e = x.opt === "face" ? null : read("b"), b = e && (e.owner || e); if (b === o) x.halt("b", `The ${low(o)} cannot be pushed away from itself. Wire a different actor into Other actor.`);
    let a = o.fx, c = o.fy; if (b) { const l = Math.hypot(o.x - b.x, o.y - b.y) || 1, s = x.opt === "away" ? 1 : -1; a = (o.x - b.x) / l * s; c = (o.y - b.y) / l * s; }
    const v = Math.max(-8, Math.min(8, x.num)) * SQ * 7; o.kx = a * v; o.ky = c * v; w.pushed = (w.pushed || 0) + 1; return `The ${low(o)} is pushed ${show(Math.max(-8, Math.min(8, x.num)))} squares.`;
  }, {num:{def:2, min:0, max:8, step:.5, pin:"n"}, ins:[IN, target("object"), Object.assign(P("b","ref","Other actor"), {tip:"This is what the target is pushed away from or towards. To push it the way it faces, choose that from the menu."}), amount("float","Squares")], ops:{face:"the way it faces", away:"away from the other actor", to:"towards the other actor"}, pre:"face", plain:true, help:"push"}),
  /* ---- finding things ---- */
  near:{title:"Find Nearest Actor", does:"The one that is closest to the target", kind:"getp", help:"search", col:2, ops:KIND_OPS, pre:"enemy", plain:true, ins:[target("object")], outs:[P("v","ref","Nearest")],
    from:(read, halt, w, x) => { const o = theObject(read, halt, "Find Nearest Actor"); if (!x.opt) halt("", "Choose what to look for from the menu on this node."); return w.things.filter(t => t.k === x.opt && t !== o && !t.spent).sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y))[0] || null; }},
  getob:{title:"Get Actor of Class", does:"A reference to the first one in the room", kind:"getp", help:"ref", col:1, ops:KIND_OPS, pre:"enemy", plain:true, ins:[], outs:[P("v","ref","Actor")],
    from:(read, halt, w, x) => { if (!x.opt) halt("", "Choose what to look for from the menu on this node."); return w.things.find(t => t.k === x.opt && !t.spent) || null; }},
  count:{title:"Count Actors of Class", does:"How many of this class are in the room now", kind:"getp", help:"list", col:1, ops:MANY, pre:"enemy", plain:true, ins:[], outs:[P("v","int","How many")], from:(read, halt, w, x) => { if (!x.opt) halt("", "Choose what to count from the menu on this node."); return w.things.filter(t => t.k === x.opt && !t.spent).length; }},
  /* ---- the level ---- */
  room:getter("Get Current Room", "int", "room", "The number of the room the player is in."),
  goroom:act("Open Level", "Loads a room from the start", (w, read, x) => {
    const all = Math.max(1, (w.cfg.rooms || []).length); if (x.num < 1 || x.num > all) x.halt(x.wired("n") ? "n" : "", `There is no room ${show(x.num)}. ${all === 1 ? "This game only has room 1. Draw another in Level." : `This game has rooms 1 to ${all}. To stop at the last one, compare Get Current Room with ${all} first.`}`);
    enterRoom(w, x.num); w.moves = (w.moves || 0) + 1; return `Room ${x.num} is loaded.`;
  }, {num:{def:2, min:1, max:MAX_ROOMS, pin:"n"}, ins:[IN, amount("int","Room")], help:"room"}),
  spawnat:act("Spawn Actor from Class", "Makes a new actor from a class", (w, read, x) => {
    if (!x.opt) x.halt("", "Choose what to spawn from the menu on this node."); if (crowded(w) || w.things.length > 170) return "There are already 60 actors in the game, so nothing more was added.";
    const b = x.wired("b") ? read("b") : null, at = b && (b.owner || b); if (x.wired("b") && !at) x.halt("b", "Spawn Actor from Class was given nothing here, so it does not know where to put the new actor.");
    const by = at || w.self || w.player, t = thing(x.opt, 0, 0, w.cfg), shot = x.opt === "shot"; if (shot && w.things.filter(o => o.k === "shot").length >= 40) return "There are already 40 shots in the air, so nothing more was added.";
    if (at || shot || t.fly || t.mind === "ahead") [t.fx, t.fy] = facing(by); if (shot) t.life = 4; if (shot || t.fly) { t.from = by; if (by === w.player) w.fired++; }   // it faces the way its maker faces
    if (x.wired("turn")) turnTo(t, read("turn"));
    if (at) { t.x = at.x; t.y = at.y; } else setSpot(w, t, x.at("x"), x.at("y")); addThing(w, t); x.out(t); w.spawned++; return `${/^[aeiou]/i.test(t.label) ? "An" : "A"} ${low(t)} appears at ${at ? `the ${low(at)}` : where(t)}.`;
  }, {ins:[IN, ...AT(), Object.assign(P("b","ref","At actor"), {opt:true, tip:"Wire in Get Player Character, or Self. The new actor then appears there and faces the same way, and X and Y are not used."}), Object.assign(P("turn","float","Rotation"), {opt:true, tip:"The way it faces, in degrees. 0 is right, 90 is down, 180 is left and 270 is up. Leave it empty to face the same way as its spawner."})], outs:[OUT, P("made","ref","New actor")], ops:{coin:"coin", medkit:"medkit", key:"key", enemy:"enemy", wall:"wall", door:"door", shot:"shot", exit:"exit"}, pre:"coin", plain:true, big:true, help:"spawn"}),
  /* ---- direction ---- */
  vel:act("Set Velocity", "Sends a projectile off in a direction, at a speed", (w, read, x) => {
    const g = read("t"), o = g && g.kind === "comp" && g.owner.comps.Projectile === g ? g.owner : theObject(() => g, x.halt, "Set Velocity"), c = o.comps.Projectile; if (!x.opt) x.halt("", "Choose a direction from the menu on this node.");
    if (!c) x.halt("t", `Set Velocity works on an actor that has Projectile Movement. The ${low(o)} has none.${o.own ? " You can add it in Classes." : o.k === "player" || o.k === "enemy" ? " To shove it, use Launch Character." : ""}`);
    const e = ["at","away","same"].includes(x.opt) ? theOther(read, x.halt, "Set Velocity", x.opt === "same" ? "copy the direction of" : "aim at") : null; if (e === o) x.halt("b", `The ${low(o)} cannot aim at itself. Wire a different actor into Other actor.`);
    if (x.opt === "face") o.sent = true; else turnTo(o, x.opt === "angle" ? x.at("angle") : x.opt === "same" ? turnOf(e) : Math.atan2(e.y - o.y, e.x - o.x) * 180 / Math.PI + (x.opt === "away" ? 180 : 0));
    c.speed = Math.max(0, Math.min(20, x.at("speed"))); return `The ${low(o)} now flies at speed ${show(c.speed)}, facing ${show(turnOf(o))} degrees.`;
  }, {ins:[IN, target("flies"), Object.assign(P("b","ref","Other actor"), {tip:"Only the choices about the other actor use this."}), beside("speed","float","Speed",9,0,20,.5), beside("angle","float","Angle",0,-360,360,5)], ops:{face:"the way it faces", same:"the way the other actor faces", at:"towards the other actor", away:"away from the other actor", angle:"at the angle"}, pre:"face", plain:true, big:true, help:"shot"}),
  getrot:{title:"Get Actor Rotation", does:"The way it faces. 0 is right, 90 is down", kind:"getp", help:"position", col:2, ins:[target("object")], outs:[P("v","float","Rotation")], from:(read, halt) => turnOf(theObject(read, halt, "Get Actor Rotation"))},
  setrot:act("Set Actor Rotation", "Turns the target. 0 is right, 90 is down", (w, read, x) => { const o = theObject(read, x.halt, "Set Actor Rotation"); turnTo(o, x.num); return `The ${low(o)} now faces ${show(turnOf(o))} degrees.`; }, {num:{def:0, min:-360, max:360, step:5, pin:"n"}, ins:[IN, target("object"), amount("float","Rotation")], help:"position"}),
  lookrot:{title:"Find Look at Rotation", does:"The rotation that points at another actor", kind:"getp", help:"position", col:2, ins:[Object.assign(target("object"), {label:"From actor"}), P("b","ref","To actor")], outs:[P("v","float","Rotation")], from:(read, halt) => { const a = theObject(read, halt, "Find Look at Rotation"), b = theOther(read, halt, "Find Look at Rotation", "point at"); return turnOf({fx:b.x - a.x, fy:b.y - a.y}); }},
  /* ---- feedback for the player ---- */
  tint:act("Set Material", "Paints the target in a colour", (w, read, x) => { const o = theObject(read, x.halt, "Set Material"); if (!x.opt) x.halt("", "Choose a colour from the menu on this node."); o.tint = x.opt === "none" ? o.paint || null : x.opt; return `The ${low(o)} is ${x.opt === "none" ? "back to its own colour" : "now " + colourName(w.cfg, x.opt)}.`; },
    {ins:[IN, target("object")], ops:{red:"red", orange:"orange", yellow:"yellow", green:"green", blue:"blue", purple:"purple", white:"white", none:"its own colour"}, pre:"red", plain:true, help:"feel"}),
  anim:act("Play Animation", "Starts one that you made for the target", (w, read, x) => {
    const o = theObject(read, x.halt, "Play Animation"); if (!allAnims(w.cfg).length) x.halt("", "There is nothing to play yet. Open one of your classes, select Animations and make one."); if (!x.opt) x.halt("", "Choose an animation from the menu on this node.");
    const a = animOf(w.cfg, x.opt), of = x.opt.slice(0, 3); if (o.k !== of) x.halt("t", `${a.name} belongs to the ${kindName(w.cfg, of)}, but the target is the ${low(o)}. An animation only works on the class it was made for.`);
    if (!Object.keys(a.keys).length) x.halt("", `${a.name} has no keys yet, so nothing would move. Open the ${kindName(w.cfg, of)}, select Animations and add some.`); o.anim = {id:a.id, at:w.clock || 0}; return `The ${low(o)} plays ${a.name}. ${{loop:"It goes on until Stop Animation.", stay:"It stays like that at the end.", back:`It takes ${show(a.len)} ${a.len === 1 ? "second" : "seconds"}.`}[a.end]}`;
  }, {ins:[IN, target("object")], ops:{}, plain:true, help:"anim"}),
  animoff:act("Stop Animation", "The target goes back to how it usually looks", (w, read, x) => { const o = theObject(read, x.halt, "Stop Animation"), was = o.anim; if (o.own) o.anim = null; return was ? `The ${low(o)} stops, and goes back to how it usually looks.` : `The ${low(o)} was not playing one.`; }, {ins:[IN, target("object")], help:"anim"}),
  say:act("Show Speech Bubble", "Shows text above the target", (w, read, x) => { const o = theObject(read, x.halt, "Show Speech Bubble"); o.say = x.text; o.sayT = 2.5; return `The ${low(o)} says ${show(x.text)}.`; }, {text:"Hello!", pin:"n", ins:[IN, target("object"), Object.assign(amount("string","Text"), {fix:" Send it through Append first, which turns any value into text."})], help:"feel"}),
  sound:act("Play Sound 2D", "Plays one short sound", (w, read, x) => { if (!x.opt) x.halt("", "Choose a sound from the menu on this node."); if (w.heard.length < 6) w.heard.push(x.opt); return `The ${soundName(w.cfg, x.opt)} sound plays.`; }, {ins:[IN], ops:SOUND_OPS, pre:"coin", plain:true, help:"sound"}),
  soundat:act("Play Sound at Location", "Louder when the player is near", (w, read, x) => {
    const o = theObject(read, x.halt, "Play Sound at Location"); if (!x.opt) x.halt("", "Choose a sound from the menu on this node."); if (w.heard.length < 6) w.heard.push({n:x.opt, x:o.x, y:o.y});
    const d = Math.round(Math.hypot(o.x - w.player.x, o.y - w.player.y) / SQ * 10) / 10; return `The ${soundName(w.cfg, x.opt)} sound plays at the ${low(o)}, ${show(d)} squares from the player.`;
  }, {ins:[IN, target("object")], ops:SOUND_OPS, pre:"alarm", plain:true, help:"sound"}),
  pitched:act("Play Sound with Pitch", "Pitch 1 is normal, and 2 is higher", (w, read, x) => {
    if (!x.opt) x.halt("", "Choose a sound from the menu on this node."); const rate = Math.max(.25, Math.min(4, x.at("pitch"))), loud = Math.max(0, Math.min(1, x.at("loud"))); if (w.heard.length < 6) w.heard.push({n:x.opt, rate, loud});
    return `The ${soundName(w.cfg, x.opt)} sound plays with pitch ${show(Math.round(rate * 100) / 100)} and volume ${show(Math.round(loud * 100) / 100)}.`;
  }, {ins:[IN, beside("pitch","float","Pitch",1,.25,4,.05), beside("loud","float","Volume",1,0,1,.1)], ops:SOUND_OPS, pre:"coin", plain:true, help:"sound"}),
  looped:act("Spawn Sound Attached", "Loops a sound on the target, until you turn it off", (w, read, x) => {
    const o = theObject(read, x.halt, "Spawn Sound Attached"); if (!x.opt) x.halt("", "Choose a sound from the menu on this node."); o.loop = x.opt === "off" ? null : x.opt; return o.loop ? `The ${LOOP_OPS[x.opt]} sound goes on and on, from the ${low(o)}.` : `The ${low(o)} goes quiet.`;
  }, {ins:[IN, target("object")], ops:LOOP_OPS, pre:"engine", plain:true, help:"sound"}),
  noise:act("Make Noise", "Tells every enemy inside the ring", (w, read, x) => {
    const o = theObject(read, x.halt, "Make Noise"), r = Math.max(0, Math.min(15, x.num)), near = w.things.filter(t => t !== o && t.k === "enemy" && Math.hypot(t.x - o.x, t.y - o.y) <= r * SQ).length; if (w.noises.length < 6) { w.noises.push({x:o.x, y:o.y, r, from:o}); w.effects.push({k:"noise", x:o.x, y:o.y, size:r}); }
    return `A noise from the ${low(o)} reaches ${show(r)} squares. ${near === 1 ? "1 enemy is" : near + " enemies are"} close enough to hear it.`;
  }, {num:{def:4, min:0, max:15, step:.5, pin:"n"}, ins:[IN, target("object"), amount("float","Squares")], help:"noise"}),
  shake:act("Start Camera Shake", "1 is small, 5 is very big", (w, read, x) => { w.shook = Math.max(0, Math.min(5, x.num)); return `The camera shakes with strength ${show(w.shook)}.`; }, {num:{def:2, min:0, max:5, step:.5, pin:"n"}, ins:[IN, amount("float","Strength")], help:"feel"}),
  /* ---- looking around ---- */
  see:{title:"Line of Sight To", does:"True if no wall is in the way", kind:"getp", help:"sight", col:2, ins:[Object.assign(P("t","ref","From actor"), {tip:TIP.object}), Object.assign(P("b","ref","To actor"), {tip:TIP.object}), beside("n","float","Within squares",5,.5,14,.5)], outs:[P("v","bool","Answer")],
    from:(read, halt, w, x) => { const a = theObject(read, halt, "Line of Sight To"), b = theOther(read, halt, "Line of Sight To", "look for"); return a === b || Math.hypot(a.x - b.x, a.y - b.y) <= x.at("n") * SQ && clearWay({solid:w.things.filter(solid)}, a, b, 1); }},
  trace:{title:"Line Trace", does:"The first thing in front of the target", kind:"getp", help:"sight", col:2, ins:[target("object"), beside("n","float","Squares",5,.5,14,.5)], outs:[P("v","ref","First thing there")], from:(read, halt, w, x) => firstAhead(w, theObject(read, halt, "Line Trace"), x.at("n") * SQ)},
  isa:{title:"Is of Class", does:"True if the actor was made from this class", kind:"getp", help:"sight", col:2, ops:{player:"player", enemy:"enemy", coin:"coin", medkit:"medkit", key:"key", door:"door", wall:"wall", shot:"shot", exit:"exit", zone:"trigger box"}, pre:"enemy", plain:true, ins:[Object.assign(P("a","ref","Actor"), {tip:TIP.object})], outs:[P("v","bool","Answer")],
    from:(read, halt, w, x) => { const a = read("a"); if (!x.opt) halt("", "Choose a class from the menu on this node."); return !!a && (a.owner || a).k === x.opt; }},
  within:{title:"Sphere Overlap Actors", does:"Everything of one class that is close to the target", kind:"getp", help:"area", col:2, ops:MANY, pre:"enemy", plain:true, ins:[target("object"), beside("n","float","Squares",2,.5,14,.5)], outs:[P("v","refs","List")],
    from:(read, halt, w, x) => { const o = theObject(read, halt, "Sphere Overlap Actors"), d = t => Math.hypot(t.x - o.x, t.y - o.y); if (!x.opt) halt("", "Choose what to look for from the menu on this node."); return w.things.filter(t => t.k === x.opt && t !== o && !t.spent && d(t) <= x.at("n") * SQ).sort((a, b) => d(a) - d(b)); }},
  ahead:{title:"Get Location Ahead", does:"The place in front of the target", kind:"getp", help:"sight", col:2, ins:[target("object"), beside("n","float","Squares",1.5,0,14,.5)], outs:[P("x","float","X"), P("y","float","Y")],
    from:(read, halt, w, x) => { const o = theObject(read, halt, "Get Location Ahead"), [a, b] = facing(o), v = x.pid === "x" ? o.x + a * x.at("n") * SQ : o.y + b * x.at("n") * SQ; return Math.round(Math.max(0, Math.min(x.pid === "x" ? WIDE : DEEP, v / SQ)) * 100) / 100; }},
  held:{title:"Is Input Key Down", does:"True while the player holds it down", kind:"getp", help:"held", col:1, ops:Object.fromEntries(FN_KEYS.map(k => [k, keyName(k)])), pre:"e", plain:true, ins:[], outs:[P("v","bool","Answer")], from:(read, halt, w, x) => { if (!x.opt) halt("", "Choose a key from the menu on this node."); return !!w.keys && w.keys.has(x.opt); }},
  chance:{title:"Random Bool with Weight", does:"True this often, at random", kind:"getp", help:"chance", col:1, ins:[beside("n","int","Percent",25,0,100,5)], outs:[P("v","bool","Answer")], from:(read, halt, w, x) => (w.dice ? w.dice() : Math.random()) * 100 < x.at("n"), say:v => `The answer is ${v} this time.`},
  choose:{title:"Select", does:"One number if true, another if false", kind:"getp", help:"chance", same:["a","b"], wild:true, col:2, ins:[P("c","bool","Condition"), beside("a","int","If true",10,-1000,1000), beside("b","int","If false",1,-1000,1000)], outs:[P("v","int","Answer")], from:(read, halt, w, x) => read("c") ? x.at("a") : x.at("b")},
  /* ---- time ---- */
  cool:{title:"Cooldown", does:"Lets a signal through, then makes the next one wait", kind:"cool", help:"cooldown", col:2, num:{def:1, min:.1, max:60, step:.1, pin:"n"}, ins:[IN, amount("float","Seconds")], outs:[P("go","exec","Ready"), P("no","exec","Not yet")]},
  glide:{title:"Move Actor To", does:"Slides the target to X and Y, then carries on", kind:"wait", help:"tween", col:2, num:{def:2, min:.1, max:60, step:.1, pin:"n"}, ins:[IN, target("object"), ...AT(), amount("float","Seconds")], outs:[OUT], keep:KEEP,
    go:(w, read, x) => {
      const o = theObject(read, x.halt, "Move Actor To"), to = {}; setSpot(w, to, x.at("x"), x.at("y")); o.heldBy = null; o.kx = o.ky = 0;
      o.gl = {x0:o.x, y0:o.y, x:to.x, y:to.y, at:w.clock || 0, secs:x.secs}; return `The ${low(o)} sets off for ${where(to)}. It takes ${show(x.secs)} ${x.secs === 1 ? "second" : "seconds"}, and then the signal carries on.`;
    }},
  slow:act("Set Global Time Dilation", "How fast time runs. 1 is normal, 0.3 is slow motion", (w, read, x) => { w.rate = Math.max(.1, Math.min(3, x.num)); return w.rate === 1 ? "The game runs at its normal speed." : `The whole game now runs at ${show(w.rate)} times its normal speed.`; }, {num:{def:.3, min:.1, max:3, step:.1, pin:"n"}, ins:[IN, amount("float","Speed")], help:"slowmo"}),
  /* ---- objects that belong together ---- */
  attach:act("Attach Actor to Actor", "The target is carried by the other actor", (w, read, x) => {
    const o = theObject(read, x.halt, "Attach Actor to Actor"), b = theOther(read, x.halt, "Attach Actor to Actor", "attach it to");
    if (["wall","door","exit","zone"].includes(o.k)) return `The ${low(o)} is fixed in place, so nothing can carry it.`;
    for (let q = b; q; q = q.heldBy) if (q === o) x.halt("b", q === b ? `The ${low(o)} cannot be attached to itself. Wire a different actor into To actor.` : `The ${low(b)} is already being carried by the ${low(o)}, so this would go round in a circle.`);
    o.heldBy = b; o.gl = null; o.kx = o.ky = 0; carry(w, o); return `The ${low(o)} is attached to the ${low(b)}, and goes wherever that goes.`;
  }, {ins:[IN, target("object"), Object.assign(P("b","ref","To actor"), {tip:"This is the actor that does the carrying, such as Player."})], help:"carry"}),
  letgo:act("Detach from Actor", "The target is no longer carried", (w, read, x) => {
    const o = theObject(read, x.halt, "Detach from Actor"), h = o.heldBy; if (!h) return `Nothing is carrying the ${low(o)}.`;
    o.heldBy = null; o.z = 0; if (o === w.player || w.things.some(s => s !== o && s !== h && solid(s) && Math.abs(s.x - o.x) < 30 * s.size && Math.abs(s.y - o.y) < 30 * s.size)) { o.x = h.x; o.y = h.y; }   // never left inside a wall
    return `The ${low(o)} is put down.`;
  }, {ins:[IN, target("object")], help:"carry"}),
  face:act("Look at Actor", "The target turns to face another actor", (w, read, x) => {
    const o = theObject(read, x.halt, "Look at Actor"), b = theOther(read, x.halt, "Look at Actor", "look at"), l = Math.hypot(b.x - o.x, b.y - o.y);
    if (!l) return `The ${low(o)} is already on the same spot as the ${low(b)}.`; o.fx = (b.x - o.x) / l; o.fy = (b.y - o.y) / l; o.turned = o.sent = true; return `The ${low(o)} turns to face the ${low(b)}.`;
  }, {ins:[IN, target("object"), Object.assign(P("b","ref","Look at"), {tip:TIP.object})], help:"carry"}),
  getown:{title:"Get Own Number", does:"The number that this actor keeps", kind:"getp", help:"instance", col:2, ins:[target("object")], outs:[P("v","int","Number")], from:(read, halt) => theObject(read, halt, "Get Own Number").tally || 0},
  setown:act("Set Own Number", "Every actor keeps a number of its own", (w, read, x) => { const o = theObject(read, x.halt, "Set Own Number"); if (!x.opt) x.halt("", "Choose from the menu on this node."); o.tally = cap(x.opt === "add" ? (o.tally || 0) + x.num : x.num); return `This ${low(o)} now holds ${show(o.tally)}. The others keep their own.`; },
    {num:{def:1, pin:"n"}, ins:[IN, target("object"), amount("int","Number")], ops:{to:"becomes", add:"goes up by"}, pre:"add", plain:true, help:"instance"}),
  /* ---- the story, and what is kept ---- */
  ask:{title:"Ask Player", does:"Stops the game and gives two answers", kind:"ask", help:"dialogue", col:2, big:true, text:"Buy a potion?", pin:"n", ins:[IN, Object.assign(amount("string","Question"), {fix:" Send it through Append first, which turns any value into text."}), Object.assign(P("a","string","First answer"), {opt:true, typed:"Yes"}), Object.assign(P("b","string","Second answer"), {opt:true, typed:"No"})], outs:[P("r1","exec","First answer"), P("r2","exec","Second answer")], keep:KEEP},
  keepnum:act("Save Game to Slot", "Keeps a number after the game is closed", (w, read, x) => {
    const k = String(x.give("name")).trim().slice(0, 40), s = w.saved = w.saved || {}; if (!k) x.halt("name", "Give this number a name, so that Load Game from Slot can find it again.");
    if (!has(s, k) && Object.keys(s).length >= 8) x.halt("name", "This game already keeps 8 numbers, which is the most it can. Use a name that is already there."); if (k === "__proto__") x.halt("name", "That name cannot be used. Choose another.");
    s[k] = x.num; w.wroteSave = true; return `${k} is saved as ${show(x.num)}.`;
  }, {num:{def:0, pin:"n"}, ins:[IN, Object.assign(P("name","string","Name"), {opt:true, typed:"Best"}), amount("int","Number")], help:"savefile"}),
  loadnum:{title:"Load Game from Slot", does:"Reads a saved number. 0 if there is none", kind:"getp", help:"savefile", col:1, ins:[Object.assign(P("name","string","Name"), {opt:true, typed:"Best"})], outs:[P("v","int","Number")], from:(read, halt, w, x) => { const k = String(x.give("name")).trim().slice(0, 40); return w.saved && has(w.saved, k) ? w.saved[k] : 0; }},
  /* ---- mood ---- */
  burst:act("Spawn System at Location", "A short effect on the target", (w, read, x) => { const o = theObject(read, x.halt, "Spawn System at Location"); if (!x.opt) x.halt("", "Choose an effect from the menu on this node."); if (w.effects && w.effects.length < 8) w.effects.push({k:x.opt, x:o.x, y:o.y, z:o.z, size:o.size}); const name = BLOCKS.burst.ops[x.opt]; return `${name[0].toUpperCase() + name.slice(1)} on the ${low(o)}.`; },
    {ins:[IN, target("object")], ops:{boom:"explosion", sparks:"sparks", smoke:"smoke", hearts:"hearts", stars:"stars", confetti:"confetti"}, pre:"boom", plain:true, help:"mood"}),
  music:act("Play Music", "Keeps playing until you change it", (w, read, x) => { if (!x.opt) x.halt("", "Choose some music from the menu on this node."); w.tune = x.opt === "off" ? null : x.opt; w.tuneStep=0; return slotTune(w.cfg,w.tune) ? tuneLabel(w.cfg,w.tune)+" starts." : w.tune ? `The ${BLOCKS.music.ops[x.opt]} music starts.` : "The music stops."; }, {ins:[IN], ops:{calm:"calm", action:"action", spooky:"spooky", boss:"boss fight", chase:"chase", puzzle:"puzzle", off:"off"}, pre:"action", plain:true, help:"mood"}),
  mix:act("Adjust Music", "1 is normal for both", (w, read, x) => {
    if (x.opt !== "loud" && x.opt !== "fast") x.halt("", "Choose speed or volume from the menu on this node."); const v = x.opt === "loud" ? w.tuneLoud = Math.max(0, Math.min(1, x.num)) : w.tuneFast = Math.max(.5, Math.min(2, x.num)); return `The ${MIX_OPS[x.opt]} of the music is now ${show(v)}.${w.tune ? "" : " There is no music playing yet."}`;
  }, {num:{def:1.5, min:0, max:2, step:.1, pin:"n"}, ins:[IN, amount("float","Value")], ops:MIX_OPS, pre:"fast", plain:true, help:"mood"}),
  light:act("Set Light Colour", "Changes how the level is lit", (w, read, x) => { if (!x.opt) x.halt("", "Choose a light from the menu on this node."); w.light = x.opt === "day" ? null : x.opt; return `The light is now: ${BLOCKS.light.ops[x.opt]}.`; }, {ins:[IN], ops:{day:"normal", dusk:"sunset", night:"night", torch:"dark, with a torch"}, pre:"torch", plain:true, help:"mood"}),
  cam:act("Set View Target with Blend", "In the 3D views only", (w, read, x) => {
    if (!x.opt) x.halt("", "Choose a view from the menu on this node."); if (x.opt !== "near") { w.cam = x.opt === "all" ? "all" : null; return x.opt === "all" ? "The camera shows the whole level." : "The camera goes back to the view in Settings."; }
    const b = theOther(read, x.halt, "Set View Target with Blend", "look at"); w.cam = b; return `The camera moves close to the ${low(b)}.`;
  }, {ins:[IN, Object.assign(P("b","ref","Look at"), {tip:"The close view needs to know what to look at. Wire in an actor, such as Player."})], ops:{near:"close to an actor", all:"the whole level", own:"as in Settings"}, pre:"near", plain:true, help:"mood"}),
  bar:act("Set Progress Bar", "Fills up as the value rises. Gone at 0", (w, read, x) => {
    const k = String(x.give("name")).trim().slice(0, 20) || "Bar", v = x.at("v"), top = Math.max(1, x.at("top")), s = w.bars = w.bars || {}; if (v <= 0) { delete s[k]; return `The ${k} bar is empty, so it goes away.`; }
    if (!has(s, k) && Object.keys(s).length >= 3) x.halt("name", "There are already 3 bars on the screen. Use a name that is already there."); s[k] = {v:Math.min(v, top), top}; return `The ${k} bar shows ${show(Math.min(v, top))} out of ${show(top)}.`;
  }, {ins:[IN, Object.assign(P("name","string","Name"), {opt:true, typed:"Boss"}), beside("v","int","Value",50,-1000,1000), beside("top","int","Out of",100,1,1000)], help:"mood"}),
  round:{title:"Round", does:"Turns a Float into a whole number", kind:"getp", help:"round", col:2, ops:{near:"to the nearest", down:"down", up:"up"}, plain:true, ins:[P("a","float","Number")], outs:[P("v","int","Whole number")],
    from:(read, halt, w, x) => { const a = read("a"); if (!x.opt) halt("", "Choose which way to round from the menu on this node."); return cap({near:Math.round, down:Math.floor, up:Math.ceil}[x.opt](a) + 0); }},
  keep:{title:"Clamp", does:"Keeps a number between two others", kind:"getp", help:"clamp", same:["a","lo","hi"], wild:true, col:2, ins:[P("a","int","Number"), beside("lo","int","Lowest",0,-1000,1000), beside("hi","int","Highest",100,-1000,1000)], outs:[P("v","int","Answer")],
    from:(read, halt, w, x) => { const a = read("a"), lo = x.at("lo"), hi = x.at("hi"); return a < lo ? lo : a > hi ? hi : a; }},
  math:{title:"Maths", does:"Works out a new number", kind:"math", wild:true, col:2, ops:MORE_MATHS, num:{def:1, pin:"n"}, ins:[P("a","int","Number"), amount("int","Second number")], outs:[P("v","int","Answer")]},
  branch:{title:"Branch", does:"Picks one of two routes", kind:"branch", col:2, ins:[IN, P("c","bool","Condition")], outs:[P("t","exec","True"), P("f","exec","False")]},
  repeat:{title:"For Loop", does:"Runs the loop body this many times", kind:"repeat", col:2, num:{def:3, min:1, max:20, pin:"n"}, ins:[IN, amount("int","Times")], outs:[P("body","exec","Loop body"), P("done","exec","Completed")]},
  each:{title:"For Each Loop", does:"Runs the loop body once per item", kind:"loop", wild:true, many:true, col:2, ins:[IN, listPin()], outs:[P("body","exec","Loop body"), P("el","ref","Current item"), P("i","int","Index"), P("done","exec","Completed")]},
  points:act("Add to Score", "Score = Score + number", (w, read, x) => { w.score = cap(w.score + x.num); return `Score is now ${show(w.score)}.`; }, {num:{def:1, pin:"n"}, ins:[IN, amount("int","Number")]}),
  setscore:act("Set Score", "Score = number", (w, read, x) => { w.score = x.num; return `Score is now ${show(w.score)}.`; }, {num:{def:0, pin:"n"}, ins:[IN, amount("int","Number")]}),
  health:act("Add to HP", "HP = HP + number", (w, read, x) => { const c = theComp(read, x.halt, "Health", "Add to HP"); c.hp = cap(c.hp + x.num); return `HP is now ${show(c.hp)}.`; }, {num:{def:-10, pin:"n"}, ins:[IN, target("Health"), amount("int","Number")]}),
  sethp:act("Set HP", "HP = number", (w, read, x) => { const c = theComp(read, x.halt, "Health", "Set HP"); c.hp = x.num; return `HP is now ${show(c.hp)}.`; }, {num:{def:100, pin:"n"}, ins:[IN, target("Health"), amount("int","Number")]}),
  clamp:act("Clamp HP", "Keeps HP from 0 to 100", (w, read, x) => { const c = theComp(read, x.halt, "Health", "Clamp HP"); c.hp = Math.max(0, Math.min(100, c.hp)); return `HP is ${c.hp}.`; }, {ins:[IN, target("Health")], help:"clamp"}),
  speed:act("Set Max Speed", "How fast the target moves", (w, read, x) => { const c = theComp(read, x.halt, "Movement", "Set Max Speed", "Projectile"); c.speed = Math.max(0, Math.min(c.name === "Projectile" || c.owner.k === "shot" ? 20 : 12, x.num)); return `The speed on the ${c.label} is now ${c.speed}.`; }, {num:{def:5, min:0, max:20, step:.5, pin:"n"}, ins:[IN, target("Movement"), amount("float","Number")]}),
  hurt:act("Take Damage", "HP = HP \u2212 number", (w, read, x) => { const c = theComp(read, x.halt, "Health", "Take Damage"); c.hp = cap(c.hp - x.num); return `HP is now ${show(c.hp)}.`; }, {num:{def:10, min:0, pin:"n"}, ins:[IN, target("Health"), amount("int","Damage")], help:"damage"}),
  setdmg:act("Set Damage", "How much damage the target carries", (w, read, x) => { const o = theHarm(read, x.halt, "Set Damage"); o.damage = x.num; return `The Damage on this ${low(o)} is now ${show(o.damage)}.`; }, {num:{def:25, min:0, pin:"n"}, ins:[IN, target("object"), amount("int","Damage")], help:"damage"}),
  size:act("Set Actor Scale", "1 is normal, 2 is twice as big", (w, read, x) => { const o = theObject(read, x.halt, "Set Actor Scale"); o.size = sized(x.num); return `The ${low(o)} is now size ${show(o.size)}.`; }, {num:{def:2, min:.5, max:4, step:.5, pin:"n"}, ins:[IN, target("object"), amount("float","Size")], help:"damage"}),
  mind:act("Set Movement Mode", "How an enemy, or an actor of your own class, moves", (w, read, x) => {
    const o = theObject(read, x.halt, "Set Movement Mode"); if (o.own && !o.comps.Movement) x.halt("t", o.fly ? `The ${o.label} has Projectile Movement, which only flies in a straight line. Use Set Velocity to change its direction.` : `The ${o.label} has no Character Movement component, so it cannot move. You can add one to it in Classes.`);
    if (o.k !== "enemy" && !o.own) x.halt("t", `Set Movement Mode works on enemies, and on your own classes that have Character Movement. This is the ${o.label}.`);
    if (!x.opt) x.halt("", "Choose a behaviour from the menu on this node."); if (o.mind !== x.opt) { o.home = null; o.awake = false; } o.mind = x.opt; return `This ${low(o)} will now ${MINDS[x.opt]}.`;
  }, {ins:[IN, target("object")], ops:MINDS, plain:true, help:"state"}),
  setpos:act("Set Actor Location", "Puts the target at X and Y", (w, read, x) => { const o = theObject(read, x.halt, "Set Actor Location"); setSpot(w, o, x.at("x"), x.at("y")); return `The ${low(o)} is now at ${where(o)}.`; }, {ins:[IN, target("object"), ...AT()], help:"position"}),
  enemyat:act("Spawn Enemy at Location", "Adds one with your own values", (w, read, x) => {
    if (crowded(w)) return "There are already 60 actors in the game, so nothing more was added.";
    const v = Object.fromEntries(["x","y","size","speed","damage","hp"].map(k => [k, x.at(k)])), t = spawn(w, "enemy"); setSpot(w, t, v.x, v.y); t.size = sized(v.size); t.damage = v.damage; t.comps.Movement.speed = Math.max(0, Math.min(12, v.speed)); t.comps.Health.hp = t.top = v.hp;
    x.out(t); w.spawned++; return `An enemy appears at ${where(t)}.`;
  }, {ins:[IN, ...AT(), beside("size","float","Size",2,.5,4,.5), beside("speed","float","Speed",2,0,12,.5), beside("damage","int","Damage",25,0,1000), beside("hp","int","HP",20,1,1000)], outs:[OUT, P("made", "ref", "New enemy")], big:true, help:"damage"}),
  remove:act("Destroy Actor", "Takes the target out of the game", (w, read, x) => {
    const o = theObject(read, x.halt, "Destroy Actor");
    if (o === w.player) x.halt("t", "This would remove the player, and then nobody could play. To end the game, use Show KO Screen.");
    if (!w.things.includes(o)) return `The ${low(o)} was already gone.`;
    w.things = w.things.filter(t => t !== o); w.left = w.things.filter(t => t.k === "coin").length; return `The ${low(o)} is gone.`;
  }, {ins:[IN, target("object")], help:"target"}),
  place:act("Set Random Location", "Puts the target at a random spot", (w, read, x) => { const o = theObject(read, x.halt, "Set Random Location"); [o.x, o.y] = spot(w); return `The ${low(o)} moves somewhere else.`; }, {ins:[IN, target("object")], help:"target"}),
  jump:act("Jump", "The target hops over things", (w, read, x) => {
    const c = theComp(read, x.halt, "Movement", "Jump"), o = c.owner;
    if (!c.on) return `The ${c.label} is switched off, so nothing moves.`;
    if (o.z > 0) return `The ${low(o)} is already in the air.`;
    o.vz = 155; o.z = .01; w.jumps = (w.jumps || 0) + 1; return `The ${low(o)} jumps. Enemies cannot touch it at the top.`;
  }, {ins:[IN, target("Movement")], help:"target"}),
  message:act("Print String", "Shows text on the screen for two seconds", (w, read, x) => { w.msg = x.text; w.msgT = 2; return `The message ${show(x.text)} appears.`; }, {text:"Nice!", pin:"n", ins:[IN, Object.assign(amount("string","Message"), {fix:" Send it through Append first, which turns any value into text."})], help:"action"}),
  coin:spawner("coin", "Coin"), enemy:spawner("enemy", "Enemy"), medkit:spawner("medkit", "Medkit"),
  win:act("Win Game", "Ends the game with a win", w => { w.over = w.over || "win"; return "The player wins."; }, {outs:[], help:"action"}),
  lose:act("Show KO Screen", "Ends the game with a loss", w => { w.over = w.over || "lose"; return "The KO screen appears."; }, {outs:[], help:"action"}),
  getc:{title:"Get Component by Class", does:"Finds one component of an actor", kind:"getc", col:2, ops:{Health:COMP.Health, Movement:COMP.Movement, Projectile:COMP.Projectile, Damage:COMP.Damage, Mesh:COMP.Mesh, Collider:COMP.Collider}, plain:true, ins:[Object.assign(P("a","ref","From actor"), {tip:TIP.object})], outs:[P("v","ref","Component")]},
  valid:{title:"Is Valid", does:"True if the reference holds something", kind:"valid", col:3, ins:[P("a","ref","Actor")], outs:[P("v","bool","Answer")]},
  call:callBlock({id:"func", name:RULES.func, ins:cleanIns({})}),
  toggle:act("Set Active", "Turns the target on or off", (w, read, x) => {
    const c = theComp(read, x.halt, "", "Set Active");
    if (!x.opt) x.halt("", "Choose on or off from the menu on this node.");
    const to = x.opt === "on"; if (c.on === to) return `The ${c.label} was already ${x.opt}.`;
    c.on = to; w.switched++; return `The ${c.label} is switched ${x.opt}.`;
  }, {ins:[IN, target("")], ops:{off:"off", on:"on"}, plain:true, help:"comp"})
};
/* The name of a sound, as the menus and messages show it. Learners can make up to six of their own. */
const soundName = (cfg, k) => (soundsOf(cfg).find(s => s.id === k) || {name:SOUND_OPS[k] || k}).name;
const PALETTE = [["Get: read a value", ["score","left","time","room","count","hp","getspeed","getdmg","getpos","dist"]], ["Set: change a value", ["points","setscore","health","hurt","sethp","clamp","speed"]],
  ["Look around", ["see","within","trace","ahead","isa"]], ["Decide", ["branch","sequence","switch","cmp","logic","not","valid","inside","chance","choose","held"]], ["Time", ["wait","once","cool","glide","slow"]], ["Maths and text", ["math","round","keep","rand","join"]], ["Arrays and loops", ["all","rooms","each","repeat","len","item","pick","without","inlist","find"]], ["Functions", ["call"]],
  ["Actors and components", ["self","player","near","getob","getc","toggle","jump","push","remove","place","setpos","getrot","setrot","lookrot","size","setdmg","mind","face","attach","letgo","getown","setown"]], ["Shoot and spawn", ["shoot","spawnat","vel","enemyat","coin","enemy","medkit"]],
  ["Feedback", ["message","say","shake","tint","anim","animoff","burst","bar","light","cam"]], ["Sound and music", ["sound","soundat","pitched","looped","music","mix","noise"]], ["Story and saving", ["ask","keepnum","loadnum"]], ["Game", ["goroom","win","lose"]]];

/* ---------- My Game: the learner's own variables ----------
   They live in cfg.vars as {id, name, type, start, show}. Each one makes its own Get, Set and Change blocks,
   stored in rules as "get:v1", "set:v1" and "add:v1", so renaming or retyping it updates every rule at once.
   A list has "put:v1", "cut:v1", "swap:v1" and "wipe:v1" as well, which change what is in it.
   An Enum has "switch:v1" and "is:v1", for making state machines. */
const VAR_TYPES = {int:0, float:0, bool:false, string:"", ref:null, enum:null, ints:[], list:[], refs:[]}, IN_TYPES = ["int","float","bool","string","ref"];   // IN_TYPES: what an input of a function can be
const VAR_KINDS = ["get","set","switch","is","add","put","cut","swap","wipe"], WRITES = /^(set|add|put|cut|swap|wipe):/, MAX_ITEMS = 20, LONG = 100;   // MAX_ITEMS: how many a list can start with. LONG: how many it can hold
const isNum = t => t === "int" || t === "float";
/* A reference to something that has left the game counts as empty, as it does in both engines. */
const stillIn = (w, v) => { const o = v && typeof v === "object" ? v.owner || v : null; return o && o !== w.player && !w.things.includes(o) ? null : v; };
function varOf(w, id) { const v = w.vars[id]; return Array.isArray(v) ? v.map(x => stillIn(w, x)) : stillIn(w, v); }
/* Everything in a list, written out. */
const spell = v => !Array.isArray(v) ? show(v) : v.length ? v.slice(0, 8).map(show).join(", ") + (v.length > 8 ? ` and ${v.length - 8} more` : "") : "nothing";
/* ---- Enums ----
   An Enum variable has a list of names that the learner writes, kept as names:[{id:"e1", name:"Patrol"}, ...]. Rules and saved games
   keep the id, so a name can change and no rule breaks. While the game runs, the value is the name itself.
   each:true means that every object keeps a value of its own, in states. w.vars then holds the one they all start with. */
const MAX_NAMES = 8, STATES = ["Patrol","Chase","Attack"];
function cleanNames(list) {
  const out = [], add = (id, want) => { const base = plainText(want, 16).replace(/\s+/g, " ") || "Name", used = n => out.some(x => x.name.toLowerCase() === n.toLowerCase()); let n = base, i = 2; while (used(n)) n = `${base} ${i++}`; out.push({id, name:n}); };
  (Array.isArray(list) ? list : []).slice(0, 40).forEach(x => { if (x && typeof x.id === "string" && /^e\d{1,2}$/.test(x.id) && out.length < MAX_NAMES && !out.some(y => y.id === x.id)) add(x.id, x.name); });
  for (const s of STATES) if (out.length < 2 && !out.some(x => x.name === s)) add("e" + (Math.max(0, ...out.map(x => +x.id.slice(1))) % 99 + 1), s);
  return out;
}
const namesFrom = list => list.map((name, i) => ({id:"e" + (i + 1), name}));
/* Puts a variable right after it was loaded, shared or given another type. */
function tidyVar(v) {
  if (v.type !== "enum") { delete v.names; delete v.each; v.start = convert(v.start, v.type); return v; }
  v.names = cleanNames(v.names); if (!v.names.some(n => n.id === v.start)) v.start = v.names[0].id; if (v.each !== true) delete v.each; return v;
}
const nameOf = (v, id) => (v.names.find(n => n.id === id) || {}).name, startOf = v => v.type === "enum" ? nameOf(v, v.start) : Array.isArray(v.start) ? v.start.slice() : v.start;
/* A value the way it is written on the screen. The names of an Enum have no quotes, because they are not text. */
const showAs = (type, x) => type === "enum" ? String(x) : spell(x);
/* The object whose value a block works on, or null if the whole game shares one. */
function whose(v, w, x, title) {
  if (!v.each) return null;
  const own = x.wired("t"), me = own ? x.give("t") : w.self;
  if (!own && !me) x.halt("t", `Every actor keeps its own ${v.name}, so ${title} needs to know which one. Wire an actor in here. In an actor's own events you can leave it empty, and it means Self.`);
  if (!me) x.halt("t", `${title} was given nothing, so there is no actor to look at. Check with "Is Valid" first.`);
  return me.owner || me;
}
const stateOf = (w, v, o) => o && o.states && o.states[v.id] || w.vars[v.id];
function enumBlock(kind, v) {
  const at = v.each ? [Object.assign(P("t", "ref", "Which actor"), {opt:true})] : [], ops = Object.fromEntries(v.names.map(n => [n.id, n.name])), pre = v.names[0].id, base = {vid:v.id};
  const chosen = x => nameOf(v, x.opt) || x.halt("", `Choose a name from the menu on this node. ${v.name} can be ${listed(v.names.map(n => n.name))}.`);
  if (kind === "get" && !v.each) return {title:v.name, info:`Reads ${v.name}`, kind:"get", ...base, ins:[], outs:[Object.assign(P("v", "enum", "Value"), {of:v.name})], help:"get"};
  if (kind === "get") return {title:v.name, info:`Reads ${v.name} from one actor`, kind:"getp", col:2, ...base, ins:at, outs:[Object.assign(P("v", "enum", "Value"), {of:v.name})], help:"get", from:(read, halt, w, x) => stateOf(w, v, whose(v, w, x, "Get " + v.name))};
  if (kind === "is") return {title:"Is " + v.name, does:`True if ${v.name} is the name you choose`, kind:"getp", col:2, ...base, ops, pre, plain:true, ins:at, outs:[P("v", "bool", "Answer")], help:"enum", from:(read, halt, w, x) => { const want = chosen(x); return stateOf(w, v, whose(v, w, x, "Is " + v.name)) === want; }};
  if (kind === "switch") return {title:"Switch on " + v.name, does:"One route for each name on the list", kind:"switch", col:2, ...base, plain:true, ins:[IN, ...at], outs:v.names.map(n => P(n.id, "exec", n.name)), help:"switch", value:(w, x) => stateOf(w, v, whose(v, w, x, "Switch on " + v.name)), which:x => v.names.find(n => n.name === x).id};
  if (kind !== "set") return null;
  return act("Set " + v.name, `${v.name} = the name you choose. The old one is replaced.`, (w, read, x) => {
    const to = x.wired("n") ? x.give("n") : chosen(x), o = whose(v, w, x, "Set " + v.name);
    if (!v.names.some(n => n.name === to)) x.halt("n", `${to} is not on this list. ${v.name} can only be ${listed(v.names.map(n => n.name))}.`);
    if (o) (o.states = o.states || {})[v.id] = to; else w.vars[v.id] = to;
    return `${v.name} is now ${to}${o ? `, on the ${low(o)}` : ""}.`;
  }, {...base, ops, pre, plain:true, pin:"n", ins:[IN, ...at, Object.assign(P("n", "enum", "New value"), {opt:true, of:v.name})], help:"set"});
}
function varBlock(kind, v) {
  if (v.type === "enum") return enumBlock(kind, v);
  if (kind === "get") return {title:v.name, info:`Reads ${v.name}`, kind:"get", vid:v.id, ins:[], outs:[P("v", v.type, "Value")], help:"get"};
  const run = fn => (w, read, x) => {
    const was = w.vars[v.id], n = fn(w, read, x), now = w.vars[v.id] = typeof n === "number" ? cap(Math.round(n * 1000) / 1000) : n;
    const log = w.wrote = w.wrote || {}, at = w.rule + " " + x.id, l = log[at] = log[at] || {ev:w.rule, id:x.id, vid:v.id, kind, from:x.from, times:0, still:0};   // coach() reads this
    l.times++; if (was === now) l.still++; l.now = now; return Array.isArray(now) ? `${v.name} holds ${now.length === 1 ? "1 item" : now.length + " items"}: ${spell(now)}.` : `${v.name} is now ${show(now)}.`;
  };
  if (isList(v.type)) return listBlock(kind, v, run);
  const pin = Object.assign(P("n", v.type, isNum(v.type) ? "Number" : "New value"), {opt:v.type !== "ref"}), extra = {vid:v.id, ins:[IN, pin], help:"set"}, step = v.type === "float" ? {step:.1} : {};
  if (kind === "add") return isNum(v.type) ? act("Change " + v.name, `${v.name} = ${v.name} + number. Use it to count.`, run((w, read, x) => w.vars[v.id] + x.num), Object.assign(extra, {num:{def:1, pin:"n", ...step}})) : null;
  if (kind !== "set") return null;
  const by = {
    int:[(w, read, x) => x.num, {num:{def:0, pin:"n"}}], float:[(w, read, x) => x.num, {num:{def:0, pin:"n", ...step}}], string:[(w, read, x) => x.text, {text:"", pin:"n"}],
    bool:[(w, read, x) => { if (x.wired("n")) return read("n"); if (!["true","false"].includes(x.opt)) x.halt("", "Choose true or false from the menu on this node, or wire a Boolean into it."); return x.opt === "true"; }, {ops:{true:"true", false:"false"}, plain:true, pin:"n"}],
    ref:[(w, read) => read("n"), {}]
  }[v.type];
  return act("Set " + v.name, `${v.name} = new value. The old one is replaced.`, run(by[0]), Object.assign(extra, by[1]));
}
/* The blocks that change a list variable. Set takes a copy of the list it is given, so two variables never share one. */
function listBlock(kind, v, run) {
  const e = ELEM[v.type], one = itemPin("n", e, "Item"), i = beside("i", "int", "Index", 0, 0, LONG - 1);
  const what = (read, x) => { const o = e === "ref" ? read("n") : x.give("n"); if (o && o.kind === "comp") x.halt("n", `This array holds whole actors, but it was given only the ${o.label}. Wire in the actor itself.`); return o; };
  const make = (title, does, fn, ins) => act(title, does, run(fn), {vid:v.id, ins:[IN, ...ins], help:"change"});
  if (kind === "set") return make("Set " + v.name, `Makes ${v.name} a copy of another array`, (w, read) => read("n").slice(0, LONG), [Object.assign(P("n", v.type, "New array"), {no:NOT_A_LIST})]);
  if (kind === "put") return make("Add to " + v.name, "Puts one more item at the end", (w, read, x) => { const l = w.vars[v.id], o = what(read, x); if (l.length >= LONG) x.halt("", `${v.name} already holds ${LONG} items, which is the most it can. Take some out, or use Empty ${v.name}.`); return l.concat([o]); }, [one]);
  if (kind === "cut") return make("Take out of " + v.name, "Takes out the first item that matches", (w, read, x) => { const l = w.vars[v.id], at = l.indexOf(what(read, x)); return at < 0 ? l : l.filter((_, k) => k !== at); }, [one]);
  if (kind === "swap") return make("Change item in " + v.name, "Puts a new value at one index", (w, read, x) => { const l = w.vars[v.id], k = x.at("i"); noItem(l, k, x.halt); const o = what(read, x); return l.map((y, j) => j === k ? o : y); }, [i, one]);
  return kind === "wipe" ? make("Empty " + v.name, "Takes every item out", () => [], []) : null;
}
const OB_MENUS = ["all","count","near","getob","spawnat","within","isa"];   // blocks whose menu also lists the objects that the learner made
/* from is the game's cfg, which holds its variables, functions and objects. */
const SOUND_MENUS = ["sound","soundat","pitched"];   // blocks whose menu also lists the learner's own sounds
const defOf = (b, from) => {
  const [k, id] = String(b).split(":"); if (k === "call") { const f = fnOf(from || {}, id || "func"); return f ? callBlock(f, from) : null; }
  if (OB_MENUS.includes(b) && objsOf(from).length) return Object.assign({}, BLOCKS[b], {ops:Object.assign({}, BLOCKS[b].ops, Object.fromEntries(objsOf(from).map(o => [o.id, o.name])))});
  if (SOUND_MENUS.includes(b) && soundsOf(from).length) return Object.assign({}, BLOCKS[b], {ops:Object.assign({}, BLOCKS[b].ops, Object.fromEntries(soundsOf(from).map(o => [o.id, o.name])))});
  if (b === "tint" && matsOf(from).length) { const {none, ...rest} = BLOCKS.tint.ops; return Object.assign({}, BLOCKS.tint, {ops:Object.assign(rest, Object.fromEntries(matsOf(from).map(m => [m.id, m.name])), {none})}); }
  if (b === "anim" && allAnims(from).length) return Object.assign({}, BLOCKS.anim, {ops:Object.fromEntries(allAnims(from).map(([k, a, o]) => [k, `${o.name}: ${a.name}`]))});
  if (b === 'music' && from) return {...BLOCKS.music,ops:{...Object.fromEntries(tuneKeys.filter(key=>slotTune(from,key)).map(key=>[key,tuneLabel(from,key)])),...BLOCKS.music.ops}};
  if (BLOCKS[b]) return BLOCKS[b]; const v = ((from || {}).vars || []).find(x => x.id === id); return v ? varBlock(k, v) : null;
};
/* Changing the type keeps as much of the starting value as the new type can hold, the way an engine converts it. */
function convert(v, to) {
  if (isList(to)) {   // a list can be typed with commas between its items
    const e = ELEM[to], from = Array.isArray(v) ? v : v == null ? [] : typeof v === "string" ? v.split(",") : [v];
    return e === "ref" ? [] : from.map(x => typeof x === "string" ? x.trim() : x).filter(x => x != null && x !== "" && (e !== "int" || typeof x !== "string" || /^-?\d+(\.\d+)?$/.test(x))).slice(0, MAX_ITEMS).map(x => convert(x, e));
  }
  if (Array.isArray(v)) v = v.length ? v[0] : null;
  const text = typeof v === "string" ? v.trim() : "", n = typeof v === "string" ? (/^-?\d+(\.\d+)?$/.test(text) ? +text : null) : typeof v === "boolean" ? +v : v;
  if (to === "string") return v == null ? "" : String(v).slice(0, 40);
  if (to === "bool") return typeof v === "string" ? text.toLowerCase() === "true" : !!v;
  if (to === "ref" || to === "enum") return null;
  const c = Math.max(-1000, Math.min(1000, n || 0)); return to === "int" ? Math.trunc(c) : c;
}
function varName(vars, want, self) {
  const base = String(want).replace(/\s+/g, " ").trim().slice(0, 20) || "My variable", used = n => vars.some(v => v !== self && v.name.toLowerCase() === n.toLowerCase());
  let n = base, i = 2; while (used(n)) n = `${base} ${i++}`; return n;
}
/* The same variable written in each engine. Some names already mean something in C#, or in the code around the rule. */
const TAKEN = new Set("abstract as base bool break byte case catch char checked class const continue decimal default delegate do double else enum event explicit extern false finally fixed float for foreach goto if implicit in int interface internal is lock long namespace new null object operator out override params private protected public readonly ref return sbyte sealed short sizeof static string struct switch this throw true try typeof uint ulong unchecked unsafe ushort using virtual void volatile while score coinsLeft seconds number touched hitEnemy hitShot lostEnemy target player answer newCoin newEnemy newMedkit newKey newDoor newWall newShot hearer noiseFrom tag name enabled transform gameObject".split(" "));
const csName = n => { const w = n.replace(/[^A-Za-z0-9 ]/g, "").split(" ").filter(Boolean), t = w.map((x, i) => i ? x[0].toUpperCase() + x.slice(1) : x[0].toLowerCase() + x.slice(1)).join(""); return !/^[a-z]/.test(t) ? "value" + t : TAKEN.has(t) ? "my" + t[0].toUpperCase() + t.slice(1) : t; };
const CS_TYPE = {int:"int", float:"float", bool:"bool", string:"string", ref:"GameObject"}, csList = t => `List<${CS_TYPE[ELEM[t]]}>`;
const csLine = (v, kind, cfg) => v.type === "enum" ? `// Put this line above the class, so that every script can use it\n${enumType(cfg, v)}\n${enumField(cfg, v)}` : isList(v.type) ? `public ${csList(v.type)} ${csName(v.name)} = new ${csList(v.type)}${v.start.length ? ` { ${v.start.map(x => JSON.stringify(x)).join(", ")} }` : "()"};` : `public ${({int:"int", float:"float", bool:"bool", string:"string", ref:kind || "GameObject"})[v.type]} ${csName(v.name)}${v.type === "ref" ? "" : " = " + (v.type === "string" ? JSON.stringify(v.start) : v.type === "float" ? v.start + "f" : v.start)};`;
const REF_UE = {Health:"BP_Health", Damage:"BP_Damage", Movement:"Character Movement Component", Projectile:"Projectile Movement Component", Shot:"Projectile Movement Component", MeshRenderer:"Static Mesh Component", Collider:"Primitive Component"};
const ueLine = (v, kind, cfg) => v.type === "enum" ? `${enumName(cfg, v)}: E_${enumName(cfg, v)}, an Enumeration with ${listed(v.names.map(n => n.name))}, default ${nameOf(v, v.start)}${v.each ? ". Every actor has its own" : ""}` : isList(v.type) ? `${csName(v.name)[0].toUpperCase() + csName(v.name).slice(1)}: ${ELEM[v.type] === "ref" ? "Actor, Object Reference" : TYPES[ELEM[v.type]].name}, Array${v.start.length ? `, default ${spell(v.start)}` : ", empty"}` : `${csName(v.name)[0].toUpperCase() + csName(v.name).slice(1)}: ${v.type === "ref" ? (REF_UE[kind] || "Actor") + ", Object Reference" : TYPES[v.type].name}${v.type === "ref" ? "" : `, default ${v.type === "string" ? show(v.start) : v.start}`}`;

/* Compare, Maths and Join text take on the type of whatever is wired in, as Unreal's operator nodes do. */
function pinChoices(n) {
  if (!n.wild) return [];
  if (n.many) return Object.keys(ELEM);
  if (n.kind === 'join') return Object.keys(TYPES).filter(t=>t !== 'exec');
  return n.kind === 'cmp' ? ['int','float','string'] : ['int','float'];
}
function adapt(nodes, wires, ops = {}) {
  const src = {}; wires.forEach(w => { const [f, t] = w.split(">"); src[t] = f; });
  const typeOf = ref => { const [a, b] = (src[ref] || "").split("."), n = nodes.find(x => x.id === a), p = n && n.outs.find(x => x.id === b); return p && p.type; };
  for (let pass = 0; pass < 8; pass++) nodes.forEach((n, i) => {
    if (!n.wild) return;
    const choice = ops[n.id + '$type'], fixed = pinChoices(n).includes(choice) ? choice : null;
    if (n.many) {   // a list block: the list decides, or else the item does
      const l = typeOf(n.id + ".l"), t = fixed || (isList(l) ? l : LISTOF[typeOf(n.id + ".x")] || "refs"), e = ELEM[t];
      nodes[i] = Object.assign({}, n, {ins:n.ins.map(p => p.id === "l" ? Object.assign({}, p, {type:t}) : p.id === "x" ? itemPin("x", e, p.label) : p), outs:n.outs.map(p => p.id === "el" ? P("el", e, p.label) : p.id === "v" && n.gives ? P("v", n.gives === "list" ? t : e, p.label) : p)}); return;
    }
    if (n.same) { const t = fixed || (n.same.some(k => typeOf(n.id + "." + k) === "float") ? "float" : "int"); nodes[i] = Object.assign({}, n, {ins:n.ins.map(p => !n.same.includes(p.id) ? p : Object.assign({}, p, {type:t}, p.num ? {num:Object.assign({}, p.num, t === "float" ? {step:.1} : {step:0})} : {})), outs:[P("v", t, "Answer")]}); return; }
    const got = ["a","n"].map(k => typeOf(n.id + "." + k)).filter(Boolean), as = (t, a, b) => { const o = n.ins.slice(); o[0] = Object.assign({}, o[0], {type:t}, a); if (o[1]) o[1] = Object.assign({}, o[1], {type:t}, b); return o; };
    if (n.kind === "join") { const t = fixed || typeOf(n.id + ".a"), o = n.ins.slice(); o[0] = Object.assign({}, o[0], {type:t && t !== "exec" ? t : "string"}); nodes[i] = Object.assign({}, n, {ins:o}); return; }
    const t = fixed || (n.kind === "cmp" && got.includes("string") ? "string" : got.includes("float") ? "float" : "int"), num = Object.assign({}, BLOCKS[n.kind].num, t === "float" ? {step:.1} : {});
    const no = {no:{bool:n.kind === "cmp" ? "A Boolean is already a yes or no answer, so there is nothing to compare. Wire it straight into Condition on a Branch." : "Maths needs numbers, but this is a Boolean, which is only true or false.", ...(n.kind === "cmp" ? {ref:"Compare works on numbers and text, but this is an Object reference. To check whether it holds anything, use Is Valid", enum:"Compare works on numbers and text. An Enum has nodes of its own, which start with Is and Switch on. Look under Your variables."} : {})}};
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
  return {cfg:{title:"My first game", speed:4.5, hp:100, coins:6, enemies:2, medkits:1, chase:false, look:"night", view:"3d", vars:[], boxes:[], rooms:[], objs:[], funcs:cleanFuncs()}, best:null, rules, next:4, tab:"coin", open:0, note:"", played:false};
}
/* ---------- My Game: the learner's own sounds and tune ----------
   A game only has these if a learner made some. cfg.sounds holds up to six, as {id, name, wave, from, to, len, times}. from and to are pitches in Hz, and
   len is in seconds. A recorded sound has the wave "file" instead, with data (its samples as text), a and b (where it starts and stops), rate, vol, rev and fade.
   cfg.tune is {bpm, wave, notes, bass, beat}, and notes has 16 places. Each one is null for a rest, or 0 to 7 for a place on the scale. */
const MAX_SOUNDS = 6, WAVES = {sine:"Smooth", triangle:"Soft", square:"Buzzy, like an old console", sawtooth:"Harsh", n:"Hiss, for wind and explosions"}, soundsOf = cfg => (cfg && cfg.sounds) || [];
/* A recorded sound is kept small enough to share: one channel, 11,025 samples a second, and one letter-sized number for each sample. The number is worked out
   with a curve (called mu-law) that gives quiet sounds more of the 256 steps, because ears notice them more. */
const FILE_RATE = 11025, FILE_MOST = 3, FILE_ALL = 6;   // seconds for one sound, and for all of them in one game
const packSound = d => { let s = ""; d.forEach(v => { const x = Math.max(-1, Math.min(1, v)); s += String.fromCharCode(Math.round((Math.sign(x) * Math.log(1 + 255 * Math.abs(x)) / Math.log(256) + 1) * 127.5)); }); return btoa(s); };
const rawBox = new WeakMap(), MU = Array.from({length:256}, (_, i) => { const y = i / 127.5 - 1; return Math.sign(y) * (256 ** Math.abs(y) - 1) / 255; }), rawOf = s => { const had = rawBox.get(s); if (had && had.data === s.data) return had.d; const d = Float32Array.from(bytesOf(s.data) || [], b => MU[b]); rawBox.set(s, {data:s.data, d}); return d; };
const fileLen = s => Math.floor(s.data.length * 3 / 4) / FILE_RATE, fileSecs = s => (s.b - s.a) / s.rate, fileUsed = (cfg, not) => soundsOf(cfg).filter(s => s.wave === "file" && s !== not).reduce((n, s) => n + fileLen(s), 0);
const cutBox = new WeakMap();
/* The samples that are heard: cut to length, then turned round and faded if the learner asked for that. */
function samplesOf(s) {
  const key = [s.a, s.b, s.rev, s.fade, s.data.length].join(), had = cutBox.get(s); if (had && had.key === key && had.data === s.data) return had.d;
  const d = rawOf(s).slice(Math.round(s.a * FILE_RATE), Math.round(s.b * FILE_RATE)); if (s.rev) d.reverse(); const n = d.length, soft = Math.min(60, n >> 2), tail = s.fade ? Math.round(n * .6) : soft; for (let i = 0; i < n; i++) d[i] *= Math.min(1, (i + 1) / soft, (n - i) / tail);
  cutBox.set(s, {key, data:s.data, d}); return d;
}
function cleanFile(o, had) {
  const raw = bytesOf(o.data); if (!raw || raw.length < 200 || raw.length > FILE_RATE * FILE_MOST + 9 || raw.length / FILE_RATE + fileUsed({sounds:had}) > FILE_ALL + .1) return null;
  const all = Math.floor(raw.length / FILE_RATE * 100) / 100, a = inSteps(o.a, 0, Math.max(0, all - .05), 0, .01); return {id:o.id, name:soundTitle(had, plainText(o.name, 20)), wave:"file", data:o.data, a, b:Math.max(a + .02, inSteps(o.b, 0, all, all, .01)), rate:inSteps(o.rate, .5, 2, 1, .05), vol:inSteps(o.vol, .1, 2, 1, .1), rev:o.rev === true, fade:o.fade === true};
}
const inSteps = (v, lo, hi, def, step) => typeof v === "number" && isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(Math.round(v / step) * step * 100) / 100)) : def;
const soundTitle = (had, want, self) => varName(Object.entries(SOUND_OPS).flat().map(name => ({name})).concat(had), String(want).trim() || "My sound", self);
const cleanSounds = list => (Array.isArray(list) ? list : []).reduce((all, o) => !o || typeof o !== "object" || !/^sn[1-6]$/.test(o.id) || all.some(x => x.id === o.id) ? all
  : o.wave === "file" ? all.concat(cleanFile(o, all) || []) : all.concat({id:o.id, name:soundTitle(all, typeof o.name === "string" ? o.name : ""), wave:typeof o.wave === "string" && has(WAVES, o.wave) ? o.wave : "triangle", from:inSteps(o.from, 40, 4000, 600, 10), to:inSteps(o.to, 40, 4000, 200, 10), len:inSteps(o.len, .05, 1, .2, .05), times:inSteps(o.times, 1, 8, 1, 1)}), []);
const tuneKeys = ['mine','mine2','mine3','mine4','mine5','mine6','mine7','mine8'];
const tuneProp = key => 'tune'+key.slice(4);
const slotTune = (cfg,key) => tuneKeys.includes(key) ? cfg[tuneProp(key)] : null;
const tuneLabel = (cfg,key) => 'Slot '+(tuneKeys.indexOf(key)+1)+(slotTune(cfg,key)?.name ? ': '+slotTune(cfg,key).name : '');
const cleanTune = t => !t || typeof t !== "object" || !Array.isArray(t.notes) ? null
  : {name:typeof t.name==='string'?t.name.trim().slice(0,32):'', bpm:inSteps(t.bpm, 60, 200, 110, 5), wave:typeof t.wave === "string" && has(WAVES, t.wave) && t.wave !== "n" ? t.wave : "triangle", notes:Array.from({length:Math.max(16,Math.min(128,Math.ceil(t.notes.length/16)*16))}, (_, i) => Number.isInteger(t.notes[i]) && t.notes[i] >= 0 && t.notes[i] < 8 ? t.notes[i] : null), bass:t.bass === true, beat:t.beat === true};
/* Puts both right in a game's cfg, and leaves them out altogether if there are none. */
function tidySounds(c) { for(const key of tuneKeys.slice(1)){const p=tuneProp(key), t=cleanTune(c[p]); if(t)c[p]=t;else delete c[p];} const l = cleanSounds(c.sounds), t = cleanTune(c.tune); if (l.length) c.sounds = l; else delete c.sounds; if (t) c.tune = t; else delete c.tune; }
/* What starts an event or a function that a learner made, in a few words. */
function startsOn(cfg, id) {
  const f = fnOf(cfg, id) || {}, all = [f.key && `when ${keyName(f.key)} is ${f.up ? "released" : "pressed"}`, f.on && `with ${evName(f.on)}`].filter(Boolean);
  return all.length ? `Runs ${all.join(", and ")}` : "Runs when it is called";
}
/* Turns saved blocks into the same shape as a level, so the board and runner can use them. */
function ruleLevel(ev, rule, cfg) {
  const named = n => n.kind === 'sequence' ? {...n,outs:sequencePins(rule.ops[n.id+'$outputs'])} : n.kind !== "ask" ? n : Object.assign({}, n, {outs:n.outs.map((p, i) => Object.assign({}, p, {label:String(pinVal(n, "ab"[i], rule.ops)).slice(0, 18) || p.label}))});
  return {cols:4, gap:34, edit:true, key:ev, nodes:adapt(rule.nodes.map(n => n.b ? Object.assign({}, defOf(n.b, cfg), {id:n.id, x:n.x, y:n.y}) : Object.assign(event("ev", isFn(ev) ? (fnOf(cfg, ev) || {name:RULES.func}).name : evName(ev), 1, 1), {x:n.x, y:n.y, outs:evPins(ev, cfg), does:isFn(ev) ? startsOn(cfg, ev) : evIs(ev)}, isFn(ev) ? {help:"func", entry:!(fnOf(cfg, ev) || {}).ev} : {zone:{help:"trigger"}, shot:{help:"shot"}, ouch:{help:"shot"}, fire:{help:"shot"}, hit:{help:"shot"}, newroom:{help:"room"}, hear:{help:"noise"}, frame:{help:"tick"}}[(obEvent(ev) || {on:ev}).on])), rule.wires, rule.ops).map(named)};
}
const BOX = {x:[0, MAX_COLS, 6], y:[0, MAX_ROWS, 4], w:[.5, MAX_COLS, 3], d:[.5, MAX_ROWS, 2]};   // lowest, highest, and where a new one starts
function cleanBox(b) {
  if (!b || typeof b !== "object" || Array.isArray(b)) return null;
  const o = {}; Object.entries(BOX).forEach(([k, [lo, hi, def]]) => { const v = b[k]; o[k] = typeof v === "number" && isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v * 10) / 10)) : def; });
  o.show = b.show !== false; if (b.room > 1 && b.room <= MAX_ROOMS) o.room = Math.round(b.room); return o;
}
/* Before inputs could be edited, a Call block kept its number in ops["b1#"], and an untouched one meant 1. old lists the functions from then. */
function oldCalls(g, old) {
  Object.values(g.rules).forEach(r => r && r.nodes && r.ops && r.nodes.forEach(n => {
    const id = callee(n.b), at = n.id + "#", v = r.ops[at], f = id && fnOf(g.cfg, id); if (!f) return;
    delete r.ops[at]; if (r.ops[at + "n"] != null || !f.ins.some(p => p.id === "num")) return;
    if (v != null) r.ops[at + "n"] = v; else if (old.includes(id) && f.ins[0].val !== 1) r.ops[at + "n"] = 1;
  }));
}
const noIns = list => (Array.isArray(list) ? list : [{id:"func"}]).filter(f => f && !Array.isArray(f.ins)).map(f => f.id);
/* Brings games saved by earlier versions up to date, and drops anything damaged. */
function fixGame(g) {
  const c = g.cfg, d = blankGame(), old = noIns(c.funcs); c.view = VIEWS[c.view] ? c.view : "3d"; if (!LOOKS[c.look]) c.look = "night";
  c.vars = (Array.isArray(c.vars) ? c.vars : []).filter(v => v && v.id && v.type in VAR_TYPES).slice(0, MAX_VARS);
  c.boxes = (Array.isArray(c.boxes) ? c.boxes : []).map(cleanBox).filter(Boolean).slice(0, MAX_BOXES);
  c.objs = cleanObs(c.objs); tidySounds(c); tidyArt(c);
  loadRooms(c, c);
  c.vars.forEach(v => { v.name = varName(c.vars, v.name || "", v); tidyVar(v); });
  c.funcs = cleanFuncs(c.funcs, c.objs); Object.keys(g.rules).forEach(k => { if (isFn(k) && k !== "func" && !fnOf(c, k) || /^ob\d/.test(k) && !obKeys(c).includes(k)) delete g.rules[k]; }); oldCalls(g, old);
  Object.keys(RULES).concat(obKeys(c), c.funcs.map(f => f.id)).forEach(k => {
    const r = g.rules[k] = g.rules[k] || d.rules[k] || blankRule(); r.nodes = r.nodes.filter(n => !n.b || defOf(n.b, c) && (n.b !== "self" || ownerOf(c, k)));
    if (r.ops) r.nodes.forEach(n => { if (isOb(r.ops[n.id]) && !objOf(c, r.ops[n.id])) delete r.ops[n.id]; else if (/^ob\da\d$/.test(r.ops[n.id]) && !animOf(c, r.ops[n.id]) || n.b === "tint" && /^m\d$/.test(r.ops[n.id]) && !matOf(c, r.ops[n.id])) delete r.ops[n.id]; else if (/^sn\d$/.test(r.ops[n.id]) && !soundsOf(c).some(o => o.id === r.ops[n.id]) || n.b === "music" && tuneKeys.includes(r.ops[n.id]) && r.ops[n.id] !== "mine" && !slotTune(c,r.ops[n.id])) delete r.ops[n.id]; else if (/^(set|is):/.test(n.b)) { const v = c.vars.find(x => x.id === n.b.split(":")[1]); if (v && v.type === "enum" && r.ops[n.id] && !nameOf(v, r.ops[n.id])) delete r.ops[n.id]; } });   // a menu that still names an object or a sound which has gone
    const L = ruleLevel(k, r, c), real = ref => { const [a, b] = ref.split("."), n = L.nodes.find(x => x.id === a); return n && n.ins.concat(n.outs).some(p => p.id === b); };
    r.wires = r.wires.filter(w => w.split(">").every(real));
  });
  c.funcs.forEach(f => { if (isSlow(g.rules[f.id])) f.ev = true; });   // games made before the two kinds were told apart
  g.best = g.best || null; g.saved = Object.fromEntries(Object.entries(g.saved && typeof g.saved === "object" ? g.saved : {}).filter(([, v]) => Number.isInteger(v)).slice(0, 8)); return g;
}
/* item is a Wait that has finished counting. It carries on from there, with the same objects it had when it started. */
function runRule(game, ev, w, item) {
  if (!w.open.length) Object.assign(w, {game, work:{n:0}, inside:[]});   // open: the functions still running. inside: every function that ran, as {key, res}
  const outer = w.rule; w.rule = ev;
  const steps = [], rule = game.rules[ev], R = runner(ruleLevel(ev, rule, game.cfg), rule.wires, rule.ops, w, s => steps.push(s));
  let err = null;
  if (item) { w.touched = item.touched; w.by = item.by; w.self = item.self || null; w.given = item.given; Object.assign(R.r.made, item.made); Object.assign(R.r.item, item.item); }
  try { item ? R.resume(item) : R.event("ev"); } catch (x) { if (!x.why) throw x; err = x; }
  w.rule = outer; const res = {steps, err, r:R.r}; if (isFn(ev)) w.inside.push({key:ev, res});
  return res;
}
/* Starts a function from an event or a key. obj is whatever was touched, if anything was. me is the object that runs it, if the function belongs to one. */
function startFunc(game, id, w, obj, me) {
  Object.assign(w, {game, work:{n:0}, self:me || null, open:[openKey(id, me)], given:startWith(fnOf(game.cfg, id), w, obj)});
  const res = runRule(game, id, w); w.open = []; if (res.err && !res.err.rule) res.err.rule = id; return res;
}
/* Runs whatever moveWorld reported, and says which rule it was. */
function playEvent(game, w, [ev, t, by]) {
  if (ev === "later") {
    w.later.splice(w.later.indexOf(t), 1);
    if (t.self && !w.things.includes(t.self)) { const r = game.rules[t.key], to = r && (r.wires.find(x => x.startsWith(t.id + ".out>")) || "").split(">")[1], b = to && r.nodes.find(n => n.id === to.split(".")[0]); if (!b || b.b !== "remove") w.cut = t; w.inside = []; return {steps:[], err:null, r:{visited:[], seen:{}, vals:{}}, ev:t.key}; }   // an object that has left the game cannot carry on
    return Object.assign(runRule(game, t.key, w, t), {ev:t.key});
  }
  if (ev === "answer") {   // t is the route that the player chose
    const q = w.asking; w.asking = null; if (q.self && !w.things.includes(q.self)) { w.inside = []; return {steps:[], err:null, r:{visited:[], seen:{}, vals:{}}, ev:q.key}; }
    return Object.assign(runRule(game, q.key, w, {...q, pin:t}), {ev:q.key});
  }
  const mine = !!ownerOf(game.cfg, ev), other = mine ? by : t; w.self = mine ? t : null; w.touched = other || null; w.by = mine ? null : by || null;
  if (isFn(ev)) { w.inside = []; return Object.assign(startFunc(game, ev, w, other, w.self), {ev}); }
  if (!isUsed(game, ev)) w.unheard[ev] = true;   // coach() asks about events that nothing listened to
  const res = runRule(game, ev, w);
  for (const f of listeners(game, ev)) for (const me of !f.of ? [null] : mine ? [t] : w.things.filter(o => o.k === f.of)) { if (res.err || w.over) break; res.err = startFunc(game, f.id, w, other, me).err; }   // the event's own rule goes first, then the functions that listen to it
  return Object.assign(res, {ev});
}
/* Nothing here is an error, so the game keeps running, but it is not doing what the learner hoped.
   Finds a variable that is written every second and never moves, or a block that no signal can reach, and says why. */
function coach(game, w) {
  const vars = game.cfg.vars, live = liveFns(game);
  for (const l of Object.values(w.wrote || {})) {
    const v = vars.find(x => x.id === l.vid); if (!v || !isNum(v.type) || !(l.ev === "tick" || /_tick$/.test(l.ev) || isFn(l.ev)) || l.times < 3 || l.still < l.times - 1) continue;
    const n = v.name, title = `${n} is not changing.`, at = {ev:l.ev, id:l.id, pin:l.id + ".n"}, b = l.from && (game.rules[l.ev].nodes.find(x => x.id === l.from.split(".")[0]) || {}).b;
    if (l.kind === "add") return {title, text:`Change ${n} ran ${l.times} times and added 0 each time. Give it another number.`, ...at};
    if (b === "get:" + v.id) return {title, text:`Set ${n} was given ${n}'s own value ${l.times} times, so it stayed at ${show(l.now)}. Use Change ${n} to count, or put Maths in between to work out ${n} + 1.`, ...at};
    if (l.from) return {title, text:`Set ${n} ran ${l.times} times and was given ${show(l.now)} each time. Follow the wire back from its Number pin to see why.`, ...at};
    return {title, text:`Set ${n} ran ${l.times} times and wrote ${show(l.now)} each time, because Set replaces the old value. To count, use Change ${n}, or work out ${n} + 1 with Maths and wire that into Set.`, ...at};
  }
  const lost = [], none = {shot:["Your shots hit an enemy, but nothing happened.", "No event says what a hit does. Wire Enemy hit into Get Component by Class, choose Health, and use Take Damage."], defeat:["An enemy has run out of HP, but it is still there.", "No event says what happens next. Add Destroy Actor, and wire Enemy into it."], hear:["An enemy heard a noise, but nothing happened.", "No event says what it does next. Try Set Movement Mode, with \u201cgo to the last noise it heard\u201d."],
    key:["The player touched a key, but nothing happened.", "No event says what a key does. You could set a Boolean called Has key to true, and then remove the key."], door:["The player reached a door, but it stayed shut.", "No event opens it. Destroy Actor takes the door away, so check for the key with a Branch first."], ouch:["A shot hit the player, but nothing happened.", "No event says what that does. Take Damage needs the player's Health component."]};
  objsOf(game.cfg).forEach(o => { none[o.id + "_dead"] = [`The ${o.name} has run out of HP, but it is still there.`, "No event says what happens next. Add Destroy Actor, and wire Self into it."]; if (o.comps.includes("Health")) none[o.id + "_hit"] = [`A shot hit the ${o.name}, but nothing happened.`, "No event says what a hit does. Wire Self into Get Component by Class, choose Health, and use Take Damage."]; });
  if (w.cut) return {title:`The ${w.cut.self.label} left the game too soon.`, text:"It was removed while one of its events was still waiting, so the nodes after Delay never ran. Put Destroy Actor last.", ev:w.cut.key, id:w.cut.id};
  for (const ev in none) if (w.unheard && w.unheard[ev] && !isUsed(game, ev)) return {title:none[ev][0], text:none[ev][1], ev, id:"ev"};
  for (const ev of ruleKeys(game.cfg)) {
    const r = game.rules[ev], flow = id => { const b = (r.nodes.find(n => n.id === id) || {}).b, d = b && defOf(b, game.cfg); return d && d.ins.some(p => p.id === "in") ? d : null; };
    if (isFn(ev) && isWired(game, ev) && !live.has(ev)) { const n = ruleName(game.cfg, ev); lost.push({title:`${n} never ran.`, text:`Nothing starts it. Choose an event or a key for it above its nodes, or add Call ${fnOf(game.cfg, ev).name} to an event that runs.`, ev, id:"ev"}); }
    r.nodes.forEach(n => {
      const d = n.b && flow(n.id); if (!d || r.wires.some(x => x.endsWith(`>${n.id}.in`))) return;
      lost.push({title:`${d.title} never ran.`, text:`Nothing is wired to its In pin, so no signal reaches it. Wire In to the event, or to Then on another node.`, ev, id:n.id, pin:n.id + ".in", mine:!!d.vid});
    });
  }
  return lost.find(x => x.mine) || lost[0] || null;
}

/* ---------- My Game: goals. Each one tests the learner's rules in a scratch copy of the game. ---------- */
const roomsOf = g => Array.from({length:Math.max(1, g.cfg.rooms.length)}, (_, i) => i + 1);
function trial(game, ev, setup, room) {
  const w = makeWorld(game.cfg, room), on = isFn(ev) ? (fnOf(game.cfg, ev) || {}).on : ev, of = ownerOf(game.cfg, ev), find = q => w.things.find(o => o.k === q) || spawn(w, q); let self = null;
  w.dice = () => .5; if (TOUCH.includes(on)) { const k = {shot:"enemy", ouch:"shot", defeat:"enemy", hear:"enemy"}[on] || on; w.touched = find(k); if (on === "shot") w.by = find("shot"); if (on === "hear") w.by = w.player; if (on === "defeat") w.touched.comps.Health.hp = 0; }
  if (of) { const e = (obEvent(on) || {}).on; w.self = self = find(of); w.touched = e === "touch" || e === "hear" ? w.player : e === "foe" ? find("enemy") : e === "hit" ? find("shot") : null; if (e === "dead" && self.comps.Health) self.comps.Health.hp = 0; }
  if (setup) setup(w);
  const t = self || w.touched, res = playEvent(game, w, self ? [ev, self, w.touched] : [ev, t, w.by]), kinds = (rule, ids) => ids.map(id => (game.rules[rule].nodes.find(n => n.id === id) || {}).b).filter(Boolean), deep = () => w.inside.flatMap(x => kinds(x.key, x.res.r.visited)), ran = kinds(ev, res.r.visited).concat(deep());
  res.inside = w.inside.slice();
  for (let i = 0; i < 12 && (w.later.length || w.asking) && !res.err; i++) {   // time passes, so that Wait blocks can finish, and questions get their first answer
    const x = w.asking ? null : w.later.sort((a, b) => a.at - b.at)[0]; if (x) w.clock = Math.max(w.clock, x.at); const more = playEvent(game, w, x ? ["later", x] : ["answer", "r1"]); res.err = more.err; ran.push(...kinds(more.ev, more.r.visited), ...deep()); res.inside.push(...w.inside);
  }
  return Object.assign(res, {w, t, gone:t && !w.things.includes(t), ran});
}
/* Plays the game with nobody at the controls for some seconds. False if a rule broke. */
function letPass(g, w, secs) {
  for (let i = 0; i < secs * 10; i++) for (const e of moveWorld(w, .1, {x:0, y:0}).concat(w.asking ? [["answer", "r1"]] : [])) if (["later", "tick", "frame", "newroom", "answer", "hear"].includes(e[0]) || /_(begin|tick|dead|hear)$/.test(e[0]) && w.things.includes(e[1])) { if (playEvent(g, w, e).err) return false; w.over = null; }
  return true;
}
/* The event that makes the player fire, tried on a fresh game. */
const gunOf = g => ["fire", "action"].concat(busyRules(g)).find(ev => isUsed(g, ev) && (a => !a.err && a.w.fired > 0)(trial(g, ev, w => g.cfg.vars.forEach(v => { if (v.type === "int" && !v.start) w.vars[v.id] = 5; }))));
const wayOut = (g, n) => { const w = makeWorld(g.cfg, n), e = w.things.find(t => t.k === "exit"); return !!e && flood(w, w.player)[w.cellOf(e)] < Infinity; };
const GOALS = [
  {title:"Collect each coin once", rule:"coin", text:"Coins already add 1 to the score, but they stay there and can be taken again and again. Make each one disappear.",
    hint:"Add Destroy Actor and wire it after Add to Score. It needs to know which coin, so wire Touched coin on the event into its Target actor.",
    test:g => { const a = trial(g, "coin"); return !a.err && a.w.score > 0 && a.gone; }},
  {title:"Make enemies dangerous", rule:"enemy", text:"Touching an enemy does nothing yet. Take some HP away from the player. A reference to the player's Health component is ready for you.",
    hint:"Add Add to HP and set a negative number, such as \u221225. Wire the event to it, then wire Component on Get Component by Class into its Target Health.",
    test:g => { const a = trial(g, "enemy", w => w.hp = 100); return !a.err && a.w.hp < 100; }},
  {title:"End the game at 0 HP", rule:"enemy", text:"HP can now fall below 0. When it runs out, show the KO screen, but only then.",
    hint:"After Add to HP, add a Branch. Add Get HP and wire the same Health component into it. Wire HP into Compare, set it to \"at most\" 0, wire the Answer to Condition, and True to Show KO Screen.",
    test:g => { const hit = hp => { const a = trial(g, "enemy", w => w.hp = hp); return a.err ? "err" : a.w.over; }; return hit(1) === "lose" && hit(100) === null; }},
  {title:"Give the player a way to win", rule:"exit", text:"The exit should win the game, but only once every coin has been collected.",
    hint:"Use a Branch again. Add Get Coins Left and Compare, and check that it is equal to 0.",
    test:g => roomsOf(g).some(n => {   // the last of several rooms may be the one that wins
      const early = trial(g, "exit", w => { if (!w.left) spawn(w, "coin"); }, n); if (early.err || early.w.over) return false;
      const late = trial(g, "exit", w => { for (let i = 0; i < 80 && w.left; i++) { const t = w.touched; w.touched = w.things.find(o => o.k === "coin"); if (playEvent(g, w, ["coin", w.touched]).err) break; w.touched = t; } w.over = null; }, n);
      return !late.err && late.w.left === 0 && late.w.over === "win"; })},
  {title:"Add a fair medkit", rule:"medkit", text:"A medkit should heal the player and then disappear. HP must never go above 100.",
    hint:"First get the target: wire Get Player Character into Get Component by Class and choose Health. Then run Add to HP with a positive number, Clamp HP, and Destroy Actor. The first two need the Health component. Destroy Actor needs Touched medkit.",
    test:g => [50, 95].every(hp => { const a = trial(g, "medkit", w => w.hp = hp); return !a.err && a.w.hp > hp && a.w.hp <= 100 && a.gone; })},
  {title:"Send in a wave", rule:"start", text:"Add at least three more coins or enemies, using a single Spawn node and a loop. You can use any event you like.",
    hint:"Add For Loop, and wire its Loop body to a Spawn node. The number on For Loop sets how many.",
    test:g => busyRules(g).some(ev => { const a = trial(g, ev); return !a.err && a.w.spawned >= 3 && a.ran.some(b => b === "repeat" || b === "each"); })},
  {title:"Control a component", rule:"enemy", text:"Reach into an actor and switch one of its components off. For example, an enemy that hits you could freeze, or vanish but stay dangerous.",
    hint:"Wire Touched enemy to a new Get Component by Class and choose Character Movement. Wire that to Set Active, set to off. Then wire the event flow through it.",
    test:g => busyRules(g).some(ev => { const a = trial(g, ev); return !a.err && a.w.switched > 0; })},
  {title:"Make your own variable", rule:"set", text:"Your game can only remember what you give it a variable for. In Settings, add one of your own, such as Lives. Then use its Set or Change node in any event.",
    hint:"Open Settings and select Add a variable. Then open an event, select Add a node, and your variable is at the top of the list. Wire the event flow through its Set or Change node.",
    test:g => g.cfg.vars.length > 0 && busyRules(g).some(ev => { const a = trial(g, ev); return !a.err && a.ran.some(b => WRITES.test(b)); })},
  {title:"Let your variable decide", rule:"coin", text:"Now make the game act on what it remembers. Read your variable in an event and let its value choose between two routes.",
    hint:"Add your variable's own node to read it. A Boolean can go straight into Condition on a Branch. A number or some text goes through Compare first. Something must also change the variable, or it always picks the same route.",
    test:g => EVENTS.filter(ev => isWired(g, ev)).concat([...liveFns(g)]).some(ev => decides(g, ev))},
  {title:"Write your own function", rule:"func", text:"Some of your nodes do the same job in more than one place. Build that job once in a function, then call it from two places, handing over a different value each time.",
    hint:"Damage is a good one. Open My function and name it Hurt. Wire its Number into Add to HP, then check for 0 HP. Add Call Hurt to On Begin Overlap (Enemy) with \u221225, and to Timer (Every Second) with \u22121. Remember to take the old damage nodes out.",
    test:g => { const runs = busyRules(g).map(ev => [ev, trial(g, ev)]).filter(([, a]) => !a.err), from = (k, f, ids) => ids.filter(id => g.rules[k].nodes.some(n => n.id === id && callee(n.b) === f)).map(id => k + " " + id);
      return g.cfg.funcs.some(({id:f}) => g.rules[f].wires.some(w => /^ev\.(?!out>)/.test(w)) && new Set(runs.filter(([, a]) => a.inside.some(x => x.key === f && x.res.r.visited.length)).flatMap(([ev, a]) => from(ev, f, a.r.visited).concat(a.inside.flatMap(x => from(x.key, f, x.res.r.visited))))).size > 1); }},
  {more:true, title:"Make a clock", rule:"tick", text:"Count the minutes and seconds in two Integers of your own, Minutes and Seconds. After 125 seconds they should read 2 and 5.",
    hint:"There are two ways. Add 1 to Seconds every second, and when it is at least 60, add 1 to Minutes and set Seconds to 0. Or work both out from Get Game Time in Seconds: divide by 60 for Minutes, and use the remainder after dividing by 60 for Seconds.",
    test:g => { const a = clockAt(g, 125), b = clockAt(g, 190), n = Object.keys(a || {}); return !!a && !!b && n.some(m => n.some(k => m !== k && a[m] === 2 && a[k] === 5 && b[m] === 3 && b[k] === 10)); },
    tell:g => { const a = clockAt(g, 125); return a && Object.keys(a).length > 1 ? `Right now, after 125 seconds: ${g.cfg.vars.filter(v => v.id in a).map(v => `${v.name} is ${show(a[v.id])}`).join(", ")}.` : ""; }},
  {more:true, title:"Let each enemy carry its own damage", rule:"enemy", text:"A big enemy should hurt more than a small one. Take away the Damage of the enemy that was touched, not a number typed on the node.",
    hint:"Wire Touched enemy into Get Damage, then wire Damage into the number on Take Damage. Take Damage also needs the player's Health component. Take the old Add to HP node out, so a hit does not count twice.",
    test:g => { const hit = d => { const a = trial(g, "enemy", w => { w.hp = 100; w.touched.damage = d; }); return a.err ? NaN : 100 - a.w.hp; }; return hit(10) > 0 && hit(40) > hit(10); }},
  {more:true, title:"Send in a boss", rule:"tick", text:"Bring in one enemy that is bigger and hits harder than the rest, at a spot you choose. You could wait until 10 seconds have passed.",
    hint:"Add Spawn Enemy at Location. X and Y choose the spot, and Size and Damage make it a boss. For the wait, put a Branch before it, and use Compare to check that Get Game Time in Seconds is equal to 10.",
    test:g => { const boss = w => w.things.some(t => t.k === "enemy" && t.size >= 1.5 && t.damage > 10); return busyRules(g).some(ev => { const a = trial(g, ev); return !a.err && boss(a.w); }) || (g.rules.tick.nodes.some(n => ["enemyat","size","call"].includes(n.b)) && !!clockAt(g, 60, boss)); }},
  {more:true, title:"Set a trigger box", rule:"zone", text:"Place a trigger box in Level, then make something happen when the player walks into it. It could be a trap, a safe place or a secret.",
    hint:"Open Level and select Add a trigger box. Then open On Begin Overlap (Trigger Box) and wire anything to it. For a trap that works only once, finish with Destroy Actor, and wire Touched box into it.",
    test:g => { const a = trial(g, "zone"); return g.cfg.boxes.length > 0 && !a.err && a.ran.some(b => (defOf(b, g.cfg) || {}).kind === "action"); }},
  {more:2, title:"Draw your own level", rule:"map", text:"Draw a room with at least 6 squares of wall, and leave the player a way through to the exit.",
    hint:"Open Level and select Draw the level. Choose Wall, then click or drag across the squares. Doors count as a way through.",
    test:g => g.cfg.rooms.some((r, i) => r.split("#").length > 6 && wayOut(g, i + 1)),
    tell:g => { const i = g.cfg.rooms.findIndex((r, n) => r.split("#").length > 6 && !wayOut(g, n + 1)); return i < 0 ? "" : `Right now, walls shut the player off from the exit in room ${i + 1}.`; }},
  {more:2, title:"Fight back", rule:"fire", text:"Let the player fire a shot, and make a hit take away some of the enemy's HP. That is two events: one sends the shot, and the other waits for it to hit.",
    hint:"In Input F, add Spawn Projectile and wire Get Player Character into its Target actor. Then open On Hit (Enemy), wire Enemy hit into Get Component by Class, choose Health, and add Take Damage.",
    test:g => { if (!gunOf(g)) return false; const a = trial(g, "shot"); return !a.err && (a.gone || a.t.comps.Health.hp < 20); }},
  {more:2, title:"Clear away the defeated", rule:"defeat", text:"An enemy at 0 HP keeps walking, because no event says otherwise. Take it out of the game when its HP runs out, and give the player something for it.",
    hint:"Open On Death (Enemy), and add Destroy Actor with Enemy wired into it. Then add to the score, or use Spawn Actor from Class to drop a coin.",
    test:g => { const a = trial(g, "defeat"); return !a.err && a.gone && a.ran.length > a.ran.filter(b => b === "remove" || b === "player").length; }},
  {more:2, title:"Add a cooldown", rule:"fire", text:"Holding a trigger should not empty the whole gun at once. After a shot, make the player wait before the next one.",
    hint:"Make a Boolean called Ready that starts as true. When F is pressed, check it with a Branch. On True: set Ready to false, fire, Delay, and then set Ready back to true. The Cooldown node does all of that in one.",
    test:g => { const ev = gunOf(g); if (!ev) return false; const w = makeWorld(g.cfg), press = () => { w.over = null; return !playEvent(g, w, [ev, null]).err; }; if (playEvent(g, w, ["start", null]).err || !press() || !w.fired) return false; const n = w.fired; if (!press() || w.fired > n) return false; return letPass(g, w, 6) && w.fired === n && press() && w.fired > n; }},
  {more:2, title:"Give the player a new move", rule:"func", text:"Make a function that starts on a key you choose, such as a dash on E or a sprint on Q.",
    hint:"In the Event Graph, select Add event and name it Dash. Set its key to E. Then add Launch Character, wire Get Player Character into Target actor, and choose the way it faces. For a sprint, use Set Max Speed, and make a second event that slows the player when the key is released.",
    test:g => g.cfg.funcs.some(f => ownKey(f) && isWired(g, f.id) && (a => !a.err && a.ran.some(b => !/^(player|getc|branch|cmp|math|get:.*)$/.test(b)))(trial(g, f.id)))},
  {more:2, title:"Build a function out of functions", rule:"func", text:"Let one function call another. A big job, such as Game over, can be made of small ones that each do one thing.",
    hint:"Make a function called Hurt, which takes away HP and plays a sound. Then make one called Trap that calls Hurt and also shows a message. Call Trap from an event, and look at which nodes run.",
    test:g => busyRules(g).some(ev => { const a = trial(g, ev), ran = a.inside.filter(x => x.res.r.visited.length); return !a.err && ran.some(x => x.res.r.visited.some(id => { const f = callee((g.rules[x.key].nodes.find(n => n.id === id) || {}).b); return f && ran.some(y => y.key === f); })); })},
  {more:2, title:"Lock a door", rule:"door", text:"Put a door and a key in your level. The door should only open for a player who has picked up the key.",
    hint:"Make a Boolean called Has key. Touching a key sets it to true and removes the key. Touching a door checks it with a Branch, and True goes to Destroy Actor with Touched door wired in.",
    test:g => { const w = makeWorld(g.cfg); let d = w.things.find(t => t.k === "door"), k = w.things.find(t => t.k === "key"); if (!d) d = spawn(w, "door"); if (!k) k = spawn(w, "key"); const shut = () => w.things.includes(d) && d.comps.Collider.on, go = (ev, t) => { w.over = null; return !playEvent(g, w, [ev, t]).err && letPass(g, w, 3); }; return go("door", d) && shut() && go("key", k) && (!shut() || (go("door", d) && !shut())); }},
  {more:2, title:"Build a second room", rule:"exit", text:"Draw another room, and make an event that takes the player there.",
    hint:"Open Level and select Add a room. Then open On Begin Overlap (Exit) and use Open Level. Get Current Room and a Branch can tell the first exit from the last one.",
    test:g => g.cfg.rooms.length > 1 && busyRules(g).some(ev => [null, w => { w.things = w.things.filter(t => t.k !== "coin" && t.k !== "enemy"); w.left = 0; }, w => { w.things = w.things.filter(t => t.k !== "coin" && t.k !== "enemy"); w.left = 0; g.cfg.vars.forEach(v => { if (v.type === "bool") w.vars[v.id] = true; }); }].some(f => { const a = trial(g, ev, f); return !a.err && a.w.room > 1; }))},
  {more:2, title:"Make a class of your own", rule:"kit", text:"Design something new for your game, with its own components. Then give it an event that you wrote yourself.",
    hint:"Open Classes and select New class. Start from the empty one, or change what a ready-made one does. A good first event: On Begin Overlap (Player), then Show Speech Bubble with Self wired in.",
    test:g => obKeys(g.cfg).concat(g.cfg.funcs.filter(f => f.of).map(f => f.id)).some(k => !fromKit(g.rules[k]) && isWired(g, k) && (a => !a.err && a.ran.some(b => !/^(self|player|getc|branch|cmp|math|get:.*)$/.test(b)))(trial(g, k)))}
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
  const live = new Set(funcsOf(g.cfg).filter(f => f.on || f.key).map(f => f.id)), look = EVENTS.concat(obKeys(g.cfg), [...live]);
  for (const k of look) callsIn(g, k).forEach(f => { if (!live.has(f)) { live.add(f); look.push(f); } });
  return live;
}
/* True when a Branch takes both routes depending on a variable that some rule changes. */
function decides(g, ev) {
  const r = g.rules[ev], changed = new Set(Object.values(g.rules).flatMap(x => x.nodes.filter(n => WRITES.test(n.b || "") && x.wires.some(w => w.endsWith(`>${n.id}.in`))).map(n => n.b.split(":")[1])));
  const feeds = id => r.wires.filter(w => w.split(">")[1].split(".")[0] === id && !/\.in$/.test(w)).map(w => w.split(">")[0].split(".")[0]);
  return r.nodes.filter(n => n.b === "branch").some(br => {
    const seen = new Set(), todo = [br.id]; while (todo.length) feeds(todo.pop()).forEach(x => { if (!seen.has(x)) { seen.add(x); todo.push(x); } });
    return r.nodes.filter(n => seen.has(n.id) && /^(get|is):/.test(n.b || "")).map(n => g.cfg.vars.find(v => v.id === n.b.split(":")[1])).filter(v => v && changed.has(v.id)).some(v => {
      const nums = [-1, 0, 1, 2, 5, 10, 100, 1000].concat(...Object.entries(r.ops).filter(([k]) => /#$/.test(k)).map(([, n]) => [n - 1, +n, +n + 1])), words = ["", "a", v.start].concat(Object.entries(r.ops).filter(([k]) => /\$$/.test(k)).map(([, t]) => t));
      const vals = {int:nums, float:nums, bool:[true, false], string:words, ref:[null, "player"], ints:[[], [1], [2], [1, 2, 3, 4]], list:[[], v.start, ["a"]].concat(words.map(x => [x])), refs:[[], ["player"]], enum:(v.names || []).map(n => n.name)}[v.type];
      return [null, w => { w.left = 0; }, w => { w.hp = 0; }].some(also => {
        const got = new Set(); for (const x of vals) { const a = trial(g, ev, w => { if (also) also(w); w.vars[v.id] = Array.isArray(x) ? x.map(y => y === "player" ? w.player : y) : x === "player" ? w.player : x; }); if (!a.err && a.r.visited.includes(br.id)) got.add(a.r.vals[br.id]); if (got.size > 1) return true; }
      });
    });
  });
}
const IDEAS = ["Make a barrel that explodes. When it runs out of HP, use Get All Actors of Class and For Each Loop to damage every enemy, then remove the barrel.",
  "Make a shopkeeper. Give a friendly character an event that takes 5 from the score and heals the player, but only if the score is at least 5.",
  "Make a crate that the player can push. When the player touches it, use Launch Character on Self, away from the player.",
  "Make a boss from the empty class: size 3, lots of Health, and a function called Rage that sets a new movement mode when its HP is low.",
  "Fire in every direction at once. Use Repeat 8 times, and add 45 to a variable that is wired into Turn.",
  "Give the player a dash: Launch Character, the way it faces, with a cooldown.",
  "Make somebody to talk to. Paint an enemy blue, make it stand still, and use Say when the player comes near.",
  "Flash an enemy white when it is hit. Set Material, Delay 0.1 seconds, then set it back to its own colour.",
  "Hide a trap: a trigger box that builds walls behind the player with Spawn Actor from Class.",
  "Make the game harder over time. Use the remainder of Get Game Time in Seconds divided by 10, and spawn an enemy each time it is equal to 0.",
  "Make a boss that starts to chase the player when they come closer than 3 squares. Use Get Distance To and Set Movement Mode.",
  "Place a trigger box over some lava. Every second, use Is Overlapping Trigger Box to hurt a player who is still standing there.",
  "Make a String called Clock and fill it with Append, so the screen shows the minutes and seconds together.",
  "Make an Enum called State with Patrol, Chase and Attack. Every second, use Switch on State, and give each state its own route. You have made a state machine.",
  "Make an Enum called Mood with Calm and Angry. Touching a medkit sets it to Angry, and enemies only hurt the player when it is Angry.",
  "Make an Integer called Lives. Take one away at 0 HP, set HP back to 100, and only show the KO screen when Lives is 0.",
  "Make a Boolean called Has key. A medkit sets it to true, and the exit only opens when it is true.",
  "Make an Integer called Combo that goes up with every coin and resets when an enemy hits. Add Combo to the score.",
  "Make an Object reference called Last enemy. Remember the enemy that hit you, then remove it when the player presses Space.",
  "Use Random Integer in Range and Compare to give coins a 1 in 6 chance of spawning an enemy.",
  "Make a Float called Boost. Grow it by 0.5 with each coin and use it to set the player's speed.",
  "Freeze every enemy when the player gets a medkit, using Get All Actors of Class and For Each Loop.",
  "Take away 1 HP every second, so standing still is risky."];
const builtHere = g => { const as = Object.keys(g.rules).filter(k => g.rules[k].kit && g.rules[k].kit === printOf(g.rules[k])); return as.length ? {...g, rules:{...g.rules, ...Object.fromEntries(as.map(k => [k, blankRule()]))}} : g; };   // rules that came with a ready-made, and have not been changed, count as empty
const goalsMet = g => (mine => GOALS.map(o => { try { return !!o.test(mine); } catch (e) { return false; } }))(builtHere(g));

/* ---------- Arcade: ten finished games. The first five each run on a different type of variable. The sixth uses spawning, maths and a trigger box, the next two use what chapter 2 teaches, and the last two use sight, light, bars and phases. ----------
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
    tries:[["tick", "Which node takes a second away? Which one decides that the game is over?"], ["coin", "Set Change Time left to 3. Play again. Is the game still exciting?"], ["enemy", "Make each enemy steal 5 seconds, then try to win anyway."]]},
  {id:"key", type:"bool", runs:"Has key", how:"One of the coins hides the key. Find it, then get to the exit without losing all your HP. A medkit gives you 50 back.",
    cfg:{title:"Key hunt", speed:4, coins:14, enemies:7, medkits:1, look:"cave", vars:[["Has key", "bool", false]]},
    rules:{
      coin:rule("points remove branch get:v1 branch logic cmp rand cmp left set:v1 message", "ev.out>n1.in n1.out>n2.in ev.touched>n2.t n2.out>n3.in n4.v>n3.c n3.f>n5.in n8.v>n7.a n10.v>n9.a n7.v>n6.a n9.v>n6.b n6.v>n5.c n5.t>n11.in n11.out>n12.in", {"n1#":1, n6:"or", n7:"==", "n7#":1, "n8#":10, n9:"==", "n9#":0, n11:"true", "n12$":"You found the key!"}),
      enemy:rule(HURTS, HURT(), HURTOPS(-34)),
      medkit:rule("health player getc clamp remove", "ev.out>n1.in n2.v>n3.a n3.v>n1.t n1.out>n4.in n3.v>n4.t n4.out>n5.in ev.touched>n5.t", {"n1#":50, n3:"Health"}),
      exit:rule("branch get:v1 win message", "ev.out>n1.in n2.v>n1.c n1.t>n3.in n1.f>n4.in", {"n4$":"Locked. Find the key."})},
    tries:[["exit", "Follow the Branch. What does Has key have to be for you to win?"], ["coin", "Change Random Integer in Range from 10 to 2. How soon do you find the key now?"], ["enemy", "Make a hit take the key away. Add Set Has key and choose false."]]},
  {id:"chase", type:"float", runs:"Boost", how:"Every coin makes you faster. Every enemy takes your speed away. Collect 15 coins, then catch the exit, which runs off until you have them.",
    cfg:{title:"Paper chase", speed:3, coins:3, enemies:3, medkits:0, look:"ink", vars:[["Boost", "float", 3]]},
    rules:{
      coin:rule("points remove add:v1 speed player getc get:v1 coin branch cmp rand enemy", "ev.out>n1.in n1.out>n2.in ev.touched>n2.t n2.out>n3.in n3.out>n4.in n5.v>n6.a n6.v>n4.t n7.v>n4.n n4.out>n8.in n8.out>n9.in n11.v>n10.a n10.v>n9.c n9.t>n12.in", {"n1#":1, "n3#":.4, n6:"Movement", n10:"==", "n10#":1, "n11#":4}),
      enemy:rule("set:v1 speed player getc get:v1 health getc branch cmp hp lose", "ev.out>n1.in n1.out>n2.in n3.v>n4.a n4.v>n2.t n5.v>n2.n n2.out>n6.in n3.v>n7.a n7.v>n6.t n6.out>n8.in n7.v>n10.t n10.v>n9.a n9.v>n8.c n8.t>n11.in", {"n1#":3, n4:"Movement", "n6#":-25, n7:"Health", n9:"<=", "n9#":0}),
      exit:rule("branch cmp score win place message", "ev.out>n1.in n3.v>n2.a n2.v>n1.c n1.t>n4.in n1.f>n5.in ev.touched>n5.t n5.out>n6.in", {n2:">=", "n2#":15, "n6$":"The exit ran away!"})},
    tries:[["coin", "Boost changes first and Set Max Speed comes after. What would happen if you swapped them?"], ["coin", "Change 0.4 to 1.5. When does going faster stop being fun?"], ["enemy", "Make a hit take away only 1 from Boost, using a Change node in place of Set."]]},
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
    tries:[["enemy", "Tagged holds one enemy at a time. What happens to the first if you touch a second?"], ["action", "Why does this event check Is Valid before it removes anything?"], ["enemy", "Swap Character Movement for Static Mesh. Now tagged enemies vanish. Is that easier or harder?"]]},
  {id:"wave", type:"int", runs:"Wave", how:"Every 8 seconds a new enemy arrives, bigger than the last, and it hits harder. Stand in the blue box to heal. The exit opens at wave 4.",
    cfg:{title:"Night watch", speed:5, coins:8, enemies:0, medkits:0, chase:true, look:"night", vars:[["Wave", "int", 0]], boxes:[{x:2, y:6.5, w:3, d:2, show:true}]},
    rules:{
      start:rule("message", "ev.out>n1.in", {"n1$":"Hold out until wave 4"}),
      coin:rule("points remove", "ev.out>n1.in n1.out>n2.in ev.touched>n2.t", {"n1#":1}),
      tick:rule("branch cmp math time add:v1 enemyat get:v1 math branch inside player getc health clamp", "ev.out>n1.in n4.v>n3.a n3.v>n2.a n2.v>n1.c n1.t>n5.in n5.out>n6.in n7.v>n6.size n7.v>n8.a n8.v>n6.damage n6.out>n9.in n1.f>n9.in n11.v>n10.t n10.v>n9.c n9.t>n13.in n11.v>n12.a n12.v>n13.t n13.out>n14.in n12.v>n14.t", {n2:"==", "n2#":0, n3:"%", "n3#":8, "n5#":1, "n6#x":10, "n6#y":1.5, "n6#speed":1.5, n8:"*", "n8#":10, n10:"1", n12:"Health", "n13#":8}),
      enemy:rule("hurt player getc getdmg branch cmp hp lose setpos", "ev.out>n1.in n2.v>n3.a n3.v>n1.t ev.touched>n4.t n4.v>n1.n n1.out>n5.in n3.v>n7.t n7.v>n6.a n6.v>n5.c n5.t>n8.in n5.f>n9.in ev.touched>n9.t", {n3:"Health", n6:"<=", "n6#":0, "n9#x":10, "n9#y":1.5}),
      zone:rule("message", "ev.out>n1.in", {"n1$":"Stay here to heal"}),
      exit:rule("branch cmp get:v1 win message", "ev.out>n1.in n3.v>n2.a n2.v>n1.c n1.t>n4.in n1.f>n5.in", {n2:">=", "n2#":4, "n5$":"The exit opens at wave 4"})},
    tries:[["tick", "Which nodes decide that a wave comes every 8 seconds? Change the 8 to 3 and play again."], ["tick", "Size is wired to Wave. What else could grow with each wave?"], ["enemy", "Each enemy carries its own Damage. What changes if you take out that wire and type 10?"]]},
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
    tries:[["door", "Which node uses up a key? Take it out. What happens to the game when one key opens every door?"], ["exit", "Switch gives each room its own route. Add a third room in Level. Which routes have to change?"], ["enemy", "Launch Character knocks the player back. Try 4 squares. Is a hit now more dangerous, or less?"]]},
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
    tries:[["fire", "Ready turns false, and Wait turns it back. Change 0.4 to 0.1. What is lost when there is no cooldown?"], ["fire", "Change the menu on Spawn Projectile to the way it faces. Now you have to turn towards each enemy."], ["defeat", "Add Spawn Actor from Class, so that a defeated enemy leaves a medkit behind. Then write the event that uses it."]]},
  {id:"heist", type:"int", runs:"Alarm", how:"It is dark, and the guards have good eyes. Take every coin in both rooms and get out. Each second that a guard can see you sets off the alarm a little more.",
    cfg:{title:"Night heist", speed:4.5, coins:0, enemies:0, medkits:0, look:"cave", vars:[["Alarm", "int", 0]],
      rooms:[[
        "p..#....c...",
        "...#.##.##..",
        ".#.....e....",
        ".#.###.#.##.",
        "....c..#....",
        ".##.#..#.e..",
        "....#....#..",
        "c...#..c.#.x"].join(""), [
        "p....#...c..",
        ".##..#.##...",
        "..#....#..e.",
        "..#.##.#.##.",
        ".e...#......",
        ".##..#.#.##.",
        "...#...#....",
        "c..#.c.#...x"].join("")]},
    rules:{
      start:rule("light music message", "ev.out>n1.in n1.out>n2.in n2.out>n3.in", {n1:"torch", n2:"spooky", "n3$":"Stay out of their sight"}),
      tick:rule("each all branch see player add:v1 say mind mind bar get:v1 branch cmp lose", "ev.out>n1.in n2.v>n1.l n1.body>n3.in n4.v>n3.c n1.el>n4.t n5.v>n4.b n3.t>n6.in n6.out>n7.in n1.el>n7.t n7.out>n8.in n1.el>n8.t n3.f>n9.in n1.el>n9.t n1.done>n10.in n11.v>n10.v n10.out>n12.in n11.v>n13.a n13.v>n12.c n12.t>n14.in",
        {n2:"enemy", "n4#n":3, "n6#":1, "n7$":"Who is there?", n8:"chase", n9:"patrol", "n10$name":"Alarm", "n10#top":10, n13:">=", "n13#":10}),
      coin:rule("points sound burst remove", "ev.out>n1.in n1.out>n2.in n2.out>n3.in ev.touched>n3.t n3.out>n4.in ev.touched>n4.t", {"n1#":1, n2:"coin", n3:"stars"}),
      enemy:rule("add:v1 shake sound push player message", "ev.out>n1.in n1.out>n2.in n2.out>n3.in n3.out>n4.in n5.v>n4.t ev.touched>n4.b n4.out>n6.in", {"n1#":2, "n2#":3, n3:"alarm", n4:"away", "n4#":3, "n6$":"Run!"}),
      exit:rule("branch cmp left switch room goroom win message join left", "ev.out>n1.in n3.v>n2.a n2.v>n1.c n1.t>n4.in n5.v>n4.v n4.r1>n6.in n4.r2>n7.in n1.f>n8.in n10.v>n9.a n9.v>n8.n", {n2:"==", "n2#":0, "n6#":2, "n9$":"Coins left in this room: "})},
    tries:[["tick", "Follow the loop body. What has to be true before the alarm goes up?"], ["tick", "Change 3 squares to 6, then try again. Which walls matter more now?"], ["start", "Turn the light back to normal. Is it an easier game, or just a different one?"]]},
  {id:"grub", type:"int", runs:"Phase", how:"Grub is huge, and gets angrier the more you hit. Press F to fire at the nearest enemy. Keep moving, dodge the shots, and look out for medkits.",
    cfg:{title:"Big Grub", speed:5, coins:0, enemies:0, medkits:1, look:"night", vars:[["Phase", "int", 1], ["Grub", "ref", null]], rooms:["............" + ".#........#." + "............" + "...#....#..." + "...#....#..." + "............" + ".#........#." + "p...........".replace(/.$/, "x")]},
    rules:{
      start:rule("enemyat set:v2 mind music bar message", "ev.out>n1.in n1.out>n2.in n1.made>n2.n n2.out>n3.in n1.made>n3.t n3.out>n4.in n4.out>n5.in n5.out>n6.in", {"n1#x":9.5, "n1#y":2.5, "n1#size":2.6, "n1#speed":2.4, "n1#damage":20, "n1#hp":220, n3:"patrol", n4:"boss", "n5$name":"Big Grub", "n5#v":220, "n5#top":220, "n6$":"Press F to fire"}),
      fire:rule("cool shoot player near sound", "ev.out>n1.in n1.go>n2.in n3.v>n2.t n3.v>n4.t n4.v>n2.b n2.out>n5.in", {"n1#":.35, n2:"aim", n4:"enemy", n5:"laser"}),
      shot:rule("hurt getc getdmg bar get:v2 getc hp switch get:v1 branch cmp set:v1 mind tint say branch cmp set:v1 enemyat enemyat shake", "ev.out>n1.in ev.touched>n2.a n2.v>n1.t ev.by>n3.t n3.v>n1.n n1.out>n4.in n5.v>n6.a n6.v>n7.t n7.v>n4.v n4.out>n8.in n9.v>n8.v n8.r1>n10.in n7.v>n11.a n11.v>n10.c n10.t>n12.in n12.out>n13.in n5.v>n13.t n13.out>n14.in n5.v>n14.t n14.out>n15.in n5.v>n15.t n8.r2>n16.in n7.v>n17.a n17.v>n16.c n16.t>n18.in n18.out>n19.in n19.out>n20.in n20.out>n21.in",
        {n2:"Health", "n4$name":"Big Grub", "n4#top":220, n6:"Health", n11:"<=", "n11#":150, "n12#":2, n13:"chase", n14:"orange", "n15$":"Now I am angry!", n17:"<=", "n17#":75, "n18#":3, "n19#x":1, "n19#y":.5, "n19#hp":20, "n19#speed":2.5, "n19#damage":10, "n20#x":11, "n20#y":4.5, "n20#hp":20, "n20#speed":2.5, "n20#damage":10, "n21#":3}),
      defeat:rule("branch cmp hp getc get:v2 once burst slow wait slow win burst chance branch getpos spawnat remove", "ev.out>n1.in n5.v>n4.a n4.v>n3.t n3.v>n2.a n2.v>n1.c n1.t>n6.in n6.out>n7.in n5.v>n7.t n7.out>n8.in n8.out>n9.in n9.out>n10.in n10.out>n11.in n1.f>n12.in ev.touched>n12.t n12.out>n14.in n13.v>n14.c n14.t>n16.in ev.touched>n15.t n15.x>n16.x n15.y>n16.y n16.out>n17.in n14.f>n17.in ev.touched>n17.t",
        {n2:"<=", "n2#":0, n4:"Health", n7:"boom", "n8#":.3, "n9#":.6, "n10#":1, n12:"smoke", "n13#n":50, n16:"medkit"}),
      tick:rule("branch cmp get:v1 shoot get:v2 player branch cmp math time medkit", "ev.out>n1.in n3.v>n2.a n2.v>n1.c n1.t>n4.in n5.v>n4.t n6.v>n4.b n4.out>n7.in n1.f>n7.in n10.v>n9.a n9.v>n8.a n8.v>n7.c n7.t>n11.in", {n2:">=", "n2#":2, n4:"aim", "n4#speed":5, "n4#damage":10, n8:"==", "n8#":0, n9:"%", "n9#":12}),
      ouch:rule("hurt player getc getdmg branch cmp hp lose", "ev.out>n1.in n2.v>n3.a n3.v>n1.t ev.touched>n4.t n4.v>n1.n n1.out>n5.in n3.v>n7.t n7.v>n6.a n6.v>n5.c n5.t>n8.in", {n3:"Health", n6:"<=", "n6#":0}),
      enemy:rule("hurt player getc getdmg push branch cmp hp lose", "ev.out>n1.in n2.v>n3.a n3.v>n1.t ev.touched>n4.t n4.v>n1.n n1.out>n5.in ev.touched>n5.b n2.v>n5.t n5.out>n6.in n3.v>n8.t n8.v>n7.a n7.v>n6.c n6.t>n9.in", {n3:"Health", n5:"away", "n5#":3, n7:"<=", "n7#":0}),
      medkit:rule("health player getc clamp burst remove", "ev.out>n1.in n2.v>n3.a n3.v>n1.t n1.out>n4.in n3.v>n4.t n4.out>n5.in n2.v>n5.t n5.out>n6.in ev.touched>n6.t", {"n1#":40, n3:"Health", n5:"hearts"}),
      exit:rule("message", "ev.out>n1.in", {"n1$":"Beat Grub first"})},
    tries:[["shot", "Phase starts at 1. Find the two nodes that change it. What else happens each time?"], ["shot", "Add a fourth phase. What does Grub do that nobody expects?"], ["tick", "Grub fires once a second from phase 2. Make it fire three shots that spread out, using Turn."]]}
];
function arcadeGame(a) {
  const g = blankGame(), {vars, ...cfg} = a.cfg; Object.assign(g.cfg, {enemies:0, chase:false, hp:100, view:"3d"}, clone(cfg), {vars:vars.map(([name, type, start], i) => ({id:"v" + (i + 1), name, type, start, show:type !== "ref"}))});
  Object.keys(RULES).forEach(k => g.rules[k] = a.rules[k] ? clone(a.rules[k]) : k === "action" ? jumpRule() : blankRule());
  return Object.assign(g, {next:50, tab:a.tries[0][0]});
}

/* ---------- Mechanics: sixteen things to build in My Game ----------
   Each one is {id, name, is, need, think, hints, blocks, cfg, rules, tries, test}. cfg and rules make a small game that works, in the same
   form as an arcade game. blocks names the rule that a learner's own copy goes into. test looks at what a game does, not at how it was
   built, so any way of making the mechanic counts. */
const at0 = (w, k, dx, dy) => { const t = spawn(w, k); t.x = w.player.x + dx * SQ; t.y = w.player.y + dy * SQ; t.mind = "still"; return t; };
const clearOut = w => { w.things = w.things.filter(t => t.k === "exit" || t.k === "zone" || t === w.touched); w.left = 0; Object.assign(w.player, {x:160, y:160, fx:1, fy:0}); w.score = Math.max(w.score, 50); w.solid = []; };
const keyRules = g => ["action", "fire"].concat(funcsOf(g.cfg).filter(f => ownKey(f)).map(f => f.id)).filter(ev => isUsed(g, ev) || isFn(ev) && isWired(g, ev));
/* Lets the clock run after a rule, and calls seen(w) after every step. Questions get the first answer. */
function watchOn(g, w, secs, seen) {
  for (let i = 0; i < secs * 10; i++) {
    for (const e of moveWorld(w, .1, {x:0, y:0}).concat(w.asking ? [["answer", "r1"]] : [])) if (["later", "answer"].includes(e[0]) && playEvent(g, w, e).err) return false;
    w.over = null; if (seen(w)) return true;
  }
  return false;
}
const runOn = (g, ev, setup) => { const w = makeWorld(g.cfg); w.dice = () => .5; clearOut(w); const t = setup ? setup(w) : null; const r = playEvent(g, w, [ev, t || null]); return {w, err:r.err}; };
const some = (g, l, f) => l.some(ev => { try { return f(ev); } catch (e) { return false; } });
const moving = p => Math.hypot(p.kx || 0, p.ky || 0) > 1 || !!p.gl;
const foeHp = t => t.comps.Health ? t.comps.Health.hp : 0;
const RECIPES = [
  {id:"dash", size:0, name:"Dash", is:"Press F to burst forwards. Then there is a short wait before you can do it again.", need:["vec","cooldown"],
    think:"What would players do if there were no wait at all?",
    hints:["Which event starts it? Which node shoves an actor a short way?", "Input F goes into Cooldown. Only the Ready route should reach Launch Character.", "Wire Get Player Character into Target actor, choose the way it faces, and set Strength to 3."],
    blocks:["fire"], cfg:{title:"Dash", speed:4, coins:10, enemies:4, medkits:0, chase:true, look:"meadow", vars:[]},
    rules:{fire:rule("cool push player burst sound", "ev.out>n1.in n1.go>n2.in n3.v>n2.t n2.out>n4.in n3.v>n4.t n4.out>n5.in", {"n1#":1, n2:"face", "n2#":3, n4:"smoke", n5:"power"}),
      coin:rule("points remove", "ev.out>n1.in n1.out>n2.in ev.touched>n2.t", {"n1#":1}), enemy:rule(HURTS, HURT(), HURTOPS(-20)), exit:rule("win", "ev.out>n1.in")},
    tries:[["fire", "Change the cooldown to 0.1. How does it change the way you play?"], ["fire", "Play a different effect when it is not ready. The signal is waiting at Not yet."]],
    test:g => some(g, keyRules(g), ev => { const {w, err} = runOn(g, ev), p = w.player; if (err || !moving(p)) return false; p.kx = p.ky = 0; p.gl = null; playEvent(g, w, [ev, null]); if (moving(p)) return false; w.clock += 61; w.later = []; playEvent(g, w, [ev, null]); return moving(p); })},
  {id:"combo", size:0, name:"Rising coins", is:"Every coin sounds a little higher than the last one, until an enemy touches you.", need:["sound","variable"],
    think:"How can a sound tell players that they are doing well, without any words?",
    hints:["Play Sound with Pitch has a Pitch pin. What could be different from one coin to the next?", "Make a Float variable called Pitch that starts at 1. Wire it into the Pitch pin, and then add 0.1 to it.", "In the event for touching an enemy, set Pitch back to 1."],
    blocks:["coin", "enemy"], cfg:{title:"Rising coins", speed:5, coins:14, enemies:4, medkits:0, look:"meadow", vars:[["Pitch", "float", 1]]},
    rules:{coin:rule("pitched get:v1 add:v1 points remove", "ev.out>n1.in n2.v>n1.pitch n1.out>n3.in n3.out>n4.in n4.out>n5.in ev.touched>n5.t", {n1:"coin", "n3#":.1, "n4#":1}),
      enemy:rule(HURTS + " set:v1", "ev.out>n8.in " + HURT(0, "n8.out"), {...HURTOPS(-20), "n8#":1}), exit:rule("win", "ev.out>n1.in")},
    tries:[["coin", "Stop the pitch from going above 2. Which node asks the question?"], ["coin", "Give 2 points for a coin once the pitch is over 1.5. What does the sound tell the player now?"]],
    test:g => some(g, ["coin"], () => { const w = makeWorld(g.cfg); w.dice = () => .5; clearOut(w); if (isUsed(g, "start") && playEvent(g, w, ["start", null]).err) return false;
      const go = k => { const t = spawn(w, k); w.heard = []; if (playEvent(g, w, [k, t]).err) throw 0; w.over = null; const h = w.heard.filter(x => x.n).pop(); return h ? h.rate || 1 : 0; }, a = go("coin"), b = go("coin"), c = go("coin"); go("enemy"); return a > 0 && b > a && c > b && go("coin") < c; })},
  {id:"haunt", size:0, name:"Haunted room", is:"Walk into the second room, and the lights go out. Only your torch is left, and the music changes.", need:["room","switch","mood"],
    think:"The enemies are the same in both rooms. What makes the second one scarier?",
    hints:["You need an event that knows which room the player is in.", "On Level Loaded gives a Room number. Wire it into Switch on Int, and use a different route for each room.", "Route 1 sets the light to normal. Route 2 sets it to dark, with a torch, and then plays the spooky music."],
    blocks:["newroom"], also:"Your game needs a second room. You can draw one in Level.", cfg:{title:"Haunted room", speed:4, coins:0, enemies:0, medkits:0, look:"cave", vars:[], rooms:["...#........" + ".c.#...c...." + "...#..####.." + "......#....." + "p.....#..c.." + "...#..#..###" + ".c.#........" + "...#.......x", "p....#......" + ".....#..c..." + "..#..#......" + "..#....e...." + "..####......" + ".c...#..##.." + ".....#..#..." + "...e....#..x"]},
    rules:{newroom:rule("switch light music light music", "ev.out>n1.in ev.room>n1.v n1.r1>n2.in n2.out>n3.in n1.r2>n4.in n4.out>n5.in", {n2:"day", n3:"calm", n4:"torch", n5:"spooky"}),
      coin:rule("points remove", "ev.out>n1.in n1.out>n2.in ev.touched>n2.t", {"n1#":1}), enemy:rule(HURTS, HURT(), HURTOPS(-20)), exit:rule("switch room goroom win", "ev.out>n1.in n2.v>n1.v n1.r1>n3.in n1.r2>n4.in", {"n3#":2})},
    tries:[["newroom", "Swap the two lights. Which room feels dangerous now?"], ["newroom", "Add Start Camera Shake as the player walks in. Is it better, or too much?"]],
    test:g => some(g, busyRules(g).filter(ev => !ownerOf(g.cfg, ev)), ev => (a => !a.err && !!a.w.light && !!a.w.tune)(trial(g, ev))) || g.cfg.rooms.length > 1 && some(g, ["newroom"], ev => isUsed(g, ev) && g.cfg.rooms.some((r, i) => { const w = makeWorld(g.cfg, i + 1); return !playEvent(g, w, [ev, null]).err && !!w.light && !!w.tune; }))},
  {id:"magnet", size:0, name:"Coin magnet", is:"Coins that are close enough fly towards the player.", need:["area","loop"],
    think:"Every coin has to be checked, but only some of them should move. Which node makes that choice?",
    hints:["It has to keep happening, so use an event that keeps firing.", "Sphere Overlap Actors makes an array of the coins near Player. For Each Loop visits every one of them.", "In the loop body, use Launch Character on Current item, towards the other actor. The other actor is Player."],
    blocks:["tick"], cfg:{title:"Coin magnet", speed:4, coins:15, enemies:0, medkits:0, look:"night", vars:[]},
    rules:{tick:rule("each within player push", "ev.out>n1.in n2.v>n1.l n3.v>n2.t n1.body>n4.in n1.el>n4.t n3.v>n4.b", {n2:"coin", "n2#n":3.5, n4:"to", "n4#":2}),
      coin:rule("points remove burst", "ev.out>n1.in n1.out>n3.in ev.touched>n3.t n3.out>n2.in ev.touched>n2.t", {"n1#":1, n3:"stars"}), exit:rule("win", "ev.out>n1.in")},
    tries:[["tick", "Change 3.5 to 14. What is lost when every coin comes to you?"], ["tick", "Change towards to away from. Now it is a different game."]],
    test:g => some(g, ["tick", "frame"].filter(ev => isUsed(g, ev)), ev => { let near, far; const {w, err} = runOn(g, ev, w => { near = at0(w, "coin", 2, 0); far = at0(w, "coin", 7.5, 0); }); const d = near.x; if (err) return false; for (let i = 0; i < 5; i++) moveWorld(w, .05, {x:0, y:0}); return near.x < d - 1 && Math.abs(far.x - (w.player.x + 7.5 * SQ)) < 1 || !w.things.includes(near) && w.things.includes(far); })},
  {id:"best", size:0, name:"Best score", is:"The game remembers your best score, even after you close it.", need:["savefile","cmp"],
    think:"A score of 20 comes after a best of 50. What should be saved?",
    hints:["Save it at the end, when the player reaches the exit.", "Load the old best, and compare it with the score. Only save when the score is greater.", "Get Score goes into both Compare and Save Game to Slot. True leads to Save Game to Slot, and both routes lead to Win Game."],
    blocks:["exit"], cfg:{title:"Best score", speed:5, coins:15, enemies:5, medkits:1, look:"meadow", vars:[["Time left", "int", 12]]},
    rules:{exit:rule("branch cmp score loadnum keepnum message win", "ev.out>n1.in n3.v>n2.a n4.v>n2.n n2.v>n1.c n1.t>n5.in n3.v>n5.n n5.out>n6.in n6.out>n7.in n1.f>n7.in", {n2:">", "n4$name":"Best", "n5$name":"Best", "n6$":"A new best score!"}),
      start:rule("message join loadnum", "ev.out>n1.in n3.v>n2.a n2.v>n1.n", {"n2$":"The score to beat is ", "n3$name":"Best"}), coin:rule("points remove", "ev.out>n1.in n1.out>n2.in ev.touched>n2.t", {"n1#":1}), enemy:rule("points", "ev.out>n1.in", {"n1#":-2}),
      tick:rule("add:v1 branch cmp get:v1 lose", "ev.out>n1.in n1.out>n2.in n4.v>n3.a n3.v>n2.c n2.t>n5.in", {"n1#":-1, n3:"<=", "n3#":0})},
    tries:[["exit", "Take out the Compare, so it always saves. Play twice. What goes wrong?"], ["exit", "Save the fastest time as well. Is a bigger number better this time?"]],
    test:g => some(g, busyRules(g), ev => { const go = (score, saved) => trial(g, ev, w => { w.score = score; w.saved = {...saved}; w.things = w.things.filter(t => t.k !== "coin" || t === w.touched); w.left = 0; }), a = go(50, {}); if (a.err) return false; const k = Object.keys(a.w.saved).find(k => a.w.saved[k] >= 50); if (!k) return false; const best = a.w.saved[k], b = go(20, a.w.saved); return !b.err && b.w.saved[k] === best; })},

  {id:"crit", size:1, name:"Critical hits", is:"One hit in four does three times the damage, with a flash and a shake.", need:["chance","damage"],
    think:"How will the player know that this hit was special?",
    hints:["It happens when a shot hits an enemy. What decides which kind of hit it is?", "Random Bool with Weight gives true or false, so it can go straight into a Branch. Each route has its own Take Damage.", "Both Take Damage nodes need the enemy's Health: Touched enemy goes into Get Component by Class. On the True route, add an effect and a shake."],
    blocks:["shot"], cfg:{title:"Critical hits", speed:4.5, coins:0, enemies:0, medkits:0, chase:true, look:"ink", vars:[], rooms:["............" + ".e........e." + "......#....." + "....#....#.." + "p..........." + "....#....#.." + ".e....#...e." + "...........x"]},
    rules:{shot:rule("branch chance hurt getc burst shake hurt", "ev.out>n1.in n2.v>n1.c ev.touched>n4.a n1.t>n3.in n4.v>n3.t n3.out>n5.in ev.touched>n5.t n5.out>n6.in n1.f>n7.in n4.v>n7.t", {"n2#n":25, "n3#":30, n4:"Health", n5:"stars", "n6#":2, "n7#":10}),
      fire:rule("cool shoot player near sound", "ev.out>n1.in n1.go>n2.in n3.v>n2.t n3.v>n4.t n4.v>n2.b n2.out>n5.in", {"n1#":.3, n2:"aim", n4:"enemy", n5:"laser"}), defeat:rule("burst points remove", "ev.out>n1.in ev.touched>n1.t n1.out>n2.in n2.out>n3.in ev.touched>n3.t", {n1:"boom", "n2#":1}), enemy:rule(HURTS, HURT(), HURTOPS(-20)), exit:rule("win", "ev.out>n1.in")},
    tries:[["shot", "Change 25% to 100%. Does a critical hit still feel special?"], ["shot", "Give critical hits only to a player with less than 30 HP. What does that do to a close fight?"]],
    test:g => some(g, busyRules(g), ev => { const hit = d => { let foe; const a = trial(g, ev, w => { w.dice = () => d; foe = w.touched && w.touched.k === "enemy" ? w.touched : w.things.find(t => t.k === "enemy") || spawn(w, "enemy"); foe.comps.Health.hp = 500; if (w.by && w.by.comps.Damage) w.by.comps.Damage.amount = 10; }); return a.err ? 0 : 500 - foeHp(foe); }, l = [.001, .5, .999].map(hit); return Math.max(...l) > Math.min(...l) && Math.min(...l) > 0; })},
  {id:"slowmo", size:1, name:"Slow motion", is:"Press F, and the whole game slows down for a moment.", need:["slowmo","wait"],
    think:"Wait counts the game's own seconds. How long does Wait 1 last when the game runs at 0.3?",
    hints:["Two nodes change the speed: one to slow the game down, and one to put it back.", "Something has to come between them, or the player would never see it.", "Set Global Time Dilation 0.3, then Delay 1, then Set Global Time Dilation 1. Add a Cooldown at the start, so it cannot be used all the time."],
    blocks:["fire"], cfg:{title:"Slow motion", speed:4, coins:12, enemies:7, medkits:0, chase:true, look:"ink", view:"follow", vars:[]},
    rules:{fire:rule("cool slow sound wait slow message", "ev.out>n1.in n1.go>n2.in n2.out>n3.in n3.out>n4.in n4.out>n5.in n1.no>n6.in", {"n1#":3, "n2#":.3, n3:"low", "n4#":1, "n5#":1, "n6$":"Not ready yet"}),
      coin:rule("points remove", "ev.out>n1.in n1.out>n2.in ev.touched>n2.t", {"n1#":1}), enemy:rule(HURTS, HURT(), HURTOPS(-20)), exit:rule("win", "ev.out>n1.in")},
    tries:[["fire", "Delete the last Set Global Time Dilation, then play. Why does the game never recover?"], ["fire", "Make the player faster while everything else is slow. Where does that go?"]],
    test:g => some(g, busyRules(g), ev => { const t = TOUCH.includes(ev) ? ["shot", "defeat", "hear"].includes(ev) ? "enemy" : ev === "ouch" ? "shot" : ev : null, {w, err} = runOn(g, ev, w => t ? spawn(w, t) : null); return !err && w.rate < .95 && watchOn(g, w, 60, w => w.rate >= .95); })},
  {id:"pulse", size:1, name:"Heartbeat", is:"When you are low on HP you hear your own heart, and the music speeds up.", need:["sound","branch"],
    think:"What does the player know from the sound alone, without looking at the HP?",
    hints:["Something has to keep asking about the HP. Which event happens again and again?", "Timer (Every Second): compare HP with 40, and wire the answer into a Branch.", "True: Spawn Sound Attached on Player with heartbeat, then Adjust Music with speed 1.5. False: turn the loop off, and set the speed back to 1."],
    blocks:["tick", "start"], cfg:{title:"Heartbeat", speed:4.5, coins:12, enemies:6, medkits:2, chase:true, look:"cave", vars:[]},
    rules:{start:rule("music", "ev.out>n1.in", {n1:"action"}),
      tick:rule("branch cmp hp getc player looped mix looped mix", "ev.out>n1.in n5.v>n4.a n4.v>n3.t n3.v>n2.a n2.v>n1.c n1.t>n6.in n5.v>n6.t n6.out>n7.in n1.f>n8.in n5.v>n8.t n8.out>n9.in", {n2:"<=", "n2#":40, n4:"Health", n6:"heart", n7:"fast", "n7#":1.5, n8:"off", n9:"fast", "n9#":1}),
      coin:rule("points remove", "ev.out>n1.in n1.out>n2.in ev.touched>n2.t", {"n1#":1}), enemy:rule(HURTS, HURT(), HURTOPS(-15)), medkit:rule("health player getc clamp remove", "ev.out>n1.in n2.v>n3.a n3.v>n1.t n1.out>n4.in n3.v>n4.t n4.out>n5.in ev.touched>n5.t", {"n1#":40, n3:"Health"}), exit:rule("win", "ev.out>n1.in")},
    tries:[["tick", "Add a second step at 20 HP, with even faster music. How will you wire it?"], ["tick", "Darken the light at the same moment. Is that too much, or just enough?"]],
    test:g => { const go = (hp, evs, w) => { w.hp = hp; evs.forEach(ev => { if (isUsed(g, ev) && playEvent(g, w, [ev, TOUCH.includes(ev) ? spawn(w, ev) : null]).err) throw 0; w.over = null; }); return !!w.player.loop; };
      return [[["tick", "frame"], ["tick", "frame"]], [["enemy"], ["medkit"]]].some(([down, up]) => { try { const w = makeWorld(g.cfg); w.dice = () => .5; clearOut(w); return !go(100, down[0] === "tick" ? down : [], w) && go(20, down, w) && !go(95, up, w); } catch (e) { return false; } }); }},
  {id:"throw", size:1, name:"Grab and throw", is:"Press F to pick up the enemy in front of you. Press Space to throw it.", need:["sight","carry"],
    think:"The second key press has to know what the first one picked up. Where will you keep that?",
    hints:["You need two events, one for each key, and an Object reference variable that they share.", "F: Line Trace from Player, and ask if it is an enemy. If it is, set your variable to it and attach it to Player.", "Space: check that your variable is there. Then Detach from Actor, and push it the way it faces."],
    blocks:["fire", "action"], cfg:{title:"Grab and throw", speed:5, coins:0, enemies:6, medkits:0, look:"meadow", vars:[["Holding", "ref", null]]},
    rules:{fire:rule("branch isa trace player set:v1 attach message", "ev.out>n1.in n3.v>n2.a n4.v>n3.t n2.v>n1.c n1.t>n5.in n3.v>n5.n n5.out>n6.in n3.v>n6.t n4.v>n6.b n1.f>n7.in", {n2:"enemy", "n3#n":2, "n7$":"Stand closer and face one"}),
      action:rule("branch valid get:v1 letgo push sound", "ev.out>n1.in n3.v>n2.a n2.v>n1.c n1.t>n4.in n3.v>n4.t n4.out>n5.in n3.v>n5.t n5.out>n6.in", {n5:"face", "n5#":4, n6:"power"}), exit:rule("win", "ev.out>n1.in")},
    tries:[["action", "Hurt the enemy as it is thrown. Which node, and where?"], ["fire", "Change enemy to coin. What could a player do with a coin that they can carry?"]],
    test:g => some(g, keyRules(g), ev => ["enemy", "coin", "medkit", "key"].some(k => { const {w, err} = runOn(g, ev, w => { at0(w, k, 1, 0); }), h = w.things.find(t => t.heldBy); return !err && !!h && some(g, keyRules(g), e2 => { if (!h.heldBy) return false; w.clock += 61; return !playEvent(g, w, [e2, null]).err && !h.heldBy; }); }))},
  {id:"slide", size:1, name:"Moving wall", is:"A wall that slides across the room and back again, for as long as the game runs.", need:["tween","spawn"],
    think:"How can two nodes go on for ever?",
    hints:["Make the wall when the game starts. Spawn Actor from Class hands you the new one on its New actor pin.", "Move Actor To sends its signal on when the wall arrives. A second Move Actor To can bring it back.", "Wire Then on the second Move Actor To back into the first. New actor goes into Target actor on both of them."],
    blocks:["start"], cfg:{title:"Moving wall", speed:4, coins:0, enemies:0, medkits:0, look:"cave", vars:[], rooms:["....#..c.#.." + ".........#.." + "....#....#.." + "....#......." + "p...#.....c." + "....#....#.." + "....#..c.#.." + "....#....#.x"]},
    rules:{start:rule("spawnat glide glide", "ev.out>n1.in n1.out>n2.in n1.made>n2.t n2.out>n3.in n1.made>n3.t n3.out>n2.in", {n1:"wall", "n1#x":6, "n1#y":.5, "n2#x":6, "n2#y":7.5, "n2#":2, "n3#x":6, "n3#y":.5, "n3#":2}),
      coin:rule("points remove", "ev.out>n1.in n1.out>n2.in ev.touched>n2.t", {"n1#":1}), exit:rule("win", "ev.out>n1.in")},
    tries:[["start", "Make it wait for a second at each end."], ["start", "Make it fast one way and slow the other. How does that change what the player does?"]],
    test:g => some(g, ["start", "newroom"].concat(busyRules(g)).filter((ev, i, l) => l.indexOf(ev) === i && (isUsed(g, ev) || isFn(ev))), ev => { const {w, err} = runOn(g, ev, w => TOUCH.includes(ev) ? spawn(w, ["shot", "defeat", "hear"].includes(ev) ? "enemy" : ev === "ouch" ? "shot" : ev) : null), n = new Map(); return !err && watchOn(g, w, 45, w => w.things.some(t => { if (!t.gl) return false; const m = n.get(t) || n.set(t, new Set()).get(t); m.add(t.gl); return m.size >= 4; })); })},
  {id:"check", size:1, name:"Checkpoint", is:"Run out of HP and you start again from the last flag, not from the beginning.", need:["position","trigger"],
    think:"What has to be remembered, and when does it change?",
    hints:["Place a trigger box to be the checkpoint, and make two Float variables for the place.", "In On Begin Overlap (Trigger Box): Get Actor Location of Player, then set both variables to its X and Y.", "Where the KO screen was, use Set Actor Location with your two variables, and then Set HP to 100."],
    blocks:["zone", "enemy"], cfg:{title:"Checkpoint", speed:4, coins:0, enemies:0, medkits:0, look:"night", vars:[["Back X", "float", .5], ["Back Y", "float", 4.5]], boxes:[{x:5, y:3, w:2, d:2, show:true}], rooms:["....#..#...." + "....#..#..e." + ".e..#..#...." + "............" + "p..........." + "....#..#..e." + "..e.#..#...." + "....#..#...x"]},
    rules:{zone:rule("set:v1 getpos player set:v2 burst message", "ev.out>n1.in n3.v>n2.t n2.x>n1.n n1.out>n4.in n2.y>n4.n n4.out>n5.in n3.v>n5.t n5.out>n6.in", {n5:"stars", "n6$":"Checkpoint"}),
      enemy:rule("health player getc branch cmp hp setpos get:v1 get:v2 sethp", "ev.out>n1.in n2.v>n3.a n3.v>n1.t n1.out>n4.in n3.v>n6.t n6.v>n5.a n5.v>n4.c n4.t>n7.in n2.v>n7.t n8.v>n7.x n9.v>n7.y n7.out>n10.in n3.v>n10.t", {"n1#":-50, n3:"Health", n5:"<=", "n5#":0, "n10#":100}), exit:rule("win", "ev.out>n1.in")},
    tries:[["enemy", "Take 1 from a Lives variable each time. What should happen at 0?"], ["zone", "Heal the player at the checkpoint too. Is the game better, or only easier?"]],
    test:g => g.cfg.boxes.length > 0 && isUsed(g, "zone") && some(g, busyRules(g).filter(ev => ev !== "zone"), ev => { const w = makeWorld(g.cfg); w.dice = () => .5; const box = w.things.find(t => t.k === "zone"); clearOut(w); if (playEvent(g, w, ["zone", box]).err) return false; Object.assign(w.player, {x:420, y:290}); w.hp = 1; const k = {shot:"enemy", defeat:"enemy", hear:"enemy", ouch:"shot"}[ev] || ev, t = TOUCH.includes(ev) ? spawn(w, k) : null, r = playEvent(g, w, [ev, t]); return !r.err && !w.over && w.hp > 1 && Math.hypot(w.player.x - 160, w.player.y - 160) < 1.5 * SQ; })},

  {id:"shop", size:2, name:"Shopkeeper", is:"Walk into the shop, and somebody offers you a potion for 5 coins.", need:["dialogue","branch"],
    think:"The player says Yes, but has only 2 coins. What should happen?",
    hints:["A trigger box can be the shop. Ask Player gives you one route for each answer.", "Yes does not mean that they can pay. Compare the score with the price first.", "If they can pay: Add to Score with \u22125, then Add to HP. If they cannot, show a message that says why."],
    blocks:["zone"], cfg:{title:"Shopkeeper", speed:4.5, coins:0, enemies:0, medkits:0, hp:40, look:"meadow", vars:[], boxes:[{x:8, y:2, w:2, d:2, show:true}], rooms:["..c......#.." + ".c..c....#.." + ".........#.." + "...c........" + "p..........." + "..c...c.e..." + "....c....#.." + ".c...c...#.x"]},
    rules:{zone:rule("ask branch cmp score points health player getc burst message", "ev.out>n1.in n1.r1>n2.in n4.v>n3.a n3.v>n2.c n2.t>n5.in n5.out>n6.in n7.v>n8.a n8.v>n6.t n6.out>n9.in n7.v>n9.t n2.f>n10.in", {"n1$":"A potion for 5 coins?", "n1$a":"Yes, please", "n1$b":"No, thank you", n3:">=", "n3#":5, "n5#":-5, "n6#":50, n8:"Health", n9:"hearts", "n10$":"Come back with 5 coins"}),
      coin:rule("points remove", "ev.out>n1.in n1.out>n2.in ev.touched>n2.t", {"n1#":1}), enemy:rule(HURTS, HURT(), HURTOPS(-20)), exit:rule("win", "ev.out>n1.in")},
    tries:[["zone", "Sell something else as well, such as speed. Where does the second question go?"], ["zone", "Raise the price each time. Which variable do you need?"]],
    test:g => some(g, busyRules(g), ev => { const go = (score, a) => { const w = makeWorld(g.cfg); w.dice = () => .5; const box = w.things.find(t => t.k === "zone"); clearOut(w); w.score = score; g.cfg.vars.forEach(v => { if (v.type === "int") w.vars[v.id] = score; }); const k = {shot:"enemy", defeat:"enemy", hear:"enemy", ouch:"shot"}[ev] || ev, t = ev === "zone" ? box : TOUCH.includes(ev) ? spawn(w, k) : null, was = [w.score, ...Object.values(w.vars).filter(v => typeof v === "number")]; if (playEvent(g, w, [ev, t]).err || !w.asking || playEvent(g, w, ["answer", a]).err) return null; const now = [w.score, ...Object.values(w.vars).filter(v => typeof v === "number")]; return {paid:now.some((v, i) => v < was[i]), below:now.some(v => v < 0)}; }; return ["r1", "r2"].some(a => { const rich = go(200, a), poor = go(0, a); return rich && poor && rich.paid && !poor.below && !poor.paid; }); })},
  {id:"stealth", size:2, name:"Guards that can see", is:"Guards walk up and down. If one of them sees you, it chases. Hide behind a wall and it gives up.", need:["sight","state"],
    think:"What does the guard need to know, and how often should it ask?",
    hints:["Every guard asks its own question, so start with Get All Actors of Class, set to enemies, and For Each Loop.", "In the loop body: Line of Sight To goes from Current item to Player. Wire the answer into a Branch.", "True sets the behaviour to chase the player. False sets it to walk back and forth."],
    blocks:["tick"], cfg:{title:"Guards that can see", speed:4, coins:0, enemies:0, medkits:0, look:"night", vars:[], rooms:["....#...c..." + ".c..#......." + "....#..##..." + ".......#..e." + "p..#...#...." + "...#..e#...." + "...#...#..#." + "......c...#x"]},
    rules:{tick:rule("each all branch see player mind say mind", "ev.out>n1.in n2.v>n1.l n1.body>n3.in n4.v>n3.c n1.el>n4.t n5.v>n4.b n3.t>n6.in n1.el>n6.t n6.out>n7.in n1.el>n7.t n3.f>n8.in n1.el>n8.t", {n2:"enemy", "n4#n":4, n6:"chase", "n7$":"Stop there!", n8:"patrol"}),
      start:rule("message", "ev.out>n1.in", {"n1$":"Do not let them see you"}), coin:rule("points remove", "ev.out>n1.in n1.out>n2.in ev.touched>n2.t", {"n1#":1}), enemy:rule("shake lose", "ev.out>n1.in n1.out>n2.in", {"n1#":3}), exit:rule("branch cmp left win message", "ev.out>n1.in n3.v>n2.a n2.v>n1.c n1.t>n4.in n1.f>n5.in", {n2:"==", "n2#":0, "n5$":"Take every coin first"})},
    tries:[["tick", "Change 4 squares to 9. Is it still fair?"], ["tick", "Set Light Colour to dark, with a torch, when the game starts. How do players change what they do?"]],
    test:g => some(g, ["tick", "frame"].filter(ev => isUsed(g, ev)), ev => { let near, back; const {err} = runOn(g, ev, w => { near = at0(w, "enemy", 2.5, 0); back = at0(w, "enemy", -3, 0); const wall = at0(w, "wall", -1.5, 0); w.solid = w.things.filter(solid); near.mind = back.mind = "still"; }); return !err && near.mind === "chase" && back.mind !== "chase"; })},
  {id:"ears", size:2, name:"Guards that can hear", is:"Taking a coin makes a noise, and guards come to look. Press F to stamp your foot and lead them away.", need:["noise","state"],
    think:"The guards go to where the noise was, and not to the player. How can the player use that?",
    hints:["Make Noise tells every enemy that is close enough. Put it in the event for touching a coin, before the coin is removed.", "On Hear Noise (Enemy) is an event, and it hands you the enemy. Use Set Movement Mode to send it to the last noise it heard.", "Then Delay for 4 seconds. After that, Get All Actors of Class and For Each Loop can set all of them back to walking."],
    blocks:["coin", "hear"], cfg:{title:"Guards that can hear", speed:4, coins:0, enemies:0, medkits:0, look:"night", vars:[], rooms:["....#....c.." + ".c..#......." + "....#..##..." + ".......#..e." + "p..........." + "...##..#...." + "..e.#..#..c." + "....#.c#...x"]},
    rules:{coin:rule("points noise sound remove", "ev.out>n1.in n1.out>n2.in ev.touched>n2.t n2.out>n3.in n3.out>n4.in ev.touched>n4.t", {"n1#":1, "n2#":4, n3:"coin"}), fire:rule("cool noise player sound", "ev.out>n1.in n1.go>n2.in n3.v>n2.t n2.out>n4.in", {"n1#":2, "n2#":6, n4:"low"}),
      hear:rule("mind say wait each all mind", "ev.out>n1.in ev.touched>n1.t n1.out>n2.in ev.touched>n2.t n2.out>n3.in n3.out>n4.in n5.v>n4.l n4.body>n6.in n4.el>n6.t", {n1:"search", "n2$":"What was that?", "n3#":4, n5:"enemy", n6:"patrol"}),
      start:rule("each all mind message", "ev.out>n1.in n2.v>n1.l n1.body>n3.in n1.el>n3.t n1.done>n4.in", {n2:"enemy", n3:"patrol", "n4$":"Every coin makes a noise"}), enemy:rule("shake lose", "ev.out>n1.in n1.out>n2.in", {"n1#":3}), exit:rule("branch cmp left win message", "ev.out>n1.in n3.v>n2.a n2.v>n1.c n1.t>n4.in n1.f>n5.in", {n2:"==", "n2#":0, "n5$":"Find all the coins first"})},
    tries:[["fire", "Change 6 squares to 3. Is it still worth pressing F?"], ["hear", "Let a guard that sees the player chase them. Which node do you need, and in which event?"]],
    test:g => isUsed(g, "hear") && some(g, busyRules(g).filter(ev => ev !== "hear"), ev => { let foe; const {w, err} = runOn(g, ev, w => TOUCH.includes(ev) ? spawn(w, ["shot", "defeat"].includes(ev) ? "enemy" : ev === "ouch" ? "shot" : ev) : null), n = w.noises[0]; if (err || !n || n.r < 1) return false;
      foe = spawn(w, "enemy"); foe.x = n.x + n.r * SQ * .7; foe.y = n.y; foe.mind = "still"; w.noises = [n]; for (const e of moveWorld(w, .02, {x:0, y:0})) if (e[0] === "hear" && playEvent(g, w, e).err) return false; return foe.mind !== "still"; })},
  {id:"boom", size:2, name:"Chain reaction", is:"A defeated enemy explodes and hurts the ones beside it. They might explode too.", need:["area","loop"],
    think:"One explosion can set off another. What makes the chain stop?",
    hints:["Enemy runs out of HP is the event. What has to happen before the enemy is removed?", "Sphere Overlap Actors finds the enemies near Defeated enemy. For Each Loop hurts each of them.", "Loop body leads to Take Damage on the Health of Current item. Completed leads to Destroy Actor for the one that exploded."],
    blocks:["defeat"], cfg:{title:"Chain reaction", speed:4.5, coins:0, enemies:0, medkits:0, look:"ink", vars:[], rooms:["............" + "...e.e.e...." + "....e.e....." + "...e.e.e...." + "p..........." + "............" + "............" + "...........x"]},
    rules:{defeat:rule("burst each within hurt getc points remove", "ev.out>n1.in ev.touched>n1.t n1.out>n2.in ev.touched>n3.t n3.v>n2.l n2.body>n4.in n2.el>n5.a n5.v>n4.t n2.done>n6.in n6.out>n7.in ev.touched>n7.t", {n1:"boom", n3:"enemy", "n3#n":2, "n4#":20, n5:"Health", "n6#":1}),
      start:rule("each all mind", "ev.out>n1.in n2.v>n1.l n1.body>n3.in n1.el>n3.t", {n2:"enemy", n3:"still"}), fire:rule("cool shoot player near sound", "ev.out>n1.in n1.go>n2.in n3.v>n2.t n3.v>n4.t n4.v>n2.b n2.out>n5.in", {"n1#":.4, n2:"aim", n4:"enemy", n5:"laser"}), shot:rule("hurt getc", "ev.out>n1.in ev.touched>n2.a n2.v>n1.t", {n2:"Health", "n1#":15}), exit:rule("win", "ev.out>n1.in")},
    tries:[["defeat", "Change 20 to 5. Does the chain still go off?"], ["defeat", "Let the explosion hurt the player as well. How does that change where you stand?"]],
    test:g => some(g, busyRules(g), ev => { let a, b, c; const r = trial(g, ev, w => { const o = w.self || w.touched; if (!o) { a = null; return; } const mk = (dx, dy) => { const t = spawn(w, "enemy"); t.x = o.x + dx * SQ; t.y = o.y + dy * SQ; t.comps.Health.hp = 500; return t; }; w.things = w.things.filter(t => t.k !== "enemy" || t === o); a = mk(.9, 0); b = mk(0, .9); c = mk(8.5, 5.5); }); return !!a && !r.err && foeHp(a) < 500 && foeHp(b) < 500 && foeHp(c) === 500; })},
  {id:"boss", size:2, name:"Boss fight", is:"One big enemy with a bar for its HP. At half HP it gets angry and comes after you.", need:["state","mood","damage"],
    think:"A fight that never changes gets boring. What should be different in the second half?",
    hints:["When the game starts, use Spawn Enemy at Location to make one with a big Size and 100 HP. Start the boss music.", "In On Hit (Enemy), take its HP away first. Then wire Get HP into Set Progress Bar.", "After the bar, compare the HP with 50. If it is less, set the behaviour to chase, change the colour and shake the camera."],
    blocks:["start", "shot"], cfg:{title:"Boss fight", speed:4.5, coins:0, enemies:0, medkits:2, look:"cave", vars:[]},
    rules:{start:rule("enemyat mind music bar", "ev.out>n1.in n1.out>n2.in n1.made>n2.t n2.out>n3.in n3.out>n4.in", {"n1#x":9, "n1#y":3, "n1#size":2.5, "n1#speed":3.2, "n1#damage":25, "n1#hp":100, n2:"patrol", n3:"boss", "n4$name":"Grub", "n4#v":100, "n4#top":100}),
      shot:rule("hurt getc bar hp branch cmp mind tint", "ev.out>n1.in ev.touched>n2.a n2.v>n1.t n1.out>n3.in n2.v>n4.t n4.v>n3.v n3.out>n5.in n4.v>n6.a n6.v>n5.c n5.t>n7.in ev.touched>n7.t n7.out>n8.in ev.touched>n8.t", {"n1#":10, n2:"Health", "n3$name":"Grub", "n3#top":100, n6:"<=", "n6#":50, n7:"chase", n8:"red"}),
      fire:rule("cool shoot player near sound", "ev.out>n1.in n1.go>n2.in n3.v>n2.t n3.v>n4.t n4.v>n2.b n2.out>n5.in", {"n1#":.5, n2:"aim", n4:"enemy", n5:"laser"}), defeat:rule("burst slow wait slow remove win", "ev.out>n1.in ev.touched>n1.t n1.out>n2.in n2.out>n5.in ev.touched>n5.t n5.out>n3.in n3.out>n4.in n4.out>n6.in", {n1:"boom", "n2#":.3, "n3#":.6, "n4#":1}),
      enemy:rule("hurt player getc getdmg push branch cmp hp lose", "ev.out>n1.in n2.v>n3.a n3.v>n1.t ev.touched>n4.t n4.v>n1.n n1.out>n5.in n2.v>n5.t ev.touched>n5.b n5.out>n6.in n3.v>n8.t n8.v>n7.a n7.v>n6.c n6.t>n9.in", {n3:"Health", n5:"away", "n5#":2, n7:"<=", "n7#":0}), medkit:rule("health player getc clamp remove", "ev.out>n1.in n2.v>n3.a n3.v>n1.t n1.out>n4.in n3.v>n4.t n4.out>n5.in ev.touched>n5.t", {"n1#":40, n3:"Health"})},
    tries:[["shot", "Add a third phase at 20 HP. What does the boss do now?"], ["start", "Turn the music and the bar off, then play. Is it the same fight?"]],
    test:g => some(g, busyRules(g), ev => { const go = part => {   // the game starts first, so a boss that is kept in a variable is found too
      const w = makeWorld(g.cfg); w.dice = () => .5; if (isUsed(g, "start") && playEvent(g, w, ["start", null]).err) return null;
      const of = ownerOf(g.cfg, ev), on = of ? (obEvent(ev) || {}).on : ev, foe = w.things.filter(t => t.comps.Health && (of ? t.k === of : t.k === "enemy")).sort((a, b) => b.size - a.size)[0] || spawn(w, of || "enemy"); if (!foe.comps.Health) return null;
      foe.comps.Health.hp = Math.max(1, Math.round(foe.comps.Health.hp * part)); const by = /^(shot|hit)$/.test(on) ? spawn(w, "shot") : on === "touch" ? w.player : null, k = on === "ouch" ? "shot" : on;
      if (playEvent(g, w, of ? [ev, foe, by] : [ev, ["shot", "defeat", "enemy", "hear"].includes(on) ? foe : TOUCH.includes(on) ? spawn(w, k) : null, by]).err) return null;
      return {bar:Object.keys(w.bars).length > 0, way:[foe.mind, foe.comps.Movement && foe.comps.Movement.speed, foe.size].join()}; }, full = go(1), low = go(.2); return full && low && full.bar && full.way !== low.way; })}
];

/* ---------- Ready-made objects ----------
   Each one is {name, is, obj, rules, funcs, also}. rules has a rule for some of its events, and funcs has its functions. "call:@0" calls the first of them.
   also holds rules for the whole game, such as what happens when a shot hits the player. They are only used if the game has none of its own. */
const ref = name => [{id:"in1", name, type:"ref"}], ONE_OUT = "n2.v>n6.t n6.v>n7.a n7.v>n8.c n8.t>n9.in";
const LOSE_HP = rule("self getdmg getc hurt sound getdmg", "ev.out>n4.in n1.v>n3.a n3.v>n4.t ev.touched>n6.t n6.v>n4.n n4.out>n5.in", {n3:"Health", n5:"hit"}); LOSE_HP.nodes = LOSE_HP.nodes.filter(n => n.id !== "n2");   // This object loses as much HP as the shot carries
const GONE = n => rule("points sound self remove", "ev.out>n1.in n1.out>n2.in n2.out>n4.in n3.v>n4.t", {"n1#":n, n2:"power"});
const OUCH = rule("player getc getdmg hurt hp cmp branch lose", "ev.out>n4.in n1.v>n2.a n2.v>n4.t ev.touched>n3.t n3.v>n4.n n4.out>n7.in n2.v>n5.t n5.v>n6.a n6.v>n7.c n7.t>n8.in", {n2:"Health", n6:"<="});
const FIRE_AT = {name:"Fire at", ins:ref("Who"), rule:rule("self getdmg shoot sound", "ev.out>n3.in n1.v>n2.t n1.v>n3.t ev.in1>n3.b n2.v>n3.damage n3.out>n4.in", {n3:"aim", n4:"laser"})};
const BODY = ["Mesh","Collider"];
/* Input F spawns the class at the player, so it flies the way the player faces. @me stands for the class that brought it. */
const THROW = rule("player spawnat sound", "ev.out>n2.in n1.v>n2.b n2.out>n3.in", {n2:"@me", n3:"whoosh"});
const WALKER = [...BODY,"Movement","Health","Damage"];
const KITS = {
  empty:{name:"Empty class", is:"A Static Mesh, a Box Collision and no events. Decide the rest yourself.", obj:{name:"My class", shape:"orb", comps:BODY}},
  campfire:{name:"Campfire", is:"You hear it crackle as you get near. Touching it gives back 5 HP.", obj:{name:"Campfire", shape:"orb", tint:"orange", comps:BODY},
    rules:{begin:rule("looped self", "ev.out>n1.in n2.v>n1.t", {n1:"fire"}), touch:rule("player getc health clamp", "ev.out>n3.in n1.v>n2.a n2.v>n3.t n3.out>n4.in n2.v>n4.t", {n2:"Health", "n3#":5})}},
  disc:{name:"Flying disc", is:"Press F and it flies the way the player faces. It bounces off walls, hurts enemies, and you can catch it.", obj:{name:"Disc", shape:"disc", comps:[...BODY,"Projectile","Damage"], speed:9, damage:10, against:"enemy", count:0, fly:{dir:"front", hit:"bounce", keep:1, drag:0, life:4}},
    rules:{touch:rule("sound self remove", "ev.out>n1.in n1.out>n3.in n2.v>n3.t", {n1:"coin"}), foe:rule("getc self getdmg hurt sound", "ev.out>n4.in ev.touched>n1.a n1.v>n4.t n2.v>n3.t n3.v>n4.n n4.out>n5.in", {n1:"Health", n5:"hit"}), wall:rule("sound", "ev.out>n1.in", {n1:"click"})}, also:{fire:THROW, defeat:rule("points remove", "ev.out>n1.in n1.out>n2.in ev.touched>n2.t", {"n1#":1})}},
  crate:{name:"Breakable crate", is:"Bump it or shoot it until it breaks. There is a coin inside.", obj:{name:"Crate", shape:"crate", comps:[...BODY,"Health"], solid:true, hp:30},
    rules:{touch:rule("call:@0", "ev.out>n1.in", {"n1#in1":10}), hit:rule("getdmg call:@0", "ev.touched>n1.t ev.out>n2.in n1.v>n2.in1"), dead:rule("call:@1", "ev.out>n1.in")},
    funcs:[{name:"Crack", ins:[{id:"in1", name:"Amount", type:"int", val:10}], rule:rule("self getc hurt sound", "ev.out>n3.in n1.v>n2.a n2.v>n3.t ev.in1>n3.n n3.out>n4.in", {n2:"Health", n4:"hit"})},
      {name:"Break open", ins:[], rule:rule("self getpos spawnat sound remove", "ev.out>n3.in n1.v>n2.t n2.x>n3.x n2.y>n3.y n3.out>n4.in n4.out>n5.in n1.v>n5.t", {n3:"coin", n4:"low"})}]},
  spikes:{name:"Spikes", is:"They hurt the player and enemies. Jump over them.", obj:{name:"Spikes", shape:"spikes", comps:[...BODY,"Damage"], damage:15},
    rules:{touch:rule("call:@0 player getc hp cmp branch lose", "ev.out>n1.in ev.touched>n1.in1 n2.v>n3.a n3.v>n4.t n4.v>n5.a n5.v>n6.c n1.out>n6.in n6.t>n7.in", {n3:"Health", n5:"<="}), foe:rule("call:@0", "ev.out>n1.in ev.touched>n1.in1")},
    funcs:[{name:"Hurt", ins:ref("Who"), rule:rule("getc valid branch self getdmg hurt sound", "ev.out>n3.in ev.in1>n1.a n1.v>n2.a n2.v>n3.c n3.t>n6.in n1.v>n6.t n4.v>n5.t n5.v>n6.n n6.out>n7.in", {n1:"Health", n7:"hit"})}]},
  pad:{name:"Bounce pad", is:"Throws the player forwards and up.", obj:{name:"Bounce pad", shape:"pad", comps:BODY},
    rules:{touch:rule("call:@0", "ev.out>n1.in ev.touched>n1.in1")},
    funcs:[{name:"Launch", ins:ref("Who"), rule:rule("getc jump push sound", "ev.out>n2.in ev.in1>n1.a n1.v>n2.t n2.out>n3.in ev.in1>n3.t n3.out>n4.in", {n1:"Movement", n3:"face", "n3#":3, n4:"power"})}]},
  turret:{name:"Turret", is:"Fires at the player every second, but only from 5 squares or closer.", obj:{name:"Turret", shape:"turret", comps:[...BODY,"Health","Damage"], solid:true, hp:30, damage:10},
    rules:{tick:rule("self player dist cmp branch call:@0", "ev.out>n5.in n1.v>n3.t n2.v>n3.b n3.v>n4.a n4.v>n5.c n5.t>n6.in n2.v>n6.in1", {n4:"<=", "n4#":5}), hit:LOSE_HP, dead:GONE(5)}, funcs:[FIRE_AT], also:{ouch:OUCH}},
  boost:{name:"Speed boost", is:"Makes the player faster for 3 seconds, then comes back.", obj:{name:"Speed boost", shape:"bolt", comps:BODY},
    rules:{touch:rule("call:@0", "ev.out>n1.in")},
    funcs:[{name:"Boost", ins:[{id:"in1", name:"Extra speed", type:"float", val:3}], rule:rule("player getc getspeed math speed sound self getc getc toggle toggle wait math speed toggle toggle",
      "ev.out>n5.in n1.v>n2.a n2.v>n3.t n3.v>n4.a ev.in1>n4.n n4.v>n5.n n2.v>n5.t n5.out>n6.in n6.out>n10.in n7.v>n8.a n7.v>n9.a n8.v>n10.t n10.out>n11.in n9.v>n11.t n11.out>n12.in n12.out>n14.in n3.v>n13.a ev.in1>n13.n n13.v>n14.n n2.v>n14.t n14.out>n15.in n8.v>n15.t n15.out>n16.in n9.v>n16.t",
      {n2:"Movement", n4:"+", n6:"power", n8:"Mesh", n9:"Collider", n10:"off", n11:"off", "n12#":3, n13:"-", n15:"on", n16:"on"})}]},
  chest:{name:"Treasure chest", is:"Opens once, and gives the player points.", obj:{name:"Chest", shape:"chest", comps:BODY, solid:true},
    rules:{touch:rule("once call:@0", "ev.out>n1.in n1.out>n2.in")},
    funcs:[{name:"Open", ins:[{id:"in1", name:"Gold", type:"int", val:5}], rule:rule("points self join say sound tint", "ev.out>n1.in ev.in1>n1.n ev.in1>n3.a n1.out>n4.in n2.v>n4.t n3.v>n4.n n4.out>n5.in n5.out>n6.in n2.v>n6.t", {"n3$":"Gold: ", n5:"power", n6:"yellow"})}]},
  friend:{name:"Friendly character", is:"Says something when the player comes up to it.", obj:{name:"Villager", shape:"person", comps:BODY, tint:"green"},
    rules:{touch:rule("call:@0", "ev.out>n1.in", {"n1$in1":"Hello! Mind the enemies."})},
    funcs:[{name:"Talk", ins:[{id:"in1", name:"Words", type:"string", val:"Hello!"}], rule:rule("self say sound", "ev.out>n2.in n1.v>n2.t ev.in1>n2.n n2.out>n3.in", {n3:"coin"})}]},
  drone:{name:"Helper drone", is:"Follows the player and fires at the nearest enemy.", obj:{name:"Drone", shape:"orb", comps:PARTS.filter(p => p !== "Health" && p !== "Projectile"), speed:3, mind:"chase", damage:10, against:"enemy", tint:"blue", size:.5},
    rules:{tick:rule("self near valid branch call:@0", "ev.out>n4.in n1.v>n2.t n2.v>n3.a n3.v>n4.c n4.t>n5.in n2.v>n5.in1", {n2:"enemy"})}, funcs:[FIRE_AT],
    also:{shot:rule("getc getdmg hurt", "ev.out>n3.in ev.touched>n1.a n1.v>n3.t ev.by>n2.t n2.v>n3.n", {n1:"Health"}), defeat:rule("points remove", "ev.out>n1.in n1.out>n2.in ev.touched>n2.t", {"n1#":2})}}
};
/* The objects that every game has. comps and parts say what is in them, on lists the events they start, and copy makes one that can be changed. */
const BUILT = {
  player:{is:"The one that the keys move. Its speed and HP are in Settings.", comps:[...BODY,"Movement","Health"], on:["action","fire","ouch"]},
  coin:{is:"Something to collect. Get Coins Left counts them.", comps:BODY, on:["coin"], copy:{name:"My coin", shape:"coin", rules:{touch:rule("points self remove", "ev.out>n1.in n1.out>n3.in n2.v>n3.t")}}},
  enemy:{is:"It wanders, or chases if Settings says so.", comps:WALKER, on:["enemy","shot","defeat","hear"], copy:{name:"My enemy", shape:"enemy", hp:20, speed:2, damage:10,
    rules:{touch:rule("player getc self getdmg hurt hp cmp branch lose", "ev.out>n5.in n1.v>n2.a n2.v>n5.t n3.v>n4.t n4.v>n5.n n5.out>n8.in " + ONE_OUT, {n2:"Health", n7:"<="}), hit:LOSE_HP, dead:GONE(1)}, also:{ouch:OUCH}}},
  medkit:{is:"It does nothing until an event heals the player.", comps:BODY, on:["medkit"], copy:{name:"My medkit", shape:"medkit", rules:{touch:rule("player getc health clamp self remove", "ev.out>n3.in n1.v>n2.a n2.v>n3.t n3.out>n4.in n2.v>n4.t n4.out>n6.in n5.v>n6.t", {n2:"Health", "n3#":25})}}},
  key:{is:"It does nothing until an event uses it.", comps:BODY, on:["key"], copy:{name:"My key", shape:"key", rules:{touch:rule("message self remove", "ev.out>n1.in n1.out>n3.in n2.v>n3.t", {"n1$":"You have a key"})}}},
  door:{is:"It blocks the way until an event removes it.", comps:BODY, solid:true, on:["door"], copy:{name:"My door", shape:"door", solid:true, rules:{touch:rule("message", "ev.out>n1.in", {"n1$":"It is locked"})}}},
  wall:{is:"It blocks the player, enemies and shots.", comps:BODY, solid:true, on:[], copy:{name:"My wall", shape:"wall", solid:true}},
  shot:{is:"Spawn Projectile makes one. It goes when it hits something.", comps:[...BODY,"Movement","Damage"], on:["shot","ouch"], copy:{name:"My bullet", shape:"orb", tint:"yellow", size:.5, comps:[...BODY,"Projectile","Damage"], speed:12, fly:{dir:"front", hit:"gone", keep:1, drag:0, life:2}, damage:10, against:"enemy", count:0,
    rules:{foe:rule("getc self getdmg hurt remove", "ev.out>n4.in ev.touched>n1.a n1.v>n4.t n2.v>n3.t n3.v>n4.n n4.out>n5.in n2.v>n5.t", {n1:"Health"})}, also:{fire:THROW, defeat:rule("points remove", "ev.out>n1.in n1.out>n2.in ev.touched>n2.t", {"n1#":1})}}},
  exit:{is:"The way out. An event decides what happens there.", comps:BODY, on:["exit"]}
};
/* These are built from parts, and they have animations. */
Object.assign(KITS, {
  lid:{name:"Chest with a lid", is:"The lid swings open once, and the player gets 5 points.", obj:{name:"Lid chest", comps:BODY, solid:true, ...madeFrom("chest")}, rules:{touch:rule("once self anim sound points", "ev.out>n1.in n1.out>n3.in n2.v>n3.t n3.out>n4.in n4.out>n5.in", {n3:"@a1", n4:"power", "n5#":5})}},
  robot:{name:"Robot that waves", is:"Waves and says hello when the player comes up to it.", obj:{name:"Robot", comps:BODY, ...madeFrom("person")}, rules:{touch:rule("self anim say sound", "ev.out>n2.in n1.v>n2.t n2.out>n3.in n1.v>n3.t n3.out>n4.in", {n2:"@a2", "n3$":"Hello!", n4:"coin"})}},
  slime:{name:"Slime", is:"An enemy that wobbles about. Its events are the same as an enemy\u2019s.", obj:{name:"Slime", comps:WALKER, hp:20, speed:2, damage:10, ...madeFrom("slime")}, rules:BUILT.enemy.copy.rules, also:BUILT.enemy.copy.also},
  sentry:{name:"Guard with states", is:"A small state machine. It patrols until it sees the player, and then it chases. Its State is an Enum.", obj:{name:"Guard", shape:"person", tint:"red", comps:WALKER, hp:20, speed:2.5, mind:"patrol", damage:10}, vars:[{name:"State", names:["Patrol","Chase"]}],
    rules:{...BUILT.enemy.copy.rules, tick:rule("switch:@0 self player see branch branch set:@0 mind say set:@0 mind", "ev.out>n1.in n2.v>n4.t n3.v>n4.b n1.e1>n5.in n4.v>n5.c n5.t>n7.in n7.out>n8.in n2.v>n8.t n8.out>n9.in n2.v>n9.t n1.e2>n6.in n4.v>n6.c n6.f>n10.in n10.out>n11.in n2.v>n11.t", {"n4#n":5, n7:"e2", n8:"chase", "n9$":"I see you!", n10:"e1", n11:"patrol"})}, also:BUILT.enemy.copy.also},
  windmill:{name:"Windmill", is:"Its sails turn all the time. It has no events.", obj:{name:"Windmill", comps:BODY, solid:true, ...madeFrom("windmill")}},
  tree:{name:"Tree", is:"It sways in the wind, and it blocks the way. It has no events.", obj:{name:"Tree", comps:BODY, solid:true, ...madeFrom("tree")}}
});
const copyOf = k => { const {rules, also, ...obj} = BUILT[k].copy; return {obj:{comps:BUILT[k].comps, ...obj}, rules, also}; };
/* Adds an object to a game, with its rules and functions. It takes a ready-made, a copy of a built-in, or what outOf gives back. Returns {o, also}, or null if there is no room. */
function addObject(g, {obj, rules = {}, funcs = [], also = {}, vars = [], twin}) {
  if (g.cfg.vars.length + vars.length > MAX_VARS) return null;
  const id = Array.from({length:MAX_OBJS}, (_, i) => "ob" + (i + 1)).find(k => !objOf(g.cfg, k)), o = id && cleanOb({count:g.cfg.rooms.length ? 0 : 1, ...obj, id}, g.cfg.objs); if (!o) return null;
  g.cfg.objs.push(o); obKeys(g.cfg, id).forEach(k => g.rules[k] = blankRule());
  const ids = funcs.map(f => { const n = cleanFunc({...f, id:"fn" + g.next++, of:id, on:f.on ? id + "_" + f.on : ""}, g.cfg.funcs, g.cfg.objs); if (n) { if (isSlow(f.rule)) n.ev = true; g.cfg.funcs.push(n); } return n ? n.id : ""; });
  const kept = vars.map(v => { const x = tidyVar({id:"v" + g.next++, name:varName(g.cfg.vars, v.name), type:"enum", start:"e1", show:true, names:namesFrom(v.names), each:true}); g.cfg.vars.push(x); return x.id; });   // an Enum that a ready-made brings with it, written as set:@0 in its rules
  const put = (k, r) => { if (k && r) g.rules[k] = {nodes:r.nodes.map(n => ({id:n.id, b:n.b && n.b.replace(/^call:@(\d+)$/, (_, i) => "call:" + ids[i]).replace(/^(\w+):@(\d+)$/, (_, w, i) => w + ":" + kept[i]), x:n.x, y:n.y})), wires:r.wires.slice(), ops:Object.fromEntries(Object.entries(r.ops).map(([p, v]) => [p, v === "@me" ? id : typeof v === "string" && /^@a\d$/.test(v) ? id + v.slice(1) : v]))}; if (k && r && (!twin || r.kit)) g.rules[k].kit = twin ? r.kit : printOf(g.rules[k]); };   // kit: what the rule looked like when it arrived
  Object.entries(rules).forEach(([e, r]) => put(id + "_" + e, r)); funcs.forEach((f, i) => put(ids[i], f.rule));
  const extra = Object.keys(also).filter(k => g.rules[k].nodes.length < 2 && !listeners(g, k).length); extra.forEach(k => put(k, also[k])); return {o, also:extra};
}
/* One object with everything that belongs to it, ready for addObject to make a second one. */
function outOf(g, id) {
  const mine = g.cfg.funcs.filter(f => f.of === id), pull = k => { const r = clone(g.rules[k]); r.nodes.forEach(n => { const i = mine.findIndex(f => f.id === callee(n.b)); if (i >= 0) n.b = "call:@" + i; if (n.b === "anim" && String(r.ops[n.id]).startsWith(id)) r.ops[n.id] = "@" + r.ops[n.id].slice(3); }); return r; };
  return {twin:true, obj:clone(objOf(g.cfg, id)), rules:Object.fromEntries(Object.keys(OB_EVENTS).map(e => [e, pull(id + "_" + e)])), funcs:mine.map(f => ({...clone(f), on:f.on.split("_")[1] || "", rule:pull(f.id)}))};
}
/* Takes the Call blocks for one function out of every rule, and says which rules had one. */
function dropCalls(g, id) {
  const by = [];
  Object.entries(g.rules).forEach(([k, r]) => { const gone = r.nodes.filter(n => callee(n.b) === id).map(n => n.id); if (!gone.length) return; by.push(k); r.nodes = r.nodes.filter(n => !gone.includes(n.id)); r.wires = r.wires.filter(w => !w.split(">").some(q => gone.includes(q.split(".")[0]))); Object.keys(r.ops).filter(k => gone.includes(k.split(/[#$]/)[0])).forEach(k => delete r.ops[k]); });
  return by;
}
/* Takes an object out of a game with everything that belongs to it. Gives back the other rules that used it. */
function dropObject(g, id) {
  const mine = g.cfg.funcs.filter(f => f.of === id).map(f => f.id), by = new Set(mine.flatMap(f => dropCalls(g, f)));
  Object.entries(g.rules).forEach(([k, r]) => r.nodes.forEach(n => { if (r.ops[n.id] === id || typeof r.ops[n.id] === "string" && new RegExp(`^${id}a\\d$`).test(r.ops[n.id])) { delete r.ops[n.id]; by.add(k); } }));
  const own = obKeys(g.cfg, id).concat(mine); own.forEach(k => delete g.rules[k]); g.cfg.funcs = g.cfg.funcs.filter(f => f.of !== id);
  g.cfg.rooms = g.cfg.rooms.map(r => r.split(markOf(id)).join(".")); g.cfg.objs = g.cfg.objs.filter(o => o.id !== id); return [...by].filter(k => !own.includes(k));
}
/* True for a rule that still has exactly the blocks and choices that a ready-made came with. */
const printOf = r => JSON.stringify([r.nodes.map(n => (n.b || "").replace(/^call:.*/, "call").replace(/^(set|switch|is|get):.*/, "$1")).sort(), Object.values(r.ops).map(v => String(v).replace(/^ob\d(a\d)$/, "@$1").replace(/^ob\d$/, "@me")).sort(), r.wires.length]);
let kitPrints = null;
const fromKit = r => (kitPrints = kitPrints || new Set(Object.values(KITS).concat(Object.keys(BUILT).filter(k => BUILT[k].copy).map(copyOf)).flatMap(x => Object.values(x.rules || {}).concat((x.funcs || []).map(f => f.rule))).map(printOf))).has(printOf(r));

/* ---------- Sharing: a whole game as one line of text ----------
   A code can come from anybody, so nothing in it is trusted. cleanGame builds a new game and copies across only
   the settings, blocks and wires that this app knows, with every name and number checked. */
const CODE = "SP1-", LIMITS = {speed:[1, 10], hp:[1, 100], coins:[0, 15], enemies:[0, 8], medkits:[0, 4]};
function packGame(g, by) {
  const {title, speed, hp, coins, enemies, medkits, chase, look, view, vars, boxes, rooms, objs, funcs} = g.cfg, rules = {};
  ruleKeys(g.cfg).forEach(k => { const r = g.rules[k]; if (r.nodes.length > 1 || r.comments?.length) rules[k] = {n:r.nodes.map(n => [n.id, n.b, n.x, n.y]), w:r.wires, o:r.ops, comments:r.comments, bends:r.bends}; });
  const bytes = new TextEncoder().encode(JSON.stringify({by:by || "", cfg:{title, speed, hp, coins, enemies, medkits, chase, look, view, vars, boxes, ...(rooms.length ? {rooms, roomInfo:g.cfg.roomInfo} : {}), ...(objsOf(g.cfg).length ? {objs} : {}), ...(JSON.stringify(funcs) === JSON.stringify(cleanFuncs()) ? {} : {funcs}), ...(soundsOf(g.cfg).length ? {sounds:g.cfg.sounds} : {}), ...Object.fromEntries(tuneKeys.filter(key=>slotTune(g.cfg,key)).map(key=>[tuneProp(key),slotTune(g.cfg,key)])), ...Object.fromEntries(["mats", "wear", "meshes"].filter(k => g.cfg[k]).map(k => [k, g.cfg[k]]))}, rules}));
  return CODE + btoa(Array.from(bytes, b => String.fromCharCode(b)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function unpackGame(text) {
  const t = String(text).replace(/\s+/g, ""), i = t.indexOf(CODE); if (i < 0 || t.length > 8e5) return null;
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
    ids[v.id] = "v" + (i + 1); const plain = x => ["number", "string", "boolean"].includes(typeof x), start = Array.isArray(v.start) ? v.start.slice(0, MAX_ITEMS).filter(plain).map(x => typeof x === "string" ? words(x, 40) : x) : plain(v.start) ? v.start : null;
    c.vars.push(tidyVar({id:ids[v.id], name:varName(c.vars, words(v.name, 20), null), type:v.type, start:typeof start === "string" ? words(start, 40) : start, show:v.show === true, names:v.names, each:v.each}));
  });
  c.boxes = (Array.isArray(from.boxes) ? from.boxes : []).slice(0, MAX_BOXES).map(cleanBox).filter(Boolean);
  c.objs = cleanObs((Array.isArray(from.objs) ? from.objs : []).slice(0, MAX_OBJS).map(x => x && typeof x === "object" ? {...x, name:words(x.name, 20)} : null));
  loadRooms(c, from);
  c.sounds = (Array.isArray(from.sounds) ? from.sounds : []).slice(0, MAX_SOUNDS).map(x => x && typeof x === "object" ? {...x, name:words(x.name, 20)} : null); for(const key of tuneKeys)c[tuneProp(key)]=from[tuneProp(key)]; tidySounds(c); c.mats = from.mats; c.wear = from.wear; c.meshes = from.meshes; tidyArt(c);
  const fids = Object.create(null); if (Array.isArray(from.funcs)) c.funcs = [];
  (Array.isArray(from.funcs) ? from.funcs : []).slice(0, MAX_FUNCS + MAX_OBJS * MAX_OWN).forEach((f, i) => { if (!f || typeof f.id !== "string" || own(fids, f.id)) return; const n = cleanFunc({...f, id:f.id === "func" ? "func" : "fn" + (i + 1), name:words(f.name, 20), ins:Array.isArray(f.ins) ? f.ins.slice(0, 20).map(p => p && typeof p === "object" ? {...p, name:words(p.name, 20), val:typeof p.val === "string" ? words(p.val, 40) : p.val} : null) : null}, c.funcs, c.objs); if (n) { fids[f.id] = n.id; c.funcs.push(n); } });
  let next = 20; if (!Array.isArray(from.funcs)) fids.func = "func";
  EVENTS.concat(obKeys(c)).map(k => [k, k]).concat(Object.entries(fids)).forEach(([was, k]) => {
    const r = g.rules[k] = blankRule(), src = own(o.rules, was) ? o.rules[was] : null, to = Object.assign(Object.create(null), {ev:"ev"}); if (!src || !Array.isArray(src.n)) return;
    src.n.slice(0, 25).forEach(n => {
      if (!Array.isArray(n)) return; const [id, b, x, y] = n, at = v => Number.isFinite(v) ? Math.max(20, Math.min(4000, Math.round(v))) : undefined;
      if (b == null) { Object.assign(r.nodes[0], {x:at(x), y:at(y)}); return; }
      if (typeof id !== "string" || typeof b !== "string" || own(to, id)) return;
      const [kind, v] = b.split(":"), name = own(BLOCKS, b) ? b : VAR_KINDS.includes(kind) && own(ids, v || "") ? `${kind}:${ids[v]}` : kind === "call" && own(fids, v || "") ? "call:" + fids[v] : null;
      if (!name || !defOf(name, c) || name === "self" && !ownerOf(c, k)) return;
      to[id] = "b" + next++; r.nodes.push({id:to[id], b:name, x:at(x), y:at(y)});
      const d = defOf(name, c), ops = src.o || {}, choice = own(ops, id) ? ops[id] : null, num = own(ops, id + "#") ? ops[id + "#"] : null, text = own(ops, id + "$") ? ops[id + "$"] : null;
      if (d.ops && typeof choice === "string" && own(d.ops, choice)) r.ops[to[id]] = choice;
      const type = ops[id + '$type'];
      if (name === 'sequence') r.ops[to[id]+'$outputs'] = sequenceCount(ops[id+'$outputs']);
      if (pinChoices(d).includes(type)) r.ops[to[id] + '$type'] = type;
      if (typeof num === "number" && isFinite(num) || typeof num === "string" && num.trim() && isFinite(+num)) r.ops[to[id] + "#"] = cap(+num);
      if (typeof text === "string") r.ops[to[id] + "$"] = words(text, 40);
      d.ins.forEach(p => { const k = id + "#" + p.id, v = p.num && own(ops, k) ? ops[k] : null; if (typeof v === "number" && isFinite(v)) r.ops[to[id] + "#" + p.id] = Math.max(p.num.min, Math.min(p.num.max, v)); });
      if (d.many) { const n = own(ops, id + "#x") ? ops[id + "#x"] : null, t = own(ops, id + "$x") ? ops[id + "$x"] : null; if (typeof n === "number" && isFinite(n)) r.ops[to[id] + "#x"] = Math.max(-1000, Math.min(1000, n)); if (typeof t === "string") r.ops[to[id] + "$x"] = words(t, 40); }   // the item typed on a list block, whichever type it is
      d.ins.forEach(p => { const k = id + "$" + p.id, v = p.typed != null && own(ops, k) ? ops[k] : null; if (typeof v === "string") r.ops[to[id] + "$" + p.id] = p.type === "bool" ? String(v === "true") : words(v, 40); });
    });
    const lv = ruleLevel(k, r, c), pin = (id, p, dir) => { const n = lv.nodes.find(x => x.id === id); return n && n[dir].find(x => x.id === p); }, used = new Set();
    (Array.isArray(src.w) ? src.w : []).slice(0, 120).forEach(w => {
      if (typeof w !== "string") return; const [[a, p], [b, q]] = w.split(">").concat("", "").slice(0, 2).map(x => x.split(".")); if (!own(to, a) || !own(to, b) || a === b) return;
      const A = pin(to[a], p, "outs"), B = pin(to[b], q, "ins"); if (!A || !B || (A.type === "exec") !== (B.type === "exec")) return;
      const f = `${to[a]}.${p}`, t = `${to[b]}.${q}`, key = A.type === "exec" ? f : t; if (used.has(key)) return; used.add(key); r.wires.push(f + ">" + t);
      const bend = src.bends?.[w];
      if (Array.isArray(bend) && bend.length === 2 && bend.every(Number.isFinite)) (r.bends ||= {})[f+'>'+t] = bend.map(snapTo);
    });
    if (Array.isArray(src.comments)) for (const c of src.comments.slice(0,24)) {
      if (typeof c?.text !== 'string' || !Array.isArray(c.ids)) continue;
      const ids = c.ids.slice(0,24).filter(id=>typeof id==='string' && own(to,id)).map(id=>to[id]);
      if (ids.length) (r.comments ||= []).push({ids,text:words(c.text,100)});
    }
  });
  oldCalls(g, noIns(from.funcs).filter(id => typeof id === "string" && own(fids, id)).map(id => fids[id]));
  g.next = Math.max(next, 50); g.tab = "set"; g.played = true; return {game:fixGame(g), by:words(o.by, 24).trim()};
}

