"use strict";
// Test questions, lessons, bugs, engine projects and lesson plans (QUIZ, LESSONS, BUGS, WORKS, DUELS, JAM, SESSIONS).
/* ---------- Test questions. Two versions of most, so a retake is not a repeat. ---------- */
const QUIZ = [
  {kind:"sort", topic:"Data types", lv:0, q:"Put each value into its data type.", v:[
    [["12","int"],["3.75","float"],["\"Level 2\"","string"],["false","bool"],["\"7\"","string"]],
    [["0.5","float"],["\"true\"","string"],["true","bool"],["250","int"],["\"Boss\"","string"]]],
    why:"Quotes always mean String, even around a number or the word true. A decimal point means Float."},
  {kind:"sort", topic:"What each node does", lv:4, q:"Which node would you use for each job?", bins:["Branch","Compare","Maths","For each item"], v:[
    [["Choose between two routes","Branch"],["Ask whether HP is below 20","Compare"],["Work out Score \u00d7 2","Maths"],["Check every item in a bag","For each item"],["Turn two numbers into true or false","Compare"]],
    [["Send the signal through True or False","Branch"],["Ask whether Ammo is equal to 0","Compare"],["Work out Gold \u2212 30","Maths"],["Do the same thing to every enemy","For each item"],["Turn two numbers into a new number","Maths"]]],
    why:"Compare gives true or false. Maths gives a number. Branch uses a true or false to pick a route. For each item repeats its body once per item."},
  {kind:"choose", topic:"Branching", lv:1, q:"The boss is defeated. Which node runs last?", v:[["gold",">=",50],["silver",">",50]],
    why:v => `Score is 50. The check 50 ${sign(v[1])} 50 is ${v[0] === "gold"}, so the signal leaves through ${v[0] === "gold" ? "True and gives gold" : "False and gives silver"}.`},
  {kind:"compare", topic:"Comparisons", lv:2, v:[["The alarm rings when Stealth is 40 or lower.","Stealth",40,["<=:40","<:41"],[39,40,41]],["The bonus opens when Score is more than 200.","Score",200,[">:200",">=:201"],[199,200,201]]],
    why:v => v[2] === 40 ? "\"40 or lower\" includes 40 itself, so it needs \"at most 40\"." : "\"More than 200\" does not include 200 itself, so it needs \"greater than 200\"."},
  {kind:"order", topic:"Order of operations", lv:3, v:[["The player drinks a potion. HP must never show above 100. Put the steps in order.",["Event: player drinks potion","HP = HP + 50","Clamp HP from 0 to 100","Update health bar"]],["The player buys a sword for 30 gold. Put the steps in order.",["Event: player presses Buy","Check: is Gold at least 30?","Gold = Gold \u2212 30","Update gold counter"]]],
    why:v => v[1][1][0] === "H" ? "Change HP, tidy it up, then show it. The bar would show a wrong value if it updated any earlier." : "Check before you change anything, then change the state, then show it."},
  {kind:"trace", topic:"Loops", lv:4, q:"Follow the loop. What number does the display show at the end?", v:[[[30,0,12,0,5],3],[[0,8,40,0,0,21,3],4]],
    why:v => `The loop checks all ${v[0].length} enemies, but only adds 1 for those with HP greater than 0. That is ${v[1]}. The display updates once, after the loop.`},
  {kind:"wire", topic:"Events and targets", lv:7, q:"Wire this up so that walking over a coin adds 1 to the score and removes that coin.", v:[0],
    why:() => "Only the overlap event fires at the moment of contact. Every frame would score constantly, and Game starts would score before anyone moved. Remove object also needs a target: the coin that was touched."},
  {kind:"parts", topic:"Components", lv:6, v:[["A floating coin. You can see it, and it notices when the player touches it. It stays still and cannot be damaged.",["Mesh","Collider"]],["An invisible patrol guard. You cannot see it. It walks around, notices the player, and can be defeated.",["Collider","Movement","Health"]]],
    q:"Switch on only the components this object needs.", why:v => `It needs ${v[1].join(", ")}. Each ability in the description matches one component.`},
  {kind:"code", topic:"Using a component from code", lv:7, q:"A bomb should do 10 damage to anything that has Health. Complete the Unity code.", v:[0],
    why:() => "Get the component from the other object, check it is not null, then call the function on the component you got back."},
  {kind:"number", topic:"Functions", lv:8, q:"Read the code from top to bottom. What does the last line leave behind?", v:[
    ["void TakeDamage(int amount)\n{\n    hp = hp - amount;\n}\n\nhp = 100;\nTakeDamage(10);\nTakeDamage(40);", "HP", 50, "The function runs twice. The first call takes 10 and the second takes 40, so 100 becomes 90 and then 50."],
    ["void AddCoins(int amount)\n{\n    coins = coins + amount * 2;\n}\n\ncoins = 5;\nAddCoins(3);\nAddCoins(1);", "Coins", 13, "The function doubles whatever it is handed. The calls add 6 and then 2, so 5 becomes 11 and then 13."]],
    why:v => v[3]},
  {kind:"code", topic:"Delta time", lv:9, q:"This script should move an object at 5 metres a second on any computer. Complete it.", v:[
    ["public float moveSpeed = 5f;\n\nvoid @0\n{\n    float distance = moveSpeed @1 @2;\n    transform.Translate(0, 0, distance);\n}", [["Update()", ["Start()", "Update()", "OnTriggerEnter(Collider other)"]], ["*", ["+", "/", "*"]], ["Time.deltaTime", ["60", "Time.deltaTime", "Time.time"]]]]],
    why:() => "Update runs on every frame. Multiplying the speed by Time.deltaTime gives the distance for one frame, however long that frame was."},
  {kind:"blame", topic:"Debugging", lv:1, at:"bug", q:"Read what the player says, then select the node that is to blame.", v:["shop", "gate"], why:v => FAULTS[v].why}
];
/* The test for chapter 2. It uses the same kinds of question. */
const QUIZ2 = [
  {kind:"number", topic:"Lists and index", lv:10, q:"Read the code from top to bottom. What does the last line leave behind?", v:[
    ["// weapons holds: Sword, Bow, Bomb, Staff\nindex = 2;\nindex = (index + 1) % weapons.Count;\nindex = (index + 1) % weapons.Count;", "Index", 0, "There are 4 items. 2 becomes 3, and then 4 % 4 is 0, so the wheel is back at the Sword."],
    ["// points holds: Gate, Tower, Bridge\nindex = 1;\nindex = (index + 1) % points.Count;\nindex = (index + 1) % points.Count;\nindex = (index + 1) % points.Count;", "Index", 1, "There are 3 items, so three steps go all the way round: 1, 2, 0, 1."]], why:v => v[3]},
  {kind:"order", topic:"Cooldowns", lv:11, v:[["The player dashes. They must not be able to dash again for 2 seconds. Put the steps in order.",["Event: player presses dash","Check: is Can dash true?","Dash, and set Can dash to false","Wait 2 seconds","Set Can dash to true"]],["An enemy hits the player, who then cannot be hurt for 1 second. Put the steps in order.",["Event: enemy touches player","Check: is Safe false?","Lose HP, and set Safe to true","Wait 1 second","Set Safe to false"]]],
    why:() => "Check the Boolean first, act, close the gate, wait, and then open it again. If the wait comes before the gate closes, a second press slips through."},
  {kind:"sort", topic:"State machines", lv:12, q:"A guard has three states. Put each line where it belongs.", bins:["Patrol","Chase","Attack"], v:[
    [["Walk to the next point on the route","Patrol"],["Player seen: change to Chase","Patrol"],["Run towards the player","Chase"],["Player lost: go back to the route","Chase"],["Swing the sword","Attack"]],
    [["Player close enough: change to Attack","Chase"],["Stand at the gate and look around","Patrol"],["Wait for the swing to finish","Attack"],["Player out of reach: change to Chase","Attack"],["Follow the player round the corner","Chase"]]],
    why:"Each state holds two things: what to do while it lasts, and what makes it change."},
  {kind:"code", topic:"Searching a list", lv:13, q:"This should find the enemy with the least HP. Complete the Unity code.", v:[
    ["int lowest = @0;\nEnemy weakest = null;\n\nforeach (Enemy enemy in enemies)\n{\n    if (enemy.hp @1 lowest)\n    {\n        lowest = @2;\n        weakest = enemy;\n    }\n}", [["9999", ["0", "9999", "null"]], ["<", [">", "<", "=="]], ["enemy.hp", ["enemy.hp", "weakest", "0"]]]]],
    why:() => "Start with a number that anything can beat. When an enemy has less, remember both how much HP it has and which enemy it is."},
  {kind:"code", topic:"Vectors", lv:14, q:"This should give a velocity that flies to the target at a steady speed. Complete it.", v:[
    ["Vector3 way = @0;\nVector3 velocity = way@1 * @2;", [["target.position - transform.position", ["transform.position - target.position", "target.position - transform.position", "target.position"]], [".normalized", [".magnitude", ".normalized", ".position"]], ["speed", ["Time.time", "way", "speed"]]]]],
    why:() => "Where you want to be, minus where you are. Normalise it so that its length is 1, and then speed is the only thing that sets how fast."},
  {kind:"sort", topic:"Choosing the right tool", lv:15, q:"Which tool fits each job?", bins:["Interface","Event dispatcher","Save file"], v:[
    [["Press E on doors, chests and people","Interface"],["The player dies, and five things react","Event dispatcher"],["Remember which levels are unlocked","Save file"],["A spell that hits crates, enemies and walls","Interface"],["The boss is beaten: open the gate and start the music","Event dispatcher"]],
    [["Keep the volume setting until next time","Save file"],["An explosion hurts anything that can be hurt","Interface"],["Score changed: update the HUD and check for a medal","Event dispatcher"],["Pick up keys, coins and potions with one rule","Interface"],["Bring back the best time tomorrow","Save file"]]],
    why:"An interface sends one message to one object, which answers in its own way. A dispatcher tells everybody who signed up. A save file outlasts the game."},
  {kind:"code", topic:"Event dispatchers", lv:16, q:"The HUD should update whenever the player is hurt. Complete the code.", v:[
    ["// On the player\npublic event Action OnHurt;\n\nvoid TakeDamage(int amount)\n{\n    hp -= amount;\n    @0;\n}\n\n// On the HUD\nvoid OnEnable()\n{\n    player.OnHurt @1 @2;\n}", [["OnHurt?.Invoke()", ["OnHurt?.Invoke()", "hud.Refresh()", "OnEnable()"]], ["+=", ["=", "+=", "=="]], ["Refresh", ["Refresh", "TakeDamage", "player"]]]]],
    why:() => "The player announces it with Invoke and never mentions the HUD. The HUD signs itself up with +=."},
  {kind:"order", topic:"Saving data", lv:17, v:[["The game starts, and it should show the best score so far. Put the steps in order.",["Event: game starts","Check: is there a save file?","Load the save file","Best = the number in the file","Show Best on the screen"]],["The game ends. Keep the score if it is a new best. Put the steps in order.",["Event: game over","Check: is Score greater than Best?","Best = Score","Write Best to the save file"]]],
    why:() => "Check before you load, because the first time there is no file. Check before you save, or a bad score replaces a good one."}
];
/* Two small broken rules for the debugging question. */
const FAULTS = {
  shop:{say:"A potion costs 30 gold. I have exactly 30, but the shop will not sell it to me.", right:"cmp", why:"The player has 30, and 30 is not greater than 30. Compare should ask whether Gold is at least 30.",
    names:["Player buys potion", "Gold", "Holds 30", "Number > 30", "Give potion", "Say \"Not enough gold\""], yes:"t"},
  gate:{say:"The gate should open from level 10. I am level 12 and it sends me away. My friend is level 3 and walked straight in.", right:"br", why:"Compare gives the right answer both times. The Branch has its two routes the wrong way round.",
    names:["Player touches gate", "Player level", "Holds 12", "Number \u2265 10", "Open gate", "Say \"Come back later\""], yes:"f"}
};
const faultGraph = ({names:n, yes}) => ({cols:4, gap:34, nodes:[event("ev", n[0], 1, 1), {id:"val", title:n[1], does:n[2], kind:"calc", c:1, r:2, ins:[], outs:[P("v","int","Value")]},
    {id:"cmp", title:"Compare", does:n[3], kind:"cmp", c:2, r:2, ins:[P("a","int","Number")], outs:[P("v","bool","Answer")]}, branch("br", "Branch", 3, 1), action("yes", n[4], "", 4, 1), action("no", n[5], "", 4, 2)],
  start:["ev.out>br.in", "val.v>cmp.a", "cmp.v>br.c", `br.${yes}>yes.in`, `br.${yes === "t" ? "f" : "t"}>no.in`]});
const QUIZ_WIRE = {title:"", cols:3, gap:34, nodes:[event("tick", "Every frame", 1, 1), Object.assign(event("over", "Player overlaps coin", 1, 2), {outs:[OUT, P("coin", "ref", "Touched coin")]}), event("start", "Game starts", 1, 3),
    action("gone", "Remove object", "Takes the target out of the game", 3, 1, (s, read) => { read("t"); s.here = false; return "The coin is gone."; }, {ins:[IN, P("t", "ref", "Target object")], outs:[OUT]}), action("add", "Add to score", "Score = Score + 1", 2, 1, s => { s.score++; return `Score is ${s.score}.`; }, {outs:[OUT]})],
  cases:[["over", 1, false], ["tick", 0, true], ["start", 0, true]].map(([e, n, coin]) => ({label:e, init:{score:0, here:true, coin:{kind:"actor", label:"Coin"}}, events:[e], goal:s => s.score === n && s.here === coin ? null : {at:e, why:"-"}}))};
const quizGraph = v => ({cols:4, gap:34, nodes:[event("ev", "Boss defeated", 1, 1), {id:"score", title:"Score", does:"Holds 50", kind:"calc", c:1, r:2, ins:[], outs:[P("v","int","Value")]},
    {id:"cmp", title:"Compare", does:`Number ${sign(v[1])} ${v[2]}`, kind:"cmp", c:2, r:2, ins:[P("a","int","Number")], outs:[P("v","bool","Answer")]}, branch("br", "Branch", 3, 1),
    action("gold", "Give gold medal", "", 4, 1), action("silver", "Give silver medal", "", 4, 2)],
  start:["ev.out>br.in", "score.v>cmp.a", "cmp.v>br.c", "br.t>gold.in", "br.f>silver.in"]});
const CODE_GAPS = [["other.GetComponent<Health>()", ["other.AddComponent<Health>()", "other.GetComponent<Health>()", "GetComponent<Health>()"]], ["!=", ["==", "!="]], ["health.TakeDamage(10)", ["other.TakeDamage(10)", "health.TakeDamage(10)", "TakeDamage(health)"]]];

/* ---------- Lessons: every data type and block, taught before it is needed ----------
   is: what it is. use: what it is for. demo: something to try (s = state, ctl = controls,
   view = picture). ask: a quick check. ue / cs: engine names, shown once lv is solved. */
/* The lessons run without any sound too, so these only play when the Sound section is there. */
const ping = (n, o) => { if (typeof sfx === "function") sfx(n, o); }, hum = (el, get) => { if (typeof tuneBeside === "function") tuneBeside($(".try", el) || el, get); };
const hush = () => typeof S !== "undefined" && S.mute ? " Sound is switched off. There is a Sound button under Watch, and at the top of the page." : "";
const mini = (cat, title, body, on) => `<div class="mini c-${cat} ${on ? "active" : ""}"><b>${esc(title)}</b>${body ? `<span>${body}</span>` : ""}</div>`;
const link = (type, on, label) => `<div class="lk t-${type} ${on === false ? "off" : ""}"><small>${label == null ? "" : esc(label)}</small><i></i></div>`;
const row = (...x) => `<div class="flow">${x.join("")}</div>`;
const tell = s => `<p class="tell">${s}</p>`;
const pic = (body, h) => `<svg class="scene" viewBox="0 0 300 ${h || 128}" aria-hidden="true">${body}</svg>`;
const DOOR = (x, open, name) => (open ? `<path d="M${x} 40h44v76h-44z" fill="var(--card)" stroke="var(--ink)" stroke-width="3"/><path d="M${x} 40l-16 9v76l16-9z" fill="var(--wood)" stroke="var(--ink)" stroke-width="3"/>` : `<path d="M${x} 40h44v76h-44z" fill="var(--wood)" stroke="var(--ink)" stroke-width="3"/><circle cx="${x + 36}" cy="80" r="3.500" fill="var(--gold)"/>`) + txt(x + 22, 30, name);
const calc = (a, o, b) => ({">":a > b, "<":a < b, "==":a === b, "!=":a !== b, ">=":a >= b, "<=":a <= b, "+":a + b, "-":a - b, "*":a * b, "/":b ? Math.trunc(a / b) : null, "%":b ? a % b : null})[o];

