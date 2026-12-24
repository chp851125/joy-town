import { hurt, type Basic, type Cue } from '../../game-kit/quick';
import { between, type Random } from '../../game-kit/random';

/** 坐纜車。椅子從右邊滑過來，剛好到屁股下面時坐下。 */
export const SEAT = 210;
const GOOD = 36;
export interface Chair { x: number; v: number; rider: number }
export interface State extends Basic { hearts: number; chairs: Chair[]; next: number; count: number; fall: number }
export const create = (_: Random): State => ({ score: 0, over: false, hearts: 3, chairs: [], next: 0.4, count: 0, fall: 0 });
export const press = (s: State): Cue[] => {
  if (s.fall) return [];
  const chair = s.chairs.find((c) => c.rider < 0 && Math.abs(c.x - SEAT) < GOOD);
  if (!chair) {
    s.fall = 0.8;
    hurt(s);
    return [['bad', '坐空了', SEAT, 220]];
  }
  const perfect = Math.abs(chair.x - SEAT) < 11;
  chair.rider = s.count++ % 5;
  s.score += perfect ? 2 : 1;
  return [[perfect ? 'great' : 'good', perfect ? '坐得剛好 +2' : '+1', SEAT, 200]];
};
export const step = (s: State, dt: number, random: Random): Cue[] => {
  const cues: Cue[] = [];
  s.fall = Math.max(0, s.fall - dt);
  if ((s.next -= dt) <= 0) {
    const v = Math.min(560, 210 + s.count * 7) * between(0.85, 1.25, random);
    /* 後面的椅子不能追上前面的 */
    const last = s.chairs.at(-1);
    s.chairs.push({ x: 720, v: last ? Math.min(v, last.v * 1.15) : v, rider: -1 });
    s.next = Math.max(0.95, 1.9 - s.count * 0.03) * between(0.9, 1.35, random);
  }
  for (const c of s.chairs) {
    const before = c.x;
    c.x -= c.v * dt;
    if (c.rider < 0 && before >= SEAT - GOOD && c.x < SEAT - GOOD) {
      hurt(s);
      cues.push(['bad', '椅子走了', SEAT, 220]);
    }
  }
  s.chairs = s.chairs.filter((c) => c.x > -90);
  return cues;
};
