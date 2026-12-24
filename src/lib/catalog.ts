import { getCollection } from 'astro:content';
import { alwaysShown, categories } from './categories';
import { sortGames, type GameInfo } from './games';

/** 只在建置時使用：讀出所有遊戲，新的在前面 */
export const allGames = async (): Promise<GameInfo[]> =>
  sortGames(
    (await getCollection('games')).map(({ id, data: { howTo: _, ...data } }) => ({ id, ...data })),
    'new',
  );

/** 有遊戲的分類才顯示 */
export const shownCategories = (games: GameInfo[]) =>
  categories
    .map((x) => ({ ...x, games: games.filter((g) => g.categories.includes(x.slug)) }))
    .filter((x) => x.games.length || alwaysShown.includes(x.slug));
