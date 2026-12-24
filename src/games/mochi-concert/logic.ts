import type { Basic, Cue, Side, Spot } from '../../game-kit/quick';
import { between, type Random } from '../../game-kit/random';

/** 演唱會場務。五排觀眾越擠越前面，走過去把他們推回白線後面。 */
export const ROWS = 5;
export const rowY = (i: number) => 150 + i * 66;
export interface State extends Basic { rows: { at: number; v: number; next: number }[]; me: number; y: number; time: number }
export const create = (random: Random): State => ({ score: 0, over: false, rows: Array.from({ length: ROWS }, () => ({ at: between(0, 0.2, random), v: 0.03, next: 0 })), me: 2, y: rowY(2), time: 0 });
export const digit = (s: State, n: number): Cue[] => {
  if (n > ROWS) return [];
  s.me = n - 1;
  return [['tap']];
};
export const press = (s: State, side: Side, _: Random, at?: Spot): Cue[] =>
  digit(s, 1 + (at ? Math.max(0, Math.min(ROWS - 1, Math.round((at.y - rowY(0)) / 66))) : side ? Math.max(0, Math.min(ROWS - 1, s.me + side)) : s.me));
export const step = (s: State, dt: number, random: Random): Cue[] => {
  s.time += dt;
  s.score = Math.floor(s.time * 10);
  const to = rowY(s.me);
  s.y += Math.max(-900 * dt, Math.min(900 * dt, to - s.y));
  for (const [i, r] of s.rows.entries()) {
    if ((r.next -= dt) <= 0) {
      r.v = between(0.02, 0.15, random) * Math.min(3.2, 1 + s.time / 32);
      r.next = between(0.8, 2.4, random);
    }
    r.at += r.v * dt;
    if (i === s.me && Math.abs(s.y - to) < 6) r.at = Math.max(0, r.at - 1.25 * dt);
    if (r.at < 1) continue;
    s.over = true;
    return [['bad', '衝過來了！', 320, rowY(i)]];
  }
  return [];
};
