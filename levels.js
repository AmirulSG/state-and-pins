"use strict";
// Data types, the pictures, and the 18 levels (LEVELS).
/* ---------- Data types: one colour, one shape, one name everywhere ---------- */
const TYPES = {
  exec:  {name:"Event flow", is:"a signal that says \"do this now\"", eg:"The player pressed jump, so do the next thing.", svg:'<path d="M3 3h8l7 7-7 7H3z"/>'},
  bool:  {name:"Boolean", is:"true or false", eg:"Is the door open? true or false", svg:'<path d="M10 1l9 9-9 9-9-9z"/>'},
  int:   {name:"Integer", is:"a whole number", eg:"How many bullets are left? 6", svg:'<path d="M3 3h14v14H3z"/>'},
  float: {name:"Float", is:"a number with a decimal point", eg:"How fast does the player move? 4.5", svg:'<circle cx="10" cy="10" r="8"/>'},
  string:{name:"String", is:"text, written in quotes", eg:"What is the player called? \"Nova\"", svg:'<rect x="0" y="5" width="20" height="10" rx="5"/>'},
  ref:   {name:"Object reference", is:"a link to an object or one of its components", eg:"Which door did the player touch? That one.", svg:'<path d="M5 2h10l5 8-5 8H5l-5-8z"/>'},
  list:  {name:"String list", is:"a list of text values", eg:"", svg:'<path d="M2 2h6v6H2zM12 2h6v6h-6zM2 12h6v6H2zM12 12h6v6h-6z"/>'},
  refs:  {name:"Object list", is:"a list of links to objects", eg:"", svg:'<path d="M2 2h6v6H2zM12 2h6v6h-6zM2 12h6v6H2zM12 12h6v6h-6z"/>'},
  vec:   {name:"Vector", is:"an X and a Y that belong together", eg:"Which way is the target? X 8, Y 0", svg:'<path d="M10 2l9 16H1z"/>'},
  enum:  {name:"Enum", is:"one choice from a fixed list", eg:"What is the guard doing? Patrol", svg:'<path d="M2 2h16v6H2zM2 12h16v6H2z"/>'}
};
const glyph = t => `<span class="g" aria-hidden="true"><svg viewBox="0 0 20 20">${TYPES[t].svg}</svg></span>`;
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const clone = o => JSON.parse(JSON.stringify(o));
const show = v => typeof v === "string" ? `"${v}"` : Array.isArray(v) ? `${v.length} items` : v == null ? "nothing" : typeof v === "object" ? v.label : String(v).replace("-", "\u2212");
const OPS = {">":"greater than","<":"less than","==":"equal to","!=":"not equal to",">=":"at least","<=":"at most"};
const MATHS = {"+":"add","-":"subtract","*":"multiply by","/":"divide by"};
/* My Game has three more. The levels keep to the four above. */
const MORE_MATHS = {...MATHS, "%":"remainder after dividing by", "min":"the smaller of", "max":"the larger of"};
const SIGN = {"%":"mod", "==":"=","!=":"\u2260",">=":"\u2265","<=":"\u2264","-":"\u2212","*":"\u00d7","/":"\u00f7"};
const sign = o => SIGN[o] || o;
const tidyNum = n => Math.round(n * 100) / 100 + 0, vec2 = (x, y) => ({x:Math.round(x * 1000) / 1000, y:Math.round(y * 1000) / 1000, label:`X ${show(tidyNum(x))}, Y ${show(tidyNum(y))}`});
const cap = v => Math.max(-999999, Math.min(999999, v));   // keeps runaway maths readable

/* ---------- Block builders ---------- */
const P = (id, type, label) => ({id, type, label});
const IN = P("in", "exec", "In"), OUT = P("out", "exec", "Then");
const event  = (id, title, c, r) => ({id, title, c, r, kind:"event", ins:[], outs:[OUT]});
const value  = (id, title, type, val, c, r) => ({id, title, c, r, kind:"value", val, ins:[], outs:[P("v", type, "Value")]});
const get    = (id, title, type, key, c, r) => ({id, title, c, r, kind:"get", key, ins:[], outs:[P("v", type, "Value")]});
const branch = (id, title, c, r) => ({id, title, c, r, kind:"branch", ins:[IN, P("c", "bool", "Condition")], outs:[P("t", "exec", "True"), P("f", "exec", "False")]});
const action = (id, title, does, c, r, run, extra) => Object.assign({id, title, does, c, r, kind:"action", run, ins:[IN], outs:[]}, extra);

/* ---------- Little scenes for the Live game state panel ---------- */
const guy = (x, y, down) => `<g transform="translate(${x} ${y})${down ? " rotate(90 13 30)" : ""}"><g class="guy"><rect width="26" height="46" rx="13" fill="var(--hero)"/><rect x="11" y="10" width="15" height="8" rx="4" fill="var(--card)"/></g></g>`;
const floor = '<path d="M0 116h300" stroke="var(--muted)" stroke-width="2"/>';
const bar = (x, y, w, v) => `<rect x="${x}" y="${y}" width="${w}" height="14" rx="3" fill="var(--card)" stroke="var(--ink)" stroke-width="2"/><rect x="${x+2}" y="${y+2}" width="${Math.max(0, Math.min(100, v || 0)) / 100 * (w - 4)}" height="10" fill="var(--int)"/>`;
const metres = n => `${show(n)} ${n === 1 ? "metre" : "metres"}`;
const txt = (x, y, s, a, lit) => `<text x="${x}" y="${y}" text-anchor="${a || "middle"}"${lit ? ' style="fill:#16202e"' : ""}>${esc(s)}</text>`;   // lit: dark text, for a yellow background

/* ---------- Levels ----------
   guide: step-by-step callouts (levels 1 and 2 only). start: wires already on the board.
   cases: each test sets the starting state, fires events, then goal() returns nothing (pass)
   or {at, why} naming the block where things went wrong. */