const LESSONS = {
variable:{lv:0, group:"Data types", name:"Variable", is:"A variable is a named box that remembers one value.",
  use:["Anything the game must remember: HP, score, the player's name", "The name stays the same while the value changes", "Every variable has a type, which decides what may go in the box"],
  demo:{s:{hp:100}, ctl:[["do","Take a hit",s => s.hp = Math.max(0, s.hp - 25)],["do","Drink a potion",s => s.hp = Math.min(100, s.hp + 10)]],
    view:s => `<div class="box t-int"><small>Name</small><b>HP</b><small>Type</small><b style="color:var(--c)">Integer</b><small>Value</small><b class="v">${s.hp}</b></div>` + pic(floor + guy(137, 70, s.hp === 0) + bar(75, 24, 150, s.hp))},
  ask:["The player loses 25 HP. What changes?", ["The name of the variable", "The value inside it", "The type of the variable"], 1, "The box is still called HP and still holds an Integer. Only the value inside is different."],
  ue:"a variable in the My Blueprint panel", cs:"a field, such as public int hp = 100;"},
int:{lv:0, group:"Data types", type:"int", name:"Integer", is:"An Integer is a whole number. It can be negative, but it never has a decimal point.",
  use:["Things you count: ammo, coins, lives, level number", "Scores and HP in many games"],
  demo:{s:{v:6}, ctl:[["num","v","Ammo",-5,12,.5]],
    view:s => Number.isInteger(s.v) ? pic(Array.from({length:Math.max(0, s.v)}, (_, i) => `<path d="M${14 + i * 23} 76V44q0-12 9-16 9 4 9 16v32z" fill="var(--gold)" stroke="var(--ink)" stroke-width="2"/>`).join("") + (s.v < 1 ? txt(150, 56, "No bullets to draw") : ""), 96) + tell(`<b>${show(s.v)}</b> is a whole number, so it fits in an Integer.`) : tell(`<b>${show(s.v)}</b> has a decimal part. You cannot have half a bullet, and an Integer cannot hold it. That needs a Float.`)},
  ask:["Which of these should be an Integer?", ["How many coins the player has", "How fast the player runs, in metres a second", "The player's name"], 0, "You count coins one at a time, so the answer is always a whole number."],
  ue:"Integer", cs:"int"},
float:{lv:0, group:"Data types", type:"float", name:"Float", is:"A Float is a number that can have a decimal point.",
  use:["Things you measure: speed, distance, jump height", "Timers and cooldowns, such as 0.5 seconds", "Volume, or how full a bar is"],
  demo:{s:{v:4.5}, ctl:[["range","v","Move speed",0,10,.5]],
    view:s => pic(floor + `<g ${s.v ? `class="run-by" style="animation-duration:${(9 / s.v).toFixed(2)}s"` : ""}>${guy(20, 70)}</g>`) + tell(`Move speed is <b>${s.v.toFixed(1)}</b> metres a second. A Float lets you tune it finely, between 4 and 5 for example.`)},
  ask:["Why is a Float better than an Integer for move speed?", ["It uses less memory", "You can set in-between speeds such as 4.5", "It makes the player faster"], 1, "With an Integer you could only choose 4 or 5. A Float allows everything in between."],
  ue:"Float", cs:"float, written with an f: 4.5f"},
bool:{lv:0, group:"Data types", type:"bool", name:"Boolean", is:"A Boolean is a yes or no answer. It can only be true or false.",
  use:["Yes or no questions: is the door open? Does the player have the key?", "Switching something on or off", "Deciding which way the game goes next, which you will do in level 2"],
  demo:{s:{v:false}, ctl:[["flip","v","Door is open"]], view:s => pic(floor + DOOR(128, s.v, "")) + tell(`Door is open = <b>${s.v}</b>. There is no third choice.`)},
  ask:["Which question does a Boolean answer?", ["How many enemies are left?", "Is the player on the ground?", "What is this weapon called?"], 1, "\"Is the player on the ground?\" is either true or false. The others need a number and some text."],
  ue:"Boolean", cs:"bool"},
string:{lv:0, group:"Data types", type:"string", name:"String", is:"A String is text. It is written inside quotes, like \"Nova\".",
  use:["Names, dialogue and messages on screen", "Anything players read, not anything you do maths with"],
  demo:{s:{v:"Nova"}, ctl:[["text","v","Name label"]], view:s => pic(floor + guy(137, 70) + txt(150, 52, s.v)) + tell(/^\s*-?\d+(\.\d+)?\s*$/.test(s.v) ? `<b>"${esc(s.v)}"</b> looks like a number, but in quotes it is only text. The game cannot do maths with it.` : `The game stores <b>"${esc(s.v)}"</b>, which is ${s.v.length} ${s.v.length === 1 ? "character" : "characters"} of text.`)},
  ask:["What type is \"100\", with the quotes?", ["Integer", "String", "Float"], 1, "Quotes always mean text. Without quotes, 100 would be an Integer."],
  ue:"String (use Text for words players see)", cs:"string"},
exec:{lv:0, group:"Data types", type:"exec", name:"Nodes, pins and event flow", is:"A node does one job. Event flow is the signal that travels along the arrow-shaped pins and tells each node when to run.",
  use:["Inputs are on the left of a node and outputs are on the right", "Arrow pins say when something happens. Coloured pins carry a value", "The first node in a chain is an event, such as Game starts. It sends the signal"],
  demo:{s:{i:0}, ctl:[["do","Send the signal on",s => s.i = (s.i + 1) % 4]],
    view:s => row(mini("event", "Jump pressed", "The start", s.i === 1), link("exec", s.i > 1), mini("act", "Play sound", "", s.i === 2), link("exec", s.i > 2), mini("act", "Jump", "", s.i === 3)) + pic(floor + guy(137, s.i === 3 ? 34 : 70) + (s.i === 2 ? txt(200, 80, "Hup!") : "")) + tell(["Nothing has happened yet. The nodes wait for a signal.", "The event fires. This is what starts everything.", "The signal reaches Play sound, so it runs.", "Then the signal moves on to Jump."][s.i])},
  ask:["A node has no wire on its arrow pin. When does it run?", ["Straight away", "Never, because no signal reaches it", "At the end"], 1, "A node that needs event flow only runs when a signal arrives. No wire means no signal."],
  ue:"the white execution pins and wires", cs:"the order of the lines, from top to bottom"},

get:{lv:1, group:"Get and set", name:"Get", is:"A Get node reads a variable and passes its value along the wire. Reading never changes it.",
  use:["Showing a value: get Score, then put it on screen", "Checking a value: get Has key, then decide", "It has no arrow pins, because it simply answers whenever another node asks"],
  demo:{s:{hp:80, seen:null}, ctl:[["do","Lose 10 HP",s => { s.hp = Math.max(0, s.hp - 10); }],["do","Update the display",s => s.seen = s.hp]],
    view:s => row(mini("data", "Get HP", ""), link("int", true, s.hp), mini("act", "Update display", "")) + `<div class="boxes"><div class="box t-int"><small>HP right now</small><b class="v">${s.hp}</b></div><div class="box"><small>Display shows</small><b class="v">${s.seen ?? "?"}</b></div></div>` + tell(s.seen == null ? "Update the display to read HP for the first time." : s.seen === s.hp ? "The display matches, because it has just read HP." : "HP has changed, but the display has not read it again yet.")},
  ask:["You use Get Score five times. What happens to the score?", ["It goes up by 5", "Nothing", "It resets to 0"], 1, "Get only looks. To change a value you need a Set or Change node."],
  ue:"a Get node, made by dragging the variable into the graph", cs:"simply using the name: hp"},
branch:{lv:1, group:"Decide", name:"Branch", is:"A Branch is a fork in the road. It looks at a Boolean and sends the signal one way for true and the other way for false.",
  use:["If the player has the key, open the door. If not, say it is locked", "If HP is 0, end the game. If not, carry on", "Any time a rule contains the word \"if\""],
  demo:{s:{v:true, go:false}, ctl:[["flip","v","Has key",s => s.go = false],["do","Send a signal",s => s.go = true]],
    view:s => `<div class="fork">${row(mini("event", "Touch door", "", s.go), link("exec", s.go), mini("flow", "Branch", `Condition: <b>${s.v}</b>`, s.go))}<div>${row(link("exec", s.go && s.v, "True"), mini("act", "Open door", "", s.go && s.v))}${row(link("exec", s.go && !s.v, "False"), mini("act", "Say \"Locked\"", "", s.go && !s.v))}</div></div>` + tell(s.go ? `Condition is ${s.v}, so the signal left through ${s.v ? "True" : "False"}. The other route did not run.` : "Set Has key, then send a signal. Which way will it go?")},
  ask:["Condition is false. What runs?", ["Whatever is wired to True", "Whatever is wired to False", "Both, one after the other"], 1, "A Branch picks exactly one route each time a signal arrives."],
  ue:"Branch", cs:"if (hasKey) { … } else { … }"},

cmp:{lv:2, group:"Decide", name:"Compare", is:"Compare asks a question about two values. The answer is always a Boolean: true or false.",
  use:["Is HP less than 20? Then flash the screen red", "Is Score at least 100? Then unlock the bonus", "Its answer goes into a Branch, which needs a true or false"],
  demo:{s:{a:5, o:">", b:3}, ctl:[["num","a","Ammo",0,20],["pick","o","is",OPS],["num","b","this number",0,20]],
    view:s => { const v = calc(s.a, s.o, s.b); return row(mini("data", "Compare", `${show(s.a)} ${sign(s.o)} ${show(s.b)}`), link("bool", true, v), mini("flow", "Branch", v ? "goes True" : "goes False")) + tell(`"Is ${s.a} ${OPS[s.o]} ${s.b}?" The answer is <b>${v}</b>.${s.a === s.b ? " The two numbers are equal here, which is where most mistakes happen. Try \"greater than\" and \"at least\"." : ""}`); }},
  ask:["What does Compare send out?", ["The bigger number", "true or false", "Both numbers"], 1, "Compare only answers the question. It does not choose a route or change a number."],
  ue:"Greater (>), Less (<), Equal (==) and similar nodes", cs:"> < >= <= == !="},
math:{lv:2, group:"Decide", name:"Maths", is:"Maths takes two numbers and works out a new one.",
  use:["Ammo \u2212 1 after a shot", "Damage \u00d7 2 for a critical hit", "It only works out the answer. To keep the answer, send it to a node that sets a variable"],
  demo:{s:{a:7, o:"-", b:2}, ctl:[["num","a","First number",-50,50],["pick","o","do this",MATHS],["num","b","Second number",-50,50]],
    view:s => { const v = calc(s.a, s.o, s.b); return row(mini("data", "Maths", `${show(s.a)} ${sign(s.o)} ${show(s.b)}`), link("int", v != null, v == null ? "?" : show(v)), mini("act", "Set a variable", v == null ? "" : `to ${show(v)}`)) + tell(v == null ? "Nothing can be divided by 0, so there is no answer. A real game would report an error." : `${show(s.a)} ${sign(s.o)} ${show(s.b)} = <b>${show(v)}</b>.${s.o === "/" && s.a % s.b ? " These are Integers, so the part after the decimal point is thrown away." : ""}`); }},
  ask:["Ammo is 6. Maths works out Ammo \u2212 1, but nothing sets Ammo. What is Ammo now?", ["5", "6", "\u22121"], 1, "Maths gives the answer 5, but the variable still holds 6 until something sets it."],
  ue:"Add, Subtract, Multiply and Divide nodes", cs:"+ \u2212 * /"},
remainder:{lv:2, group:"Decide", name:"Remainder", is:"The remainder is what is left over after dividing. 65 \u00f7 60 is 1 with 5 left over, so the remainder is 5.",
  use:["Clocks: the remainder after dividing by 60 always runs from 0 to 59, then starts again", "Every 10 seconds: ask whether the remainder after dividing by 10 is equal to 0", "Taking turns: the remainder after dividing by 2 swaps between 0 and 1"],
  demo:{s:{v:58}, ctl:[["range","v","Seconds so far",0,200,1],["do","Let one second pass",s => s.v = Math.min(200, s.v + 1)]],
    view:s => { const m = Math.trunc(s.v / 60), k = s.v % 60, a = k / 60 * 6.2832 - 1.5708; return `<div class="boxes"><div class="box t-int"><small>${s.v} \u00f7 60</small><b class="v">${m}</b></div><div class="box t-int"><small>Remainder</small><b class="v">${k}</b></div></div>` + pic(`<circle cx="150" cy="58" r="46" fill="var(--card)" stroke="var(--ink)" stroke-width="3"/>` + Array.from({length:12}, (_, i) => { const q = i / 12 * 6.2832; return `<path d="M${(150 + Math.cos(q) * 38).toFixed(1)} ${(58 + Math.sin(q) * 38).toFixed(1)}L${(150 + Math.cos(q) * 43).toFixed(1)} ${(58 + Math.sin(q) * 43).toFixed(1)}" stroke="var(--ink)" stroke-width="3"/>`; }).join("") + `<path d="M150 58L${(150 + Math.cos(a) * 34).toFixed(1)} ${(58 + Math.sin(a) * 34).toFixed(1)}" stroke="var(--fire)" stroke-width="4" stroke-linecap="round"/>` + txt(212, 64, `${m}:${String(k).padStart(2, "0")}`, "start"), 116) + tell(s.v < 60 ? `${s.v} is less than 60, so nothing has been divided out yet. The remainder is <b>${k}</b>.` : `${m} full ${m === 1 ? "minute" : "minutes"}, and <b>${k}</b> ${k === 1 ? "second" : "seconds"} left over.`); }},
  ask:["The game has run for 130 seconds. What is the remainder after dividing by 60?", ["2", "10", "70"], 1, "130 is two lots of 60, which is 120, with 10 left over."],
  no:{0:"2 is how many whole minutes there are. The remainder is what is left after them.", 2:"70 still has another 60 inside it. Take that out as well."},
  ue:"the % node, called Modulo", cs:"seconds % 60"},
round:{lv:3, group:"Decide", name:"Round", is:"Round turns a Float into a whole number, so it fits in an Integer.",
  use:["Showing 3 on screen when the timer holds 2.7", "Down drops the decimal part. Up goes to the next whole number", "Integer pins refuse a Float, and this is how you make it fit"],
  demo:{s:{v:2.7}, ctl:[["range","v","Number going in",0,10,.1]], view:s => row(link("float", true, s.v.toFixed(1)), mini("data", "Round", ""), link("int", true, "")) + `<div class="boxes">${[["To the nearest", Math.round(s.v)], ["Down", Math.floor(s.v + 1e-9)], ["Up", Math.ceil(s.v - 1e-9)]].map(([a, b]) => `<div class="box t-int"><small>${a}</small><b class="v">${b}</b></div>`).join("")}</div>` + tell(Number.isInteger(s.v) ? "This is already a whole number, so all three agree." : `${s.v.toFixed(1)} sits between ${Math.floor(s.v)} and ${Math.ceil(s.v)}.`)},
  ask:["A countdown holds 0.4 seconds. Which one shows 1 until the time has really run out?", ["Round down", "Round up", "Round to the nearest"], 1, "0.4 rounds up to 1, and it only becomes 0 when nothing is left."],
  no:{0:"Down gives 0 while there is still time to play.", 2:"0.4 is closer to 0, so it would show 0 too early."},
  ue:"Round, Floor and Ceil", cs:"Mathf.RoundToInt, FloorToInt and CeilToInt"},

set:{lv:2, group:"Get and set", name:"Set and Change", is:"A Set node puts a new value into a variable. A Change node adds to the value that is already there.",
  use:["Set HP to 100 when the player restarts", "Change Seconds by 1 to count up. Set Seconds to 1 would write 1 every time, so it would never climb", "It has arrow pins, because it matters when the change happens"],
  demo:{s:{hp:100, n:-30, m:""}, ctl:[["num","n","Number",-100,100],["do","Set HP to it",s => { s.m = `Set replaced ${show(s.hp)} with ${show(s.n)}.`; s.hp = s.n; }],["do","Change HP by it",s => { const a = s.hp; s.hp += s.n; s.m = `Change worked out ${show(a)} ${s.n < 0 ? "\u2212" : "+"} ${Math.abs(s.n)} = ${show(s.hp)}.`; }]],
    view:s => `<div class="box t-int"><small>HP</small><b class="v">${show(s.hp)}</b></div>` + pic(bar(75, 16, 150, s.hp), 46) + tell(s.m || "HP is 100. Try both buttons with the same number.")},
  ask:["HP is 40. Which node takes it to 60?", ["Set HP to 20", "Change HP by 20", "Change HP by 60"], 1, "40 + 20 = 60. Set HP to 20 would leave it on 20."],
  ue:"a Set node", cs:"hp = 100;  or  hp += 20;"},
clamp:{lv:3, group:"Get and set", name:"Clamp", is:"Clamp keeps a number between a lowest and a highest value.",
  use:["HP that must never show below 0 or above 100", "Keeping the player inside the edges of the screen", "Run it after a change, to tidy up the result"],
  demo:{s:{v:130}, ctl:[["range","v","Number going in",-50,150,5]], view:s => { const v = Math.max(0, Math.min(100, s.v)); return row(link("int", true, show(s.v)), mini("act", "Clamp", "0 to 100"), link("int", true, v)) + pic(`<path d="M30 40h240" stroke="var(--line)" stroke-width="8" stroke-linecap="round"/><path d="M90 40h120" stroke="var(--int)" stroke-width="8"/>` + txt(90, 72, "0") + txt(210, 72, "100") + `<circle cx="${90 + s.v * 1.2}" cy="40" r="8" fill="none" stroke="var(--ink)" stroke-width="2.500" stroke-dasharray="3 3"/><circle cx="${90 + v * 1.2}" cy="40" r="8" fill="var(--gold)" stroke="var(--ink)" stroke-width="2.500"/>`, 84) + tell(v === s.v ? `${s.v} is already between 0 and 100, so nothing changes.` : `${show(s.v)} is outside the limits, so it becomes <b>${v}</b>.`); }},
  ask:["Clamp is set to 0 and 100. What does 64 become?", ["0", "64", "100"], 1, "64 is already inside the limits, so Clamp leaves it alone."],
  ue:"Clamp (Integer)", cs:"Mathf.Clamp(hp, 0, 100)"},

list:{lv:4, group:"Repeat", type:"list", name:"List", is:"A list is one variable that holds many values in order.",
  use:["The items in a bag", "Every enemy in the room", "It can grow and shrink while the game runs, so you never need to know its size in advance"],
  demo:{s:{l:["Torch","Gem"], k:0}, ctl:[["do","Pick up an item",s => { if (s.l.length < 6) s.l.push(["Rope","Gem","Potion","Map"][s.k++ % 4]); }],["do","Drop the last one",s => s.l.pop()]],
    view:s => `<div class="cells">${s.l.map((x, i) => `<div><small>${i}</small><b>${x}</b></div>`).join("") || "<p>The bag is empty.</p>"}</div>` + tell(`One variable called Bag, holding <b>${s.l.length}</b> ${s.l.length === 1 ? "item" : "items"}. Computers number them from 0.`)},
  ask:["Why use a list and not Item1, Item2 and Item3?", ["Lists look tidier", "The bag can hold any number of items", "Lists run faster"], 1, "Separate variables fix the number of slots. A list can be any length."],
  ue:"Array", cs:"List<string> or string[]"},
loop:{lv:4, group:"Repeat", name:"For each item", is:"For each item goes through a list one item at a time, and runs the same nodes for each one.",
  use:["Check every item in a bag", "Damage every enemy near an explosion", "Loop body fires once for each item. Completed fires once, at the very end"],
  demo:{s:{i:-1}, ctl:[["do","Next step",s => s.i = s.i === 3 ? -1 : s.i + 1]],
    view:s => { const l = ["Torch","Gem","Rope"], on = s.i >= 0 && s.i < 3; return `<div class="cells">${l.map((x, i) => `<div class="${i === s.i ? "now" : ""}"><small>${i}</small><b>${x}</b></div>`).join("")}</div><div class="fork">${mini("flow", "For each item", on ? `Item: <b>${l[s.i]}</b>` : "", s.i >= 0)}<div>${row(link("exec", on, "Loop body"), mini("act", "Look at item", "", on))}${row(link("exec", s.i === 3, "Completed"), mini("act", "Show result", "", s.i === 3))}</div></div>` + tell(on ? `Loop body has run <b>${s.i + 1}</b> ${s.i ? "times" : "time"}. Item now holds "${l[s.i]}".` : s.i === 3 ? "There are no items left, so Completed fires once." : "The loop has not started. Step through it."); }},
  ask:["A list has 5 items. How many times does Completed fire?", ["Once", "5 times", "Never"], 0, "Loop body fires 5 times. Completed fires once, after the last item."],
  ue:"For Each Loop", cs:"foreach (string item in bag) { … }"},
repeat:{lv:4, group:"Repeat", name:"Repeat", is:"Repeat runs the same nodes a set number of times. It does not need a list.",
  use:["Spawn 5 enemies at the start of a wave", "Fire a burst of 3 shots", "Use Repeat when you know how many. Use For each when you have a list"],
  demo:{s:{n:3, ran:0}, ctl:[["num","n","Times",1,10],["do","Run it",s => s.ran = s.n],["do","Clear",s => s.ran = 0]], view:s => row(mini("flow", "Repeat", `${s.n} times`, s.ran > 0), link("exec", s.ran > 0, "Loop body"), mini("act", "Spawn a coin", "", s.ran > 0)) + pic(floor + Array.from({length:s.ran}, (_, i) => `<circle cx="${28 + i * 27}" cy="100" r="10" fill="var(--gold)" stroke="var(--ink)" stroke-width="2.500"/>`).join("")) + tell(s.ran ? `One Spawn node ran <b>${s.ran}</b> ${s.ran === 1 ? "time" : "times"}.` : "There is only one Spawn node. Run it and count the coins.")},
  ask:["You want 20 enemies. What is the neatest way?", ["20 Spawn nodes in a row", "One Spawn node inside a Repeat set to 20", "A Branch set to 20"], 1, "One loop does the job of 20 nodes, and you can change the number in one place."],
  ue:"For Loop", cs:"for (int i = 0; i < 5; i++) { … }"},

change:{lv:4, group:"Repeat", name:"Changing a list", is:"Add to puts an item on the end of a list. Take out of removes one. Is it in the list? tells you whether something is there.",
  use:["Pick up a key, and look for it at the door", "Remember which rooms the player has already been to", "Take out of removes the first match only, so a second Key stays where it is"],
  demo:{s:{l:["Torch","Key"], x:"Key"}, ctl:[["pick","x","Item",{Key:"Key", Torch:"Torch", Map:"Map"}],["do","Add it",s => { if (s.l.length < 6) s.l.push(s.x); }],["do","Take it out",s => { const i = s.l.indexOf(s.x); if (i > -1) s.l.splice(i, 1); }]],
    view:s => `<div class="cells">${s.l.map((x, i) => `<div class="${x === s.x ? "now" : ""}"><small>${i}</small><b>${x}</b></div>`).join("") || "<p>The bag is empty.</p>"}</div><div class="boxes"><div class="box t-int"><small>Length</small><b class="v">${s.l.length}</b></div><div class="box t-bool"><small>Is ${s.x} in the list?</small><b class="v">${s.l.includes(s.x)}</b></div></div>` + tell(s.l.filter(x => x === s.x).length > 1 ? `${s.x} is in there more than once. Taking it out removes the first one.` : "When an item goes, everything after it moves up one place.")},
  ask:["A list holds Key, Torch, Key. You take out Key once. What is left?", ["Torch", "Torch, Key", "Key, Torch"], 1, "Only the first match goes, and the rest move up. Torch is now at index 0."],
  no:{0:"That would take two goes, one for each Key.", 2:"It is the first Key that goes, not the last."},
  ue:"Add, Contains Item, and Find Item with Remove Index", cs:"Add, Contains and Remove on a List"},
pick:{lv:4, group:"Repeat", name:"Random item", is:"Random item picks one thing from a list, by chance. List without gives you a copy with one thing left out.",
  use:["Send the player to a random room, but never the one they are in", "Drop a random reward from a chest", "Choose one enemy from the whole room to be the boss"],
  demo:{s:{here:1, was:0, out:false, n:0, same:0}, ctl:[["flip","out","Leave out the room they are in"],["do","Go through the exit",s => { const l = [1, 2, 3, 4].filter(r => !s.out || r !== s.here); s.was = s.here; s.here = l[Math.floor(Math.random() * l.length)]; s.n++; if (s.was === s.here) s.same++; }]],
    view:s => `<div class="cells">${[1, 2, 3, 4].map(r => `<div class="${r === s.here ? "now" : ""}" ${s.out && r === s.here ? 'style="opacity:.6"' : ""}><small>Room</small><b>${r}</b></div>`).join("")}</div>` + tell(!s.n ? "The player is in room 1. Go through the exit a few times." : `Room ${s.was} to room ${s.here}. In ${s.n} ${s.n === 1 ? "trip" : "trips"}, the player arrived back where they started <b>${s.same}</b> ${s.same === 1 ? "time" : "times"}.`)},
  ask:["There are 4 rooms, and you leave out the one the player is in. How likely is each of the others?", ["1 in 4", "1 in 3", "1 in 2"], 1, "Three rooms are left, and each of them is equally likely."],
  no:{0:"It was 1 in 4 before you left one out.", 2:"That would mean only two rooms were left."},
  ue:"Random Array Item, after Remove Item on a copy", cs:"list[Random.Range(0, list.Count)]"},
event:{lv:1, group:"Events", name:"Event", is:"An event is the game telling you that something has just happened. Every chain of nodes starts with one.",
  use:["Game starts: fires once, good for setting things up", "Player touches door: fires at the moment they touch", "Fire pressed: fires each time the player presses the button"],
  demo:{s:{at:0, e:""}, ctl:[["do","Start the game",s => { s.at = 0; s.e = "Game starts"; }],["do","Walk to the door",s => { s.e = s.at ? "" : "Player touches door"; s.at = 1; }],["do","Stand still",s => { s.e = ""; }]],
    view:s => pic(floor + '<rect x="214" y="52" width="38" height="63" rx="3" fill="var(--wood)" stroke="var(--ink)" stroke-width="3"/><circle cx="222" cy="86" r="3" fill="var(--gold)"/>' + guy(s.at ? 184 : 40, 70)) + row(mini("event", "Game starts", s.e === "Game starts" ? "Fired" : "Waiting", s.e === "Game starts"), mini("event", "Player touches door", s.e === "Player touches door" ? "Fired" : "Waiting", s.e === "Player touches door")) + tell(s.e ? `<b>${s.e}</b> fired, so any nodes wired after it would run now.` : "Nothing new has happened, so no event fires and no nodes run.")},
  ask:["Nodes are wired after Player touches door. When do they run?", ["As soon as the game starts", "Each time the player touches the door", "All the time"], 1, "The event sends its signal at the moment of contact, and the nodes wired after it wait for that signal."],
  ue:"red event nodes, such as Event BeginPlay and Event ActorBeginOverlap", cs:"functions Unity calls for you, such as Start and OnTriggerEnter"},
tick:{lv:5, group:"Events", name:"Once or every frame", is:"Some events fire once, when something happens. Every frame fires again and again, about 60 times a second, for as long as the game runs.",
  use:["Player overlaps something: good for damage, pick-ups and sounds", "Every frame: good for smooth movement and keeping a display up to date", "Before you choose, ask how many times the job should happen"],
  demo:{s:{f:0, o:0, near:false}, ctl:[["do","Let one second pass",s => { s.f += 60; s.near = false; }],["do","Walk over the medkit",s => { s.f += 60; s.o++; s.near = true; }]],
    view:s => pic(floor + guy(s.near ? 178 : 40, 70) + '<rect x="212" y="88" width="34" height="27" rx="4" fill="var(--card)" stroke="var(--ink)" stroke-width="3"/><path d="M229 94v15m-7.500-7.500h15" stroke="var(--fire)" stroke-width="5"/>') + `<div class="boxes"><div class="box c-event"><small>Every frame has fired</small><b class="v">${s.f}</b></div><div class="box"><small>Player overlaps medkit has fired</small><b class="v">${s.o}</b></div></div>` + tell("Watch the counters. Which event would you trust with a medkit?")},
  ask:["A door should creak when the player touches it. Which event?", ["Game starts", "Player overlaps door", "Every frame"], 1, "It should happen once, at the moment of contact. Every frame would creak 60 times a second."],
  ue:"Event ActorBeginOverlap and Event Tick", cs:"OnTriggerEnter and Update"},

object:{lv:6, group:"Objects and components", name:"Game object", is:"A game object is one thing in the game world: a player, a crate, a coin, even something invisible.",
  use:["On its own it is an empty container with a position", "It can only do what its components let it do", "Two coins are two separate objects, even if they look the same", "In My Game, the Classes folder is where you design your own"],
  demo:{s:{Mesh:false, Collider:false, Movement:false}, ctl:[["flip","Mesh","Mesh"],["flip","Collider","Collider"],["flip","Movement","Movement"]],
    view:s => `<svg class="scene" viewBox="0 0 220 110" aria-hidden="true">${partPreview("crate", ["Mesh","Collider","Movement"].filter(c => s[c]))}</svg>` + tell(s.Mesh || s.Collider || s.Movement ? "Each switch adds one ability to the same object." : "This crate exists, but it has nothing in it yet. Add some components.")},
  ask:["What does a game object with no components do?", ["Whatever its name says", "Nothing. It is only a position in the world", "It crashes the game"], 1, "Calling it \"Crate\" does not make it solid or visible. Its components do that."],
  ue:"Actor", cs:"GameObject"},
comp:{lv:6, group:"Objects and components", name:"Component", is:"A component is a part you add to an object. Each one does a single job and keeps its own values.",
  use:["Mesh: what it looks like. Collider: what it can touch", "Movement: how it moves, and its Speed. Health: how much HP it has", "The same Health component works on a player, a boss or a crate", "In My Game, you can add components to a class you made, and remove them again"],
  demo:{s:{who:"Player"}, ctl:[["pick","who","Look inside",{Player:"Player", Boss:"Boss", Crate:"Breakable crate", Coin:"Coin"}]],
    view:s => { const c = {Player:[["Mesh"],["Collider"],["Movement","Speed 4.5"],["Health","HP 100"]], Boss:[["Mesh"],["Collider"],["Movement","Speed 2.0"],["Health","HP 900"]], Crate:[["Mesh"],["Collider"],["Health","HP 20"]], Coin:[["Mesh"],["Collider"]]}[s.who]; return `<div class="inside"><b>${s.who === "Crate" ? "Breakable crate" : s.who}</b>${c.map(([n, v]) => mini("data", n, v || "")).join("")}</div>` + tell(c.some(x => x[0] === "Health") ? "HP is not on the object itself. It is kept inside its Health component." : "A coin has no Health component, so it has no HP at all."); }},
  ask:["Where is the player's HP kept?", ["In the Mesh component", "In the Health component", "In the level"], 1, "Each component looks after its own values. HP belongs to Health."],
  ue:"Component, listed in the Components panel", cs:"Component, listed in the Inspector"},

ref:{lv:7, group:"Objects and components", type:"ref", name:"Object reference", is:"A reference is a link that points at one particular object. It is how one object tells another what to do.",
  use:["Three doors look the same. A reference says which one you mean", "A touch event gives you a reference to whatever was touched", "It is a link, not a copy. Change the object through it and the real object changes", "In My Game, a node that makes something also gives you a reference to it, such as New Shot on Spawn Projectile"],
  demo:{s:{r:"B", open:{}}, ctl:[["pick","r","Target door points to",{A:"Door A", B:"Door B", C:"Door C", "":"nothing"}],["do","Run Open door",s => { if (s.r) s.open[s.r] = !s.open[s.r]; s.ran = true; }]],
    view:s => row(mini("data", s.r ? "Door " + s.r : "nothing"), link("ref", !!s.r, "Target"), mini("act", "Open door", "")) + pic(floor + ["A","B","C"].map((d, i) => DOOR(38 + i * 90, s.open[d], d)).join("")) + tell(s.r ? `The reference points at door ${s.r}, so only that one opens or shuts.` : "The reference points at nothing, so the node has nothing to open. In a real game this is an error.")},
  ask:["A trap needs to hurt whoever stepped on it. What does it need?", ["A copy of the player", "A reference to the object that touched it", "The player's name as a String"], 1, "The reference points at the real object, whichever one it was."],
  ue:"Object Reference, such as Other Actor", cs:"a variable of an object's type, such as Collider other"},
getc:{lv:7, group:"Objects and components", name:"Get component", is:"Get component looks inside one object and gives you a reference to the part you ask for.",
  use:["Give it an object, choose a component, and use what comes back", "You need it because HP is in Health and Speed is in Movement", "If the object has no such component, you get nothing back"],
  demo:{s:{o:"Player", c:"Health"}, ctl:[["pick","o","From object",{Player:"Player", Ghost:"Ghost", Crate:"Crate"}],["pick","c","Component",{Health:"Health", Movement:"Movement", Collider:"Collider"}]],
    view:s => { const has = {Player:["Collider","Movement","Health"], Ghost:["Movement"], Crate:["Collider"]}[s.o], ok = has.includes(s.c); return row(mini("data", s.o, has.join(", ")), link("ref", true), mini("data", "Get component", s.c), link("ref", ok, ok ? s.c : "nothing")) + tell(ok ? `The ${s.o} has a ${s.c} component, so you get a reference to it.` : `The ${s.o} has no ${s.c} component, so you get <b>nothing</b>.`); }},
  ask:["You want to change an enemy's speed. What do you do first?", ["Get the Movement component from the enemy", "Get the Health component from the player", "Set the enemy to true"], 0, "Speed is kept in Movement, so get that component from the enemy you mean."],
  ue:"Get Component by Class", cs:"other.GetComponent<Health>()"},
valid:{lv:7, group:"Objects and components", name:"Is it there?", is:"This node checks whether a reference points at something or at nothing. It answers true or false.",
  use:["Use it after Get component, before you use the result", "Send its answer into a Branch, and only carry on through True", "Using a reference that holds nothing is one of the most common errors in real games"],
  demo:{s:{r:"y"}, ctl:[["pick","r","The reference holds",{y:"the Player's Health component", n:"nothing"}]],
    view:s => row(link("ref", s.r === "y", s.r === "y" ? "Health" : "nothing"), mini("data", "Is it there?", ""), link("bool", true, s.r === "y"), mini("flow", "Branch", s.r === "y" ? "goes True" : "goes False")) + tell(s.r === "y" ? "It is safe to use." : "Take the False route, and the game carries on without an error.")},
  ask:["A crate has no Health. You get its Health component and use it without checking. What happens?", ["The crate loses HP", "An error, because there is nothing to use", "The crate gets a Health component"], 1, "There is nothing at the end of the reference. Check first."],
  ue:"Is Valid", cs:"if (health != null)"},
target:{lv:7, group:"Objects and components", name:"Target", is:"A Target pin asks \"which one?\". Wire in a reference, and the node works on that object or component.",
  use:["Remove object needs a whole object: which coin?", "Change HP needs a Health component: whose HP?", "Set speed needs a Movement component. Score has no Target, because it belongs to the game itself"],
  demo:{s:{t:"", gone:{}, m:""}, ctl:[["pick","t","Target object",{"":"not wired", A:"Coin A", B:"Coin B", C:"Coin C"}],["do","Run Remove object",s => { s.m = !s.t ? "Stopped. Remove object has no target, so it does not know which coin to remove." : s.gone[s.t] ? `Coin ${s.t} was already gone.` : `Coin ${s.t} is gone. The others are untouched.`; if (s.t) s.gone[s.t] = true; }],["do","Put them back",s => { s.gone = {}; s.m = ""; }]],
    view:s => row(mini("data", s.t ? "Coin " + s.t : "?"), link("ref", !!s.t, "Target"), mini("act", "Remove object", "")) + pic(floor + ["A","B","C"].map((c, i) => s.gone[c] ? "" : `<circle cx="${70 + i * 80}" cy="92" r="16" fill="var(--gold)" stroke="var(--ink)" stroke-width="3"/>` + txt(70 + i * 80, 60, c)).join("")) + tell(s.m || "Run it with no target first. Then choose a coin.")},
  ask:["Which node needs a Target?", ["Add to score", "Set speed", "Show message"], 1, "Many objects can have a speed, so the node must know which Movement component to change."],
  ue:"the Target pin", cs:"the part before the dot, as in enemy.TakeDamage(10)"},
action:{lv:1, group:"Get and set", name:"Action", is:"An action node does one thing to the game when the signal reaches it.",
  use:["Open a door, show a message, play a sound, end the game", "It passes the signal on through Then, so you can chain several"],
  demo:{s:{w:true, n:0}, ctl:[["flip","w","The wire into Open door"],["do","Step on the pad",s => { s.n++; ping(s.w ? "door" : "key"); }],["do","Start again",s => s.n = 0]],
    view:s => { const go = s.n > 0 && s.w; return pic(floor + DOOR(214, go, "") + guy(s.n ? 120 : 40, 70)) + row(mini("event", "Steps on the pad", s.n ? "Fired" : "Waiting", s.n > 0), link("exec", s.w && s.n > 0), mini("act", "Open door", go ? "Done" : "Waiting", go), link("exec", go), mini("act", "Play sound", go ? "Done" : "Waiting", go)) + tell(!s.n ? "Neither action does anything yet. Each one waits for the signal." : go ? "The signal reached Open door, and then it went on to Play sound." : "The event fired, but no wire takes the signal to Open door. Play sound comes after it, so that waits too."); }},
  ask:["Open door is on the board, but no wire goes into its In pin. What does it do?", ["It opens the door when the game starts", "Nothing at all", "It opens the door every frame"], 1, "A node that the signal never reaches never runs."], no:{0:"Only an event starts a chain. Game starts would have to be wired to it.", 2:"Even Every frame has to be wired to it."},
  ue:"a blue function node", cs:"a function call, such as OpenDoor();"},
value:{lv:0, group:"Get and set", name:"Fixed value", is:"This node holds one value that never changes while the game runs.",
  use:["Giving a variable its first value", "Its colour and shape show its type"],
  demo:{s:{v:10, n:0}, ctl:[["num","v","Fixed value",1,50],["do","Pick up a coin",s => { s.n += s.v; ping("coin"); }],["do","Start again",s => s.n = 0]],
    view:s => row(mini("data", "Fixed value", `<b>${s.v}</b>`), link("int", true), mini("act", "Add to score", `Score is <b>${s.n}</b>`, s.n > 0)) + tell("Each coin uses the same number. The game never changes it. Only you can, by typing another one.")},
  ask:["A coin is worth 10 at first, and 20 after the player finds a magnet. What should hold that number?", ["A fixed value", "A variable", "An event"], 1, "It has to change while the game runs, so it needs a variable."], no:{0:"A fixed value cannot change while the game runs.", 2:"An event says that something happened. It does not remember a number."},
  ue:"a value typed straight into a pin", cs:"a value in the code, such as 4.5f"},
convert:{lv:0, group:"Data types", name:"Changing a type", is:"You can change a variable's type. The game then has to convert the value, and it may lose something.",
  use:["Float to Integer drops the part after the decimal point", "Text only becomes a number if it looks like one. If not, you get 0", "Choose the type that fits the job first, and you will rarely need to convert"],
  demo:{s:{v:"4.7", t:"int"}, ctl:[["text","v","Text value"],["pick","t","change it to",{int:"Integer", float:"Float", bool:"Boolean", string:"String"}]],
    view:s => { const v = convert(s.v, s.t); return row(mini("data", "String", esc(`"${s.v}"`)), link("string", true), mini("act", "Convert", ""), link(s.t, true), mini("data", TYPES[s.t].name, `<b>${esc(show(v))}</b>`)) + tell(s.t === "string" ? "It is already a String, so nothing changes." : s.t === "bool" ? "Only the word true becomes true. Everything else becomes false." : isNaN(parseFloat(s.v)) || !/^\s*-?\d+(\.\d+)?\s*$/.test(s.v) ? "That is not a number, so it becomes 0." : s.t === "int" && v !== +s.v ? `The part after the point is lost, so ${esc(s.v)} becomes ${show(v)}. It is not rounded up.` : "The number survives the change."); }},
  ask:["A Float holds 9.9. You change it to an Integer. What is left?", ["10", "9", "9.9"], 1, "The decimal part is cut off. It is not rounded."],
  ue:"conversion nodes, such as Truncate and To String", cs:"(int)4.7f and score.ToString()"},
logic:{lv:2, group:"Decide", name:"And, Or, Not", is:"These combine yes or no answers. And needs both to be true. Or needs at least one. Not swaps the answer.",
  use:["Open the door if the player has the key and all coins are collected", "End the game if HP is 0 or time runs out", "Not: only jump if the player is not frozen"],
  demo:{s:{a:true, b:false, o:"and"}, ctl:[["flip","a","Has key"],["pick","o","join with",{and:"And", or:"Or"}],["flip","b","All coins collected"]],
    view:s => { const v = s.o === "and" ? s.a && s.b : s.a || s.b; return row(mini("data", "Has key", String(s.a)), link("bool", s.a), mini("data", s.o === "and" ? "And" : "Or", ""), link("bool", v, v), mini("flow", "Branch", v ? "goes True" : "goes False")) + pic(floor + DOOR(128, v, "")) + tell(`${s.a} ${s.o} ${s.b} is <b>${v}</b>. ${s.o === "and" ? "And is strict: one false makes it false." : "Or is generous: one true is enough."}`); }},
  ask:["Has key is true. All coins is false. What does And give?", ["true", "false", "Nothing"], 1, "And needs both. One of them is false, so the answer is false."],
  ue:"AND, OR and NOT Boolean nodes", cs:"&&  ||  !"},
random:{lv:7, group:"Decide", name:"Random number", is:"This picks a whole number for you, like rolling a dice. It can be different every time.",
  use:["A 1 in 6 chance: roll 1 to 6 and check whether it equals 1", "Surprise rewards, or enemies that do not always do the same thing", "Each wire that reads it rolls again. To use one roll twice, store it in a variable first"],
  demo:{s:{n:6, l:[]}, ctl:[["num","n","Highest number",2,20],["do","Roll",s => { s.l.push(1 + Math.floor(Math.random() * s.n)); if (s.l.length > 8) s.l.shift(); }]],
    view:s => `<div class="cells">${s.l.map((x, i) => `<div class="${i === s.l.length - 1 ? "now" : ""}"><b>${x}</b></div>`).join("") || "<p>Nothing rolled yet.</p>"}</div>` + tell(s.l.length ? `You rolled <b>${s.l[s.l.length - 1]}</b>. Any number from 1 to ${s.n} is equally likely.` : "Roll a few times and look for a pattern. There is none.")},
  ask:["You want something to happen about half the time. What do you do?", ["Roll 1 to 2 and check for 1", "Roll 1 to 50", "Roll 1 to 10 and check for 1"], 0, "With two equally likely numbers, 1 comes up about half the time."],
  ue:"Random Integer in Range", cs:"Random.Range(1, 7), which never gives the 7"},
join:{lv:0, group:"Get and set", name:"Join text", is:"This puts a value on the end of some text and gives you one String.",
  use:["Show \"Lives: 3\" on screen", "It accepts any type and turns it into text for you", "Show message needs a String, so numbers go through here first"],
  demo:{s:{t:"Lives: ", n:3}, ctl:[["text","t","Text"],["num","n","Lives",0,9]], view:s => row(mini("data", "Lives", String(s.n)), link("int", true, s.n), mini("data", "Join text", esc(`"${s.t}"`)), link("string", true), mini("act", "Show message", "")) + pic(floor + guy(137, 70) + txt(150, 48, s.t + s.n))},
  ask:["Why not wire Lives straight into Show message?", ["It would work the same", "Lives is an Integer and the message needs a String", "Messages cannot change"], 1, "The types do not match. Join text converts the number into text."],
  ue:"Append and Format Text", cs:"\"Lives: \" + lives"},
spawn:{lv:7, group:"Objects and components", name:"Spawn", is:"Spawn adds a new object to the game while it is running.",
  use:["Waves of enemies, coins from a chest, bullets from a gun", "Its New pin gives you a reference to the object it made, so you can change that one straight away"],
  demo:{s:{x:2, l:[], move:true}, ctl:[["do","Spawn a coin",s => { if (s.l.length < 6) { s.l.push(s.x); if (s.move) s.x += 2; } }],["flip","move","Move X along after each one"],["do","Clear the floor",s => { s.l = []; s.x = 2; }]],
    view:s => pic(floor + s.l.map(x => `<circle cx="${x * 24}" cy="98" r="14" fill="var(--gold)" stroke="var(--ink)" stroke-width="3"/>`).join("") + txt(20, 30, `Next one at X ${s.x}`, "start")) + tell(!s.l.length ? "Nothing is here yet. Each Spawn makes a new object." : `You made <b>${s.l.length}</b>${s.l.length > 1 && new Set(s.l).size < s.l.length ? ", but some of them are in the same place, so it looks like fewer." : "."}`)},
  ask:["You spawn an enemy and want only that one to be big. What do you use?", ["Get all enemies", "The New pin on the Spawn node", "The Enemy class"], 1, "New is a reference to the object that was just made, so nothing else changes."],
  no:{0:"That would make every enemy big.", 2:"Changing the class changes every enemy made from it."},
  ue:"Spawn Actor from Class", cs:"Instantiate(prefab)"},
klass:{lv:6, group:"Objects and components", name:"Class and instance", is:"A class is the design for an object. An instance is one real object made from that design.",
  use:["Design one Coin, then place 50 of them in the level", "Change the design, and every coin made from it changes too", "Each instance still keeps its own values. Hurting one enemy does not hurt the rest", "In My Game, every class has its own page. Each actor that you place in the level is an instance of it"],
  demo:{s:{c:"fire", hp:[60,60,60]}, ctl:[["pick","c","Colour in the Enemy class",{fire:"Orange", hero:"Blue", float:"Green"}],["do","Hurt the middle one",s => s.hp[1] = Math.max(0, s.hp[1] - 20)],["do","Heal them all",s => s.hp = [60,60,60]]],
    view:s => pic(floor + s.hp.map((h, i) => `<path d="M${34 + i * 92} 116q-4-44 24-44t24 44z" fill="var(--${s.c})" stroke="var(--ink)" stroke-width="3" ${h ? "" : 'opacity=".25"'}/><circle cx="${50 + i * 92}" cy="96" r="3.500" fill="var(--card)"/><circle cx="${67 + i * 92}" cy="96" r="3.500" fill="var(--card)"/>` + bar(28 + i * 92, 44, 60, h * 100 / 60) + txt(58 + i * 92, 34, "HP " + h)).join("")) + tell(`One class, three instances. The colour comes from the class, so all three match. HP belongs to each instance${s.hp[1] < 60 ? ", so only the middle one is hurt" : ""}.`)},
  ask:["You make the Enemy design bigger. There are 20 enemies in the level already. What happens?", ["All 20 get bigger", "Only new enemies are bigger", "Only the first one gets bigger"], 0, "They are all made from the same design, so one change reaches every instance."],
  no:{1:"The ones already in the level were made from the design too, so they follow it.", 2:"No instance is special. They all follow the same design."},
  ue:"a Blueprint Class. Drag it into the level to make an instance", cs:"a prefab. Drag it into the scene, or copy it with Instantiate"},
self:{lv:7, group:"Objects and components", type:"ref", name:"This object (Self)", is:"This object is a reference to the one whose rule is running. It lets one design work for every copy made from it.",
  use:["A crate that breaks when it is shot: the crate that was hit is the one that loses HP", "A coin that removes itself, and leaves the other coins alone", "Without it, a rule would have to name one particular object"],
  demo:{s:{who:"1", t:"self", hp:[60,60,60], hit:-1}, ctl:[["pick","who","Shoot the crate",{0:"on the left", 1:"in the middle", 2:"on the right"}],["pick","t","Its rule lowers the HP of",{self:"This object", first:"the first crate it finds"}],["do","Fire",s => { s.hit = +s.who; const k = s.t === "self" ? s.hit : 0; s.hp[k] = Math.max(0, s.hp[k] - 20); }],["do","Mend them all",s => { s.hp = [60,60,60]; s.hit = -1; }]],
    view:s => pic(floor + s.hp.map((h, i) => `<g ${h ? "" : 'opacity=".25"'}><rect x="${36 + i * 92}" y="72" width="44" height="44" fill="var(--fire)" stroke="var(--ink)" stroke-width="3"/><path d="M${36 + i * 92} 72l44 44M${80 + i * 92} 72l-44 44" stroke="var(--ink)" stroke-width="2"/></g>` + bar(28 + i * 92, 44, 60, h * 100 / 60) + txt(58 + i * 92, 34, "HP " + h)).join("")) + tell(s.hit < 0 ? "Three crates, all made from one design. They share one rule: when a shot hits it, lower the HP." : s.t === "self" ? `The shot hit the crate ${["on the left", "in the middle", "on the right"][s.hit]}, so This object was that crate.` : s.hit ? "The shot hit one crate and a different one lost HP. The rule always picks the same crate." : "It looks right, but only because you shot the first crate. Try another one.")},
  ask:["Ten coins share one rule: when the player touches it, remove This object. The player touches one coin. What goes?", ["All ten coins", "Only the coin that was touched", "The first coin in the level"], 1, "The rule runs for the coin that was touched, so This object is that coin."],
  no:{0:"They share the rule, but it runs for one coin at a time.", 2:"The order does not matter. This object is whichever one the rule is running for."},
  ue:"Self, or \"Get a reference to self\"", cs:"gameObject, or this for the script itself"},

func:{lv:8, group:"Functions", name:"Function", is:"A function is a set of nodes with a name. You build it once, then run it from anywhere by calling it.",
  use:["A rule you need in several places: take damage, open a door, end the game", "Fix a mistake once, and it is fixed everywhere", "A good name says what it does, so your logic reads like a sentence", "In My Game, a function runs when you call it, and one function can call another. A custom event can also start on a key", "An object that you made can hold functions of its own, which act on This object"],
  demo:{s:{hp:100, d:10, by:""}, ctl:[["num","d","Damage, inside the function",1,50],["do","Slime touches player",s => { s.by = "Slime"; s.hp = Math.max(0, s.hp - s.d); }],["do","Spikes hit player",s => { s.by = "Spikes"; s.hp = Math.max(0, s.hp - s.d); }],["do","Heal",s => { s.by = ""; s.hp = 100; }]],
    view:s => row(mini("event", "Slime", "", s.by === "Slime"), link("exec", s.by === "Slime"), mini("act", "Call Take damage", "", s.by === "Slime")) + row(mini("event", "Spikes", "", s.by === "Spikes"), link("exec", s.by === "Spikes"), mini("act", "Call Take damage", "", s.by === "Spikes")) + `<div class="inside" style="margin-top:14px"><b>Take damage</b>${mini("act", "Change HP", `by \u2212${s.d}`, !!s.by)}</div>` + pic(bar(75, 16, 150, s.hp), 46) + tell(s.by ? `${s.by} called the function, and it took ${s.d} HP. Change the number inside it, then try both again.` : "Two events call the same function. There is only one set of damage nodes.")},
  ask:["Five enemies all call the same Take damage function. The damage rule has a mistake. How many places must you fix?", ["One", "Five", "Six"], 0, "All five call the same nodes, so one fix reaches every enemy."],
  no:{1:"That would be true if each enemy had its own copy. They share one function.", 2:"The calls are fine. Only the nodes inside the function are wrong."},
  ue:"a function, listed in the My Blueprint panel", cs:"a method, such as void TakeDamage() { … }"},
param:{lv:8, group:"Functions", name:"Input (parameter)", is:"An input lets you hand a function a value each time you call it. Programmers call it a parameter.",
  use:["One Take damage function, with a different Amount for each enemy", "The caller chooses the value. The function decides what to do with it", "The value only lasts while the function is running", "In My Game, you choose each input's name and type, and the default it holds when nothing hands it a value"],
  demo:{s:{a:15, hp:100, m:""}, ctl:[["num","a","Amount to hand over",0,100],["do","Call Take damage",s => { const w = s.hp; s.hp = Math.max(0, w - s.a); s.m = `The function was called with Amount = ${s.a}, so HP went from ${w} to ${s.hp}.`; }],["do","Heal",s => { s.hp = 100; s.m = ""; }]],
    view:s => row(mini("act", "Call Take damage", `Amount: <b>${s.a}</b>`, !!s.m), link("int", true, s.a), mini("event", "Take damage", "Amount comes in"), link("int", true, s.a), mini("act", "HP \u2212 Amount", "")) + pic(floor + guy(137, 70, !s.hp) + bar(75, 24, 150, s.hp)) + tell(s.m || "Choose an Amount, then call the function. Try it again with a different one.")},
  ask:["A slime takes 10 HP and a dragon takes 60. What is the neatest way?", ["Two functions with almost the same nodes", "One function with an Amount input", "One function that always takes 35"], 1, "The nodes are the same and only the number differs, so make the number an input."],
  no:{0:"That works today, but every change has to be made twice.", 2:"35 is wrong for both of them. The caller should choose."},
  ue:"an input on the function, shown as a pin", cs:"the part in brackets: void TakeDamage(int amount)"},
ret:{lv:8, group:"Functions", name:"Return value", is:"Some functions hand an answer back to whoever called them. That answer is the return value.",
  use:["Work out damage hands back a number", "Is the player alive? hands back true or false", "You have used this already: Get component and Random number both hand something back"],
  demo:{s:{a:30, r:12}, ctl:[["num","a","Attack",0,99],["num","r","Armour",0,99]],
    view:s => { const v = Math.max(0, s.a - s.r); return row(mini("act", "Work out damage", `${s.a} \u2212 ${s.r}`, true), link("int", true, v), mini("act", "Take damage", `Amount: <b>${v}</b>`)) + tell(`Work out damage changes nothing in the game. It hands back <b>${v}</b>, and the next node decides what to do with it.${s.r >= s.a ? " Armour can block all of it, but it never heals." : ""}`); }},
  ask:["Which of these needs a return value?", ["Play a sound", "Work out the price of a sword", "Shake the camera"], 1, "You want an answer back, so that you can show it or compare it with the player's gold."],
  no:{0:"That one just does something. There is no answer to hand back.", 2:"That one just does something. There is no answer to hand back."},
  ue:"an output on the function, sent through a Return Node", cs:"return attack - armour;  in a method that starts with int, not void"},

delta:{lv:9, group:"Events", name:"Delta time", is:"Delta time is the length of the last frame, in seconds. Multiply by it, and movement is the same on every computer.",
  use:["A faster computer draws more frames, so Every frame fires more often there", "Distance for this frame = Speed \u00d7 Delta time", "Use it for anything that changes a little on every frame: movement, timers, fading"],
  demo:{s:{f:"30", d:false}, ctl:[["pick","f","Frames drawn each second",{10:"10, an old laptop", 30:"30, a games console", 60:"60, a good computer", 120:"120, a gaming PC"}],["flip","d","Multiply by Delta time"]],
    view:s => { const f = +s.f, m = s.d ? 4 : f * .1, x = 20 + Math.min(m, 12) * 20; return pic(floor + `<path d="M${33} 122h${x - 20}" stroke="var(--signal)" stroke-width="7"/>` + guy(x, 70) + txt(10, 22, "After one second", "start") + txt(290, 22, `${m} metres`, "end")) + tell(s.d ? `Delta time is 1 \u00f7 ${f} = <b>${(1 / f).toFixed(3)}</b> seconds. Smaller frames, smaller steps, and always 4 metres in total.` : `The player moves 0.1 metres on each frame, so ${f} frames is <b>${m}</b> metres. Try another computer.`); }},
  ask:["Speed is 6 metres a second, and this frame lasted half a second. How far should the player move?", ["6 metres", "3 metres", "12 metres"], 1, "6 \u00d7 0.5 = 3. Half a second is worth half the distance."],
  no:{0:"6 metres is for a whole second. This frame was shorter than that.", 2:"That is 6 divided by 0.5. A shorter frame should move the player less, not more."},
  ue:"Delta Seconds, a pin on Event Tick", cs:"Time.deltaTime"},

state:{lv:9, group:"Going further", name:"State", is:"A state is what an object is doing right now, chosen from a short list. Each state has its own rules.",
  use:["An enemy can Patrol, Chase or Attack, but only one at a time", "A door can be Open, Closed or Locked", "It replaces a tangle of Booleans, such as Is chasing and Is attacking, that could all be true at once", "In My Game, keep the state in an Enum. Its Switch has one route for each state"],
  demo:{s:{d:10}, ctl:[["range","d","Distance to the player",1,12]],
    view:s => { const n = s.d <= 2 ? "Attack" : s.d <= 6 ? "Chase" : "Patrol"; return row(mini("flow", "Patrol", "over 6 m", n === "Patrol"), link("exec", n !== "Patrol"), mini("flow", "Chase", "6 m or less", n === "Chase"), link("exec", n === "Attack"), mini("flow", "Attack", "2 m or less", n === "Attack")) + pic(floor + guy(24, 70) + `<path d="M${36 + s.d * 18} 116q-3-36 20-36t20 36z" fill="var(--fire)" stroke="var(--ink)" stroke-width="3"/>` + txt(56 + s.d * 18 > 262 ? 262 : 56 + s.d * 18, 66, n)) + tell(`State = <b>${n}</b>. Move the slider and watch the enemy change its mind.`); }},
  ask:["Why use one State variable here, and not three Booleans?", ["It is quicker to type", "The enemy can only be in one state at a time", "Booleans do not work on enemies"], 1, "One variable holds one value, so the enemy can never be patrolling and attacking at once."],
  no:{0:"It may be shorter, but the real reason is about mistakes it makes impossible.", 2:"Booleans work anywhere. The trouble is that all three could be true together."},
  ue:"an Enumeration, with a Switch on Enum node", cs:"enum State { Patrol, Chase, Attack }  with a switch"},
position:{lv:6, group:"Objects and components", name:"Position", is:"A position says where an object is, using two numbers: X and Y.",
  use:["In My Game, X counts squares from the left and Y counts squares from the back", "Spawn a boss at the far side, or send the player back to the start", "Get distance measures how far apart two objects are, so an enemy can notice the player"],
  demo:{s:{x:3, y:2}, ctl:[["range","x","X",0,12,.5],["range","y","Y",0,8,.5]],
    view:s => pic(Array.from({length:96}, (_, i) => `<path d="M${54 + i % 12 * 16} ${8 + Math.floor(i / 12) * 14}h16v14h-16z" fill="${(i % 12 + Math.floor(i / 12)) % 2 ? "var(--card)" : "var(--board)"}"/>`).join("") + `<path d="M54 8h192v112H54z" fill="none" stroke="var(--ink)" stroke-width="2"/>` + `<path d="M54 ${8 + s.y * 14}h${s.x * 16}M${54 + s.x * 16} 8v${s.y * 14}" stroke="var(--fire)" stroke-width="2" stroke-dasharray="4 3"/><circle cx="${54 + s.x * 16}" cy="${8 + s.y * 14}" r="7" fill="var(--hero)" stroke="var(--ink)" stroke-width="2"/>` + txt(46, 18, "0", "end") + txt(46, 122, "8", "end") + txt(246, 138, "12", "end"), 144) + tell(`X is <b>${s.x}</b> squares from the left. Y is <b>${s.y}</b> squares from the back.`)},
  ask:["The player is at X 2, Y 4. You want a boss on the other side of the room, straight across. Where?", ["X 2, Y 8", "X 10, Y 4", "X 10, Y 8"], 1, "Only X changes, because straight across means the same Y."],
  no:{0:"That is on the player's side. Only Y has changed, so the boss would be in front.", 2:"That is across and also nearer the front. Straight across keeps the same Y."},
  ue:"Get Actor Location and Set Actor Location, with X, Y and Z", cs:"transform.position, where the floor is X and Z, and Y is up"},
damage:{lv:7, group:"Objects and components", name:"Values on each object", is:"Every object can carry values of its own. Two enemies can be built from the same nodes and still have a different size, speed and damage.",
  use:["Spawn enemy at fills in the values as the enemy is made, so one node can make a small enemy or a boss", "Get damage asks the enemy that hit you how much it hurts", "One damage rule then works for every enemy you ever add"],
  demo:{s:{size:2, dmg:25, hp:100}, ctl:[["range","size","Size",.5,4,.5],["range","dmg","Damage",5,60,5],["do","Let it hit the player",s => s.hp = Math.max(0, s.hp - s.dmg)],["do","Heal",s => s.hp = 100]],
    view:s => { const r = 11 * s.size; return pic(floor + guy(40, 70, !s.hp) + bar(20, 14, 100, s.hp) + `<path d="M${215 - r} 116q-2-${2 * r} ${r}-${2 * r}t${r} ${2 * r}z" fill="var(--fire)" stroke="var(--ink)" stroke-width="3"/><circle cx="${215 - r * .35}" cy="${116 - r * .95}" r="${Math.max(2, r * .16)}" fill="var(--card)"/>`) + tell(s.hp < 100 ? `The rule asked this enemy for its Damage and got <b>${s.dmg}</b>. HP is now <b>${s.hp}</b>.` : `This enemy holds Size <b>${s.size}</b> and Damage <b>${s.dmg}</b>.`); }},
  ask:["One enemy has Damage 10 and the boss has Damage 40. How many damage rules do you need?", ["One, which reads Damage from whoever hit you", "Two, one for each enemy", "None, enemies do it by themselves"], 0, "The rule is the same. Only the value changes, and each enemy carries its own."],
  no:{1:"It would work, but a third enemy would need a third rule. Let the value change, not the rule.", 2:"Damage is only a number. Something still has to read it and lower the HP."},
  ue:"a variable on BP_Enemy, with Expose on Spawn ticked", cs:"public int damage; on the Enemy script"},
trigger:{lv:6, group:"Events", name:"Trigger box", is:"A trigger box is an area that notices when the player walks into it. It does not block them, and it can be invisible.",
  use:["Traps, checkpoints, safe places and secret areas", "A door that opens, or a boss that wakes up, as the player comes close", "Entering fires once. To do something for as long as they stay, check Is it in the box? every second"],
  demo:{s:{x:0, n:0, see:true}, ctl:[["range","x","Where the player is",0,10,1],["flip","see","Show the box"]],
    view:s => { const on = s.x >= 4 && s.x <= 7; if (on && !s.was) s.n++; s.was = on; return pic(floor + (s.see ? `<path d="M118 34h92v82h-92z" fill="var(--int)" fill-opacity=".18" stroke="var(--int)" stroke-width="3" stroke-dasharray="7 5"/>` : "") + guy(10 + s.x * 26, 70)) + `<div class="boxes"><div class="box c-event"><small>Player enters has fired</small><b class="v">${s.n}</b></div><div class="box t-bool"><small>Is it in the box?</small><b class="v">${on}</b></div></div>` + tell(on ? "The player is inside. The event fired as they came in, and it will not fire again until they leave and come back." : "The player is outside the box. Walk them in."); }},
  ask:["You want a trap that hurts the player for as long as they stand on it. What do you need?", ["Player enters a trigger box, on its own", "Every second, with Is it in the box?", "A bigger trigger box"], 1, "Entering fires once. Checking every second keeps going until they leave."],
  no:{0:"That hurts them once, as they walk in. After that they can stand there safely.", 2:"The size changes where it works, not how often."},
  ue:"a Box Collision component, with On Component Begin Overlap", cs:"a Collider with Is Trigger ticked, and OnTriggerEnter"},
debug:{lv:1, group:"Going further", name:"Debugging", is:"Debugging is finding out why a game does not do what you expected, then fixing the cause.",
  use:["Make it happen on purpose, so you know when it is fixed", "Step through, and look for the first moment a value is wrong", "Change one thing, then test everything again, including the parts that already worked"],
  demo:{s:{t:0, w:false}, ctl:[["range","t","Step",0,3],["flip","w","Add the missing wire"]],
    view:s => { const on = n => s.t >= n && (n < 3 || s.w); return row(mini("event", "Touches a coin", on(1) ? "Fired" : "Waiting", s.t === 1), link("exec", on(2)), mini("act", "Add to score", on(2) ? "Score is 1" : "Score is 0", s.t === 2), link("exec", s.w && on(3), s.w ? "" : "?"), mini("act", "Remove object", on(3) ? "Coin is gone" : "Waiting", s.t === 3 && s.w)) + tell(["The bug: the score goes up, but the coin stays. Step through to find out why.", "Step 1. The event fired, as it should.", "Step 2. The score went up, as it should.", s.w ? "Step 3. The signal arrives now, so the coin goes. Next, test the rest of the game again." : "Step 3. The signal never gets here. This is the first thing that is wrong, so the cause is right before it."][s.t]); }},
  ask:["A player reports a bug. What do you do first?", ["Rebuild the rule from the beginning", "Make the same bug happen yourself", "Change a few things and see if it helps"], 1, "If you can make it happen, you can watch it happen. You will also know for certain when it has gone."],
  no:{0:"You might build the same mistake again. Find out what went wrong first.", 2:"If it stops, you will not know why. If it does not, you may have added a second bug."},
  ue:"breakpoints (F9), Print String, and the Message Log", cs:"Debug.Log, breakpoints, and the Console window"},
index:{lv:10, group:"Repeat", name:"Index and length", is:"An index is an item's place in a list, counting from 0. The length is how many items there are.",
  use:["Weapon wheels, menus and inventory slots", "The first item is at index 0, so the last one is at length \u2212 1", "Asking for an index that is not there is one of the most common errors in games"],
  demo:{s:{i:0}, ctl:[["num","i","Index",-1,4]],
    view:s => { const l = ["Sword","Bow","Bomb"], ok = s.i >= 0 && s.i < 3; return `<div class="cells">${l.map((x, i) => `<div class="${i === s.i ? "now" : ""}"><small>${i}</small><b>${x}</b></div>`).join("")}</div>` + tell(ok ? `Index <b>${s.i}</b> holds the <b>${l[s.i]}</b>. The length is <b>3</b>.` : `There is nothing at index <b>${show(s.i)}</b>. In a real game this is an error. The length is 3, so the last index is 2.`); }},
  ask:["A list has 5 items. What is the index of the last one?", ["5", "4", "1"], 1, "Counting starts at 0, so 5 items use index 0, 1, 2, 3 and 4."],
  no:{0:"That would be right if counting started at 1. Index 5 is one place past the end.", 2:"Index 1 is the second item."},
  ue:"Get (a copy) and Length, on an Array", cs:"weapons[index] and weapons.Count"},
wait:{lv:11, group:"Time", name:"Wait", is:"Wait holds the signal for some seconds, and then lets it carry on. The rest of the game keeps running.",
  use:["A bomb that explodes 3 seconds after it lands", "A power-up that wears off", "Unreal ignores a second signal while a Delay is still counting, and so does the Wait node here"],
  demo:{s:{t:0}, ctl:[["do","Drop the bomb",s => { if (!s.t) s.t = 3.5; }],["do","Let half a second pass",s => { if (s.t) s.t = Math.max(.5, s.t - .5); }],["do","Start again",s => s.t = 0]],
    view:s => { const n = s.t - .5, on = s.t > .5, bang = s.t === .5; return row(mini("event", "Drop the bomb", "", s.t === 3.5), link("exec", s.t > 0), mini("flow", "Wait", on ? `<b>${show(n)}</b> s left` : "3 seconds", on), link("exec", bang), mini("act", "Explode", "", bang)) + pic(floor + guy(40, 70) + (bang ? '<path d="M200 40l10 22 24-12-8 24 26 8-26 10 8 24-24-12-10 12-10-12-24 12 8-24-26-10 26-8-8-24 24 12z" fill="var(--fire)" stroke="var(--ink)" stroke-width="3"/>' : s.t ? '<circle cx="200" cy="98" r="17" fill="var(--ink)"/><path d="M210 84q8-14 18-8" fill="none" stroke="var(--ink)" stroke-width="4"/><circle cx="229" cy="76" r="4" fill="var(--gold)"/>' : "")) + tell(bang ? "The wait is over, so the signal carries on to Explode." : on ? "The signal is waiting here. The player can still move." : "Drop the bomb to send the signal."); }},
  ask:["A rule is waiting for 3 seconds. What does the rest of the game do?", ["It freezes for 3 seconds", "It carries on as normal", "It runs more slowly"], 1, "Only the signal in this one rule is held back. Everything else keeps going."],
  no:{0:"That would be a very annoying game. Only this one signal stops.", 2:"Nothing slows down. One signal is parked, and that is all."},
  ue:"the Delay node", cs:"yield return new WaitForSeconds(3f); inside a coroutine"},
cooldown:{lv:11, group:"Time", name:"Cooldown", is:"A cooldown stops something from happening again until some time has passed.",
  use:["Weapons, dashes and special moves", "A short time when an enemy cannot hurt the player twice", "It needs two parts: a Boolean that says \"ready\", and a wait that makes it true again"],
  demo:{s:{c:0, n:0, miss:0}, ctl:[["do","Press fire",s => { if (s.c) s.miss++; else { s.n++; s.c = 4; } }],["do","Let a quarter of a second pass",s => s.c = Math.max(0, s.c - 1)]],
    view:s => `<div class="boxes"><div class="box t-bool"><small>Ready</small><b class="v">${!s.c}</b></div><div class="box t-int"><small>Shots</small><b class="v">${s.n}</b></div><div class="box t-int"><small>Presses ignored</small><b class="v">${s.miss}</b></div></div>` + pic(`<rect x="30" y="20" width="240" height="24" rx="5" fill="var(--card)" stroke="var(--ink)" stroke-width="2.500"/><rect x="33" y="23" width="${234 * (1 - s.c / 4)}" height="18" fill="${s.c ? "var(--gold)" : "var(--float)"}"/>`, 60) + tell(s.c ? `Cooling down. <b>${s.c * .25}</b> seconds left.` : "Ready to fire.")},
  ask:["You set Ready to false, but never set it back to true. What does the player see?", ["The gun fires once, and then never again", "The gun fires every time", "The gun never fires at all"], 0, "The first shot gets through, and then the gate stays closed for good."],
  no:{1:"Ready is false after the first shot, so the Branch says no from then on.", 2:"Ready starts as true, so the first press works."},
  ue:"a Boolean and a Delay. Set Timer by Event can also do it", cs:"a bool and a coroutine, or by comparing Time.time with the next time you may fire"},
enum:{lv:12, group:"Data types", type:"enum", name:"Enum", is:"An enum is a type you make yourself. It is a short list of names, and the variable always holds exactly one of them.",
  use:["What an enemy is doing: Patrol, Chase or Attack", "Difficulty: Easy, Normal or Hard", "Unlike a String, it cannot be misspelt, because you choose from the list", "In My Game, set a variable's type to Enum and write your own list"],
  demo:{s:{v:"Patrol"}, ctl:[["pick","v","State",{Patrol:"Patrol", Chase:"Chase", Attack:"Attack"}]],
    view:s => `<div class="cells">${["Patrol","Chase","Attack"].map(x => `<div class="${x === s.v ? "now" : ""}"><small>${x === s.v ? "State" : "&nbsp;"}</small><b>${x}</b></div>`).join("")}</div>` + tell(`State is <b>${s.v}</b>. It cannot be two of these at once, and it cannot be anything that is not on the list.`)},
  ask:["Why use an enum for difficulty, and not a String?", ["Enums can hold longer words", "You cannot type a name that does not exist", "Strings cannot be compared"], 1, "With a String, \"hard\" and \"Hard\" are different, and the game will not warn you. An enum only allows the names on its list."],
  no:{0:"The length of the words makes no difference.", 2:"Strings can be compared. The trouble starts when one of them is misspelt."},
  ue:"an Enumeration asset, such as E_GuardState", cs:"enum GuardState { Patrol, Chase, Attack }"},
switch:{lv:12, group:"Decide", name:"Switch", is:"A Switch looks at one value and sends the signal down the route with that name. It is a Branch with more than two ways out.",
  use:["State machines: one route for each state", "What happens in each wave, or in each room", "It replaces a long row of Branches that all check the same variable"],
  demo:{s:{v:"1"}, ctl:[["pick","v","Wave",{1:"1", 2:"2", 3:"3", 4:"4", 9:"9"}]],
    view:s => `<div class="fork">${mini("flow", "Switch on Wave", `<b>${s.v}</b>`, true)}<div>${[["1","Two slimes"],["2","Five bats"],["3","The boss"],["","Show \"You win\""]].map(([k, t]) => { const on = k ? k === s.v : +s.v > 3; return row(link("exec", on, k || "Else"), mini("act", t, "", on)); }).join("")}</div></div>` + tell(+s.v > 3 ? `No route is called ${s.v}, so the signal leaves through "anything else".` : `The signal takes route <b>${s.v}</b>, and no other.`)},
  ask:["An enemy has 5 states. What is the neatest way to choose what it does?", ["Five Branches in a row", "One Switch", "Five events"], 1, "One Switch reads the state once and takes the matching route."],
  no:{0:"It works, but it is slow to read, and easy to get wrong when you add a sixth.", 2:"The event is the same each time. What changes is the state."},
  ue:"Switch on Int, Switch on String, or Switch on your own Enum", cs:"switch (wave) { case 1: … break; default: … break; }"},
search:{lv:13, group:"Going further", name:"Finding the best one", is:"To find the best item in a list, remember the best so far. Check each item in turn, and swap when one beats it.",
  use:["The nearest enemy, the weakest teammate or the highest score", "Start with a best that anything can beat, such as a distance of 999", "The answer is only certain after the last item, so use it on Completed"],
  demo:{s:{i:-1}, ctl:[["do","Check the next one",s => s.i = s.i >= 4 ? -1 : s.i + 1]],
    view:s => { const l = [6, 4, 7, 2, 5]; let b = 999, w = -1; for (let i = 0; i <= Math.min(s.i, 4); i++) if (l[i] < b) { b = l[i]; w = i; } return `<div class="cells">${l.map((x, i) => `<div class="${i === s.i ? "now" : ""}"><small>${i === w ? "Best" : "&nbsp;"}</small><b>${x} m</b></div>`).join("")}</div>` + tell(s.i < 0 ? "Best so far is <b>999</b>, so the first one is certain to beat it." : `Best so far is <b>${b}</b>. ${w === s.i ? "This one is nearer, so it takes over." : "This one is further away, so nothing changes."}`); }},
  ask:["Why does Best so far start at 999, and not at 0?", ["So that the first enemy is sure to beat it", "Because there may be 999 enemies", "It makes the loop faster"], 0, "No distance is less than 0, so nothing would ever win. Start with something that is easy to beat."],
  no:{1:"It is a distance, not a number of enemies.", 2:"The loop runs once for each enemy, whatever Best starts at."},
  ue:"a For Each Loop with a Branch. Find Nearest Actor does this one for you", cs:"foreach with an if, starting from Mathf.Infinity"},
vec:{lv:14, group:"Data types", type:"vec", name:"Vector", is:"A Vector is several numbers that belong together, such as X, Y and Z. It can be a place, or a direction.",
  use:["Where something is", "Which way to go: where you want to be, minus where you are", "Here they have X and Y, to keep the sums short. In the engines they also have Z"],
  demo:{s:{x:9, y:2}, ctl:[["range","x","Target X",0,12],["range","y","Target Y",0,8]],
    view:s => { const X = x => 26 + x * 21, Y = y => 10 + y * 13; return pic(Array.from({length:13}, (_, i) => `<path d="M${X(i)} 10v104" stroke="var(--line)"/>`).join("") + Array.from({length:9}, (_, i) => `<path d="M26 ${Y(i)}h252" stroke="var(--line)"/>`).join("") + `<path d="M${X(4)} ${Y(5)}L${X(s.x)} ${Y(s.y)}" stroke="var(--vec)" stroke-width="5" stroke-linecap="round"/><circle cx="${X(4)}" cy="${Y(5)}" r="8" fill="var(--hero)" stroke="var(--ink)" stroke-width="2.500"/><circle cx="${X(s.x)}" cy="${Y(s.y)}" r="8" fill="var(--fire)" stroke="var(--ink)" stroke-width="2.500"/>`) + tell(`The target is at X <b>${s.x}</b>, Y <b>${s.y}</b>. The player is at X 4, Y 5. The way there is X <b>${show(s.x - 4)}</b>, Y <b>${show(s.y - 5)}</b>.`); }},
  ask:["The player is at X 3 and the coin is at X 10. What is the way from the player to the coin?", ["\u22127", "7", "13"], 1, "Where you want to be, minus where you are. 10 \u2212 3 is 7, which means 7 to the right."],
  no:{0:"That is 3 \u2212 10, which points from the coin back to the player.", 2:"Adding two places does not give you the way between them."},
  ue:"Vector, with X, Y and Z", cs:"Vector3, or Vector2 for flat games"},
normal:{lv:14, group:"Going further", name:"Normalise", is:"Normalise keeps the direction of a Vector and changes its length to 1.",
  use:["After it, multiply by a speed to get exactly that speed", "It stops things that are further away from moving faster", "It also stops players from running faster on the diagonal, which is a famous bug"],
  demo:{s:{x:8, y:6, on:false}, ctl:[["range","x","X",0,8],["range","y","Y",0,8],["flip","on","Normalise"]],
    view:s => { const l = Math.hypot(s.x, s.y), k = s.on && l ? 1 / l : 1, x = s.x * k, y = s.y * k, u = 13; return pic(`<path d="M80 116V8M80 116h200" stroke="var(--muted)" stroke-width="2"/><path d="M${80 + u * 2} 116a${u * 2} ${u * 2} 0 0 0 -${u * 2} -${u * 2}" fill="none" stroke="var(--muted)" stroke-dasharray="4 4"/><path d="M80 116l${x * u * (s.on ? 2 : 1)} ${-y * u * (s.on ? 2 : 1)}" stroke="var(--vec)" stroke-width="6" stroke-linecap="round"/>`) + tell(l ? `X <b>${tidyNum(x)}</b>, Y <b>${tidyNum(y)}</b>. The length is <b>${tidyNum(s.on ? 1 : l)}</b>.` : "The length is 0, so there is no direction to keep."); }},
  ask:["Up gives (0, 1) and right gives (1, 0). Holding both gives (1, 1), with a length of about 1.4. What happens without Normalise?", ["The player runs faster on the diagonal", "The player cannot move on the diagonal", "Nothing changes"], 0, "A length of 1.4 means 1.4 times the speed. Normalise brings it back to 1."],
  no:{1:"They can move. The trouble is how far they get.", 2:"A longer Vector means more distance each second."},
  ue:"Normalize, or Get Unit Direction for both steps at once", cs:"direction.normalized"},
iface:{lv:15, group:"Going further", name:"Interface", is:"An interface is a list of messages that an object promises to answer. Each class answers in its own way.",
  use:["Take hit: crates break, zombies lose HP and barrels explode", "Interact: doors open, people talk and chests give loot", "The sender never needs to know what it is talking to"],
  demo:{s:{v:"Door"}, ctl:[["pick","v","The player presses E on a",{Door:"door", Chest:"chest", Shopkeeper:"shopkeeper", Tree:"tree"}]],
    view:s => { const a = {Door:"Swing open", Chest:"Give a potion", Shopkeeper:"Say hello"}[s.v]; return row(mini("event", "Player presses E", "", true), link("ref", true, s.v), mini("act", "Send Interact", "", true), link("exec", !!a), mini("act", a || "No reply", "", !!a)) + tell(a ? `The ${s.v.toLowerCase()} has its own reply to Interact. The player's rule is the same for all of them.` : "A tree never promised to answer Interact, so nothing happens."); }},
  ask:["You add a lever that the player can use. What do you have to change?", ["The player's rule, to check for levers", "Only the lever, by giving it a reply to Interact", "Every other object that can be used"], 1, "The player already sends Interact to whatever is in front of them. The lever only has to answer."],
  no:{0:"That is the work that an interface saves you.", 2:"Doors and chests know nothing about levers, and that is the point."},
  ue:"a Blueprint Interface, such as BPI_Interact", cs:"interface IInteractable { void Interact(); }"},
dispatch:{lv:16, group:"Going further", name:"Event dispatcher", is:"An event dispatcher lets one object announce that something happened. Any object that signed up hears about it.",
  use:["The player dies, and the health bar, the music and the score screen all react", "Signing up is called binding, and it is usually done when the game starts", "The object that makes the announcement does not know who is listening"],
  demo:{s:{hud:true, music:false, n:0}, ctl:[["flip","hud","The health bar is listening",s => s.n = 0],["flip","music","The music is listening",s => s.n = 0],["do","Call On died",s => s.n++]],
    view:s => `<div class="fork">${mini("act", "Call On died", s.n ? `Called ${s.n} ${s.n === 1 ? "time" : "times"}` : "", s.n > 0)}<div>${[["hud","Health bar","Empties"],["music","Music","Fades out"]].map(([k, t, d]) => row(link("exec", s[k] && s.n > 0, s[k] ? "Bound" : "Not bound"), mini("event", t, d, s[k] && s.n > 0))).join("")}</div></div>` + tell(!s.n ? "Choose who is listening, then call it." : s.hud || s.music ? "Everything that signed up has reacted. The call itself was the same." : "It was called, but nobody was listening. That is not an error.")},
  ask:["The music should stop when the player dies. Where do you add that?", ["In the player's rules, straight after the KO", "In the music, by binding it to On died", "In the health bar"], 1, "The music looks after itself. The player only announces what happened."],
  no:{0:"It works, but soon the player's rules know about the music, the score, the camera and more.", 2:"The health bar and the music have nothing to do with each other."},
  ue:"an Event Dispatcher, with Call and Bind Event", cs:"public event Action OnDied; with += to sign up and ?.Invoke() to call"},
savefile:{lv:17, group:"Going further", name:"Save data", is:"Save data is written to a file, so it is still there after the game has been closed.",
  use:["Best scores, unlocked levels and settings", "Save when something worth keeping has changed", "Before you load, check that a save exists. The first time somebody plays, there is none"],
  demo:{s:{m:0, f:null}, ctl:[["do","Collect a coin",s => s.m++],["do","Save",s => s.f = s.m],["do","Close and reopen the game",s => s.m = 0],["do","Load",s => { if (s.f != null) s.m = s.f; }]],
    view:s => `<div class="boxes"><div class="box t-int"><small>Coins, in memory</small><b class="v">${s.m}</b></div><div class="box t-int"><small>Coins, in the save file</small><b class="v">${s.f == null ? "No file" : s.f}</b></div></div>` + tell(s.f == null ? "Nothing has been saved yet. Close the game now, and the coins are gone." : s.m === s.f ? "Memory and the file agree." : "They are different. Which one survives if the game closes?")},
  ask:["When does a normal variable lose its value?", ["When the player changes room", "When the game closes", "It never does"], 1, "Variables live in memory, and memory is cleared when the game closes. A file stays."],
  no:{0:"Some do and some do not, depending on which object holds them. But there is one moment when they all go.", 2:"Close the game in the demo, and watch what happens to the coins."},
  ue:"a SaveGame object, with Save Game to Slot and Load Game from Slot", cs:"PlayerPrefs for small values, or a JSON file for bigger ones"},
shot:{lv:14, group:"Making your game", name:"Shots", is:"A shot is a small object that is spawned, flies in one direction, and disappears when it hits something. Programmers call it a projectile.",
  use:["In My Game, Spawn Projectile sends a shot out from any actor, so enemies can shoot too", "The event A shot hits an enemy tells you which enemy, and which shot", "Each shot carries its own Damage, so a strong shot and a weak one can use the same rule"],
  demo:{s:{sp:5, t:0, hp:30}, ctl:[["range","sp","Speed",2,10],["do","Next moment",s => { s.t += s.sp; if (s.t >= 24) { s.t = 0; s.hp = s.hp ? s.hp - 10 : 30; } }]],
    view:s => pic(floor + guy(20, 70) + (s.t ? `<circle cx="${50 + s.t * 7}" cy="92" r="6" fill="var(--gold)" stroke="var(--ink)" stroke-width="2.500"/>` : "") + (s.hp ? '<path d="M214 116q-2-40 20-40t20 40z" fill="var(--fire)" stroke="var(--ink)" stroke-width="3"/>' : txt(234, 100, "Defeated")) + bar(200, 40, 68, s.hp / .3)) + tell(`The enemy has <b>${s.hp}</b> HP. The shot does 10 Damage when it arrives.`)},
  ask:["You fire a shot. What makes the enemy lose HP?", ["Fire a shot does it straight away", "A rule that starts with A shot hits an enemy", "The enemy does it by itself"], 1, "Firing only sends the shot out. It may miss. The hit is an event of its own, and your rule decides what it does."],
  no:{0:"The shot has not arrived yet, and it might miss.", 2:"HP is only a number. Something has to change it."},
  ue:"Spawn Actor from Class, with a Projectile Movement component", cs:"Instantiate(shotPrefab, …), then set linearVelocity on its Rigidbody"},
push:{lv:14, group:"Making your game", name:"Push", is:"A push shoves an object a short way in one direction. The object then moves as normal again.",
  use:["Dash: push the player the way they face", "Knockback: push an enemy away from the player when it is hit", "Walls still stop it"],
  demo:{s:{x:0, n:2}, ctl:[["range","n","Squares",1,5],["do","Push the enemy away",s => s.x = Math.min(6, s.x + s.n)],["do","Put it back",s => s.x = 0]],
    view:s => pic(floor + guy(36, 70) + `<path d="M${72 + s.x * 24} 116q-2-36 18-36t18 36z" fill="var(--fire)" stroke="var(--ink)" stroke-width="3"/><path d="M272 40h20v76h-20z" fill="var(--muted)" stroke="var(--ink)" stroke-width="3"/>`) + tell(s.x >= 6 ? "The wall stops it." : `It has moved <b>${s.x}</b> squares from where it was.`)},
  ask:["You want the player to dash. What do you push, and which way?", ["The enemy, away from the player", "The player, the way they face", "The camera, forwards"], 1, "A dash is only a quick push on the player."],
  no:{0:"That is knockback. It is useful too, but it is not a dash.", 2:"The view would move, and the player would stay behind."},
  ue:"Launch Character, or Add Impulse", cs:"AddForce(direction * strength, ForceMode.Impulse)"},
sight:{lv:25, group:"Decide", name:"Line of sight", is:"A line trace draws an invisible line through the level and tells you what it hits first.",
  use:["A guard only sees the player when no wall is in between", "The player presses E, and the game checks what is right in front of them", "Can it see it? checks between two objects. Look ahead goes the way one object faces"],
  demo:{s:{x:7, wall:true}, ctl:[["range","x","Where the player is",2,9,1],["flip","wall","A wall in between"]],
    view:s => { const px = 40 + s.x * 26, seen = !(s.wall && s.x > 4) && s.x <= 8, end = s.wall && s.x > 4 ? 150 : px; return pic(floor + foeAt(24, seen) + (s.wall ? '<path d="M150 50h18v66h-18z" fill="var(--muted)" stroke="var(--ink)" stroke-width="3"/>' : "") + `<path d="M40 92H${end}" stroke="var(--${seen ? "fire" : "muted"})" stroke-width="4" stroke-dasharray="7 5"/>` + guy(px, 70)) + tell(seen ? "The line reaches the player. The answer is <b>true</b>." : s.wall && s.x > 4 ? "The line hits the wall first. The answer is <b>false</b>." : "The player is too far away. The answer is <b>false</b>."); }},
  ask:["A guard chases the player through a wall it cannot see past. Which check is missing?", ["How far away the player is", "Whether a line from the guard to the player is clear", "How much HP the player has"], 1, "Distance alone is not sight. A wall can be in the way however close they are."],
  no:{0:"The player may be very close, on the other side of the wall.", 2:"That says whether they can be beaten, not whether they can be seen."},
  ue:"Line Trace By Channel, and the Hit Actor it gives back", cs:"Physics.Raycast(origin, direction, out hit, distance)"},
area:{lv:26, group:"Repeat", name:"Area effect", is:"An area effect finds everything inside a circle, and then does the same thing to each one.",
  use:["An explosion hurts every enemy close to it", "A magnet pulls in every coin within 3 squares", "Get all within makes the list. For each item does the work"],
  demo:{s:{r:2, on:false}, ctl:[["range","r","Squares",1,5,1,s => s.on = false],["do","Set it off",s => s.on = true]],
    view:s => { const xs = [90, 188, 224, 270], hit = x => Math.abs(x - 150) <= s.r * 26; return pic(floor + `<ellipse cx="150" cy="116" rx="${s.r * 26}" ry="${s.r * 5 + 4}" fill="var(--signal)" fill-opacity="${s.on ? .6 : .25}"/>` + crateAt(131, s.on) + xs.map(x => s.on && hit(x) ? txt(x, 60, "\u221210") + foeAt(x, true, "var(--card)") : foeAt(x)).join("")) + tell(s.on ? `The list held <b>${xs.filter(hit).length}</b> enemies, so the loop ran ${xs.filter(hit).length} times.` : "Everything inside the circle goes into the list."); }},
  ask:["An explosion only hurts one enemy, but five are close. Which node is most likely missing?", ["For each item", "Play effect", "Wait"], 0, "Get all within gives a whole list. A loop has to visit every item in it."],
  no:{1:"That is how it looks. It does not hurt anybody.", 2:"Waiting changes when it happens, not how many are hurt."},
  ue:"Sphere Overlap Actors, then For Each Loop", cs:"foreach (Collider c in Physics.OverlapSphere(centre, radius))"},
dialogue:{lv:27, group:"Making your game", name:"Dialogue choice", is:"A dialogue choice stops the game, asks a question, and sends the signal down the route that the player picks.",
  use:["A shopkeeper offers a potion for 5 coins", "A door asks which way to go", "Each answer is an event flow pin, so each one can start its own nodes"],
  demo:{s:{a:0, c:7}, ctl:[["do","Choose Yes",s => { s.a = 1; }],["do","Choose No",s => { s.a = 2; }],["do","Ask again",s => s.a = 0]],
    view:s => row(mini("flow", "Ask the player", "Buy a potion?", !s.a), `<div>${row(link("exec", s.a === 1, "Yes"), mini("act", "Give a potion", "", s.a === 1))}${row(link("exec", s.a === 2, "No"), mini("act", "Say", "\"Maybe later\"", s.a === 2))}</div>`) + tell(s.a ? "Only that route ran. The other one never got a signal." : "The game is waiting. Nothing else happens until the player answers.")},
  ask:["The player says Yes, but only has 2 coins, and the potion costs 5. What should come after Yes?", ["Take 5 coins anyway", "A Branch that checks the coins first", "Ask the same question again"], 1, "The answer says what the player wants. Your rule still has to check whether it is allowed."],
  no:{0:"The score would go to \u22123.", 2:"They already answered. The game should tell them why it cannot happen."},
  ue:"a Widget with two buttons, and On Clicked events", cs:"two UI Buttons, each with an onClick listener"},
chance:{lv:19, group:"Decide", name:"Chance", is:"Chance gives true some of the time. You choose how often, as a percent.",
  use:["A crate drops a medkit 25% of the time", "A critical hit that happens 1 time in 10", "Choose number can then pick between two numbers, such as 30 damage or 10"],
  demo:{s:{p:25, l:[]}, ctl:[["range","p","Percent",0,100,5,s => s.l = []],["do","Break a crate",s => { s.l.push(Math.random() * 100 < s.p); if (s.l.length > 40) s.l.shift(); }],["do","Break ten",s => { for (let i = 0; i < 10; i++) { s.l.push(Math.random() * 100 < s.p); if (s.l.length > 40) s.l.shift(); } }]],
    view:s => pic(s.l.map((v, i) => `<rect x="${12 + i % 14 * 20}" y="${12 + Math.floor(i / 14) * 32}" width="16" height="24" rx="3" fill="${v ? "var(--signal)" : "var(--card)"}" stroke="var(--ink)" stroke-width="2"/>`).join("") + (s.l.length ? "" : txt(150, 60, "No crates broken yet")), 112) + tell(s.l.length ? `<b>${s.l.filter(Boolean).length}</b> of ${s.l.length} gave a medkit. ${s.l.length < 20 ? "Break more, and it gets closer to the percent you chose." : `That is ${Math.round(s.l.filter(Boolean).length / s.l.length * 100)}%.`}` : "Choose how often, then break some.")},
  ask:["Chance is set to 50. The last three answers were all false. What is the chance of true next time?", ["Higher than 50%, because it is due", "Still 50%", "Lower than 50%"], 1, "Each answer is worked out from scratch. It does not remember the last ones."],
  no:{0:"Nothing keeps count. That is why some games add a rule that helps after a run of bad luck.", 2:"A run of bad luck does not make the next one worse."},
  ue:"Random Bool with Weight", cs:"Random.value < 0.25f"},
tween:{lv:11, group:"Time", name:"Glide", is:"Glide to moves an object smoothly from where it is to a new place, over a number of seconds.",
  use:["A door that slides open", "A platform that goes back and forth. Wire the second Glide to back into the first", "The signal waits until the object arrives, and then carries on"],
  demo:{s:{t:0, secs:2}, ctl:[["range","secs","Seconds",1,5,1,s => s.t = 0],["do","Let half a second pass",s => s.t = Math.min(s.secs, s.t + .5)],["do","Start again",s => s.t = 0]],
    view:s => { const p = s.t / s.secs; return pic(floor + `<path d="M50 92h190" stroke="var(--line)" stroke-width="3" stroke-dasharray="6 5"/>` + crateAt(32 + p * 190) + txt(150, 40, `${Math.round(p * 100)}% of the way`)) + tell(p === 1 ? "It has arrived, so the signal carries on to the next node." : `After ${show(s.t)} of ${s.secs} seconds. A bigger number makes it slower.`); }},
  ask:["You use Set position to open a door, and it jumps to its new place. What makes it slide?", ["A bigger X", "Glide to, with 1 second", "Set position twice"], 1, "Set position is instant. Glide to fills in all the places on the way."],
  no:{0:"It would jump further, and just as suddenly.", 2:"It would jump twice."},
  ue:"Move Component To, or a Timeline", cs:"Vector3.Lerp(start, end, t) in a coroutine"},
slowmo:{lv:9, group:"Time", name:"Game speed", is:"Game speed is how fast time passes in the game. 1 is normal, and 0.3 is slow motion.",
  use:["Slow motion for a moment when the last enemy falls", "A power that slows everything down while the player thinks", "Waits and timers slow down too, because they count game time"],
  demo:{s:{r:1, g:0, real:0}, ctl:[["range","r","Game speed",.1,2,.1],["do","Let one real second pass",s => { s.real++; s.g = Math.round((s.g + s.r) * 10) / 10; }],["do","Reset",s => { s.g = s.real = 0; }]],
    view:s => `<div class="boxes"><div class="box t-float"><small>Your clock</small><b class="v">${s.real} s</b></div><div class="box t-float"><small>The game's clock</small><b class="v">${show(s.g)} s</b></div></div>` + tell(s.r < 1 ? "The game falls behind your clock. That is slow motion." : s.r > 1 ? "The game runs ahead of your clock." : "Both clocks agree.")},
  ask:["Game speed is 0.5. You use Wait with 1 second. How long does the player sit there?", ["Half a second", "1 second", "2 seconds"], 2, "Wait counts game time. At half speed, one game second takes two real ones."],
  no:{0:"That would be true at double speed.", 1:"It would be, at normal speed."},
  ue:"Set Global Time Dilation", cs:"Time.timeScale = 0.3f"},
carry:{lv:13, group:"Objects and components", name:"Attach", is:"Attaching makes one object the child of another. The child goes wherever its parent goes.",
  use:["The player picks up a key and carries it", "A sword or a shield that stays in front of the player", "Let go puts it down where it is"],
  demo:{s:{x:1, on:false}, ctl:[["flip","on","The crate is attached to the player"],["range","x","Where the player is",0,6,1]],
    view:s => { if (s.on) s.c = s.x; const c = s.c ?? 3; return pic(floor + guy(20 + s.x * 32, 70) + crateAt(54 + c * 32, s.on)) + tell(s.on ? "Move the player, and the crate comes too. Nothing has to move it." : "The crate stays where it is."); }},
  ask:["The player carries a lamp. How should the lamp move?", ["Every frame, set its position to the player's", "Attach it to the player once", "Give it its own Movement"], 1, "Once it is a child of the player, the engine moves it for you."],
  no:{0:"That works, but it is a job that the engine will do for you.", 2:"Then it would wander off on its own."},
  ue:"Attach Actor To Actor, and Detach From Actor", cs:"transform.SetParent(player.transform)"},
instance:{lv:22, group:"Objects and components", name:"Own number", is:"Every object can keep a number that belongs only to it. Ten chests can hold ten different numbers.",
  use:["How many times this crate has been hit", "How much gold is in this chest", "A variable in Settings is different: there is only one, and the whole game shares it"],
  demo:{s:{who:"0", n:[0,0,0]}, ctl:[["pick","who","Hit the crate",{0:"on the left", 1:"in the middle", 2:"on the right"}],["do","Hit it",s => s.n[s.who]++]],
    view:s => pic(floor + [0, 1, 2].map(i => crateAt(40 + i * 90, +s.who === i) + txt(59 + i * 90, 66, String(s.n[i]))).join("")) + tell(`One rule, three crates. Shared by the whole game, the number would be <b>${s.n[0] + s.n[1] + s.n[2]}</b> for all of them.`)},
  ask:["Each door should open after 3 knocks. You count the knocks in one variable in Settings. What goes wrong?", ["Nothing", "Knocking once on three different doors opens the third", "The doors never open"], 1, "All the doors share one count. Each door needs a number of its own."],
  no:{0:"Try it with more than one door in the level.", 2:"The count still goes up, just not for the right door."},
  ue:"a variable in the actor's own Blueprint", cs:"a public int in the script on the object"},
held:{lv:8, group:"Events", name:"Held keys", is:"Is a key held? is true for as long as the key is down. A key press event only fires once, as it goes down.",
  use:["Run faster while Q is held", "Charge a shot, and let it go when the key comes up", "Ask it in Every frame or Every second, with a Branch"],
  demo:{s:{d:false, f:0, h:0}, ctl:[["flip","d","E is held down",s => { if (s.d) s.f++; }],["do","Let one frame pass",s => { if (s.d) s.h++; }]],
    view:s => row(mini("event", "Player presses E", `Fired ${s.f} ${s.f === 1 ? "time" : "times"}`), mini("data", "Is E held?", String(s.d), s.d)) + tell(`The answer has been true in <b>${s.h}</b> frames. The event fires only when the key goes down.`)},
  ask:["The player should run for as long as Q is held. Which one do you ask, every frame?", ["Player presses Q", "Is Q held?", "Every second"], 1, "The press happens once. Holding goes on, so you keep asking."],
  no:{0:"That fires once, at the start.", 2:"That is a different event, and it knows nothing about keys."},
  ue:"Is Input Key Down, or the Triggered pin of an Input Action", cs:"Input.GetKey(KeyCode.Q)"},
mood:{lv:7, group:"Making your game", name:"Mood", is:"Light, music, camera and effects tell the player how to feel, without a word.",
  use:["Boss music and a bar that shows the boss's HP", "Set the light to dark, so the player only sees what the torch reaches", "Move the camera close to something important, wait, and then move it back"],
  demo:{s:{l:"day", m:"calm"}, ctl:[["pick","l","Light",{day:"Normal", dusk:"Sunset", night:"Night", torch:"Dark, with a torch"}],["pick","m","Music",{calm:"Calm", boss:"Boss fight", spooky:"Spooky"}],["do","Play or stop the music",(s, el) => hum(el, () => s.m)]],
    view:s => pic(floor + guy(80, 70) + foeAt(220) + ({dusk:'<path d="M0 0h300v128H0z" fill="#ff7a3c" fill-opacity=".35"/>', night:'<path d="M0 0h300v128H0z" fill="#060c2c" fill-opacity=".55"/>', torch:'<path d="M0 0h300v128H0zM93 48a44 44 0 100 88 44 44 0 000-88z" fill="#03060f" fill-opacity=".93" fill-rule="evenodd"/>'}[s.l] || "")) + tell({day:"You can see the whole level.", dusk:"The day is ending. Is something about to happen?", night:"It is harder to see, so the player slows down.", torch:"There is an enemy here. Would the player know?"}[s.l] + {calm:" Calm music says it is safe.", boss:" Boss music says get ready.", spooky:" Spooky music says something is wrong."}[s.m] + hush())},
  ask:["Players walk into your trap room without noticing it is dangerous. The rules are right. What could you change?", ["Take away more HP", "Darken the light and change the music as they walk in", "Make the room bigger"], 1, "The player should feel the danger before it hurts them."],
  no:{0:"That punishes them for something they were never told.", 2:"They would still not know."},
  ue:"Niagara effects, an Audio Component and Set View Target with Blend", cs:"a Particle System prefab, an AudioSource and RenderSettings"},
room:{lv:7, group:"Making your game", name:"Rooms", is:"A room is one level, with its own walls and objects. Going to another room loads it from the start.",
  use:["In My Game, draw up to four rooms in Level", "Go to room can run from any event, such as Player touches the exit", "Score, HP and your variables come with you. In the engines you have to arrange that yourself"],
  demo:{s:{r:1, k:3}, ctl:[["do","Take a coin",s => s.k = Math.max(0, s.k - 1)],["do","Go to the other room",s => { s.r = 3 - s.r; s.k = 3; }]],
    view:s => pic(floor + `<path d="M20 20h30v96H20zM250 20h30v96h-30z" fill="${s.r === 1 ? "var(--hero)" : "var(--wood)"}" stroke="var(--ink)" stroke-width="3"/>` + guy(66, 70) + Array.from({length:s.k}, (_, i) => `<circle cx="${130 + i * 40}" cy="98" r="11" fill="var(--gold)" stroke="var(--ink)" stroke-width="3"/>`).join("") + txt(150, 34, "Room " + s.r)) + tell("Take a coin, leave, and come back. A room is always loaded fresh.")},
  ask:["The player clears room 1, goes to room 2, and then comes back. What do they find in room 1?", ["An empty room", "Everything back where you drew it", "The objects from room 2"], 1, "The room is built again from your drawing. To remember what was taken, you would keep it in a variable."],
  no:{0:"Nothing has written down what they took. The room is loaded from your drawing.", 2:"Each room keeps its own objects."},
  ue:"Open Level, with the Game Instance for anything that must survive", cs:"SceneManager.LoadScene(\"Room2\"), with DontDestroyOnLoad for anything that must survive"},
feel:{lv:7, group:"Making your game", name:"Game feel", is:"Game feel is all the small feedback that makes an action satisfying: a sound, a shake or a flash of colour.",
  use:["Shake the camera when the player is hit", "Play a sound that rises when something good happens", "Turn an enemy red for a moment, and then use Wait to turn it back"],
  demo:{s:{sound:false, shake:false, flash:false, n:0}, ctl:[["flip","sound","Sound"],["flip","shake","Shake"],["flip","flash","Flash"],["do","Hit the enemy",s => { s.n++; if (s.sound) ping("hit"); }]],
    view:s => pic(`<g ${s.n && s.shake ? `transform="rotate(${s.n % 2 ? 3 : -3} 150 64)"` : ""}>` + floor + guy(90, 70) + `<path d="M170 116q-2-40 20-40t20 40z" fill="${s.n && s.flash ? "var(--card)" : "var(--fire)"}" stroke="var(--ink)" stroke-width="3"/></g>` + (s.n && s.sound ? txt(190, 56, "Thud!") : "")) + tell(`Hits: <b>${s.n}</b>. The rule is the same each time. ${s.sound + s.shake + s.flash ? "Only the feedback has changed." : "Without feedback, did anything happen?"}`)},
  ask:["Testers say that hitting an enemy feels weak. The damage is right. What do you try first?", ["Double the damage", "Add a sound, a small shake and a flash", "Add more enemies"], 1, "The number is fine. The player needs to see and hear that the hit landed."],
  no:{0:"That changes the balance of the game, and a hit would still feel the same.", 2:"There would be more hits, and each one would feel just as weak."},
  ue:"Play Sound 2D, Client Start Camera Shake and a Material parameter", cs:"AudioSource.PlayOneShot, Cinemachine Impulse and material.color"},
sound:{lv:7, group:"Making your game", name:"Sound", is:"A sound tells the player what just happened. Its pitch, its volume and where it comes from all say something.",
  use:["Show that something worked, such as picking up a coin", "Change the pitch a little each time, so that it does not get boring", "Give it a place in the level, so that it is loud nearby and quiet far away. You can record your own in My Game"],
  demo:{s:{n:"coin", p:1, d:1}, ctl:[["pick","n","Sound",{coin:"Coin", laser:"Laser", jump:"Jump", boom:"Explosion"}],["range","p","Pitch",.5,2,.1],["range","d","Squares away",0,8],["do","Play it",s => ping(s.n, {rate:s.p, loud:Math.max(0, 1 - Math.max(0, s.d - 1) / 8) ** 1.6})]],
    view:s => { const v = Math.round(Math.max(0, 1 - Math.max(0, s.d - 1) / 8) ** 1.6 * 100), x = 54 + s.d * 25; return pic(floor + '<path d="M14 116V84h14l16-14v46z" fill="var(--wood)" stroke="var(--ink)" stroke-width="2.500"/>' + [18, 36, 54].map((r, i) => `<path d="M${44 + r * .8} ${92 - r * .6}a${r} ${r} 0 010 ${r * 1.2}" fill="none" stroke="var(--int)" stroke-width="3" opacity="${v / 100 * (1 - i * .25)}"/>`).join("") + guy(x, 70) + bar(100, 22, 100, v) + txt(150, 16, "Volume " + v + "%")) + tell(`Pitch ${show(s.p)}: ${s.p > 1 ? "higher than it was made" : s.p < 1 ? "lower than it was made" : "just as it was made"}. The player is ${s.d === 1 ? "1 square" : s.d + " squares"} away, so the volume is <b>${v}%</b>.${hush()}`); }},
  ask:["Every coin plays the same sound, and there are 50 coins. Testers find it annoying. What is the smallest change that helps?", ["Take the sound away", "Change the pitch a little each time", "Make it louder"], 1, "Ears notice exact repeats. A small change of pitch keeps the feedback, and it stays fresh."],
  no:{0:"Then nothing tells the player that they picked one up.", 2:"It would be the same sound 50 times, only louder."},
  ue:"Play Sound 2D for a sound with no place, and Play Sound at Location with Attenuation for one that has a place", cs:"AudioSource.PlayOneShot, with pitch set first. Set Spatial Blend to 3D to give it a place"},
mesh:{lv:7, group:"Making your game", name:"Models and parts", is:"A model is the shape that you see. It is often built from parts, and one part can be attached to another.",
  use:["Build a chest from a base and a lid, so that the lid can open", "Attach a hand to an arm, so that it goes wherever the arm goes", "Change how an object looks, while its rules stay the same"],
  demo:{s:{a:30, on:true}, ctl:[["range","a","Turn the arm",-20,110,5],["flip","on","The hand is attached to the arm"]],
    view:s => { const arm = '<path d="M150 46h64a10 10 0 010 20h-64z" fill="var(--int)" stroke="var(--ink)" stroke-width="3"/>', hand = '<circle cx="226" cy="56" r="13" fill="var(--gold)" stroke="var(--ink)" stroke-width="3"/>', turn = x => `<g transform="rotate(${50 - s.a} 156 56)">${x}</g>`; return pic(floor + '<path d="M118 34h38v82h-38z" fill="var(--wood)" stroke="var(--ink)" stroke-width="3"/>' + turn(arm) + (s.on ? turn(hand) : `<g transform="rotate(20 156 56)">${hand}</g>`) + '<circle cx="156" cy="56" r="4" fill="var(--ink)"/>') + tell(s.on ? "The arm is the <b>parent</b> and the hand is its <b>child</b>, so the hand goes with it." : s.a === 30 ? "Nothing holds the hand. Turn the arm, and see what happens." : "The hand stays where it was, because nothing attaches it to the arm."); }},
  ask:["You turn the lid of a chest, and the gold lock stays behind in the air. What is missing?", ["The lock has no Collider", "The lock is not attached to the lid", "The lid has no colour"], 1, "Attach the lock to the lid. A child goes wherever its parent goes."],
  no:{0:"A Collider decides what can touch the lock. It does not hold parts together.", 2:"Colour changes how the lid looks. It does not change what moves with it."},
  ue:"Static Mesh components, dragged onto each other in the Components panel", cs:"child GameObjects, each with a Mesh Filter and a Mesh Renderer"},
mat:{lv:7, group:"Making your game", name:"Material", is:"A material decides how a surface looks: its colour, and whether it is matt, shiny or glowing. Many objects can share one.",
  use:["Give every wall the same colour from one place", "Make lava glow, so that it looks dangerous", "Tell the player what is safe. Use light and dark as well as colour, because some players do not see every colour"],
  demo:{s:{r:.2, g:.5, b:.9, f:"plain"}, ctl:[["range","r","Red",0,1,.1],["range","g","Green",0,1,.1],["range","b","Blue",0,1,.1],["pick","f","Finish",{plain:"Matt", shiny:"Shiny", glow:"Glowing"}]],
    view:s => { const c = k => `rgb(${[s.r, s.g, s.b].map(v => Math.round(Math.max(0, Math.min(1, v * k)) * 255)).join()})`, side = s.f === "glow" ? 1 : .62, edge = 'stroke="var(--ink)" stroke-width="3" stroke-linejoin="round"', shine = x => s.f === "shiny" ? `<path d="${x}" fill="#fff" opacity=".75"/>` : "", halo = (x, y) => s.f === "glow" ? `<circle cx="${x}" cy="${y}" r="46" fill="${c(1)}" opacity=".25"/>` : "";
      return pic(floor + halo(64, 84) + halo(150, 84) + halo(240, 84) + `<path d="M34 62l14-12h48v52l-14 13H34z" fill="${c(side)}" ${edge}/><path d="M34 62h48v53H34z" fill="${c(1)}" ${edge}/>` + shine("M40 68h14L40 88z") + `<circle cx="150" cy="86" r="29" fill="${c(.9)}" ${edge}/>` + shine("M133 78a20 20 0 0113-14l3 6a14 14 0 00-9 10z") + `<path d="M240 48l30 67h-60z" fill="${c(.9)}" ${edge}/>` + shine("M238 62l3 6-14 34h-7z")) + tell(`One material: red <b>${show(s.r)}</b>, green <b>${show(s.g)}</b>, blue <b>${show(s.b)}</b>. All three shapes use it, so they all change together.`); }},
  ask:["Twelve crates share one material. You change its colour to red. What happens?", ["Only the crate that you clicked turns red", "All twelve turn red", "Nothing, until a rule runs"], 1, "Each crate has a reference to the same material, so one change shows on all of them."],
  no:{0:"The crates do not have a copy each. They all point to the same one.", 2:"A material is part of how things look. It does not need a rule."},
  ue:"a Material, with Base Color, Roughness and Emissive Color. A Material Instance is a cheap variation of one", cs:"a Material, with Base Map, Smoothness and Emission. In code, material changes one object and sharedMaterial changes all of them"},
anim:{lv:7, group:"Making your game", name:"Animation and keys", is:"An animation is a list of keys. A key says how something looks at one moment, and the computer works out every moment in between.",
  use:["Open a lid once, when a rule plays the animation", "Turn a windmill all the time, with an animation that loops", "Show that an enemy has seen you, without any words"],
  demo:{s:{t:0, k:90, p:"hinge"}, ctl:[["range","t","Time in seconds",0,1,.05],["range","k","The key at 1 second",0,120,10],["pick","p","Pivot",{hinge:"At the hinge", mid:"In the middle"}]],
    view:s => { const a = Math.round(s.t * s.k * 10) / 10, px = s.p === "hinge" ? 190 : 150, X = v => 40 + v * 220, key = (v, on) => `<rect x="${X(v) - 6}" y="14" width="12" height="12" transform="rotate(45 ${X(v)} 20)" fill="${on ? "var(--gold)" : "var(--card)"}" stroke="var(--ink)" stroke-width="2.500"/>`;
      return pic(floor + `<path d="M40 20h220" stroke="var(--line)" stroke-width="4"/>${key(0, s.t === 0)}${key(1, s.t === 1)}<path d="M${X(s.t)} 8v24" stroke="var(--int)" stroke-width="4"/>` + '<path d="M110 86h80v30h-80z" fill="var(--wood)" stroke="var(--ink)" stroke-width="3"/>' + `<g transform="rotate(${a} ${px} 86)"><path d="M108 70h84v16h-84z" fill="var(--gold)" stroke="var(--ink)" stroke-width="3"/></g><circle cx="${px}" cy="86" r="5" fill="var(--card)" stroke="var(--ink)" stroke-width="3"/>`) + tell((s.t === 0 || s.t === 1 ? `This is a key, so you chose <b>${show(s.t * s.k)}\u00b0</b> yourself.` : `The keys say 0\u00b0 and ${s.k}\u00b0. At ${show(s.t)} seconds, the computer works out <b>${show(a)}\u00b0</b>.`) + (s.p === "mid" && a ? " The lid goes through the chest, because the pivot is in the wrong place." : "")); }},
  ask:["A door turns around its middle, and half of it goes through the wall. What do you change?", ["The number of keys", "The pivot", "The length of the animation"], 1, "The pivot is the point that stays still. Put it at the hinge."],
  no:{0:"More keys would describe more moments, but the door would still turn around its middle.", 2:"It would go through the wall at another speed."},
  ue:"a Timeline or an Animation Sequence, started with Play Animation", cs:"an Animation Clip in an Animator, started with animator.Play(\"Open\")"},
noise:{lv:7, group:"Making your game", name:"Noises that enemies hear", is:"A noise is a message to the enemies that something happened here. It has a place and a range. The player hears nothing until you add a sound as well.",
  use:["Guards who come to look when something falls over", "A stone that the player throws to lead guards away", "Running is loud and creeping is quiet: one rule with two ranges"],
  demo:{s:{r:3, d:5, h:null}, ctl:[["range","r","The noise reaches",1,8,0,s => s.h = null],["range","d","The guard is this far away",2,8,0,s => s.h = null],["do","Knock the crate over",s => { s.h = s.d <= s.r; ping("wood"); if (s.h) ping("what", {wait:.5}); }]],
    view:s => { const x = 30 + s.d * 28; return pic(floor + (s.h != null ? `<circle cx="30" cy="100" r="${s.r * 28}" fill="var(--int)" fill-opacity=".14" stroke="var(--int)" stroke-width="2.500"/>` : "") + '<path d="M11 78h38v38H11z" fill="var(--wood)" stroke="var(--ink)" stroke-width="2.500"/>' + `<path d="M${(49 + x - 14) / 2 - 4} 50h10v66h-10z" fill="var(--muted)"/>` + foeAt(x, !!s.h) + (s.h ? txt(Math.min(x, 262), 60, "?") : "")) + tell(s.h == null ? "Choose the two distances, then knock the crate over." : `The noise reaches ${s.r === 1 ? "1 square" : s.r + " squares"}, and the guard is ${s.d} away. ${s.h ? "It <b>hears</b> the noise, even through the wall, and goes to look." : "It hears <b>nothing</b>."}`); }},
  ask:["A guard hears a stone land. Where should it go?", ["To the player", "To where the stone landed", "Back to its post"], 1, "A noise says where it was made, and not who made it. That is what makes it useful to the player."],
  no:{0:"The guard has not seen the player. It only knows where the noise came from.", 2:"Then the noise would change nothing."},
  ue:"Report Noise Event, which an AI Perception component can hear", cs:"a function of your own, such as MakeNoise, that uses Physics.OverlapSphere"}
};
/* Why each wrong answer in a quick check is wrong, by its place in the list above. Newer lessons keep theirs in "no". */
Object.entries({
  variable:{0:"The name is the label on the box. It still says HP.", 2:"Losing HP does not change what kind of value it is. It is still an Integer."},
  int:{1:"Speed is something you measure, and you may want 4.5. That needs a decimal point.", 2:"A name is text, so it needs a String."},
  float:{0:"Memory is not the reason. Think about which speeds you could choose.", 2:"The type does not move anything. It decides which values you can pick."},
  bool:{0:"\"How many\" needs a number. A Boolean can only say yes or no.", 2:"\"What is it called\" needs some text."},
  string:{0:"It would be an Integer without the quotes. Look at it again.", 2:"A Float has a decimal point and no quotes."},
  exec:{0:"Nodes do not start by themselves. Something has to tell them.", 2:"Nothing collects the leftover nodes at the end. Without a signal, it is skipped."},
  get:{0:"Only a Set or Change node can move the score. Get just looks at it.", 2:"Reading a value does not use it up."},
  branch:{0:"That route is for when Condition is true. Here it is false.", 2:"A Branch never sends the signal both ways."},
  cmp:{0:"That would be a different job. Compare only answers a question.", 2:"Both numbers go in. What comes out is the answer to a question about them."},
  math:{0:"5 is what Maths worked out, but nobody stored it.", 2:"\u22121 is the change, not the result."},
  set:{0:"Set replaces the value, so HP would drop to 20.", 2:"40 + 60 would make 100."},
  clamp:{0:"Only numbers below 0 become 0.", 2:"Only numbers above 100 become 100."},
  list:{0:"It is tidier, but think about what happens when the player picks up a fourth item.", 2:"Speed is not the reason. Think about how many items fit."},
  loop:{1:"That is how many times Loop body fires.", 2:"Completed always fires, even when the list is empty."},
  repeat:{0:"It would work, but changing 20 to 30 would mean adding ten more nodes.", 2:"A Branch takes a true or false. It cannot count."},
  event:{0:"Starting the game fires a different event, Game starts.", 2:"The nodes wait. Touching the door is what sets them off."},
  tick:{0:"Game starts fires before anyone has reached the door.", 2:"That would creak about 60 times a second."},
  object:{0:"A name is only a label. Calling it a crate does not make it solid.", 2:"The game is quite happy. The object is just empty."},
  comp:{0:"Mesh only decides what the player looks like.", 2:"The level holds the objects, but each object looks after its own HP."},
  ref:{0:"Hurting a copy would leave the real player unharmed.", 2:"Two objects can share a name. A reference points at exactly one."},
  getc:{1:"That is the wrong component, on the wrong object.", 2:"An enemy is an object, not a yes or no answer."},
  valid:{0:"The crate has no HP to lose.", 2:"Asking for a component never adds one."},
  target:{0:"There is only one score, and it belongs to the game.", 2:"A message appears on the screen, not on an object."},
  convert:{0:"It is cut off, not rounded up.", 2:"An Integer has nowhere to keep the .9."},
  logic:{0:"Or would give true here. And needs both.", 2:"And always gives an answer, either true or false."},
  random:{1:"Then a 1 would come up only once in 50 rolls.", 2:"That is a 1 in 10 chance."},
  join:{0:"The types do not match, so the game would stop there.", 2:"Messages can show any text you send them."}
}).forEach(([k, no]) => LESSONS[k].no = no);
/* ---------- Films: short animated explainers ----------
   A film is drawn from the time alone, so it can be paused, dragged to any point, or shown as still pictures.
   len: seconds. say: [from second, caption]. at(t): the picture at that moment, 300 wide and 128 high. */
