import type { Cue } from '../../game-kit/quick';
import type { Random } from '../../game-kit/random';
import type { TrayRules } from '../../game-kit/tray';

/** 西瓜炸彈：在格子迷宮放西瓜，炸開木箱、趕走蟲子。自己站在十字範圍裡也會中。 */
export const N = 11;
export const C = 42;
export const M = 9;
export const FUSE = 2.1;
export interface Mover { x: number; y: number; tx: number; ty: number; dx: number; dy: number }
export interface Bug extends Mover { speed: number; kind: number }
export interface State {
  score: number; over: boolean; level: number; map: number[]; me: Mover; bugs: Bug[]; melons: { i: number; t: number }[]; fire: Map<number, number>; items: Map<number, 'range' | 'more' | 'fast'>;
  range: number; most: number; speed: number; hearts: number; safe: number; rest: number; time: number;
}
/** 地圖：0 空地、1 石頭、2 木箱 */
const at = (x: number, y: number) => y * N + x;
const mover = (x: number, y: number) => ({ x, y, tx: x, ty: y, dx: 0, dy: 0 });
const deal = (level: number, random: Random) => {
  const map = Array.from({ length: N * N }, (_, i) => {
    const [x, y] = [i % N, Math.floor(i / N)];
    if (x % 2 && y % 2) return 1;
    return x + y < 3 || random() > 0.5 ? 0 : 2;
  });
  const free = map.flatMap((v, i) => (v === 1 || (i % N) + Math.floor(i / N) < 9 ? [] : [i]));
  const bugs = Array.from({ length: Math.min(7, 2 + level) }, (_, k): Bug => {
    const i = free.splice(Math.floor(random() * free.length), 1)[0]!;
    map[i] = 0;
    return { ...mover(i % N, Math.floor(i / N)), speed: 1.3 + Math.min(1.1, level * 0.12) + (k % 3 === 2 ? 0.5 : 0), kind: k % 3 };
  });
  return { level, map, bugs, me: mover(0, 0), melons: [], fire: new Map<number, number>(), items: new Map<number, 'range' | 'more' | 'fast'>(), safe: 1.5, rest: 0, time: 0 };
};
export const cell = (m: Mover) => at(Math.round(m.x), Math.round(m.y));
const open = (s: State, x: number, y: number) => x >= 0 && y >= 0 && x < N && y < N && !s.map[at(x, y)] && !s.melons.some((b) => b.i === at(x, y));
/** 走到下一格再決定方向 */
const walk = (s: State, m: Mover, far: number, choose: () => [number, number]) => {
  while (far > 0) {
    const [dx, dy] = [m.tx - m.x, m.ty - m.y];
    const d = Math.abs(dx) + Math.abs(dy);
    if (d > far) {
      m.x += Math.sign(dx) * far;
      m.y += Math.sign(dy) * far;
      return;
    }
    [m.x, m.y] = [m.tx, m.ty];
    far -= d;
    const [ax, ay] = choose();
    if ((!ax && !ay) || !open(s, m.tx + ax, m.ty + ay)) return;
    Object.assign(m, { dx: ax, dy: ay, tx: m.tx + ax, ty: m.ty + ay });
  }
};
/** 炸開會波及的格子 */
export const blast = (s: State, i: number) => {
  const out = [i];
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const)
    for (let k = 1; k <= s.range; k++) {
      const [x, y] = [(i % N) + dx * k, Math.floor(i / N) + dy * k];
      if (x < 0 || y < 0 || x >= N || y >= N || s.map[at(x, y)] === 1) break;
      out.push(at(x, y));
      if (s.map[at(x, y)] === 2) break;
    }
  return out;
};
const put = (s: State): Cue[] => {
  const i = cell(s.me);
  if (s.rest > 0 || s.melons.length >= s.most || s.melons.some((b) => b.i === i)) return [];
  s.melons.push({ i, t: FUSE });
  return [['tap']];
};
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, range: 1, most: 1, speed: 3.6, hearts: 3, ...deal(0, random) }),
  choose: (s) => put(s),
  space: (s) => put(s),
  step(s, dt, random, hand): Cue[] {
    if (s.rest > 0) {
      if ((s.rest -= dt) <= 0) Object.assign(s, deal(s.level + 1, random));
      return [];
    }
    s.time += dt;
    s.safe -= dt;
    const out: Cue[] = [];
    walk(s, s.me, s.speed * dt, () => {
      if (hand.keys) return [hand.keys, 0];
      if (hand.tilt) return [0, hand.tilt];
      if (!hand.hold) return [0, 0];
      const [dx, dy] = [(hand.x - M) / C - 0.5 - s.me.tx, (hand.y - M) / C - 0.5 - s.me.ty];
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 0.5) return [0, 0];
      const [h, v] = [[Math.sign(dx), 0], [0, Math.sign(dy)]] as [[number, number], [number, number]];
      const [first, second] = Math.abs(dx) > Math.abs(dy) ? [h, v] : [v, h];
      return open(s, s.me.tx + first[0], s.me.ty + first[1]) || !(second[0] || second[1]) ? first : second;
    });
    for (const b of s.bugs)
      walk(s, b, b.speed * dt, () => {
        const ways = ([[1, 0], [-1, 0], [0, 1], [0, -1]] as [number, number][]).filter(([x, y]) => open(s, b.tx + x, b.ty + y));
        const ahead = ways.filter(([x, y]) => x !== -b.dx || y !== -b.dy);
        const list = ahead.length ? ahead : ways;
        if (b.kind === 2 && list.length > 1 && random() < 0.5) return list.reduce((p, q) => (Math.hypot(b.tx + q[0] - s.me.x, b.ty + q[1] - s.me.y) < Math.hypot(b.tx + p[0] - s.me.x, b.ty + p[1] - s.me.y) ? q : p));
        return list[Math.floor(random() * list.length)] ?? [0, 0];
      });
    for (const m of s.melons) m.t -= dt;
    for (let m = s.melons.find((b) => b.t <= 0); m; m = s.melons.find((b) => b.t <= 0)) {
      s.melons = s.melons.filter((b) => b !== m);
      for (const i of blast(s, m.i)) {
        s.fire.set(i, 0.45);
        s.items.delete(i);
        const chain = s.melons.find((b) => b.i === i);
        if (chain) chain.t = 0;
        if (s.map[i] !== 2) continue;
        s.map[i] = 0;
        s.score += 5;
        const lucky = random();
        if (lucky < 0.3) s.items.set(i, lucky < 0.12 ? 'range' : lucky < 0.23 ? 'more' : 'fast');
      }
      out.push(['splash']);
    }
    for (const [i, t] of s.fire) t > dt ? s.fire.set(i, t - dt) : s.fire.delete(i);
    s.bugs = s.bugs.filter((b) => {
      if (!s.fire.has(cell(b))) return true;
      s.score += 50;
      out.push(['good', '+50', M + (b.x + 0.5) * C, M + b.y * C]);
      return false;
    });
    const here = cell(s.me);
    const item = s.items.get(here);
    if (item) {
      s.items.delete(here);
      s.score += 10;
      if (item === 'range') s.range = Math.min(5, s.range + 1);
      else if (item === 'more') s.most = Math.min(5, s.most + 1);
      else s.speed = Math.min(5.4, s.speed + 0.45);
      out.push(['great', { range: '炸更遠', more: '多一顆', fast: '跑更快' }[item], M + (s.me.x + 0.5) * C, M + s.me.y * C]);
    }
    if (s.safe <= 0 && (s.fire.has(here) || s.bugs.some((b) => Math.hypot(b.x - s.me.x, b.y - s.me.y) < 0.6))) {
      s.hearts--;
      s.safe = 2.2;
      out.push(['bad', '好痛', M + (s.me.x + 0.5) * C, M + s.me.y * C]);
      if (s.hearts <= 0) s.over = true;
    }
    if (!s.bugs.length && !s.over) {
      s.score += 100;
      s.rest = 1.5;
      out.push(['great', `第 ${s.level + 1} 關清空`, 240, 200]);
    }
    return out;
  },
};
