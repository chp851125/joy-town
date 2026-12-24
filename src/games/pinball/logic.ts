import { int, type Random } from '../../game-kit/random';

/**
 * 彈珠台的規則和物理。檯面 400×640，左右對稱軸在 x = 189，最右邊是發射道。
 * 流程：滾道加倍率、倒牌讓泡泡升級、右邊標靶接任務、完成任務升一階、每三個任務可以打一次多球。
 */
export const [WIDTH, HEIGHT, RADIUS] = [400, 640, 8];
const GRAVITY = 640;
const LANE = 362;
const mirror = (x: number) => 378 - x;
export type Kind = 'wall' | 'sling' | 'gate';
export interface Wall { x1: number; y1: number; x2: number; y2: number; kind: Kind }
const wall = (x1: number, y1: number, x2: number, y2: number, kind: Kind = 'wall'): Wall => ({ x1, y1, x2, y2, kind });
const both = (...w: [number, number, number, number, Kind?]) => [wall(...w), wall(mirror(w[0]), w[1], mirror(w[2]), w[3], w[4])];
export const ARCH = { x: 203, y: 170, rx: 187, ry: 154 };
const arch = Array.from({ length: 30 }, (_, i) => {
  const point = (n: number) => [ARCH.x - Math.cos((n / 30) * Math.PI) * ARCH.rx, ARCH.y - Math.sin((n / 30) * Math.PI) * ARCH.ry] as const;
  return wall(...point(i), ...point(i + 1));
});
export const walls: Wall[] = [
  ...arch,
  wall(16, 170, 16, 650), wall(390, 170, 390, 650), wall(LANE, 182, LANE, 650), wall(LANE, 182, 390, 150, 'gate'),
  /* 上面三條滾道的隔板 */
  ...[129, 169, 209, 249].map((x) => wall(x, 88, x, 120)),
  /* 左邊風車道 */
  wall(52, 205, 52, 400),
  /* 坡道入口 */
  wall(273, 304, 276, 350), wall(311, 304, 314, 350),
  /* 外道和內道 */
  ...both(39, 432, 39, 500), ...both(39, 500, 122, 560),
  /* 外道上方的小斜角，讓順著牆滾下來的球多半彈進內道 */
  ...both(16, 396, 27, 412), ...both(27, 412, 16, 424),
  /* 彈弓 */
  ...both(78, 440, 78, 495), ...both(78, 495, 112, 520), ...both(78, 440, 112, 520, 'sling'),
];
export const bumpers = [{ x: 138, y: 192, r: 22 }, { x: 240, y: 192, r: 22 }, { x: 189, y: 250, r: 22 }];
export const lanes = [149, 189, 229].map((x) => ({ x, y: 104 }));
/** 倒牌，打中就倒下去 */
export const drops = [312, 342, 372].map((y) => ({ x: 58, y, h: 25 }));
/** 任務標靶，貼在右邊牆上 */
export const targets = [212, 243, 274].map((y) => ({ x: 356, y, h: 26 }));
export const spinner = { x: 34, y: 262 };
export const ramp = { x: 293, y: 318 };
export const hole = { x: 205, y: 338, r: 14 };
/** 坡道的軌道，最後送到左邊內道 */
export const track = [[293, 318], [300, 250], [322, 180], [316, 110], [260, 60], [189, 46], [118, 60], [60, 112], [35, 190], [34, 330], [44, 410], [62, 452]] as const;
export const pivots = [{ x: 124, y: 562 }, { x: 254, y: 562 }];
export const LENGTH = 54;
const [REST, UP, TURN] = [0.48, -0.5, 19];

