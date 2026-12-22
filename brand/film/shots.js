// The film, as a function of time. Every moment returns a camera and a list of things to draw.
import { M, add, sub, scl, norm, lerp3 } from './gl.js';
import { glyphItems } from './text.js';

export const BT = 60 / 140, PH = .0299;
export const B = (k) => PH + k * BT;
export const SPLICE = B(64);
export const END = SPLICE + (43.911 - 41.173);

// ---- easing and helpers ----
const cl = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
const seg = (t, a, b) => cl((t - a) / (b - a));
const mix = (a, b, k) => a + (b - a) * k;
const E = {
  o2: (x) => 1 - (1 - x) ** 2, o3: (x) => 1 - (1 - x) ** 3, o5: (x) => 1 - (1 - x) ** 5,
  i2: (x) => x * x, i3: (x) => x ** 3, i4: (x) => x ** 4,
  io2: (x) => (x < .5 ? 2 * x * x : 1 - (-2 * x + 2) ** 2 / 2),
  io3: (x) => (x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2),
  io5: (x) => (x < .5 ? 16 * x ** 5 : 1 - (-2 * x + 2) ** 5 / 2),
  expo: (x) => (x >= 1 ? 1 : 1 - 2 ** (-10 * x)),
  expoIn: (x) => (x <= 0 ? 0 : 2 ** (10 * x - 10)),
};
// a damped spring, s seconds after release
const spring = (s, f = 2.4, d = .42) => (s <= 0 ? 0 : 1 - Math.exp(-d * 2 * Math.PI * f * s) * Math.cos(2 * Math.PI * f * Math.sqrt(1 - d * d) * s));
const R = (i, k = 0) => { const x = Math.sin(i * 127.1 + k * 311.7 + 17.3) * 43758.5453; return x - Math.floor(x); };
const len = (v) => Math.hypot(v[0], v[1], v[2]);
// char index -> [word, index in word]
const words = (line) => { const m = {}; let w = 0, n = 0; line.glyphs.forEach((g) => { if (g.space) { w++; n = 0; return; } m[g.i] = [w, n++]; }); return m; };
const bez = (p0, p1, p2, p3, u) => { const a = 1 - u; return [0, 1, 2].map((i) => a * a * a * p0[i] + 3 * a * a * u * p1[i] + 3 * a * u * u * p2[i] + u * u * u * p3[i]); };

// ---- colour (linear) ----
const CREAM = [1.0, .905, .76];
const RED = [.68, .012, .03];
const YEL = [.96, .72, .004];
const hdr = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

// ---- words ----
const PROMPT = 'turn this into a reel, on the beat';
export const STRINGS = {
  D: ['hours of footage.', 'the agents', 'cut it.', 'cut on the beat.', 'every cut', 'stays yours.', 'sound', 'looks', 'captions', 'kinevo'],
  U: ['the video editor where agents cut.'],
  B: ['best trip of my life'],
  S: [],
  C: ['V1', 'A1', 'A2', 'T1', '9:16', '8 cuts · on the beat', '30 s · made for reels', 'mac · windows · linux'],
};

// ---- the cast ----
const ORDER = [1, 2, 0, 3, 4, 5, 1, 0]; // the reel's worlds, clip by clip
const VAR = [.1, .3, .2, .4, .2, .3, .6, .7];
const WIDTH = [2, 2, 3, 2, 2, 2, 1, 2]; // beats per clip, 16 in all
const LAND = [B(18), B(20), B(22), B(24), B(26), B(28), B(29), B(30)];
const FLY = .62;

const FIELD = Array.from({ length: 46 }, (_, i) => {
  const z = -6 - R(i, 1) ** .8 * 66;
  const dist = 26 - z, hw = dist * Math.tan(17.5 * Math.PI / 180) * 1.78, hh = dist * Math.tan(17.5 * Math.PI / 180);
  let x = (R(i, 2) * 2 - 1) * hw * .95, y = (R(i, 3) * 2 - 1) * hh * .92;
  if (Math.abs(x) < 7 && Math.abs(y) < 4 && z > -20) x += Math.sign(x || 1) * 8;
  const s = .85 + R(i, 4) * .5;
  return { i, p: [x, y, z], s, size: [3.2 * s, 1.8 * s], r: [(R(i, 5) - .5) * .35, (R(i, 6) - .5) * .9, (R(i, 7) - .5) * .12], v: [(R(i, 8) - .5) * .25, (R(i, 9) - .5) * .18, (R(i, 10) - .5) * .2], slot: i % 12 };
});
// the field tile each clip is pulled from: same world, near the camera, spread out
const PICK = (() => {
  const used = new Set();
  return ORDER.map((id, k) => {
    const c = FIELD.filter((f) => f.slot % 6 === id && !used.has(f.i)).sort((a, b) => (b.p[2] - a.p[2]) + (Math.abs(a.p[0] - (k - 3.5) * 5) - Math.abs(b.p[0] - (k - 3.5) * 5)) * .3)[0];
    used.add(c.i);
    return c.i;
  });
})();

const fieldWorld = (slot, t) => ({ id: slot % 6, v: slot < 6 ? .12 : .62, t: t * .9 + slot * .37 + 1, w: 480, h: 270, slot: 'f' + slot });
const fieldAt = (f, t) => ({ p: add(f.p, scl(f.v, t)), r: [f.r[0] + Math.sin(t * .3 + f.i) * .03, f.r[1] + t * .012 * (f.i % 2 ? 1 : -1), f.r[2]] });

// ---- small builders ----
function solid(M_, size, color, o = {}) { if (size.length === 4) { o = color || {}; color = size; size = [1, 1]; } return { kind: 'solid', M: M_, size, color, radius: o.radius ?? 0, alpha: o.alpha ?? 1, border: o.border, color2: o.color2, glowEdge: o.glowEdge, layer: o.layer ?? 0 }; }
function quadM(p, r, size) { return M.trs(p, r, [size[0], size[1], 1]); }
function bills(list) {
  const d = new Float32Array(list.length * 12);
  list.forEach((b, i) => { d.set([b.p[0], b.p[1], b.p[2], b.s, b.c[0], b.c[1], b.c[2], b.a ?? 1, ...(b.st || [0, 0, 0]), 0], i * 12); });
  return { kind: 'bills', layer: 2, data: d, n: list.length, z: -1e3 };
}
function ribbon(points, width, color, soft = true, z = -500) {
  // points: [[x,y,z], ...] ; a flat strip facing roughly +z
  const n = points.length, d = new Float32Array(n * 2 * 9);
  for (let i = 0; i < n; i++) {
    const p = points[i], q = points[Math.min(n - 1, i + 1)], r0 = points[Math.max(0, i - 1)];
    const dir = norm(sub(q, r0)); const nrm = norm([-dir[1], dir[0], 0]);
    const w = (typeof width === 'function' ? width(i / (n - 1)) : width) / 2;
    const c = typeof color === 'function' ? color(i / (n - 1)) : color;
    d.set([p[0] + nrm[0] * w, p[1] + nrm[1] * w, p[2], i / (n - 1), 1, ...c], i * 18);
    d.set([p[0] - nrm[0] * w, p[1] - nrm[1] * w, p[2], i / (n - 1), 0, ...c], i * 18 + 9);
  }
  return { kind: 'ribbon', layer: 2, data: d, n: n * 2, soft, z };
}
function band(x0, x1, yTop, yBot, z, color, n = 2, Mx = null) {
  // a filled strip between two curves (the waveform), optionally placed by a matrix
  const d = new Float32Array(n * 2 * 9);
  const P = (x, y) => (Mx ? M.apply(Mx, [x, y, z]).slice(0, 3) : [x, y, z]);
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), x = mix(x0, x1, u);
    d.set([...P(x, yTop(u)), u, 1, ...color], i * 18);
    d.set([...P(x, yBot(u)), u, 0, ...color], i * 18 + 9);
  }
  return { kind: 'ribbon', layer: 2, data: d, n: n * 2, soft: false, z: -400 };
}

