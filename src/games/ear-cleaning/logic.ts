import { either, oval, type Shape } from '../../game-kit/care';
import { between, pick, type Random } from '../../game-kit/random';
import type { Cue } from '../../game-kit/quick';
import type { TrayRules } from '../../game-kit/tray';
import { cleaned, mask, rub, type Mask } from '../../game-kit/wipe';

/** 耳道彎彎的，把耳屎一塊一塊運到上面出口，碰到牆壁客人會痛。 */
export const [TOP, DEEP, HALF] = [52, 436, 66];
export const middle = (y: number, bend: number) => 240 + bend * Math.sin((y - TOP) / 88);
export const canal = (bend: number): Shape => (x, y) => y > TOP && y < DEEP && Math.abs(x - middle(y, bend)) < HALF;
export interface Wax { x: number; y: number; r: number; hard: boolean; soft: number; done: boolean; look: number }
export interface State {
  score: number; over: boolean; client: number; bend: number; wax: Wax[]; dust: Mask; tool: number; carry: number; ouch: number; pain: number; rest: number; hint: number; tick: number; total: number;
}
export const names = ['兔子', '橘貓', '棕熊', '小豬'];
export const tools = ['掏耳棒', '軟化滴劑', '棉花棒'];
const visit = (client: number, random: Random) => {
  const bend = [34, 58, -64, 76][client]!;
  const wax = Array.from({ length: 6 + client }, (_, i): Wax => {
    const y = TOP + 70 + (i + 0.5) * (300 / (6 + client)) + between(-8, 8, random);
    const r = between(11, 19, random);
    return { x: middle(y, bend) + (i % 2 ? 1 : -1) * (HALF - r - 5), y, r, hard: i % 3 === 2, soft: 0, done: false, look: Math.floor(random() * 5) };
  });
  const spots = Array.from({ length: 5 }, () => {
    const y = between(130, DEEP - 40, random);
    return oval(middle(y, bend) + pick([-1, 1], random) * 40, y, 30, 34);
  });
  const inside = canal(bend);
  const any = either(...spots);
  return { client, bend, wax, dust: mask(480, 480, (x, y) => inside(x, y) && any(x, y)), carry: -1, ouch: 0, pain: 0, rest: 0, total: wax.length };
};
export const left = (s: State) => s.wax.filter((x) => !x.done).length;
export const progress = (s: State) => ((s.total - left(s)) / s.total) * 0.75 + cleaned(s.dust) * 0.25;
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, tool: 0, hint: 0, tick: 0, ...visit(0, random) }),
  choose(s, tool) {
    s.tool = tool;
    s.carry = -1;
    return [];
  },
  down(s, at) {
    if (s.tool !== 0 || s.rest > 0) return [];
    const i = s.wax.findIndex((x) => !x.done && Math.hypot(x.x - at.x, x.y - at.y) < x.r + 14);
    const x = s.wax[i];
    if (!x) return [];
    if (x.hard && x.soft < 1) return [['bad', '太硬了，先滴一滴', x.x, x.y - 20]];
    s.carry = i;
    return [['tap']];
  },
  up(s) {
    s.carry = -1;
    return [];
  },
  step(s, dt, random, hand) {
    s.hint -= dt;
    s.tick -= dt;
    s.pain = Math.max(0, s.pain - dt);
    if (s.rest > 0) {
      if ((s.rest -= dt) > 0) return [];
      if (s.client + 1 >= names.length) {
        s.over = true;
        return [['great']];
      }
      Object.assign(s, visit(s.client + 1, random));
      return [['pop']];
    }
    const cues: Cue[] = [];
    if (hand.hold && s.tool === 1)
      for (const x of s.wax)
        if (x.hard && x.soft < 1 && !x.done && Math.hypot(x.x - hand.x, x.y - hand.y) < 44) {
          x.soft = Math.min(1, x.soft + dt / 0.8);
          if (x.soft >= 1) cues.push(['good', '軟了', x.x, x.y - 20]);
          else if (s.tick <= 0) (s.tick = 0.2), cues.push(['splash']);
        }
    if (hand.hold && s.tool === 2) {
      const count = rub(s.dust, { x: hand.fromX, y: hand.fromY }, hand, 20);
      s.score += count * 0.1;
      if (count && s.tick <= 0) (s.tick = 0.15), cues.push(['tap']);
    }
    const x = s.wax[s.carry];
    if (x && hand.hold) {
      const inside = hand.y <= TOP || Math.abs(hand.x - middle(hand.y, s.bend)) < HALF + 2;
      if (!inside) {
        s.carry = -1;
        s.ouch++;
        s.pain = 0.8;
        cues.push(['bad', '好痛！', hand.x, hand.y - 20]);
      } else {
        /* 靠著牆壁走的話，耳屎會先被擠到中間 */
        const room = HALF - x.r - 3;
        x.y = hand.y;
        x.x = hand.y <= TOP ? hand.x : middle(hand.y, s.bend) + Math.max(-room, Math.min(room, hand.x - middle(hand.y, s.bend)));
        if (hand.y < TOP - 8) {
          x.done = true;
          s.carry = -1;
          s.score += 10;
          cues.push(['pop'], ['good', x.r > 16 ? '好大一塊！' : undefined, x.x, 70]);
        }
      }
    }
    if (left(s) === 0 && cleaned(s.dust) > 0.95) {
      s.rest = 2;
      s.score += Math.max(0, 30 - s.ouch * 5);
      cues.push(['great', s.ouch ? '聽得好清楚！' : '完全不會痛！']);
    }
    return cues;
  },
};
