#!/bin/sh
# Publishes the site to Cloudflare Pages, at https://kinevo-app.pages.dev.
# Only what a visitor needs is uploaded. Sign in once with `npx wrangler login`.
set -eu
cd "$(dirname "$0")/.."
npm test
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
# Without 404.html, Cloudflare would answer every unknown address with the home page.
cp -R index.html 404.html favicon.ico _redirects _headers install.sh install.ps1 styles.css home.css download.css \
    site.webmanifest robots.txt sitemap.xml assets src download \
    timeline agents looks sound captions animate export \
    privacy terms contact legal.css "$out/"
find "$out" -name .DS_Store -delete
npx --yes wrangler@4 pages deploy "$out" --project-name kinevo-app --branch main
