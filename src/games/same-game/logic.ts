import type { Cue, Spot } from '../../game-kit/quick';
import type { TrayRules } from '../../game-kit/tray';
import { int, type Random } from '../../game-kit/random';
import { group, lower, settle, stack, type Stack } from '../../game-kit/stack';

/** 點一整塊同色的泡泡就消掉，一次越多分數越高；整欄空了會往左靠。 */
export const [WIDE, HIGH, CELL] = [12, 11, 40];
export interface State { score: number; over: boolean; stack: Stack; slide: Float32Array; hover: number; level: number; goal: number; best: number; undo: { cells: Int8Array; score: number } | undefined; back: number; rest: number; clean: number }
const fill = (level: number, random: Random) => {
  const b = stack(WIDE, HIGH);
  const kinds = level < 2 ? 4 : 5;
  for (let i = 0; i < b.cells.length; i++) {
    /* 有時候跟隔壁一樣，大塊才會多 */
    const near = random() < 0.24 && i % WIDE ? b.cells[i - 1]! : random() < 0.16 && i >= WIDE ? b.cells[i - WIDE]! : -1;
    b.cells[i] = near >= 0 ? near : int(0, kinds - 1, random);
    b.lift[i] = 12;
  }
  return b;
};
export const worth = (n: number) => (n < 2 ? 0 : (n - 1) ** 2 * 2);
export const goals = [1200, 3000, 4900, 6700, 8500];
export const stuck = (b: Stack) => !b.cells.some((c, i) => c >= 0 && ((i % WIDE < WIDE - 1 && b.cells[i + 1] === c) || b.cells[i + WIDE] === c));
const cellAt = (at: Spot) => {
  const [x, y] = [Math.floor(at.x / CELL), Math.floor((at.y - 40) / CELL)];
  return x < 0 || y < 0 || x >= WIDE || y >= HIGH ? -1 : y * WIDE + x;
};
const deal = (level: number, random: Random) => ({ level, stack: fill(level, random), slide: new Float32Array(WIDE), hover: -1, undo: undefined, rest: 0, goal: goals[level]! });
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, best: 0, back: 3, clean: 0, ...deal(0, random) }),
  down(s, at) {
    const b = s.stack;
    const i = cellAt(at);
    if (s.rest > 0 || i < 0 || b.cells[i]! < 0 || b.lift.some((x) => x > 0.5)) return [];
    const list = group(b, i);
    if (list.length < 2) return [['bad', '要兩個以上', at.x, at.y - 20]];
    s.undo = { cells: b.cells.slice(), score: s.score };
    for (const x of list) b.cells[x] = -1;
    settle(b);
    /* 空欄往左靠 */
    let to = 0;
    for (let x = 0; x < WIDE; x++) {
      if (b.cells[(HIGH - 1) * WIDE + x]! < 0) continue;
      if (to !== x) {
        for (let y = 0; y < HIGH; y++) {
          [b.cells[y * WIDE + to], b.lift[y * WIDE + to]] = [b.cells[y * WIDE + x]!, b.lift[y * WIDE + x]!];
          b.cells[y * WIDE + x] = -1;
          b.lift[y * WIDE + x] = 0;
        }
        s.slide[to] = x - to;
      }
      to++;
    }
    s.score += worth(list.length);
    s.best = Math.max(s.best, list.length);
    const cues: Cue[] = [[list.length > 9 ? 'great' : list.length > 4 ? 'good' : 'pop', `+${worth(list.length)}`, at.x, at.y - 10]];
    if (!stuck(b)) return cues;
    const left = b.cells.filter((c) => c >= 0).length;
    const extra = Math.max(0, 300 - left * 25);
    s.score += extra;
    s.clean += Number(!left);
    s.rest = 2.2;
    return [...cues, [s.score >= s.goal ? 'great' : 'over', left ? `剩 ${left} 個，加 ${extra} 分` : '全部清光！']];
  },
  choose(s) {
    if (!s.undo || !s.back || s.rest > 0) return [];
    s.stack.cells.set(s.undo.cells);
    s.stack.lift.fill(0);
    s.score = s.undo.score;
    s.undo = undefined;
    s.back--;
    return [['pop']];
  },
  step(s, dt, random, hand) {
    lower(s.stack, dt, 22);
    for (let i = 0; i < WIDE; i++) s.slide[i] = Math.max(0, s.slide[i]! - dt * 14);
    s.hover = cellAt(hand);
    if (s.rest <= 0 || (s.rest -= dt) > 0) return [];
    if (s.score < s.goal || s.level + 1 >= goals.length) {
      s.over = true;
      return [];
    }
    Object.assign(s, deal(s.level + 1, random));
    return [['great', `第 ${s.level + 1} 關`]];
  },
};
