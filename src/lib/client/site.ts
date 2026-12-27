import type { GameInfo } from '../games';
import { gameHref } from '../html';
import { clearOldData } from '../store';
import { gamesReady } from './data';

const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector);
const $$ = <T extends HTMLElement>(selector: string) => [...document.querySelectorAll<T>(selector)];

clearOldData();

/* 外觀選單，只影響這一頁 */
const look = { mode: 'auto', style: document.documentElement.dataset.style ?? 'std' };
const menu = $('#menu')!;
const lookButton = $('#look')!;
const openMenu = (open: boolean) => {
  menu.hidden = !open;
  lookButton.setAttribute('aria-expanded', String(open));
};
const applyLook = () => {
  const { mode, style } = look;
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
  if (mode) look.mode = mode;
  if (style) look.style = style;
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
void gamesReady.then((list) => {
  games = list;
});
