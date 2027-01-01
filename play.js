"use strict";
// Drawing and playing the game, the tests, the summary and the lecturer controls.
/* ---------- 3D view: a small WebGL renderer, so the game needs no library ----------
   Everything is built from code: Shape collects triangles, models() makes each figure, draw() shows one frame.
   The game itself stays flat. x runs across, the game's y becomes depth, and height is only used for jumping. */
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), glow = c => Object.assign(c.slice(), {glow:true});
const vec = {sub:(a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross:(a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot:(a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit:a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }};
class Shape {
  constructor() { this.d = []; this.at = p => p; }
  tri(a, b, c, col, mid) {   // mid: a point inside the solid, so the face can be turned outwards
    [a, b, c] = [a, b, c].map(this.at); let n = vec.unit(vec.cross(vec.sub(b, a), vec.sub(c, a)));
    if (mid && vec.dot(n, vec.sub(a, this.at(mid))) < 0) n = n.map(v => -v);
    if (col.glow) n = [0, 0, 0]; else if (col.shiny) n = n.map(v => v * 2);   // a face with no normal is not shaded, and a long one shines
    [a, b, c].forEach(p => this.d.push(p[0], p[1], p[2], n[0], n[1], n[2], col[0], col[1], col[2]));
  }
  quad(a, b, c, d, col, mid) { this.tri(a, b, c, col, mid); this.tri(a, c, d, col, mid); }
  box(x, y, z, w, h, d, col, turn) {   // x, z: centre. y: bottom
    const s = Math.sin(turn || 0), k = Math.cos(turn || 0), p = (i, j, l) => { const a = i * w / 2, b = l * d / 2; return [x + a * k + b * s, y + (j + 1) * h / 2, z - a * s + b * k]; }, m = [x, y + h / 2, z];
    [[0, 1, 2], [1, 0, 2], [2, 0, 1]].forEach(([u, v, w2]) => [-1, 1].forEach(e => { const q = (a, b) => { const r = []; r[u] = e; r[v] = a; r[w2] = b; return p(...r); }; this.quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), col, m); }));
  }
  turned(rows, n, col, x = 0, z = 0) {   // rows of [height, radius] from the bottom up, spun round
    for (let i = 1; i < rows.length; i++) for (let j = 0; j < n; j++) {
      const p = ([y, r], k) => [x + Math.cos(k / n * 6.2832) * r, y, z + Math.sin(k / n * 6.2832) * r], a = p(rows[i - 1], j), b = p(rows[i], j), c = p(rows[i], j + 1), d = p(rows[i - 1], j + 1);
      if (rows[i][1]) this.tri(a, b, c, col); else this.tri(a, b, d, col); if (rows[i - 1][1] && rows[i][1]) this.tri(a, c, d, col);
    }
  }
  spike(from, dir, len, r, col) {
    dir = vec.unit(dir); const u = vec.unit(vec.cross(dir, Math.abs(dir[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), v = vec.cross(dir, u), tip = from.map((c, i) => c + dir[i] * len), mid = from.map((c, i) => c + dir[i] * len * .2);
    const p = k => from.map((c, i) => c + (u[i] * Math.cos(k * 1.2566) + v[i] * Math.sin(k * 1.2566)) * r);
    for (let k = 0; k < 5; k++) this.tri(p(k), p(k + 1), tip, col, mid);
  }
}
const ball = (y, r, n = 5) => Array.from({length:n + 1}, (_, i) => [y - Math.cos(i / n * Math.PI) * r, i % n ? Math.sin(i / n * Math.PI) * r : 0]);

function models(k, arena = ARENA) {
  const c = Object.fromEntries(["bg","grid","ink","player","eye","enemy","coin","sky","land","wall"].map(n => [n, finish(rgb(k[n]), k.fx && k.fx[n])])), white = [1, 1, 1], out = {}, make = (n, f) => { const s = new Shape(); f(s); out[n] = s.d; }, lift = (a, t) => blend(a, white, t), dim = (a, t) => blend(a, [0, 0, 0], t);
  const suit = Math.max(...c.player) < .35 ? lift(c.player, .22) : c.player, pack = c.enemy;
  make("body", s => {
    s.turned([[9, 0], [9, 8], [12, 10.5], [22, 10.5], [28, 9.5], [33, 6], [35, 0]], 10, suit);
    s.box(0, 21, 8.4, 14, 7, 5, dim(c.eye, .82)); [-3.2, 3.2].forEach(x => s.box(x, 23, 10.6, 2.4, 3.2, 1, glow(lift(c.coin, .35))));
    s.box(0, 13, -10, 11, 11, 6, pack); s.box(0, 15.5, 10, 6, 3, 1.4, c.coin);
  });
  make("aerial", s => { s.box(0, 34, 0, 1.4, 6, 1.4, dim(suit, .3)); s.turned(ball(41.500, 2.6, 4), 6, glow(c.coin)); });
  /* Outfits. The head is round, from height 28 to 35, and the visor ends at 28. */
  const dome = (s, col) => s.turned([[28.2, 10.1], [32, 9.6], [35.5, 6.6], [37.5, 0]], 10, col);
  make("hat-cap", s => { dome(s, c.enemy); s.box(0, 28.2, 12, 13, 1.6, 10, dim(c.enemy, .3)); s.box(0, 37, 0, 2.4, 1.6, 2.4, c.coin); });
  make("hat-top", s => { const p = [.36, .22, .56]; s.turned([[28.4, 0], [28.4, 14.5], [30.2, 14.5], [30.2, 0]], 14, p); s.turned([[30, 8.8], [47, 10], [47, 0]], 14, p); s.turned([[30.2, 9.4], [34, 9.7], [34, 0]], 14, c.coin); });
  make("hat-band", s => { s.turned([[28.4, 10.4], [32, 9.8], [32, 0]], 10, [.86, .16, .2]); s.box(0, 28.6, 10, 6, 4, 1.4, c.coin); s.box(3, 20, -12, 3.4, 10, 1.6, [.86, .16, .2], .3); s.box(-3, 17, -12, 3.4, 13, 1.6, [.7, .1, .15], -.3); });
  make("hat-cone", s => { const o = [1, .45, .1]; s.box(0, 28.4, 0, 23, 2.4, 23, o); s.turned([[30.6, 8.6], [50, 1.8], [50, 0]], 12, o); s.turned([[36, 7], [41, 5.3], [41, 0]], 12, white); });
  make("hat-gem", s => { const g = [.25, .88, .8]; s.turned([[39, 0], [48, 8], [52, 5.2], [52, 0]], 6, g); });
  make("hat-halo", s => { s.turned([[43, 8.6], [44.6, 11], [46.2, 8.6], [44.6, 7], [43, 8.6]], 18, glow([1, .86, .35])); });
  make("hat-crate", s => { const w = [.74, .5, .27]; s.box(0, 28.6, 0, 18.4, 16, 18.4, w); [28.6, 41.8].forEach(y => s.box(0, y, 0, 20, 3, 20, dim(w, .28))); [-1, 1].forEach(e => [-1, 1].forEach(f => s.box(e * 8.6, 28.6, f * 8.6, 2.8, 16, 2.8, dim(w, .28)))); });
  make("hat-prop", s => { dome(s, [.2, .45, .95]); s.turned([[28, 10.6], [30, 10.4], [30, 0]], 10, c.coin); s.box(0, 37, 0, 1.6, 5, 1.6, dim(c.grid, .3)); });
  make("blade", s => { s.box(0, 41, 0, 26, 1.2, 4.4, [.93, .2, .25]); s.box(0, 40.4, 0, 3.4, 2.6, 3.4, c.coin); });
  make("hat-chef", s => { const w = [.96, .96, .98]; s.turned([[28.2, 10.2], [36, 9.8], [36, 0]], 14, dim(w, .1)); s.turned([[35.6, 9.4], [40, 14], [46, 13.4], [50, 8], [51, 0]], 12, w); });
  make("hat-race", s => { const r = [.88, .14, .16]; s.turned([[20, 11.4], [28, 12], [34, 9.8], [38, 5.4], [39.4, 0]], 14, r); s.box(0, 21.4, 10.4, 17, 6.4, 4.4, [.1, .13, .2]); s.box(0, 34, 0, 4.4, 5.8, 17, white); });
  make("hat-pirate", s => { const k = [.13, .14, .2]; s.at = ([x, y, z]) => [-z, y, x]; s.turned([[28, 9.6], [28.6, 17], [38, 19], [38, 17]], 3, k); s.turned([[37.4, 18.6], [39, 19.4], [39, 16.8]], 3, c.coin); s.at = p => p; s.turned([[28.4, 10], [38, 8.6], [42, 5], [43, 0]], 14, k); [[0, 33, 6, 5.4], [0, 30.6, 3.4, 2.6]].forEach(([x, y, w, h]) => s.box(x, y, 11.6, w, h, 1.6, white)); [-1, 1].forEach(e => s.box(e * 1.5, 34.4, 12.6, 1.5, 1.9, .6, k)); });
  make("hat-clock", s => { const low = ([x, y, z]) => [x * .8, 28 + (y - 28) * .78, z * .8]; s.at = low; const r = [.9, .24, .24], m = [.72, .75, .8]; s.box(0, 27.6, 0, 9, 3, 6, m); s.at = ([x, y, z]) => low([x, 40 + z, y - 36]); s.turned([[32, 0], [32, 10.4], [40, 10.4], [40, 0]], 18, r); s.turned([[40, 8.6], [40.6, 8.6], [40.6, 0]], 18, white); s.at = low; s.box(0, 39.4, 5, 1.4, 6.6, .8, [.12, .14, .2]); s.box(2.4, 39.4, 5, 5, 1.4, .8, [.12, .14, .2]); [-1, 1].forEach(e => { s.box(e * 6, 48, 0, 5.6, 4.6, 5.6, c.coin, e * .5); s.box(e * 6, 27.4, 0, 2.4, 5, 2.4, m); }); s.box(0, 50, 0, 2, 4.4, 2, m); });
  make("hat-knight", s => { const m = [.68, .73, .8], n = dim(m, .35); s.turned([[17, 12], [28, 12.4], [35, 9.6], [38.6, 4.6], [39.4, 0]], 14, m); s.box(0, 22.4, 11, 16, 2.4, 3.4, [.08, .09, .14]); [-1, 0, 1].forEach(e => s.box(e * 4.6, 18.6, 11.4, 1.3, 2.6, 2, [.08, .09, .14])); s.box(0, 17, 12.2, 1.6, 17, 1.8, n); s.box(0, 38, -1, 2.4, 9, 11, [.86, .18, .22]); s.box(0, 36, -8, 2.4, 9, 6, [.7, .12, .17]); });
  make("hat-cowboy", s => { const t = [.62, .4, .2]; s.turned([[28, 0], [28, 13], [30.4, 17.6], [31.4, 17.4], [29.6, 12.6], [29.6, 0]], 16, t); s.turned([[29.6, 9.8], [40, 8.2], [42.6, 6.4], [40.8, 3], [40.6, 0]], 14, t); s.turned([[29.8, 10.2], [32.6, 9.9], [32.6, 0]], 14, dim(t, .5)); s.box(0, 29.8, 10, 3.4, 3, 1.4, c.coin); });
  make("hat-rocket", s => { s.at = ([x, y, z]) => [x * .8, 28 + (y - 28) * .74, z * .8]; const r = [.9, .24, .24]; s.turned([[33, 3.6], [36, 6], [50, 6], [56, 3.6], [61, 0]], 14, white); s.turned([[53, 5], [56, 3.7], [61, .2], [61, 0]], 14, r); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.2832 + Math.PI / 2; s.box(Math.cos(a) * 7.4, 32, Math.sin(a) * 7.4, 5.4, 8, 1.6, r, -a); } s.box(0, 44, 5.8, 4.4, 4.4, 1.2, [.3, .72, .95]); s.turned([[27.6, 0], [30, 2.6], [33, 3.2], [33, 0]], 8, glow([1, .7, .2])); });
  make("hat-viking", s => { const m = [.62, .66, .72], h = [.95, .92, .82]; s.turned([[27, 10.8], [33, 9.8], [37.6, 5.4], [39, 0]], 14, m); s.turned([[27, 11.2], [30, 11.2], [30, 0]], 14, c.coin); s.box(0, 21, 11, 2.6, 8, 1.6, c.coin); [-1, 1].forEach(e => { s.spike([e * 9, 31, 0], [e, .25, 0], 12, 3.4, h); s.spike([e * 17, 33, 0], [e * .32, 1, 0], 12, 3, h); }); });
  make("hat-siren", s => { const r = glow([1, .25, .25]); s.turned([[28, 10.4], [31.6, 10.4], [31.6, 0]], 14, [.24, .27, .34]); s.turned([[31.6, 7.6], [40, 7.2], [44, 4], [45, 0]], 14, r); [-1, 1].forEach(e => s.spike([e * 8, 38, 0], [e, .12, 0], 15, 3.6, glow([1, .62, .5]))); });
  make("hat-disk", s => { s.at = ([x, y, z]) => [x * .8, 33 + (y - 37) * .8, z * .8]; const b = [.2, .4, .85]; s.box(0, 37, 0, 19, 19, 3.6, b); s.box(0, 49, 1.2, 11, 7, 2.6, [.75, .78, .84]); s.box(2.6, 50, 2.4, 2.4, 5, .8, b); s.box(0, 38, 1.6, 13.4, 8.6, 1, white); [40.4, 43].forEach(y => s.box(0, y, 2, 9.6, 1, .8, [.6, .64, .72])); });
  make("hat-ranger", s => { const t = [.8, .7, .48]; s.turned([[28, 0], [27.4, 15.4], [28.8, 15.6], [29.8, 11], [29.8, 0]], 16, t); s.turned([[29.4, 10.2], [35, 9.4], [38.6, 6], [39.6, 0]], 14, t); s.turned([[29.6, 10.6], [32, 10.3], [32, 0]], 14, [.3, .42, .22]); s.box(0, 39.2, 0, 2.6, 1.6, 2.6, dim(t, .3)); });
  make("hat-dice", s => { const k = [.12, .14, .2]; s.box(0, 33, 0, 15, 15, 15, [.95, .95, .97]); [[-4, 44.4], [0, 39.8], [4, 35.2]].forEach(([x, y]) => s.box(x, y - .4, 7.4, 2.8, 2.8, .8, k)); [[-3.6, 3.6], [3.6, -3.6]].forEach(([x, z]) => s.box(x, 47.7, z, 2.8, .8, 2.8, k)); s.box(7.4, 39.2, 0, .8, 2.8, 2.8, k); });
  make("hat-safe", s => { s.box(0, 32, 0, 16, 12, 8, c.coin); const m = [.7, .74, .8]; [-1, 1].forEach(e => s.box(e * 5, 44, 0, 2.6, 7, 2.6, m)); s.box(0, 50, 0, 12.6, 2.8, 2.6, m); s.box(0, 36.6, 4, 3, 4, .8, [.14, .15, .2]); s.box(0, 34.6, 4, 1.6, 3, .8, [.14, .15, .2]); });
  make("hat-sand", s => { const w = [.6, .4, .22]; s.turned([[30, 0], [30, 8], [32, 8], [32, 0]], 14, w); s.turned([[52, 0], [52, 8], [54, 8], [54, 0]], 14, w); s.turned([[32, 6.4], [36, 6], [42, 1.2], [48, 6], [52, 6.4]], 12, [.72, .88, .95]); s.turned([[32, 6.6], [36, 5.2], [39, 0]], 12, c.coin); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.2832; s.box(Math.cos(a) * 7, 32, Math.sin(a) * 7, 1.2, 20, 1.2, w); } });
  make("hat-mirror", s => { s.turned([[30, 0], [31.2, 5], [34, 8.4], [38, 9.8], [42, 8.4], [44.8, 5], [46, 0]], 9, [.78, .84, .95]); s.box(0, 45.6, 0, 2, 5, 2, [.5, .54, .62]); });
  make("hat-aerial", s => { const g = [.35, .8, .4]; s.turned([[28.2, 10.4], [30.4, 10.2], [30.4, 0]], 12, dim(g, .3)); [-1, 1].forEach(e => { s.spike([e * 5, 29.6, 0], [e * .42, 1, 0], 17, 1.5, g); s.at = ([x, y, z]) => [x + e * 12, y, z]; s.turned([[44, 0], [45.4, 2.8], [48, 3.4], [50.6, 2.8], [52, 0]], 8, glow([1, .55, .8])); s.at = p => p; }); });
  make("hat-flame", s => { s.turned([[28, 7], [32, 9.6], [38, 7.4], [46, 3], [54, 0]], 9, glow([1, .42, .12])); [[8, 0], [-7, 4], [-2, -8]].forEach(([x, z]) => s.spike([x, 29, z], [x * .02, 1, z * .02], 14, 3.4, glow([1, .6, .18]))); s.turned([[27.6, 9.8], [30, 10.2], [30, 0]], 10, [.3, .16, .12]); });
  make("hat-goggles", s => { const k = [.16, .18, .24]; s.turned([[28.6, 10.5], [32, 10], [32, 0]], 12, k); [-1, 1].forEach(e => { s.at = ([x, y, z]) => [x + e * 4.8, 32 - z, y + 7]; s.turned([[0, 0], [0, 4.2], [6, 4.6], [6, 0]], 12, k); s.turned([[6, 0], [6, 3.4], [6.8, 3.2], [6.8, 0]], 12, glow([.35, 1, .5])); s.at = p => p; }); });
  make("hat-bomb", s => { const k = [.15, .17, .24]; s.turned(ball(39, 9.5, 8), 14, k); s.box(0, 47.4, 0, 5.4, 3.4, 5.4, [.5, .54, .62]); s.box(0, 50.8, 0, 1.6, 5, 1.6, [.8, .66, .42]); s.turned(ball(57, 2.8, 4), 7, glow([1, .55, .15])); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([x, z]) => s.spike([x * 2, 57, z * 2], [x, .5, z], 5, 1.4, glow([1, .8, .3]))); });
  make("hat-bubble", s => { s.box(0, 38, 0, 26, 15, 5, white); s.spike([-5, 38.4, 0], [-.35, -1, 0], 8, 3, white); [-7, 0, 7].forEach(x => s.box(x, 44, 2.6, 3, 3, .8, [.12, .14, .2])); });
  make("hat-gear", s => { const o = [1, .78, .2]; s.at = ([x, y, z]) => [x, 45 - z, y]; s.turned([[-2, 3.4], [-2, 8.4], [2, 8.4], [2, 3.4], [-2, 3.4]], 18, o); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; s.box(Math.cos(a) * 9.4, -2, Math.sin(a) * 9.4, 3.8, 4, 3.8, o, a); } s.at = p => p; });
  make("hat-sleuth", s => { const t = [.6, .44, .26], u = dim(t, .3); dome(s, t); s.box(0, 27.8, 12.4, 13, 1.8, 9, u); s.box(0, 27.8, -12.4, 13, 1.8, 9, u); [-1, 1].forEach(e => s.box(e * 9.6, 27, 0, 2.2, 9.6, 10, u)); s.box(0, 36.6, 0, 6.4, 2.2, 2.4, [.72, .16, .2]); });
  make("hat-wizard", s => { const p = [.33, .27, .8]; s.turned([[28.4, 0], [28.4, 15.5], [29.8, 15.5], [29.8, 0]], 14, p); s.turned([[29.8, 9.4], [42, 5], [55, 0]], 12, p); s.turned([[29.9, 9.7], [32.4, 8.8], [32.4, 0]], 12, c.coin); [[-3.4, 36, 6.2], [2.6, 40, 4.8], [0, 46, 3]].forEach(([x, y, z]) => s.box(x, y, z, 2.4, 2.4, 1.2, glow([1, .9, .5]))); });
  make("hat-crown", s => { const o = [1, .78, .2]; s.turned([[28.2, 10.3], [33, 10.8], [33, 0]], 14, o); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.2832 + Math.PI / 2; s.spike([Math.cos(a) * 9, 32, Math.sin(a) * 9], [Math.cos(a) * .22, 1, Math.sin(a) * .22], 10, 3.4, o); s.box(Math.cos(a) * 10.6, 29.4, Math.sin(a) * 10.6, 2, 2.4, 2, glow(i % 2 ? [.3, .85, .95] : [1, .35, .5])); } });
  make("leg", s => { s.box(0, -5, 0, 5, 6, 5, dim(suit, .35)); s.box(0, -9, 1.6, 6.4, 4, 9, dim(suit, .55)); });
  make("arm", s => { s.box(0, -9, 0, 4, 10, 4.6, dim(suit, .16)); s.turned(ball(-10, 3, 4), 6, c.coin); });
  make("enemy", s => {
    s.turned(ball(15, 10.5, 6), 10, c.enemy);
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.2832 + .35; if (Math.sin(a) < .55) s.spike([Math.cos(a) * 8, 15, Math.sin(a) * 8], [Math.cos(a), i % 2 ? .45 : -.1, Math.sin(a)], 11, 3.6, dim(c.enemy, .18)); }
    [[0, 1, -.5], [.8, 1, -.4], [-.8, 1, -.4]].forEach(d => s.spike([d[0] * 6, 22, d[2] * 6], d, 11, 3.6, dim(c.enemy, .18)));
    const tip = ([x, y, z]) => [x, 15 + (y - 15) * .78 + (z - 0) * .62, z * .78 - (y - 15) * .62]; s.at = tip;   // the face looks up a little, towards the camera
    [-1, 1].forEach(e => { s.box(e * 4.4, 13.5, 9.4, 6.6, 7, 2.6, glow(white)); s.box(e * 3.6, 14.4, 11, 2.8, 4.2, 1, glow([.06, .07, .1])); s.box(e * 4.6, 20.2, 10.4, 7.6, 2.2, 3, dim(c.enemy, .6)); });
    s.box(0, 8.4, 10, 8, 2.2, 2, glow([.06, .07, .1])); s.at = p => p;
  });
  make("coin", s => {
    s.at = ([x, y, z]) => [x, 14 - z, y];   // stand it on its edge
    s.turned([[-2.2, 0], [-2.2, 8.6], [-1.4, 9.4], [1.4, 9.4], [2.2, 8.6], [2.2, 0]], 14, c.coin); [-1, 1].forEach(e => s.box(0, e > 0 ? 2.1 : -2.9, 0, 3.4, .8, 9, lift(c.coin, .6)));
  });
  make("medkit", s => { s.box(0, 6, 0, 25, 17, 14, [.96, .97, .98]); s.box(0, 23, 0, 10, 3, 3, [.2, .25, .32]); const g = [.05, .55, .36]; s.box(0, 9.5, 7, 4, 10, 1.2, g); s.box(0, 12.5, 7, 10, 4, 1.2, g); s.box(0, 5.5, 0, 26, 2, 15, [.7, .75, .8]); });
  make("gate", s => { const w = c.ink; [-1, 1].forEach(e => s.box(e * 17, 0, 0, 6, 50, 8, w)); s.box(0, 50, 0, 44, 7, 10, w); s.box(0, 0, 0, 46, 2.4, 22, blend(c.ink, c.bg, .6)); s.box(0, 2, -2, 28, 48, .8, glow(lift(c.coin, .25))); });
  make("door", s => { s.box(14, 0, 0, 28, 46, 2.6, blend(c.ink, c.bg, .45)); s.box(14, 26, 1.4, 20, 14, 1, blend(c.ink, c.bg, .7)); s.box(14, 6, 1.4, 20, 14, 1, blend(c.ink, c.bg, .7)); s.turned(ball(23, 2.4, 4), 6, c.coin, 24, 2.6); });
  make("wall", s => { s.box(0, 0, 0, 40, 20, 40, c.wall); s.box(0, 20, 0, 36, 2.500, 36, lift(c.wall, .22)); });
  make("lock", s => { const w = [.56, .36, .19]; s.box(0, 0, 0, 40, 23, 38, w); [-13, 0, 13].forEach(x => s.box(x, 23, 0, 11, 1.500, 38, lift(w, .14))); s.box(0, 6, 19.200, 14, 12, 2, c.coin); s.box(0, 24.500, 0, 14, 1.500, 14, c.coin); s.box(0, 26, 0, 4, .6, 7, [.12, .1, .1]); s.box(0, 9, 20.400, 3, 6, .6, [.12, .1, .1]); });
  make("key", s => { const g = [1, .77, .2]; s.at = ([x, y, z]) => [x, 22 - z, y]; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832; s.box(Math.cos(a) * 6.5, -1.500, Math.sin(a) * 6.5 - 5, 4.600, 3, 4.600, g); } s.box(0, -1.500, 9, 3.400, 3, 17, g); s.box(3.600, -1.500, 11, 5, 3, 3, g); s.box(3.600, -1.500, 16, 5, 3, 3, g); });
  make("shot", s => s.turned(ball(0, 5, 5), 8, glow(lift(c.coin, .35)))); make("foeshot", s => s.turned(ball(0, 5, 5), 8, glow(lift(c.enemy, .3))));
  make("slab", s => s.box(0, 0, 0, 1, 1, 1, white));   // stretched to make the sides and floor of a trigger box
  make("ring", s => { for (let i = 0; i < 40; i++) { const p = (r, j) => [Math.cos(j / 40 * 6.2832) * r, 0, Math.sin(j / 40 * 6.2832) * r]; s.quad(p(.9, i), p(1, i), p(1, i + 1), p(.9, i + 1), glow(white)); } });

  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, W = arena.w, H = arena.h;
  make("floor", s => {
    s.box(W / 2, -14, H / 2, W + 16, 12, H + 16, dim(c.grid, .25)); s.quad([-1500, -14, -1500], [2000, -14, -1500], [2000, -14, 1500], [-1500, -14, 1500], c.land, [0, -99, 0]);
    for (let x = 0; x < W; x += 40) for (let z = 0; z < H; z += 40) { const t = (x + z) / 40 % 2 ? c.bg : blend(c.bg, c.grid, .8); s.quad([x, 0, z], [x + 40, 0, z], [x + 40, 0, z + 40], [x, 0, z + 40], t, [x, -9, z]); }
    const e = k.fx && k.fx.wall ? c.wall : blend(c.grid, c.ink, .28); s.box(W / 2, -3, -4, W + 16, 11, 8, e); s.box(W / 2, -3, H + 4, W + 16, 8, 8, e); s.box(-4, -3, H / 2, 8, 9, H, e); s.box(W + 4, -3, H / 2, 8, 9, H, e);
  });
  make("props", s => {
    const place = [];   // behind and beside the level, never in front of it
    for (let x = -120; x < W + 140; x += 46) place.push([x + rnd() * 18, -48 - rnd() * 34, 1]); for (let x = -190; x < W + 210; x += 70) place.push([x + rnd() * 24, -130 - rnd() * 60, 1.5]);
    for (let z = 20; z < H; z += 62) place.push([-52 - rnd() * 50, z, .8], [W + 52 + rnd() * 50, z, .8]);
    place.forEach(([x, z, big]) => {
      const q = big * (.8 + rnd() * .5), y = -14, t = rnd(), up = rows => rows.map(([h, r]) => [y + h * q, r * q]);
      if (k.props === "trees") {
        if (t < .18) return s.turned(up([[0, 14], [9, 13], [16, 7], [18, 0]]), 6, [.55, .58, .56], x, z);
        s.turned(up([[0, 4.5], [18, 3.5]]), 6, [.42, .29, .19], x, z); const g = blend([.16, .42, .24], [.36, .58, .26], rnd());
        [[14, 19, 40], [32, 15, 56], [48, 10, 70]].forEach(([a, r, b], i) => s.turned(up([[a, 0], [a, r], [b, 0]]), 8, lift(g, i * .07), x, z));
      } else if (k.props === "crystals") {
        const g = glow(blend([.95, .45, .75], [.45, .8, 1], t)), r = blend(c.grid, c.ink, .12); s.turned(up([[0, 22], [16, 17], [26, 0]]), 6, r, x, z);
        [-1, 0, 1].forEach(i => { const w = 5 + rnd() * 3, h = 34 + rnd() * 30 - Math.abs(i) * 14; const a = blend(g, [0, 0, 0], .1 + Math.abs(i) * .22); s.turned(up([[6, w * .7], [h * .72, w], [h, 0]]), 5, i ? a : g, x + i * 11 * q, z + i * 5); });
      } else if (k.props === "city") {
        const w = 26 * q, h = (44 + rnd() * 78) * q, wall = blend([.1, .14, .3], [.2, .24, .46], t); s.box(x, y, z, w, h, w, wall); s.box(x, y + h, z, w * .5, 6, w * .5, lift(wall, .1));
        for (let a = 10; a < h - 8; a += 11) [-.28, 0, .28].forEach(u => { if (rnd() < .6) { const l = glow(rnd() < .7 ? [1, .85, .5] : [.45, .85, 1]); s.box(x + u * w, y + a, z + w / 2, w * .16, 5, 1, l); if (x < 0) s.box(x + w / 2, y + a, z + u * w, 1, 5, w * .16, l); if (x > W) s.box(x - w / 2, y + a, z + u * w, 1, 5, w * .16, l); } });
      } else {
        const g = t < .25 ? c.coin : t < .5 ? blend(c.enemy, white, .25) : blend(c.grid, c.ink, .1 + t * .2);
        if (t < .5) { s.turned(up([[0, 6], [44, 6]]), 6, g, x, z); s.turned(up([[44, 6], [58, 1.500]]), 6, [.93, .8, .62], x, z); s.turned(up([[57, 1.800], [62, 0]]), 6, c.ink, x, z); }
        else { s.box(x, y, z, 30 * q, 14 * q, 24 * q, g, t * 2); s.box(x, y + 14 * q, z, 24 * q, 10 * q, 20 * q, lift(g, .3), t * 5); }
      }
    });
  });
  return out;
}

