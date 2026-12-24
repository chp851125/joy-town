import { categoryName } from './categories';

/** 列表頁、搜尋和卡片共用的遊戲資料，也是 games.json 的內容 */
export interface GameInfo {
  id: string;
  title: string;
  /** 只用來搜尋的其他叫法 */
  aliases?: string[];
  description: string;
  categories: string[];
  controls: string[];
  length: string;
  series?: string;
  /** YYYY-MM-DD */
  added: string;
  /** 站外遊戲的網址；沒有就是站內遊戲 */
  url?: string;
  image?: string;
}

export const tagGroups = ['類型', '操作', '時間'] as const;
export type TagGroup = (typeof tagGroups)[number];

/** 遊戲在某個標籤群組裡有哪些標籤 */
export const tagsOf = (game: GameInfo, group: TagGroup): string[] =>
  group === '類型' ? game.categories.map(categoryName) : group === '操作' ? game.controls : [game.length];

export type Picked = Partial<Record<TagGroup, string[]>>;

/** 同一組標籤符合任一個就算，不同組要同時符合 */
export const matches = (game: GameInfo, picked: Picked, skip?: TagGroup) =>
  tagGroups.every((group) => {
    const want = picked[group] ?? [];
    return group === skip || !want.length || want.some((tag) => tagsOf(game, group).includes(tag));
  });

/** 每個標籤按下去會剩幾款（不受同組已選標籤影響） */
export const countTags = (games: GameInfo[], picked: Picked, group: TagGroup): [string, number][] => {
  const counts = new Map<string, number>();
  for (const tag of picked[group] ?? []) counts.set(tag, 0);
  for (const game of games)
    if (matches(game, picked, group)) for (const tag of tagsOf(game, group)) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts];
};

export const search = (games: GameInfo[], query: string) => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return games.filter((game) => {
    const text = [game.title, ...(game.aliases ?? []), game.description, ...tagGroups.flatMap((group) => tagsOf(game, group))].join(' ').toLowerCase();
    return words.every((word) => text.includes(word));
  });
};

export type Sort = 'new' | 'name';
export const sortGames = (games: GameInfo[], sort: Sort) =>
  [...games].sort((a, b) => {
    const byName = a.title.localeCompare(b.title, 'zh-Hant');
    return sort === 'name' ? byName : b.added.localeCompare(a.added) || byName;
  });

export const paginate = <T>(items: T[], page: number, size: number) => {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(Math.max(1, page), pages);
  return { items: items.slice((current - 1) * size, current * size), page: current, pages };
};

/** 分頁按鈕要顯示的頁碼，0 代表省略號 */
export const pageNumbers = (page: number, pages: number) => {
  const shown = [...new Set([1, page - 1, page, page + 1, pages])].filter((x) => x >= 1 && x <= pages).sort((a, b) => a - b);
  return shown.flatMap((x, i) => (i && x - shown[i - 1]! > 1 ? [0, x] : [x]));
};
