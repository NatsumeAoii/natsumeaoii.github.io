# Architecture Overview (natsumegithubio)

## Runtime model
- Static Astro site (`output` static by default; no adapter configured).
- Single page: `src/pages/index.astro`.
- Small client-side scripts for theme toggle, background engine, clock, and weather.

## Data flow
- `src/data/sites.json` provides `features` and `demos`.
- `index.astro` reads JSON at build time, sorts demos newest-first, computes footer "Updated" label from newest date.
- `DemoCard.astro` renders each demo entry.

## Client-side behavior
- Inline theme script sets `data-theme` before paint (localStorage or OS preference).
- `BackgroundSettings.astro` stores selected background in `localStorage` and dispatches `hub:background` events.
- `background/engine.ts` renders the selected canvas effect (static frame or animation depending on effect/reduced-motion).
- `widgets/clock.ts` renders a live Asia/Jakarta clock.
- `widgets/weather.ts` fetches Jakarta weather from multiple public APIs in parallel and renders an average.

## Automation
- `deploy.yml` builds and publishes `dist/` to `gh-pages`.
- `update-dates.yml` refreshes `sites.json` dates from GitHub commits, commits changes, and deploys when changed.
