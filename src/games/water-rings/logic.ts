import type { Cue } from '../../game-kit/quick';
import { between, type Random } from '../../game-kit/random';
import type { TrayRules } from '../../game-kit/tray';

/** 水中套圈圈。左右兩顆按鈕噴水，圈圈飄起來再慢慢沉下去，從柱子上面套進去就卡住。 */
export const [L, RIGHT, UP, FLOOR] = [58, 422, 56, 404];
export const jets = [128, 352] as const;
export interface Pole { x: number; y: number; on: number }
export interface Ring { x: number; y: number; vx: number; vy: number; a: number; color: number; pole: number; slot: number }
export const machines: { rings: number; poles: [number, number][] }[] = [
  { rings: 5, poles: [[170, 250], [310, 250]] },
  { rings: 6, poles: [[130, 270], [240, 200], [350, 270]] },
  { rings: 8, poles: [[120, 210], [240, 290], [360, 210]] },
];
export const LIMIT = 100;
export interface State { score: number; over: boolean; machine: number; rings: Ring[]; poles: Pole[]; time: number; puff: [number, number]; rest: number; total: number; bubbles: { x: number; y: number; r: number }[]; cleared: number }
const load = (machine: number, random: Random) => {
  const m = machines[machine]!;
  return {
    machine, time: LIMIT, rest: 0, puff: [0, 0] as [number, number], bubbles: [],
    poles: m.poles.map(([x, y]) => ({ x, y, on: 0 })),
    rings: Array.from({ length: m.rings }, (_, i) => ({ x: between(80, 400, random), y: FLOOR - 6, vx: 0, vy: 0, a: 0, color: i % 5, pole: -1, slot: 0 })),
  };
};
export const squirt = (s: State, side: 0 | 1, random: Random): Cue[] => {
  if (s.rest || s.puff[side] > 0.6) return [];
  s.puff[side] = 1;
  const x = jets[side];
  for (const r of s.rings) {
    if (r.pole >= 0) continue;
    /* 離噴口越近推得越高 */
    const near = Math.exp(-(((r.x - x) / 105) ** 2)) * (0.45 + 0.55 * ((r.y - UP) / (FLOOR - UP)));
    r.vy -= 330 * near * between(0.75, 1.2, random);
    r.vx += near * (between(-95, 95, random) + (240 - x) * 0.35);
  }
  for (let i = 0; i < 9; i++) s.bubbles.push({ x: x + between(-24, 24, random), y: FLOOR + between(-20, 10, random), r: between(3, 8, random) });
  return [['splash']];
};
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, total: 0, cleared: 0, ...load(0, random) }),
  step(s, dt, random) {
    s.puff = [Math.max(0, s.puff[0] - dt * 2.6), Math.max(0, s.puff[1] - dt * 2.6)];
    for (const b of s.bubbles) [b.y, b.x] = [b.y - (90 + b.r * 14) * dt, b.x + Math.sin(b.y / 18) * 30 * dt];
    s.bubbles = s.bubbles.filter((b) => b.y > UP + 6);
    if (s.rest) {
      if ((s.rest = Math.max(0, s.rest - dt))) return [];
      if (s.rings.every((r) => r.pole >= 0) && s.machine + 1 < machines.length) Object.assign(s, load(s.machine + 1, random));
      else s.over = true;
      return [];
    }
    s.time = Math.max(0, s.time - dt);
    const cues: Cue[] = [];
    for (const r of s.rings) {
      if (r.pole >= 0) continue;
      const was = r.y;
      r.vy += 88 * dt;
      /* 往下沉時稍微被柱子吸過去，不然太難套 */
      const pull = r.vy > 0 ? s.poles.find((q) => r.y < q.y && r.y > q.y - 90 && Math.abs(r.x - q.x) < 55) : undefined;
      if (pull) r.vx += (pull.x - r.x) * 2.6 * dt;
      r.vx *= 1 - 0.9 * dt;
      r.vy *= 1 - 0.75 * dt;
      r.x += r.vx * dt;
      r.y += r.vy * dt;
      r.a += (r.vx * 0.012 - r.a) * dt * 3;
      if (r.x < L + 20 || r.x > RIGHT - 20) [r.x, r.vx] = [Math.max(L + 20, Math.min(RIGHT - 20, r.x)), -r.vx * 0.6];
      if (r.y < UP + 14) [r.y, r.vy] = [UP + 14, Math.abs(r.vy) * 0.3];
      if (r.y > FLOOR - 6) [r.y, r.vy, r.vx] = [FLOOR - 6, 0, r.vx * (1 - Math.min(1, dt * 5))];
      const at = s.poles.findIndex((q) => was <= q.y && r.y > q.y && Math.abs(r.x - q.x) < 20);
      if (at < 0) continue;
      const pole = s.poles[at]!;
      Object.assign(r, { pole: at, slot: pole.on++, a: 0, x: pole.x, vx: 0, vy: 60 });
      s.total++;
      s.score += 20;
      cues.push(['good', '套中 +20', pole.x, pole.y - 24]);
    }
    for (const r of s.rings) if (r.pole >= 0) r.y = Math.min(FLOOR - 10 - r.slot * 13, r.y + 170 * dt);
    if (s.rings.every((r) => r.pole >= 0)) {
      const more = 50 + Math.round(s.time);
      s.score += more;
      s.cleared++;
      s.rest = 2;
      return [...cues, ['great', `全部套完！+${more}`, 240, 150]];
    }
    if (s.time) return cues;
    s.rest = 1;
    return [...cues, ['bad', '時間到', 240, 200]];
  },
  down: (s, at, random) => squirt(s, at.x < 240 ? 0 : 1, random),
  choose: (s, tool, random) => squirt(s, tool ? 1 : 0, random),
  turn: (s, d, random) => (d === 'left' ? squirt(s, 0, random) : d === 'right' ? squirt(s, 1, random) : []),
  space: () => [],
};
