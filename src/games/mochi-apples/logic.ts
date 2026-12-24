import { between, type Random } from '../../game-kit/random';

/** 接蘋果。籃子裝滿十顆要走到右邊的木箱倒掉，裝越多走越慢、但一次倒越多加成越高。 */
export const ROUND = 60;
export const FULL = 10;
export const CRATE = 560;
export type Kind = 'red' | 'gold' | 'worm';
export interface Apple { x: number; y: number; vy: number; kind: Kind; hang: number }
export interface State { x: number; apples: Apple[]; basket: number; gold: number; score: number; time: number; next: number; dropped: number; stun: number }
export type Event = { type: 'catch' | 'gold' | 'worm' | 'full' | 'dump' | 'miss'; x: number; y: number; points: number };
export const create = (): State => ({ x: 320, apples: [], basket: 0, gold: 0, score: 0, time: ROUND, next: 0.5, dropped: 0, stun: 0 });
export const speed = (s: State) => 400 - s.basket * 16;
export const step = (s: State, dt: number, target: number, random: Random): Event[] => {
  const events: Event[] = [];
  s.time = Math.max(0, s.time - dt);
  s.stun = Math.max(0, s.stun - dt);
  if (!s.stun) s.x += Math.max(-speed(s) * dt, Math.min(speed(s) * dt, Math.max(40, Math.min(600, target)) - s.x));
  if ((s.next -= dt) <= 0) {
    const roll = random();
    s.apples.push({ x: between(40, 500, random), y: 70, vy: 0, kind: roll < 0.1 ? 'gold' : roll < 0.24 ? 'worm' : 'red', hang: 0.6 });
    s.next = between(0.4, 0.8, random) * (0.6 + s.time / ROUND / 2);
  }
  for (const a of s.apples) {
    if ((a.hang -= dt) > 0) continue;
    a.vy += 330 * dt;
    a.y += a.vy * dt;
    if (a.y > 340 && a.y < 385 && Math.abs(a.x - s.x) < 44) {
      if (a.kind === 'worm') {
        s.stun = 0.7;
        s.basket = Math.max(0, s.basket - 3);
        events.push({ type: 'worm', x: a.x, y: a.y, points: 0 });
      } else if (s.basket >= FULL) {
        events.push({ type: 'full', x: a.x, y: a.y, points: 0 });
      } else {
        s.basket++;
        if (a.kind === 'gold') s.gold++;
        events.push({ type: a.kind === 'gold' ? 'gold' : 'catch', x: a.x, y: a.y, points: 0 });
      }
      a.y = 999;
    } else if (a.y > 430 && a.y < 900) {
      if (a.kind !== 'worm') s.dropped++;
      events.push({ type: 'miss', x: a.x, y: 430, points: 0 });
      a.y = 999;
    }
  }
  s.apples = s.apples.filter((a) => a.y < 900);
  if (s.x > CRATE - 24 && s.basket) {
    const points = worth(s.basket, s.gold);
    s.score += points;
    s.basket = s.gold = 0;
    events.push({ type: 'dump', x: CRATE, y: 330, points });
  }
  return events;
};
export const worth = (count: number, gold: number) => count * 5 + Math.floor((count * count) / 2) + gold * 20;
