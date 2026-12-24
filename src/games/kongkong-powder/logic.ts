import { goal, toward, type Basic, type Cue, type Input } from '../../game-kit/quick';
import { between, type Random } from '../../game-kit/random';

/** 倒粉。對面拿著管子亂晃，拿好袋子跟著接，灑出來太多就停工。 */
export const SPILL = 100;
export interface State extends Basic { x: number; pipe: number; to: number; speed: number; think: number; grams: number; spill: number; time: number; bags: number; flow: { x: number; y: number }[]; drop: number }
export const create = (_: Random): State => ({ score: 0, over: false, x: 320, pipe: 320, to: 420, speed: 120, think: 1.2, grams: 0, spill: 0, time: 0, bags: 0, flow: [], drop: 0 });
/** 袋口有多寬（中間到旁邊），越後面越小 */
export const mouth = (s: State) => Math.max(30, 50 - s.time * 0.25);
export const step = (s: State, dt: number, random: Random, input: Input): Cue[] => {
  const cues: Cue[] = [];
  s.time += dt;
  s.x = toward(s.x, Math.max(50, Math.min(590, goal(s.x, input))), 460 * dt);
  if ((s.think -= dt) <= 0) {
    s.to = between(60, 580, random);
    s.speed = between(70, 180, random) * Math.min(5, 1 + s.time / 28);
    s.think = between(0.5, 1.5, random) / Math.min(3, 1 + s.time / 50);
  }
  s.pipe = toward(s.pipe, s.to, s.speed * dt);
  if ((s.drop -= dt) <= 0) {
    s.flow.push({ x: s.pipe + between(-6, 6, random), y: 110 });
    s.drop = 0.03;
  }
  s.flow = s.flow.filter((f) => {
    f.y += 460 * dt;
    if (f.y > 356 && f.y < 384 && Math.abs(f.x - s.x) < mouth(s)) {
      s.score++;
      if (++s.grams >= 200) {
        s.grams = 0;
        s.bags++;
        s.spill = Math.max(0, s.spill - 5);
        cues.push(['great', '裝滿一袋！', s.x, 320]);
      }
      return false;
    }
    if (f.y < 430) return true;
    s.spill += 1;
    return false;
  });
  if (s.spill >= SPILL) {
    s.over = true;
    cues.push(['bad', '灑太多了', 320, 200]);
  }
  return cues;
};
