import { hurt, type Basic, type Cue, type Side, type Spot } from '../../game-kit/quick';
import { int, pick, type Random } from '../../game-kit/random';

/** 捲捲外送。先回店裡拿餐，再點房子送過去。一次最多拿三份，順路很重要。 */
export const [COLS, ROWS, GAP, LEFT, TOP] = [7, 5, 88, 56, 72];
export const SHOP = 17;
/** 沒有的路：兩個路口編號 */
const closed = new Set(['1-8', '4-5', '9-16', '12-13', '19-26', '22-23', '24-31', '29-30', '3-10']);
export const nodes = Array.from({ length: COLS * ROWS }, (_, i) => ({ x: LEFT + (i % COLS) * GAP, y: TOP + Math.floor(i / COLS) * GAP }));
export const roads = nodes.map((_, i) => [i - 1, i + 1, i - COLS, i + COLS].filter((j) => j >= 0 && j < nodes.length && (Math.abs(i - j) === COLS || Math.floor(i / COLS) === Math.floor(j / COLS)) && !closed.has(`${Math.min(i, j)}-${Math.max(i, j)}`)));
export const homes = [0, 3, 6, 9, 12, 14, 20, 23, 26, 28, 31, 34];
export interface Order { home: number; food: number; left: number; most: number; taken: boolean }
export interface State extends Basic { hearts: number; time: number; at: number; path: number[]; x: number; y: number; orders: Order[]; next: number; made: number; face: 1 | -1 }
export const create = (random: Random): State => {
  const s: State = { score: 0, over: false, hearts: 3, time: 100, at: SHOP, path: [], ...nodes[SHOP]!, orders: [], next: 7, made: 0, face: 1 };
  add(s, random);
  add(s, random);
  return s;
};
const add = (s: State, random: Random) => {
  const free = homes.filter((h) => !s.orders.some((o) => o.home === h));
  if (!free.length) return;
  const most = Math.max(17, 30 - s.made * 0.5);
  s.orders.push({ home: pick(free, random), food: int(0, 3, random), left: most, most, taken: false });
};
/** 走路最短的路線，不含起點 */
export const route = (from: number, to: number) => {
  const back = new Map([[from, -1]]);
  for (const list = [from]; list.length; ) {
    const i = list.shift()!;
    if (i === to) break;
    for (const j of roads[i]!) if (!back.has(j)) back.set(j, i), list.push(j);
  }
  const path: number[] = [];
  for (let i = to; i !== from && i >= 0; i = back.get(i) ?? -1) path.unshift(i);
  return path;
};
const arrive = (s: State): Cue[] => {
  if (s.at === SHOP) {
    const room = 3 - s.orders.filter((o) => o.taken).length;
    const list = s.orders.filter((o) => !o.taken).sort((a, b) => a.left - b.left).slice(0, room);
    for (const o of list) o.taken = true;
    return list.length ? [['good', `拿了 ${list.length} 份`, s.x, s.y - 40]] : [];
  }
  const o = s.orders.find((q) => q.home === s.at && q.taken);
  if (!o) return [];
  s.orders = s.orders.filter((q) => q !== o);
  s.made++;
  const points = 10 + Math.round((o.left / o.most) * 10);
  s.score += points;
  return [['great', `還熱的 +${points}`, s.x, s.y - 40]];
};
export const step = (s: State, dt: number, random: Random): Cue[] => {
  const cues: Cue[] = [];
  s.time = Math.max(0, s.time - dt);
  if (!s.time) s.over = true;
  if ((s.next -= dt) <= 0) {
    s.next = Math.max(3.6, 6.5 - s.made * 0.12);
    if (s.orders.length < 6) add(s, random);
  }
  for (const o of s.orders) if ((o.left -= dt) <= 0) {
    hurt(s);
    cues.push(['bad', '冷掉了', nodes[o.home]!.x, nodes[o.home]!.y - 30]);
  }
  s.orders = s.orders.filter((o) => o.left > 0);
  if (s.at === SHOP && !s.path.length) cues.push(...arrive(s));
  let go = dt * 300;
  while (go > 0 && s.path.length) {
    const to = nodes[s.path[0]!]!;
    const gap = Math.hypot(to.x - s.x, to.y - s.y);
    if (to.x !== s.x) s.face = to.x > s.x ? 1 : -1;
    const move = Math.min(go, gap);
    if (gap) {
      s.x += ((to.x - s.x) / gap) * move;
      s.y += ((to.y - s.y) / gap) * move;
    }
    go -= move;
    if (gap - move > 0.01) break;
    s.at = s.path.shift()!;
    Object.assign(s, nodes[s.at]!);
    cues.push(...arrive(s));
  }
  return cues;
};
export const goTo = (s: State, to: number): Cue[] => {
  /* 走到一半改方向：先走完眼前這一格 */
  const first = s.path[0];
  s.path = first === undefined ? route(s.at, to) : [first, ...route(first, to)];
  return [['tap']];
};
export const press = (s: State, _: Side, __: Random, at?: Spot): Cue[] => {
  const i = at ? nodes.findIndex((q) => Math.abs(q.x - at.x) < GAP / 2 && Math.abs(q.y - at.y) < GAP / 2) : SHOP;
  return i < 0 ? [] : goTo(s, i);
};
