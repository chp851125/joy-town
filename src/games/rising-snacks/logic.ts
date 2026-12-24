import type { Cue, Spot } from '../../game-kit/quick';
import type { TrayRules } from '../../game-kit/tray';
import { int, type Random } from '../../game-kit/random';
import { lines, lower, settle, stack, type Stack } from '../../game-kit/stack';

/** 點心從下面一直推上來。左右對調，三個同樣的連成一線就吃掉，碰到最上面就結束。 */
export const [WIDE, HIGH, CELL, LEFT] = [6, 12, 40, 20];
export const KINDS = 5;
export interface State {
  score: number; over: boolean; time: number; stack: Stack; rise: number; popping: Map<number, number>; chain: number; best: number; eaten: number;
  cursor: { x: number; y: number }; grab: { x: number; y: number } | undefined; danger: number; push: boolean; pause: number;
}
/** 最下面多一列還沒推上來的 */
const row = (b: Stack, y: number, random: Random) => {
  for (let x = 0; x < WIDE; x++)
    for (let n = 0; n < 40; n++) {
      const c = int(0, KINDS - 1, random);
      const i = y * WIDE + x;
      if (x > 1 && b.cells[i - 1] === c && b.cells[i - 2] === c) continue;
      if (y > 1 && b.cells[i - WIDE] === c && b.cells[i - WIDE * 2] === c) continue;
      b.cells[i] = c;
      break;
    }
};
export const level = (s: State) => Math.min(12, Math.floor(s.time / 25));
/** 指到的格子，rise 是已經往上推了多少 */
export const cellOf = (s: State, at: Spot) => ({ x: Math.floor((at.x - LEFT) / CELL), y: Math.floor(at.y / CELL + s.rise) });
export const swap = (s: State, x: number, y: number): Cue[] => {
  if (x < 0 || x >= WIDE - 1 || y < 0 || y >= HIGH) return [];
  const [a, b] = [y * WIDE + x, y * WIDE + x + 1];
  const { cells, lift } = s.stack;
  if (s.popping.has(a) || s.popping.has(b) || lift[a]! > 0 || lift[b]! > 0 || cells[a] === cells[b]) return [];
  [cells[a], cells[b]] = [cells[b]!, cells[a]!];
  return [['tap']];
};
export const rules: TrayRules<State> = {
  create(random) {
    const b = stack(WIDE, HIGH + 1);
    for (let y = HIGH - 5; y <= HIGH; y++) row(b, y, random);
    return { score: 0, over: false, time: 0, stack: b, rise: 0, popping: new Map(), chain: 0, best: 1, eaten: 0, cursor: { x: 2, y: 8 }, grab: undefined, danger: 0, push: false, pause: 0 };
  },
  down(s, at) {
    const c = cellOf(s, at);
    if (c.x < 0 || c.x >= WIDE || c.y < 0 || c.y >= HIGH) return [];
    s.grab = c;
    s.cursor = { x: Math.min(WIDE - 2, c.x), y: c.y };
    return [];
  },
  up(s) {
    s.grab = undefined;
    return [];
  },
  turn(s, d) {
    if (d === 'left') s.cursor.x = Math.max(0, s.cursor.x - 1);
    if (d === 'right') s.cursor.x = Math.min(WIDE - 2, s.cursor.x + 1);
    if (d === 'up') s.cursor.y = Math.max(0, s.cursor.y - 1);
    if (d === 'down') s.cursor.y = Math.min(HIGH - 1, s.cursor.y + 1);
    return [];
  },
  space: (s) => swap(s, s.cursor.x, s.cursor.y),
  choose(s, tool) {
    if (tool === 0) s.push = true;
    return tool === 1 ? swap(s, s.cursor.x, s.cursor.y) : [];
  },
  step(s, dt, random, hand) {
    s.time += dt;
    const cues: Cue[] = [];
    if (s.grab && hand.hold) {
      const to = Math.max(0, Math.min(WIDE - 1, Math.floor((hand.x - LEFT) / CELL)));
      while (to !== s.grab.x) {
        const way = to > s.grab.x ? 1 : -1;
        const done = swap(s, Math.min(s.grab.x, s.grab.x + way), s.grab.y);
        if (!done.length) break;
        cues.push(...done);
        s.grab.x += way;
        s.cursor = { x: Math.min(WIDE - 2, s.grab.x), y: s.grab.y };
      }
    }
    const { cells } = s.stack;
    /* 正在消掉的倒數，時間到才真的拿掉 */
    for (const [i, left] of s.popping) {
      if (left - dt > 0) s.popping.set(i, left - dt);
      else cells[i] = -1, s.popping.delete(i);
    }
    if (!s.popping.size && settle(s.stack) && s.grab) s.grab = undefined;
    const falling = lower(s.stack, dt, 16);
    if (!falling && !s.popping.size) {
      /* 還沒推上來的那一列不算 */
      const hit = [...lines({ ...s.stack, h: HIGH, cells: cells.subarray(0, HIGH * WIDE) }, 3)];
      if (hit.length) {
        s.chain++;
        s.best = Math.max(s.best, s.chain);
        s.eaten += hit.length;
        const won = hit.length * 5 * s.chain + (hit.length > 3 ? (hit.length - 3) * 15 : 0);
        s.score += won;
        s.pause = Math.max(s.pause, (hit.length > 3 ? 0.6 : 0) + (s.chain > 1 ? s.chain * 0.7 : 0));
        for (const i of hit) s.popping.set(i, 0.42);
        const at = hit[Math.floor(hit.length / 2)]!;
        cues.push([s.chain > 1 ? 'great' : 'good', s.chain > 1 ? `${s.chain} 連鎖` : hit.length > 3 ? `一次 ${hit.length} 個` : undefined, LEFT + (at % WIDE) * CELL + 20, (Math.floor(at / WIDE) - s.rise) * CELL]);
      } else s.chain = 0;
    }
    if (s.popping.size || falling) return cues;
    const full = cells.subarray(0, WIDE).some((c) => c >= 0);
    if (full) {
      s.push = false;
      if ((s.danger += dt) > 2.2) (s.over = true), cues.push(['over', '頂到天花板了']);
      return cues;
    }
    s.danger = 0;
    if (!s.push && (s.pause -= dt) > 0) return cues;
    s.rise += dt * (s.push ? 5 : 0.11 + level(s) * 0.028);
    if (s.rise < 1) return cues;
    s.rise = 0;
    if (s.push) s.score += 1;
    s.push = false;
    cells.copyWithin(0, WIDE);
    row(s.stack, HIGH, random);
    s.cursor.y = Math.max(0, s.cursor.y - 1);
    if (s.grab) s.grab.y--;
    return cues;
  },
};