const part = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));   // 0 before a, 1 after b
const glide = (t, a, b, from, to) => { const p = part(t, a, b), e = p * p * (3 - 2 * p); return from + (to - from) * e; };
const fblk = (x, y, w, title, cat, on, body) => `<g class="c-${cat}"><rect x="${x}" y="${y}" width="${w}" height="${body == null ? 26 : 46}" rx="5" fill="var(--card)" stroke="${on ? "var(--signal)" : "var(--edge)"}" stroke-width="${on ? 5 : 2}"/><path d="M${x + 1} ${y + 25}v-19q0-5 5-5h${w - 12}q5 0 5 5v19z" fill="var(--hd)"/><text x="${x + w / 2}" y="${y + 18}" text-anchor="middle" style="fill:var(--hdt);font-size:12px">${esc(title)}</text>${body == null ? "" : txt(x + w / 2, y + 40, body)}</g>`;
const fwire = d => `<path d="${d}" fill="none" stroke="var(--ink)" stroke-width="3"/>`;
const sig = (x, y) => `<circle cx="${x}" cy="${y}" r="7" fill="var(--signal)" stroke="var(--ink)" stroke-width="2.500"/>`;
/* Where a signal is on a route of [x, y] corners, when p of the way (0 to 1) is done. */
const onWay = (pts, p) => { const ls = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1])); let d = p * ls.reduce((a, b) => a + b, 0), i = 0; while (i < ls.length - 1 && d > ls[i]) d -= ls[i++]; const f = Math.min(1, d / (ls[i] || 1)); return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f]; };
const wayD = pts => "M" + pts.map(p => p.join(" ")).join("L"), coinAt = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r || 10}" fill="var(--gold)" stroke="var(--ink)" stroke-width="2.500"/>`;
const foeAt = (x, on, c, s) => `<g transform="translate(${x} 116) scale(${s || 1})"><path d="M-14 0q-2-34 14-34t14 34z" fill="${c || "var(--fire)"}" stroke="${on ? "var(--signal)" : "var(--ink)"}" stroke-width="${on ? 5 : 2.5}"/><circle cx="-5" cy="-18" r="2.500" fill="var(--card)"/><circle cx="5" cy="-18" r="2.500" fill="var(--card)"/></g>`;
const crateAt = (x, on) => `<g fill="var(--wood)" stroke="${on ? "var(--signal)" : "var(--ink)"}" stroke-width="${on ? 5 : 2.5}"><path d="M${x} 78h38v38h-38z"/><path d="M${x} 78l38 38M${x + 38} 78l-38 38" stroke="var(--ink)" stroke-width="2"/></g>`;
const cellAt = (x, y, w, t, i, on, dim) => `<g ${dim ? 'opacity=".3"' : ""}><rect x="${x}" y="${y}" width="${w}" height="30" rx="4" fill="${on ? "var(--signal)" : "var(--card)"}" stroke="var(--ink)" stroke-width="2"/>${txt(x + w / 2, y + 20, t, "", on)}${i == null ? "" : txt(x + w / 2, y + 46, String(i))}</g>`;
/* ---------- 3D films ----------
   Short video files in the clips folder: clips/position.mp4 and so on. The files have no sound and no text of their own, apart from short labels.
   The captions here do the talking, and CUES says what is heard. len is the length in seconds. Each caption is [the second it starts at, the words].
   A lesson with the same name shows its film first. If the file is not there, as in the one-file copy, the lesson opens on Try it instead. */
