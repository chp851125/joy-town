import { steps, type Direction } from '../../game-kit/pen';
import { between, int, pick, type Random } from '../../game-kit/random';

/** 小雞過馬路。一路往上走，躲車、踩浮板過河；停太久會被掃街車追上。 */
export const [W, C] = [13, 48];
export const LEFT = 8;
export type Kind = 'grass' | 'road' | 'river';
export interface Mover { x: number; w: number; kind: number }
export interface Lane { row: number; kind: Kind; speed: number; list: Mover[]; trees: number[] }
export interface State { lanes: Lane[]; x: number; row: number; best: number; camera: number; over: '' | 'car' | 'water' | 'late'; coins: { row: number; x: number }[]; picked: number; idle: number }
export const SPAN = W * C + 260;
const make = (row: number, last: Lane | undefined, random: Random): Lane => {
  const same = last ? last.kind : 'grass';
  const kind: Kind = row < 4 ? 'grass' : same === 'grass' ? pick(['road', 'road', 'river'], random) : random() < 0.45 ? 'grass' : random() < 0.7 ? 'road' : 'river';
  const way = last && last.kind === kind && kind === 'river' ? -Math.sign(last.speed) : random() < 0.5 ? -1 : 1;
  const hard = Math.min(1, row / 90);
  const speed = kind === 'grass' ? 0 : way * (kind === 'river' ? between(38, 62 + hard * 30, random) : between(50, 88 + hard * 105, random));
  const list: Mover[] = [];
  if (kind !== 'grass') {
    let x = between(0, 80, random);
    while (x < SPAN - 150) {
      const w = kind === 'river' ? C * int(2, hard > 0.5 ? 3 : 4, random) : random() < 0.25 ? 104 : 62;
      if (x + w > SPAN - 40) break;
      list.push({ x, w, kind: int(0, 3, random) });
      x += w + (kind === 'river' ? between(55, 95 + hard * 25, random) : between(155, 290 - hard * 85, random));
    }
  }
  /* 草地上的樹不能把路全擋住 */
  const trees = kind === 'grass' && row > 0 ? Array.from({ length: W }, (_, i) => i).filter((i) => random() < (row < 3 ? 0.1 : 0.22) && i !== 6) : [];
  return { row, kind, speed, list, trees };
};
export const create = (random: Random): State => {
  const s: State = { lanes: [], x: LEFT + 6 * C + C / 2, row: 0, best: 0, camera: -2, over: '', coins: [], picked: 0, idle: 0 };
  fill(s, random);
  return s;
};
const fill = (s: State, random: Random) => {
  let top = s.lanes.at(-1)?.row ?? -4;
  while (top < s.camera + 13) {
    top++;
    const lane = make(top, s.lanes.at(-1), random);
    s.lanes.push(lane);
    if (top > 3 && lane.kind !== 'river' && random() < 0.22) {
      const x = int(1, W - 2, random);
      if (!lane.trees.includes(x)) s.coins.push({ row: top, x });
    }
  }
  s.lanes = s.lanes.filter((l) => l.row > s.camera - 3);
  s.coins = s.coins.filter((q) => q.row > s.camera - 3);
};
export const laneOf = (s: State, row: number) => s.lanes.find((l) => l.row === row);
/** 車和浮板的畫面左邊位置 */
export const leftOf = (m: Mover) => m.x - 130;
export const column = (x: number) => Math.floor((x - LEFT) / C);
export const hop = (s: State, way: Direction) => {
  if (s.over) return false;
  const [dx, dy] = steps[way];
  const row = s.row - dy;
  const x = s.x + dx * C;
  const lane = laneOf(s, row);
  if (!lane || row < s.camera - 1 || x < LEFT || x > LEFT + W * C || (lane.kind === 'grass' && lane.trees.includes(column(x)))) return false;
  s.row = row;
  /* 回到陸地就對齊格子 */
  s.x = lane.kind === 'river' ? x : LEFT + column(x) * C + C / 2;
  s.best = Math.max(s.best, row);
  s.idle = 0;
  return true;
};
export type Event = 'coin' | 'crash';
export const step = (s: State, dt: number, random: Random): Event[] => {
  if (s.over) return [];
  const events: Event[] = [];
  s.idle += dt;
  for (const lane of s.lanes) for (const m of lane.list) m.x = (m.x + lane.speed * dt + SPAN) % SPAN;
  s.camera = Math.max(s.camera + (s.best > 2 ? 0.28 + Math.min(0.5, s.best / 160) : 0) * dt, s.camera + (s.row - 4 - s.camera) * Math.min(1, dt * 3));
  fill(s, random);
  const lane = laneOf(s, s.row);
  if (lane?.kind === 'road' && lane.list.some((m) => s.x + 15 > leftOf(m) && s.x - 15 < leftOf(m) + m.w)) s.over = 'car';
  if (lane?.kind === 'river') {
    if (!lane.list.some((m) => s.x > leftOf(m) - 7 && s.x < leftOf(m) + m.w + 7)) s.over = 'water';
    else {
      s.x += lane.speed * dt;
      if (s.x < LEFT - 6 || s.x > LEFT + W * C + 6) s.over = 'water';
    }
  }
  if (s.row < s.camera - 1.6) s.over = 'late';
  const i = s.coins.findIndex((q) => q.row === s.row && Math.abs(LEFT + q.x * C + C / 2 - s.x) < 26);
  if (i >= 0) {
    s.coins.splice(i, 1);
    s.picked++;
    events.push('coin');
  }
  if (s.over) events.push('crash');
  return events;
};
export const score = (s: State) => s.best * 5 + s.picked * 10;
