# natsumeaoii.github.io

Hub for NatsumeAoii's sites — an [Astro](https://astro.new) static site
(no framework JS shipped) linking the portfolio and live project demos,
sorted by last update.

- Content lives in `src/data/sites.json`; demo cards render from it
  (`src/components/DemoCard.astro`) and are sorted newest-first at build time.
- Fonts and project screenshots are served from the portfolio project site
  on the same domain (`/portfolio/fonts/…`, `/portfolio/projects/…`).
- Deploys via GitHub Actions (`.github/workflows/deploy.yml`): builds Astro
  and publishes `dist/` to the `gh-pages` branch, which GitHub Pages serves.
- Last-update dates refresh weekly via Actions
  (`.github/workflows/update-dates.yml` runs `scripts/update-dates.mjs`,
  which reads each linked repo's latest commit, updates `sites.json`,
  commits any change, and redeploys).

The portfolio itself lives in the `portfolio` repo.

## Development

```bash
npm install
npm run dev      # astro dev
npm run build    # astro build -> dist/
npm run preview
```
