import type { Basic, Cue, Side } from '../../game-kit/quick';
import type { Random } from '../../game-kit/random';

/** 跳獨木。下一根在左邊就往左跳、在右邊就往右跳，停太久會跟著木頭掉下瀑布。 */
export interface State extends Basic { path: (-1 | 1)[]; left: number; hop: number; from: number; at: number; wrong: Side; combo: number }
const more = (s: State, random: Random) => {
  while (s.path.length < 9) s.path.push(random() < 0.5 ? -1 : 1);
};
export const create = (random: Random): State => {
  const s: State = { score: 0, over: false, path: [], left: 1, hop: 0, from: 0, at: 0, wrong: 0, combo: 0 };
  more(s, random);
  return s;
};
/** 木頭撐得住幾秒 */
export const patience = (s: State) => Math.max(0.42, 2.4 / (1 + s.score * 0.02));
export const press = (s: State, side: Side, random: Random): Cue[] => {
  if (!side) return [];
  if (side !== s.path[0]) {
    s.over = true;
    s.wrong = side;
    s.hop = 1;
    return [['splash', '跳空了', 320, 220]];
  }
  s.path.shift();
  more(s, random);
  s.score++;
  s.from = -side;
  s.hop = 1;
  s.left = Math.min(1, s.left + 0.55);
  return s.score % 25 ? [['tap']] : [['great', `${s.score} 根！`, 320, 160]];
};
export const step = (s: State, dt: number): Cue[] => {
  s.hop = Math.max(0, s.hop - dt * 8);
  if (s.score) s.left -= dt / patience(s);
  if (s.left > 0) return [];
  s.over = true;
  return [['splash', '掉下瀑布了', 320, 220]];
};