const CLIPS = {
  mesh:{len:15.6, say:[[0, "This chest is one model, and it is made of six parts."], [5.4, "The lock is attached to the lid."], [8.4, "Turn the lid, and the lock goes with it."], [11.8, "Not attached, the lock stays behind in the air."]]},
  mat:{len:16.4, say:[[0, "Three objects, and all of them use one material."], [4.6, "Change the colour of the material, and all three change."], [8.8, "It can be matt or shiny, or it can glow."], [12.8, "The rules are the same. Only the look has changed."]]},
  anim:{len:20.4, say:[[0, "This key says that at 0 seconds, the lid is shut."], [4, "This one says that at 1 second, it is open."], [8.2, "The computer works out every moment in between."], [12.4, "The lid turns around its pivot, at the hinge."], [16.2, "With the pivot in the middle, it goes through the chest."]]},
  value:{len:14.2, say:[[0, "This node holds the number 10."], [3.4, "Every coin adds the same 10 to the score."], [8, "It never changes while the game runs. If it has to, use a variable."]]},
  action:{len:14.6, say:[[0, "Two actions are waiting for the signal."], [2.9, "It reaches Open door, so the door opens."], [6, "Then it goes on, and the next action plays a sound."], [10.2, "If the signal never reaches an action, it does nothing."]]},
  debug:{len:17.6, say:[[0, "The score goes up, but the coin is still there. That is a bug."], [5.3, "Follow the signal. Where does it stop?"], [8.3, "It stops here, because a wire is missing."], [11.3, "Fix that one thing, then test it again."], [14.6, "The coin goes, and the score still works."]]},
  position:{len:15.2, say:[[0, "Two numbers say where the robot is: X and Y."], [3.6, "It walks to the right, so X goes up."], [7.6, "It walks towards the front, and now Y goes up."], [11.2, "A jump changes a third number, which is the height."]]},
  object:{len:14.2, say:[[0, "Here is one small level. What is in it?"], [3.6, "A player, a coin, a crate, a wall and an exit. Each one is a game object."], [9.8, "Even this trigger box is one, and players never see it."]]},
  getc:{len:16.6, say:[[0, "This player is one object with four components."], [3.6, "HP is kept inside Health, not on the player."], [7.6, "Get component looks inside, and hands you a reference to Health."], [11.9, "Now another node can use it, and HP goes down by 30."]]},
  shot:{len:13.8, say:[[0, "Press F, and a shot is spawned right in front of the player."], [4.8, "It flies in one direction, and nothing steers it."], [8.5, "It hits the enemy. The shot is removed, and the enemy loses 25 HP."]]},
  push:{len:14.9, say:[[0, "A push is one quick shove in one direction."], [3.8, "Push an enemy away from the player, and that is knockback."], [8.2, "Push the player the way they face, and that is a dash."], [12.6, "A wall still stops it."]]},
  sight:{len:16.4, say:[[0, "The guard is only five squares away. Can it see the player?"], [4.9, "A line trace sets off, and it hits the wall first. The answer is no."], [10.6, "The player steps out. Now the line hits the player, and the chase is on."]]},
  area:{len:17.8, say:[[0, "An explosion hurts a circle, not one enemy."], [3.4, "First, find everything within 2 squares. That gives you a list of four."], [8.4, "Then the loop visits each one in turn, and takes 30 HP from it."], [13.7, "The one outside the circle was never in the list."]]},
  carry:{len:15.9, say:[[0, "The key is an object, and so is the player."], [4.2, "Attach the key, and the player becomes its parent."], [7.7, "Move the parent, and the child comes along. No extra nodes."], [12, "Let go, and the key stays exactly where it is."]]},
  instance:{len:17.8, say:[[0, "Three chests, made from one design."], [2.6, "Each one keeps a number of its own: how much gold is inside."], [7.4, "The player takes 5 from the middle chest. Only its number changes."], [12.3, "A variable in Settings is different. There is only one, for the whole game."]]},
  dispatch:{len:17.4, say:[[0, "The player runs out of HP. Who needs to know?"], [4.2, "The player does not call anybody. It makes one announcement: Player died."], [8.9, "Everything that signed up hears it, and each reacts in its own way."], [13.7, "Nobody told the crate, because it never signed up."]]},
  chapter1:{len:10.4, say:[[0, "Every game is made of rules. Something happens, and the game answers."], [4.8, "In chapter 1 you wire those rules yourself, one node at a time."]]},
  chapter2:{len:10, say:[[0, "One rule is a start. A real game has systems."], [4.1, "In chapter 2 you build weapons, waves and enemies that make decisions."]]},
  chapter3:{len:11, say:[[0, "Now make it yours."], [1.9, "Chapter 3 has the ideas behind great mechanics: sight, explosions, shops and more."], [7.4, "Then you build them in My Game."]]},
  int:{len:11.4, say:[[0, "The player picks up three coins."], [4.6, "Coins are counted in whole numbers: 0, 1, 2, 3."], [8.2, "There is no half coin: this is an Integer."]]},
  float:{len:12.4, say:[[0, "How high is this jump?"], [3, "One and a half squares. A whole number could not say that."], [7.6, "Speed, time and distance need the decimal part too. They are Floats."]]},
  bool:{len:11.6, say:[[0, "Is this door open? Yes or no."], [3.4, "A Boolean holds one of two values: true or false."], [8.4, "Shut is false. Open is true. Nothing in between."]]},
  string:{len:12, say:[[0, "Some values are words."], [2.6, "This player's name is a String: any piece of text."], [6.8, "So is everything a character says. Quotes mark where it starts and ends."]]},
  set:{len:15.2, say:[[0, "The player has 60 HP. Two nodes can write to it."], [4.2, "Change adds to what is there. Change by \u221210, twice, and 60 becomes 40."], [9.6, "Set throws the old number away. Set to 100, and it is 100."]]},
  get:{len:12.4, say:[[0, "The chest keeps one number: Score is 3."], [3.8, "Get reads it, and hands over a copy."], [7.8, "Read it as often as you like. The chest still holds 3."]]},
  cmp:{len:14.8, say:[[0, "The gate needs 3 coins, and the player has 2."], [3.8, "Compare asks: is 2 at least 3? False, so it stays shut."], [8.2, "One more coin, and it asks again. Now it is true."], [12.2, "The gate opens for the player."]]},
  math:{len:14.2, say:[[0, "A normal hit takes 10 HP."], [3.2, "This one is a critical hit: double the damage."], [6.6, "Maths takes 10 and 2, and works out 20."], [10.8, "The next hit takes 20."]]},
  clamp:{len:15.4, say:[[0, "The player has 80 HP, and the most they can have is 100."], [4.8, "A medkit adds 50, and 130 is too much."], [8.4, "Clamp pulls it back to 100."], [11, "It works at the bottom too. HP can never fall below 0."]]},
  list:{len:15.6, say:[[0, "One backpack, and many things to carry. That is a list."], [4, "Each new item goes on the end, in the order it was picked up."], [10.6, "Three items in one variable. It can keep growing as the game runs."]]},
  repeat:{len:14.6, say:[[0, "The player needs five crates, so that is five nodes, all the same."], [4.6, "Repeat runs one node five times, and counts as it goes."], [10.6, "Want ten crates? Change one number."]]},
  valid:{len:17, say:[[0, "The turret keeps a reference to its target, so it can aim."], [4.8, "The enemy is gone. Now the reference points at nothing."], [8.8, "Use it anyway, and the game stops with an error."], [12.4, "So ask first: is it there? Only fire if the answer is true."]]},
  target:{len:15.4, say:[[0, "Remove object. But which one? There are three coins here."], [4.2, "A Target pin says which. Wire in the middle coin."], [8.4, "The signal arrives, and only that coin goes."], [11.4, "Wire in another reference, and the same node removes another coin."]]},
  param:{len:16.4, say:[[0, "One function, called Heal. It has one input: Amount."], [4, "A small medkit calls it, and hands over 10."], [8.2, "A big medkit calls the same function with 50."], [11.8, "The caller chooses the number. The function does the same job each time."]]},
  ret:{len:15.4, say:[[0, "The gate needs to know how many coins there are."], [3.8, "It calls Count coins, and waits for the answer."], [7.6, "The function counts, and hands back 3."], [10.6, "That is the return value. The gate can use it straight away."]]},
  damage:{len:15.6, say:[[0, "Two enemies, made from the same design."], [3, "Each one keeps its own values: size, speed and damage."], [7, "The small one hits first. The rule reads its Damage: 10."], [11.2, "Then the big one. Same rule, but its Damage is 40."]]},
  cooldown:{len:15.8, say:[[0, "Press F as fast as you can. Every press is a shot."], [5, "Now there is a cooldown. One press fires."], [8.2, "These presses come too soon, so they do nothing."], [11.8, "Time is up. Ready is true, so the next press fires."]]},
  enum:{len:14.6, say:[[0, "What is this guard doing? It could only be one of three things."], [4.6, "An enum is a list: Patrol, Chase, Attack."], [8, "The variable always holds exactly one of them."], [11, "It cannot be misspelt, because you choose from the list."]]},
  switch:{len:15, say:[[0, "A Switch looks at one value, with a way out for each answer."], [4.8, "The room is 2, so the signal takes route 2."], [8.6, "Now it is 3: route 3."], [11.4, "One Switch does the job of a row of Branches."]]},
  normal:{len:17.4, say:[[0, "Two robots with the same speed. One goes straight, and one goes diagonally."], [4.8, "Right 1 and down 1 makes an arrow 1.4 long, so the diagonal robot is 40% faster. A famous bug."], [12.6, "Normalise makes every arrow 1 long. Now it is a fair race."]]},
  savefile:{len:16, say:[[0, "The best score so far is 7."], [2.6, "Save number writes it to a file, outside the game."], [7, "The game is closed. Every variable is gone."], [11, "Open it again. Score is back to 0, but Best is still 7."]]},
  dialogue:{len:15.6, say:[[0, "The player walks up, and the shopkeeper asks a question."], [4.4, "There are two answers, and each has its own way out."], [8.6, "The player picks Yes: pay 5 coins, and get the potion."], [12.8, "No would have run different nodes."]]},
  chance:{len:14.8, say:[[0, "Each crate has a 25% chance of holding a medkit."], [3.6, "They are rolled one at a time, and no crate knows about the others."], [9, "Two this time. The average is 1 in 4."], [12.2, "Next time: maybe none, or maybe four."]]},
  tween:{len:15, say:[[0, "Two ways to move a crate."], [2.8, "Set position puts it there at once."], [5.6, "Glide takes its time, and goes through every place in between."], [10.6, "The signal waits, and only carries on when the crate arrives."]]},
  slowmo:{len:14.8, say:[[0, "At normal speed, there is no time to move."], [3.6, "Set game speed to 0.3, and everything slows down."], [7.6, "Now there is time to step out of the way."], [11.8, "Back to 1, and the game carries on."]]},
  held:{len:14.6, say:[[0, "Player presses Space is an event. It fires once."], [3.6, "The key is still down, but it only jumped once."], [7.2, "Is Q held? keeps asking. It is true while the key is down."], [11.8, "Let go, and it is false."]]},
  room:{len:15.4, say:[[0, "The player walks to the exit, and Go to room 2 runs."], [6.6, "Room 1 is cleared away, and room 2 is built from its drawing."], [11.6, "The Score came along, so it is still 12."]]},
  mood:{len:16.4, say:[[0, "One room, and one set of rules."], [3.6, "In bright light, with calm music, it feels safe."], [7.8, "Turn the light down and change the music. What do you expect now?"], [12.4, "No rule has changed. Only the feeling has."]]},
  feel:{len:15.6, say:[[0, "The enemy takes 25 damage. Nothing shows it, and nothing is heard."], [5, "The numbers are right. It feels weak."], [7.8, "Now add a sound, a flash and a small shake."], [11.4, "It is still 25 damage. This time you can feel it."]]},
  sound:{len:18.6, say:[[0, "A sound tells the player that something worked, even if they look away."], [5.4, "Change the pitch a little each time, and it never gets boring."], [9.8, "A sound can have a place. Walk closer, and it gets louder."], [14.2, "Walk away, and it fades. Players find things with their ears."]]},
  noise:{len:17, say:[[0, "A wall is in the way. The guard cannot see the player."], [4.4, "The barrel falls. Everything inside this ring can hear it."], [8.6, "The guard is inside the ring, so it hears."], [11.8, "It goes to where the noise came from, not to where the player is."]]},
  random:{len:13.2, say:[[0, "Random number, 1 to 6. Nobody knows what comes next."], [3.8, "It is 4 this time."], [6.4, "Run the node again for a new number: 2."], [9.6, "Need the same roll twice? Keep it in a variable."]]},
  round:{len:13.6, say:[[0, "A Float can hold 2.7, but nobody has 2.7 lives."], [4, "Round to the nearest gives 3."], [7.6, "Round down always drops the part after the point."], [11, "Either way, the answer is an Integer."]]},
  join:{len:12, say:[[0, "Some text, and a number that changes."], [3.4, "Join text puts them together into one piece of text."], [7.4, "Now it can go on the screen, or above the player's head."]]},
  convert:{len:14.8, say:[[0, "Values can be turned into another type, but something may be lost."], [4.4, "3.7 becomes 3. The part after the point is gone."], [8.6, "The text \u201c12\u201d becomes the number 12."], [11.6, "\u201cten\u201d has no digits, so it becomes 0."]]}
};
/* What is heard in each film, 3D or drawn. See "sound for the films" for how to write one. */
const CUES = {
  mesh:[[1.4,"whoosh"],[4.5,"wood",{loud:.7}],[5.1,"wood",{rate:1.2}],[5.8,"click"],[6.3,"click",{rate:1.2}],[8.6,"door"],[12.4,"door"],[13.6,"wrong",{loud:.7}]],
  mat:[[1.2,"click"],[1.6,"click",{rate:1.1}],[2,"click",{rate:1.2}],[5,"magic"],[9.2,"appear",{rate:1.5}],[11,"power",{loud:.8}]],
  anim:[[.9,"plug"],[4,"door",{rate:1.2}],[4.6,"plug"],[8.4,"tick",{to:11.6, every:.32, rise:.05}],[12.6,"click"],[13.6,"door"],[16.6,"wood",{rate:.7}],[17.3,"wrong",{loud:.8}]],
  value:[[.3,"plug"],[1.3,"plug",{rate:1.2}],[2.5,"step",{to:4.2, every:.32, loud:.7}],[4.4,"coin"],[5.6,"coin"],[6.8,"coin"]],
  action:[[1.1,"step",{to:2.9, every:.32, loud:.7}],[3,"click"],[3.6,"signal"],[4.4,"gate"],[5.6,"signal"],[6.3,"magic"],[7.9,"step",{to:9.5, every:.32, loud:.7}]],
  debug:[[.9,"step",{to:2.3, every:.32, loud:.7}],[2.4,"coin"],[3.2,"wrong",{loud:.8}],[6,"click"],[6.6,"signal"],[7.2,"click",{rate:1.1}],[8.4,"what"],[11.4,"plug"],[12.7,"step",{to:13.9, every:.32, loud:.7}],[14.1,"coin"],[14.2,"gone"],[14.8,"right"]],
  position:[[3.8,"step",{to:6.6, every:.32}],[7.8,"step",{to:10, every:.32}],[12,"jump"],[13.1,"step",{loud:1.4}]],
  object:[[3.9,"coin"],[4.8,"key"],[5.7,"wood",{loud:.7}],[6.6,"low",{loud:.7}],[7.5,"door"],[10,"magic",{loud:.8}]],
  getc:[[.5,"plug",{to:1.9, every:.45, rise:.12}],[7.6,"click"],[8.5,"signal"],[12,"key"],[13.6,"hurt"]],
  shot:[[1.6,"key"],[1.65,"appear"],[4.9,"laser"],[8.5,"hit"]],
  push:[[1.7,"key"],[1.75,"whoosh"],[5.8,"key"],[5.85,"whoosh"],[8,"step",{to:9.1, every:.3}],[9.75,"key"],[9.8,"whoosh",{rate:1.2}],[10.25,"low"]],
  sight:[[5.2,"signal"],[6.4,"wrong",{loud:.7}],[10.8,"step",{to:12.3, every:.32}],[12.4,"alarm",{loud:.8}],[14,"step",{to:16.1, every:.24, rate:.8}]],
  area:[[3.6,"whoosh",{rate:.7}],[5.2,"tick",{to:6.5, every:.4, rise:.1}],[8.4,"boom"],[8.9,"hit",{to:12, every:1}]],
  carry:[[4.4,"plug"],[7.8,"step",{to:11.5, every:.32}],[12.1,"unplug"],[12.6,"step"]],
  instance:[[.2,"wood",{to:1, every:.35, loud:.6}],[2.7,"tick",{to:3.8, every:.5}],[7.4,"step",{to:9.2, every:.32}],[10,"coin",{to:10.5, every:.12, rise:.06, loud:.7}]],
  dispatch:[[1.4,"hurt"],[1.7,"lose",{loud:.7}],[4.8,"signal",{rate:.75}],[9,"signal",{rate:.75}],[9.6,"unplug",{rate:.6}],[9.9,"gate"],[10.3,"power",{loud:.8}],[13.8,"tick"]],
  chapter1:[[0,"tune:calm"],[2,"coin"],[3.4,"coin",{rate:1.12}],[4.8,"coin",{rate:1.25}],[6.4,"win"],[6.6,"magic",{to:7.9, every:.6, loud:.6}]],
  chapter2:[[0,"tune:action"],[.2,"appear",{to:.7, every:.2, loud:.7}],[1.6,"laser",{to:3.7, every:1, loud:.8}],[2.05,"hit",{to:4.1, every:1, loud:.8}],[4,"appear",{to:4.6, every:.25, loud:.7}],[5,"laser",{to:7.1, every:1, loud:.8}],[5.45,"hit",{to:7.5, every:1, loud:.8}],[7.6,"win"]],
  chapter3:[[0,"tune:boss"],[3,"laser"],[3.4,"hit"],[4.4,"laser"],[4.8,"hit"],[5,"whoosh"],[5.8,"laser"],[6.2,"hit"],[7.2,"laser"],[7.6,"hit"],[8.4,"boom"],[8.8,"jump"],[9.2,"win"]],
  int:[[1.6,"coin",{to:3.7, every:1, rise:.06}],[5,"tick",{to:6.6, every:.3}],[7,"right"]],
  float:[[1.2,"jump"],[3.4,"tick"],[7.7,"step",{loud:1.4}],[8,"tick",{to:9.1, every:.5, rise:.1}]],
  bool:[[3.4,"tick"],[5.8,"gate"],[9.2,"gate",{rate:.85, loud:.9}],[10.4,"gate"]],
  string:[[2.8,"plug"],[6.6,"appear",{loud:.6}],[7.4,"key",{to:9.2, every:.09, loud:.45}]],
  set:[[5.4,"hurt"],[7.6,"hurt"],[11,"heal"]],
  get:[[4.4,"signal"],[5.4,"plug"],[8.4,"signal"],[9.4,"plug"],[9.6,"signal"],[10.6,"plug"]],
  cmp:[[.1,"step",{to:1.4, every:.32}],[4,"signal"],[5,"wrong"],[7.4,"coin"],[8.4,"signal"],[8.7,"right"],[11.4,"gate"],[12.5,"step",{to:14.5, every:.32}]],
  math:[[1.4,"hit"],[3.8,"plug"],[6.8,"signal"],[7.4,"right",{loud:.8}],[11.4,"hit",{rate:.75, loud:1.2}]],
  clamp:[[5,"heal"],[5.8,"error"],[8.2,"plug"],[9,"right"],[11.6,"hurt"],[13.9,"right"]],
  list:[[5,"power",{to:9.7, every:2.3, loud:.7}],[5.5,"plug",{to:10.2, every:2.3}]],
  repeat:[[5,"wood",{to:9.1, every:1, rise:.05, loud:.8}],[10.7,"click"],[11.6,"wood",{to:12.8, every:.28, rise:.05, loud:.7}]],
  valid:[[1,"buzz",{loud:.5}],[5,"gone"],[9,"error"],[9.05,"lose",{loud:.5}],[13,"signal"],[13.8,"right"]],
  target:[[5,"plug"],[8.2,"signal"],[8.8,"gone"],[11.8,"plug"],[12.8,"signal"],[13.4,"gone"]],
  param:[[4.4,"signal"],[5.8,"heal"],[8.8,"signal",{rate:1.12}],[10.2,"heal",{rate:1.15}]],
  ret:[[3.9,"signal"],[4.6,"tick",{to:6.1, every:.7, rise:.12, loud:1.4}],[7.8,"signal",{rate:1.25}],[8.6,"right",{loud:.8}],[10.8,"gate"],[11.6,"step",{to:13.9, every:.32}]],
  damage:[[3.2,"tick",{to:5.3, every:1}],[8,"hit"],[12,"hit",{rate:.65, loud:1.3}],[12.05,"low",{loud:.8}]],
  cooldown:[[1,"laser",{to:3.5, every:.4, loud:.7}],[6.4,"laser"],[8.8,"unplug",{to:10.3, every:.7}],[12.4,"right",{loud:.7}],[13,"laser"]],
  enum:[[.4,"step",{to:4.8, every:.5}],[5.6,"what"],[6,"step",{to:8.5, every:.26}],[9,"hit"],[11,"right",{loud:.6}],[11.4,"step",{to:14, every:.5}]],
  switch:[[4.6,"signal"],[5.8,"signal",{rate:1.25}],[6.6,"right",{loud:.7}],[8.4,"signal"],[9.6,"signal",{rate:1.5}],[10.4,"right",{loud:.7}]],
  normal:[[4,"step",{to:7.9, every:.28}],[8,"wrong"],[12.6,"step",{to:16.5, every:.28}],[16.6,"right"]],
  savefile:[[.6,"jump"],[1.3,"coin"],[4.4,"key"],[4.6,"plug"],[5.6,"right",{loud:.7}],[7.8,"unplug",{rate:.6}],[10.8,"power",{loud:.7}],[11.7,"right"]],
  dialogue:[[.1,"step",{to:2.1, every:.32}],[2.4,"what",{loud:.8}],[8.6,"click"],[9.6,"coin",{to:10.1, every:.12, loud:.6}],[10.7,"power"]],
  chance:[[4,"wood",{to:9, every:.7, loud:.8}],[5.5,"heal"],[7.6,"heal"]],
  tween:[[3.4,"appear",{rate:1.4}],[6.6,"gate",{to:9.8, every:1.05, loud:.6}],[11,"low",{loud:.7}],[11.3,"signal"]],
  slowmo:[[1,"laser"],[2.3,"hurt"],[3.8,"whoosh",{rate:.4}],[5.8,"laser",{rate:.35}],[8.4,"step",{to:9.7, every:.4, rate:.6}],[11.8,"whoosh",{rate:1.2}]],
  held:[[1.8,"key"],[1.85,"jump"],[2.9,"step"],[6.4,"unplug",{loud:.7}],[8,"key"],[8.05,"step",{to:10.8, every:.22}],[11.7,"unplug",{loud:.7}]],
  room:[[.4,"step",{to:5.6, every:.34}],[7,"room"],[7.9,"low",{to:8.9, every:.24, loud:.4, rise:.08}],[8.9,"coin",{loud:.6}],[9.1,"coin",{loud:.6, rate:1.1}]],
  mood:[[3.8,"tune:calm"],[7.8,"tune:spooky"],[7.85,"low",{loud:.7}]],
  feel:[[8.2,"hit",{to:10.7, every:1.2, loud:1.2}],[8.2,"low",{to:10.7, every:1.2, loud:.8}]],
  sound:[[.6,"step",{to:5.4, every:.36, loud:.7}],[6,"coin",{rate:.9}],[7,"coin"],[8,"coin",{rate:1.1}],[10.2,"buzz",{loud:.45, pan:.6}],[10.8,"buzz",{loud:.6, pan:.5}],[11.4,"buzz",{loud:.8, pan:.4}],[12,"buzz",{loud:1, pan:.3}],[12.6,"buzz",{to:13.3, every:.6, loud:1.2}],[13.8,"buzz",{loud:1, pan:.2}],[14.4,"buzz",{loud:.75, pan:.4}],[15,"buzz",{loud:.55, pan:.5}],[15.6,"buzz",{loud:.4, pan:.6}],[16.2,"buzz",{loud:.28, pan:.7}],[16.8,"buzz",{loud:.2, pan:.7}],[17.4,"buzz",{loud:.14, pan:.7}]],
  noise:[[4.9,"wood",{loud:1.4}],[4.95,"low"],[5.4,"step",{to:8.5, every:.4, loud:.5}],[8.4,"what"],[8.8,"step",{to:12.9, every:.42, rate:.8}],[13.1,"wrong",{loud:.5}]],
  random:[[2.4,"tick",{to:3.6, every:.12}],[3.7,"right"],[6.6,"tick",{to:7.8, every:.12}],[7.9,"right"],[10,"plug"]],
  round:[[4.4,"signal"],[5,"right",{loud:.7}],[8.2,"signal"],[8.9,"right",{loud:.7, rate:.9}],[10.8,"plug"]],
  join:[[3.6,"whoosh",{loud:.6}],[4.6,"plug"],[7.6,"appear"],[7.8,"jump"]],
  convert:[[3.6,"signal"],[4.8,"plug"],[8.2,"signal"],[9.6,"plug"],[11.4,"signal"],[12.6,"error"]],
  variable:[[2.4,"whoosh",{rate:1.4, loud:.6}],[3.6,"hit"],[4,"plug"]],
  exec:[[2,"key"],[3,"signal"],[4.5,"jump"],[5.5,"signal",{rate:1.12}],[6.7,"appear",{rate:.8}],[6.75,"jump",{rate:.6}]],
  event:[[.2,"step",{to:2.4, every:.34}],[2.6,"coin"],[3.1,"signal"],[3.9,"plug"],[5.6,"step",{to:7.7, every:.34}]],
  branch:[[2,"key"],[2.6,"signal"],[4.4,"door"],[5.8,"key"],[6.4,"signal",{rate:.84}],[8.2,"wrong"]],
  loop:[[1.6,"signal",{to:7.1, every:1.8, rise:.06}],[2.5,"plug",{to:8, every:1.8, rise:.1}],[9,"right"]],
  change:[[1.4,"power",{loud:.7}],[2.8,"plug"],[4,"what",{loud:.7}],[4.8,"right",{loud:.7}],[6.8,"gate"],[7.2,"unplug"],[9.2,"tick"]],
  pick:[[2,"tick",{to:3.9, every:.2}],[4.4,"unplug"],[6,"tick",{to:8.4, every:.2}],[8.6,"right"],[9,"room"]],
  index:[[.2,"tick"],[2.6,"click"],[4.2,"click",{rate:1.12}],[6,"click",{rate:1.25}],[6.6,"wrong"],[8.4,"whoosh",{loud:.6}],[9.2,"right"]],
  remainder:[[2,"tick",{to:6.5, every:.18}],[5.68,"signal",{rate:1.5}],[6.6,"right"]],
  wait:[[.1,"laser"],[.9,"signal"],[2,"tick",{to:5.9, every:.5}],[6,"signal",{rate:1.12}],[7,"right"]],
  tick:[[2,"door"],[3,"tick",{to:5.9, every:.125, loud:.5}]],
  comp:[[2.8,"plug"],[5,"plug",{rate:1.12}],[6.2,"low",{loud:.7}],[8,"plug",{rate:1.25}],[8.4,"whoosh",{to:10.6, every:1.05, loud:.35}]],
  ref:[[2.4,"jump",{loud:.7}],[3.2,"hurt",{loud:.6}],[4,"signal"],[6.4,"hurt"]],
  func:[[2,"signal"],[3.6,"hurt"],[4.9,"signal",{rate:.84}],[6.8,"signal"],[8.4,"hurt",{rate:.75, loud:1.2}],[9.7,"signal",{rate:.84}]],
  delta:[[2,"step",{to:4.9, every:.25}],[5.1,"wrong"],[8,"step",{to:10.9, every:.25}],[11,"right"]],
  state:[[3.2,"what"],[3.4,"alarm",{loud:.6}],[3.7,"step",{to:6.5, every:.26}],[7.4,"unplug"],[7.6,"step",{to:9.4, every:.42}]],
  search:[[2,"signal"],[2.8,"plug"],[4.4,"signal",{rate:1.12}],[5.2,"plug",{rate:1.2}],[6.8,"signal",{rate:1.25}],[7.7,"unplug"],[9.2,"right"]],
  klass:[[2,"appear",{to:3.1, every:.5, rise:.1}],[4.6,"click"],[5,"magic",{loud:.7}],[7.4,"hit"]],
  self:[[2,"laser",{loud:.7}],[3.2,"hit"],[6,"laser",{loud:.7}],[7.2,"hit"]],
  logic:[[2,"click"],[2.3,"right",{loud:.6}],[5,"click"],[5.3,"right",{loud:.8}],[8,"unplug"],[8.3,"wrong",{loud:.6}],[10,"click"]],
  spawn:[[.02,"appear",{to:2.2, every:.7, loud:.7}],[3.6,"what",{loud:.7}],[5.4,"appear",{to:8.8, every:1.1, rise:.1}],[10,"right"]],
  trigger:[[.4,"step",{to:2.7, every:.34}],[2,"magic",{loud:.8}],[3,"tick",{to:8.1, every:1, loud:1.4}],[8.5,"step",{to:9.9, every:.34}],[10,"unplug"]],
  vec:[[2.6,"whoosh",{loud:.4}],[4,"tick"],[4.2,"whoosh",{loud:.4, rate:.8}],[5.4,"tick"],[6,"whoosh",{rate:1.2, loud:.7}],[7.4,"right"]],
  iface:[[2,"laser",{loud:.7}],[3,"wood"],[4.8,"laser",{loud:.7}],[5.8,"boom"],[7.6,"laser",{loud:.7}],[8.6,"hit"],[8.7,"growl",{loud:.6}]]
};

