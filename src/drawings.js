// What is printed on each plate: an outline drawing of a Kinevo panel, two little white cards that pop
// off the plate, and line drawings of film gear that stand beside the road. All of it is markup built
// from the fixed data in zones.js; nothing here is user input.

const PH = '/assets/photos/';
export const IMG = {
  day: PH + 'photo_day.jpg', night: PH + 'photo_night.jpg', rider: PH + 'photo_rider.jpg',
  amber: PH + 'leak_amber.jpg', rose: PH + 'leak_rose.jpg', film: PH + 'leak_film.jpg',
  bokeh: PH + 'bokeh_gold.jpg', embers: PH + 'embers.jpg', gate: PH + 'film_gate.jpg',
  app: '/assets/screenshot.jpg',
};
/** Thumbnails that float at each change of colour. */
export const THUMBS = ['day', 'rider', 'amber', 'night', 'bokeh', 'gate', 'rose', 'embers', 'film'];

// The plate's frame: a strip of film, 400 by 500 before it is scaled to fit.
const FRAME = 'M36 0H364Q400 0 400 36V464Q400 500 364 500H36Q0 500 0 464V36Q0 0 36 0Z';
const holes = () => {
  let r = '';
  for (let y = 26; y < 470; y += 38) r += `<rect class="t" x="9" y="${y}" width="11" height="16" rx="3"/><rect class="t" x="380" y="${y}" width="11" height="16" rx="3"/>`;
  return `<g transform="scale(.85)">${r}</g>`;
};
const T = (x, y, t, c = 'tx', extra = '') => `<text x="${x}" y="${y}" class="${c}" ${extra}>${t}</text>`;
const pic = (id, key, x, y, w, h, rx = 10) =>
  `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/></clipPath>` +
  `<image href="${IMG[key]}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="xMidYMid slice" clip-path="url(#${id})"/>` +
  `<rect class="o" x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"/>`;

// A waveform, the same every load.
function bars(x0, y0, w, h, n, seed, cls = 'fl') {
  let s = seed, out = '';
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const step = w / n;
  for (let i = 0; i < n; i++) {
    const env = 0.3 + 0.7 * Math.abs(Math.sin(i / 6.2));
    const bh = Math.max(3, h * env * (0.35 + 0.65 * rnd()));
    out += `<rect class="${cls}" x="${(x0 + i * step).toFixed(1)}" y="${(y0 + (h - bh) / 2).toFixed(1)}" width="${(step * 0.55).toFixed(1)}" height="${bh.toFixed(1)}" rx="1.5"/>`;
  }
  return out;
}

