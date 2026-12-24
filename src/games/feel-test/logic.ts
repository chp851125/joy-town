import type { Cue, Spot } from '../../game-kit/quick';
import type { TrayRules } from '../../game-kit/tray';
import type { Random } from '../../game-kit/random';

/** 手感測驗：八個小題目，不給尺也不給時鐘，每題一百分。 */
export type Kind = 'circle' | 'timer' | 'centre' | 'angle' | 'line' | 'length' | 'count' | 'shade';
export const tests: { kind: Kind; name: string; hint: string }[] = [
  { kind: 'circle', name: '徒手畫圓', hint: '一筆畫一個圓，越圓越好' },
  { kind: 'timer', name: '心裡數秒', hint: '按一下開始，數到了再按一下' },
  { kind: 'centre', name: '找正中間', hint: '點在這塊布的正中央' },
  { kind: 'angle', name: '轉到這個角度', hint: '拖著指針轉，放開就算' },
  { kind: 'line', name: '直直連過去', hint: '從左邊的點一筆畫到右邊的點' },
  { kind: 'length', name: '剪一樣長', hint: '把下面的緞帶拉到一樣長，放開就算' },
  { kind: 'count', name: '看一眼有幾個', hint: '看完用滑的選數量，放開就算' },
  { kind: 'shade', name: '調一樣的顏色', hint: '左右滑調顏色，放開就算' },
];
export interface State {
  score: number; over: boolean; at: number; mode: 'do' | 'show'; wait: number; marks: number[]; path: Spot[]; value: number; goal: number; held: boolean; clock: number; running: boolean; box: { x: number; y: number; w: number; h: number; turn: number }; dots: Spot[]; note: string;
}
const deal = (at: number, random: Random) => {
  const { kind } = tests[at]!;
  const goal = kind === 'timer' ? 4 + Math.floor(random() * 5) : kind === 'angle' ? 25 + Math.floor(random() * 29) * 5 : kind === 'length' ? 130 + random() * 190 : kind === 'count' ? 11 + Math.floor(random() * 14) : random();
  const dots: Spot[] = [];
  if (kind === 'count') for (let n = 0; dots.length < goal && n < 4000; n++) {
    const q = { x: 60 + random() * 360, y: 80 + random() * 230 };
    if (dots.every((d) => Math.hypot(d.x - q.x, d.y - q.y) > 34)) dots.push(q);
  }
  return { at, mode: 'do' as const, wait: 0, path: [] as Spot[], value: kind === 'length' ? 40 : kind === 'count' ? 1 : 0, goal, held: false, clock: 0, running: false, box: { x: 240 + (random() - 0.5) * 90, y: 230 + (random() - 0.5) * 90, w: 190 + random() * 130, h: 120 + random() * 130, turn: (random() - 0.5) * 1.2 }, dots, note: '' };
};
/** 畫的圈有多圓：半徑忽大忽小、沒接起來都會扣分 */
export const roundness = (path: Spot[]) => {
  if (path.length < 8) return undefined;
  /* 先照距離重新取點，畫得慢的地方才不會算太多次 */
  const even: Spot[] = [path[0]!];
  for (const q of path) while (Math.hypot(q.x - even.at(-1)!.x, q.y - even.at(-1)!.y) >= 6) {
    const last = even.at(-1)!;
    const d = Math.hypot(q.x - last.x, q.y - last.y);
    even.push({ x: last.x + ((q.x - last.x) * 6) / d, y: last.y + ((q.y - last.y) * 6) / d });
  }
  const [cx, cy] = [even.reduce((a, q) => a + q.x, 0) / even.length, even.reduce((a, q) => a + q.y, 0) / even.length];
  const list = even.map((q) => Math.hypot(q.x - cx, q.y - cy));
  const r = list.reduce((a, b) => a + b, 0) / list.length;
  let turn = 0;
  for (let i = 1; i < even.length; i++) {
    const d = Math.atan2(even[i]!.y - cy, even[i]!.x - cx) - Math.atan2(even[i - 1]!.y - cy, even[i - 1]!.x - cx);
    turn += Math.atan2(Math.sin(d), Math.cos(d));
  }
  if (r < 40 || Math.abs(turn) < 5.2) return undefined;
  const wobble = Math.sqrt(list.reduce((a, b) => a + (b - r) ** 2, 0) / list.length) / r;
  const gap = Math.hypot(even[0]!.x - even.at(-1)!.x, even[0]!.y - even.at(-1)!.y) / r;
  return Math.max(0, Math.min(100, Math.round(100 - wobble * 420 - Math.max(0, gap - 0.12) * 40)));
};
const finish = (s: State, mark: number, note: string): Cue[] => {
  const m = Math.max(0, Math.min(100, Math.round(mark)));
  s.marks.push(m);
  s.score += m;
  Object.assign(s, { mode: 'show', wait: 2.4, note, held: false });
  return [[m >= 90 ? 'great' : m >= 60 ? 'good' : m >= 30 ? 'pop' : 'bad']];
};
export const [RIBBON, DIAL] = [{ x: 70, y: 340 }, { x: 240, y: 300 }];
export const angleOf = (at: Spot) => { const a = (Math.atan2(DIAL.y - at.y, at.x - DIAL.x) * 180) / Math.PI; return a >= 0 ? a : a > -90 ? 0 : 180; };
const read = (s: State, at: Spot) => {
  const { kind } = tests[s.at]!;
  if (kind === 'angle') s.value = angleOf(at);
  if (kind === 'length') s.value = Math.max(20, at.x - RIBBON.x);
  if (kind === 'count') s.value = Math.max(1, Math.min(30, Math.round(1 + ((at.x - 50) / 380) * 29)));
  if (kind === 'shade') s.value = Math.max(0, Math.min(1, (at.x - 50) / 380));
};
export const LINE = { from: { x: 60, y: 300 }, to: { x: 420, y: 160 } };
/** 點給看多久 */
export const PEEK = 1.6;
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, marks: [], ...deal(0, random) }),
  down(s, at) {
    if (s.mode === 'show') return [];
    const { kind } = tests[s.at]!;
    if (kind === 'timer') {
      if (!s.running) {
        s.running = true;
        return [['tap']];
      }
      const off = Math.abs(s.clock - s.goal);
      return finish(s, 100 - (off / s.goal) * 260, `${s.clock.toFixed(2)} 秒，差 ${off.toFixed(2)}`);
    }
    if (kind === 'centre') {
      const off = Math.hypot(at.x - s.box.x, at.y - s.box.y);
      s.path = [at];
      return finish(s, 100 - off * 3.2, `離正中央 ${off.toFixed(1)} 點`);
    }
    if (kind === 'count' && s.clock < PEEK) return [];
    if (kind === 'line' && Math.hypot(at.x - LINE.from.x, at.y - LINE.from.y) > 40) return [['bad', '從左邊的點開始', 240, 400]];
    s.held = true;
    s.path = [at];
    read(s, at);
    return [];
  },
  up(s, at) {
    if (!s.held) return [];
    s.held = false;
    const { kind } = tests[s.at]!;
    read(s, at);
    if (kind === 'circle') {
      const m = roundness([...s.path, at]);
      if (m !== undefined) return finish(s, m, m >= 90 ? '圓規表示佩服' : m >= 70 ? '蠻圓的' : '算是蛋形');
      s.path = [];
      return [['bad', '要畫大一點，繞滿一圈', 240, 400]];
    }
    if (kind === 'line') {
      const { from, to } = LINE;
      if (Math.hypot(at.x - to.x, at.y - to.y) > 40) {
        s.path = [];
        return [['bad', '要畫到右邊的點', 240, 400]];
      }
      const long = Math.hypot(to.x - from.x, to.y - from.y);
      const offs = s.path.map((q) => Math.abs((to.x - from.x) * (q.y - from.y) - (to.y - from.y) * (q.x - from.x)) / long);
      const mean = offs.reduce((a, b) => a + b, 0) / offs.length;
      return finish(s, 100 - Math.max(0, mean - 0.8) * 9, `平均歪了 ${mean.toFixed(1)} 點`);
    }
    const off = Math.abs(s.value - s.goal);
    if (kind === 'angle') return finish(s, 100 - off * 4, `你轉到 ${Math.round(s.value)}°`);
    if (kind === 'length') return finish(s, 100 - (off / s.goal) * 320, `差了 ${((off / s.goal) * 100).toFixed(1)}%`);
    if (kind === 'count') return finish(s, 100 - off * 14, `一共 ${s.goal} 個，你選 ${s.value} 個`);
    return finish(s, 100 - off * 420, `差了 ${(off * 100).toFixed(1)}%`);
  },
  step(s, dt, random, hand) {
    if (s.mode === 'show') {
      if ((s.wait -= dt) > 0) return [];
      if (s.at + 1 >= tests.length) s.over = true;
      else Object.assign(s, deal(s.at + 1, random));
      return [];
    }
    if (s.running || tests[s.at]!.kind === 'count') s.clock += dt;
    /* 忘了按的話，數到兩倍時間就算零分 */
    if (s.running && s.clock > s.goal * 2) return finish(s, 0, '太久了，睡著了嗎');
    if (!s.held) return [];
    const last = s.path.at(-1)!;
    if (Math.hypot(hand.x - last.x, hand.y - last.y) > 1.5) s.path.push({ x: hand.x, y: hand.y });
    read(s, hand);
    return [];
  },
};
