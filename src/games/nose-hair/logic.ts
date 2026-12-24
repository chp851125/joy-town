import type { Cue, Spot } from '../../game-kit/quick';
import type { TrayRules } from '../../game-kit/tray';
import { between, type Random } from '../../game-kit/random';

/** 拔鼻毛：抓住往下拉。拉得乾脆不會痛，慢慢磨鼻子會癢，癢滿了就打噴嚏。 */
export interface Hair extends Spot { long: number; need: number; gray: boolean; phase: number; side: number; grow: number }
export interface State { score: number; over: boolean; time: number; hairs: Hair[]; grab: number; held: number; itch: number; sneeze: number; count: number; streak: number; wait: number; blown: number; pull: number; at: Spot }
export const nostrils = [{ x: 164, y: 268 }, { x: 316, y: 268 }];
export const SECONDS = 60;
const sprout = (random: Random): Hair => {
  const side = random() < 0.5 ? 0 : 1;
  const gray = random() < 0.16;
  return { side, x: nostrils[side]!.x + between(-40, 40, random), y: nostrils[side]!.y + between(-6, 22, random), long: between(46, 104, random), need: gray ? 150 : between(80, 120, random), gray, phase: random() * 6, grow: 0 };
};
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, time: SECONDS, hairs: Array.from({ length: 6 }, () => ({ ...sprout(random), grow: 1 })), grab: -1, held: 0, itch: 0, sneeze: 0, count: 0, streak: 0, wait: 1, blown: 0, pull: 0, at: { x: 240, y: 400 } }),
  down(s, at) {
    if (s.sneeze > 0) return [];
    let [best, far] = [-1, 30];
    s.hairs.forEach((h, i) => {
      /* 抓鼻毛的任何一段都可以 */
      for (let t = 0; t <= 1; t += 0.25) {
        const d = Math.hypot(h.x - at.x, h.y + h.long * h.grow * t - at.y);
        if (h.grow > 0.4 && d < far) [best, far] = [i, d];
      }
    });
    s.grab = best;
    s.held = s.pull = 0;
    s.at = { x: at.x, y: at.y };
    return best >= 0 ? [['tap']] : [];
  },
  up(s) {
    if (s.grab >= 0) s.streak = 0;
    s.grab = -1;
    return [];
  },
  step(s, dt, random, hand) {
    s.time -= dt;
    if (s.time <= 0) {
      s.over = true;
      return [['over']];
    }
    for (const h of s.hairs) h.grow = Math.min(1, h.grow + dt * 2);
    if (s.sneeze > 0) {
      s.sneeze -= dt;
      return [];
    }
    if ((s.wait -= dt) <= 0 && s.hairs.length < 11) {
      s.hairs.push(sprout(random));
      s.wait = between(0.5, 1.1, random) * (0.6 + s.time / SECONDS);
    }
    s.itch = Math.max(0, s.itch - dt * 0.1);
    const cues: Cue[] = [];
    const h = s.hairs[s.grab];
    if (!h || !hand.hold) return cues;
    s.held += dt;
    s.pull = Math.hypot(hand.x - s.at.x, hand.y - s.at.y);
    s.itch += dt * (0.25 + s.held * 0.5);
    if (s.pull >= h.need) {
      s.hairs.splice(s.grab, 1);
      s.grab = -1;
      s.count++;
      const crisp = s.held < 0.45;
      s.streak = crisp ? s.streak + 1 : 0;
      s.score += (h.gray ? 30 : 10) + (crisp ? Math.min(10, s.streak * 2) : 0);
      cues.push(['pop'], ['good', h.gray ? '白的！' : crisp ? (s.streak > 2 ? `乾脆 ×${s.streak}` : '啵！') : undefined, hand.x, hand.y - 20]);
    }
    if (s.itch < 1) return cues;
    Object.assign(s, { itch: 0, sneeze: 1.5, grab: -1, streak: 0, blown: s.blown + 1 });
    s.time = Math.max(0.1, s.time - 3);
    return [...cues, ['bad', '哈啾！少 3 秒', 240, 200]];
  },
};
