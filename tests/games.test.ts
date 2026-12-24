import { describe, expect, it } from 'vitest';
import { countTags, matches, pageNumbers, paginate, search, sortGames, type GameInfo } from '../src/lib/games';

const make = (id: string, extra: Partial<GameInfo> = {}): GameInfo => ({
  id, title: id, description: '', categories: ['classic'], controls: ['鍵盤'], length: '3 分鐘內', added: '2026-01-01', ...extra,
});
const games = [
  make('接龍', { categories: ['windows', 'cards'], controls: ['滑鼠'], length: '慢慢玩', added: '2026-01-03' }),
  make('貪食蛇', { added: '2026-01-02' }),
  make('踩地雷', { categories: ['windows', 'puzzle'], controls: ['滑鼠'] }),
];
const names = (list: GameInfo[]) => list.map((x) => x.id);

describe('篩選', () => {
  it('一款遊戲可以同時屬於好幾個分類', () => {
    expect(names(games.filter((x) => matches(x, { 類型: ['撲克牌'] })))).toEqual(['接龍']);
    expect(names(games.filter((x) => matches(x, { 類型: ['復古 Windows'] })))).toEqual(['接龍', '踩地雷']);
  });
  it('同一組任一符合，不同組要同時符合', () => {
    expect(names(games.filter((x) => matches(x, { 類型: ['撲克牌', '經典遊戲'] })))).toEqual(['接龍', '貪食蛇']);
    expect(names(games.filter((x) => matches(x, { 類型: ['撲克牌', '經典遊戲'], 操作: ['鍵盤'] })))).toEqual(['貪食蛇']);
  });
  it('數量不受同組已選的標籤影響，但會受其他組影響', () => {
    const counts = Object.fromEntries(countTags(games, { 類型: ['撲克牌'], 操作: ['滑鼠'] }, '類型'));
    expect(counts).toEqual({ 撲克牌: 1, '復古 Windows': 2, 益智解謎: 1 });
  });
  it('已選的標籤變成 0 款時還是要列出來，才能取消', () => {
    expect(countTags(games, { 類型: ['撲克牌'], 操作: ['鍵盤'] }, '類型')).toContainEqual(['撲克牌', 0]);
  });
});

describe('搜尋、排序、分頁', () => {
  it('可以用名稱或分類搜尋，多個字要同時符合', () => {
    expect(names(search(games, '貪食'))).toEqual(['貪食蛇']);
    expect(names(search(games, 'windows 解謎'))).toEqual(['踩地雷']);
    expect(search(games, '')).toHaveLength(3);
  });
  it('新的在前面', () => expect(names(sortGames(games, 'new'))).toEqual(['接龍', '貪食蛇', '踩地雷']));
  it('頁碼超出範圍時會收回來', () => {
    expect(paginate([1, 2, 3, 4, 5], 9, 2)).toEqual({ items: [5], page: 3, pages: 3 });
    expect(paginate([], 1, 2)).toEqual({ items: [], page: 1, pages: 1 });
  });
  it('頁碼中間用省略號', () => {
    expect(pageNumbers(1, 8)).toEqual([1, 2, 0, 8]);
    expect(pageNumbers(5, 8)).toEqual([1, 0, 4, 5, 6, 0, 8]);
    expect(pageNumbers(1, 1)).toEqual([1]);
  });
});
