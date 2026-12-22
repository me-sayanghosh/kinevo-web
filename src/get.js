// Download buttons: once the newest release is known, a button marked data-get downloads the
// visitor's own file directly. Otherwise it keeps pointing at /download/, which explains the rest.
import { SITE, PLATFORMS } from './config.js';
import { releases, detectPlatform, latestFor, megabytes } from './releases.js';

export async function wireDownloads(root = document) {
  const result = await releases();
  const platform = detectPlatform();
  const ver = root.getElementById('navver');
  if (result.state === 'ready' && ver) ver.textContent = `v${result.releases[0].version}`;
  const rel = result.state === 'ready' && platform ? latestFor(result.releases, platform) : null;
  for (const a of root.querySelectorAll('[data-get]')) {
    const lbl = a.querySelector('.lbl');
    const sub = a.parentElement.querySelector('.getsub');
    if (rel) {
      const file = rel.files[platform];
      a.href = file.url;
      a.setAttribute('download', file.name);
      if (lbl) (lbl.querySelector('b') || lbl).textContent = `download for ${PLATFORMS[platform].name.toLowerCase()}`;
      if (sub) sub.textContent = `v${rel.version} · ${megabytes(file.size)} · ${PLATFORMS[platform].needs.toLowerCase()}`;
    } else if (sub) {
      sub.textContent = result.state === 'none' ? 'the first release is on its way' : 'free for macos, windows and linux';
    }
  }
  return { result, platform, site: SITE };
}
