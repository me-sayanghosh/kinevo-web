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

It builds and uploads `Kinevo-macos.dmg`; the app's CI adds `Kinevo-windows.zip` and `Kinevo-linux.tar.gz` to the
same release. `src/config.js` holds the releases repository, these file names, and `notarised`: set it to `true` once
Mac builds are notarised, and the "Open Anyway" step disappears.

## How the page works

The home page is one sticky stage (`#stage`) 100vh tall inside a section as long as the whole scroll. Scrolling
moves a camera along a 3D floor (`#world`, CSS `perspective` and `rotateX`): first the red hero tips back, then the
floor carries you through one coloured stretch per feature, and at the end cream rises like daybreak.

| | |
|---|---|
| `src/zones.js` | the words, cards, callouts and lists for each stretch: edit the copy here |
| `src/run.js` | the stage: camera, tilt, coloured floor, rising 3D words, ruler, rail |
| `src/cards.js` | the cards that stand up, the lists on the floor, the photos and the callout line |
| `src/mocks.js` | the small Kinevo panels drawn inside the cards |
| `src/ending.js` | daybreak and the last card |
| `src/releases.js`, `src/get.js` | the newest release, and the buttons that download it for the visitor's system |
| `download/` | the download page: every system, install help and release notes |
| `styles.css` | colours, type, nav, buttons, footer (shared by every page) |
| `run.css`, `cards.css`, `download.css` | the stage, the cards, the download page |

Type is Sofia Sans Extra Condensed (display), Hanken Grotesk (text) and JetBrains Mono (labels), from Google Fonts.
The photos in `assets/photos` come from the app's own previews; the light leaks are from Beachfront B-Roll (CC BY 3.0).