/* The shapes that only learners' objects use, about 36 wide so that a solid one fills its square. The other shapes share the figures above. */
const SHARED = {coin:"coin", enemy:"enemy", medkit:"medkit", key:"key", door:"lock", wall:"wall"}, FLOATS = ["bolt","gem","orb","disc","coin","key","medkit"];
function obModel(shape, tint, cfg) {
  const s = new Shape(), c = colourOf(shape, tint, cfg), white = [1, 1, 1], lift = (a, t) => blend(a, white, t), dim = (a, t) => blend(a, [0, 0, 0], t), gold = [1, .77, .2], steel = [.3, .34, .42];
  ({
    crate() { s.box(0, 1, 0, 31, 30, 31, c); [0, 27].forEach(y => [-1, 1].forEach(e => { s.box(e * 15, y, 0, 5, 5, 35, dim(c, .28)); s.box(0, y, e * 15, 35, 5, 5, dim(c, .28)); })); [-1, 1].forEach(e => [-1, 1].forEach(f => s.box(e * 15, 0, f * 15, 5, 32, 5, dim(c, .28)))); s.box(0, 30, 0, 38, 1.6, 4, dim(c, .28), .785); s.box(0, 30, 0, 38, 1.6, 4, dim(c, .28), -.785); },
    barrel() { s.turned([[0, 0], [0, 12], [8, 15], [16, 16], [24, 15], [33, 12], [33, 0]], 14, c); [[5, 14.6, 16], [24, 15.8, 14.6]].forEach(([y, a, b]) => s.turned([[y, 0], [y, a], [y + 4, b], [y + 4, 0]], 14, steel)); s.turned([[33, 0], [33, 10], [33.6, 10], [33.6, 0]], 14, dim(c, .3)); },
    chest() { s.box(0, 0, 0, 34, 14, 24, c); s.box(0, 14, 0, 34, 5, 24, lift(c, .12)); s.box(0, 19, 0, 34, 4, 18, lift(c, .16)); s.box(0, 23, 0, 34, 2, 10, lift(c, .2)); [-12, 12].forEach(x => { s.box(x, 0, 0, 4, 19.500, 25.500, gold); s.box(x, 19, 0, 4, 4.500, 19.500, gold); }); s.box(0, 9, 12.500, 7, 8, 2.400, gold); s.box(0, 11, 13.600, 2, 4, .8, [.12, .1, .1]); },
    spikes() { s.box(0, 0, 0, 34, 3, 34, steel); [-11, 0, 11].forEach(x => [-11, 0, 11].forEach(z => s.spike([x, 3, z], [0, 1, 0], 17, 4.600, c))); },
    pad() { s.turned([[0, 0], [0, 17], [5, 17], [5, 0]], 16, steel); s.turned([[5, 14], [8, 13], [8, 0]], 16, glow(c)); [-1, 1].forEach(e => [-5, 3].forEach(z => s.box(e * 3.600, 8, z, 3, 1.200, 10.500, white, e * -.8))); },
    turret() { s.turned([[0, 0], [0, 15], [6, 15], [10, 9], [10, 0]], 12, steel); s.turned(ball(19, 10.500, 6), 12, c); s.box(0, 16.500, 13, 6, 6, 18, dim(c, .35)); s.box(0, 15, 22, 8.500, 9, 5, steel); [-1, 1].forEach(e => s.box(e * 4.600, 24, 7.400, 3, 3, 2.400, glow([1, .32, .25]))); },
    bolt() { s.spike([-3.500, 16, 0], [.42, 1, 0], 24, 6, glow(c)); s.spike([3.500, 20, 0], [-.42, -1, 0], 22, 6, glow(lift(c, .18))); },
    person() { const skin = [.94, .76, .6], hair = [.32, .2, .13]; [-1, 1].forEach(e => { s.box(e * 4.400, 0, 1, 6, 3, 9, [.2, .2, .26]); s.box(e * 4.400, 3, 0, 5, 7, 5, dim(c, .5)); s.box(e * 11, 11, 0, 4, 11, 5, dim(c, .16)); s.box(e * 11, 8.500, 0, 4, 3, 4, skin); s.box(e * 2.600, 31, 6.400, 1.800, 2.800, 1, [.1, .1, .14]); }); s.turned([[9, 0], [9, 8.500], [20, 9.500], [25, 6], [25, 0]], 10, c); s.turned(ball(31.500, 7, 6), 12, skin); s.turned([[33.500, 7.500], [37, 6], [39.500, 0]], 12, hair); s.box(0, 29, -4, 12, 7, 5, hair); },
    gem() { s.turned([[4, 0], [19, 13]], 6, c); s.turned([[19, 13], [27, 8], [27, 0]], 6, lift(c, .25)); },
    disc() { s.turned([[13.500, 0], [13.500, 11], [15, 16], [17, 16.500], [18.500, 13], [18.500, 0]], 22, c); s.turned([[18.400, 6.500], [20, 5.500], [20, 0]], 16, white); s.turned([[15.300, 16.300], [16.200, 18], [17.100, 16.300]], 22, glow(lift(c, .5))); [-1, 1].forEach(e => s.box(e * 9.500, 18.400, 0, 3, 1, 3, dim(c, .35))); },
    orb() { s.turned(ball(17, 12, 8), 14, c); s.turned([[15.500, 12.200], [17, 14.500], [18.500, 12.200]], 18, glow(lift(c, .45))); }
  })[shape](); return s.d;
}

