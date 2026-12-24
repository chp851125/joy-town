import { int, type Random } from '../../game-kit/random';

/** 噗通澡堂。客人想泡不同溫度的水，水會慢慢變涼，要記得加熱水。 */
export const DAY = 120;
export const wants = [{ name: '溫溫的', low: 34, high: 41 }, { name: '熱熱的', low: 41, high: 47 }, { name: '涼涼的', low: 18, high: 34 }] as const;
export interface Guest { kind: number; want: number; patience: number; full: number }
export interface Pool { heat: number; guest?: Guest; soak: number; happy: number }
export interface State { pools: Pool[]; queue: Guest[]; next: number; time: number; score: number; hearts: number; served: number }
export const SOAK = 7;
export const QUEUE = 4;
export const create = (): State => ({ pools: [{ heat: 44, soak: 0, happy: 0 }, { heat: 39, soak: 0, happy: 0 }, { heat: 28, soak: 0, happy: 0 }], queue: [], next: 0.8, time: DAY, score: 0, hearts: 3, served: 0 });
export const fits = (heat: number, want: number) => heat >= wants[want]!.low && heat <= wants[want]!.high;
export const pour = (s: State, i: number, hot: boolean) => {
  const pool = s.pools[i]!;
  pool.heat = Math.max(18, Math.min(50, pool.heat + (hot ? 4 : -5)));
};
/** 讓排隊的第 q 位進第 i 池 */
export const enter = (s: State, q: number, i: number) => {
  const [guest, pool] = [s.queue[q], s.pools[i]];
  if (!guest || !pool || pool.guest) return false;
  s.queue.splice(q, 1);
  Object.assign(pool, { guest, soak: SOAK, happy: 0 });
  return true;
};
export type Event = { type: 'come' | 'leave' | 'done'; pool: number; points: number };
export const step = (s: State, dt: number, random: Random): Event[] => {
  const events: Event[] = [];
  s.time = Math.max(0, s.time - dt);
  s.pools.forEach((pool, i) => {
    pool.heat = Math.max(18, pool.heat - dt * (pool.guest ? 0.55 : 0.35));
    if (!pool.guest) return;
    pool.soak -= dt;
    if (fits(pool.heat, pool.guest.want)) pool.happy += dt;
    if (pool.soak > 0) return;
    const ratio = pool.happy / SOAK;
    const points = Math.round(10 + ratio * 30 + (pool.guest.patience / pool.guest.full) * 10);
    s.score += points;
    s.served++;
    pool.guest = undefined;
    events.push({ type: 'done', pool: i, points });
  });
  for (const guest of [...s.queue]) {
    if ((guest.patience -= dt) > 0) continue;
    s.queue.splice(s.queue.indexOf(guest), 1);
    s.hearts--;
    events.push({ type: 'leave', pool: 0, points: 0 });
  }
  if ((s.next -= dt) <= 0 && s.time > 10) {
    s.next = Math.max(2.6, 5.2 - (DAY - s.time) / 42);
    if (s.queue.length < QUEUE) {
      const full = Math.max(15, 24 - (DAY - s.time) / 14);
      s.queue.push({ kind: int(0, 4, random), want: int(0, 2, random), patience: full, full });
      events.push({ type: 'come', pool: 0, points: 0 });
    }
  }
  return events;
};
export const isOver = (s: State) => s.hearts <= 0 || (!s.time && !s.queue.length && s.pools.every((x) => !x.guest));
