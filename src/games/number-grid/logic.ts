import type { Cue, Spot } from '../../game-kit/quick';
import { shuffle, type Random } from '../../game-kit/random';
import type { TrayRules } from '../../game-kit/tray';

/** 數字快點：從 1 照順序點到最後。四回合：小格、大格、倒著點、點過就換位置。 */
export const ROUNDS = [
  { n: 4, name: '1 點到 16', back: false, mix: false, par: 14 }, { n: 5, name: '1 點到 25', back: false, mix: false, par: 26 },
  { n: 5, name: '25 倒著點到 1', back: true, mix: false, par: 28 }, { n: 5, name: '每點五個就換位置', back: false, mix: true, par: 32 },
];
export interface State { score: number; over: boolean; round: number; cells: number[]; next: number; t: number; rest: number; times: number[]; wrong: number; shook: number }
const deal = (round: number, random: Random) => {
  const { n, back } = ROUNDS[round]!;
  return { round, cells: shuffle(Array.from({ length: n * n }, (_, i) => i + 1), random), next: back ? n * n : 1, t: 0, rest: 1.4, shook: -1 };
};
export const left = (s: State) => { const { n, back } = ROUNDS[s.round]!; return back ? s.next : n * n + 1 - s.next; };
export const spot = (round: number, i: number) => { const { n } = ROUNDS[round]!; const c = 452 / n; return { x: 14 + (i % n) * c, y: 14 + Math.floor(i / n) * c, c }; };
export const cellAt = (s: State, at: Spot) => { const { n } = ROUNDS[s.round]!; const c = 452 / n; const [x, y] = [Math.floor((at.x - 14) / c), Math.floor((at.y - 14) / c)]; return x < 0 || y < 0 || x >= n || y >= n ? -1 : y * n + x; };
export const gone = (s: State, value: number) => (ROUNDS[s.round]!.back ? value > s.next : value < s.next);
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, times: [], wrong: 0, ...deal(0, random) }),
  down(s, at, random): Cue[] {
    const i = cellAt(s, at);
    if (s.rest > 0 || i < 0 || gone(s, s.cells[i]!)) return [];
    const kind = ROUNDS[s.round]!;
    if (s.cells[i] !== s.next) {
      s.t += 1;
      s.wrong++;
      s.shook = i;
      return [['bad', '+1 秒', at.x, at.y]];
    }
    s.next += kind.back ? -1 : 1;
    s.shook = -1;
    if (left(s) > 0) {
      if (kind.mix && s.next % 5 === 1) s.cells = shuffle(s.cells, random);
      return [['tap']];
    }
    const won = Math.max(30, Math.round((200 * kind.par) / Math.max(kind.par * 0.5, s.t)));
    s.score += won;
    s.times.push(s.t);
    if (s.round + 1 >= ROUNDS.length) s.over = true;
    else Object.assign(s, deal(s.round + 1, random));
    return [['great', `${s.times.at(-1)!.toFixed(1)} 秒`, 240, 200]];
  },
  step(s, dt) {
    if (s.rest > 0) s.rest -= dt;
    else if ((s.t += dt) > 180) s.over = true;
    return [];
  },
};