/* ---------- Models that learners build from parts ----------
   partGeo() makes the triangles of one part, placed() works out where each part goes, and softPicture() draws the result without a graphics card.
   The 3D view uses the first two as well, so a model looks the same in the model maker, on a button and in the game. */
const finish = (c, fx) => fx === "glow" ? glow(c) : fx === "shiny" ? Object.assign(c.slice(), {shiny:true}) : c;
/* A colour as three numbers from 0 to 1. tint is one of the seven names, one of the learner's own colours, or a hex code. */
const hueOf = (cfg, tint) => { if (!tint) return null; if (has(TINTS, tint)) return TINTS[tint]; const m = isHex(tint) ? {hex:tint} : matOf(cfg, tint); return m ? finish(rgb(m.hex), m.fx) : null; };
const PLAIN = [.62, .68, .76], partHue = (p, cfg) => hueOf(cfg, p.tint) || PLAIN;
const over = (cfg, tint, much) => { const c = hueOf(cfg, tint) || [1, 1, 1]; return [c[0], c[1], c[2], much, c.glow ? 1 : c.shiny ? 2 : 0]; };   // laid over a figure that already has its own colours
const RAD = Math.PI / 180, SAME = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const joinM = (a, b) => { const o = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) o.push(a[j] * b[i * 4] + a[4 + j] * b[i * 4 + 1] + a[8 + j] * b[i * 4 + 2] + a[12 + j] * b[i * 4 + 3]); return o; };
/* Moved to at, turned by three angles in degrees (Z first, then X, then Y, as Unity does it), and stretched by s. */
function poseM(at, [a, b, c], s = [1, 1, 1]) {
  const [sx, cx, sy, cy, sz, cz] = [a, b, c].flatMap(v => [Math.sin(v * RAD), Math.cos(v * RAD)]);
  return [(cy * cz + sy * sx * sz) * s[0], cx * sz * s[0], (-sy * cz + cy * sx * sz) * s[0], 0, (-cy * sz + sy * sx * cz) * s[1], cx * cz * s[1], (sy * sz + cy * sx * cz) * s[1], 0, sy * cx * s[2], -sx * s[2], cy * cx * s[2], 0, at[0], at[1], at[2], 1];
}
const throughM = (m, [x, y, z]) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
const meshRead = new WeakMap(), geoBox = new Map();
/* The triangles of one part, with its middle at 0, 0, 0. It is kept until its size or colour changes. */
function partGeo(p, cfg) {
  const mesh = p.kind === "mesh" ? ((cfg && cfg.meshes) || []).find(m => m.id === p.mesh) : null, c = partHue(p, cfg), key = [mesh ? mesh.v.length + mesh.v.slice(0, 60) + mesh.f.slice(0, 60) : p.kind, p.size, c, c.glow || "", c.shiny || ""].join("|"), had = geoBox.get(key); if (had) return had;
  const s = new Shape(), [w, h, d] = p.size; s.at = ([x, y, z]) => [x * w, y * h, z * d];
  if (mesh) { let m = meshRead.get(mesh); if (!m) meshRead.set(mesh, m = readMesh(mesh) || {v:[], f:[]}); const v = i => [0, 1, 2].map(j => m.v[i * 3 + j] / 255 - .5); for (let i = 0; i < m.f.length; i += 3) s.tri(v(m.f[i]), v(m.f[i + 1]), v(m.f[i + 2]), c); }
  else if (p.kind === "ball") s.turned(ball(0, .5, 9), 16, c); else if (p.kind === "cyl") s.turned([[-.5, 0], [-.5, .5], [.5, .5], [.5, 0]], 18, c); else if (p.kind === "cone") s.turned([[-.5, 0], [-.5, .5], [.5, 0]], 18, c);
  else if (p.kind === "wedge") { const mid = [0, -.2, -.2], q = (x, y, z) => [x / 2, y / 2, z / 2]; s.quad(q(-1, -1, -1), q(1, -1, -1), q(1, -1, 1), q(-1, -1, 1), c, mid); s.quad(q(-1, -1, -1), q(1, -1, -1), q(1, 1, -1), q(-1, 1, -1), c, mid); s.quad(q(-1, -1, 1), q(1, -1, 1), q(1, 1, -1), q(-1, 1, -1), c, mid); [-1, 1].forEach(e => s.tri(q(e, -1, -1), q(e, -1, 1), q(e, 1, -1), c, mid)); }
  else s.box(0, -.5, 0, 1, 1, 1, c);
  if (geoBox.size > 300) geoBox.clear(); const out = {key, d:s.d}; geoBox.set(key, out); return out;
}
/* Where every part of a model stands, as {id, p, m, at}. pose comes from an animation. at is the pivot. */
function placed(model, pose) {
  const by = {}, whole = pose && pose.all ? poseM(pose.all.m, pose.all.r, pose.all.s) : SAME;
  const frame = p => { if (by[p.id]) return by[p.id]; const up = p.on && model.parts.find(x => x.id === p.on), k = pose && pose[p.id]; let m = joinM(up ? frame(up) : whole, poseM(k ? p.at.map((v, i) => v + k.m[i]) : p.at, p.turn)); if (k) m = joinM(m, poseM([0, 0, 0], k.r, k.s)); return by[p.id] = m; };
  return model.parts.map(p => { const f = frame(p), pin = PINS[p.pin] || PINS.mid; return {id:p.id, p, m:joinM(f, poseM(p.size.map((v, i) => -pin[i + 1] * v / 2), [0, 0, 0])), at:[f[12], f[13], f[14]]}; });
}
let figures = null;   // the figures that ready-made shapes share with the built-in objects
const shapeGeo = (shape, tint, cfg) => { const key = "s" + shape + (hueOf(cfg, tint) || ""), had = geoBox.get(key); if (had) return had; const d = SHARED[shape] && !tint ? (figures = figures || models(LOOKS.night))[SHARED[shape]] : obModel(has(SHARED, shape) ? "crate" : shape, tint, cfg), o = {key, d}; geoBox.set(key, o); return o; };
/* Every piece of an object: its triangles, and the matrix that puts them in place. */
const piecesOf = (o, cfg, pose) => o.shape === "own" && o.model ? placed(o.model, pose).map(q => ({...q, geo:partGeo(q.p, cfg)})) : [{id:"all", m:pose && pose.all ? poseM(pose.all.m, pose.all.r, pose.all.s) : SAME, at:[0, 0, 0], geo:shapeGeo(o.shape, o.tint, cfg)}];
/* Looking at something from a side. yaw goes round it and pitch goes over it, in degrees. s is how many pixels one unit takes. */
function eyeOf(yaw, pitch, s, cx, cy) {
  const a = Math.sin(yaw * RAD), b = Math.cos(yaw * RAD), c = Math.sin(pitch * RAD), d = Math.cos(pitch * RAD), right = [b, 0, -a], up = [-a * c, d, -b * c], to = [a * d, c, b * d];
  return {right, up, to, s, at:p => [cx + s * vec.dot(p, right), cy - s * vec.dot(p, up), vec.dot(p, to)]};
}
const rasters = new Map(), SUN = vec.unit([.36, .8, .48]), GLINT = vec.unit([.2, .76, .62]);
/* Fills in a picture one triangle at a time. deep remembers how near each dot is, so a nearer part always covers a further one, and who says which part it belongs to. */
function softPicture(pieces, W, H, eye, chosen) {
  const key = W + "x" + H; let r = rasters.get(key); if (!r) { const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const x = cv.getContext("2d"), img = x.createImageData(W, H); r = {cv, x, img, ink:new Uint32Array(img.data.buffer), deep:new Float32Array(W * H), who:new Uint8Array(W * H)}; if (rasters.size > 12) rasters.clear(); rasters.set(key, r); }
  const {ink, deep, who} = r; ink.fill(0); deep.fill(-1e9); who.fill(0);
  pieces.forEach(({m, geo:{d}}, no) => {
    for (let i = 0; i < d.length; i += 27) {
      const [A, B, C] = [0, 9, 18].map(j => eye.at(throughM(m, [d[i + j], d[i + j + 1], d[i + j + 2]]))), size = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]); if (Math.abs(size) < 1e-6) continue;
      const n = [d[i + 3], d[i + 4], d[i + 5]], long = Math.hypot(...n); let l = 1, shine = 0;
      if (long > .1) { const N = vec.unit([m[0] * n[0] + m[4] * n[1] + m[8] * n[2], m[1] * n[0] + m[5] * n[1] + m[9] * n[2], m[2] * n[0] + m[6] * n[1] + m[10] * n[2]]); l = .56 + .5 * Math.max(vec.dot(N, SUN), 0) + .08 * N[1]; if (long > 1.5) shine = .8 * Math.max(vec.dot(N, GLINT), 0) ** 14; }
      const q = j => Math.max(0, Math.min(255, Math.round(255 * (Math.min(1, d[i + 6 + j] * l) * (1 - shine) + shine)))), dot = (255 << 24 | q(2) << 16 | q(1) << 8 | q(0)) >>> 0;
      const x0 = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))), x1 = Math.min(W - 1, Math.ceil(Math.max(A[0], B[0], C[0]))), y0 = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))), y1 = Math.min(H - 1, Math.ceil(Math.max(A[1], B[1], C[1])));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const u = ((x + .5 - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (y + .5 - A[1])) / size, v = ((B[0] - A[0]) * (y + .5 - A[1]) - (x + .5 - A[0]) * (B[1] - A[1])) / size; if (u < 0 || v < 0 || u + v > 1) continue;
        const z = A[2] + u * (B[2] - A[2]) + v * (C[2] - A[2]), k = y * W + x; if (z > deep[k]) { deep[k] = z; ink[k] = dot; who[k] = no + 1; }
      }
    }
  });
  if (chosen >= 0) { const me = chosen + 1, edge = [], in2 = (x, y) => x >= 0 && y >= 0 && x < W && y < H && who[y * W + x] === me; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!in2(x, y) && (in2(x - 3, y) || in2(x + 3, y) || in2(x, y - 3) || in2(x, y + 3) || in2(x - 2, y - 2) || in2(x + 2, y + 2) || in2(x - 2, y + 2) || in2(x + 2, y - 2))) edge.push(y * W + x); edge.forEach(k => ink[k] = 0xff2ec4ff); }
  r.x.putImageData(r.img, 0, 0); return r;
}
/* How far a model reaches, so that a picture of it can be made to fit. */
function reachOf(pieces) { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; pieces.forEach(({m, geo:{d}}) => { for (let i = 0; i < d.length; i += 9) throughM(m, [d[i], d[i + 1], d[i + 2]]).forEach((v, j) => { lo[j] = Math.min(lo[j], v); hi[j] = Math.max(hi[j], v); }); }); return lo[0] > hi[0] ? [[-10, 0, -10], [10, 20, 10]] : [lo, hi]; }
/* A small picture of a model, for buttons and menus. */
const iconBox = new Map();
function modelIcon(o, cfg) {
  const key = JSON.stringify([o.model, matsOf(cfg)]), had = iconBox.get(key); if (had) return had;
  const l = piecesOf(o, cfg), [a, b] = reachOf(l), big = Math.max(12, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])), N = 168, s = N / big, e = eyeOf(28, 20, s, 0, 0), mid = e.at([0, 1, 2].map(i => (a[i] + b[i]) / 2)), r = softPicture(l, N, N, eyeOf(28, 20, s, N / 2 - mid[0], N / 2 - mid[1]));
  const cv = document.createElement("canvas"); cv.width = cv.height = 84; const x = cv.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(r.cv, 0, 0, 84, 84); const url = cv.toDataURL(); if (iconBox.size > 120) iconBox.clear(); iconBox.set(key, url); return url;
}
/* A model in the flat view, seen from the front and a little above. */
function flatModel(x, o, cfg, pose, at, y, u) {
  const N = 144, e = eyeOf(0, 28, 1.8, N / 2, N * .74), r = softPicture(piecesOf(o, cfg, pose), N, N, e), wide = N / 1.8 * u; x.drawImage(r.cv, at - wide / 2, y + 12 * u - wide * .74, wide, wide);
}

