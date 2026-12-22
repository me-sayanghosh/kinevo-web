import { SITE, PLATFORMS } from './config.js';
import { releases, releasesPage, detectPlatform, latestFor, megabytes, shortDate } from './releases.js';

const $ = (s, r = document) => r.querySelector(s);

async function main() {
  const platform = detectPlatform();
  if (platform) $(`.plat[data-platform="${platform}"]`)?.classList.add('mine');
  if (SITE.notarised) for (const n of document.querySelectorAll('.mac-only')) n.remove();

  const result = await releases();
  const line = $('#relline');
  if (result.state === 'none') {
    line.textContent = 'the first release is on its way. this page fills in by itself when it is out.';
    for (const p of document.querySelectorAll('.plat')) $('.meta', p).textContent = 'coming soon';
    return;
  }
  if (result.state === 'unknown') {
    line.innerHTML = '';
    line.append('github could not be asked just now. ', Object.assign(document.createElement('a'), { href: releasesPage(), textContent: 'see the releases there' }), '.');
    return;
  }

  const newest = result.releases[0];
  line.textContent = `newest: v${newest.version}, ${shortDate(newest.date)}`;
  $('#navver').textContent = `v${newest.version}`;

  for (const [key, info] of Object.entries(PLATFORMS)) {
    const card = $(`.plat[data-platform="${key}"]`);
    const rel = latestFor(result.releases, key);
    const a = $('.big', card);
    const meta = $('.meta', card);
    if (!rel) {
      meta.textContent = 'not in this release yet';
      continue;
    }
    const file = rel.files[key];
    a.href = file.url;
    a.removeAttribute('aria-disabled');
    a.setAttribute('download', file.name);
    $('.lbl', a).textContent = `download ${file.name.slice(file.name.indexOf('.'))}`;
    meta.textContent = `v${rel.version} · ${megabytes(file.size)}`;
    if (file.sum) {
      meta.append(' · ', Object.assign(document.createElement('a'), { href: file.sum, textContent: 'sha-256' }));
    }
    card.setAttribute('aria-label', `Kinevo ${rel.version} for ${info.name}`);
  }

  const list = $('#rels');
  for (const r of result.releases) {
    const li = document.createElement('li');
    const head = document.createElement('h3');
    head.textContent = `v${r.version}`;
    const when = document.createElement('span');
    when.className = 'mono';
    when.textContent = [shortDate(r.date), Object.keys(r.files).map((k) => PLATFORMS[k].name.toLowerCase()).join(' · ')].filter(Boolean).join(' — ');
    const body = document.createElement('p');
    body.textContent = r.notes.replace(/\n*SHA-256 of [^\n]*$/gm, '').trim() || 'no notes';
    li.append(head, when, body);
    list.append(li);
  }
}

for (const b of document.querySelectorAll('.copy')) {
  b.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(b.previousElementSibling.textContent);
      b.textContent = 'copied';
      setTimeout(() => (b.textContent = 'copy'), 1400);
    } catch {
      b.textContent = 'select it';
    }
  });
}

main();
