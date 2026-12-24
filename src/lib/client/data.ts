import type { GameInfo } from '../games';

/** 一頁只抓一次遊戲清單 */
export const gamesReady: Promise<GameInfo[]> = fetch(document.body.dataset.games!)
  .then((x) => (x.ok ? x.json() : []))
  .catch(() => []);