let renderer;   // one canvas for the whole app, moved to whichever screen needs it. null when the computer cannot do 3D
function get3D() {
  if (renderer !== undefined) return renderer;
  renderer = null;
  try {
    const cv = document.createElement("canvas"), gl = cv.getContext("webgl", {antialias:true, stencil:true, alpha:false});
    if (!gl) return null;
    cv.setAttribute("aria-hidden", "true");
    const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s)); return s; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, `attribute vec3 p,n,c; uniform mat4 V,M; uniform vec4 tint; uniform vec3 sky; uniform float shade, thin, fx; varying vec4 col;
      const vec3 L = vec3(.36,.80,.48);
      void main(){ vec4 w = M*vec4(p,1.); if(shade > -99.){ w.xz -= L.xz*(w.y-shade)/L.y; w.y = shade; } gl_Position = V*w;
        if(shade > -99.){ col = vec4(0.,0.,0.,.24); return; }
        vec3 N = (M*vec4(n,0.)).xyz; float l = length(n) < .1 || fx == 1. ? 1. : .56 + .5*max(dot(normalize(N),L),0.) + .08*normalize(N).y;
        vec3 lit = min(mix(c,tint.rgb,tint.a)*l, 1.); if(length(n) > 1.5 || fx == 2.) lit = mix(lit, vec3(1.), .8*pow(max(dot(normalize(N),vec3(.2,.76,.62)),0.),14.));
        col = vec4(mix(lit, sky, smoothstep(620.,1500.,gl_Position.w)), 1. - thin); }`));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, "precision mediump float; varying vec4 col; void main(){ gl_FragColor = col; }"));
    gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error("link"); gl.useProgram(pr);
    const at = ["p","n","c"].map(a => gl.getAttribLocation(pr, a)), un = Object.fromEntries(["V","M","tint","sky","shade","thin","fx"].map(u => [u, gl.getUniformLocation(pr, u)]));
    at.forEach(a => gl.enableVertexAttribArray(a)); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    let kit = {}, kitName = "", cam = null, V = null, face = new WeakMap(), born = new WeakMap();
    let made = 0;   // how many pieces of learners' models are on the graphics card
    const own = geo => { const name = "ob-" + geo.key; if (!kit[name]) { if (++made > 240) { Object.keys(kit).filter(k => /^ob-/.test(k)).forEach(k => { gl.deleteBuffer(kit[k].b); delete kit[k]; }); made = 1; } const d = geo.d, b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); kit[name] = {b, n:d.length / 9}; } return name; };   // made the first time it is needed
    const load = (look, arena, key) => { Object.values(kit).forEach(m => gl.deleteBuffer(m.b)); made = 0; kit = Object.fromEntries(Object.entries(models(look, arena)).map(([k, d]) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(d), gl.STATIC_DRAW); return [k, {b, n:d.length / 9}]; })); kitName = key; };
    const mat = (x, y, z, turn = 0, size = 1, tilt = 0) => { const s = Math.sin(turn), c = Math.cos(turn), a = Math.sin(tilt), b = Math.cos(tilt), k = size; return [c*k, 0, -s*k, 0, s*a*k, b*k, c*a*k, 0, s*b*k, -a*k, c*b*k, 0, x, y, z, 1]; };
    const lens = (eye, to, deg, asp) => { const f = 1 / Math.tan(deg * Math.PI / 360), z = vec.unit(vec.sub(eye, to)), x = vec.unit(vec.cross([0, 1, 0], z)), y = vec.cross(z, x), n = 20, r = 3000, A = (r + n) / (n - r), B = 2 * r * n / (n - r), t = [x, y, z].map(v => -vec.dot(v, eye)), o = [];
      for (let i = 0; i < 4; i++) { const v = i < 3 ? [x[i], y[i], z[i]] : t; o.push(v[0] * f / asp, v[1] * f, v[2] * A + (i === 3 ? B : 0), -v[2]); } return o; };
    const put = (name, m, tint, shade) => { const k = kit[name]; gl.bindBuffer(gl.ARRAY_BUFFER, k.b); at.forEach((a, i) => gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 36, i * 12)); gl.uniformMatrix4fv(un.M, false, m); gl.uniform4fv(un.tint, tint ? tint.slice(0, 4) : [0, 0, 0, 0]); gl.uniform1f(un.fx, tint && tint[4] || 0); gl.uniform1f(un.shade, shade == null ? -100 : shade); gl.drawArrays(gl.TRIANGLES, 0, k.n); };
    cv.addEventListener("webglcontextlost", () => { renderer = null; cv.remove(); if (S.at === "game") drawGame(); });
    const turnTo = (t, dt) => {   // figures look where they are going
      const f = face.get(t) || {x:t.x, y:t.y, a:t.k === "player" ? .9 : 0, step:0, go:0}, dx = t.x - f.x, dy = t.y - f.y, d = Math.hypot(dx, dy);
      if (d > .05 && d < 30) { let e = Math.atan2(dx, dy) - f.a; t.turned = false; e = Math.atan2(Math.sin(e), Math.cos(e)); f.a += e * Math.min(1, dt * 14); f.step += d * .16; }
      if (t.turned) f.a = Math.atan2(t.fx, t.fy);
      f.go += ((d > .05 ? 1 : 0) - f.go) * Math.min(1, dt * 12); f.x = t.x; f.y = t.y; face.set(t, f); return f;
    };
    let was = 0;
    renderer = {canvas:cv,
      reset() { cam = null; },
      draw(w, o) {   // o: look, view, live (time is running), rings (show colliders), shake, flash
        const now = performance.now(), dt = Math.min(.05, (now - was) / 1000); was = now;
        const look = lookOf(o.look, w.cfg), wide = o.size || Math.max(2, Math.min(1440, Math.round(cv.clientWidth * Math.min(2, devicePixelRatio || 1)))), tall = Math.round(wide / 1.5);
        if (cv.width !== wide || cv.height !== tall) { cv.width = wide; cv.height = tall; }
        const arena = w.cols ? w : ARENA, key = [look.key, arena.w, arena.h].join(':');
        if (kitName !== key) { load(look, arena, key); cam = null; }
        const zoom = Math.max(arena.w / 480, arena.h / 320), cx = arena.w / 2, cy = arena.h / 2;
        const p = o.follow || w.player, sky = rgb(look.sky), near = o.view === "follow", want = near ? [p.x, p.y + 185, 150, p.x, p.y - 34, 10] : [cx, cy + 446 * zoom, 446 * zoom, cx, cy - 44 * zoom, 0];
        const hat = o.hat === undefined ? S.hat : o.hat;
        cam = o.cam ? Object.assign(o.cam.slice(), {near:"own"}) : cam && cam.near === near && o.live ? Object.assign(cam.map((v, i) => v + (want[i] - v) * Math.min(1, dt * 6)), {near}) : Object.assign(want, {near});
        const s = o.shake || 0; V = lens([cam[0] + Math.sin(s * 90) * 26 * s, cam[2] + Math.cos(s * 70) * 26 * s, cam[1]], [cam[3], cam[5], cam[4]], o.fov || (near ? 46 : 38), 1.5);
        const list = [], add = (...a) => list.push(a), on = isOn, t0 = now / 1000;
        [...w.things, w.player].forEach((t, i) => {
          if (!born.has(t)) born.set(t, o.live && !calm.matches && t !== w.player ? now : -1e4);
          if (!on(t, "Mesh") || t.k === "zone") return;
          const age = Math.min(1, (now - born.get(t)) / 320), size = (age < 1 ? Math.max(.01, Math.sin(age * 2.2) * 1.237) : 1) * (t.own ? {coin:1.25, enemy:1.25, medkit:1.25, key:1.25, person:1.1, own:1}[t.shape] || (t.block ? 1 : .82) : ["exit","wall","door"].includes(t.k) ? 1 : 1.25) * t.size, f = turnTo(t, dt), live = o.live && !calm.matches, hover = live ? Math.sin(t0 * 3 + i) * 1.6 : 0;
          const tint = o.dim ? [.42, .5, .68, .94] : t === w.player && o.flash ? [1, 1, 1, .6] : t.tint ? over(w.cfg, t.tint, .8) : t.comps.Collider && !on(t, "Collider") ? [...rgb(look.grid), .6] : t.k === "enemy" && !on(t, "Movement") ? [.55, .85, 1, .62] : null;
          if (t.own) {   // painted in its own colour, and turned to face the way it goes or fires
            const built = SHARED[t.shape], floats = FLOATS.includes(t.shape) && !t.block && !t.anims, faint = t.comps.Collider && !on(t, "Collider"), pose = t.anims ? poseNow(w, t, calm.matches) : null, grey = o.dim ? tint : faint ? [...rgb(look.grid), .6] : null, up = pose && pose.all ? m => joinM(m, poseM(pose.all.m, pose.all.r, pose.all.s)) : m => m;
            if (t.model) { const base = mat(t.x, t.z, t.y, t.comps.Movement ? f.a : Math.atan2(t.fx, t.fy), size); placed(t.model, pose).forEach(q => add(own(partGeo(q.p, w.cfg)), joinM(base, q.m), t.tint ? tint : grey)); return; }
            add(built || own(shapeGeo(t.shape, t.tint, w.cfg)), up(mat(t.x, t.z + (floats ? hover : t.shape === "enemy" && live && on(t, "Movement") && !t.anims ? Math.abs(Math.sin(t0 * 7 + i)) * 4 : 0), t.y, t.shape === "coin" || t.shape === "disc" ? live && !t.anims ? t0 * 2.4 + i : .5 : floats ? live ? Math.sin(t0 + i) * .4 : .25 : t.comps.Movement ? f.a : Math.atan2(t.fx, t.fy), size)), built ? tint : grey);
          } else if (t.k === "player") {
            const y = t.z, sw = Math.sin(f.step) * f.go * .9, m = (dx, dy, r) => { const c = Math.cos(f.a), q = Math.sin(f.a); return mat(t.x + dx * c * size, y + dy * size, t.y - dx * q * size, f.a, size, r); }, air = t.z > 0;
            const top = mat(t.x, y + Math.abs(Math.cos(f.step)) * f.go * 1.6, t.y, f.a, size); add("body", top, tint); add(hat && kit["hat-" + hat] ? "hat-" + hat : "aerial", top, tint);
            if (hat === "prop") add("blade", mat(t.x, y + Math.abs(Math.cos(f.step)) * f.go * 1.6, t.y, live ? t0 * (air ? 26 : 5 + f.go * 9) : .6, size), tint); add("leg", m(-4.6, 9, air ? .7 : sw), tint); add("leg", m(4.6, 9, air ? -.5 : -sw), tint); add("arm", m(-12, 23, air ? -2.4 : -sw), tint); add("arm", m(12, 23, air ? -2.4 : sw), tint);
          } else if (t.k === "exit") {
            add("gate", mat(t.x, 0, t.y, 0, size), tint); add("door", mat(t.x - 14, 2, t.y + 2, w.over === "win" ? 1.9 : 0, size), tint);
          } else if (t.k === "coin") add("coin", mat(t.x, t.z + hover, t.y, live ? t0 * 2.4 + i : .5, size), tint);
          else if (t.k === "enemy") add("enemy", mat(t.x, t.z + (on(t, "Movement") && live ? Math.abs(Math.sin(t0 * 7 + i)) * 4 : 0), t.y, f.a, size), tint);
          else if (t.k === "wall") add("wall", mat(t.x, 0, t.y, 0, size), tint);
          else if (t.k === "door") add("lock", mat(t.x, 0, t.y, 0, size), tint);
          else if (t.k === "shot") add(t.from && t.from.k === "enemy" ? "foeshot" : "shot", mat(t.x, 15, t.y, 0, t.size), tint);
          else add(t.k, mat(t.x, t.z + hover, t.y, live ? Math.sin(t0 + i) * .4 : .25, size), tint);
        });
        gl.viewport(0, 0, wide, tall); gl.clearColor(...sky, 1); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
        gl.uniformMatrix4fv(un.V, false, V); gl.uniform3fv(un.sky, sky);
        const still = mat(0, 0, 0); put("floor", still); put("props", still);
        const zones = w.things.filter(t => t.k === "zone" && (on(t, "Mesh") || o.rings || o.plan)), slab = (x, y, z, a, h, d, c) => put("slab", [a, 0, 0, 0, 0, h, 0, 0, 0, 0, d, 0, x, y, z, 1], [...c, 1]);
        const across = (t, k) => (t.k === "zone" ? t[k] : SQ) * t.size, tone = t => t.k !== "zone" ? [.2, 1, .5] : !on(t, "Collider") ? rgb(look.grid) : on(t, "Mesh") ? [.25, .68, 1] : [1, .3, .8];
        zones.concat(o.rings ? w.things.filter(solid) : []).forEach(t => { const a = across(t, "w"), d = across(t, "d"), c = tone(t); [-1, 1].forEach(e => { slab(t.x, .3, t.y + e * d / 2, a + 3, 2.4, 3, c); slab(t.x + e * a / 2, .3, t.y, 3, 2.4, d + 3, c); [-1, 1].forEach(f => slab(t.x + e * a / 2, .3, t.y + f * d / 2, 4, 16, 4, c)); }); });
        gl.enable(gl.BLEND); gl.depthMask(false); gl.uniform1f(un.thin, .62); zones.forEach(t => slab(t.x, .2, t.y, t.w * t.size, .8, t.d * t.size, tone(t))); gl.uniform1f(un.thin, 0); gl.depthMask(true);
        gl.enable(gl.BLEND); gl.enable(gl.STENCIL_TEST); gl.depthMask(false); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);   // the stencil stops overlapping shadows getting darker
        put("props", still, null, -13.4); list.forEach(([n, m]) => put(n, m, null, .5));
        gl.disable(gl.BLEND); gl.disable(gl.STENCIL_TEST); gl.depthMask(true);
        list.forEach(([n, m, t]) => put(n, m, t));
        if (o.rings) [w.player, ...w.things].forEach(t => { if (on(t, "Collider") && t.k !== "zone" && !blocks(t)) put("ring", mat(t.x, 1.2 + t.z, t.y, 0, (t.k === "player" ? 12 : sizeOf(t)) * t.size), [...(on(t, "Mesh") ? [.2, 1, .5] : [1, .3, .8]), 1]); });
      },
      spot(x, y, h) {   // where a point in the level lands on the flat 480 by 320 overlay
        const c = [0, 1, 3].map(i => V[i] * x + V[4 + i] * h + V[8 + i] * y + V[12 + i]); return [(c[0] / c[2] + 1) * ARENA.w / 2, (1 - c[1] / c[2]) * ARENA.h / 2, c[2]];
      }};
  } catch (e) { renderer = null; }
  return renderer;
}

