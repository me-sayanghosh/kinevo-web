import { createRoad } from './road.js';
import { ZONES, ABOUT, zonePath } from './zones.js';
import { wireDownloads } from './get.js';

document.documentElement.classList.replace('no-js', 'js');

// The grid under the road and the frames on the last screen: one for each stretch.
const wd = document.getElementById('wd');
wd.innerHTML = ZONES.map((z, i) =>
  `<li style="--n:${i + 2}"><a href="${zonePath(z)}" data-zone="${z.key}" style="${z.last ? '--bg:#1E1412;--fg:#FFF4E2;--side:#000000' : `--bg:${z.bg};--fg:${z.fg};--side:${z.side}`}"><i>${String(i + 1).padStart(2, '0')}</i><em aria-hidden="true">→</em><b>${z.key}</b><span>${ABOUT[z.key]}</span></a></li>`).join('');
document.getElementById('curtain').innerHTML = ZONES.map((z) =>
  `<button class="bow" type="button" data-key="${z.key}" style="--bg:${z.bg};--fg:${z.fg}" aria-label="back to ${z.key}"><b>${z.key}</b></button>`).join('');

// The second hero line sits under the first, however many lines the first takes.
const hook = document.getElementById('hook'), hookp = document.getElementById('hookp');
const placeHookp = () => { hookp.style.top = hook.offsetTop + hook.offsetHeight + 16 + 'px'; };
placeHookp();
new ResizeObserver(() => { placeHookp(); dispatchEvent(new Event('resize')); }).observe(hook);

const road = createRoad();
wireDownloads();

// The rail and the grid link to each stretch's own page, such as /sound/, so the link people copy
// or open in a new tab has that stretch's preview. A plain click scrolls there in place instead,
// and the address bar takes the stretch's address, ready to share.
document.addEventListener('click', (e) => {
  const z = e.target.closest('a[data-zone]');
  if (z && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) && road.go(z.dataset.zone)) {
    e.preventDefault();
    const zone = ZONES.find((x) => x.key === z.dataset.zone);
    history.replaceState(null, '', zone.last ? '/' : zonePath(zone));
    return;
  }
  // Older links, such as /#sound, still work.
  const a = e.target.closest('a[href^="#"]');
  if (a && road.go(a.getAttribute('href').slice(1))) e.preventDefault();
  const bow = e.target.closest('.bow');
  if (bow) road.go(bow.dataset.key);
});
document.getElementById('herobig').addEventListener('click', () => road.toEnd());
document.getElementById('getnav').addEventListener('click', (e) => { e.preventDefault(); road.toEnd(); });
// A stretch's own page, such as /sound/, opens on that stretch.
const start = location.hash.slice(1) || document.documentElement.dataset.start;
if (start) { history.scrollRestoration = 'manual'; road.go(start, true); }
addEventListener('hashchange', () => road.go(location.hash.slice(1)));

// The about section rises in once, and the small bar at the bottom steps aside for it.
const about = document.getElementById('about');
about.classList.add('abrv');
const check = () => { if (about.getBoundingClientRect().top < innerHeight * 0.88) { about.classList.add('abin'); removeEventListener('scroll', check); } };
addEventListener('scroll', check, { passive: true });
check();
new IntersectionObserver((e) => document.getElementById('legalbar').classList.toggle('off', e[0].isIntersecting)).observe(about);
