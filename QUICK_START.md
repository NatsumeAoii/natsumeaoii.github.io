# Quick Start (natsumegithubio)

## Prerequisites
- Node.js `>=18` (`package.json` engines)
- npm (`package-lock.json` present)

## Run locally

```bash
npm install
npm run dev
```

Use the local URL printed by Astro.

## Build and preview

```bash
npm run build
npm run preview
```

## Update content
- Edit `src/data/sites.json` for hub entries.
- Keep `lastUpdate` fields in ISO `YYYY-MM-DD` format.
- Prefer letting `.github/workflows/update-dates.yml` refresh dates automatically.
