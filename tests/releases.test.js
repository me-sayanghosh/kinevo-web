import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toReleases, detectPlatform, latestFor, fetchReleases, megabytes } from '../src/releases.js';

const asset = (name, size = 1000) => ({ name, size, browser_download_url: `https://github.com/me-sayanghosh/kinevo-releases/releases/download/v1/${name}` });

test('keeps only published releases that carry a download', () => {
  const json = [
    { tag_name: 'v0.3.0', draft: true, assets: [asset('Kinevo-macos.dmg')] },
    { tag_name: 'v0.2.0', prerelease: true, assets: [asset('Kinevo-macos.dmg')] },
    { tag_name: 'v0.1.1', assets: [asset('notes.txt')] },
    { tag_name: 'v0.1.0', published_at: '2026-12-22T10:00:00Z', body: ' first ', assets: [asset('Kinevo-macos.dmg', 5e7), asset('Kinevo-macos.dmg.sha256', 80)] },
  ];
  const out = toReleases(json);
  assert.equal(out.length, 1);
  assert.equal(out[0].version, '0.1.0');
  assert.equal(out[0].notes, 'first');
  assert.equal(out[0].files.mac.size, 5e7);
  assert.match(out[0].files.mac.sum, /\.sha256$/);
  assert.equal(out[0].files.windows, undefined);
});

test('refuses download links that do not point at GitHub', () => {
  const json = [{ tag_name: 'v1.0.0', assets: [{ name: 'Kinevo-macos.dmg', size: 1, browser_download_url: 'https://evil.example/Kinevo-macos.dmg' }] }];
  assert.deepEqual(toReleases(json), []);
  assert.deepEqual(toReleases({ message: 'Not Found' }), []);
});

test('finds the newest release for each system', () => {
  const out = toReleases([
    { tag_name: 'v0.2.0', assets: [asset('Kinevo-macos.dmg')] },
    { tag_name: 'v0.1.0', assets: [asset('Kinevo-macos.dmg'), asset('Kinevo-windows.zip')] },
  ]);
  assert.equal(latestFor(out, 'mac').version, '0.2.0');
  assert.equal(latestFor(out, 'windows').version, '0.1.0');
  assert.equal(latestFor(out, 'linux'), null);
});

test('tells systems apart', () => {
  assert.equal(detectPlatform({ platform: 'MacIntel', userAgent: 'Mozilla/5.0 (Macintosh)' }), 'mac');
  assert.equal(detectPlatform({ platform: 'Win32', userAgent: 'Mozilla/5.0 (Windows NT 10.0)' }), 'windows');
  assert.equal(detectPlatform({ platform: 'Linux x86_64', userAgent: 'Mozilla/5.0 (X11; Linux x86_64)' }), 'linux');
  assert.equal(detectPlatform({ platform: 'iPhone', userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)' }), null);
  assert.equal(detectPlatform({ platform: 'Linux armv8l', userAgent: 'Mozilla/5.0 (Linux; Android 15)' }), null);
});

test('says when nothing is published, and when GitHub cannot be asked', async () => {
  const reply = (status, body) => async () => ({ status, ok: status < 300, json: async () => body });
  assert.deepEqual(await fetchReleases(undefined, reply(404, {})), { state: 'none' });
  assert.deepEqual(await fetchReleases(undefined, reply(200, [])), { state: 'none' });
  assert.deepEqual(await fetchReleases(undefined, reply(403, {})), { state: 'unknown' });
  assert.deepEqual(await fetchReleases(undefined, async () => { throw new Error('offline'); }), { state: 'unknown' });
  const ok = await fetchReleases(undefined, reply(200, [{ tag_name: 'v1.0.0', assets: [asset('Kinevo-linux.tar.gz')] }]));
  assert.equal(ok.state, 'ready');
});

test('writes sizes the way people read them', () => {
  assert.equal(megabytes(48_200_000), '48.2 MB');
});
