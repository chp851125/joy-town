import { categoryName } from './categories';
import type { GameInfo } from './games';

/** 站內路徑，會自動加上 GitHub Pages 的 /joy-town 前綴 */
export const link = (path = '') => `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${path}`;

export const escape = (text: string) =>
  text.replace(/[&<>"']/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[x]!);

export const icon = (d: string) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
export const icons = {
  home: 'M3 11l9-8 9 8v10h-6v-6H9v6H3Z',
  all: 'M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h6v6h-6Z',
  heart: 'M12 20S4 15 4 9a4 4 0 0 1 8-1a4 4 0 0 1 8 1c0 6-8 11-8 11Z',
  play: 'M8 5v14l11-7Z',
  shuffle: 'M3 7h4l10 10h4M3 17h4l3-3M14 10l3-3h4M18 4l3 3-3 3M18 14l3 3-3 3',
  search: 'M4 11a7 7 0 1 0 14 0a7 7 0 1 0-14 0M16 16l5 5',
  palette: 'M12 3a9 9 0 1 0 0 18c2 0 2-1 1.5-2.5S14 16 16 16h2a3 3 0 0 0 3-3c0-6-4-10-9-10ZM7.5 12h.1M10 7.5h.1M15 7.5h.1',
  pause: 'M8 5v14M16 5v14',
  sound: 'M4 9v6h4l5 4V5L8 9ZM17 9a4 4 0 0 1 0 6',
  turn: 'M8 3h8v10H8ZM4 12v6a3 3 0 0 0 3 3h9M13 18l3 3-3 3',
  mute: 'M4 9v6h4l5 4V5L8 9ZM17 10l4 4M21 10l-4 4',
};

export const gameHref = (game: GameInfo) => game.url ?? link(`play/${game.id}/`);
export const thumbSrc = (game: GameInfo) => link(game.image ?? `thumbs/${game.id}.svg`);

export const favButton = (game: GameInfo, on = false) =>
  `<button class="fav" type="button" data-fav="${escape(game.id)}" aria-pressed="${on}" aria-label="收藏${escape(game.title)}"><span>${icon(icons.heart)}</span></button>`;

/** 遊戲卡片。Astro 頁面和瀏覽器裡的篩選都用這一份，畫面才會一致。 */
export const card = (game: GameInfo, fav = false) =>
  `<li class="card"><a class="go" href="${escape(gameHref(game))}" target="_blank" rel="noopener"><span class="im"><img src="${escape(thumbSrc(game))}" alt="" width="160" height="120" loading="lazy"><span class="play"><i>${icon(icons.play)}</i></span></span><span class="nm">${escape(game.title)}<small>${escape(game.categories.map(categoryName).join('、'))}</small></span></a>${favButton(game, fav)}</li>`;
