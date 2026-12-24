import type { Cue } from '../../game-kit/quick';
import { int, pick, type Random } from '../../game-kit/random';
import type { TrayRules } from '../../game-kit/tray';

/** 大富翁：繞著小鎮走，買地、加蓋、收過路費。二十輪後比誰有錢，破產就出局。 */
export const ROUNDS = 20;
export const START = 1500;
export interface Tile { kind: 'start' | 'shop' | 'chance' | 'tax' | 'rest' | 'gift'; name: string; price: number; color: number }
const shop = (name: string, price: number, color: number): Tile => ({ kind: 'shop', name, price, color });
const other = (kind: Tile['kind'], name: string): Tile => ({ kind, name, price: 0, color: 0 });
export const tiles: Tile[] = [
  other('start', '出發'), shop('豆漿店', 100, 0), shop('麵包店', 120, 0), other('chance', '機會'), shop('冰果室', 150, 1), shop('書店', 160, 1),
  other('rest', '公園'), shop('花店', 200, 2), shop('餅乾廠', 220, 2), other('chance', '機會'), shop('澡堂', 250, 3), shop('戲院', 260, 3),
  other('gift', '紅包'), shop('魚市場', 300, 4), shop('茶館', 320, 4), other('chance', '機會'), shop('玩具城', 350, 5), shop('遊樂園', 360, 5),
  other('tax', '繳稅'), shop('百貨行', 400, 6), shop('大飯店', 420, 6), other('chance', '機會'), shop('港口', 460, 7), shop('高塔', 500, 7),
];
export interface Land { owner: number; level: number }
export interface Walker { at: number; cash: number; out: boolean; skip: boolean }
export interface State {
  score: number; over: boolean; round: number; turn: number; who: Walker[]; land: Land[]; mode: 'roll' | 'walk' | 'ask' | 'talk'; dice: number; steps: number; wait: number; talk: string; won: boolean;
}
export const cost = (i: number, level: number) => (level ? Math.round(tiles[i]!.price * 0.6) : tiles[i]!.price);
/** 同色兩塊都是自己的，過路費加倍 */
export const rent = (land: Land[], i: number) => {
  const { owner, level } = land[i]!;
  const pair = tiles.every((t, k) => t.kind !== 'shop' || t.color !== tiles[i]!.color || land[k]!.owner === owner);
  return Math.round(tiles[i]!.price * [0, 0.3, 0.75, 1.4][level]! * (pair ? 1.6 : 1));
};
export const wealth = (s: State, w: number) => s.who[w]!.cash + s.land.reduce((n, l, i) => n + (l.owner === w ? cost(i, 0) + (l.level - 1) * cost(i, 1) : 0), 0);
const events: { text: string; cash?: number; go?: number; each?: number; skip?: boolean }[] = [
  { text: '撿到一張舊發票，中了 200', cash: 200 }, { text: '請全鎮吃豆花，花了 150', cash: -150 }, { text: '生日快樂，每人送你 80', each: 80 },
  { text: '搭錯公車，直接回到出發', go: 0 }, { text: '睡過頭，下一回合休息', skip: true }, { text: '賣掉一箱舊漫畫，賺 120', cash: 120 },
  { text: '屋頂被貓踩破，修理 100', cash: -100 }, { text: '抽到澡堂招待券，走去澡堂', go: 10 }, { text: '請客忘記帶錢，每人發 50', each: -50 },
];
const names = ['你', '貓', '蛙'];
const say = (s: State, talk: string, wait = 1.5) => Object.assign(s, { mode: 'talk', talk, wait });
/** 付錢，不夠就賣地；賣光還不夠就出局 */
export const pay = (s: State, from: number, amount: number, to = -1) => {
  const w = s.who[from]!;
  while (w.cash < amount) {
    const mine = s.land.map((l, i) => [l, i] as const).filter(([l]) => l.owner === from);
    if (!mine.length) break;
    const [l, i] = mine.reduce((a, b) => (tiles[b[1]]!.price < tiles[a[1]]!.price ? b : a));
    w.cash += Math.round((cost(i, 0) + (l.level - 1) * cost(i, 1)) * 0.7);
    Object.assign(l, { owner: -1, level: 0 });
  }
  const real = Math.min(w.cash, amount);
  w.cash -= real;
  if (to >= 0) s.who[to]!.cash += real;
  if (real < amount) {
    w.out = true;
    s.land.forEach((l) => l.owner === from && Object.assign(l, { owner: -1, level: 0 }));
  }
};
export const canBuy = (s: State, i: number, w: number) => {
  const l = s.land[i]!;
  return tiles[i]!.kind === 'shop' && (l.owner < 0 || (l.owner === w && l.level < 3)) && s.who[w]!.cash >= cost(i, l.level);
};
export const buy = (s: State) => {
  const w = s.who[s.turn]!;
  const l = s.land[w.at]!;
  w.cash -= cost(w.at, l.level);
  Object.assign(l, { owner: s.turn, level: l.level + 1 });
  say(s, `${names[s.turn]}${l.level === 1 ? '買下' : '加蓋'}${tiles[w.at]!.name}`, 1);
};
const land = (s: State, random: Random): Cue[] => {
  const w = s.who[s.turn]!;
  const tile = tiles[w.at]!;
  const name = names[s.turn]!;
  const good: Cue[] = [[s.turn ? 'tap' : 'good']];
  if (tile.kind === 'shop') {
    const l = s.land[w.at]!;
    if (l.owner >= 0 && l.owner !== s.turn) {
      const n = rent(s.land, w.at);
      const to = l.owner;
      pay(s, s.turn, n, to);
      say(s, `${name}付給${names[to]}過路費 ${n}`);
      return [[to ? 'bad' : 'good', to ? '' : `＋${n}`, 240, 200]];
    }
    if (!canBuy(s, w.at, s.turn)) say(s, l.owner === s.turn ? `${name}回自己的${tile.name}看看` : `${name}逛了逛${tile.name}`, 0.9);
    else if (!s.turn) Object.assign(s, { mode: 'ask', talk: l.owner < 0 ? `買下${tile.name}？` : `${tile.name}加蓋一層？` });
    else if (w.cash - cost(w.at, l.level) > 180) buy(s);
    else say(s, `${name}捏了捏錢包，沒有買`, 0.9);
    return [['tap']];
  }
  if (tile.kind === 'chance') {
    const e = pick(events, random);
    if (e.cash && e.cash > 0) w.cash += e.cash;
    if (e.cash && e.cash < 0) pay(s, s.turn, -e.cash);
    if (e.each) s.who.forEach((x, i) => i !== s.turn && !x.out && (e.each! > 0 ? pay(s, i, e.each!, s.turn) : pay(s, s.turn, -e.each!, i)));
    if (e.go !== undefined) w.at = e.go;
    if (e.skip) w.skip = true;
    say(s, `${name}：${e.text}`, 2);
    return good;
  }
  if (tile.kind === 'tax') {
    const n = Math.round(wealth(s, s.turn) * 0.08);
    pay(s, s.turn, n);
    say(s, `${name}繳稅 ${n}`);
  } else if (tile.kind === 'gift') {
    w.cash += 150;
    say(s, `${name}收到紅包 150`);
  } else say(s, tile.kind === 'rest' ? `${name}在公園坐了一下` : `${name}剛好停在出發`, 1);
  return good;
};
const next = (s: State) => {
  const alive = s.who.filter((w) => !w.out).length;
  if (s.who[0]!.out || alive < 2) s.over = true;
  do {
    s.turn = (s.turn + 1) % 3;
    if (!s.turn && ++s.round > ROUNDS) {
      s.round = ROUNDS;
      s.over = true;
    }
  } while (!s.over && s.who[s.turn]!.out);
  s.score = Math.max(0, wealth(s, 0));
  s.won = s.over && !s.who[0]!.out && [1, 2].every((i) => s.who[i]!.out || wealth(s, i) <= s.score);
  Object.assign(s, { mode: 'roll', wait: 0.6, talk: s.turn ? `換${names[s.turn]}` : '輪到你' });
  const w = s.who[s.turn]!;
  if (w.skip && !s.over) {
    w.skip = false;
    say(s, `${names[s.turn]}還在睡，跳過`, 1.1);
  }
};
const roll = (s: State, random: Random): Cue[] => {
  s.dice = int(1, 6, random);
  Object.assign(s, { mode: 'walk', steps: s.dice, wait: 0.55, talk: `${names[s.turn]}擲出 ${s.dice}` });
  return [['jump']];
};
export const rules: TrayRules<State> = {
  create: () => ({
    score: START, over: false, round: 1, turn: 0, who: [0, 1, 2].map(() => ({ at: 0, cash: START, out: false, skip: false })), land: tiles.map(() => ({ owner: -1, level: 0 })),
    mode: 'roll', dice: 1, steps: 0, wait: 0, talk: '輪到你，擲骰子', won: false,
  }),
  choose(s, tool, random) {
    if (s.turn) return [];
    if (tool === 0 && s.mode === 'roll') return roll(s, random);
    if (s.mode !== 'ask') return [];
    if (tool === 1) {
      buy(s);
      return [['great']];
    }
    if (tool === 2) say(s, '先不買', 0.4);
    return [];
  },
  space: (s, random) => rules.choose!(s, s.mode === 'ask' ? 1 : 0, random),
  step(s, dt, random) {
    if (s.mode === 'ask' || (s.mode === 'roll' && !s.turn)) return [];
    if ((s.wait -= dt) > 0) return [];
    if (s.mode === 'roll') return roll(s, random);
    if (s.mode === 'talk') {
      next(s);
      return [];
    }
    const w = s.who[s.turn]!;
    if (!s.steps) return land(s, random);
    w.at = (w.at + 1) % tiles.length;
    s.steps--;
    s.wait = s.steps ? 0.2 : 0.35;
    if (w.at) return [['tap']];
    w.cash += 200;
    return [['good', '路過出發 ＋200', 240, 240]];
  },
};
