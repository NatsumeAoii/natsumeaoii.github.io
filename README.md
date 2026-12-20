# natsumeaoii.github.io

Personal hub site for Wardana Dwi Mulia (NatsumeAoii). It is a static Astro site that links to the portfolio, GitHub profile, and six live project demos. Demo/project dates come from `src/data/sites.json` (refreshed by a scheduled workflow).

- Live site: <https://natsumeaoii.github.io/>
- Portfolio: <https://natsumeaoii.github.io/portfolio/>

## What this project is

This repository builds a static hub page (no SSR, no adapter). The page includes:
- Portfolio and GitHub feature links
- Demo cards sorted newest-first by `lastUpdate`
- A Jakarta clock widget
- A Jakarta weather widget that averages multiple public sources client-side
- Selectable canvas backgrounds and a light/dark theme toggle

## Tech stack

- Astro 7 (static output)
- TypeScript
- Vanilla browser scripts for theme/background/widgets
- GitHub Actions for deploy and scheduled date refresh

## Quick start

```bash
npm install
npm run dev
```

Astro dev server URL is printed by the CLI (Astro default is typically `http://localhost:4321` when available). [UNVERIFIED exact URL in this environment]

## Scripts

| Command | Purpose | Source |
|---|---|---|
| `npm run dev` | Start Astro dev server | `package.json` |
| `npm run build` | Build static site to `dist/` | `package.json` |
| `npm run preview` | Preview built site | `package.json` |

No lint/test scripts are defined in `package.json`.

## Configuration and data

- No `.env` file is required by the checked-in code.
- Site URL is configured in `astro.config.mjs` (`https://natsumeaoii.github.io`).
- Main content/data: `src/data/sites.json`.
- `lastUpdate` values are maintained by `scripts/update-dates.mjs` / `.github/workflows/update-dates.yml`; avoid manual edits unless intentionally correcting data.

## Project structure

```text
.
├── .github/workflows/
│   ├── deploy.yml          # Build and publish dist/ to gh-pages
│   └── update-dates.yml    # Refresh sites.json dates weekly, commit, redeploy if changed
├── public/                 # Static assets (e.g. favicon.svg)
├── scripts/
│   └── update-dates.mjs    # Updates lastUpdate dates from GitHub API
├── src/
│   ├── background/engine.ts          # Canvas background effects
│   ├── components/BackgroundSettings.astro
│   ├── components/DemoCard.astro
│   ├── data/sites.json               # Feature/demo content and dates
│   ├── pages/index.astro             # Main page
│   └── widgets/clock.ts, weather.ts  # Jakarta clock/weather widgets
├── astro.config.mjs
└── package.json
```

## Editing content

1. Edit `src/data/sites.json` for titles/descriptions/URLs/images/repo names.
2. Keep `repo` values accurate (used by the date updater).
3. Run `npm run build` to validate the site builds.

## Deployment

- `deploy.yml`: on push to `main` (or manual dispatch), installs deps, builds, publishes `dist/` to `gh-pages`.
- `update-dates.yml`: weekly/manual; updates `src/data/sites.json` dates from latest commits via GitHub API, commits changes if needed, then builds and deploys.

Repository setting required outside this codebase: GitHub Pages must be configured to serve from the `gh-pages` branch (ASSUMED; not stored in repo).

## Troubleshooting

<details>
<summary><strong>Weather widget shows "Weather unavailable right now"?</strong></summary>

The widget fetches multiple third-party endpoints client-side (`Open-Meteo`, `wttr.in`, `MET Norway`). Network issues, rate limits, CORS/provider outages, or response shape changes can cause failures. The UI shows a Retry button.

</details>

<details>
<summary><strong>Dates/order look stale?</strong></summary>

`lastUpdate` values come from `src/data/sites.json`. They are refreshed by `.github/workflows/update-dates.yml` (weekly or manual). You can also run `node scripts/update-dates.mjs` locally with appropriate GitHub API access if needed. [UNVERIFIED local run in this pass]

</details>

## Q&A

<details>
<summary><strong>Where do I add a new demo card?</strong></summary>

Add an entry to the `demos` array in `src/data/sites.json` with `repo`, `title`, `description`, `demo`, `code`, `image`, and `lastUpdate`. The page sorts demos newest-first at build time.

</details>

<details>
<summary><strong>Where do background effects live?</strong></summary>

`src/background/engine.ts` defines the effect registry and canvas rendering. `src/components/BackgroundSettings.astro` renders the settings dialog and persists the selection in `localStorage` (`hub-background`).

</details>

<details>
<summary><strong>Does this project use a backend?</strong></summary>

No backend code is in this repository. It is a static Astro site. The weather widget calls public third-party APIs directly from the browser.

</details>

<details>
<summary><strong>Why does `update-dates.yml` deploy after committing?</strong></summary>

The workflow comments that pushes made with `GITHUB_TOKEN` do not trigger other workflows, so it builds and deploys in the same job when dates changed.

</details>

## License

MIT. See [LICENSE](./LICENSE).
