"use strict";
// Data types, the pictures, and the 28 levels (LEVELS).
/* ---------- Data types: one colour, one shape, one name everywhere ---------- */
const TYPES = {
  exec:  {name:"Event flow", is:"a signal that says \"do this now\"", eg:"The player pressed jump, so do the next thing.", svg:'<path d="M3 3h8l7 7-7 7H3z"/>'},
  bool:  {name:"Boolean", is:"true or false", eg:"Is the door open? true or false", svg:'<path d="M10 1l9 9-9 9-9-9z"/>'},
  int:   {name:"Integer", is:"a whole number", eg:"How many bullets are left? 6", svg:'<path d="M3 3h14v14H3z"/>'},
  float: {name:"Float", is:"a number with a decimal point", eg:"How fast does the player move? 4.5", svg:'<circle cx="10" cy="10" r="8"/>'},
  string:{name:"String", is:"text, written in quotes", eg:"What is the player called? \"Nova\"", svg:'<rect x="0" y="5" width="20" height="10" rx="5"/>'},
  ref:   {name:"Object reference", is:"a link to an object or one of its components", eg:"Which door did the player touch? That one.", svg:'<path d="M5 2h10l5 8-5 8H5l-5-8z"/>'},
  list:  {name:"String list", is:"a list of text values", eg:"", svg:'<path d="M2 2h6v6H2zM12 2h6v6h-6zM2 12h6v6H2zM12 12h6v6h-6z"/>'},
  ints:  {name:"Integer list", is:"a list of whole numbers", eg:"", svg:'<path d="M2 2h6v6H2zM12 2h6v6h-6zM2 12h6v6H2zM12 12h6v6h-6z"/>'},
  refs:  {name:"Object list", is:"a list of links to objects", eg:"", svg:'<path d="M2 2h6v6H2zM12 2h6v6h-6zM2 12h6v6H2zM12 12h6v6h-6z"/>'},
  vec:   {name:"Vector", is:"an X and a Y that belong together", eg:"Which way is the target? X 8, Y 0", svg:'<path d="M10 2l9 16H1z"/>'},
  enum:  {name:"Enum", is:"one choice from a fixed list", eg:"What is the guard doing? Patrol", svg:'<path d="M2 2h16v6H2zM2 12h16v6H2z"/>'}
};
/* What one item of each kind of list is, and the other way round. */
const ELEM = {ints:"int", list:"string", refs:"ref"}, LISTOF = {int:"ints", string:"list", ref:"refs"}, isList = t => t in ELEM, anType = t => (/^[IOE]/.test(TYPES[t].name) ? "an " : "a ") + TYPES[t].name;
/* Unreal calls a list an array. The My Game editor does too, and the levels say list. */
const listWords = arrays => Object.entries({ints:"Integer", list:"String", refs:"Object"}).forEach(([k, w]) => TYPES[k].name = `${w} ${arrays ? "array" : "list"}`);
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
    {from:"br.t", done:w => w.some(x => x.startsWith("br.t>")), text:"True means the player has the key. Wire the True pin to the node that should run.", next:"Which node should run when the player has the key?"},
    {from:"br.f", done:w => w.some(x => x.startsWith("br.f>")), text:"Now the other route. Wire False to what should happen without a key.", next:"Which node should run without a key?"}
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
    "The Compare node turns a number into true or false. The Branch can only use that Boolean, not the number itself. The Maths node works out what is left after a shot.",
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
    after:"The check read HP before it changed. Every node uses the state as it is at that moment, not as it will be later."},
  task:"Press Play to watch the bug happen. Then change the wires so the nodes run in the right order.",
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
  hints:["Step through one node at a time. What is HP at the moment the KO check runs?",
    "Nodes do not look ahead. Change the state first, tidy it up second, and only then make decisions about it.",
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
  task:"Finish the loop. Think about which nodes run for every item, and which runs once at the end.",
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
    yes:"You changed the bag and never touched the nodes. Capitals count too: \"gem\" and \"Gem\" are different text to a computer."},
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
  task:"Build the whole chain yourself. You will not need every node.",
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
      if (r.ends.includes("over.out")) return {at:"over", why:"The player walked over the medkit and this event fired, but nothing is wired to it. No other node heard about it."};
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
  just:["Talk through your chain. Why is each node where it is?", "You could start with: The overlap event starts it because…"],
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
  task:"Find the Health component on whatever touched the trap, check it is there, then use it. One node is not needed.",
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
    "Amount comes in at the top, on each Call node. Inside the function it comes back out of the Take damage node, and that is the value Lower HP needs.",
    "Wire 10 and 40 to the two Amount pins, and Player steps in lava to its Call node. Inside the function, wire Amount to Amount on Lower HP, Lower HP to KO check, and True to Show KO screen."],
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
    "Think of a gate. Close it, wait, then open it. Each of those is one node, and the order matters.",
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
    ...[["s1", 2], ["s2", 4]].map(([id, r]) => action(id, "Set State", "Takes effect on the next frame", 4, r, (s, read, x) => { if (!x.opt) x.halt("", "Choose a state from the menu on this node."); s.state = {label:x.opt}; return `State is now ${x.opt}.`; }, {ops:{Patrol:"Patrol", Chase:"Chase"}, plain:true, help:"enum"}))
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
  hints:["The bullet has a reference to whatever it hit. Two different nodes need to know which object that is.",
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
      if (!ran("cast")) return s.red || s.shut ? {at:ev, why:`${by} told one thing directly, so the ${s.red ? "gate" : "lights"} never found out. ${by} can only send its signal to one node. Make that node Call On alarm.`} : {at:ev, why:`${by} noticed the player, but nobody raised the alarm. Its signal should go to Call On alarm.`};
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
},
/* ---------- Chapter 3: Extend. Ideas that learners can take straight into My Game, in any order. ---------- */
{
  title:"The backpack", concept:"Changing a list", cols:4, gap:40, pace:750,
  brief:"The player finds things and carries them in a backpack. A locked gate should open if there is a Key in there, and each Key should only work once.",
  predict:{q:"The backpack holds Key, Torch, Key. The player uses one Key at a gate. What is left?",
    opts:["Torch", "Torch, Key", "Nothing"], right:1,
    after:"Torch, Key. Take out of removes the first match and stops there. Everything after it moves up one place."},
  task:"Put each item in the backpack as it is found. At the gate, look for a Key. If there is one, open the gate and use the Key up.",
  nodes:[
    Object.assign(event("find", "Player finds something", 1, 1), {outs:[OUT, P("it","string","Item")]}),
    action("put", "Add to Backpack", "Goes on the end of the list", 2, 1, (s, read) => { const x = read("x"); s.bag.push(x); return `${x} is in the backpack.`; }, {ins:[IN, P("x","string","Item")], help:"change"}),
    event("gate", "Player touches the gate", 1, 2), get("bag", "Backpack", "list", "bag", 1, 3), value("key", "\"Key\"", "string", "Key", 1, 4),
    {id:"has", title:"Is it in the list?", does:"True if the item is there", kind:"getp", help:"change", c:2, r:3, ins:[P("l","list","List"), P("x","string","Item")], outs:[P("v","bool","Answer")], from:read => read("l").includes(read("x")), say:v => `Is it in the list? The answer is ${v}.`},
    branch("br", "Branch", 2, 2),
    action("open", "Open gate", "The way is clear", 3, 2, s => { s.open = true; s.gates++; return "The gate swings open."; }, {outs:[OUT]}),
    action("cut", "Take out of Backpack", "Removes the first match", 4, 2, (s, read) => { const x = read("x"), i = s.bag.indexOf(x); if (i < 0) return `There is no ${x} to take out.`; s.bag.splice(i, 1); return `One ${x} is gone from the backpack.`; }, {ins:[IN, P("x","string","Item")], help:"change"}),
    action("say", "Say \"It is locked\"", "The gate stays shut", 3, 3, s => { s.said = "It is locked"; return "It is locked."; })
  ],
  start:["find.out>put.in", "gate.out>br.in", "br.f>say.in", "bag.v>has.l"],
  vars:[["bag","Backpack","list"],["it","Item found","string"],["gates","Gates opened","int"]],
  cases:[["A Torch does not open the gate",["Torch"],1,0,["Torch"]],["Torch, Key and Rope: the gate opens",["Torch","Key","Rope"],1,1,["Torch","Rope"]],["One Key, two gates: the second stays shut",["Key"],2,1,[]]].map(([label, found, tries, want, left]) => ({
    label, init:{bag:[], it:found[0], open:false, gates:0, said:""},
    events:found.flatMap((it, i) => i ? [{set:{it}, say:`The player finds a ${it}.`}, "find"] : ["find"]).concat(Array.from({length:tries}, (_, i) => i ? [{set:{open:false, said:""}, say:"The player walks on to a second gate."}, "gate"] : ["gate"]).flat()),
    goal:(s, r) => {
      const ran = id => r.visited.includes(id), held = found.length - (want ? 1 : 0);
      if (!ran("put")) return {at:"find", why:"The player found something, but it never went into the backpack. The signal has to reach Add to Backpack."};
      if (!ran("br")) return {at:"gate", why:"The player touched the gate and nothing happened."};
      if (s.gates < want) return ran("br") && r.vals.br ? {at:"br.t", why:"There was a Key in the backpack, but nothing opened the gate. True should lead to Open gate."} : {at:"has.x", why:"There was a Key in the backpack, and the gate stayed shut. Which item did you look for?"};
      if (s.gates > want) return want ? {at:"open.out", why:"One Key opened two gates. The first gate has to use it up, so take it out of the backpack after the gate opens."} : {at:"br", why:"The gate opened for a player with no Key. Condition has to ask whether a Key is in the list."};
      if (s.bag.length > held) return {at:"open.out", why:"The gate opened, but the Key is still in the backpack. It would open every gate in the game."};
      if (s.bag.join() !== left.join()) return {at:"cut.x", why:`The backpack should hold ${left.join(" and ") || "nothing"}, but it holds ${s.bag.join(" and ") || "nothing"}. Check which item was taken out.`};
      if (!want && !s.said) return {at:"br.f", why:"The gate stayed shut and nobody told the player why. False should lead to Say \"It is locked\"."};
    }})),
  scene:s => floor + `<rect x="12" y="14" width="176" height="44" rx="8" fill="var(--card)" stroke="var(--wood)" stroke-width="4"/>` + (s.bag.length ? s.bag.slice(0, 4).map((b, i) => `<rect x="${19 + i * 41}" y="21" width="38" height="30" rx="4" fill="${b === "Key" ? "var(--signal)" : "var(--card)"}" stroke="var(--ink)" stroke-width="2"/>` + txt(38 + i * 41, 41, b.slice(0, 5), "", b === "Key")).join("") : txt(100, 41, "Empty backpack")) + guy(s.open ? 170 : 120, 70) + (s.open ? '<path d="M230 26v90M230 26l22 9v90l-22-9" fill="var(--wood)" stroke="var(--ink)" stroke-width="3"/>' : '<path d="M224 26h52v90h-52z" fill="var(--wood)" stroke="var(--ink)" stroke-width="3"/><circle cx="234" cy="74" r="4" fill="var(--gold)"/>') + (s.said ? txt(212, 92, "Locked", "end") : ""),
  exp:{q:"There are three gates in a row. Fill the backpack yourself, with commas between the items, so that the player gets through all three.", events:["gate",{set:{open:false, said:""}, say:"The second gate."},"gate",{set:{open:false, said:""}, say:"The third gate."},"gate"], fields:[["bag","Backpack"]], hit:s => s.gates === 3, tell:s => `The player opened ${s.gates} of 3 gates.`,
    yes:"A list can hold the same thing more than once. Three Keys open three gates, because each gate takes out only one."},
  hints:["The event Player finds something has a second pin. It says what was found.",
    "The gate needs a question: is \"Key\" in the Backpack list? That answer belongs on the Branch.",
    "Wire Item to Item on Add to Backpack. Wire \"Key\" to Item on Is it in the list?, and its Answer to Condition. True goes to Open gate, then to Take out of Backpack, which also needs \"Key\"."],
  par:"Add, check, take out. Those three run inventories, quest lists, guest lists and spell books. It is the same pattern with different names in the list.",
  rows:[
    [["Array variable: Backpack", [["list","String, Array"]]], "public List<string> backpack = new List<string>();"],
    [["Add", [["list","Target Array: Backpack"],["string","New Item: Item"]]], "backpack.Add(item);"],
    [["Contains Item, then Branch", [["list","Target Array: Backpack"],["string","Item to Find: Key"]]], "if (backpack.Contains(\"Key\"))\n{"],
    [["Open Gate", [["exec","From True"]]], "    OpenGate();"],
    [["Find Item, then Remove Index", [["list","Target Array: Backpack"],["string","Item to Find: Key"]]], "    backpack.Remove(\"Key\");\n}"]],
  just:["Why is a list better here than a Boolean called Has key?", "You could start with: If the player finds two keys…"],
  reflect:["What could the player collect in your own game, and what would check for it?", "You could start with: A door could look for…"]
},
{
  title:"Somewhere new", concept:"Random choices from a list", cols:3, gap:44, pace:800,
  brief:"The exit should drop the player into a random room. Sometimes it picks the room they are already in, so it looks as if the exit is broken.",
  predict:{q:"There are 4 rooms and the exit picks any of them. How often will it pick the room the player is already in?",
    opts:["Never, because random means different", "About 1 time in 4", "Every other time"], right:1,
    after:"About 1 time in 4. Random does not mean different. If one answer makes no sense, take it out before you choose."},
  task:"Make a list without the room the player is in. Then pick a random room from that.",
  nodes:[
    event("exit", "Player touches the exit", 1, 1), get("rooms", "All rooms", "ints", "rooms", 1, 2), get("here", "Room now", "int", "here", 1, 3),
    {id:"but", title:"List without", does:"A copy with one item left out", kind:"getp", help:"pick", c:2, r:3, ins:[P("l","ints","List"), P("x","int","Leave out")], outs:[P("v","ints","Shorter list")], from:read => { const x = read("x"); return read("l").filter(n => n !== x); }, say:v => `That leaves ${v.join(", ") || "nothing"}.`},
    {id:"rnd", title:"Random item", does:"Picks one, by chance", kind:"getp", help:"pick", c:2, r:2, ins:[P("l","ints","List")], outs:[P("v","int","Item")], from:(read, halt, st) => { const l = read("l"); if (!l.length) halt("l", "The list is empty, so there is nothing to pick. A real game would stop here with an error."); st.from = l; return l[Math.floor(st.roll * l.length)]; }, say:v => `Random item picked room ${v}.`},
    action("go", "Go to room", "Loads that room", 3, 1, (s, read) => { const n = read("n"); s.was = s.here; s.here = n; s.trips++; return `The player is now in room ${n}.`; }, {ins:[IN, P("n","int","Room number")], help:"room"})
  ],
  start:["exit.out>go.in", "rooms.v>rnd.l", "rnd.v>go.n"],
  vars:[["rooms","All rooms","ints"],["here","Room now","int"],["was","Room before","int"]],
  cases:[["Leaving room 3",3,.6],["Leaving room 1",1,0],["Leaving room 4",4,.99]].map(([label, here, roll]) => ({
    label, init:{rooms:[1,2,3,4], here, was:0, roll, trips:0, from:[]}, events:["exit"], goal:(s, r) => {
      if (!s.trips) return {at:"exit", why:"The player touched the exit and stayed where they were. The signal has to reach Go to room."};
      if (r.vals.rnd === undefined) return {at:"go.n", why:`The player went to room ${s.here}, but nothing was picked at random. Go to room should get its number from Random item.`};
      if (s.from.includes(here)) return {at:"rnd.l", why:`Room ${here} was still in the list that Random item chose from. ${s.here === here ? "This time it came up, so the player went through the exit and arrived where they started." : "It did not come up this time, but it will."} Leave it out before you pick.`};
      if (s.from.length !== 3) return {at:"but", why:`Random item had ${s.from.length} ${s.from.length === 1 ? "room" : "rooms"} to choose from. It should have had 3: every room apart from room ${here}.`};
    }})),
  scene:s => floor + s.rooms.slice(0, 6).map((n, i) => { const w = Math.min(68, 276 / s.rooms.length), x = 150 - s.rooms.slice(0, 6).length * w / 2 + i * w, on = n === s.here; return `<path d="M${x + 4} 116V50q0-8 8-8h${w - 24}q8 0 8 8v66z" fill="${on ? "var(--signal)" : n === s.was ? "var(--line)" : "var(--card)"}" stroke="var(--ink)" stroke-width="2.500"/>` + txt(x + w / 2, 68, String(n), "", on) + (on ? `<g transform="translate(${x + w / 2 - 9} 76) scale(.7)">${guy(0, 10)}</g>` : ""); }).join("") + txt(150, 24, s.trips ? `Room ${s.was} to room ${s.here}` : `The player is in room ${s.here}`),
  exp:{q:"Write your own list of rooms, with commas between them, and choose where the player starts. Make a list where the exit always leads to room 2.", fields:[["rooms","All rooms"],["here","Room now",1,9]], hit:s => s.here === 2 && s.from.length > 0 && s.from.every(n => n === 2), tell:s => `Random item chose from ${s.from.join(", ")}, and picked room ${s.here}.`,
    yes:"If only one kind of thing is left in the list, chance has no say. You can also put a room in more than once: 2, 2, 2, 3 leads to room 2 about three times in four. Treasure chests use that to make some rewards rare."},
  hints:["Random item can only pick from what you give it. Which room should not be in there?",
    "List without needs two things: the whole list, and the one item to leave out.",
    "Wire All rooms to List on List without, and Room now to Leave out. Then wire Shorter list to List on Random item."],
  par:"Shrink the list first, then pick. It works for the next song, the next question in a quiz, or the next attack of a boss.",
  rows:[
    [["Integer array: Rooms", [["ints","1, 2, 3, 4"]]], "List<int> rooms = new List<int> { 1, 2, 3, 4 };"],
    [["Remove Item", [["ints","Target Array: a copy of Rooms"],["int","Item: Current Room"]]], "rooms.Remove(currentRoom);"],
    [["Random Array Item", [["ints","Target Array: the shorter copy"]]], "int next = rooms[Random.Range(0, rooms.Count)];"],
    [["Open Level (by Name)", [["string","Append: Room and Out Item"]]], "SceneManager.LoadScene(\"Room\" + next);"]],
  just:["Why leave the room out first, and not just pick again if it comes up?", "You could start with: Picking again could…"],
  reflect:["What else in your game could be chosen by chance, and what should never come up?", "You could start with: The next enemy could be…"]
},
{
  title:"The vault", concept:"And, Or, Not", cols:4, gap:40, pace:700,
  brief:"The vault opens when the player has both keys and the alarm is off. There is also a master card, which opens it whatever else is going on.",
  predict:{q:"The rule says: red key and blue key. The player has the red key only. What is the answer?",
    opts:["True, one key is enough", "False, it needs both", "Half true"], right:1,
    after:"False. And is strict, so a single false makes the whole answer false. Or is the generous one."},
  task:"Join the four yes or no values into one answer for the Branch.",
  nodes:[
    event("touch", "Player touches the vault", 1, 1), get("red", "Has red key", "bool", "red", 1, 2), get("blue", "Has blue key", "bool", "blue", 1, 3), get("alarm", "Alarm is on", "bool", "alarm", 1, 4), get("card", "Has master card", "bool", "card", 2, 4),
    ...[["one","First join",2,2],["two","Second join",3,2],["three","Third join",3,3]].map(([id, title, c, r]) => ({id, title, does:"And, or Or", kind:"logic", help:"logic", c, r, ops:{and:"both are true", or:"at least one is true"}, plain:true, ins:[P("a","bool","First"), P("b","bool","Second")], outs:[P("v","bool","Answer")]})),
    {id:"not", title:"Not", does:"Swaps true and false", kind:"logic", help:"logic", c:2, r:3, ins:[P("a","bool","Answer in")], outs:[P("v","bool","Opposite")]},
    branch("br", "Branch", 3, 1), action("open", "Open vault", "The gold is yours", 4, 1, s => { s.did = "Open"; return "The vault opens."; }), action("shut", "Stay shut", "Nothing moves", 4, 2, s => { s.did = "Shut"; return "The vault stays shut."; })
  ],
  start:["touch.out>br.in", "br.t>open.in", "br.f>shut.in", "red.v>one.a", "blue.v>one.b"],
  vars:[["red","Has red key","bool"],["blue","Has blue key","bool"],["alarm","Alarm is on","bool"],["card","Has master card","bool"],["did","Vault","string"]],
  cases:[["Both keys, alarm off: it opens",1,1,0,0,1],["Red key only: it stays shut",1,0,0,0,0],["Both keys, alarm on: it stays shut",1,1,1,0,0],["Master card, alarm on: it opens",0,0,1,1,1],["Nothing at all: it stays shut",0,0,0,0,0]].map(([label, red, blue, alarm, card, want]) => ({
    label, init:{red:!!red, blue:!!blue, alarm:!!alarm, card:!!card, did:""}, events:["touch"], goal:(s, r) => {
      if (!s.did) return {at:"br", why:"The Branch ran, but the vault did nothing. Both routes should lead somewhere."};
      if ((s.did === "Open") === !!want) return;
      if (label.startsWith("Both keys, alarm off")) return {at:"br.c", why:"The player has both keys and the alarm is off, but the vault stayed shut. Follow the answers back from the Branch and find the first false one."};
      if (label.startsWith("Red")) return r.vals.one ? {at:"one", why:"One key opened the vault. Read the first join out loud. Should it ask for both, or for at least one?"} : {at:"br.c", why:"One key opened the vault. The first join said false, so a later one let the answer through. Should the alarm being off be enough by itself?"};
      if (label.startsWith("Both")) return {at:"br.c", why:"The alarm is on, and the vault opened anyway. The rule needs the opposite of Alarm is on, and it needs it as well as the keys."};
      if (label.startsWith("Master")) return {at:"br.c", why:"The player has the master card, and the vault stayed shut. The card should be enough by itself, so which kind of join does it need?"};
      return {at:"br.c", why:"The player has nothing, and the vault opened. The alarm being off is not a reason to open it. It only counts together with both keys."};
    }})),
  scene:s => { const lamp = (x, on, t, c) => `<circle cx="${x}" cy="26" r="11" fill="${on ? c : "var(--card)"}" stroke="var(--ink)" stroke-width="2.500"/>` + txt(x, 56, t); return floor + lamp(34, s.red, "Red", "var(--fire)") + lamp(84, s.blue, "Blue", "var(--hero)") + lamp(134, s.alarm, "Alarm", "var(--signal)") + lamp(184, s.card, "Card", "var(--gold)") + guy(120, 70) + (s.did === "Open" ? '<path d="M214 40h70v76h-70z" fill="var(--signal)" stroke="var(--ink)" stroke-width="3"/><path d="M214 40l-22 8v76l22-8z" fill="var(--muted)" stroke="var(--ink)" stroke-width="3"/><path d="M228 104h42v12h-42zM238 92h22v12h-22z" fill="var(--gold)" stroke="var(--ink)" stroke-width="2"/>' : '<path d="M214 40h70v76h-70z" fill="var(--muted)" stroke="var(--ink)" stroke-width="3"/><circle cx="249" cy="78" r="16" fill="var(--card)" stroke="var(--ink)" stroke-width="3"/><path d="M249 62v32M233 78h32" stroke="var(--ink)" stroke-width="3"/>'); },
  hints:["Say the rule in words first: both keys, and not the alarm. Or the card.",
    "Each join takes two answers and gives one. The first can handle the keys. The second adds the alarm. The third adds the card.",
    "First join: Both are true. Wire Alarm is on to Not. Second join: Both are true, with the first Answer and Opposite. Third join: At least one is true, with the second Answer and Has master card. Its Answer goes to Condition."],
  par:"In C#, And is &&, Or is || and Not is !. When a rule gets long, give the answer a name, such as canOpen. The next person to read it will thank you.",
  rows:[
    [["AND Boolean", [["bool","Has Red Key"],["bool","Has Blue Key"]]], "bool hasKeys = hasRedKey && hasBlueKey;"],
    [["NOT Boolean, then AND Boolean", [["bool","Alarm Is On"],["bool","Has Keys"]]], "bool keysWork = hasKeys && !alarmIsOn;"],
    [["OR Boolean", [["bool","Keys Work"],["bool","Has Master Card"]]], "bool canOpen = keysWork || hasMasterCard;"],
    [["Branch", [["bool","Condition: Can Open"]]], "if (canOpen)\n    OpenVault();\nelse\n    StayShut();"]],
  just:["Would it matter if the master card joined in before the alarm? Why?", "You could start with: With the alarm on, a player with the card…"],
  reflect:["Write a rule for your own game that needs And, and one that needs Or.", "You could start with: The player can only win if…"]
},
{
  title:"The clock", concept:"Dividing, rounding and remainders", cols:4, gap:42, pace:750,
  brief:"The game counts how long you have been playing in seconds, so the screen says 75. Players want to read 1:15.",
  predict:{q:"75 seconds have gone by. 75 \u00f7 60 is 1.25. How many full minutes is that?",
    opts:["1.25", "1", "2"], right:1,
    after:"It is 1. The other 15 seconds are what is left over, and that is the remainder of 75 \u00f7 60."},
  task:"Work out the minutes and the seconds from Total seconds. Never let the minutes show too early.",
  nodes:[
    event("tick", "Every second", 1, 1), get("total", "Total seconds", "int", "total", 1, 2), value("sixty", "60", "int", 60, 1, 3),
    action("set", "Set Total seconds", "Total seconds = new value", 2, 1, (s, read) => { s.total = read("n"); return `Total seconds is now ${s.total}.`; }, {ins:[IN, P("n","int","New value")], outs:[OUT]}),
    {id:"add", title:"Add 1", kind:"math", op:"+", lit:1, c:2, r:2, ins:[P("a","int","Number")], outs:[P("v","int","Answer")]},
    {id:"div", title:"Divide", does:"First \u00f7 Second", kind:"math", op:"/", dec:true, two:true, c:2, r:3, ins:[P("a","float","First"), P("b","float","Second")], outs:[P("v","float","Answer")]},
    {id:"round", title:"Round", does:"Makes a whole number", kind:"getp", help:"round", c:3, r:3, ops:{near:"to the nearest", down:"down", up:"up"}, plain:true, ins:[P("a","float","Number")], outs:[P("v","int","Whole number")],
      from:(read, halt, st, x) => { const a = read("a"); if (!x.opt) halt("", "Round does not know which way to go. Choose one from its menu."); return {near:Math.round(a), down:Math.floor(a), up:Math.ceil(a)}[x.opt]; }, say:v => `Round gives ${v}.`},
    {id:"mod", title:"Remainder", does:"What is left after First \u00f7 Second", kind:"math", op:"%", two:true, help:"remainder", c:3, r:2, ins:[P("a","int","First"), P("b","int","Second")], outs:[P("v","int","Answer")]},
    action("face", "Show the time", "Minutes : Seconds", 4, 1, (s, read) => { const m = read("m"), n = read("s"); s.face = `${m}:${String(n).padStart(2, "0")}`; return `The clock says ${s.face}.`; }, {ins:[IN, P("m","int","Minutes"), P("s","int","Seconds")]})
  ],
  start:["tick.out>set.in", "set.out>face.in", "total.v>add.a", "add.v>set.n", "total.v>face.s"],
  vars:[["total","Total seconds","int"],["face","Clock","string"]],
  cases:[["75 seconds: 1:15",74,"1:15"],["9 seconds: 0:09",8,"0:09"],["119 seconds: 1:59",118,"1:59"],["120 seconds: 2:00",119,"2:00"]].map(([label, total, want]) => ({
    label, init:{total, face:""}, events:["tick"], goal:(s, r) => {
      if (!s.face) return {at:"set.out", why:"A second went by, but the clock was never updated."};
      if (s.total !== total + 1) return {at:"set.n", why:`Total seconds should be ${total + 1}, but it is ${show(s.total)}. It has to go up by 1 each second.`};
      if (s.face === want) return;
      const [m, n] = s.face.split(":"), [a, b] = want.split(":");
      if (m !== a && +m === +a + 1) return {at:"round", why:`The clock says ${s.face}, but only ${a} full ${a === "1" ? "minute has" : "minutes have"} gone by. A minute counts once it is complete, so which way should Round go?`};
      if (m !== a) return {at:"face.m", why:`The clock says ${s.face}, and it should say ${want}. The minutes are how many times 60 fits into Total seconds.`};
      return {at:"face.s", why:`The clock says ${s.face}, and it should say ${want}. The seconds should be what is left after the full minutes are taken away.`};
    }})),
  scene:s => floor + `<rect x="72" y="18" width="156" height="72" rx="10" fill="var(--card)" stroke="var(--ink)" stroke-width="3"/><path d="M104 90v26M196 90v26" stroke="var(--ink)" stroke-width="6"/><text x="150" y="68" text-anchor="middle" style="font-size:42px;font-weight:700">${esc(s.face || "?")}</text>` + txt(20, 108, `${s.total} s`, "start"),
  exp:{q:"Choose a number of seconds that makes the clock say 3:00 on the next tick.", fields:[["total","Total seconds",0,600]], hit:s => s.face === "3:00", tell:s => `The clock says ${s.face}.`,
    yes:"179 and one more is 180, which is 3 \u00d7 60 with nothing left over. The game only stores one number. Everything on the clock is worked out from it, so the two can never disagree."},
  hints:["There are two sums, and both start from Total seconds and 60. One gives the minutes and the other gives the seconds.",
    "Dividing gives 1.25, and a clock cannot show that. Round makes it whole. For the seconds, you want what is left over.",
    "Wire Total seconds and 60 to Divide, its Answer to Round, choose \"down\", and wire that to Minutes. Wire Total seconds and 60 to Remainder too, and its Answer to Seconds."],
  par:"There is another way: add 1 to Seconds, and when it reaches 60, set it to 0 and add 1 to Minutes. It works too, but then two variables have to stay in step. Here there is only one to keep right.",
  rows:[
    [["Set Total Seconds", [["int","Total Seconds + 1"]]], "totalSeconds += 1;"],
    [["Floor", [["float","Total Seconds / 60.0"]]], "int minutes = Mathf.FloorToInt(totalSeconds / 60f);"],
    [["% (Integer)", [["int","Total Seconds"],["int","60"]]], "int seconds = totalSeconds % 60;"],
    [["Format Text, then Set Text", [["string","{Minutes}:{Seconds}"]]], "clockText.text = $\"{minutes}:{seconds:00}\";"]],
  just:["Why does Round have to go down, and not to the nearest?", "You could start with: At 1 minute and 59 seconds…"],
  reflect:["What else could your game count in one unit and show in another?", "You could start with: 100 coins could be worth…"]
},
{
  title:"Every crate for itself", concept:"This object, and values of its own", cols:4, gap:42, pace:750,
  brief:"Three crates were made from one design, so they share one rule. Shoot any of them, and it is always the first crate that breaks.",
  predict:{q:"Ten crates share one rule. A shot hits the seventh. Which crate is This object?",
    opts:["The first one", "All ten", "The seventh"], right:2,
    after:"The seventh. The rule belongs to the design, but it runs for the crate that was hit. This object is whichever one that is."},
  task:"Make the crate that was hit lose HP, by as much as the shot's own Damage. Then remove that crate if it has run out.",
  nodes:[
    Object.assign(event("hit", "A shot hits a crate", 1, 1), {outs:[OUT, P("shot","ref","Shot")]}),
    get("me", "This object", "ref", "me", 1, 2), get("first", "First crate", "ref", "first", 1, 3),
    {id:"dmg", title:"Get damage", does:"Asks an object for its Damage", kind:"getp", help:"damage", c:2, r:2, ins:[P("t","ref","Object")], outs:[P("v","int","Damage")], from:(read, halt) => { const t = read("t"); if (t.damage == null) halt("t", `The ${t.label} crate has no Damage. The shot is the one that carries it.`); return t.damage; }, say:v => `Its Damage is ${v}.`},
    action("low", "Take damage", "HP = HP \u2212 Amount", 2, 1, (s, read, x) => { const t = read("t"), c = s.all.find(o => o.label === t.label), n = read("n"); if (!c) x.halt("t", "A shot has no HP to lose. The target should be a crate."); c.hp = Math.max(0, c.hp - n); return `The ${c.label.toLowerCase()} crate now has ${c.hp} HP.`; }, {ins:[IN, P("t","ref","Target"), P("n","int","Amount")], outs:[OUT]}),
    {id:"hp", title:"Get HP", does:"Reads HP from an object", kind:"getp", help:"get", c:2, r:3, ins:[P("t","ref","Object")], outs:[P("v","int","HP")], from:(read, halt, st) => { const t = read("t"), c = st.all.find(o => o.label === t.label); if (!c) halt("t", "A shot has no HP. Ask a crate."); return c.hp; }, say:v => `It has ${v} HP.`},
    {id:"cmp", title:"Compare", does:"Number \u2264 0", kind:"cmp", op:"<=", lit:0, c:3, r:2, ins:[P("a","int","Number")], outs:[P("v","bool","Answer")]},
    branch("br", "Branch", 3, 1),
    action("gone", "Remove object", "Takes it out of the game", 4, 1, (s, read) => { const t = read("t"), c = s.all.find(o => o.label === t.label); if (!c) return "The shot is gone."; c.gone = true; return `The ${c.label.toLowerCase()} crate is gone.`; }, {ins:[IN, P("t","ref","Target")]})
  ],
  start:["hit.out>low.in", "low.out>br.in", "first.v>low.t", "first.v>hp.t", "hp.v>cmp.a", "cmp.v>br.c", "first.v>gone.t"],
  vars:[["me","This object","ref"],["first","First crate","ref"],["shot","Shot","ref"]],
  cases:[["Pistol, Damage 10: the middle crate",1,"Pistol shot",10],["Cannon, Damage 40: the right crate",2,"Cannon ball",40],["Cannon, Damage 40: the left crate",0,"Cannon ball",40]].map(([label, k, name, damage]) => {
    const all = ["Left","Middle","Right"].map(label => ({kind:"actor", label, hp:30, gone:false})), who = all[k].label, low = who.toLowerCase();
    return {label, init:{all, me:{kind:"actor", label:who}, first:{kind:"actor", label:"Left"}, shot:{kind:"actor", label:name, damage}}, events:["hit"], goal:(s, r) => {
      const c = s.all[k], other = s.all.find((o, i) => i !== k && (o.hp < 30 || o.gone)), hp = Math.max(0, 30 - damage);
      if (other && other.hp < 30) return {at:"low.t", why:`The shot hit the ${low} crate, and the ${other.label.toLowerCase()} crate lost HP. Take damage was given the wrong crate.`};
      if (other) return {at:"gone.t", why:`The shot hit the ${low} crate, and the ${other.label.toLowerCase()} crate disappeared. Remove object was given the wrong one.`};
      if (c.hp === 30) return {at:"hit.out", why:`The ${low} crate was hit and lost no HP.`};
      if (c.hp !== hp) return {at:"low.n", why:`The ${low} crate should have ${hp} HP left, but it has ${c.hp}. The amount should come from the shot that hit it.`};
      if (hp && c.gone) return {at:"hp.t", why:`The ${low} crate still had ${c.hp} HP, and it was removed. Whose HP did the check look at?`};
      if (!hp && !c.gone && r.vals.br) return {at:"br.t", why:`The ${low} crate has 0 HP and the Branch said true, but nothing removed the crate.`};
      if (!hp && !c.gone) return {at:"hp.t", why:`The ${low} crate has 0 HP, and it is still standing. Whose HP did the check look at?`};
    }}; }),
  scene:s => floor + s.all.map((c, i) => { const x = 58 + i * 82; return c.gone ? `<path d="M${x} 116l8-12 12 6 10-10 14 16z" fill="var(--wood)" stroke="var(--ink)" stroke-width="2.500"/>` + txt(x + 22, 56, "Gone") : `<g fill="var(--wood)" stroke="var(--ink)" stroke-width="3"><path d="M${x} 72h44v44h-44z"/><path d="M${x} 72l44 44M${x + 44} 72l-44 44"/></g>` + bar(x - 8, 46, 60, c.hp * 100 / 30) + txt(x + 22, 38, "HP " + c.hp) + (s.me.label === c.label ? `<path d="M${x + 22} 4v12m-6-6l6 7 6-7" fill="none" stroke="var(--fire)" stroke-width="4"/>` : ""); }).join("") + txt(6, 64, s.shot.label.split(" ")[0], "start") + txt(6, 80, String(s.shot.damage), "start"),
  hints:["Four wires come from First crate or nowhere at all. Which crate should they be talking about?",
    "The crates keep their own HP, and the shot keeps its own Damage. Ask each one for the value that belongs to it.",
    "Wire This object to Target on Take damage, to Object on Get HP, and to Target on Remove object. Wire Shot to Object on Get damage, its answer to Amount, and True to Remove object."],
  par:"Write the rule once, on the design, and always say This object. Then one crate or a hundred makes no difference to the code.",
  rows:[
    [["Event ActorBeginOverlap, in BP_Crate", [["ref","Other Actor: the shot"]]], "void OnTriggerEnter(Collider other)\n{"],
    [["Get Damage", [["ref","Target: Other Actor, as BP_Shot"]]], "    int amount = other.GetComponent<Shot>().damage;"],
    [["Set HP", [["ref","Target: Self"],["int","HP \u2212 Damage"]]], "    hp -= amount;"],
    [["Branch, then Destroy Actor", [["bool","Condition: HP <= 0"],["ref","Target: Self"]]], "    if (hp <= 0)\n        Destroy(gameObject);\n}"],
    [["Variable on BP_Crate: HP", [["int","Default Value: 30"]]], "public int hp = 30;"]],
  just:["Why does the rule work for a crate that you add tomorrow?", "You could start with: The rule never names…"],
  reflect:["Which object in your game will you place many times? What does each copy keep for itself?", "You could start with: Each enemy has its own…"]
},
{
  title:"The next wave", concept:"Spawning with a loop", cols:4, gap:42, pace:520,
  brief:"Wave 1 has one enemy, wave 2 has two, and so on. Later waves should be tougher as well, and the enemies should stand in a row, not inside each other.",
  predict:{q:"Repeat runs 5 times. Its body spawns an enemy at X 3 every time. What does the player see?",
    opts:["Five enemies in a row", "What looks like one enemy", "An error"], right:1,
    after:"It looks like one, because all five stand in the same place. Something has to change each time round the loop."},
  task:"Spawn one enemy for each wave number, each 2 squares to the right of the last. Give each one 10 HP for every wave so far.",
  nodes:[
    event("start", "A new wave starts", 1, 1), get("wave", "Wave", "int", "wave", 1, 2), get("x", "Next X", "int", "x", 1, 3),
    action("reset", "Set Next X to 1", "Back to the left", 2, 1, s => { s.x = 1; return "Next X is 1."; }, {outs:[OUT], help:"set"}),
    {id:"rep", title:"Repeat", does:"Runs the loop body this many times", kind:"repeat", c:3, r:1, num:{def:3, min:1, max:20, pin:"n"}, ins:[IN, P("n","int","Times")], outs:[P("body","exec","Loop body"), P("done","exec","Completed")]},
    {id:"mul", title:"Multiply by 10", kind:"math", op:"*", lit:10, c:2, r:2, ins:[P("a","int","Number")], outs:[P("v","int","Answer")]},
    action("mk", "Spawn enemy at", "Makes a new enemy", 3, 2, (s, read) => { const x = read("x"), hp = read("hp"); if (s.foes.length < 40) s.foes.push({x, hp}); return `A new enemy at X ${x}, with ${hp} HP.`; }, {ins:[IN, P("x","int","X"), P("hp","int","HP")], outs:[OUT], help:"spawn"}),
    action("step", "Add 2 to Next X", "Two squares to the right", 4, 2, s => { s.x += 2; return `Next X is now ${s.x}.`; }, {help:"set"}),
    action("say", "Say \"Here they come\"", "Once, when the wave is ready", 4, 1, s => { s.said++; return "Here they come!"; })
  ],
  start:["start.out>reset.in", "reset.out>rep.in", "rep.body>mk.in", "x.v>mk.x"],
  vars:[["wave","Wave","int"],["x","Next X","int"]],
  cases:[1, 3, 5].map(wave => ({label:`Wave ${wave}: ${wave === 1 ? "one enemy" : ["", "", "", "three", "", "five"][wave] + " enemies"} with ${wave * 10} HP`, init:{wave, x:0, foes:[], said:0}, events:["start"], goal:(s, r) => {
      const n = s.foes.length, xs = s.foes.map(f => f.x);
      if (!n) return {at:"rep.body", why:"The wave started and nobody came. Loop body should lead to Spawn enemy at."};
      if (n !== wave) return {at:"rep", why:`Wave ${wave} should have ${wave} ${wave === 1 ? "enemy" : "enemies"}, but ${n} came. How many times should Repeat run?`};
      if (new Set(xs).size < n) return {at:"mk.out", why:`${n} enemies were made, all at X ${xs[0]}. Next X has to change before the loop goes round again.`};
      if (xs.some((x, i) => x !== 1 + i * 2)) return {at:"mk.x", why:`The enemies are at X ${xs.join(", ")}. They should start at X 1 and stand 2 squares apart.`};
      if (s.foes.some(f => f.hp !== wave * 10)) return {at:"mk.hp", why:`Enemies in wave ${wave} should have ${wave * 10} HP, but these have ${s.foes[0].hp}. Work it out from Wave.`};
      if (s.said !== 1) return {at:s.said ? "say" : "rep.done", why:s.said ? `The game said "Here they come" ${s.said} times. Once is enough, when the loop has finished.` : "The wave is ready, but nobody warned the player. Completed runs once, when the loop has finished."};
    }})),
  scene:s => floor + `<g stroke="var(--line)" stroke-width="2">${Array.from({length:13}, (_, i) => `<path d="M${12 + i * 23} 110v12"/>`).join("")}</g>` + s.foes.slice(0, 20).map(f => { const x = 12 + f.x * 23; return x > 300 ? "" : `<path d="M${x - 10} 116q-2-34 10-34t10 34z" fill="var(--fire)" stroke="var(--ink)" stroke-width="2.500"/>` + txt(x, 74, String(f.hp)); }).join("") + txt(12, 26, "Wave " + s.wave, "start") + (s.said ? txt(290, 26, "Here they come!", "end") : txt(290, 26, `${s.foes.length} ${s.foes.length === 1 ? "enemy" : "enemies"}`, "end")),
  exp:{q:"The floor is 12 squares wide. What is the highest wave that still fits on it?", fields:[["wave","Wave",1,20]], hit:s => s.wave === 6, tell:s => `${s.foes.length} ${s.foes.length === 1 ? "enemy" : "enemies"}. The last one stands at X ${s.foes[s.foes.length - 1].x}.`,
    yes:"Wave 6 ends at X 11. Wave 7 would put one at X 13, outside the room. A real game needs a rule for that, such as starting a second row."},
  hints:["Repeat is set to 3. Which value should decide how many times it runs?",
    "Each time round, two things should happen: make an enemy, and then move Next X along for the one after it.",
    "Wire Wave to Times and to Multiply by 10, and that Answer to HP. Wire Then on Spawn enemy at to Add 2 to Next X. Wire Completed to Say \"Here they come\"."],
  par:"One number, Wave, now decides how many enemies there are and how tough they are. Balancing the game means changing a sum, not building fifty levels.",
  rows:[
    [["For Loop", [["int","First Index: 0"],["int","Last Index: Wave \u2212 1"]]], "for (int i = 0; i < wave; i++)\n{"],
    [["Make Vector", [["float","X: 1 + Index * 2"]]], "    Vector3 place = new Vector3(1 + i * 2, 0, 0);"],
    [["Spawn Actor from Class", [["ref","Class: BP_Enemy"],["vec","Spawn Transform: Place"]]], "    Enemy enemy = Instantiate(enemyPrefab, place, Quaternion.identity);"],
    [["Set HP", [["ref","Target: Return Value"],["int","Wave * 10"]]], "    enemy.hp = wave * 10;\n}"]],
  just:["Why does Say \"Here they come\" belong on Completed and not in the loop body?", "You could start with: In the loop body it would…"],
  reflect:["What else could get harder with every wave, and what sum would you use?", "You could start with: Speed could be…"]
},
{
  title:"The floor is lava", concept:"Areas that keep working", cols:4, gap:42, pace:620,
  brief:"Lava takes 5 HP as the player steps in. After that they can stand in it all day. It should hurt every second, for as long as they stay.",
  predict:{q:"The player steps into a trigger box and stands still for 10 seconds. How often does Player enters fire?",
    opts:["Once", "10 times", "Every frame"], right:0,
    after:"Once. Entering is a moment, and it is over as soon as it happens. To know whether they are still there, you have to ask."},
  task:"Every second, ask whether the player is in the lava. If they are, take 5 HP. Show the KO screen when HP runs out.",
  nodes:[
    event("enter", "Player enters the lava", 1, 1), action("hiss", "Play a hiss", "One sound, as they step in", 2, 1, s => { s.hiss++; return "Hiss!"; }, {help:"feel"}),
    event("sec", "Every second", 1, 2), get("who", "Player", "ref", "who", 1, 3),
    {id:"in", title:"Is it in the box?", does:"True while the object is inside", kind:"getp", help:"trigger", c:2, r:3, ins:[P("t","ref","Object")], outs:[P("v","bool","Answer")], from:(read, halt, st) => { read("t"); return st.inside; }, say:v => `Is it in the box? The answer is ${v}.`},
    branch("br", "Still in there?", 2, 2),
    action("burn", "Take damage", "HP = HP \u2212 5", 3, 2, (s, read) => { read("t"); s.hp = Math.max(0, s.hp - 5); return `HP is now ${s.hp}.`; }, {ins:[IN, P("t","ref","Target")], outs:[OUT], help:"damage"}),
    {id:"cmp", title:"HP", does:"Is it 0 or less?", kind:"cmp", key:"hp", op:"<=", lit:0, c:3, r:3, ins:[], outs:[P("v","bool","Answer")]},
    branch("br2", "Out of HP?", 4, 2), action("ko", "Show KO screen", "Game over", 4, 3, s => { s.ko++; return "Game over."; })
  ],
  start:["enter.out>burn.in", "who.v>burn.t", "burn.out>br2.in", "cmp.v>br2.c", "br2.t>ko.in"],
  vars:[["inside","In the lava","bool"],["hp","HP","int"]],
  cases:[["Stands in it for 3 seconds",100,[1,1,1,0],85,0],["Walks round it",100,[0,0,0],100,0],["Stays too long",10,[1,1],0,1]].map(([label, hp, secs, want, ko]) => ({
    label, init:{who:{kind:"actor", label:"Player"}, inside:false, hp, ko:0, hiss:0},
    events:secs.flatMap((on, i) => { const was = !!secs[i - 1]; return [...(!!on !== was ? [{set:{inside:!!on}, say:on ? "The player steps into the lava." : "The player steps out again."}] : []), ...(on && !was ? ["enter"] : []), "sec"]; }),
    goal:(s, r) => {
      const n = r.visited.filter(v => v === "burn").length, on = secs.filter(Boolean).length;
      if (s.hp > want) return !r.visited.includes("br") ? {at:"sec", why:`The player stood in the lava for ${on} seconds and lost ${hp - s.hp} HP. Player enters fired only once. Every second is the event that keeps going.`} : {at:"br.t", why:`The player should have ${want} HP, but they have ${s.hp}. Each second in the lava should take 5.`};
      if (s.hp < want && !r.visited.includes("br")) return {at:"sec", why:"The player lost HP while they were not in the lava. Every second fires wherever they are, so ask whether they are in it first."};
      if (s.hp < want) return n > on && on ? {at:"enter", why:`The player was in the lava for ${on} seconds and was hurt ${n} times. Stepping in should only make a sound, or the first second counts twice.`} : {at:"br", why:`The player lost HP ${on ? "after they had left" : "without ever touching"} the lava. Ask whether they are in it first.`};
      if (!!s.ko !== !!ko) return {at:"burn.out", why:ko ? "HP ran out, but the game carried on. After the damage, check whether there is any HP left." : "The game ended, but the player still had HP."};
      if (on && !s.hiss) return {at:"enter", why:"The damage is right. Now give Player enters something to do. It still fires once, at the moment they step in, which is perfect for a sound."};
    }})),
  scene:s => floor + '<path d="M120 116q10-14 20 0t20 0 20 0 20 0 20 0 20 0v12H120z" fill="var(--fire)" stroke="var(--ink)" stroke-width="2.500"/><path d="M118 58h124v58h-124z" fill="none" stroke="var(--int)" stroke-width="2.500" stroke-dasharray="7 5"/>' + guy(s.inside ? 166 : 50, 66, s.ko) + bar(16, 14, 110, s.hp) + txt(290, 28, s.ko ? "Game over" : s.inside ? "In the lava" : "Safe", "end"),
  exp:{q:"The player starts with less HP and stands in the lava for 6 seconds. Choose the lowest HP that lets them walk away.", events:[{set:{inside:true}, say:"The player steps into the lava."},"enter","sec","sec","sec","sec","sec","sec"], fields:[["hp","HP",5,100,5]], hit:s => s.hp === 5 && !s.ko, tell:s => s.ko ? "The player did not make it out." : `The player got out with ${s.hp} HP.`,
    yes:"Six seconds cost 30, so 35 leaves 5. Designers choose numbers like this on purpose, so that crossing the lava is a risk and not a wall."},
  hints:["Two events are doing one job between them. Which one fires once, and which one keeps going?",
    "Every second should go to a Branch. The question is whether the player is still in the box.",
    "Wire Every second to Still in there?, Player to Is it in the box?, and its Answer to Condition. Wire True to Take damage. Then wire Player enters the lava to Play a hiss."],
  par:"Entering tells you the moment. Asking tells you the state. Healing pools, capture points and poison gas all need the second one.",
  rows:[
    [["Set Timer by Event", [["float","Time: 1.0"],["bool","Looping: ticked"]]], "InvokeRepeating(\"EverySecond\", 1f, 1f);"],
    [["On Component Begin Overlap (Lava)", [["exec","To Play Sound 2D"]]], "void OnTriggerEnter(Collider other)\n{\n    hiss.Play();\n}"],
    [["Is Overlapping Actor, then Branch", [["ref","Target: Lava"],["ref","Other: Player"]]], "if (lava.bounds.Contains(player.transform.position))"],
    [["Apply Damage", [["ref","Damaged Actor: Player"],["float","Base Damage: 5.0"]]], "    player.TakeDamage(5);"]],
  just:["Why is Player enters the wrong event for the damage, and the right one for the sound?", "You could start with: The sound should happen…"],
  reflect:["Think of an area for your own game. What happens as you step in, and what happens while you stay?", "You could start with: A healing pool could…"]
},
{
  title:"Can it see you?", concept:"Line of sight", cols:4, gap:42, pace:620,
  brief:"A guard chases as soon as the player comes within 6 squares. It even chases through walls it cannot see past, and players say that it cheats.",
  predict:{q:"A guard draws a line to the player, and there is a wall in between. What does the line hit first?",
    opts:["The player", "The wall", "Nothing"], right:1,
    after:"The wall. The line stops there, so the guard finds a wall and not a player. That is how a game knows that something is hidden."},
  task:"The guard should chase only if the player is close and nothing is in the way. Otherwise it should go on with its patrol.",
  nodes:[
    event("sec", "Every second", 1, 1), get("guard", "Guard", "ref", "guard", 1, 2), get("player", "Player", "ref", "player", 1, 3),
    {id:"dist", title:"Get distance", does:"Squares from one object to the other", kind:"getp", help:"vec", c:2, r:1, ins:[P("t","ref","Object"), P("b","ref","Other object")], outs:[P("v","float","Distance")], from:(read, halt, st) => read("t").label === read("b").label ? 0 : st.d, say:v => `They are ${show(v)} squares apart.`},
    {id:"line", title:"Line trace", does:"The first thing on a line between them", kind:"getp", help:"sight", c:2, r:2, ins:[P("a","ref","From"), P("b","ref","To")], outs:[P("v","ref","Hit object")], from:(read, halt, st) => { const a = read("a"), b = read("b"); if (a.label === b.label) halt("b", `The line goes from the ${a.label.toLowerCase()} to itself, so it has no length. Where should it end?`); return st.mid || b; }, say:v => `The line hits the ${v.label.toLowerCase()} first.`},
    {id:"near", title:"Compare", does:"Number < 6", kind:"cmp", op:"<", lit:6, c:3, r:3, ins:[P("a","float","Number")], outs:[P("v","bool","Answer")]},
    {id:"same", title:"Is it the same?", does:"True if both are one object", kind:"getp", help:"ref", c:2, r:3, ins:[P("a","ref","Object"), P("b","ref","Object")], outs:[P("v","bool","Answer")], from:read => read("a").label === read("b").label, say:v => v ? "They are the same object." : "They are two different objects."},
    {id:"both", title:"And", does:"True only if both are true", kind:"getp", help:"logic", c:3, r:2, ins:[P("a","bool","First"), P("b","bool","Second")], outs:[P("v","bool","Answer")], from:read => { const a = read("a"), b = read("b"); return a && b; }},
    branch("br", "Branch", 3, 1),
    action("chase", "Set state to Chase", "Runs at the player", 4, 1, s => { s.mind = "Chase"; return "The guard starts to chase."; }, {help:"state"}),
    action("patrol", "Set state to Patrol", "Walks up and down", 4, 2, s => { s.mind = "Patrol"; return "The guard carries on with its patrol."; }, {help:"state"})
  ],
  start:["sec.out>br.in", "guard.v>dist.t", "player.v>dist.b", "dist.v>near.a", "near.v>br.c", "br.t>chase.in", "br.f>patrol.in"],
  vars:[["d","Distance","float"],["mind","State","enum"]],
  cases:[["4 squares away, in the open", 4, null, "Chase"], ["4 squares away, behind a wall", 4, "Wall", "Patrol"], ["9 squares away, in the open", 9, null, "Patrol"]].map(([label, d, mid, want]) => ({
    label, init:{guard:{kind:"actor", label:"Guard"}, player:{kind:"actor", label:"Player"}, d, mid:mid && {kind:"actor", label:mid}, mind:"Patrol"}, events:["sec"], goal:(s, r) => {
      if (!r.visited.includes("chase") && !r.visited.includes("patrol")) return {at:r.visited.includes("br") ? want === "Chase" ? "br.t" : "br.f" : "sec.out", why:"The guard never decided. Both routes out of Branch should set a state."};
      if (s.mind === want) return;
      if (want === "Chase") return {at:"br.c", why:"The player is 4 squares away and nothing is in the way, and the guard did nothing about it. Look at the question that Branch is asking."};
      if (s.mid) return {at:r.visited.includes("br") && r.vals.br ? "br.c" : "br", why:"There is a wall between them, and the guard still gave chase. Being close is not enough. What does a line from the guard hit first?"};
      return {at:"near", why:"The guard chased somebody 9 squares away. It should also ask how far away the player is."};
    }})),
  scene:s => { const px = 34 + Math.min(10, s.d) * 22, on = s.mind === "Chase", end = s.mid ? 78 : px; return floor + foeAt(24, on) + `<path d="M40 92H${end}" stroke="var(--${on ? "fire" : "muted"})" stroke-width="3.500" stroke-dasharray="7 5" fill="none"/>` + (s.mid ? '<path d="M78 46h18v70h-18z" fill="var(--muted)" stroke="var(--ink)" stroke-width="3"/>' : "") + guy(px, 70) + txt(24, 64, on ? "!" : "") + txt(150, 24, `${show(s.d)} squares, ${s.mind}`); },
  exp:{q:"The player is in the open. What is the closest they can stand, in whole squares, without being chased?", fields:[["d","Distance",1,12]], hit:s => s.d === 6 && s.mind === "Patrol", tell:s => `At ${show(s.d)} squares, the guard's state is ${s.mind}.`,
    after:"At 6 squares. Less than 6 is false when it is exactly 6. That edge is worth testing, because players will find it."},
  hints:["The guard already asks one question. It needs to ask another: is anything in the way?",
    "Line trace tells you what it hit. Compare that with Player, using Is it the same? Then both answers have to be true.",
    "Wire Guard and Player into Line trace. Wire Hit object and Player into Is it the same? Wire that answer and the answer from Compare into And, and wire And into Condition."],
  par:"Ask the quick question first and the slow one second. Distance is cheap, and a line trace costs more. With a hundred guards you would notice.",
  rows:[
    [["Vector Length (Distance)", [["ref","Guard location"],["ref","Player location"]]], "float distance = Vector3.Distance(transform.position, player.position);"],
    [["Line Trace By Channel", [["ref","Start: Guard location"],["ref","End: Player location"]]], "Physics.Linecast(transform.position, player.position, out hit);"],
    [["Equal (Object)", [["ref","Hit Actor"],["ref","Player"]]], "bool canSee = hit.transform == player;"],
    [["Branch, on AND Boolean", [["bool","Distance < 6"],["bool","Can see"]]], "if (distance < 6f && canSee)"],
    [["Set State", [["exec","Guard State: Chase"]]], "    state = GuardState.Chase;"]],
  just:["Why is it not enough to know how far away the player is?", "You could start with: A wall can…"],
  reflect:["How would a player in your game know that a guard has seen them?", "You could start with: The guard could show…"]
},
{
  title:"The blast", concept:"Area effects", cols:4, gap:42, pace:480,
  brief:"A crate explodes in the middle of a crowd, and only one enemy is hurt. An explosion should reach everything that is close to it.",
  predict:{q:"Three enemies are inside the blast. The rule gets the list of them, and then loops. How many times does Take damage run?",
    opts:["Once", "Three times", "Once for every enemy in the game"], right:1,
    after:"Three times: once for each item in the list. The list decides who is hurt, and the loop makes sure that nobody is missed."},
  task:"Hurt every enemy within 2 squares by 30 HP. Then remove the crate, once.",
  nodes:[
    event("boom", "The crate runs out of HP", 1, 1), get("crate", "Crate", "ref", "crate", 1, 2), get("first", "Nearest enemy", "ref", "first", 1, 3),
    {id:"in", title:"Get all within", does:"Enemies this many squares away or less", kind:"getp", help:"area", c:2, r:2, ins:[P("t","ref","From object")], outs:[P("v","refs","List")], from:(read, halt, st) => { const t = read("t"); if (t.label !== "Crate") halt("t", `The blast is measured from the ${t.label.toLowerCase()}. It should start at the crate.`); return st.foes.filter(f => f.d <= st.r); }, say:v => `${v.length} ${v.length === 1 ? "enemy is" : "enemies are"} inside the blast.`},
    get("all", "Every enemy", "refs", "foes", 2, 3),
    {id:"loop", title:"For each enemy", does:"Runs the loop body once for each", kind:"loop", c:3, r:1, ins:[IN, P("l","refs","List")], outs:[P("body","exec","Loop body"), P("el","ref","Enemy"), P("done","exec","Completed")]},
    action("hurt", "Take damage", "HP = HP \u2212 30", 4, 1, (s, read, x) => { const t = read("t"), f = s.foes.find(f => f.label === t.label); if (!f) x.halt("t", "The crate has no HP left to lose. Hurt an enemy."); f.hp = Math.max(0, f.hp - 30); return `${f.label} now has ${f.hp} HP.`; }, {ins:[IN, P("t","ref","Target")], outs:[OUT], help:"damage"}),
    action("gone", "Remove object", "Takes it out of the game", 4, 2, (s, read, x) => { const t = read("t"); if (t.label !== "Crate") x.halt("t", `That would remove ${t.label}. Only the crate should go.`); s.gone++; return "The crate is gone."; }, {ins:[IN, P("t","ref","Target")]})
  ],
  start:["boom.out>hurt.in", "first.v>hurt.t", "hurt.out>gone.in", "crate.v>gone.t"],
  vars:[["r","Blast, in squares","int"]],
  cases:[["Three are close and one is far away", [.5, 1, 2, 5]], ["One is close", [1, 4, 6]], ["Nobody is close", [4, 5]]].map(([label, ds]) => ({
    label, init:{r:2, gone:0, crate:{kind:"actor", label:"Crate"}, first:{kind:"actor", label:"Enemy 1"}, foes:ds.map((d, i) => ({kind:"actor", label:`Enemy ${i + 1}`, d, hp:50}))}, events:["boom"], goal:(s, r) => {
      const close = s.foes.filter(f => f.d <= s.r), missed = close.filter(f => f.hp === 50), far = s.foes.find(f => f.d > s.r && f.hp < 50), twice = close.find(f => f.hp < 20);
      if (far) return r.visited.includes("loop") ? {at:"loop.l", why:`${far.label} was ${show(far.d)} squares away and still lost HP. Which list should the loop go through?`} : {at:"hurt.t", why:`${far.label} was ${show(far.d)} squares away and still lost HP. The nearest enemy is not always a close one.`};
      if (missed.length) return {at:r.visited.includes("loop") ? "loop.body" : "boom.out", why:`${close.length} ${close.length === 1 ? "enemy was" : "enemies were"} inside the blast, and ${missed.length} ${missed.length === 1 ? "was" : "were"} not hurt. Something has to visit every one of them.`};
      if (twice) return {at:"hurt", why:`${twice.label} was hurt more than once by the same blast.`};
      if (!s.gone) return {at:"loop.done", why:close.length ? "The crate exploded and it is still there. Remove it when the loop has finished." : "Nobody was close, so the loop body never ran, and the crate is still there. Which pin of the loop always sends a signal?"};
      if (s.gone > 1) return {at:"hurt.out", why:`Remove object ran ${s.gone} times for one crate. Anything inside the loop body happens once for each enemy.`};
    }})),
  scene:s => floor + `<ellipse cx="54" cy="116" rx="${s.r * 34}" ry="9" fill="var(--signal)" fill-opacity=".45"/>` + (s.gone ? txt(54, 100, "Boom") : crateAt(35)) + s.foes.map((f, i) => { const x = 54 + f.d * 34 + (f.d < 2 ? 22 : 8); return `<g transform="translate(${x} 0)">${foeAt(0, false, f.hp < 50 ? "var(--card)" : "", .72)}${txt(0, 80 - (i % 2) * 18, String(f.hp))}</g>`; }).join("") + txt(296, 20, `Blast: ${show(s.r)} ${s.r === 1 ? "square" : "squares"}`, "end"),
  exp:{q:"Choose the smallest blast, in whole squares, that reaches all four enemies.", fields:[["r","Blast, in squares",1,8]], hit:s => s.r === 5 && s.foes.every(f => f.hp < 50), tell:s => `${s.foes.filter(f => f.hp < 50).length} of ${s.foes.length} enemies were hurt.`,
    after:"5 squares. The furthest enemy is exactly 5 away, and the node counts anything that is that far or nearer."},
  hints:["One enemy was hurt because the rule was only given one. Where can you get a list?",
    "Get all within gives the list, measured from the crate. For each enemy visits every item in it. What should wait until the loop has finished?",
    "Wire the event into For each enemy, and Crate into Get all within. Wire its List into List. Loop body goes to Take damage, with Enemy as its Target. Completed goes to Remove object."],
  par:"Two questions, two nodes. Who is close? That is the list. What happens to them? That is the loop body. Swap either one, and you have a healing circle, or a magnet.",
  rows:[
    [["Sphere Overlap Actors", [["ref","Sphere Pos: Crate location"],["float","Sphere Radius: 200.0"]]], "Collider[] close = Physics.OverlapSphere(transform.position, 2f);"],
    [["For Each Loop", [["refs","Array: Out Actors"]]], "foreach (Collider c in close)\n{"],
    [["Apply Damage", [["ref","Damaged Actor: Array Element"],["float","Base Damage: 30.0"]]], "    c.GetComponent<Health>().TakeDamage(30);\n}"],
    [["Destroy Actor, from Completed", [["ref","Target: Self"]]], "Destroy(gameObject);"]],
  just:["Why does Remove object belong on Completed, and not in the loop body?", "You could start with: If nobody is close…"],
  reflect:["Name another thing that reaches everybody nearby in a game you know. What does its loop body do?", "You could start with: A healing circle…"]
},
{
  title:"Would you like to buy?", concept:"Dialogue choices", cols:4, gap:42, pace:620,
  brief:"The shopkeeper takes 5 coins from anybody who says hello, whether they want a potion or not. Players walk away annoyed.",
  predict:{q:"The player has 2 coins and says Yes to a potion that costs 5. Yes is wired straight into Take 5 coins. What happens?",
    opts:["Nothing, because they cannot pay", "They have \u22123 coins and a potion", "The game asks them again"], right:1,
    after:"They end up with \u22123 coins. Yes only tells you what the player wants. The rule still has to check whether they can pay."},
  task:"Ask first. If they say Yes and have at least 5 coins, take the coins and give them a potion. If they cannot pay, or they say No, say something that fits.",
  nodes:[
    event("talk", "Player talks to the shopkeeper", 1, 1), get("coins", "Coins", "int", "coins", 1, 3),
    {id:"ask", title:"Ask the player", does:"\"A potion for 5 coins?\"", kind:"switch", help:"dialogue", c:1, r:2, ins:[IN], value:s => s.answer, which:v => v === "Yes" ? "r1" : "r2", outs:[P("r1","exec","Yes"), P("r2","exec","No")]},
    {id:"can", title:"Compare", does:"Number \u2265 5", kind:"cmp", op:">=", lit:5, c:2, r:3, ins:[P("a","int","Number")], outs:[P("v","bool","Answer")]},
    branch("br", "Can they pay?", 2, 2),
    action("pay", "Take 5 coins", "Coins = Coins \u2212 5", 3, 1, s => { s.coins -= 5; return `The player has ${show(s.coins)} ${s.coins === 1 ? "coin" : "coins"}.`; }, {outs:[OUT], help:"math"}),
    action("give", "Give a potion", "Adds one to the backpack", 4, 1, s => { s.potion++; return "The player has a potion."; }),
    action("poor", "Say \"Come back with 5\"", "For a player who cannot pay", 3, 3, s => { s.said = "Come back with 5"; return "\"Come back with 5 coins.\""; }, {help:"feel"}),
    action("bye", "Say \"Another day\"", "For a player who said no", 4, 2, s => { s.said = "Another day"; return "\"Another day, then.\""; }, {help:"feel"})
  ],
  start:["talk.out>pay.in", "pay.out>give.in"],
  vars:[["answer","Their answer","string"],["coins","Coins","int"],["potion","Potions","int"]],
  cases:[["Says Yes, with 8 coins", "Yes", 8, 3, 1, ""], ["Says Yes, with 2 coins", "Yes", 2, 2, 0, "Come back with 5"], ["Says No, with 8 coins", "No", 8, 8, 0, "Another day"], ["Says Yes, with exactly 5", "Yes", 5, 0, 1, ""]].map(([label, answer, coins, left, potion, said]) => ({
    label, init:{answer, coins, potion:0, said:""}, events:["talk"], goal:(s, r) => {
      const asked = r.visited.includes("ask");
      if (!asked) return {at:"talk.out", why:"Nobody asked the player anything. Ask the player should come first."};
      if (s.coins < 0) return {at:"ask.r1", why:`They said Yes with ${coins} coins, and now they have ${show(s.coins)}. Check that they can pay before you take anything.`};
      if (answer === "No" && s.coins !== coins) return {at:"ask.r2", why:"They said No and still paid. The No route should not reach Take 5 coins."};
      if (potion && s.coins === coins && !s.potion) return {at:r.visited.includes("br") ? "br" : "ask.r1", why:`They said Yes with ${coins} coins and got nothing. ${coins === 5 ? "5 is enough for something that costs 5." : "Follow the Yes route."}`};
      if (s.potion !== potion) return s.potion ? {at:"give", why:"They got a potion without paying for it."} : {at:"pay.out", why:"They paid 5 coins and there is no potion."};
      if (s.coins !== left) return {at:"pay", why:`They should have ${left} coins left, but they have ${s.coins}.`};
      if (s.said !== said) return !s.said ? {at:answer === "No" ? "ask.r2" : "br.f", why:`The player ${answer === "No" ? "said No" : "could not pay"}, and the shopkeeper said nothing. They will think that the game is broken.`} : {at:answer === "No" ? "ask.r2" : said ? "br.f" : "br", why:`The shopkeeper said "${s.said}". Does that fit what the player did?`};
    }})),
  scene:s => floor + guy(66, 70) + `<g transform="translate(150 0)">${guy(62, 70)}<path d="M20 88h40v28h-40z" fill="var(--wood)" stroke="var(--ink)" stroke-width="2.500"/></g>` + txt(79, 58, s.answer) + (s.said ? `<path d="M150 22h140v28h-56l-10 10-2-10h-72z" fill="var(--card)" stroke="var(--ink)" stroke-width="2.500"/>` + txt(220, 41, s.said) : "") + coinAt(20, 24, 9) + txt(36, 29, show(s.coins), "start") + (s.potion ? '<path d="M104 86h8v8l8 14a5 5 0 01-4 8h-16a5 5 0 01-4-8l8-14z" fill="var(--fire)" stroke="var(--ink)" stroke-width="2.500"/>' : ""),
  exp:{q:"What is the lowest number of coins that buys a potion?", fields:[["coins","Coins",0,20]], hit:s => s.coins === 0 && s.potion === 1, tell:s => `The player has ${show(s.coins)} coins and ${s.potion} ${s.potion === 1 ? "potion" : "potions"}.`,
    after:"5 coins, which leaves them with 0. At least 5 includes 5 itself."},
  hints:["Ask before you take. What are the two things that could stop this sale?",
    "Yes goes into Can they pay? and No goes into a goodbye. The Condition comes from Coins, through Compare.",
    "Wire the event into Ask the player, Yes into Can they pay?, and No into Say \"Another day\". Wire True into Take 5 coins, and False into Say \"Come back with 5\"."],
  par:"There are three endings: a sale, not enough coins, and no thank you. Each one tells the player what happened. An answer with no ending feels like a bug.",
  rows:[
    [["Create Widget, then On Clicked (Yes)", [["exec","The Yes button"]]], "yesButton.onClick.AddListener(Buy);"],
    [["Branch", [["bool","Condition: Coins >= 5"]]], "if (coins >= 5)\n{"],
    [["Set Coins, then Add Item", [["int","Coins \u2212 5"],["string","Item: Potion"]]], "    coins -= 5;\n    bag.Add(\"Potion\");\n}"],
    [["Set Text, from False", [["string","Come back with 5"]]], "else\n    speech.text = \"Come back with 5\";"],
    [["On Clicked (No)", [["exec","The No button"]]], "noButton.onClick.AddListener(SayGoodbye);"]],
  just:["The player said Yes. Why does the rule still need a Branch?", "You could start with: Yes only means…"],
  reflect:["Plan a choice for your own game. What does each answer change?", "You could start with: If they say yes…"]
}];
const CORE = 8, CH1 = 10, CH2 = 18;   // My Game opens after CORE levels. Chapter 1 is the first CH1 levels, and chapter 2 goes on to CH2
const CHAPTERS = [{name:"Rules", from:0, to:CH1, is:"One rule at a time: what starts it, what it checks and what it changes."}, {name:"Systems", from:CH1, to:CH2, is:"Several rules that work together. This is how weapons, enemies and saved games are built."}, {name:"Extend", from:CH2, to:LEVELS.length, is:"Ideas to take straight into My Game. They are optional, and you can do them in any order."}];
const chapterOf = i => i < CH1 ? 0 : i < CH2 ? 1 : 2;
/* What a learner could do in My Game with the idea from each level: the rule or page to open, then the suggestion. */
const MINE = [
  ["set", "Add a variable of your own, such as Lives. Choose its type, and use it in one of your events."],
  ["exit", "Make the exit ask a question before it lets the player win. A Branch with Get Coins Left and Compare is enough."],
  ["coin", "Give the player a bonus when the score reaches a number that you choose. Compare asks the question, and Branch acts on the answer."],
  ["enemy", "When an enemy hits the player, take the HP away first. Then ask whether it has run out."],
  ["start", "Change every enemy as the game starts. Wire Get All Actors of Class to For Each Loop, and give the loop body one thing to do."],
  ["medkit", "Give the medkit an event: heal the player, and then remove the medkit. Nothing runs until they touch it."],
  ["kit", "Make a class of your own from the empty one. Decide which components it needs, and what each of them adds."],
  ["enemy", "When an enemy touches the player, get one of its components and switch it off. Without Movement, it freezes."],
  ["func", "Find two events that do the same job. Build that job once in a function, and call it from both."],
  ["tick", "Make something happen as time goes by, such as losing 1 HP every second. Standing still is then a risk."],
  ["set", "Make a String array of messages and an Integer called Index. Show the message at that index, then add 1 and use the remainder to go back to the start."],
  ["action", "Give Space a cooldown. After the action, set a Boolean to false, Wait for a second, and set it to true again."],
  ["set", "Give your guards states. Add a variable, set its type to Enum, and write Patrol and Chase on its list. Then use its Switch in the Timer (Every Second) event, so that each state has its own route."],
  ["action", "Use Find Nearest Actor to find the closest enemy, and push it away. You know now what that node does on the inside."],
  ["fire", "Use Spawn Projectile and choose where it goes. Then use Launch Character to knock back whatever it hits."],
  ["kit", "Make two classes, and give each its own event for being hit by a shot. The shot never needs to know which is which."],
  ["func", "Make two functions that both start on the same event. Neither needs to know about the other, and you can add a third at any time."],
  ["set", "Look at your variables and decide which ones a save file would need. Write your reasons under What did you improve, and why?"],
  ["key", "Add a String array called Bag. When the player touches a key, add \"Key\" to it. At a door, ask Contains Item, then open the door and take the Key out."],
  ["exit", "Draw three rooms or more in Level. In this event, wire Get All Rooms to Array Without Item, that to Random Array Item, and that to Open Level. For Leave out, use Get Current Room."],
  ["exit", "Give the exit two conditions and join them with AND, OR Boolean. For example, no coins left and at least 50 HP."],
  ["tick", "Make a clock. Add 1 to a variable every second, then use Maths and Round to work out the minutes and the seconds. Append puts them on the screen."],
  ["kit", "Make a class with a Health component, and place three of its actors in the level. Use Self in its events, and check that each one keeps its own HP."],
  ["start", "Spawn a row of enemies when the game starts. Use For Loop with Spawn Enemy at Location, and a variable that moves X along each time."],
  ["tick", "Add a trigger box in Level. Every second, ask Is Overlapping Trigger Box, and then heal the player or hurt them."],
  ["tick", "Every second, go through all the enemies and ask Line of Sight To. Chase the player if the answer is true, and walk back and forth if it is false."],
  ["defeat", "Make a defeated enemy explode. Sphere Overlap Actors finds the enemies near it, and For Each Loop hurts them. Use Completed to remove the one that exploded."],
  ["zone", "Turn a trigger box into a shop. Ask Player, check that they can pay, and only then take the coins."]
];

