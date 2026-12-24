import type { GameInfo } from '../games';
import { card, gameHref } from '../html';
import { clearOldBest, favorites, look, recent } from '../store';
import { gamesReady } from './data';

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector);
const $$ = <T extends HTMLElement>(selector: string) => [...document.querySelectorAll<T>(selector)];

clearOldBest();

/* 收藏 */
export const syncFavorites = () => {
  const ids = favorites.all();
  for (const button of $$('[data-fav]')) button.setAttribute('aria-pressed', String(ids.includes(button.dataset.fav!)));
  const count = $('[data-fav-count]');
  if (count) count.textContent = String(ids.length);
};
document.addEventListener('click', (event) => {
  const button = (event.target as Element).closest<HTMLElement>('[data-fav]');
  if (!button) return;
  favorites.toggle(button.dataset.fav!);
  syncFavorites();
  document.dispatchEvent(new Event('favorites'));
});
syncFavorites();

/* 外觀選單 */
const menu = $('#menu')!;
const lookButton = $('#look')!;
const openMenu = (open: boolean) => {
  menu.hidden = !open;
  lookButton.setAttribute('aria-expanded', String(open));
};
const applyLook = () => {
  const { mode, style } = look.get();
  const root = document.documentElement;
  root.dataset.style = style;
  if (mode === 'auto') delete root.dataset.mode;
  else root.dataset.mode = mode;
  for (const x of $$('#menu [data-mode]')) x.setAttribute('aria-pressed', String(x.dataset.mode === mode));
  for (const x of $$('#menu [data-style]')) x.setAttribute('aria-pressed', String(x.dataset.style === style));
};
lookButton.addEventListener('click', () => openMenu(Boolean(menu.hidden)));
menu.addEventListener('click', (event) => {
  const { mode, style } = (event.target as Element).closest('button')?.dataset ?? {};
  if (mode) look.set({ ...look.get(), mode });
  if (style) look.set({ ...look.get(), style });
  applyLook();
});
document.addEventListener('click', (event) => {
  if (!(event.target as Element).closest('.look')) openMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !menu.hidden) {
    openMenu(false);
    lookButton.focus();
  }
});
applyLook();

/* 首頁每一排只留一列，放不下的藏起來；手機可以左右滑，所以全部留著 */
const fitRows = () => {
  for (const grid of $$('[data-one-row]')) {
    const mobile = innerWidth <= 600;
    const columns = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
    [...grid.children].forEach((x, i) => ((x as HTMLElement).hidden = !mobile && i >= columns));
  }
};
addEventListener('resize', fitRows);
fitRows();

/* 需要遊戲清單的功能 */
let games: GameInfo[] = [];
for (const button of $$('[data-random]'))
  button.addEventListener('click', () => {
    const others = games.filter((x) => !location.pathname.includes(`/play/${x.id}/`));
    const game = others[Math.floor(Math.random() * others.length)];
    if (game) window.open(gameHref(game), '_blank', 'noopener');
  });
const showRecent = () => {
  const section = $('#recent');
  if (!section) return;
  const played = recent.all().flatMap((id) => games.find((x) => x.id === id) ?? []);
  section.hidden = !played.length;
  section.querySelector('ul')!.innerHTML = played.map((x) => card(x)).join('');
  syncFavorites();
  fitRows();
};
void gamesReady.then((list) => {
  games = list;
  showRecent();
});
/* 遊戲開在新分頁，切回來時更新 */
addEventListener('storage', () => {
  applyLook();
  syncFavorites();
  showRecent();
  document.dispatchEvent(new Event('favorites'));
});
