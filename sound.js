"use strict";
// Every sound, loop and tune, and when they play in the films (SFX, LOOPS, TUNES).
/* ---------- Sound ----------
   The page works out every sound as it plays it, so there are no sound files to load and it all works offline.
   Only a sound that a learner records or brings in is kept as samples (see cleanFile).
   A sound is a list of layers, and each layer is [wave, start pitch, end pitch, delay, length, loudness]. Pitch is in Hz and time is in seconds.
   The wave "n" is noise, like a hiss, and its two pitches say which part of the hiss is heard. */
const SFX = {
  coin:[["triangle",988,988,0,.07,.34],["triangle",1319,1319,.07,.24,.34],["sine",2637,2637,.07,.16,.08]],
  laser:[["sawtooth",1500,190,0,.17,.2],["sine",900,120,0,.15,.22]],
  hit:[["n",1700,300,0,.1,.7],["sine",210,55,0,.18,.6]],
  power:[["triangle",523,523,0,.12,.28],["triangle",659,659,.08,.12,.28],["triangle",784,784,.16,.12,.28],["triangle",1047,1047,.24,.32,.3]],
  door:[["n",420,900,0,.26,.5],["triangle",130,196,0,.16,.32],["sine",98,62,.24,.18,.55]],
  alarm:[["square",740,740,0,.13,.17],["square",554,554,.16,.13,.17],["square",740,740,.32,.13,.17],["square",554,554,.48,.13,.17]],
  low:[["sine",120,38,0,.34,.75],["n",200,80,0,.12,.4]],
  jump:[["sine",260,640,0,.17,.4],["triangle",260,640,0,.13,.12]],
  boom:[["n",900,70,0,.62,1.1],["sine",130,32,0,.5,.8],["n",3200,700,0,.08,.5]],
  whoosh:[["n",420,2600,0,.13,.55],["n",2600,360,.12,.2,.55]],
  step:[["n",620,240,0,.065,1.3],["sine",150,80,0,.07,.6]],
  heal:[["sine",523,528,0,.24,.26],["sine",659,664,.07,.24,.26],["sine",880,888,.14,.38,.26]],
  magic:[["sine",1175,1175,0,.2,.2],["sine",1480,1480,.06,.2,.2],["sine",1760,1760,.12,.2,.2],["sine",2349,2349,.18,.42,.2]],
  growl:[["sawtooth",92,58,0,.5,.26],["sawtooth",97,61,0,.5,.24],["n",320,150,0,.46,.42]],
  click:[["n",2800,1500,0,.035,1.2],["sine",820,520,0,.04,.45]],
  win:[["triangle",523,523,0,.16,.28],["triangle",659,659,.12,.16,.28],["triangle",784,784,.24,.16,.28],["triangle",1047,1047,.36,.55,.3],["sine",1319,1319,.36,.55,.14]],
  lose:[["triangle",392,392,0,.24,.3],["triangle",311,311,.2,.24,.3],["triangle",208,196,.4,.6,.34]],
  /* used by the page, the films and the levels, and not in the menus on the blocks */
  hurt:[["square",196,82,0,.2,.16],["n",900,260,0,.12,.55]], appear:[["sine",300,620,0,.15,.32],["n",1300,3000,0,.09,.22]], gone:[["sine",560,220,0,.14,.3],["n",1500,500,0,.09,.24]],
  tick:[["n",3400,2600,0,.02,.8],["sine",1300,1100,0,.025,.3]], key:[["n",1900,1100,0,.03,1.1],["sine",330,240,0,.045,.5]], signal:[["sine",523,523,0,.16,.26],["triangle",1046,1046,0,.07,.07]],
  right:[["triangle",659,659,0,.13,.3],["triangle",988,988,.1,.3,.3]], wrong:[["triangle",247,233,0,.17,.32],["triangle",196,185,.15,.27,.32]], error:[["square",165,156,0,.13,.15],["square",165,150,.18,.24,.15]],
  plug:[["n",2300,1200,0,.03,.6],["sine",392,588,.015,.09,.34]], unplug:[["sine",560,330,0,.08,.3],["n",1500,900,0,.03,.4]], gate:[["n",240,520,0,.62,.6],["triangle",78,116,0,.62,.32],["sine",92,60,.6,.16,.6]],
  wood:[["n",1100,300,0,.13,1.5],["triangle",260,120,0,.1,.6],["n",2400,900,.05,.09,.8]], tada:[["triangle",523,523,0,.14,.26],["triangle",659,659,.1,.14,.26],["triangle",784,784,.2,.14,.26],["triangle",1047,1047,.3,.5,.28]],
  buzz:[["sawtooth",110,110,0,.34,.14],["sawtooth",112.5,112.5,0,.34,.14],["n",900,900,0,.3,.16]], what:[["triangle",330,330,0,.1,.3],["triangle",415,622,.12,.2,.3]], room:[["n",300,1500,0,.34,.45],["sine",196,392,.04,.3,.28]]
};
let audio = null, desk = null, noSound = false;
const hissBox = new WeakMap();
/* One second of noise, made once for each place that sound is written to. */
function hissOf(ctx) {
  let b = hissBox.get(ctx); if (b) return b; b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = b.getChannelData(0); let q = 1;
  for (let i = 0; i < d.length; i++) { q = q * 16807 % 2147483647; d[i] = q / 1073741824 - 1; } hissBox.set(ctx, b); return b;
}
/* The speakers, or null while sound is switched off. A browser only lets a page make a sound once somebody has clicked or pressed a key. */
function speakers() {
  if (S.mute || noSound) return null;
  try {
    if (!audio) { audio = new (window.AudioContext || window.webkitAudioContext)(); desk = audio.createDynamicsCompressor(); desk.threshold.value = -16; desk.ratio.value = 6; const g = audio.createGain(); g.gain.value = .5; desk.connect(g).connect(audio.destination); }
    if (audio.state === "suspended") audio.resume(); return audio;
  } catch (e) { noSound = true; return null; }
}
const clipBox = new WeakMap(), clipBuffer = (ctx, d) => { let b = clipBox.get(d); if (!b) { b = ctx.createBuffer(1, Math.max(1, d.length), FILE_RATE); b.getChannelData(0).set(d); clipBox.set(d, b); } return b; };   // a recorded sound, ready for the speakers
/* Writes one sound into ctx, starting at the time t. rate: 2 is twice as high. loud: 1 is as written. */
function ring(ctx, out, layers, t, rate, loud) {
  layers.forEach(([wave, f0, f1, wait, len, v]) => {
    if (wave === "file") { const g = ctx.createGain(), src = ctx.createBufferSource(); src.buffer = clipBuffer(ctx, f0); src.playbackRate.value = f1 * rate; g.gain.value = v * loud; src.connect(g).connect(out); src.start(t + wait); src.onended = () => g.disconnect(); return; }
    const g = ctx.createGain(), a = t + wait, b = a + len, hz = f => Math.max(20, Math.min(16000, f * rate)); let src, last;
    if (wave === "n") { src = ctx.createBufferSource(); src.buffer = hissOf(ctx); src.loop = true; last = ctx.createBiquadFilter(); last.type = "bandpass"; last.Q.value = .9; last.frequency.setValueAtTime(hz(f0), a); last.frequency.exponentialRampToValueAtTime(hz(f1), b); src.connect(last); }
    else { src = last = ctx.createOscillator(); src.type = wave; src.frequency.setValueAtTime(hz(f0), a); src.frequency.exponentialRampToValueAtTime(hz(f1), b); }
    const top = Math.max(.0002, v * loud); g.gain.setValueAtTime(.0001, a); g.gain.exponentialRampToValueAtTime(top, a + Math.min(.008, len / 4)); if (len > .1) g.gain.setValueAtTime(top, a + len * .35); g.gain.exponentialRampToValueAtTime(.0001, b);
    last.connect(g).connect(out); src.start(a); src.stop(b + .02); src.onended = () => g.disconnect();
  });
}
/* A sound that a learner made, as layers. */
const ownLayers = s => s.wave === "file" ? [["file", samplesOf(s), s.rate, 0, fileSecs(s), s.vol]] : Array.from({length:s.times}, (_, i) => [s.wave, s.from, s.to, i * (s.len + .04), s.len, s.wave === "n" ? 1.3 : s.wave === "sine" || s.wave === "triangle" ? .4 : .26]);
const layersOf = (name, cfg) => { const own = soundsOf(cfg).find(s => s.id === name); return own ? ownLayers(own) : has(SFX, name) ? SFX[name] : null; };
/* Plays a sound by name, such as sfx("coin"). pan: \u22121 is left and 1 is right. wait: seconds from now. cfg: the game whose own sounds may be meant. */
function sfx(name, {rate = 1, loud = 1, pan = 0, wait = 0, cfg} = {}) {
  const l = layersOf(name, cfg); if (!l || loud < .01) return; const ctx = speakers(); if (!ctx) return;
  try { let out = desk; if (pan && ctx.createStereoPanner) { out = ctx.createStereoPanner(); out.pan.value = Math.max(-1, Math.min(1, pan)); out.connect(desk); } ring(ctx, out, l, ctx.currentTime + .004 + wait, rate, loud); } catch (e) { noSound = true; }
}
/* Every Sound button on the page shows the same setting. */
const drawMute = () => $$("[data-snd]").forEach(b => b.setAttribute("aria-pressed", !S.mute));
addEventListener("click", e => { const b = e.target.closest && e.target.closest("[data-snd]"); if (!b) return; S.mute = !S.mute; save(); drawMute(); if (S.mute) quietAll(); else sfx("right"); });
const sndBtn = id => `<button class="btn" ${id ? `id="${id}"` : ""} data-snd aria-pressed="${!S.mute}">Sound</button>`;

