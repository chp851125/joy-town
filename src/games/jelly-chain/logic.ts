import type { Cue } from '../../game-kit/quick';
import type { TrayRules } from '../../game-kit/tray';
import { int, type Random } from '../../game-kit/random';
import { group, lower, settle, stack, steer, steerChoose, steerDown, steerStep, steerTurn, steerUp, type Moves, type Stack, type Steer } from '../../game-kit/stack';

/** 兩顆一組往下掉，四顆同色黏在一起就消掉。連鎖會丟果核給對手，先堆到頂的輸。 */
export const [WIDE, HIGH, CELL] = [6, 13, 40];
/** 第 0 列在畫面外面；4 是果核，只能被旁邊消掉的帶走 */
export const PIT = 4;
export interface Side {
  stack: Stack; now: [number, number]; next: [number, number][]; x: number; y: number; turn: number;
  mode: 'fall' | 'settle' | 'pop'; popping: number[]; wait: number; chain: number; pending: number; score: number; lost: boolean; most: number;
}
export interface State { score: number; over: boolean; stage: number; me: Side; foe: Side; control: Steer; plan: { x: number; turn: number }; think: number; between: number; best: number; won: boolean }
export const foes = [
  { name: '蛙蛙', pace: 1.5, sloppy: 26, guest: 3 }, { name: '小豬', pace: 1.1, sloppy: 14, guest: 4 }, { name: '橘貓', pace: 0.8, sloppy: 7, guest: 0 }, { name: '棕熊', pace: 0.55, sloppy: 3, guest: 2 }, { name: '兔老大', pace: 0.36, sloppy: 0, guest: 1 },
];
const pair = (random: Random): [number, number] => [int(0, 3, random), int(0, 3, random)];
/** 第二顆的位置：上、右、下、左 */
export const arms = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
const side = (random: Random): Side => ({ stack: stack(WIDE, HIGH), now: pair(random), next: [pair(random), pair(random)], x: 2, y: 1, turn: 0, mode: 'fall', popping: [], wait: 0, chain: 0, pending: 0, score: 0, lost: false, most: 0 });
export const spots = (p: { x: number; y: number; turn: number }) => [{ x: p.x, y: p.y }, { x: p.x + arms[p.turn]![0], y: p.y + arms[p.turn]![1] }] as const;
const free = (b: Stack, p: { x: number; y: number; turn: number }) =>
  spots(p).every((c) => c.x >= 0 && c.x < WIDE && Math.ceil(c.y) < HIGH && (c.y < 0 || (b.cells[Math.floor(c.y) * WIDE + c.x]! < 0 && b.cells[Math.ceil(c.y) * WIDE + c.x]! < 0)));