const LEVELS = [
{
  title:"Set up the player", concept:"Variables and data types", cols:3, gap:22, pace:900,
  brief:"The game needs four facts about the player before it can start. Put each value into the slot that can hold it.",
  predict:{q:"Suppose the text \"Nova\" is wired into the Health slot. What will happen when the game starts?",
    opts:["Health is set to 0", "The run stops, because Health can only hold a whole number", "Health shows the word Nova"], right:1,
    after:"Each slot only accepts its own type of data. Text in a number slot gives the game nothing to count with."},
  nodes:[
    event("start", "Game starts", 1, 1),
    value("hundred", "100", "int", 100, 1, 2), value("speed", "4.5", "float", 4.5, 1, 3),
    value("nova", "\"Nova\"", "string", "Nova", 1, 4), value("yes", "true", "bool", true, 1, 5),
    {id:"pl", title:"Player setup", kind:"setup", c:3, r:1, span:5, outs:[], ins:[IN, P("hp","int","Health"), P("sp","float","Move speed"), P("gr","bool","Is grounded"), P("nm","string","Name label")]}
  ],
  start:["start.out>pl.in", "hundred.v>pl.hp"],
  guide:[
    {from:"speed.v", to:"pl.sp", text:"Health is done for you: the whole number 100 goes into a whole-number slot. Now do Move speed. Select the highlighted pin on 4.5.", next:"Good. Now select the Move speed pin to join them."},
    {to:"pl.gr", text:"Is grounded asks a yes or no question. Find the value that answers it, and wire it in."},
    {to:"pl.nm", text:"One slot left. Name label holds text. Which value is text?"}
  ],
  vars:[["hp","Health","int"],["sp","Move speed","float"],["gr","Is grounded","bool"],["nm","Name label","string"]],
  cases:[{label:"Game starts: all four slots hold a sensible value", init:{hp:null,sp:null,gr:null,nm:null}, events:["start"],
    goal:(s, r) => !r.visited.includes("pl") ? {at:"start", why:"The game started, but the signal has no wire to follow, so Player setup never ran. Wire Then on Game starts to In on Player setup."} : s.sp !== 4.5 ? {at:"pl.sp", why:`Move speed is now ${s.sp}. A whole number is allowed in a Float slot, but ${s.sp} metres a second is far too fast. Which value looks more like a running speed?`} : null}],
  scene:s => floor + guy(137, 70) + txt(150, 28, s.nm || "no name") + bar(100, 38, 100, s.hp) + txt(290, 104, s.sp == null ? "speed ?" : s.sp + " m/s", "end") + txt(10, 104, s.gr == null ? "grounded ?" : s.gr ? "on ground" : "in air", "start"),
  hints:["Look at each pin's shape and colour. A slot and its value should look the same.",
    "Whole numbers are Integers. Numbers with a decimal point are Floats. Text in quotes is a String. Yes or no answers are Booleans.",
    "Wire 4.5 to Move speed, true to Is grounded, and \"Nova\" to Name label."],
  par:"In both engines you choose a variable's type when you create it, and that type decides what it can hold.",
  rows:[
    [["Variable: Health", [["int","Type Integer, default 100"]]], "public int health = 100;"],
    [["Variable: Move Speed", [["float","Type Float, default 4.5"]]], "public float moveSpeed = 4.5f;"],
    [["Variable: Is Grounded", [["bool","Type Boolean, default ticked"]]], "public bool isGrounded = true;"],
    [["Variable: Display Name", [["string","Type String, default Nova"]]], "public string displayName = \"Nova\";"]],
  just:["Why does each value belong in its slot?", "You could start with: Health is an Integer because…"],
  reflect:["What could go wrong in a game if health was stored as text?", "You could start with: If health was \"100\" instead of 100…"]
},
{
  title:"The locked door", concept:"Conditions and branching", cols:3, pace:1000,
  brief:"When the player touches the door, it should open only if they have the key. Otherwise, tell them it is locked.",
  predict:{q:"The player touches the door without the key, so Has key is false. What should the Branch do?",
    opts:["Send the signal out of its True pin", "Send the signal out of its False pin", "Send the signal out of both pins"], right:1,
    after:"A Branch picks exactly one way out. false always leaves through the False pin."},
  nodes:[
    event("touch", "Player touches door", 1, 1), get("key", "Has key", "bool", "key", 1, 2), branch("br", "Branch", 2, 1),
    action("open", "Open door", "Door open = true", 3, 1, s => { s.open = true; return "The door opens."; }),
    action("msg", "Show message", "\"Locked\"", 3, 2, s => { s.msg = "Locked"; return "The message \"Locked\" appears."; })
  ],
  start:["touch.out>br.in"],
  guide:[
    {from:"key.v", to:"br.c", text:"The touch event already reaches the Branch. The Branch now needs a true or false answer. Select the highlighted Has key pin.", next:"Now select Condition on the Branch."},
    {from:"br.t", done:w => w.some(x => x.startsWith("br.t>")), text:"True means the player has the key. Wire the True pin to the block that should run.", next:"Which block should run when the player has the key?"},
    {from:"br.f", done:w => w.some(x => x.startsWith("br.f>")), text:"Now the other route. Wire False to what should happen without a key.", next:"Which block should run without a key?"}
  ],
  vars:[["key","Has key","bool"],["open","Door open","bool"],["msg","Message","string"]],
  cases:[
    {label:"Has the key: the door opens", init:{key:true,open:false,msg:""}, events:["touch"], goal:(s, r) =>
      s.open && !s.msg ? null : s.msg ? {at:"br.t", why:"Has key was true, so the signal left through True. That pin leads to the \"Locked\" message, so a player holding the key was turned away."}
      : {at:"br.t", why:"Has key was true, so the signal left through True. Nothing is wired to that pin, so the door never got the signal."}},
    {label:"No key: the door stays shut and says \"Locked\"", init:{key:false,open:false,msg:""}, events:["touch"], goal:(s, r) =>
      !s.open && s.msg ? null : s.open ? {at:"br.f", why:"Has key was false, so the signal left through False. That pin leads to Open door, so the player got in without a key."}
      : {at:"br.f", why:"Has key was false, so the signal left through False. Nothing is wired to that pin, so the player got no message."}}
  ],
  scene:s => floor + guy(60, 70) + (s.key ? '<g fill="none" stroke="var(--gold)" stroke-width="4"><circle cx="104" cy="92" r="6"/><path d="M110 92h18m-5 0v7"/></g>' : "")
    + (s.open ? '<path d="M200 34h52v82h-52z" fill="var(--card)" stroke="var(--ink)" stroke-width="3"/><path d="M200 34l-20 10v82l20-10z" fill="var(--wood)" stroke="var(--ink)" stroke-width="3"/>' : '<path d="M200 34h52v82h-52z" fill="var(--wood)" stroke="var(--ink)" stroke-width="3"/><circle cx="210" cy="78" r="4" fill="var(--gold)"/>')
    + txt(226, 24, s.open ? "Open" : s.msg || "Shut") ,
  hints:["Follow the signal with your finger. Where does it go when Has key is true? Where does it go when it is false?",
    "A Branch is a fork in the road. The Boolean on Condition decides which way the signal goes, and it only ever goes one way.",
    "Wire Has key to Condition, True to Open door, and False to Show message."],
  par:"A Blueprint Branch and a C# if/else are the same decision: the True pin is the if block and the False pin is the else block.",
  rows:[
    [["Event ActorBeginOverlap", [["exec","Execution out"]]], "void OnTriggerEnter(Collider other)\n{"],
    [["Branch", [["bool","Condition from Has Key"]]], "    if (hasKey)"],
    [["Open Door", [["exec","From True"]]], "        OpenDoor();"],
    [["Print String", [["exec","From False"],["string","In String: Locked"]]], "    else\n        Debug.Log(\"Locked\");\n}"]],
  just:["Why did you wire True and False the way you did?", "You could start with: When Has key is true, the signal…"],
  reflect:["What would the player notice if the True and False wires were swapped?", "You could start with: A player with the key would…"]
},
{
  title:"Fire or reload", concept:"Comparison and maths operators", cols:4, pace:800,
  brief:"Pressing fire should use up one bullet. If the gun is empty, it should reload to 6 instead.",
  predict:{q:"Ammo is 0. What answer does the check \"Ammo > 0\" give?",
    opts:["true", "false", "0"], right:1, after:"A comparison always answers true or false. 0 is not greater than 0, so the answer is false."},
  task:"Choose the two operators, then wire the comparison to the Branch and the Branch to its two results.",
  nodes:[
    event("fire", "Fire pressed", 1, 1), get("ammo", "Ammo", "int", "ammo", 1, 2),
    {id:"cmp", title:"Compare", kind:"cmp", c:2, r:2, lit:0, ops:OPS, ins:[P("a","int","Number")], outs:[P("v","bool","Answer")]},
    {id:"sum", title:"Maths", kind:"math", c:3, r:2, lit:1, ops:MATHS, ins:[P("a","int","Number")], outs:[P("v","int","Answer")]},
    branch("br", "Branch", 3, 1),
    action("set", "Fire a shot", "Ammo = New ammo", 4, 1, (s, read) => { const v = read("n"); s.ammo = v; s.last = "Fired"; return `Bang. Ammo is set to ${show(v)}.`; }, {ins:[IN, P("n","int","New ammo")]}),
    action("rel", "Reload", "Ammo = 6", 4, 2, s => { s.ammo = 6; s.last = "Reloaded"; return "Reload. Ammo is set to 6."; })
  ],
  start:["fire.out>br.in", "ammo.v>cmp.a", "ammo.v>sum.a", "sum.v>set.n"],
  vars:[["ammo","Ammo","int"],["last","Last action","string"]],
  cases:[[3,"3 bullets: fires and leaves 2"],[1,"1 bullet: fires and leaves 0"],[0,"0 bullets: reloads to 6"]].map(([n, label]) => ({
    label, init:{ammo:n,last:""}, events:["fire"], goal:(s, r) => {
      const want = n ? "set" : "rel", got = r.visited.find(v => v === "set" || v === "rel"), side = r.vals.br ? "True" : "False";
      if (!r.visited.includes("br")) return {at:"fire", why:"The signal never reached the Branch, so nothing checked how many bullets were left. The gun needs a decision before it acts."};
      if (!got) return {at:r.vals.br ? "br.t" : "br.f", why:`The comparison answered ${r.vals.br}, so the signal left through ${side}. Nothing is wired to that pin, so pressing fire did nothing.`};
      if (got !== want) return {at:"cmp", why:`With ${n} in the gun, the comparison answered ${r.vals.cmp}, and ${side} leads to ${n ? "Reload" : "Fire a shot"}. ${n ? "The player reloaded with bullets still in the gun." : "The player fired an empty gun."} Check the operator first, then where True and False go.`};
      if (s.ammo !== (n ? n - 1 : 6)) return {at:"sum", why:`The gun fired, but Ammo went from ${n} to ${show(s.ammo)}. One shot should leave exactly one fewer bullet.`};
    }})),
  scene:s => txt(150, 30, s.last || "Ready") + Array.from({length:6}, (_, i) => `<path d="M${56 + i*33} 96V62q0-14 11-18 11 4 11 18v34z" fill="${i < s.ammo ? "var(--gold)" : "var(--card)"}" stroke="var(--ink)" stroke-width="2"/>`).join("") + (s.ammo > 6 || s.ammo < 0 ? txt(150, 118, "Ammo " + show(s.ammo)) : ""),
  exp:{q:"Find a starting number where pressing fire leaves you with more bullets than you began with.", fields:[["ammo","Ammo",0,6]], hit:(s, i) => s.ammo > i.ammo, tell:s => `Ammo ended on ${s.ammo}.`,
    yes:"You found the edge case. 0 is the one value that takes the other route, so it is the first value a tester would try."},
  hints:["Say the rule out loud first. When is the gun allowed to fire?",
    "The Compare block turns a number into true or false. The Branch can only use that Boolean, not the number itself. The Maths block works out what is left after a shot.",
    "Set Compare to \"greater than\" and Maths to \"subtract\". Wire Compare's Answer to Condition, True to Fire a shot, and False to Reload."],
  par:"Each operator is a small node in Blueprints and a symbol in C#, and a comparison gives a Boolean in both. This is one working version; yours may ask the question another way.",
  rows:[
    [["Input Action: Fire", [["exec","Started"]]], "// Called by the Player Input component\nvoid OnFire()\n{"],
    [["Integer > Integer, then Branch", [["int","Ammo and 0"],["bool","Result into Condition"]]], "    if (ammo > 0)"],
    [["Set Ammo", [["exec","From True"],["int","Ammo \u2212 1"]]], "        ammo = ammo - 1;"],
    [["Set Ammo", [["exec","From False"],["int","6"]]], "    else\n        ammo = 6;\n}"]],
  just:["Why did you choose that comparison operator?", "You could start with: I used … because when Ammo is 0…"],
  reflect:["What would happen on an empty gun if the check was \"at least 0\" instead of \"greater than 0\"?", "You could start with: 0 is at least 0, so…"]
},
{
  title:"The trap that never kills", concept:"Changing state in the right order", cols:3, pace:900,
  brief:"A trap takes 30 HP. HP should never show below 0, and a player who reaches 0 should see the KO screen. This version already runs, but it has a bug.",
  predict:{q:"The player has 20 HP. The KO check runs first, and the trap's damage lands after it. What does the player see?",
    opts:["The KO screen", "0 HP, but no KO screen", "The game stops with an error"], right:1,
    after:"The check read HP before it changed. Every block uses the state as it is at that moment, not as it will be later."},
  task:"Press Play to watch the bug happen. Then change the wires so the blocks run in the right order.",
  nodes:[
    event("trap", "Trap hits player", 1, 1),
    {id:"low", title:"HP at most 0?", kind:"cmp", c:1, r:2, op:"<=", lit:0, key:"hp", ins:[], outs:[P("v","bool","Answer")]},
    branch("br", "KO check", 2, 1),
    action("ko", "Show KO screen", "KO = true", 3, 1, s => { s.ko = true; return "The KO screen appears."; }),
    action("dmg", "Take damage", "HP = HP \u2212 30", 2, 2, s => { const a = s.hp; s.hp -= 30; return `HP goes from ${show(a)} to ${show(s.hp)}.`; }, {outs:[OUT]}),
    action("clamp", "Clamp HP", "Keep HP from 0 to 100", 3, 2, s => { const a = s.hp; s.hp = Math.max(0, Math.min(100, a)); return a === s.hp ? `HP is ${show(a)}, already between 0 and 100. No change.` : `HP was ${show(a)}, so it is pulled back to ${s.hp}.`; }, {outs:[OUT]})
  ],
  start:["trap.out>br.in", "low.v>br.c", "br.t>ko.in", "br.f>dmg.in", "dmg.out>clamp.in"],
  vars:[["hp","HP","int"],["ko","KO","bool"]],
  cases:[[20,"Starts on 20 HP: ends on 0 with the KO screen",0,true],[100,"Starts on 100 HP: ends on 70, still playing",70,false]].map(([hp, label, end, ko]) => ({
    label, init:{hp,ko:false}, events:["trap"], goal:(s, r) => {
      const at = x => r.visited.indexOf(x), d = at("dmg"), c = at("clamp"), k = at("br"), times = r.visited.filter(v => v === "dmg").length;
      if (d < 0) return {at:r.ends[0] || "trap", why:"The signal ended before it reached Take damage, so the trap did nothing."};
      if (times > 1) return {at:"dmg", why:`Take damage ran ${times} times from a single hit. A wire leads back to it.`};
      if (k < 0 && s.ko) return {at:"ko", why:"The KO screen appeared without the KO check running first. It would show on every hit, however much HP was left."};
      if (k < 0) return {at:r.ends[0], why:"The damage landed, but the signal ended before the KO check. Nobody asked whether the player was out."};
      if (k < d) return {at:"br", why:`The KO check ran while HP was still ${hp}. The damage came afterwards, so the check never saw the new value.`};
      if (s.hp < 0) return c < 0 ? {at:"dmg.out", why:`HP ended on ${show(s.hp)}. Clamp HP never ran, so nothing pulled it back to 0.`} : {at:"clamp", why:`Clamp HP ran too early, while HP was still ${hp}. The damage then pushed HP down to ${show(s.hp)}.`};
      if (c < 0) return {at:"dmg.out", why:"Clamp HP never ran. It has to run on every hit, because you cannot know in advance which hit goes below 0."};
      if (s.ko !== ko) return ko ? {at:"br.t", why:"The check answered true, but its True pin does not lead to the KO screen."} : {at:"ko", why:`The KO screen appeared with ${s.hp} HP left. Check which pins lead to it.`};
      if (s.hp !== end) return {at:"dmg", why:`HP ended on ${show(s.hp)}, not ${end}.`};
    }})),
  scene:s => floor + '<path d="M120 116l12-26 12 26 12-26 12 26 12-26 12 26z" fill="var(--muted)"/>' + guy(143, s.ko ? 66 : 50, s.ko) + bar(20, 14, 150, s.hp) + txt(180, 26, "HP " + show(s.hp), "start") + (s.ko ? '<rect x="222" y="48" width="62" height="38" rx="4" fill="var(--solid)"/><text x="253" y="73" text-anchor="middle" style="fill:var(--on-solid);font-size:18px">KO</text>' : ""),
  exp:{q:"What is the lowest HP that survives this trap?", fields:[["hp","HP",1,100]], hit:(s, i) => i.hp === 31 && !s.ko, tell:s => `HP ended on ${s.hp}, ${s.ko ? "with" : "without"} the KO screen.`,
    yes:"31 is the boundary. 30 is a KO and 31 survives. Bugs often hide exactly where the answer flips."},
  hints:["Step through one block at a time. What is HP at the moment the KO check runs?",
    "Blocks do not look ahead. Change the state first, tidy it up second, and only then make decisions about it.",
    "Wire Trap hits player to Take damage, Take damage to Clamp HP, and Clamp HP to the KO check. The False pin needs no wire."],
  par:"White execution wires in Blueprints and top-to-bottom lines in C# do the same job: they set the order in which state changes.",
  rows:[
    [["Custom Event: Take Hit", [["exec","Execution out"]]], "void TakeHit()\n{"],
    [["Set HP", [["int","HP \u2212 30"]]], "    hp = hp - 30;"],
    [["Set HP", [["int","Clamp (Integer): HP, 0, 100"]]], "    hp = Mathf.Clamp(hp, 0, 100);"],
    [["Branch", [["bool","Condition from HP <= 0"]]], "    if (hp <= 0)"],
    [["Show KO Screen", [["exec","From True"]]], "        ShowKOScreen();\n}"]],
  just:["Why does your order work when the first one did not?", "You could start with: The KO check has to come after…"],
  reflect:["A health potion adds 50 HP. Where should Clamp go, and what breaks if it runs before the healing?", "You could start with: Clamp should run…"]
},
{
  title:"Count the gems", concept:"Lists and loops", cols:4, pace:560,
  brief:"The vault needs to know how many gems are in the player's bag. The bag can hold any number of items, so check each one with a loop.",
  predict:{q:"The bag holds 4 items, and 2 of them are gems. How many times will the loop body run?",
    opts:["Once, for the whole bag", "2 times, once for each gem", "4 times, once for each item"], right:2,
    after:"The loop body runs once for every item. The Branch inside it decides which items are counted."},
  task:"Finish the loop. Think about which blocks run for every item, and which runs once at the end.",
  nodes:[
    event("vault", "Vault opened", 1, 1), get("bag", "Bag", "list", "bag", 1, 2),
    {id:"loop", title:"For each item", kind:"loop", c:2, r:1, ins:[IN, P("l","list","List")], outs:[P("body","exec","Loop body"), P("el","string","Item"), P("done","exec","Completed")]},
    {id:"cmp", title:"Is it \"Gem\"?", kind:"cmp", c:2, r:2, op:"==", lit:"Gem", ins:[P("a","string","Text")], outs:[P("v","bool","Answer")]},
    branch("br", "Branch", 3, 1),
    action("add", "Count a gem", "Gems = Gems + 1", 4, 1, s => { s.gems++; return `Gems is now ${s.gems}.`; }),
    action("show", "Show total", "Display = Gems", 4, 2, s => { s.shown = s.gems; s.shows++; return `The display shows ${s.gems}.`; })
  ],
  start:["vault.out>loop.in", "cmp.v>br.c"],
  vars:[["item","Current item","string"],["gems","Gems","int"],["shown","Display","int"]],
  cases:[[["Torch","Gem","Rope","Gem"],"4 items, 2 gems: display shows 2",2],[["Potion","Rope","Torch"],"3 items, no gems: display shows 0",0]].map(([bag, label, n]) => ({
    label, init:{bag,item:null,idx:-1,gems:0,shown:null,shows:0}, events:["vault"], goal:(s, r) => {
      if (!r.visited.includes("br") && !r.visited.includes("add")) return {at:"loop.body", why:`The loop looked at ${bag.length} items, but Loop body does not lead to the check. Nothing was tested or counted.`};
      if (s.gems > n) return {at:r.visited.includes("br") ? "br" : "loop.body", why:`The bag has ${n} gems, but the count reached ${s.gems}. Count a gem is running for items that are not gems.`};
      if (s.gems < n) return {at:r.ends.includes("br.t") ? "br.t" : "br", why:`The bag has ${n} gems, but the count ended on ${s.gems}. When the answer was true, the signal did not reach Count a gem for every gem.`};
      if (s.shows === 0) return {at:"loop.done", why:`The count is right (${s.gems}), but the display was never told. The loop finished and its Completed signal went nowhere.`};
      if (s.shows > 1 || s.shown !== n) return {at:"show", why:`Show total ran ${s.shows === 1 ? "before the counting had finished" : s.shows + " times, during the loop"}. It only needs to run once, after the last item.`};
    }})),
  scene:s => s.bag.map((b, i) => { const w = Math.min(68, 290 / s.bag.length), x = 150 - s.bag.length*w/2 + i*w; return `<rect x="${x+3}" y="16" width="${w-6}" height="46" rx="5" fill="${i === s.idx ? "var(--signal)" : "var(--card)"}" stroke="var(--ink)" stroke-width="2"/>` + txt(x + w/2, 44, w < 50 ? b.slice(0, 4) : b); }).join("") + '<rect x="95" y="78" width="110" height="34" rx="4" fill="var(--solid)"/><text x="150" y="100" text-anchor="middle" style="fill:var(--on-solid)">Gems: ' + (s.shown == null ? "?" : s.shown) + "</text>",
  exp:{q:"Write your own bag so that the display shows 3. Try one gem with a small g, too.", fields:[["bag","Items, with commas between them"]], hit:s => s.shown === 3, tell:s => `The display shows ${s.shown}.`,
    yes:"You changed the bag and never touched the blocks. Capitals count too: \"gem\" and \"Gem\" are different text to a computer."},
  hints:["There are two questions here. What should happen for every item? What should happen once, at the end?",
    "Loop body fires once per item, and Item holds the current one. Completed fires a single time, after the last item.",
    "Wire Bag to List, Loop body to Branch, Item to Text, True to Count a gem, and Completed to Show total."],
  par:"For Each Loop and foreach both hand you one item at a time; Completed is simply the code after the closing brace.",
  rows:[
    [["Custom Event: Open Vault", [["exec","Execution out"]]], "void OpenVault()\n{\n    int gems = 0;"],
    [["For Each Loop", [["list","Array from Inventory"]]], "    foreach (string item in inventory)\n    {"],
    [["Equal (String), then Branch", [["exec","From Loop Body"],["string","Array Element and Gem"]]], "        if (item == \"Gem\")"],
    [["Set Gems", [["exec","From True"],["int","Gems + 1"]]], "            gems = gems + 1;\n    }"],
    [["Set Text", [["exec","From Completed"]]], "    totalText.text = \"Gems: \" + gems;\n}"]],
  just:["Why is Show total wired to Completed and not to Loop body?", "You could start with: Completed only fires…"],
  reflect:["Why is a loop better than copying the check four times, once for each slot?", "You could start with: If the bag held 50 items…"]
},
{
  title:"The medkit", concept:"Event-driven logic", cols:4, gap:34, pace:800,
  brief:"Walking over a medkit heals the player, updates the health bar and removes the medkit. If the player is already on full health, the medkit should stay for later.",
  predict:{q:"Suppose the healing is wired to \"Every frame\" instead of \"Player overlaps medkit\". What would happen?",
    opts:["Nothing, because the player has to touch it first", "The player heals when they are near the medkit", "The player heals constantly, wherever they are"], right:2,
    after:"Every frame fires many times a second whether or not anyone is near. An overlap event fires only when it matters."},
  task:"Build the whole chain yourself. You will not need every block.",
  nodes:[
    event("over", "Player overlaps medkit", 1, 1), event("tick", "Every frame", 1, 2), get("hp", "HP", "int", "hp", 1, 3),
    {id:"cmp", title:"Compare", kind:"cmp", c:2, r:2, lit:100, ops:OPS, ins:[P("a","int","Number")], outs:[P("v","bool","Answer")]},
    branch("br", "Branch", 3, 1),
    action("hud", "Update health bar", "Bar = HP", 4, 1, s => { s.bar = s.hp; return `The bar now shows ${s.hp}.`; }, {outs:[OUT]}),
    action("gone", "Remove medkit", "Medkit here = false", 4, 2, s => { s.kit = false; return "The medkit disappears."; }, {outs:[OUT]}),
    action("heal", "Heal", "HP + 25, up to 100", 4, 3, s => { const a = s.hp; s.hp = Math.min(100, a + 25); return `HP goes from ${a} to ${s.hp}.`; }, {outs:[OUT]})
  ],
  start:[],
  vars:[["hp","HP","int"],["bar","Health bar","int"],["kit","Medkit here","bool"]],
  cases:[
    {label:"80 HP, walks over it: heals to 100, bar updates, medkit goes", init:{hp:80,bar:80,kit:true,near:true}, events:["over"], goal:(s, r) => {
      const at = x => r.visited.indexOf(x);
      if (r.ends.includes("over.out")) return {at:"over", why:"The player walked over the medkit and this event fired, but nothing is wired to it. No other block heard about it."};
      if (at("br") < 0) return {at:"br", why:"The signal never reached the Branch, so nothing checked whether the player needed healing."};
      if (at("heal") >= 0 && at("heal") < at("br")) return {at:"heal", why:"Heal ran before the check. By the time HP was checked it had already changed, so the check could not tell whether healing was needed."};
      if (at("heal") < 0) return {at:r.ends[0] || "br", why:`The comparison answered ${r.vals.cmp}, so the signal left through ${r.vals.br ? "True" : "False"} and never reached Heal. The player needed health and got none. Check the operator, then where the Branch leads.`};
      if (at("hud") < 0) return {at:r.ends[0] || "hud", why:"HP went up to 100, but the health bar still shows 80. The state changed and the screen was never told."};
      if (s.bar !== s.hp) return {at:"hud", why:"The health bar updated before Heal ran, so it copied the old value of 80."};
      if (r.visited.filter(v => v === "br").length > 1) return {at:"br", why:"Everything happened, but a wire at the end leads back to this Branch, so the whole check ran twice for one touch. Remove the wire that leads backwards."};
      if (s.kit) return {at:r.ends[0] || "gone", why:"The player was healed, but the medkit is still there and could be used again and again."};
    }},
    {label:"100 HP, walks over it: medkit stays", init:{hp:100,bar:100,kit:true,near:true}, events:["over"], goal:(s, r) =>
      !s.kit || r.visited.includes("heal") ? {at:"cmp", why:`The player was already on 100 HP. The comparison answered ${r.vals.cmp}, and that route used up the medkit for nothing. Should 100 count as needing health?`} : null},
    {label:"80 HP, standing far away: nothing changes", init:{hp:80,bar:80,kit:true,near:false}, events:["tick"], goal:s =>
      s.hp !== 80 || !s.kit ? {at:"tick", why:"The player was nowhere near the medkit, but Every frame fires all the time, so the medkit was used anyway. Which event fires only on contact?"} : null}
  ],
  scene:s => floor + guy(s.near ? 178 : 40, 70) + (s.kit ? '<rect x="212" y="88" width="34" height="27" rx="4" fill="var(--card)" stroke="var(--ink)" stroke-width="3"/><path d="M229 94v15m-7.500-7.500h15" stroke="var(--fire)" stroke-width="5"/>' : "") + bar(20, 14, 150, s.bar) + txt(180, 26, "Bar " + s.bar, "start"),
  exp:{q:"What is the highest HP at which the medkit still gets used?", fields:[["hp","HP",1,100]], hit:(s, i) => i.hp === 99 && !s.kit, tell:s => `HP ended on ${s.hp}. The medkit ${s.kit ? "stayed" : "was used"}.`,
    yes:"99 still counts as less than 100, so a whole medkit goes on 1 HP. That works as written, but is it good design? You could choose a different number."},
  hints:["You have built every part of this before. Start with the event, then ask a question, then act on the answer.",
    "The pattern is: trigger, check the state, change the state, show the change. The bar can only show a new value after HP has changed.",
    "Wire Player overlaps medkit to Branch. Wire HP to Compare, choose \"less than\" 100, and wire its Answer to Condition. Then wire True to Heal, Heal to Update health bar, and Update health bar to Remove medkit."],
  par:"Both engines call your logic when the overlap happens, so you never have to check for it every frame. A real medkit would also check that it was the player who touched it.",
  rows:[
    [["Event ActorBeginOverlap", [["exec","Execution out"]]], "void OnTriggerEnter(Collider other)\n{"],
    [["Branch", [["bool","Condition from HP < 100"]]], "    if (player.hp < 100)\n    {"],
    [["Set HP", [["exec","From True"],["int","Min (Integer): HP + 25, 100"]]], "        player.hp = Mathf.Min(player.hp + 25, 100);"],
    [["Set Percent (health bar)", [["float","HP \u00f7 100.0"]]], "        healthBar.value = player.hp;"],
    [["Destroy Actor", [["exec","Last in the chain"]]], "        Destroy(gameObject);\n    }\n}"]],
  just:["Talk through your chain. Why is each block where it is?", "You could start with: The overlap event starts it because…"],
  reflect:["Where else in a game you want to make could you use trigger, check, change, show?", "You could start with: In my game, when the player…"]
},
{
  title:"What is it made of?", concept:"Components", type:"parts", pace:900,
  brief:"A game object starts out empty. Each component you add gives it one ability. Give these three objects exactly the components they need.",
  predict:{q:"A crate has a Mesh, so you can see it, but it has no Collider. What happens when the player walks into it?",
    opts:["The player stops, because the crate is in the way", "The player walks straight through it", "The crate gets pushed along"], right:1,
    after:"Looking solid and being solid are separate jobs, done by separate components."},
  task:"Switch components on and off and watch what changes. Then press Play to check all three.",
  comps:{Mesh:"What it looks like", Collider:"What it can bump into or notice", Movement:"How it walks around", Health:"How much damage it can take"},
  nodes:[
    {id:"player", title:"Player", does:"You can see them, they stand on the floor, they walk, and they can be hurt.", need:["Mesh","Collider","Movement","Health"], ins:[], outs:[], why:{
      Mesh:"The player is there, but nobody can see them. Which component decides what an object looks like?", Collider:"The player fell through the floor. Nothing on them can touch anything else.",
      Movement:"The player stands still whatever you press. Nothing on them knows how to walk.", Health:"The trap hit the player and nothing happened. There is no HP on them to take away."}},
    {id:"crate", title:"Crate", does:"You can see it, and it blocks the way. It never moves and it cannot be broken.", need:["Mesh","Collider"], ins:[], outs:[], why:{
      Mesh:"The player bumped into something invisible. The crate needs to be seen.", Collider:"The crate fell through the floor, and the player could walk through it. It looks solid, but it is not.",
      Movement:"The crate walked away. A crate that never moves does not need a Movement component.", Health:"Players will expect to break this crate, because it has HP. The design says it cannot be broken, so leave Health out."}},
    {id:"zone", title:"Secret zone", does:"Nobody can see it, but it notices when the player walks in.", need:["Collider"], ins:[], outs:[], why:{
      Mesh:"The secret zone is showing on screen, so it is not a secret any more.", Collider:"The player walked through the zone and it never noticed. Which component lets an object notice others?",
      Movement:"The zone wandered off. It should stay where the designer put it.", Health:"The zone has HP, but nothing can ever hurt it. Leave out what it does not use."}}
  ],
  start:[], startParts:{player:["Mesh"], crate:[], zone:["Mesh","Movement"]},
  cases:[{label:"Player: seen, solid, walks, can be hurt"},{label:"Crate: seen and solid, nothing more"},{label:"Secret zone: unseen, but notices the player"}],
  hints:["Read each description and underline the verbs. Each one is an ability, and each ability needs a component.",
    "Mesh is only about being seen. Collider is about touching and noticing. An object can have either one without the other.",
    "Player: all four. Crate: Mesh and Collider. Secret zone: Collider only."],
  par:"An Unreal Actor and a Unity GameObject are both containers, and the components inside them do the work.",
  heads:["Unreal Engine 5: Components panel", "Unity: Inspector"],
  rows:[
    [["Static Mesh", [["ref","Mesh: what it looks like"]]], "Mesh Filter + Mesh Renderer"],
    [["Box Collision", [["ref","Collider: Block to be solid, Overlap to notice"]]], "Box Collider\n(tick Is Trigger to notice, not block)"],
    [["Character Movement", [["ref","Movement: comes with the Character class"]]], "Character Controller, or a Rigidbody,\nplus your movement script"],
    [["Actor Component: BP_Health", [["ref","Health: a component you make yourself"]]], "Health.cs\n(a script you make yourself)"]],
  just:["Why does the secret zone need a Collider but not a Mesh?", "You could start with: The Collider lets it…"],
  reflect:["Pick an object from a game you play. Which components would it need?", "You could start with: A treasure chest would need…"]
},
{
  title:"Reach into another object", concept:"Getting a component and using it", cols:4, gap:34, pace:900,
  brief:"A fire trap should take 30 HP from anything with a Health component. A crate or a ghost has no Health, so the trap should leave them alone.",
  predict:{q:"A crate touches the trap. The crate has no Health component. What does \"Get Health component\" give back?",
    opts:["A new Health component with 100 HP", "Nothing", "The number 0"], right:1,
    after:"Asking for a component never creates one. If it is missing you get nothing back, so check before you use it."},
  task:"Find the Health component on whatever touched the trap, check it is there, then use it. One block is not needed.",
  nodes:[
    Object.assign(event("touch", "Something touches trap", 1, 1), {outs:[OUT, P("other","ref","Other object")]}),
    {id:"getH", title:"Get Health component", kind:"getc", want:"Health", c:2, r:2, ins:[P("a","ref","From object")], outs:[P("v","ref","Component")]},
    {id:"getM", title:"Get Movement component", kind:"getc", want:"Movement", c:2, r:3, ins:[P("a","ref","From object")], outs:[P("v","ref","Component")]},
    {id:"valid", title:"Is it there?", kind:"valid", c:3, r:2, ins:[P("a","ref","Object")], outs:[P("v","bool","Answer")]},
    branch("br", "Branch", 3, 1),
    action("dmg", "Take damage", "HP = HP \u2212 30", 4, 1, (s, read, x) => {
      const t = read("t");
      if (!t) x.halt("t", `Take damage was called on nothing, because the ${s.who} does not have that component. In a real game this is an error: Unity calls it a NullReferenceException and Unreal reports "Accessed None". Check that the component is there first.`);
      if (t.kind === "actor") x.halt("t", `Take damage belongs to the Health component, but it was given the whole ${s.who}. Get the Health component from the object first, then use that.`);
      if (t.name !== "Health") x.halt("t", `This is the ${t.name} component. It knows how to move, but it has no HP and no Take damage. Each component only does its own job.`);
      s.hp -= 30; return `The Health component on the ${s.who} takes 30 damage. HP is ${s.hp}.`;
    }, {ins:[IN, P("t","ref","Health")]})
  ],
  start:["touch.out>br.in"],
  vars:[["who","Touched by","string"],["hp","Its HP","int"]],
  cases:[["Player","Player, who has Health: HP goes from 100 to 70",["Health","Movement"],100],["Crate","Crate, no Health: nothing happens, no error",[],null],["Ghost","Ghost, moves but has no Health: nothing happens, no error",["Movement"],null]].map(([who, label, comps, hp]) => ({
    label, init:{who, hp, other:{kind:"actor", label:who, comps:Object.fromEntries(comps.map(c => [c, {kind:"comp", name:c, label:c + " component"}]))}}, events:["touch"], goal:(s, r) => {
      if (who !== "Player") return null;
      if (!r.visited.includes("br") && !r.visited.includes("dmg")) return {at:"touch", why:"Something touched the trap, but the signal did not reach the Branch, so nothing happened."};
      if (!r.visited.includes("dmg")) return {at:r.ends[0] || "br", why:`The answer was ${r.vals.br}, so the signal left through ${r.vals.br ? "True" : "False"} and never reached Take damage. The player does have a Health component and should have been hurt.`};
      if (s.hp !== 70) return {at:"dmg", why:`Take damage ran more than once for a single touch. HP ended on ${show(s.hp)}.`};
    }})),
  scene:s => floor + '<path d="M150 116q-4-20 10-34 2 12 9 14 0-16 12-26-2 18 10 26 8 8 2 20z" fill="var(--fire)"/>' + (s.who === "Crate" ? '<g transform="translate(96 74)"><g class="guy"><rect width="42" height="42" fill="var(--wood)" stroke="var(--ink)" stroke-width="3"/><path d="M0 0l42 42M42 0L0 42" stroke="var(--ink)" stroke-width="2"/></g></g>'
    : s.who === "Ghost" ? '<g transform="translate(104 62)"><g class="guy"><path d="M0 46V15a15 15 0 0 1 30 0v31l-7-6-8 6-8-6z" fill="var(--card)" stroke="var(--ink)" stroke-width="3"/><circle cx="12" cy="17" r="3"/><circle cx="21" cy="17" r="3"/></g></g>' : guy(108, 70)) + (s.hp == null ? txt(20, 26, "No Health component", "start") : bar(20, 14, 150, s.hp) + txt(180, 26, "HP " + s.hp, "start")),
  hints:["The event tells you which object touched the trap. The HP is not on the object itself. It is inside one of its components.",
    "There are three steps: get the component from the object, check it is there, then use it. The same reference goes to the check and to Take damage.",
    "Wire Other object to Get Health component. Wire its Component pin to both Is it there? and Health on Take damage. Wire the Answer to Condition, and True to Take damage."],
  par:"Both engines search an object for a component by its type, and both hand back an empty reference if it is not there. The component must be checked before use.",
  rows:[
    [["Event ActorBeginOverlap", [["ref","Other Actor"]]], "void OnTriggerEnter(Collider other)\n{"],
    [["Get Component by Class", [["ref","Target from Other Actor"],["ref","Component Class: BP_Health"]]], "    Health health =\n        other.GetComponent<Health>();"],
    [["Is Valid, then Branch", [["bool","Condition"]]], "    if (health != null)"],
    [["Take Damage (on BP_Health)", [["exec","From True"],["ref","Target from Return Value"]]], "        health.TakeDamage(30);\n}"],
    [["If the component is on this same object", [["ref","Drag it from the Components panel into the graph"]]], "Health myHealth = GetComponent<Health>();"]],
  just:["Why do you check the component is there before using it?", "You could start with: Not every object has…"],
  reflect:["Why is it useful for the trap to look for Health, and not for \"the player\"?", "You could start with: If I added an enemy with Health…"]
},
{
  title:"Write it once", concept:"Functions and parameters", cols:4, gap:40, pace:850,
  brief:"Slimes take 10 HP and lava takes 40. Both should hurt the player, then check for a KO. Build that rule once, as a function, and let both of them call it.",
  predict:{q:"Slimes and lava both hurt the player, but by different amounts. How many Take damage functions do you need?",
    opts:["One, because the amount can be handed over each time", "Two, one for each kind of danger", "One for every amount of HP"], right:0,
    after:"One function is enough. The only thing that changes is the Amount, so whoever calls the function hands it over."},
  task:"Finish the function in the lower half, then make both dangers call it with their own Amount.",
  region:{r:3, span:2, title:"Inside the function"},
  nodes:[
    event("slime", "Slime touches player", 1, 1), value("ten", "10", "int", 10, 2, 1), event("lava", "Player steps in lava", 1, 2), value("forty", "40", "int", 40, 2, 2),
    {id:"c1", title:"Call Take damage", does:"For the slime", kind:"call", fn:"fn", c:3, r:1, ins:[IN, P("amt","int","Amount")], outs:[OUT]},
    {id:"c2", title:"Call Take damage", does:"For the lava", kind:"call", fn:"fn", c:3, r:2, ins:[IN, P("amt","int","Amount")], outs:[OUT]},
    {id:"fn", title:"Take damage", does:"Runs when something calls it", kind:"entry", c:1, r:3, ins:[], outs:[OUT, P("amt","int","Amount")]},
    action("hurt", "Lower HP", "HP = HP \u2212 Amount, never below 0", 2, 3, (s, read) => { const a = s.hp, n = read("n"); s.hp = Math.max(0, a - n); return `HP goes from ${show(a)} to ${show(s.hp)}.`; }, {ins:[IN, P("n","int","Amount")], outs:[OUT]}),
    branch("br", "KO check", 3, 3),
    action("ko", "Show KO screen", "KO = true", 4, 3, s => { s.ko = true; return "The KO screen appears."; }),
    {id:"low", title:"HP at most 0?", kind:"cmp", c:2, r:4, op:"<=", lit:0, key:"hp", ins:[], outs:[P("v","bool","Answer")]}
  ],
  start:["slime.out>c1.in", "fn.out>hurt.in", "low.v>br.c"],
  vars:[["hp","HP","int"],["ko","KO","bool"]],
  cases:[["slime",100,"Slime at 100 HP: down to 90",90],["lava",100,"Lava at 100 HP: down to 60",60],["lava",30,"Lava at 30 HP: 0 and a KO",0],["slime",10,"Slime at 10 HP: 0 and a KO",0]].map(([by, hp, label, end]) => ({
    label, init:{hp, ko:false, by}, events:[by], goal:(s, r) => {
      const who = by === "slime" ? "The slime" : "The lava", want = by === "slime" ? 10 : 40, call = r.visited.find(v => v === "c1" || v === "c2"), hits = r.visited.filter(v => v === "hurt").length;
      if (!call) return {at:by, why:`${who} touched the player, but this event does not call Take damage. The function is ready and waiting, and nobody asked it to run.`};
      if (!hits) return {at:"fn", why:"The function was called, but its Then pin does not reach Lower HP. The function ran and did nothing."};
      if (hits > 1) return {at:"hurt", why:`Lower HP ran ${hits} times from a single touch. Look for a wire that sends the signal through it again.`};
      if (hp - s.hp !== Math.min(hp, want)) return r.sent[call].amt !== want ? {at:call, why:`${who} should take ${want} HP, but HP went from ${hp} to ${s.hp}. The function did as it was told. Look at the Amount this call handed over.`}
        : {at:"hurt.n", why:`This call handed over ${want}, but Lower HP took ${hp - s.hp}. Inside the function, use the Amount that came in, not a fixed number.`};
      if (!s.hp && !r.visited.includes("br")) return {at:"hurt.out", why:"HP reached 0, but nobody checked. Put the KO check inside the function, straight after Lower HP, and every caller gets it for free."};
      if (!s.hp && !s.ko) return {at:"br", why:"HP reached 0 and the check ran, but the KO screen never appeared. Look at when the check happens, and where its True pin leads."};
      if (s.hp && s.ko) return {at:"ko", why:`The KO screen appeared with ${s.hp} HP left. Only the True pin on the KO check should lead to it.`};
    }})),
  scene:s => floor + (s.by === "lava" ? '<path d="M96 116q6-10 14-4 8-12 18-2 10-10 20 0 10-10 20 1 8-9 16-1 8-4 12 6z" fill="var(--fire)"/>' : '<g fill="var(--float)" stroke="var(--ink)" stroke-width="2"><path d="M196 116q-4-30 22-30t22 30z"/></g><circle cx="210" cy="101" r="2.500" fill="var(--ink)"/><circle cx="225" cy="101" r="2.500" fill="var(--ink)"/>')
    + guy(137, s.by === "lava" ? 62 : 70, s.ko) + bar(20, 14, 150, s.hp) + txt(180, 26, "HP " + show(s.hp), "start") + (s.ko ? '<rect x="222" y="40" width="62" height="36" rx="4" fill="var(--solid)"/><text x="253" y="64" text-anchor="middle" style="fill:var(--on-solid);font-size:18px">KO</text>' : ""),
  hints:["There are two jobs here. The top half decides who calls the function and with what. The lower half decides what the function does.",
    "Amount comes in at the top, on each Call block. Inside the function it comes back out of the Take damage block, and that is the value Lower HP needs.",
    "Wire 10 and 40 to the two Amount pins, and Player steps in lava to its Call block. Inside the function, wire Amount to Amount on Lower HP, Lower HP to KO check, and True to Show KO screen."],
  par:"A Blueprint function and a C# method both have a name, a list of inputs, and a body. The body is written once and called from as many places as you like.",
  rows:[
    [["Function: Take Damage", [["int","Input: Amount"]]], "void TakeDamage(int amount)\n{"],
    [["Set HP", [["int","Max (Integer): HP \u2212 Amount, 0"]]], "    hp = Mathf.Max(hp - amount, 0);"],
    [["Branch, then Show KO Screen", [["bool","Condition from HP <= 0"],["exec","From True"]]], "    if (hp <= 0)\n        ShowKOScreen();\n}"],
    [["Take Damage, called when the slime touches", [["exec","From the slime's event"],["int","Amount: 10"]]], "TakeDamage(10);"],
    [["Take Damage, called when stepping in lava", [["exec","From the lava's event"],["int","Amount: 40"]]], "TakeDamage(40);"]],
  just:["Why is one function with an Amount better than two separate rules?", "You could start with: If I found a mistake in the damage rule…"],
  reflect:["Name one function your own game would need. What would you hand it each time?", "You could start with: My game needs a function called…"]
},
{
  title:"The same speed everywhere", concept:"Delta time", cols:3, gap:40, pace:300,
  brief:"Move speed is 4, which should mean 4 metres a second on any computer. Right now, players with faster computers move further. Make it fair.",
  predict:{q:"One computer draws 30 frames a second and another draws 120. The player moves 1 metre on every frame. After one second, who is further ahead?",
    opts:["Nobody, they have moved the same distance", "The player on the slower computer", "The player on the faster computer"], right:2,
    after:"The faster computer gets four times as far, because more frames means more moves. Multiplying by Delta time fixes that: when there are more moves, each one is smaller."},
  task:"Press Play and compare the two computers. Then use Maths to turn a speed in metres a second into a distance for one frame.",
  nodes:[
    Object.assign(event("tick", "Every frame", 1, 1), {outs:[OUT, P("dt","float","Delta time")], help:"delta"}), get("speed", "Move speed", "float", "speed", 1, 2),
    {id:"sum", title:"Maths", kind:"math", two:true, dec:true, c:2, r:2, ops:MATHS, ins:[P("a","float","First number"), P("b","float","Second number")], outs:[P("v","float","Answer")]},
    action("move", "Move forward", "Position = Position + Distance", 3, 1, (s, read) => { const d = read("n"); s.x = cap(Math.round((s.x + d) * 1000) / 1000); s.n++; return `Frame ${s.n}: the player moves ${show(d)} m, so they are now ${show(s.x)} m along.`; }, {ins:[IN, P("n","float","Distance")]})
  ],
  start:["tick.out>move.in", "speed.v>move.n"],
  vars:[["speed","Move speed","float"],["dt","Delta time","float"],["x","Position","float"]],
  cases:[[4,"Slow computer, 4 frames in a second: moves 4 metres"],[8,"Fast computer, 8 frames in a second: moves 4 metres"]].map(([f, label]) => ({
    label, init:{speed:4, dt:1 / f, x:0, n:0, f}, events:Array(f).fill("tick"), goal:(s, r) => {
      if (!s.n) return {at:"tick", why:"A whole second went by and the player never moved. Every frame fired, but its signal does not reach Move forward."};
      if (s.x === 4) return;
      if (r.vals.sum === undefined) return s.x === 1 ? {at:"move.n", why:`Each frame moved the player by Delta time alone, so they covered 1 metre in the second. Move speed was never used, so changing it would do nothing.`}
        : {at:"move.n", why:`Move forward added the whole speed, 4 metres, on every one of ${f} frames. That is ${metres(s.x)} in one second. Speed is for a whole second, so each frame should only get its small share of it.`};
      return {at:"sum", why:`Each frame moved ${metres(r.vals.sum)}, so after ${f} frames the player is ${metres(s.x)} along. It should be 4. A frame lasts ${s.dt} seconds. What do you do to 4 metres a second to find the distance for that long?`};
    }})),
  scene:s => { const at = Math.max(0, Math.min(9.5, s.x)), px = 14 + at * 25; return floor + '<path d="M126 116V52h26l-6 8 6 8h-26" fill="var(--gold)" stroke="var(--ink)" stroke-width="2"/>' + Array.from({length:11}, (_, i) => `<path d="M${26 + i * 25} 116v6" stroke="var(--muted)" stroke-width="2"/>`).join("") + guy(px, 70) + txt(10, 22, (s.f || 0) < 6 ? "Slow computer" : "Fast computer", "start") + txt(290, 22, `${show(s.x)} m`, "end") + txt(139, 44, "4 m") + (s.x > 9.5 ? txt(290, 62, "Far off the screen", "end") : ""); },
  exp:{q:"Now the number means something. Choose a Move speed that takes the player exactly 10 metres in one second.", fields:[["speed","Move speed",0,20]], hit:s => s.x === 10, tell:s => `The player moved ${metres(s.x)} in one second.`,
    yes:"Move speed is now truly metres a second, so a designer can type the number they want and trust it."},
  hints:["Read what happened. How far does the player move on each frame, and how many frames are there?",
    "Delta time is the length of one frame in seconds. With 4 frames in a second, it is 0.25. A quarter of a second should move the player a quarter of 4 metres.",
    "Wire Move speed to First number and Delta time to Second number. Choose \"multiply by\", and wire Answer to Distance."],
  par:"Almost every script that moves something needs this. Leave it out and your game runs at a different speed on every computer.",
  rows:[
    [["Event Tick", [["exec","Execution out"],["float","Delta Seconds"]]], "void Update()\n{"],
    [["Float * Float", [["float","Move Speed"],["float","Delta Seconds"]]], "    float distance = moveSpeed * Time.deltaTime;"],
    [["Add Actor Local Offset", [["exec","From Event Tick"],["float","Delta Location X: the answer"]]], "    transform.Translate(0, 0, distance);\n}"]],
  just:["Why do both computers agree once you multiply by Delta time?", "You could start with: The fast computer moves the player more often, but…"],
  reflect:["What else in a game changes a little on every frame, and would need Delta time?", "You could start with: A countdown timer…"]
},
/* ---------- Chapter 2: Systems. Several rules that work together. ----------
   Events in a case can also be a number, which lets that many seconds go by, or {set, say}, which changes the game from outside. */
{
  title:"The weapon wheel", concept:"Lists and index", cols:4, gap:40, pace:800,
  brief:"The player carries their weapons in a list. Each turn of the mouse wheel should equip the next one. After the last weapon, it should go back to the first.",
  predict:{q:"The list is Sword, Bow, Bomb. Which weapon is at index 1?",
    opts:["The Sword", "The Bow", "The Bomb"], right:1,
    after:"It is the Bow. Lists count from 0, so the Sword is at index 0. A list of 3 items ends at index 2."},
  task:"Equip the weapon at the new index. Then stop Index from running off the end of the list.",
  nodes:[
    event("turn", "Mouse wheel turns", 1, 1), get("idx", "Index", "int", "i", 1, 2), get("bag", "Weapons", "list", "bag", 1, 3),
    {id:"add", title:"Add 1", kind:"math", op:"+", lit:1, c:2, r:2, ins:[P("a","int","Number")], outs:[P("v","int","Answer")]},
    {id:"len", title:"Length", does:"How many items the list holds", kind:"getp", help:"index", c:2, r:3, ins:[P("l","list","List")], outs:[P("v","int","Length")], from:read => read("l").length, say:v => `The list holds ${v} items.`},
    {id:"wrap", title:"Maths", kind:"math", two:true, c:3, r:2, ops:{...MATHS, "%":"remainder after dividing by"}, ins:[P("a","int","First"), P("b","int","Second")], outs:[P("v","int","Answer")]},
    {id:"item", title:"Get item", does:"Reads the item at one index", kind:"getp", help:"index", c:3, r:3, ins:[P("l","list","List"), P("i","int","Index")], outs:[P("v","string","Item")], say:v => `Get item found the ${v}.`,
      from:(read, halt) => { const l = read("l"), i = read("i"); if (i < 0 || i >= l.length) halt("i", `This list has ${l.length} items, at index 0 to ${l.length - 1}. There is nothing at index ${show(i)}, so a real game would stop here with an error.`); return l[i]; }},
    action("set", "Set Index", "Index = new value", 3, 1, (s, read) => { s.i = read("n"); return `Index is now ${show(s.i)}.`; }, {ins:[IN, P("n","int","New value")], outs:[OUT]}),
    action("eq", "Equip weapon", "Puts it in the player's hand", 4, 1, (s, read) => { s.hand = read("w"); return `The player is holding the ${s.hand}.`; }, {ins:[IN, P("w","string","Weapon")]})
  ],
  start:["turn.out>set.in", "set.out>eq.in", "idx.v>add.a", "add.v>set.n", "bag.v>item.l", "item.v>eq.w"],
  vars:[["bag","Weapons","list"],["i","Index","int"],["hand","Weapon in hand","string"]],
  cases:[["From the Sword to the Bow",3,0],["From the Bow to the Bomb",3,1],["From the last weapon back to the first",3,2],["A bag of four, back to the first",4,3]].map(([label, n, i]) => {
    const bag = ["Sword","Bow","Bomb","Staff"].slice(0, n), want = (i + 1) % n;
    return {label, init:{bag, i, hand:bag[i]}, events:["turn"], goal:(s, r) => {
      if (!r.visited.includes("set")) return {at:"turn", why:"The wheel turned, but Index never changed. The signal has to reach Set Index before anything else."};
      if (s.i !== want) return r.vals.wrap === undefined ? {at:"set.n", why:`Index should now be ${want}, but it is ${show(s.i)}. Look at the number that went into Set Index.`} : {at:"wrap", why:`Index should now be ${want}, but Maths worked out ${show(r.vals.wrap)}. Which sum gives 0 when Index reaches the length, and changes nothing before that?`};
      if (!r.visited.includes("eq")) return {at:"set.out", why:"Index moved on, but nobody equipped the new weapon. Send the signal on to Equip weapon."};
      if (s.hand !== bag[want]) return {at:"item.i", why:`Index is ${want}, which is the ${bag[want]}, but the player is holding the ${s.hand}. Check which number Get item was given.`};
    }}; }),
  scene:s => floor + s.bag.map((b, i) => { const w = Math.min(68, 290 / s.bag.length), x = 150 - s.bag.length * w / 2 + i * w; return `<rect x="${x + 3}" y="12" width="${w - 6}" height="40" rx="5" fill="${i === s.i ? "var(--signal)" : "var(--card)"}" stroke="var(--ink)" stroke-width="2"/>` + txt(x + w / 2, 38, w < 50 ? b.slice(0, 4) : b, "", i === s.i) + txt(x + w / 2, 67, String(i)); }).join("") + guy(100, 70) + txt(140, 100, s.hand ? "Holding: " + s.hand : "Empty hands", "start"),
  exp:{q:"Make your own list of weapons, with commas between them. Then choose a starting Index, so that one turn of the wheel brings it back to 0.", fields:[["bag","Weapons"],["i","Starting Index",0,7]], hit:s => s.i === 0, tell:s => `Index is now ${show(s.i)}, and the player is holding the ${s.hand}.`,
    yes:"The last index is always one less than the length, however long the list is. That is why the sum uses Length and not a fixed number."},
  hints:["Press Play as it is. Get item is asking which index to look at. Which value holds that?",
    "The third test goes from index 2 to index 3, which does not exist. You need a sum that turns 3 back into 0, and leaves 1 and 2 as they are. Think about remainders.",
    "Wire Index to Index on Get item. Then wire Answer on Add 1 to First on Maths, Weapons to Length, and Length to Second. Choose \"remainder after dividing by\", and wire its Answer to Set Index."],
  par:"The same sum runs weapon wheels, menus, patrol points and turn order. Learn to spot it: add 1, then take the remainder of the length.",
  rows:[
    [["Input Action: Next Weapon", [["exec","Started"]]], "void OnNextWeapon()\n{"],
    [["Set Index", [["int","(Index + 1) % Length of Weapons"]]], "    index = (index + 1) % weapons.Count;"],
    [["Get (a copy)", [["list","Target Array: Weapons"],["int","Index"]]], "    string weapon = weapons[index];"],
    [["Equip Weapon", [["exec","From Set Index"],["string","Weapon: from Get"]]], "    Equip(weapon);\n}"],
    [["Array variable: Weapons", [["list","String, Array"]]], "public List<string> weapons;"]],
  just:["Why does the sum use the length of the list, and not the number 3?", "You could start with: If the player picks up a fourth weapon…"],
  reflect:["Where else in a game would something go back to the start after the last one?", "You could start with: A guard who walks between points…"]
},
{
  title:"Wait for it", concept:"Timers and cooldowns", cols:4, gap:44, pace:650,
  brief:"Players are mashing the fire button, and the gun fires every single time. Give it a cooldown of 1 second. It should also be ready again when the second is up.",
  predict:{q:"The player presses fire five times in one second. No rule limits them. How many shots come out?",
    opts:["One, because only one second went by", "Five, one for each press", "None, the presses are too close together"], right:1,
    after:"Without a cooldown it is five. An event runs every time it fires, however fast that is. Your Boolean gives the rule a reason to say no."},
  task:"After a shot, make Ready false. Wait for the cooldown, and then make it true again.",
  nodes:[
    event("press", "Player presses fire", 1, 1), get("ready", "Ready", "bool", "ready", 1, 2), branch("br", "Is it ready?", 2, 1), get("cool", "Cooldown", "float", "cool", 2, 2),
    action("fire", "Fire", "One bullet leaves the gun", 3, 1, s => { s.shots++; return `Bang. Shots fired: ${s.shots}.`; }, {outs:[OUT], help:"action"}),
    action("off", "Set Ready to false", "The gun is cooling down", 4, 1, s => { s.ready = false; return "Ready is now false."; }, {outs:[OUT], help:"set"}),
    {id:"wait", title:"Wait", does:"Carries on after this many seconds", kind:"wait", c:3, r:2, ins:[IN, P("n","float","Seconds")], outs:[OUT]},
    action("on", "Set Ready to true", "The gun can fire again", 4, 2, s => { s.ready = true; return "Ready is now true."; }, {outs:[OUT], help:"set"})
  ],
  start:["press.out>br.in", "ready.v>br.c", "br.t>fire.in", "cool.v>wait.n"],
  vars:[["ready","Ready","bool"],["shots","Shots fired","int"],["clock","Time","float"]],
  cases:[["One press, then a long wait: one shot",["press",2.5],1],["Two presses, 0.4 seconds apart: one shot",["press",.4,"press"],1],["Two presses, 1.2 seconds apart: two shots",["press",1.2,"press"],2],["Four presses in 2 seconds: two shots",["press",.5,"press",.7,"press",.5,"press"],2]].map(([label, events, want]) => ({
    label, init:{ready:true, shots:0, cool:1, clock:0}, events, goal:(s, r) => {
      const ran = id => r.visited.includes(id);
      if (!s.shots) return {at:ran("br") ? "br.t" : "press", why:"The gun was ready and the player pressed fire, but no shot came out. The True pin on the Branch should lead to Fire."};
      const n = id => r.visited.filter(v => v === id).length;
      if (n("fire") > n("br")) return {at:ran("on") ? "on.out" : "wait.out", why:"The gun fired by itself, without a press. When the wait is over, Ready should go back to true, and nothing else should happen."};
      if (s.shots > want) return !ran("off") ? {at:"fire.out", why:`The gun fired ${s.shots} times, but it should have fired ${want === 1 ? "once" : "twice"}. Ready was true the whole time, so the Branch never had a reason to say no. What should happen to Ready after a shot?`}
        : !ran("wait") ? {at:"off.out", why:"Ready went to false, and then straight back to true with no time in between. Something has to hold the signal back for the length of the cooldown."}
        : {at:"wait", why:"Ready was still true when the next press came. The wait is in the wrong place. Close the gate first, then wait, then open it."};
      if (s.shots < want) return !ran("on") ? {at:ran("wait") ? "wait.out" : "off.out", why:"The cooldown was over, but Ready was still false. Nothing ever sets it back to true, so this gun fires once and then never again."} : {at:"on", why:"The gun was not ready in time. Look at the order that things happen in after a shot."};
    }})),
  scene:s => { const left = s.ready ? 0 : 1; return floor + guy(50, 70) + '<path d="M78 88h34v8H92v10h-9V96h-5z" fill="var(--ink)"/>' + Array.from({length:Math.min(12, s.shots)}, (_, i) => `<path d="M${128 + i * 14} 88h8l4 4-4 4h-8z" fill="var(--gold)" stroke="var(--ink)" stroke-width="1.500"/>`).join("") + `<rect x="20" y="14" width="118" height="28" rx="5" fill="${left ? "var(--card)" : "var(--signal)"}" stroke="var(--ink)" stroke-width="2"/>` + txt(79, 34, left ? "Cooling down" : "Ready", "", !left) + txt(290, 34, `${show(s.clock || 0)} s`, "end"); },
  exp:{q:"Now the player presses fire every 0.25 seconds, 12 times. Choose a Cooldown that lets exactly 4 shots through.", events:Array(23).fill(0).map((_, i) => i % 2 ? .25 : "press"), fields:[["cool","Cooldown",.1,3,.05]], hit:s => s.shots === 4, tell:s => `With that Cooldown, ${s.shots} ${s.shots === 1 ? "shot" : "shots"} got through.`,
    yes:"Any value above 0.5 and up to 0.75 works, because the gun can only fire on a press. Designers tune one number like this to make a weapon feel fast or heavy."},
  hints:["Ready starts as true and nothing ever changes it. What should happen to it straight after a shot?",
    "Think of a gate. Close it, wait, then open it. Each of those is one block, and the order matters.",
    "Wire Then on Fire to Set Ready to false. From there go to Wait, and from Wait to Set Ready to true."],
  par:"Unreal has a Delay node. In C#, a coroutine does the same job. In both, only this rule waits. The rest of the game carries on.",
  rows:[
    [["Input Action: Fire, then Branch", [["exec","Started"],["bool","Condition: Ready"]]], "void OnFire()\n{\n    if (ready)\n        StartCoroutine(Shoot());\n}"],
    [["Fire, then Set Ready", [["exec","From True"],["bool","false"]]], "IEnumerator Shoot()\n{\n    Fire();\n    ready = false;"],
    [["Delay", [["exec","From Set Ready"],["float","Duration: Cooldown"]]], "    yield return new WaitForSeconds(cooldown);"],
    [["Set Ready", [["exec","From Completed"],["bool","true"]]], "    ready = true;\n}"]],
  just:["Why does this rule need both a Boolean and a wait?", "You could start with: The wait on its own would…"],
  reflect:["What else in a game should not be allowed to happen again straight away?", "You could start with: After the player is hit…"]
},
{
  title:"The guard's brain", concept:"State machines", cols:4, gap:34, pace:750,
  brief:"This guard should walk its route until it sees the player, and then give chase. If the player hides, it should go back to its route. It must only ever do one of those at a time.",
  predict:{q:"A guard can patrol, chase or sleep. You use one Boolean for each. How many could be true at once by mistake?",
    opts:["One, the game would not allow more", "Two at most", "All three"], right:2,
    after:"Three Booleans can all be true, and then the guard sleeps while it runs. One State variable can only hold one value, so that bug cannot happen."},
  task:"Finish the Patrol route, then build the Chase route. Each state needs something to do, and a way out.",
  nodes:[
    event("tick", "Every frame", 1, 1), get("state", "State", "enum", "state", 1, 2), get("sees", "Can see player", "bool", "sees", 1, 3),
    {id:"sw", title:"Switch on State", does:"One route for each state", kind:"switch", c:2, r:1, ins:[IN, P("s","enum","State")], outs:[P("p","exec","Patrol"), P("c","exec","Chase")], which:v => v.label === "Patrol" ? "p" : "c"},
    branch("b1", "Seen them?", 3, 1), branch("b2", "Still in sight?", 3, 3),
    action("walk", "Walk the route", "Moves to the next patrol point", 4, 1, s => { s.walk++; s.did = "Walking"; return "The guard walks its route."; }),
    action("run", "Run at the player", "Moves towards the player", 4, 3, s => { s.run++; s.did = "Running"; return "The guard runs at the player."; }),
    ...[["s1", 2], ["s2", 4]].map(([id, r]) => action(id, "Set State", "Takes effect on the next frame", 4, r, (s, read, x) => { if (!x.opt) x.halt("", "Choose a state from the menu on this block."); s.state = {label:x.opt}; return `State is now ${x.opt}.`; }, {ops:{Patrol:"Patrol", Chase:"Chase"}, plain:true, help:"enum"}))
  ],
  start:["tick.out>sw.in", "state.v>sw.s", "sw.p>b1.in", "sees.v>b1.c", "b1.f>walk.in"],
  vars:[["state","State","enum"],["sees","Can see player","bool"],["did","Doing","string"]],
  cases:[["Nobody about: keep walking","Patrol",false,["tick","tick"]],["The player walks into view: give chase","Patrol",false,["tick",{set:{sees:true}, say:"The player walks into view."},"tick","tick"]],["The player hides: back to the route","Chase",true,["tick",{set:{sees:false}, say:"The player hides."},"tick","tick"]]].map(([label, st, sees, events], k) => ({
    label, init:{state:{label:st}, sees, did:"", walk:0, run:0}, events, goal:(s, r) => {
      if (!r.visited.includes("sw")) return {at:"tick", why:"Frames went by, but the signal never reached Switch on State, so the guard did not think at all."};
      if (k === 0) return s.run ? {at:"run", why:"Nobody was in sight, and the guard ran anyway. Only the Chase state should lead to Run at the player."} : s.walk < 2 || s.state.label !== "Patrol" ? {at:s.walk ? "s1" : "b1.f", why:"There was nobody to see, so the guard should have stayed in Patrol and walked its route on both frames."} : null;
      if (k === 1) {
        if (s.state.label !== "Chase") return {at:r.visited.includes("s1") ? "s1" : "b1.t", why:"The player was in plain sight, and State is still Patrol. When Seen them? is true, State should change to Chase."};
        if (!s.run) return {at:"sw.c", why:"State is Chase, but the guard is standing still. The Chase pin on Switch on State has to lead somewhere."};
      }
      if (k === 2) {
        if (!s.run) return {at:r.visited.includes("b2") ? "b2.t" : "sw.c", why:"The guard was in Chase and could see the player, but it never ran. While the player is still in sight, the guard should run at them."};
        if (s.state.label !== "Patrol") return {at:r.visited.includes("b2") ? "b2.f" : "sw.c", why:"The player has gone, and State is still Chase. Every state needs a way out, or the guard is stuck in it for good."};
        if (!s.walk) return {at:"b1.f", why:"State went back to Patrol, but the guard did not walk its route again."};
      }
    }})),
  scene:s => floor + `<g stroke="var(--ink)" stroke-width="3">${s.sees ? '<path d="M66 82l118-22v52z" fill="var(--gold)" fill-opacity=".45" stroke="none"/>' : ""}<path d="M28 116q-3-46 20-46t20 46z" fill="var(--fire)"/></g><circle cx="58" cy="86" r="3.500" fill="var(--card)"/>` + (s.sees ? guy(190, 70) : `<g opacity=".35">${guy(240, 70)}</g><path d="M226 62h54v54h-54z" fill="var(--wood)" stroke="var(--ink)" stroke-width="3"/>`) + `<rect x="14" y="14" width="96" height="28" rx="5" fill="var(--signal)" stroke="var(--ink)" stroke-width="2"/>` + txt(62, 34, s.state.label, "", true) + txt(124, 34, s.did, "start"),
  hints:["Read the board as sentences. In Patrol, if the guard has seen them, then what? The True route has nothing on it yet.",
    "A state machine has two halves in each state: what to do now, and when to leave. Chase needs both, in the same way that Patrol does.",
    "Wire True on Seen them? to the first Set State, set to Chase. Then wire Chase to Still in sight?, with Can see player as its Condition. True goes to Run at the player. False goes to the other Set State, set to Patrol."],
  par:"Almost every enemy starts as a state machine. Unreal calls the list of states an Enumeration, and C# calls it an enum.",
  rows:[
    [["Enumeration: E_GuardState", [["enum","Patrol, Chase"]]], "enum GuardState { Patrol, Chase }"],
    [["Event Tick, then Switch on E_GuardState", [["enum","Selection: State"]]], "void Update()\n{\n    switch (state)\n    {"],
    [["From Patrol: Branch", [["bool","Condition: Can See Player"],["enum","True: Set State to Chase"]]], "        case GuardState.Patrol:\n            if (canSeePlayer) state = GuardState.Chase;\n            else WalkRoute();\n            break;"],
    [["From Chase: Branch", [["bool","Condition: Can See Player"],["enum","False: Set State to Patrol"]]], "        case GuardState.Chase:\n            if (canSeePlayer) RunAtPlayer();\n            else state = GuardState.Patrol;\n            break;\n    }\n}"]],
  just:["Why is one State variable safer than a Boolean for each thing the guard can do?", "You could start with: With separate Booleans, the guard could…"],
  reflect:["Choose an enemy you know well. What are its states, and what makes it change?", "You could start with: It starts in…"]
},
{
  title:"Lock on", concept:"Searching a list", cols:4, gap:40, pace:600,
  brief:"When the player presses lock on, the game should aim at the nearest enemy. Go through the list and remember the best one found so far.",
  predict:{q:"There are 20 enemies in the list, in no special order. How many must the code check to be sure it has the nearest?",
    opts:["Only the first", "About half of them", "All 20"], right:2,
    after:"All 20. The nearest might be the very last one. A loop checks each in turn, and only keeps the best."},
  task:"For each enemy, ask whether it is nearer than the best so far. If it is, remember it.",
  nodes:[
    event("press", "Player presses lock on", 1, 1), get("foes", "Enemies", "refs", "foes", 1, 2), get("best", "Best so far", "float", "best", 1, 3),
    action("reset", "Start the search", "Best so far = 999, Target = nothing", 2, 1, s => { s.best = 999; s.target = null; return "Best so far is 999, so anything will beat it."; }, {outs:[OUT], help:"search"}),
    {id:"loop", title:"For each enemy", does:"Runs the loop body once for each", kind:"loop", c:3, r:1, ins:[IN, P("l","refs","List")], outs:[P("body","exec","Loop body"), P("el","ref","Enemy"), P("done","exec","Completed")]},
    {id:"dist", title:"Get distance", does:"Metres from the player", kind:"getp", help:"position", c:2, r:2, ins:[P("t","ref","To object")], outs:[P("v","float","Distance")], from:read => read("t").d, say:v => `It is ${show(v)} metres away.`},
    {id:"cmp", title:"Compare", kind:"cmp", two:true, c:2, r:3, ops:OPS, ins:[P("a","float","First"), P("b","float","Second")], outs:[P("v","bool","Answer")]},
    branch("br", "Branch", 3, 2),
    action("keep", "Remember this one", "Target = Enemy, Best so far = Distance", 4, 2, (s, read) => { const t = read("t"), d = read("d"); s.target = t; s.best = d; return `Target is now the ${t.label}, at ${show(d)} metres.`; }, {ins:[IN, P("t","ref","Enemy"), P("d","float","Distance")], help:"search"}),
    action("lock", "Lock on", "Aims at Target", 4, 1, s => { s.locked = s.target ? s.target.label : "nobody"; return `Locked on to ${s.target ? "the " + s.locked : "nobody"}.`; })
  ],
  start:["press.out>reset.in", "reset.out>loop.in", "foes.v>loop.l", "loop.el>dist.t", "dist.v>cmp.a", "loop.done>lock.in"],
  vars:[["target","Target","ref"],["best","Best so far","float"],["locked","Locked on to","string"]],
  cases:[["The nearest is in the middle: the Slime",[["Bat",6],["Slime",2.5],["Ghost",4]],"Slime"],["The nearest is first: the Rat",[["Rat",1.5],["Bat",7],["Slime",3]],"Rat"],["The nearest is last: the Ghost",[["Bat",8],["Slime",5],["Rat",6],["Ghost",3]],"Ghost"],["No enemies at all: nobody",[],"nobody"]].map(([label, l, want]) => ({
    label, init:{foes:l.map(([label, d]) => ({kind:"actor", label, d})), best:0, target:null, locked:""}, events:["press"], goal:(s, r) => {
      const n = l.length, ran = id => r.visited.filter(v => v === id).length;
      if (!ran("loop")) return {at:"press", why:"The player pressed lock on, but the search never started. The signal has to reach For each enemy."};
      if (!s.locked) return {at:"loop.done", why:"The search finished, but nobody locked on. Completed should lead to Lock on."};
      if (ran("lock") > 1) return {at:"lock", why:`Lock on ran ${ran("lock")} times. It should wait until every enemy has been checked, so it belongs on Completed.`};
      if (s.locked === want) return;
      if (!ran("keep")) return {at:ran("br") ? "br.t" : "loop.body", why:`There were ${n} enemies, and the search ended with nobody. The loop went past each one without remembering it.`};
      if (!ran("br")) return {at:"loop.body", why:`Every enemy was remembered, near or far, so the last in the list won. That was the ${s.locked}. Ask a question before you remember one.`};
      const far = l.reduce((a, b) => b[1] > a[1] ? b : a)[0];
      return {at:"cmp", why:`It locked on to the ${s.locked}, but the ${want} is nearer. ${ran("keep") === n && n > 1 ? "Every enemy passed the check, so the last one won." : s.locked === far ? "That is the one furthest away." : "The first to pass the check was never replaced."} Read your Compare out loud: is this distance ${r.vals.cmp === undefined ? "" : "nearer than "}the best so far?`};
    }})),
  scene:s => floor + guy(12, 70) + s.foes.map(f => { const x = 44 + f.d * 27, on = s.target && s.target.label === f.label; return `<path d="M${x - 13} 116q-2-30 13-30t13 30z" fill="${on ? "var(--signal)" : "var(--fire)"}" stroke="var(--ink)" stroke-width="2.500"/>` + (on ? `<path d="M${x - 18} 72v-8h8m20 0h8v8" fill="none" stroke="var(--ink)" stroke-width="3"/>` : "") + txt(x, 56, f.label) + txt(x, 38, show(f.d)); }).join("") + txt(12, 22, s.locked ? "Locked on: " + s.locked : "Searching", "start"),
  hints:["The loop already visits every enemy, but its body does nothing. What question should it ask about each one?",
    "Compare this enemy's distance with the best so far. If it wins, two things need remembering: which enemy it was, and how far away. Without the second, the next enemy has nothing to beat.",
    "Wire Best so far to Second on Compare, and choose \"less than\". Answer goes to the Branch, and Loop body goes to its In. Wire True to Remember this one, Enemy to Enemy, and Distance to Distance."],
  par:"This pattern finds the nearest, the weakest, the cheapest or the highest score. Only the question changes. Unreal also has a ready-made Find Nearest Actor node, and now you know what is inside it.",
  rows:[
    [["Set Best, then Set Target", [["float","Best: 999999"],["ref","Target: empty"]]], "float best = Mathf.Infinity;\nEnemy target = null;"],
    [["For Each Loop", [["refs","Array: Enemies"]]], "foreach (Enemy enemy in enemies)\n{"],
    [["Get Distance To", [["ref","Target: Self"],["ref","Other Actor: Array Element"]]], "    float distance = Vector3.Distance(\n        transform.position, enemy.transform.position);"],
    [["Branch", [["bool","Condition: Distance < Best"]]], "    if (distance < best)\n    {"],
    [["Set Best, then Set Target, from True", [["float","Best: Distance"],["ref","Target: Array Element"]]], "        best = distance;\n        target = enemy;\n    }\n}"]],
  just:["Why does the search have to remember the distance as well as the enemy?", "You could start with: When it checks the next enemy…"],
  reflect:["What else could you search a list for in your game?", "You could start with: To find the enemy with the least HP…"]
},
{
  title:"The homing missile", concept:"Vectors and direction", cols:4, gap:40, pace:850,
  brief:"This missile should fly straight at its target, at 5 metres a second. Near or far, the speed must be the same.",
  predict:{q:"The missile is at X 2 and the target is at X 10. Which sum tells the missile which way to go?",
    opts:["2 \u2212 10", "10 \u2212 2", "10 + 2"], right:1,
    after:"It is where you want to be, minus where you are. 10 \u2212 2 is 8, so the target is 8 metres to the right. The other way round gives \u22128, and the missile flies off backwards."},
  task:"Work out the way to the target, make its length 1, then multiply by Speed.",
  nodes:[
    event("go", "Missile launches", 1, 1), get("foe", "Target position", "vec", "foe", 1, 2), get("me", "Missile position", "vec", "me", 1, 3),
    {id:"sub", title:"Subtract", does:"First \u2212 Second", kind:"getp", help:"vec", c:2, r:2, ins:[P("a","vec","First"), P("b","vec","Second")], outs:[P("v","vec","Answer")], say:v => `The answer is ${v.label}. Its length is ${show(tidyNum(Math.hypot(v.x, v.y)))}.`, from:read => { const a = read("a"), b = read("b"); return vec2(a.x - b.x, a.y - b.y); }},
    {id:"norm", title:"Normalise", does:"Same direction, length 1", kind:"getp", help:"normal", c:3, r:2, ins:[P("a","vec","Vector")], outs:[P("v","vec","Direction")], say:v => `The direction is ${v.label}. Its length is ${show(tidyNum(Math.hypot(v.x, v.y)))}.`, from:read => { const a = read("a"), l = Math.hypot(a.x, a.y) || 1; return vec2(a.x / l, a.y / l); }},
    get("speed", "Speed", "float", "speed", 2, 3),
    {id:"mul", title:"Multiply", does:"Vector \u00d7 Number", kind:"getp", help:"vec", c:3, r:3, ins:[P("a","vec","Vector"), P("b","float","Number")], outs:[P("v","vec","Answer")], say:v => `Multiply gives ${v.label}.`, from:read => { const a = read("a"), b = read("b"); return vec2(a.x * b, a.y * b); }},
    action("fly", "Set velocity", "Velocity = metres to move each second", 4, 1, (s, read) => { s.vel = read("v"); return `Velocity is now ${s.vel.label}.`; }, {ins:[IN, P("v","vec","Velocity")]})
  ],
  start:["go.out>fly.in", "foe.v>fly.v", "speed.v>mul.b"],
  vars:[["foe","Target position","vec"],["me","Missile position","vec"],["vel","Velocity","vec"],["speed","Speed","float"]],
  cases:[["Target 8 metres to the right",[2,4],[10,4]],["Target only 2 metres to the right",[2,4],[4,4]],["Target up and to the left",[9,8],[3,0]]].map(([label, m, f]) => ({
    label, init:{me:vec2(...m), foe:vec2(...f), vel:null, speed:5}, events:["go"], goal:(s, r) => {
      if (!s.vel) return {at:"go", why:"The missile launched, but it has no velocity. The signal has to reach Set velocity."};
      const d = [f[0] - m[0], f[1] - m[1]], l = Math.hypot(...d), v = s.vel, sp = Math.hypot(v.x, v.y), along = sp ? (v.x * d[0] + v.y * d[1]) / l / sp : 0;
      if (!sp) return {at:"fly.v", why:"The velocity is 0, so the missile hangs in the air."};
      if (along < -.999) return {at:"sub", why:"The missile flew directly away from the target. The sum is the right one, the wrong way round. Take where you are away from where you want to be."};
      if (along < .999) return {at:"fly.v", why:`The missile flew off in the wrong direction, with a velocity of ${v.label}. A position says where something is, not which way to go. Subtract the two positions first.`};
      if (Math.abs(sp - s.speed) > .01) return r.vals.norm === undefined ? {at:"fly.v", why:`It is heading the right way, but at ${show(tidyNum(sp))} metres a second. The further the target, the faster it goes. Normalise makes the length 1 before you multiply by Speed.`}
        : r.vals.mul === undefined ? {at:"fly.v", why:"It is heading the right way, but at 1 metre a second. Normalise made the length 1, so now multiply it by Speed."} : {at:"mul", why:`It is heading the right way, but at ${show(tidyNum(sp))} metres a second. Normalise has to come first, so that Speed is the only thing that sets the length.`};
    }})),
  scene:s => { const X = x => 26 + x * 21, Y = y => 12 + y * 13, a = s.me, b = s.foe, v = s.vel; return Array.from({length:13}, (_, i) => `<path d="M${X(i)} 12v104" stroke="var(--line)"/>`).join("") + Array.from({length:9}, (_, i) => `<path d="M26 ${Y(i)}h252" stroke="var(--line)"/>`).join("") + `<circle cx="${X(b.x)}" cy="${Y(b.y)}" r="11" fill="var(--card)" stroke="var(--fire)" stroke-width="4"/><circle cx="${X(b.x)}" cy="${Y(b.y)}" r="3.500" fill="var(--fire)"/>` + (v ? `<path d="M${X(a.x)} ${Y(a.y)}L${X(Math.max(-1, Math.min(13, a.x + v.x)))} ${Y(Math.max(-1, Math.min(9, a.y + v.y)))}" stroke="var(--vec)" stroke-width="5" stroke-linecap="round"/>` : "") + `<circle cx="${X(a.x)}" cy="${Y(a.y)}" r="8" fill="var(--hero)" stroke="var(--ink)" stroke-width="2.500"/>`; },
  exp:{q:"The target is 8 metres away. Choose a Speed that hits it after exactly 2 seconds.", fields:[["speed","Speed",1,20]], hit:s => Math.abs(Math.hypot(s.vel.x, s.vel.y) - 4) < .01, tell:s => { const v = Math.hypot(s.vel.x, s.vel.y); return `At ${show(tidyNum(v))} metres a second, it takes ${show(tidyNum(8 / v))} seconds.`; },
    yes:"Because the direction has a length of 1, Speed really is metres a second. You can trust the number."},
  hints:["The missile is using the target's position as its velocity. A position is a place. What you need is the way from one place to the other.",
    "There are three steps, in order. Subtract gives you the way there. Normalise keeps the direction and drops the distance. Multiply sets how fast.",
    "Wire Target position to First and Missile position to Second. Then go from Subtract to Normalise, from Normalise to Vector on Multiply, and from Multiply to Velocity."],
  par:"Target minus self, normalised, times speed. That one line moves enemies, bullets, cameras and pets in both engines. Unreal's Get Unit Direction does the first two steps in one node.",
  rows:[
    [["Vector \u2212 Vector", [["vec","Target Location"],["vec","Missile Location"]]], "Vector3 toTarget = target.position - transform.position;"],
    [["Normalize", [["vec","A: the answer above"]]], "Vector3 direction = toTarget.normalized;"],
    [["Vector * Float", [["vec","Direction"],["float","Speed"]]], "Vector3 velocity = direction * speed;"],
    [["Set Velocity (Projectile Movement)", [["exec","From Event BeginPlay"],["vec","Velocity"]]], "GetComponent<Rigidbody>().linearVelocity = velocity;"]],
  just:["What goes wrong if you leave out Normalise?", "You could start with: A missile that starts further away would…"],
  reflect:["What else in your game needs to face or move towards something?", "You could start with: The camera…"]
},
{
  title:"Everything can be hit", concept:"Interfaces", cols:4, gap:36, pace:800,
  brief:"One bullet can hit a crate, a zombie, a barrel or a wall. Each should react in its own way, and the bullet should not have to know which is which.",
  predict:{q:"You add a barrel that explodes when it is shot. If the bullet sends a message, what has to change on the bullet?",
    opts:["It needs another Branch, to check for a barrel", "It needs a list of everything it can hit", "Nothing at all"], right:2,
    after:"Nothing. The bullet only says \"take a hit\". The barrel brings its own reply, and the bullet never finds out what it was."},
  task:"In the top half, send Take hit to anything that can answer it. In the lower half, finish the zombie's reply.",
  region:{r:3, span:2, title:"How each object replies to Take hit"},
  nodes:[
    Object.assign(event("hit", "Bullet hits something", 1, 1), {outs:[OUT, P("other","ref","Object that was hit")]}),
    {id:"can", title:"Can it take a hit?", does:"True if the object has a reply", kind:"getp", help:"iface", c:1, r:2, ins:[P("o","ref","Object")], outs:[P("v","bool","Answer")], from:read => !!read("o").reply, say:v => `Can it take a hit? The answer is ${v}.`},
    branch("br", "Branch", 2, 1), value("dmg", "25", "int", 25, 2, 2),
    {id:"send", title:"Send Take hit", does:"The object decides what to do", kind:"message", help:"iface", c:3, r:1, ins:[IN, P("t","ref","Target"), P("amt","int","Amount")], outs:[]},
    action("spark", "Make sparks", "The bullet bounces off", 4, 1, s => { s.did = "Sparks"; return "Sparks fly. The bullet bounces off."; }),
    ...[["crate", "Crate: Take hit", "Runs on a crate", 1, 3, [OUT]], ["barrel", "Barrel: Take hit", "Runs on a barrel", 3, 3, [OUT]], ["zombie", "Zombie: Take hit", "Runs on a zombie", 1, 4, [OUT, P("amt","int","Amount")]]].map(([id, title, does, c, r, outs]) => ({id, title, does, kind:"entry", help:"iface", c, r, ins:[], outs})),
    action("brk", "Break apart", "The crate is gone", 2, 3, s => { s.did = "Broken"; return "The crate breaks apart."; }),
    action("boom", "Explode", "Takes the barrel with it", 4, 3, s => { s.did = "Exploded"; return "The barrel explodes."; }),
    action("low", "Lower HP", "HP = HP \u2212 Amount", 2, 4, (s, read) => { const n = read("n"); s.hp = Math.max(0, s.hp - n); s.did = "Hurt"; return `The zombie's HP is now ${show(s.hp)}.`; }, {ins:[IN, P("n","int","Amount")]})
  ],
  start:["hit.out>br.in", "br.f>spark.in", "crate.out>brk.in", "barrel.out>boom.in"],
  vars:[["other","Object that was hit","ref"],["hp","Zombie HP","int"],["did","Result","string"]],
  cases:[["Crate","crate","The crate breaks","Broken",100],["Zombie","zombie","The zombie loses 25 HP","Hurt",75],["Wall",null,"The wall makes sparks","Sparks",100],["Barrel","barrel","The barrel explodes","Exploded",100]].map(([name, reply, label, want, hp]) => ({
    label, init:{other:{kind:"actor", label:name, reply}, hp:100, did:""}, events:["hit"], goal:(s, r) => {
      const ran = id => r.visited.includes(id), who = "The " + name.toLowerCase();
      if (!ran("br")) return {at:"hit", why:"The bullet hit something, but the signal went nowhere."};
      if (!reply) return s.did === want ? null : {at:ran("send") ? "send" : "br.f", why:ran("send") ? "Take hit was sent to a wall, which has no reply. In a real game nothing would happen. Check first, and make sparks if the answer is false." : "A wall cannot take a hit, so the bullet should make sparks."};
      if (s.did === "Sparks") return {at:"br", why:`${who} can take a hit, but the bullet bounced off. Condition was false. Look at what the Branch is asking, and about which object.`};
      if (!ran("send")) return {at:"br.t", why:`${who} can take a hit, but nobody sent it the message. True should lead to Send Take hit.`};
      if (!s.did) return {at:reply, why:`${who} got the message and did nothing. Its reply starts at ${name}: Take hit, and that has to lead somewhere.`};
      if (s.did !== want) return {at:reply, why:`${who} was hit, and the result was "${s.did}". Each object should give its own reply.`};
      if (s.hp !== 100 && r.seen["zombie.amt"] === undefined) return {at:"low.n", why:"The zombie lost 25 HP, but that number was wired straight in. A stronger bullet would still take 25. Use the Amount that came with the message."};
      if (s.hp !== hp) return {at:"low.n", why:`The zombie should have ${hp} HP left, but it has ${show(s.hp)}. Use the Amount that came with the message.`};
    }})),
  scene:s => { const o = s.other.label, x = 200; return floor + '<path d="M40 88h26l8 6-8 6H40z" fill="var(--gold)" stroke="var(--ink)" stroke-width="2"/><path d="M14 90h18M10 98h20" stroke="var(--muted)" stroke-width="3"/>'
    + (o === "Crate" ? (s.did === "Broken" ? `<g fill="var(--wood)" stroke="var(--ink)" stroke-width="3"><path d="M${x - 10} 116l8-18 14 4 4 14zM${x + 30} 116l4-24 16 8 2 16z"/></g>` : `<g fill="var(--wood)" stroke="var(--ink)" stroke-width="3"><path d="M${x} 68h48v48h-48z"/><path d="M${x} 68l48 48M${x + 48} 68l-48 48"/></g>`)
      : o === "Barrel" ? (s.did === "Exploded" ? `<path d="M${x + 24} 30l10 24 24-10-8 24 24 10-26 10 8 26-22-14-16 22-6-26-26 6 14-22-22-16 26-4-4-26z" fill="var(--fire)" stroke="var(--ink)" stroke-width="3"/>` : `<rect x="${x + 4}" y="64" width="40" height="52" rx="7" fill="var(--fire)" stroke="var(--ink)" stroke-width="3"/><path d="M${x + 4} 80h40M${x + 4} 100h40" stroke="var(--ink)" stroke-width="3"/>`)
      : o === "Wall" ? `<path d="M${x} 30h30v86h-30z" fill="var(--muted)" stroke="var(--ink)" stroke-width="3"/><path d="M${x} 52h30M${x} 74h30M${x} 96h30" stroke="var(--ink)" stroke-width="2"/>` + (s.did === "Sparks" ? `<path d="M${x - 6} 94l-22-16M${x - 6} 94l-28 0M${x - 6} 94l-20 14" stroke="var(--gold)" stroke-width="4"/>` : "")
      : `<path d="M${x} 116q-2-52 22-52t22 52z" fill="var(--float)" stroke="var(--ink)" stroke-width="3"/><circle cx="${x + 13}" cy="86" r="3.500" fill="var(--card)"/>` + bar(x - 20, 40, 84, s.hp)) + txt(20, 28, s.did || o, "start"); },
  hints:["The bullet has a reference to whatever it hit. Two different blocks need to know which object that is.",
    "Ask first, then send. The message carries an Amount, and it comes out again at the other end, in the zombie's reply.",
    "Wire Object that was hit to Can it take a hit?, and to Target on Send Take hit. Wire Answer to Condition, True to Send Take hit, and 25 to Amount. In the zombie's reply, wire both pins on to Lower HP."],
  par:"An interface is a promise: \"I know what to do when I take a hit\". Any class can make that promise, and each keeps it in its own way.",
  rows:[
    [["Blueprint Interface: BPI_Damageable", [["int","Take Hit, input: Amount"]]], "public interface IDamageable\n{\n    void TakeHit(int amount);\n}"],
    [["Does Object Implement Interface, then Branch", [["ref","Test Object: Other Actor"]]], "if (other.TryGetComponent(out IDamageable target))"],
    [["Take Hit (Message)", [["exec","From True"],["ref","Target: Other Actor"],["int","Amount: 25"]]], "    target.TakeHit(25);\nelse\n    MakeSparks();"],
    [["Event Take Hit, in BP_Crate", [["exec","To Break Apart"]]], "public class Crate : MonoBehaviour, IDamageable\n{\n    public void TakeHit(int amount) { BreakApart(); }\n}"],
    [["Event Take Hit, in BP_Zombie", [["int","Amount, to Lower HP"]]], "public class Zombie : MonoBehaviour, IDamageable\n{\n    public void TakeHit(int amount) { hp -= amount; }\n}"]],
  just:["Why is it better for the bullet not to know what it hit?", "You could start with: If a teammate adds a new object…"],
  reflect:["Name another message that many different objects could answer in their own way.", "You could start with: When the player presses E on something…"]
},
{
  title:"Sound the alarm", concept:"Event dispatchers", cols:4, gap:36, pace:750,
  brief:"A camera and a laser can both raise the alarm. The lights and the gate should both react. Neither the camera nor the laser should need to know what is out there.",
  predict:{q:"Ten things in the level must react when the alarm goes off. Who should keep the list of all ten?",
    opts:["The camera that spots the player", "The alarm, because each thing signs up with it", "The player"], right:1,
    after:"Each thing tells the alarm that it wants to hear about it. The camera only raises the alarm. Add an eleventh thing, and the camera never changes."},
  task:"Sign up the lights and the gate when the game starts. Then let the camera and the laser both call On alarm.",
  region:{r:3, span:1, title:"What each listener does when it hears On alarm"},
  nodes:[
    event("start", "Game starts", 1, 1), event("cam", "Camera spots the player", 3, 1), event("laser", "Player touches the laser", 3, 2),
    ...[["b1", "Bind the lights", "lights", 1, 2, "The lights are now listening for On alarm."], ["b2", "Bind the gate", "gate", 2, 2, "The gate is now listening for On alarm."]].map(([id, t, who, c, r, msg]) => action(id, t, "It starts to listen for On alarm", c, r, s => { if (!s.on.includes(who)) s.on.push(who); return msg; }, {outs:[OUT], help:"dispatch"})),
    {id:"cast", title:"Call On alarm", does:"Tells everything that is listening", kind:"cast", help:"dispatch", c:4, r:1, ins:[IN], outs:[], list:s => s.on},
    ...[["lights", "Lights hear On alarm", 1], ["gate", "Gate hears On alarm", 3]].map(([id, title, c]) => ({id, title, does:"Runs when the alarm is called", kind:"entry", help:"dispatch", c, r:3, ins:[], outs:[OUT]})),
    action("flash", "Flash red", "Every light in the building", 2, 3, s => { s.red = true; return "The lights flash red."; }),
    action("shut", "Close the gate", "No way out", 4, 3, s => { s.shut = true; return "The gate slams shut."; })
  ],
  start:["start.out>b1.in", "cam.out>flash.in"],
  vars:[["red","Lights are red","bool"],["shut","Gate is closed","bool"],["on","Listening","refs"]],
  cases:[["All quiet: nothing happens",["start"]],["The camera sees the player: both react",["start","cam"]],["The player touches the laser: both react",["start","laser"]]].map(([label, events], k) => ({
    label, init:{red:false, shut:false, on:[]}, events, goal:(s, r) => {
      const ran = id => r.visited.includes(id), by = k === 1 ? "The camera" : "The laser", ev = k === 1 ? "cam" : "laser";
      if (!k) return s.red || s.shut ? {at:"start", why:"Nobody raised the alarm, and things are already reacting. When the game starts, only sign up the listeners."} : null;
      if (s.red && s.shut) return;
      if (!ran("cast")) return s.red || s.shut ? {at:ev, why:`${by} told one thing directly, so the ${s.red ? "gate" : "lights"} never found out. ${by} can only send its signal to one block. Make that block Call On alarm.`} : {at:ev, why:`${by} noticed the player, but nobody raised the alarm. Its signal should go to Call On alarm.`};
      const [who, id, b] = !s.red ? ["lights", "lights", "b1"] : ["gate", "gate", "b2"], are = who === "lights" ? "were" : "was";
      return !s.on.includes(id) ? {at:b, why:`The alarm was called, but the ${who} ${are} not listening. Sign up the ${who} when the game starts, before anything can go wrong.`} : {at:id, why:`The ${who} heard the alarm and did nothing. Wire what should happen on to that event.`};
    }})),
  scene:s => floor + `<path d="M20 20h30l10 10-10 10H20z" fill="var(--ink)"/><circle cx="56" cy="30" r="4" fill="var(--fire)"/>` + guy(92, 70) + [150, 190].map(x => `<path d="M${x} 14h24l-4 16h-16z" fill="${s.red ? "var(--fire)" : "var(--card)"}" stroke="var(--ink)" stroke-width="2.500"/>` + (s.red ? `<path d="M${x + 2} 30l-12 40h44l-12-40z" fill="var(--fire)" fill-opacity=".25"/>` : "")).join("") + `<g stroke="var(--ink)" stroke-width="3" fill="none"><path d="M232 40h54v76h-54z"/>${s.shut ? '<path d="M243 40v76M254 40v76M265 40v76M276 40v76M232 78h54"/>' : '<path d="M243 40v14M254 40v14M265 40v14M276 40v14"/>'}</g>`,
  hints:["The camera is wired straight to the lights. One signal cannot also reach the gate, and the laser would need the same again.",
    "There are three jobs. When the game starts, the listeners sign up. When something happens, the alarm is called. When a listener hears it, it reacts.",
    "Wire Bind the lights to Bind the gate. Wire the camera and the laser to Call On alarm. Then wire Lights hear On alarm to Flash red, and Gate hears On alarm to Close the gate."],
  par:"Unreal calls this an Event Dispatcher, and C# calls it an event. It is how health bars, sounds and achievements find out that something happened, without the player script knowing about any of them.",
  rows:[
    [["Event Dispatcher: On Alarm", [["exec","Added in the My Blueprint panel"]]], "public event Action OnAlarm;"],
    [["Event BeginPlay, then Bind Event to On Alarm", [["ref","Target: the alarm"],["exec","Event: Flash Red"]]], "void OnEnable()\n{\n    alarm.OnAlarm += FlashRed;\n}"],
    [["Call On Alarm", [["exec","From the camera or the laser"]]], "OnAlarm?.Invoke();"],
    [["Custom Event: Flash Red", [["exec","Runs when On Alarm is called"]]], "void FlashRed()\n{\n    lights.color = Color.red;\n}"],
    [["Unbind Event from On Alarm", [["ref","Target: the alarm"]]], "void OnDisable()\n{\n    alarm.OnAlarm -= FlashRed;\n}"]],
  just:["Why should the camera not know about the lights and the gate?", "You could start with: If the level designer adds a siren…"],
  reflect:["Something happens in your game, and three other things should notice. What is it, and what are they?", "You could start with: When the player dies…"]
},
{
  title:"Beat your best", concept:"Saving data", cols:4, gap:36, pace:750,
  brief:"The game should remember the player's best score, even after it has been closed. Save it when it is beaten, and load it when the game starts.",
  predict:{q:"The player scores 80, closes the game, and opens it again tomorrow. What does the Score variable hold?",
    opts:["80", "Its starting value, 0", "Nothing, so the game crashes"], right:1,
    after:"It is back to 0. Variables live in memory, and memory is cleared when a game closes. To keep a value, write it to a file."},
  task:"When the game is over, save a new best. When the game starts, load it, but only if there is a save file.",
  nodes:[
    event("start", "Game starts", 1, 1),
    {id:"has", title:"Is there a save file?", does:"False the very first time", kind:"getp", help:"savefile", c:1, r:2, ins:[], outs:[P("v","bool","Answer")], from:(read, halt, s) => s.disk != null, say:v => `Is there a save file? The answer is ${v}.`},
    branch("b1", "Branch", 2, 1),
    action("load", "Load Best", "Best = the number in the file", 3, 1, (s, read, x) => { if (s.disk == null) x.halt("", "There is no save file to load. This is the first time anybody has played, so the game would stop here with an error. Check that the file is there first."); s.best = s.disk; return `Best is now ${show(s.best)}, from the save file.`; }, {help:"savefile"}),
    event("over", "Game over", 1, 3), get("score", "Score", "int", "score", 1, 4), get("best", "Best", "int", "best", 2, 4),
    {id:"cmp", title:"Compare", kind:"cmp", two:true, c:3, r:4, ops:OPS, ins:[P("a","int","First"), P("b","int","Second")], outs:[P("v","bool","Answer")]},
    branch("b2", "Is it a new best?", 2, 3),
    action("set", "Set Best", "Best = new value", 3, 3, (s, read) => { s.best = read("n"); return `Best is now ${show(s.best)}.`; }, {ins:[IN, P("n","int","New value")], outs:[OUT]}),
    action("save", "Save Best", "Writes Best to the save file", 4, 3, s => { s.disk = s.best; return `The save file now holds ${show(s.disk)}.`; }, {help:"savefile"})
  ],
  start:["over.out>b2.in", "score.v>cmp.a", "best.v>cmp.b", "score.v>set.n", "b2.t>set.in"],
  vars:[["score","Score","int"],["best","Best","int"],["disk","Save file","int"]],
  cases:[["The first game ever: 30 is saved",null,30,30],["80 beats a best of 50",50,80,80],["20 does not beat a best of 50",50,20,50]].map(([label, disk, score, want]) => ({
    label, init:{score:0, best:0, disk}, events:["start",{set:{score}, say:`The player scores ${score}.`},"over",{set:{score:0, best:0}, say:"The player closes the game and opens it again. Everything in memory is gone."},"start"], goal:(s, r) => {
      const ran = id => r.visited.includes(id);
      if (s.best === want && s.disk === want) return;
      if (s.disk === want) return {at:ran("b1") ? "b1.t" : "start", why:`The save file holds ${want}, but after a restart the game says that the best is ${show(s.best)}. Nobody read the file when the game started.`};
      if (!ran("b2")) return {at:"over", why:"The game ended, but the score was never checked against the best."};
      if (disk === want) return {at:s.disk < want && !ran("load") ? "start" : "cmp", why:`${score} replaced a best of ${want}. ${ran("load") ? "Read your Compare out loud. Is it asking whether Score beats Best?" : "The game never loaded the old best, so it thought that Best was 0."}`};
      if (!ran("set")) return {at:"cmp", why:`${score} is a new best, but the answer was false. Check what your Compare is asking.`};
      return {at:"set.out", why:`Best was set to ${want}, and then the player closed the game. It was only in memory, so it has gone. Save it straight after you set it.`};
    }})),
  scene:s => floor + '<rect x="26" y="22" width="112" height="72" rx="6" fill="var(--log)" stroke="var(--ink)" stroke-width="3"/><path d="M70 94h24v22H70z" fill="var(--ink)"/>' + `<text x="82" y="54" text-anchor="middle" style="fill:#fff">Score ${show(s.score)}</text><text x="82" y="78" text-anchor="middle" style="fill:#fff">Best ${show(s.best)}</text>` + `<path d="M190 30h62l14 14v58h-76z" fill="${s.disk == null ? "none" : "var(--hero)"}" stroke="var(--ink)" stroke-width="3" ${s.disk == null ? 'stroke-dasharray="6 5"' : ""}/>` + (s.disk == null ? txt(228, 72, "No file") : `<rect x="202" y="30" width="38" height="22" fill="var(--card)" stroke="var(--ink)" stroke-width="2"/><rect x="200" y="66" width="56" height="30" fill="var(--card)" stroke="var(--ink)" stroke-width="2"/>` + txt(228, 87, show(s.disk))) + txt(228, 22, "Save file"),
  hints:["Watch the save file on the right. Does anything ever write to it, or read from it?",
    "Saving and loading are two separate jobs, at two separate times. The very first time, there is nothing to load yet.",
    "Choose \"greater than\" and wire Answer to Is it a new best? Wire Set Best to Save Best. Then wire Game starts to the first Branch, with Is there a save file? as its Condition, and True to Load Best."],
  par:"Unreal keeps saves in a SaveGame object. Unity has PlayerPrefs for small values such as this one, and games with a lot to store write a file of their own.",
  rows:[
    [["Event BeginPlay: Does Save Game Exist, then Branch", [["string","Slot Name: \"Best\""]]], "void Start()\n{\n    if (PlayerPrefs.HasKey(\"Best\"))"],
    [["Load Game from Slot, then Set Best", [["exec","From True"],["string","Slot Name: \"Best\""]]], "        best = PlayerPrefs.GetInt(\"Best\");\n}"],
    [["Game Over: Branch", [["bool","Condition: Score > Best"]]], "void GameOver()\n{\n    if (score > best)\n    {"],
    [["Set Best, on the save object too", [["int","Score"]]], "        best = score;\n        PlayerPrefs.SetInt(\"Best\", best);"],
    [["Save Game to Slot", [["string","Slot Name: \"Best\""]]], "        PlayerPrefs.Save();\n    }\n}"]],
  just:["Why does the game check for a save file before it loads one?", "You could start with: The first time somebody plays…"],
  reflect:["What would your own game need to save, and when should it save it?", "You could start with: At each checkpoint…"]
}];
const CORE = 8, CH1 = 10;   // My Game opens after CORE levels. Chapter 1 is the first CH1 levels
const CHAPTERS = [{name:"Rules", from:0, to:CH1, is:"One rule at a time: what starts it, what it checks and what it changes."}, {name:"Systems", from:CH1, to:LEVELS.length, is:"Several rules that work together. This is how weapons, enemies and saved games are built."}];
const chapterOf = i => i < CH1 ? 0 : 1;

