# natsumeaoii.github.io

Hub for NatsumeAoii's sites — a single static `index.html` (inline CSS, no
build step) served from the root of the `main` branch by GitHub Pages.

It links to:

- **Portfolio** — <https://natsumeaoii.github.io/portfolio/>
- **Live demos** — Aetheris CharGen, Hardware Tester, Better IGRS, surl,
  Bensin API, and D&D 5e Quick Reference (each at
  `natsumeaoii.github.io/<repo>/`)
- **GitHub** — <https://github.com/NatsumeAoii>

The portfolio itself lives in the `portfolio` repo.

The "Last Update" dates refresh weekly via GitHub Actions
(`.github/workflows/update-dates.yml` runs `scripts/update-dates.mjs`, which
reads each linked repo's latest commit, rewrites the dates in `index.html`,
re-sorts the demo cards newest-first, and commits any change).