function dust(box, t, n, seed, k = 1) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const p = [mix(box[0], box[1], R(i, seed)), mix(box[2], box[3], R(i, seed + 1)), mix(box[4], box[5], R(i, seed + 2))];
    p[0] += Math.sin(t * .2 + i) * .4 + t * .08; p[1] += Math.sin(t * .15 + i * 1.7) * .3 - t * .05;
    const big = R(i, seed + 3) > .92;
    out.push({ p, s: big ? .09 : .035, c: hdr(CREAM, big ? .5 * k : .9 * k), a: .5 + .5 * Math.sin(t * 1.3 + i) });
  }
  return out;
}
function glows(extra = []) {
  return [{ p: [-14, 6, -95], s: 70, c: hdr(RED, .5), a: .22 }, { p: [18, -10, -95], s: 60, c: [.25, .05, .06], a: .2 }, ...extra];
}

// ---- cameras ----
function keyed(keys, t) {
  // keys: [time, pos, target, fov, focus, ap, ease]
  if (t <= keys[0][0]) return keys[0];
  for (let i = 1; i < keys.length; i++) {
    const a = keys[i - 1], b = keys[i];
    if (t <= b[0]) {
      const e = (b[6] || E.io3)(seg(t, a[0], b[0]));
      return [t, lerp3(a[1], b[1], e), lerp3(a[2], b[2], e), mix(a[3], b[3], e), mix(a[4], b[4], e), mix(a[5], b[5], e)];
    }
  }
  return keys[keys.length - 1];
}

// =====================================================================
// ACT 1 · 0 → 13.74: the cut, the ask, the agents cut it
// =====================================================================
const TC = B(2); // the music arrives; the blade cuts
const X0 = -12.8, U = 1.6; // timeline: first marker, beat width
const slotOf = (k) => { let s = 0; for (let j = 0; j < k; j++) s += WIDTH[j]; return { x: X0 + (s + WIDTH[k] / 2) * U, w: WIDTH[k] * U - .12 }; };
const TLZ = 4;

function act1Cam(t) {
  const keys = [
    [0, [3.4, .9, 11.6], [.35, .05, 0], 30, 11.9, 40],
    [TC, [2.3, .55, 9.2], [.2, 0, 0], 30, 9.3, 40, E.io2],
    [TC + .05, [2.3, .55, 9.2], [.2, 0, 0], 30, 9.3, 34],
    [TC + 1.75, [.3, .55, 25.5], [0, .2, 0], 34, 15.6, 26, E.expo],
    [B(8), [.2, .5, 26], [0, .2, 0], 34, 15.6, 22, (x) => x],
    [B(15.4), [0, .25, 22.6], [0, .1, 8], 34, 11.8, 18, E.io2],
    [B(16), [0, .25, 22.4], [0, .1, 8], 34, 11.8, 18, (x) => x],
    [B(17.8), [-19.5, 5.4, 21], [-4, 3, 3], 34, 22, 16, E.io3],
    [B(28), [-17.2, 4.8, 22.6], [-2.4, 2.8, 3], 34, 22, 14, (x) => x],
    [B(31.3), [-14.2, 1.3, 10.2], [-12.4, 1.05, 4], 30, 6.4, 14, E.io3],
    [B(32), [-11.2, 1.0, 5.55], [-11.2, 1.0, 4.05], 26, 1.5, 0, E.expoIn],
  ];
  const k = keyed(keys, t);
  let pos = k[1], tgt = k[2];
  // the cut's jolt
  if (t > TC) { const s = t - TC, a = .07 * Math.exp(-s * 11); pos = add(pos, [Math.sin(s * 95) * a, Math.cos(s * 77) * a, 0]); }
  // breathing drift
  pos = add(pos, [Math.sin(t * .7) * .05, Math.sin(t * .53) * .04, 0]);
  return { pos, target: tgt, fov: k[3], focus: k[4], ap: k[5], maxBlur: 26 };
}

function orbPos(j, t) {
  // pop out of the slab, hover, then fetch three clips each
  const pop = [[-1.4, 2.2, 11.4], [0, 2.6, 11.4], [1.4, 2.2, 11.4]][j];
  const rest = [[-7, 5.6, 7.5], [-1, 6.2, 7.5], [5, 5.6, 7.5]][j];
  let p = lerp3(pop, rest, E.io3(seg(t, B(16), B(17.6))));
  if (t < B(16)) p = add(pop, [0, Math.sin(t * 3 + j) * .05, 0]);
  for (let k = j; k < 8; k += 3) {
    const L = LAND[k], f = FIELD[PICK[k]];
    const a0 = L - FLY - .45, a1 = L - FLY;
    if (t < a0) break;
    const fp = fieldAt(f, a1).p;
    const near = add(fp, [0, f.size[1] / 2 + .6, .9]);
    if (t < a1) { p = lerp3(p, near, E.io3(seg(t, a0, a1))); continue; }
    if (t < L) { p = add(flyPos(k, t), [0, .95, .55]); continue; }
    const s = slotOf(k);
    p = lerp3(add(flyPos(k, L), [0, .95, .55]), [s.x, 3.6, TLZ + 1.4], E.o3(seg(t, L, L + .35)));
  }
  // dive into the playhead
  const u = seg(t, B(28), B(31.6));
  if (u > 0) {
    const ph = [X0, 1.0, TLZ + .3];
    const ang = u * 7 + j * 2.1, rad = (1 - E.i2(u)) * 2.2;
    p = add(lerp3(p, ph, E.i3(u)), [Math.cos(ang) * rad * u, Math.sin(ang) * rad * u, 0]);
  }
  return p;
}
function flyPos(k, t) {
  const f = FIELD[PICK[k]], L = LAND[k], s = slotOf(k);
  const p0 = fieldAt(f, L - FLY).p, p3 = [s.x, 1.0, TLZ + .06];
  const u = E.io3(seg(t, L - FLY, L));
  return bez(p0, add(p0, [0, 2.2, 6.5]), add(p3, [-1.2, 3.2, 3.2]), p3, u);
}

