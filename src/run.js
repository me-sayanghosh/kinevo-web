// The runway: a sticky 3D stage whose floor tips back as you scroll, then carries you
// through one coloured stretch per feature. Scrolling moves a camera along the floor.
import { ZONES, FINISH } from './zones.js';

export const TRACK = 900;   // width of the runway, in world units
export const TILT = 66;     // degrees the floor leans back once the hero has tipped over
export const HERO = 1400;   // scroll pixels over which the hero tips
export const ZONE = 3000;   // world units per feature
const WORD_AT = 1100;       // how far into its zone each big word sits
const LAYERS = 14;          // copies of a word stacked to give it depth

export const zoneStart = (k) => HERO + k * ZONE;
export const finishStart = () => zoneStart(ZONES.length);
/** Scroll pixels from the top of the page to the end of the runway. */
export const runLength = () => finishStart() + 1500;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => 1 - Math.pow(1 - clamp(t), 3);
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };

const el = (tag, cls, parent) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (parent) parent.appendChild(n);
  return n;
};

/** Darkens a hex colour toward black, for the sides of the extruded words. */
export function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c) => Math.round(c * (1 - amount)).toString(16).padStart(2, '0');
  return `#${f(n >> 16)}${f((n >> 8) & 255)}${f(n & 255)}`;
}

// Panes of light on the red floor, given as fractions of the screen as the hero first shows it.
const PANES = [
  [0.06, 0.12, 0.11, 0.24], [0.185, 0.12, 0.11, 0.24], [0.06, 0.39, 0.11, 0.24], [0.185, 0.39, 0.11, 0.24],
  [0.71, 0.08, 0.09, 0.18], [0.815, 0.08, 0.09, 0.18], [0.71, 0.28, 0.09, 0.18], [0.815, 0.28, 0.09, 0.18],
];

