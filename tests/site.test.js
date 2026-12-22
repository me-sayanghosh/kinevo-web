import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const deploy = read('tools/deploy.sh');

test('every file a page links to is uploaded and exists', () => {
  for (const page of ['index.html', 'download/index.html', '404.html']) {
    const html = read(page);
    for (const [, href] of html.matchAll(/(?:href|src)="\/([^"#?]+)"/g)) {
      const top = href.split('/')[0];
      assert.ok(existsSync(new URL(`../${href.endsWith('/') ? href + 'index.html' : href}`, import.meta.url)), `${page} links to missing /${href}`);
      assert.ok(deploy.includes(` ${top}`), `${page} needs /${top}, which tools/deploy.sh does not upload`);
    }
  }
});

test('the zones on the runway each have a mock and a photo', async () => {
  const { ZONES } = await import('../src/zones.js');
  const { MOCKS } = await import('../src/mocks.js');
  const ids = new Set();
  for (const z of ZONES) {
    assert.ok(MOCKS[z.card.mock], `${z.id} has no mock`);
    assert.ok(!ids.has(z.id), `${z.id} twice`);
    ids.add(z.id);
    assert.equal(z.more.items.length, 5);
  }
});

test('the site and the releases repository agree on file names', async () => {
  const { SITE } = await import('../src/config.js');
  assert.deepEqual(Object.values(SITE.assets), ['Kinevo-macos.dmg', 'Kinevo-windows.zip', 'Kinevo-linux.tar.gz']);
});