function act1(t, ui, atlas) {
  const items = [], worlds = [];
  const cam = act1Cam(t);
  const W_ = (w) => { worlds.push(w); return w; };

  // the light: a thin beam and dust
  const beam = (1 - seg(t, TC + .3, TC + 1.6) * .6) * seg(t, 0, .5);
  items.push(ribbon([[-11, 8, -3], [6, -7, -1]], 3.4, [1, .92, .8, .045 * beam], true, -900));
  items.push(bills([...dust([-22, 22, -14, 14, -40, 22], t, 260, 3, .55 + beam * .4), ...glows()]));

  // the field of clips
  const taken = (i) => { const k = PICK.indexOf(i); return k >= 0 && t >= LAND[k] - FLY; };
  for (const f of FIELD) {
    if (taken(f.i)) continue;
    const st = TC + .05 + R(f.i, 11) * .45;
    const a = E.o3(seg(t, st, st + .5));
    if (a <= 0) continue;
    const { p, r } = fieldAt(f, t);
    items.push({ kind: 'tile', M: quadM(p, r, f.size), size: f.size, world: W_(fieldWorld(f.slot, t)), radius: .14 * f.s, bezel: .07 * f.s, alpha: a, emit: .85 * a + .15, rim: [1, .12, .16, .6] });
  }

  // the hero tile and its cut
  const heroW = W_({ id: 0, v: .22, t: t + 3.2, w: 960, h: 540, slot: 'hero' });
  const hs = [6.4, 3.6];
  if (t < TC) {
    items.push({ kind: 'tile', M: quadM([0, 0, 0], [0, -.34 + .2 * E.io2(seg(t, 0, TC)), 0], hs), size: hs, world: heroW, radius: .26, bezel: .1, emit: .8, rim: [1, .1, .14, .5], sweep: mix(-.6, 1.9, E.io2(seg(t, .15, .85))) });
  } else {
    const s = t - TC, k = E.expo(seg(s, 0, 1.1)), dr = s * .05;
    const glow = Math.exp(-s * 3.2);
    const fade = 1 - seg(t, B(8), B(10)) * .0;
    const L = { M: quadM([-1.6 - 2.6 * k - dr, .35 * k, -.9 * k], [.04 * k, -.14 + .42 * k, .07 * k], [3.2, 3.6]), sub: [0, 0, .5, 1] };
    const Rr = { M: quadM([1.6 + 2.6 * k + dr, -.35 * k, -.9 * k], [-.04 * k, -.14 - .4 * k, -.07 * k], [3.2, 3.6]), sub: [.5, 0, 1, 1] };
    for (const h of [L, Rr]) items.push({ kind: 'tile', M: h.M, sub: h.sub, size: hs, world: heroW, radius: .26, bezel: .1, rim: [1, .1, .14, .5], cut: .5, cutGlow: glow * 1.4, alpha: fade, emit: .8 + glow * .3 });
    // sparks
    const sp = [];
    for (let i = 0; i < 90; i++) {
      const life = .45 + R(i, 21) * .8, a = 1 - s / life; if (a <= 0) continue;
      const side = R(i, 22) > .5 ? 1 : -1;
      const v = [side * (1 + R(i, 23) * 5), (R(i, 24) - .35) * 4, R(i, 25) * 3];
      const p = [v[0] * s, mix(-1.8, 1.8, R(i, 26)) + v[1] * s - 4.5 * s * s, .15 + v[2] * s];
      sp.push({ p, s: .022, c: [7, 2.4, .7], a: a * a, st: scl([v[0], v[1] - 9 * s, v[2]], .03) });
    }
    if (sp.length) items.push(bills(sp));
  }
  // the blade
  const bu = seg(t, TC - .085, TC + .085);
  if (bu > 0 && bu < 1) {
    const y = mix(7.5, -7.5, bu);
    items.push(solid(quadM([0, y, .2], [0, 0, 0], [.05, 6.5]), [9, .3, .4, 1]));
    items.push(bills([{ p: [0, y, .3], s: 2.2, c: [3, .1, .15], a: .5 }, { p: [0, y - 3, .3], s: 1.2, c: [4, .5, .4], a: .6 }]));
  }

  // "hours of footage."
  if (t > B(4) - .05 && t < B(9)) {
    const line = atlas.layout('hours of footage.', 'D', 2.3, .004);
    const starts = [B(4), B(5), B(6)];
    const wd = words(line);
    items.push(...glyphItems(line, M.trs([0, -.55, 10], [0, 0, 0]), hdr(CREAM, 1.35), (g) => {
      const [w, n] = wd[g.i];
      const s0 = starts[w] + n * .024, s = t - s0;
      if (s < 0) return { a: 0 };
      const k = spring(s, 2.2, .45);
      const A = { rx: -(1 - k) * 1.55, pivotY: 0, a: cl(s / .09), dz: (1 - k) * -.6 };
      // scatter at the bar
      const gi = g.i;
      const kk = E.i3(seg(t, B(8) - .06 + R(gi, 31) * .05, B(8) + .42 + R(gi, 31) * .07));
      if (kk > 0) {
        A.dz = (A.dz || 0) + kk * (12 + R(gi, 32) * 7);
        A.dx = kk * Math.sign(g.x - line.width / 2 + .001) * (1 + R(gi, 33) * 5);
        A.dy = kk * (R(gi, 34) - .5) * 6;
        A.rx += kk * (R(gi, 35) - .5) * 4; A.rz = kk * (R(gi, 36) - .5) * 3;
        A.a *= 1 - seg(kk, .5, 1);
        A.blur = kk * 2.2;
      }
      return A;
    }, { z: 10 }));
  }

  // the prompt slab
  if (t > B(8) && t < B(17)) {
    const k = spring(t - B(8), 1.9, .5);
    const out = E.i3(seg(t, B(15.2), B(16.4)));
    const y = mix(-7.5, .2, k) - out * 4.5, rx = mix(1.25, 0, k) + out * .5;
    const typed = Math.max(0, Math.min(PROMPT.length, Math.floor((t - B(9.4)) / (BT / 8)) + 1));
    const sent = t > B(14);
    const caret = !sent && (typed < PROMPT.length || Math.floor(t * 3.6) % 2 === 0);
    const press = Math.exp(-(((t - B(14)) / .06) ** 2));
    const content = ui.prompt({ text: PROMPT.slice(0, t < B(9.4) ? 0 : typed), caret: t > B(8.6) && caret, ready: typed === PROMPT.length, press, dotsA: 1 - seg(t, B(14.8), B(15.1)) });
    items.push({ kind: 'glass', layer: 1, M: quadM([0, y, 11], [rx, 0, 0], [12, 2.1]), size: [12, 2.1], radius: .52, content, sweep: mix(-.8, 1.9, seg(t, B(14), B(15))), alpha: 1 - seg(out, .6, 1), tint: [1, 1, 1, .025], dark: .36, rim: [1, .12, .16, .4] });
  }

  // the agents
  const ORB = [[3.2, .1, .2], [1.5, 1.2, .9], [2.6, 1.85, .08]];
  if (t > B(15)) {
    for (let j = 0; j < 3; j++) {
      const sc = spring(t - B(15) - j * .05, 2.6, .38);
      const p = orbPos(j, t);
      const gone = seg(t, B(31.2), B(31.8));
      items.push({ kind: 'orb', layer: 1, pos: p, r: .42 * sc * (1 - gone), color: ORB[j], time: t + j, alpha: 1 - gone });
      // trail
      const pts = [];
      for (let q = 0; q < 16; q++) pts.push(orbPos(j, t - q * .016));
      const sp = len(sub(pts[0], pts[15]));
      if (sp > .3) items.push(ribbon(pts, (u) => .26 * (1 - u), (u) => [...hdr(ORB[j], .5), (1 - u) * .8], true, -600));
      items.push(bills([{ p, s: 1.3 * sc, c: hdr(ORB[j], .4), a: .5 * (1 - gone) }]));
    }
  }

  // the timeline
  if (t > B(16)) {
    const k0 = B(16);
    const rails = [['V1', 1.0, 1.62], ['A1', -.42, .8], ['A2', -1.3, .52]];
    rails.forEach(([name, y, h], i) => {
      const k = E.expo(seg(t, k0 + .05 + i * .07, k0 + .75 + i * .07));
      if (k <= 0) return;
      const w = 26.4 * k;
      items.push({ kind: 'glass', layer: 1, M: quadM([X0 - .6 + w / 2, y, TLZ], [0, 0, 0], [w, h]), size: [w, h], radius: .12, tint: [1, 1, 1, .02], dark: .42, rim: [1, .12, .16, .25] });
      const lab = atlas.layout(name, 'C', .36);
      items.push(...glyphItems(lab, M.trs([X0 - 1.0, y - .13, TLZ], [0, 0, 0]), hdr(CREAM, .55), () => ({ a: k }), { align: 'right', z: 4 }));
    });
    // ruler and beat markers
    const rk = E.expo(seg(t, k0 + .1, k0 + .8));
    items.push(solid(quadM([X0 + 12.8 * rk, 2.12, TLZ], [0, 0, 0], [25.6 * rk + .001, .025]), [...hdr(CREAM, .5), 1], { alpha: .6 }));
    for (let i = 0; i <= 16; i++) {
      const s0 = k0 + .12 + i * .02, kk = spring(t - s0, 3, .4);
      if (kk <= 0) continue;
      const near = Math.min(...[0, 1, 2].map((d) => Math.abs(t - B(Math.round((t - PH) / BT) + d - 1))));
      const pulse = Math.exp(-near * 14) * (Math.abs(((t - PH) / BT) - (16 + i)) < .6 ? 1 : 0);
      items.push(solid(quadM([X0 + i * U, 2.3 + .16 * kk, TLZ], [0, 0, Math.PI / 4], [.2 * kk, .2 * kk]), [...hdr(YEL, 1.6 + pulse * 4), 1]));
    }
    // the waveform on A1
    const prog = seg(t, B(16.5), B(31));
    if (prog > 0) {
      const wv = window.WAVE;
      const n = Math.max(2, Math.round(prog * 160));
      const amp = (u) => { const f = (B(16.5) + u * prog * (B(31) - B(16.5))) / 27.46 * (wv.length - 1); const j = Math.round(u * n); return .3 * (wv[Math.min(wv.length - 1, Math.floor(f))] || 0) * (.45 + .55 * R(j, 77)) + .015; };
      items.push(band(X0, X0 + 25.6 * prog, (u) => -.42 + amp(u), (u) => -.42 - amp(u), TLZ + .05, [...hdr([.21, .66, .46], 1.4), .95], Math.max(2, Math.round(prog * 420))));
    }
    // the playhead
    const hot = seg(t, B(28), B(31.8));
    items.push(solid(quadM([X0, .35, TLZ + .25], [0, 0, 0], [.06 + hot * .03, 4.6]), [6 + hot * 14, .2 + hot * 3, .3 + hot * 2.5, 1]));
    items.push(bills([{ p: [X0, 1, TLZ + .4], s: 1.6 + hot * 2.2, c: [2, .08, .12], a: .35 + hot * .3 }]));
  }

  // clips flying to the timeline and landing on the beat
  for (let k = 0; k < 8; k++) {
    const L = LAND[k], f = FIELD[PICK[k]], s = slotOf(k);
    if (t < L - FLY) {
      // tagged by its agent just before it leaves
      if (t > L - FLY - .2) { const { p, r } = fieldAt(f, t); const hi = seg(t, L - FLY - .2, L - FLY); items.push({ kind: 'tile', M: quadM(p, r, f.size), size: f.size, world: W_(fieldWorld(f.slot, t)), radius: .14 * f.s, bezel: .07 * f.s, hi: hi * .8, rim: [1, .12, .16, .6] }); }
      continue;
    }
    const W2 = W_(fieldWorld(f.slot, t));
    const slotSize = [s.w, 1.5];
    if (t < L) {
      const u = seg(t, L - FLY, L), e = E.io3(u);
      const p = flyPos(k, t);
      const r0 = fieldAt(f, L - FLY).r;
      const size = [mix(f.size[0], slotSize[0], E.io2(u)), mix(f.size[1], slotSize[1], E.io2(u))];
      const r = [mix(r0[0], 0, e), mix(r0[1], 0, e), mix(r0[2], 0, e) + Math.sin(u * Math.PI) * .25];
      items.push({ kind: 'tile', M: quadM(p, r, size), size, world: W2, radius: .14, bezel: .06, hi: .5 * (1 - u), rim: [1, .12, .16, .6] });
      const pts = []; for (let q = 0; q < 14; q++) pts.push(flyPos(k, t - q * .014));
      items.push(ribbon(pts, (u2) => .9 * (1 - u2), (u2) => [1, .85, .75, (1 - u2) * .18], true, -700));
    } else {
      const x = t - L;
      const sq = Math.exp(-x * 13) * Math.cos(x * 34);
      const size = [slotSize[0] * (1 + .06 * sq), slotSize[1] * (1 - .14 * sq)];
      items.push({ kind: 'tile', M: quadM([s.x, 1.0 - .14 * sq * .5, TLZ + .06], [0, 0, 0], size), size, world: W2, radius: .14, bezel: .06, emit: 1 + 2.2 * Math.exp(-x * 7), rim: [1, .12, .16, .6] });
      if (x < .5) {
        const sp = [];
        for (let i = 0; i < 18; i++) { const a = 1 - x / (.25 + R(i + k * 30, 41) * .25); if (a <= 0) continue; const v = [(R(i + k * 30, 42) - .5) * 7, R(i + k * 30, 43) * 3, R(i + k * 30, 44) * 2]; sp.push({ p: [s.x + v[0] * x + (R(i, 45) - .5) * s.w, .25 + v[1] * x - 5 * x * x, TLZ + .2 + v[2] * x], s: .02, c: [5, 3.6, 2.2], a: a * a, st: scl(v, .02) }); }
        if (sp.length) items.push(bills(sp));
      }
    }
  }

  // "the agents" / "cut it."
  if (t > B(19.5)) {
    const lines = [['the agents', 6.35, B(20), CREAM], ['cut it.', 4.3, B(24), RED]];
    for (const [str, y, st, col] of lines) {
      const line = atlas.layout(str, 'D', 1.95, .004);
      const c = col === RED ? [1.25, .03, .05] : hdr(CREAM, 1.3);
      const gone = seg(t, B(30.4), B(31.4));
      items.push(...glyphItems(line, M.trs([X0 - .55, y, TLZ - .3], [0, 0, 0]), c, (g, n) => {
        const s0 = st + n * .032, s = t - s0;
        if (s < 0) return { a: 0 };
        const k = E.expo(seg(s, 0, .55));
        return { dy: -(1 - k) * 2.3 + gone * 1.2, maskY: -line.desc * .9, a: 1 - gone, blur: gone * 2 };
      }, { align: 'left', z: 3 }));
    }
  }

  return { cam, items, worlds, bg: [.0035, .003, .0035], flash: t > TC ? 1.4 * Math.exp(-(t - TC) * 8) : 0, exposure: 1.05, shutter: .5 };
}

