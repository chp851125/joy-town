/** 撈金魚的規則，不碰畫面，方便測試 */
export const POOL = { left: 34, right: 606, top: 40, bottom: 446 };
export const NET_RADIUS = 54;
/** 紙網要沉下去這麼久才撈得起魚 */
export const MIN_DIP = 0.2;
export const ROUND = 60;
const SOAK = 7;
const SCOOP = 3;
const FISH_COUNT = 12;

export const kinds = {
  orange: { points: 10, weight: 6, speed: 62, size: 2 },
  white: { points: 20, weight: 4, speed: 118, size: 1.4 },
  gold: { points: 50, weight: 26, speed: 78, size: 2.9 },
} as const;
export type Kind = keyof typeof kinds;

export interface Fish {
  kind: Kind;
  x: number;
  y: number;
  heading: number;
  turn: number;
  /** 受驚後加速逃跑的剩餘秒數 */
  scared: number;
}
export interface State {
  time: number;
  score: number;
  caught: number;
  /** 包含手上這張 */
  nets: number;
  /** 紙網強度，0 就破 */
  paper: number;
  net: { x: number; y: number; down: boolean; dip: number };
  fish: Fish[];
}
export type Result = { type: 'miss' | 'early' | 'broken' } | { type: 'caught'; fish: Fish[]; points: number };

const spawn = (s: State, random: () => number, inside: boolean): Fish => {
  const roll = random();
  const kind: Kind = roll < 0.14 && !s.fish.some((f) => f.kind === 'gold') ? 'gold' : roll < 0.42 ? 'white' : 'orange';
  const fromLeft = random() < 0.5;
  return {
    kind,
    x: inside ? POOL.left + random() * (POOL.right - POOL.left) : fromLeft ? -50 : 690,
    y: POOL.top + 40 + random() * (POOL.bottom - POOL.top - 80),
    heading: inside ? random() * Math.PI * 2 : fromLeft ? 0 : Math.PI,
    turn: 0,
    scared: 0,
  };
};

export const create = (random: () => number): State => {
  const s: State = { time: ROUND, score: 0, caught: 0, nets: 3, paper: 100, net: { x: 320, y: 250, down: false, dip: 0 }, fish: [] };
  while (s.fish.length < FISH_COUNT) s.fish.push(spawn(s, random, true));
  return s;
};

export const isOver = (s: State) => s.nets <= 0 || s.time <= 0;

const breakNet = (s: State) => {
  s.nets--;
  s.paper = s.nets > 0 ? 100 : 0;
  s.net.down = false;
};

export const dip = (s: State) => {
  if (s.net.down || isOver(s)) return;
  s.net.down = true;
  s.net.dip = 0;
  /* 水花會嚇跑附近的魚，等牠們靜下來再撈 */
  for (const f of s.fish) if (Math.hypot(f.x - s.net.x, f.y - s.net.y) < NET_RADIUS * 1.5) f.scared = 0.22;
};

export const lift = (s: State, random: () => number): Result | undefined => {
  if (!s.net.down) return;
  s.net.down = false;
  if (s.net.dip < MIN_DIP) return { type: 'early' };
  const got = s.fish.filter((f) => Math.hypot(f.x - s.net.x, f.y - s.net.y) < NET_RADIUS);
  const cost = SCOOP + got.reduce((sum, f) => sum + kinds[f.kind].weight, 0);
  if (cost >= s.paper) {
    breakNet(s);
    return { type: 'broken' };
  }
  s.paper -= cost;
  if (!got.length) return { type: 'miss' };
  const points = got.reduce((sum, f) => sum + kinds[f.kind].points, 0) * got.length;
  s.score += points;
  s.caught += got.length;
  s.fish = s.fish.filter((f) => !got.includes(f));
  while (s.fish.length < FISH_COUNT) s.fish.push(spawn(s, random, false));
  return { type: 'caught', fish: got, points };
};

/** 回傳 true 代表紙網泡破了 */
export const step = (s: State, dt: number, random: () => number): boolean => {
  s.time = Math.max(0, s.time - dt);
  for (const f of s.fish) {
    const { speed } = kinds[f.kind];
    f.turn += (random() - 0.5) * dt * 9;
    f.turn *= 1 - dt * 1.2;
    f.heading += f.turn * dt;
    if (f.scared > 0) {
      f.scared -= dt;
      f.heading = Math.atan2(f.y - s.net.y, f.x - s.net.x);
    }
    /* 靠近池邊就慢慢轉回中間 */
    const outside = f.x < POOL.left + 30 || f.x > POOL.right - 30 || f.y < POOL.top + 30 || f.y > POOL.bottom - 30;
    if (outside) {
      const home = Math.atan2(240 - f.y, 320 - f.x);
      const diff = Math.atan2(Math.sin(home - f.heading), Math.cos(home - f.heading));
      f.heading += diff * Math.min(1, dt * 3);
    }
    const v = speed * (f.scared > 0 ? 2 : 1) * dt;
    f.x += Math.cos(f.heading) * v;
    f.y += Math.sin(f.heading) * v;
  }
  if (!s.net.down) return false;
  s.net.dip += dt;
  s.paper -= SOAK * dt;
  if (s.paper > 0) return false;
  breakNet(s);
  return true;
};
