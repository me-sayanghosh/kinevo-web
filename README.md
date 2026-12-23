# Kinevo website

The page for [Kinevo](https://github.com/me-sayanghosh/kinevo-releases), the video editor where AI cuts on a real timeline.
Plain HTML, CSS and JavaScript: no dependencies and no build step.

```sh
npm start   # http://127.0.0.1:4180
npm test    # the release reader, the links and the runway's content
```

## Publishing

The site is meant for Cloudflare Pages at `https://kinevo-app.pages.dev/`. After committing:

```sh
npm run deploy
```

It runs the tests, then uploads only the files a visitor needs (see `tools/deploy.sh`). Pushing to GitHub publishes
nothing. `_redirects` sends `/download`, `/releases` and `/latest` to the right place.

## Downloads and releases

The download buttons, the version in the bar and the list of releases are read from
[kinevo-releases](https://github.com/me-sayanghosh/kinevo-releases) in the visitor's browser, so publishing a version
there is all it takes; nothing here needs editing. Until the first release, the buttons say it is on its way.

A version is published from the app's repository:

```sh
packaging/release.sh notes.md
```

It builds `Kinevo-macos.dmg`, `Kinevo-windows.zip` and `Kinevo-linux.tar.gz` on a Mac and uploads all three. They hold
129 sounds; the app's own repository has 42 more that may not be passed on, so the pages say 129. `src/config.js` holds the releases repository, these file names, and `notarised`: set it to `true` once
Mac builds are notarised, and the "Open Anyway" step disappears.

## How the site works

The home page is a product page: the red hero with the wordmark, the film, the Agents panel acted out, one tab per
feature with real screenshots, then download and questions. Each feature also has its own address (`/timeline/`,
`/agents/` and so on): a copy of the home page that opens on that tab, so its link gets its own preview.

| | |
|---|---|
| `index.html`, `home.css`, `src/main.js` | the home page: hero, feature tabs, counters, reveal on scroll |
| `src/agents.js` | the Agents panel, acted out |
| `src/zones.js` | each feature's words, lists and screenshots: edit the copy here |
| `src/releases.js`, `src/get.js`, `src/config.js` | the newest release, and the buttons that download it for the visitor's system |
| `download/`, `download.css`, `src/download-page.js` | the download page: every system, install help and release notes |
| `privacy/`, `terms/`, `contact/`, `legal.css`, `src/legal.js` | the paper pages |
| `styles.css` | colours, type, the wordmark, nav, buttons, footers (shared by every page) |
| `src/share.js`, `tools/share-pages.mjs` | each page's title, description and preview tags; the feature pages are written from `index.html` |

After changing `index.html` or `src/share.js`, run `node tools/share-pages.mjs` to rewrite the feature pages and the
preview tags; the tests fail while any page is out of date.

### Pictures and brand

| | |
|---|---|
| `brand/share.html`, `brand/share.sh` | the 1200 by 630 link-preview pictures in `assets/share/`, drawn with `src/drawings.js` |
| `brand/banner.html`, `brand/render.sh` | the profile banner in `assets/brand/` |
| `brand/film/` | the hero film (`assets/video/kinevo.mp4`), built in 3D and scored; see its `storyboard.md` |
| `assets/brand/` | the brand kit: mark, wordmark, lockups, avatar and app icon (see its README) |

None of `brand/` is uploaded with the site.

Type is Sofia Sans Extra Condensed (display), Hanken Grotesk (text) and JetBrains Mono (labels), from Google Fonts.
The photos in `assets/photos` come from the app's own previews; the light leak and bokeh are from Beachfront B-Roll
(CC BY 3.0).
