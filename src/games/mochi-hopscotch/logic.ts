import { hurt, type Basic, type Cue, type Side } from '../../game-kit/quick';
import type { Random } from '../../game-kit/random';

/** 水上跳格子。一根木樁用左鍵單腳跳，兩根用右鍵雙腳跳；木樁會一直往後漂。 */
export const GAP = 130;
export interface State extends Basic { hearts: number; stumps: (1 | 2)[]; shift: number; speed: number; hop: number; safe: number }
const more = (s: State, random: Random) => {
  while (s.stumps.length < 8) s.stumps.push(random() < 0.5 ? 1 : 2);
};
export const create = (random: Random): State => {
  const s: State = { score: 0, over: false, hearts: 3, stumps: [1], shift: 0, speed: 60, hop: 0, safe: 0 };
  more(s, random);
  return s;
};
const advance = (s: State, random: Random) => {
  s.stumps.shift();
  more(s, random);
  s.shift = Math.max(-GAP, s.shift - GAP);
  s.hop = 1;
};
export const press = (s: State, side: Side, random: Random): Cue[] => {
  if (!side || s.safe) return [];
  const ok = s.stumps[1] === (side < 0 ? 1 : 2);
  advance(s, random);
  s.speed = Math.min(430, 60 + s.score * 4.2);
  if (ok) {
    s.score++;
    return [['tap']];
  }
  s.safe = 0.7;
  s.shift = -GAP;
  hurt(s);
  return [['splash', side < 0 ? '要雙腳！' : '要單腳！', 260, 220]];
};
/** shift 是腳下的木樁往左漂了多遠，超過 180 就漂出去 */
export const step = (s: State, dt: number, random: Random): Cue[] => {
  s.hop = Math.max(0, s.hop - dt * 7);
  if (s.safe) {
    s.safe = Math.max(0, s.safe - dt);
    return [];
  }
  if (s.score) s.shift += s.speed * dt;
  if (s.shift < 180) return [];
  advance(s, random);
  s.shift = -GAP;
  s.safe = 0.7;
  hurt(s);
  return [['splash', '漂走了', 200, 220]];
};