// =====================================================================
// ACT 2 · 13.74 → 20.60: the reel
// =====================================================================
const REEL0 = B(32);
const reelShot = (t) => Math.max(0, Math.min(7, Math.floor((t - REEL0) / (2 * BT))));
const cutAt = (k) => REEL0 + k * 2 * BT;
const reelWorld = (k, t, w = 1920, h = 1080) => ({ id: ORDER[k], v: VAR[k], t: (t - cutAt(k)) + 1.2 + k * .7, w, h, slot: 'reel' + (k % 2) });

function act2(t, ui, atlas) {
  const items = [], worlds = [];
  const D = 10, fh = 2 * D * Math.tan(17.5 * Math.PI / 180), fw = fh * 16 / 9;
  const cam = { pos: [Math.sin(t * .9) * .04, Math.sin(t * .7) * .03, 0], target: [0, 0, -10], fov: 35, focus: 10, ap: 0 };
  let shutter = .5, samples = 8, flash = 0;

  // the phone morph
  const mu = E.io3(seg(t, B(40), B(40) + .8));
  const pu = E.io3(seg(t, B(40) + .3, B(42) + .3));
  const qw = mix(fw, 2.62, mu), qh = mix(fh, 4.66, mu);
  const crop = Math.min(1, (qw / qh) / (16 / 9));
  const img = [.5 - crop / 2, 0, .5 + crop / 2, 1];
  const phoneP = [mix(0, 1.35, pu), mix(0, -.05, pu), -10];
  const phoneR = [mix(0, .07, pu), mix(0, -.36, pu) + Math.sin(t * .6) * .015 * pu, mix(0, .015, pu)];
  const phoneM = M.trs(phoneP, phoneR);

  const k = reelShot(t), T0 = cutAt(k);
  const show = (kk, x, extraScale = 1, alpha = 1) => {
    const w = reelWorld(kk, t); worlds.push(w);
    const m = M.mul(phoneM, M.trs([x, 0, 0], [0, 0, 0], [qw * extraScale, qh * extraScale, 1]));
    const under = seg(t, B(32.6), B(33)) * (1 - seg(t, B(38.6), B(39.4)));
    items.push({ kind: 'tile', M: m, size: [qw, qh], world: w, img, radius: mix(0, .3, mu), bezel: 0, alpha, emit: mix(1.0, .62, under) });
  };
  // whips on bar starts, punches mid-bar
  const whipK = [2, 4, 6].find((kk) => Math.abs(t - cutAt(kk)) < .12);
  if (whipK !== undefined && mu < .01) {
    const e = E.io3(seg(t, cutAt(whipK) - .11, cutAt(whipK) + .11));
    show(whipK - 1, -fw * 1.06 * e); show(whipK, fw * 1.06 * (1 - e));
    shutter = 1.2; samples = 28;
  } else {
    const s = t - T0;
    const punch = 1 + (k % 2 === 1 || k === 0 ? .07 : .03) * Math.exp(-s * 6.5);
    show(k, 0, punch, 1);
    if (k % 2 === 1 || k === 0) flash = (k === 0 ? 1.6 : .35) * Math.exp(-s * (k === 0 ? 6 : 11));
  }
  if (k === 0 && t - T0 < .2) { shutter = 1; samples = 12; }

  // the phone itself
  if (mu > 0) {
    const body = M.mul(phoneM, M.trs([0, 0, -.06], [0, 0, 0], [2.94, 4.98, 1]));
    items.push(solid(body, [2.94, 4.98], [.012, .012, .014, 1], { radius: .44, border: [1, .95, .9, .4 * mu], alpha: 1 }));
    items.push({ kind: 'glass', layer: 1, M: M.mul(phoneM, M.trs([0, 0, .02], [0, 0, 0], [2.94, 4.98, 1])), size: [2.94, 4.98], radius: .44, frost: 0, dark: 1, tint: [1, 1, 1, 0], alpha: .45 * mu, sweep: mix(-1, 2, seg(t, B(43), B(45))) });
    items.push(solid(M.mul(phoneM, M.trs([0, 2.12, .03], [0, 0, 0], [.7, .18, 1])), [.7, .18], [0, 0, 0, 1], { radius: .09, alpha: mu }));
    // callouts
    const lines = [['9:16', 1.6, B(41)], ['8 cuts · on the beat', 0, B(42)], ['30 s · made for reels', -1.6, B(43)]];
    for (const [str, y, st] of lines) {
      const a = seg(t, st, st + .3); if (a <= 0) continue;
      const line = atlas.layout(str, 'C', .2);
      const n = Math.floor(seg(t, st, st + .4) * str.length + .999);
      const x1 = -.2;
      items.push(solid(quadM([mix(x1, x1 - 1.4, 0) - .7 * a, y + .07, -9.9], [0, 0, 0], [1.4 * a, .012]), [...hdr(CREAM, .6), 1], { layer: 2 }));
      items.push(...glyphItems(line, M.trs([x1 - 1.6, y, -9.9], [0, 0, 0]), hdr(CREAM, 1.1), (g, i) => ({ a: g.i < n ? 1 : 0 }), { align: 'right', z: 5 }));
      items.push(bills([{ p: [x1 + .05, y + .07, -9.9], s: .16, c: hdr(YEL, 3), a: a }]));
    }
  }

  // "cut on the beat."
  const W4 = [B(33), B(34), B(35), B(36)];
  if (t > W4[0] - .02 && t < B(39.2)) {
    const line = atlas.layout('cut on the beat.', 'D', .82, .004);
    const word = (g) => line.glyphs.slice(0, g.i).filter((x) => x.space).length;
    items.push(...glyphItems(line, M.trs([0, -.28, -5], [0, 0, 0]), hdr(CREAM, 1.7), (g, n) => {
      const w = word(g), s = t - W4[w];
      if (s < 0) return { a: 0 };
      const k = E.expo(seg(s, 0, .3));
      const A = { s: mix(1.45, 1, k), a: cl(s / .05), blur: (1 - k) * 1.5, color: w === 3 ? [1.4, .035, .06] : undefined };
      const kk = E.i3(seg(t, B(38) + R(g.i, 51) * .08, B(39) + R(g.i, 51) * .1));
      if (kk > 0) { A.dz = kk * (2.5 + R(g.i, 52) * 2); A.dx = kk * (g.x - line.width / 2) * .6; A.dy = kk * (R(g.i, 53) - .5) * 1.5; A.rz = kk * (R(g.i, 54) - .5) * 2; A.a *= 1 - kk; A.blur = kk * 2.5; }
      return A;
    }, { z: 10 }));
  }

  items.push(bills([...dust([-8, 8, -5, 5, -18, -3], t, 120, 9, mu * .7), ...glows()]));
  return { cam, items, worlds, bg: [.0035, .003, .0035], flash, shutter, samples, exposure: 1.05 };
}

