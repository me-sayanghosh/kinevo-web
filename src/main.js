// The home page: feature tabs, the product shot settling as it scrolls in, and the address bar.
import { ZONES, ABOUT, zonePath } from './zones.js';
import { wireDownloads } from './get.js';
import { SHARE } from './share.js';
import { releases, detectPlatform, latestFor, megabytes } from './releases.js';

document.documentElement.classList.replace('no-js', 'js');
const $ = (s, r = document) => r.querySelector(s);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
wireDownloads();

/* ---------- feature tabs: each one shows the real app ---------- */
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
// Hidden tabs fetch their screens as the features come near, so switching never shows an empty card.
new IntersectionObserver((e, o) => {
  if (!e[0].isIntersecting) return;
  panels.querySelectorAll('img').forEach((img) => { img.loading = 'eager'; });
  o.disconnect();
}, { rootMargin: '900px 0px' }).observe(panels);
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
if (startAt >= 0) scrollTo(0, tabs.getBoundingClientRect().top + scrollY - 92);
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

/* ---------- the ask box types a request, the way someone would ---------- */
const typed = $('#typed');
const asks = ['make the cuts land on the beat', 'give it a warm film look', 'add a whoosh on every cut', 'caption what i say, big and bold'];
if (typed) {
  if (still) typed.textContent = asks[0];
  else {
    let n = 0, live = false, run = 0;
    const type = async () => {
      const id = ++run;
      while (live && id === run) {
        const text = asks[n++ % asks.length];
        for (let i = 1; i <= text.length && live && id === run; i++) { typed.textContent = text.slice(0, i); await new Promise((r) => setTimeout(r, 38 + Math.random() * 40)); }
        await new Promise((r) => setTimeout(r, 1900));
        for (let i = text.length; i >= 0 && live && id === run; i--) { typed.textContent = text.slice(0, i); await new Promise((r) => setTimeout(r, 14)); }
        await new Promise((r) => setTimeout(r, 300));
      }
    };
    new IntersectionObserver((e) => { const was = live; live = e[0].isIntersecting; if (live && !was) type(); }).observe(typed.closest('.asker'));
  }
}
