import { hitAt, hurt, row, type Basic, type Cue, type Side, type Spot } from '../../game-kit/quick';
import { between, int, shuffle, type Random } from '../../game-kit/random';

/** 捲捲彩繪陶器。杯子在轉，畫筆自己上上下下，經過虛線時按對顏色就畫上一圈。 */
export const paints = [{ name: '莓紅', color: '#ff7f96' }, { name: '海藍', color: '#5cb8f2' }, { name: '抹茶', color: '#7cc46e' }, { name: '奶黃', color: '#ffd23f' }];
export const buttons = row(4, 404, 60);
export const TIME = 90;
export interface Band { at: number; color: number; done: boolean }
export interface State extends Basic { hearts: number; time: number; shape: number; bands: Band[]; brush: number; clock: number; made: number; wait: number; perfect: number }
const order = (s: State, random: Random) => {
  const count = Math.min(5, 2 + Math.floor((s.made + 1) / 2));
  const places = shuffle([0, 1, 2, 3, 4], random).slice(0, count).sort();
  s.bands = places.map((q) => ({ at: 0.12 + q * 0.19 + between(-0.03, 0.03, random), color: int(0, 3, random), done: false }));
  s.shape = int(0, 2, random);
  return s;
};
export const create = (random: Random): State => order({ score: 0, over: false, hearts: 3, time: TIME, shape: 0, bands: [], brush: 0, clock: 0, made: 0, wait: 0, perfect: 0 }, random);
export const step = (s: State, dt: number, random: Random): Cue[] => {
  s.time = Math.max(0, s.time - dt);
  if (!s.time) s.over = true;
  if (s.wait > 0) {
    if ((s.wait -= dt) <= 0) order(s, random);
    return [];
  }
  s.clock += dt * (0.36 + Math.min(0.3, s.made * 0.022));
  const t = s.clock % 2;
  s.brush = t < 1 ? t : 2 - t;
  return [];
};
export const digit = (s: State, n: number): Cue[] => {
  if (n > 4 || s.wait > 0) return [];
  const y = 90 + s.brush * 230;
  const near = s.bands.filter((b) => !b.done).sort((a, b) => Math.abs(a.at - s.brush) - Math.abs(b.at - s.brush))[0];
  const off = near ? Math.abs(near.at - s.brush) : 1;
  if (!near || off > 0.075) {
    hurt(s);
    return [['bad', '畫到外面了', 320, y]];
  }
  if (near.color !== n - 1) {
    hurt(s);
    return [['bad', '顏色不對', 320, y]];
  }
  near.done = true;
  const good = off < 0.028;
  s.perfect += Number(good);
  s.score += good ? 8 : 5;
  if (s.bands.some((b) => !b.done)) return [['good', good ? '好直 +8' : '+5', 440, y]];
  s.made++;
  s.score += 10;
  s.wait = 0.9;
  return [['great', '畫好了 +10', 320, 70]];
};
export const press = (s: State, _: Side, __: Random, at?: Spot): Cue[] => {
  const i = hitAt(buttons, at);
  return i < 0 ? [] : digit(s, i + 1);
};
