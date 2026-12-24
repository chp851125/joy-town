import type { Cue, Spot } from '../../game-kit/quick';
import type { TrayRules } from '../../game-kit/tray';
import { shuffle } from '../../game-kit/random';

/** 照號碼繡滿整張圖。圖都是自己點的，16×16 格。 */
export const [SIZE, CELL, LEFT] = [16, 28, 16];
export interface Pattern { name: string; colors: string[]; rows: string[] }
export const patterns: Pattern[] = [
  {
    name: '草莓', colors: ['#5fbf6a', '#ff5d73', '#ffd98a', '#ff9fb0', '#fff0d9'],
    rows: ['5555555115555555', '5555511115555555', '5551111111155555', '5522111111225555', '5222211112222555', '5243222222222255', '5242222322223255', '5222222222222255', '5223222232222255', '5522222222232555', '5522232222222555', '5552222223225555', '5555223222225555', '5555522222255555', '5555552222555555', '5555555225555555'],
  },
  {
    name: '貓咪', colors: ['#ffb35c', '#5b3a48', '#ffffff', '#ff8fa3', '#bfe6fa'],
    rows: ['5555555555555555', '5115555555551155', '5141555555514155', '5111111111111155', '5111121111211155', '5111111111111155', '1111211111121111', '1111211111121111', '1141111441111411', '1111133223311111', '1111333333331111', '5113323333233115', '5111332222331115', '5511133333311155', '5555111111115555', '5555555555555555'],
  },
  {
    name: '仙人掌', colors: ['#5fbf6a', '#3f9a54', '#ff8fab', '#d98a5a', '#fff0c2'],
    rows: ['5555555335555555', '5555553333555555', '5555551111555555', '5555511211555555', '5335511111155335', '5335511121155115', '5115512111155115', '5115511111155115', '5111111211111115', '5511111111111155', '5555511121155555', '5555512111155555', '5554444444444555', '5554444444444555', '5555444444445555', '5555444444445555'],
  },
  {
    name: '小魚', colors: ['#ff8f5c', '#ffd23f', '#5b3a48', '#8fdcec', '#ffffff'],
    rows: ['4444444444444444', '4444444444454444', '4444411111444444', '4444122222144444', '4441111111114414', '4412211111111414', '4122221111111114', '1155222111121111', '1135122211122111', '1155111222111111', '4111111122211114', '4441111111114414', '4444111111144414', '4544411111444444', '4444444444444454', '4444444444444444'],
  },
  {
    name: '蘑菇', colors: ['#ff6f6f', '#ffffff', '#ffe3c2', '#5b3a48', '#a9d98a'],
    rows: ['5555551111555555', '5555111221115555', '5551111221111555', '5511111111111155', '5122111111112215', '5122111221112215', '1111112222111111', '1111112222111111', '1122111221112211', '5111111111111115', '5553333333333555', '5553343333433555', '5553343333433555', '5553333443333555', '5555333333335555', '5555533333355555'],
  },
  {
    name: '飯糰', colors: ['#ffffff', '#4a4358', '#ffb0b8', '#5b3a48', '#ffe08a'],
    rows: ['5555555115555555', '5555551111555555', '5555511111155555', '5555111111115555', '5555111111115555', '5551111111111555', '5551141111411555', '5511141111411155', '5513311111133155', '5111111441111115', '5111112222111115', '1111112222111111', '1111112222111111', '1111112222111111', '5111112222111115', '5555555555555555'],
  },
];
export interface State { score: number; over: boolean; order: number[]; at: number; done: Uint8Array; tool: number; rest: number; hint: number; tick: number; streak: number }
export const pattern = (s: State) => patterns[s.order[s.at]!]!;
export const want = (s: State, i: number) => Number(pattern(s).rows[Math.floor(i / SIZE)]![i % SIZE]) - 1;
export const remain = (s: State, color: number) => {
  let count = 0;
  for (let i = 0; i < SIZE * SIZE; i++) if (!s.done[i] && want(s, i) === color) count++;
  return count;
};
const cell = (at: Spot) => {
  const [x, y] = [Math.floor((at.x - LEFT) / CELL), Math.floor((at.y - LEFT) / CELL)];
  return x < 0 || y < 0 || x >= SIZE || y >= SIZE ? -1 : y * SIZE + x;
};
const stitch = (s: State, i: number): boolean => {
  if (i < 0 || s.done[i] || want(s, i) !== s.tool) return false;
  s.done[i] = 1;
  s.score += 1 + Math.min(4, Math.floor(++s.streak / 8));
  return true;
};
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, order: shuffle(patterns.map((_, i) => i), random).slice(0, 2), at: 0, done: new Uint8Array(SIZE * SIZE), tool: 0, rest: 0, hint: 0, tick: 0, streak: 0 }),
  choose(s, tool) {
    s.tool = tool;
    return [];
  },
  down(s, at) {
    const i = cell(at);
    s.streak = 0;
    if (s.rest > 0 || i < 0 || s.done[i]) return [];
    return stitch(s, i) ? [['tap']] : [['bad', `這格是 ${want(s, i) + 1} 號`, at.x, at.y - 24]];
  },
  step(s, dt, _random, hand) {
    s.tick -= dt;
    if (s.rest > 0) {
      if ((s.rest -= dt) > 0) return [];
      if (s.at + 1 >= s.order.length) s.over = true;
      else Object.assign(s, { at: s.at + 1, done: new Uint8Array(SIZE * SIZE), tool: 0 });
      return [];
    }
    const cues: Cue[] = [];
    if (hand.hold) {
      const long = Math.max(1, Math.ceil(Math.hypot(hand.x - hand.fromX, hand.y - hand.fromY) / 10));
      let count = 0;
      for (let k = 0; k <= long; k++) count += Number(stitch(s, cell({ x: hand.fromX + ((hand.x - hand.fromX) * k) / long, y: hand.fromY + ((hand.y - hand.fromY) * k) / long })));
      if (count && s.tick <= 0) (s.tick = 0.07), cues.push(['tap']);
    }
    if (remain(s, s.tool)) return cues;
    /* 這個顏色繡完，自動換到下一個還沒繡完的 */
    const next = pattern(s).colors.findIndex((_, i) => remain(s, i));
    if (next >= 0) {
      s.tool = next;
      return [...cues, ['good', '換下一色']];
    }
    s.rest = 2.4;
    s.score += 50;
    return [...cues, ['great', `${pattern(s).name}繡好了！`]];
  },
};
