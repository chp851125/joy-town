import type { Cue } from '../../game-kit/quick';
import { shuffle, type Random } from '../../game-kit/random';
import type { TrayRules } from '../../game-kit/tray';

/** 賓果連線。輪流喊 1 到 25，兩邊都圈，先連滿五線贏，三局。 */
export const [N, NEED, GAMES] = [5, 5, 3];
export const [CELL, LEFT, TOP] = [84, 30, 38];
export interface State { score: number; over: boolean; game: number; mine: number[]; cat: number[]; called: number[]; turn: 0 | 1; wait: number; wins: [number, number]; result: '' | 'win' | 'lose' | 'draw' }
export const lines: number[][] = [
  ...Array.from({ length: N }, (_, y) => Array.from({ length: N }, (_, x) => y * N + x)),
  ...Array.from({ length: N }, (_, x) => Array.from({ length: N }, (_, y) => y * N + x)),
  Array.from({ length: N }, (_, i) => i * (N + 1)),
  Array.from({ length: N }, (_, i) => (i + 1) * (N - 1)),
];
export const done = (card: number[], called: number[]) => lines.filter((l) => l.every((i) => called.includes(card[i]!)));
const fill = (random: Random) => shuffle(Array.from({ length: N * N }, (_, i) => i + 1), random);
/** 每個數字對這張卡有多大的幫助：越接近完成的線越值得 */
export const worth = (card: number[], called: number[], n: number) => {
  const at = card.indexOf(n);
  return lines.reduce((sum, l) => (l.includes(at) ? sum + 3 ** l.filter((i) => called.includes(card[i]!)).length : sum), 0);
};
const deal = (game: number, random: Random) => ({ game, mine: fill(random), cat: fill(random), called: [], turn: (game % 2) as 0 | 1, wait: game % 2 ? 1 : 0, result: '' as const });
const call = (s: State, n: number): Cue[] => {
  const before = done(s.mine, s.called).length;
  s.called.push(n);
  const who = s.turn;
  const [me, cat] = [done(s.mine, s.called).length, done(s.cat, s.called).length];
  s.turn = who ? 0 : 1;
  s.wait = 0.95;
  if (me >= NEED || cat >= NEED) {
    s.result = me >= NEED && cat >= NEED ? 'draw' : me >= NEED ? 'win' : 'lose';
    if (s.result !== 'lose') s.wins[0]++;
    if (s.result !== 'win') s.wins[1]++;
    s.score += s.result === 'win' ? 100 + (NEED - cat) * 20 : s.result === 'draw' ? 60 : me * 10;
    s.wait = 2.2;
    return [[s.result === 'lose' ? 'bad' : 'great', s.result === 'win' ? '賓果！' : s.result === 'draw' ? '同時連滿' : '貓喊賓果了', 240, 220]];
  }
  const text = `${who ? '貓喊' : ''} ${n}`;
  return [[me > before ? 'great' : 'tap', me > before ? `${me} 線！` : who ? text : '', 240, 200]];
};
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, wins: [0, 0], ...deal(0, random) }),
  step(s, dt, random) {
    if (!s.wait || (s.wait = Math.max(0, s.wait - dt))) return [];
    if (s.result) {
      if (s.game + 1 >= GAMES) s.over = true;
      else Object.assign(s, deal(s.game + 1, random));
      return [];
    }
    if (!s.turn) return [];
    const free = s.cat.filter((n) => !s.called.includes(n));
    /* 貓偶爾會看漏 */
    const best = Math.max(...free.map((n) => worth(s.cat, s.called, n)));
    const good = free.filter((n) => worth(s.cat, s.called, n) >= best * (random() < 0.3 ? 0.4 : 1));
    return call(s, good[Math.floor(random() * good.length)]!);
  },
  down(s, at) {
    const [x, y] = [Math.floor((at.x - LEFT) / CELL), Math.floor((at.y - TOP) / CELL)];
    if (s.turn || s.wait || s.result || x < 0 || y < 0 || x >= N || y >= N) return [];
    const n = s.mine[y * N + x]!;
    return s.called.includes(n) ? [] : call(s, n);
  },
  choose(s, _, random) {
    if (!s.called.length) s.mine = fill(random);
    return [];
  },
};
