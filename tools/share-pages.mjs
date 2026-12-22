// Writes what a link preview shows into each page's <head>, between <!-- share --> and <!-- /share -->,
// from src/share.js. Run it after changing src/share.js: node tools/share-pages.mjs
// With --check it changes nothing and fails if any page is out of date (the tests run it this way).
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { SHARE } from '../src/share.js';

const root = new URL('../', import.meta.url);
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** The tags for one address: its title, description, canonical address and preview image. */
export function shareTags({ path, title, description, image, alt }) {
  const url = SHARE.site + path, img = SHARE.site + image;
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}">`,
    `<link rel="canonical" href="${url}">`,
    '<meta property="og:type" content="website">',
    '<meta property="og:site_name" content="Kinevo">',
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${img}">`,
    '<meta property="og:image:type" content="image/png">',
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    `<meta property="og:image:alt" content="${esc(alt)}">`,
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:title" content="${esc(title)}">`,
    `<meta name="twitter:description" content="${esc(description)}">`,
    `<meta name="twitter:image" content="${img}">`,
    `<meta name="twitter:image:alt" content="${esc(alt)}">`,
  ].map((t) => '  ' + t).join('\n');
}

/** Every page that carries share tags, with what they say. */
export function pages() {
  return [
    { file: 'index.html', path: '/', ...SHARE.home, alt: 'The Kinevo wordmark on red, under the line: what if your timeline edited itself?' },
    { file: 'download/index.html', path: '/download/', ...SHARE.download, alt: 'Download Kinevo, free for macOS, Windows and Linux.' },
  ];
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
    const html = readFileSync(file, 'utf8');
    const next = withTags(html, page);
    if (next === html) continue;
    stale++;
    if (check) console.error(`${page.file} is out of date: run node tools/share-pages.mjs`);
    else { writeFileSync(file, next); console.log(`wrote ${page.file}`); }
  }
  if (check && stale) process.exit(1);
}
