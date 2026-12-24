import { hurt, type Basic, type Cue, type Side } from '../../game-kit/quick';
import { type Random } from '../../game-kit/random';

/** 熱舞。先看前面兩位舉手，再照著同樣的順序和拍子舉。 */
export interface State extends Basic { hearts: number; moves: (-1 | 1)[]; phase: 'show' | 'copy' | 'rest'; t: number; beat: number; done: number; pose: Side; poseT: number; round: number }
const next = (s: State, random: Random) => {
  s.round++;
  s.moves = Array.from({ length: Math.min(8, 2 + Math.floor((s.round + 1) / 2)) }, () => (random() < 0.5 ? -1 : 1));
  s.beat = Math.max(0.34, 0.68 - s.round * 0.022);
  Object.assign(s, { phase: 'show', t: -s.beat, done: 0 });
};
export const create = (random: Random): State => {
  const s: State = { score: 0, over: false, hearts: 3, moves: [], phase: 'show', t: 0, beat: 0.6, done: 0, pose: 0, poseT: 0, round: 0 };
  next(s, random);
  return s;
};
/** 示範時現在要舉哪隻手 */
export const leader = (s: State): Side => {
  if (s.phase !== 'show' || s.t < 0) return 0;
  const i = Math.floor(s.t / s.beat);
  return s.t % s.beat < s.beat * 0.7 ? (s.moves[i] ?? 0) : 0;
};
const fail = (s: State, text: string): Cue[] => {
  hurt(s);
  Object.assign(s, { phase: 'rest', t: 0, done: -1 });
  return [['bad', text, 440, 170]];
};
export const WINDOW = 0.24;
export const press = (s: State, side: Side): Cue[] => {
  if (s.phase !== 'copy' || !side) return [];
  s.pose = side;
  s.poseT = 0.22;
  const off = s.t - s.done * s.beat;
  if (side !== s.moves[s.done]) return fail(s, '舉錯手');
  if (Math.abs(off) > WINDOW) return fail(s, off < 0 ? '太快了' : '太慢了');
  s.done++;
  s.score++;
  if (s.done < s.moves.length) return [['tap']];
  Object.assign(s, { phase: 'rest', t: 0 });
  return [['great', '跳得好！', 440, 170]];
};
export const step = (s: State, dt: number, random: Random): Cue[] => {
  const before = s.t;
  s.t += dt;
  if ((s.poseT -= dt) <= 0) s.pose = 0;
  if (s.phase === 'show') {
    if (s.t >= s.moves.length * s.beat) Object.assign(s, { phase: 'copy', t: -s.beat });
    else if (s.t >= 0 && Math.floor(before / s.beat) !== Math.floor(s.t / s.beat)) return [['jump']];
  } else if (s.phase === 'copy') {
    if (s.t - s.done * s.beat > WINDOW) return fail(s, '太慢了');
  } else if (s.t > 0.8) next(s, random);
  return [];
};
