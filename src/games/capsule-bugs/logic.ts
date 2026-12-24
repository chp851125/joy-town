import type { Cue } from '../../game-kit/quick';
import type { TrayRules } from '../../game-kit/tray';
import { int, type Random } from '../../game-kit/random';
import { lines, stack, steer, steerChoose, steerDown, steerStep, steerTurn, steerUp, type Moves, type Stack, type Steer } from '../../game-kit/stack';

/** 兩色膠囊往下掉，同色連成四個就消掉，把瓶子裡的蛀蟲全部清乾淨。 */
export const [WIDE, HIGH, CELL, LEFT] = [8, 16, 30, 0];
/** 膠囊另一半在哪個方向：0 沒有、1 上、2 右、3 下、4 左；9 是蛀蟲 */
export const BUG = 9;
const step4 = [0, -WIDE, 1, WIDE, -1];
export interface State {
  score: number; over: boolean; level: number; stack: Stack; link: Int8Array; now: [number, number]; next: [number, number]; x: number; y: number; flat: boolean;
  mode: 'fall' | 'drop' | 'pop'; popping: number[]; wait: number; combo: number; count: number; control: Steer; between: number; won: boolean; gone: number;
}
export const LEVELS = 8;
export const bugs = (s: State) => s.link.reduce((sum, x, i) => sum + Number(x === BUG && s.stack.cells[i]! >= 0), 0);
const dose = (random: Random): [number, number] => [int(0, 2, random), int(0, 2, random)];
const bottle = (level: number, random: Random) => {
  const b = stack(WIDE, HIGH);
  const link = new Int8Array(WIDE * HIGH);
  const top = Math.max(5, 10 - Math.floor(level / 2));
  for (let n = 0, tries = 0; n < 4 + level * 4 && tries < 5000; tries++) {
    const i = int(top, HIGH - 1, random) * WIDE + int(0, WIDE - 1, random);
    if (b.cells[i]! >= 0) continue;
    b.cells[i] = n % 3;
    /* 不要一開始就有三個連在一起 */
    if (lines(b, 3).size) b.cells[i] = -1;
    else (link[i] = BUG), n++;
  }
  return { stack: b, link };
};
export const cells = (p: { x: number; y: number; flat: boolean }) => (p.flat ? [[p.x, p.y], [p.x + 1, p.y]] : [[p.x, p.y], [p.x, p.y - 1]]) as [number, number][];
const free = (s: State, p: { x: number; y: number; flat: boolean }) => cells(p).every(([x, y]) => x >= 0 && x < WIDE && y < HIGH && (y < 0 || s.stack.cells[y * WIDE + x]! < 0));
export const moves = (s: State): Moves => ({
  shift(way) {
    if (s.mode !== 'fall' || !free(s, { ...s, x: s.x + way })) return [];
    s.x += way;
    return [['tap']];
  },
  spin(way) {
    if (s.mode !== 'fall') return [];
    /* 直的轉成橫的時，靠右邊會往左讓一格 */
    for (const dx of [0, -1]) {
      if (!free(s, { x: s.x + dx, y: s.y, flat: !s.flat })) continue;
      if (s.flat === way > 0) s.now = [s.now[1], s.now[0]];
      Object.assign(s, { x: s.x + dx, flat: !s.flat });
      return [['tap']];
    }
    return [];
  },
  drop() {
    if (s.mode !== 'fall') return [];
    while (free(s, { ...s, y: s.y + 1 })) s.y++;
    lock(s);
    return [['pop']];
  },
});
const lock = (s: State) => {
  cells(s).forEach(([x, y], i) => {
    if (y < 0) return;
    s.stack.cells[y * WIDE + x] = s.now[i]!;
    s.link[y * WIDE + x] = s.flat ? (i ? 4 : 2) : i ? 3 : s.y > 0 ? 1 : 0;
  });
  Object.assign(s, { mode: 'drop', wait: 0, combo: 0 });
};
/** 沒有支撐的半顆或整顆往下一格，回傳有沒有動 */
export const sink = (b: Stack, link: Int8Array): boolean => {
  let moved = false;
  for (let i = b.cells.length - WIDE - 1; i >= 0; i--) {
    if (b.cells[i]! < 0 || link[i] === BUG || b.cells[i + WIDE]! >= 0) continue;
    const pair = link[i] === 2 || link[i] === 4 ? i + step4[link[i]!]! : -1;
    if (pair >= 0 && b.cells[pair + WIDE]! >= 0) continue;
    for (const j of pair >= 0 ? [i, pair] : [i]) {
      [b.cells[j + WIDE], link[j + WIDE], b.lift[j + WIDE]] = [b.cells[j]!, link[j]!, 1];
      b.cells[j] = -1;
      link[j] = 0;
    }
    moved = true;
  }
  return moved;
};
const deal = (s: State, random: Random) => {
  Object.assign(s, { now: s.next, next: dose(random), x: 3, y: 0, flat: true, mode: 'fall', wait: 0 });
  s.count++;
  return free(s, s);
};
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, level: 0, ...bottle(0, random), now: dose(random), next: dose(random), x: 3, y: 0, flat: true, mode: 'fall', popping: [], wait: 0, combo: 0, count: 0, control: steer(), between: 0, won: false, gone: 0 }),
  down(s, at) {
    steerDown(s.control, at);
    return [];
  },
  up: (s, at) => steerUp(s.control, at, 0, moves(s)),
  turn: (s, d) => steerTurn(s.control, d, moves(s)),
  space: (s) => moves(s).drop!(),
  choose: (s, tool) => steerChoose(tool, moves(s)),
  step(s, dt, random, hand) {
    if (s.between > 0) {
      if ((s.between -= dt) > 0) return [];
      if (!s.won || s.level + 1 >= LEVELS) {
        s.over = true;
        return [];
      }
      Object.assign(s, { level: s.level + 1, ...bottle(s.level + 1, random), won: false, count: 0, control: steer() });
      deal(s, random);
      return [];
    }
    const cues: Cue[] = steerStep(s.control, hand, dt, CELL, moves(s));
    if (s.mode !== 'fall' && s.control.drag) Object.assign(s.control, { y: hand.y, soft: false });
    s.wait += dt;
    if (s.mode === 'fall') {
      const pace = s.control.soft ? 0.035 : Math.max(0.16, 0.62 - s.level * 0.035 - s.count * 0.003);
      if (s.wait < pace) return cues;
      s.wait = 0;
      if (free(s, { ...s, y: s.y + 1 })) s.y++;
      else lock(s), cues.push(['tap']);
      return cues;
    }
    if (s.mode === 'drop') {
      if (s.wait < 0.07) return cues;
      s.wait = 0;
      if (sink(s.stack, s.link)) return cues;
      const hit = [...lines(s.stack, 4)];
      if (hit.length) {
        s.combo++;
        const found = hit.filter((i) => s.link[i] === BUG).length;
        s.gone += found;
        s.score += (found * 20 + hit.length * 2) * s.combo;
        Object.assign(s, { popping: hit, mode: 'pop' });
        cues.push([found ? 'great' : 'good', s.combo > 1 ? `${s.combo} 連！` : found > 1 ? `一次 ${found} 隻` : undefined, (hit[0]! % WIDE) * CELL, Math.floor(hit[0]! / WIDE) * CELL]);
        return cues;
      }
      if (!bugs(s)) {
        Object.assign(s, { won: true, between: 1.8 });
        s.score += 100 + s.level * 20;
        return [...cues, ['great', '瓶子清乾淨了！']];
      }
      if (!deal(s, random)) {
        s.between = 1.4;
        return [...cues, ['over', '塞滿了']];
      }
      return cues;
    }
    if (s.wait < 0.3) return cues;
    for (const i of s.popping) {
      const d = s.link[i]!;
      /* 另一半變成單獨一顆 */
      if (d > 0 && d < 5) s.link[i + step4[d]!] = 0;
      s.stack.cells[i] = -1;
      s.link[i] = 0;
    }
    Object.assign(s, { popping: [], mode: 'drop', wait: 0 });
    return cues;
  },
};
