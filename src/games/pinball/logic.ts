/** 彈珠台的物理。桌面是 x 150 到 490，最右邊是發射道。 */
export const RADIUS = 8;
const GRAVITY = 520;
const LANE = 460;
export type Kind = 'wall' | 'sling' | 'gate';
export interface Wall { x1: number; y1: number; x2: number; y2: number; kind: Kind }
const wall = (x1: number, y1: number, x2: number, y2: number, kind: Kind = 'wall'): Wall => ({ x1, y1, x2, y2, kind });
const arc = Array.from({ length: 24 }, (_, i) => {
  const point = (n: number) => [320 - Math.cos((n / 24) * Math.PI) * 170, 118 - Math.sin((n / 24) * Math.PI) * 104] as const;
  return wall(...point(i), ...point(i + 1));
});
export const walls: Wall[] = [
  ...arc,
  wall(150, 118, 150, 362), wall(490, 118, 490, 480),
  wall(LANE, 128, LANE, 480), wall(LANE, 128, 490, 92, 'gate'),
  wall(150, 362, 240, 420), wall(LANE, 362, 370, 420),
  wall(186, 288, 186, 336), wall(186, 336, 222, 360), wall(186, 288, 222, 360, 'sling'),
  wall(424, 288, 424, 336), wall(424, 336, 388, 360), wall(424, 288, 388, 360, 'sling'),
];
export const bumpers = [{ x: 235, y: 150, r: 24 }, { x: 370, y: 150, r: 24 }, { x: 303, y: 215, r: 24 }];
/** 左右牆上的三個燈，全部點亮就加倍 */
export const lamps = [{ x: 158, y: 200 }, { x: 158, y: 240 }, { x: 452, y: 220 }];
export const pivots = [{ x: 242, y: 422 }, { x: 368, y: 422 }];
export const LENGTH = 50;
const [REST, UP, TURN] = [0.45, -0.5, 18];
export interface State {
  x: number; y: number; vx: number; vy: number;
  mode: 'wait' | 'play' | 'over';
  charge: number;
  inLane: boolean;
  /** 桿子目前的角度，0 是水平，正的是往下 */
  flip: [number, number];
  press: [boolean, boolean];
  lit: boolean[];
  times: number;
  balls: number;
  score: number;
  /** 剛發球時掉下去可以重來 */
  saver: number;
  stuck: number;
}
export type Event = { type: 'bumper' | 'sling' | 'lamp' | 'bonus' | 'lost' | 'saved'; x: number; y: number; points: number };
const home = { x: 475, y: 452, vx: 0, vy: 0, mode: 'wait' as const, charge: 0, inLane: true, stuck: 0 };
export const create = (): State => ({ ...home, flip: [REST, REST], press: [false, false], lit: [false, false, false], times: 1, balls: 3, score: 0, saver: 0 });
export const launch = (s: State) => {
  if (s.mode !== 'wait') return;
  s.vy = -(560 + Math.min(1, s.charge) * 340);
  s.mode = 'play';
  s.saver = 9;
};
export const tip = (s: State, i: number) => {
  const a = s.flip[i]!;
  return { x: pivots[i]!.x + (i ? -1 : 1) * Math.cos(a) * LENGTH, y: pivots[i]!.y + Math.sin(a) * LENGTH };
};
/** 球碰到線段時推開並反彈，回傳撞擊力道 */
const collide = (s: State, x1: number, y1: number, x2: number, y2: number, reach: number, bounce: number, vx = 0, vy = 0) => {
  const [dx, dy] = [x2 - x1, y2 - y1];
  const t = Math.max(0, Math.min(1, ((s.x - x1) * dx + (s.y - y1) * dy) / (dx * dx + dy * dy || 1)));
  const [nx, ny] = [s.x - x1 - dx * t, s.y - y1 - dy * t];
  const d = Math.hypot(nx, ny);
  if (d >= reach || !d) return 0;
  const [ux, uy] = [nx / d, ny / d];
  s.x += ux * (reach - d);
  s.y += uy * (reach - d);
  const speed = (s.vx - vx * t) * ux + (s.vy - vy * t) * uy;
  if (speed >= 0) return 0;
  s.vx -= (1 + bounce) * speed * ux;
  s.vy -= (1 + bounce) * speed * uy;
  return -speed;
};
const kick = (s: State, x: number, y: number, power: number) => {
  const d = Math.hypot(s.x - x, s.y - y) || 1;
  s.vx = ((s.x - x) / d) * power;
  s.vy = ((s.y - y) / d) * power;
};
export const step = (s: State, total: number): Event[] => {
  const events: Event[] = [];
  const add = (type: Event['type'], points: number, x = s.x, y = s.y) => {
    s.score += points * s.times;
    events.push({ type, x, y, points: points * s.times });
  };
  s.saver = Math.max(0, s.saver - total);
  const count = Math.max(1, Math.ceil(total * 480));
  const dt = total / count;
  for (let n = 0; n < count; n++) {
    const spin = [0, 0];
    for (const i of [0, 1] as const) {
      const before = s.flip[i];
      const goal = s.press[i] ? UP : REST;
      s.flip[i] += Math.max(-TURN * dt, Math.min(TURN * dt, goal - before));
      spin[i] = (s.flip[i] - before) / dt;
    }
    if (s.mode !== 'play') continue;
    s.vy += GRAVITY * dt;
    const speed = Math.hypot(s.vx, s.vy);
    if (speed > 950) [s.vx, s.vy] = [(s.vx / speed) * 950, (s.vy / speed) * 950];
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (s.inLane && s.x < LANE - 12) s.inLane = false;
    for (const w of walls) {
      if (w.kind === 'gate' && s.inLane) continue;
      const hit = collide(s, w.x1, w.y1, w.x2, w.y2, RADIUS, 0.35);
      if (hit > 60 && w.kind === 'sling') {
        s.vx = (w.x1 < 300 ? 1 : -1) * 330;
        s.vy = -210;
        add('sling', 10);
      }
    }
    for (const b of bumpers)
      if (Math.hypot(s.x - b.x, s.y - b.y) < b.r + RADIUS) {
        s.x = b.x + ((s.x - b.x) / Math.hypot(s.x - b.x, s.y - b.y)) * (b.r + RADIUS);
        s.y = b.y + ((s.y - b.y) / Math.hypot(s.x - b.x, s.y - b.y)) * (b.r + RADIUS);
        kick(s, b.x, b.y, 370);
        add('bumper', 50, b.x, b.y);
      }
    lamps.forEach((lamp, i) => {
      if (s.lit[i] || Math.hypot(s.x - lamp.x, s.y - lamp.y) > 22) return;
      s.lit[i] = true;
      add('lamp', 100, lamp.x, lamp.y);
      if (s.lit.every(Boolean)) {
        s.lit = [false, false, false];
        add('bonus', 500, 305, 280);
        s.times = Math.min(5, s.times + 1);
      }
    });
    for (const i of [0, 1] as const) {
      const [p, q] = [pivots[i]!, tip(s, i)];
      /* 桿子尖端的速度，越靠外面打得越遠 */
      const v = (i ? -1 : 1) * spin[i]!;
      collide(s, p.x, p.y, q.x, q.y, RADIUS + 6, 0.25, -(q.y - p.y) * v, (q.x - p.x) * v);
    }
    /* 沒力又停在發射道裡就回到起點 */
    if (s.inLane && s.y > 452) Object.assign(s, home);
    s.stuck = Math.hypot(s.vx, s.vy) < 14 ? s.stuck + dt : 0;
    if (s.stuck > 1.2) Object.assign(s, { vx: s.x < 305 ? 150 : -150, vy: -260, stuck: 0 });
    if (s.y > 500) {
      if (s.saver > 0) add('saved', 0, 305, 400);
      else {
        s.balls--;
        s.times = 1;
        add('lost', 0, 305, 400);
      }
      Object.assign(s, home);
      if (!s.balls) s.mode = 'over';
      break;
    }
  }
  return events;
};
