// The home page: feature tabs, the product shot settling as it scrolls in, and the address bar.
import { ZONES, ABOUT, zonePath } from './zones.js';
import { wireDownloads } from './get.js';
import { SHARE } from './share.js';
import { releases, detectPlatform, latestFor, megabytes } from './releases.js';
import './agents.js';

document.documentElement.classList.replace('no-js', 'js');
const $ = (s, r = document) => r.querySelector(s);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
wireDownloads();

/* ---------- numbers count up from zero as they come into view ---------- */
const fmt = (n) => n.toLocaleString('en-US');
function countUp(el, ms = 1600) {
  const to = +el.dataset.count;
  if (still || !to) { el.textContent = fmt(to); return; }
  // Hold the final width, so the line doesn't move while the digits change.
  el.style.minWidth = `${el.getBoundingClientRect().width}px`;
  const t0 = performance.now();
  cancelAnimationFrame(el._raf);
  const step = (t) => {
    const k = Math.min(1, (t - t0) / ms);
    el.textContent = fmt(Math.round(to * (1 - Math.pow(1 - k, 4))));
    if (k < 1) el._raf = requestAnimationFrame(step);
  };
  el.textContent = '0';
  el._raf = requestAnimationFrame(step);
}
const counted = new IntersectionObserver((es) => es.forEach((e) => {
  if (!e.isIntersecting) return;
  countUp(e.target, e.target.dataset.count > 999 ? 2000 : 1500);
  counted.unobserve(e.target);
}), { threshold: 0.6 });
document.querySelectorAll('.facts [data-count]').forEach((el) => counted.observe(el));

/* ---------- features: a list that opens one at a time, beside the real screen ---------- */
const FEATURES = ZONES.filter((z) => z.shots);
const flist = $('#flist'), fshots = $('#fshots'), fname = $('#fname');
const label = (z) => (z.key === 'gemini' ? 'ai edits' : z.key);
flist.innerHTML = FEATURES.map((z, i) => `
  <div class="fi" data-zone="${z.key}">
    <h3 class="fh"><button type="button" id="tab-${z.key}" aria-expanded="false" aria-controls="p-${z.key}"><span class="fn mono">${String(i + 1).padStart(2, '0')}</span><span class="ft">${label(z)}</span></button></h3>
    <div class="fd" id="p-${z.key}" role="region" aria-labelledby="tab-${z.key}"><div>
      <p class="fsub">${z.sub.replace(/^(\d+)/, '<b data-count="$1">$1</b>')}</p>
      <p>${ABOUT[z.key]}</p>
      <ul>${z.moves.slice(0, 4).map((m) => `<li>${m}</li>`).join('')}</ul>
    </div></div>
    <i class="bar" aria-hidden="true"></i>
  </div>`).join('');
fshots.innerHTML = FEATURES.map((z) => z.shots.map((s) =>
  `<img src="/assets/app/${s.src}.jpg" width="${s.w}" height="${s.h}" alt="${s.alt.replace(/"/g, '&quot;')}" data-zone="${z.key}" loading="lazy" decoding="async">`).join('')).join('');
const items = [...flist.children];
const tabEls = items.map((it) => $('button', it));
// Every screen loads as the features come near, so switching never shows an empty frame.
new IntersectionObserver((e, o) => {
  if (!e[0].isIntersecting) return;
  fshots.querySelectorAll('img').forEach((img) => { img.loading = 'eager'; });
  o.disconnect();
}, { rootMargin: '900px 0px' }).observe(fshots);
let current = -1, inFeatures = false, where = 'hero';
function show(i) {
  i = Math.max(0, Math.min(FEATURES.length - 1, i));
  if (i === current) return;
  current = i;
  const key = FEATURES[current].key;
  items.forEach((it, k) => { const on = k === current; it.classList.toggle('on', on); it.classList.toggle('past', k < current); tabEls[k].setAttribute('aria-expanded', on); });
  fshots.querySelectorAll('img').forEach((img) => img.classList.toggle('on', img.dataset.zone === key));
  fname.textContent = `kinevo · ${label(FEATURES[current])}`;
  fsteps.forEach((s, k) => s.classList.toggle('done', k <= current));
  items[current].querySelectorAll('[data-count]').forEach((n) => countUp(n, 900));
  if (inFeatures) setAddress();
}

