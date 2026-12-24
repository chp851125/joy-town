import type { Point } from '../../game-kit/wipe';

/** 捏脆皮捏捏。外面一層脆皮，捏一下裂一塊；全部捏碎之後，裡面軟軟的可以一直揉。 */
export const toys = [
  { name: '草莓大福', shell: '#fffdf8', soft: '#ff9fb8' },
  { name: '抹茶蛋糕', shell: '#e8c49a', soft: '#a9d47a' },
  { name: '海鹽雲朵', shell: '#cfe8ff', soft: '#7cc6f2' },
  { name: '芋泥波波', shell: '#6b4a7f', soft: '#c9a0f5' },
  { name: '焦糖布丁', shell: '#a8653a', soft: '#ffe27a' },
];
export const BODY = { x: 320, y: 236, r: 140 };
export const CELLS = 46;
/** 揉到幾下就換下一個 */
export const KNEADS = 12;
export interface Cell extends Point { hp: number }
export interface State { toy: number; cells: Cell[]; kneads: number; score: number; dent: { x: number; y: number; depth: number } }
export const cells = (): Cell[] => Array.from({ length: CELLS }, (_, i) => {
  const d = Math.sqrt((i + 0.5) / CELLS) * 0.96;
  return { x: Math.cos(i * 2.39996) * d * BODY.r, y: Math.sin(i * 2.39996) * d * BODY.r * 0.86, hp: 2 };
});
export const create = (toy = 0, score = 0): State => ({ toy, cells: cells(), kneads: 0, score, dent: { x: 0, y: 0, depth: 0 } });
export const left = (s: State) => s.cells.filter((c) => c.hp > 0).length;
/** 捏一下。回傳裂了幾塊、掉了幾塊；沒捏到回傳 undefined */
export const squeeze = (s: State, at: Point) => {
  const [x, y] = [at.x - BODY.x, at.y - BODY.y];
  if (Math.hypot(x, y / 0.86) > BODY.r * 1.12) return undefined;
  s.dent = { x, y, depth: 1 };
  if (!left(s)) {
    s.kneads++;
    s.score += 1;
    return { cracked: 0, fell: [] as Cell[] };
  }
  let cracked = 0;
  const fell: Cell[] = [];
  for (const c of s.cells) {
    if (c.hp <= 0 || Math.hypot(c.x - x, c.y - y) > 46) continue;
    c.hp--;
    c.hp ? cracked++ : fell.push(c);
  }
  s.score += fell.length;
  return { cracked, fell };
};
export const isDone = (s: State) => s.kneads >= KNEADS;
