import type { Basic, Cue } from '../../game-kit/quick';
import type { Random } from '../../game-kit/random';

/** 搖呼拉圈。星星轉到正前方時扭一下，圈會升高；不扭會慢慢掉。phase 每轉一圈加 1，整數就是正前方。 */
export const [GREAT, GOOD] = [0.05, 0.13];
export interface State extends Basic { phase: number; high: number; laps: number; used: number; kick: number; combo: number; most: number }
export const create = (_: Random): State => ({ score: 0, over: false, phase: 0.4, high: 0.75, laps: 0, used: 0, kick: 0, combo: 0, most: 0 });
export const speed = (s: State) => Math.min(2, 0.85 + s.laps * 0.018);
export const press = (s: State): Cue[] => {
  const lap = Math.round(s.phase);
  const off = Math.abs(s.phase - lap);
  s.kick = 1;
  if (off > GOOD || lap === s.used) {
    s.high -= 0.12;
    s.combo = 0;
    return [['bad', '扭錯邊了', 320, 120]];
  }
  s.used = lap;
  s.laps++;
  s.combo++;
  s.most = Math.max(s.most, s.combo);
  const great = off < GREAT;
  s.high = Math.min(1, s.high + (great ? 0.27 : 0.19));
  s.score += great ? 3 : 1;
  return [great && s.combo % 10 === 0 ? ['great', `連續 ${s.combo} 圈！`, 320, 110] : great ? ['good', '剛好', 320, 120] : ['tap']];
};
export const step = (s: State, dt: number): Cue[] => {
  s.phase += speed(s) * dt;
  s.kick = Math.max(0, s.kick - dt * 5);
  s.high -= (0.15 + s.laps * 0.0042) * dt;
  if (s.high > 0) return [];
  s.over = true;
  return [['bad', '掉下來了', 320, 160]];
};
