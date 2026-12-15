import { defineConfig } from 'astro/config';

// Static output only: no adapter, no SSR. Fonts/screenshots are served from
// the portfolio project site on the same domain (/portfolio/...).
export default defineConfig({
  site: 'https://natsumeaoii.github.io',
});
