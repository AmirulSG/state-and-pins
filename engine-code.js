"use strict";
// How a rule turns into a Blueprint and into Unity C#, and the outfits (HATS).
/* ---------- My Game: the same rule in each engine ----------
   Follows the wires in the order the signal does and writes one row for each step: the Blueprint node, and the C# for it.
   The C# for the game's own rules belongs on the player. The C# for an object that a learner made belongs on that object, and reaches the player's script through "game". Values with a sum or a question in them carry op, so they get brackets when they sit inside another. */
const UNITY = {Health:"Health", Movement:"Movement", Projectile:"Projectile", Damage:"Damage", Mesh:"MeshRenderer", Collider:"Collider"}, UNREAL = {Health:"BP_Health", Movement:"Character Movement", Projectile:"Projectile Movement", Damage:"BP_Damage", Mesh:"Static Mesh", Collider:"Box Collision"};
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
const FN_TAKEN = new Set("Start Update Awake Jump Fire Destroy Instantiate Invoke InvokeRepeating StartCoroutine StopCoroutine GetComponent RandomSpot ShowMessage ShakeCamera WinGame ShowKOScreen Nearest EverySecond JumpRule FireRule SecondRule FrameRule ShotRule DefeatRule OnJump OnFire OnShotHit OnEnemyDefeated OnTriggerEnter OnCollisionEnter Health Movement Enemy Shot TriggerBox SpeechBubble LookAhead GlideTo Ask Counter CameraFollow OnSceneLoaded RoomRule GameObject Transform Vector3 Quaternion Mathf Random Time Color Collider Collision MeshRenderer Rigidbody AudioSource SceneManager EnemyState OnOutOfHP EmptyRule Damage MoveState Game Projectile WallAnswer OtherRule WallRule".split(" "));
const pascal = name => name.replace(/[^A-Za-z0-9 ]/g, "").split(" ").filter(Boolean).map(x => x[0].toUpperCase() + x.slice(1)).join("");
/* The name of an object's own script. Unity already uses some words for types of its own. */
const OB_TAKEN = new Set("Object Component Behaviour MonoBehaviour Light Camera Tree Terrain Sprite Animation Animator Screen Input Physics Application Debug Ray Bounds Resources Material Mesh Texture Shader Font Event Canvas Button Text Image Slider String Math Console Action Timer Array Exception Attribute Type Enum Path File Range Header Coroutine Gizmos Joint Motion Skybox Scene Avatar Cursor Display Flare Gradient Hash128 Keyframe Pose Rect Plane Touch Ping".split(" "));
function className(cfg, k) {
  if (!isOb(k)) return pascal(LABEL[k] || "Object");
  const had = Object.values(LABEL).map(pascal);
  for (const o of objsOf(cfg)) {
    const w = pascal(o.name), base = !w ? "MyObject" : !/^[A-Z]/.test(w) ? "Object" + w : FN_TAKEN.has(w) || OB_TAKEN.has(w) ? "My" + w : w;
    let n = base, i = 2; while (had.includes(n)) n = base + i++; if (o.id === k) return n; had.push(n);
  }
  return "MyObject";
}
const prefabOf = (cfg, k) => isOb(k) ? className(cfg, k)[0].toLowerCase() + className(cfg, k).slice(1) : k;
function fnName(cfg, id) {
  const of = (fnOf(cfg, id) || {}).of || "", had = of ? [className(cfg, of)] : []; for (const f of funcsOf(cfg)) {
    if ((f.of || "") !== of) continue;
    const w = pascal(f.name), base = !/^[A-Z]/.test(w) ? "Function" + w : FN_TAKEN.has(w) ? "My" + w : w;
    let n = base, i = 2; while (had.includes(n)) n = base + i++; if (f.id === id) return n; had.push(n);
  }
  return "MyFunction";
}
/* The inputs of a function, named in C#. They must not match one of the learner's variables, or a name that the code around the rule makes up. */
function argNames(cfg, f) {
  const had = (cfg.vars || []).map(v => csName(v.name)), out = {};
  f.ins.forEach(p => {
    const w = p.name.toLowerCase(), c = {number:"number", object:"target", target:"target"}[w] || csName(p.name), base = /^(.|item|game|new[A-Z].*|doneOnce\d*|box\d+|.*Sound|startColour)$/.test(c) ? "my" + c[0].toUpperCase() + c.slice(1) : c;
    let n = base, i = 2; while (had.includes(n)) n = base + i++; had.push(n); out[p.id] = n;
  });
  return out;
}
/* An Enum in C#: the name of its type, and each of its names. They must not match a script, a function or a type that Unity has already. */
function enumName(cfg, v) {
  const had = [...objsOf(cfg).map(o => className(cfg, o.id)), ...funcsOf(cfg).map(f => fnName(cfg, f.id)), ...Object.values(LABEL).map(pascal)], no = n => had.includes(n) || FN_TAKEN.has(n) || OB_TAKEN.has(n) || has(SCRIPTS, n);
  for (const o of (cfg.vars || []).filter(x => x.type === "enum")) {
    const w = pascal(o.name), base = !/^[A-Z]/.test(w) ? "State" + w : w; let n = base, i = 2; if (no(n) || no(n + "Holder")) n = base + "Kind"; while (no(n) || no(n + "Holder")) n = base + "Kind" + i++; if (o.id === v.id) return n; had.push(n, n + "Holder");
  }
  return "State";
}
const enumNames = v => { const had = []; return Object.fromEntries(v.names.map((x, i) => { const w = pascal(x.name), base = !w ? "Name" + (i + 1) : /^[A-Z]/.test(w) ? w : "N" + w; let n = base, k = 2; while (had.includes(n)) n = base + "_" + k++; had.push(n); return [x.id, n]; })); };
const enumType = (cfg, v) => `public enum ${enumName(cfg, v)} { ${Object.values(enumNames(v)).join(", ")} }`, enumField = (cfg, v) => `public ${enumName(cfg, v)} ${csName(v.name)} = ${enumName(cfg, v)}.${enumNames(v)[v.start]};`;
/* The scripts that a rule might need. An Enum that every object keeps for itself has a small script of its own, for objects that have no other. */
const scriptsOf = cfg => Object.assign({}, SCRIPTS, Object.fromEntries((cfg.vars || []).filter(v => v.type === "enum" && v.each).map(v => { const n = enumName(cfg, v); return [n + "Holder", `${enumType(cfg, v)}\npublic class ${n}Holder : MonoBehaviour\n{\n    ${enumField(cfg, v)}   // every object has its own\n}`]; })));
/* A value that was typed rather than wired, in each engine. */
const typedAs = (type, v) => ({cs:type === "string" ? JSON.stringify(v) : type === "float" ? v + "f" : String(v), ue:show(v)});
/* A function with a Wait in it has to be a custom event in Unreal and a coroutine in Unity. Waiting only counts if a signal can reach it. */
const waits = (g, id) => !!g.rules[id] && g.rules[id].nodes.some(n => ["wait","glide","ask"].includes(n.b) && g.rules[id].wires.some(w => w.endsWith(`>${n.id}.in`)));
/* Something solid is hit. Something you can walk through is overlapped. */
const isHard = (cfg, id) => { const o = objOf(cfg, id); return !!o && o.solid && o.comps.includes("Collider"); };
/* The C# behind the names that a rule uses, ready to copy into a project. Each one is a whole script, or a function for the player's script. */
const SCRIPTS = {
  Health:`public class Health : MonoBehaviour
{
    public int hp = 100;
    public void TakeDamage(int amount) { hp -= amount; }
}`, Enemy:`public enum EnemyState { Chase, Wander, Still, Flee, Patrol, Guard, Follow, Search, Ahead }
public class Enemy : MonoBehaviour
{
    public int damage = 25;
    public float speed = 2.5f;
    public EnemyState state = EnemyState.Wander;
    void Update()
    {
        Vector3 player = GameObject.FindWithTag("Player").transform.position;
        if (state == EnemyState.Chase)
            transform.position = Vector3.MoveTowards(transform.position, player, speed * Time.deltaTime);
        if (state == EnemyState.Flee)
            transform.position = Vector3.MoveTowards(transform.position, player, -speed * Time.deltaTime);
        // Can you write the other states?
    }
}`, Movement:`public enum MoveState { Chase, Wander, Still, Flee, Patrol, Guard, Follow, Search, Ahead }
public class Movement : MonoBehaviour
{
    public float speed = 4.5f;
    public MoveState state = MoveState.Still;
    public void Jump() { GetComponent<Rigidbody>().AddForce(Vector3.up * 5f, ForceMode.Impulse); }
}`, Damage:`public class Damage : MonoBehaviour
{
    public int amount = 10;
}`, Counter:`public class Counter : MonoBehaviour
{
    public int number;   // every object has its own
}`, Shot:`public class Shot : MonoBehaviour
{
    public float speed = 9f;
    public int damage = 10;
    void Update() { transform.position += transform.forward * speed * Time.deltaTime; }
}`, Projectile:`public enum WallAnswer { Bounce, Stop, Gone }
public class Projectile : MonoBehaviour
{
    // Its prefab also needs a Rigidbody, with Use Gravity switched off
    public float speed = 9f;
    public float lifeSpan = 3f;     // in seconds. 0 means for ever
    public float bounciness = 1f;
    public float friction = 0f;
    public WallAnswer onWall = WallAnswer.Bounce;
    void Start()
    {
        if (lifeSpan > 0f)
            Destroy(gameObject, lifeSpan);
    }
    public void Launch(Vector3 direction, float newSpeed)
    {
        transform.forward = direction;
        speed = newSpeed;
    }
    void Update()
    {
        // It always flies the way it faces
        transform.position += transform.forward * speed * Time.deltaTime;
        speed -= speed * friction * Time.deltaTime;
    }
    void OnCollisionEnter(Collision hit)
    {
        if (!hit.gameObject.CompareTag("Wall"))
            return;
        if (onWall == WallAnswer.Gone)
            Destroy(gameObject);
        if (onWall == WallAnswer.Stop)
            speed = 0f;
        if (onWall == WallAnswer.Bounce)
        {
            transform.forward = Vector3.Reflect(transform.forward, hit.contacts[0].normal);
            speed *= bounciness;
        }
    }
}`, TriggerBox:`public class TriggerBox : MonoBehaviour
{
    public int number = 1;
}`, SpeechBubble:`public class SpeechBubble : MonoBehaviour
{
    public TextMesh words;
    public void Say(string text) { words.text = text; }
}`, CameraFollow:`public class CameraFollow : MonoBehaviour
{
    public Transform target;   // empty shows the whole level
    public Vector3 offset = new Vector3(0f, 6f, -6f);
    void LateUpdate()
    {
        if (target != null)
            transform.position = Vector3.Lerp(transform.position, target.position + offset, 5f * Time.deltaTime);
    }
}`, RandomSpot:`public Vector3 RandomSpot()
{
    return new Vector3(Random.Range(0f, 12f), 0f, Random.Range(0f, 8f));
}`, RandomItem:`public T RandomItem<T>(IList<T> list)
{
    return list[Random.Range(0, list.Count)];
}`, Nearest:`public GameObject Nearest(string tag, GameObject from)
{
    GameObject best = null;
    float bestDistance = Mathf.Infinity;
    foreach (GameObject one in GameObject.FindGameObjectsWithTag(tag))
    {
        float distance = Vector3.Distance(one.transform.position, from.transform.position);
        if (one != from && distance < bestDistance)
        {
            best = one;
            bestDistance = distance;
        }
    }
    return best;
}`, LookAhead:`public GameObject LookAhead(GameObject from, float distance)
{
    RaycastHit hit;
    if (Physics.Raycast(from.transform.position, from.transform.forward, out hit, distance))
        return hit.collider.gameObject;
    return null;   // nothing there
}`, GlideTo:`public IEnumerator GlideTo(GameObject target, Vector3 end, float seconds)
{
    Vector3 start = target.transform.position;
    for (float t = 0f; t < seconds; t += Time.deltaTime)
    {
        target.transform.position = Vector3.Lerp(start, end, t / seconds);
        yield return null;   // wait for the next frame
    }
    target.transform.position = end;
}`, Ask:`public GameObject questionPanel;
public Text questionText, firstText, secondText;
public int answer;   // each button sets this, to 1 or 2
public IEnumerator Ask(string question, string first, string second)
{
    questionText.text = question;
    firstText.text = first;
    secondText.text = second;
    answer = 0;
    Time.timeScale = 0f;   // the game stops
    questionPanel.SetActive(true);
    while (answer == 0)
        yield return null;
    questionPanel.SetActive(false);
    Time.timeScale = 1f;
}`, ShakeCamera:`public void ShakeCamera(float strength)
{
    StartCoroutine(Shake(Camera.main.transform, strength));
}
IEnumerator Shake(Transform view, float strength)
{
    Vector3 start = view.position;
    for (float t = 0f; t < 0.3f; t += Time.deltaTime)
    {
        view.position = start + Random.insideUnitSphere * strength;
        yield return null;   // wait for the next frame
    }
    view.position = start;
}`, MakeNoise:`public void MakeNoise(GameObject source, float range)
{
    // Tells everything in range that has a function called OnHearNoise
    foreach (Collider near in Physics.OverlapSphere(source.transform.position, range))
        if (near.gameObject != source)
            near.SendMessage("OnHearNoise", source, SendMessageOptions.DontRequireReceiver);
}`, startColour:`Color startColour;   // fill this in when the game starts, so the first colour can be put back
void Awake()
{
    startColour = GetComponent<MeshRenderer>().material.color;
}`, ShowMessage:`public Text messageText;
public void ShowMessage(string words)
{
    messageText.text = words;
}`, WinGame:`public GameObject winScreen;
public void WinGame()
{
    winScreen.SetActive(true);
    Time.timeScale = 0f;
}`, ShowKOScreen:`public GameObject koScreen;
public void ShowKOScreen()
{
    koScreen.SetActive(true);
    Time.timeScale = 0f;
}`
};
const IS_CLASS = /^public (class|enum) /;
/* The code around a function that starts it from an event or a key. */
function starters(g, id, slow) {
  const f = fnOf(g.cfg, id), name = fnName(g.cfg, id), E = obEvent(f.on), me = f.of ? 'GameObject.FindWithTag("Player")' : "gameObject", who = f.of ? "Get Player Character" : "Self", first = f.ins.find(p => p.type === "ref"), run = o => { const c = `${name}(${f.ins.map(p => p.type !== "ref" ? typedAs(p.type, p.val).cs : p === first ? o : me).join(", ")})`; return slow ? `StartCoroutine(${c});` : c + ";"; }, out = [], L = E ? {touch:"Player", foe:"Enemy", wall:"Wall"}[E.on] : LABEL[f.on === "ouch" ? "shot" : f.on], pins = o => [["exec", `Then ${f.name}`], ...f.ins.map(p => [p.type, `${p.name}: ${p.type !== "ref" ? typedAs(p.type, p.val).ue : p === first ? o : who}`])];
  if (f.key) out.push([[`Input Action ${f.name}, on the ${keyName(f.key)} key`, [["exec", f.up ? "Completed" : "Started"], ...pins(who).slice(1)]], `// Called by ${f.of ? "a Player Input component on this actor" : "the Player Input component"}, from an action named ${name} on the ${keyName(f.key)} key${f.up ? "\n// Give the action a Press interaction set to Release Only" : ""}\nvoid On${name}()\n{\n    ${run(me)}\n}`]);
  if (f.on && L && f.on !== "shot") { const hard = E ? E.on === "wall" || isHard(g.cfg, f.of) : f.on === "door"; out.push([[hard ? "Event Hit" : "Event ActorBeginOverlap", [["string", "Actor Has Tag: " + L], ...pins(hard ? "Other" : "Other Actor")]], `void ${hard ? "OnCollisionEnter(Collision" : "OnTriggerEnter(Collider"} touched)\n{\n    if (touched${hard ? ".gameObject" : ""}.CompareTag("${L}"))\n        ${run("touched.gameObject")}\n}`]); }
  else if (f.on) { const [ue, o, cs, give] = {start:["Event BeginPlay", "Self", "void Start()", "gameObject"], tick:["Set Timer by Event, every 1.0 seconds", who, "// Start this off once, in Start():\n// InvokeRepeating(\"EverySecond\", 1f, 1f);\nvoid EverySecond()", me], frame:["Event Tick", who, "void Update()", me], other:["Event ActorBeginOverlap", "Other Actor", "// This runs for anything with a collider, so check its tag if you need to\nvoid OnTriggerEnter(Collider touched)", "touched.gameObject"], newroom:["Event BeginPlay, in the Level Blueprint", who, "// Add this once, in Start():\n// SceneManager.sceneLoaded += OnSceneLoaded;\nvoid OnSceneLoaded(Scene scene, LoadSceneMode mode)", me],
    begin:["Event BeginPlay", who, "void Start()", me], hear:E ? ["On Target Perception Updated (AI Perception, hearing)", "Instigator", "// MakeNoise calls this when a noise is close enough\nvoid OnHearNoise(GameObject noiseFrom)", "noiseFrom"] : ["On Target Perception Updated (AI Perception, hearing)", "Enemy", "// Your Enemy script calls this from its own OnHearNoise function\nvoid OnEnemyHears(GameObject hearer, GameObject noiseFrom)", "hearer"], hit:["Custom Event: Shot Hit", "Shot", "// Your Shot script calls this when it touches this actor\nvoid OnShotHit(GameObject hitShot)", "hitShot"], dead:["Custom Event: Out of HP", who, "// Your Health script calls this when this actor reaches 0 HP\nvoid OnOutOfHP()", me],
    shot:["Custom Event: Shot Hit", "Enemy", "// Your Shot script calls this when it touches an enemy\nvoid OnShotHit(GameObject hitEnemy, GameObject hitShot)", "hitEnemy"], defeat:["Custom Event: Enemy Defeated", "Enemy", "// Your Health script calls this when an enemy reaches 0 HP\nvoid OnEnemyDefeated(GameObject lostEnemy)", "lostEnemy"]}[E ? E.on : f.on]; out.push([[ue, pins(o)], `${cs}\n{\n    ${run(give)}\n}`]); }
  return out;
}
const NOISE = {cs:"noiseFrom", ue:"Instigator", whose:"whatever made the noise", type:"GameObject", name:"noiseFrom"};
function translate(g, ev) {
  const r = g.rules[ev], lv = ruleLevel(ev, r, g.cfg), node = id => nodeIn(lv, id), kindOf = id => (r.nodes.find(n => n.id === id) || {}).b, src = {}, next = {};
  r.wires.forEach(w => { const [f, t] = w.split(">"); if (pinIn(lv, f).p.type === "exec") next[f] = t.split(".")[0]; else src[t] = f; });
  if (!next["ev.out"]) return null;
  const owner = ownerOf(g.cfg, ev), E = obEvent(ev), hard = E ? E.on === "wall" || isHard(g.cfg, owner) : ev === "door", bp = k => className(g.cfg, k), tag = k => kindName(g.cfg, k); let main = false;   // main: an object's rule needs something from the player's script
  const ours = x => owner ? (main = true, "game." + x) : x, aPlayer = owner ? {cs:'GameObject.FindWithTag("Player")', ue:"Get Player Character", whose:"the player", type:"GameObject", name:"player"} : {cs:"gameObject", on:"", ue:"Self", whose:"the player", type:"GameObject", name:"player"};
  const clip = k => (/^sn\d$/.test(k) ? csName(soundName(g.cfg, k)) : k) + "Sound", sounds = new Set(), onces = [], cools = [], fields = new Map(), field = (type, name, kind, more) => { let n = name; while (inUse.has(n)) n += "2"; fields.set(n, [[kind, `${n[0].toUpperCase() + n.slice(1)}: ${more}`], `public ${type} ${n};`]); return n; }, harm = t => t.type === "Damage" || isOb(t.thing) ? "Damage" : t.thing === "shot" ? "Shot" : "Enemy", hurts = t => t.type === "Damage" ? t.cs + ".amount" : partOf(t, harm(t)) + (harm(t) === "Damage" ? ".amount" : ".damage"), pick = n => [n.title, [], `// Choose from the menu on ${n.title} first.`]; let slow = false;   // slow: the rule has a Wait in it
  const rows = [], parts = new Map(), yours = new Set(), vars = new Set(), named = new Map(), made = new Map(), pad = d => "    ".repeat(d);
  const mine = isFn(ev) ? fnOf(g.cfg, ev) : null, args = mine ? argNames(g.cfg, mine) : {}, inUse = new Set(g.cfg.vars.map(v => csName(v.name)).concat(Object.values(args), "game"));   // names that nothing else in the rule may take
  const lit = (v, float) => float ? v + "f" : String(v), wrap = x => x.op ? `(${x.cs})` : x.cs, wrapU = x => x.op ? `(${x.ue})` : x.ue, none = {cs:"/* nothing wired in */", ue:"nothing wired in"};
  const uses = {list:false, linq:false}, own2 = (l, t) => l.arr ? (uses.linq = true, l.cs + ".ToList()") : l.fresh ? l.cs : `new ${csList(t)}(${l.cs})`;   // a list of the rule's own, so that changing it leaves the first one alone
  const itemAt = (n, pid, deep) => { const p = n.ins.find(x => x.id === pid); return val(n, pid, deep) || (p.type === "ref" ? none : typedAs(p.type, pinVal(n, pid, r.ops))); };
  const val = (n, pid, deep) => { const from = src[n.id + "." + pid]; return !from ? null : deep > 20 ? none : out(...from.split("."), (deep || 0) + 1); };
  const amount = (n, float, deep) => { const w = n.num.pin && val(n, n.num.pin, deep), v = numOf(n, r.ops); return w || {cs:lit(v, float), ue:show(v), n:v}; };
  const beside = (n, pid, deep) => { const v = pinNum(n, pid, r.ops); return val(n, pid, deep) || {cs:lit(v, n.ins.find(p => p.id === pid).type === "float"), ue:show(v)}; };   // a number typed beside its pin
  const partOf = (t, C) => `${t.on != null ? t.on : t.cs + "."}GetComponent<${C}>()`, boxes = new Set();
  const two = (a, sym, b, ueSym) => ({cs:`${wrap(a)} ${sym} ${wrap(b)}`, ue:`${wrapU(a)} ${ueSym || sign(sym)} ${wrapU(b)}`, op:true});
  const nameIn = (v, k) => nameOf(v, k) ? {cs:`${enumName(g.cfg, v)}.${enumNames(v)[k]}`, ue:nameOf(v, k)} : {cs:"/* choose a name from the menu */", ue:"not finished yet"};
  /* Where an Enum is kept: on the player's script, on this object's own script, or on another object. */
  const keptAt = (n, v, deep) => {
    const x = csName(v.name); if (!v.each) return {cs:ours(x), ue:v.name, on:[]};
    const t = val(n, "t", deep), C = enumName(g.cfg, v) + "Holder"; if (owner && (!t || t.cs === "gameObject")) return {cs:x, ue:v.name, on:[["ref", "Target: Self"]]}; if (!t) return {...none, on:[]};
    if (!isOb(t.thing)) yours.add(C); return {cs:`${partOf(t, isOb(t.thing) ? bp(t.thing) : C)}.${x}`, ue:`${v.name} from ${t.ue}`, on:[["ref", "Target: " + t.ue]]};
  };
  function out(id, pid, deep) {
    const n = node(id), b = kindOf(id), get = p => val(n, p, deep) || none;
    if (id === "ev" && mine) { const p = mine.ins.find(x => x.id === pid), cs = args[pid]; return p.type === "ref" ? {cs, ue:p.name, whose:p.name === "Actor" ? "the actor" : p.name, type:"GameObject", name:cs} : {cs, ue:p.name}; }
    if (id === "ev" && pid === "delta") return {cs:"Time.deltaTime", ue:"Delta Seconds"};
    if (id === "ev" && pid === "by") return ev === "hear" ? NOISE : {cs:"hitShot", ue:"Shot", whose:"the shot", type:"GameObject", name:"hitShot", thing:"shot"};
    if (id === "ev" && E && E.on === "hear") return NOISE;
    if (id === "ev" && E && E.on === "hit") return {cs:"hitShot", ue:"Shot", whose:"the shot", type:"GameObject", name:"hitShot", thing:"shot"};
    if (id === "ev" && E) return {cs:"touched.gameObject", on:hard ? null : "touched.", ue:hard ? "Other" : "Other Actor", whose:{foe:"the enemy", wall:"the wall", other:"the other actor"}[E.on] || "the player", type:"GameObject", name:"touched", thing:{foe:"enemy", wall:"wall", other:""}[E.on] ?? "player"};
    if (id === "ev" && pid === "touched" && ["shot", "defeat", "hear"].includes(ev)) { const cs = {shot:"hitEnemy", defeat:"lostEnemy", hear:"hearer"}[ev]; return {cs, ue:"Enemy", whose:"the enemy", type:"GameObject", name:cs}; }
    if (id === "ev" && ev === "newroom") return {cs:"scene.buildIndex", ue:"Get Current Level Name"};
    if (id === "ev") return pid === "no" ? (yours.add("TriggerBox"), {cs:"touched.GetComponent<TriggerBox>().number", ue:"Box Number from Other Actor"}) : pid === "touched" ? {cs:"touched.gameObject", on:ev === "door" ? null : "touched.", ue:"Other Actor", whose:`the ${ev === "ouch" ? "shot" : LABEL[ev].toLowerCase()}`, type:"GameObject", name:"touched", thing:ev === "ouch" ? "shot" : ev} : none;
    if (n.vid) { const v = g.cfg.vars.find(x => x.id === n.vid); vars.add(v); if (v.type === "enum") { const at = keptAt(n, v, deep), to = nameIn(v, r.ops[id]); return /^is:/.test(b) ? {cs:`${at.cs} == ${to.cs}`, ue:`Equal (Enum): ${at.ue} == ${to.ue}`, op:true} : at; } return {cs:ours(csName(v.name)), ue:v.name, whose:v.name, type:v.type === "ref" ? refKind(g, v.id) : null}; }
    if (b === "rooms") { const l = roomsOf(g).join(", "); uses.list = true; return {cs:`new List<int> { ${l} }`, ue:`Make Array: ${l}`, fresh:true}; }
    if (n.many && n.kind === "getp") {
      const l = get("l"), one = {whose:"the item", type:n.outs[0].type === "ref" ? "GameObject" : null, thing:l.each};
      if (b === "len") return {cs:`${l.cs}.${l.arr ? "Length" : "Count"}`, ue:`Length of ${l.ue}`};
      if (b === "item") { const i = beside(n, "i", deep); return {cs:`${l.cs}[${i.cs}]`, ue:`Get (a copy): index ${i.ue} of ${l.ue}`, ...one}; }
      if (b === "pick") { yours.add("RandomItem"); return {cs:`${ours("RandomItem")}(${l.cs})`, ue:`Random Array Item: ${l.ue}`, ...one}; }
      const x = itemAt(n, "x", deep);
      if (b === "without") { uses.linq = true; const q = ["x","y","entry"].find(z => !new RegExp("\\b" + z + "\\b").test(x.cs)) || "each"; return {cs:`${l.cs}.Where(${q} => ${q} != ${wrap(x)}).ToList()`, ue:`a copy of ${l.ue}, after Remove Item: ${x.ue}`, fresh:true, each:l.each}; }
      if (b === "inlist") { if (l.arr) uses.linq = true; return {cs:`${l.cs}.Contains(${x.cs})`, ue:`Contains Item: ${x.ue}, in ${l.ue}`}; }
      return {cs:l.arr ? `System.Array.IndexOf(${l.cs}, ${x.cs})` : `${l.cs}.IndexOf(${x.cs})`, ue:`Find Item: ${x.ue}, in ${l.ue}`};
    }
    if (n.kind === "math" && ["min","max"].includes(r.ops[id])) { const a = get("a"), c = amount(n, n.dec, deep), f = r.ops[id] === "min" ? "Min" : "Max"; return {cs:`Mathf.${f}(${a.cs}, ${c.cs})`, ue:`${f} of ${wrapU(a)} and ${wrapU(c)}`}; }
    if (n.kind === "math") return two(get("a"), r.ops[id] || "?", amount(n, n.dec, deep), r.ops[id] === "%" ? "%" : "");
    if (n.kind === "cmp") return two(get("a"), r.ops[id] || "?", n.text != null ? val(n, n.pin, deep) || {cs:JSON.stringify(textOf(n, r.ops)), ue:show(textOf(n, r.ops))} : amount(n, n.dec, deep));
    if (n.kind === "logic") return n.ins.length < 2 ? {cs:"!" + wrap(get("a")), ue:"NOT " + wrapU(get("a"))} : two(get("a"), r.ops[id] === "and" ? "&&" : r.ops[id] === "or" ? "||" : "?", get("b"), r.ops[id] === "or" ? "OR" : "AND");
    if (n.kind === "rand") { const a = amount(n, false, deep); return {cs:`Random.Range(1, ${a.n != null ? a.n + 1 : wrap(a) + " + 1"})`, ue:`Random Integer in Range, 1 to ${a.ue}`}; }
    if (n.kind === "join") { const t = val(n, "n", deep) || {cs:JSON.stringify(textOf(n, r.ops)), ue:show(textOf(n, r.ops))}, a = get("a"); return {cs:`${wrap(t)} + ${wrap(a)}`, ue:`Append ${wrapU(t)} and ${n.ins[0].type === "enum" ? "Enum to String of " : ""}${wrapU(a)}`, op:true}; }
    if (n.kind === "valid") { const a = get("a"); return {cs:`${a.cs} != null`, ue:`Is Valid: ${a.ue}`, op:true}; }
    if (n.kind === "loop") return pid === "i" ? named.get(id + ".i") || none : Object.assign({type:n.outs.find(p => p.id === "el").type === "ref" ? "GameObject" : null}, named.get(id) || none);
    if (n.kind === "getc") {
      const a = val(n, "a", deep), want = r.ops[id]; if (!a || !want) return {cs:"/* choose an actor and a component */", ue:"not finished yet"};
      const kind = a.thing === "shot" && /^(Movement|Projectile)$/.test(want) ? "Shot" : UNITY[want]; if (["Health","Movement","Damage","Projectile","Shot"].includes(kind)) yours.add(kind);   // the speed of a shot is kept in its own script
      const call = `${a.on != null ? a.on : a.cs + "."}GetComponent<${kind}>()`, mine = {ue:`${COMP[want]} on ${a.whose || a.ue}`, type:kind}; if (!a.name) return Object.assign(mine, {cs:call});
      let name = a.name + want; while (inUse.has(name)) name += "2"; parts.set(name, [["Get Component by Class: " + UNREAL[want], [["ref", "Target: " + a.ue]]], `${pad(1)}${kind} ${name} = ${call};`]); return Object.assign(mine, {cs:name});
    }
    if (b === "player") return aPlayer;
    if (b === "self") return {cs:"gameObject", on:"", ue:"Self", whose:"this actor", type:"GameObject", name:"my", thing:owner};
    if (b === "all") { const k = r.ops[id]; return k ? {cs:`GameObject.FindGameObjectsWithTag("${tag(k)}")`, ue:`Get All Actors of Class: BP_${bp(k)}`, each:k, arr:true} : none; }
    if (b === "hp" || b === "getspeed") { const t = get("t"), w = b === "hp" ? "hp" : "speed"; return {cs:`${t.cs}.${w}`, ue:`${w === "hp" ? "HP" : "Speed"} from ${t.ue}`}; }
    if (b === "getdmg") { const t = get("t"); yours.add(harm(t)); return {cs:hurts(t), ue:`Damage from ${t.ue}`}; }
    if (b === "getpos") { const t = get("t"); return {cs:`${t.cs}.transform.position.${pid === "x" ? "x" : "z"}`, ue:`${pid.toUpperCase()} of Get Actor Location: ${t.ue}`}; }
    if (b === "getrot") { const t = get("t"); return {cs:`90f - ${t.cs}.transform.eulerAngles.y`, ue:`Yaw of Get Actor Rotation: ${t.ue}`, op:true}; }
    if (b === "lookrot") { const t = get("t"), o = get("b"); return {cs:`Mathf.Atan2(${o.cs}.transform.position.z - ${t.cs}.transform.position.z, ${o.cs}.transform.position.x - ${t.cs}.transform.position.x) * Mathf.Rad2Deg`, ue:`Yaw of Find Look at Rotation, from ${t.ue} to ${o.ue}`, op:true}; }
    if (b === "dist") { const t = get("t"), o = get("b"); return {cs:`Vector3.Distance(${t.cs}.transform.position, ${o.cs}.transform.position)`, ue:`Get Distance To: ${t.ue}, ${o.ue}`}; }
    if (b === "inside") { const t = get("t"), k = r.ops[id]; if (!k) return {cs:"/* choose a trigger box */", ue:"not finished yet"}; boxes.add(+k); return {cs:`box${k}.bounds.Contains(${t.cs}.transform.position)`, ue:`Is Overlapping Actor: Box ${k}, ${t.ue}`}; }
    if (b === "round") { const k = r.ops[id], a = get("a"); return k ? {cs:`Mathf.${{near:"Round", down:"Floor", up:"Ceil"}[k]}ToInt(${a.cs})`, ue:`${{near:"Round", down:"Floor", up:"Ceil"}[k]}: ${a.ue}`} : {cs:"/* choose which way to round */", ue:"not finished yet"}; }
    if (b === "keep") { const a = get("a"), lo = beside(n, "lo", deep), hi = beside(n, "hi", deep); return {cs:`Mathf.Clamp(${a.cs}, ${lo.cs}, ${hi.cs})`, ue:`Clamp (${TYPES[n.outs[0].type].name}): ${a.ue}, ${lo.ue}, ${hi.ue}`}; }
    if (b === "near") { const t = get("t"), k = r.ops[id]; if (!k) return {cs:"/* choose what to look for */", ue:"not finished yet"}; yours.add("Nearest"); return {cs:`${ours("Nearest")}("${tag(k)}", ${t.cs})`, ue:`Find Nearest Actor: BP_${bp(k)}, from ${t.ue}`, whose:"the nearest " + (isOb(k) ? tag(k) : kindWord(k)), type:"GameObject", thing:k}; }
    if (b === "getob") { const k = r.ops[id]; return k ? {cs:`GameObject.FindWithTag("${tag(k)}")`, ue:`Get Actor Of Class: BP_${bp(k)}`, whose:"the " + (isOb(k) ? tag(k) : kindWord(k)), type:"GameObject", thing:k} : {cs:"/* choose what to look for */", ue:"not finished yet"}; }
    if (b === "count") { const k = r.ops[id]; return k ? {cs:`GameObject.FindGameObjectsWithTag("${tag(k)}").Length`, ue:`Length of Get All Actors of Class: BP_${bp(k)}`} : {cs:"/* choose what to count */", ue:"not finished yet"}; }
    if (b === "room") return {cs:"SceneManager.GetActiveScene().buildIndex", ue:"Get Current Level Name"};
    if (["coin","enemy","medkit","enemyat","shoot","spawnat"].includes(b)) { const k = {enemyat:"enemy", shoot:"shot", spawnat:r.ops[id]}[b] || b; return {cs:made.get(id) || none.cs, ue:"Return Value of Spawn Actor", whose:"the new " + (isOb(k) ? tag(k) : k), type:"GameObject", thing:k}; }
    const word = pid => val(n, pid, deep) || typedAs("string", pinVal(n, pid, r.ops)), unset = {cs:"/* choose from the menu */", ue:"not finished yet"}, pickOne = r.ops[id];
    if (b === "see") { const t = get("t"), o = get("b"), d = beside(n, "n", deep), wall = field("LayerMask", "walls", "ref", "the layer that walls are on"); return {cs:`Vector3.Distance(${t.cs}.transform.position, ${o.cs}.transform.position) <= ${wrap(d)} && !Physics.Linecast(${t.cs}.transform.position, ${o.cs}.transform.position, ${wall})`, ue:`Line Trace By Channel from ${t.ue} to ${o.ue} hits no wall, within ${d.ue}`, op:true}; }
    if (b === "trace") { const t = get("t"), d = beside(n, "n", deep); yours.add("LookAhead"); return {cs:`${ours("LookAhead")}(${t.cs}, ${d.cs})`, ue:`Hit Actor of Line Trace By Channel, from ${t.ue}, ${d.ue} forwards`, whose:"what is ahead", type:"GameObject"}; }
    if (b === "isa") { const a = get("a"); return pickOne ? {cs:`${a.cs} != null && ${a.cs}.CompareTag("${tag(pickOne)}")`, ue:`Actor Has Tag: ${a.ue}, ${tag(pickOne)}`, op:true} : unset; }
    if (b === "within") { const t = get("t"), d = beside(n, "n", deep), q = ["c","found","hitCollider"].find(z => !inUse.has(z)); if (!pickOne) return unset; uses.linq = uses.list = true; return {cs:`Physics.OverlapSphere(${t.cs}.transform.position, ${d.cs}).Where(${q} => ${q}.CompareTag("${tag(pickOne)}")).Select(${q} => ${q}.gameObject).ToList()`, ue:`Sphere Overlap Actors: at ${t.ue}, radius ${d.ue}, class BP_${bp(pickOne)}`, each:pickOne, fresh:true}; }
    if (b === "ahead") { const t = get("t"), d = beside(n, "n", deep); return {cs:`(${t.cs}.transform.position + ${t.cs}.transform.forward * ${wrap(d)}).${pid === "x" ? "x" : "z"}`, ue:`${pid.toUpperCase()} of (location of ${t.ue} + Forward Vector \u00d7 ${wrapU(d)})`}; }
    if (b === "held") return pickOne ? {cs:`Input.GetKey(KeyCode.${pickOne === " " ? "Space" : /\d/.test(pickOne) ? "Alpha" + pickOne : pickOne.toUpperCase()})`, ue:`Is Input Key Down: ${keyName(pickOne)}`} : unset;
    if (b === "chance") { const p = beside(n, "n", deep); return {cs:`Random.Range(0, 100) < ${wrap(p)}`, ue:`Random Bool with Weight: ${/^\d+$/.test(p.ue) ? show(p.ue / 100) : wrapU(p) + " \u00f7 100"}`, op:true}; }
    if (b === "choose") { const c = get("c"), x = beside(n, "a", deep), y = beside(n, "b", deep); return {cs:`${wrap(c)} ? ${wrap(x)} : ${wrap(y)}`, ue:`Select ${n.outs[0].type === "float" ? "Float" : "Int"}: ${x.ue} if ${wrapU(c)}, else ${y.ue}`, op:true}; }
    if (b === "getown") { const t = get("t"); yours.add("Counter"); return {cs:`${partOf(t, "Counter")}.number`, ue:`Number from ${t.ue}`}; }
    if (b === "loadnum") { const x = word("name"); return {cs:`PlayerPrefs.GetInt(${x.cs}, 0)`, ue:`${x.ue} from BP_Save, after Load Game from Slot`}; }
    const one = {score:["score", "Score"], left:["coinsLeft", "Coins Left"], time:["seconds", "Seconds"]}[b]; return one ? {cs:ours(one[0]), ue:one[1]} : none;
  }
  /* What one action block becomes: the node, its pins, and the line of code. */
  function step(n, b) {
    const t = n.ins.some(p => p.id === "t") ? val(n, "t") : {}, tp = t && t.ue ? [["ref", "Target: " + t.ue]] : [], kind = n.num ? n.ins.find(p => p.id === n.num.pin).type : "", a = n.num ? amount(n, kind === "float") : null;
    const more = (to, name) => a.n < 0 ? [`${name} \u2212 ${show(-a.n)}`, `${to} -= ${lit(-a.n, kind === "float")};`] : [`${name} + ${wrapU(a)}`, `${to} += ${a.cs};`], own = f => { yours.add(f); return f; };
    if (/^set:/.test(b) && g.cfg.vars.some(v => v.id === n.vid && v.type === "enum")) { const v = g.cfg.vars.find(v => v.id === n.vid), at = keptAt(n, v), x = val(n, "n") || nameIn(v, r.ops[n.id]); vars.add(v); return at.cs === none.cs ? [n.title, [], `// ${n.title} does not know which actor yet.`] : ["Set " + v.name, [...at.on, ["enum", x.ue]], `${at.cs} = ${x.cs};`]; }
    if (!t) return [n.title, [], `// ${n.title} has no target yet.`];
    if (n.fn) {
      const F = fnOf(g.cfg, n.fn), who = F.of && val(n, "self"), same = F.of && F.of === owner && (!who || who.cs === "gameObject"), all = F.ins.map(p => { const pid = callPin(p); return [p, val(n, pid) || (p.type === "ref" ? aPlayer : typedAs(p.type, pinVal(n, pid, r.ops)))]; }); if (F.of && !who && !same) return [F.name, [], `// ${F.name} has no target yet.`];
      const on = !F.of ? ours("") : same ? "" : partOf(who, bp(F.of)) + ".", call = `${on}${fnName(g.cfg, n.fn)}(${all.map(([, v]) => v.cs).join(", ")})`;
      return [F.name, (F.of ? [["ref", same ? "Target: Self" : `Target: ${who.ue}, as BP_${bp(F.of)}`]] : []).concat(all.map(([p, v]) => [p.type, `${p.name}: ${v.ue}`])), waits(g, n.fn) ? `StartCoroutine(${call});` : call + ";"];
    }
    if (n.vid) {
      const v = g.cfg.vars.find(x => x.id === n.vid), to = ours(csName(v.name)); vars.add(v);
      if (/^add:/.test(b)) { const [u, c] = more(to, v.name); return ["Set " + v.name, [[v.type, u]], c]; }
      if (isList(v.type)) {
        const kind = b.split(":")[0], array = [v.type, "Target Array: " + v.name], e = ELEM[v.type], o = /^(put|cut|swap)$/.test(kind) ? itemAt(n, "n") : null, i = kind === "swap" ? beside(n, "i") : null; uses.list = true;
        if (kind === "set") { const l = val(n, "n"); return ["Set " + v.name, [[v.type, l ? l.ue : none.ue]], l ? `${to} = ${own2(l, v.type)};` : `// ${n.title} has no array yet.`]; }
        return {put:() => ["Add", [array, [e, "New Item: " + o.ue]], `${to}.Add(${o.cs});`], cut:() => ["Find Item, then Remove Index", [array, [e, "Item to Find: " + o.ue]], `${to}.Remove(${o.cs});`],
          swap:() => ["Set Array Elem", [array, ["int", "Index: " + i.ue], [e, "Item: " + o.ue]], `${to}[${i.cs}] = ${o.cs};`], wipe:() => ["Clear", [array], `${to}.Clear();`]}[kind]();
      }
      const x = a || val(n, "n") || (v.type === "string" ? {cs:JSON.stringify(textOf(n, r.ops)), ue:show(textOf(n, r.ops))} : v.type === "bool" && r.ops[n.id] ? {cs:r.ops[n.id], ue:r.ops[n.id]} : none); return ["Set " + v.name, [[v.type, x.ue]], `${to} = ${x.cs};`];
    }
    const keep = L => { let name = made.get(n.id); if (!name) { name = "new" + L; let i = 2; while ([...made.values()].includes(name)) name = "new" + L + i++; made.set(n.id, name); parts.set(name, [["Local variable: New " + L, [["ref", "Actor, Object Reference"]]], `${pad(1)}GameObject ${name} = null;`]); } return name; };
    const at = x => x.cs + ".transform.position", away = (a, b) => `(${at(a)} - ${at(b)}).normalized`;
    if (b === "shoot") {
      const k = r.ops[n.id], o = val(n, "b"), [v, d, q] = ["speed","damage","turn"].map(p => beside(n, p)), name = keep("Shot"); own("Shot"); if (!k) return pick(n);
      const turn = k === "aim" ? `Quaternion.LookRotation(${o ? at(o) : none.cs} - ${at(t)})` : `${t.cs}.transform.rotation`;
      return ["Spawn Actor from Class: BP_Shot", [["float", `Spawn Transform: location of ${t.ue}, ${k === "aim" ? `Find Look at Rotation to ${o ? o.ue : none.ue}` : "its own rotation"}${q.ue === "0" ? "" : `, turned by ${q.ue}`}`], ["float", "Projectile Movement speed: " + v.ue], ["int", "Damage: " + d.ue]],
        `${name} = Instantiate(${ours("shotPrefab")}, ${at(t)}, ${turn}${q.ue === "0" ? "" : ` * Quaternion.Euler(0, ${q.cs}, 0)`});\n${name}.GetComponent<Shot>().speed = ${v.cs};\n${name}.GetComponent<Shot>().damage = ${d.cs};`];
    }
    if (b === "spawnat") {
      const k = r.ops[n.id]; if (!k) return pick(n); const x = beside(n, "x"), y = beside(n, "y"), name = Object.values(src).includes(n.id + ".made") ? keep(bp(k)) + " = " : "";
      const o = isOb(k) && objOf(g.cfg, k), y0 = o && o.fly, spin = v => `Quaternion.Euler(0, 90f - ${wrap(v)}, 0)`, place = val(n, "b"), turn = val(n, "turn"), go = y0 && {right:0, down:90, left:180, up:270}[y0.dir]; if (k === "shot") own("Shot"); if (y0) yours.add("Projectile");
      const put = place ? at(place) : `new Vector3(${x.cs}, 0, ${y.cs})`, flies = k === "shot" || y0 || o && o.mind === "ahead" || place;   // it needs to face the same way as whatever made it
      const [cs, ue] = turn ? [spin(turn), `Yaw ${turn.ue}`] : go != null ? [`Quaternion.Euler(0, ${90 - go}, 0)`, `Yaw ${go}`] : y0 && y0.dir === "any" ? ["Quaternion.Euler(0, Random.Range(0f, 360f), 0)", "a random Yaw"] : y0 && y0.dir !== "front" ? [`Quaternion.LookRotation(${y0.dir === "away" ? `${put} - ${at(aPlayer)}` : `${at(aPlayer)} - ${put}`})`, `Find Look at Rotation, ${y0.dir === "away" ? "away from" : "to"} the player`] : place ? [`${place.cs}.transform.rotation`, `rotation of ${place.ue}`] : flies ? ["transform.rotation", "its own rotation"] : ["Quaternion.identity", ""];
      return ["Spawn Actor from Class: BP_" + bp(k), [["float", `Spawn Transform: ${place ? "location of " + place.ue : `X ${x.ue}, Y ${y.ue}`}${ue ? `, with ${ue}` : ""}`]], `${name}Instantiate(${ours(prefabOf(g.cfg, k) + "Prefab")}, ${put}, ${cs});`];
    }
    if (n.kind === "action" && ["coin","enemy","medkit","enemyat"].includes(b)) {
      const mine = b === "enemyat", L = mine ? "Enemy" : LABEL[b], used = mine || Object.values(src).includes(n.id + ".made"); if (!mine) own("RandomSpot"); let name = "";
      if (used) name = keep(L);
      if (mine) {
        const [x, y, z, v, d, h] = ["x","y","size","speed","damage","hp"].map(p => beside(n, p)); own("Enemy"); own("Movement"); own("Health");
        return ["Spawn Actor from Class: BP_Enemy", [["float", `Spawn Transform: X ${x.ue}, Y ${y.ue}, Scale ${z.ue}`], ["float", "Speed: " + v.ue], ["int", "Damage: " + d.ue], ["int", "HP: " + h.ue]],
          `${name} = Instantiate(${ours("enemyPrefab")}, new Vector3(${x.cs}, 0, ${y.cs}), Quaternion.identity);\n${name}.transform.localScale = Vector3.one * ${wrap(z)};\n${name}.GetComponent<Movement>().speed = ${v.cs};\n${name}.GetComponent<Enemy>().damage = ${d.cs};\n${name}.GetComponent<Health>().hp = ${h.cs};`];
      }
      return ["Spawn Actor from Class: BP_" + L, [["exec", "Spawn Transform: a random spot"]], `${name ? name + " = " : ""}Instantiate(${ours(b + "Prefab")}, ${ours("RandomSpot")}(), Quaternion.identity);`];
    }
    const other = () => val(n, "b") || none, word = pid => val(n, pid) || typedAs("string", pinVal(n, pid, r.ops)), chosen = r.ops[n.id], cap1 = t => t[0].toUpperCase() + t.slice(1);
    const by = {
      attach:() => { const o = other(); return ["Attach Actor To Actor", [...tp, ["ref", "Parent Actor: " + o.ue]], `${t.cs}.transform.SetParent(${o.cs}.transform);`]; }, letgo:() => ["Detach From Actor", tp, `${t.cs}.transform.SetParent(null);`],
      face:() => { const o = other(); return ["Set Actor Rotation", [...tp, ["float", `New Rotation: Find Look at Rotation, to ${o.ue}`]], `${t.cs}.transform.LookAt(${o.cs}.transform);`]; },
      setrot:() => ["Set Actor Rotation", [...tp, ["float", "New Rotation: Yaw " + a.ue]], `${t.cs}.transform.rotation = Quaternion.Euler(0, 90f - ${wrap(a)}, 0);`],
      vel:() => {
        if (!chosen) return pick(n); const o = other(), v = beside(n, "speed"), q = beside(n, "angle"), shot = t.thing === "shot" || t.type === "Shot", dir = {face:`${t.cs}.transform.forward`, same:`${o.cs}.transform.forward`, at:away(o, t), away:away(t, o), angle:`Quaternion.Euler(0, 90f - ${wrap(q)}, 0) * Vector3.forward`}[chosen], C = own(shot ? "Shot" : "Projectile"), part = t.type === C ? t.cs : partOf(t, C);
        return ["Set Velocity, on Projectile Movement", [...tp, ["float", `New Velocity: ${{face:"Get Actor Forward Vector", same:`Get Actor Forward Vector of ${o.ue}`, at:`Get Unit Direction, ${t.ue} to ${o.ue}`, away:`Get Unit Direction, ${o.ue} to ${t.ue}`, angle:`Get Forward Vector of Yaw ${q.ue}`}[chosen]}, times ${wrapU(v)}`]], shot ? `${t.cs}.transform.forward = ${dir};\n${part}.speed = ${v.cs};` : `${part}.Launch(${dir}, ${v.cs});`];
      },
      slow:() => ["Set Global Time Dilation", [["float", "Time Dilation: " + a.ue]], `Time.timeScale = ${a.cs};`],
      setown:() => { if (!chosen) return pick(n); yours.add("Counter"); const at = partOf(t, "Counter") + ".number"; if (chosen === "add") { const [u, c] = more(at, "Number"); return ["Set Number", [...tp, ["int", u]], c]; } return ["Set Number", [...tp, ["int", a.ue]], `${at} = ${a.cs};`]; },
      keepnum:() => { const x = word("name"); return ["Set " + (x.ue.replace(/^"|"$/g, "") || "a number") + " on BP_Save, then Save Game to Slot", [["int", a.ue]], `PlayerPrefs.SetInt(${x.cs}, ${a.cs});\nPlayerPrefs.Save();`]; },
      burst:() => { if (!chosen) return pick(n); const f = field("GameObject", {boom:"explosion"}[chosen] || chosen, "ref", "a Niagara System, or a particle prefab in Unity"); return ["Spawn System at Location", [["ref", "System Template: " + cap1(f)], ["float", "Location of " + t.ue]], `Instantiate(${f}, ${t.cs}.transform.position, Quaternion.identity);`]; },
      music:() => { if (!chosen) return pick(n); const m = field("AudioSource", "music", "ref", "an Audio Component"); if (chosen === "off") return ["Stop", [["ref", "Target: Music"]], `${m}.Stop();`]; const c = field("AudioClip", chosen + "Music", "ref", "a Sound Wave"); return ["Set Sound, then Play", [["ref", "Target: Music"], ["ref", "New Sound: " + cap1(c)]], `${m}.clip = ${c};\n${m}.Play();`]; },
      light:() => { if (!chosen) return pick(n); const c = {day:"Color.white", dusk:"new Color(1f, 0.6f, 0.4f)", night:"new Color(0.2f, 0.25f, 0.5f)", torch:"Color.black"}[chosen], f = chosen === "torch" && field("Light", "torch", "ref", "a Spot Light on the player"); return [chosen === "torch" ? "Set Visibility, on the player's Spot Light" : "Set Light Color, on the Sky Light", [["string", n.ops[chosen][0].toUpperCase() + n.ops[chosen].slice(1)]], `RenderSettings.ambientLight = ${c};${f ? `\n${f}.enabled = true;` : ""}`]; },
      cam:() => { if (!chosen) return pick(n); yours.add("CameraFollow"); const f = field("CameraFollow", "cameraFollow", "ref", "the script on your camera"), o = chosen === "near" ? other() : null; return ["Set View Target with Blend", [["ref", "New View Target: " + (o ? o.ue : chosen === "all" ? "a camera that sees the whole level" : "the usual camera")], ["float", "Blend Time: 0.5"]], `${f}.target = ${o ? o.cs + ".transform" : chosen === "all" ? "null" : aPlayer.cs + ".transform"};`]; },
      bar:() => { const x = word("name"), v = beside(n, "v"), top = beside(n, "top"), raw = val(n, "name") ? "my" : String(pinVal(n, "name", r.ops)), f = field("Slider", csName(raw || "my") + "Bar", "ref", "a Progress Bar"); return ["Set Percent, on a Progress Bar", [["ref", "Target: " + cap1(f)], ["float", `Percent: ${wrapU(v)} \u00f7 ${wrapU(top)}`]], `${f}.maxValue = ${top.cs};\n${f}.value = ${v.cs};`]; },
      points:() => { const [u, c] = more(ours("score"), "Score"); return ["Set Score", [["int", u]], c]; }, setscore:() => ["Set Score", [["int", a.ue]], `${ours("score")} = ${a.cs};`],
      health:() => { const [u, c] = more(t.cs + ".hp", "HP"); return ["Set HP", [...tp, ["int", u]], c]; }, sethp:() => ["Set HP", [...tp, ["int", a.ue]], `${t.cs}.hp = ${a.cs};`],
      clamp:() => ["Set HP", [...tp, ["int", "Clamp (Integer): HP, 0, 100"]], `${t.cs}.hp = Mathf.Clamp(${t.cs}.hp, 0, 100);`], speed:() => [["Projectile","Shot"].includes(t.type) ? "Set Max Speed, on Projectile Movement" : "Set Max Walk Speed", [...tp, ["float", a.ue]], `${t.cs}.speed = ${a.cs};`],
      remove:() => ["Destroy Actor", tp, `Destroy(${t.cs});`], place:() => ["Set Actor Location", [...tp, ["exec", "New Location: a random spot"]], `${t.cs}.transform.position = ${ours(own("RandomSpot"))}();`], jump:() => ["Jump", tp, `${t.cs}.Jump();`],
      hurt:() => ["Take Damage", [...tp, ["int", "Amount: " + a.ue]], `${t.cs}.TakeDamage(${a.cs});`],
      setdmg:() => { own(harm(t)); return ["Set Damage", [...tp, ["int", a.ue]], `${hurts(t)} = ${a.cs};`]; },
      size:() => ["Set Actor Scale 3D", [...tp, ["float", `New Scale 3D: ${a.ue}, ${a.ue}, ${a.ue}`]], `${t.cs}.transform.localScale = Vector3.one * ${wrap(a)};`],
      setpos:() => { const x = beside(n, "x"), y = beside(n, "y"); return ["Set Actor Location", [...tp, ["float", `New Location: X ${x.ue}, Y ${y.ue}`]], `${t.cs}.transform.position = new Vector3(${x.cs}, 0, ${y.cs});`]; },
      mind:() => { const k = r.ops[n.id], C = own(isOb(t.thing) ? "Movement" : "Enemy"), K = C === "Enemy" ? "EnemyState" : "MoveState", to = k && k[0].toUpperCase() + k.slice(1); return k ? ["Set State", [...tp, ["exec", `${C === "Enemy" ? "Enemy" : "Move"} State: ${to}`]], `${partOf(t, C)}.state = ${K}.${to};`] : [n.title, tp, "// Choose a behaviour for this one."]; },
      message:() => { const x = val(n, "n") || {cs:JSON.stringify(textOf(n, r.ops)), ue:show(textOf(n, r.ops))}; return ["Print String", [["string", "In String: " + x.ue]], `${ours(own("ShowMessage"))}(${x.cs});`]; },
      push:() => { const k = r.ops[n.id], o = val(n, "b") || none; if (!k) return pick(n); const dir = k === "face" ? t.cs + ".transform.forward" : k === "away" ? away(t, o) : away(o, t); return ["Launch Character", [...tp, ["float", `Launch Velocity: ${k === "face" ? "Get Actor Forward Vector" : `Get Unit Direction, ${k === "away" ? `${o.ue} to ${t.ue}` : `${t.ue} to ${o.ue}`}`}, times ${wrapU(a)}`]], `${partOf(t, "Rigidbody")}.AddForce(${dir} * ${wrap(a)}, ForceMode.Impulse);`]; },
      goroom:() => ["Open Level (by Name)", [["string", a.n != null ? `Level Name: Room${a.n}` : `Level Name: Append "Room" and ${wrapU(a)}`]], `SceneManager.LoadScene(${a.cs});`],
      tint:() => { const k = r.ops[n.id]; if (!k) return pick(n); const m = matOf(g.cfg, k); if (/^m\d$/.test(k)) { if (!m) return pick(n); const f = field("Material", csName(m.name) + "Material", "ref", "a Material"); return ["Set Material", [...tp, ["int", "Element Index: 0"], ["ref", "Material: " + cap1(f)]], `${partOf(t, "MeshRenderer")}.material = ${f};`]; }
        return ["Set Vector Parameter Value on Materials", [...tp, ["string", `Parameter Name: Colour, value ${k === "none" ? "its own colour" : k}`]], `${partOf(t, "MeshRenderer")}.material.color = ${{orange:"new Color(1f, 0.5f, 0f)", purple:"new Color(0.6f, 0.3f, 1f)", none:k === "none" && own("startColour")}[k] || "Color." + k};`]; },
      anim:() => { if (!chosen) return pick(n); const a = animOf(g.cfg, chosen); if (!a) return pick(n); return ["Play Animation", [["ref", `Target: Mesh of ${t.ue}`], ["ref", `New Anim to Play: ${a.name}`], ["bool", `Looping: ${a.end === "loop"}`]], `${partOf(t, "Animator")}.Play(${JSON.stringify(a.name)});`]; },
      animoff:() => ["Stop, on its Mesh", tp, `${partOf(t, "Animator")}.Play("Idle");`],
      say:() => { const x = val(n, "n") || {cs:JSON.stringify(textOf(n, r.ops)), ue:show(textOf(n, r.ops))}; own("SpeechBubble"); return ["Set Text, on the speech bubble widget", [...tp, ["string", "In Text: " + x.ue]], `${partOf(t, "SpeechBubble")}.Say(${x.cs});`]; },
      sound:() => { const k = r.ops[n.id]; if (!k) return pick(n); sounds.add(k); return ["Play Sound 2D", [["string", "Sound: " + n.ops[k]]], `AudioSource.PlayClipAtPoint(${clip(k)}, transform.position);`]; },
      soundat:() => { if (!chosen) return pick(n); sounds.add(chosen); return ["Play Sound at Location", [["string", "Sound: " + n.ops[chosen]], ["float", "Location of " + t.ue]], `AudioSource.PlayClipAtPoint(${clip(chosen)}, ${t.cs}.transform.position);`]; },
      pitched:() => { if (!chosen) return pick(n); sounds.add(chosen); const p = beside(n, "pitch"), v = beside(n, "loud"), f = field("AudioSource", "speaker", "ref", "an Audio Component"); return ["Play Sound 2D", [["string", "Sound: " + n.ops[chosen]], ["float", "Volume Multiplier: " + v.ue], ["float", "Pitch Multiplier: " + p.ue]], `${f}.pitch = ${p.cs};\n${f}.PlayOneShot(${clip(chosen)}, ${v.cs});`]; },
      looped:() => { if (!chosen) return pick(n); const s = partOf(t, "AudioSource"); if (chosen === "off") return ["Stop, on its Audio Component", tp, `${s}.Stop();`]; const c = field("AudioClip", chosen + "Loop", "ref", "a Sound Wave with Looping switched on"); return ["Set Sound, then Play, on its Audio Component", [...tp, ["ref", "New Sound: " + cap1(c)]], `${s}.clip = ${c};\n${s}.loop = true;\n${s}.Play();`]; },
      mix:() => { if (!chosen) return pick(n); const m = field("AudioSource", "music", "ref", "an Audio Component"); return [chosen === "loud" ? "Set Volume Multiplier" : "Set Pitch Multiplier", [["ref", "Target: Music"], ["float", a.ue]], `${m}.${chosen === "loud" ? "volume" : "pitch"} = ${a.cs};`]; },
      noise:() => ["Report Noise Event", [["float", "Noise Location: location of " + t.ue], ["ref", "Instigator: " + t.ue], ["float", "Max Range: " + a.ue]], `${ours(own("MakeNoise"))}(${t.cs}, ${a.cs});`],
      shake:() => ["Client Start Camera Shake", [["float", "Scale: " + a.ue]], `${ours(own("ShakeCamera"))}(${a.cs});`],
      win:() => ["Create Widget: the win screen", [], ours(own("WinGame")) + "();"], lose:() => ["Create Widget: the KO screen", [], ours(own("ShowKOScreen")) + "();"],
      toggle:() => r.ops[n.id] ? [t.type === "MeshRenderer" ? "Set Visibility" : t.type === "Collider" ? "Set Collision Enabled" : "Set Component Tick Enabled", [...tp, ["bool", r.ops[n.id] === "on" ? "true" : "false"]], `${t.cs}.enabled = ${r.ops[n.id] === "on"};`] : [n.title, tp, "// Choose on or off for this one."]
    }[b]; return by ? by() : [n.title, [], "// " + n.title];
  }
  let pre = "";
  const emit = (title, pins, code, d) => { rows.push([[title, pins], pre + code.split("\n").map(l => pad(d) + l).join("\n")]); pre = ""; }, shut = d => rows[rows.length - 1][1] += `\n${pad(d)}}`;
  /* index and number also have to differ from the inputs of the function */
  const free = (base, seen) => { if (TAKEN.has(base)) base = "one" + base[0].toUpperCase() + base.slice(1); let s = base, i = 2; while (inUse.has(s) || seen.some(x => named.get(x) && named.get(x).cs === s)) s = base + i++; return s; };
  function walk(id, d, via, seen) {
    while (id) {
      const n = node(id), b = kindOf(id), pins = via ? [["exec", via]] : []; via = "";
      if (seen.includes(id)) return emit("Back to " + n.title, pins, "// This wire goes back to an earlier node. Code would need a loop here.", d);
      if (rows.length > 60) return emit("And so on", pins, "// This event is long, so the rest is left out here.", d);
      seen = seen.concat(id);
      if (b === 'sequence') {
        emit('Sequence',pins.concat(n.outs.map(p=>['exec',p.label])), '// Run the connected paths in order.',d);
        for (const p of n.outs) if (next[id+'.'+p.id]) walk(next[id+'.'+p.id],d,'From '+p.label,seen);
        return;
      }
      if (b === "branch") {
        const c = val(n, "c"), t = next[id + ".t"], f = next[id + ".f"], flip = !t && f; pins.push(["bool", "Condition: " + (c ? c.ue : "nothing wired in")]);
        emit("Branch", pins, `if (${!c ? none.cs : flip ? "!" + wrap(c) : c.cs})\n{`, d);
        if (t) walk(t, d + 1, "From True", seen); if (t && f) { shut(d); pre = `${pad(d)}else\n${pad(d)}{\n`; } if (f) walk(f, d + 1, "From False", seen); shut(d); return;
      }
      if (b === "repeat" || b === "each") {
        if (b === "repeat") { const i = "ijkmnpqrstuvw"[seen.filter(x => kindOf(x) === "repeat").length - 1] || "count", a = amount(n); emit("For Loop", pins.concat([["int", "First Index: 1"], ["int", "Last Index: " + a.ue]]), `for (int ${i} = 0; ${i} < ${wrap(a)}; ${i}++)\n{`, d); }
        else {
          const l = val(n, "l") || none, t = n.ins.find(p => p.id === "l").type, e = ELEM[t], name = free(l.each ? prefabOf(g.cfg, l.each) : {int:"number", string:"word"}[e] || "item", seen), count = Object.values(src).includes(id + ".i") ? free("index", seen.flatMap(x => [x, x + ".i"])) : "";
          named.set(id, {cs:name, ue:"Array Element", whose:"the current " + (isOb(l.each) ? tag(l.each) : l.each || "item"), thing:l.each}); if (count) named.set(id + ".i", {cs:count, ue:"Array Index"});
          emit("For Each Loop", pins.concat([[t, "Array: " + l.ue]]), `${count ? `int ${count} = -1;\n` : ""}foreach (${CS_TYPE[e]} ${name} in ${l.cs})\n{${count ? `\n    ${count}++;` : ""}`, d);
        }
        if (next[id + ".body"]) walk(next[id + ".body"], d + 1, "From Loop Body", seen); shut(d); id = next[id + ".done"]; via = "From Completed"; continue;
      }
      if (b === "wait") {
        const a = amount(n, true); slow = true; emit("Delay", pins.concat([["float", `Duration: ${a.ue} seconds`]]), `yield return new WaitForSeconds(${a.cs});`, d); id = next[id + ".out"]; continue;
      }
      if (b === "glide") {
        const t = val(n, "t") || none, x = beside(n, "x"), y = beside(n, "y"), a = amount(n, true); slow = true; yours.add("GlideTo");
        emit("Move Component To", pins.concat([["ref", "Component: the root of " + t.ue], ["float", `Target Location: X ${x.ue}, Y ${y.ue}`], ["float", `Over Time: ${a.ue} seconds`]]), `yield return StartCoroutine(${ours("GlideTo")}(${t.cs}, new Vector3(${x.cs}, 0, ${y.cs}), ${a.cs}));`, d); id = next[id + ".out"]; via = "From Completed"; continue;
      }
      if (b === "ask") {
        const q = val(n, "n") || typedAs("string", textOf(n, r.ops)), [x, y] = ["a","b"].map(p => val(n, p) || typedAs("string", pinVal(n, p, r.ops))), one = next[id + ".r1"], two = next[id + ".r2"]; slow = true; yours.add("Ask");
        emit("Create Widget: the question", pins.concat([["string", "Question: " + q.ue], ["string", "First button: " + x.ue], ["string", "Second button: " + y.ue]]), `yield return StartCoroutine(${ours("Ask")}(${q.cs}, ${x.cs}, ${y.cs}));${one || two ? `\nif (${ours("answer")} == ${one ? 1 : 2})\n{` : ""}`, d);
        if (one) walk(one, d + 1, "From On Clicked, the first button", seen); if (one && two) { shut(d); pre = `${pad(d)}else\n${pad(d)}{\n`; } if (two) walk(two, d + 1, "From On Clicked, the second button", seen); if (one || two) shut(d); return;
      }
      if (b === "cool") {
        const a = amount(n, true), go = next[id + ".go"], no = next[id + ".no"]; let name = "nextTime" + (cools.length ? cools.length + 1 : ""); while (inUse.has(name)) name += "b"; cools.push(name); const T = name[0].toUpperCase() + name.slice(1);
        emit("Branch", pins.concat([["bool", `Condition: Get Game Time in Seconds \u2265 ${T}`], ["float", `From True, first set ${T} to Game Time + ${wrapU(a)}`]]), `if (Time.time >= ${name})\n{\n    ${name} = Time.time + ${wrap(a)};`, d);
        if (go) walk(go, d + 1, "From True", seen); if (no) { shut(d); pre = `${pad(d)}else\n${pad(d)}{\n`; walk(no, d + 1, "From False", seen); } shut(d); return;
      }
      if (b === "once") {
        const name = "done" + (onces.length ? "Once" + (onces.length + 1) : "Once"); onces.push(name); emit("Do Once", pins, `if (!${name})\n{\n    ${name} = true;`, d);
        if (next[id + ".out"]) walk(next[id + ".out"], d + 1, "From Completed", seen); shut(d); return;
      }
      if (/^switch:/.test(b)) {
        const v = g.cfg.vars.find(x => x.id === n.vid), at = keptAt(n, v); vars.add(v); emit("Switch on E_" + enumName(g.cfg, v), pins.concat([["enum", "Selection: " + at.ue]]), `switch (${at.cs})\n{`, d);
        n.outs.forEach(o => { const to = next[id + "." + o.id]; if (!to) return; pre = `${pad(d + 1)}case ${nameIn(v, o.id).cs}:\n`; walk(to, d + 2, "From " + o.label, seen); rows[rows.length - 1][1] += `\n${pad(d + 2)}break;`; });
        shut(d); return;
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
  const L = E ? {touch:"Player", foe:"Enemy", wall:"Wall"}[E.on] : ev === "ouch" ? "Shot" : ev === "shot" ? null : LABEL[ev], top = (slow ? "// At the top of the file: using System.Collections;\n" : "") + (uses.list || uses.linq || [...vars].some(v => isList(v.type)) ? "// At the top of the file: using System.Collections.Generic;\n" : "") + (uses.linq ? "// At the top of the file: using System.Linq;\n" : "") + (r.nodes.some(n => n.b === "goroom" || n.b === "room") || ev === "newroom" ? "// At the top of the file: using UnityEngine.SceneManagement;\n" : "") + (r.nodes.some(n => n.b === "bar") ? "// At the top of the file: using UnityEngine.UI;\n" : ""), type = slow ? "IEnumerator" : "void";
  const later = (note, name, rule, put, give) => `${top}${note}void ${name}(${put || ""})\n{${slow ? `\n    StartCoroutine(${rule}(${give || ""}));\n}\nIEnumerator ${rule}(${put || ""})\n{` : ""}`;
  const head = L ? [[[hard ? "Event Hit" : "Event ActorBeginOverlap", [["ref", hard ? "Other" : "Other Actor"]]], `${top}${type} ${hard ? "OnCollisionEnter(Collision" : "OnTriggerEnter(Collider"} touched)\n{`], [["Actor Has Tag, then Branch", [["string", "Tag: " + L]]], `    if (!touched${hard ? ".gameObject" : ""}.CompareTag("${L}"))\n        ${slow ? "yield break" : "return"};   // not the ${L.toLowerCase()}, so stop here`]]
    : {hear:() => [[["On Target Perception Updated (AI Perception, hearing)", E ? [["ref", "Instigator"]] : [["ref", "Enemy"], ["ref", "Instigator"]]], E ? later("// MakeNoise calls this when a noise is close enough\n", "OnHearNoise", "HearRule", "GameObject noiseFrom", "noiseFrom") : later("// Your Enemy script calls this from its own OnHearNoise function\n", "OnEnemyHears", "HearRule", "GameObject hearer, GameObject noiseFrom", "hearer, noiseFrom")]],
      other:() => [[[hard ? "Event Hit" : "Event ActorBeginOverlap", [["ref", hard ? "Other" : "Other Actor"]]], `${top}// This runs for anything with a collider, so check its tag if you need to\n${type} ${hard ? "OnCollisionEnter(Collision" : "OnTriggerEnter(Collider"} touched)\n{`]],
      hit:() => [[["Custom Event: Shot Hit", [["ref", "Shot"]]], later("// Your Shot script calls this when it touches this actor\n", "OnShotHit", "ShotRule", "GameObject hitShot", "hitShot")]], dead:() => [[["Custom Event: Out of HP", [["exec", "Execution out"]]], later("// Your Health script calls this when this actor reaches 0 HP\n", "OnOutOfHP", "EmptyRule")]],
      start:() => [[["Event BeginPlay", [["exec", "Execution out"]]], `${top}${type} Start()\n{`]], action:() => [[["Input Action: Jump", [["exec", "Started"]]], later("// Called by the Player Input component\n", "OnJump", "JumpRule")]], fire:() => [[["Input Action: Fire", [["exec", "Started"]]], later("// Called by the Player Input component\n", "OnFire", "FireRule")]],
      tick:() => [[["Set Timer by Event", [["float", "Time: 1.0 seconds"], ["bool", "Looping: true"]]], later("// Start this off once, in Start():\n// InvokeRepeating(\"EverySecond\", 1f, 1f);\n", "EverySecond", "SecondRule")]], frame:() => [[["Event Tick", [["float", "Delta Seconds"]]], later("", "Update", "FrameRule")]],
      shot:() => [[["Custom Event: Shot Hit", [["ref", "Enemy"], ["ref", "Shot"]]], later("// Your Shot script calls this when it touches an enemy\n", "OnShotHit", "ShotRule", "GameObject hitEnemy, GameObject hitShot", "hitEnemy, hitShot")]], defeat:() => [[["Custom Event: Enemy Defeated", [["ref", "Enemy"]]], later("// Your Health script calls this when an enemy reaches 0 HP\n", "OnEnemyDefeated", "DefeatRule", "GameObject lostEnemy", "lostEnemy")]],
      newroom:() => [[["Event BeginPlay, in the Level Blueprint", [["int", "Each level has its own"]]], later("// Add this once, in Start():\n// SceneManager.sceneLoaded += OnSceneLoaded;\n", "OnSceneLoaded", "RoomRule", "Scene scene, LoadSceneMode mode", "scene, mode")]],
      func:() => [...starters(g, ev, slow), [[`${mine.ev || slow ? "Custom Event" : "Function"}: ${mine.name}`, mine.ins.map(p => [p.type, "Input: " + p.name])], `${top}${objsOf(g.cfg).length ? "public " : ""}${type} ${fnName(g.cfg, ev)}(${mine.ins.map(p => `${CS_TYPE[p.type]} ${args[p.id]}`).join(", ")})\n{`]]}[isFn(ev) ? "func" : E ? {begin:"start"}[E.on] || E.on : ev]();
  if (sounds.size) head.unshift([["Your sounds", [...sounds].map(k => ["string", `${soundName(g.cfg, k)}: Sound Wave`])], [...sounds].map(k => `public AudioClip ${clip(k)};`).join("\n")]);
  if (fields.size) head.unshift([["Your references", [...fields.values()].map(x => x[0])], [...fields.values()].map(x => x[1]).join("\n")]);
  if (cools.length) head.unshift([["The cooldown keeps its own time", cools.map(k => ["float", `${k[0].toUpperCase() + k.slice(1)}: Float, default 0.0`])], cools.map(k => `float ${k} = 0f;`).join("\n")]);
  if (onces.length) head.unshift([["Do Once keeps its own memory", []], onces.map(k => `bool ${k} = false;`).join("\n")]);
  if (boxes.size) head.unshift([["Your trigger boxes", [...boxes].sort().map(b => ["ref", `Box ${b}: Box Collision`])], [...boxes].sort().map(b => `public Collider box${b};`).join("\n")]);
  const own = [...vars].filter(v => !!owner === !!v.each); if (own.length) head.unshift([["Your variables", own.map(v => [v.type, ueLine(v, refKind(g, v.id), g.cfg)])], own.map(v => csLine(v, refKind(g, v.id), g.cfg)).join("\n")]);
  const reach = main ? [[["Cast To BP_Player", [["ref", "Actor: Get Player Character"], ["ref", "As BP Player: score, variables and shared functions are kept there"]]], '    Game game = GameObject.FindWithTag("Player").GetComponent<Game>();']] : [];
  return {rows:[...head, ...reach, ...parts.values(), ...rows], yours:[...yours].sort(), slow, main};
}
/* The scripts and functions that a rule uses, folded away under its code. */
const helpersHtml = (names, S = scriptsOf(G().cfg)) => { const l = names.filter(n => has(S, n)); return l.length ? `<details class="helps"><summary>C# to go with it: ${esc(l.join(", "))}</summary>${l.map(n => `<h4>${esc(n)}</h4><p class="note">${IS_CLASS.test(S[n]) ? `A script of its own. Name the file ${esc(n)}.cs, and add it to the actor.` : n === "startColour" ? "Goes inside the same script as the event." : "Goes inside the script on the player, so every event can use it."}</p><pre><code>${esc(S[n])}</code></pre>`).join("")}</details>` : ""; };
const pairHtml = ([bp, code]) => `<div class="pair">${bpHtml(bp)}<pre><code>${esc(code)}</code></pre></div>`;
/* Fills the panel under the canvas, but only while it is open. */
function drawCode() {
  const box = $("#ruleCode"); if (!box || !box.open) return;
  const t = translate(G(), G().tab), names = t && t.yours, list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
  const known = scriptsOf(G().cfg), gives = names ? names.filter(n => has(known, n)) : [], made = names ? names.filter(n => !has(known, n)) : [], fn = isFn(G().tab), at = fn ? fnOf(G().cfg, G().tab).on : G().tab, on = (obEvent(at) || {on:at}).on, of = ownerOf(G().cfg, G().tab), own = of && className(G().cfg, of);
  $("#ruleRows").innerHTML = !t ? '<p class="note">Wire a node to ' + (fn && !isEv(fnOf(G().cfg, G().tab)) ? "the start of the function" : "the event") + ', and its code appears here.</p>'
    : `<p class="note">This is your ${fn && !isEv(fnOf(G().cfg, G().tab)) ? "function" : "event"}, in the order it runs. ${of ? `The C# would go in a script called ${esc(own)}, on the ${esc(own)} prefab.${t.main ? " It uses things that are kept on the player, such as the score, so it finds the player\'s script first and calls it game." : ""}` : "The C# would go in a script on the player."}${gives.length ? ` It also uses ${esc(list(gives))}, which Unity does not have. You can copy ${gives.length > 1 ? "them" : "it"} from below.` : ""}${made.length ? ` ${esc(list(made))} ${made.length > 1 ? "come" : "comes"} from another script of your own.` : ""}${["shot","defeat","hit","dead","hear"].includes(on) ? " Another script announces this event, as an event dispatcher does." : ""}${t.slow ? " If the event happens again during a Delay, Unity starts a second count, while the Delay node ignores it, here and in Unreal." : ""}${t.slow && fn ? " Whatever calls this event carries on without waiting for it." : ""}${["coin","enemy","medkit","key","exit","zone","ouch"].includes(on) || ["touch","foe"].includes(on) && !isHard(G().cfg, of) ? " A Unity script can hold only one OnTriggerEnter, so give each touch event its own script, or put the events together with one if for each tag." : ""}</p><div class="pair head"><div>Unreal Engine 5 Blueprint</div><div>Unity C#</div></div>${t.rows.map(x => pairHtml(x)).join("")}${helpersHtml(names)}<div class="bar"><button class="btn" id="copyCs">Copy the C#</button><span role="status" class="note" id="copyCsMsg"></span></div>`;
  if (t) $("#copyCs").onclick = async () => $("#copyCsMsg").textContent = await copyText(t.rows.map(x => x[1]).join("\n")) ? "Copied. Compare it with a script from your own project." : "Your browser blocked copying. Select the code and press Ctrl+C.";
}

/* ---------- Outfits: one for each level, and one each for the Bug lab, the test, the arcade and the mechanics. They change the look and nothing else. ---------- */
const HATS = [["cap","Baseball cap",0],["top","Top hat",1],["band","Headband",2],["cone","Traffic cone",3],["gem","Floating gem",4],["halo","Halo",5],["crate","Wooden crate",6],["prop","Propeller hat",7],["chef","Chef's hat",8],["race","Racing helmet",9],
  ["pirate","Pirate hat",10],["clock","Alarm clock",11],["knight","Knight's helmet",12],["cowboy","Cowboy hat",13],["rocket","Rocket",14],["viking","Viking helmet",15],["siren","Siren",16],["disk","Floating disk",17],
  ["ranger","Explorer's hat",18],["dice","Floating dice",19],["safe","Golden padlock",20],["sand","Hourglass",21],["mirror","Mirror ball",22],["aerial","Alien antennae",23],["flame","Flame",24],["goggles","Night goggles",25],["bomb","Cartoon bomb",26],["bubble","Speech bubble",27],
  ["sleuth","Detective hat","Fix the first seven bugs"],["wizard","Wizard hat","Finish the chapter 1 test"],["crown","Gold crown","Win five arcade games"],["gear","Golden cog","Build five mechanics in My Game"]]
  .map(([id, name, by]) => ({id, name, lv:typeof by === "number" ? by : null, how:typeof by === "number" ? `Solve level ${by + 1}` : by}));

