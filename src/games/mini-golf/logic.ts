import type { Cue, Spot } from '../../game-kit/quick';
import type { TrayRules } from '../../game-kit/tray';
import { inside, type Rect } from '../../game-kit/pen';

/** 九洞迷你高爾夫。往後拉放開就推桿，牆壁會反彈，轉桿和會動的牆會把球撞走。 */
export const [BALL, CUP, MOST, LIMIT] = [8, 13, 760, 8];
export interface Slope extends Rect { ax: number; ay: number }
export interface Hole {
  par: number; edge: number[]; tee: Spot; cup: Spot;
  blocks?: Rect[]; sand?: Rect[]; slopes?: Slope[];
  spin?: { x: number; y: number; long: number; speed: number }[];
  /** 會左右移動的牆 */
  slide?: (Rect & { range: number; speed: number })[];
}
const at = (x: number, y: number): Spot => ({ x, y });
const rect = (x: number, y: number, w: number, h: number): Rect => ({ x, y, w, h });
export const holes: Hole[] = [
  { par: 2, edge: [165, 40, 315, 40, 315, 445, 165, 445], tee: at(240, 395), cup: at(240, 95) },
  { par: 2, edge: [55, 120, 115, 60, 440, 60, 440, 185, 185, 185, 185, 445, 55, 445], tee: at(120, 395), cup: at(385, 122) },
  { par: 2, edge: [60, 45, 420, 45, 420, 445, 60, 445], tee: at(240, 400), cup: at(240, 95), blocks: [rect(170, 190, 140, 60)] },
  { par: 3, edge: [90, 45, 390, 45, 390, 445, 90, 445], tee: at(140, 400), cup: at(340, 90), sand: [rect(90, 240, 200, 90), rect(210, 130, 180, 70)] },
  { par: 2, edge: [140, 40, 340, 40, 340, 445, 140, 445], tee: at(240, 400), cup: at(240, 85), spin: [{ x: 240, y: 235, long: 68, speed: 1.7 }] },
  { par: 4, edge: [40, 40, 440, 40, 440, 445, 40, 445], tee: at(95, 400), cup: at(95, 95), blocks: [rect(40, 155, 270, 24), rect(170, 300, 270, 24)] },
  { par: 3, edge: [80, 45, 400, 45, 400, 445, 80, 445], tee: at(240, 405), cup: at(240, 90), slopes: [{ ...rect(80, 170, 320, 130), ax: 0, ay: 300 }], blocks: [rect(200, 128, 80, 20)] },
  { par: 3, edge: [90, 40, 390, 40, 390, 445, 90, 445], tee: at(240, 405), cup: at(240, 85), slide: [{ ...rect(190, 150, 100, 24), range: 95, speed: 1.5 }, { ...rect(190, 270, 100, 24), range: 95, speed: -1.1 }] },
  { par: 4, edge: [40, 100, 100, 40, 380, 40, 440, 100, 440, 445, 40, 445], tee: at(240, 405), cup: at(240, 85), blocks: [rect(168, 40, 18, 100), rect(294, 40, 18, 100)], sand: [rect(40, 180, 120, 90), rect(320, 180, 120, 90)], spin: [{ x: 240, y: 240, long: 66, speed: -2 }], slopes: [{ ...rect(186, 145, 108, 40), ax: 0, ay: 160 }] },
];
export interface State {
  score: number; over: boolean; hole: number; ball: Spot & { vx: number; vy: number }; from: Spot; pull: Spot | undefined; strokes: number; card: number[]; mode: 'aim' | 'roll' | 'in'; time: number; wait: number; roll: number; sink: number;
}
interface Wall { x1: number; y1: number; x2: number; y2: number; push?: (x: number, y: number) => [number, number] }
const box = ({ x, y, w, h }: Rect, push?: Wall['push']): Wall[] =>
  [[x, y, x + w, y], [x + w, y, x + w, y + h], [x + w, y + h, x, y + h], [x, y + h, x, y]].map(([x1, y1, x2, y2]) => ({ x1: x1!, y1: y1!, x2: x2!, y2: y2!, push }));