function media(z, k) {
  const id = 'm' + k;
  switch (z.kind) {
    case 'timeline': {
      let ruler = '';
      for (let x = 50; x <= 290; x += 20) ruler += `<line class="t" x1="${x}" y1="${x % 80 === 50 ? 66 : 72}" x2="${x}" y2="78"/>`;
      return ruler +
        pic(id + 'a', 'day', 46, 90, 82, 62, 6) + pic(id + 'b', 'rider', 132, 90, 70, 62, 6) + pic(id + 'c', 'night', 206, 90, 88, 62, 6) +
        `<rect class="fs" x="60" y="162" width="96" height="18" rx="5"/><rect class="fs" x="176" y="162" width="104" height="18" rx="5"/>` +
        bars(46, 192, 248, 50, 46, 3) +
        `<rect class="o" x="196" y="252" width="40" height="22" rx="5"/><rect class="o" x="242" y="252" width="40" height="22" rx="5"/>` +
        `<line class="o" x1="190" y1="62" x2="190" y2="278"/><path class="fl" d="M181 56h18l-9 12z"/>`;
    }
    case 'chat':
      return `<rect class="fl" x="150" y="74" width="146" height="42" rx="18"/>${T(166, 101, 'cut it on the beat', 'tx', 'style="fill:var(--bg)"')}` +
        `<rect class="o" x="44" y="136" width="224" height="112" rx="18"/>${T(62, 164, '✦ done. 14 cuts moved', 'tx')}` +
        `<rect class="fs" x="62" y="182" width="170" height="12" rx="6"/><rect class="fs" x="62" y="204" width="142" height="12" rx="6"/><rect class="fs" x="62" y="226" width="96" height="12" rx="6"/>` +
        `<circle class="o" cx="278" cy="262" r="12"/><path class="fl" d="M274 256l10 6-10 6z"/>`;
    case 'looks':
      return pic(id, 'day', 46, 70, 248, 118, 12) +
        [['film stock', 1], ['gold leak', 1], ['grain', 0]].map(([n, on], i) => {
          const y = 202 + i * 26;
          return `<rect class="t" x="46" y="${y}" width="248" height="22" rx="11"/><circle class="${on ? 'fl' : 'o'}" cx="60" cy="${y + 11}" r="6"/>${T(76, y + 16, n, 'tx')}`;
        }).join('');
    case 'sound':
      return [96, 178, 250].map((x) => `<line class="e" x1="${x}" y1="72" x2="${x}" y2="270"/><circle class="o" cx="${x}" cy="84" r="9"/><circle class="fl" cx="${x}" cy="84" r="3.5"/>`).join('') +
        T(60, 112, 'whoosh', 'nm') + T(196, 112, 'pop', 'nm') +
        bars(46, 128, 248, 92, 52, 11) +
        `<rect class="o" x="46" y="238" width="48" height="30" rx="6"/><rect class="o" x="98" y="238" width="78" height="30" rx="6"/><rect class="o" x="180" y="238" width="68" height="30" rx="6"/><rect class="o" x="252" y="238" width="42" height="30" rx="6"/>`;
    case 'captions':
      return pic(id, 'rider', 104, 58, 132, 228, 18) +
        `<rect class="fl" x="118" y="182" width="104" height="80" rx="6" opacity=".9"/>` +
        T(128, 202, 'every road has a', 'tx', 'style="fill:var(--bg);font-size:12px"') +
        `<text x="126" y="244" class="big" style="fill:var(--bg)">story</text><line x1="128" y1="252" x2="212" y2="252" style="stroke:var(--bg);stroke-width:2.2"/>`;
    case 'animate':
      return `<line class="t" x1="46" y1="250" x2="294" y2="250"/><line class="t" x1="46" y1="70" x2="46" y2="250"/>` +
        `<line class="e" x1="126" y1="70" x2="126" y2="250"/><line class="e" x1="214" y1="70" x2="214" y2="250"/>` +
        `<path class="o" d="M46 232C96 232 96 110 126 110S190 110 214 110S250 230 294 230" style="stroke-width:3"/>` +
        [[46, 232], [126, 110], [214, 110], [294, 230]].map(([x, y]) => `<rect class="fl" x="${x - 7}" y="${y - 7}" width="14" height="14" transform="rotate(45 ${x} ${y})"/>`).join('') +
        T(74, 272, 'in', 'nm') + T(150, 272, 'while', 'nm') + T(240, 272, 'out', 'nm');
    case 'export':
      return [['reels', 100, 'done'], ['youtube 4k', 64, '64%'], ['tiktok', 30, '30%']].map(([n, v, t], i) => {
        const y = 92 + i * 60;
        return T(48, y, n, 'nm') + T(252, y, t, 'tx') +
          `<rect class="t" x="48" y="${y + 12}" width="244" height="20" rx="10"/><rect class="fl grow" x="48" y="${y + 12}" width="${(244 * v) / 100}" height="20" rx="10" ${i ? `opacity="${1 - i * 0.25}"` : ''}/>`;
      }).join('');
    case 'app':
      return `<rect class="o" x="34" y="66" width="272" height="196" rx="12"/><circle class="t" cx="50" cy="80" r="4"/><circle class="t" cx="64" cy="80" r="4"/><circle class="t" cx="78" cy="80" r="4"/>` +
        `<clipPath id="${id}"><rect x="40" y="92" width="260" height="164" rx="4"/></clipPath><image href="${IMG.app}" x="40" y="92" width="260" height="164" preserveAspectRatio="xMidYMin slice" clip-path="url(#${id})"/>`;
  }
  return '';
}

