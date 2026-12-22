// What the download buttons and the release list show, read from the releases repository.
import { SITE } from './config.js';

export const releasesPage = (site = SITE) => `https://github.com/${site.releasesRepo}/releases`;

/** GitHub's release list, down to what the page shows. Only releases that carry at least one download count. */
export function toReleases(json, assets = SITE.assets) {
  if (!Array.isArray(json)) return [];
  return json
    .filter((r) => r && !r.draft && !r.prerelease)
    .map((r) => {
      const files = {};
      for (const [platform, name] of Object.entries(assets)) {
        const file = (r.assets ?? []).find((a) => a && a.name === name);
        const url = file ? String(file.browser_download_url ?? '') : '';
        if (url.startsWith('https://github.com/')) {
          const sum = (r.assets ?? []).find((a) => a && a.name === `${name}.sha256`);
          files[platform] = { name, url, size: Number(file.size) || 0, sum: sum ? String(sum.browser_download_url) : null };
        }
      }
      return {
        version: String(r.tag_name ?? '').replace(/^v/, ''),
        date: r.published_at ?? null,
        notes: String(r.body ?? '').trim(),
        page: String(r.html_url ?? ''),
        files,
      };
    })
    .filter((r) => Object.keys(r.files).length > 0);
}

/** The visitor's system, from what the browser says about itself. */
export function detectPlatform(nav = globalThis.navigator) {
  const s = `${nav?.userAgentData?.platform ?? ''} ${nav?.platform ?? ''} ${nav?.userAgent ?? ''}`.toLowerCase();
  if (/iphone|ipad|android/.test(s)) return null;
  if (/mac/.test(s)) return 'mac';
  if (/win/.test(s)) return 'windows';
  if (/linux|x11|cros/.test(s)) return 'linux';
  return null;
}

/** The newest release that has a download for this system. */
export function latestFor(releases, platform) {
  return releases.find((r) => r.files[platform]) ?? null;
}

export const megabytes = (bytes) => `${(bytes / 1_000_000).toFixed(bytes >= 1e9 ? 0 : 1)} MB`;

export const shortDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).toLowerCase() : '';

/**
 * @returns {Promise<{state:'ready', releases:ReturnType<typeof toReleases>} | {state:'none'} | {state:'unknown'}>}
 * `none`: nothing is published yet. `unknown`: GitHub could not be asked (offline, rate limit).
 */
export async function fetchReleases(site = SITE, request = globalThis.fetch) {
  try {
    const response = await request(`https://api.github.com/repos/${site.releasesRepo}/releases?per_page=10`, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (response.status === 404) return { state: 'none' };
    if (!response.ok) return { state: 'unknown' };
    const releases = toReleases(await response.json(), site.assets);
    return releases.length ? { state: 'ready', releases } : { state: 'none' };
  } catch {
    return { state: 'unknown' };
  }
}

let cached;
/** One request per page view, shared by everything on the page. */
export const releases = () => (cached ??= fetchReleases());
