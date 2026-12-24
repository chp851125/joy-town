import { goal, hurt, toward, type Basic, type Cue, type Input } from '../../game-kit/quick';
import { between, int, type Random } from '../../game-kit/random';

/** 套汗衫。用頭接住掉下來的汗衫，褲子不要套到頭上。穿越多件越胖，也越慢。 */
export interface Cloth { x: number; y: number; v: number; sway: number; pants: boolean; color: number }
export interface State extends Basic { hearts: number; x: number; worn: number[]; list: Cloth[]; next: number; time: number }
export const create = (_: Random): State => ({ score: 0, over: false, hearts: 3, x: 320, worn: [], list: [], next: 0.4, time: 0 });
export const HEAD = 352;
export const step = (s: State, dt: number, random: Random, input: Input): Cue[] => {
  const cues: Cue[] = [];
  s.time += dt;
  s.x = toward(s.x, Math.max(40, Math.min(600, goal(s.x, input))), Math.max(260, 460 - s.score * 3) * dt);
  if ((s.next -= dt) <= 0) {
    s.list.push({ x: between(60, 580, random), y: -40, v: between(115, 165, random) * Math.min(2.1, 1 + s.time / 60), sway: between(0, 6, random), pants: random() < Math.min(0.45, 0.25 + s.time / 300), color: int(0, 5, random) });
    s.next = between(0.75, 1.25, random) / Math.min(2, 1 + s.time / 70);
  }
  s.list = s.list.filter((c) => {
    c.y += c.v * dt;
    c.x += Math.sin(c.y / 40 + c.sway) * 40 * dt;
    if (c.y > HEAD - 12 && c.y < HEAD + 24 && Math.abs(c.x - s.x) < 40) {
      if (c.pants) {
        hurt(s);
        cues.push(['bad', '是褲子！', s.x, HEAD - 50]);
      } else {
        s.worn = [...s.worn, c.color].slice(-7);
        s.score++;
        cues.push(['good', '+1', s.x, HEAD - 50]);
      }
      return false;
    }
    if (c.y < 440) return true;
    if (!c.pants) {
      hurt(s);
      cues.push(['bad', '弄髒了', c.x, 410]);
    }
    return false;
  });
  return cues;
};