/* ---- sounds that go on until they are told to stop ----
   Each one is worked out once as a short piece that joins up with its own start. */
const LOOPS = {
  engine:[1, (t, n) => { let v = 0; for (let k = 1; k < 9; k++) v += Math.sin(6.28318 * 46 * k * t) / k; return v * .36 * (.7 + .3 * Math.sin(6.28318 * 23 * t)) + n(.12) * .2; }],
  fire:[2, (t, n) => n(.05) * .22 + (Math.sin(t * 6.28318 * 3) * Math.sin(t * 6.28318 * 7.5) > .55 ? n(.6) * .26 : 0)],
  heart:[1, t => { const b = q => q < 0 || q > .22 ? 0 : Math.sin(6.28318 * (62 - 90 * q) * q) * Math.sin(Math.PI * q / .22); return (b(t - .05) + b(t - .33) * .75) * .7; }],
  wind:[4, (t, n) => n(.035 + .03 * Math.sin(t * 6.28318 / 4)) * (.75 + .25 * Math.sin(t * 6.28318 / 2)) * .65],
  hum:[1, t => .2 * Math.sin(6.28318 * 100 * t) + .12 * Math.sin(6.28318 * 200 * t) + .06 * Math.sin(6.28318 * 301 * t) + .05 * Math.sin(6.28318 * 400 * t)],
  clock:[1, (t, n) => { const c = q => q < 0 || q > .03 ? 0 : (n(.8) * .5 + Math.sin(6.28318 * 1500 * q) * .35) * (1 - q / .03); return c(t - .02) + c(t - .52) * .6; }]
};
const loopBox = {}; let loopsOn = new Map();
function loopBuffer(ctx, kind) {
  if (loopBox[kind]) return loopBox[kind]; const [secs, at] = LOOPS[kind], r = ctx.sampleRate, len = Math.round(secs * r), b = ctx.createBuffer(1, len, r), d = b.getChannelData(0), hiss = hissOf(ctx).getChannelData(0); let low = 0, i = 0;
  const n = q => { low += (hiss[i % hiss.length] - low) * q; return low * Math.min(6, 1 / Math.sqrt(q)); };
  for (let lap = 0; lap < 2; lap++) for (i = 0; i < len; i++) d[i] = Math.max(-1, Math.min(1, at(i / r, n)));   // the second lap starts where the first one ended, so the join cannot be heard
  return loopBox[kind] = b;
}
/* How loud something is at the player's ears, from 1 beside them to 0 at 9 squares, and which side it is on. */
const earsOf = (w, x, y) => { const p = w.player, d = Math.hypot(x - p.x, y - p.y) / SQ; return {loud:Math.max(0, 1 - Math.max(0, d - 1) / 8) ** 1.6, pan:Math.max(-.8, Math.min(.8, (x - p.x) / (6 * SQ)))}; };
/* Called on every frame of a game. Starts, moves and stops the looping sounds, so that they follow the objects they belong to. */
function playLoops(w) {
  const want = w && !S.mute ? [w.player, ...w.things].filter(t => t.loop && has(LOOPS, t.loop)) : [];
  loopsOn.forEach((l, t) => { if (want.includes(t) && l.kind === t.loop) return; try { l.g.gain.setTargetAtTime(0, audio.currentTime, .04); l.src.stop(audio.currentTime + .25); } catch (e) { } loopsOn.delete(t); });
  if (!want.length) return; const ctx = speakers(); if (!ctx) return;
  want.map(t => [t, earsOf(w, t.x, t.y)]).sort((a, b) => b[1].loud - a[1].loud).forEach(([t, e], i) => {
    let l = loopsOn.get(t); if (!l) { if (loopsOn.size >= 8) return; const src = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null; src.buffer = loopBuffer(ctx, t.loop); src.loop = true; g.gain.value = 0; if (p) src.connect(g).connect(p).connect(desk); else src.connect(g).connect(desk); src.start(); l = {kind:t.loop, src, g, p}; loopsOn.set(t, l); }
    l.g.gain.setTargetAtTime(e.loud * .5 / (1 + i * .5), ctx.currentTime, .06); if (l.p) l.p.pan.setTargetAtTime(e.pan, ctx.currentTime, .06);
  });
}

