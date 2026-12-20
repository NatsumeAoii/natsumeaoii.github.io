# Troubleshooting (natsumegithubio)

## Build fails
Run:
```bash
npm run build
```
This project has no separate lint/test scripts configured; build is the main automated check in repo scripts.

## Weather card shows unavailable
**Cause:** Client-side requests to public weather providers failed or returned unusable data.
**Fix:** Click Retry. If it persists, inspect browser network/CORS/rate-limit/provider status. Source logic: `src/widgets/weather.ts`.

## Background setting does not persist
**Cause:** Browser storage unavailable/blocked.
**Fix:** The code falls back safely, but persistence requires `localStorage` access (`hub-background`, `hub-theme`).

## Dates did not update after deploy
**Cause:** `update-dates.yml` only commits/deploys when `src/data/sites.json` changes.
**Fix:** Run the workflow manually (`workflow_dispatch`) and check job logs. Also confirm `GITHUB_TOKEN` permissions/repo settings allow workflow push.
