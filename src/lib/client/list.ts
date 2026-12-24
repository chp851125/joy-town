import { categoryName } from '../categories';
import { countTags, matches, pageNumbers, paginate, search, sortGames, tagGroups, type GameInfo, type Picked, type Sort, type TagGroup } from '../games';
import { card, escape } from '../html';
import { favorites } from '../store';
import { gamesReady } from './data';

/** 列表頁的搜尋、標籤篩選、排序和分頁。狀態存在網址，重新整理或分享都還在。 */
const root = document.querySelector<HTMLElement>('#list')!;
const heading = root.querySelector('h1')!;
const tools = root.querySelector<HTMLElement>('[data-tools]')!;
const out = root.querySelector<HTMLElement>('[data-out]')!;
const input = document.querySelector<HTMLInputElement>('#q')!;
const [kind, slug = ''] = root.dataset.scope!.split(':');
const plainHeading = heading.textContent!;

const params = new URLSearchParams(location.search);
let query = kind === 'all' ? (params.get('q') ?? '').trim() : '';
let sort: Sort = params.get('sort') === 'name' ? 'name' : 'new';
let page = Number(params.get('page')) || 1;
const picked: Picked = {};
for (const group of tagGroups) {
  const tags = params.getAll(group);
  if (tags.length) picked[group] = tags;
}
let more = Boolean(picked['操作'] || picked['時間']);
let games: GameInfo[] = [];

const scoped = () => {
  if (kind === 'favorites') {
    const ids = favorites.all();
    return games.filter((x) => ids.includes(x.id));
  }
  if (kind === 'category') return games.filter((x) => x.categories.includes(slug));
  if (kind === 'series') return games.filter((x) => x.series === slug);
  return search(games, query);
};
const pageSize = () => {
  if (innerWidth <= 600) return 12;
  return Math.max(3, Math.floor((root.clientWidth + 16) / 184)) * 4;
};
const saveUrl = () => {
  const next = new URLSearchParams();
  if (query) next.set('q', query);
  for (const group of tagGroups) for (const tag of picked[group] ?? []) next.append(group, tag);
  if (sort !== 'new') next.set('sort', sort);
  if (page > 1) next.set('page', String(page));
  history.replaceState(null, '', location.pathname + (next.size ? `?${next}` : ''));
};

const tagLine = (base: GameInfo[], group: TagGroup) => {
  const tags = countTags(base, picked, group).filter(([tag]) => !(kind === 'category' && group === '類型' && tag === categoryName(slug)));
  if (!tags.length) return '';
  const buttons = tags.map(
    ([tag, count]) =>
      `<button class="tag" type="button" data-group="${group}" data-tag="${escape(tag)}" aria-pressed="${picked[group]?.includes(tag) ?? false}">${escape(tag)}<small>${count}</small></button>`,
  );
  return `<div class="tags" role="group" aria-label="${group}"><b>${group}</b>${buttons.join('')}</div>`;
};

const draw = () => {
  const base = scoped();
  const found = sortGames(base.filter((x) => matches(x, picked)), sort);
  const view = paginate(found, page, pageSize());
  page = view.page;
  const pickedCount = tagGroups.reduce((sum, group) => sum + (picked[group]?.length ?? 0), 0);
  heading.textContent = query ? `「${query}」的搜尋結果` : plainHeading;

  tools.innerHTML = base.length
    ? `<div class="filt">${tagLine(base, '類型')}${more ? tagLine(base, '操作') + tagLine(base, '時間') : ''}</div>
       <div class="bar2"><button type="button" data-do="more" aria-expanded="${more}">${more ? '收起篩選' : '更多篩選'}</button>
       <select aria-label="排序"><option value="new">最新上架</option><option value="name"${sort === 'name' ? ' selected' : ''}>依名稱</option></select>
       ${pickedCount ? `<button class="clr" type="button" data-do="clear">清除 ${pickedCount} 個標籤</button>` : ''}
       <p>找到 ${found.length} 款${view.pages > 1 ? `，第 ${page}／${view.pages} 頁` : ''}</p></div>`
    : '';

  const favs = favorites.all();
  const empty = base.length ? '沒有同時符合這些標籤的遊戲，拿掉一個標籤試試。' : query ? '找不到這款遊戲，換個關鍵字試試。' : root.dataset.empty!;
  const button = (to: number, label: string, current = false) =>
    `<button type="button" data-page="${to}"${current ? ' aria-current="page"' : ''} aria-label="${label === String(to) ? `第 ${to} 頁` : label}">${label}</button>`;
  out.innerHTML = found.length
    ? `<ul class="grid">${view.items.map((x) => card(x, favs.includes(x.id))).join('')}</ul>` +
      (view.pages > 1
        ? `<nav class="pg" aria-label="分頁">${page > 1 ? button(page - 1, '上一頁') : ''}${pageNumbers(page, view.pages)
            .map((x) => (x ? button(x, String(x), x === page) : '<span>…</span>'))
            .join('')}${page < view.pages ? button(page + 1, '下一頁') : ''}</nav>`
        : '')
    : `<div class="none">${empty}</div>`;
  saveUrl();
};

root.addEventListener('click', (event) => {
  const button = (event.target as Element).closest('button');
  if (!button || button.dataset.fav) return;
  const { group, tag, page: to } = button.dataset;
  if (group && tag) {
    const list = picked[group as TagGroup] ?? [];
    picked[group as TagGroup] = list.includes(tag) ? list.filter((x) => x !== tag) : [...list, tag];
    page = 1;
    draw();
    /* 重畫後把焦點還給同一個標籤，鍵盤操作才不會跳掉 */
    [...tools.querySelectorAll<HTMLElement>('[data-tag]')].find((x) => x.dataset.tag === tag)?.focus();
  } else if (button.dataset.do === 'more') {
    more = !more;
    draw();
    tools.querySelector<HTMLElement>('[data-do=more]')?.focus();
  } else if (button.dataset.do === 'clear') {
    for (const x of tagGroups) delete picked[x];
    page = 1;
    draw();
    tools.querySelector<HTMLElement>('[data-do=more]')?.focus();
  } else if (to) {
    page = Number(to);
    draw();
    scrollTo(0, 0);
  }
});
root.addEventListener('change', (event) => {
  if (!(event.target instanceof HTMLSelectElement)) return;
  sort = event.target.value as Sort;
  draw();
  tools.querySelector('select')?.focus();
});
/* 在「全部遊戲」邊打字邊出結果；其他頁按 Enter 會帶到這裡 */
if (kind === 'all') {
  input.value = query;
  input.addEventListener('input', () => {
    query = input.value.trim();
    page = 1;
    draw();
  });
  input.form!.addEventListener('submit', (event) => event.preventDefault());
}
document.addEventListener('favorites', () => {
  if (kind === 'favorites') draw();
});
let width = innerWidth;
addEventListener('resize', () => {
  if (innerWidth !== width) {
    width = innerWidth;
    draw();
  }
});
void gamesReady.then((list) => {
  if (!list.length) return;
  games = list;
  draw();
});
