import type { Cue } from '../../game-kit/quick';
import { between, int } from '../../game-kit/random';
import type { TrayRules } from '../../game-kit/tray';

/** 兔子趕路。跳過石頭和木頭，低頭躲小鳥。y 是離地多高。 */
export const [ME, GROUND] = [96, 380];
export type Kind = 'rock' | 'log' | 'bird' | 'carrot';
export interface Thing { x: number; y: number; w: number; h: number; kind: Kind }
export interface State { score: number; over: boolean; way: number; y: number; vy: number; push: number; duck: number; next: number; list: Thing[]; carrots: number; hit: boolean; want: number }
export const speed = (s: State) => 235 + Math.min(345, s.way / 27);
const jump = (s: State): Cue[] => {
  /* 快落地時先按也算 */
  s.want = 0.12;
  return [];
};
const low = (s: State) => {
  s.duck = 0.55;
  if (s.y > 0) s.vy = Math.min(s.vy, -520);
  return [];
};
export const rules: TrayRules<State> = {
  create: () => ({ score: 0, over: false, way: 0, y: 0, vy: 0, push: 0, duck: 0, next: 1.2, list: [], carrots: 0, hit: false, want: 0 }),
  step(s, dt, random, hand) {
    if (s.hit) {
      s.over = true;
      return [];
    }
    const cues: Cue[] = [];
    const v = speed(s);
    s.way += v * dt;
    s.want = Math.max(0, s.want - dt);
    s.duck = hand.tilt === 1 ? Math.max(s.duck, 0.05) : Math.max(0, s.duck - dt);
    if (s.want && s.y === 0) {
      Object.assign(s, { vy: 560, push: 0.2, duck: 0, want: 0 });
      cues.push(['jump']);
    }
    /* 按住跳得比較高 */
    const hold = s.push > 0 && (hand.hold || hand.tilt === -1);
    s.push = hold ? s.push - dt : 0;
    if (s.y > 0 || s.vy > 0) {
      s.vy -= (hold ? 500 : 1950) * dt;
      s.y = Math.max(0, s.y + s.vy * dt);
      if (!s.y) s.vy = 0;
    }
    if ((s.next -= dt) <= 0) {
      const far = s.way > 2600 && random() < 0.32;
      const tall = random() < 0.35;
      if (far) s.list.push({ x: 540, y: 44, w: 42, h: 30, kind: 'bird' });
      else if (tall) s.list.push({ x: 540, y: 0, w: 34, h: 42, kind: 'log' });
      else {
        const many = s.way > 1500 ? int(1, 2, random) : 1;
        s.list.push({ x: 540, y: 0, w: 32 * many, h: 28, kind: 'rock' });
      }
      if (random() < 0.45) s.list.push({ x: 540 + v * 0.45, y: random() < 0.5 ? 6 : 74, w: 26, h: 30, kind: 'carrot' });
      s.next = between(1, 1.75, random) - Math.min(0.32, s.way / 60000);
    }
    const high = s.duck && !s.y ? 34 : 58;
    for (const t of s.list) {
      t.x -= v * dt * (t.kind === 'bird' ? 1.12 : 1);
      const near = Math.abs(t.x + t.w / 2 - ME) < t.w / 2 + 13 && s.y < t.y + t.h - 5 && s.y + high > t.y + 4;
      if (!near) continue;
      if (t.kind === 'carrot') {
        t.x = -200;
        s.carrots++;
        cues.push(['good', '+10', ME + 20, GROUND - s.y - 80]);
      } else {
        s.hit = true;
        cues.push(['bad', t.kind === 'bird' ? '撞到小鳥' : '絆倒了', ME + 40, GROUND - 110]);
      }
    }
    s.list = s.list.filter((t) => t.x > -90);
    s.score = Math.floor(s.way / 40) + s.carrots * 10;
    return cues;
  },
  down: jump,
  choose: (s, tool) => (tool ? low(s) : jump(s)),
  turn: (s, d) => (d === 'up' ? jump(s) : d === 'down' ? low(s) : []),
};
