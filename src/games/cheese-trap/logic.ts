import { steps, type Direction } from '../../game-kit/pen';
import { shuffle, type Random } from '../../game-kit/random';

/** 推箱子把貓圍住，貓動不了就會打瞌睡 */
export const [W, H] = [17, 12];
export type Cell = 'empty' | 'box' | 'wall';
export interface Cat { at: number; asleep: boolean }
export interface State { level: number; cells: Cell[]; me: number; cats: Cat[]; hearts: number; score: number; timer: number; time: number; safe: number }
export const create = (random: Random, level = 1, hearts = 3, score = 0): State => {
  const cells = Array.from({ length: W * H }, (_, i): Cell => {
    const [x, y] = [i % W, Math.floor(i / W)];
    return x > 2 && x < W - 3 && y > 1 && y < H - 2 ? 'box' : 'empty';
  });
  const middle = Math.floor(H / 2) * W + Math.floor(W / 2);
  for (const i of [middle, middle - 1, middle + 1]) cells[i] = 'empty';
  const boxes = shuffle([...cells.keys()].filter((i) => cells[i] === 'box'), random);
  /* 挖掉一些箱子才推得動，後面的關卡再加幾塊推不動的石頭 */
  for (const i of boxes.splice(0, 16)) cells[i] = 'empty';
  for (const i of boxes.splice(0, Math.min(10, (level - 1) * 2))) cells[i] = 'wall';
  const corners = [0, W - 1, (H - 1) * W, H * W - 1, Math.floor(W / 2)];
  return { level, cells, me: middle, cats: corners.slice(0, Math.min(5, level)).map((at) => ({ at, asleep: false })), hearts, score, timer: 0, time: 0, safe: 2 };
};
const go = (at: number, dx: number, dy: number) => {
  const [x, y] = [(at % W) + dx, Math.floor(at / W) + dy];
  return x < 0 || y < 0 || x >= W || y >= H ? -1 : y * W + x;
};
const catAt = (s: State, at: number) => s.cats.find((c) => c.at === at);
/** 一整排箱子都能一起推 */
export const walk = (s: State, direction: Direction): 'step' | 'push' | 'snack' | '' => {
  const [dx, dy] = steps[direction];
  const next = go(s.me, dx, dy);
  if (next < 0 || s.cells[next] === 'wall') return '';
  const cat = catAt(s, next);
  if (cat && !cat.asleep) return '';
  if (cat) {
    s.cats.splice(s.cats.indexOf(cat), 1);
    s.score += 50;
    s.me = next;
    return 'snack';
  }
  if (s.cells[next] === 'box') {
    let end = next;
    while (end >= 0 && s.cells[end] === 'box') end = go(end, dx, dy);
    if (end < 0 || s.cells[end] !== 'empty' || catAt(s, end)) return '';
    s.cells[end] = 'box';
    s.cells[next] = 'empty';
    s.me = next;
    return 'push';
  }
  s.me = next;
  return 'step';
};
export const exits = (s: State, at: number) => {
  const out: number[] = [];
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const i = go(at, dx, dy);
      if (i >= 0 && i !== at && s.cells[i] === 'empty' && !catAt(s, i)) out.push(i);
    }
  return out;
};
export const pace = (level: number) => Math.max(0.42, 0.95 - level * 0.06);
export const allAsleep = (s: State) => s.cats.every((c) => c.asleep);
const far = (a: number, b: number) => Math.max(Math.abs((a % W) - (b % W)), Math.abs(Math.floor(a / W) - Math.floor(b / W)));
export const step = (s: State, dt: number, random: Random): ('caught' | 'asleep' | 'clear')[] => {
  const events: ('caught' | 'asleep' | 'clear')[] = [];
  s.time += dt;
  s.safe = Math.max(0, s.safe - dt);
  s.timer += dt;
  if (s.timer < pace(s.level)) return events;
  s.timer = 0;
  for (const cat of s.cats) {
    const ways = exits(s, cat.at);
    const was = cat.asleep;
    cat.asleep = !ways.some((i) => i !== s.me) && far(cat.at, s.me) > 0 && !ways.includes(s.me);
    if (cat.asleep && !was) {
      s.score += 100;
      events.push('asleep');
    }
    if (!ways.length || cat.asleep) continue;
    /* 大多往你這邊靠，偶爾發呆亂走 */
    cat.at = random() < 0.22 ? ways[Math.floor(random() * ways.length)]! : ways.reduce((a, b) => (dist(b, s.me) < dist(a, s.me) ? b : a));
    if (cat.at === s.me) {
      if (!s.safe) {
        s.hearts--;
        events.push('caught');
        s.safe = 2.5;
      }
      const free = [...s.cells.keys()].filter((i) => s.cells[i] === 'empty' && !catAt(s, i));
      s.me = free.reduce((a, b) => (Math.min(...s.cats.map((c) => far(c.at, b))) > Math.min(...s.cats.map((c) => far(c.at, a))) ? b : a));
    }
  }
  if (allAsleep(s)) {
    s.score += s.level * 100 + Math.max(0, 120 - Math.floor(s.time));
    events.push('clear');
  }
  return events;
};
const dist = (a: number, b: number) => Math.hypot((a % W) - (b % W), Math.floor(a / W) - Math.floor(b / W));