/** The outline drawing printed on a zone's plate. */
export function diagram(z, k) {
  return `<svg class="dg" viewBox="-12 -12 364 450" aria-hidden="true">
    <path class="o" d="${FRAME}" transform="scale(.85)"/><path class="e" d="${FRAME}" transform="translate(17 17) scale(.765)"/>${holes()}
    ${media(z, k)}
    <text x="40" y="338" class="cap" ${z.cap.length > 17 ? 'textLength="262" lengthAdjust="spacingAndGlyphs"' : ''}>${z.cap}</text>
    <g class="beat"><circle class="o" cx="56" cy="374" r="19"/><path class="fl" d="M50 364l16 10-16 10z"/></g>
    <rect class="t" x="196" y="354" width="110" height="40" rx="20"/>${T(220, 380, 'kinevo', 'nm')}
  </svg>`;
}

// Icons for the little cards.
const I = {
  beat: '<svg viewBox="0 0 40 40"><g fill="#D7192F"><rect x="5" y="16" width="5" height="12" rx="2.5"/><rect x="13" y="8" width="5" height="28" rx="2.5"/><rect x="21" y="12" width="5" height="20" rx="2.5"/><rect x="29" y="18" width="5" height="8" rx="2.5"/></g></svg>',
  undo: '<svg viewBox="0 0 40 40"><path d="M14 10 6 18l8 8" fill="none" stroke="#1E1412" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 18h17a9 9 0 0 1 0 18h-6" fill="none" stroke="#1E1412" stroke-width="3.5" stroke-linecap="round"/></svg>',
  check: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#1F7A3A"/><path d="M12 20.5l5.5 5.5L29 14" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  layers: '<svg viewBox="0 0 40 40"><path d="M20 5 36 13 20 21 4 13z" fill="#1D5FB0"/><path d="M4 20l16 8 16-8M4 27l16 8 16-8" fill="none" stroke="#1E1412" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  wave: '<svg viewBox="0 0 40 40"><path d="M3 20h5l4-10 6 22 5-16 4 8 3-4h7" fill="none" stroke="#F28C1B" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  mic: '<svg viewBox="0 0 40 40"><rect x="14" y="4" width="12" height="20" rx="6" fill="#D7192F"/><path d="M8 19a12 12 0 0 0 24 0M20 31v6" fill="none" stroke="#1E1412" stroke-width="3" stroke-linecap="round"/></svg>',
  up: '<svg viewBox="0 0 40 40"><path d="M4 30 14 20l7 6 15-16" fill="none" stroke="#1F7A3A" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M27 10h9v9" fill="none" stroke="#1F7A3A" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  target: '<svg viewBox="0 0 40 40"><rect x="6" y="6" width="28" height="28" rx="4" fill="none" stroke="#1E1412" stroke-width="3" stroke-dasharray="7 5"/><circle cx="20" cy="20" r="5" fill="#D7192F"/></svg>',
  ring: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="15" fill="none" stroke="#EFE4D3" stroke-width="7"/><circle cx="20" cy="20" r="15" fill="none" stroke="#D7192F" stroke-width="7" stroke-dasharray="60 94.2" transform="rotate(-90 20 20)"/></svg>',
  down: '<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="#1E1412"/><path d="M20 11v16M13 21l7 7 7-7" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
};
const thumb = (k) => `<img class="th" src="${IMG[k]}" alt="">`;
export const UI = {
  beat: () => `${I.beat}<span>on the beat</span>`,
  undo: () => `${I.undo}<span>undo anything</span>`,
  moved: () => `${I.check}<span>14 cuts moved</span>`,
  drop: () => `${thumb('amber')}<span class="col"><small>dropped in chat</small><span>gold leak</span></span>`,
  stack: () => `${I.layers}<span>3 layers</span>`,
  leak: () => `${thumb('bokeh')}<span class="col"><small>look</small><span>golden hour</span></span>`,
  reels: () => `${I.wave}<span>for reels</span>`,
  mic: () => `${I.mic}<span>voice-over</span>`,
  lang: () => `<span class="col"><small>captions</small><span>বাংলা · हिन्दी</span></span>`,
  fonts: () => `<span class="aa">Aa</span><span>20 fonts</span>`,
  ramp: () => `${I.up}<span class="grn">speed ramp</span>`,
  track: () => `${I.target}<span>tracked</span>`,
  queue: () => `${I.ring}<span>2 in line</span>`,
  file: () => `${I.check}<span>reel.mp4</span>`,
  dmg: () => `${I.down}<span class="col"><small>kinevo-macos.dmg</small><span>download</span></span>`,
  free: () => `<span class="st">free</span><span>no card</span>`,
};

