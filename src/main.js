// The home page: feature tabs, the product shot settling as it scrolls in, and the address bar.
import { ZONES, ABOUT, zonePath } from './zones.js';
import { wireDownloads } from './get.js';
import { SHARE } from './share.js';
import { releases, detectPlatform, latestFor, megabytes } from './releases.js';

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
let current = 0, timer = 0, auto = !still, inFeatures = false, where = 'hero';
function show(i, { focus = false, user = false } = {}) {
  current = (i + FEATURES.length) % FEATURES.length;
  const key = FEATURES[current].key;
  items.forEach((it, k) => { const on = k === current; it.classList.toggle('on', on); tabEls[k].setAttribute('aria-expanded', on); });
  fshots.querySelectorAll('img').forEach((img) => img.classList.toggle('on', img.dataset.zone === key));
  fname.textContent = `kinevo · ${label(FEATURES[current])}`;
  items[current].querySelectorAll('[data-count]').forEach((n) => countUp(n, 900));
  if (focus) tabEls[current].focus();
  if (user) auto = false;
  if (inFeatures) setAddress();
  runBar();
}
// While the features are on screen and nobody has chosen, the list moves on by itself.
const DWELL = 6500;
function stopBar() { clearTimeout(timer); timer = 0; items.forEach((it) => it.querySelector('.bar').getAnimations().forEach((a) => a.cancel())); }
function runBar() {
  stopBar();
  if (!auto || !inFeatures) return;
  items[current].querySelector('.bar').animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: DWELL, easing: 'linear', fill: 'forwards' });
  timer = setTimeout(() => show(current + 1), DWELL);
}
flist.addEventListener('click', (e) => {
  const b = e.target.closest('.fh button');
  if (!b) return;
  show(tabEls.indexOf(b), { user: true });
});
flist.addEventListener('keydown', (e) => {
  if (!e.target.closest('.fh button')) return;
  const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
  if (step) { e.preventDefault(); tabEls[(tabEls.indexOf(e.target.closest('button')) + step + tabEls.length) % tabEls.length].focus(); }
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
  const was = inFeatures;
  inFeatures = f.top < innerHeight * 0.6 && f.bottom > innerHeight * 0.4;
  const next = inFeatures ? 'features' : d && d.top < innerHeight * 0.6 && d.bottom > innerHeight * 0.4 ? 'download' : 'hero';
  if (inFeatures !== was) (inFeatures ? runBar : stopBar)();
  if (next !== where) { where = next; clearTimeout(urlT); urlT = setTimeout(setAddress, 200); }
}
addEventListener('scroll', locate, { passive: true });

// A feature's own page, such as /sound/, opens on that feature.
const start = location.hash.slice(1) || document.documentElement.dataset.start;
const startAt = FEATURES.findIndex((z) => z.key === start);
if (startAt >= 0) { auto = false; history.scrollRestoration = 'manual'; }
show(startAt >= 0 ? startAt : 0);
if (startAt >= 0) scrollTo(0, flist.getBoundingClientRect().top + scrollY - 110);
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
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { win.classList.add('lit'); o.disconnect(); } }, { threshold: 0.45 }).observe(win);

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
