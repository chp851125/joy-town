import { type Basic, type Cue, type Input, type Side } from '../../game-kit/quick';
import { shake, type Random } from '../../game-kit/random';

/** 棒球九宮格。十二顆球，按住瞄準時圈圈會縮小再放大，圈最小時放開最準。 */
export const BALLS = 12;
export const GRID = { x: 185, y: 70, c: 90 };
export const lines = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
export const cell = (i: number) => ({ x: GRID.x + (i % 3) * GRID.c + GRID.c / 2, y: GRID.y + Math.floor(i / 3) * GRID.c + GRID.c / 2 });
export interface State extends Basic { balls: number; open: boolean[]; t: number; aim: boolean; x: number; y: number; fly?: { t: number; fx: number; x: number; y: number }; made: number; streak: number }
export const create = (): State => ({ score: 0, over: false, balls: BALLS, open: Array(9).fill(false) as boolean[], t: 0, aim: false, x: 320, y: 200, made: 0, streak: 0 });
/** 現在的準度圈半徑 */
export const spread = (s: State) => 36 + 34 * (0.5 + 0.5 * Math.cos(s.t * 4.2));
export const press = (s: State, _side: Side): Cue[] => {
  if (s.fly || s.balls <= 0) return [];
  s.aim = true;
  s.t = 0;
  return [['tap']];
};
export const release = (s: State, random: Random): Cue[] => {
  if (!s.aim) return [];
  s.aim = false;
  s.balls--;
  const r = spread(s);
  /* 球會往下掉一點，瞄準中心偏上比較剛好 */
  s.fly = { t: 0, fx: 320, x: s.x + shake(random, r), y: s.y + 10 + shake(random, r) };
  return [['jump']];
};
export const linesOf = (open: boolean[]) => lines.filter((l) => l.every((i) => open[i])).length;
const land = (s: State): Cue[] => {
  const { x, y } = s.fly!;
  s.fly = undefined;
  const [col, row] = [Math.floor((x - GRID.x) / GRID.c), Math.floor((y - GRID.y) / GRID.c)];
  const inside = col >= 0 && col < 3 && row >= 0 && row < 3;
  const at = row * 3 + col;
  const cues: Cue[] = [];
  /* 打在框上會彈開 */
  const edge = Math.min((((x - GRID.x) % GRID.c) + GRID.c) % GRID.c, GRID.c - ((((x - GRID.x) % GRID.c) + GRID.c) % GRID.c)) < 5;
  if (!inside || edge) {
    s.streak = 0;
    cues.push(['bad', edge && inside ? '打到框！' : '壞球', x, y]);
  } else if (s.open[at]) {
    s.streak = 0;
    cues.push(['pop', '打過了', x, y]);
  } else {
    s.open[at] = true;
    s.streak++;
    const made = linesOf(s.open);
    const gain = 10 + (s.streak - 1) * 5 + (made - s.made) * 40;
    s.score += gain;
    cues.push([made > s.made ? 'great' : 'good', made > s.made ? `連線！+${gain}` : `+${gain}`, x, y]);
    s.made = made;
  }
  if (s.open.every(Boolean)) {
    s.score += 100 + s.balls * 30;
    s.over = true;
    cues.push(['great', '全部清光！', 320, 200]);
  } else if (s.balls <= 0) s.over = true;
  return cues;
};
export const step = (s: State, dt: number, _random: Random, input: Input): Cue[] => {
  if (s.fly) return (s.fly.t += dt * 2.4) >= 1 ? land(s) : [];
  if (s.aim) s.t += dt;
  s.x = input.x;
  s.y = Math.min(input.y, 400);
  return [];
};
