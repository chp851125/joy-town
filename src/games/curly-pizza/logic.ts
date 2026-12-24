import { hurt, type Basic, type Cue, type Side, type Spot } from '../../game-kit/quick';
import { int, shuffle, type Random } from '../../game-kit/random';

/** 捲捲做披薩。照單子把料撒到餅皮上，數量要對，再送進烤箱烤到剛好。 */
export const toppings = ['番茄', '蘑菇', '青椒', '玉米', '蝦子'];
export const PIE = { x: 216, y: 226, r: 122 };
export const trays = toppings.map((_, i) => ({ x: 20 + i * 82, y: 386, w: 76, h: 80 }));
export const oven = { x: 446, y: 386, w: 174, h: 80 };
export const ROUND = 110;
export const BAKE = { from: 0.55, to: 0.78 };
export interface State extends Basic { hearts: number; time: number; order: number[]; put: { x: number; y: number; kind: number }[]; tool: number; phase: 'top' | 'bake' | 'show'; heat: number; t: number; made: number; taste: string }
const ask = (s: State, random: Random) => {
  s.order = [0, 0, 0, 0, 0];
  for (const i of shuffle([0, 1, 2, 3, 4], random).slice(0, Math.min(4, 2 + Math.floor(s.made / 3)))) s.order[i] = int(1, Math.min(5, 3 + Math.floor(s.made / 3)), random);
  Object.assign(s, { put: [], phase: 'top', heat: 0, t: 0, taste: '' });
};
export const create = (random: Random): State => {
  const s = { score: 0, over: false, hearts: 3, time: ROUND, tool: 0, made: 0 } as State;
  ask(s, random);
  return s;
};
export const count = (s: State, kind: number) => s.put.filter((q) => q.kind === kind).length;
const bake = (s: State): Cue[] => {
  if (s.phase === 'top') {
    const wrong = s.order.findIndex((n, i) => n !== count(s, i));
    if (wrong >= 0) return [['bad', `${toppings[wrong]}的數量不對`, 320, 190]];
    s.phase = 'bake';
    return [['tap']];
  }
  if (s.phase !== 'bake') return [];
  Object.assign(s, { phase: 'show', t: 1.3 });
  if (s.heat < BAKE.from || s.heat > BAKE.to) {
    s.taste = s.heat < BAKE.from ? '還沒熟' : '烤過頭了';
    s.score += 10;
    return [['bad', `${s.taste} +10`, 216, 90]];
  }
  s.made++;
  const points = 30 + s.order.reduce((a, b) => a + b, 0) * 4;
  s.score += points;
  s.taste = '剛剛好';
  return [['great', `剛剛好 +${points}`, 216, 90]];
};
export const digit = (s: State, n: number): Cue[] => {
  if (n > 5) return [];
  s.tool = n - 1;
  return [['tap']];
};
export const press = (s: State, side: Side, _: Random, at?: Spot): Cue[] => {
  if (!at) return side ? [] : bake(s);
  if (at.x > oven.x && at.y > oven.y - 6) return bake(s);
  if (s.phase !== 'top') return [];
  const tray = trays.findIndex((b) => at.x > b.x && at.x < b.x + b.w && at.y > b.y - 6);
  if (tray >= 0) return digit(s, tray + 1);
  if (Math.hypot(at.x - PIE.x, at.y - PIE.y) > PIE.r) return [];
  /* 點到同一種料就拿起來 */
  const old = s.put.findIndex((q) => Math.hypot(q.x - at.x, q.y - at.y) < 17);
  if (old >= 0) s.put.splice(old, 1);
  else if (s.put.length < 24) s.put.push({ x: at.x, y: at.y, kind: s.tool });
  return [['pop']];
};
export const step = (s: State, dt: number, random: Random): Cue[] => {
  s.time = Math.max(0, s.time - dt);
  if (!s.time) {
    s.over = true;
    return [];
  }
  if (s.phase === 'show') {
    if ((s.t -= dt) <= 0) ask(s, random);
    return [];
  }
  if (s.phase !== 'bake') return [];
  s.heat += dt * Math.min(0.5, 0.26 + s.made * 0.02);
  if (s.heat < 1) return [];
  hurt(s);
  Object.assign(s, { phase: 'show', t: 1.3, taste: '焦掉了' });
  return [['bad', '焦掉了', 216, 90]];
};
