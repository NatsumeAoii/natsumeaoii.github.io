// Refresh hub "Last Update" dates from each linked repo's latest commit,
// re-sort demo cards newest-first, and bump the hero "Updated" month.
// Run weekly by .github/workflows/update-dates.yml (or manually:
//   node scripts/update-dates.mjs). Exits non-zero if the markup is unexpected.
import { readFile, writeFile } from 'node:fs/promises';

const OWNER = 'NatsumeAoii';
const htmlPath = new URL('../index.html', import.meta.url);

const DEMOS = [
  { repo: 'bensin-api', url: 'https://natsumeaoii.github.io/bensin-api/' },
  { repo: 'Better-IGRS', url: 'https://natsumeaoii.github.io/Better-IGRS/' },
  { repo: 'dnd5e-quickref', url: 'https://natsumeaoii.github.io/dnd5e-quickref/' },
  { repo: 'Hardware-Tester', url: 'https://natsumeaoii.github.io/Hardware-Tester/' },
  { repo: 'Aetheris-CharGen', url: 'https://natsumeaoii.github.io/Aetheris-CharGen/' },
  { repo: 'surl', url: 'https://natsumeaoii.github.io/surl/' },
];
const FEATURES = [
  {
    repo: 'portfolio',
    re: /(<a class="feature[^>]*href="https:\/\/natsumeaoii\.github\.io\/portfolio\/">[\s\S]*?<time class="updated" datetime=")(\d{4}-\d{2}-\d{2})(">Last Update : )(\d{4}-\d{2}-\d{2})/,
  },
  {
    repo: 'NatsumeAoii',
    re: /(<a class="row-card[^>]*href="https:\/\/github\.com\/NatsumeAoii">[\s\S]*?<time class="updated" datetime=")(\d{4}-\d{2}-\d{2})(">Last Update : )(\d{4}-\d{2}-\d{2})/,
  },
];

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

const dates = new Map();
for (const { repo } of [...FEATURES, ...DEMOS]) {
  dates.set(repo, await latestCommitDate(repo));
  console.log(`${repo}: ${dates.get(repo)}`);
}

let html = await readFile(htmlPath, 'utf8');
const original = html;

// Feature cards: update the <time> date in place.
for (const { repo, re } of FEATURES) {
  const date = dates.get(repo);
  let replaced = false;
  html = html.replace(re, (_match, pre, _oldAttr, label) => {
    replaced = true;
    return `${pre}${date}${label}${date}`;
  });
  if (!replaced) throw new Error(`${repo}: feature card date not found — markup changed?`);
}

// Demo cards: split the grid into blocks, refresh dates, sort newest-first.
const gridStart = html.indexOf('<div class="grid">');
const gridEndMarker = '\n        </div>\n      </main>';
const gridEnd = html.indexOf(gridEndMarker, gridStart);
if (gridStart < 0 || gridEnd < 0) throw new Error('demo grid markers not found — markup changed?');

const segmentStart = gridStart + '<div class="grid">'.length;
const segment = html.slice(segmentStart, gridEnd);
const starts = [...segment.matchAll(/(?=<div class="card rise")/g)].map((m) => m.index);
if (starts.length !== DEMOS.length) {
  throw new Error(`expected ${DEMOS.length} demo cards, found ${starts.length} — markup changed?`);
}
const head = segment.slice(0, starts[0]);
const blocks = starts.map((s, i) => {
  const block = segment.slice(s, starts[i + 1] ?? segment.length);
  const entry = DEMOS.find((d) => block.includes(`class="demo-link" href="${d.url}"`));
  if (!entry) throw new Error(`demo card ${i + 1}: no known demo-link — markup changed?`);
  const date = dates.get(entry.repo);
  const updated = block.replace(
    /(<time class="updated" datetime=")\d{4}-\d{2}-\d{2}(">Last Update : )\d{4}-\d{2}-\d{2}/,
    `$1${date}$2${date}`,
  );
  if (updated === block && !block.includes(`datetime="${date}"`)) {
    throw new Error(`${entry.repo}: date element not updated — markup changed?`);
  }
  return { date, block: updated };
});
blocks.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)); // stable: ties keep prior order
const renumbered = blocks.map(({ block }, i) =>
  block.replace(/\d{2} — Live demo/, `${String(i + 3).padStart(2, '0')} — Live demo`),
);
html = html.slice(0, segmentStart) + head + renumbered.join('') + html.slice(gridEnd);

// Hero meta: "Updated Dec 2026" from the newest date.
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const newest = [...dates.values()].sort().at(-1);
const heroLabel = `Updated <strong>${MONTHS[Number(newest.slice(5, 7)) - 1]} ${newest.slice(0, 4)}</strong>`;
if (!/Updated <strong>[A-Z][a-z]{2} \d{4}<\/strong>/.test(html)) {
  throw new Error('hero "Updated" label not found — markup changed?');
}
html = html.replace(/Updated <strong>[A-Z][a-z]{2} \d{4}<\/strong>/, heroLabel);

if (html !== original) {
  await writeFile(htmlPath, html);
  console.log('index.html updated');
} else {
  console.log('index.html already current');
}
