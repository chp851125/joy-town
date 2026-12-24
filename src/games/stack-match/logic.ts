import type { Cue } from '../../game-kit/quick';
import type { TrayRules } from '../../game-kit/tray';
import { pick, shuffle, type Random } from '../../game-kit/random';

/** 一層一層疊起來的牌，只能拿沒被壓住的。下面七格放滿就輸，三張一樣會消掉。 */
export const [TW, TH, SLOTS] = [50, 54, 7];
export interface Tile { x: number; y: number; layer: number; kind: number; state: 'board' | 'slot' | 'aside' | 'gone'; fly: number; fromX: number; fromY: number }
export interface State {
  score: number; over: boolean; level: number; tiles: Tile[]; slots: number[]; aside: number[]; tools: [number, number, number]; last: number; won: boolean; rest: number; streak: number; since: number;
}
export const LEVELS = [{ count: 27, kinds: 5, layers: 3 }, { count: 60, kinds: 9, layers: 5 }, { count: 99, kinds: 12, layers: 7 }, { count: 126, kinds: 14, layers: 9 }];
const over = (a: Tile, b: Tile) => b.layer > a.layer && Math.abs(a.x - b.x) < TW - 4 && Math.abs(a.y - b.y) < TH - 4;
export const open = (tiles: Tile[], i: number) => tiles[i]!.state === 'board' && !tiles.some((b) => b.state === 'board' && over(tiles[i]!, b));
/** 先排位置，再倒著決定圖案：每次挑三張拿得到的放一樣的圖，所以一定有解 */
export const build = (level: number, random: Random): Tile[] => {
  const { count, kinds, layers } = LEVELS[level]!;
  const spots: Tile[] = [];
  for (let layer = 0; layer < layers; layer++) {
    const need = Math.ceil((count - spots.length) / (layers - layer));
    const cells: [number, number][] = [];
    /* 每一層錯開半格，才會互相壓到 */
    const [ox, oy] = [layer % 2 ? 0.5 : 0, Math.floor(layer / 2) % 2 ? 0.5 : 0];
    for (let y = 0; y < 7; y++) for (let x = 0; x < 9; x++) if (x + ox <= 8 && y + oy <= 6) cells.push([x + ox, y + oy]);
    /* 左右對稱比較好看：一次放一對 */
    const middle = shuffle(cells, random).sort((a, b) => Math.hypot(a[0] - 4, a[1] - 3) * 0.5 - Math.hypot(b[0] - 4, b[1] - 3) * 0.5 + (random() - 0.5) * 2.4);
    const used = new Set<string>();
    for (const [x, y] of middle) {
      if (used.size >= need) break;
      for (const mx of [x, 8 - x]) if (used.size < need && !used.has(`${mx},${y}`) && mx + ox <= 8.5) {
        used.add(`${mx},${y}`);
        spots.push({ x: 40 + mx * TW, y: 38 + y * (TH - 3) - layer * 2, layer, kind: -1, state: 'board', fly: 0, fromX: 0, fromY: 0 });
      }
    }
  }
  const order = shuffle(Array.from({ length: count / 3 }, (_, i) => i % kinds), random);
  for (const kind of order) {
    for (let n = 0; n < 3; n++) {
      const free = spots.map((_, i) => i).filter((i) => open(spots, i));
      const i = pick(free, random);
      spots[i]!.kind = kind;
      spots[i]!.state = 'gone';
    }
  }
  for (const t of spots) t.state = 'board';
  return spots;
};
export const slotX = (i: number) => 240 + (i - 3) * (TW + 6);
export const [SLOT_Y, ASIDE_Y] = [446, 446];
const deal = (level: number, random: Random) => ({ level, tiles: build(level, random), slots: [], aside: [], last: -1, won: false, rest: 0, streak: 0, since: 9 });
const take = (s: State, i: number): Cue[] => {
  const t = s.tiles[i]!;
  Object.assign(t, { state: 'slot', fly: 1, fromX: t.x, fromY: t.y });
  s.aside = s.aside.filter((x) => x !== i);
  /* 跟一樣的排在一起 */
  let at = s.slots.length;
  for (let k = s.slots.length - 1; k >= 0; k--) if (s.tiles[s.slots[k]!]!.kind === t.kind) {
    at = k + 1;
    break;
  }
  s.slots.splice(at, 0, i);
  s.last = i;
  const same = s.slots.filter((x) => s.tiles[x]!.kind === t.kind);
  if (same.length < 3) {
    if (s.slots.length < SLOTS) return [['tap']];
    s.rest = 1.2;
    return [['bad', '放滿了']];
  }
  for (const x of same) s.tiles[x]!.state = 'gone';
  s.slots = s.slots.filter((x) => !same.includes(x));
  s.last = -1;
  s.streak = s.since < 2.5 ? s.streak + 1 : 1;
  s.since = 0;
  s.score += 10 + s.streak * 5;
  const cues: Cue[] = [[s.streak > 2 ? 'great' : 'good', s.streak > 1 ? `連續 ${s.streak}` : undefined, slotX(3), SLOT_Y - 50]];
  if (s.tiles.some((x) => x.state !== 'gone')) return cues;
  Object.assign(s, { won: true, rest: 1.8 });
  s.score += 100 * (s.level + 1);
  return [...cues, ['great', '清光光！']];
};
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, tools: [2, 2, 2], ...deal(0, random) }),
  down(s, at) {
    if (s.rest > 0) return [];
    let best = -1;
    s.tiles.forEach((t, i) => {
      if ((t.state === 'board' || t.state === 'aside') && Math.abs(t.x - at.x) < TW / 2 && Math.abs(t.y - at.y) < TH / 2 && (best < 0 || t.state === 'aside' || t.layer > s.tiles[best]!.layer)) best = i;
    });
    if (best < 0) return [];
    return s.tiles[best]!.state === 'aside' || open(s.tiles, best) ? take(s, best) : [['bad', '被壓住了', at.x, at.y - 20]];
  },
  choose(s, tool, random) {
    if (s.rest > 0 || !s.tools[tool as 0]) return [];
    if (tool === 0) {
      /* 拿三張到旁邊，之後隨時可以拿回來 */
      if (!s.slots.length || s.aside.length) return [['bad', s.aside.length ? '旁邊還有牌' : '沒有牌可以拿']];
      s.slots.splice(0, 3).forEach((i, n) => {
        s.aside.push(i);
        Object.assign(s.tiles[i]!, { state: 'aside', x: 186 + n * 54, y: 392 });
      });
    } else if (tool === 1) {
      const t = s.tiles[s.last];
      if (!t || t.state !== 'slot') return [['bad', '沒有可以退的']];
      Object.assign(t, { state: 'board', x: t.fromX, y: t.fromY });
      s.slots = s.slots.filter((x) => x !== s.last);
      s.last = -1;
    } else {
      const list = s.tiles.filter((t) => t.state === 'board');
      const kinds = shuffle(list.map((t) => t.kind), random);
      list.forEach((t, i) => (t.kind = kinds[i]!));
    }
    s.tools[tool as 0]--;
    return [['pop']];
  },
  step(s, dt, random) {
    s.since += dt;
    for (const t of s.tiles) if (t.fly > 0) t.fly = Math.max(0, t.fly - dt * 6);
    if (s.rest <= 0 || (s.rest -= dt) > 0) return [];
    if (!s.won || s.level + 1 >= LEVELS.length) {
      s.over = true;
      return [[s.won ? 'great' : 'over']];
    }
    Object.assign(s, deal(s.level + 1, random));
    s.tools = s.tools.map((x) => Math.min(3, x + 1)) as State['tools'];
    return [['pop']];
  },
};
