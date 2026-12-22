// The road. The hero is the road seen from straight above; one scroll tips it away like a page,
// and every later stretch of it carries one feature: a word standing up off the road, a plate that
// lifts to face you, and the rest of the features printed on the road after it.
import { ZONES, zonePath } from './zones.js';
import { diagram, UI, IMG, THUMBS, GEAR_KEYS, gear } from './drawings.js';

const $ = (s) => document.querySelector(s);
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// One stretch is S long; a plate is SH tall; the road is W wide. The scene tips back TILT degrees.
const S = 3000, TILT = 66, SH = 1000;
const WORD_ASPECT = 1138 / 726;
// Where things happen, as fractions of the whole scroll.
const P = { tilt0: 0.006, tilt1: 0.06, tr0: 0.06, tr1: 0.915, dawn0: 0.915, dawn1: 0.955, end0: 0.94, end1: 0.97 };
const NS = ZONES.length;

export function createRoad() {
  const world = $('#world'), stage = $('#stage'), run = $('#run');
  let W = 900;

  /* ---------- build the world. +y is nearer you ---------- */
  const tick = (y0, hh) => {
    let r = '';
    for (let y = Math.ceil(y0 / 100) * 100; y < y0 + hh; y += 100) {
      const maj = y % 500 === 0, o = y - y0;
      r += `<i class="${maj ? 'maj' : 'min'}" style="top:${o}px"></i>`;
      if (maj && y >= -2000) r += `<b style="top:${o}px">${(y + 2000).toLocaleString('en-US')}</b>`;
    }
    return r;
  };
  let html = '<div class="ground" style="left:-6000px;width:12000px;top:-8400px;height:36000px"></div>';
  ZONES.forEach((z, k) => {
    const yb = k * S;
    let top = yb - 500, h = S;
    if (k === 0) { top -= 7000; h += 7000; }
    if (k === NS - 1) h += 900;
    for (let y = top; y < top + h; y += 2500) {
      const hh = Math.min(2500, top + h - y) + 1;
      html += `<div class="seg${y === yb - 500 ? ' first' : ''}" data-y="${y}" data-h="${hh}" style="--bg:${z.bg};--fg:${z.fg};top:${y}px;height:${hh}px"><span class="edge l"></span><span class="edge r"></span><span class="ruler l">${tick(y, hh)}</span><span class="ruler r">${tick(y, hh)}</span></div>`;
    }
  });
  world.innerHTML = html;
  const ground = world.querySelector('.ground');
  const segs = [...world.querySelectorAll('.seg')].map((el) => ({ el, y: +el.dataset.y, h: +el.dataset.h }));
  const add = (cls) => { const e = document.createElement('div'); e.className = cls; world.appendChild(e); return e; };

  // Window light falling across the hero, and the wordmark lying on the road.
  const PANES = [[8, 14, 16, 30], [26, 14, 16, 30], [8, 47, 16, 30], [26, 47, 16, 30], [64, 6, 12, 22], [78, 6, 12, 22], [64, 31, 12, 22], [78, 31, 12, 22]];
  const panes = PANES.map(() => add('pane'));
  const wmw = add('wmw');
  wmw.innerHTML = '<span class="wm"></span>';

  const titles = [], pivots = [], sheets = [], moves = [], nodes = [], gears = [];
  ZONES.forEach((z, k) => {
    const yb = k * S, dark = z.fg === '#FFF4E2';
    // Where the colour changes: a hub, its tag, and three frames floating up.
    const n = add('node');
    n.style.setProperty('--c', z.bg);
    let nh = `<span class="hub"></span><span class="tag${dark ? '' : ' dark'}">${z.key}</span>`;
    [[-150, -40], [120, -90], [230, 30]].forEach(([x, y], i) => {
      nh += `<span class="th" style="left:${x}px;top:${y}px"><span><img src="${IMG[THUMBS[(k * 3 + i) % THUMBS.length]]}" alt=""></span></span>`;
    });
    [[-60, 50], [60, 40], [-250, 10], [300, -60], [180, 90]].forEach(([x, y], i) => { nh += `<b class="${i % 2 ? 'c' : ''}" style="left:${x}px;top:${y}px"></b>`; });
    n.innerHTML = nh;
    nodes.push({ el: n, y: yb - 300, x: (k % 2 ? 1 : -1) * 120 });

    // The word: solid type, many slices deep, standing up off the road.
    const N = 28, light = z.bg === '#FFF4E2' || z.bg === '#FFB3C4';
    const tf = light ? '#D7192F' : '#FFF4E2';
    const ts = light ? '#8E0E20' : mix(z.side, '#000000', 0.15);
    const tk = light ? '#5A0812' : mix(z.side, '#000000', 0.45);
    const t = add('tt');
    t.style.cssText = `--tf:${tf};--ts:${ts};--tk:${tk}`;
    const word = z.key.replace(/ /g, '\u00a0');
    t.innerHTML = `<span class="w">${Array.from({ length: N }, (_, j) => `<i class="b${j === 0 ? ' k' : ''}" style="transform:translateZ(${(-(N - j) * 1.12).toFixed(2)}px)">${word}</i>`).join('')}<i class="f">${word}</i></span>`;
    titles.push({ el: t, y: yb + 40 });
    const pv = add('pivot');
    pv.style.setProperty('--fg', z.fg);
    pivots.push({ el: pv, y: yb + 40 });

    // The plate.
    const sbg = dark ? mix(z.bg, '#FFFFFF', 0.07) : mix(z.bg, '#000000', 0.05);
    const sln = dark ? 'rgba(255,244,226,.36)' : 'rgba(30,20,18,.28)';
    const slip = mix(z.bg, '#000000', 0.38);
    const sh = add('sheet ' + (dark ? 'dark' : 'light'));
    sh.style.cssText = `--fg:${z.fg};--bg:${z.bg};--sbg:${sbg};--sln:${sln};--slip:${slip};--gside:${dark ? mix(z.fg, z.side, 0.62) : mix(z.fg, z.bg, 0.32)};--gfoot:${dark ? mix(z.fg, z.side, 0.85) : mix(z.fg, z.bg, 0.12)};width:700px;height:${SH}px`;
    const chips = z.chips.map((c) => `<span class="ch">${c}</span>`).join('') +
      `<span class="pw"><button class="ch plus" type="button" aria-label="show more">+${z.more.length}</button><span class="more">${z.more.map((c) => `<span>${c}</span>`).join('')}</span></span>`;
    const go = z.last ? 'download kinevo' : 'start with ' + z.key;
    sh.innerHTML = [0, 1, 2, 3, 4].map((j) => `<div class="pl${j === 4 ? ' z' : ''}" style="top:${(j * SH) / 5}px;height:${SH / 5 + (j < 4 ? 1 : 0)}px"></div>`).join('') +
      `<div class="face">
        <h3 class="pr h">${z.sub}</h3>
        <div class="pr d">${diagram(z, k)}</div>
        <div class="ui a">${UI[z.ui[0]]()}</div><div class="ui b">${UI[z.ui[1]]()}</div>
        <div class="pr c">${chips}</div>
        <div class="pr g"><span class="gw">${[0, 1, 2, 3, 4, 5, 6].map((j) => `<i style="--j:${j}"></i>`).join('')}<button class="go" type="button"><svg><use href="#hand"/></svg>${go}</button></span></div>
      </div><div class="lip"></div>`;
    const pw = sh.querySelector('.pw');
    sh.querySelector('.plus').addEventListener('click', () => pw.classList.toggle('open'));
    sh.querySelector('.go').addEventListener('click', () => { setGoal(z); toEnd(); });
    sheets.push({ el: sh, y: yb + 330, k, dg: sh.querySelector('.pr.d') });

    // The rest of this feature, printed on the road after the plate.
    const ink = mix(z.bg, '#000000', dark ? 0.34 : 0.24), hi = mix(z.bg, '#FFFFFF', dark ? 0.16 : 0.3);
    const cream = z.bg === '#FFF4E2';
    const lt = cream ? mix(z.bg, '#D7192F', 0.7) : mix(z.bg, '#FFF8EC', dark ? 0.62 : 0.8);
    const gl = cream ? 'rgba(215,25,47,.32)' : dark ? 'rgba(255,244,226,.5)' : 'rgba(255,255,255,.9)';
    const mv = add('mv ' + (dark ? 'dark' : 'light'));
    mv.style.cssText = `--ink:${ink};--hi:${hi};--lt:${lt};--gl:${gl};width:840px`;
    mv.innerHTML = `<p class="mk">${z.last ? 'what you get' : 'everything else kinevo does with ' + z.key}</p><ol>${z.moves.map((m, i) => `<li><b>${String(i + 1).padStart(2, '0')}</b><span class="t">${m}</span></li>`).join('')}</ol>`;
    moves.push({ el: mv, y: yb + 1560, li: [...mv.querySelectorAll('.mk,li')].map((el) => ({ el, t: el.querySelector('.t') || el })) });

    // Film gear standing beside the road.
    [0, 1].forEach((j) => {
      const e = add('wire');
      e.innerHTML = gear(GEAR_KEYS[(k * 2 + j) % GEAR_KEYS.length]);
      gears.push({ el: e, side: (j + k) % 2 ? 1 : -1, y: yb + (j ? 1770 : (j + k) % 2 ? 520 : 300), sz: j ? 300 : 360, off: j ? 150 : 90 });
    });
  });

  /* ---------- the rail and the one callout ---------- */
  const rail = $('#rail');
  rail.innerHTML = ZONES.map((z) => `<li><a href="${zonePath(z)}" data-zone="${z.key}">${z.key}</a></li>`).join('');
  const railLi = [...rail.querySelectorAll('li')];
  const labs = $('#labs'), labsvg = $('#labsvg');
  const lab = document.createElement('div');
  lab.className = 'lab';
  labs.appendChild(lab);
  labsvg.innerHTML = '<path/><circle r="4"/>';
  const lpath = labsvg.querySelector('path'), ldot = labsvg.querySelector('circle');

  /* ---------- the camera ---------- */
  let mob = false, s0 = 2, oy0 = 0, cam0 = 0, SW = 700, mx = 0, mxc = 0;
  const camFor = (k) => sheets[k].y + 700;
  const C0 = -450, U1 = camFor(NS - 1) + 1700;
  const camAt = (u) => C0 + u * (U1 - C0);
  let runTop = 0, runSpan = 1, dirty = true;
  const measure = () => { runTop = run.offsetTop; runSpan = Math.max(1, run.offsetHeight - innerHeight); };
  const prog = () => clamp((scrollY - runTop) / runSpan);
  const pTo = (p) => runTop + p * runSpan;

  function layout() {
    dirty = true;
    measure();
    const vw = innerWidth, vh = innerHeight;
    mob = vw < 760;
    if (G) G.size(vw, vh, mob);
    W = mob ? Math.min(vw * 1.08, 640) : 900;
    SW = mob ? W * 0.84 : 700;
    segs.forEach((s) => { s.el.style.left = -W / 2 + 'px'; s.el.style.width = W + 'px'; });
    stage.style.perspective = (mob ? 1000 : 1400) + 'px';
    s0 = Math.max(vw / W, 1) * 1.04;
    oy0 = vh * 0.5;
    cam0 = camAt(0) - (mob ? 300 : 0); // where the camera sits at the top of the page
    const toW = (x, y) => [(x - vw / 2) / s0, (y - oy0) / s0 + cam0];
    PANES.forEach(([px, py, pw, ph], i) => {
      const [x, y] = toW(vw * (-0.1 + (1.2 * px) / 100), vh * (-0.1 + (1.2 * py) / 100));
      const e = panes[i];
      e.style.width = (vw * 1.2 * pw) / 100 / s0 + 'px';
      e.style.height = (vh * 1.2 * ph) / 100 / s0 + 'px';
      e.style.transform = `translate3d(${x}px,${y}px,1px) skewX(-8deg)`;
    });
    // The wordmark fills the space between the lines at the top and the hill at the bottom.
    const hk = $('#hook'), hq = $('#hookp');
    const below = hk.offsetTop + hk.offsetHeight + 16 + hq.offsetHeight + 28;
    const t0 = 96 + Math.min(Math.max(70, vw * 0.07), 110);
    let w, hh, top;
    if (mob) {
      w = vw * 0.92; hh = w / WORD_ASPECT;
      top = vh * 0.8 - hh * 0.62 - 40;
    } else {
      const avail = vh * 0.8 - Math.max(t0, below);
      hh = Math.max(120, avail / 0.84);
      w = Math.min(hh * WORD_ASPECT, vw * 0.94);
      hh = w / WORD_ASPECT;
      top = Math.max(Math.max(t0, below), vh * 0.8 - hh * 0.84);
    }
    const [x, y] = toW(vw / 2 - w / 2, top);
    wmw.style.width = w / s0 + 'px';
    wmw.style.height = hh / s0 + 'px';
    wmw.style.transform = `translate3d(${x}px,${y}px,2px)`;
    const f = SW / 700;
    sheets.forEach((p) => { p.f = f; p.el.style.transformOrigin = `350px ${SH / 2}px`; });
    const mf = mob ? (W * 0.92) / 840 : 1;
    moves.forEach((m) => {
      if (m.y0 == null) m.y0 = m.y;
      m.y = m.y0 - (mob ? 410 : 0);
      m.f = mf;
      m.el.style.transformOrigin = '0 0';
      m.el.style.transform = `translate3d(${-420 * mf}px,${m.y}px,1px) scale(${mf})`;
    });
    nodes.forEach((n) => { n.el.style.transform = `translate3d(${mob ? n.x * 0.4 : n.x}px,${n.y}px,2px)`; });
    pivots.forEach((p, i) => {
      const pw = Math.min(SW, titles[i].el.offsetWidth * 1.3 + 60);
      p.w = pw; p.h = pw * 0.36;
      p.el.style.width = pw + 'px';
      p.el.style.height = p.h + 'px';
    });
    gears.forEach((g) => {
      const sz = mob ? g.sz * 0.6 : g.sz;
      g.el.style.width = sz + 'px';
      g.el.style.height = sz + 'px';
      g.x = g.side * (W / 2 + (mob ? 20 : g.off)) - (g.side < 0 ? sz : 0);
      g.h = sz;
    });
  }

  /* ---------- the dotted ground, drawn by the GPU in the road's own perspective ---------- */
  const G = (() => {
    const cv = $('#gnd');
    const gl = cv.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true });
    if (!gl || !gl.getExtension('OES_standard_derivatives')) return null;
    const mk = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
    const vs = mk(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}');
    // Each pixel is traced back onto the road plane, the same way the CSS perspective projects it.
    const fs = mk(gl.FRAGMENT_SHADER, `#extension GL_OES_standard_derivatives : enable
precision highp float;
uniform vec2 R;uniform float D,Px,Py,Oy,Co,Si,Sc,Cam,Dpr;
void main(){
  vec2 q=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)/Dpr;
  float Q=q.y-Py,den=Co*D+Q*Si;
  float k=D*(Q-(Oy-Py))/max(den,1e-3);
  float w=(D-k*Si)/D;
  vec2 p=vec2((q.x-Px)*w/Sc,k/Sc+Cam);
  vec2 c=(fract(p/60.)-.5)*60.;
  float d=length(c);
  vec2 fw=fwidth(p);float px=max(max(fw.x,fw.y),.001);
  float r=max(1.5,px*.75);
  float a=(1.-smoothstep(r-px*.5,r+px*.5,d))*min(1.,2.25/(r*r))*(1.-smoothstep(10.,26.,px));
  a*=step(0.,den)*step(0.,w)*.13;
  gl_FragColor=vec4(vec3(1.,.957,.886)*a,a);
}`);
    if (!vs || !fs) return null;
    const pr = gl.createProgram();
    gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const U = {};
    ['R', 'D', 'Px', 'Py', 'Oy', 'Co', 'Si', 'Sc', 'Cam', 'Dpr'].forEach((n) => { U[n] = gl.getUniformLocation(pr, n); });
    let dpr = 1;
    document.documentElement.classList.add('gl');
    return {
      size(vw, vh, mobile) {
        dpr = Math.min(devicePixelRatio || 1, mobile ? 1.5 : 2);
        cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
        gl.viewport(0, 0, cv.width, cv.height);
      },
      draw(vw, vh, d, oy, a, sc, cam) {
        const r = (a * Math.PI) / 180;
        gl.uniform2f(U.R, cv.width, cv.height); gl.uniform1f(U.Dpr, dpr);
        gl.uniform1f(U.D, d); gl.uniform1f(U.Px, vw / 2); gl.uniform1f(U.Py, vh * 0.2); gl.uniform1f(U.Oy, oy);
        gl.uniform1f(U.Co, Math.cos(r)); gl.uniform1f(U.Si, Math.sin(r)); gl.uniform1f(U.Sc, sc); gl.uniform1f(U.Cam, cam);
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      },
    };
  })();

  /* ---------- scrolling ---------- */
  let snapT = 0, lastY = scrollY, dir = 1, snapping = false;
  addEventListener('scroll', () => {
    const y = scrollY;
    dir = y > lastY ? 1 : y < lastY ? -1 : dir;
    lastY = y;
    clearTimeout(snapT);
    if (!snapping) snapT = setTimeout(snap, 110);
  }, { passive: true });
  // Half-way through tipping the road is no place to stop: finish the move.
  function snap() {
    const p = prog();
    if (p > 0.0015 && p < P.tilt1 - 0.002) {
      snapping = true;
      scrollTo({ top: pTo(dir > 0 ? P.tilt1 + (mob ? 0.035 : 0.0215) : 0), behavior: reduce ? 'auto' : 'smooth' });
      setTimeout(() => { snapping = false; }, 900);
    }
  }
  function toSeg(k, instant) {
    measure();
    const u = (camFor(k) - C0) / (U1 - C0);
    scrollTo({ top: pTo(P.tr0 + u * (P.tr1 - P.tr0)), behavior: reduce || instant ? 'auto' : 'smooth' });
  }
  function toEnd() { measure(); scrollTo({ top: pTo(1), behavior: reduce ? 'auto' : 'smooth' }); }
  const goal = $('#goal');
  function setGoal(z) { goal.innerHTML = `<i style="--gc:${z.bg}"></i>you came for ${z.key}`; }

  /* ---------- every frame ---------- */
  // Style writes go through css() and tog(), so a frame only touches what changed.
  const css = (el, k, v) => { const c = el._c || (el._c = {}); if (c[k] !== v) { c[k] = v; el.style[k] = v; } };
  const tog = (el, k, v) => { const c = el._c || (el._c = {}), q = '.' + k; if (c[q] !== v) { c[q] = v; el.classList.toggle(k, v); } };
  const show = (el, v) => css(el, 'visibility', v ? 'visible' : 'hidden');
  const hookEl = $('#hook'), hookpEl = $('#hookp'), hillEl = $('#hill'), dockEl = $('#dock');
  const backEl = $('#backb'), dawnEl = $('#dawn'), endEl = $('#endc'), legalEl = $('#legalbar');
  const tintM = document.querySelector('meta[name="theme-color"]');
  let lastCam = 0, speed = 0, cur = 0, lastT = performance.now(), lastCur = -1, lastMx = 9;
  let lastWhere = '';
  const sectionFns = [];
  let seg = 0, labOn = false, labFor = -1, labLitNext = false, labW = 230, labH = 48, dgR = null, shR = null, tint = '';
  let px = -1, py = -1, pIn = false, moved = false;

  function placeLabel(vw, vh) {
    if (!dgR) return;
    const d = dgR, f = shR;
    const ay = d.top + d.height * 0.42, ok = ay > 110 && ay < vh - 140;
    tog(lab, 'lit', ok);
    css(ldot, 'opacity', ok ? '1' : '0');
    css(lpath, 'opacity', ok ? '1' : '0');
    const ax = d.right - d.width * 0.1, cy = clamp(ay, 90, vh - 90);
    const lx = Math.round(Math.min(vw - labW - 24, Math.max(f.right, d.right) + 40));
    const ly = Math.round(clamp(cy - labH - 34, 80, vh - labH - 60));
    css(lab, 'transform', `translate(${lx}px,${ly}px)`);
    const dd = `M${lx} ${ly + labH} L${ax.toFixed(1)} ${cy.toFixed(1)}`;
    if (lpath._d !== dd) { lpath._d = dd; lpath.setAttribute('d', dd); ldot.setAttribute('cx', ax.toFixed(1)); ldot.setAttribute('cy', cy.toFixed(1)); }
  }

  function frame() {
    requestAnimationFrame(frame);
    const now = performance.now(), dt = Math.min(64, now - lastT);
    lastT = now;
    // Reads first, while last frame's layout is still clean.
    if (labOn) { dgR = sheets[seg].dg.getBoundingClientRect(); shR = sheets[seg].el.getBoundingClientRect(); }
    if (moved && pIn) hover(px, py);
    moved = false;
    if (labLitNext) { labLitNext = false; lpath.classList.add('lit'); }

    const target = prog();
    cur = reduce ? target : cur + (target - cur) * (1 - Math.exp(-dt / 110));
    if (Math.abs(target - cur) < 0.00005) cur = target;
    mxc += (mx - mxc) * (1 - Math.exp(-dt / 260));
    if (Math.abs(mx - mxc) < 0.0005) mxc = mx;
    if (!dirty && cur === lastCur && mxc === lastMx && speed < 0.004) { speed = 0; if (labOn) placeLabel(innerWidth, innerHeight); return; }
    dirty = false; lastCur = cur; lastMx = mxc; moved = true;
    const p = cur, vw = innerWidth, vh = innerHeight;

    // The hero lines leave, the hill sinks, the button drops away.
    const h0 = ss(0, 0.03, p);
    css(hookEl, 'opacity', String(1 - h0));
    css(hookEl, 'transform', `translateY(${(-h0 * 50).toFixed(1)}px)`);
    css(hookpEl, 'opacity', String(Math.max(0, 1 - h0 * 1.6)));
    css(hillEl, 'transform', `translateY(${(vh * 0.8 + h0 * vh * 0.5).toFixed(1)}px)`);
    css(dockEl, 'opacity', String(1 - ss(0, 0.02, p)));
    css(dockEl, 'transform', `translateY(${(h0 * 140).toFixed(1)}px)`);
    show(dockEl, p <= 0.03);

    // Tip the road back, and roll it toward you.
    const tl = ss(P.tilt0, P.tilt1, p), a = TILT * tl;
    const sc = lerp(s0, mob ? 1.1 : 1, tl), oy = lerp(oy0, vh * (mob ? 0.64 : 0.645), tl);
    const u = clamp((p - P.tr0) / (P.tr1 - P.tr0));
    const camOff = mob ? 300 : 0, cam = camAt(u) - camOff;
    const vel = Math.min(1, Math.abs(cam - lastCam) / (mob ? 120 : 160));
    lastCam = cam;
    speed += (vel - speed) * 0.12;
    // Faster scrolling widens the lens a little, like speed.
    const lens = (mob ? 1000 : 1400) * (1 - speed * 0.3);
    css(stage, 'perspective', lens.toFixed(0) + 'px');
    world.style.transform = `translate3d(${(-mxc * 40 * tl).toFixed(2)}px,${oy.toFixed(2)}px,0) rotateX(${a.toFixed(3)}deg) rotateZ(${(mxc * 1.4 * tl).toFixed(3)}deg) scale(${sc.toFixed(4)}) translate3d(0,${(-cam).toFixed(2)}px,0)`;
    if (G) G.draw(vw, vh, lens, oy, a, sc, cam);
    else css(ground, 'transform', `translate3d(0,${Math.floor((cam - 8400) / 60) * 60 + 8400}px,0)`);
    segs.forEach((s) => show(s.el, s.y + s.h > cam - 9000 && s.y < cam + 4200));
    const fadeHero = 1 - ss(0.03, 0.062, p);
    panes.forEach((e) => { css(e, 'opacity', String(1 - tl)); show(e, tl < 1); });
    css(wmw, 'opacity', String(fadeHero));
    show(wmw, fadeHero > 0);
    const near = (d) => d > -3000 && d < 700;

    // Words stand on the road and turn as you pass, leaning a little toward the pointer.
    const tx = mob ? 0 : -SW * 0.12;
    titles.forEach((t, i) => {
      const d = t.y - cam, vis = tl > 0.97 && d > -3000 && d < 320, pv = pivots[i];
      show(t.el, vis); show(pv.el, vis);
      if (!vis) { tog(t.el, 'lit', false); tog(pv.el, 'lit', false); return; }
      const f = clamp((d + 2700) / 2600), yaw = reduce ? 0 : lerp(55, -45, f) + mxc * 18;
      css(t.el, 'transform', `translate3d(${tx}px,${t.y}px,0) rotateX(-90deg) rotateY(${yaw.toFixed(1)}deg) translateX(-50%)`);
      const on = d < 200 && d > -2500;
      tog(t.el, 'lit', on); tog(pv.el, 'lit', on);
      css(t.el, 'opacity', String(ss(-2750, -2150, d) * (1 - ss(420, 180, camFor(i) - (cam + camOff)))));
      css(pv.el, 'transform', `translate3d(${tx - pv.w / 2}px,${t.y - pv.h / 2}px,1px) rotate(${(-yaw * 0.6).toFixed(1)}deg)`);
    });
    // Plates lift off the road from the middle like a pop-up book, face you, hold, and lie back as you pass.
    sheets.forEach((sh) => {
      const d = sh.y - cam, vis = tl > 0.9 && d > -4000 && d < 900;
      show(sh.el, vis); tog(sh.el, 'lit', vis && d < 200);
      if (!vis) return;
      const c = camFor(sh.k) - (cam + camOff);
      const up = reduce ? 0 : ss(620, 140, c) * (1 - ss(-300, -960, c)), rise = up * up * (3 - 2 * up);
      const gs = sh.f * (1 - rise * (mob ? 0.3 : 0.5));
      css(sh.el, 'transform', `translate3d(-350px,${(sh.y + (SH * sh.f - SH) / 2 + rise * (mob ? 240 : 330)).toFixed(1)}px,${((rise * SH) / 2 * gs + rise * 4).toFixed(1)}px) rotateX(${(-a * rise).toFixed(2)}deg) scale(${gs.toFixed(4)})`);
    });
    moves.forEach((m) => {
      const d = m.y - cam, vis = tl > 0.9 && d > -3400 && d < 500;
      show(m.el, vis);
      if (!vis) return;
      m.li.forEach((o, i) => { const yy = m.y + (i ? 64 + (i - 1) * 96 : 0) * m.f; tog(o.el, 'lit', yy - cam < -60); });
    });
    gears.forEach((g) => {
      const d = g.y - cam, vis = tl > 0.5 && near(d);
      show(g.el, vis);
      if (!vis) { tog(g.el, 'lit', false); return; }
      css(g.el, 'transform', `translate3d(${g.x}px,${g.y - g.h}px,0) rotateX(${(-a).toFixed(3)}deg)`);
      tog(g.el, 'lit', d < -200);
    });
    nodes.forEach((n) => { const d = n.y - cam, v = near(d) && tl > 0.9; show(n.el, v); tog(n.el, 'lit', v && d < -300 && tl > 0.97); });

    // Which stretch you are reading.
    let best = 1e9;
    sheets.forEach((sh, k) => { const dd = Math.abs(camFor(k) - cam - camOff); if (dd < best) { best = dd; seg = k; } });
    const reading = tl > 0.99 && p < P.dawn0 && best < 1100;

    // One callout, pointing at the drawing.
    const want = reading && !mob;
    if (want && labFor !== seg) {
      lab.textContent = ZONES[seg].lab;
      labFor = seg;
      labs.classList.toggle('ink', ZONES[seg].bg === '#FFF4E2' || ZONES[seg].bg === '#FFB3C4');
      lpath.classList.remove('lit');
      labW = lab.offsetWidth; labH = lab.offsetHeight;
      dgR = null; labLitNext = true;
    }
    if (!want && labOn) { lab.classList.remove('lit'); lpath.classList.remove('lit'); ldot.style.opacity = 0; lpath.style.opacity = 0; labFor = -1; }
    labOn = want;
    if (want) placeLabel(vw, vh);

    // The chrome: rail and back button while you are on the road.
    const on = ss(P.tilt1 - 0.01, P.tilt1 + 0.005, p) * (1 - ss(P.dawn0 - 0.02, P.dawn0, p));
    css(rail, 'opacity', String(on));
    css(backEl, 'opacity', String(on));
    show(backEl, on > 0);
    const rs = clamp(Math.floor((cam + camOff + 500) / S), 0, NS - 1);
    railLi.forEach((l, i) => tog(l, 'on', i === rs));
    // Where you are, in words: the hero, a stretch's key, or the end.
    const where = p >= P.dawn0 ? 'end' : tl < 0.5 ? 'hero' : ZONES[rs].key;
    if (where !== lastWhere) { lastWhere = where; sectionFns.forEach((fn) => fn(where)); }

    // Daybreak: cream rises, and the last screen asks you to download.
    const dw = ss(P.dawn0, P.dawn1, p);
    const tc = dw > 0.5 ? '#FFF4E2' : tl < 0.5 ? '#D7192F' : ZONES[rs].bg;
    if (tc !== tint) { tint = tc; if (tintM) tintM.content = tc; document.body.style.backgroundColor = tc; }
    css(dawnEl, 'transform', `translateY(${lerp(vh * 1.05, -vh * 0.3, dw).toFixed(1)}px)`);
    const en = ss(P.end0, P.end1, p);
    css(endEl, 'opacity', String(en));
    show(endEl, en > 0.02);
    endEl.inert = en < 0.5;
    if (legalEl) tog(legalEl, 'end', en > 0.02);
    css(endEl, 'transform', `translateY(${((1 - en) * 30).toFixed(1)}px)`);
  }

  /* ---------- pointer ---------- */
  // The road is tipped far from the page plane, where some browsers lose 3D hit testing. So the
  // plate's buttons are found by their boxes on screen: the button's foot, plus the lifted button.
  const inR = (r, x, y, m = 0) => x >= r.left - m && x <= r.right + m && y >= r.top - m && y <= r.bottom + m;
  const ctl = [];
  sheets.forEach((sh) => {
    sh.el.querySelectorAll('.gw').forEach((e) => ctl.push({ sh, el: e, foot: e.firstElementChild, top: e.querySelector('.go'), btn: e.querySelector('.go') }));
    sh.el.querySelectorAll('.pw').forEach((e) => ctl.push({ sh, el: e, foot: e.querySelector('.plus'), top: e.querySelector('.more'), btn: e.querySelector('.plus') }));
  });
  function hits(x, y) {
    return ctl.filter((c) => {
      if (!c.sh.el.classList.contains('lit')) return false;
      if (inR(c.foot.getBoundingClientRect(), x, y)) return true;
      if (!c.on) return false;
      const a = c.foot.getBoundingClientRect(), b = c.top.getBoundingClientRect();
      return inR({ left: Math.min(a.left, b.left), right: Math.max(a.right, b.right), top: Math.min(a.top, b.top), bottom: Math.max(a.bottom, b.bottom) }, x, y, 6);
    });
  }
  // The lines printed on the road light up under the pointer, like a filament.
  let glowO = null;
  function glowAt(x, y) {
    let best = null, bd = 1e9;
    moves.forEach((m) => {
      if (!m.el._c || m.el._c.visibility !== 'visible') return;
      m.li.forEach((o) => {
        if (!o.el.classList.contains('lit')) return;
        const r = o.t.getBoundingClientRect();
        if (inR(r, x, y, 10)) { const d = Math.abs((r.top + r.bottom) / 2 - y); if (d < bd) { bd = d; best = o; } }
      });
    });
    if (best !== glowO) { if (glowO) glowO.el.classList.remove('glow'); if (best) best.el.classList.add('glow'); glowO = best; }
  }
  function hover(x, y) {
    glowAt(x, y);
    const h = hits(x, y);
    ctl.forEach((c) => { const v = h.includes(c); if (c.on !== v) { c.on = v; c.el.classList.toggle('hov', v); } });
    css(stage, 'cursor', h.length ? 'pointer' : '');
  }
  stage.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; px = e.clientX; py = e.clientY; pIn = true; hover(px, py); });
  stage.addEventListener('pointerleave', () => { pIn = false; hover(-99, -99); });
  stage.addEventListener('click', (e) => {
    if (e.target.closest('.go,.plus,a,button')) return;
    hits(e.clientX, e.clientY).forEach((c) => c.btn.click());
  });
  if (matchMedia('(pointer:fine)').matches && !reduce) {
    document.addEventListener('pointermove', (e) => {
      mx = e.clientX / innerWidth - 0.5;
      // The hero button leans toward the pointer.
      const b = dockEl.querySelector('.big');
      const r = b.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      b.style.translate = Math.hypot(dx, dy) < 220 ? `${dx * 0.05}px ${dy * 0.1}px` : '0 0';
    });
  }

  backEl.addEventListener('click', () => scrollTo({ top: run.offsetTop, behavior: reduce ? 'auto' : 'smooth' }));
  addEventListener('resize', layout);
  layout();
  requestAnimationFrame(frame);
  if (document.fonts) document.fonts.ready.then(layout);

  return {
    toEnd,
    /** Calls fn with 'hero', a stretch's key or 'end' each time that changes. */
    onSection(fn) { sectionFns.push(fn); if (lastWhere) fn(lastWhere); },
    /** Scroll to the stretch named by key, such as "sound". Returns false for an unknown key. */
    go(key, instant) {
      const k = ZONES.findIndex((z) => z.key === key);
      if (k < 0) return false;
      toSeg(k, instant);
      return true;
    },
  };
}
