import { clamp } from '../../game-kit/pen';
import { hitAt, row, type Basic, type Cue, type Input, type Side, type Spot } from '../../game-kit/quick';
import { between, int, pick, type Random } from '../../game-kit/random';

/** 空空運動會。六個項目跟隔壁班的粉紅竹輪比，贏一項 100 分、平手 60 分、輸了也有 30 分。 */
export const events = [
  { name: '舉旗', tip: '左邊紅旗、右邊白旗。說不要舉，就別動' },
  { name: '賽跑', tip: '左、右、左、右，輪流按才跑得動' },
  { name: '障礙賽', tip: '左邊是跳、右邊是蹲' },
  { name: '猜拳', tip: '看他在想什麼。不過有時候是騙人的' },
  { name: '踩格子', tip: '踩亮起來的格子，別踩到刺蝟' },
  { name: '跳高', tip: '按住存力氣，力氣最大的時候放開' },
];
export const orders: { text: string; want: Side }[] = [
  { text: '舉紅旗！', want: -1 }, { text: '舉白旗！', want: 1 }, { text: '不要舉紅旗！', want: 0 }, { text: '不要舉白旗！', want: 0 },
  { text: '不舉紅旗，舉白旗！', want: 1 }, { text: '不舉白旗，舉紅旗！', want: -1 }, { text: '舉紅……不要舉！', want: 0 }, { text: '白旗不要舉，紅旗也不要！', want: 0 },
];
export const hands = ['剪刀', '石頭', '布'];
export const STRIDES = 34;
export const TRACK = 9;
export const tiles = Array.from({ length: 9 }, (_, i) => ({ x: 176 + (i % 3) * 98, y: 142 + Math.floor(i / 3) * 98, w: 92, h: 92 }));
export const handButtons = row(3, 396, 66, 110, 530);
export const bars = [100, 112, 124, 136, 148, 160];
export interface State extends Basic {
  event: number; phase: 'intro' | 'play' | 'result'; wait: number; time: number;
  me: number; foe: number; foeScore: number; results: number[];
  /** 舉旗、猜拳：目前是第幾題、有沒有回答 */
  turn: number; ask: number; left: number; answer: Side | undefined; foeAnswer: Side; pause: number;
  /** 賽跑和障礙賽 */
  last: Side; foeSpeed: number; blocks: { at: number; high: boolean; hit: boolean }[]; pose: Side; poseTime: number; stun: number;
  /** 猜拳：對方真的要出的、想的 */
  real: number; hint: number; mine: number;
  /** 踩格子 */
  lit: { tile: number; trap: boolean; left: number }[]; foeNext: number;
  /** 跳高 */
  power: number; charge: number; bar: number; tries: number; air: number; height: number;
}
export const create = (random: Random): State => {
  const s: State = { score: 0, over: false, event: 0, phase: 'intro', wait: 2.2, time: 0, me: 0, foe: 0, foeScore: 0, results: [], turn: 0, ask: 0, left: 0, answer: undefined, foeAnswer: 0, pause: 0, last: 0, foeSpeed: 0, blocks: [], pose: 0, poseTime: 0, stun: 0, real: 0, hint: 0, mine: -1, lit: [], foeNext: 0, power: 0, charge: 0, bar: 0, tries: 3, air: 0, height: 0 };
  open(s, random);
  return s;
};
const ask = (s: State, random: Random) => {
  s.turn++;
  s.pause = 0;
  s.answer = undefined;
  if (s.event === 0) {
    s.ask = s.turn < 3 ? int(0, 1, random) : int(0, orders.length - 1, random);
    s.left = Math.max(1.15, 1.9 - s.turn * 0.07);
    s.foeAnswer = random() < 0.8 ? orders[s.ask]!.want : pick([-1, 0, 1] as const, random);
  } else {
    s.left = 2.4;
    s.mine = -1;
    s.real = int(0, 2, random);
    s.hint = random() < 0.7 ? s.real : (s.real + int(1, 2, random)) % 3;
  }
};
const open = (s: State, random: Random) => {
  Object.assign(s, { phase: 'intro', wait: 2.2, time: 0, me: 0, foe: 0, turn: 0, last: 0, stun: 0, pose: 0, poseTime: 0, lit: [], foeNext: 0.8, power: 0, charge: 0, bar: 0, tries: 3, air: 0 });
  if (s.event === 1) s.foeSpeed = 1 / between(6.4, 8.2, random);
  if (s.event === 2) {
    s.foeSpeed = 1 / (TRACK + 0.9 * int(0, 3, random));
    s.blocks = Array.from({ length: 8 }, (_, i) => ({ at: 0.13 + i * 0.105 + random() * 0.02, high: random() < 0.45, hit: false }));
  }
  if (s.event === 5) s.foe = pick([112, 124, 124, 136, 136, 148], random);
};
const settle = (s: State): Cue[] => {
  const result = s.me > s.foe ? 1 : s.me === s.foe ? 0 : -1;
  s.results.push(result);
  s.score += [30, 60, 100][result + 1]!;
  s.foeScore += [100, 60, 30][result + 1]!;
  s.phase = 'result';
  s.wait = 2;
  return [[result > 0 ? 'great' : result ? 'bad' : 'good']];
};
const play: ((s: State, dt: number, random: Random, input: Input) => Cue[])[] = [
  /* 舉旗：十題 */
  (s, dt, random) => {
    if (s.pause > 0) {
      if ((s.pause -= dt) > 0) return [];
      if (s.turn >= 10) return settle(s);
      ask(s, random);
      return [['tap']];
    }
    if (!s.turn) ask(s, random);
    if ((s.left -= dt) > 0) return [];
    const { want } = orders[s.ask]!;
    s.pause = 0.55;
    if (s.foeAnswer === want) s.foe++;
    if ((s.answer ?? 0) !== want) return [['bad', '舉錯了', 170, 170]];
    s.me++;
    return [['good', '對了', 170, 170]];
  },
  (s, dt) => {
    s.foe = Math.min(1, s.foe + s.foeSpeed * dt);
    return s.me >= 1 || s.foe >= 1 ? settle(s) : [];
  },
  (s, dt) => {
    s.foe = Math.min(1, s.foe + s.foeSpeed * dt);
    s.poseTime = Math.max(0, s.poseTime - dt);
    if (!s.poseTime) s.pose = 0;
    if (s.stun > 0) s.stun -= dt;
    else s.me = Math.min(1, s.me + dt / TRACK);
    const cues: Cue[] = [];
    for (const b of s.blocks) if (!b.hit && Math.abs(b.at - s.me) < 0.012 && s.pose !== (b.high ? 1 : -1)) {
      b.hit = true;
      s.stun = 0.9;
      cues.push(['bad', '撞到了', 200, 180]);
    }
    return s.me >= 1 || s.foe >= 1 ? [...cues, ...settle(s)] : cues;
  },
  /* 猜拳：先贏三次 */
  (s, dt, random) => {
    if (!s.turn) ask(s, random);
    if (s.pause > 0) {
      if ((s.pause -= dt) > 0) return [];
      if (Math.max(s.me, s.foe) >= 3) return settle(s);
      ask(s, random);
      return [['tap']];
    }
    if ((s.left -= dt) > 0) return [];
    if (s.mine < 0) s.mine = int(0, 2, random);
    s.pause = 1.1;
    const diff = (s.mine - s.real + 3) % 3;
    if (!diff) return [['tap', '平手，再一次', 320, 120]];
    if (diff === 1) s.me++;
    else s.foe++;
    return [diff === 1 ? ['good', '贏了！', 320, 120] : ['bad', '輸了', 320, 120]];
  },
  /* 踩格子：十五秒 */
  (s, dt, random) => {
    s.foeNext -= dt;
    if (s.foeNext <= 0) {
      s.foe++;
      s.foeNext = between(0.62, 1.05, random);
    }
    for (const x of s.lit) x.left -= dt;
    s.lit = s.lit.filter((x) => x.left > 0);
    while (s.lit.filter((x) => !x.trap).length < 1 || s.lit.length < 2) {
      const tile = pick([0, 1, 2, 3, 4, 5, 6, 7, 8].filter((i) => !s.lit.some((x) => x.tile === i)), random);
      s.lit.push({ tile, trap: s.lit.some((x) => !x.trap), left: between(1.2, 1.8, random) });
    }
    return s.time > 15 ? settle(s) : [];
  },
  /* 跳高：碰掉三次就結束 */
  (s, dt, _random, input) => {
    if (s.air > 0) {
      if ((s.air -= dt) > 0) return [];
      const bar = bars[s.bar]!;
      if (s.height >= bar) {
        s.me = bar;
        if (++s.bar >= bars.length) return settle(s);
        return [['good', `${bar} 公分過了`, 320, 130]];
      }
      return --s.tries ? [['bad', '碰到竿子', 320, 130]] : settle(s);
    }
    if (input.hold && s.charge >= 0) {
      s.charge += dt;
      const t = (s.charge / 0.85) % 2;
      s.power = t < 1 ? t : 2 - t;
    }
    return [];
  },
];
export const step = (s: State, dt: number, random: Random, input: Input): Cue[] => {
  if (s.phase !== 'play') {
    if ((s.wait -= dt) > 0) return [];
    if (s.phase === 'intro') {
      s.phase = 'play';
      return [['jump']];
    }
    if (s.event + 1 >= events.length) {
      s.over = true;
      return [];
    }
    s.event++;
    open(s, random);
    return [];
  }
  s.time += dt;
  return play[s.event]!(s, dt, random, input);
};
const stepOn = (s: State, tile: number): Cue[] => {
  if (tile < 0) return [];
  const { x, y } = tiles[tile]!;
  const on = s.lit.find((q) => q.tile === tile);
  if (!on) return [['tap']];
  s.lit = s.lit.filter((q) => q !== on);
  s.me = Math.max(0, s.me + (on.trap ? -2 : 1));
  return [on.trap ? ['bad', '好刺 -2', x + 46, y + 20] : ['pop', '', x, y]];
};
export const press = (s: State, side: Side, _random: Random, at?: Spot): Cue[] => {
  if (s.phase !== 'play') return [];
  if (s.event === 0) {
    if (!side || s.answer !== undefined || s.pause > 0) return [];
    s.answer = side;
    return [['tap']];
  }
  if (s.event === 1) {
    if (!side || side === s.last) return [];
    s.last = side;
    s.me = Math.min(1, s.me + 1 / STRIDES);
    return [['tap']];
  }
  if (s.event === 2) {
    if (s.stun > 0 || s.poseTime > 0.2) return [];
    s.pose = side || -1;
    s.poseTime = 0.55;
    return [['jump']];
  }
  if (s.event === 3) {
    if (s.pause > 0) return [];
    const mine = at ? hitAt(handButtons, at) : side + 1;
    if (mine < 0) return [];
    s.mine = mine;
    return [['tap']];
  }
  if (s.event === 4) return stepOn(s, hitAt(tiles, at, 2));
  if (s.air <= 0) s.charge = 0.001;
  return [];
};
export const digit = (s: State, n: number): Cue[] => {
  if (s.phase !== 'play') return [];
  if (s.event === 3 && n < 4 && s.pause <= 0) {
    s.mine = n - 1;
    return [['tap']];
  }
  /* 數字鍵盤的排法：7 8 9 在最上面 */
  return s.event === 4 ? stepOn(s, [6, 7, 8, 3, 4, 5, 0, 1, 2][n - 1]!) : [];
};
export const release = (s: State): Cue[] => {
  if (s.phase !== 'play' || s.event !== 5 || s.air > 0 || s.power < 0.08) return [];
  s.height = Math.round(88 + clamp(s.power, 0, 1) * 80);
  s.air = 1.1;
  s.charge = 0;
  s.power = 0;
  return [['jump', `${s.height} 公分`, 320, 90]];
};
