import type { Cue } from '../../game-kit/quick';
import type { Random } from '../../game-kit/random';
import type { TrayRules } from '../../game-kit/tray';

/** 杯子裡有布丁：盯著藏布丁的杯子，換完位置再指出來。越後面越快、杯子越多。 */
export interface State {
  score: number; over: boolean; round: number; cups: number; /** 第幾個杯子現在在哪個位置 */ place: number[]; prize: number; swaps: number; swap: { a: number; b: number; t: number } | undefined;
  mode: 'show' | 'mix' | 'guess' | 'open'; t: number; picked: number; hearts: number;
}
export const cupsOf = (round: number) => (round < 4 ? 3 : round < 10 ? 4 : 5);
export const speed = (round: number) => Math.max(0.2, 0.62 - round * 0.035);
export const slotX = (count: number, i: number) => 240 + (i - (count - 1) / 2) * (count === 3 ? 140 : count === 4 ? 112 : 92);
const deal = (round: number, random: Random) => {
  const cups = cupsOf(round);
  return { round, cups, place: Array.from({ length: cups }, (_, i) => i), prize: Math.floor(random() * cups), swaps: 4 + Math.floor(round * 0.8), swap: undefined, mode: 'show' as const, t: 1.3, picked: -1 };
};
export const where = (s: State, cup: number) => {
  const x = slotX(s.cups, s.place[cup]!);
  const w = s.swap;
  if (!w || (cup !== w.a && cup !== w.b)) return { x, y: 270, front: 0 };
  const to = slotX(s.cups, s.place[cup === w.a ? w.b : w.a]!);
  const k = (1 - Math.cos(Math.min(1, w.t) * Math.PI)) / 2;
  const side = cup === w.a ? 1 : -1;
  return { x: x + (to - x) * k, y: 270 + Math.sin(k * Math.PI) * 58 * side, front: side };
};
const guess = (s: State, cup: number): Cue[] => {
  if (s.mode !== 'guess' || cup < 0) return [];
  Object.assign(s, { picked: cup, mode: 'open', t: 1.5 });
  if (cup === s.prize) {
    const won = 10 + s.round * 5;
    s.score += won;
    return [['great', `布丁！+${won}`, slotX(s.cups, s.place[cup]!), 150]];
  }
  s.hearts--;
  return [['bad', '空的', slotX(s.cups, s.place[cup]!), 150]];
};
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, hearts: 3, ...deal(0, random) }),
  down(s, at) {
    const near = Array.from({ length: s.cups }, (_, i) => i).filter((i) => Math.abs(slotX(s.cups, s.place[i]!) - at.x) < 50 && at.y > 160 && at.y < 380);
    return guess(s, near[0] ?? -1);
  },
  step(s, dt, random) {
    if (s.mode === 'guess') return [];
    if (s.mode === 'mix') {
      const w = s.swap!;
      if ((w.t += dt / speed(s.round)) < 1) return [];
      [s.place[w.a], s.place[w.b]] = [s.place[w.b]!, s.place[w.a]!];
      s.swap = undefined;
      if (--s.swaps <= 0) {
        s.mode = 'guess';
        return [['pop']];
      }
    } else {
      if ((s.t -= dt) > 0) return [];
      if (s.mode === 'open') {
        if (s.hearts <= 0) s.over = true;
        else Object.assign(s, deal(s.picked === s.prize ? s.round + 1 : s.round, random));
        return [];
      }
      s.mode = 'mix';
    }
    const a = Math.floor(random() * s.cups);
    s.swap = { a, b: (a + 1 + Math.floor(random() * (s.cups - 1))) % s.cups, t: 0 };
    return [['tap']];
  },
};