const FILMS = {
  variable:{len:8, say:[[0, "A variable is a box with a name on it. This one is called HP."], [2.4, "An arrow hits the player, so the game puts a new number in the box."], [5.2, "The name has not changed. Only the value inside it has."]],
    at:t => { const hit = t > 3.6; return floor + guy(24 - (hit ? 6 * (1 - part(t, 3.6, 4.2)) : 0), 70) + (hit ? "" : `<path d="M${glide(t, 2.4, 3.6, 330, 54)} 92h26m-26 0l8-5m-8 5l8 5" stroke="var(--ink)" stroke-width="3" fill="none"/>`) + `<rect x="150" y="34" width="110" height="58" rx="6" fill="var(--card)" stroke="${t > 3.6 && t < 5.2 ? "var(--signal)" : "var(--int)"}" stroke-width="4"/>` + txt(205, 24, "HP") + `<g style="font-size:30px"><text x="205" y="${74 - glide(t, 3.8, 4.4, 0, 14)}" text-anchor="middle" style="font-size:28px" opacity="${1 - part(t, 3.8, 4.3)}">100</text><text x="205" y="${88 - glide(t, 4, 4.6, 0, 14)}" text-anchor="middle" style="font-size:28px" opacity="${part(t, 4.1, 4.6)}">75</text></g>`; }},
  exec:{len:9, say:[[0, "Each node does one job. The white wire says what happens next."], [2, "Something happens, and the signal sets off."], [4.4, "It runs one node at a time, always in the order of the wires."], [7.2, "At the end of the wire it stops, and waits for the next event."]],
    at:t => { const xs = [6, 108, 210], st = [2, 4.4, 6.6]; return fwire("M90 29h18M192 29h18") + [["Space pressed","event"],["Jump","act"],["Play a sound","act"]].map(([n, c], i) => fblk(xs[i], 6, 84, n, c, t > st[i] && t < st[i] + 1.8, "")).join("") + (t > 3 && t < 6.8 && (t < 4.4 || t > 5.4) ? sig(t < 4.4 ? glide(t, 3, 4.3, 90, 110) : glide(t, 5.5, 6.6, 192, 212), 29) : "") + floor + guy(137, 70 - Math.sin(part(t, 4.6, 6) * Math.PI) * 14) + (t > 6.6 && t < 8.4 ? txt(252, 100, "Boing!") : ""); }},
  event:{len:8, say:[[0, "Nothing runs until something happens."], [2.6, "The player touches the coin. That is an event, and it starts the rule."], [5.4, "The rule has run once. It will not run again until the event does."]],
    at:t => { const x = t < 2.6 ? glide(t, 0, 2.6, 6, 116) : glide(t, 5.4, 7.8, 116, 250), hit = t >= 2.6, a = hit && t < 4, b = t > 3.8 && t < 5.4; return fwire("M116 31h40") + fblk(8, 8, 108, "Player touches coin", "event", a, null).replace("12px", "10.5px") + fblk(156, 8, 96, "Add to score", "act", b, null) + (t > 3.1 && t < 3.9 ? sig(glide(t, 3.1, 3.8, 116, 156), 21) : "") + floor + (hit ? "" : coinAt(152, 98)) + guy(x, 70) + txt(290, 60, "Score " + (t > 3.9 ? 1 : 0), "end"); }},
  branch:{len:11, say:[[0, "A Branch is a fork in the road. It asks one yes or no question."], [2, "Has key is true, so the signal leaves through True."], [5.8, "This time Has key is false. The same Branch sends it the other way."], [9.2, "Only one of the two routes ever runs."]],
    at:t => { const two = t > 5.6, on = !two, s = two ? 5.8 : 2, pts = [[70, 56], [112, 56], [186, 56], [206, on ? 30 : 88], [222, on ? 30 : 88]], p = part(t, s + .5, s + 2.4), [x, y] = onWay(pts, p); return fwire(wayD([[70, 56], [112, 56]])) + fwire(wayD([[186, 56], [206, 30], [222, 30]])) + fwire(wayD([[186, 56], [206, 88], [222, 88]])) + fblk(2, 42, 70, "Touch door", "event", t > s && t < s + .8, null).replace("12px", "11px") + fblk(112, 32, 74, "Branch", "flow", p > .3 && p < .75, "") + fblk(220, 16, 78, "Open door", "act", on && p === 1 && t < 5.4, null) + fblk(220, 74, 78, "\"It is locked\"", "act", two && p === 1 && t < 9.4, null) + txt(196, 24, "True", "end") + txt(196, 104, "False", "end") + `<rect x="98" y="94" width="96" height="24" rx="5" fill="${on ? "var(--signal)" : "var(--card)"}" stroke="var(--bool)" stroke-width="3"/>` + txt(146, 111, "Has key: " + on, "", on).replace("<text", '<text style="font-size:12px"') + (p > 0 && p < 1 ? sig(x, y) : ""); }},
  loop:{len:11, say:[[0, "Four gems in a bag, and one node that adds a value to the total."], [1.6, "For each item takes the first gem and runs the loop body."], [3.6, "Then it does the same for the next, and the next."], [9, "No gems left, so the signal leaves through Completed. That happens once."]],
    at:t => { const v = [5, 10, 5, 20], i = Math.floor((t - 1.6) / 1.8), on = i >= 0 && i < 4, n = v.slice(0, Math.max(0, Math.min(4, t < 1.6 ? 0 : i + (((t - 1.6) % 1.8) > .9 ? 1 : 0)))).reduce((a, b) => a + b, 0); return v.map((x, k) => cellAt(14 + k * 46, 14, 40, String(x), k, on && k === i)).join("") + fblk(14, 80, 96, "Add to total", "act", on && ((t - 1.6) % 1.8) > .7, null) + fblk(128, 80, 74, "Completed", "flow", t > 9, null) + `<rect x="218" y="14" width="70" height="50" rx="6" fill="var(--card)" stroke="var(--int)" stroke-width="3"/><text x="253" y="49" text-anchor="middle" style="font-size:24px">${n}</text>` + txt(253, 80, "Total") + (on ? sig(glide((t - 1.6) % 1.8, 0, .7, 34 + i * 46, 62), glide((t - 1.6) % 1.8, 0, .7, 60, 84)) : ""); }},
  change:{len:11, say:[[0, "The backpack is a list. It holds a Torch."], [1.4, "The player finds a Key. Add to puts it on the end of the list."], [4, "At the gate, the game asks: is there a Key in the list? There is."], [6.8, "The gate opens, and Take out of removes the Key."], [9.2, "The Key is used up, so it cannot open the next gate."]],
    at:t => { const inn = t > 2.8 && t < 8, ask = t > 4 && t < 6.8, open = t > 6.8, kx = t < 2.8 ? glide(t, 1.4, 2.8, 262, 74) : t > 7.2 ? glide(t, 7.2, 8.4, 74, 232) : 74, ky = t < 2.8 ? glide(t, 1.4, 2.8, 84, 18) : t > 7.2 ? glide(t, 7.2, 8.4, 18, 60) : 18; return floor + `<rect x="8" y="8" width="160" height="48" rx="8" fill="none" stroke="var(--wood)" stroke-width="4"/>` + cellAt(20, 18, 50, "Torch", null, false) + (t > .9 && t < 8.6 ? cellAt(kx, ky, 44, "Key", null, ask) : "") + guy(glide(t, 3, 4, 90, 176), 70) + (ask ? txt(172, 24, "Is Key in the list?", "start") + txt(172, 42, "true", "start") : t > 9.2 ? txt(172, 24, "Is Key in the list?", "start") + txt(172, 42, "false", "start") : "") + (open ? '<path d="M240 60v56M240 60l18 7v56l-18-7" fill="var(--wood)" stroke="var(--ink)" stroke-width="3"/>' : t > 2.9 ? '<path d="M236 60h44v56h-44z" fill="var(--wood)" stroke="var(--ink)" stroke-width="3"/><circle cx="244" cy="90" r="3.500" fill="var(--gold)"/>' : ""); }},
  pick:{len:11, say:[[0, "The player is in room 3, and the exit leads to a random room."], [2, "If all four rooms are in the list, room 3 could come up again."], [4, "So first, make a copy of the list with room 3 left out."], [6, "Random item now chooses from the three that remain."], [9, "Room 1 this time. Next time it could be any room, but never the one you leave."]],
    at:t => { const out = t > 4.4, spin = t > 6 && t < 8.6, all = t > 2 && t < 4, ring = out ? [0, 1, 3] : [0, 1, 2, 3], k = all ? ring[Math.floor((t - 2) * 5) % 4] : spin ? ring[Math.floor(Math.pow(t - 6, .75) * 5) % 3] : t >= 8.6 ? 0 : -1; return [1, 2, 3, 4].map((n, i) => { const x = 22 + i * 66, here = t < 9 ? i === 2 : i === 0; return `<g ${out && i === 2 && t < 9 ? 'opacity=".35"' : ""}><path d="M${x} 116V46q0-8 8-8h40q8 0 8 8v70z" fill="${i === k ? "var(--signal)" : "var(--card)"}" stroke="var(--ink)" stroke-width="2.500"/>${txt(x + 28, 58, String(n), "", i === k)}</g>` + (here ? `<g transform="translate(${x + 18} 70) scale(.78)">${guy(0, 12)}</g>` : "") + (out && i === 2 && t < 9 ? `<path d="M${x + 4} 44l48 68" stroke="var(--fire)" stroke-width="4"/>` : ""); }).join("") + floor + txt(150, 22, t < 4 ? "1, 2, 3, 4" : t < 9 ? "1, 2, 4" : "Room 3 to room 1"); }},
  index:{len:11, say:[[0, "Every item has a place, called its index. Counting starts at 0."], [2.4, "Add 1 to the index, and you get the next item."], [6, "After the last item comes index 3, and there is nothing there."], [8.2, "The remainder of 3 \u00f7 3 is 0, so the wheel goes back to the start."]],
    at:t => { const i = t < 2.6 ? 0 : t < 4.2 ? 1 : t < 6 ? 2 : t < 8.4 ? 3 : 0, px = t < 2.6 ? 60 : t < 4.2 ? glide(t, 2.6, 3.2, 60, 130) : t < 6 ? glide(t, 4.2, 4.8, 130, 200) : t < 8.4 ? glide(t, 6, 6.6, 200, 268) : glide(t, 8.4, 9.2, 268, 60); return ["Sword","Bow","Bomb"].map((w, k) => cellAt(30 + k * 70, 40, 60, w, k, k === i)).join("") + `<rect x="240" y="40" width="54" height="30" rx="4" fill="none" stroke="var(--${i === 3 ? "fire" : "line"})" stroke-width="2" stroke-dasharray="5 4"/>` + (i === 3 ? txt(267, 60, "Nothing") : "") + txt(267, 86, "3") + `<path d="M${px} 34l-8-12h16z" fill="var(--ink)"/>` + txt(px, 16, "Index " + i) + txt(150, 118, t < 2.4 ? "Length: 3" : i === 3 ? "3 is too far" : t > 8.2 ? "3 mod 3 = 0" : "Index + 1"); }},
  remainder:{len:10, say:[[0, "A clock hand goes round once every 60 seconds."], [2, "Let 75 seconds go by. The first 60 make one full turn."], [6.6, "There are 15 seconds left over. That is the remainder."], [8.4, "75 divided by 60 is 1 full turn, with 15 left over: 1 minute and 15 seconds."]],
    at:t => { const s = Math.round(glide(t, 2, 6.6, 0, 75)), a = s / 60 * 6.2832 - 1.5708, turn = s >= 60 ? 1 : 0, r = s % 60, b = r / 60 * 6.2832 - 1.5708; return `<circle cx="74" cy="64" r="50" fill="var(--card)" stroke="var(--ink)" stroke-width="3"/>` + (r ? `<path d="M74 64V14A50 50 0 ${r > 30 ? 1 : 0} 1 ${74 + Math.cos(b) * 50} ${64 + Math.sin(b) * 50}z" fill="${turn ? "var(--signal)" : "var(--int)"}" fill-opacity=".55"/>` : "") + Array.from({length:12}, (_, k) => `<path d="M${74 + Math.cos(k * .5236) * 43} ${64 + Math.sin(k * .5236) * 43}L${74 + Math.cos(k * .5236) * 49} ${64 + Math.sin(k * .5236) * 49}" stroke="var(--ink)" stroke-width="2"/>`).join("") + `<path d="M74 64L${74 + Math.cos(a) * 42} ${64 + Math.sin(a) * 42}" stroke="var(--ink)" stroke-width="4" stroke-linecap="round"/>` + txt(150, 34, `Seconds so far: ${s}`, "start") + txt(150, 64, `Full turns: ${turn}`, "start") + txt(150, 94, `Left over: ${r}`, "start"); }},
  wait:{len:9, say:[[0, "The gun fires, and Ready goes to false."], [2, "Wait holds this signal for one second. The rest of the game keeps running."], [6, "The second is up. The signal carries on, and Ready is true again."]],
    at:t => { const w = t > 2 && t < 6, p = part(t, 2, 6), x = t < 2 ? glide(t, .8, 2, 82, 112) : t > 6 ? glide(t, 6, 7, 188, 216) : 0; return fwire("M82 30h30M188 30h26") + fblk(4, 16, 78, "Fire", "act", t < 1.4, null) + fblk(112, 16, 76, "Wait 1", "flow", w, null) + fblk(214, 16, 82, "Ready = true", "act", t > 7, null).replace("12px", "11px") + (x ? sig(x, 30) : "") + `<circle cx="150" cy="76" r="19" fill="var(--card)" stroke="var(--ink)" stroke-width="2.500"/>` + (p > 0 && p < 1 ? `<path d="M150 76V57A19 19 0 ${p > .5 ? 1 : 0} 1 ${150 + Math.sin(p * 6.2832) * 19} ${76 - Math.cos(p * 6.2832) * 19}z" fill="var(--signal)"/>` : "") + floor + guy(20 + Math.sin(t * 1.6) * 12, 70) + foeAt(250 - glide(t, 0, 9, 0, 60)) + txt(50, 64, "Ready: " + !(t > .8 && t < 7), "start"); }},
  tick:{len:9, say:[[0, "Two rules, side by side. The door creaks once, as it opens."], [3, "The timer rule runs on every frame, whatever is happening."], [6, "After a few seconds, one rule has run once and the other has run hundreds of times."]],
    at:t => { const n = Math.floor(t * 60); return txt(12, 24, "Door opens", "start") + txt(12, 78, "Every frame", "start") + '<path d="M12 48h276M12 102h276" stroke="var(--line)" stroke-width="2"/>' + (t > 2 ? '<path d="M75 36v24" stroke="var(--fire)" stroke-width="5"/>' : "") + Array.from({length:Math.floor(t * 8)}, (_, i) => `<path d="M${14 + i * 3.8} 92v20" stroke="var(--int)" stroke-width="2"/>`).join("") + txt(288, 24, t > 2 ? "1 time" : "0 times", "end") + txt(288, 78, n + " times", "end"); }},
  comp:{len:11, say:[[0, "An empty game object. It has a place, and nothing else."], [2, "Add a Mesh, and players can see it."], [4.2, "Add a Collider, and things can bump into it. The ball bounces off."], [7.4, "Add Movement, and it can go somewhere. Each component does one job."]],
    at:t => { const m = t > 2.8, c = t > 5, v = t > 8, x = 60 + (v ? Math.sin((t - 8) * 2) * 26 : 0), chip = (i, name, a, on) => { const k = part(t, a, a + .8); return k ? `<g transform="translate(${glide(t, a, a + .8, 90, 0)} 0)" opacity="${k}"><rect x="206" y="${14 + i * 34}" width="88" height="26" rx="5" fill="var(--card)" stroke="${on ? "var(--signal)" : "var(--edge)"}" stroke-width="${on ? 4 : 2}"/>${txt(250, 32 + i * 34, name)}</g>` : ""; }, bx = t < 5 ? -20 : t < 6.2 ? glide(t, 5.2, 6.2, 190, x + 56) : glide(t, 6.2, 7.2, x + 56, 200); return floor + (m ? `<g transform="translate(${x - 60} 0)" fill="var(--wood)" stroke="var(--ink)" stroke-width="3"><path d="M60 72h44v44h-44z"/><path d="M60 72l44 44M104 72l-44 44"/></g>` : '<path d="M60 72h44v44h-44z" fill="none" stroke="var(--muted)" stroke-width="2" stroke-dasharray="5 5"/>') + (c ? `<path d="M${x - 4} 68h52v52h-52z" fill="none" stroke="var(--int)" stroke-width="2.500" stroke-dasharray="6 4"/>` : "") + (t > 5 && t < 7.2 ? `<circle cx="${bx}" cy="${96 - Math.sin(part(t, 6.2, 7.2) * 3.1) * 20}" r="8" fill="var(--fire)" stroke="var(--ink)" stroke-width="2.500"/>` : "") + chip(0, "Mesh", 2, t > 2 && t < 4.2) + chip(1, "Collider", 4.2, t > 4.2 && t < 7.4) + chip(2, "Movement", 7.4, t > 7.4); }},
  ref:{len:10, say:[[0, "Three players, and one trap. The trap has to know which player to hurt."], [2.4, "The blue player steps on it. The event hands over a reference: this one."], [5.6, "Take damage follows the reference, so only that player loses HP."], [8.2, "A reference is not a copy of the player. It is a link to the real one."]],
    at:t => { const on = t > 3.2, hp = t > 6.4 ? 60 : 100, xs = [70, 150, 264], y1 = t > 2.4 && t < 3.2 ? -Math.sin(part(t, 2.4, 3.2) * Math.PI) * 14 : 0; return floor + '<path d="M126 116l8-14 8 14 8-14 8 14 8-14 8 14z" fill="var(--muted)" stroke="var(--ink)" stroke-width="2.500"/>' + xs.map((x, i) => `<g ${i === 1 ? "" : 'opacity=".55"'}>${guy(i === 1 ? glide(t, 2.4, 3.2, 178, 137) : x - 13, 70 + (i === 1 ? y1 : 0))}</g>`).join("") + xs.map((x, i) => bar((i === 1 ? glide(t, 2.4, 3.2, 191, 150) : x) - 26, 46, 52, i === 1 ? hp : 100)).join("") + (on ? `<path d="M${40} 22h70q40 0 40 18" fill="none" stroke="var(--ref)" stroke-width="4" stroke-dasharray="${glide(t, 3.2, 4.6, 0, 130)} 200"/>` + (t > 4.6 ? '<path d="M150 46l-7-10h14z" fill="var(--ref)"/>' : "") : "") + fblk(4, 8, 92, "Take damage", "act", t > 5.6 && t < 8, null); }},
  func:{len:12, say:[[0, "A trap and an enemy both hurt the player. The job is built once, in a function."], [2, "The trap calls the function and hands over 10."], [5.6, "It runs with 10. Then the signal goes back to the trap."], [6.8, "The enemy calls the same function with 25."], [10.2, "One function, two callers. To change how damage works, you change one place."]],
    at:t => { const two = t > 6.8, s = two ? 6.8 : 2, y = two ? 86 : 28, go = part(t, s, s + 1.4), run = t > s + 1.4 && t < s + 2.8, back = part(t, s + 2.8, s + 3.4), hp = t < 3.6 ? 100 : t < 8.4 ? 90 : 65, live = (go > 0 && go < 1) || (back > 0 && back < 1), p = back > 0 ? 1 - back : go, [x, q] = onWay([[92, y], [130, y], [150, 57], [172, 57]], p); return fwire(wayD([[92, 28], [130, 28], [150, 57], [172, 57]])) + fwire(wayD([[92, 86], [130, 86], [150, 57], [172, 57]])) + fblk(4, 14, 88, "Trap", "event", t > 2 && t < 6.6, null) + fblk(4, 72, 88, "Enemy", "event", two && t < 10.4, null) + fblk(170, 34, 124, "Hurt player", "act", run, run ? "Amount: " + (two ? 25 : 10) : "Amount") + (live ? sig(x, q) + (back ? "" : txt(x, q - 12, two ? "25" : "10")) : "") + bar(182, 98, 100, hp) + txt(176, 110, "HP " + hp, "end"); }},
  delta:{len:12, say:[[0, "Two computers run the same game. One draws 60 frames a second, and the other draws 20."], [2, "If the player moves the same step on every frame, the fast computer wins."], [6.4, "Now multiply each step by Delta time, the length of the last frame."], [8, "Few long steps or many short ones: both players arrive together."]],
    at:t => { const d = t > 6.4, s = d ? 8 : 2, e = Math.max(0, Math.min(3, t - s)), fast = e, slow = Math.floor(e * 6) / 6, a = 40 + fast * 66, b = 40 + (d ? slow * 66 : slow * 22); return '<path d="M30 62h258M30 118h258" stroke="var(--muted)" stroke-width="2"/>' + `<g transform="translate(${a - 40} 0)"><g transform="translate(38 25) scale(.8)">${guy(0, 0)}</g></g><g transform="translate(${b - 40} 0)"><g transform="translate(38 81) scale(.8)">${guy(0, 0)}</g></g>` + txt(12, 14, "60 frames a second", "start") + txt(12, 76, "20 frames a second", "start") + txt(290, 14, d ? "Step \u00d7 Delta time" : "Same step each frame", "end"); }},
  state:{len:12, say:[[0, "A guard is always in exactly one state. This one starts in Patrol."], [3, "It sees the player. That is the reason to change, so the state becomes Chase."], [7, "The player gets away, so it goes back to Patrol."], [9.6, "Each state says what to do, and each arrow says when to leave."]],
    at:t => { const chase = t > 3.4 && t < 7.4, k = t < 5 ? glide(t, 3, 3.8, 0, 1) : glide(t, 7, 7.8, 1, 0), px = t < 3 ? 300 : t < 7 ? glide(t, 2.4, 3.4, 300, 236) : glide(t, 7, 8, 236, 310), gx = t < 3.4 ? 60 + Math.sin(t * 2) * 34 : t < 7.4 ? glide(t, 3.4, 6.6, 60, 190) : glide(t, 7.4, 9.4, 190, 60) + (t > 9.4 ? Math.sin((t - 9.4) * 2) * 34 : 0), st = (x, n, on) => `<rect x="${x}" y="8" width="92" height="32" rx="16" fill="${on ? "var(--signal)" : "var(--card)"}" stroke="var(--ink)" stroke-width="2.500"/>` + txt(x + 46, 29, n, "", on); return `<path d="M110 16h72M182 32h-72" stroke="var(--ink)" stroke-width="2.500"/><path d="M182 16l-9-5v10zM110 32l9-5v10z" fill="var(--ink)"/>` + st(16, "Patrol", !chase) + st(184, "Chase", chase) + (k > 0 && k < 1 ? sig(110 + 72 * k, t < 5 ? 16 : 32) : "") + txt(146, 54, chase || t < 7 ? "sees player" : "lost player").replace("<text", '<text style="font-size:11px"') + floor + foeAt(gx, chase) + (px < 300 ? guy(px, 70) : ""); }},
  search:{len:12, say:[[0, "Which enemy is nearest? The computer has to check them one at a time."], [2, "The first is 6 away. It is the best so far, because there is nothing to beat."], [4.4, "The next is 3 away. That is nearer, so it takes over."], [6.8, "This one is 5 away. It does not beat 3, so nothing changes."], [9.2, "The list has ended, and the best so far is the answer."]],
    at:t => { const d = [6, 3, 5], xs = [120, 190, 260], i = t < 2 ? -1 : t < 4.4 ? 0 : t < 6.8 ? 1 : t < 9.2 ? 2 : 3, b = t < 2.8 ? -1 : t < 5.2 ? 0 : 1; return floor + guy(12, 70) + xs.map((x, k) => foeAt(x, k === b) + txt(x, 70, String(d[k])) + (k === i ? `<path d="M${x} 52l-8-12h16z" fill="var(--ink)"/>` : "")).join("") + txt(12, 24, "Best so far: " + (b < 0 ? "none" : d[b]), "start") + (i === 3 ? `<path d="M168 78v-10h10m24 0h10v10" fill="none" stroke="var(--ink)" stroke-width="3"/>` : ""); }},
  klass:{len:11, say:[[0, "On the left is the design. That is the class."], [2, "Each enemy in the level is made from it. These are instances."], [4.6, "Change the design, and every one of them changes."], [7.4, "But each keeps its own HP. Hurt one, and the others are fine."]],
    at:t => { const c = t > 5 ? "var(--hero)" : "var(--fire)", xs = [140, 200, 260]; return floor + `<rect x="10" y="38" width="72" height="84" rx="6" fill="none" stroke="var(--ink)" stroke-width="2" stroke-dasharray="6 5"/>` + txt(46, 28, "Class") + foeAt(46, t > 4.6 && t < 6, c) + xs.map((x, i) => { const p = part(t, 2 + i * .5, 2.8 + i * .5); return p ? `<g opacity="${p}">${foeAt(glide(t, 2 + i * .5, 2.8 + i * .5, 46, x), i === 1 && t > 7.4 && t < 9, c)}${p === 1 ? bar(x - 24, 52, 48, i === 1 && t > 8 ? 35 : 100) : ""}</g>` : ""; }).join("") + (t > 3.8 ? txt(200, 28, "Instances") : ""); }},
  self:{len:11, say:[[0, "Three crates share one rule: when a shot hits this object, lower its HP."], [2, "The shot hits the middle crate, so This object is the middle one."], [6, "Now it hits the right crate. The rule is the same, but This object has moved."], [9.2, "You never have to say which crate. The rule always means the one it runs for."]],
    at:t => { const xs = [92, 162, 232], two = t > 6, k = two ? 2 : 1, s = two ? 6 : 2, y = glide(t, s, s + 1.2, 20, 70), on = t > s + 1.2 && t < s + 3.2; return floor + xs.map((x, i) => crateAt(x, on && i === k) + bar(x - 6, 58, 50, i === 1 && t > 3.4 || i === 2 && t > 7.4 ? 60 : 100)).join("") + (t > s && t < s + 1.2 ? `<circle cx="${xs[k] + 19}" cy="${y}" r="6" fill="var(--gold)" stroke="var(--ink)" stroke-width="2.500"/>` : "") + (on ? txt(xs[k] + 19, 48, "This object") : "") + txt(8, 22, "One rule, three crates", "start"); }},
  logic:{len:12, say:[[0, "Two yes or no answers go in, and one comes out."], [2, "One is true. That is enough for Or, but not for And."], [5, "Now both are true, so And is true as well."], [8, "Both are false. Neither one is true now."], [10, "Not is simpler. It takes one answer and swaps it."]],
    at:t => { const [a, b] = t < 2 ? [0, 0] : t < 5 ? [1, 0] : t < 8 ? [1, 1] : [0, 0], lamp = (x, y, on) => `<circle cx="${x}" cy="${y}" r="13" fill="${on ? "var(--signal)" : "var(--card)"}" stroke="var(--ink)" stroke-width="2.500"/>` + txt(x, y + 4, on ? "T" : "F", "", on), gate = (y, n, on) => `<path d="M53 40L130 ${y}M53 88L130 ${y}M206 ${y}h38" stroke="var(--line)" stroke-width="3" fill="none"/>` + `<rect x="126" y="${y - 16}" width="80" height="32" rx="6" fill="var(--card)" stroke="${on ? "var(--signal)" : "var(--edge)"}" stroke-width="3"/>` + txt(166, y + 5, n) + lamp(256, y, on); return t > 10 ? `<path d="M83 64h124" stroke="var(--line)" stroke-width="3"/>` + `<rect x="110" y="48" width="80" height="32" rx="6" fill="var(--card)" stroke="var(--signal)" stroke-width="3"/>` + txt(150, 69, "Not") + lamp(70, 64, 1) + lamp(230, 64, 0) : gate(34, "And", a && b) + gate(94, "Or", a || b) + lamp(40, 40, a) + lamp(40, 88, b); }},
  trigger:{len:11, say:[[0, "A trigger box is an area that notices the player. It does not block the way."], [2, "They walk in, and Player enters fires. That happens once."], [4, "They stand still. Every second, you can ask whether they are still inside."], [8.4, "They walk out. The same question now gets the answer false."]],
    at:t => { const x = t < 2.8 ? glide(t, .4, 2.8, 14, 134) : glide(t, 8.4, 10, 134, 250), inn = t > 2 && t < 9.2, asks = [3, 4, 5, 6, 7, 8, 9, 10].filter(s => t >= s), tick = t > 3 && t % 1 < .4; return floor + `<path d="M104 40h92v76h-92z" fill="var(--int)" fill-opacity="${inn ? .3 : .12}" stroke="var(--int)" stroke-width="3" stroke-dasharray="7 5"/>` + guy(x, 70) + txt(12, 20, "Player enters", "start") + `<circle cx="110" cy="15" r="7" fill="${t > 2 && t < 2.7 ? "var(--signal)" : t > 2 ? "var(--fire)" : "var(--card)"}" stroke="var(--ink)" stroke-width="2"/>` + txt(290, 20, "Is it in the box? " + (tick ? inn : "..."), "end") + asks.map((s, i) => `<circle cx="${222 + i * 10}" cy="34" r="4" fill="${s < 9.2 ? "var(--int)" : "var(--card)"}" stroke="var(--ink)" stroke-width="1.500"/>`).join(""); }},
  spawn:{len:11, say:[[0, "Repeat 4 times: spawn an enemy at X. All four land in the same place."], [3.6, "It looks like one enemy. Something has to change each time round."], [5.4, "So after each spawn, add 2 to X."], [10, "Four enemies in a row, made by one node."]],
    at:t => { const two = t > 5.4, n = two ? Math.min(4, Math.floor((t - 5.4) / 1.1) + (t > 5.4 ? 1 : 0)) : Math.min(4, Math.floor(t / .7) + 1), sp = two ? 56 : t > 3.6 ? 2 : 0; return floor + Array.from({length:n}, (_, i) => foeAt(60 + i * sp, two && i === n - 1 && t < 9.8)).join("") + txt(12, 26, `Repeat: ${n} of 4`, "start") + txt(290, 26, "X = " + (two ? 1 + n * 2 : 1), "end") + (!two ? txt(84, 70, `${n} here`, "start") : ""); }},
  vec:{len:9, say:[[0, "The missile is at X 2, Y 1. The target is at X 8, Y 4."], [2.6, "Target minus missile gives 6 and 3: go 6 right and 3 down."], [6, "Those two numbers together make one arrow. That arrow is a Vector."]],
    at:t => { const X = x => 24 + x * 26, Y = y => 12 + y * 22, a = [2, 1], b = [8, 4], p = glide(t, 2.6, 4, 0, 1), q = glide(t, 4.2, 5.4, 0, 1), r = glide(t, 6, 7.4, 0, 1); return Array.from({length:11}, (_, i) => `<path d="M${X(i)} 8v112" stroke="var(--line)"/>`).join("") + Array.from({length:5}, (_, i) => `<path d="M20 ${Y(i)}h268" stroke="var(--line)"/>`).join("") + (p ? `<path d="M${X(2)} ${Y(1)}h${156 * p}" stroke="var(--fire)" stroke-width="4"/>` + (p === 1 ? txt(X(5), Y(1) - 6, "6") : "") : "") + (q ? `<path d="M${X(8)} ${Y(1)}v${66 * q}" stroke="var(--int)" stroke-width="4"/>` + (q === 1 ? txt(X(8) + 14, Y(2.6), "3") : "") : "") + (r ? `<path d="M${X(2)} ${Y(1)}l${156 * r} ${66 * r}" stroke="var(--vec)" stroke-width="6" stroke-linecap="round"/>` : "") + `<circle cx="${X(8)}" cy="${Y(4)}" r="10" fill="var(--card)" stroke="var(--fire)" stroke-width="4"/><circle cx="${X(2)}" cy="${Y(1)}" r="8" fill="var(--hero)" stroke="var(--ink)" stroke-width="2.500"/>`; }},
  iface:{len:11, say:[[0, "One bullet, and three different things that it could hit."], [2, "The bullet only says: take a hit. The crate answers by breaking."], [4.8, "The barrel gets the same message, and it explodes."], [7.6, "The zombie loses some HP. The bullet never needed to know which was which."]],
    at:t => { const xs = [110, 186, 262], i = t < 2 ? -1 : t < 4.8 ? 0 : t < 7.6 ? 1 : 2, s = [2, 4.8, 7.6][i] || 0, y = glide(t, s, s + 1, 18, 66), hit = i >= 0 && t > s + 1, done = k => k < i || k === i && hit; return floor + (done(0) ? '<path d="M88 116l10-14 12 6 10-12 14 20z" fill="var(--wood)" stroke="var(--ink)" stroke-width="2.500"/>' : crateAt(91)) + (done(1) ? '<path d="M186 62l7 17 18-7-7 18 18 7-20 6 6 18-16-9-12 14-5-18-20 5 11-16-16-12 19-2-3-19z" fill="var(--fire)" stroke="var(--ink)" stroke-width="2.500"/>' : '<rect x="170" y="74" width="32" height="42" rx="6" fill="var(--fire)" stroke="var(--ink)" stroke-width="2.500"/><path d="M170 88h32M170 102h32" stroke="var(--ink)" stroke-width="2.500"/>') + foeAt(262, false, "var(--float)") + bar(238, 60, 48, done(2) ? 60 : 100) + (i >= 0 && !hit ? `<circle cx="${xs[i]}" cy="${y}" r="6" fill="var(--gold)" stroke="var(--ink)" stroke-width="2.500"/>` + txt(xs[i] - 12, y + 4, "Take a hit", "end") : "") + txt(8, 24, "Bullet", "start") + (hit ? txt(xs[i], 40, ["Breaks", "Explodes", "Loses HP"][i]) : ""); }}
};
const LEARN = [["variable","int","float","bool","string","exec"], ["event","get","branch"], ["cmp","math","set"], ["clamp"], ["list","loop","repeat"], ["tick"], ["object","klass","comp"], ["ref","getc","valid"], ["func","param","ret"], ["delta"],
  ["index","remainder"], ["wait","cooldown"], ["state","enum","switch"], ["search"], ["vec","normal"], ["iface"], ["dispatch"], ["savefile"],
  ["change"], ["room","random","pick"], ["logic"], ["remainder","round","join"], ["self","damage"], ["spawn","position"], ["trigger","feel"], ["sight"], ["area"], ["dialogue"]];
