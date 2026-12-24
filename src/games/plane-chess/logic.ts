import type { Cue } from '../../game-kit/quick';
import { int, type Random } from '../../game-kit/random';
import type { TrayRules } from '../../game-kit/tray';

/**
 * 飛行棋，四家各兩架。每架的位置用自己走了幾格表示：
 * -1 在機場，0 到 50 在外圈，51 到 55 是回家的路，56 到家。
 */
export const [HOME, LAST, PLANES, C] = [56, 50, 2, 32];
export const names = ['你', '兔子', '熊', '青蛙'] as const;
const ring: [number, number][] = [];
const go = (x: number, y: number, dx: number, dy: number, n: number) => { for (let i = 0; i < n; i++) ring.push([x + dx * i, y + dy * i]); };
go(1, 6, 1, 0, 5); go(6, 5, 0, -1, 6); go(7, 0, 0, 0, 1); go(8, 0, 0, 1, 6); go(9, 6, 1, 0, 6); go(14, 7, 0, 0, 1);
go(14, 8, -1, 0, 6); go(8, 9, 0, 1, 6); go(7, 14, 0, 0, 1); go(6, 14, 0, -1, 6); go(5, 8, -1, 0, 6); go(0, 7, 0, 0, 1); go(0, 6, 0, 0, 1);
export { ring };
const lane = [[1, 0], [0, 1], [-1, 0], [0, -1]] as const;
const start = [[0, 7], [7, 0], [14, 7], [7, 14]] as const;
/** 機場在四個角落 */
const yard = [[1.5, 1.5], [10.5, 1.5], [10.5, 10.5], [1.5, 10.5]] as const;
export const abs = (who: number, at: number) => (at >= 0 && at <= LAST ? (at + who * 13) % 52 : -1);
export const xy = (who: number, at: number, i: number): [number, number] => {
  if (at < 0) return [(yard[who]![0] + i * 2 + 0.5) * C, (yard[who]![1] + 1.5) * C];
  if (at <= LAST) { const [x, y] = ring[abs(who, at)]!; return [(x + 0.5) * C, (y + 0.5) * C]; }
  const n = Math.min(at, HOME) - LAST;
  const near = at >= HOME ? (i - 0.5) * 14 : 0;
  return [(start[who]![0] + lane[who]![0] * n + 0.5) * C + (lane[who]![0] ? 0 : near), (start[who]![1] + lane[who]![1] * n + 0.5) * C + (lane[who]![0] ? near : 0)];
};
export interface State { score: number; over: boolean; at: number[][]; turn: number; dice: number; phase: 'roll' | 'spin' | 'pick' | 'walk' | 'pause'; wait: number; path: number[]; moving: number; rank: number[]; hits: number; rounds: number }
export const can = (at: number, dice: number) => (at < 0 ? dice >= 5 : at < HOME);
const options = (s: State) => s.at[s.turn]!.flatMap((a, i) => (can(a, s.dice) ? [i] : []));
/** 走幾步會經過哪些格子；到家前多的步數要往回退 */
export const route = (at: number, dice: number): number[] => {
  if (at < 0) return [0];
  const out: number[] = [];
  for (let i = 1; i <= dice; i++) out.push(at + i > HOME ? HOME * 2 - at - i : at + i);
  return out;
};
/** 停下來之後，自己顏色的格子會再跳 */
export const bonus = (at: number) => (at === 16 ? 28 : at > 0 && at < 48 && at % 4 === 0 ? at + 4 : at);
const roll = (s: State): Cue[] => {
  Object.assign(s, { phase: 'spin', wait: 0.55 });
  return [['tap']];
};
const set = (s: State, i: number): Cue[] => {
  Object.assign(s, { moving: i, path: route(s.at[s.turn]![i]!, s.dice), phase: 'walk', wait: 0.12 });
  return [['jump']];
};
const next = (s: State) => {
  const again = s.dice === 6 && !s.rank.includes(s.turn);
  if (!again) do {
    s.turn = (s.turn + 1) % 4;
    if (!s.turn) s.rounds++;
  } while (s.rank.includes(s.turn));
  Object.assign(s, { phase: 'roll', wait: s.turn ? 0.45 : 0 });
};
/** 撞掉停在同一格的別家飛機 */
const bump = (s: State): number => {
  const here = abs(s.turn, s.at[s.turn]![s.moving]!);
  let n = 0;
  if (here >= 0) s.at.forEach((list, who) => who !== s.turn && list.forEach((a, i) => {
    if (abs(who, a) !== here) return;
    list[i] = -1;
    n++;
  }));
  if (!s.turn) s.hits += n;
  return n;
};
const choose = (s: State, list: number[]) => {
  const value = (i: number) => {
    const a = s.at[s.turn]![i]!;
    const end = bonus(route(a, s.dice).at(-1)!);
    const spot = abs(s.turn, end);
    const hit = spot >= 0 && s.at.some((l, who) => who !== s.turn && l.some((x) => abs(who, x) === spot));
    return (hit ? 50 : 0) + (end === HOME ? 60 : 0) + (a < 0 ? 30 : 0) + (end - a) * 2 + a * 0.2;
  };
  return list.reduce((best, i) => (value(i) > value(best) ? i : best), list[0]!);
};
export const rules: TrayRules<State> = {
  create: () => ({ score: 0, over: false, at: names.map(() => Array<number>(PLANES).fill(-1)), turn: 0, dice: 6, phase: 'roll', wait: 0, path: [], moving: 0, rank: [], hits: 0, rounds: 1 }),
  step(s, dt, random: Random) {
    if (s.wait && (s.wait = Math.max(0, s.wait - dt))) return [];
    if (s.phase === 'roll') return s.turn ? roll(s) : [];
    if (s.phase === 'spin') {
      s.dice = int(1, 6, random);
      const list = options(s);
      if (!list.length) {
        Object.assign(s, { phase: 'pause', wait: 0.6 });
        return s.turn ? [] : [['tap', s.dice < 5 && s.at[0]!.some((a) => a < 0) ? '要 5 或 6 才能起飛' : '不能走', 240, 240]];
      }
      if (s.turn) return set(s, choose(s, list));
      if (list.length === 1 || s.at[0]![0] === s.at[0]![1]) return set(s, list[0]!);
      s.phase = 'pick';
      return [];
    }
    if (s.phase === 'pause') {
      next(s);
      return [];
    }
    if (s.phase !== 'walk') return [];
    const mine = s.at[s.turn]!;
    if (s.path.length) {
      mine[s.moving] = s.path.shift()!;
      s.wait = s.path.length ? 0.11 : 0.2;
      return s.turn ? [] : [['tap']];
    }
    const [x, y] = xy(s.turn, mine[s.moving]!, s.moving);
    const cues: Cue[] = [];
    let hit = bump(s);
    const far = bonus(mine[s.moving]!);
    if (far !== mine[s.moving]) {
      cues.push(['jump', far - mine[s.moving]! > 4 ? '飛過去！' : '再跳四格', x, y - 20]);
      mine[s.moving] = far;
      hit += bump(s);
    }
    if (hit) cues.push([s.turn ? 'bad' : 'great', '撞回機場', x, y]);
    if (mine[s.moving] === HOME) cues.push(['great', '到家！', x, y]);
    if (mine.every((a) => a === HOME)) s.rank.push(s.turn);
    if (s.rank.includes(0) || s.rank.length === 3) {
      if (!s.rank.includes(0)) s.rank.push(0);
      s.score = [400, 250, 150, 50][s.rank.indexOf(0)]! + s.hits * 20;
      s.over = true;
      return cues;
    }
    Object.assign(s, { phase: 'pause', wait: 0.3 });
    return cues;
  },
  down(s, at) {
    if (s.phase !== 'pick') return [];
    const hit = options(s).find((i) => { const [x, y] = xy(0, s.at[0]![i]!, i); return Math.hypot(at.x - x, at.y - y) < 27; });
    return hit === undefined ? [] : set(s, hit);
  },
  choose: (s) => (s.phase === 'roll' && !s.turn && !s.wait ? roll(s) : []),
  /* 空白鍵擲骰子；要選飛機時選走在前面的那架 */
  space: (s) => (s.phase === 'pick' ? set(s, choose(s, options(s))) : s.phase === 'roll' && !s.turn && !s.wait ? roll(s) : []),
};
