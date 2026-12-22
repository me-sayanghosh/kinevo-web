// Crisp type and the logo, drawn as HTML and SVG over the WebGL frame. The renderer captures the
// whole page, so whatever is here lands in the film at full sharpness, in the site's own fonts,
// with the real logo and the site's own wordmark.
import { B, SPLICE, END } from './shots.js';

const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => cl((t - a) / (b - a));
const mix = (a, b, k) => a + (b - a) * k;
const expo = (x) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
const io3 = (x) => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const o3 = (x) => 1 - Math.pow(1 - x, 3);
const i3 = (x) => x * x * x;
const spring = (s, f = 2.2, d = .5) => (s <= 0 ? 0 : 1 - Math.exp(-s * 7 * d) * Math.cos(s * f * 2 * Math.PI));
const R = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

const CREAM = '#FFF4E2', RED = '#FF2238', YEL = '#FBE003';

const css = `
#ov { position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; overflow: hidden; pointer-events: none; color: ${CREAM};
  -webkit-font-smoothing: antialiased; text-rendering: geometricPrecision; }
#ov .disp { font-family: 'Sofia Sans Extra Condensed', sans-serif; font-weight: 900; text-transform: lowercase; letter-spacing: -.005em; line-height: 1; white-space: pre; }
.abs { position: absolute; left: 0; top: 0; }
#ov .ch { display: inline-block; will-change: transform, filter, opacity; }
#ov .mask { overflow: hidden; padding: 0 .06em; }
#slam { left: 0; width: 1920px; top: 440px; text-align: center; font-size: 250px; perspective: 900px; }
#slam .w { display: inline-block; margin: 0 .07em; text-shadow: 0 12px 60px rgba(0,0,0,.35); }
#slam .w.red { color: ${RED}; text-shadow: 0 0 34px rgba(255, 30, 50, .55), 0 12px 60px rgba(0,0,0,.3); }
.callout { position: absolute; height: 2px; }
.callout i { position: absolute; right: 0; top: 0; height: 2px; background: rgba(255,244,226,.55); }
.callout b { position: absolute; right: -9px; top: -8px; width: 18px; height: 18px; border-radius: 50%; background: ${YEL}; box-shadow: 0 0 18px rgba(251,224,3,.8); }
.callout span { position: absolute; right: 290px; top: -19px; font: 500 30px/1 'JetBrains Mono', monospace; letter-spacing: .02em; color: rgba(255,244,226,.94); white-space: pre; }
#scrim { inset: 0; width: 1920px; height: 1080px; background: radial-gradient(ellipse 62% 58% at 50% 52%, rgba(4,2,3,.78), rgba(4,2,3,.5) 60%, rgba(4,2,3,.2) 100%); }
#yours { left: 0; width: 1920px; top: 300px; text-align: center; font-size: 230px; }
#yours .row { display: block; height: 238px; }
#yours .red { color: ${RED}; text-shadow: 0 0 40px rgba(255, 30, 50, .5); }
#feat { left: 0; width: 1920px; top: 58px; text-align: center; font-size: 132px; height: 150px; }
#feat .fw { position: absolute; left: 0; width: 1920px; top: 0; }
#lock { inset: 0; }
#logo { position: absolute; left: 0; top: 0; width: 360px; height: 360px; border-radius: 22.66%; will-change: transform, filter;
  box-shadow: 0 40px 90px -20px rgba(0,0,0,.75), 0 0 0 1px rgba(255,255,255,.06); }
#logo img { display: block; width: 100%; height: 100%; }
#logo .sweep { position: absolute; inset: 0; border-radius: 22.66%; overflow: hidden; }
#logo .sweep i { position: absolute; top: -30%; width: 34%; height: 160%; background: linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,.42), rgba(255,255,255,0)); transform: skewX(-18deg); mix-blend-mode: screen; }
#wm { position: absolute; width: 517px; height: 330px; }
#wm svg { display: block; width: 100%; height: 100%; overflow: hidden; }
#wm path { transform-box: view-box; }
#tag { left: 0; width: 1920px; top: 716px; text-align: center; font: 600 46px/1 'Hanken Grotesk', sans-serif; letter-spacing: -.01em; color: rgba(255,244,226,.95); }
#tag .tw { display: inline-block; margin: 0 .13em; }
#plat { left: 0; width: 1920px; top: 800px; text-align: center; font: 500 25px/1 'JetBrains Mono', monospace; letter-spacing: .1em; color: rgba(255,244,226,.6); white-space: pre; }
`;

const el = (tag, cls, parent, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; parent.appendChild(e); return e; };
const letters = (parent, str) => [...str].map((c) => el('span', 'ch', parent, c === ' ' ? '&nbsp;' : c));
const show = (e, on) => { e.style.display = on ? '' : 'none'; };

