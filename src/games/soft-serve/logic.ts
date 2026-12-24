import { clamp } from '../../game-kit/pen';
import type { Cue } from '../../game-kit/quick';
import type { Random } from '../../game-kit/random';
import type { TrayRules } from '../../game-kit/tray';

/** 霜淇淋：出口會左右晃，移動甜筒接住，疊到客人要的層數就收手。歪太多會倒。 */
export const TIME = 80;
export interface Drop { x: number; y: number }
export interface State { score: number; over: boolean; time: number; want: number; flavor: number; layers: number[]; cone: number; nozzle: number; phase: number; drops: Drop[]; pour: number; rest: number; result: 'none' | 'ok' | 'fall'; served: number; fell: number; best: number }
export const radius = (i: number, want: number) => 46 - (i / Math.max(8, want)) * 28;
export const STEP = 17;
export const topY = (n: number) => 352 - n * STEP;
/** 上面的重心偏離底部多少，1 就倒 */
export const lean = (layers: number[]) => (layers.length ? Math.abs(layers.reduce((a, b) => a + b, 0) / layers.length) / 21 : 0);
const order = (s: Pick<State, 'served'>, random: Random) => ({ want: Math.min(13, 5 + Math.floor(s.served / 2) + Math.floor(random() * 3)), flavor: Math.floor(random() * 4), layers: [] as number[], drops: [] as Drop[], rest: 0, result: 'none' as const, pour: 0 });
const serve = (s: State): Cue[] => {
  if (s.rest > 0 || s.layers.length < 3) return [];
  const off = Math.abs(s.layers.length - s.want);
  const neat = 1 - lean(s.layers);
  const won = Math.max(5, Math.round((s.want * 6 + (off ? 0 : 30)) * (0.5 + neat * 0.5) - off * 12));
  s.score += won;
  s.served++;
  if (!off) s.best++;
  Object.assign(s, { rest: 1.1, result: 'ok' });
  return [[off ? 'pop' : 'great', off ? `差 ${off} 層 +${won}` : `剛剛好！+${won}`, s.cone, 150]];
};
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, time: 0, cone: 240, nozzle: 240, phase: 0, served: 0, fell: 0, best: 0, ...order({ served: 0 }, random) }),
  choose: (s) => serve(s),
  step(s, dt, random, hand): Cue[] {
    s.time += dt;
    if (s.time >= TIME) {
      s.over = true;
      return [];
    }
    if (s.rest > 0) {
      if ((s.rest -= dt) <= 0) Object.assign(s, order(s, random));
      return [];
    }
    s.phase += dt * (1 + s.served * 0.05);
    s.nozzle = 240 + Math.sin(s.phase * 1.25) * 92 + Math.sin(s.phase * 2.3) * 28;
    const goal = hand.keys ? s.cone + hand.keys * 60 : hand.x;
    s.cone = clamp(s.cone + clamp(goal - s.cone, -430 * dt, 430 * dt), 60, 420);
    if (hand.hold && (s.pour -= dt) <= 0) {
      s.drops.push({ x: s.nozzle, y: 96 });
      s.pour = 0.24;
    }
    if (!hand.hold) s.pour = Math.max(0, s.pour - dt);
    const out: Cue[] = [];
    s.drops = s.drops.filter((d) => {
      d.y += 520 * dt;
      const top = topY(s.layers.length);
      if (d.y < top) return true;
      const off = d.x - s.cone;
      if (Math.abs(off) > 46) return d.y < 500;
      s.layers.push(off);
      out.push(['tap']);
      return false;
    });
    if (lean(s.layers) >= 1 || Math.abs(s.layers.at(-1) ?? 0) > 42) {
      s.fell++;
      Object.assign(s, { rest: 1.3, result: 'fall' });
      out.push(['bad', '倒了', s.cone, 200]);
    } else if (s.layers.length >= s.want + 4) out.push(...serve(s));
    return out;
  },
};
