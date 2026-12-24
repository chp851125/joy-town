import type { Cue } from '../../game-kit/quick';
import type { TrayRules } from '../../game-kit/tray';
import { int, type Random } from '../../game-kit/random';
import { lines, lower, settle, stack, steer, steerChoose, steerDown, steerStep, steerTurn, steerUp, type Moves, type Stack, type Steer } from '../../game-kit/stack';

/** 一串三顆丸子往下掉，轉是換三顆的順序。直的、橫的、斜的三顆同色就吃掉。 */
export const [WIDE, HIGH, CELL] = [6, 13, 36];
/** 七彩丸子落在誰上面，就吃掉場上所有那一色 */
export const RAINBOW = 6;
export interface State {
  score: number; over: boolean; stack: Stack; now: number[]; next: number[]; x: number; y: number; mode: 'fall' | 'settle' | 'pop'; popping: number[];
  wait: number; combo: number; best: number; eaten: number; count: number; control: Steer; ending: number;
}
export const level = (s: State) => Math.min(14, Math.floor(s.eaten / 24));
const skewer = (s: Pick<State, 'eaten' | 'count'>, random: Random): number[] => {
  if (s.count > 0 && s.count % 24 === 0) return [RAINBOW, RAINBOW, RAINBOW];
  const kinds = s.eaten > 90 ? 5 : s.eaten > 40 ? 4 : 3;
  return Array.from({ length: 3 }, () => int(0, kinds, random));
};
const free = (s: State, x: number, y: number) => x >= 0 && x < WIDE && Math.ceil(y) < HIGH && (y < 0 || s.stack.cells[Math.ceil(y) * WIDE + x]! < 0);
export const moves = (s: State): Moves => ({
  shift(way) {
    if (s.mode !== 'fall' || !free(s, s.x + way, s.y)) return [];
    s.x += way;
    return [['tap']];
  },
  spin(way) {
    if (s.mode !== 'fall') return [];
    s.now = way > 0 ? [s.now[2]!, s.now[0]!, s.now[1]!] : [s.now[1]!, s.now[2]!, s.now[0]!];
    return [['tap']];
  },
  drop() {
    if (s.mode !== 'fall') return [];
    while (free(s, s.x, s.y + 1)) s.y++;
    lock(s);
    return [['pop']];
  },
});
/** now[0] 在最上面，y 是最下面那顆的位置 */
const lock = (s: State) => {
  const bottom = Math.ceil(s.y);
  Object.assign(s, { mode: 'settle', wait: 0, combo: 0, popping: [] });
  if (s.now[0] === RAINBOW) {
    const under = s.stack.cells[(bottom + 1) * WIDE + s.x] ?? -1;
    s.popping = Array.from(s.stack.cells.keys()).filter((i) => under >= 0 && s.stack.cells[i] === under);
    s.score += s.popping.length * 5;
    return;
  }
  s.now.forEach((c, i) => {
    const y = bottom - 2 + i;
    if (y >= 0) s.stack.cells[y * WIDE + s.x] = c;
  });
  if (bottom < 2) s.ending = 1.3;
};
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, stack: stack(WIDE, HIGH), now: skewer({ eaten: 0, count: 0 }, random), next: skewer({ eaten: 0, count: 0 }, random), x: 2, y: -1, mode: 'fall', popping: [], wait: 0, combo: 0, best: 0, eaten: 0, count: 1, control: steer(), ending: 0 }),
  down(s, at) {
    steerDown(s.control, at);
    return [];
  },
  up: (s, at) => steerUp(s.control, at, 0, moves(s)),
  turn: (s, d) => steerTurn(s.control, d, moves(s)),
  space: (s) => moves(s).drop!(),
  choose: (s, tool) => steerChoose(tool, moves(s)),
  step(s, dt, random, hand) {
    const cues: Cue[] = steerStep(s.control, hand, dt, CELL, moves(s));
    if (s.mode !== 'fall' && s.control.drag) Object.assign(s.control, { y: hand.y, soft: false });
    if (s.mode === 'fall') {
      const pace = s.control.soft ? 22 : 1.5 + level(s) * 0.45;
      if (free(s, s.x, s.y + dt * pace)) s.y += dt * pace;
      else if ((s.wait += dt * (s.control.soft ? 4 : 1)) > 0.35) lock(s), cues.push(['tap']);
      return cues;
    }
    if (s.mode === 'pop') {
      if ((s.wait += dt) < 0.32) return cues;
      for (const i of s.popping) s.stack.cells[i] = -1;
      settle(s.stack);
      Object.assign(s, { popping: [], mode: 'settle', wait: 0 });
      return cues;
    }
    if (lower(s.stack, dt)) return cues;
    const hit = s.popping.length ? s.popping : [...lines(s.stack, 3, true)];
    if (hit.length) {
      s.combo++;
      s.best = Math.max(s.best, s.combo);
      s.eaten += hit.length;
      s.score += hit.length * 3 * s.combo ** 2;
      s.ending = 0;
      Object.assign(s, { popping: hit, mode: 'pop', wait: 0 });
      return [...cues, [s.combo > 1 ? 'great' : 'good', s.combo > 1 ? `${s.combo} 連！` : undefined, (hit[0]! % WIDE) * CELL + 20, Math.floor(hit[0]! / WIDE) * CELL]];
    }
    if (s.ending > 0) {
      if ((s.ending -= dt) <= 0) s.over = true;
      return cues;
    }
    s.count++;
    Object.assign(s, { now: s.next, x: 2, y: -1, mode: 'fall', wait: 0 });
    s.next = skewer(s, random);
    if (s.stack.cells[2]! >= 0) s.ending = 1.3, (s.mode = 'settle');
    return s.ending ? [...cues, ['over', '滿出來了']] : cues;
  },
};