export async function makeOverlay() {
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const ov = el('div', '', document.body); ov.id = 'ov';

  // "cut on the beat."
  const slam = el('div', 'abs disp', ov); slam.id = 'slam';
  const words = ['cut', 'on', 'the', 'beat.'].map((w, i) => { const s = el('span', 'w' + (i === 3 ? ' red' : ''), slam); return { s, ch: letters(s, w) }; });

  // the phone's callouts
  const calls = el('div', 'abs', ov);
  const CALL = [['9:16', 270, B(41)], ['8 cuts · on the beat', 540, B(42)], ['30 s · made for reels', 810, B(43)]].map(([txt, y, st0]) => {
    const c = el('div', 'callout', calls); c.style.left = '0px'; c.style.width = '926px'; c.style.top = y + 'px';
    const line = el('i', '', c), dot = el('b', '', c), lab = el('span', '', c);
    return { txt, st: st0, line, dot, lab, c };
  });

  // the window's words, over a dark wash
  const scrim = el('div', 'abs', ov); scrim.id = 'scrim';
  const yours = el('div', 'abs disp', ov); yours.id = 'yours';
  const r1 = el('div', 'row mask', yours), r2 = el('div', 'row mask', yours);
  const y1 = letters(r1, 'every cut');
  const y2a = letters(r2, 'stays '); const red = el('span', 'red', r2); const y2b = letters(red, 'yours.');
  const y2 = [...y2a, ...y2b];
  const feat = el('div', 'abs disp', ov); feat.id = 'feat';
  const FEAT = [['sound', B(56), '#C2B2FF', 'rgba(150,120,255,.55)'], ['looks', B(58), '#FFA14A', 'rgba(255,130,40,.55)'], ['captions', B(60), YEL, 'rgba(251,224,3,.5)']].map(([w, st0, col, glow], i, all) => {
    const box = el('div', 'fw mask', feat); box.style.color = col; box.style.textShadow = `0 0 36px ${glow}`;
    return { ch: letters(box, w), st: st0, end: i < 2 ? all[i + 1][1] : B(61.8), box };
  });

  // the ending: the logo, the wordmark, the line
  const lock = el('div', 'abs', ov); lock.id = 'lock';
  const logo = el('div', '', lock); logo.id = 'logo';
  el('img', '', logo).src = './logo.svg';
  const sweep = el('div', 'sweep', logo); const sweepI = el('i', '', sweep);
  const wm = el('div', '', lock); wm.id = 'wm';
  wm.innerHTML = `<svg viewBox="0 0 1138 726" fill="none" stroke="${CREAM}" stroke-width="78" stroke-linecap="round" stroke-linejoin="round">
    <path d="M39 39V687M64 486L149 252M97 418L149 687"/><path d="M257 270V687"/>
    <path d="M365 687V330C365 280 385 250 420 250C455 250 475 280 475 330V687"/>
    <path d="M583 468H693V330C693 280 673 250 638 250C603 250 583 280 583 330V607C583 657 603 687 638 687C668 687 686 668 693 640"/>
    <path d="M801 250L856 687L911 250"/>
    <path d="M989 330C989 280 1009 250 1044 250C1079 250 1099 280 1099 330V607C1099 657 1079 687 1044 687C1009 687 989 657 989 607Z"/>
    <path d="M211 92H303L257 172Z" fill="${YEL}" stroke="${YEL}" stroke-width="22"/></svg>`;
  const wmP = [...wm.querySelectorAll('path')];
  const tag = el('div', 'abs', lock); tag.id = 'tag';
  const tw = 'the video editor where agents cut.'.split(' ').map((w) => el('span', 'tw', tag, w));
  const plat = el('div', 'abs', lock); plat.id = 'plat'; plat.textContent = 'mac  ·  windows  ·  linux';

  await document.fonts.ready;
  await new Promise((ok) => { const im = logo.querySelector('img'); if (im.complete) ok(); else im.onload = ok; });

  // Geometry of the lockup: logo, gap, wordmark, centred as one.
  const LOGO = 360, GAP = 64, WMW = 517, WMH = 330;
  const lx = 960 - (LOGO + GAP + WMW) / 2, ly = 262;

  return function draw(t) {
    // ---------- "cut on the beat." ----------
    const W4 = [B(33), B(34), B(35), B(36)];
    const slamOn = t > W4[0] - .02 && t < B(39.3);
    show(slam, slamOn);
    if (slamOn) {
      words.forEach(({ s, ch }, w) => {
        const x = t - W4[w];
        const k = expo(seg(x, 0, .32));
        s.style.opacity = x < 0 ? 0 : cl(x / .04);
        s.style.transform = `scale(${mix(1.5, 1, k)})`;
        s.style.filter = k < 1 ? `blur(${(1 - k) * 14}px)` : 'none';
        ch.forEach((c, i) => {
          const g = w * 10 + i;
          const kk = i3(seg(t, B(38) + R(g, 51) * .08, B(39) + R(g, 51) * .1));
          if (kk <= 0) { c.style.transform = ''; c.style.opacity = ''; c.style.filter = ''; return; }
          const dx = (w - 1.5) * 260 * kk + (R(g, 53) - .5) * 200 * kk;
          c.style.transform = `translate3d(${dx}px, ${(R(g, 52) - .5) * 420 * kk}px, ${kk * (500 + R(g, 54) * 500)}px) rotate(${(R(g, 55) - .5) * 70 * kk}deg)`;
          c.style.opacity = 1 - kk;
          c.style.filter = `blur(${kk * 16}px)`;
        });
      });
    }

    // ---------- callouts ----------
    const callOn = t > B(41) - .02 && t < B(48) + .12;
    show(calls, callOn);
    if (callOn) {
      const e = io3(seg(t, B(48) - .12, B(48) + .12));
      calls.style.transform = `translateX(${-4446 * e}px)`;
      calls.style.filter = e > 0 && e < 1 ? `blur(${Math.sin(e * Math.PI) * 18}px)` : 'none';
      CALL.forEach(({ txt, st: s0, line, dot, lab, c }) => {
        const a = seg(t, s0, s0 + .3);
        c.style.opacity = a > 0 ? 1 : 0;
        line.style.width = `${270 * o3(a)}px`;
        dot.style.transform = `scale(${o3(seg(t, s0, s0 + .18))})`;
        const n = Math.ceil(seg(t, s0 + .05, s0 + .45) * txt.length);
        lab.textContent = txt.slice(0, n);
      });
    }

    // ---------- the window's words ----------
    const rack = io3(seg(t, B(51.7), B(52.3))) * (1 - io3(seg(t, B(55.5), B(56.1))));
    show(scrim, rack > 0); scrim.style.opacity = rack;
    const yOn = t > B(52) - .02 && t < B(56.3);
    show(yours, yOn);
    if (yOn) {
      const out = i3(seg(t, B(55.3), B(55.85)));
      const rise = (arr, st0) => arr.forEach((c, n) => {
        const k = expo(seg(t, st0 + n * .028, st0 + n * .028 + .55));
        c.style.transform = `translateY(${(1 - k) * 110 - out * 110}%)`;
      });
      rise(y1, B(52)); rise(y2, B(53.5));
      yours.style.filter = out > 0 ? `blur(${out * 6}px)` : 'none';
    }
    FEAT.forEach(({ ch, st: s0, end, box }) => {
      const on = t > s0 - .02 && t < end + .3;
      show(box, on); if (!on) return;
      const outK = i3(seg(t, end - .06, end + .2));
      ch.forEach((c, n) => {
        const k = expo(seg(t, s0 + n * .022, s0 + n * .022 + .42));
        c.style.transform = `translateY(${(1 - k) * 110 - outK * 110}%)`;
      });
    });

    // ---------- the ending ----------
    const s = t - SPLICE;
    show(lock, s > -0.01);
    if (s > -0.01) {
      const slamK = expo(seg(s, 0, .22));
      const k = spring(s - .05, 1.9, .55);
      const slide = io3(seg(s, .3, .82));
      const x = mix(960 - LOGO / 2, lx, slide), y = ly;
      const sc = mix(2.7, 1, slamK) * (1 + .06 * (1 - k));
      const ry = mix(38, 0, k), rx = mix(-14, 0, k);
      logo.style.transform = `translate(${x}px, ${y}px) perspective(1400px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${sc})`;
      logo.style.opacity = cl(s / .05);
      logo.style.filter = slamK < 1 ? `blur(${(1 - slamK) * 22}px)` : 'none';
      const sw = io3(seg(s, .25, 1.05));
      sweepI.style.left = `${mix(-45, 130, sw)}%`;
      sweepI.style.opacity = sw > 0 && sw < 1 ? 1 : 0;

      wm.style.transform = `translate(${lx + LOGO + GAP}px, ${y + LOGO - WMH}px)`;
      wmP.forEach((p, n) => {
        if (n === 6) { // the playhead dot drops in last
          const kk = spring(s - .95, 1.6, .7);
          p.style.transform = `translateY(${(1 - kk) * -260}px)`;
          return;
        }
        const kk = expo(seg(s, .46 + n * .05, .46 + n * .05 + .6));
        p.style.transform = `translateY(${(1 - kk) * 760}px)`;
      });
      tw.forEach((w, n) => {
        const kk = o3(seg(s, 1.05 + n * .06, 1.05 + n * .06 + .5));
        w.style.opacity = kk; w.style.transform = `translateY(${(1 - kk) * 22}px)`;
      });
      const pk = o3(seg(s, 1.5, 1.95));
      plat.style.opacity = pk; plat.style.transform = `translateY(${(1 - pk) * 12}px)`;
    }
    ov.style.opacity = 1 - io3(seg(t, END - .62, END - .02));
  };
}

// Where the ending's logo sits, for the 3D light behind it: in px, at time t.
export function logoCentre(t) {
  const s = t - SPLICE;
  const LOGO = 360, GAP = 64, WMW = 517;
  const lx = 960 - (LOGO + GAP + WMW) / 2;
  return [mix(960, lx + LOGO / 2, io3(seg(s, .3, .82))), 262 + LOGO / 2];
}