// =====================================================================
// ACT 3 · 20.60 → 27.46: every cut stays yours
// =====================================================================
const WX0 = -9.4, WU = 1.2;
function act3(t, ui, atlas) {
  const items = [], worlds = [];
  // rack focus: the window goes soft while the words are on
  const rack = E.io3(seg(t, B(51.7), B(52.3))) * (1 - E.io3(seg(t, B(55.5), B(56.1))));
  const cam = { pos: [Math.sin(t * .5) * .1, Math.sin(t * .4) * .06, 0], target: [0, 0, -19], fov: 35, focus: mix(19.5, 12, rack), ap: mix(5, 64, rack), maxBlur: 26 };

  // the window's pose: arrives, settles lower for the feature words, then folds into the playhead at centre frame
  const low = E.io3(seg(t, B(55.4), B(56.1)));
  const sc = mix(.8, .74, low);
  const win0 = M.trs([0, mix(.05, -.95, low), -19], [mix(-.05, -.09, low), mix(.17, .1, low) - (t - B(48)) * .01, 0], [sc, sc, sc]);
  // playhead
  const phx = mix(WX0, WX0 + 16 * WU, seg(t, B(48), B(63)));
  const fold = E.i3(seg(t, B(62), B(63.7)));
  const P0 = M.apply(win0, [phx, -3.0, 0]);
  const pull = E.io3(seg(t, B(61.8), B(63.6)));
  const win = M.mul(M.trs([-P0[0] * pull, -P0[1] * pull, (-12 - P0[2]) * pull * .6]), win0);
  const F = M.mul(win, M.mul(M.trs([phx, -3.0, 0], [0, 0, 0], [1 - fold * .996, 1 - fold * .6, 1]), M.trs([-phx, 3.0, 0])));
  const at = (p, r, size) => M.mul(F, M.trs(p, r || [0, 0, 0], [size[0], size[1], 1]));
  const ga = 1 - seg(fold, .75, 1);
  const dim = 1 - rack * .68;

  // order of clips: 3 and 4 swap places by hand
  const DROP = B(52);
  const swapped = t >= DROP;
  const order = swapped ? [0, 1, 3, 2, 4, 5, 6, 7] : [0, 1, 2, 3, 4, 5, 6, 7];
  const slotX = (ord, k) => { let s = 0; for (const j of ord) { if (j === k) return WX0 + (s + WIDTH[j] / 2) * WU; s += WIDTH[j]; } };
  const clipAt = (x) => { let s = 0; for (const j of order) { const x1 = WX0 + (s + WIDTH[j]) * WU; if (x < x1) return j; s += WIDTH[j]; } return order[7]; };

  // panels
  items.push({ kind: 'glass', layer: 1, M: at([0, 0, -.1], null, [21.2, 12.6]), size: [21.2, 12.6], radius: .5, tint: [1, 1, 1, .02], dark: .32, alpha: ga, rim: [1, .12, .16, .35] });
  const tick = (tt) => t > tt;
  const shown = [1, seg(t, DROP + .1, DROP + .4), seg(t, B(56), B(56.6)), seg(t, B(58), B(58.6)), seg(t, B(60), B(60.6))];
  const agentsTex = ui.agents({ shown, ticks: [1, tick(DROP + .35), tick(B(56.4)), tick(B(58.4)), tick(B(60.4))].map((v) => (v ? 1 : 0)) });
  items.push({ kind: 'glass', layer: 1, M: at([-7.25, 2.65, .05], null, [6, 6.4]), size: [6, 6.4], radius: .3, content: agentsTex, tint: [1, 1, 1, .03], dark: .7, alpha: ga });
  // viewer
  const cur = clipAt(phx);
  const vw = { id: ORDER[cur], v: VAR[cur], t: t + cur * .7, w: 1280, h: 720, slot: 'viewer' };
  worlds.push(vw);
  const graded = (x) => (t > B(58) ? cl((sweepX(t) - x) * 2) : 0);
  const sweepX = (tt) => mix(WX0 - 2, WX0 + 21, E.io2(seg(tt, B(58), B(59.4))));
  items.push({ kind: 'tile', M: at([3.05, 2.65, .05], null, [11.4, 6.41]), size: [11.4, 6.41], world: vw, radius: .2, bezel: .05, alpha: ga, emit: dim, grade: t > B(59.4) ? 1 : 0, rim: [1, .12, .16, .3] });

  // rails
  const rails = [['V1', -2.1, 1.25], ['A1', -3.35, .75], ['A2', -4.3, .6], ['T1', -5.2, .55]];
  for (const [name, y, h] of rails) {
    const isT = name === 'T1';
    const k = isT ? E.expo(seg(t, B(60), B(60.6))) : 1;
    if (k <= 0) continue;
    items.push({ kind: 'glass', layer: 1, M: at([.2, y, .05], null, [19.4, h * k]), size: [19.4, h * k], radius: .12, tint: [1, 1, 1, .03], dark: .62, alpha: ga });
    items.push(...glyphItems(atlas.layout(name, 'C', .3), M.mul(F, M.trs([-9.55, y - .1, .1])), hdr(CREAM, .5), () => ({ a: k * ga }), { align: 'right', z: 2 }));
  }
  // ruler and beats
  for (let i = 0; i <= 16; i++) items.push(solid(at([WX0 + i * WU, -1.3, .1], [0, 0, Math.PI / 4], [.14, .14]), [...hdr(YEL, 1.5), 1], { alpha: ga }));
  // clips
  const GRAB = B(50), LIFT = B(50.4);
  const dragK = 2;
  for (let j = 0; j < 8; j++) {
    const w = { id: ORDER[j], v: VAR[j], t: t * .9 + j, w: 384, h: 216, slot: 'clip' + ORDER[j] };
    worlds.push(w);
    let x = slotX([0, 1, 2, 3, 4, 5, 6, 7], j), z = .12, sc = 1, y = -2.1;
    const to = slotX([0, 1, 3, 2, 4, 5, 6, 7], j);
    if (j === dragK) {
      const lift = E.o3(seg(t, GRAB, LIFT)) * (1 - E.i2(seg(t, DROP - .08, DROP)));
      const mv = E.io3(seg(t, LIFT, DROP - .05));
      x = mix(x, to, mv); z += lift * .9; sc = 1 + lift * .06; y += lift * .25;
      const land = t - DROP;
      if (land > 0) { const sq = Math.exp(-land * 13) * Math.cos(land * 34); sc *= 1 - .05 * sq; }
    } else if (j === 3) {
      x = mix(x, to, E.io3(seg(t, B(51), B(51.8))));
    }
    const size = [WIDTH[j] * WU - .08, 1.08];
    const gx = x - size[0] / 2;
    items.push({ kind: 'tile', M: at([x, y, z], null, [size[0] * sc, size[1] * sc]), size, world: w, radius: .1, bezel: .045, alpha: ga, grade: cl((sweepX(t) - gx) / size[0]), emit: dim * (j === dragK ? 1 + .6 * Math.exp(-Math.max(0, t - DROP) * 6) * (t > DROP ? 1 : 0) : 1), rim: [1, .12, .16, .4] });
    if (j === dragK && t > GRAB && t < DROP + .1) items.push(solid(at([x + .15, y - .35, .06], null, [size[0], size[1] * .9]), [0, 0, 0, 1], { radius: .2, alpha: .5 * ga * E.o3(seg(t, GRAB, LIFT)), layer: 1 }));
  }
  // A1 waveform
  const wv = window.WAVE;
  const wa = (u) => .27 * (wv[Math.floor(u * 255)] || 0) * (.45 + .55 * R(Math.round(u * 380), 78)) + .012;
  items.push(band(WX0, WX0 + 16 * WU, (u) => -3.35 + wa(u), (u) => -3.35 - wa(u), .12, [...hdr([.21, .66, .46], 1.3 * dim), .95 * ga], 380, F));
  // sound: whoosh blocks on every cut
  {
    let s = 0;
    order.forEach((j, idx) => {
      s += WIDTH[j];
      if (idx === 7) return;
      const st = B(56) + idx * .05, k = spring(t - st, 3, .45);
      if (k <= 0) return;
      const x = WX0 + s * WU;
      items.push(solid(at([x, -4.3, .1], null, [.8 * k, .42 * k]), [.2, .1, .5, 1], { radius: .08, border: [.8, .65, 1, 1.4], alpha: ga }));
      items.push(solid(at([x, -4.3, .12], [0, 0, Math.PI / 4], [.12 * k, .12 * k]), [...hdr(CREAM, 2), 1], { alpha: ga }));
    });
  }
  // looks: a warm filter sweeps across
  if (t > B(58) && t < B(59.8)) {
    const x = sweepX(t);
    const sa = ga * (1 - seg(t, B(59.3), B(59.7)));
    items.push({ kind: 'glass', layer: 1, M: at([x - .7, -.4, .8], [0, 0, 0], [1.4, 10.2]), size: [1.4, 10.2], radius: .12, frost: 0, dark: 1, tint: [1, .45, .12, .06], alpha: sa, rim: [1, .5, .2, .3] });
    items.push(solid(at([x, -.4, .85], null, [.035, 10.2]), [3.2, 1.3, .35, 1], { alpha: sa }));
    items.push(bills([{ p: M.apply(F, [x, -.4, 1]).slice(0, 3), s: 4, c: [1.2, .45, .12], a: .35 }]));
  }
  // captions: chips on T1, a caption on the viewer
  const CAP = ['best', 'trip', 'of', 'my', 'life'];
  if (t > B(60)) {
    CAP.forEach((wd, i) => {
      const st = B(60.3) + i * .1, k = spring(t - st, 3, .45); if (k <= 0) return;
      const x = WX0 + 1.4 + i * 3.6;
      items.push(solid(at([x, -5.2, .1], null, [1.6 * k, .36 * k]), [.03, .03, .035, 1], { radius: .1, border: [1, .95, .85, .6], alpha: ga }));
      items.push(...glyphItems(atlas.layout(wd, 'B', .26), M.mul(F, M.trs([x, -5.29, .15])), hdr(CREAM, 1.2), () => ({ a: k * ga }), { z: 2 }));
    });
    const line = atlas.layout('best trip of my life', 'B', .62);
    const active = Math.floor(seg(t, B(60.4), B(62.4)) * 5);
    const word = (g) => line.glyphs.slice(0, g.i).filter((x) => x.space).length;
    items.push(...glyphItems(line, M.mul(F, M.trs([3.05, .1, .3])), hdr(CREAM, 1.5), (g) => {
      const w = word(g), s = t - (B(60.4) + w * .12);
      if (s < 0) return { a: 0 };
      const k = spring(s, 3.2, .4);
      return { s: mix(.6, 1, k), a: cl(s / .06) * ga, color: w === active ? hdr(YEL, 2.2) : undefined };
    }, { z: 1 }));
  }
  // playhead
  items.push(solid(M.mul(win, M.trs([phx, -3.0, .3], [0, 0, 0], [.05 + fold * .05, 4.9 + fold * 3, 1])), [6 + fold * 30, .2 + fold * 7, .3 + fold * 5, 1]));
  items.push(bills([{ p: M.apply(win, [phx, -2.4, .4]).slice(0, 3), s: 1 + fold * 7, c: [2, .1, .14], a: .3 + fold * .7 }]));

  // the cursor
  if (t > B(48.8) && t < B(54)) {
    const from = [9, -8, 1], on = [slotX([0, 1, 2, 3, 4, 5, 6, 7], 2) - .2, -2.3, 1.2], to = [slotX([0, 1, 3, 2, 4, 5, 6, 7], 2) - .2, -2.3, 1.2];
    let p = lerp3(from, on, E.io3(seg(t, B(48.8), GRAB)));
    if (t > LIFT) p = lerp3(on, to, E.io3(seg(t, LIFT, DROP - .05)));
    if (t > DROP + .15) p = lerp3(to, [12, 3, 1], E.i3(seg(t, DROP + .15, B(54))));
    const press = t > GRAB - .05 && t < DROP ? 1 : 0;
    items.push({ kind: 'decal', layer: 2, M: M.mul(F, M.trs(add(p, [.45, -.45, .2]), [0, 0, 0], [1.05, 1.05, 1])), tex: ui.cursor(press), alpha: 1, z: 0 });
  }

  // words: "every cut / stays yours.", in front of the soft window
  if (t > B(52) - .02 && t < B(56.3)) {
    const out = E.i3(seg(t, B(55.3), B(55.9)));
    const L1 = atlas.layout('every cut', 'D', 1.6, .004), L2 = atlas.layout('stays yours.', 'D', 1.6, .004);
    const anim = (st, colFn) => (g, n) => {
      const s = t - (st + n * .03); if (s < 0) return { a: 0 };
      const k = E.expo(seg(s, 0, .5));
      return { dy: -(1 - k) * 1.7 + out * 1.7, maskY: -L1.desc * .9 + out * 1.7, maskTopY: L1.asc * 1.02 + out * 0, a: 1, blur: out * 1.5, color: colFn ? colFn(g) : undefined };
    };
    items.push(...glyphItems(L1, M.trs([0, .95, -12], [0, 0, 0]), hdr(CREAM, 1.45), anim(B(52), null), { z: 8 }));
    items.push(...glyphItems(L2, M.trs([0, -.85, -12], [0, 0, 0]), hdr(CREAM, 1.45), anim(B(53.5), (g) => (g.i >= 6 ? [1.4, .035, .06] : undefined)), { z: 8 }));
  }
  // the rolling feature word, in the band above the window
  const FEAT = [['sound', B(56)], ['looks', B(58)], ['captions', B(60)]];
  FEAT.forEach(([wd, st], i) => {
    const end = i < 2 ? FEAT[i + 1][1] : B(61.8);
    if (t < st - .02 || t > end + .3) return;
    const line = atlas.layout(wd, 'D', 1.15, .004);
    const outK = E.i3(seg(t, end - .06, end + .18));
    const col = i === 0 ? hdr([.62, .5, 1], 1.9) : i === 1 ? [1.6, .5, .1] : hdr(YEL, 1.9);
    items.push(...glyphItems(line, M.trs([0, 2.62, -12], [0, 0, 0]), col, (g, n) => {
      const k = E.expo(seg(t, st + n * .022, st + n * .022 + .38));
      return { dy: -(1 - k) * 1.3 + outK * 1.3, maskY: -line.desc * .9, maskTopY: line.asc * 1.02, a: 1, blur: outK * 1.2 };
    }, { z: 8 }));
  });

  items.push(bills([...dust([-14, 14, -8, 8, -30, -4], t, 120, 13, .5), ...glows()]));
  const whip = seg(t, B(48) - .12, B(48) + .12);
  return { cam, items, worlds, bg: [.0035, .003, .0035], exposure: 1.05, shutter: whip > 0 && whip < 1 ? 1.4 : .5, samples: whip > 0 && whip < 1 ? 14 : 8, flash: t > B(63.6) ? .8 * seg(t, B(63.6), B(64)) : 0 };
}