/* ---------- My Game: playing ---------- */
let ruleHistory = [];
function startGame(room, tile) {
  pendingEvents = [];
  ruleHistory = [];
  stopRun(); picked = null; gameErr = null; goalShown = null;
  clearFx(); world = makeWorld(G().cfg, room || 1);
  if (Number.isInteger(tile)) [world.player.x, world.player.y] = world.midOf(tile);
  ran = {}; tip = null; playing = true; pressed = fired = false; keyTaps = []; keysDown.clear(); saidAt = 0; hudWas = {}; setPause(false, true); if (get3D()) get3D().reset(); G().played = true; save(); setBig(true); cover();
  $("#gPlay").textContent = "Stop"; $("#gPause").hidden = false; $("#cv").focus({preventScroll:true});
  refresh(); world.saved = G().saved = G().saved || {}; world.keys = keysDown; showAsk(); fireRules([["start", null]]);
  if (playing) { last = performance.now(); requestAnimationFrame(frame); }
}
function stopGame(stay) {   // stay: keep the large view open, to show the win or KO
  if (!stay) setBig(false);
  if (!playing) return;
  playing = false; if (!S.guest) setTimeout(() => { if (S.at !== "game" || S.guest || playing || gameErr || $("dialog[open]")) return; const was = mechNew; checkMechs(); if (mechNew !== was) refresh(); }, 400);
  if (world) world.asking = null; showAsk(); quietAll(); checkTip(true); setPause(false, true); $("#gPause") && ($("#gPause").hidden = true); Object.keys(held).forEach(k => delete held[k]);
  if ($("#gPlay")) $("#gPlay").textContent = stay ? "Play again" : "Play";
  if ($("#gStage")) cover();
  if (!stay && $("#cv")) { FX.bits = []; drawGame(); }   // no half-finished "+1" left on the level
  if (stay && big) $("#gPlay").focus({preventScroll:true});
}
/* What each block last gave, for each rule. It is shown on the blocks, so a learner can read the values off their own wiring. */
let ran = {}, tip = null;
function keepRan(ev, res) {
  if (ev !== 'frame' && ev !== 'tick') {
    for (const step of res.steps) if (step.node && step.msg) {
      ruleHistory.push({event:ruleName(G().cfg, ev), message:step.msg});
      if (ruleHistory.length > 30) ruleHistory.shift();
    }
  }
  const r = ran[ev] = ran[ev] || {}; Object.assign(r, res.r.seen); res.steps.forEach(s => { if (s.node) r[s.node] = s.msg; });
}
function showRan() {
  if (S.at !== "game" || !$("#board") || !isRule(G().tab)) return;
  const r = ran[G().tab] || {}; let moved = false;
  $$(".node").forEach(el => {
    const id = el.dataset.n, n = nodeIn(L, id), p = $(".does", el);
    if (p && n.kind === "action") { const t = r[id] || n.does; p.classList.toggle("now", !!r[id]); if (p.textContent !== t) { const h = el.offsetHeight; p.textContent = t; if (el.offsetHeight !== h) moved = true; } }
    n.outs.forEach(q => { if (q.type === "exec") return; const ref = id + "." + q.id, b = $(`[data-p="${ref}"]`, el), t = ref in r ? q.type === "enum" ? r[ref] : show(r[ref]) : ""; if (t) b.dataset.now = t.length > 16 ? t.slice(0, 15) + "\u2026" : t; else delete b.dataset.now; });
  });
  if (moved) drawWires(); else drawVals();
}
/* Says what coach() found. It waits three seconds, because a rule needs a few turns before its pattern shows. */
function checkTip(end) {
  if (S.guest && !S.guest.inside && !S.guest.edited) { tip = null; return; }
  const t = world && world.time >= 3 ? coach(G(), world) : null; tip = t; const b = $("#gTip"), live = !end && t && t.title.endsWith("not changing.") ? `${t.title} ${t.text}` : "";
  if (b && b.textContent !== live) b.textContent = live;
}
let saidAt = 0;   // when the Every frame rule last updated the screen
let pendingEvents = [];
function fireRules(events, resume = false, single = false) {
  for (const [i,e] of events.entries()) {
    if (!playing || world.over) return;
    if (e[0] !== "later" && e[0] !== "answer" && e[1] && !world.things.includes(e[1])) continue;
    if ((!resume || i > 0) && (single || graphState().breaks.has(e[0]))) {
      pendingEvents = events.slice(i); setPause(true); return;
    }
    const quiet = e[0] === "frame", before = look(world), res = playEvent(G(), world, e), ev = res.ev;
    if (res.err) {
      stopGame(); if (S.guest && !S.guest.inside) showInside(true); G().tab = res.err.rule || ev; renderRule();
      gameErr = {node:res.err.at.split(".")[0], fail:res.err, wires:res.err.wires || []};
      refresh(); drawGame(); return;
    }
    const tell = !quiet || performance.now() - saidAt > 300; if (quiet && tell) saidAt = performance.now();
    if (tell) { flash(ev, res.r.visited); world.inside.forEach(x => flash(x.key, x.res.r.visited)); }
    if (ev === "shot" && e[1]) dust(e[1].x, e[1].y, lookOf(G().cfg.look, G().cfg).coin, 6);
    react(before, world, quiet); keepRan(ev, res); world.inside.forEach(x => keepRan(x.key, x.res)); if (tell) showRan(); if (ev === "tick") checkTip();
    if (world.wroteSave) { world.wroteSave = false; save(); } if (world.asking && $("#askBox").hidden) showAsk();
    if (world.over) { overAt = performance.now(); keepBest(); drawGame(); drawHud(); stopGame(true); refresh(); last = performance.now(); requestAnimationFrame(settle); }
  }
}
let overAt = -1e4;
/* A run to beat: the highest score, and the fastest win. */
function keepBest() {
  const g = G(), b = g.best || {}, n = {score:Math.max(b.score ?? -Infinity, world.score), time:world.over === "win" ? Math.min(b.time ?? Infinity, world.time) : b.time ?? null};
  world.record = !!g.best && (world.score > b.score || (world.over === "win" && b.time != null && world.time < b.time)); g.best = n;
  if (S.guest && S.guest.id && !isRecipe(S.guest.id) && !S.guest.edited) { S.arcade[S.guest.id] = clone(n); setTimeout(() => { if (S.at === "game" && !playing) celebrate("Five arcade games won", "crown"); }, 1100); }
  save();
}
/* Pausing opens the game's values, so learners can change the state by hand and watch what their rules do with it. */
function setPause(v, quiet) {
  if (!$("#tweak")) return; paused = v && playing; $("#gPause").textContent = paused ? "Carry on" : "Pause"; $("#tweak").hidden = !paused; $("#gStage").classList.toggle("paused", paused);
  if (paused) {
    const own = G().cfg.vars.filter(v => !v.each), p = world.player.comps, rows = [["score","int","Score",() => world.score,v => world.score = v],["hp","int","HP",() => world.hp,v => world.hp = v],["speed","float","Player speed",() => p.Movement.speed,v => p.Movement.speed = Math.max(0, Math.min(12, v))],
      ...own.map(o => [o.id, o.type, o.name, () => varOf(world, o.id), v => world.vars[o.id] = v])];
    $("#tweak").innerHTML = `<h2>Paused</h2><p class="note">These are the values right now. Change one, then carry on and see what your events do.</p><div class="twk">${rows.map(([k, t, n, get]) => `<label class="t-${t}">${glyph(t)}<span>${esc(n)}</span>${t === "ref" || isList(t) ? `<b>${esc(spell(get()))}</b>` : t === "enum" ? `<select class="txt" data-tw="${k}">${own.find(v => v.id === k).names.map(x => `<option ${x.name === get() ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select>` : t === "bool" ? `<input type="checkbox" data-tw="${k}" ${get() ? "checked" : ""}>` : `<input class="txt" data-tw="${k}" ${t === "string" ? 'type="text" maxlength="40"' : `type="number" step="${t === "float" ? .1 : 1}"`} value="${esc(get())}">`}</label>`).join("")}</div><div class="bar"><button class="btn main" id="twGo">Carry on</button></div>`;
    if (ruleHistory.length) {
      let pos = ruleHistory.length - 1;
      $("#tweak").insertAdjacentHTML('beforeend', '<section><h3>Recent actions</h3><p class="note">Review the last 30 actions, excluding frame and timer ticks. Your game stays paused.</p><p id="stepText" role="status"></p><div class="bar"><button class="btn" id="prevAction">Previous action</button><button class="btn" id="nextAction">Next action</button></div></section>');
      const showStep = () => {
        const step = ruleHistory[pos];
        $("#stepText").textContent = `${pos + 1} of ${ruleHistory.length} · ${step.event}: ${step.message}`;
        $("#prevAction").disabled = !pos;
        $("#nextAction").disabled = pos === ruleHistory.length - 1;
      };
      $("#prevAction").onclick = () => { pos--; showStep(); };
      $("#nextAction").onclick = () => { pos++; showStep(); };
      showStep();
    }
    const queued = pendingEvents[0];
    const next = queued && (queued[0] === 'later' ? queued[1].key : queued[0] === 'answer' ? world.asking?.key : queued[0]);
    $('#twGo').insertAdjacentHTML('beforebegin', `<button class="btn" id="stepEvent">${queued ? 'Step event' : 'Step 50 ms'}</button>`);
    if (next) $('#tweak h2').textContent = 'Paused before ' + ruleName(G().cfg,next);
    $('#stepEvent').onclick = () => {
      if (pendingEvents.length) fireRules(pendingEvents.splice(0),true,true);
      else gameTick(.05);
      if (playing && world.asking && !pendingEvents.length) return setPause(false);
      if (playing) { setPause(true); $('#stepEvent').focus(); }
    };
    $("#twGo").onclick = () => setPause(false);
    $$("[data-tw]").forEach(i => i.onchange = () => { const [, t, , get, set] = rows.find(x => x[0] === i.dataset.tw); set(t === "bool" ? i.checked : t === "string" || t === "enum" ? i.value : i.value === "" ? get() : convert(+i.value, t)); if (t !== "bool") i.value = get(); drawGame(); drawHud(); });
    drawGame(); drawHud(); ($("[data-tw]") || $("#gPause")).focus({preventScroll:true});
  } else if (!quiet && playing) {
    if (pendingEvents.length) fireRules(pendingEvents.splice(0),true);
    if (!playing || paused) return;
    last = performance.now(); $("#cv").focus({preventScroll:true}); requestAnimationFrame(frame);
  }
}
function flash(ev, ids) {
  [$(`[data-tab="${ev}"]`) || $(`[data-fo="${folderOf(ev)}"]`), $(`[data-ev="${ownerOf(G().cfg, ev) || ev}"]`)].forEach(x => { if (!x) return; x.classList.add("fire"); clearTimeout(x._t); x._t = setTimeout(() => x.classList.remove("fire"), 450); });
  if (G().tab !== ev) return;
  ["ev", ...ids].forEach(id => { const el = $(`[data-n="${id}"]`); if (!el) return; el.classList.add("active"); clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove("active"), 450); });
}
/* Nothing should go on sounding in a tab that nobody is looking at. The game starts its loops again by itself. */
addEventListener("visibilitychange", () => { if (document.hidden) quietAll(); });
function gameTick(dt) {
  const dir = Object.values(held).reduce((a, [x, y]) => ({x:a.x + x, y:a.y + y}), {x:0, y:0});
  const hit = (pressed ? [["action", null]] : []).concat(fired ? [["fire", null]] : [], keyTaps.splice(0).flatMap(([k, up]) => G().cfg.funcs.filter(f => f.key === k && f.up === up && ownKey(f)).flatMap(f => f.of ? world.things.filter(t => t.k === f.of).map(t => [f.id, t]) : [[f.id, null]]))); pressed = fired = false;
  fireRules(hit.concat(moveWorld(world, dt, {x:Math.sign(dir.x), y:Math.sign(dir.y)})));
  world.marks.splice(0).forEach(([x, y]) => dust(x, y, lookOf(G().cfg.look, G().cfg).coin, 4));
}
function frame(t) {
  if (!playing || paused || S.at !== "game") return quietAll();
  const dt = Math.min(.25, Math.max(0, (t - last) / 1000)); stepFx(dt); last = t;
  for (let d = dt * world.rate; d > 1e-6 && playing && !paused && !world.asking; d -= .05) gameTick(Math.min(.05, d));
  if (paused) return quietAll();
  if (playing) { playTune(world.tune, world.rate * world.tuneFast, world.tuneLoud, slotTune(G().cfg,world.tune)); playLoops(world); } drawGame(); drawHud();
  if (playing) requestAnimationFrame(frame);
}
const asksKey = k => Object.values(G().rules).some(r => r.nodes.some(n => n.b === "held" && r.ops[n.id] === k));   // a key that some Is a key held? block wants to know about
const KEYS = {ArrowUp:[0,-1], ArrowDown:[0,1], ArrowLeft:[-1,0], ArrowRight:[1,0], w:[0,-1], s:[0,1], a:[-1,0], d:[1,0]};
addEventListener("keydown", e => { if (!playing || document.activeElement !== $("#cv") || e.ctrlKey || e.metaKey) return; const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (k === " " || k === "p" || k === "f" || G().cfg.funcs.some(f => f.key === k) || asksKey(k)) { e.preventDefault(); if (e.repeat) return; if (k === "p") return setPause(true); if (k === "f") fired = true; if (k === " ") pressed = true; tapKey(k); return; } if (KEYS[k]) { held[k] = KEYS[k]; e.preventDefault(); } if (k === "Escape") { stopGame(); refresh(); } });
addEventListener("keyup", e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; delete held[k]; tapKey(k, true); });

function drawHud() {
  const h = $("#hud"); if (!h || !world) return;
  const own = G().cfg.vars.filter(v => v.show && !v.each).map(v => v.name.toLowerCase()), game = n => own.includes(n.toLowerCase()) ? "Game " + n.toLowerCase() : n;   // a learner's own Seconds must not look like the built-in one
  const now = performance.now(), b = G().best, list = [[game("Score"), world.score, "int"], [game("HP"), world.hp, "int"], [game("Coins left"), world.left, "int"], [game("Seconds"), world.time, "int"], ...(G().cfg.rooms.length > 1 ? [[game("Room"), world.room, "int"]] : []), ...G().cfg.vars.filter(v => v.show && !v.each).map(v => [v.name, varOf(world, v.id), v.type])].concat(b ? [[game("Best"), b.score, "int"]] : []);
  if (playing) for (const id of graphState().watch) {
    const v = G().cfg.vars.find(v=>v.id===id && !v.each);
    if (v) list.push(['Watch '+v.name,spell(varOf(world,id)),v.type]);
    else if (id==='x'||id==='y') list.push(['Player '+id.toUpperCase(),(world.player[id]/SQ).toFixed(2),'float']);
    else if (id==='clock') list.push(['Elapsed',world.clock.toFixed(2)+' s','float']);
    else if (id==='room') list.push(['Watch room',world.room,'int']);
  }
  list.forEach(([t, v]) => { const w = hudWas[t]; if (!w) hudWas[t] = {v, at:-1e4}; else if (w.v !== v) { w.v = v; w.at = now; } });
  const html = list.map(([t, v, k]) => `<span class="t-${k} ${playing && t !== game("Seconds") && now - hudWas[t].at < 400 ? "hit" : ""}">${esc(t)} <span style="color:var(--c)">${esc(typeof v === "string" ? v || '""' : show(v))}</span></span>`).join("");
  if (h._h !== html) h.innerHTML = h._h = html;
}
function drawGame() {
  const cv = $("#cv"); if (!cv || !world) return;
  const plan = !playing && !world.over && (!!mark || (G().tab === "map" && !(S.guest && !S.guest.inside)));   // the numbered floor, for placing things
  if (world.cam && world.cam !== "all" && world.cam !== world.player && !world.things.includes(world.cam)) world.cam = null; const cam = G().cfg.view === "2d" || plan ? null : world.cam;   // Set the camera can overrule the view
  paint(cv, world, {look:G().cfg.look, follow:cam && cam !== "all" ? cam : undefined, view:cam === "all" ? "3d" : cam ? "follow" : plan && G().cfg.view === "follow" ? "3d" : G().cfg.view, live:playing && !paused, rings, plan, mark});
  if (plan) return;
  const x = cv.getContext("2d"), w = world, font = getComputedStyle(document.body).fontFamily;
  const banner = (t, y, size, more) => { x.textAlign = "center"; x.font = `600 ${size}px ${font}`; const l = Math.min(ARENA.w - 20, x.measureText(t).width + 40); x.fillStyle = "#16202e"; x.fillRect(ARENA.w / 2 - l / 2, y - size, l, size * 2 + (more ? 16 : 0)); x.fillStyle = "#fff"; x.fillText(t, ARENA.w / 2, y + 1, l - 16); if (more) { x.font = `600 12px ${font}`; x.fillText(more, ARENA.w / 2, y + size * .95, l - 12); } };
  drawBars(x, w, font); if (w.over) banner(w.over === "win" ? "You win" : "KO", 150, 34 * (calm.matches ? 1 : 1 + Math.sin(FX.pop / .35 * Math.PI) * .25), w.record ? "A new best" : `Score ${show(w.score)}, ${w.time} s`);
  else if (w.msgT > 0 && w.msg) banner(w.msg, 34, 15); else if (FX.room > 0) banner(`Room ${w.room}`, 150, 24); else if (!playing) banner("Press Play", 160, 20); else if (paused) banner("Paused", 160, 20);
}
const TINTS = {red:[.93,.2,.18], orange:[1,.55,.1], yellow:[1,.84,.15], green:[.22,.76,.36], blue:[.22,.5,1], purple:[.62,.35,.95], white:[1,1,1]}, tintCss = (t, cfg) => t.tint ? `rgb(${(hueOf(cfg, t.tint) || [1, 1, 1]).map(v => Math.round(v * 255))})` : null;
/* Speech above an object, on up to three lines. */
function bubble(x, text, a, b, font) {
  x.font = `600 12px ${font}`; const lines = [""]; String(text).split(" ").forEach(q => { const t = (lines[lines.length - 1] + " " + q).trim(); if (x.measureText(t).width > 130 && lines[lines.length - 1]) lines.push(q); else lines[lines.length - 1] = t; }); lines.length = Math.min(3, lines.length);
  const l = Math.min(200, Math.max(...lines.map(t => x.measureText(t).width)) + 16), h = lines.length * 15 + 8, c = Math.max(l / 2 + 4, Math.min(ARENA.w - l / 2 - 4, a)), top = Math.max(4, b - h - 8);
  x.fillStyle = "#16202e"; x.fillRect(c - l / 2 - 2, top - 2, l + 4, h + 4); x.fillStyle = "#fff"; x.fillRect(c - l / 2, top, l, h); x.beginPath(); x.moveTo(a - 6, top + h); x.lineTo(a + 6, top + h); x.lineTo(a, top + h + 7); x.fill(); x.fillStyle = "#16202e"; lines.forEach((t, i) => x.fillText(t, c, top + 12 + i * 15, l - 8));
}
/* What to write above an object: every Enum that it keeps for itself and that is shown on the screen. */
function tagOf(w, t) {
  const vs = w.cfg && w.cfg.vars && w.cfg.vars.filter(v => v.each && v.show); if (!vs || !vs.length || !w.game) return "";
  if (!w.tags) w.tags = Object.fromEntries(vs.map(v => [v.id, new Set(ruleKeys(w.cfg).filter(k => w.game.rules[k].nodes.some(n => n.b && n.b.endsWith(":" + v.id))).map(k => ownerOf(w.cfg, k)))]));
  return vs.filter(v => t.states && t.states[v.id] || t.own && w.tags[v.id].has(t.k)).map(v => stateOf(w, v, t)).join(", ");
}
/* Draws one frame of a world on a canvas: 3D underneath with labels on top, or everything flat. */
function paint(cv, w, o) {
  const x = cv.getContext("2d"), k = lookOf(o.look, w.cfg), r3 = o.view === "2d" ? null : get3D(), font = getComputedStyle(document.body).fontFamily, box = cv.parentNode;
  x.setTransform(3, 0, 0, 3, 0, 0); x.clearRect(0, 0, ARENA.w, ARENA.h); x.textAlign = "center"; x.textBaseline = "middle";
  const arena = w.cols ? w : ARENA, scale = Math.min(480 / arena.w, 320 / arena.h);
  const ox = (480 - arena.w * scale) / 2, oy = (320 - arena.h * scale) / 2;
  let at = (px, py) => [ox + px * scale, oy + py * scale, scale];
  if (r3) {
    if (r3.canvas.parentNode !== box) box.prepend(r3.canvas); r3.canvas.hidden = false;
    r3.draw(w, Object.assign({shake:FX.shake, flash:FX.flash}, o));
    at = (px, py, h) => { const [a, b, d] = r3.spot(px, py, h); return [a, b, Math.min(2.2, 640 / d)]; };
    const e = w.things.find(t => t.k === "exit"); if (e && e.comps.Mesh.on && o.exit !== false) { const [a, b, z] = at(e.x, e.y, 66); label(x, "Exit", a, b, 11 * z, font); }
  } else { if (get3D() && get3D().canvas.parentNode === box) get3D().canvas.hidden = true; x.save(); x.translate(ox, oy); x.scale(scale, scale); flat(x, w, k, font, o, arena); x.restore(); }
  if (o.plan) {
    const WIDE = arena.w / SQ, DEEP = arena.h / SQ, ARENA = arena;
    for (let i = 0; i <= WIDE; i += 2) { const [a, b] = at(i * SQ, ARENA.h + (r3 ? 16 : -8), 0); label(x, String(i), a, b, 13, font); }
    for (let i = 2; i <= DEEP; i += 2) { const [a, b] = at(r3 ? -16 : 10, i * SQ - (r3 || i < DEEP ? 0 : 22), 0); label(x, String(i), a, b, 13, font); }
    w.things.filter(t => t.k === "zone").forEach(t => { const [a, b] = at(t.x, t.y, 0); label(x, "Box " + t.no, a, b, 13, font); });
    if (o.mark) { const q = o.mark.map((v, i) => Math.max(0, Math.min(i ? ARENA.h : ARENA.w, v * SQ))), l = (...p) => { x.beginPath(); p.forEach(([u, v]) => x.lineTo(...at(u, v, 1))); x.lineWidth = 5; x.strokeStyle = "#16202e"; x.stroke(); x.lineWidth = 2.5; x.strokeStyle = "#ffc42e"; x.stroke(); }; l([0, q[1]], [ARENA.w, q[1]]); l([q[0], 0], [q[0], ARENA.h]); const [a, b] = at(q[0], q[1], 0); label(x, `X ${show(o.mark[0])}, Y ${show(o.mark[1])}`, Math.max(50, Math.min(ARENA.w - 50, a)), Math.max(14, b - 16), 15, font); }
  }
  if (w.light && !o.plan) shade(x, w, at);
  [...w.things, w.player].forEach(t => {   // HP bars and speech sit on top of everything
    if (!isOn(t, "Mesh") || o.dim) return; if (w.light === "torch" && t !== w.player && Math.hypot(t.x - w.player.x, t.y - w.player.y) > 100) return; const [a, b, z] = r3 ? at(t.x, t.y, 44 * t.size + t.z) : at(t.x, t.y - t.z - 24 * t.size), hp = (t.k === "enemy" || t.own) && t.comps.Health ? t.comps.Health.hp : null, hurt = hp !== null && hp < t.top;
    if (hurt) { const l = 30 * z, v = Math.max(0, hp / t.top); x.fillStyle = "#16202e"; x.fillRect(a - l / 2 - 1.5, b - 4, l + 3, 8); x.fillStyle = v > .5 ? "#49d17d" : v > .25 ? "#ffc42e" : "#ff5a3c"; x.fillRect(a - l / 2, b - 2.5, l * v, 5); }
    const tag = tagOf(w, t); if (tag) label(x, tag, Math.max(30, Math.min(ARENA.w - 30, a)), Math.max(10, b - (hurt ? 14 : 6)), 12, font);
    if (t.sayT > 0 && t.say) bubble(x, t.say, a, b - (hurt ? 6 : 0) - (tag ? 14 : 0), font);
  });
  FX.bits.forEach(b => { const [a, c, z] = r3 ? at(b.x, b.y0, Math.max(2, 14 + b.y0 - b.y)) : [b.x, b.y, 1]; x.globalAlpha = Math.min(1, b.t * 3); x.fillStyle = b.c; drawBit(x, b, a, c, z); }); x.globalAlpha = 1;
  FX.rings.forEach(b => { const q = 1 - b.t / .45, r = b.r * (.25 + .75 * q); x.globalAlpha = 1 - q; x.strokeStyle = b.c; x.lineWidth = 7 * (1 - q) + 1; x.beginPath(); for (let i = 0; i <= 24; i++) x.lineTo(...at(b.x + Math.cos(i * .2618) * r, b.y + Math.sin(i * .2618) * r, 3).slice(0, 2)); x.stroke(); });
  FX.words.forEach(b => { const [a, c] = r3 ? at(b.x, b.y0, 44 + b.y0 - b.y) : at(b.x, b.y); x.globalAlpha = Math.min(1, b.t * 3); label(x, b.s, Math.max(40, Math.min(ARENA.w - 40, a)), Math.max(12, c), 15, font); });
  x.globalAlpha = 1;
}
function label(x, t, a, b, size, font) { x.font = `600 ${size}px ${font}`; x.lineJoin = "round"; x.lineWidth = size / 4; x.strokeStyle = "#16202e"; x.strokeText(t, a, b); x.fillStyle = "#fff"; x.fillText(t, a, b); }
function flat(x, w, k, font, o, ARENA) {
  const seen = t => isOn(t, "Mesh"); x.fillStyle = k.bg; x.fillRect(0, 0, ARENA.w, ARENA.h); x.save();
  if (FX.shake) x.translate(Math.sin(FX.shake * 90) * 14 * FX.shake, Math.cos(FX.shake * 70) * 14 * FX.shake);
  x.strokeStyle = k.grid; x.lineWidth = 1; x.beginPath();
  for (let i = 40; i < ARENA.w; i += 40) { x.moveTo(i, 0); x.lineTo(i, ARENA.h); } for (let i = 40; i < ARENA.h; i += 40) { x.moveTo(0, i); x.lineTo(ARENA.w, i); } x.stroke();
  w.things.filter(t => t.k === "zone" && (seen(t) || o.rings || o.plan)).forEach(t => { const a = t.w * t.size, d = t.d * t.size; x.fillStyle = seen(t) ? "#3aa5ff40" : "#e0218a26"; x.strokeStyle = seen(t) ? "#3aa5ff" : "#e0218a"; x.lineWidth = 2.5; x.setLineDash([8, 5]); x.fillRect(t.x - a / 2, t.y - d / 2, a, d); x.strokeRect(t.x - a / 2, t.y - d / 2, a, d); x.setLineDash([]); });
  const grow = (t, y) => { x.save(); x.translate(t.x, y); x.scale(t.size, t.size); x.translate(-t.x, -y); };
  const lift = t => { if (t.z > 0) { x.fillStyle = "#0004"; x.beginPath(); x.ellipse(t.x, t.y + 12, 11, 5, 0, 0, 7); x.fill(); } return t.y - t.z; };
  w.things.forEach(t => {
    if (!seen(t) || t.k === "zone") return; const y = lift(t); grow(t, y);
    x.fillStyle = tintCss(t, w.cfg) || k[t.k] || "#fff"; x.strokeStyle = k.ink; x.lineWidth = 2.5; x.beginPath();
    if (t.own) drawShape(x, t, y, w);
    else if (t.k === "coin") { x.arc(t.x, y, 8, 0, 7); x.fill(); x.stroke(); }
    else if (t.k === "enemy") { for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 9 : 15; x.lineTo(t.x + Math.cos(a) * r, y + Math.sin(a) * r); } x.closePath(); x.fill(); x.stroke(); }
    else if (t.k === "wall") { x.globalAlpha = solid(t) ? 1 : .35; x.fillRect(t.x - 20, y - 20, 40, 40); x.lineWidth = 1.5; x.strokeStyle = k.bg; x.strokeRect(t.x - 19, y - 19, 38, 38); x.globalAlpha = 1; }
    else if (t.k === "door") { x.globalAlpha = solid(t) ? 1 : .35; x.fillStyle = tintCss(t, w.cfg) || "#8a5a2f"; x.fillRect(t.x - 20, y - 20, 40, 40); x.lineWidth = 2; x.strokeStyle = "#16202e"; x.strokeRect(t.x - 19, y - 19, 38, 38); x.fillStyle = "#ffc42e"; x.arc(t.x, y - 2, 5, 0, 7); x.fill(); x.fillRect(t.x - 2, y, 4, 10); x.globalAlpha = 1; }
    else if (t.k === "key") { [["#16202e", 7], [tintCss(t, w.cfg) || "#ffc42e", 3.5]].forEach(([c, l]) => { x.strokeStyle = c; x.lineWidth = l; x.beginPath(); x.arc(t.x - 6, y, 5, 0, 7); x.moveTo(t.x - 1, y); x.lineTo(t.x + 11, y); x.moveTo(t.x + 6, y); x.lineTo(t.x + 6, y + 5); x.moveTo(t.x + 11, y); x.lineTo(t.x + 11, y + 5); x.stroke(); }); }
    else if (t.k === "shot") { x.fillStyle = tintCss(t, w.cfg) || (t.from && t.from.k === "enemy" ? k.enemy : k.coin); x.lineWidth = 1.5; x.arc(t.x, y, 5, 0, 7); x.fill(); x.stroke(); }
    else if (t.k === "medkit") { x.fillStyle = tintCss(t, w.cfg) || "#fff"; x.strokeStyle = "#16202e"; x.rect(t.x - 13, y - 10, 26, 20); x.fill(); x.stroke(); x.beginPath(); x.lineWidth = 4; x.moveTo(t.x, y - 6); x.lineTo(t.x, y + 6); x.moveTo(t.x - 6, y); x.lineTo(t.x + 6, y); x.stroke(); }
    else { x.fillStyle = k.bg; x.rect(t.x - 15, y - 24, 30, 48); x.fill(); x.stroke(); x.fillStyle = k.ink; x.beginPath(); x.arc(t.x + 8, y + 2, 2.5, 0, 7); x.fill(); x.font = `600 11px ${font}`; x.fillText("Exit", t.x, y - 34); }
    x.restore();
  });
  const p = w.player;
  if (seen(p)) { const y = lift(p); grow(p, y); x.fillStyle = FX.flash ? k.coin : tintCss(p, w.cfg) || k.player; x.beginPath(); x.arc(p.x, y - 5, 10, Math.PI, 0); x.arc(p.x, y + 6, 10, 0, Math.PI); x.closePath(); x.fill(); x.fillStyle = k.eye; x.fillRect(p.x - 1, y - 8, 10, 6); x.restore(); }
  if (o.rings) [p, ...w.things].forEach(t => { if (!isOn(t, "Collider") || t.k === "zone") return; x.strokeStyle = isOn(t, "Mesh") ? "#1c9b57" : "#e0218a"; x.lineWidth = 1.5; x.beginPath(); if (solid(t)) { x.lineWidth = 2.5; x.strokeRect(t.x - 20 * t.size, t.y - 20 * t.size, 40 * t.size, 40 * t.size); return; } x.arc(t.x, t.y - t.z, (t.k === "player" ? 12 : sizeOf(t)) * t.size, 0, 7); x.stroke(); });
  x.restore();
}
addEventListener("resize", () => { if (S.at === "game" && !playing) drawGame(); });

/* ---------- Main menu scene: a small level run by five variables. Learners can take over the player. ---------- */
let show3 = null;
function homeStage() {
  const w = makeWorld({hp:100, speed:4.5, coins:6, enemies:2, medkits:0, chase:false, vars:[]}), st = {speed:4.5, chase:false, coins:6, text:"Hello!"}, keys = {}; w.score = 0; let mine = 0, cx = 150;   // cx: the camera drifts after the player
  clearFx(); if (get3D()) get3D().reset(); show3 = {w, st, on:!calm.matches};
  const cv = $("#hv"), hud = $("#hvN"), enemies = () => w.things.filter(t => t.k === "enemy");
  const pop = (t, c) => { if (!calm.matches) for (let i = 0; i < 9; i++) { const a = Math.random() * 6.28, v = 40 + Math.random() * 80; FX.bits.push({x:t.x, y:t.y, y0:t.y, vx:Math.cos(a) * v, vy:Math.sin(a) * v, t:.5, c}); } };
  const top = () => { while (w.left < st.coins) spawn(w, "coin"); while (w.left > st.coins) { const t = w.things.find(o => o.k === "coin"); w.things = w.things.filter(o => o !== t); w.left--; } };
  const paintIt = () => {
    const p = w.player, side = innerWidth <= 1020 ? 0 : 1; paint(cv, w, {look:homeLook(), view:"3d", live:show3.on, exit:false, cam:[cx + 8 + 26 * side, 560 + p.y * .1, 232, cx - 26 * side, 92 + p.y * (side ? .06 : .3), 18], fov:36});
    const r3 = get3D(), [a, b] = r3 ? r3.spot(w.player.x, w.player.y, 66 + w.player.z) : [w.player.x, w.player.y - 28]; if (st.text) label(cv.getContext("2d"), st.text, Math.max(50, Math.min(430, a)), Math.max(14, b), 7, getComputedStyle(document.body).fontFamily);
    const n = `Score ${w.score}`; if (hud.textContent !== n) hud.textContent = n;
  };
  let t0 = performance.now(); const me = show3;
  const tick = t => {
    if (show3 !== me || S.at !== "home") return; const dt = Math.min(.05, Math.max(0, (t - t0) / 1000)); t0 = t;
    if (me.on && !$("dialog[open]")) {
      w.player.comps.Movement.speed = st.speed; w.chase = st.chase; const p = w.player;
      const goal = w.things.filter(o => o.k === "coin").sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0], foe = enemies().find(e => Math.hypot(e.x - p.x, e.y - p.y) < 44);
      cx += (Math.max(80, Math.min(450, p.x)) - cx) * Math.min(1, dt * 3.2); const own = Object.values(keys); if (own.length) mine = 4; mine -= dt;   // it plays itself again four seconds after the last key
      if (foe && mine <= 0 && !p.z) { p.vz = 155; p.z = .01; }
      moveWorld(w, dt, mine > 0 ? own.reduce((a, [x, y]) => ({x:a.x + x, y:a.y + y}), {x:0, y:0}) : goal ? {x:goal.x - p.x, y:goal.y - p.y} : {x:0, y:0}).forEach(([k, o]) => { if (k === "coin") { pop(o, LOOKS[homeLook()].coin); if (mine > 0) sfx("coin"); w.things = w.things.filter(q => q !== o); w.left--; w.score++; } });
      top(); stepFx(dt); paintIt();
    }
    requestAnimationFrame(tick);
  };
  $("#hSpeed").oninput = e => { st.speed = +e.target.value; $("#hSpeedV").textContent = st.speed.toFixed(1); };
  $("#hCoins").oninput = e => { st.coins = +e.target.value; $("#hCoinsV").textContent = st.coins; top(); paintIt(); };
  $("#hChase").onclick = e => { st.chase = !st.chase; e.currentTarget.setAttribute("aria-checked", st.chase); $("#hChaseV").textContent = st.chase; };
  $("#hText").oninput = e => { st.text = e.target.value; paintIt(); };
  $("#hJump").onclick = () => hop();
  $("#hPause").textContent = me.on ? "Pause" : "Play"; $("#hPause").onclick = () => { me.on = !me.on; t0 = performance.now(); $("#hPause").textContent = me.on ? "Pause" : "Play"; };
  const hop = () => { if (!w.player.z) { w.player.vz = 155; w.player.z = .01; } if (!me.on) $("#hPause").click(); };
  cv.onkeydown = e => { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (e.ctrlKey || e.metaKey) return; if (KEYS[k]) { e.preventDefault(); keys[k] = KEYS[k]; if (!me.on) $("#hPause").click(); } if (k === " ") { e.preventDefault(); mine = 4; hop(); } };
  cv.onkeyup = e => delete keys[e.key.length === 1 ? e.key.toLowerCase() : e.key]; cv.onblur = () => Object.keys(keys).forEach(k => delete keys[k]);
  cv.onclick = () => { cv.focus({preventScroll:true}); hop(); };
  me.paint = paintIt; paintIt(); requestAnimationFrame(tick);
}

/* ---------- Test: screen ---------- */
let ans = null;
const T = (k = S.exam) => k === 2 ? S.test2 : S.test, Q = (k = S.exam) => k === 2 ? QUIZ2 : QUIZ;   // there is one test for each chapter
function openTest(k) { S.exam = k; go("test"); }
const examHtml = () => testOpen(1) && testOpen(2) ? `<div class="exams" role="group" aria-label="Which test">${[1, 2].map(k => `<button class="btn" data-exam="${k}" aria-pressed="${S.exam === k}">Chapter ${k}</button>`).join("")}</div>` : "";
const bindExam = () => $$("[data-exam]").forEach(b => b.onclick = () => openTest(+b.dataset.exam));
const mix = a => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [b[i], b[j]] = [b[j], b[i]]; } return b; };

function renderTest() {
  document.title = "Test | State & Pins";
  if (T().i >= Q().length) return renderResults();
  const i = T().i, q = Q()[i], v = q.v[T().tries % q.v.length];
  main.innerHTML = `<div class="quiz">${examHtml()}<h1>${S.exam === 2 ? "Chapter 2 test" : "Test"}: question ${i + 1} of ${Q().length}</h1><ol class="dots" aria-hidden="true">${Q().map((_, k) => `<li class="${k < i ? "was" : k === i ? "is" : ""}"></li>`).join("")}</ol>
    <h2>${esc(q.q || ({compare:"Build the check that matches this rule.", order:v[0]})[q.kind])}</h2><div class="qbody" id="q"></div><div class="strip" id="verdict" role="status" hidden></div>
    <div class="bar"><button class="btn main" id="check">Check my answer</button><span class="note" id="need" role="status"></span></div></div>`;
  bindExam(); L = {nodes:[], cols:1}; D = {wires:[], ops:{}};
  const {ready, right, lock} = QKIND[q.kind]($("#q"), v);
  $("#check").onclick = () => {
    const miss = ready(); if (miss) { $("#need").textContent = miss; return; }
    const ok = right(); T().marks[i] = ok; lock(); sfx(ok ? "right" : "wrong"); $("#need").textContent = "";
    const box = $("#verdict"); box.hidden = false; box.className = "strip " + (ok ? "win" : "guide");
    box.innerHTML = `<div><b>${ok ? "Correct." : "Not this time."}</b><span>${esc(typeof q.why === "function" ? q.why(v) : q.why)}${ok ? "" : q.at ? " The Bug lab is good practice for this." : ` Level ${q.lv + 1} covers this.`}</span></div>`;
    const b = $("#check"); b.textContent = i === Q().length - 1 ? "See my results" : "Next question"; b.focus();
    T().i = i + 1;
    if (T().i === Q().length) { const n = T().marks.filter(Boolean).length, was = T().done; T().done = {marks:T().marks.slice(), of:Q().length, best:was && was.of === Q().length ? Math.max(n, was.best) : n}; }
    save(); b.onclick = () => go("test");
  };
}
const freeze = () => $$("#q button, #q select, #q input").forEach(b => b.disabled = true);
const QKIND = {
  sort(el, v) {
    const items = mix(v), at = {}, bins = Q()[T().i].bins || ["int","float","bool","string"], nm = b => TYPES[b] ? TYPES[b].name : b; let hold = null, locked = false;
    const place = (i, b) => { at[i] = b; hold = null; draw(); const c = $(`[data-c="${i}"]`); if (c) c.focus(); };
    const chip = i => `<button class="chip ${locked && at[i] !== items[i][1] ? "no" : ""}" data-want="${nm(items[i][1])}" data-c="${i}" aria-pressed="${hold === i}">${esc(items[i][0])}</button>`;
    const draw = () => {
      el.innerHTML = `<p class="note">Select one, then select where it goes. You can also drag.</p><div class="chips" style="margin-top:10px">${items.map((_, i) => at[i] ? "" : chip(i)).join("")}</div><div class="bins">${bins.map(b => `<div class="bin t-${b}" data-b="${b}"><button aria-label="Put it in ${nm(b)}">${TYPES[b] ? glyph(b) : ""}${nm(b)}</button><div class="chips" style="color:var(--ink)">${items.map((_, i) => at[i] === b ? chip(i) : "").join("")}</div></div>`).join("")}</div>`;
      if (locked) return freeze();
      $$("[data-c]", el).forEach(c => {
        const i = +c.dataset.c;
        c.onclick = e => { e.stopPropagation(); if (justDragged) return; hold = hold === i ? null : i; draw(); $(`[data-c="${i}"]`).focus(); };
        c.onpointerdown = e => { if (e.button) return; const x = e.clientX, y = e.clientY; drag = {x, y, on:false, move:m => { c.style.transform = `translate(${m.clientX - x}px,${m.clientY - y}px)`; c.style.pointerEvents = "none"; },
          drop:m => { const t = m && document.elementFromPoint(m.clientX, m.clientY), b = t && t.closest(".bin"); if (b) place(i, b.dataset.b); else draw(); }}; };
      });
      $$(".bin", el).forEach(b => b.onclick = () => { if (hold != null && !justDragged) place(hold, b.dataset.b); });
    };
    draw();
    return {ready:() => items.every((_, i) => at[i]) ? "" : "Place every one first.", right:() => items.every((x, i) => at[i] === x[1]), lock() { locked = true; draw(); }};
  },
  choose(el, v) {
    L = quizGraph(v); D = {wires:L.start.slice(), ops:{}}; let pickd = null;
    el.innerHTML = `<p class="note" style="margin-bottom:10px">Follow the signal, then select the node.</p>${boardHtml("choose")}`;
    bindBoard(); refreshPins(null);
    $$("[data-ch]").forEach(b => b.onclick = () => { pickd = b.dataset.ch; $$("[data-ch]").forEach(x => x.setAttribute("aria-pressed", x === b)); });
    return {ready:() => pickd ? "" : "Select a node first.", right:() => pickd === v[0], lock:freeze};
  },
  compare(el, v) {
    const [rule, name, , good, samples] = v;
    el.innerHTML = `<p class="big">${esc(rule)}</p><div class="big" style="margin-top:22px"><span>${name}</span><select id="cOp" aria-label="Operator"><option value="">Choose…</option>${Object.entries(OPS).map(([k, t]) => `<option value="${esc(k)}">${esc(sign(k))} ${t}</option>`).join("")}</select><input type="number" id="cN" aria-label="Number"></div>
      <table class="samples"><caption class="vh">What your check answers</caption><tr><th scope="row">${name}</th>${samples.map(s => `<td>${s}</td>`).join("")}</tr><tr><th scope="row">Your check says</th>${samples.map((_, i) => `<td id="s${i}">?</td>`).join("")}</tr></table>`;
    const val = () => [$("#cOp").value, $("#cN").value];
    const upd = () => { const [o, n] = val(); samples.forEach((s, i) => $("#s" + i).textContent = o && n !== "" ? ({">":s > n, "<":s < n, "==":s == n, "!=":s != n, ">=":s >= n, "<=":s <= n})[o] : "?"); };
    $("#cOp").onchange = $("#cN").oninput = upd;
    return {ready:() => val().every(x => x !== "") ? "" : "Choose an operator and type a number.", right:() => good.includes($("#cOp").value + ":" + (+$("#cN").value)), lock:freeze};
  },
  order(el, v) {
    const want = v[1]; let list; do list = mix(want); while (list.every((x, i) => x === want[i])); let locked = false;
    const shift = (i, d) => { const j = i + d; if (j < 0 || j >= list.length) return; [list[i], list[j]] = [list[j], list[i]]; const s = list[j]; draw(); const li = $$(".seq li").find(l => l.dataset.s === s); const b = $(`[data-d="${d}"]`, li); (b.disabled ? $("button:not(:disabled)", li) : b).focus(); };
    const draw = () => {
      el.innerHTML = `<p class="note" style="margin-bottom:10px">Drag the steps, or use the buttons.</p><ol class="seq">${list.map((s, i) => `<li data-s="${esc(s)}"><span>${esc(s)}</span><button class="btn" data-d="-1" ${i ? "" : "disabled"} aria-label="Move up: ${esc(s)}">Up</button><button class="btn" data-d="1" ${i < list.length - 1 ? "" : "disabled"} aria-label="Move down: ${esc(s)}">Down</button></li>`).join("")}</ol>`;
      if (locked) return freeze();
      $$(".seq li", el).forEach((li, i) => {
        $$("button", li).forEach(b => b.onclick = () => shift(i, +b.dataset.d));
        li.onpointerdown = e => {
          if (e.button || e.target.closest("button")) return;
          drag = {x:e.clientX, y:e.clientY, on:false, drop:draw, move:m => {
            const all = $$(".seq li", el), me = all.find(l => l.dataset.s === li.dataset.s); me.classList.add("hold");
            const over = all.find(l => l !== me && m.clientY > l.getBoundingClientRect().top && m.clientY < l.getBoundingClientRect().bottom);
            if (over) { const a = all.indexOf(me), b = all.indexOf(over); a < b ? over.after(me) : over.before(me); list = $$(".seq li", el).map(l => l.dataset.s); }
          }};
        };
      });
    };
    draw();
    return {ready:() => "", right:() => list.every((x, i) => x === want[i]), lock() { locked = true; draw(); }};
  },
  trace(el, v) {
    el.innerHTML = `<p><b>Enemy HP list:</b></p><div class="chips" style="margin:8px 0 18px">${v[0].map(n => `<span class="chip">${n}</span>`).join("")}</div>
      <pre><code>Alive = 0
For each HP in the list
    If HP > 0
        Alive = Alive + 1
Completed: Display = Alive</code></pre><div class="big" style="margin-top:18px"><label for="tN">Display</label><input type="number" id="tN"></div>`;
    return {ready:() => $("#tN").value !== "" ? "" : "Type a number first.", right:() => +$("#tN").value === v[1], lock:freeze};
  },
  wire(el) {
    L = QUIZ_WIRE; D = {wires:[], ops:{}}; picked = null;
    el.innerHTML = `<div class="strip" id="strip" role="status"></div>${boardHtml("play")}`;
    bindBoard(); refresh();
    return {ready:() => D.wires.length ? "" : "Wire at least one event first.", right:() => simulate(L, D.wires, D.ops).ok, lock() { picked = null; refresh(); $("#strip").hidden = true; freeze(); }};
  },
  parts(el, v) {
    const on = new Set(), comps = LEVELS[6].comps;
    el.innerHTML = `<p class="big">${esc(v[0])}</p><div class="node" style="max-width:420px;margin-top:20px">${Object.entries(comps).map(([c, t]) => `<button class="sw" role="switch" aria-checked="false" data-q="${c}"><span>${c}<small>${esc(t)}</small></span></button>`).join("")}</div>`;
    $$("[data-q]").forEach(b => b.onclick = () => { const c = b.dataset.q; on.has(c) ? on.delete(c) : on.add(c); b.setAttribute("aria-checked", on.has(c)); });
    return {ready:() => on.size ? "" : "Switch on at least one component.", right:() => on.size === v[1].length && v[1].every(c => on.has(c)), lock:freeze};
  },
  number(el, v) {
    el.innerHTML = `<pre style="margin-top:14px"><code>${esc(v[0])}</code></pre><div class="big" style="margin-top:18px"><label for="tN">${esc(v[1])}</label><input type="number" id="tN"></div>`;
    return {ready:() => $("#tN").value !== "" ? "" : "Type a number first.", right:() => +$("#tN").value === v[2], lock:freeze};
  },
  blame(el, v) {
    const f = FAULTS[v]; L = faultGraph(f); D = {wires:L.start.slice(), ops:{}}; let pickd = null;
    el.innerHTML = `<p class="said" style="font-size:1.2rem;margin-bottom:14px">${esc(f.say)}</p>${boardHtml("suspect")}`;
    bindBoard(); refreshPins(null);
    $$("[data-ch]").forEach(b => b.onclick = () => { pickd = b.dataset.ch; $$("[data-ch]").forEach(x => x.setAttribute("aria-pressed", x === b)); });
    return {ready:() => pickd ? "" : "Select a node first.", right:() => pickd === f.right, lock:freeze};
  },
  code(el, v) {
    const [text, gaps] = v || ["void OnTriggerEnter(Collider other)\n{\n    Health health = @0;\n    if (health @1 null)\n        @2;\n}", CODE_GAPS];
    const gap = i => `<select data-gap="${i}" aria-label="Gap ${i + 1}"><option value="">Choose…</option>${gaps[i][1].map(o => `<option>${esc(o)}</option>`).join("")}</select>`;
    el.innerHTML = `<pre style="line-height:2.5"><code>${esc(text).replace(/@(\d)/g, (_, i) => gap(+i))}</code></pre>`;
    const got = () => $$("[data-gap]").map(s => s.value);
    return {ready:() => got().every(Boolean) ? "" : "Fill all three gaps first.", right:() => got().every((g, i) => g === gaps[i][0]), lock:freeze};
  }
};
function renderResults() {
  const m = T().done.marks, n = m.filter(Boolean).length, of = m.filter(x => x != null).length, more = Q().length - of;   // more: questions added since this learner took the test
  main.innerHTML = `<div class="quiz">${examHtml()}<h1>You got ${n} of ${of}</h1><p class="note" style="font-size:1.1rem;margin-top:8px">${more ? `The test now has ${more} new questions. Take it again to try them.` : n === of ? "Every topic is secure. Your game is a good place to use them all." : "The topics below marked \"to revisit\" show where to practise next. A retake uses some different questions."}</p>
    <ul class="res">${Q().map((q, i) => `<li><b>${q.topic}</b><span>${m[i] == null ? "New question" : m[i] ? "Secure" : "To revisit"}</span>${m[i] ? "" : `<button class="btn" data-rv="${q.at || q.lv}">${q.at ? "Open the Bug lab" : `Open level ${q.lv + 1}`}</button>`}</li>`).join("")}</ul>
    <div class="bar"><button class="btn main" id="rSum">See my summary</button><button class="btn" id="again">Take it again</button>${S.exam === 1 && !testOpen(2) ? '<button class="btn" id="rCh2">Go on to chapter 2</button>' : ""}<button class="btn" id="rGame">Improve my game</button></div></div>`;
  bindExam(); if ($("#rCh2")) $("#rCh2").onclick = () => { const k = LEVELS.findIndex((l, j) => j >= CH1 && j < CH2 && !S.l[j].solved); S.open = Math.max(S.open, CH1); go(levelOpen(k) ? k : CH1); };
  $$("[data-rv]").forEach(b => b.onclick = () => { if (b.dataset.rv === "bug") return openBug(null); const i = +b.dataset.rv; unlock(i); go(i); });
  $("#rSum").onclick = openSummary;
  $("#again").onclick = () => { T().tries++; T().i = 0; T().marks = []; go("test"); };
  $("#rGame").onclick = () => { S.openGame = true; go("game"); };
  setTimeout(() => { if (S.at === "test" && S.exam === 1) celebrate("Test finished", "wizard"); }, 700);
}

/* ---------- Summary ---------- */
/* The choices made on one block, in words, such as: at least 0 */
const settingOf = (x, wires, ops) => [...x.ins.filter(p => p.num && !wires.some(w => w.endsWith(`>${x.id}.${p.id}`))).map(p => `${p.label} ${pinNum(x, p.id, ops)}`), ...x.ins.filter(p => p.typed != null && !wires.some(w => w.endsWith(`>${x.id}.${p.id}`))).map(p => `${p.label} ${show(pinVal(x, p.id, ops))}`), x.ops && ops[x.id] ? (x.plain ? ops[x.id] : x.ops[ops[x.id]]) : "", (x.num && !wires.some(w => w.endsWith(">" + x.id + "." + x.num.pin))) || (x.ops && x.lit != null) ? numOf(x, ops) : "", x.text != null && !wires.some(w => w.endsWith(`>${x.id}.${x.pin}`)) ? `"${textOf(x, ops)}"` : ""].filter(b => b !== "").join(" ");
function describe(lv, wires, ops) {
  const out = [];
  lv.nodes.forEach(x => { const set = settingOf(x, wires, ops); if (set) out.push(`  - ${x.title} is set to ${set}`); });
  wires.forEach(w => { const [f, t] = w.split(">").map(r => pinIn(lv, r)); out.push(`  - ${f.n.title} [${f.p.label}] goes to ${t.n.title} [${t.p.label}]`); });
  return out;
}
function summaryText() {
  const out = ["State & Pins: session summary", ...(S.name.trim() ? ["Name: " + S.name.trim()] : []), "Date: " + new Date().toLocaleDateString("en-GB", {day:"numeric", month:"long", year:"numeric"}), `Levels solved: ${solvedCount()} of ${LEVELS.length}`, ...CHAPTERS.map((c, i) => `  - Chapter ${i + 1}, ${c.name}: ${chapterDone(i)} of ${chapterSize(i)}`)];
  const g = S.game;
  if (g.played) { const m = goalsMet(g), more = m.slice(MAIN_GOALS).filter(Boolean).length; out.push(`Game goals met: ${m.slice(0, MAIN_GOALS).filter(Boolean).length} of ${MAIN_GOALS}`); if (more) out.push(`Game challenges met: ${more} of ${GOALS.length - MAIN_GOALS}`); }
  const said = S.l.map((d, i) => d.solved && d.guess != null ? [d.guess === LEVELS[i].predict.right, d.sure] : null).filter(Boolean), sure = said.filter(x => x[1] === 3);
  if (said.length) out.push(`Predictions that were right: ${said.filter(x => x[0]).length} of ${said.length}${sure.length ? `. When I was certain: ${sure.filter(x => x[0]).length} of ${sure.length}` : ""}`);
  if (S.l.some(d => d.exp)) out.push(`Stretch tasks solved: ${S.l.filter(d => d.exp).length} of ${LEVELS.length}`);
  if (builtMechs().length) out.push(`Mechanics built: ${builtMechs().map(r => r.name).join(", ")}`);
  if (bugsFixed()) out.push(`Bugs fixed: ${bugsFixed()} of ${BUGS.length}`);
  [1, 2].forEach(k => { const t = T(k); if (t.done) out.push(`Chapter ${k} test: ${t.done.marks.filter(Boolean).length} of ${t.done.marks.filter(x => x != null).length}${t.tries ? ` (best ${t.done.best}, attempt ${t.tries + (t.i ? 1 : 0)})` : ""}`); });
  LEVELS.forEach((lv, i) => {
    const d = S.l[i]; if (!d.solved && d.guess == null) return;
    out.push("", `LEVEL ${i + 1}: ${lv.title} (${lv.concept})`, `Goal: ${lv.brief}`);
    if (d.guess != null) out.push(`My prediction: ${lv.predict.opts[d.guess]}${d.sure ? ` (${SURE[d.sure].toLowerCase()})` : ""}`);
    if (!d.solved) { out.push("Status: in progress"); return; }
    const b = d.built || {wires:[], ops:{}};
    out.push(`What I found out: ${lv.predict.after}`, "My working logic:");
    if (b.parts) lv.nodes.forEach(n => out.push(`  - ${n.title}: ${b.parts[n.id].join(", ")}`));
    out.push(...describe(lv, b.wires, b.ops));
    if (d.exp) out.push(`Stretch task solved: ${lv.exp.q}`);
    out.push(lv.just[0], `  ${d.just.trim() || "(not answered yet)"}`, lv.reflect[0], `  ${d.refl.trim() || "(not answered yet)"}`);
  });
  if (g.played) {
    const c = g.cfg, ok = goalsMet(g);
    out.push("", `MY GAME: ${c.title}`, `Settings: speed ${c.speed}, HP ${c.hp}, coins ${c.coins}, enemies ${c.enemies}, medkits ${c.medkits}, enemies ${c.chase ? "chase the player" : "wander"}`, ...c.rooms.map((r, i) => `Room ${i + 1}: ${Object.entries(MARKS).filter(([m]) => m !== "p" && m !== "x").map(([m, k]) => [r.split(m).length - 1, k]).filter(([n]) => n).map(([n, k]) => `${n} ${n === 1 ? k : MANY[k]}`).concat(objsOf(c).map(o => [r.split(markOf(o.id)).length - 1, o]).filter(([n]) => n).map(([n, o]) => `${n} ${o.name}`)).join(", ") || "empty"}`), ...(objsOf(c).length ? ["Classes I made:", ...c.objs.map(o => `  - ${o.name}: ${["Transform", ...o.comps].join(", ")}`)] : []), ...(c.vars.length ? ["My variables:", ...c.vars.map(v => `  - ${v.name}: ${TYPES[v.type].name}${v.type === "ref" ? "" : v.type === "enum" ? ` with ${listed(v.names.map(n => n.name))}, starts at ${startOf(v)}${v.each ? ", and each actor has its own" : ""}` : ", starts at " + show(v.start)}`)] : []), ...(c.boxes.length ? ["Trigger boxes:", ...c.boxes.map((b, i) => `  - Box ${i + 1}: X ${b.x}, Y ${b.y}, ${b.w} wide, ${b.d} deep, ${b.show ? "visible" : "hidden"}`)] : []), "Goals:");
    GOALS.forEach((o, i) => { if (!o.more || ok[i]) out.push(`  - ${o.title}${o.more ? " (challenge)" : ""}: ${ok[i] ? "met" : "not met yet"}`); });
    ruleKeys(c).forEach(k => { const r = g.rules[k]; if (r.wires.length) out.push(isFn(k) ? `${isEv(fnOf(c, k)) ? "Custom event" : "Function"}, ${ruleName(c, k)}. ${startsOn(c, k)}:` : `Event, ${ruleName(c, k)}:`, ...describe(ruleLevel(k, r, c), r.wires, r.ops)); });
    out.push("What did I improve, and why?", `  ${g.note.trim() || "(not answered yet)"}`);
  }
  if (bugsFixed()) out.push("", "BUGS I FOUND AND FIXED", ...BUGS.flatMap((b, i) => S.bugs[i] && S.bugs[i].solved ? [`  - ${b.title} (${b.kind.toLowerCase()}): ${b.why}`] : []));
  [1, 2].forEach(k => { const t = T(k); if (t.done) out.push("", `CHAPTER ${k} TEST`, ...Q(k).map((q, i) => `  - ${q.topic}: ${t.done.marks[i] == null ? "not tried yet" : t.done.marks[i] ? "secure" : "to revisit"}`)); });
  const tick = S.tickets.concat(S.lesson && S.lesson.note.trim() ? [{title:S.lesson.title, q:S.lesson.exit, a:S.lesson.note.trim()}] : []);
  if (tick.length) out.push("", "LESSON QUESTIONS", ...tick.flatMap(t => [`  ${t.title}: ${t.q}`, `    ${t.a}`]));
  const duels = DUELS.filter((x, i) => duelDone(i)); if (duels.length) out.push("", "TWO WAYS TO BUILD IT", ...DUELS.flatMap((x, i) => duelDone(i) ? [`${x.title}`, ...x.cases.map(([s], k) => `  - ${s} I chose: ${(x[duelOf(i).p[k]] || x.a)[0]}`), `  When my answer would change: ${duelOf(i).note.trim() || "(not answered yet)"}`] : []));
  const made = WORKS.filter(x => workBegun(x.id)); if (made.length) out.push("", "ENGINE WORKSHOP", ...made.flatMap(x => { const w = workOf(x.id), e = ["ue", "cs"].filter(k => Object.values(w[k].s).concat(Object.values(w[k].t)).some(Boolean)); return [`${x.title}${e.length ? ` (${e.map(k => ENG[k]).join(" and ")})` : ""}: ${workDone(x.id) ? "built and tested" : "in progress"}`, `  My plan: ${w.plan.trim() || "(not answered yet)"}`, `  ${x.think}`, `  ${w.note.trim() || "(not answered yet)"}`]; }));
  if (jamOk(S.jam)) out.push("", `GAME JAM CARDS: ${jamText(S.jam)}`);
  return out.join("\n");
}
function openSummary() {
  if (timer) pause();
  if (playing) { stopGame(); refresh(); }
  const n = solvedCount(), d = $("#sum");
  d.innerHTML = `<h2 id="sumH">${n === LEVELS.length ? "Every level solved" : `${n} of ${LEVELS.length} levels solved so far`}</h2>
    <p>Copy this into your coursework, blog or submission box. You can edit it here first.</p>
    <label for="nm">Your name (optional)</label><input class="txt" id="nm" autocomplete="off" value="${esc(S.name)}">
    <label for="sumT" class="vh">Summary text</label><textarea id="sumT" spellcheck="true"></textarea>
    <div class="row"><button class="btn main" id="copy">Copy summary</button><button class="btn" id="close">Close</button><span role="status" id="copyMsg"></span></div>`;
  $("#sumT").value = summaryText();
  $("#nm").oninput = e => { const old = summaryText(); S.name = e.target.value; save(); const t = $("#sumT"); if (t.value === old) t.value = summaryText(); else t.value = t.value.replace(/^(.*)\n(?:Name: .*\n)?/, (m, a) => a + "\n" + (S.name.trim() ? "Name: " + S.name.trim() + "\n" : "")); };
  $("#close").onclick = () => d.close();
  $("#copy").onclick = async () => {
    const ok = await copyFrom($("#sumT"));
    $("#copyMsg").textContent = ok ? "Copied. Paste it into your work." : "Your browser blocked copying. The text is selected, so press Ctrl+C (Cmd+C on a Mac).";
  };
  d.showModal();
}

/* ---------- Lecturer controls ---------- */
function drawLecturer(confirming) {
  const el = $("#lect");
  el.innerHTML = confirming
    ? '<span>Erase all progress, the game and written answers on this device?</span><button class="btn main" id="yes">Erase everything</button><button class="btn" id="no">Keep it</button>'
    : `<div class="grp"><h2 tabindex="-1">Lecturer controls</h2><button class="btn main" id="jPlan">Lesson plans</button><button class="btn" id="jVote">Class vote</button><label for="jClock">Timer</label> <select class="txt" id="jClock"><option value="">Choose</option>${[1, 2, 5, 10, 15, 20, 30, 45].map(m => `<option value="${m}">${m} minute${m > 1 ? "s" : ""}</option>`).join("")}</select><button class="btn" id="jHide">Hide these controls</button></div><span>Jump to level</span>${LEVELS.map((l, i) => `<button class="btn" data-j="${i}" title="${esc(l.title)}" aria-label="Jump to level ${i + 1}: ${esc(l.title)}">${i + 1}</button>`).join("")}<button class="btn" id="jBug">Bug lab</button><button class="btn" id="jGame">My Game</button><button class="btn" id="jTest">Test</button><button class="btn" id="jTest2">Chapter 2 test</button><button class="btn" id="wipe">Reset progress</button><span>Jumping unlocks that part, and lets you skip a level's prediction.</span>${canLink ? `<span class="lnk"><label for="lnk">Send your class a link to</label> <select class="txt" id="lnk">${CHAPTERS.map((c, ci) => `<optgroup label="Chapter ${ci + 1}: ${c.name}">${LEVELS.map((l, i) => chapterOf(i) === ci ? `<option value="level-${i + 1}">Level ${i + 1}: ${esc(l.title)}</option>` : "").join("")}</optgroup>`).join("")}<option value="workshop">Engine workshop</option><option value="two-ways">Two ways to build it</option><option value="jam">Game jam</option><option value="arcade">Arcade</option><option value="bug-lab">Bug lab</option><option value="game">My Game</option><option value="test">Chapter 1 test</option><option value="test-2">Chapter 2 test</option></select> <button class="btn" id="lnkGo">Copy link</button> <span role="status" id="lnkSaid"></span></span>` : ""}`;
    if ($("#lnkGo")) $("#lnkGo").onclick = async () => { const to = linkTo($("#lnk").value); $("#lnkSaid").textContent = await copyText(to) ? "Copied. The link opens that part, even if it is still locked." : `Copy this link: ${to}`; };
  if (confirming) {
    $("#no").onclick = () => { drawLecturer(false); $("#wipe").focus(); };
    $("#yes").onclick = () => { S = Object.assign(blank(), {theme:S.theme, mute:S.mute, seen:[]}); goalShown = null; goalHint = {}; mt = null; drawLecturer(false); go("home"); };
    $("#no").focus();
  } else {
    $$("[data-j]").forEach(b => b.onclick = () => { const i = +b.dataset.j; unlock(i); S.l[i].skip = true; go(i); });
    $("#jPlan").onclick = () => { plan = null; go("teach"); }; $("#jVote").onclick = () => go("vote"); $("#jHide").onclick = () => { showStaff(false); $("#homeBtn").focus(); }; $("#jClock").onchange = e => { startClock(+e.target.value); e.target.value = ""; };
    $("#jBug").onclick = () => { S.openBugs = true; openBug(null); };
    $("#jGame").onclick = () => { S.openGame = true; go("game"); };
    $("#jTest").onclick = () => { S.openTest = true; openTest(1); }; $("#jTest2").onclick = () => { S.openTest2 = true; openTest(2); };
    $("#wipe").onclick = () => drawLecturer(true);
  }
}

S.lesson = lessonOk(S.lesson); if (["teach", "vote"].includes(S.at)) S.at = "home";
if (!follow()) render();
