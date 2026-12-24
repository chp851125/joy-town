import { pick, type Random } from '../../game-kit/random';
import { steps, type Direction } from '../../game-kit/pen';

/** 湯圓合體。兩顆一樣大的湯圓撞在一起，就變成大一號的。 */
export const N = 4;
export interface Ball { id: number; at: number; from: number; size: number; fresh: boolean }
export interface State { balls: Ball[]; next: number; score: number; best: number; undo: string[] }
const add = (s: State, random: Random) => {
  const free = Array.from({ length: N * N }, (_, i) => i).filter((i) => !s.balls.some((b) => b.at === i));
  if (!free.length) return;
  const at = pick(free, random);
  s.balls.push({ id: s.next++, at, from: at, size: random() < 0.88 ? 1 : 2, fresh: true });
};
export const create = (random: Random): State => {
  const s: State = { balls: [], next: 1, score: 0, best: 1, undo: [] };
  add(s, random);
  add(s, random);
  return s;
};
/** 往一邊滾，回傳這次合成的湯圓；沒有任何一顆動就回傳 undefined */
export const roll = (s: State, way: Direction, random: Random): Ball[] | undefined => {
  const before = JSON.stringify({ balls: s.balls, score: s.score, best: s.best });
  const [dx, dy] = steps[way];
  const merged: Ball[] = [];
  let moved = false;
  const out: Ball[] = [];
  for (let line = 0; line < N; line++) {
    const cells = Array.from({ length: N }, (_, i) => {
      const k = dx + dy > 0 ? N - 1 - i : i;
      return dx ? line * N + k : k * N + line;
    });
    let put = 0;
    let last: Ball | undefined;
    for (const at of cells) {
      const ball = s.balls.find((b) => b.at === at);
      if (!ball) continue;
      if (last && last.size === ball.size && !merged.includes(last)) {
        last.size++;
        merged.push(last);
        s.score += 2 ** last.size;
        s.best = Math.max(s.best, last.size);
        moved = true;
        continue;
      }
      const to = cells[put++]!;
      if (to !== at) moved = true;
      last = { ...ball, from: at, at: to, fresh: false };
      out.push(last);
    }
  }
  if (!moved) return undefined;
  s.balls = out;
  s.undo.push(before);
  if (s.undo.length > 20) s.undo.shift();
  add(s, random);
  return merged;
};
export const back = (s: State) => {
  const last = s.undo.pop();
  if (last) Object.assign(s, JSON.parse(last));
  return Boolean(last);
};
export const isOver = (s: State) => {
  if (s.balls.length < N * N) return false;
  const size = (i: number) => s.balls.find((b) => b.at === i)!.size;
  for (let i = 0; i < N * N; i++) if ((i % N < N - 1 && size(i) === size(i + 1)) || (i < N * (N - 1) && size(i) === size(i + N))) return false;
  return true;
};
