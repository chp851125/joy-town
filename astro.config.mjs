import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://chp851125.github.io',
  base: '/joy-town',
  trailingSlash: 'always',
  /* 改過網址的遊戲 */
  redirects: Object.fromEntries(
    [['mochi-climb', 'stairs-up'], ['mochi-stairs', 'stairs-down'], ['mochi-table-tennis', 'table-tennis'], ['plop-glide', 'mochi-glide']].map(([from, to]) => [`/play/${from}`, `/joy-town/play/${to}/`]),
  ),
});
