import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SITE, PLATFORMS } from '../src/config.js';
import { SHARE } from '../src/share.js';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const sh = read('install.sh');
const ps = read('install.ps1');
const SH = `curl -fsSL ${SHARE.site}/install.sh | sh`;
const PS = `powershell -c "irm ${SHARE.site}/install.ps1 | iex"`;
const COMMANDS = { mac: SH, windows: PS, linux: SH };

test('each page shows the right command for every system, beside a copy button', () => {
  for (const page of ['index.html', 'download/index.html']) {
    const html = read(page);
    for (const platform of Object.keys(PLATFORMS)) {
      const row = html.split(`<li data-platform="${platform}">`)[1]?.split('</li>')[0];
      assert.ok(row, `${page} has no row for ${platform}`);
      assert.ok(row.includes(`<code>${COMMANDS[platform]}</code><button type="button" class="copy`), `${page}: ${platform}`);
      assert.ok(row.includes(PLATFORMS[platform].needs), `${page}: what ${platform} needs`);
    }
  }
});

test('no page offers a file to download', () => {
  for (const page of ['index.html', 'download/index.html']) assert.doesNotMatch(read(page), /\.dmg|\.zip|\.tar\.gz|\bdownload="/);
});

test('the installers fetch the files a release carries, with their checksums, from the releases repository', () => {
  for (const script of [sh, ps]) assert.ok(script.includes(`https://github.com/${SITE.releasesRepo}/releases/latest/download`));
  assert.ok(sh.includes(`fetch ${SITE.assets.mac}\n`));
  assert.ok(sh.includes(`fetch ${SITE.assets.linux}\n`));
  assert.ok(ps.includes(`$name = '${SITE.assets.windows}'`));
  for (const script of [sh, ps]) assert.match(script, /does not match its checksum\. Nothing was installed\./);
});

test('the installers name their own commands correctly', () => {
  assert.ok(sh.includes(`#   ${SH}\n`));
  assert.ok(ps.includes(`#   ${PS}\n`));
  assert.ok(sh.includes(PS.replaceAll('"', '\\"')), 'what install.sh says to someone on Windows');
  assert.ok(ps.includes(SH), 'what install.ps1 says to someone elsewhere');
});

test('install.sh is valid shell, and half of it runs nothing', () => {
  execFileSync('sh', ['-n', fileURLToPath(new URL('../install.sh', import.meta.url))]);
  assert.ok(sh.endsWith('\nmain\n'));
  assert.equal(sh.match(/^main$/gm).length, 1);
});

test('install.ps1 is plain ASCII, runs on its last line, and never closes the window it is pasted into', () => {
  assert.match(ps, /^[\x00-\x7f]*$/);
  assert.match(ps.trimEnd().split('\n').at(-1), /^try \{ Install-Kinevo \} catch/);
  assert.doesNotMatch(ps.replace(/#.*$/gm, ''), /\bexit\b/);
});

test('no installer uses sudo, or the folders where Kinevo keeps the user\'s own files', () => {
  const code = sh.replace(/^\s*#.*$/gm, '');
  for (const line of code.split('\n').filter((l) => l.includes('sudo'))) assert.match(line, /^\s*echo "sudo /, 'sudo may only be suggested');
  assert.doesNotMatch(code, /\.local\/share\/kinevo|Application Support/);
  assert.match(ps, /Join-Path \$env:LOCALAPPDATA 'Programs'/);
});

test('the site uploads the installers and serves them as text', () => {
  const headers = read('_headers');
  for (const file of ['install.sh', 'install.ps1']) {
    assert.match(read('tools/deploy.sh'), new RegExp(`cp -R .*\\s${file.replace('.', '\\.')}\\s`));
    assert.ok(headers.includes(`/${file}\n  Content-Type: text/plain; charset=utf-8\n`));
  }
});