// The features hold still while scrolling moves through them, one stretch of scroll each, then the page goes on.
const track = $('#fscroll');
const feat = $('.feat', track);
feat.insertAdjacentHTML('afterbegin', `<div class="fsteps" aria-hidden="true">${FEATURES.map(() => '<i></i>').join('')}</div>`);
const fsteps = [...feat.querySelectorAll('.fsteps i')];
const span = () => Math.max(1, track.offsetHeight - innerHeight);
const topOf = () => track.getBoundingClientRect().top + scrollY;
function follow() {
  const p = Math.min(0.9999, Math.max(0, (scrollY - topOf()) / span()));
  const at = p * FEATURES.length;
  show(Math.floor(at));
  // the active line fills as you scroll through its stretch
  items.forEach((it, k) => it.querySelector('.bar').style.transform = `scaleX(${k === current ? (at - current).toFixed(3) : 0})`);
}
let fraf = 0;
addEventListener('scroll', () => { fraf ||= requestAnimationFrame(() => { fraf = 0; follow(); }); }, { passive: true });
addEventListener('resize', follow);
// Choosing a feature scrolls to its stretch.
const goTo = (i, smooth = true) => scrollTo({ top: topOf() + ((i + 0.08) / FEATURES.length) * span(), behavior: smooth && !still ? 'smooth' : 'auto' });
flist.addEventListener('click', (e) => {
  const b = e.target.closest('.fh button');
  if (b) goTo(tabEls.indexOf(b));
});
flist.addEventListener('keydown', (e) => {
  if (!e.target.closest('.fh button')) return;
  const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
  if (!step) return;
  e.preventDefault();
  const i = Math.max(0, Math.min(FEATURES.length - 1, tabEls.indexOf(e.target.closest('button')) + step));
  goTo(i, false);
  tabEls[i].focus({ preventScroll: true });
});

/* ---------- where you are: the address bar and title follow, ready to share ---------- */
function setAddress() {
  const z = where === 'features' ? FEATURES[current] : null;
  const url = z ? zonePath(z) : where === 'download' ? '/#download' : '/';
  if (location.pathname + location.hash !== url) history.replaceState(null, '', url);
  document.title = (z ? SHARE.zones[z.key] : SHARE.home).title;
}
const featuresEl = $('#features'), downloadEl = $('#download');
let urlT = 0;
function locate() {
  const f = featuresEl.getBoundingClientRect(), d = downloadEl?.getBoundingClientRect();
  inFeatures = f.top < innerHeight * 0.6 && f.bottom > innerHeight * 0.4;
  const next = inFeatures ? 'features' : d && d.top < innerHeight * 0.6 && d.bottom > innerHeight * 0.4 ? 'download' : 'hero';
  if (next !== where) { where = next; clearTimeout(urlT); urlT = setTimeout(setAddress, 200); }
}
addEventListener('scroll', locate, { passive: true });

// A feature's own page, such as /sound/, opens on that feature.
const start = location.hash.slice(1) || document.documentElement.dataset.start;
const startAt = FEATURES.findIndex((z) => z.key === start);
if (startAt >= 0) history.scrollRestoration = 'manual';
show(0);
if (startAt >= 0) goTo(startAt, false);
follow();
locate();

/* ---------- the product shot leans back, then settles as it comes up ---------- */
const win = $('#window');
if (!still) {
  let raf = 0;
  const lean = () => {
    raf = 0;
    const r = win.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight * 0.75)));
    win.style.setProperty('--p', p.toFixed(3));
  };
  addEventListener('scroll', () => { raf ||= requestAnimationFrame(lean); }, { passive: true });
  addEventListener('resize', lean);
  lean();
}