const GROUPS = ["Data types","Events","Get and set","Decide","Repeat","Time","Functions","Objects and components","Making your game","Going further"];
/* Header colour of a block, by the kind of job it does. */
const CAT = {event:"event", branch:"flow", loop:"flow", repeat:"flow", switch:"flow", wait:"flow", once:"flow", cool:"flow", ask:"flow", message:"act", cast:"act", action:"act", setup:"act", call:"act", entry:"event"};
const catOf = n => CAT[n.kind] || "data";
/* What the levels call a node that has Unreal's name in the My Game editor. The help on a node says so. */
const IN_LEVELS = {player:"Player", self:"This object", getc:"Get component", item:"Get item", pick:"Random item", without:"List without", inlist:"Is it in the list?", not:"Not", dist:"Get distance", getdmg:"Get damage", inside:"Is it in the box?", wait:"Wait", shoot:"Fire a shot", goroom:"Go to room", within:"Get all within", ask:"Ask the player", repeat:"Repeat", each:"For each item", hurt:"Take damage", enemyat:"Spawn enemy at", remove:"Remove object", message:"Show message", lose:"Show KO screen", valid:"Is it there?"};
const helpOf = n => n.help || {event:"event", value:"value", get:n.outs[0] && n.outs[0].type === "ref" ? "ref" : "get", getp:"get", branch:"branch", cmp:"cmp", math:"math", loop:"loop", repeat:"repeat", switch:"switch", wait:"wait", once:"cooldown", message:"iface", cast:"dispatch", setup:"set", getc:"getc", valid:"valid", all:"list", calc:"get", call:"func", entry:"func"}[n.kind] || (/^(Set|Change|Lower|Add|Take|Heal|Count|Fire|Reload|Update)/.test(n.title) ? "set" : "action");

/* ---------- Bug lab: broken versions of the levels ----------
   lv: the level whose blocks, tests and scene are used. start and ops: the broken wiring. at: the blocks that count as finding it.
   near: what to say about a block that is not the cause. why: shown when it is found. learn, ue and cs: shown when it is fixed. */
