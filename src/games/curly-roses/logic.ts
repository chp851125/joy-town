import { hitAt, hurt, row, type Basic, type Cue, type Side, type Spot } from '../../game-kit/quick';
import { int, type Random } from '../../game-kit/random';

/** 玫瑰農場。種下去、澆兩次水、開花就剪，湊成客人要的花束。 */
export const colors = [{ name: '紅玫瑰', color: '#ff5d73' }, { name: '白玫瑰', color: '#fffaf6' }, { name: '黃玫瑰', color: '#ffcf3f' }];
export const seeds = row(3, 420, 48, 150, 490);
export const plots = Array.from({ length: 8 }, (_, i) => ({ x: 92 + (i % 4) * 120, y: 176 + Math.floor(i / 4) * 116, w: 96, h: 96 }));
export const guestsAt = row(3, 18, 116, 20, 620, 14);
/** 每一段要長多久 */
export const GROW = 2.6;
export const BLOOM = 11;
export interface Plot { color: number; stage: 'empty' | 'grow' | 'dry' | 'bloom' | 'dead'; water: number; t: number }
export interface Guest { who: number; want: number[]; left: number; most: number; wait: number }
export interface State extends Basic { hearts: number; time: number; plots: Plot[]; guests: Guest[]; seed: number; stock: number[]; made: number }
const guest = (s: State, random: Random, wait = 0): Guest => {
  const want = [0, 0, 0];
  for (let i = 0; i < Math.min(4, 1 + int(0, 1, random) + Math.floor(s.made / 4)); i++) want[int(0, 2, random)]!++;
  const most = Math.max(24, 40 - s.made);
  return { who: int(0, 4, random), want, left: most, most, wait };
};
export const create = (random: Random): State => {
  const s: State = { score: 0, over: false, hearts: 3, time: 120, plots: plots.map(() => ({ color: 0, stage: 'empty', water: 0, t: 0 })), guests: [], seed: 0, stock: [0, 0, 0], made: 0 };
  s.guests = [0, 5, 11].map((wait) => guest(s, random, wait));
  return s;
};
export const step = (s: State, dt: number, random: Random): Cue[] => {
  const cues: Cue[] = [];
  s.time = Math.max(0, s.time - dt);
  if (!s.time) s.over = true;
  s.plots.forEach((q, i) => {
    q.t += dt;
    if (q.stage === 'grow' && q.t > GROW) [q.stage, q.t] = [q.water < 2 ? 'dry' : 'bloom', 0];
    else if ((q.stage === 'bloom' && q.t > BLOOM) || (q.stage === 'dry' && q.t > 14)) {
      [q.stage, q.t] = ['dead', 0];
      cues.push(['tap', '枯掉了', plots[i]!.x + 48, plots[i]!.y]);
    }
  });
  s.guests.forEach((g, i) => {
    if (g.wait > 0) return void (g.wait -= dt);
    if ((g.left -= dt) > 0) return;
    hurt(s);
    s.guests[i] = guest(s, random, 1.5);
    cues.push(['bad', '不等了', guestsAt[i]!.x + 95, 150]);
  });
  return cues;
};
export const canGive = (s: State, i: number) => {
  const g = s.guests[i]!;
  return g.wait <= 0 && g.want.every((n, k) => s.stock[k]! >= n);
};
export const digit = (s: State, n: number): Cue[] => {
  if (n > 3) return [];
  s.seed = n - 1;
  return [['tap']];
};
export const press = (s: State, _: Side, random: Random, at?: Spot): Cue[] => {
  const seed = hitAt(seeds, at);
  if (seed >= 0) return digit(s, seed + 1);
  const who = hitAt(guestsAt, at, 0);
  if (who >= 0) {
    if (!canGive(s, who)) return s.guests[who]!.wait > 0 ? [] : [['tap', '花還不夠', guestsAt[who]!.x + 95, 150]];
    const g = s.guests[who]!;
    g.want.forEach((n, k) => (s.stock[k]! -= n));
    s.made++;
    const points = g.want.reduce((a, b) => a + b) * 10 + Math.round((g.left / g.most) * 10);
    s.score += points;
    s.guests[who] = guest(s, random, 1.2);
    return [['great', `好香 +${points}`, guestsAt[who]!.x + 95, 150]];
  }
  const i = hitAt(plots, at);
  if (i < 0) return [];
  const [q, x, y] = [s.plots[i]!, plots[i]!.x + 48, plots[i]!.y];
  if (q.stage === 'grow') return [];
  if (q.stage === 'empty') Object.assign(q, { color: s.seed, stage: 'grow', water: 0, t: 0 });
  else if (q.stage === 'dry') Object.assign(q, { stage: 'grow', water: q.water + 1, t: 0 });
  else if (q.stage === 'dead') q.stage = 'empty';
  else {
    s.stock[q.color]!++;
    q.stage = 'empty';
    return [['good', '+1 朵', x, y]];
  }
  return [[q.water ? 'splash' : 'pop']];
};
