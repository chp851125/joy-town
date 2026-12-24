import type { Cue } from '../../game-kit/quick';
import type { TrayRules } from '../../game-kit/tray';
import { steps, type Direction } from '../../game-kit/pen';
import { pick, type Random } from '../../game-kit/random';

/** 倉鼠在迷宮裡吃瓜子，四隻貓各有各的追法。吃到貓薄荷，貓就會暈頭轉向。 */
export const SIZE = 15;
export const mazes = [
  ['###############', '#o.....#.....o#', '#.##.#.#.#.##.#', '#....#...#....#', '##.#.##.##.#.##', '#..#.......#..#', '#.##.##-##.##.#', '.....#GGG#.....', '#.##.#####.##.#', '#.............#', '#.##.##.##.##.#', '#..#...P...#..#', '##.#.#####.#.##', '#o...........o#', '###############'],
  ['###############', '#o...#...#...o#', '#.##.#.#.#.##.#', '#.#....#....#.#', '#.#.##.#.##.#.#', '#.............#', '###.###-###.###', '....#GGGGG#....', '###.#######.###', '#......P......#', '#.##.#.#.#.##.#', '#..#.#.#.#.#..#', '##.#.#.#.#.#.##', '#o...........o#', '###############'],
  ['###############', '#o....#.#....o#', '#.###.#.#.###.#', '#.............#', '#.#.##.#.##.#.#', '#.#....#....#.#', '#...###-###...#', '....#GGGGG#....', '#...#######...#', '#.#.........#.#', '#.#.##.#.##.#.#', '#......P......#', '#.###.###.###.#', '#o...........o#', '###############'],
];
export interface Mover { x: number; y: number; dir: Direction; t: number; moving: boolean }
export interface Cat extends Mover { kind: number; home: number; caught: boolean }
export interface State {
  score: number; over: boolean; level: number; beans: Uint8Array; me: Mover; want: Direction; cats: Cat[]; scared: number; combo: number; hearts: number; rest: number; time: number; dead: boolean; eaten: number; treat: number;
}
const flip: Record<Direction, Direction> = { up: 'down', down: 'up', left: 'right', right: 'left' };
export const tile = (level: number, x: number, y: number) => mazes[level % mazes.length]![y]?.[(x + SIZE) % SIZE] ?? '#';
export const wall = (level: number, x: number, y: number, cat = false) => { const c = tile(level, x, y); return c === '#' || (!cat && (c === '-' || c === 'G')); };
const find = (level: number, mark: string) => {
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) if (tile(level, x, y) === mark) return { x, y };
  return { x: 7, y: 9 };
};
const seat = (level: number) => ({
  me: { ...find(level, 'P'), dir: 'left' as Direction, t: 0, moving: false },
  want: 'left' as Direction,
  cats: [0, 1, 2, 3].map((kind): Cat => ({ x: 6 + (kind % 3), y: 7, dir: 'up', t: 0, moving: true, kind, home: 0.5 + kind * 2.4, caught: false })),
  scared: 0,
  combo: 0,
  rest: 1.4,
  dead: false,
});
const deal = (level: number) => ({ level, beans: Uint8Array.from(mazes[level % mazes.length]!.join(''), (c) => (c === '.' ? 1 : c === 'o' ? 2 : 0)), eaten: 0, treat: 0, ...seat(level) });
export const place = (m: Mover) => ({ x: m.x + (m.moving ? steps[m.dir][0] * m.t : 0), y: m.y + (m.moving ? steps[m.dir][1] * m.t : 0) });
/** 貓的目標：直接追、堵前面、繞後面、有時候亂逛 */
const target = (s: State, c: Cat) => {
  const [dx, dy] = steps[s.me.dir];
  if (c.caught) return { x: 7, y: 7 };
  if (s.time % 26 < 6) return [{ x: 13, y: 0 }, { x: 1, y: 0 }, { x: 13, y: 14 }, { x: 1, y: 14 }][c.kind]!;
  if (c.kind === 1) return { x: s.me.x + dx * 4, y: s.me.y + dy * 4 };
  if (c.kind === 2) return { x: s.me.x - dx * 3, y: s.me.y - dy * 3 };
  if (c.kind === 3 && Math.hypot(c.x - s.me.x, c.y - s.me.y) < 5) return { x: 1, y: 14 };
  return s.me;
};
const turnCat = (s: State, c: Cat, random: Random) => {
  const inside = tile(s.level, c.x, c.y) === 'G' || tile(s.level, c.x, c.y) === '-';
  const goal = inside && !c.caught ? { x: 7, y: 4 } : target(s, c);
  const options = (Object.keys(steps) as Direction[]).filter((d) => {
    const [nx, ny] = [c.x + steps[d][0], c.y + steps[d][1]];
    if (wall(s.level, nx, ny, inside || c.caught)) return false;
    return d !== flip[c.dir] || inside;
  });
  if (!options.length) return flip[c.dir];
  if (s.scared > 0 && !c.caught && !inside) return pick(options, random);
  return options.sort((a, b) => Math.hypot(c.x + steps[a][0] - goal.x, c.y + steps[a][1] - goal.y) - Math.hypot(c.x + steps[b][0] - goal.x, c.y + steps[b][1] - goal.y))[0]!;
};
export const rules: TrayRules<State> = {
  create: () => ({ score: 0, over: false, hearts: 3, time: 0, ...deal(0) }),
  turn(s, d) {
    s.want = d;
    return [];
  },
  choose(s, tool) {
    s.want = (['left', 'up', 'down', 'right'] as const)[tool] ?? s.want;
    return [];
  },
  step(s, dt, random, hand) {
    if (s.rest > 0) {
      if ((s.rest -= dt) > 0) return [];
      if (s.dead) {
        if (s.hearts <= 0) s.over = true;
        else Object.assign(s, seat(s.level));
      }
      return [];
    }
    const cues: Cue[] = [];
    s.time += dt;
    s.scared = Math.max(0, s.scared - dt);
    if (!s.scared) s.combo = 0;
    /* 手指按著的地方在哪個方向，就往那邊走 */
    if (hand.hold) {
      const at = place(s.me);
      const [dx, dy] = [hand.x / 32 - at.x - 0.5, hand.y / 32 - at.y - 0.5];
      if (Math.hypot(dx, dy) > 0.8) s.want = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
    }
    const m = s.me;
    if (m.moving && s.want === flip[m.dir]) {
      m.x = (m.x + steps[m.dir][0] + SIZE) % SIZE;
      m.y += steps[m.dir][1];
      m.t = 1 - m.t;
      m.dir = s.want;
    }
    m.t += m.moving ? dt * 5.6 : 0;
    if (!m.moving || m.t >= 1) {
      if (m.moving) {
        m.x = (m.x + steps[m.dir][0] + SIZE) % SIZE;
        m.y += steps[m.dir][1];
        m.t -= 1;
        const i = m.y * SIZE + m.x;
        const bean = s.beans[i];
        if (bean) {
          s.beans[i] = 0;
          s.eaten++;
          s.score += bean === 2 ? 10 : 1;
          cues.push([bean === 2 ? 'great' : 'tap']);
          if (bean === 2) {
            s.scared = Math.max(3, 7.5 - s.level * 0.6);
            for (const c of s.cats) if (!c.caught) c.dir = flip[c.dir], (c.t = 1 - c.t), (c.x = (c.x - steps[c.dir][0] + SIZE) % SIZE), (c.y -= steps[c.dir][1]);
          }
          if (s.eaten === 45) s.treat = 9;
        }
        const home = find(s.level, 'P');
        if (s.treat > 0 && m.x === home.x && m.y === home.y) {
          s.treat = 0;
          s.score += 30;
          cues.push(['good', '起司 +30', m.x * 32, m.y * 32]);
        }
      }
      const can = (d: Direction) => !wall(s.level, m.x + steps[d][0], m.y + steps[d][1]);
      if (can(s.want)) m.dir = s.want;
      m.moving = can(m.dir);
      if (!m.moving) m.t = 0;
    }
    s.treat -= dt;
    for (const c of s.cats) {
      if ((c.home -= dt) > 0) continue;
      const slow = c.caught ? 11 : s.scared > 0 ? 2.9 : 4.4 + Math.min(1.1, s.level * 0.25);
      c.t += dt * slow;
      if (c.t >= 1) {
        c.x = (c.x + steps[c.dir][0] + SIZE) % SIZE;
        c.y += steps[c.dir][1];
        c.t -= 1;
        if (c.caught && c.x === 7 && c.y === 7) Object.assign(c, { caught: false, home: 1.2, t: 0 });
        c.dir = turnCat(s, c, random);
      } else if (c.t < dt * slow * 1.5 && wall(s.level, c.x + steps[c.dir][0], c.y + steps[c.dir][1], true)) c.dir = turnCat(s, c, random);
      const [a, b] = [place(m), place(c)];
      if (c.caught || Math.hypot(a.x - b.x, a.y - b.y) > 0.62) continue;
      if (s.scared > 0) {
        c.caught = true;
        const won = 20 * 2 ** s.combo++;
        s.score += won;
        cues.push(['great', `+${won}`, a.x * 32 + 16, a.y * 32]);
        continue;
      }
      s.hearts--;
      Object.assign(s, { dead: true, rest: 1.4 });
      return [...cues, ['bad', '被抓到了', a.x * 32 + 16, a.y * 32]];
    }
    if (!s.beans.some(Boolean)) {
      s.score += 50;
      Object.assign(s, deal(s.level + 1));
      return [...cues, ['great', `第 ${s.level + 1} 關`]];
    }
    return cues;
  },
};
