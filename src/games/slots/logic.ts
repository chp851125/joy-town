import { shuffle, type Random } from '../../game-kit/random';

/** 點心拉霸：三個轉輪自己停，看準時機可以多湊幾個 */
export const START = 100;
export const SPINS = 15;
export const BET = 10;
/** 三個一樣的倍數，兩個一樣拿回本金 */
export const symbols = [
  { name: '章魚燒', pays: 5, count: 4 },
  { name: '蘋果', pays: 6, count: 3 },
  { name: '小雞', pays: 10, count: 2 },
  { name: '金魚', pays: 15, count: 2 },
  { name: '星星', pays: 30, count: 1 },
] as const;
export const STRIP = symbols.reduce((sum, x) => sum + x.count, 0);
/** 每秒轉過幾格 */
export const SPEED = 9;
export interface Reel { strip: number[]; at: number; state: 'stop' | 'spin' | 'settle'; target: number }
export interface State { chips: number; spins: number; reels: Reel[]; gain: number; phase: 'idle' | 'spin' }

export const create = (random: Random): State => ({
  chips: START,
  spins: 0,
  gain: 0,
  phase: 'idle',
  reels: [0, 1, 2].map(() => ({ strip: shuffle(symbols.flatMap((x, i) => Array<number>(x.count).fill(i)), random), at: 0, state: 'stop', target: 0 })),
});
export const symbolAt = (reel: Reel, offset = 0) => reel.strip[(((Math.round(reel.at) + offset) % STRIP) + STRIP) % STRIP]!;
export const spin = (s: State) => {
  if (s.phase !== 'idle' || s.chips < BET || s.spins >= SPINS) return false;
  s.chips -= BET;
  s.spins++;
  s.gain = 0;
  s.phase = 'spin';
  for (const reel of s.reels) reel.state = 'spin';
  return true;
};
/** 停下時會再滑一點點，最多一格半 */
export const stop = (s: State, i: number, random: Random) => {
  const reel = s.reels[i];
  if (!reel || reel.state !== 'spin') return false;
  reel.state = 'settle';
  reel.target = Math.ceil(reel.at + 0.2 + random() * 0.8);
  return true;
};
export const payout = (line: number[]) => {
  const [a, b, c] = line as [number, number, number];
  if (a === b && b === c) return symbols[a]!.pays * BET;
  return a === b || b === c || a === c ? BET : 0;
};
/** 三個都停了回傳 true */
export const step = (s: State, dt: number) => {
  if (s.phase !== 'spin') return false;
  for (const reel of s.reels) {
    if (reel.state === 'stop') continue;
    reel.at += SPEED * dt;
    if (reel.state === 'settle' && reel.at >= reel.target) Object.assign(reel, { at: reel.target % STRIP, state: 'stop' });
  }
  if (s.reels.some((x) => x.state !== 'stop')) return false;
  s.gain = payout(s.reels.map((x) => symbolAt(x)));
  s.chips += s.gain;
  s.phase = 'idle';
  return true;
};
export const isOver = (s: State) => s.phase === 'idle' && (s.spins >= SPINS || s.chips < BET);