export const slideAt = (b: NonNullable<Hole['slide']>[number], time: number): Rect => ({ ...b, x: b.x + Math.sin(time * b.speed) * b.range });
export const walls = (h: Hole, time: number): Wall[] => {
  const out: Wall[] = [];
  for (let i = 0; i < h.edge.length; i += 2) {
    const j = (i + 2) % h.edge.length;
    out.push({ x1: h.edge[i]!, y1: h.edge[i + 1]!, x2: h.edge[j]!, y2: h.edge[j + 1]! });
  }
  for (const b of h.blocks ?? []) out.push(...box(b));
  for (const b of h.slide ?? []) out.push(...box(slideAt(b, time), () => [Math.cos(time * b.speed) * b.range * b.speed, 0]));
  for (const s of h.spin ?? []) for (const turn of [0, Math.PI / 2]) {
    const [cx, cy] = [Math.cos(time * s.speed + turn) * s.long, Math.sin(time * s.speed + turn) * s.long];
    out.push({ x1: s.x - cx, y1: s.y - cy, x2: s.x + cx, y2: s.y + cy, push: (x, y) => [-(y - s.y) * s.speed, (x - s.x) * s.speed] });
  }
  return out;
};
const tee = (hole: number) => ({ hole, ball: { ...holes[hole]!.tee, vx: 0, vy: 0 }, from: holes[hole]!.tee, pull: undefined, strokes: 0, mode: 'aim' as const, wait: 0, roll: 0, sink: 0 });
export const aim = (s: State, to: Spot) => {
  const [dx, dy] = [s.pull!.x - to.x, s.pull!.y - to.y];
  return { a: Math.atan2(dy, dx), power: Math.max(0, Math.min(1, (Math.hypot(dx, dy) - 6) / 150)) };
};
export const putt = (s: State, a: number, power: number) => {
  s.from = at(s.ball.x, s.ball.y);
  s.ball.vx = Math.cos(a) * power * MOST;
  s.ball.vy = Math.sin(a) * power * MOST;
  s.strokes++;
  s.roll = 0;
  s.mode = 'roll';
};
/** 桿數對標準桿的叫法 */
export const call = (strokes: number, par: number) => (strokes === 1 ? '一桿進洞！' : strokes < par ? '低於標準桿' : strokes === par ? '標準桿' : `多了 ${strokes - par} 桿`);
const done = (s: State): Cue => {
  const { par, cup } = holes[s.hole]!;
  s.card.push(s.strokes);
  s.score += s.strokes === 1 ? 150 : Math.max(10, 60 + (par - s.strokes) * 20);
  s.mode = 'in';
  s.wait = 1.5;
  return [s.strokes <= par ? 'great' : 'good', call(s.strokes, par), cup.x, cup.y + 50];
};
export const rules: TrayRules<State> = {
  create: () => ({ score: 0, over: false, time: 0, card: [], ...tee(0) }),
  down(s, to) {
    if (s.mode === 'aim') s.pull = to;
    return [];
  },
  up(s, to) {
    if (!s.pull) return [];
    const { a, power } = aim(s, to);
    s.pull = undefined;
    if (power < 0.03 || s.mode !== 'aim') return [];
    putt(s, a, power);
    return [['tap']];
  },
  step(s, dt) {
    s.time += dt;
    const h = holes[s.hole]!;
    if (s.mode === 'in') {
      s.sink = Math.min(1, s.sink + dt * 5);
      if ((s.wait -= dt) > 0) return [];
      if (s.hole + 1 >= holes.length) s.over = true;
      else Object.assign(s, tee(s.hole + 1));
      return [];
    }
    const b = s.ball;
    const cues: Cue[] = [];
    const parts = 8;
    const d = dt / parts;
    if (s.mode === 'roll') s.roll += dt;
    for (let n = 0; n < parts; n++) {
      const solid = walls(h, s.time - dt + d * (n + 1));
      b.x += b.vx * d;
      b.y += b.vy * d;
      for (const w of solid) {
        const [ex, ey] = [w.x2 - w.x1, w.y2 - w.y1];
        const k = Math.max(0, Math.min(1, ((b.x - w.x1) * ex + (b.y - w.y1) * ey) / (ex * ex + ey * ey)));
        const [px, py] = [w.x1 + ex * k, w.y1 + ey * k];
        const far = Math.hypot(b.x - px, b.y - py) || 0.01;
        const reach = BALL + (w.push ? 4 : 2);
        if (far >= reach) continue;
        const [ux, uy] = [(b.x - px) / far, (b.y - py) / far];
        b.x = px + ux * reach;
        b.y = py + uy * reach;
        const [mx, my] = w.push?.(px, py) ?? [0, 0];
        const into = (b.vx - mx) * ux + (b.vy - my) * uy;
        if (into >= 0) continue;
        b.vx -= 1.78 * into * ux;
        b.vy -= 1.78 * into * uy;
        if (into < -40) cues.push(['pop']);
        if (s.mode === 'aim') s.mode = 'roll';
      }
      const hill = h.slopes?.find((q) => inside(q, b));
      if (hill) (b.vx += hill.ax * d), (b.vy += hill.ay * d);
      const v = Math.hypot(b.vx, b.vy);
      const near = Math.hypot(b.x - h.cup.x, b.y - h.cup.y);
      if (near < CUP && v < 380) {
        Object.assign(b, { vx: 0, vy: 0, x: h.cup.x, y: h.cup.y });
        return [...cues, done(s)];
      }
      const drag = h.sand?.some((q) => inside(q, b)) ? 620 + v * 1.4 : 74 + v * 0.55;
      const k = v ? Math.max(0, v - drag * d) / v : 0;
      b.vx *= k;
      b.vy *= k;
    }
    if (s.mode !== 'roll') return cues.slice(0, 1);
    if (s.roll > 14) b.vx = b.vy = 0;
    if (Math.hypot(b.vx, b.vy) > 0.01) return cues.slice(0, 1);
    if (h.slopes?.some((q) => inside(q, b)) && s.roll < 14) return cues.slice(0, 1);
    s.mode = 'aim';
    if (s.strokes < LIMIT) return cues.slice(0, 1);
    s.card.push(LIMIT + 1);
    s.mode = 'in';
    s.wait = 1.2;
    return [['bad', '桿數用完，下一洞', 240, 240]];
  },
};
