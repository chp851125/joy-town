import type { Basic, Cue, Input } from '../../game-kit/quick';
import { between, type Random } from '../../game-kit/random';

/** 高空彈跳。按住拉緊繩子減速，停在越靠近水面的地方分數越高，碰到水就沒分。 */
export const ROUNDS = 5;
export interface State extends Basic { round: number; height: number; y: number; v: number; brake: number; mode: 'ready' | 'fall' | 'rest'; rest: number; marks: number[]; pulled: boolean; wind: number }
const setup = (s: State, random: Random) => Object.assign(s, { height: 60 + s.round * 35 + between(0, 30, random), y: 0, v: 0, mode: 'ready', pulled: false, brake: between(20, 27, random) });
export const create = (random: Random): State => {
  const s = { score: 0, over: false, round: 0, marks: [], rest: 0, wind: 0 } as unknown as State;
  setup(s, random);
  return s;
};
export const press = (s: State): Cue[] => {
  if (s.mode !== 'ready') return [];
  s.mode = 'fall';
  s.wind = 0.35;
  return [['jump']];
};
/** 差幾公尺換算成分數 */
export const worth = (gap: number) => (gap <= 0 ? 0 : Math.max(5, Math.round(100 - gap * 4)));
export const step = (s: State, dt: number, random: Random, input: Input): Cue[] => {
  if (s.mode === 'ready') return [];
  if (s.mode === 'rest') {
    if ((s.rest -= dt) > 0) return [];
    if (s.round >= ROUNDS) s.over = true;
    else setup(s, random);
    return [];
  }
  /* 跳下去那一下的按住不算 */
  s.wind = Math.max(0, s.wind - dt);
  const pull = input.hold && !s.wind;
  if (pull) s.pulled = true;
  s.v = Math.max(0, s.v + (pull ? -s.brake : 9.8) * dt);
  s.y += s.v * dt;
  const wet = s.y >= s.height;
  if (!wet && !(s.pulled && s.v < 0.4)) return [];
  const gap = wet ? 0 : s.height - s.y;
  const points = worth(gap);
  s.marks.push(points);
  s.score += points;
  s.round++;
  s.mode = 'rest';
  s.rest = 1.5;
  return wet ? [['splash', '下水了，0 分', 320, 260]] : [[points > 85 ? 'great' : 'good', `差 ${gap.toFixed(1)} 公尺 +${points}`, 320, 260]];
};
