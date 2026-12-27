import { readdirSync } from 'node:fs';
import { defineConfig } from 'astro/config';

/* 麻糬系列換成空空，舊網址照樣能用 */
const kongkong = readdirSync(new URL('./src/games', import.meta.url)).filter((id) => id.startsWith('kongkong-'));

export default defineConfig({
  site: 'https://chp851125.github.io',
  base: '/joy-town',
  trailingSlash: 'always',
  /* 改過網址的遊戲 */
  redirects: {
    /* 收藏拿掉了 */
    '/favorites': '/joy-town/all/',
    /* 噗通不再是系列，只剩澡堂一款 */
    '/series/plop': '/joy-town/play/bathhouse/',
    '/series/mochi': '/joy-town/series/kongkong/',
    ...Object.fromEntries(
      [
        ['mochi-climb', 'stairs-up'],
        ['mochi-stairs', 'stairs-down'],
        ['mochi-table-tennis', 'table-tennis'],
        ['plop-glide', 'kongkong-glide'],
        ...kongkong.map((id) => [id.replace('kongkong-', 'mochi-'), id]),
      ].map(([from, to]) => [`/play/${from}`, `/joy-town/play/${to}/`]),
    ),
  },
});
