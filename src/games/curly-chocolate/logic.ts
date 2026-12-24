import { hurt, type Basic, type Cue, type Side, type Spot } from '../../game-kit/quick';
import { int, type Random } from '../../game-kit/random';

/** 巧克力工廠。看黑板的順序，模子滑到噴嘴下面時灌對口味。 */
export const flavours = [{ name: '黑巧克力', color: '#6b4334' }, { name: '牛奶', color: '#b97a4f' }, { name: '草莓', color: '#ff9fb8' }, { name: '抹茶', color: '#9ccb6b' }];
export const [NOZZLE, HALF, TIME] = [320, 44, 100] as const;
export const buttons = flavours.map((_, i) => ({ x: 48 + i * 138, y: 404, w: 130, h: 62 }));
export interface Mold { x: number; want: number; got: number; good: boolean }
export interface State extends Basic { hearts: number; time: number; molds: Mold[]; speed: number; pour: number; color: number; filled: number; boxes: number }
export const create = (random: Random): State => ({ score: 0, over: false, hearts: 3, time: TIME, molds: [0, 1, 2, 3, 4].map((i) => ({ x: 620 + i * 150, want: int(0, 3, random), got: -1, good: false })), speed: 95, pour: 0, color: 0, filled: 0, boxes: 0 });
export const digit = (s: State, n: number): Cue[] => {
  if (n > 4 || s.pour > 0.1) return [];
  s.color = n - 1;
  s.pour = 0.25;
  const mold = s.molds.find((m) => m.got < 0 && Math.abs(m.x - NOZZLE) < HALF);
  if (!mold) return [['tap', '灌到外面了', NOZZLE, 230]];
  mold.got = n - 1;
  if (mold.got !== mold.want) {
    hurt(s);
    return [['bad', '口味不對', NOZZLE, 210]];
  }
  mold.good = true;
  const perfect = Math.abs(mold.x - NOZZLE) < 14;
  s.score += perfect ? 15 : 10;
  if (++s.filled % 10) return [['good', perfect ? '剛剛好 +15' : '+10', NOZZLE, 210]];
  s.boxes++;
  s.score += 30;
  return [['great', '裝滿一盒 +30', NOZZLE, 190]];
};
export const press = (s: State, _: Side, __: Random, at?: Spot): Cue[] => {
  const i = at ? buttons.findIndex((b) => at.x > b.x && at.x < b.x + b.w && at.y > b.y - 6) : -1;
  return i < 0 ? [] : digit(s, i + 1);
};
export const step = (s: State, dt: number, random: Random): Cue[] => {
  const cues: Cue[] = [];
  s.time = Math.max(0, s.time - dt);
  if (!s.time) s.over = true;
  s.pour = Math.max(0, s.pour - dt);
  s.speed = Math.min(250, 95 + (TIME - s.time) * 1.6);
  for (const m of s.molds) {
    const before = m.x;
    m.x -= s.speed * dt;
    if (m.got < 0 && before >= NOZZLE - HALF && m.x < NOZZLE - HALF) {
      hurt(s);
      cues.push(['bad', '空的溜走了', NOZZLE - 80, 210]);
    }
  }
  s.molds = s.molds.filter((m) => m.x > -70);
  while (s.molds.length < 7) s.molds.push({ x: s.molds.at(-1)!.x + 150, want: int(0, 3, random), got: -1, good: false });
  return cues;
};