export function createRun(root = document) {
  const $ = (id) => root.getElementById(id);
  const run = $('run'), stage = $('stage'), world = $('world'), canvas = $('gnd');
  const ctx = canvas.getContext('2d');
  const hook = $('hook'), hookp = $('hookp'), wm = $('wm'), hill = $('hill'), dock = $('dock');
  const rail = $('rail'), back = $('backb');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  const items = [];          // things in the world that come and go with the camera
  const hooks = [];          // per-frame callbacks other modules add
  let vw = 0, vh = 0, dpr = 1, P = 1000, ox = 0, oy = 0, anchorY = 0, base = 1, zoom0 = 1.66;
  let cam = 0, target = 0, last = 0, running = false, active = -1;
  const view = { cam: 0, tilt: 0, s: 1 };

  // ---------- build the world ----------
  const zones = [...ZONES, FINISH];
  zones.forEach((z, k) => {
    const start = k === 0 ? -5000 : zoneStart(k);
    const end = k === zones.length - 1 ? finishStart() + 9000 : zoneStart(k + 1);
    const seg = el('div', 'seg' + (z.light ? ' light' : ''), world);
    seg.style.background = z.color;
    seg.style.top = `${-end}px`;
    seg.style.height = `${end - start + 1}px`;
    const dash = el('i', 'dash', seg);
    dash.style.background = `repeating-linear-gradient(to bottom, ${z.light ? 'rgba(30,20,18,.18)' : 'rgba(255,244,226,.22)'} 0 26px, transparent 26px 60px)`;
    if (k > 0) el('i', 'edge', seg);
    items.push({ node: seg, from: start, to: end });
  });

  ZONES.forEach((z, k) => {
    const d = zoneStart(k) + WORD_AT;
    const tt = el('div', 'tt', world);
    tt.setAttribute('aria-hidden', 'true');
    tt.style.top = `${-d}px`;
    tt.style.setProperty('--rz', `${z.angle}deg`);
    const side = shade(z.color, z.light ? 0.25 : 0.45);
    for (let i = 0; i < LAYERS; i++) {
      const ly = el('span', 'ly', tt);
      ly.textContent = z.word;
      ly.style.setProperty('--i', i);
      ly.style.color = i === LAYERS - 1 ? (z.light ? 'var(--ink)' : 'var(--cream)') : side;
    }
    const ring = el('div', 'ring', world);
    ring.setAttribute('aria-hidden', 'true');
    ring.style.top = `${-d}px`;
    el('i', 'orb', ring);
    const tag = el('span', 'ringtag mono', ring);
    tag.textContent = `${String(k + 1).padStart(2, '0')} · ${z.id}`;
    const item = { node: tt, ring, from: d - 800, to: d + 800, d, z, rise: -1 };
    items.push(item, { node: ring, from: d - 800, to: d + 800 });
    hooks.push(() => {
      // The word grows out of the floor as the camera comes near, and stays up as it passes.
      const rise = Math.round(smooth(d - 2600, d - 1100, cam) * 100) / 100;
      if (rise !== item.rise) {
        item.rise = rise;
        tt.style.setProperty('--dz', `${(rise * 5.5).toFixed(2)}px`);
        tt.classList.toggle('lit', rise > 0.6);
      }
    });
  });

  const panes = PANES.map(() => {
    const p = el('i', 'pane', world);
    items.push({ node: p, from: -3000, to: 3000 });
    return p;
  });

  // ---------- the rail of stretches on the right ----------
  const stops = [...ZONES.map((z, k) => ({ id: z.id, y: zoneStart(k) + 200 })), { id: FINISH.id, y: runLength() }];
  const railItems = stops.map((s) => {
    const li = el('li', '', rail);
    const b = el('button', '', li);
    b.type = 'button';
    b.textContent = s.id;
    b.addEventListener('click', () => go(s.id));
    return li;
  });

  /** Scrolls to a stretch by its name, such as `sound` or `download`. */
  function go(id, instant = false) {
    const s = stops.find((x) => x.id === id);
    if (!s) return false;
    window.scrollTo({ top: s.y, behavior: instant || reduce.matches ? 'auto' : 'smooth' });
    return true;
  }

  back.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduce.matches ? 'auto' : 'smooth' }));

  // ---------- layout ----------
  function layout() {
    vw = stage.clientWidth;
    vh = stage.clientHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    P = 1.21 * vh;
    ox = vw / 2;
    oy = 0.3 * vh;
    anchorY = 0.8 * vh;
    base = clamp(vw / 1050, 0.42, 1);
    zoom0 = Math.max(1.66, (vw + 80) / (TRACK * base));
    stage.style.perspective = `${P}px`;
    stage.style.perspectiveOrigin = `${ox}px ${oy}px`;
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    run.style.height = `${runLength() + vh}px`;
    // Panes are placed so that, before any scrolling, they sit where PANES says on screen.
    const s0 = base * zoom0;
    PANES.forEach(([fx, fy, fw, fh], i) => {
      const p = panes[i].style;
      p.left = `${(fx * vw - vw / 2) / s0}px`;
      p.top = `${(fy * vh - anchorY) / s0}px`;
      p.width = `${(fw * vw) / s0}px`;
      p.height = `${(fh * vh) / s0}px`;
    });
    frame(true);
  }

  // ---------- projection, the same sums the browser does for the world ----------
  function project(x, d, z = 0) {
    const t = (view.tilt * Math.PI) / 180, s = view.s;
    const Y = view.cam - d;
    const y1 = Y * Math.cos(t) - z * Math.sin(t);
    const z1 = Y * Math.sin(t) + z * Math.cos(t);
    const X3 = vw / 2 + s * x, Y3 = anchorY + s * y1, Z3 = s * z1;
    if (P - Z3 < 20) return null;
    const k = P / (P - Z3);
    return { x: ox + (X3 - ox) * k, y: oy + (Y3 - oy) * k, k };
  }

  // The night ground: a field of dots and a ruler down each side, drawn flat on a canvas.
  function ground() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, vw, vh);
    if (view.tilt < 2) return;
    const fade = smooth(2, 30, view.tilt);
    const step = 300;
    const d0 = Math.floor((cam - 900) / step) * step;
    ctx.fillStyle = '#fff4e2';
    for (let d = d0; d < cam + 7000; d += step) {
      for (let x = -3300; x <= 3300; x += step) {
        if (Math.abs(x) < TRACK / 2 + 120) continue;
        const p = project(x + ((d / step) % 2 ? step / 2 : 0), d);
        if (!p || p.y < -10 || p.y > vh + 10) continue;
        ctx.globalAlpha = fade * clamp(p.k * 0.5) * 0.55;
        ctx.fillRect(p.x - p.k, p.y - p.k, p.k * 2, p.k * 2);
      }
    }
    // The ruler: a short tick every 100, a number every 500.
    ctx.strokeStyle = '#fff4e2';
    ctx.lineWidth = 1;
    for (let d = Math.floor((cam - 600) / 100) * 100; d < cam + 6000; d += 100) {
      const big = d % 500 === 0;
      for (const side of [-1, 1]) {
        const a = project(side * (TRACK / 2 + 40), d);
        const b = project(side * (TRACK / 2 + (big ? 170 : 80)), d);
        if (!a || !b || a.y < 0 || a.y > vh) continue;
        ctx.globalAlpha = fade * clamp(a.k * 0.6) * (big ? 0.7 : 0.35);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        if (big && d >= 0) {
          ctx.font = `500 ${Math.max(8, 13 * a.k).toFixed(1)}px "JetBrains Mono", monospace`;
          ctx.fillStyle = '#fff4e2';
          ctx.textAlign = side < 0 ? 'right' : 'left';
          ctx.textBaseline = 'middle';
          ctx.fillText(d.toLocaleString('en-US'), b.x + side * 10 * a.k, b.y);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  // ---------- each frame ----------
  function frame(force = false) {
    const p = clamp(cam / HERO);
    const e = ease(p);
    view.cam = cam;
    view.tilt = TILT * e;
    view.s = base * lerp(zoom0, 1, e);
    world.style.transform =
      `translate3d(${vw / 2}px, ${anchorY}px, 0) scale3d(${view.s}, ${view.s}, ${view.s}) ` +
      `rotateX(${view.tilt.toFixed(3)}deg) translate3d(0, ${cam.toFixed(2)}px, 0)`;

    // Only what is near the camera is drawn.
    for (const it of items) {
      const show = it.to > cam - 1600 && it.from < cam + 8000;
      if (show !== it.shown || force) {
        it.shown = show;
        it.node.style.visibility = show ? '' : 'hidden';
      }
    }

    // The hero's words and hill fall away as the floor tips.
    const h = smooth(0, 0.35, p);
    hook.style.opacity = hookp.style.opacity = String(1 - h);
    hook.style.transform = hookp.style.transform = `translateY(${-h * 50}px)`;
    wm.style.opacity = String(1 - smooth(0.15, 0.55, p));
    // It sinks and flattens onto the floor, the way the floor itself tips away.
    wm.style.transform = `translateX(-50%) translateY(${e * 30}vh) scaleY(${(1.75 * (1 - e * 0.75)).toFixed(3)})`;
    hill.style.transform = `translateY(${ease(p * 1.4) * 70}vh)`;
    dock.style.transform = `translateY(${ease(p * 1.6) * 40}vh)`;
    dock.style.opacity = String(1 - smooth(0.1, 0.4, p));
    stage.classList.toggle('tipped', p > 0.3);

    // Which stretch the camera is in.
    let k = 0;
    for (let i = 0; i < stops.length; i++) if (cam + 900 >= (i < ZONES.length ? zoneStart(i) : finishStart())) k = i;
    if (k !== active) {
      active = k;
      railItems.forEach((li, i) => li.classList.toggle('on', i === k));
      stage.dataset.zone = stops[k].id;
    }

    ground();
    for (const fn of hooks) fn(view, { vw, vh, project });
  }

  function tick(now) {
    const dt = Math.min(64, now - (last || now));
    last = now;
    const k = reduce.matches ? 1 : 1 - Math.pow(1 - 0.13, dt / 16.7);
    cam += (target - cam) * k;
    if (Math.abs(target - cam) < 0.15) cam = target;
    frame();
    if (cam !== target) requestAnimationFrame(tick);
    else running = false;
  }

  function onScroll() {
    target = window.scrollY;
    if (!running) {
      running = true;
      last = 0;
      requestAnimationFrame(tick);
    }
  }

  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', layout);
  cam = target = window.scrollY;
  layout();

  return {
    go,
    project,
    view,
    /** Adds a callback run on every frame, after the world has moved. */
    onFrame: (fn) => hooks.push(fn),
    /** Adds something to the world that is only drawn near the camera. */
    track: (item) => items.push(item),
    world,
    stage,
  };
}