export type Goal = 'bumper' | 'spin' | 'ramp' | 'bank' | 'hole' | 'lanes' | 'sling' | 'target';
export const missions: { name: string; goal: Goal; need: number; points: number }[] = [
  { name: '撞泡泡', goal: 'bumper', need: 12, points: 5000 },
  { name: '轉風車', goal: 'spin', need: 15, points: 6000 },
  { name: '衝上坡道', goal: 'ramp', need: 2, points: 10000 },
  { name: '打倒整排牌子', goal: 'bank', need: 1, points: 8000 },
  { name: '掉進章魚洞', goal: 'hole', need: 2, points: 8000 },
  { name: '點亮三條滾道', goal: 'lanes', need: 1, points: 8000 },
  { name: '彈弓連彈', goal: 'sling', need: 10, points: 6000 },
  { name: '打中右邊標靶', goal: 'target', need: 4, points: 8000 },
];
export const ranks = ['學徒', '小弟', '助手', '師傅', '領班', '店長', '老闆', '董事長', '夜市傳說'];
export const multipliers = [1, 2, 3, 5, 10];
/** 每過一個分數就多一顆球 */
export const EXTRA = [100_000, 300_000, 800_000];

export interface Ball {
  x: number; y: number; vx: number; vy: number;
  inLane: boolean;
  /** 在坡道上的進度，-1 是不在坡道 */
  ride: number;
  /** 卡在章魚洞裡還剩幾秒 */
  held: number;
  still: number;
}
export interface State {
  balls: Ball[];
  mode: 'wait' | 'play' | 'count' | 'over';
  charge: number;
  flip: [number, number];
  press: [boolean, boolean];
  left: number;
  score: number;
  /** 這一球累積的獎分，球掉了才結算 */
  bonus: number;
  times: number;
  lit: boolean[];
  /** 技巧球要瞄準的滾道，-1 是沒有 */
  skill: number;
  down: boolean[];
  level: number;
  spin: number;
  spinning: number;
  mission: number;
  progress: number;
  offers: number[];
  done: number;
  multi: 'none' | 'ready' | 'on';
  jackpot: number;
  kickback: boolean;
  saver: number;
  tilt: number;
  tilted: boolean;
  extra: number;
  count: number;
}
export type Event = { type: Goal | 'lit' | 'level' | 'mission' | 'rank' | 'lost' | 'saved' | 'skill' | 'times' | 'multi' | 'jackpot' | 'kick' | 'extra' | 'tilt' | 'bonus' | 'start'; x: number; y: number; points: number; text?: string };
const fresh = (): Ball => ({ x: 376, y: 604, vx: 0, vy: 0, inLane: true, ride: -1, held: 0, still: 0 });
export const create = (random: Random): State => ({
  balls: [fresh()], mode: 'wait', charge: 0, flip: [REST, REST], press: [false, false], left: 3, score: 0, bonus: 0, times: 0,
  lit: [false, false, false], skill: int(0, 2, random), down: [false, false, false], level: 0, spin: 0, spinning: 0,
  mission: -1, progress: 0, offers: [0, 1, 2], done: 0, multi: 'none', jackpot: 10000, kickback: true, saver: 0, tilt: 0, tilted: false, extra: 0, count: 0,
});
export const rank = (s: State) => Math.min(ranks.length - 1, s.done);
export const launch = (s: State) => {
  if (s.mode !== 'wait') return;
  s.balls[0]!.vy = -(800 + Math.min(1, s.charge) * 420);
  s.mode = 'play';
  s.saver = 14;
  s.charge = 0;
};
/** 推一下檯子。推太多次會犯規，擋板就不能動了 */
export const nudge = (s: State, side: -1 | 1): boolean => {
  if (s.mode !== 'play' || s.tilted) return false;
  for (const b of s.balls) if (b.ride < 0 && !b.held) (b.vx += side * 70), (b.vy -= 60);
  s.tilt++;
  if (s.tilt > 3) s.tilted = true;
  return s.tilted;
};
export const tip = (s: State, i: number) => {
  const a = s.flip[i]!;
  return { x: pivots[i]!.x + (i ? -1 : 1) * Math.cos(a) * LENGTH, y: pivots[i]!.y + Math.sin(a) * LENGTH };
};
/** 坡道上某個進度的位置 */
export const onTrack = (t: number) => {
  const at = Math.max(0, Math.min(0.9999, t)) * (track.length - 1);
  const i = Math.floor(at);
  const [a, b, f] = [track[i]!, track[i + 1]!, at - i];
  return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f };
};
/** 球碰到線段時推開並反彈，回傳撞擊力道 */
const collide = (b: Ball, x1: number, y1: number, x2: number, y2: number, reach: number, bounce: number, vx = 0, vy = 0) => {
  const [dx, dy] = [x2 - x1, y2 - y1];
  const t = Math.max(0, Math.min(1, ((b.x - x1) * dx + (b.y - y1) * dy) / (dx * dx + dy * dy || 1)));
  const [nx, ny] = [b.x - x1 - dx * t, b.y - y1 - dy * t];
  const d = Math.hypot(nx, ny);
  if (d >= reach || !d) return 0;
  const [ux, uy] = [nx / d, ny / d];
  b.x += ux * (reach - d);
  b.y += uy * (reach - d);
  const speed = (b.vx - vx * t) * ux + (b.vy - vy * t) * uy;
  if (speed >= 0) return 0;
  b.vx -= (1 + bounce) * speed * ux;
  b.vy -= (1 + bounce) * speed * uy;
  return -speed;
};

