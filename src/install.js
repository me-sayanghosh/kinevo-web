// The install commands: the visitor's own system first, a copy button on each, and what is newest.
// The commands themselves are written in the pages, so they are there without JavaScript.
import { PLATFORMS } from './config.js';
import { releases, releasesPage, detectPlatform, latestFor, megabytes, shortDate } from './releases.js';

const $ = (s, r = document) => r.querySelector(s);

/** Every copy button copies the command just before it. */
function wireCopying() {
  for (const button of document.querySelectorAll('.copy')) {
    const command = button.previousElementSibling;
    let reset = 0;
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(command.textContent);
        button.textContent = 'copied';
      } catch {
        // No clipboard access: select it, so it can be copied by hand.
        getSelection().selectAllChildren(command);
        button.textContent = 'selected';
      }
      clearTimeout(reset);
      reset = setTimeout(() => (button.textContent = 'copy'), 1800);
    });
  }
}

export async function wireInstall() {
  wireCopying();
  const platform = detectPlatform();
  const rows = [...document.querySelectorAll('.ins > li')];
  const mine = rows.find((row) => row.dataset.platform === platform);
  if (mine) {
    mine.classList.add('mine');
    mine.parentElement.prepend(mine);
    // The home page's big buttons lead to the commands.
    for (const label of document.querySelectorAll('[data-install] .lbl b:first-child')) label.textContent = `install on ${PLATFORMS[platform].name.toLowerCase()}`;
  }

  const result = await releases();
  const line = $('#relline');
  if (result.state === 'none') {
    if (line) line.textContent = 'the first release is on its way. these commands work as soon as it is out.';
    return result;
  }
  if (result.state === 'unknown') {
    if (line) line.replaceChildren('the commands always get the newest version. ', Object.assign(document.createElement('a'), { href: releasesPage(), textContent: 'see what it is on github' }));
    return result;
  }
  const newest = result.releases[0];
  if (line) line.textContent = `newest: v${newest.version}, ${shortDate(newest.date)}`;
  const version = $('#navver');
  if (version) version.textContent = `v${newest.version}`;
  for (const sub of document.querySelectorAll('.getsub')) sub.textContent = `v${newest.version} · one command · ${platform ? PLATFORMS[platform].needs.toLowerCase() : 'macos, windows and linux'}`;
  for (const row of rows) {
    const release = latestFor(result.releases, row.dataset.platform);
    $('.ins-ver', row).textContent = release ? `v${release.version} · ${megabytes(release.files[row.dataset.platform].size)}` : 'not in this release yet';
  }
  return result;
}