const moves = (p: Side, land?: () => void): Moves => ({
  shift(way) {
    if (p.mode !== 'fall' || !free(p.stack, { ...p, x: p.x + way })) return [];
    p.x += way;
    return [['tap']];
  },
  spin(way) {
    if (p.mode !== 'fall') return [];
    const turn = (p.turn + way + 4) % 4;
    /* 靠牆或下面有東西就挪一格 */
    for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1]]) {
      if (!free(p.stack, { x: p.x + dx!, y: p.y + dy!, turn })) continue;
      Object.assign(p, { x: p.x + dx!, y: p.y + dy!, turn });
      return [['tap']];
    }
    /* 夾在一格寬的洞裡，直接上下對調 */
    p.now = [p.now[1], p.now[0]];
    return [['tap']];
  },
  drop() {
    if (p.mode !== 'fall') return [];
    while (free(p.stack, { ...p, y: p.y + 0.5 })) p.y += 0.5;
    land?.();
    return [['pop']];
  },
});
const lock = (p: Side) => {
  spots(p).forEach((c, i) => {
    const y = Math.max(0, Math.round(c.y));
    p.stack.cells[y * WIDE + c.x] = p.now[i]!;
  });
  settle(p.stack);
  p.mode = 'settle';
  p.chain = 0;
};
/** 要消掉的格子，果核在旁邊就一起消 */
export const matched = (b: Stack) => {
  const out = new Set<number>();
  let groups = 0;
  const seen = new Set<number>();
  for (let i = WIDE; i < b.cells.length; i++) {
    if (seen.has(i) || b.cells[i]! < 0 || b.cells[i] === PIT) continue;
    const list = group(b, i).filter((x) => x >= WIDE);
    list.forEach((x) => seen.add(x));
    if (list.length < 4) continue;
    groups++;
    list.forEach((x) => out.add(x));
  }
  const jellies = out.size;
  for (const i of [...out]) for (const j of [i % WIDE ? i - 1 : -1, i % WIDE < WIDE - 1 ? i + 1 : -1, i - WIDE, i + WIDE]) if (b.cells[j] === PIT) out.add(j);
  return { list: [...out], jellies, groups };
};
const power = (chain: number) => [0, 8, 16, 32, 64, 96, 128, 160, 192][Math.min(8, chain - 1)]!;
const points = (chain: number, jellies: number, groups: number) => jellies * 10 * Math.max(1, power(chain) + (groups - 1) * 3 + Math.max(0, jellies - 4));
/** 試放一次，看會連幾次、剩下的好不好 */
export const rate = (b: Stack, now: [number, number], x: number, turn: number) => {
  const t: Stack = { ...b, cells: b.cells.slice(), lift: new Float32Array(b.cells.length) };
  const p = { x, y: 1, turn };
  if (!free(t, p)) return -1e9;
  spots(p).forEach((c, i) => (t.cells[c.y * WIDE + c.x] = now[i]!));
  settle(t);
  let [chain, value] = [0, 0];
  for (;;) {
    const hit = matched(t);
    if (!hit.jellies) break;
    chain++;
    for (const i of hit.list) t.cells[i] = -1;
    settle(t);
  }
  value += chain ? chain ** 2.6 * 22 - 14 : 0;
  for (let i = 0; i < t.cells.length; i++) {
    const c = t.cells[i]!;
    if (c < 0) continue;
    const y = HIGH - Math.floor(i / WIDE);
    value -= y * y * 0.09;
    if (c === PIT) continue;
    if (i % WIDE < WIDE - 1 && t.cells[i + 1] === c) value += 3;
    if (t.cells[i + WIDE] === c) value += 3;
  }
  if (t.cells[WIDE + 2]! >= 0) value -= 1e4;
  return value;
};
export const choose = (p: Side, sloppy: number, random: Random) => {
  let best = { x: 2, turn: 0, value: -1e12 };
  for (let turn = 0; turn < 4; turn++) for (let x = 0; x < WIDE; x++) {
    const value = rate(p.stack, p.now, x, turn) + (random() - 0.5) * sloppy;
    if (value > best.value) best = { x, turn, value };
  }
  return best;
};
const rain = (p: Side, random: Random) => {
  const count = Math.min(18, p.pending);
  p.pending -= count;
  const rows = Math.floor(count / WIDE);
  const add = (x: number) => {
    for (let y = HIGH - 1; y >= 0; y--) if (p.stack.cells[y * WIDE + x]! < 0) {
      p.stack.cells[y * WIDE + x] = PIT;
      p.stack.lift[y * WIDE + x] = y + 2;
      return;
    }
  };
  for (let r = 0; r < rows; r++) for (let x = 0; x < WIDE; x++) add(x);
  const spare = Array.from({ length: WIDE }, (_, i) => i);
  for (let k = 0; k < count % WIDE; k++) add(spare.splice(int(0, spare.length - 1, random), 1)[0]!);
};
const deal = (p: Side, random: Random) => {
  Object.assign(p, { now: p.next[0], next: [p.next[1], pair(random)], x: 2, y: 1, turn: 0, mode: 'fall', chain: 0 });
  if (p.stack.cells[WIDE + 2]! >= 0) p.lost = true;
};
/** 推進其中一邊。fall 是每秒掉幾格 */
const advance = (p: Side, foe: Side, dt: number, fall: number, random: Random, left: number): Cue[] => {
  if (p.mode === 'fall') {
    if (free(p.stack, { ...p, y: p.y + dt * fall })) p.y += dt * fall;
    else if ((p.wait += dt * Math.max(1, fall / 6)) > 0.4) (p.wait = 0), lock(p);
    return [];
  }
  if (p.mode === 'settle') {
    if (lower(p.stack, dt)) return [];
    const hit = matched(p.stack);
    if (hit.jellies) {
      p.chain++;
      p.most = Math.max(p.most, p.chain);
      Object.assign(p, { mode: 'pop', popping: hit.list, wait: 0.42 });
      const won = points(p.chain, hit.jellies, hit.groups);
      p.score += won;
      let send = Math.floor(won / 70);
      const cancel = Math.min(send, p.pending);
      p.pending -= cancel;
      send -= cancel;
      foe.pending += send;
      const at = hit.list[0]!;
      return [[p.chain > 1 ? 'great' : 'good', p.chain > 1 ? `${p.chain} 連鎖！` : undefined, left + (at % WIDE) * CELL, Math.floor(at / WIDE) * CELL]];
    }
    if (p.pending > 0 && !p.chain) {
      rain(p, random);
      p.chain = -1;
      return [['bad']];
    }
    deal(p, random);
    return [];
  }
  if ((p.wait -= dt) > 0) return [];
  for (const i of p.popping) p.stack.cells[i] = -1;
  p.popping = [];
  p.wait = 0;
  settle(p.stack);
  p.mode = 'settle';
  return [];
};
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, stage: 0, me: side(random), foe: side(random), control: steer(), plan: { x: 2, turn: 0 }, think: 1, between: 0, best: 0, won: false }),
  down(s, at) {
    steerDown(s.control, at);
    return [];
  },
  up: (s, at) => steerUp(s.control, at, 0, moves(s.me)),
  turn: (s, d) => steerTurn(s.control, d, moves(s.me)),
  space: (s) => moves(s.me, () => lock(s.me)).drop!(),
  choose: (s, tool) => steerChoose(tool, moves(s.me, () => lock(s.me))),
  step(s, dt, random, hand) {
    if (s.between > 0) {
      if ((s.between -= dt) > 0) return [];
      if (!s.won || s.stage + 1 >= foes.length) {
        s.over = true;
        return [];
      }
      Object.assign(s, { stage: s.stage + 1, me: side(random), foe: side(random), think: 1, control: steer() });
      return [];
    }
    const foe = foes[s.stage]!;
    const cues = steerStep(s.control, hand, dt, CELL, moves(s.me));
    /* 放下以後要重新往下滑，下一組才會加速 */
    if (s.me.mode !== 'fall' && s.control.drag) Object.assign(s.control, { y: hand.y, soft: false });
    const before = s.me.score;
    cues.push(...advance(s.me, s.foe, dt, s.control.soft ? 16 : 1.5 + s.stage * 0.35, random, 0));
    s.score += Math.round((s.me.score - before) / 10);
    s.best = Math.max(s.best, s.me.most);
    /* 電腦：想一下、轉好、移過去、放下 */
    if (s.foe.mode === 'fall' && (s.think -= dt) <= 0) {
      if (s.think > -5) {
        const p = choose(s.foe, foe.sloppy, random);
        Object.assign(s.foe, { x: p.x, turn: p.turn });
        s.think = -10;
      }
      moves(s.foe, () => lock(s.foe)).drop!();
      s.think = foe.pace * (0.8 + random() * 0.5);
    }
    for (const [sound, text] of advance(s.foe, s.me, dt, 0.6, random, 300)) if (text) cues.push([sound === 'great' ? 'bad' : 'tap', `${foe.name} ${text}`, 390, 180]);
    if (!s.me.lost && !s.foe.lost) return cues;
    s.won = s.foe.lost && !s.me.lost;
    s.between = 2;
    if (s.won) s.score += 300 * (s.stage + 1);
    return [...cues, s.won ? ['great', `贏了${foe.name}！`] : ['over', '堆到頂了']];
  },
};