export const step = (s: State, total: number, random: Random): Event[] => {
  const events: Event[] = [];
  const add = (type: Event['type'], points: number, x: number, y: number, text?: string) => {
    const won = points * multipliers[s.times]!;
    if (!s.tilted) s.score += won;
    events.push({ type, x, y, points: won, text });
    if (s.extra < EXTRA.length && s.score >= EXTRA[s.extra]!) {
      s.extra++;
      s.left++;
      events.push({ type: 'extra', x: 189, y: 300, points: 0, text: '多一顆球！' });
    }
  };
  /** 做到任務要的事 */
  const toward = (goal: Goal, x: number, y: number) => {
    const m = missions[s.mission];
    if (!m || m.goal !== goal || s.tilted) return;
    if (++s.progress < m.need) return;
    s.done++;
    add('mission', m.points, x, y, '任務完成！');
    add('rank', 0, 189, 380, `升上${ranks[rank(s)]}`);
    s.mission = -1;
    s.progress = 0;
    s.offers = s.offers.map((n) => (n + 3) % missions.length);
    if (s.done % 3 === 0 && s.multi === 'none') s.multi = 'ready';
  };
  if (s.mode === 'over') return events;
  if (s.mode === 'count') {
    /* 結算獎分，算完才換下一球 */
    if ((s.count -= total) > 0) return events;
    const won = s.bonus * multipliers[s.times]!;
    s.score += s.tilted ? 0 : won;
    s.left--;
    Object.assign(s, { bonus: 0, times: 0, tilt: 0, tilted: false, lit: [false, false, false], kickback: true, skill: int(0, 2, random), charge: 0 });
    s.mode = s.left > 0 ? 'wait' : 'over';
    s.balls = s.left > 0 ? [fresh()] : [];
    return events;
  }
  s.saver = Math.max(0, s.saver - total);
  s.tilt = Math.max(0, s.tilt - total * 0.5);
  s.spinning = Math.max(0, s.spinning - total * (6 + s.spinning * 0.6));
  s.spin += s.spinning * total;
  const count = Math.max(1, Math.ceil(total * 600));
  const dt = total / count;
  for (let n = 0; n < count; n++) {
    const turn = [0, 0];
    for (const i of [0, 1] as const) {
      const before = s.flip[i];
      const goal = s.press[i] && !s.tilted ? UP : REST;
      s.flip[i] += Math.max(-TURN * dt, Math.min(TURN * dt, goal - before));
      turn[i] = (s.flip[i] - before) / dt;
    }
    if (s.mode !== 'play') continue;
    for (const b of s.balls) {
      if (b.ride >= 0) {
        b.ride += dt * 0.75;
        Object.assign(b, onTrack(b.ride));
        if (b.ride >= 1) Object.assign(b, { ride: -1, vx: 0, vy: 160 });
        continue;
      }
      if (b.held > 0) {
        if ((b.held -= dt) <= 0) Object.assign(b, { vx: (random() < 0.5 ? -1 : 1) * 95, vy: 190, y: hole.y + hole.r + 4 });
        continue;
      }
      b.vy += GRAVITY * dt;
      const speed = Math.hypot(b.vx, b.vy);
      if (speed > 1250) [b.vx, b.vy] = [(b.vx / speed) * 1250, (b.vy / speed) * 1250];
      const above = b.y;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.inLane && b.x < LANE - 10) b.inLane = false;
      for (const w of walls) {
        if (w.kind === 'gate' && b.inLane) continue;
        const hit = collide(b, w.x1, w.y1, w.x2, w.y2, RADIUS, 0.35);
        if (hit > 60 && w.kind === 'sling') {
          b.vx = (w.x1 < 189 ? 1 : -1) * (330 + random() * 60);
          b.vy = -180 - random() * 80;
          add('sling', 50, b.x, b.y);
          s.bonus += 20;
          toward('sling', b.x, b.y);
        }
      }
      for (const c of bumpers) {
        const d = Math.hypot(b.x - c.x, b.y - c.y);
        if (d >= c.r + RADIUS || !d) continue;
        const [ux, uy] = [(b.x - c.x) / d, (b.y - c.y) / d];
        Object.assign(b, { x: c.x + ux * (c.r + RADIUS), y: c.y + uy * (c.r + RADIUS), vx: ux * 400 + (random() - 0.5) * 40, vy: uy * 400 });
        add('bumper', 100 * (s.level + 1), c.x, c.y);
        s.bonus += 50;
        toward('bumper', c.x, c.y);
      }
      lanes.forEach((lane, i) => {
        if (Math.abs(b.x - lane.x) > 14 || (above - lane.y) * (b.y - lane.y) > 0 || above === b.y) return;
        if (s.skill === i) add('skill', 3000, lane.x, lane.y, '技巧球！');
        s.skill = -1;
        if (s.lit[i]) return;
        s.lit[i] = true;
        add('lit', 500, lane.x, lane.y);
        if (!s.lit.every(Boolean)) return;
        s.lit = [false, false, false];
        s.bonus += 1000;
        if (s.times < multipliers.length - 1) s.times++;
        add('times', 1000, 189, 140, `分數 ×${multipliers[s.times]}`);
        toward('lanes', 189, 140);
      });
      drops.forEach((d, i) => {
        if (s.down[i] || !collide(b, d.x, d.y - d.h / 2, d.x, d.y + d.h / 2, RADIUS + 2, 0.4)) return;
        s.down[i] = true;
        add('bank', 500, d.x + 20, d.y);
        if (!s.down.every(Boolean)) return;
        s.down = [false, false, false];
        s.level = Math.min(3, s.level + 1);
        s.kickback = true;
        s.bonus += 1000;
        add('level', 2500, 189, 210, s.level < 3 ? '泡泡升級！' : '泡泡最高級！');
        toward('bank', d.x + 40, d.y);
      });
      targets.forEach((d, i) => {
        if (collide(b, d.x, d.y - d.h / 2, d.x, d.y + d.h / 2, RADIUS + 2, 0.5) < 50) return;
        add('target', 250, d.x - 20, d.y);
        toward('target', d.x - 40, d.y);
        if (s.mission >= 0 || s.tilted) return;
        s.mission = s.offers[i]!;
        s.progress = 0;
        add('start', 500, 189, 380, `任務：${missions[s.mission]!.name}`);
      });
      if (b.x < 50 && (above - spinner.y) * (b.y - spinner.y) < 0) {
        const turns = Math.min(12, 2 + Math.floor(Math.abs(b.vy) / 90));
        s.spinning = turns * 4;
        add('spin', 100 * turns, spinner.x + 20, spinner.y);
        s.bonus += 20 * turns;
        for (let k = 0; k < turns; k++) toward('spin', 90, spinner.y);
      }
      if (b.vy < -190 && Math.hypot(b.x - ramp.x, b.y - ramp.y) < 15) {
        b.ride = 0;
        s.bonus += 500;
        if (s.multi === 'on') {
          add('jackpot', s.jackpot, 189, 300, '大獎！');
          s.jackpot += 5000;
        } else add('ramp', 2000, ramp.x - 40, ramp.y);
        toward('ramp', 189, 330);
        continue;
      }
      if (Math.hypot(b.x - hole.x, b.y - hole.y) < hole.r - 3 && speed < 620) {
        Object.assign(b, { x: hole.x, y: hole.y, vx: 0, vy: 0, held: 1 });
        s.bonus += 300;
        if (s.multi === 'ready') {
          s.multi = 'on';
          s.jackpot = 10000;
          s.saver = 14;
          s.balls.push({ ...fresh(), x: 90, y: 150, inLane: false, vx: 60 }, { ...fresh(), x: 290, y: 150, inLane: false, vx: -60 });
          add('multi', 5000, 189, 300, '三顆球一起來！');
          break;
        }
        add('hole', 1500, hole.x, hole.y);
        toward('hole', hole.x, hole.y);
      }
      for (const i of [0, 1] as const) {
        const [p, q] = [pivots[i]!, tip(s, i)];
        /* 擋板尖端的速度，越靠外面打得越遠 */
        const v = (i ? -1 : 1) * turn[i]!;
        collide(b, p.x, p.y, q.x, q.y, RADIUS + 7, 0.2, -(q.y - p.y) * v, (q.x - p.x) * v);
      }
      /* 左邊外道的救球器，用一次就沒了 */
      if (b.x < 40 && b.y > 530 && b.vy > 0 && s.kickback && !s.tilted) {
        s.kickback = false;
        Object.assign(b, { x: 28, vx: 0, vy: -880 });
        add('kick', 500, 70, 520, '彈回去！');
      }
      if (b.inLane && b.y > 604 && b.vy > 0) {
        Object.assign(b, fresh());
        s.mode = 'wait';
      }
      b.still = Math.hypot(b.vx, b.vy) < 16 ? b.still + dt : 0;
      if (b.still > 1.2) Object.assign(b, { vx: b.x < 189 ? 160 : -160, vy: -280, still: 0 });
    }
    for (let i = 0; i < s.balls.length; i++)
      for (let j = i + 1; j < s.balls.length; j++) {
        const [a, b] = [s.balls[i]!, s.balls[j]!];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d >= RADIUS * 2 || !d || a.ride >= 0 || b.ride >= 0 || a.held > 0 || b.held > 0) continue;
        const [ux, uy] = [(a.x - b.x) / d, (a.y - b.y) / d];
        const push = (a.vx - b.vx) * ux + (a.vy - b.vy) * uy;
        const gap = (RADIUS * 2 - d) / 2;
        (a.x += ux * gap), (a.y += uy * gap), (b.x -= ux * gap), (b.y -= uy * gap);
        if (push < 0) (a.vx -= push * ux), (a.vy -= push * uy), (b.vx += push * ux), (b.vy += push * uy);
      }
    const gone = s.balls.filter((b) => b.y > HEIGHT + 20);
    if (!gone.length) continue;
    s.balls = s.balls.filter((b) => b.y <= HEIGHT + 20);
    if (s.saver > 0 && !s.tilted) {
      for (const _ of gone) s.balls.push({ ...fresh(), vy: -1080 - random() * 100 });
      events.push({ type: 'saved', x: 189, y: 470, points: 0, text: '再給你一次' });
    } else if (s.multi === 'on' && s.balls.length <= 1) s.multi = 'none';
    if (s.balls.length) continue;
    s.multi = s.multi === 'on' ? 'none' : s.multi;
    s.mode = 'count';
    s.count = 2;
    events.push({ type: 'lost', x: 189, y: 470, points: 0 });
    break;
  }
  return events;
};
/** 按擋板時，亮著的滾道跟著換位置 */
export const shift = (s: State, side: -1 | 1) => {
  if (s.mode !== 'play') return;
  s.lit = s.lit.map((_, i) => s.lit[(i - side + 3) % 3]!);
};
