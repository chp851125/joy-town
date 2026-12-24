import { hurt, type Basic, type Cue, type Input } from '../../game-kit/quick';
import { between, type Random } from '../../game-kit/random';

/** 上課偷吃餅乾。老師寫黑板時按住偷吃，頭上冒出驚嘆號就快停。 */
export const ROUND = 60;
export interface State extends Basic { hearts: number; time: number; mode: 'write' | 'warn' | 'look'; t: number; eating: boolean; crumb: number; bites: number; streak: number; caught: number; fake: boolean }
export const create = (random: Random): State => ({ score: 0, over: false, hearts: 3, time: ROUND, mode: 'write', t: between(2, 3, random), eating: false, crumb: 0, bites: 0, streak: 0, caught: 0, fake: false });
export const step = (s: State, dt: number, random: Random, input: Input): Cue[] => {
  const cues: Cue[] = [];
  s.time = Math.max(0, s.time - dt);
  s.caught = Math.max(0, s.caught - dt);
  const hard = 1 - s.time / ROUND;
  if ((s.t -= dt) <= 0) {
    if (s.mode === 'write') {
      s.mode = 'warn';
      s.fake = random() < 0.25;
      s.t = Math.max(0.38, between(0.6, 0.95, random) - hard * 0.3);
      cues.push(['jump']);
    } else if (s.mode === 'warn' && !s.fake) {
      s.mode = 'look';
      s.t = between(0.7, 1.8, random);
    } else {
      s.mode = 'write';
      s.t = between(0.8, 3.2, random) * (1 - hard * 0.35);
    }
  }
  s.eating = input.hold && !s.caught;
  if (!s.time) s.over = true;
  if (!s.eating) {
    s.streak = 0;
    return cues;
  }
  if (s.mode === 'look') {
    s.caught = 1.5;
    s.eating = false;
    hurt(s);
    return [['bad', '被抓到了！', 320, 200]];
  }
  /* 連續吃越久越快 */
  s.streak += dt;
  s.crumb += dt * (3 + Math.min(4, s.streak * 1.6));
  if (s.crumb < 1) return cues;
  s.crumb--;
  s.bites++;
  s.score += s.mode === 'warn' ? 3 : 1;
  cues.push(['tap']);
  return cues;
};
