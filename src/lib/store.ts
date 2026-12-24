/** 存在玩家瀏覽器裡的資料。無痕模式等情況存不了時，遊戲還是要能玩。 */
const read = <T>(key: string, fallback: T): T => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback;
  } catch {
    return fallback;
  }
};
const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* 存不了就算了 */
  }
};
/** 麻糬系列換成空空以前存的收藏和最近玩過，換成新的名字 */
const renamed = (id: string) => id.replace(/^mochi-/, 'kongkong-');
const readIds = (key: string) => {
  const value = read<unknown>(key, []);
  return Array.isArray(value) ? [...new Set(value.filter((x): x is string => typeof x === 'string').map(renamed))] : [];
};

export const favorites = {
  all: () => readIds('joytown-fav'),
  toggle(id: string) {
    const list = readIds('joytown-fav');
    const on = !list.includes(id);
    write('joytown-fav', on ? [id, ...list] : list.filter((x) => x !== id));
    return on;
  },
};
export const recent = {
  all: () => readIds('joytown-recent'),
  add: (id: string) => write('joytown-recent', [id, ...readIds('joytown-recent').filter((x) => x !== id)].slice(0, 12)),
};
export const best = {
  get(id: string) {
    /* 換名字以前的最高分也算 */
    const scores = [id, id.replace(/^kongkong-/, 'mochi-')].map((x) => read<unknown>(`joytown-best-${x}`, 0));
    return Math.max(...scores.map((x) => (typeof x === 'number' ? x : 0)));
  },
  set: (id: string, score: number) => write(`joytown-best-${id}`, score),
};
export const muted = {
  get: () => read<unknown>('joytown-muted', false) === true,
  set: (value: boolean) => write('joytown-muted', value),
};
export const look = {
  get: () => ({ mode: 'auto', style: 'std', ...read<{ mode?: string; style?: string }>('joytown-look', {}) }),
  set: (value: { mode: string; style: string }) => write('joytown-look', value),
};
/** 要玩很久的遊戲用來存進度。讀出來的東西要自己檢查格式。 */
export const progress = {
  get: (id: string) => read<unknown>(`joytown-save-${id}`, undefined),
  set: (id: string, value: unknown) => write(`joytown-save-${id}`, value),
};
