import { shuffle, type Random } from '../../game-kit/random';

/** 面具翻牌。一開始全部亮出來給你看一下，之後翻錯次數有限。 */
export const [W, H] = [5, 4];
export const KINDS = 10;
export const LIVES = 8;
export interface State { masks: { kind: number; open: boolean; gone: boolean }[]; picked: number[]; lives: number; score: number; streak: number; round: number; peek: number; hide: number }
export const create = (random: Random, round = 1, score = 0, lives = LIVES): State => ({
  masks: shuffle([...Array(KINDS).keys(), ...Array(KINDS).keys()], random).map((kind) => ({ kind, open: true, gone: false })),
  picked: [], lives, score, streak: 0, round, peek: Math.max(1.5, 5 - round), hide: 0,
});
export const flip = (s: State, i: number): 'open' | 'pair' | 'wrong' | '' => {
  const mask = s.masks[i];
  if (s.peek > 0 || s.hide > 0 || !mask || mask.open || mask.gone) return '';
  mask.open = true;
  s.picked.push(i);
  if (s.picked.length < 2) return 'open';
  const [a, b] = s.picked.map((x) => s.masks[x]!) as [(typeof s.masks)[0], (typeof s.masks)[0]];
  if (a.kind === b.kind) {
    a.gone = b.gone = true;
    s.picked = [];
    s.streak++;
    s.score += 20 * Math.min(5, s.streak);
    return 'pair';
  }
  s.streak = 0;
  s.lives--;
  s.hide = 0.8;
  return 'wrong';
};
export const step = (s: State, dt: number) => {
  if (s.peek > 0 && (s.peek -= dt) <= 0) for (const x of s.masks) x.open = false;
  if (s.hide > 0 && (s.hide -= dt) <= 0) {
    for (const i of s.picked) s.masks[i]!.open = false;
    s.picked = [];
  }
};
export const isClear = (s: State) => s.masks.every((x) => x.gone);
