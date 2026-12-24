import type { Basic, Cue, Side } from '../../game-kit/quick';
import type { Random } from '../../game-kit/random';

/** 敲年糕塔。從最下面一層一層敲掉，有刺的那一邊不能敲。 */
export const TIME = 6;
export interface Layer { thorn: Side; hard: number; color: number; gold: boolean }
export interface State extends Basic { layers: Layer[]; time: number; combo: number; chips: { side: Side; layer: Layer; age: number }[]; drop: number; hammer: Side; swing: number; crash: boolean; started: boolean }
const make = (s: { score: number }, before: Layer | undefined, random: Random): Layer => {
  const risk = Math.min(0.72, 0.35 + s.score * 0.002);
  const thorn = random() < risk ? (random() < (before?.thorn ? 0.62 : 0.5) ? ((before?.thorn || 1) as Side) : (-(before?.thorn || 1) as Side)) : 0;
  return { thorn, hard: s.score > 30 && random() < 0.12 ? 2 : 1, color: Math.floor(random() * 5), gold: random() < 0.05 };
};
export const create = (random: Random): State => {
  const s: State = { score: 0, over: false, layers: [], time: TIME, combo: 0, chips: [], drop: 0, hammer: 1, swing: 0, crash: false, started: false };
  for (let i = 0; i < 9; i++) s.layers.push(i < 2 ? { thorn: 0, hard: 1, color: i, gold: false } : make(s, s.layers.at(-1), random));
  return s;
};
export const step = (s: State, dt: number): Cue[] => {
  s.swing = Math.max(0, s.swing - dt);
  s.drop = Math.max(0, s.drop - dt * 9);
  for (const c of s.chips) c.age += dt;
  s.chips = s.chips.filter((c) => c.age < 0.7);
  if (!s.started) return [];
  s.time -= dt * Math.min(2.1, 0.9 + s.score * 0.007);
  if (s.time > 0) return [];
  s.time = 0;
  s.over = true;
  return [['over', '太慢了', 320, 160]];
};
export const press = (s: State, side: Side, random: Random): Cue[] => {
  if (!side) return [];
  s.started = true;
  s.hammer = side;
  s.swing = 0.12;
  const layer = s.layers[0]!;
  if (layer.thorn === side) {
    s.over = s.crash = true;
    return [['over', '敲到刺了', 320 + side * 90, 300]];
  }
  if (--layer.hard > 0) return [['tap', '好硬', 320 + side * 80, 320]];
  s.layers.shift();
  s.layers.push(make(s, s.layers.at(-1), random));
  s.chips.push({ side: -side as Side, layer, age: 0 });
  s.drop = 1;
  s.combo++;
  s.score += layer.gold ? 5 : 1;
  s.time = Math.min(TIME, s.time + 0.4 + (layer.gold ? 1 : 0));
  if (layer.gold) return [['great', '+5', 320, 250]];
  return s.combo % 50 ? [['pop']] : [['great', `敲了 ${s.combo} 層`, 320, 140]];
};