// =====================================================================
// ACT 4 · 27.46 → end: kinevo
// =====================================================================
function act4(t, ui, atlas) {
  const items = [];
  const s = t - SPLICE;
  const cam = { pos: [0, .1, mix(15, 13.6, E.o2(seg(s, 0, 2.7)))], target: [0, 0, 0], fov: 34, focus: 14, ap: 4, maxBlur: 8 };
  const slam = E.expo(seg(s, 0, .2));
  const k = spring(s, 2.2, .5);
  const slide = E.io3(seg(s, .28, .78));
  const tileX = mix(0, -3.6, slide);
  const z = mix(-34, 0, slam);
  const sz = 3.4 * (1 + .1 * (1 - k) * Math.sign(1 - k));
  const rot = [mix(-.3, 0, k) + Math.sin(s * .8) * .015, mix(.85, -.1, k) + slide * .06 + Math.sin(s * .6) * .02, mix(.25, 0, k)];
  items.push({ kind: 'tile', M: quadM([tileX, .35, z], rot, [sz, sz]), size: [3.4, 3.4], tex: ui.logoTex(), radius: .77, bezel: .03, emit: 1 + .8 * Math.exp(-s * 6), sweep: mix(-.8, 2.2, E.io2(seg(s, .2, .9))), rim: [1, .3, .3, 0] });
  // shockwave and sparks
  if (s < 1) {
    const r = E.expo(seg(s, 0, .9)) * 9, pts = [];
    for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2; pts.push([Math.cos(a) * r, .35 + Math.sin(a) * r * .9, -.5]); }
    items.push(ribbon(pts, .5 + r * .08, [1.2, .5, .4, (1 - s) * .5], true, -800));
    const sp = [];
    for (let i = 0; i < 70; i++) { const life = .4 + R(i, 61) * .7, a = 1 - s / life; if (a <= 0) continue; const ang = R(i, 62) * Math.PI * 2, v = 3 + R(i, 63) * 9; const vv = [Math.cos(ang) * v, Math.sin(ang) * v, R(i, 64) * 3]; sp.push({ p: [vv[0] * s, .35 + vv[1] * s - 3 * s * s, vv[2] * s], s: .025, c: [6, 3, 1.4], a: a * a, st: scl(vv, .025) }); }
    if (sp.length) items.push(bills(sp));
  }
  // wordmark
  const wm = atlas.layout('kinevo', 'D', 3.6, .006);
  items.push(...glyphItems(wm, M.trs([-1.45, -.62, 0], [0, 0, 0]), hdr(CREAM, 1.45), (g, n) => {
    const st = .42 + n * .045, x = s - st; if (x < 0) return { a: 0 };
    const kk = E.expo(seg(x, 0, .6));
    return { dy: -(1 - kk) * 3, maskY: -wm.desc * .6, a: 1 };
  }, { align: 'left', z: 1 }));
  // the line and the platforms
  const tag = atlas.layout('the video editor where agents cut.', 'U', .5);
  const tw = tag.glyphs.map((g) => g.i);
  const word = (g) => tag.glyphs.slice(0, g.i).filter((x) => x.space).length;
  items.push(...glyphItems(tag, M.trs([0, -2.75, 0], [0, 0, 0]), hdr(CREAM, .95), (g) => { const x = s - (1.0 + word(g) * .07); if (x < 0) return { a: 0 }; const kk = E.o3(seg(x, 0, .5)); return { dy: -(1 - kk) * .25, a: kk }; }, { z: 1 }));
  const plat = atlas.layout('mac · windows · linux', 'C', .26);
  items.push(...glyphItems(plat, M.trs([0, -3.55, 0], [0, 0, 0]), hdr(CREAM, .55), () => ({ a: E.o3(seg(s, 1.45, 1.9)) }), { z: 1 }));
  items.push(bills([...dust([-12, 12, -7, 7, -20, 8], t, 120, 17, .4), ...glows([{ p: [tileX, .35, -2], s: 9, c: hdr(RED, 1.4), a: .3 * slam }])]));
  const fade = 1 - E.io2(seg(t, END - .62, END - .02));
  return { cam, items, worlds: [], bg: [.0035, .003, .0035], flash: 1.1 * Math.exp(-s * 8), exposure: 1.05, fade, shutter: s < .25 ? 1 : .5, samples: s < .25 ? 12 : 8 };
}

export function scene(t, ui, atlas) {
  if (t < REEL0) return act1(t, ui, atlas);
  if (t < B(48) - .12) return act2(t, ui, atlas);
  if (t < B(48) + .12) return whip23(t, ui, atlas);
  if (t < SPLICE) return act3(t, ui, atlas);
  return act4(t, ui, atlas);
}

// the whip from the phone to the window: both scenes, slid past the camera
function whip23(t, ui, atlas) {
  const e = E.io3(seg(t, B(48) - .12, B(48) + .12));
  const a = act2(t, ui, atlas), b = act3(t, ui, atlas);
  const shift = (d, dx) => d.items.map((it) => {
    const T = M.trs([dx, 0, 0]);
    if (it.M) return { ...it, M: M.mul(T, it.M) };
    if (it.kind === 'orb') return { ...it, pos: add(it.pos, [dx, 0, 0]) };
    if (it.kind === 'bills' || it.kind === 'ribbon') return null;
    return it;
  }).filter(Boolean);
  return { cam: b.cam, items: [...shift(a, -26 * e), ...shift(b, 26 * (1 - e))], worlds: [...a.worlds, ...b.worlds], bg: b.bg, exposure: 1.05, shutter: 1.2, samples: 28 };
}
