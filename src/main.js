// The home page: feature tabs, the product shot settling as it scrolls in, and the address bar.
import { ZONES, ABOUT, zonePath } from './zones.js';
import { wireDownloads } from './get.js';
import { SHARE } from './share.js';

document.documentElement.classList.replace('no-js', 'js');
const $ = (s, r = document) => r.querySelector(s);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
wireDownloads();

/* ---------- feature tabs, one per stretch of the old road ---------- */
const FEATURES = ZONES.filter((z) => z.shots);
const tabs = $('#tabs'), panels = $('#panels');
const tick = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#tick"/></svg>';
const tone = (z) => `--bg:${z.bg};--fg:${z.fg};--side:${z.side}`;
const label = (z) => (z.key === 'gemini' ? 'ai edits' : z.key);
tabs.innerHTML = FEATURES.map((z) =>
  `<a role="tab" id="tab-${z.key}" href="${zonePath(z)}" data-zone="${z.key}" aria-controls="p-${z.key}" aria-selected="false" tabindex="-1" style="${tone(z)}">${label(z)}<i></i></a>`).join('');
panels.innerHTML = FEATURES.map((z, i) => `
  <article class="panel" role="tabpanel" id="p-${z.key}" aria-labelledby="tab-${z.key}" hidden style="${tone(z)}">
    <div class="ptext">
      <p class="eyebrow mono"><b>${String(i + 1).padStart(2, '0')}</b> / ${String(FEATURES.length).padStart(2, '0')} · ${label(z)}</p>
      <h3>${z.sub}</h3>
      <p>${ABOUT[z.key]}</p>
      <ul>${z.moves.slice(0, 5).map((m) => `<li>${tick}<span>${m}</span></li>`).join('')}</ul>
      <p class="more">and ${z.moves.slice(5).join(', ')}.</p>
    </div>
    <div class="stage${z.shots.length > 1 ? ' duo' : ''}">${z.shots.map((s) =>
      `<img src="/assets/app/${s.src}.jpg" width="${s.w}" height="${s.h}" alt="${s.alt.replace(/"/g, '&quot;')}" loading="lazy" decoding="async">`).join('')}</div>
  </article>`).join('');

const tabEls = [...tabs.children];
let current = 0, timer = 0, auto = !still, inFeatures = false, where = 'hero';
function show(i, { focus = false, user = false } = {}) {
  current = (i + FEATURES.length) % FEATURES.length;
  tabEls.forEach((t, k) => { const on = k === current; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; });
  [...panels.children].forEach((p, k) => { p.hidden = k !== current; p.classList.toggle('in', k === current); });
  if (focus) tabEls[current].focus();
  if (user) { auto = false; stopBar(); }
  if (inFeatures) setAddress();
  runBar();
}
// While the features are on screen and nobody has chosen, the tabs move on by themselves.
const DWELL = 7000;
function stopBar() { clearTimeout(timer); tabEls.forEach((t) => t.querySelector('i').getAnimations().forEach((a) => a.cancel())); }
function runBar() {
  stopBar();
  if (!auto || !inFeatures) return;
  tabEls[current].querySelector('i').animate([{ width: '0%' }, { width: '100%' }], { duration: DWELL, easing: 'linear', fill: 'forwards' });
  timer = setTimeout(() => show(current + 1), DWELL);
}
tabs.addEventListener('click', (e) => {
  const t = e.target.closest('[data-zone]');
  if (!t || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  show(tabEls.indexOf(t), { user: true });
});
tabs.addEventListener('keydown', (e) => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (step) { e.preventDefault(); show(current + step, { focus: true, user: true }); }
  if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); show(e.key === 'Home' ? 0 : FEATURES.length - 1, { focus: true, user: true }); }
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
if (startAt >= 0) featuresEl.scrollIntoView({ block: 'start' });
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