const BUGS = [
  {lv:1, title:"The door that lets thieves in", report:"I did not have the key, and the door opened anyway. My friend had the key and was told it was locked.", kind:"Swapped routes",
    start:["touch.out>br.in", "key.v>br.c", "br.t>msg.in", "br.f>open.in"], ops:{}, at:["br"],
    near:{key:"Has key gives the right answer in both tests. Follow what happens to it next.", open:"Open door works perfectly. The question is who sent the signal there.", msg:"Show message works perfectly. The question is who sent the signal there."},
    why:"The Branch gets the right answer, but its two routes are the wrong way round.", learn:"Read a Branch out loud: \"if the player has the key, then\". Follow the True pin and check that the sentence makes sense.",
    ue:"select the Branch, press F9 to add a breakpoint, and watch which pin lights up", cs:"add Debug.Log inside the if and the else, and see which one prints"},
  {lv:2, title:"The gun with a phantom bullet", report:"My gun was empty and I could still fire it once. After that, the counter said \u22121.", kind:"Off-by-one error",
    start:["fire.out>br.in", "ammo.v>cmp.a", "ammo.v>sum.a", "sum.v>set.n", "cmp.v>br.c", "br.t>set.in", "br.f>rel.in"], ops:{cmp:">=", sum:"-"}, at:["cmp"],
    near:{sum:"Taking 1 away is right for a real shot. The trouble is that this shot should never have happened.", br:"The Branch did as it was told. It was given true, so it went True. Who gave it that answer?", set:"The shot does what it should. Ask why the game allowed one at all.", ammo:"Ammo really was 0. That is the correct number to check."},
    why:"0 is at least 0, so the check says yes to an empty gun. It is wrong by exactly one.", learn:"Test the edge. If a rule changes at 0, always try 1, 0 and \u22121. Most mistakes with \"at least\" and \"greater than\" only show up there.",
    ue:"hover over the pins while the game is paused at a breakpoint to read their values", cs:"Debug.Log(ammo) just before the if shows the value being checked"},
  {lv:3, title:"The health that went below zero", report:"I stepped on a trap with 20 HP left and the screen said \u221210. How can I have less than nothing?", kind:"Right nodes, wrong order",
    start:["trap.out>clamp.in", "clamp.out>dmg.in", "dmg.out>br.in", "low.v>br.c", "br.t>ko.in"], ops:{}, at:["clamp", "dmg"],
    near:{br:"The KO check runs last and reads the newest HP, so it is in the right place.", low:"The question is right. \u221210 is at most 0, so the answer is true.", ko:"The KO screen does appear. Look at the number, not the screen."},
    why:"Clamp HP tidies up before there is any mess. The damage lands afterwards, so nothing pulls HP back to 0.", learn:"Order matters: change the value, tidy it up, then show it or check it.",
    ue:"step through with F10 and watch HP after each node", cs:"put Debug.Log(hp) after each line and look for the first wrong number"},
  {lv:4, title:"The vault that cannot count", report:"There were two gems in my bag, but the vault display said 1. I think it changed while it was still counting.", kind:"Work done inside the loop",
    start:["vault.out>loop.in", "bag.v>loop.l", "loop.el>cmp.a", "cmp.v>br.c", "loop.body>br.in", "br.t>add.in", "br.f>show.in"], ops:{}, at:["show", "loop"],
    near:{br:"The Branch sorts gems from everything else correctly. Look at what is waiting at the end of its False route.", cmp:"Every item is compared with \"Gem\" and every answer is right.", add:"The count itself is right. It does reach 2. Look at when the display is updated.", bag:"The bag holds the right items."},
    why:"Show total runs in the middle of the loop, whenever an item is not a gem. The last gem is counted after the display has been updated.", learn:"Ask of every node near a loop: once for each item, or once at the end? Results belong on Completed.",
    ue:"add Print String inside the loop body and count how many lines appear", cs:"check whether the line is inside or outside the closing brace of the foreach"},
  {lv:5, title:"The health bar that tells lies", report:"I took a medkit. I am sure it worked, because I survived the next hit, but the bar did not move.", kind:"Showing an old value",
    start:["over.out>br.in", "hp.v>cmp.a", "cmp.v>br.c", "br.t>hud.in", "hud.out>heal.in", "heal.out>gone.in"], ops:{cmp:"<"}, at:["hud", "heal"],
    near:{cmp:"80 is less than 100, so the player does need healing. The check is right.", br:"The Branch sends the signal the right way. Look at the order of what comes after it.", gone:"The medkit goes when it should.", hp:"HP is read correctly. It is about to change, though.", over:"The event fires at the moment of contact, as it should.", tick:"Nothing is wired to this node, so it plays no part in what happens."},
    why:"The bar copies HP before Heal has changed it, so it shows the old number.", learn:"The screen does not follow a variable by itself. Update it after every change. If a display is one step behind, look at the order.",
    ue:"compare the variable in the Details panel with what the widget shows", cs:"watch the field in the Inspector while the game runs, and compare it with the screen"},
  {lv:7, title:"The crate that crashes the game", report:"The fire trap works on me. But when I pushed a crate into it, the whole game stopped.", kind:"Null reference",
    start:["touch.out>dmg.in", "touch.other>getH.a", "getH.v>dmg.t"], ops:{}, at:["dmg", "valid", "br"],
    near:{getH:"It looked for a Health component on the crate and found none. Giving back nothing is the honest answer. What happens to that nothing next?", getM:"This node is not wired to anything, so it never runs.", touch:"The event is right to fire. Crates can touch traps too."},
    why:"A crate has no Health component, so Take damage is called on nothing. The game never checks first, although the nodes to do it are on the board.", learn:"When you ask for something that might not exist, check it before you use it. This is the most common crash in both engines, so learn to recognise its name.",
    ue:"the Message Log says \"Accessed None\" and names the node. Add Is Valid before it", cs:"the Console says NullReferenceException and gives the line number. Add if (health != null)"},
  {lv:8, title:"The lava that only tickles", report:"Lava is supposed to be deadly, but it hurts exactly as much as a slime does.", kind:"Wrong value handed over",
    start:["slime.out>c1.in", "lava.out>c2.in", "ten.v>c1.amt", "ten.v>c2.amt", "fn.out>hurt.in", "fn.amt>hurt.n", "hurt.out>br.in", "low.v>br.c", "br.t>ko.in"], ops:{}, at:["c2", "forty"],
    near:{hurt:"Lower HP takes away exactly the Amount it is given. Where did that Amount come from?", fn:"The function is fine. It works for slimes, and it is the same function.", c1:"The slime should take 10, and it does.", ten:"10 is right for the slime. Who else is using it?", br:"The KO check is right. HP simply never gets low enough."},
    why:"The lava calls the right function but hands it the slime's Amount.", learn:"If a function works for one caller and not for another, look at what each caller hands over. Do not change the function.",
    ue:"put a breakpoint on the function's entry node and read Amount for each call", cs:"Debug.Log(amount) as the first line of the method shows what each caller sent"},
  {lv:10, title:"The weapon that crashes the game", report:"I scrolled past my last weapon and the whole game stopped. With four weapons, it skips the last one.", kind:"Index out of range",
    start:["turn.out>set.in", "set.out>eq.in", "idx.v>add.a", "bag.v>len.l", "add.v>wrap.a", "len.v>wrap.b", "idx.v>item.i", "bag.v>item.l", "item.v>eq.w", "add.v>set.n"], ops:{wrap:"%"}, at:["set"],
    near:{item:"Get item was asked for an index that does not exist, so it stopped. It was given that number. Where did the number come from?", add:"Index + 1 is the right first step. The trouble is what happens to the answer next.", wrap:"This sum is right. It turns 3 back into 0. Now follow its answer. Does anybody use it?", len:"Length is correct in every test.", bag:"The list is fine. Every weapon is there."},
    why:"The sum that wraps round is on the board, but Set Index still takes the number from before it.", learn:"When a value is wrong, follow the wire back from where it is used. A correct sum does nothing if nobody uses its answer.",
    ue:"read the error in the Message Log. It says which index was asked for, and how long the array is", cs:"look for ArgumentOutOfRangeException in the Console. Double-click it to go to the line"},
  {lv:11, title:"The gun with no patience", report:"There is meant to be a cooldown, but if I press twice quickly, I still get two shots.", kind:"Wrong order",
    start:["press.out>br.in", "ready.v>br.c", "br.t>fire.in", "fire.out>wait.in", "wait.out>off.in", "off.out>on.in", "cool.v>wait.n"], ops:{}, at:["wait", "off"],
    near:{fire:"One signal reaches Fire, and one bullet leaves. Why was the second signal allowed through?", br:"The Branch was told that Ready is true, both times. So why was it still true?", ready:"It reads Ready correctly. Ready really was true.", on:"Setting Ready to true again is right. Look at what came before it.", press:"The event fires on every press, as it should."},
    why:"The gun waits first, and only then sets Ready to false. For that whole second, the gate is open.", learn:"With anything that waits, ask what the game looks like during the wait. Close the gate before you start to count.",
    ue:"put a Print String before and after the Delay, to see what order things happen in", cs:"add Debug.Log(ready) before and after the yield return line"},
  {lv:14, title:"The missile that runs away", report:"I launch the missile and it flies away from the target. The speed is right, at least.", kind:"Swapped values",
    start:["go.out>fly.in", "me.v>sub.a", "foe.v>sub.b", "sub.v>norm.a", "norm.v>mul.a", "speed.v>mul.b", "mul.v>fly.v"], ops:{}, at:["sub"],
    near:{norm:"Normalise keeps whatever direction it is given. This one was already pointing the wrong way.", mul:"It multiplies by Speed, and the speed is right.", foe:"That is the target's true position.", me:"That is the missile's true position.", fly:"Set velocity did as it was told.", speed:"5 is the right number, and the player says that the speed is fine."},
    why:"The sum is where you are, minus where you want to be. That points backwards.", learn:"Where you want to be, minus where you are. If something moves exactly the wrong way, look for two values that have been swapped.",
    ue:"use Draw Debug Arrow to see the direction in the level", cs:"Debug.DrawRay(transform.position, direction) shows it in the Scene view"}
];
const BUGS1 = 7;   // the first seven earn the detective hat, so bugs added later never take it away
const NEAR = {event:"The event fires at the right moment. Follow the signal from there.", value:"This value is correct. Where does it go?", get:"It reads the right value. Where does it go?", cmp:"It asks the right question. Look at where the answer goes, and at what happens before and after.", math:"The sum is right. Look at when it runs, and where the answer goes.", branch:"It picks the route it is told to pick. Look at who tells it, and at what is waiting on each route.", getp:"It gives back the right answer. Where does that answer go?", action:"This node does its own job correctly. Think about when it runs, and who sent the signal."};
const bugLevel = b => Object.assign({}, LEVELS[b.lv], {start:b.start, guide:null, exp:null, hints:[]});

/* ---------- Engine workshop: optional projects for Unreal Engine 5 and Unity ----------
   Support fades from one project to the next: every step is shown, then some choices are left out, then only hints.
   In code and Blueprint plans, {{right answer|wrong|wrong::hint}} is a gap for the learner to fill. */
const SUPPORT = {full:"Every step shown", gaps:"Some gaps to fill", brief:"A brief and hints"};
const WORKS = [
  {id:"setup", title:"Set up your project", lv:null, mode:"full", time:"15 to 20 minutes",
    make:"A project with a floor and a player that you can move. Every other project here starts from this one.",
    plan:"Which engine are you using, and what do you want to find out about it?",
    ue:{steps:[
      ["Open the Epic Games Launcher, start Unreal Engine 5 and choose Games, then Third Person.", "This template already has a player who can walk, look and jump."],
      ["Choose Blueprint, give the project a name without spaces, and select Create.", "Spaces and symbols in a project name can cause trouble later."],
      ["Press Play at the top of the window. Move with WASD. Press Esc to stop.", "Check that it works before you change anything. If something breaks later, you know that you caused it."],
      ["In the Content Drawer, open Content, ThirdPerson, Blueprints. Find BP_ThirdPersonCharacter.", "This is the player. You will add variables to it."],
      ["In Content, make a folder called MyWork.", "Keep your own Blueprints away from the ones in the template."]]},
    cs:{steps:[
      ["In Unity Hub, make a new project from the Universal 3D template.", "It gives you a camera and a light, and nothing else."],
      ["In the Hierarchy, right-click and choose 3D Object, then Plane. Set its Position to 0, 0, 0.", "This is the floor."],
      ["Add a 3D Object, then Capsule. Call it Player. Set its Position to 0, 1, 0, and set its Tag to Player.", "The tag lets other scripts ask, is this the player?"],
      ["On the Player, remove the Capsule Collider. Then use Add Component to add a Character Controller.", "The Character Controller is a collider that can also walk. With two colliders, every touch would count twice."],
      ["Select the Main Camera. Set its Position to 0, 9, -9 and its Rotation to 45, 0, 0.", "Now you can see the whole floor."],
      ["In the Project window, right-click and choose Create, then MonoBehaviour Script. It may be inside a Scripting menu. Call it PlayerMove.", "The file name and the class name must match exactly, including the capitals."],
      ["Open the script, replace everything in it with the code below, and save.", "Unity compiles your code when you go back to it."],
      ["Drag PlayerMove on to the Player. Press Play and move with WASD.", "A script does nothing until it is a component on an object."]],
      files:[["PlayerMove", `using UnityEngine;
using UnityEngine.InputSystem;

public class PlayerMove : MonoBehaviour
{
    public float speed = 5f;
    CharacterController body;

    void Start()
    {
        body = GetComponent<CharacterController>();
    }

    void Update()
    {
        Keyboard keys = Keyboard.current;
        Vector3 move = Vector3.zero;
        if (keys.wKey.isPressed) move.z += 1;
        if (keys.sKey.isPressed) move.z -= 1;
        if (keys.dKey.isPressed) move.x += 1;
        if (keys.aKey.isPressed) move.x -= 1;

        if (move != Vector3.zero) transform.forward = move;

        // SimpleMove takes metres per second, so it deals with delta time for you
        body.SimpleMove(move.normalized * speed);
    }
}`]]},
    test:["The player moves in all four directions.", "The player does not fall through the floor.", "There are no red messages in the log or Console."],
    fix:{ue:[["The template is not in the list", "Look under Games. If it is not there, ask for the Unreal templates and feature packs to be installed."]],
      cs:[["The script cannot be added to the Player", "The class name and the file name do not match, or the Console shows a red error. Fix that first."], ["Unity says that InputSystem does not exist", "Open Window, Package Manager, Unity Registry. Install Input System, and say yes to the restart."], ["The player falls through the floor", "Check that the floor still has its Mesh Collider, and that the Player starts at Y 1."]]},
    more:"Change the player's speed while the game is running. What happens to that change when you stop?",
    think:"What did the engine give you for free, and what did you have to set up yourself?"},

  {id:"coin", title:"A coin you can collect", lv:5, mode:"full", time:"25 minutes",
    make:"A coin that adds 1 to the score and disappears when the player touches it.",
    plan:"Which object should remember the score: the coin or the player? Say why.",
    ue:{steps:[
      ["Open BP_ThirdPersonCharacter. Add a variable called Score and set its type to Integer. Compile and save.", "The score belongs to the player, because each coin is about to be destroyed."],
      ["In MyWork, right-click and choose Blueprint Class, then Actor. Call it BP_Coin and open it.", "An Actor is any object that can be placed in the level."],
      ["Add a Sphere Collision component. Under it, add a Cylinder and scale it to look like a coin.", "The Mesh is what you see. The Collider is what notices the player."],
      ["Select the Cylinder. In Details, set Collision Presets to NoCollision.", "Otherwise the player would bump into the coin, and not walk through it."],
      ["Select the Sphere. At the bottom of Details, press the plus next to On Component Begin Overlap.", "This makes the event that starts your rule."],
      ["Build the graph below. Compile, save, and drag three coins into the level.", "Drag from a pin and let go to search for the next node. That way you only see nodes that fit."]],
      graph:[["", [["event","On Component Begin Overlap (Sphere)","Gives you Other Actor"],["flow","Cast To BP_ThirdPersonCharacter","Object: Other Actor"],["act","Set Score","Target: As BP Third Person Character. Value: its Score + 1"],["act","Print String","In String: Score"],["act","Destroy Actor","Target: self"]]]]},
    cs:{steps:[
      ["Make a script called PlayerScore, paste in the code, and add it to the Player.", "The score belongs to the player, because each coin is about to be destroyed."],
      ["Add a 3D Object, then Sphere. Call it Coin. Set its Position to 3, 0.5, 0 and its Scale to 0.6, 0.6, 0.6.", "Any shape will do. You can swap the Mesh for a better one later."],
      ["On the Coin's Sphere Collider, tick Is Trigger.", "A trigger notices a touch but does not block it. The player walks through."],
      ["Make a script called Coin, paste in the code, and add it to the Coin.", "Each coin runs its own copy of this rule."],
      ["Drag the Coin from the Hierarchy into the Project window to make a prefab. Drag two more into the scene.", "A prefab is one master copy. Change it once and every coin changes."]],
      files:[["PlayerScore", `using UnityEngine;

public class PlayerScore : MonoBehaviour
{
    public int score = 0;
}`], ["Coin", `using UnityEngine;

public class Coin : MonoBehaviour
{
    void OnTriggerEnter(Collider other)
    {
        PlayerScore player = other.GetComponent<PlayerScore>();
        if (player == null) return;   // something else touched the coin

        player.score += 1;
        Debug.Log("Score: " + player.score);
        Destroy(gameObject);
    }
}`]]},
    test:["Each coin adds exactly 1.", "The coin disappears, and cannot be collected twice.", "Three coins give a score of 3."],
    fix:{ue:[["Nothing happens when you touch the coin", "The event may be on the wrong component. It should say Sphere. Check that Generate Overlap Events is ticked on the Sphere."], ["You bump into the coin", "The Cylinder still has collision. Set its preset to NoCollision."]],
      cs:[["Nothing happens when you touch the coin", "Check Is Trigger, and check that PlayerScore is on the Player."], ["You bump into the coin", "Is Trigger is not ticked."], ["The score goes up by 2", "The Player still has its Capsule Collider as well as the Character Controller."]]},
    more:"Make a rare coin that is worth 5. Do it without copying the whole rule.",
    think:"Compare this with level 6. What did the engine do for you, and what did you have to say yourself?"},

  {id:"door", title:"A door that needs a key", lv:1, mode:"gaps", time:"30 minutes",
    make:"A key to pick up, and a door that opens only for a player who has it.",
    plan:"Write the rule in plain words first. Start with: When the player reaches the door, if…",
    ue:{steps:[
      ["In BP_ThirdPersonCharacter, add a variable called Has Key. Choose its type.", "Two answers are possible, so which type fits?"],
      ["Make BP_Key the same way as the coin: an Actor with a Sphere Collision and a shape with no collision.", "You have built this before, so try it without looking back."],
      ["Fill the gaps in the key's graph, then build it.", ""],
      ["Make BP_Door: an Actor with a Cube scaled like a door. Add a Box Collision that sticks out in front and behind.", "The Cube blocks the player. The Box notices them just before they reach it."],
      ["Fill the gaps in the door's graph, then build it from the Box's On Component Begin Overlap event.", ""],
      ["Place the door in a gap between two walls, and put the key somewhere else.", "If the player can walk round the door, the rule does not matter."]],
      graph:[["The key", [["event","On Component Begin Overlap (Sphere)",""],["flow","Cast To BP_ThirdPersonCharacter","Object: Other Actor"],["act","Set Has Key","Value: {{true|false::What should the game remember once the key is picked up?}}"],["act","Destroy Actor","Target: self"]]],
        ["The door", [["event","On Component Begin Overlap (Box)",""],["flow","Cast To BP_ThirdPersonCharacter","Object: Other Actor"],["flow","{{Branch|For Each Loop|Delay::Which node picks one of two routes?}}","Condition: {{Has Key|Other Actor|Score::Which value answers yes or no?}}"]]],
        ["From True", [["act","{{Destroy Actor|Print String::What should happen to a player who has the key?}}","The door goes, and the way is clear"]]],
        ["From False", [["act","Print String","It is locked. Find the key."]]]]},
    cs:{steps:[
      ["Fill the gaps in all three scripts below. Then make the files.", "Work out each one from what the rule has to do."],
      ["Add PlayerKeys to the Player.", "The player remembers the key, so the key object can disappear."],
      ["Make a small Cube called Key. Tick Is Trigger on its collider, and add the KeyPickup script.", "This is the coin rule again, with a different change."],
      ["Make a Cube called Door, scaled to 2, 3, 0.3. Leave its collider solid.", "The door has to block the player."],
      ["Create an Empty object called DoorZone at the same place. Add a Box Collider of size 2, 3, 3, tick Is Trigger, and add the DoorZone script.", "The zone notices the player just before they reach the door."],
      ["Drag the Door object into the script's Door slot.", "This is an object reference. Without it, the script does not know which door to open."],
      ["Put walls on both sides of the door.", "If the player can walk round it, the rule does not matter."]],
      files:[["PlayerKeys", `using UnityEngine;

public class PlayerKeys : MonoBehaviour
{
    public {{bool|int|string::Two answers are possible: they have it, or they do not.}} hasKey = {{false|true::Does the player start with the key?}};
}`], ["KeyPickup", `using UnityEngine;

public class KeyPickup : MonoBehaviour
{
    void OnTriggerEnter(Collider other)
    {
        PlayerKeys player = other.GetComponent<PlayerKeys>();
        if (player == null) return;

        player.hasKey = true;
        Destroy(gameObject);
    }
}`], ["DoorZone", `using UnityEngine;

public class DoorZone : MonoBehaviour
{
    public GameObject door;

    void OnTriggerEnter(Collider other)
    {
        PlayerKeys player = other.GetComponent<PlayerKeys>();
        if (player == null) return;

        if ({{player.hasKey|!player.hasKey|door::This should be true for a player who may go through.}})
        {
            door.SetActive({{false|true::An object that is not active cannot be seen or touched.}});
        }
        else
        {
            Debug.Log("It is locked. Find the key.");
        }
    }
}`]]},
    test:["Without the key, the door stays shut and you see the message.", "With the key, the door opens.", "Go to the door first, then the key, then the door again. It still works."],
    fix:{ue:[["The door opens for everybody", "Check the wires that leave the Branch. True and False may be swapped."], ["Has Key is not in the list", "Drag from the blue As BP Third Person Character pin. Has Key belongs to the player, not to the door."]],
      cs:[["UnassignedReferenceException", "The Door slot is empty. Drag the Door object into it."], ["The door never opens", "Print player.hasKey at the start of the rule. Is it what you expected?"]]},
    more:"Add a second door that needs a different key. At what point does a Boolean for each key become a bad idea?",
    think:"What would the player notice if True and False were swapped? How would you find that bug?"},

  {id:"trap", title:"A fire trap for anything with health", lv:7, mode:"gaps", time:"40 minutes",
    make:"One Health component that fits any object, and a trap that hurts whatever has it.",
    plan:"Name three things in a game that could share one Health component. What would each do at 0 HP?",
    ue:{steps:[
      ["In MyWork, make a Blueprint Class and choose Actor Component. Call it AC_Health.", "A component is a part that you can add to any Actor."],
      ["Give it an Integer called HP that starts at 100, and a function called Hurt with an Integer input called Amount.", "The function is the only way to change HP, so every rule about damage lives in one place."],
      ["Fill the gaps in Hurt, then build it.", ""],
      ["Open BP_ThirdPersonCharacter and add your AC_Health component. Put a second Actor with AC_Health in the level.", "Same component, two very different objects."],
      ["Make BP_FireTrap: an Actor with a Box Collision. Fill the gaps in its graph and build it.", "The trap never asks who it touched. It only asks whether they have Health."]],
      graph:[["Function: Hurt", [["event","Hurt","Input: Amount"],["act","Set HP","Value: {{Max|Min::HP must never go below 0, so keep the larger of the two.}} of 0 and (HP {{−|+::Damage takes health away.}} Amount)"],["flow","Branch","Condition: HP {{==|>|!=::When is the player knocked out?}} 0"],["act","Destroy Actor (from True)","Target: Get Owner"]]],
        ["The trap", [["event","On Component Begin Overlap (Box)",""],["data","{{Get Component by Class|Get Player Character|Get All Actors of Class::You have Other Actor. Which node asks it for one of its parts?}}","Target: Other Actor. Class: AC_Health"],["flow","{{Is Valid|Do Once|Delay::A crate has no Health. Which node checks before you use the answer?}}","Input: the component you got back"],["act","Hurt (from Is Valid)","Amount: 30"]]]]},
    cs:{steps:[
      ["Fill the gaps in both scripts, then make the files.", "Read the hints. Each gap is an idea from levels 4, 8 and 9."],
      ["Add Health to the Player. Add it to a Cube called Crate as well.", "Same component, two very different objects."],
      ["Make a low Cube called FireTrap. Set its Scale to 2, 0.6, 2 and its Y Position to 0.3. Tick Is Trigger and add the FireTrap script.", "The trap never asks who it touched. It only asks whether they have Health."],
      ["To test the Crate, give it a Rigidbody and drop it on to the trap from above.", "At least one of the two objects needs a Rigidbody or a Character Controller, or no trigger event is sent."]],
      files:[["Health", `using UnityEngine;

public class Health : MonoBehaviour
{
    public int hp = 100;

    public void Hurt(int amount)
    {
        hp = Mathf.{{Max|Min::HP must never go below 0, so keep the larger of the two.}}(0, hp - {{amount|hp|100::Whoever calls this function hands over a number. What is it called?}});
        Debug.Log(name + " has " + hp + " HP");

        if (hp {{==|>|!=::When is it knocked out?}} 0)
        {
            Destroy(gameObject);
        }
    }
}`], ["FireTrap", `using UnityEngine;

public class FireTrap : MonoBehaviour
{
    public int damage = 30;

    void OnTriggerEnter(Collider other)
    {
        Health health = other.{{GetComponent<Health>()|AddComponent<Health>()|name::Ask for a part that may be there. Do not add a new one.}};
        if (health {{!=|==::Some things have no Health. Only go on if you were given something.}} null)
        {
            health.Hurt({{damage|hp|health::How much should this trap take?}});
        }
    }
}`]]},
    test:["The player loses 30 HP each time they step on the trap.", "HP goes 100, 70, 40, 10, 0. It never goes below 0.", "An object with no Health touches the trap, and nothing breaks."],
    fix:{ue:[["Accessed None in the log", "The trap used a component that was not there. The wire should leave from Is Valid."], ["The player is hurt more than once per step", "Two parts of the player may be touching the box. Check the Other Comp value with Print String."]],
      cs:[["The trap does nothing to the player", "It may be too low. A Character Controller floats just above the floor, so a trigger thinner than about 0.4 can miss it."], ["NullReferenceException", "The trap used Health without checking for null."], ["The player vanishes", "The Player was destroyed at 0 HP. That is your rule working."]]},
    more:"Make the trap hurt the player every second while they stand on it.",
    think:"The trap has no idea what a player is. Why is that a good thing?"},

  {id:"shoot", title:"Fire with a cooldown", lv:11, mode:"gaps", time:"45 minutes",
    make:"Press F to fire a shot. The player has to wait a second before the next one.",
    plan:"Put these in order: wait one second, fire, set Ready to false, set Ready to true, check Ready.",
    ue:{steps:[
      ["Make BP_Bullet: an Actor with a small Sphere and a Projectile Movement component. Set Initial Speed and Max Speed to 1500, and Projectile Gravity Scale to 0.", "The movement component moves the bullet, so you do not have to."],
      ["Open BP_Bullet's Class Defaults and set Initial Life Span to 3.", "Bullets that miss would otherwise fly for ever and slow the game down."],
      ["In BP_ThirdPersonCharacter, add a Boolean called Ready that starts as true.", ""],
      ["In the Event Graph, right-click and search for Keyboard F. Fill the gaps below, then build it.", "Check the order twice. This is where most cooldowns go wrong."],
      ["On Spawn Actor, set Collision Handling to Always Spawn.", "Unreal can refuse to make an object that touches another one."]],
      graph:[["", [["event","F (Pressed)",""],["flow","Branch","Condition: {{Ready|Has Key|Is Valid::Which value says that the wait is over?}}"],["act","{{Set Ready to false|Set Ready to true|Delay::Close the gate before anything else can happen.}}","From True"],["act","Spawn Actor from Class","Class: BP_Bullet. Location: Get Actor Location + (Get Actor Forward Vector × {{100|0::The bullet should start in front of the player, not inside them.}}). Rotation: Get Actor Rotation"],["flow","{{Delay|Branch|Do Once::Which node lets time go by?}}","Duration: 1.0"],["act","{{Set Ready to true|Set Ready to false|Destroy Actor::The second is up. What should change?}}",""]]]]},
    cs:{steps:[
      ["Make a small Sphere called Bullet, scaled to 0.3. Add a Rigidbody and untick Use Gravity.", "The Rigidbody lets physics move it."],
      ["Drag the Bullet into the Project window to make a prefab. Delete the one in the scene.", "The script makes a new copy for each shot."],
      ["Fill the gaps below, make the script, and add it to the Player.", "Check the order twice. This is where most cooldowns go wrong."],
      ["Drag the Bullet prefab into the Bullet Prefab slot.", "This is a reference, so the script knows what to copy."]],
      files:[["Shoot", `using System.Collections;
using UnityEngine;
using UnityEngine.InputSystem;

public class Shoot : MonoBehaviour
{
    public GameObject bulletPrefab;
    public float cooldown = 1f;
    bool ready = {{true|false::Should the first shot work straight away?}};

    void Update()
    {
        if (Keyboard.current.fKey.wasPressedThisFrame && {{ready|!ready|cooldown::Which value says that the wait is over?}})
        {
            StartCoroutine(Fire());
        }
    }

    IEnumerator Fire()
    {
        ready = {{false|true::Close the gate before anything else can happen.}};

        Vector3 start = transform.position + transform.forward;
        GameObject bullet = Instantiate(bulletPrefab, start, transform.rotation);
        bullet.GetComponent<Rigidbody>().linearVelocity = transform.forward * 12f;
        Destroy(bullet, 3f);   // tidy up shots that miss

        yield return new {{WaitForSeconds(cooldown)|Debug.Log(cooldown)|WaitForSeconds(0)::Let the right amount of time go by.}};
        ready = {{true|false::The wait is over. What should change?}};
    }
}`]]},
    test:["Press F ten times quickly. One shot comes out each second.", "The first shot works straight away.", "Wait three seconds. Missed shots have disappeared from the level."],
    fix:{ue:[["Nothing is spawned", "Set Collision Handling to Always Spawn, and check that the start point is in front of the player."], ["It fires only once", "Ready is never set back to true. Follow the wire that leaves the Delay from Completed."]],
      cs:[["linearVelocity is underlined in red", "Your Unity is older than version 6. Use velocity."], ["It fires only once", "Ready is never set back to true. Check the last line."], ["UnassignedReferenceException", "The Bullet Prefab slot is empty."]]},
    more:"Join this to your Health component, so that a shot takes 25 HP from whatever it hits.",
    think:"What goes wrong if Ready is set to false after the wait? Try it, and describe what you see."},

  {id:"guard", title:"A guard who patrols and chases", lv:12, mode:"brief", time:"60 to 90 minutes",
    make:"A guard who walks between two points, chases a player who comes close, and gives up when they get away.",
    plan:"List the guard's states. For each one, write what the guard does and what makes it change.",
    ue:{steps:[
      ["Write your plan above before you open the engine.", "Ten minutes of planning saves an hour of wires."],
      ["Build Patrol on its own, and test it.", "One state that works is better than two that do not."],
      ["Add Chase, and the rule that switches to it.", ""],
      ["Add the rule that switches back.", "Try standing right on the edge of the guard's sight. What happens?"]],
      hints:[["Which parts will I need?", "An Enumeration with one entry for each state. A variable of that type. A Switch that runs a different route for each one. Something that measures the distance to the player."],
        ["Which nodes are those?", "Make E_GuardState under Blueprints, Enumeration. Base BP_Guard on Character, not Actor, so that it can walk. Use Get Distance To, Switch on E_GuardState and AI MoveTo. Add a Nav Mesh Bounds Volume over the floor, and press P to see where the guard can walk. The floor turns green."],
        ["Show me one way to do it", "On BeginPlay, use Set Timer by Event with Time 0.25 and Looping ticked. On each tick of that timer: get the distance to Get Player Character. If it is less than 600, set State to Chase, otherwise set it to Patrol. Then Switch on State. From Chase, call AI MoveTo with the player as Target Actor. From Patrol, call AI MoveTo with the current point as Destination, and move to the next point when the guard is closer than 100."]]},
    cs:{steps:[
      ["Write your plan above before you open the engine.", "Ten minutes of planning saves an hour of code."],
      ["Build Patrol on its own, and test it.", "One state that works is better than two that do not."],
      ["Add Chase, and the rule that switches to it.", ""],
      ["Add the rule that switches back.", "Try standing right on the edge of the guard's sight. What happens?"]],
      hints:[["Which parts will I need?", "An enum with one entry for each state. A variable of that type. A switch that runs different code for each one. Something that measures the distance to the player."],
        ["Which code is that?", "Vector3.Distance gives the distance between two positions. Vector3.MoveTowards takes one step towards a target. Remember Time.deltaTime. A list of Transform points can hold the route."],
        ["Show me one way to do it", "This is one answer, not the only one. Compare it with your plan before you use it. Fill the Player and Points slots in the Inspector.", `using UnityEngine;

public class Guard : MonoBehaviour
{
    enum State { Patrol, Chase }

    public Transform player;
    public Transform[] points;
    public float speed = 2f;
    public float sight = 5f;

    State state = State.Patrol;
    int index = 0;

    void Update()
    {
        float distance = Vector3.Distance(transform.position, player.position);
        state = distance < sight ? State.Chase : State.Patrol;

        switch (state)
        {
            case State.Patrol:
                if (MoveTo(points[index].position)) index = (index + 1) % points.Length;
                break;
            case State.Chase:
                MoveTo(player.position);
                break;
        }
    }

    // Takes one step. Gives back true when the guard has arrived.
    bool MoveTo(Vector3 target)
    {
        target.y = transform.position.y;
        transform.position = Vector3.MoveTowards(transform.position, target, speed * Time.deltaTime);
        return transform.position == target;
    }
}`]]},
    test:["With the player far away, the guard goes back and forth for a whole minute.", "Walk up to the guard. It chases you.", "Run away. It goes back to its route."],
    fix:{ue:[["The guard does not move", "Press P. If the floor is not green, the Nav Mesh Bounds Volume does not cover it."], ["The guard slides without walking", "The movement works. It only needs an animation, so use the template's character mesh and animation Blueprint."]],
      cs:[["NullReferenceException", "The Player or one of the Points slots is empty."], ["The guard walks through walls", "MoveTowards does not look for walls. A NavMeshAgent does. That is a good next step."]]},
    more:"Add a third state: Search. The guard goes to the last place it saw the player and waits there for three seconds.",
    think:"On the edge of its sight, the guard may flick between two states. How would you stop that?"},

  {id:"own", title:"Your own rule", lv:null, mode:"brief", time:"As long as you like",
    make:"One event from your own My Game, rebuilt in a real engine.",
    plan:"Describe your rule in four parts. What triggers it? What does it check? What does it change? What does the player see?",
    ue:{steps:[
      ["Open My Game and choose the event you are most proud of. Under the board, open See this event in Unreal and Unity.", "You already know that the logic works. Now you only have to translate it."],
      ["List every object in the rule. Which exist in your project, and which do you still have to make?", ""],
      ["Build the smallest version that does something. Test it. Then add one part at a time.", "If it breaks, the cause is the last thing you added."],
      ["Ask somebody to play it while you watch. Say nothing.", "What they do is more useful than what they tell you."]],
      hints:[["I do not know where to start", "Start with the event. Get Print String to show a message at the right moment. Then put the rest between the two."], ["I cannot find the node", "Drag from the pin you have and let go. The search only shows nodes that fit. If nothing fits, you may have the wrong type of value."]]},
    cs:{steps:[
      ["Open My Game and choose the event you are most proud of. Under the board, open See this event in Unreal and Unity.", "You already know that the logic works. Now you only have to translate it."],
      ["List every object in the rule. Which exist in your project, and which do you still have to make?", ""],
      ["Build the smallest version that does something. Test it. Then add one part at a time.", "If it breaks, the cause is the last thing you added."],
      ["Ask somebody to play it while you watch. Say nothing.", "What they do is more useful than what they tell you."]],
      hints:[["I do not know where to start", "Start with the event. Get Debug.Log to show a message at the right moment. Then put the rest between the two."], ["Unity says that a method does not exist", "The code from My Game uses helper methods for some nodes, such as Show Speech Bubble. Write those yourself, or swap them for Debug.Log."]]},
    test:["It works the first time you play.", "It still works the third time, without restarting.", "Somebody else understood it without being told."],
    fix:{ue:[["Nothing happens", "Put Print String straight after the event. If you see no message, the trouble is the event. If you do, the trouble comes later."]], cs:[["Nothing happens", "Put Debug.Log on the first line of the rule. If you see no message, the trouble is the event. If you do, the trouble comes later."]]},
    more:"Change one number and ask two people which version feels better.",
    think:"What was harder in the engine than it was here? What was easier?"}
];

/* ---------- Two ways to build it: both work, so which one suits the job? ----------
   There is no score. The better choice changes with the situation, which is the point. */
