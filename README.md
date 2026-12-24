# Kinevo website

The page for [Kinevo](https://github.com/me-sayanghosh/kinevo-releases), the video editor where AI cuts on a real timeline.
Plain HTML, CSS and JavaScript: no dependencies and no build step.

```sh
npm start   # http://127.0.0.1:4180
npm test    # the installers, the release reader, the links and the runway's content
```

## Publishing

The site is meant for Cloudflare Pages at `https://kinevo-app.pages.dev/`. After committing:

```sh
npm run deploy
```

It runs the tests, then uploads only the files a visitor needs (see `tools/deploy.sh`). Pushing to GitHub publishes
nothing. `_redirects` sends `/download`, `/releases` and `/latest` to the right place.

## Installing and releases

People install Kinevo with one command, because a file downloaded in a browser is stopped by macOS and Windows until
Kinevo is signed:

```sh
curl -fsSL https://kinevo-app.pages.dev/install.sh | sh                    # macOS and Linux
powershell -c "irm https://kinevo-app.pages.dev/install.ps1 | iex"         # Windows
```

`install.sh` and `install.ps1` take the newest release's file from
[kinevo-releases](https://github.com/me-sayanghosh/kinevo-releases), check it against its SHA-256, and put the app in
place; running one again updates it. `KINEVO_DIR` installs somewhere else, which is handy for trying a change:
`KINEVO_DIR=/tmp/try sh install.sh`. `.github/workflows/installers.yml` runs both on real computers when they change.

The version in the bar and the list of releases are read from the same repository in the visitor's browser, so
publishing a version there is all it takes; nothing here needs editing.

A version is published from the app's repository:

```sh
packaging/release.sh notes.md
```

It builds `Kinevo-macos.dmg`, `Kinevo-windows.zip` and `Kinevo-linux.tar.gz` on a Mac and uploads all three. They hold
129 sounds; the app's own repository has 42 more that may not be passed on, so the pages say 129. `src/config.js` holds the
releases repository and these file names.

## How the site works

The home page is a product page: the red hero with the wordmark, the film, the Agents panel acted out, one tab per
feature with real screenshots, then download and questions. Each feature also has its own address (`/timeline/`,
`/agents/` and so on): a copy of the home page that opens on that tab, so its link gets its own preview.

| | |
|---|---|
| `index.html`, `home.css`, `src/main.js` | the home page: hero, feature tabs, counters, reveal on scroll |
| `src/agents.js` | the Agents panel, acted out |
| `src/zones.js` | each feature's words, lists and screenshots: edit the copy here |
| `install.sh`, `install.ps1` | the installers the commands run |
| `src/install.js`, `src/releases.js`, `src/config.js` | the command rows, the visitor's own system first, and the newest release |
| `download/`, `download.css`, `src/download-page.js` | the install page: every system's command, help, what the command does and release notes |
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
