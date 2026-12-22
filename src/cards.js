// What rides on each stretch besides its word: a card that stands up as you reach it,
// a list painted on the floor, a photo beside the runway, and a callout on the right.
import { ZONES } from './zones.js';
import { MOCKS } from './mocks.js';
import { TRACK, zoneStart, smooth, shade } from './run.js';

const CARD_AT = 2300;   // how far into its zone each card stands
const LIST_AT = 2150;   // where the far end of the list on the floor lies, short of the card
const PHOTO_AT = 1500;
const CARD_W = 560, CARD_H = 760;
// On a phone the whole floor is drawn smaller, so the cards are made larger to stay readable.
const cardScale = () => (innerWidth < 700 ? 0.92 : 0.62);

const PHOTOS = {
  timeline: ['photo_rider.jpg', 'motorcycle2.jpg'],
  gemini: ['photo_night.jpg', 'city10.jpg'],
  looks: ['leak_amber.jpg', 'leak_amber.mp4'],
  sound: ['embers.jpg', 'embers.mp4'],
  captions: ['photo_day.jpg', 'motorcycle7.jpg'],
  animate: ['bokeh_gold.jpg', 'bokeh_gold.mp4'],
  export: ['film_gate.jpg', 'film_gate.mp4'],
};

const HAND = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11.04-6.86a1 1 0 0 0 0-1.72L9.5 4.28A1 1 0 0 0 8 5.14Z"/></svg>';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function addCards(run) {
  const { world, stage } = run;
  const cards = [];
  const lab = document.getElementById('lab');
  const labLine = document.getElementById('labline');
  const labDot = document.getElementById('labdot');

  ZONES.forEach((z, k) => {
    const d = zoneStart(k) + CARD_AT;
    const ink = z.light;

    // The card, built lying flat, hinged at its near edge.
    const sheet = document.createElement('article');
    sheet.className = 'sheet' + (ink ? ' ink' : '');
    sheet.id = `card-${z.id}`;
    sheet.style.top = `${-d - CARD_H}px`;
    sheet.style.setProperty('--zc', z.color);
    sheet.innerHTML = `
      <h2>${esc(z.card.title)}</h2>
      <div class="frame">${MOCKS[z.card.mock]()}<i class="anchor"></i></div>
      <ul class="chips">${z.card.chips.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
      <a class="pill" href="/download/">${HAND}<span>${esc(z.card.cta)}</span></a>`;
    world.appendChild(sheet);

    // The list painted on the floor in front of it.
    const mv = document.createElement('div');
    mv.className = 'mv';
    mv.style.top = `${-(zoneStart(k) + LIST_AT)}px`;
    mv.style.color = ink ? 'rgba(30,20,18,.5)' : shade(z.color, 0.55);
    mv.innerHTML = `<p class="mono">${esc(z.more.head)}</p><ol>${z.more.items
      .map((t, i) => `<li><span class="mono">${String(i + 1).padStart(2, '0')}</span>${esc(t)}</li>`).join('')}</ol>`;
    world.appendChild(mv);

    // A photo standing beside the runway, alternating sides.
    const side = k % 2 ? 1 : -1;
    const pd = zoneStart(k) + PHOTO_AT;
    const ph = document.createElement('figure');
    ph.className = 'snap';
    ph.setAttribute('aria-hidden', 'true');
    ph.style.left = `${side * (TRACK / 2 + 300) - 150}px`;
    ph.style.top = `${-pd - 230}px`;
    ph.style.setProperty('--rz', `${side * -6}deg`);
    const [img, cap] = PHOTOS[z.id];
    ph.innerHTML = `<img src="/assets/photos/${img}" alt="" loading="lazy" width="300" height="190"><figcaption class="mono">${esc(cap)}</figcaption>`;
    world.appendChild(ph);

    const card = { sheet, d, z, anchor: sheet.querySelector('.anchor'), key: '' };
    cards.push(card);
    run.track({ node: sheet, from: d - 1200, to: d + 3000 });
    run.track({ node: mv, from: zoneStart(k) + LIST_AT - 700, to: zoneStart(k) + LIST_AT });
    run.track({ node: ph, from: pd - 600, to: pd + 400 });
    const phItem = { key: '' };
    run.onFrame((view) => {
      const up = smooth(pd - 2400, pd - 1400, view.cam);
      const key = up.toFixed(3);
      if (key !== phItem.key) {
        phItem.key = key;
        ph.style.transform = `rotateX(${(-view.tilt * up).toFixed(2)}deg) rotateY(${(side * -14 * up).toFixed(2)}deg)`;
      }
    });
  });

  let shown = null;
  run.onFrame((view, { vw, vh }) => {
    let focus = null;
    for (const c of cards) {
      const D = c.d - view.cam;   // how far ahead of the camera the card stands
      const rise = smooth(2300, 1300, D);
      const fade = smooth(-150, 250, D);
      const key = `${rise.toFixed(3)}|${fade.toFixed(3)}`;
      if (key !== c.key) {
        c.key = key;
        c.sheet.style.transform =
          `translate3d(${-CARD_W / 2}px, 0, 2px) rotateX(${(-view.tilt * rise).toFixed(2)}deg) scale(${cardScale()})`;
        c.sheet.style.opacity = String(fade);
        c.sheet.classList.toggle('up', rise > 0.95 && fade > 0.9);
      }
      if (rise > 0.95 && D > 50 && D < 1300) focus = c;
    }

    // The callout: a line from the card to a note on the right.
    if (focus && vw > 900) {
      const r = focus.anchor.getBoundingClientRect();
      const s = stage.getBoundingClientRect();
      const ax = r.left - s.left, ay = r.top - s.top;
      const lx = Math.min(vw - 290, Math.max(ax + 60, vw * 0.7)), ly = Math.max(110, ay - 70);
      if (shown !== focus) {
        shown = focus;
        lab.textContent = focus.z.card.callout;
        lab.classList.toggle('ink', !!focus.z.light);
      }
      lab.style.transform = `translate(${lx.toFixed(1)}px, ${(ly - 44).toFixed(1)}px)`;
      labLine.setAttribute('d', `M${ax.toFixed(1)} ${ay.toFixed(1)} L${(lx - 10).toFixed(1)} ${ly.toFixed(1)} L${(lx + 230).toFixed(1)} ${ly.toFixed(1)}`);
      labDot.setAttribute('cx', ax.toFixed(1));
      labDot.setAttribute('cy', ay.toFixed(1));
      stage.classList.add('labbed');
    } else if (shown || stage.classList.contains('labbed')) {
      shown = null;
      stage.classList.remove('labbed');
    }
  });
}
