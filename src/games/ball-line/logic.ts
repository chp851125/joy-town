import { clamp } from '../../game-kit/pen';
import { type Basic, type Cue, type Input, type Side } from '../../game-kit/quick';
import { shake, type Random } from '../../game-kit/random';

/** 推球連線。左右選位置，按住集力，力氣決定滾到第幾排。十六個洞，連成線就有獎。 */
export const N = 4;
export const BALLS = 12;
export const hole = (i: number) => ({ x: 200 + (i % N) * 80, y: 82 + Math.floor(i / N) * 62 });
export const lines = [
  ...[0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => r * 4 + c)),
  ...[0, 1, 2, 3].map((c) => [0, 1, 2, 3].map((r) => r * 4 + c)),
  [0, 5, 10, 15], [3, 6, 9, 12],
];
export const prizes = [['金賞', 4], ['銀賞', 3], ['銅賞', 2]] as const;
export interface State extends Basic { balls: number; full: boolean[]; x: number; hold: boolean; t: number; power: number; roll?: { t: number; x: number; to: number; tx: number; ty: number } | undefined; made: number }
export const create = (): State => ({ score: 0, over: false, balls: BALLS, full: Array(16).fill(false) as boolean[], x: 320, hold: false, t: 0, power: 0, made: 0 });
export const press = (s: State, _side: Side): Cue[] => {
  if (s.roll || s.balls <= 0) return [];
  s.hold = true;
  s.t = 0;
  return [['tap']];
};
/** 這個力道會到第幾排（0 是最後面），力道條的四格 */
export const rowOf = (power: number) => clamp(3 - Math.floor(power * 4), 0, 3);
export const countLines = (full: boolean[]) => lines.filter((l) => l.every((i) => full[i])).length;
export const release = (s: State, random: Random): Cue[] => {
  if (!s.hold) return [];
  s.hold = false;
  s.balls--;
  const col = clamp(Math.round((s.x + shake(random, 20) - 200) / 80), 0, 3);
  const row = rowOf(clamp(s.power + shake(random, 0.09), 0, 0.999));
  /* 洞滿了就往旁邊滾 */
  const near = Array.from({ length: 16 }, (_, i) => i).filter((i) => !s.full[i]).sort((a, b) => Math.abs((a % 4) - col) * 1.1 + Math.abs(Math.floor(a / 4) - row) - Math.abs((b % 4) - col) * 1.1 - Math.abs(Math.floor(b / 4) - row));
  const to = near[0]!;
  s.roll = { t: 0, x: s.x, to, tx: hole(to).x, ty: hole(to).y };
  return [['jump']];
};
export const step = (s: State, dt: number, _random: Random, input: Input): Cue[] => {
  if (s.hold) {
    s.t += dt * 1.15;
    s.power = 1 - Math.abs((s.t % 2) - 1);
  } else if (!s.roll) {
    s.power = 0;
    s.x = clamp(input.keys ? s.x + input.keys * dt * 260 : input.x, 180, 460);
  }
  if (!s.roll || (s.roll.t += dt * 1.5) < 1) return [];
  const { to, tx, ty } = s.roll;
  s.roll = undefined;
  s.full[to] = true;
  const made = countLines(s.full);
  const gain = 5 + (made - s.made) * 50;
  s.score += gain;
  const cues: Cue[] = [[made > s.made ? 'great' : 'good', made > s.made ? `${made} 條線！` : '進洞', tx, ty - 30]];
  s.made = made;
  if (s.balls <= 0) s.over = true;
  return cues;
};
export const prize = (n: number) => prizes.find(([, need]) => n >= need)?.[0];
