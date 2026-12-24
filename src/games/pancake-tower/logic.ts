import type { Cue, Spot } from '../../game-kit/quick';
import type { TrayRules } from '../../game-kit/tray';

/** 河內塔：把整疊鬆餅搬到最右邊的盤子，大的不能疊在小的上面。 */
export const LEVELS = [3, 4, 5, 6];
export interface State { score: number; over: boolean; level: number; plates: number[][]; from: number; moves: number; past: [number, number][]; wait: number; perfect: number }
export const best = (n: number) => 2 ** n - 1;
const deal = (level: number) => ({ level, plates: [Array.from({ length: LEVELS[level]! }, (_, i) => LEVELS[level]! - i), [], []] as number[][], from: -1, moves: 0, past: [] as [number, number][], wait: 0 });
export const plateAt = (at: Spot) => Math.max(0, Math.min(2, Math.floor(at.x / 160)));
export const canMove = (s: State, a: number, b: number) => a !== b && s.plates[a]!.length > 0 && (s.plates[b]!.at(-1) ?? 99) > s.plates[a]!.at(-1)!;
export const move = (s: State, a: number, b: number) => {
  if (!canMove(s, a, b)) return false;
  s.plates[b]!.push(s.plates[a]!.pop()!);
  s.past.push([a, b]);
  s.moves++;
  return true;
};
const tap = (s: State, i: number): Cue[] => {
  if (s.wait > 0) return [];
  if (s.from < 0) {
    if (!s.plates[i]!.length) return [];
    s.from = i;
    return [['tap']];
  }
  const from = s.from;
  s.from = -1;
  if (from === i) return [];
  if (!move(s, from, i)) return [['bad', '會壓扁', 80 + i * 160, 200]];
  if (s.plates[2]!.length < LEVELS[s.level]!) return [['pop']];
  const [n, low] = [s.moves, best(LEVELS[s.level]!)];
  s.score += Math.max(20, Math.round((LEVELS[s.level]! * 50 * low) / n));
  if (n === low) s.perfect++;
  s.wait = 1.6;
  return [['great', n === low ? '一步都沒浪費！' : '搬好了', 240, 120]];
};
export const rules: TrayRules<State> = {
  create: () => ({ score: 0, over: false, perfect: 0, ...deal(0) }),
  down: (s, at) => tap(s, plateAt(at)),
  up(s, at) {
    /* 也可以用拖的：放開時在別的盤子上就搬過去 */
    return s.from >= 0 && plateAt(at) !== s.from ? tap(s, plateAt(at)) : [];
  },
  choose(s, tool) {
    if (s.wait > 0) return [];
    if (tool === 1) Object.assign(s, deal(s.level));
    else {
      const last = s.past.pop();
      if (!last) return [['bad']];
      s.plates[last[0]]!.push(s.plates[last[1]]!.pop()!);
      s.moves--;
      s.from = -1;
    }
    return [];
  },
  step(s, dt) {
    if (s.wait <= 0 || (s.wait -= dt) > 0) return [];
    if (s.level + 1 >= LEVELS.length) s.over = true;
    else Object.assign(s, deal(s.level + 1));
    return [];
  },
};
