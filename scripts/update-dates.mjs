// Refresh "Last Update" dates in src/data/sites.json from each linked repo's
// latest commit, and keep demos sorted newest-first in the data file.
// (The page also sorts at build time, so order is correct even mid-flight.)
// Run weekly by .github/workflows/update-dates.yml, or manually:
//   node scripts/update-dates.mjs
import { readFile, writeFile } from 'node:fs/promises';

const OWNER = 'NatsumeAoii';
const dataPath = new URL('../src/data/sites.json', import.meta.url);

async function latestCommitDate(repo) {
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'hub-date-updater' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(`https://api.github.com/repos/${OWNER}/${repo}/commits?per_page=1`, { headers });
  if (!res.ok) throw new Error(`${repo}: GitHub API ${res.status} ${res.statusText}`);
  const [latest] = await res.json();
  const date = latest?.commit?.committer?.date ?? latest?.commit?.author?.date;
  if (!date) throw new Error(`${repo}: no commit date in API response`);
  return date.slice(0, 10); // YYYY-MM-DD (UTC)
}

const raw = await readFile(dataPath, 'utf8');
const data = JSON.parse(raw);

for (const entry of [...data.features, ...data.demos]) {
  entry.lastUpdate = await latestCommitDate(entry.repo);
  console.log(`${entry.repo}: ${entry.lastUpdate}`);
}
data.demos.sort((a, b) => b.lastUpdate.localeCompare(a.lastUpdate));

const pretty = `${JSON.stringify(data, null, 2)}\n`;
if (pretty !== raw) {
  await writeFile(dataPath, pretty);
  console.log('sites.json updated');
} else {
  console.log('sites.json already current');
}
