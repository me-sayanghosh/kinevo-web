// Writes what a link preview shows into each page's <head>, between <!-- share --> and <!-- /share -->,
// from src/share.js. Run it after changing src/share.js: node tools/share-pages.mjs
// With --check it changes nothing and fails if any page is out of date (the tests run it this way).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { SHARE } from '../src/share.js';

const root = new URL('../', import.meta.url);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** What search engines show for the site: its name, logo and what it is. */
const SITE_DATA = {
  '@context': 'https://schema.org',
  '@graph': [
    { '@type': 'Organization', name: 'Kinevo', url: SHARE.site + '/', logo: SHARE.site + '/assets/brand/kinevo-mark-1024.png' },
    { '@type': 'SoftwareApplication', name: 'Kinevo', url: SHARE.site + '/', applicationCategory: 'MultimediaApplication',
      operatingSystem: 'macOS, Windows, Linux', image: SHARE.site + '/assets/brand/kinevo-app-icon-1024.png',
      description: 'The video editor where agents cut on a real timeline you can change by hand.' },
  ],
};

/** The picture's address with its fingerprint: a new picture gets a new address, so WhatsApp, Facebook and
    the rest fetch it again instead of showing the one they cached (assets are cached for a week, too). */
export const versioned = (image) =>
  `${image}?v=${createHash('sha256').update(readFileSync(new URL('.' + image, root))).digest('hex').slice(0, 8)}`;

/** The tags for one address: its title, description, canonical address and preview image. */
export function shareTags({ path, title, description, image, alt }) {
  const url = SHARE.site + path, img = SHARE.site + versioned(image);
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}">`,
    `<link rel="canonical" href="${url}">`,
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="Kinevo">',
    '<meta property="og:locale" content="en_US">',
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    `<meta property="og:url" content="${url}">`,
    // One 1200 by 630 picture, under 200 KB, serves every previewer: Facebook, LinkedIn, X, WhatsApp,
    // Discord, Telegram, Slack and iMessage all read these tags. Discord's embed stripe takes theme-color.
    `<meta property="og:image" content="${img}">`,
    `<meta property="og:image:secure_url" content="${img}">`,
    '<meta property="og:image:type" content="image/png">',
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    `<meta property="og:image:alt" content="${esc(alt)}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${esc(title)}">`,
    `<meta name="twitter:description" content="${esc(description)}">`,
    `<meta name="twitter:image" content="${img}">`,
    `<meta name="twitter:image:alt" content="${esc(alt)}">`,
    `<link rel="image_src" href="${img}">`,
    ...(path === '/' ? [`<script type="application/ld+json">${JSON.stringify(SITE_DATA)}</script>`] : []),
  ].map((t) => '  ' + t).join('\n');
}

/** Every page that carries share tags, with what they say. */
export function pages() {
  return [
    { file: 'index.html', path: '/', ...SHARE.home, alt: 'The Kinevo wordmark on red, under the line: what if your timeline edited itself?' },
    { file: 'download/index.html', path: '/download/', ...SHARE.download, alt: 'Download Kinevo for macOS, Windows and Linux.' },
    ...Object.entries(SHARE.pages).map(([key, p]) => ({
      file: `${key}/index.html`, path: `/${key}/`, image: `/assets/share/${key}.png`, ...p,
      alt: `${p.title.split(' · ')[0]}, Kinevo: ${p.description.split('. ')[0]}.`,
    })),
    // A copy of the home page for each feature, so its link has its own preview and opens on its tab.
    // data-start tells the page which stretch to open on.
    ...Object.entries(SHARE.zones).map(([key, z]) => ({
      file: `${key}/index.html`, base: 'index.html', start: key, path: `/${key}/`, image: `/assets/share/${key}.png`,
      ...z, alt: `Kinevo's ${key}: ${z.title.replace(/^Kinevo · /, '')}`,
    })),
  ];
}

/** What the page's file should hold. */
export function render(page, read) {
  if (!page.base) return withTags(read(page.file), page);
  const html = withTags(read(page.base), page);
  const tag = html.match(/<html[^>]*>/)[0];
  return html.replace(tag, tag.replace('>', ` data-start="${page.start}">`))
    .replace('<!doctype html>', `<!doctype html>\n<!-- Made by tools/share-pages.mjs from ${page.base}. Change that, then run it again. -->`);
}

const START = '<!-- share -->', END = '<!-- /share -->';
/** The page with its share block replaced. */
export function withTags(html, page) {
  const a = html.indexOf(START), b = html.indexOf(END);
  if (a < 0 || b < a) throw new Error(`${page.file} has no ${START} block`);
  return html.slice(0, a + START.length) + '\n' + shareTags(page) + '\n  ' + html.slice(b);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const check = process.argv.includes('--check');
  let stale = 0;
  for (const page of pages()) {
    const file = new URL(page.file, root);
    let html = '';
    try { html = readFileSync(file, 'utf8'); } catch {}
    const next = render(page, (f) => readFileSync(new URL(f, root), 'utf8'));
    if (next === html) continue;
    stale++;
    if (check) console.error(`${page.file} is out of date: run node tools/share-pages.mjs`);
    else { mkdirSync(new URL('.', file), { recursive: true }); writeFileSync(file, next); console.log(`wrote ${page.file}`); }
  }
  if (check && stale) process.exit(1);
}
