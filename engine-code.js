"use strict";
// How a rule turns into a Blueprint and into Unity C#, and the outfits (HATS).
/* ---------- My Game: the same rule in each engine ----------
   Follows the wires in the order the signal does and writes one row for each step: the Blueprint node, and the C# for it.
   The C# belongs on the player. Values with a sum or a question in them carry op, so they get brackets when they sit inside another. */
const UNITY = {Health:"Health", Movement:"Movement", Mesh:"MeshRenderer", Collider:"Collider"}, UNREAL = {Health:"BP_Health", Movement:"Character Movement", Mesh:"Static Mesh", Collider:"Box Collision"};
/* The kind of thing a reference variable holds, worked out from the rules that set it. */
function refKind(g, vid, deep = 0) {
  const kinds = new Set();
  Object.values(g.rules).forEach(r => r.nodes.filter(n => n.b === "set:" + vid).forEach(n => {
    const w = r.wires.find(x => x.endsWith(`>${n.id}.n`)), from = w && r.nodes.find(x => x.id === w.split(".")[0]); if (!from) return;
    kinds.add(from.b === "getc" ? UNITY[r.ops[from.id]] || "GameObject" : /^get:/.test(from.b || "") && deep < 4 ? refKind(g, from.b.split(":")[1], deep + 1) : "GameObject");
  }));
  return kinds.size === 1 ? [...kinds][0] : "GameObject";
}
/* A function's name in C#. Some names already mean something in a Unity script, or in the code around the rule. */
const FN_TAKEN = new Set("Start Update Awake Jump Fire Destroy Instantiate Invoke InvokeRepeating StartCoroutine StopCoroutine GetComponent RandomSpot ShowMessage ShakeCamera WinGame ShowKOScreen Nearest EverySecond JumpRule FireRule SecondRule FrameRule ShotRule DefeatRule OnJump OnFire OnShotHit OnEnemyDefeated OnTriggerEnter OnCollisionEnter Health Movement Enemy Shot TriggerBox SpeechBubble GameObject Transform Vector3 Quaternion Mathf Random Time Color Collider Collision MeshRenderer Rigidbody AudioSource SceneManager EnemyState".split(" "));
function fnName(cfg, id) {
  const had = []; for (const f of funcsOf(cfg)) {
    const w = f.name.replace(/[^A-Za-z0-9 ]/g, "").split(" ").filter(Boolean).map(x => x[0].toUpperCase() + x.slice(1)).join(""), base = !/^[A-Z]/.test(w) ? "Function" + w : FN_TAKEN.has(w) ? "My" + w : w;
    let n = base, i = 2; while (had.includes(n)) n = base + i++; if (f.id === id) return n; had.push(n);
  }
  return "MyFunction";
}
/* A function with a Wait in it has to be a custom event in Unreal and a coroutine in Unity. Waiting only counts if a signal can reach it. */
const waits = (g, id) => !!g.rules[id] && g.rules[id].nodes.some(n => n.b === "wait" && g.rules[id].wires.some(w => w.endsWith(`>${n.id}.in`)));
/* The code around a function that starts it from an event or a key. */
function starters(g, id, slow) {
  const f = fnOf(g.cfg, id), name = fnName(g.cfg, id), run = o => { const c = `${name}(${f.num}, ${o})`; return slow ? `StartCoroutine(${c});` : c + ";"; }, out = [], L = LABEL[f.on === "ouch" ? "shot" : f.on], pins = o => [["exec", `Then ${f.name}`], ["int", "Number: " + f.num], ["ref", "Object: " + o]];
  if (f.key) out.push([[`Input Action: ${f.name}, on the ${keyName(f.key)} key`, [["exec", f.up ? "Completed" : "Started"], ...pins("Self").slice(1)]], `// Called by the Player Input component, from an action named ${name} on the ${keyName(f.key)} key${f.up ? "\n// Give the action a Press interaction set to Release Only" : ""}\nvoid On${name}()\n{\n    ${run("gameObject")}\n}`]);
  if (f.on && L && f.on !== "shot") { const hard = f.on === "door"; out.push([[hard ? "Event Hit" : "Event ActorBeginOverlap", [["string", "Actor Has Tag: " + L], ...pins(hard ? "Other" : "Other Actor")]], `void ${hard ? "OnCollisionEnter(Collision" : "OnTriggerEnter(Collider"} touched)\n{\n    if (touched${hard ? ".gameObject" : ""}.CompareTag("${L}"))\n        ${run("touched.gameObject")}\n}`]); }
  else if (f.on) { const [ue, o, cs, give] = {start:["Event BeginPlay", "Self", "void Start()", "gameObject"], tick:["Set Timer by Event, every 1.0 seconds", "Self", "// Start this off once, in Start():\n// InvokeRepeating(\"EverySecond\", 1f, 1f);\nvoid EverySecond()", "gameObject"], frame:["Event Tick", "Self", "void Update()", "gameObject"],
    shot:["Custom Event: Shot Hit", "Enemy", "// Your Shot script calls this when it touches an enemy\nvoid OnShotHit(GameObject hitEnemy, GameObject hitShot)", "hitEnemy"], defeat:["Custom Event: Enemy Defeated", "Enemy", "// Your Health script calls this when an enemy reaches 0 HP\nvoid OnEnemyDefeated(GameObject lostEnemy)", "lostEnemy"]}[f.on]; out.push([[ue, pins(o)], `${cs}\n{\n    ${run(give)}\n}`]); }
  return out;
}
function translate(g, ev) {
  const r = g.rules[ev], lv = ruleLevel(ev, r, g.cfg), node = id => nodeIn(lv, id), kindOf = id => (r.nodes.find(n => n.id === id) || {}).b, src = {}, next = {};
  r.wires.forEach(w => { const [f, t] = w.split(">"); if (pinIn(lv, f).p.type === "exec") next[f] = t.split(".")[0]; else src[t] = f; });
  if (!next["ev.out"]) return null;
  const sounds = new Set(), onces = [], harm = t => t.thing === "shot" ? "Shot" : "Enemy", pick = n => [n.title, [], `// Choose from the menu on ${n.title} first.`]; let slow = false;   // slow: the rule has a Wait in it
  const rows = [], parts = new Map(), yours = new Set(), vars = new Set(), named = new Map(), made = new Map(), pad = d => "    ".repeat(d);
  const lit = (v, float) => float ? v + "f" : String(v), wrap = x => x.op ? `(${x.cs})` : x.cs, wrapU = x => x.op ? `(${x.ue})` : x.ue, none = {cs:"/* nothing wired in */", ue:"nothing wired in"};
  const val = (n, pid, deep) => { const from = src[n.id + "." + pid]; return !from ? null : deep > 20 ? none : out(...from.split("."), (deep || 0) + 1); };
  const amount = (n, float, deep) => { const w = n.num.pin && val(n, n.num.pin, deep), v = numOf(n, r.ops); return w || {cs:lit(v, float), ue:show(v), n:v}; };
  const beside = (n, pid, deep) => { const v = pinNum(n, pid, r.ops); return val(n, pid, deep) || {cs:lit(v, n.ins.find(p => p.id === pid).type === "float"), ue:show(v)}; };   // a number typed beside its pin
  const partOf = (t, C) => `${t.on != null ? t.on : t.cs + "."}GetComponent<${C}>()`, boxes = new Set();
  const two = (a, sym, b, ueSym) => ({cs:`${wrap(a)} ${sym} ${wrap(b)}`, ue:`${wrapU(a)} ${ueSym || sign(sym)} ${wrapU(b)}`, op:true});
  function out(id, pid, deep) {
    const n = node(id), b = kindOf(id), get = p => val(n, p, deep) || none;
    if (id === "ev" && pid === "obj") return {cs:"target", ue:"Object", whose:"the object", type:"GameObject", name:"target"};
    if (id === "ev" && pid === "delta") return {cs:"Time.deltaTime", ue:"Delta Seconds"};
    if (id === "ev" && pid === "by") return {cs:"hitShot", ue:"Shot", whose:"the shot", type:"GameObject", name:"hitShot", thing:"shot"};
    if (id === "ev" && pid === "touched" && (ev === "shot" || ev === "defeat")) { const cs = ev === "shot" ? "hitEnemy" : "lostEnemy"; return {cs, ue:"Enemy", whose:"the enemy", type:"GameObject", name:cs}; }
    if (id === "ev") return pid === "no" ? (yours.add("TriggerBox"), {cs:"touched.GetComponent<TriggerBox>().number", ue:"Box Number from Other Actor"}) : pid === "touched" ? {cs:"touched.gameObject", on:ev === "door" ? null : "touched.", ue:"Other Actor", whose:`the ${ev === "ouch" ? "shot" : LABEL[ev].toLowerCase()}`, type:"GameObject", name:"touched", thing:ev === "ouch" ? "shot" : ev} : {cs:"number", ue:"Number"};
    if (n.vid) { const v = g.cfg.vars.find(x => x.id === n.vid); vars.add(v); return {cs:csName(v.name), ue:v.name, whose:v.name, type:v.type === "ref" ? refKind(g, v.id) : null}; }
    if (n.kind === "math" && ["min","max"].includes(r.ops[id])) { const a = get("a"), c = amount(n, n.dec, deep), f = r.ops[id] === "min" ? "Min" : "Max"; return {cs:`Mathf.${f}(${a.cs}, ${c.cs})`, ue:`${f} of ${wrapU(a)} and ${wrapU(c)}`}; }
    if (n.kind === "math") return two(get("a"), r.ops[id] || "?", amount(n, n.dec, deep), r.ops[id] === "%" ? "%" : "");
    if (n.kind === "cmp") return two(get("a"), r.ops[id] || "?", n.text != null ? val(n, n.pin, deep) || {cs:JSON.stringify(textOf(n, r.ops)), ue:show(textOf(n, r.ops))} : amount(n, n.dec, deep));
    if (n.kind === "logic") return n.ins.length < 2 ? {cs:"!" + wrap(get("a")), ue:"NOT " + wrapU(get("a"))} : two(get("a"), r.ops[id] === "and" ? "&&" : r.ops[id] === "or" ? "||" : "?", get("b"), r.ops[id] === "or" ? "OR" : "AND");
    if (n.kind === "rand") { const a = amount(n, false, deep); return {cs:`Random.Range(1, ${a.n != null ? a.n + 1 : wrap(a) + " + 1"})`, ue:`Random Integer in Range, 1 to ${a.ue}`}; }
    if (n.kind === "join") { const t = val(n, "n", deep) || {cs:JSON.stringify(textOf(n, r.ops)), ue:show(textOf(n, r.ops))}, a = get("a"); return {cs:`${wrap(t)} + ${wrap(a)}`, ue:`Append ${wrapU(t)} and ${wrapU(a)}`, op:true}; }
    if (n.kind === "valid") { const a = get("a"); return {cs:`${a.cs} != null`, ue:`Is Valid: ${a.ue}`, op:true}; }
    if (n.kind === "loop") return Object.assign({type:"GameObject"}, named.get(id) || none);
    if (n.kind === "getc") {
      const a = val(n, "a", deep), want = r.ops[id]; if (!a || !want) return {cs:"/* choose an object and a component */", ue:"not finished yet"};
      if (want === "Health" || want === "Movement") yours.add(want);
      const call = `${a.on != null ? a.on : a.cs + "."}GetComponent<${UNITY[want]}>()`, mine = {ue:`${want} on ${a.whose || a.ue}`, type:UNITY[want]}; if (!a.name) return Object.assign(mine, {cs:call});
      const name = a.name + want; parts.set(name, [["Get Component by Class: " + UNREAL[want], [["ref", "Target: " + a.ue]]], `${pad(1)}${UNITY[want]} ${name} = ${call};`]); return Object.assign(mine, {cs:name});
    }
    if (b === "player") return {cs:"gameObject", on:"", ue:"Self", whose:"the player", type:"GameObject", name:"player"};
    if (b === "all") { const k = r.ops[id]; return k ? {cs:`GameObject.FindGameObjectsWithTag("${LABEL[k]}")`, ue:`Get All Actors of Class: BP_${LABEL[k]}`, each:k} : none; }
    if (b === "hp" || b === "getspeed") { const t = get("t"), w = b === "hp" ? "hp" : "speed"; return {cs:`${t.cs}.${w}`, ue:`${w === "hp" ? "HP" : "Speed"} from ${t.ue}`}; }
    if (b === "getdmg") { const t = get("t"); yours.add(harm(t)); return {cs:partOf(t, harm(t)) + ".damage", ue:`Damage from ${t.ue}`}; }
    if (b === "getpos") { const t = get("t"); return {cs:`${t.cs}.transform.position.${pid === "x" ? "x" : "z"}`, ue:`${pid.toUpperCase()} of Get Actor Location: ${t.ue}`}; }
    if (b === "dist") { const t = get("t"), o = get("b"); return {cs:`Vector3.Distance(${t.cs}.transform.position, ${o.cs}.transform.position)`, ue:`Get Distance To: ${t.ue}, ${o.ue}`}; }
    if (b === "inside") { const t = get("t"), k = r.ops[id]; if (!k) return {cs:"/* choose a trigger box */", ue:"not finished yet"}; boxes.add(+k); return {cs:`box${k}.bounds.Contains(${t.cs}.transform.position)`, ue:`Is Overlapping Actor: Box ${k}, ${t.ue}`}; }
    if (b === "round") { const k = r.ops[id], a = get("a"); return k ? {cs:`Mathf.${{near:"Round", down:"Floor", up:"Ceil"}[k]}ToInt(${a.cs})`, ue:`${{near:"Round", down:"Floor", up:"Ceil"}[k]}: ${a.ue}`} : {cs:"/* choose which way to round */", ue:"not finished yet"}; }
    if (b === "keep") { const a = get("a"), lo = beside(n, "lo", deep), hi = beside(n, "hi", deep); return {cs:`Mathf.Clamp(${a.cs}, ${lo.cs}, ${hi.cs})`, ue:`Clamp (${TYPES[n.outs[0].type].name}): ${a.ue}, ${lo.ue}, ${hi.ue}`}; }
    if (b === "near") { const t = get("t"), k = r.ops[id]; if (!k) return {cs:"/* choose what to look for */", ue:"not finished yet"}; yours.add("Nearest"); return {cs:`Nearest("${LABEL[k]}", ${t.cs})`, ue:`Find Nearest Actor: BP_${LABEL[k]}, from ${t.ue}`, whose:"the nearest " + k, type:"GameObject", thing:k}; }
    if (b === "count") { const k = r.ops[id]; return k ? {cs:`GameObject.FindGameObjectsWithTag("${LABEL[k]}").Length`, ue:`Length of Get All Actors of Class: BP_${LABEL[k]}`} : {cs:"/* choose what to count */", ue:"not finished yet"}; }
    if (b === "room") return {cs:"SceneManager.GetActiveScene().buildIndex", ue:"Get Current Level Name"};
    if (["coin","enemy","medkit","enemyat","shoot","spawnat"].includes(b)) { const k = {enemyat:"enemy", shoot:"shot", spawnat:r.ops[id]}[b] || b; return {cs:made.get(id) || none.cs, ue:"Return Value of Spawn Actor", whose:"the new " + k, type:"GameObject", thing:k}; }
    return {score:{cs:"score", ue:"Score"}, left:{cs:"coinsLeft", ue:"Coins Left"}, time:{cs:"seconds", ue:"Seconds"}}[b] || none;
  }
  /* What one action block becomes: the node, its pins, and the line of code. */
  function step(n, b) {
    const t = n.ins.some(p => p.id === "t") ? val(n, "t") : {}, tp = t && t.ue ? [["ref", "Target: " + t.ue]] : [], kind = n.num ? n.ins.find(p => p.id === n.num.pin).type : "", a = n.num ? amount(n, kind === "float") : null;
    const more = (to, name) => a.n < 0 ? [`${name} \u2212 ${show(-a.n)}`, `${to} -= ${lit(-a.n, kind === "float")};`] : [`${name} + ${wrapU(a)}`, `${to} += ${a.cs};`], own = f => { yours.add(f); return f; };
    if (!t) return [n.title, [], `// ${n.title} has no target yet.`];
    if (n.fn) {
      const o = val(n, "obj") || {cs:"gameObject", ue:"Self"}, call = `${fnName(g.cfg, n.fn)}(${a.cs}, ${o.cs})`;
      return [ruleName(g.cfg, n.fn), [["int", "Number: " + a.ue], ["ref", "Object: " + o.ue]], waits(g, n.fn) ? `StartCoroutine(${call});` : call + ";"];
    }
    if (n.vid) {
      const v = g.cfg.vars.find(x => x.id === n.vid), to = csName(v.name); vars.add(v);
      if (/^add:/.test(b)) { const [u, c] = more(to, v.name); return ["Set " + v.name, [[v.type, u]], c]; }
      const x = a || val(n, "n") || (v.type === "string" ? {cs:JSON.stringify(textOf(n, r.ops)), ue:show(textOf(n, r.ops))} : v.type === "bool" && r.ops[n.id] ? {cs:r.ops[n.id], ue:r.ops[n.id]} : none); return ["Set " + v.name, [[v.type, x.ue]], `${to} = ${x.cs};`];
    }
    const keep = L => { let name = made.get(n.id); if (!name) { name = "new" + L; let i = 2; while ([...made.values()].includes(name)) name = "new" + L + i++; made.set(n.id, name); parts.set(name, [["Local variable: New " + L, [["ref", "Actor, Object Reference"]]], `${pad(1)}GameObject ${name} = null;`]); } return name; };
    const at = x => x.cs + ".transform.position", away = (a, b) => `(${at(a)} - ${at(b)}).normalized`;
    if (b === "shoot") {
      const k = r.ops[n.id], o = val(n, "b"), [v, d, q] = ["speed","damage","turn"].map(p => beside(n, p)), name = keep("Shot"); own("Shot"); if (!k) return pick(n);
      const turn = k === "aim" ? `Quaternion.LookRotation(${o ? at(o) : none.cs} - ${at(t)})` : `${t.cs}.transform.rotation`;
      return ["Spawn Actor from Class: BP_Shot", [["float", `Spawn Transform: location of ${t.ue}, ${k === "aim" ? `Find Look at Rotation to ${o ? o.ue : none.ue}` : "its own rotation"}${q.ue === "0" ? "" : `, turned by ${q.ue}`}`], ["float", "Projectile Movement speed: " + v.ue], ["int", "Damage: " + d.ue]],
        `${name} = Instantiate(shotPrefab, ${at(t)}, ${turn}${q.ue === "0" ? "" : ` * Quaternion.Euler(0, ${q.cs}, 0)`});\n${name}.GetComponent<Shot>().speed = ${v.cs};\n${name}.GetComponent<Shot>().damage = ${d.cs};`];
    }
    if (b === "spawnat") {
      const k = r.ops[n.id]; if (!k) return pick(n); const x = beside(n, "x"), y = beside(n, "y"), name = Object.values(src).includes(n.id + ".made") ? keep(LABEL[k]) + " = " : "";
      return ["Spawn Actor from Class: BP_" + LABEL[k], [["float", `Spawn Transform: X ${x.ue}, Y ${y.ue}`]], `${name}Instantiate(${k}Prefab, new Vector3(${x.cs}, 0, ${y.cs}), Quaternion.identity);`];
    }
    if (n.kind === "action" && ["coin","enemy","medkit","enemyat"].includes(b)) {
      const mine = b === "enemyat", L = mine ? "Enemy" : LABEL[b], used = mine || Object.values(src).includes(n.id + ".made"); if (!mine) own("RandomSpot"); let name = "";
      if (used) name = keep(L);
      if (mine) {
        const [x, y, z, v, d, h] = ["x","y","size","speed","damage","hp"].map(p => beside(n, p)); own("Enemy"); own("Movement"); own("Health");
        return ["Spawn Actor from Class: BP_Enemy", [["float", `Spawn Transform: X ${x.ue}, Y ${y.ue}, Scale ${z.ue}`], ["float", "Speed: " + v.ue], ["int", "Damage: " + d.ue], ["int", "HP: " + h.ue]],
          `${name} = Instantiate(enemyPrefab, new Vector3(${x.cs}, 0, ${y.cs}), Quaternion.identity);\n${name}.transform.localScale = Vector3.one * ${wrap(z)};\n${name}.GetComponent<Movement>().speed = ${v.cs};\n${name}.GetComponent<Enemy>().damage = ${d.cs};\n${name}.GetComponent<Health>().hp = ${h.cs};`];
      }
      return ["Spawn Actor from Class: BP_" + L, [["exec", "Spawn Transform: a random spot"]], `${name ? name + " = " : ""}Instantiate(${b}Prefab, RandomSpot(), Quaternion.identity);`];
    }
    const by = {
      points:() => { const [u, c] = more("score", "Score"); return ["Set Score", [["int", u]], c]; }, setscore:() => ["Set Score", [["int", a.ue]], `score = ${a.cs};`],
      health:() => { const [u, c] = more(t.cs + ".hp", "HP"); return ["Set HP", [...tp, ["int", u]], c]; }, sethp:() => ["Set HP", [...tp, ["int", a.ue]], `${t.cs}.hp = ${a.cs};`],
      clamp:() => ["Set HP", [...tp, ["int", "Clamp (Integer): HP, 0, 100"]], `${t.cs}.hp = Mathf.Clamp(${t.cs}.hp, 0, 100);`], speed:() => ["Set Max Walk Speed", [...tp, ["float", a.ue]], `${t.cs}.speed = ${a.cs};`],
      remove:() => ["Destroy Actor", tp, `Destroy(${t.cs});`], place:() => ["Set Actor Location", [...tp, ["exec", "New Location: a random spot"]], `${t.cs}.transform.position = ${own("RandomSpot")}();`], jump:() => ["Jump", tp, `${t.cs}.Jump();`],
      hurt:() => ["Take Damage", [...tp, ["int", "Amount: " + a.ue]], `${t.cs}.TakeDamage(${a.cs});`],
      setdmg:() => { own(harm(t)); return ["Set Damage", [...tp, ["int", a.ue]], `${partOf(t, harm(t))}.damage = ${a.cs};`]; },
      size:() => ["Set Actor Scale 3D", [...tp, ["float", `New Scale 3D: ${a.ue}, ${a.ue}, ${a.ue}`]], `${t.cs}.transform.localScale = Vector3.one * ${wrap(a)};`],
      setpos:() => { const x = beside(n, "x"), y = beside(n, "y"); return ["Set Actor Location", [...tp, ["float", `New Location: X ${x.ue}, Y ${y.ue}`]], `${t.cs}.transform.position = new Vector3(${x.cs}, 0, ${y.cs});`]; },
      mind:() => { const k = r.ops[n.id]; own("Enemy"); return k ? ["Set State", [...tp, ["exec", "Enemy State: " + {chase:"Chase", wander:"Wander", still:"Still", flee:"Flee"}[k]]], `${partOf(t, "Enemy")}.state = EnemyState.${{chase:"Chase", wander:"Wander", still:"Still", flee:"Flee"}[k]};`] : [n.title, tp, "// Choose a behaviour for this one."]; },
      message:() => { const x = val(n, "n") || {cs:JSON.stringify(textOf(n, r.ops)), ue:show(textOf(n, r.ops))}; return ["Print String", [["string", "In String: " + x.ue]], `${own("ShowMessage")}(${x.cs});`]; },
      push:() => { const k = r.ops[n.id], o = val(n, "b") || none; if (!k) return pick(n); const dir = k === "face" ? t.cs + ".transform.forward" : k === "away" ? away(t, o) : away(o, t); return ["Launch Character", [...tp, ["float", `Launch Velocity: ${k === "face" ? "Get Actor Forward Vector" : `Get Unit Direction, ${k === "away" ? `${o.ue} to ${t.ue}` : `${t.ue} to ${o.ue}`}`}, times ${wrapU(a)}`]], `${partOf(t, "Rigidbody")}.AddForce(${dir} * ${wrap(a)}, ForceMode.Impulse);`]; },
      goroom:() => ["Open Level (by Name)", [["string", a.n != null ? `Level Name: Room${a.n}` : `Level Name: Append "Room" and ${wrapU(a)}`]], `SceneManager.LoadScene(${a.cs});`],
      tint:() => { const k = r.ops[n.id]; if (!k) return pick(n); return ["Set Vector Parameter Value on Materials", [...tp, ["string", `Parameter Name: Colour, value ${k === "none" ? "its own colour" : k}`]], `${partOf(t, "MeshRenderer")}.material.color = ${{orange:"new Color(1f, 0.5f, 0f)", purple:"new Color(0.6f, 0.3f, 1f)", none:k === "none" && own("startColour")}[k] || "Color." + k};`]; },
      say:() => { const x = val(n, "n") || {cs:JSON.stringify(textOf(n, r.ops)), ue:show(textOf(n, r.ops))}; own("SpeechBubble"); return ["Set Text, on the speech bubble widget", [...tp, ["string", "In Text: " + x.ue]], `${partOf(t, "SpeechBubble")}.Say(${x.cs});`]; },
      sound:() => { const k = r.ops[n.id]; if (!k) return pick(n); sounds.add(k); return ["Play Sound 2D", [["string", "Sound: " + n.ops[k]]], `AudioSource.PlayClipAtPoint(${k}Sound, transform.position);`]; },
      shake:() => ["Client Start Camera Shake", [["float", "Scale: " + a.ue]], `${own("ShakeCamera")}(${a.cs});`],
      win:() => ["Create Widget: the win screen", [], own("WinGame") + "();"], lose:() => ["Create Widget: the KO screen", [], own("ShowKOScreen") + "();"],
      toggle:() => r.ops[n.id] ? [t.type === "MeshRenderer" ? "Set Visibility" : t.type === "Collider" ? "Set Collision Enabled" : "Set Component Tick Enabled", [...tp, ["bool", r.ops[n.id] === "on" ? "true" : "false"]], `${t.cs}.enabled = ${r.ops[n.id] === "on"};`] : [n.title, tp, "// Choose on or off for this one."]
    }[b]; return by ? by() : [n.title, [], "// " + n.title];
  }
  let pre = "";
  const emit = (title, pins, code, d) => { rows.push([[title, pins], pre + code.split("\n").map(l => pad(d) + l).join("\n")]); pre = ""; }, shut = d => rows[rows.length - 1][1] += `\n${pad(d)}}`;
  const free = (base, seen) => { let s = base, i = 2; while (seen.some(x => named.get(x) && named.get(x).cs === s)) s = base + i++; return s; };
  function walk(id, d, via, seen) {
    while (id) {
      const n = node(id), b = kindOf(id), pins = via ? [["exec", via]] : []; via = "";
      if (seen.includes(id)) return emit("Back to " + n.title, pins, "// This wire goes back to an earlier block. Code would need a loop here.", d);
      if (rows.length > 60) return emit("And so on", pins, "// This rule is long, so the rest is left out here.", d);
      seen = seen.concat(id);
      if (b === "branch") {
        const c = val(n, "c"), t = next[id + ".t"], f = next[id + ".f"], flip = !t && f; pins.push(["bool", "Condition: " + (c ? c.ue : "nothing wired in")]);
        emit("Branch", pins, `if (${!c ? none.cs : flip ? "!" + wrap(c) : c.cs})\n{`, d);
        if (t) walk(t, d + 1, "From True", seen); if (t && f) { shut(d); pre = `${pad(d)}else\n${pad(d)}{\n`; } if (f) walk(f, d + 1, "From False", seen); shut(d); return;
      }
      if (b === "repeat" || b === "each") {
        if (b === "repeat") { const i = "ijkmnpqrstuvw"[seen.filter(x => kindOf(x) === "repeat").length - 1] || "count", a = amount(n); emit("For Loop", pins.concat([["int", "First Index: 1"], ["int", "Last Index: " + a.ue]]), `for (int ${i} = 0; ${i} < ${wrap(a)}; ${i}++)\n{`, d); }
        else { const l = val(n, "l") || none, name = free(l.each || "item", seen); named.set(id, {cs:name, ue:"Array Element", whose:"the current " + (l.each || "item"), thing:l.each}); emit("For Each Loop", pins.concat([["refs", "Array: " + l.ue]]), `foreach (GameObject ${name} in ${l.cs})\n{`, d); }
        if (next[id + ".body"]) walk(next[id + ".body"], d + 1, "From Loop Body", seen); shut(d); id = next[id + ".done"]; via = "From Completed"; continue;
      }
      if (b === "wait") {
        const a = amount(n, true); slow = true; emit("Delay", pins.concat([["float", `Duration: ${a.ue} seconds`]]), `yield return new WaitForSeconds(${a.cs});`, d); id = next[id + ".out"]; continue;
      }
      if (b === "once") {
        const name = "done" + (onces.length ? "Once" + (onces.length + 1) : "Once"); onces.push(name); emit("Do Once", pins, `if (!${name})\n{\n    ${name} = true;`, d);
        if (next[id + ".out"]) walk(next[id + ".out"], d + 1, "From Completed", seen); shut(d); return;
      }
      if (b === "switch") {
        const v = val(n, "v") || none; emit("Switch on Int", pins.concat([["int", "Selection: " + v.ue]]), `switch (${v.cs})\n{`, d);
        n.outs.forEach(o => { const to = next[id + "." + o.id]; if (!to) return; pre = `${pad(d + 1)}${o.id === "other" ? "default" : "case " + o.label}:\n`; walk(to, d + 2, o.id === "other" ? "From Default" : "From " + o.label, seen); rows[rows.length - 1][1] += `\n${pad(d + 2)}break;`; });
        shut(d); return;
      }
      const [title, more, code] = step(n, b); emit(title, pins.concat(more), code, d); id = next[id + ".out"];
    }
  }
  walk(next["ev.out"], 1, "", []); rows[rows.length - 1][1] += "\n}";
  /* The first lines. A rule with a Wait in it becomes a coroutine, which is what lets Unity hold one signal while the game carries on. */
  const L = ev === "ouch" ? "Shot" : ev === "shot" ? null : LABEL[ev], top = (slow ? "// At the top of the file: using System.Collections;\n" : "") + (r.nodes.some(n => n.b === "goroom" || n.b === "room") ? "// At the top of the file: using UnityEngine.SceneManagement;\n" : ""), type = slow ? "IEnumerator" : "void";
  const later = (note, name, rule, put, give) => `${top}${note}void ${name}(${put || ""})\n{${slow ? `\n    StartCoroutine(${rule}(${give || ""}));\n}\nIEnumerator ${rule}(${put || ""})\n{` : ""}`;
  const head = L ? [[[ev === "door" ? "Event Hit" : "Event ActorBeginOverlap", [["ref", ev === "door" ? "Other" : "Other Actor"]]], `${top}${type} ${ev === "door" ? "OnCollisionEnter(Collision" : "OnTriggerEnter(Collider"} touched)\n{`], [["Actor Has Tag, then Branch", [["string", "Tag: " + L]]], `    if (!touched${ev === "door" ? ".gameObject" : ""}.CompareTag("${L}"))\n        ${slow ? "yield break" : "return"};   // not the ${L.toLowerCase()}, so stop here`]]
    : {start:() => [[["Event BeginPlay", [["exec", "Execution out"]]], `${top}${type} Start()\n{`]], action:() => [[["Input Action: Jump", [["exec", "Started"]]], later("// Called by the Player Input component\n", "OnJump", "JumpRule")]], fire:() => [[["Input Action: Fire", [["exec", "Started"]]], later("// Called by the Player Input component\n", "OnFire", "FireRule")]],
      tick:() => [[["Set Timer by Event", [["float", "Time: 1.0 seconds"], ["bool", "Looping: true"]]], later("// Start this off once, in Start():\n// InvokeRepeating(\"EverySecond\", 1f, 1f);\n", "EverySecond", "SecondRule")]], frame:() => [[["Event Tick", [["float", "Delta Seconds"]]], later("", "Update", "FrameRule")]],
      shot:() => [[["Custom Event: Shot Hit", [["ref", "Enemy"], ["ref", "Shot"]]], later("// Your Shot script calls this when it touches an enemy\n", "OnShotHit", "ShotRule", "GameObject hitEnemy, GameObject hitShot", "hitEnemy, hitShot")]], defeat:() => [[["Custom Event: Enemy Defeated", [["ref", "Enemy"]]], later("// Your Health script calls this when an enemy reaches 0 HP\n", "OnEnemyDefeated", "DefeatRule", "GameObject lostEnemy", "lostEnemy")]],
      func:() => [...starters(g, ev, slow), [[`${slow ? "Custom Event" : "Function"}: ${ruleName(g.cfg, ev)}`, [["int", "Input: Number"], ["ref", "Input: Object"], ...(slow ? [["exec", "A function cannot hold a Delay, so this one is an event"]] : [])]], `${top}${type} ${fnName(g.cfg, ev)}(int number, GameObject target)\n{`]]}[isFn(ev) ? "func" : ev]();
  if (sounds.size) head.unshift([["Your sounds", [...sounds].map(k => ["string", `${BLOCKS.sound.ops[k]}: Sound Wave`])], [...sounds].map(k => `public AudioClip ${k}Sound;`).join("\n")]);
  if (onces.length) head.unshift([["Do Once keeps its own memory", []], onces.map(k => `bool ${k} = false;`).join("\n")]);
  if (boxes.size) head.unshift([["Your trigger boxes", [...boxes].sort().map(b => ["ref", `Box ${b}: Box Collision`])], [...boxes].sort().map(b => `public Collider box${b};`).join("\n")]);
  const mine = [...vars]; if (mine.length) head.unshift([["Your variables", mine.map(v => [v.type, ueLine(v, refKind(g, v.id))])], mine.map(v => csLine(v, refKind(g, v.id))).join("\n")]);
  return {rows:[...head, ...parts.values(), ...rows], yours:[...yours].sort(), slow};
}
const pairHtml = ([bp, code]) => `<div class="pair">${bpHtml(bp)}<pre><code>${esc(code)}</code></pre></div>`;
/* Fills the panel under the canvas, but only while it is open. */
function drawCode() {
  const box = $("#ruleCode"); if (!box || !box.open) return;
  const t = translate(G(), G().tab), names = t && t.yours, list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
  const fn = isFn(G().tab), on = fn ? fnOf(G().cfg, G().tab).on : G().tab;
  $("#ruleRows").innerHTML = !t ? '<p class="note">Wire a block to ' + (fn ? "the start of the function" : "the event") + ', and its code appears here.</p>'
    : `<p class="note">This is your ${fn ? "function" : "rule"}, in the order it runs. The C# would go in a script on the player.${names.length ? ` You would write ${esc(list(names))} yourself, or find ${names.length > 1 ? "them" : "it"} in a project template.` : ""}${["shot","defeat"].includes(on) ? " Another script announces this event, as an event dispatcher does." : ""}${t.slow ? " If the event happens again during a Wait, Unity starts a second count, while the Wait block and Delay ignore it." : ""}${t.slow && fn ? " A rule that calls this function carries on without waiting for it." : ""}${["coin","enemy","medkit","key","exit","zone","ouch"].includes(on) ? " A Unity script can hold only one OnTriggerEnter, so give each touch rule its own script, or put the rules together with one if for each tag." : ""}</p><div class="pair head"><div>Unreal Engine 5 Blueprint</div><div>Unity C#</div></div>${t.rows.map(x => pairHtml(x)).join("")}<div class="bar"><button class="btn" id="copyCs">Copy the C#</button><span role="status" class="note" id="copyCsMsg"></span></div>`;
  if (t) $("#copyCs").onclick = async () => $("#copyCsMsg").textContent = await copyText(t.rows.map(x => x[1]).join("\n")) ? "Copied. Compare it with a script from your own project." : "Your browser blocked copying. Select the code and press Ctrl+C.";
}

/* ---------- Outfits: one for each level, and one each for the Bug lab, the test and the arcade. They change the look and nothing else. ---------- */
const HATS = [["cap","Baseball cap",0],["top","Top hat",1],["band","Headband",2],["cone","Traffic cone",3],["gem","Floating gem",4],["halo","Halo",5],["crate","Wooden crate",6],["prop","Propeller hat",7],["chef","Chef's hat",8],["race","Racing helmet",9],
  ["pirate","Pirate hat",10],["clock","Alarm clock",11],["knight","Knight's helmet",12],["cowboy","Cowboy hat",13],["rocket","Rocket",14],["viking","Viking helmet",15],["siren","Siren",16],["disk","Floating disk",17],
  ["sleuth","Detective hat","Fix the first seven bugs"],["wizard","Wizard hat","Finish the chapter 1 test"],["crown","Gold crown","Win five arcade games"]]
  .map(([id, name, by]) => ({id, name, lv:typeof by === "number" ? by : null, how:typeof by === "number" ? `Solve level ${by + 1}` : by}));