/* ---- music ----
   Each tune is four bars of 16 steps, written as steps up from a low A. null is a rest. chords holds the notes of the chord in each bar, and drums says where the
   beats go: k is a kick, s a snare and h a hat. The page plays them as notes. */
const O = null, TUNES = {
  calm:{bpm:84, wave:"triangle", lead:[12,O,16,O,19,O,16,O,17,O,21,O,19,O,16,O, 14,O,17,O,21,O,17,O,19,O,16,O,12,O,O,O, 12,O,16,O,19,O,24,O,23,O,19,O,21,O,O,O, 17,O,16,O,14,O,16,O,12,O,O,O,O,O,O,O], chords:[[0,4,7],[5,9,12],[-3,0,4],[-5,-1,2]], bass:[0,O,O,O,O,O,O,O,0,O,O,O,O,O,O,O], drums:"----------------"},
  action:{bpm:132, wave:"square", lead:[12,12,O,15,O,12,19,O,12,12,O,17,O,15,12,10, 12,12,O,15,O,12,19,O,22,O,19,O,17,15,12,O, 8,8,O,12,O,8,15,O,10,10,O,14,O,10,17,O, 12,O,15,O,19,O,24,O,22,O,19,17,15,O,14,O], chords:[[0,3,7],[0,3,7],[-4,0,3],[-2,2,5]], bass:[0,O,0,O,0,O,0,0,0,O,0,O,0,O,0,O], drums:"k-h-s-h-k-k-s-hh"},
  spooky:{bpm:70, wave:"sine", lead:[12,O,O,13,O,O,18,O,O,17,O,O,13,O,O,O, 12,O,O,O,15,O,O,O,18,O,O,O,O,O,O,O, 24,O,O,23,O,O,18,O,O,17,O,O,O,O,O,O, 13,O,O,12,O,O,O,O,6,O,O,O,O,O,O,O], chords:[[0,3,6],[0,3,6],[1,4,7],[-1,2,5]], bass:[0,O,O,O,O,O,O,O,O,O,O,O,O,O,O,O], drums:"k---------k-----"},
  boss:{bpm:150, wave:"sawtooth", lead:[0,O,0,12,O,0,10,O,0,O,0,8,O,7,3,O, 0,O,0,12,O,0,15,O,12,O,10,8,O,7,8,O, 5,O,5,17,O,5,15,O,5,O,5,13,O,12,8,O, 7,O,7,19,O,7,18,O,19,O,18,15,O,14,11,O], chords:[[0,3,7],[0,3,7],[5,8,12],[7,11,14]], bass:[-12,-12,O,-12,-12,O,-12,O,-12,-12,O,-12,O,-12,-12,O], drums:"k-hhs-h-kkhhs-hs"},
  chase:{bpm:168, wave:"square", lead:[7,O,8,O,7,O,3,O,7,O,8,O,10,O,8,7, 7,O,8,O,7,O,3,O,12,O,10,O,8,O,7,O, 5,O,7,O,8,O,5,O,8,O,10,O,12,O,8,O, 7,O,7,8,O,7,8,O,11,O,11,12,O,14,O,O], chords:[[0,3,7],[0,3,7],[-4,0,3],[-5,-1,2]], bass:[0,O,12,O,0,O,12,O,0,O,12,O,0,O,12,O], drums:"k-s-k-s-k-s-kks-"},
  puzzle:{bpm:104, wave:"triangle", lead:[12,O,O,19,O,O,16,O,O,14,O,O,12,O,O,O, 11,O,O,19,O,O,16,O,O,14,O,O,11,O,O,O, 9,O,O,16,O,O,12,O,O,11,O,O,9,O,O,O, 9,O,11,O,12,O,14,O,16,O,O,O,O,O,O,O], chords:[[0,4,7],[-1,4,7],[-3,0,4],[-7,-3,0]], bass:[0,O,O,O,O,O,7,O,O,O,O,O,0,O,O,O], drums:"--h---h---h---h-"}
};
/* The learner's own tune, in the same form. Its steps are places on a scale that always sounds right, from 0 at the bottom to 7 at the top. */
const SCALE = [0,2,4,7,9,12,14,16], NOTES = ["C","D","E","G","A","high C","high D","high E"], ownTune = t => ({bpm:t.bpm, wave:t.wave, lead:t.notes.map(n => n == null ? null : SCALE[n] + 3), chords:null, bass:t.bass ? t.notes.map((n, i) => i % 4 ? null : 3) : null, drums:t.beat ? "k-h-s-h-k-h-s-h-" : ""});
let tuneOn = null, tuneAt = 0, tuneStep = 0;
/* Call it on every frame. It writes the next notes a moment before they are due. rate and loud belong to the game. own is the learner's tune, for the name "mine". */
function playTune(name, rate, loud = 1, own) {
  const t = tuneKeys.includes(name) ? own && ownTune(own) : has(TUNES, name || "") ? TUNES[name] : null; if (S.mute || !t) { tuneOn = null; return; } const ctx = speakers(); if (!ctx) return;
  try {
    if (tuneOn !== name) { tuneOn = name; tuneStep = 0; tuneAt = ctx.currentTime + .06; } const len = 15 / t.bpm / Math.max(.3, rate || 1); if (tuneAt < ctx.currentTime) tuneAt = ctx.currentTime + .03;
    for (; tuneAt < ctx.currentTime + .16; tuneAt += len, tuneStep++) if (loud > .01) tuneNotes(ctx, desk, t, tuneStep, tuneAt, len, loud);
  } catch (e) { tuneOn = null; }
}
/* Everything that sounds on one step of a tune. */
function tuneNotes(ctx, out, t, step, at, len, loud) {
  const i = step % 16, bar = Math.floor(step / 16) % 4, chord = t.chords && t.chords[bar], soft = t.wave === "sine" || t.wave === "triangle";
  loud *= .55;   // music stays under the sounds that tell the player something
  const note = (n, wave, v, long) => { if (n != null) { const f = 110 * 2 ** (n / 12); ring(ctx, out, [[wave, f, f, 0, long, v]], at, 1, loud); } };
  note(t.lead[step % t.lead.length] == null ? null : t.lead[step % t.lead.length] + 12, t.wave, soft ? .13 : .05, len * 1.7); if (t.bass) note(t.bass[i] == null ? null : t.bass[i] - 12 + (chord ? chord[0] : 0) + (t.bass[i] < 0 ? 12 : 0), "triangle", .2, len * 1.9);
  if (chord && i % 8 === 0) chord.forEach(n => note(n + 12, "sine", .045, len * 7.5));
  const d = (t.drums || "")[i]; if (d === "k") ring(ctx, out, [["sine", 125, 45, 0, .12, .34]], at, 1, loud); else if (d === "s") ring(ctx, out, [["n", 1700, 1300, 0, .09, .26]], at, 1, loud); else if (d === "h") ring(ctx, out, [["n", 7600, 7600, 0, .03, .14]], at, 1, loud);
}
let besideEl = null;   // what a lesson is playing music beside
function quietAll() { tuneOn = null; besideEl = null; playLoops(null); }
/* Plays the tune that get() names, for as long as el is on the screen. Calling it again stops the music. */
function tuneBeside(el, get) {
  if (besideEl === el) return quietAll(); quietAll(); if (S.mute) return; besideEl = el;
  const step = () => { if (besideEl !== el) return; if (S.mute || !el.getClientRects().length) return quietAll(); playTune(get(), 1, .8); requestAnimationFrame(step); }; step();
}

/* ---- sound for the films ----
   CUES says what is heard in each film, as [seconds, sound, extra]. to and every repeat it, which is how footsteps are made. "tune:calm" starts some music, and "tune:" stops it. */
const cueBox = {};
const cuesOf = k => cueBox[k] = cueBox[k] || (CUES[k] || []).flatMap(([t, n, o]) => o && o.to ? Array.from({length:Math.floor((o.to - t) / o.every + .01) + 1}, (_, i) => [t + i * o.every, n, {...o, rate:(o.rate || 1) * (n === "step" && i % 2 ? .88 : 1) * (1 + (o.rise || 0) * i)}]) : [[t, n, o]]).sort((a, b) => a[0] - b[0]);
/* Plays what falls between two moments of a film. A jump, such as dragging the bar, plays nothing. */
function playCues(k, from, to) {
  const l = cuesOf(k); if (to > from && to - from < .6) l.forEach(([t, n, o]) => { if (t >= from && t < to && !n.startsWith("tune:")) sfx(n, o); });
  const m = l.filter(c => c[1].startsWith("tune:") && c[0] <= to).pop(); if (m || tuneOn) playTune(m ? m[1].slice(5) : null, 1, .7);
}

