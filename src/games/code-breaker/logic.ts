import { int, type Random } from '../../game-kit/random';

export const TRIES = 8;
export const COLORS = 6;
export const SIZE = 4;
export interface Row { guess: number[]; exact: number; near: number }
export interface State { code: number[]; rows: Row[]; guess: number[]; solved: number; score: number }
const secret = (random: Random) => Array.from({ length: SIZE }, () => int(0, COLORS - 1, random));
export const create = (random: Random): State => ({ code: secret(random), rows: [], guess: [], solved: 0, score: 0 });
/** exact 是顏色和位置都對，near 是顏色對但位置不對 */
export const compare = (code: number[], guess: number[]) => {
  const exact = guess.filter((x, i) => x === code[i]).length;
  let same = 0;
  for (let c = 0; c < COLORS; c++) same += Math.min(code.filter((x) => x === c).length, guess.filter((x) => x === c).length);
  return { exact, near: same - exact };
};
export const submit = (s: State): 'solved' | 'failed' | 'next' | '' => {
  if (s.guess.length !== SIZE) return '';
  const result = compare(s.code, s.guess);
  s.rows.push({ guess: s.guess, ...result });
  s.guess = [];
  if (result.exact === SIZE) {
    s.solved++;
    s.score += (TRIES + 1 - s.rows.length) * 20;
    return 'solved';
  }
  return s.rows.length >= TRIES ? 'failed' : 'next';
};
export const nextCode = (s: State, random: Random) => Object.assign(s, { code: secret(random), rows: [], guess: [] });
