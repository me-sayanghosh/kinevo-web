import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const deploy = read('tools/deploy.sh');

test('every file a page links to is uploaded and exists', () => {
  for (const page of ['index.html', 'download/index.html', '404.html', 'privacy/index.html', 'terms/index.html', 'contact/index.html']) {
    const html = read(page);
    for (const [, href] of html.matchAll(/(?:href|src)="\/([^"#?]+)"/g)) {
      const top = href.split('/')[0];
      assert.ok(existsSync(new URL(`../${href.endsWith('/') ? href + 'index.html' : href}`, import.meta.url)), `${page} links to missing /${href}`);
      assert.ok(deploy.includes(` ${top}`), `${page} needs /${top}, which tools/deploy.sh does not upload`);
    }
  }
});

test('every feature has its drawing, cards and a full list', async () => {
  const { ZONES, ABOUT } = await import('../src/zones.js');
  const src = read('src/drawings.js');
  const keys = new Set();
  for (const z of ZONES) {
    assert.ok(!keys.has(z.key), `${z.key} twice`);
    keys.add(z.key);
    if (z.last) continue; // the download page draws its own picture
    assert.ok(src.includes(`case '${z.kind}'`), `${z.key} has no drawing`);
    for (const u of z.ui) assert.ok(new RegExp(`\\b${u}: \\(\\)`).test(src), `${z.key} has no card ${u}`);
    assert.equal(z.moves.length, 9, `${z.key} lists ${z.moves.length}`);
    assert.equal(z.chips.length, 3);
    assert.ok(ABOUT[z.key], `${z.key} has no line on the home page`);
  }
});

test('the site and the releases repository agree on file names', async () => {
  const { SITE } = await import('../src/config.js');
  assert.deepEqual(Object.values(SITE.assets), ['Kinevo-macos.dmg', 'Kinevo-windows.zip', 'Kinevo-linux.tar.gz']);
});

test('the icons the manifest names exist, and favicon.ico holds three sizes', () => {
  const manifest = JSON.parse(read('site.webmanifest'));
  for (const icon of manifest.icons) assert.ok(existsSync(new URL(`..${icon.src}`, import.meta.url)), `missing ${icon.src}`);
  const ico = readFileSync(new URL('../favicon.ico', import.meta.url));
  assert.equal(ico.readUInt16LE(2), 1, 'not an icon file');
  assert.equal(ico.readUInt16LE(4), 3);
});

test('every shared page has current preview tags and a 1200 by 630 picture', async () => {
  const { pages, render } = await import('../tools/share-pages.mjs');
  for (const page of pages()) {
    assert.equal(render(page, read), read(page.file), `${page.file} is out of date: run node tools/share-pages.mjs`);
    assert.ok(deploy.includes(` ${page.file.split('/')[0]}`), `tools/deploy.sh does not upload ${page.file}`);
    const png = readFileSync(new URL(`..${page.image}`, import.meta.url));
    assert.equal(png.toString('ascii', 12, 16), 'IHDR', `${page.image} is not a PNG`);
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630], page.image);
    assert.ok(png.length < 300_000, `${page.image} is too large for WhatsApp previews`);
  }
});

test('every feature tab links to a shared page and shows real screens that exist', async () => {
  const { ZONES, zonePath } = await import('../src/zones.js');
  const { pages } = await import('../tools/share-pages.mjs');
  const shared = new Set(pages().map((p) => p.path));
  const features = ZONES.filter((z) => z.shots);
  assert.equal(features.length, ZONES.length - 1, 'every stretch but download is a feature tab');
  for (const z of ZONES) assert.ok(shared.has(zonePath(z)), `${z.key} links to ${zonePath(z)}, which has no share page`);
  for (const z of features) for (const s of z.shots) {
    const jpg = readFileSync(new URL(`../assets/app/${s.src}.jpg`, import.meta.url));
    // The size the page reserves must be the picture's own, or the page jumps as it loads.
    let i = 2;
    while (jpg[i] === 0xff && !(jpg[i + 1] >= 0xc0 && jpg[i + 1] <= 0xc2)) i += 2 + jpg.readUInt16BE(i + 2);
    assert.deepEqual([jpg.readUInt16BE(i + 7), jpg.readUInt16BE(i + 5)], [s.w, s.h], `${s.src}.jpg`);
    assert.ok(s.alt.length > 40, `${s.src} needs a real description`);
  }
});

test('the home page holds the sections its links go to', () => {
  const html = read('index.html');
  for (const [, id] of html.matchAll(/href="#([a-z]+)"/g)) assert.ok(html.includes(`id="${id}"`), `#${id} goes nowhere`);
});

test('every page links to privacy, terms and contact', () => {
  for (const page of ['index.html', 'download/index.html', 'privacy/index.html', 'terms/index.html', 'contact/index.html']) {
    const html = read(page);
    for (const p of ['/privacy/', '/terms/', '/contact/']) assert.ok(html.includes(`href="${p}"`), `${page} has no link to ${p}`);
  }
});
