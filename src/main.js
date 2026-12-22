import { createRoad } from './road.js';
import { ZONES, ABOUT, zonePath } from './zones.js';
import { wireDownloads } from './get.js';
import { SHARE } from './share.js';

document.documentElement.classList.replace('no-js', 'js');

// The grid under the road and the frames on the last screen: one for each stretch.
const wd = document.getElementById('wd');
wd.innerHTML = ZONES.map((z, i) =>
  `<li style="--n:${i + 2}"><a href="${zonePath(z)}" data-zone="${z.key}" style="${z.last ? '--bg:#1E1412;--fg:#FFF4E2;--side:#000000' : `--bg:${z.bg};--fg:${z.fg};--side:${z.side}`}"><i>${String(i + 1).padStart(2, '0')}</i><em aria-hidden="true">→</em><b>${z.key}</b><span>${ABOUT[z.key]}</span></a></li>`).join('');
document.getElementById('curtain').innerHTML = ZONES.map((z) =>
  `<a class="bow" href="${zonePath(z)}" data-zone="${z.key}" style="--bg:${z.bg};--fg:${z.fg}" aria-label="back to ${z.key}"><b>${z.key}</b></a>`).join('');

// The second hero line sits under the first, however many lines the first takes.
const hook = document.getElementById('hook'), hookp = document.getElementById('hookp');
const placeHookp = () => { hookp.style.top = hook.offsetTop + hook.offsetHeight + 16 + 'px'; };
placeHookp();
new ResizeObserver(() => { placeHookp(); dispatchEvent(new Event('resize')); }).observe(hook);

const road = createRoad();
wireDownloads();

// The rail, the grid and the film frames on the last screen link to each stretch's own page, such as /sound/, so the link people copy
// or open in a new tab has that stretch's preview. A plain click scrolls there in place instead,
// and the address bar takes the stretch's address, ready to share.
document.addEventListener('click', (e) => {
  const z = e.target.closest('a[data-zone]');
  if (z && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) && road.go(z.dataset.zone)) {
    e.preventDefault();
    return;
  }
  // Older links, such as /#sound, still work.
  const a = e.target.closest('a[href^="#"]');
  if (a && road.go(a.getAttribute('href').slice(1))) e.preventDefault();
});
document.getElementById('herobig').addEventListener('click', () => road.toEnd());
document.getElementById('getnav').addEventListener('click', (e) => { e.preventDefault(); road.toEnd(); });
// A stretch's own page, such as /sound/, opens on that stretch.
const start = location.hash.slice(1) || document.documentElement.dataset.start;
if (start) { history.scrollRestoration = 'manual'; road.go(start, true); }
addEventListener('hashchange', () => road.go(location.hash.slice(1)));

// The address bar and the tab's title follow the road: /sound/ while you are on sound, / on the hero and at the end.
// The download stretch shows /#download, because /download/ is a page of its own. It replaces the
// address rather than adding to history, so Back still leaves the page, and waits for the scroll to
// settle so a fast scroll past several stretches writes once.
let urlT = 0;
road.onSection((where) => {
  clearTimeout(urlT);
  urlT = setTimeout(() => {
    const z = ZONES.find((x) => x.key === where);
    let url = !z ? '/' : z.last ? '/#download' : zonePath(z);
    if (where === 'end' && location.hash === '#about') url = '/#about';
    if (location.pathname + location.hash !== url) history.replaceState(null, '', url);
    document.title = (z && SHARE.zones[z.key] || SHARE.home).title;
  }, 250);
});

// The about section rises in once, and the small bar at the bottom steps aside for it.
const about = document.getElementById('about');
about.classList.add('abrv');
const check = () => { if (about.getBoundingClientRect().top < innerHeight * 0.88) { about.classList.add('abin'); removeEventListener('scroll', check); } };
addEventListener('scroll', check, { passive: true });
check();
new IntersectionObserver((e) => document.getElementById('legalbar').classList.toggle('off', e[0].isIntersecting)).observe(about);