// Line drawings of film gear for the roadside, drawn on a 200 by 200 grid.
const GEAR = {
  clapper: '<path d="M30 92h140v86H30z"/><path d="M30 92 26 64l138-22 4 28"/><path d="M48 61l20 26M80 56l20 26M112 51l20 26M144 46l18 24"/><path d="M30 118h140M52 140h60M52 156h90"/><circle cx="34" cy="96" r="3"/>',
  reel: '<circle cx="100" cy="100" r="74"/><circle cx="100" cy="100" r="14"/><circle cx="100" cy="56" r="18"/><circle cx="138" cy="122" r="18"/><circle cx="62" cy="122" r="18"/><path d="M174 100c10 30 4 60-14 76h-30"/>',
  mic: '<rect x="78" y="22" width="44" height="74" rx="22"/><path d="M78 50h44M78 64h44M78 78h44"/><path d="M62 76a38 38 0 0 0 76 0"/><path d="M100 114v46M64 178h72M100 160v18"/>',
  camera: '<rect x="28" y="70" width="112" height="78" rx="8"/><path d="M140 92l36-18v70l-36-18z"/><circle cx="62" cy="50" r="20"/><circle cx="108" cy="50" r="20"/><circle cx="62" cy="50" r="5"/><circle cx="108" cy="50" r="5"/><path d="M48 166l36-18 36 18"/>',
  phones: '<path d="M40 120V100a60 60 0 0 1 120 0v20"/><rect x="28" y="116" width="30" height="54" rx="10"/><rect x="142" y="116" width="30" height="54" rx="10"/><path d="M58 128h8v30h-8M142 128h-8v30h8"/>',
  light: '<path d="M54 30h92l-14 60H68z"/><path d="M68 90h64"/><path d="M100 90v56M70 184l30-38 30 38M100 146v38"/><path d="M76 44h48M72 60h56M70 76h60"/>',
  monitor: '<rect x="22" y="40" width="156" height="98" rx="8"/><rect x="34" y="52" width="132" height="74" rx="3"/><path d="M84 138l-10 30h52l-10-30M60 168h80"/><path d="M48 112l28-26 22 18 26-30 30 38"/>',
  slider: '<path d="M18 128h164M18 140h164"/><rect x="74" y="104" width="52" height="24" rx="4"/><rect x="82" y="72" width="36" height="32" rx="4"/><circle cx="100" cy="88" r="9"/><path d="M28 140v36M172 140v36M18 176h20M162 176h20"/>',
};
export const GEAR_KEYS = Object.keys(GEAR);
export function gear(key) {
  return `<svg viewBox="0 0 200 200" fill="none" stroke="rgba(255,244,226,.85)" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${GEAR[key]}<path d="M10 192h180" stroke-dasharray="2 6"/></svg>`;
}
