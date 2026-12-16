# natsumeaoii.github.io

[![Deploy](https://github.com/NatsumeAoii/natsumeaoii.github.io/actions/workflows/deploy.yml/badge.svg)](https://github.com/NatsumeAoii/natsumeaoii.github.io/actions/workflows/deploy.yml)
[![Astro](https://img.shields.io/badge/Astro-7.5.1-BC52EE?style=flat-square&logo=astro&logoColor=white)](https://astro.new)
[![Node](https://img.shields.io/badge/Node-%3E%3D18-339933?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org)
[![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)

This is my hub, live at <https://natsumeaoii.github.io/>.

I built it to put everything I publish in one place: my portfolio, my
GitHub profile, and six live project demos — ordered by each repo's latest
commit, newest first. I built it with [Astro](https://astro.new), so the
output is pure static HTML/CSS with a few small vanilla-JS behaviors
(theme, settings dialog, background canvas). No framework runtime ships
to the browser.

## Features

- **Content as data** — everything on the page comes from
  `src/data/sites.json`, which I maintain. Demo cards render from it and
  are sorted newest-first at build time, so the order always follows the
  dates.
- **10 selectable backgrounds** — I added a settings button (sliders icon,
  top-right) that opens a native `<dialog>` where you can pick an effect.
  It applies instantly and is remembered on your device (`localStorage`).
  Effects marked **A** in the list are animated; the rest are static:

  | Effect | Animated | Description |
  | --- | --- | --- |
  | Plus Trail *(default)* | A | Dots become pluses under your cursor and fade behind it |
  | Ledger | | Ruled notebook paper with a margin line |
  | Blueprint | | Graph-paper grid with heavier major lines |
  | Halftone | A | Print dots breathing in a slow wave |
  | Starfield | A | Twinkling stars, a few shaped like pluses |
  | Constellation | A | Drifting points, connected near your cursor |
  | Waves | A | Slow sine lines rolling across |
  | Rain | A | Fine diagonal rain |
  | Shapes | A | Drifting outlined geometry |
  | Aurora | A | Slow pools of accent-colored light |

- **Light/dark theme** — I follow your OS by default, with a toggle in the
  header. Your choice is remembered per device and applied before first
  paint (no flash). My tokens match the portfolio's "Salt & Cobalt" /
  "Graphite & Signal" palettes.
- **Jakarta widgets** — a live Jakarta clock and a weather card. I fetch
  weather from five free, no-key sources in parallel — Open-Meteo's ECMWF,
  ICON, and GFS models, wttr.in, and MET Norway — and show the average
  temperature, humidity, and wind across whichever responded, with each
  source's temperature listed underneath.
- **Self-updating dates** — I refresh the `Last Update :` dates weekly with
  a GitHub Action that reads each linked repo's latest commit (see
  [Workflows](#workflows)), so the ordering stays true without me
  remembering to update it.
- **Accessible by default** — native `<dialog>` (Esc and backdrop click
  close, focus returns to the button), visible focus rings, 44px targets,
  `prefers-reduced-motion` disables animated backgrounds and hover
  movement, and decorative screenshots are hidden from assistive tech.

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | [Astro](https://astro.new) 7.5 (static output, no adapter) |
| Language | TypeScript (components, engine, scripts) |
| Styling | Scoped CSS in components + global tokens in `src/pages/index.astro` |
| Backgrounds | Canvas 2D (`src/background/engine.ts`) |
| Fonts / screenshots | Self-hosted, served from my portfolio project site on the same domain (`/portfolio/fonts/…`, `/portfolio/projects/…`) |
| Weather data | Open-Meteo (ECMWF/ICON/GFS) + wttr.in + MET Norway (free, no key; averaged client-side) |
| CI/CD | GitHub Actions → `dist/` published to the `gh-pages` branch |
| Hosting | GitHub Pages (legacy branch deploy from `gh-pages`) |

I use Node `>=18` locally; CI runs Node 22.

## Quick start

```bash
git clone https://github.com/NatsumeAoii/natsumeaoii.github.io.git
cd natsumeaoii.github.io
npm ci            # or: npm install
npm run dev       # astro dev -> http://localhost:4321
npm run build     # astro build -> dist/
npm run preview   # serve the production build locally
```

## Project structure

```
.
├── .github/workflows/
│   ├── deploy.yml          # build Astro, publish dist/ to gh-pages
│   └── update-dates.yml    # weekly: refresh dates in sites.json and redeploy
├── public/
│   └── favicon.svg
├── scripts/
│   └── update-dates.mjs    # fetches latest-commit dates from the GitHub API
├── src/
│   ├── background/
│   │   └── engine.ts       # canvas engine: all 10 background effects
│   ├── components/
│   │   ├── BackgroundSettings.astro  # settings button + dialog
│   │   └── DemoCard.astro            # one live-demo card
│   ├── data/
│   │   └── sites.json      # all my content and lastUpdate dates
│   ├── pages/
│   │   └── index.astro     # the whole page (layout, tokens, theme script)
│   └── widgets/
│       ├── clock.ts        # live Asia/Jakarta clock
│       └── weather.ts      # multi-source weather fetching + averaging
├── astro.config.mjs
├── package.json
└── tsconfig.json
```

## Content: `src/data/sites.json`

I keep everything on the page in this one file. Two groups:

- `features` — my Portfolio card and GitHub row
  (`repo`, `title`, `description`, `url`, `code`, `cta`, `idx`, `lastUpdate`).
- `demos` — my six live demos
  (`repo`, `title`, `description`, `demo`, `code`, `image`, `lastUpdate`).

`repo` is the GitHub repo name (owner is always `NatsumeAoii`) and is what
my weekly updater queries. `lastUpdate` is an ISO date (`YYYY-MM-DD`) of
that repo's latest commit — **please don't edit these by hand**; my workflow
owns them. The "Updated" month in the footer is computed from the newest
date at build time.

To add a site of mine: append an entry to `demos` (image path follows the
pattern `/portfolio/projects/<name>.webp` — the screenshot itself lives in
my `portfolio` repo), set `lastUpdate` to today, and the next weekly run
will take over its maintenance.

## Backgrounds

I draw every effect with one canvas engine (`src/background/engine.ts`)
behind the content (`pointer-events: none`, redrawn on resize, theme
change, or selection change). Animated effects run a single
`requestAnimationFrame` loop; `Ledger` and `Blueprint` are static and draw
once; under `prefers-reduced-motion` every effect renders a single static
frame.

To add an effect of your own:

1. Add `{ id, label, hint, animated }` to `BACKGROUNDS` in `engine.ts`
   (`animated: true` if it moves on its own or reacts to the pointer — it
   gets the **A** badge in the settings list).
2. Add a `case` for it in the engine's draw switch.
3. Add a small preview icon for it in `BackgroundSettings.astro` (`ICONS`).
4. If it animates continuously, make sure `needsLoop()` returns `true` for it.

## Workflows

| Workflow | Trigger | What it does |
| --- | --- | --- |
| `deploy.yml` | Push to `main`, or manual dispatch | `npm ci` → `npm run build` → publish `dist/` to `gh-pages` (the branch GitHub Pages serves) |
| `update-dates.yml` | Mondays 03:00 UTC, or manual dispatch | Runs `scripts/update-dates.mjs` to refresh dates in `sites.json`; if anything changed, commits as `github-actions[bot]`, then builds and publishes in the same job |

One subtlety I hit while building this: pushes made with the workflow
`GITHUB_TOKEN` don't trigger other workflows, so `update-dates.yml` builds
and publishes itself instead of relying on `deploy.yml` reacting to its
commit.

## Deployment notes

- I serve the site from GitHub Pages as a **legacy branch deploy** from
  `gh-pages` at `/`. If it ever serves stale content, check that the source
  is still `gh-pages` and that the latest Pages build succeeded.
- My fonts and screenshots load from the **portfolio repo's** Pages site
  (`/portfolio/…` on the same domain). If I rename that repo or move its
  assets, I have to keep the paths here in sync.
- Every push to `main` redeploys my hub. The old pre-Astro `gh-pages`
  content is replaced wholesale (`force_orphan`) on each deploy.

## Accessibility

- I use a native `<dialog>` for settings: Esc/backdrop close, focus trapped
  by the browser, focus returns to the settings button on close.
- Every interactive element has a visible `:focus-visible` ring; demo cards
  show a whole-card ring via `:focus-within` because the title link
  stretches over the card.
- All interactive targets are at least 44×44px.
- Under `prefers-reduced-motion` I disable transitions and hover movement,
  and animated backgrounds render a single static frame.
- I keep contrast on the portfolio's tested token pairs in both themes.
  Effects with the **A** badge move; if motion bothers you, Ledger and
  Blueprint are completely still.

## Contributing

I welcome contributions — especially new background effects and content
fixes.

1. Fork the repo and clone your fork.
2. Create a branch from `main` (`git checkout -b your-change`).
3. Install and build to check your change:

   ```bash
   npm ci
   npm run build
   ```

4. Keep changes focused: one concern per pull request. For a new background
   effect, follow the steps in [Backgrounds](#backgrounds).
5. Don't hand-edit `lastUpdate` dates in `sites.json` — my weekly workflow
   maintains them. Do add new entries with a correct initial date.
6. Keep personal contact details out of the README and page content; link
   to my portfolio instead of duplicating private information.
7. Open the pull request against `main` with a short summary of what
   changed and why. CI (the deploy workflow build) must pass.

## License

MIT — see [LICENSE](LICENSE) for the full text.

## Related

- My portfolio: <https://natsumeaoii.github.io/portfolio/>
  (source: [`NatsumeAoii/portfolio`](https://github.com/NatsumeAoii/portfolio))
- My GitHub profile: <https://github.com/NatsumeAoii>