const DUELS = [
  {lv:5, title:"Has the player reached the coin?", q:"How should a coin find out that the player has arrived?",
    a:["Wait for a touch", "The coin has a collider. An overlap event fires at the moment the player touches it."], b:["Measure every frame", "On every frame, the coin works out how far away the player is."],
    cases:[["The level has 500 coins, and the game must run on a phone.", "a", "500 coins measuring on every frame is 30,000 sums a second at 60 frames a second. Most of them find nothing. An event costs almost nothing until a touch happens."],
      ["Each coin should glow more brightly as the player gets closer.", "b", "A touch only says yes or no. Glowing by distance needs the distance, and it changes all the time."],
      ["A treasure chest should open when the player walks up to it.", "a", "Give the chest a large trigger. You need to know about one moment, and that is what events are for."]],
    ask:"Do I need to know about a moment, or about something that keeps changing?"},
  {lv:7, title:"Where does health live?", q:"Players, zombies and crates can all be damaged. Where do you put the code?",
    a:["One Health component", "Write it once. Add it to anything that can be hurt."], b:["Code in each object", "The player, the zombie and the crate each have their own health code."],
    cases:[["You have six kinds of enemy, and you find a bug in how damage works.", "a", "One fix in the component mends all six. With separate copies, you would fix it six times and probably miss one."],
      ["It is a two-hour game jam, and only the player can ever be hurt.", "b", "With one object that uses it, a shared part saves you nothing yet. You can turn it into a component on the day that a second object needs it."],
      ["The boss has three health bars. Everything else has one.", "a", "Most teams would keep the component and put three of them on the boss, or make a special version. It is a closer call than it looks, so a good reason matters here."]],
    ask:"How many things will use this, and what happens on the day it changes?"},
  {lv:12, title:"What is the enemy doing?", q:"An enemy can patrol, chase, or be stunned. How do you store that?",
    a:["Three Booleans", "Is patrolling, Is chasing and Is stunned are each true or false."], b:["One State", "A single Enum holds Patrol, Chase or Stunned."],
    cases:[["The enemy must only ever do one of the three at a time.", "b", "One variable holds one value, so two at once cannot happen. With Booleans, you would have to remember to switch the others off every time."],
      ["The enemy can be on fire, poisoned and slowed, all at the same time.", "a", "These are not states that replace each other. They add up, so each one needs its own yes or no."],
      ["You will add Sleep and Search next week.", "b", "Two more entries in the Enum. With Booleans, every rule that switches the others off would need two more lines."]],
    ask:"Can two of these be true at the same moment?"},
  {lv:11, title:"What happens to a used bullet?", q:"A bullet has hit a wall. What do you do with it?",
    a:["Destroy it", "Remove it. Make a new one for the next shot."], b:["Hide it and use it again", "Keep 50 bullets ready. Switch one off when it hits, and move it back for the next shot. This is called a pool."],
    cases:[["A sniper rifle that fires once every three seconds.", "a", "One new object every three seconds is nothing. The simple version is easier to read, and easier to fix."],
      ["A bullet-hell game with 300 shots a second.", "b", "Making and clearing away 300 objects a second can make the game stutter. A pool makes them all once, before the action starts."],
      ["You are building a first version, to see whether the gun is fun.", "a", "You may throw this gun away tomorrow. Find out whether it is fun first, then make it fast if it needs to be."]],
    ask:"Is this really slow, or am I only guessing? Have I measured it?"},
  {lv:16, title:"Keeping the health bar right", q:"The health bar must always match the player's HP. How?",
    a:["Update it when HP changes", "Whatever changes HP also announces it. The bar listens."], b:["Read HP every frame", "On every frame, the bar looks up HP and draws itself."],
    cases:[["Eight different things in the game can change HP.", "a", "Put the announcement inside one Hurt function, and all eight are covered. Without that one function, this way goes wrong as soon as somebody forgets."],
      ["The bar should slide smoothly down to its new value.", "b", "Sliding is a small change on every frame, so something must run on every frame. Many games use both: an event sets the target, and the bar moves towards it."],
      ["The screen shows the names of 100 players, and names never change.", "a", "Reading 100 names 60 times a second, to find that nothing is different, is wasted work."]],
    ask:"How often does this really change, compared with how often I look?"},
  {lv:17, title:"When should the game save?", q:"The player's progress has to be written to a file at some point. When?",
    a:["After every change", "Each coin, each door and each step forward is saved straight away."], b:["At checkpoints", "The game saves at certain places, or when the player chooses."],
    cases:[["A puzzle game that people play on a bus, and close without warning.", "a", "Nobody should lose a puzzle because they reached their stop. The changes are small and rare, so saving each one is cheap."],
      ["A hard platform game, where the danger of losing progress is part of the fun.", "b", "This is a design choice as much as a technical one. If nothing can be lost, there is no tension."],
      ["The player saves by accident one second before they fall into lava.", "b", "Saving at every moment can trap the player in a bad one. A checkpoint is a place that you know is safe."]],
    ask:"What does the player lose if the game closes right now, and is that fair?"}
];

/* ---------- Game jam cards ---------- */
const JAM = {
  theme:["Only one way out", "It is getting darker", "Something is following you", "Too many coins", "The floor is not safe", "Small but mighty", "Borrowed time", "Do not wake them", "Everything is upside down", "Guard the treasure"],
  must:["a cooldown", "a variable that you made yourself", "a trigger box", "a locked door", "an enemy with its own HP", "a timer that the player can see", "a second room", "the Random Integer in Range node", "a function that you wrote", "something that gets faster"],
  limit:["No enemies at all", "The player can never be hurt", "Only one coin in the whole game", "It must be over within 60 seconds", "Only three events may have nodes in them", "The player cannot shoot", "Nothing on the screen may explain the events", "The exit is the most dangerous place", "Collecting things must be a bad idea", "Use only one kind of enemy, but make it surprising"]
};
const JAMS = [["theme", "Theme"], ["must", "Your game must use"], ["limit", "The catch"]];

/* ---------- Ready-made lessons ----------
   Parts: l3 is level 3, b2 is bug 2, d1 is a "two ways" question, e-door is a workshop project, a-castle is an arcade
   game, w is a warm-up, g is My Game, j is the game jam, t1 and t2 are the tests. vote is the level whose prediction question starts the lesson. */
const SESSIONS = [
  {title:"What a game remembers", mins:60, aim:"Choose the right type for a value, and say why the type matters.", vote:0,
    do:[["a-rush", 5], ["l1", 20], ["l2", 20]], talk:[["Choose a game you all know. What must it remember about the player?", "Names and types together. For example, lives is an Integer, because half a life makes no sense."], ["Could Has key be stored as text?", "It could, but \"yes\", \"Yes\" and \"y\" are three different values. A Boolean cannot be misspelt."]],
    watch:"Some learners think that a variable is the number itself. Say that it is a named place that holds a value.", more:["b1"], exit:"Name one value from a game you play. What type is it, and how do you know?"},
  {title:"Making decisions", mins:60, aim:"Use a comparison and a Branch to choose what happens next.", vote:2,
    do:[["w", 5], ["l3", 20], ["l4", 20]], talk:[["\"Greater than 0\" and \"at least 0\" look alike. When does the difference matter?", "Only when the value is exactly 0. Ask them to test the edges, not the middle."], ["Why does the order of nodes matter in the trap level?", "The check reads HP as it is at that moment."]],
    watch:"Some learners expect a Branch to send the signal both ways. Have one person walk it through as the signal.", more:["b2", "b3"], exit:"What would you test first in a rule that uses \"greater than\"? Why?"},
  {title:"Lists, loops and events", mins:60, aim:"Repeat a rule for every item, and start rules at the right moment.", vote:4,
    do:[["w", 5], ["l5", 20], ["l6", 20]], talk:[["When is an event better than checking every frame?", "When you care about a moment. Follow up with the first question in Two ways to build it."], ["What would change if the bag held 5,000 items?", "Nothing in the nodes. It would only take longer."]],
    watch:"Some learners put work inside the loop that should happen once, at the end.", more:["d1", "b4", "b5"], exit:"Describe a rule from your own game: trigger, check, change, show."},
  {title:"Objects, components and references", mins:75, aim:"Build an object from components, and use one object's component from another.", vote:7,
    do:[["w", 5], ["l7", 15], ["l8", 25], ["d2", 10]], talk:[["Why does the trap ask for Health, and not for the player?", "It then works on anything with Health, including things nobody has made yet."], ["What should code do when a component is missing?", "Check first. Decide what the game should do, and do not just hide the error."]],
    watch:"Some learners think that asking for a component creates one.", more:["b6", "e-coin"], exit:"Pick an object from a game. Which components does it need, and which would break it if they were missing?"},
  {title:"Think like a debugger", mins:60, aim:"Find the cause of a bug from evidence, before changing anything.", vote:3,
    do:[["b1", 10], ["b3", 15], ["b5", 15]], talk:[["What did you check first, and what did it rule out?", "Listen for evidence. A lucky guess is not a method."], ["Why make the bug happen again before you fix it?", "Otherwise you cannot tell whether you fixed it."]],
    watch:"Some learners change wires until it passes. Ask them to name the node to blame before they touch anything.", more:["b6", "b7"], exit:"Write a bug report for a game you have played: what happened, what should have happened, and how to make it happen again."},
  {title:"Enemies with a brain", mins:75, aim:"Use a state machine, and say when it beats a set of Booleans.", vote:12,
    do:[["w", 5], ["l13", 25], ["d3", 15], ["a-tag", 10]], talk:[["Draw the states of an enemy you know. What makes it change?", "Each arrow needs a reason. An arrow with no reason is a missing rule."], ["When are Booleans the better choice?", "When several can be true together, such as poisoned and slowed."]],
    watch:"Some learners mix up a state with an action. Chase is a state. Moving one step is an action.", more:["l14", "e-guard"], exit:"Name two states for an enemy of your own, and what makes it change from one to the other."},
  {title:"From nodes to an engine", mins:120, aim:"Rebuild a rule that you understand in Unreal or Unity.", vote:5,
    do:[["l2", 10], ["e-setup", 20], ["e-coin", 30], ["e-door", 40]], talk:[["What did the engine do for you?", "Collision, drawing and movement. The rule itself is still theirs."], ["What was the same in both engines?", "The event, the check, the change. Pair a learner who used Unreal with one who used Unity."]],
    watch:"Have the engine open and signed in before the lesson. First launches can take longer than you expect.", more:["e-trap"], exit:"What was the same here and in the engine? What was different?"},
  {title:"Extend your game", mins:75, aim:"Learn one new idea, then use it to change your own game.", vote:19,
    do:[["w", 5], ["l20", 20], ["g", 35]], talk:[["What does your game do now that it did not do before? Show the rule that does it.", "Ask them to explain the rule from the event onwards, and not to read out the nodes."], ["What did you leave out, and why?", "Leaving something out is a design decision. Praise it."]],
    watch:"Chapter 3 can be done in any order, so let each learner choose the level that suits their game. The ready-made objects are optional too.", more:["l19", "l21", "l24", "l25", "l26", "l27", "l28"], exit:"Which idea did you use, what did you change to make it fit, and how do you know it works?"},
  {title:"One-lesson game jam", mins:90, aim:"Design, build and test a small game to a brief, then improve it from feedback.", vote:null,
    do:[["j", 5], ["g", 55]], talk:[["What did a player do that you did not expect?", "Ask for what they saw, not what they think."], ["Which catch helped your game most?", "Limits often lead to better ideas than freedom does."]],
    watch:"Most learners plan too much. At the halfway point, ask everybody for something that can be played.", more:["d4"], exit:"What did you change because of somebody's feedback, and did it work?"},
  {title:"Build a mechanic", mins:90, aim:"Build one game mechanic from a description, and explain how the game knows when to use it.", vote:25,
    do:[["w", 5], ["l26", 20], ["a-heist", 10], ["g", 40]], talk:[["What does your mechanic have to know before it can work?", "Listen for a question the game can answer, such as: can the guard see the player?"], ["Two of you built the same mechanic with different nodes. Which one would you rather change next week?", "Look for reasons about reading and changing it, not about which came first."]],
    watch:"In My Game, open Mechanics. Ask learners to choose one Quick mechanic before a Big one. The hints open one at a time, so ask them to try each hint before they open the next.", more:["l27", "l28", "a-grub"], exit:"Describe your mechanic as a rule: what starts it, what it checks, what it changes and what it shows."}
];

/* ---------- How the ideas fit together ----------
   NEEDS says which ideas each lesson builds on. The idea map, the links under each lesson and the short recaps all come from this one list,
   so an idea is taught in full once and linked to from everywhere else. A lesson never needs an idea that the levels teach later. */
const NEEDS = {
  variable:[], int:["variable"], float:["int"], exec:[], bool:["variable"], string:["variable"], convert:["int","float","string"], value:["variable","exec"], enum:["state","string"], vec:["float"],
  event:["exec"], action:["exec"], tick:["event"], delta:["tick","float","math"], trigger:["event","comp"], held:["tick","bool"],
  get:["variable","exec"], set:["get","exec"], clamp:["math","set"], join:["string","int"],
  branch:["bool","exec"], cmp:["bool","int"], math:["int"], remainder:["math"], round:["float","int"], logic:["bool","branch"], random:["int"], chance:["random","branch"], switch:["branch","enum"], sight:["ref","vec"],
  list:["variable"], loop:["list","exec"], repeat:["loop"], change:["list","set"], index:["list","int"], pick:["list","random"], area:["loop","position"],
  wait:["exec","float"], cooldown:["wait","bool"], tween:["wait","position"], slowmo:["delta","wait"],
  func:["exec","event"], param:["func","variable"], ret:["func","param"],
  object:["variable"], klass:["object"], comp:["object"], ref:["object","variable"], getc:["comp","ref"], valid:["ref","branch"], target:["ref","comp"], position:["object","vec"], spawn:["klass"], self:["ref","klass"], damage:["klass","int"], instance:["self","damage"], carry:["ref","position"],
  shot:["spawn","vec"], push:["vec","ref"], dialogue:["branch","event"], room:["object","event"], feel:["event"], mood:["feel"], sound:["feel"], noise:["sound","position"], mesh:["comp","position"], mat:["mesh"], anim:["mesh","tween"],
  state:["variable","branch"], debug:["exec","event"], search:["loop","cmp"], normal:["vec"], iface:["ref","func"], dispatch:["event","func"], savefile:["variable","valid"]
};
const leadsTo = k => Object.keys(NEEDS).filter(x => NEEDS[x].includes(k)), taughtAt = k => LEARN.flatMap((l, i) => l.includes(k) ? [i] : []);
/* Everything an idea rests on, all the way down. */
const restsOn = (k, all = new Set()) => { (NEEDS[k] || []).forEach(x => { if (!all.has(x)) { all.add(x); restsOn(x, all); } }); return all; };

/* ---------- Stretch tasks ----------
   A twist changes what the designer wants. Learners change their own board to suit, and the twist has tests of its own.
   An experiment keeps the board as it is, and asks learners to find the values that make something happen. */
const seen = (steps, id) => steps.filter(s => s.node === id && !s.fail).length;
Object.entries({
  1:{q:"One slot will accept a value that makes no sense for it, and the game will still run. Find it.",
    cases:[{label:"The game runs, with one silly value", init:{hp:null,sp:null,gr:null,nm:null}, events:["start"], goal:s => s.sp === 100 ? null : {at:"pl", why:"Every value here makes sense. One slot takes two types: its own, and one more that converts without losing anything. Which slot is it, and which value can sneak in?"}}],
    yes:"Move speed is now 100 metres a second. A whole number fits in a Float, so the game has nothing to complain about. Types catch some mistakes. Testing has to catch the rest."},
  2:{q:"The designer changes their mind. The key is cursed, and the door should open only for a player who does not have it. Change as few wires as you can.",
    cases:[["Has the cursed key: \"Locked\"",true],["No key: the door opens",false]].map(([label, key]) => ({label, init:{key,open:false,msg:""}, events:["touch"], goal:s => s.open === !key && !!s.msg === key ? null : {at:key ? "br.t" : "br.f", why:key ? "This player has the cursed key, so Has key is true. The door should stay shut and say \"Locked\"." : "This player has no key, so Has key is false. The door should open for them."}})),
    yes:"The question is the same, and only the routes have swapped. True and False say what the answer was. They do not mean good and bad."},
  7:{q:"The design has changed. Players can now break the crate, and the secret zone drifts around the level. Change the components to match.",
    need:{player:["Mesh","Collider","Movement","Health"], crate:["Mesh","Collider","Health"], zone:["Collider","Movement"]}, why:{crate:{Health:"The player hits the crate, and nothing happens. It has no HP to lose."}, zone:{Movement:"The zone stays exactly where it was put. It cannot drift without the part that moves things."}},
    yes:"You changed what two objects can do and wrote no new rules. That is why engines build objects out of parts."},
  8:{q:"Change the trap so that it only hurts things that can move. A statue with Health should be left alone.",
    cases:[["Player, who moves: HP goes from 100 to 70",["Health","Movement"],70],["Statue, with Health but no Movement: left alone",["Health"],100]].map(([label, comps, want]) => { const who = label.split(",")[0]; return {label, init:{who, hp:100, other:{kind:"actor", label:who, comps:Object.fromEntries(comps.map(c => [c, {kind:"comp", name:c, label:c + " component"}]))}}, events:["touch"], goal:s => s.hp === want ? null : {at:"valid", why:want === 70 ? "The player can move, so the trap should hurt them." : "The statue lost HP, and it cannot move. Which component should Is it there? be asking about?"}}; }),
    yes:"It works for these two. Now think of a ghost, which moves but has no Health. It would pass your check, and then Take damage would have nothing to work on. Two questions need two checks."},
  9:{q:"The player steps in lava, and then a slime touches them. What is the lowest HP they can start on and still be standing?", events:["lava","slime"], fields:[["hp","Starting HP",1,100]], hit:s => s.hp === 1, tell:s => s.hp ? `They are left with ${s.hp} HP, so they could have started on less.` : "They were knocked out.",
    yes:"51. The lava takes 40 and the slime takes 10. The same function ran twice with two different Amounts, and the second call started from whatever the first one left behind."},
  13:{q:"Give this guard a grudge. Once it has seen the player it never gives up, even when they hide.",
    cases:[["The player hides, and the guard keeps running","Patrol",true,["tick",{set:{sees:false}, say:"The player hides."},"tick","tick"]],["Nobody about: it still walks its route","Patrol",false,["tick","tick"]]].map(([label, st, sees, events], k) => ({label, init:{state:{label:st}, sees, did:"", walk:0, run:0}, events, goal:s => k ? s.walk === 2 ? null : {at:"b1.f", why:"Nobody has upset this guard yet, so it should still walk its route."} : s.state.label === "Chase" && s.run === 2 ? null : {at:"b2.f", why:"The player hid, and the guard gave up. In the Chase state, what should happen when they are out of sight?"}})),
    yes:"One wire gave the guard a new personality, and Patrol never changed. States keep behaviours apart, so you can change one without breaking another."},
  14:{q:"Five enemies, and you choose how far away each one is. Make Remember this one run all five times.", events:["press"], fields:[["foes","Distances, with commas between them"]], start:"4, 2, 6, 3, 5",
    set:(init, v) => init.foes = String(v.foes).split(",").map(Number).filter(n => n > 0 && n < 999).slice(0, 8).map((d, i) => ({kind:"actor", label:["Bat","Slime","Ghost","Rat","Wolf","Imp","Crow","Toad"][i], d})), hit:(s, init, steps) => init.foes.length === 5 && seen(steps, "keep") === 5, tell:(s, init, steps) => init.foes.length !== 5 ? `That is ${init.foes.length} enemies. Type five distances.` : `Remember this one ran ${seen(steps, "keep")} of 5 times.`,
    yes:"Each enemy has to beat the one before it, so the list runs from far to near. Turn it round and the node runs once. The search checks all five either way, and only the remembering changes."},
  16:{q:"The designer wants crates that explode and barrels that only break apart. Do it without touching the top half.",
    cases:[["Crate","crate","The crate explodes","Exploded"],["Barrel","barrel","The barrel breaks","Broken"],["Zombie","zombie","The zombie still loses 25 HP","Hurt"]].map(([name, reply, label, want]) => ({label, init:{other:{kind:"actor", label:name, reply}, hp:100, did:""}, events:["hit"], goal:s => s.did === want ? null : {at:reply, why:`The ${name.toLowerCase()} was hit, and the result was "${s.did || "nothing"}". Which reply should it give now?`}})),
    yes:"You changed two replies, and the bullet never noticed. With a list of checks on the bullet, you would have edited code that also decides what happens to zombies and walls."},
  17:{q:"The gate is broken, and only the laser can wake it up. When the camera sees the player, just the lights react. When they touch the laser, the lights and the gate both react.",
    cases:[["The camera sees the player: lights only",["start","cam"],false],["The player touches the laser: both react",["start","laser"],true]].map(([label, events, shut]) => ({label, init:{red:false, shut:false, on:[]}, events, goal:s => s.red && s.shut === shut ? null : !s.red ? {at:"cast", why:"The lights never heard the alarm. They should still sign up as the game starts."} : {at:"b2", why:shut ? "The laser went off, and the gate did not hear it. It has to sign up before the alarm is called." : "The camera went off, and the gate reacted. It must have signed up too early. When should it start to listen?"}})),
    yes:"A listener can sign up at any moment, not only as the game starts. In the engines it can stop listening too, with Unbind in Unreal or -= in C#."},
  18:{q:"Find a score and a save file for which \"greater than\" and \"at least\" would give different answers.", events:init => ["start",{set:{score:init.score}, say:`The player scores ${init.score}.`},"over"], fields:[["disk","Best in the save file",1,100],["score","Score this time",1,100]], from:{disk:50, score:80}, hit:(s, init) => init.score === init.disk, tell:(s, init, steps) => `${init.score} against ${init.disk}. Is ${init.score} greater than ${init.disk}? ${init.score > init.disk ? "Yes" : "No"}. Is it at least ${init.disk}? ${init.score >= init.disk ? "Yes" : "No"}. They agree.`,
    yes:"An equal score is the edge case. With \"greater than\" it is not a new best, and with \"at least\" it is. Neither is a bug, so choose the one that your players would expect."},
  21:{q:"New rule. While the alarm is on, nothing opens the vault, not even the master card.",
    cases:[["Both keys, alarm off: it opens",1,1,0,0,1],["Master card, alarm off: it opens",0,0,0,1,1],["Master card, alarm on: it stays shut",0,0,1,1,0],["Red key only, alarm off: it stays shut",1,0,0,0,0]].map(([label, red, blue, alarm, card, want]) => ({label, init:{red:!!red, blue:!!blue, alarm:!!alarm, card:!!card, did:""}, events:["touch"], goal:s => (s.did === "Open") === !!want ? null : {at:"br.c", why:want ? "The player has a way in and the alarm is off, so the vault should open." : alarm ? "The alarm is on, and the vault opened. The alarm has to be the last thing that gets a say." : "One key opened the vault. The rule for the keys has not changed."}})),
    yes:"The same three joins, in a new order. Whatever joins last has the final word. With the alarm last, and joined with \"both are true\", it can refuse everything before it."},
  23:{q:"Two shots hit the middle crate, which has 30 HP. What is the smallest Damage that destroys it?", events:["hit","hit"], fields:[["dmg","Damage of each shot",1,40]], from:{dmg:10}, set:(init, v) => init.shot.damage = +v.dmg, hit:(s, init) => s.all[1].gone && init.shot.damage === 15, tell:(s, init) => s.all[1].gone ? `It is destroyed. Would a weaker shot do it as well?` : `The crate still has ${s.all[1].hp} HP.`,
    yes:"15. At 14 the player needs a third shot, and at 29 they still need two. Designers call that a breakpoint: most changes to a number make no difference, and then one changes everything."}
}).forEach(([n, x]) => LEVELS[n - 1].exp = x);

/* ---------- Help that fades ----------
   Levels 1 and 2 guide every wire. Levels 3, 5 and 6 guide the first move and then hand over. After that there are only hints, and one wire at a time for anyone who asks.
   WAY is one correct board for each level, in the order the signal takes. Other boards can be right too, so it is only ever used to suggest the next step. */
Object.assign(LEVELS[2], {guide:[
  {op:"cmp", done:(w, o) => o.cmp === ">" || w.includes("cmp.v>br.c"), text:"Start with the question. The gun may fire when Ammo is above 0. Choose that operator on the Compare node."},
  {from:"cmp.v", to:"br.c", text:"Compare answers true or false, and the Branch is waiting for exactly that. Select the highlighted Answer pin.", next:"Now select Condition on the Branch."}],
  after:"The gun can ask its question now. Finish it yourself: what happens on each route, and what should the sum be?"});
Object.assign(LEVELS[4], {guide:[{from:"bag.v", to:"loop.l", text:"A loop needs a list to go through. Select the highlighted pin on Bag.", next:"Now select List on the loop."}], after:"The loop knows its list. The rest is yours: what should it ask about each item, and what should wait until the end?"});
Object.assign(LEVELS[5], {guide:[{from:"over.out", to:"br.in", text:"Every rule starts with an event. Select the highlighted pin on Player overlaps medkit.", next:"Before anything heals, the game should ask a question. Select In on the Branch."}], after:"The event is wired. The rest is yours. Work out the question first, and then the order of the three actions."});
const WAY = {
  3:[["cmp.v>br.c","br.t>set.in","br.f>rel.in"],{cmp:">",sum:"-"}], 4:[["trap.out>dmg.in","dmg.out>clamp.in","clamp.out>br.in","low.v>br.c","br.t>ko.in"],{},["trap.out>br.in","br.f>dmg.in"]],
  5:[["bag.v>loop.l","loop.body>br.in","loop.el>cmp.a","br.t>add.in","loop.done>show.in"],{}], 6:[["over.out>br.in","hp.v>cmp.a","cmp.v>br.c","br.t>heal.in","heal.out>hud.in","hud.out>gone.in"],{cmp:"<"}],
  8:[["touch.other>getH.a","getH.v>valid.a","valid.v>br.c","getH.v>dmg.t","br.t>dmg.in"],{}], 9:[["ten.v>c1.amt","lava.out>c2.in","forty.v>c2.amt","fn.amt>hurt.n","hurt.out>br.in","br.t>ko.in"],{}],
  10:[["speed.v>sum.a","tick.dt>sum.b","sum.v>move.n"],{sum:"*"},["speed.v>move.n"]], 11:[["idx.v>add.a","idx.v>item.i","add.v>wrap.a","bag.v>len.l","len.v>wrap.b","wrap.v>set.n"],{wrap:"%"},["add.v>set.n"]], 12:[["fire.out>off.in","off.out>wait.in","wait.out>on.in"],{}],
  13:[["b1.t>s1.in","sw.c>b2.in","sees.v>b2.c","b2.t>run.in","b2.f>s2.in"],{s1:"Chase",s2:"Patrol"}], 14:[["best.v>cmp.b","loop.body>br.in","cmp.v>br.c","br.t>keep.in","loop.el>keep.t","dist.v>keep.d"],{cmp:"<"}],
  15:[["foe.v>sub.a","me.v>sub.b","sub.v>norm.a","norm.v>mul.a","mul.v>fly.v"],{},["foe.v>fly.v"]], 16:[["hit.other>can.o","can.v>br.c","br.t>send.in","hit.other>send.t","dmg.v>send.amt","zombie.out>low.in","zombie.amt>low.n"],{}],
  17:[["b1.out>b2.in","cam.out>cast.in","laser.out>cast.in","lights.out>flash.in","gate.out>shut.in"],{},["cam.out>flash.in"]], 18:[["cmp.v>b2.c","set.out>save.in","start.out>b1.in","has.v>b1.c","b1.t>load.in"],{cmp:">"}],
  19:[["find.it>put.x","key.v>has.x","has.v>br.c","br.t>open.in","open.out>cut.in","key.v>cut.x"],{}], 20:[["rooms.v>but.l","here.v>but.x","but.v>rnd.l"],{},["rooms.v>rnd.l"]], 21:[["alarm.v>not.a","one.v>two.a","not.v>two.b","two.v>three.a","card.v>three.b","three.v>br.c"],{one:"and",two:"and",three:"or"}],
  22:[["total.v>div.a","sixty.v>div.b","div.v>round.a","round.v>face.m","total.v>mod.a","sixty.v>mod.b","mod.v>face.s"],{round:"down"},["total.v>face.s"]], 23:[["me.v>low.t","hit.shot>dmg.t","dmg.v>low.n","me.v>hp.t","br.t>gone.in","me.v>gone.t"],{},["first.v>low.t","first.v>hp.t","first.v>gone.t"]],
  24:[["wave.v>rep.n","wave.v>mul.a","mul.v>mk.hp","mk.out>step.in","rep.done>say.in"],{}], 25:[["enter.out>hiss.in","sec.out>br.in","who.v>in.t","in.v>br.c","br.t>burn.in"],{},["enter.out>burn.in"]],
  26:[["guard.v>line.a","player.v>line.b","line.v>same.a","player.v>same.b","same.v>both.a","near.v>both.b","both.v>br.c"],{},["near.v>br.c"]], 27:[["crate.v>in.t","in.v>loop.l","boom.out>loop.in","loop.body>hurt.in","loop.el>hurt.t","loop.done>gone.in"],{},["boom.out>hurt.in","first.v>hurt.t","hurt.out>gone.in"]],
  28:[["talk.out>ask.in","ask.r1>br.in","ask.r2>bye.in","coins.v>can.a","can.v>br.c","br.t>pay.in","br.f>poor.in"],{},["talk.out>pay.in"]]
};
/* The next thing to do on the way to WAY: a menu to set, a wire to add, or a wire to take away. */
function nextStep(L, wires, ops) {
  const way = WAY[LEVELS.indexOf(L) + 1]; if (!way) return null;
  const name = ref => { const {n, p} = pinIn(L, ref); return n.kind === "value" || n.kind === "get" ? n.title : `${p.label} on ${n.title}`; };
  const op = Object.keys(way[1]).find(id => ops[id] !== way[1][id]); if (op) { const n = nodeIn(L, op); return {op, want:way[1][op], text:`On ${n.title}, choose "${n.ops[way[1][op]]}" from the menu. Can you say why before you do it?`}; }
  const good = L.start.filter(x => !(way[2] || []).includes(x)).concat(way[0]), w = good.find(w => !wires.includes(w));   // what the board started with counts too, in case it was taken away
  if (w) { const [from, to] = w.split(">"), data = pinIn(L, from).p.type !== "exec"; return {from, to, text:data ? `Something needs a value that it does not have yet. Look at the highlighted pin: ${name(from)}. Which node is waiting for it?` : `Think about the order. After ${name(from)}, what should the game do next?`, next:`Now select ${name(to)}.`}; }
  const extra = wires.find(x => !good.includes(x));
  return extra ? {cut:extra, from:extra.split(">")[0], text:`One wire is not needed. Look at ${name(extra.split(">")[0])}, which leads to ${name(extra.split(">")[1])}. Select it and press Delete.`} : null;
}

/* ---------- Another answer to compare with ----------
   For each level: a good answer to the first question on Reflect, and the two points that it makes. Learners write their own first. */
const MODEL = [
  ["Health is an Integer because the game counts in whole points, and it has to take numbers away from it. Text would fit on a label, but the game could not subtract from it.", ["a slot's type matches what the game does with the value", "what would go wrong with a different type"]],
  ["When Has key is true, the signal leaves through True, so that route opens the door. False only runs when there is no key, so it shows the message. Only one of them ever runs.", ["which route goes with which answer", "only one route runs each time"]],
  ["I used greater than 0, because a gun with 1 bullet can fire and a gun with 0 cannot. If I had used at least 0, an empty gun would fire and Ammo would go to \u22121.", ["what happens at exactly 0", "why the other operator would be wrong"]],
  ["The KO check has to come after the damage and the clamp, because it reads HP at that moment. In the first version it read the old HP, so it said the player was fine.", ["a node reads the value as it is right then", "change first, and check afterwards"]],
  ["Loop body runs once for each item, so the total would flash up again and again while it was still wrong. Completed runs once, after every item has been counted.", ["how often each pin fires", "the total is only right at the end"]],
  ["The event starts it, because nothing should happen until the player touches the medkit. The check comes next, so it is not wasted. Then the HP changes, the bar shows the new value, and the medkit goes last.", ["the check comes before the change", "the bar updates after the HP has changed"]],
  ["The Collider lets it notice the player walking in. It has no Mesh because players should not see it. Being seen and being touched are two separate jobs.", ["what the Collider does here", "why being seen is a different job"]],
  ["Not every object has a Health component. If I use one that is not there, the game stops with an error. Checking first means the trap works on anything, even objects that are added later.", ["the component might not be there", "what happens if you use nothing"]],
  ["If I found a mistake in the damage rule, I would only have to fix it once. The Amount changes each time, so I hand it over when I call the function, and I do not need a copy for every danger.", ["one place to fix", "the input handles what is different"]],
  ["Delta time is the length of the last frame. A fast computer has more frames, and each one is shorter. Multiplying makes every step smaller to match, so after a second they have both moved the same distance.", ["more frames means shorter frames", "the total after one second is the same"]],
  ["The length changes when the player picks up a new weapon. If I wrote 3, the fourth weapon would never be reached, and a list of two would ask for a place that is not there.", ["the list can change size", "what breaks with a fixed number"]],
  ["The Boolean remembers whether the gun is ready, so a press can be ignored. The Wait is what makes it ready again. Without the Wait, it would fire once and never again.", ["the Boolean blocks extra presses", "the Wait sets it back"]],
  ["With separate Booleans, the guard could be chasing and sleeping at the same time, and I would have to switch the others off by hand. One State variable can only hold one value, so that cannot happen.", ["two Booleans can be true together", "one variable holds one value"]],
  ["When it checks the next enemy, it needs a number to beat. If it only remembered which enemy was best, it would have nothing to compare the next distance with.", ["the next item is compared with the best so far", "a reference alone is not a number to beat"]],
  ["A missile that starts further away would have a longer Vector, so it would fly faster. Normalise makes the length 1, so Speed is the only thing that decides how fast it goes.", ["distance would change the speed", "Normalise keeps only the direction"]],
  ["If a teammate adds a new object, they write its reply and nobody touches the bullet. With a check for every type on the bullet, each new object would mean changing code that already works.", ["new objects need no change to the bullet", "each object brings its own reply"]],
  ["If the level designer adds a siren, it signs up with the alarm, and the camera stays as it is. The camera only has to say that something happened.", ["new listeners do not change the camera", "the camera only announces"]],
  ["The first time somebody plays, there is no save file. Loading one that is not there would stop the game with an error. So it checks first, and starts Best at 0 if there is nothing to load.", ["there is no file the first time", "what the game does without one"]],
  ["If the player finds two keys, a Boolean can only say yes. A list can hold both, so one gate uses up one key and the other key is still there. It can hold a rope and a torch as well.", ["a list can hold more than one", "using one leaves the rest"]],
  ["Picking again could go wrong several times in a row, and you cannot say how long it will take. Taking the room out first means that every possible answer is a good one, so one pick is enough.", ["picking again might take many tries", "every item left is a good answer"]],
  ["Yes. If the card joins first with Or, and the alarm joins last with And, a player with the card is stopped by the alarm. In my order the card joins last, so it opens the vault whatever else is true.", ["the order changes the answer", "whatever joins last has the final say"]],
  ["75 seconds is 1.25 minutes, and only 1 full minute has gone by. To the nearest would work here, but at 100 seconds it would show 2 minutes when only 1 is finished.", ["only finished minutes count", "a time where the nearest would be wrong"]],
  ["The rule never names a crate. It says This object, and that means whichever crate was hit. A new crate brings its own HP and runs the same rule.", ["This object changes with each crate", "each crate has its own HP"]],
  ["The loop body runs once for each enemy, so the message would appear five times in wave 5. Completed runs once, after they have all arrived.", ["the body repeats", "Completed runs once"]],
  ["The sound should happen once, as they step in, and Player enters fires once. The damage has to keep going while they stand there, so it needs an event that keeps firing and a check.", ["entering fires only once", "the damage has to repeat"]],
  ["A player can be two squares away with a wall in between. Distance does not know about walls. The line trace does, because it stops at the first thing it hits.", ["distance ignores walls", "the trace stops at the first thing"]],
  ["The crate is the middle of the blast, so the loop still needs it to work out who is near. If the body removed it, it would go on the first turn. It would be removed once for every enemy, too.", ["the body runs once for each enemy", "the crate is needed until the end"]],
  ["Saying yes is not the same as being able to pay. The Branch checks for enough coins, so nobody ends up on \u22123. A player who cannot pay should be told why.", ["wanting it and affording it are two questions", "what happens without enough coins"]]
];