/* ---------- the demo plays while it can be seen; its chapters follow it ---------- */
const demo = $('#demo');
const chaps = [...document.querySelectorAll('#chap li')];
const marks = chaps.map((li) => +li.querySelector('button').dataset.t);
let ticking = 0;
const chapters = () => {
  const t = demo.currentTime, d = demo.duration || 30.2;
  chaps.forEach((li, k) => {
    const a = marks[k], b = marks[k + 1] ?? d;
    li.querySelector('i').style.setProperty('--f', Math.min(1, Math.max(0, (t - a) / (b - a))).toFixed(3));
    li.classList.toggle('on', t >= a && t < b);
  });
  ticking = demo.paused ? 0 : requestAnimationFrame(chapters);
};
demo.addEventListener('play', () => { ticking ||= requestAnimationFrame(chapters); });
demo.addEventListener('seeked', chapters);
// The host answers range requests with the whole file, so a streamed video can't seek. The first
// jump loads the film once as a local copy (usually from the cache), which seeks anywhere.
let local = null;
const seekable = () => {
  if (demo.seekable.length && demo.seekable.end(0) > 1) return Promise.resolve();
  local ||= fetch(demo.currentSrc).then((r) => r.blob()).then((b) => new Promise((ok) => {
    demo.addEventListener('loadedmetadata', ok, { once: true });
    demo.src = URL.createObjectURL(b);
  }));
  return local;
};
chaps.forEach((li, k) => li.querySelector('button').addEventListener('click', async () => {
  await seekable().catch(() => {});
  demo.currentTime = marks[k];
  held = false;
  demo.play().catch(() => {});
}));
// A click on the film, or the pause button, pauses it; a pause by hand stays until you play it again.
const pp = $('#pp'), flash = $('#ppflash');
let held = still;
const showPlay = () => { const p = demo.paused; pp.classList.toggle('paused', p); pp.setAttribute('aria-label', p ? 'play the film' : 'pause the film'); };
demo.addEventListener('play', showPlay); demo.addEventListener('pause', showPlay);
const toggle = (fromFilm) => {
  held = !demo.paused;
  if (held) demo.pause(); else demo.play().catch(() => {});
  if (fromFilm) { flash.className = 'ppflash ' + (held ? 'pause' : 'play'); void flash.offsetWidth; flash.classList.add('go'); }
};
demo.addEventListener('click', () => toggle(true));
pp.addEventListener('click', () => toggle(false));
showPlay();
if (!still) {
  new IntersectionObserver(([e]) => { e.isIntersecting ? (held || demo.play().catch(() => {})) : demo.pause(); }, { threshold: 0.35 }).observe(demo);
}
// The film is scored: sound is off until asked for, as browsers require.
const snd = $('#snd');
snd.addEventListener('click', () => {
  const on = demo.muted;
  demo.muted = !on;
  snd.setAttribute('aria-pressed', String(on));
  snd.querySelector('span').textContent = on ? 'sound off' : 'sound on';
  if (on) { if (demo.currentTime > 28) seekable().then(() => { demo.currentTime = 0; }).catch(() => {}); held = false; demo.play().catch(() => {}); }
});


/* ---------- reveal, and the nav's shadow once the page moves ---------- */
const rv = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('on'); rv.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('.rv').forEach((el) => rv.observe(el));
const nav = $('.topnav');
addEventListener('scroll', () => nav.classList.toggle('down', scrollY > 40), { passive: true });

// In-page links glide to their section.
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || a.hasAttribute('download')) return;
  const target = document.getElementById(a.getAttribute('href').slice(1));
  if (!target) return;
  e.preventDefault();
  target.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
});

/* ---------- download cards: yours first, each straight to its file once a release is out ---------- */
(async () => {
  const mine = detectPlatform();
  const cards = [...document.querySelectorAll('.plat3')];
  const card = cards.find((c) => c.dataset.platform === mine);
  if (card) { card.classList.add('mine'); card.parentElement.prepend(card); }
  const result = await releases();
  const line = $('#relline');
  if (result.state === 'none') {
    line.textContent = 'the first release is on its way. these buttons fill in by themselves when it is out.';
    cards.forEach((c) => { const go = $('.go', c); go.classList.add('soon'); go.firstChild.textContent = 'coming soon '; });
    return;
  }
  if (result.state !== 'ready') return;
  line.textContent = `v${result.releases[0].version}, for macos, windows and linux. every release comes with its notes and a checksum.`;
  for (const c of cards) {
    const rel = latestFor(result.releases, c.dataset.platform);
    if (!rel) continue;
    const file = rel.files[c.dataset.platform];
    c.href = file.url;
    c.setAttribute('download', file.name);
    $('.go', c).firstChild.textContent = `${file.name.slice(file.name.indexOf('.'))} · ${megabytes(file.size)} `;
  }
})();
