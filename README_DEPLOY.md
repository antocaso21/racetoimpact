# Race to Impact — deployment package

Upload the **contents of this folder** to the root of the GitHub repository used by GitHub Pages. Do not upload the containing folder as an extra level.

## Clean URLs

- `/racetoimpact/` — overview
- `/racetoimpact/how-to-play/` — game rules
- `/racetoimpact/team/` — team configuration and logo
- `/racetoimpact/strategy/` — season map
- `/racetoimpact/strategy/case-01/` through `/case-20/` — direct URLs for every case
- `/racetoimpact/report/` — live strategy report and PDF print view
- `/racetoimpact/intelligence/` — all official benchmark sources
- `/racetoimpact/about/` — methodology, privacy and credits

GitHub Pages resolves each folder's `index.html`, so the URLs remain clean without a framework or server rewrite.

## Publishing

1. Back up the current repository.
2. Replace the old monolithic `index.html` with this package.
3. Commit and push all folders and files.
4. In repository settings, keep GitHub Pages pointed to the repository root (or `/docs` only if you place the package inside a `docs` folder).
5. After deployment, hard-refresh the site once. The included service worker then caches the game for offline use.

## Important

The canonical URLs, sitemap and social metadata currently target:
`https://antocaso21.github.io/racetoimpact/`

Change those values if the repository name or domain changes.
