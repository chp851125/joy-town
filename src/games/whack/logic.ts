import { pick, type Random } from '../../game-kit/random';

/** 打地鼠。兔子也會從洞裡探頭，不要打到。 */
export const ROUND = 60;
export type Kind = 'mole' | 'helmet' | 'gold' | 'rabbit';
export interface Hole { kind?: Kind; t: number; stay: number; hits: number; bonk: number }
export interface State { holes: Hole[]; time: number; next: number; score: number; combo: number; hit: number; missed: number }
export const create = (): State => ({ holes: Array.from({ length: 9 }, () => ({ t: 0, stay: 0, hits: 0, bonk: 0 })), time: ROUND, next: 0.6, score: 0, combo: 0, hit: 0, missed: 0 });
/** 0 到 1，冒出多少 */
export const height = (h: Hole) => (!h.kind ? 0 : h.bonk ? Math.max(0, h.bonk / 0.3) : Math.min(1, h.t / 0.14, (h.stay - h.t) / 0.14));
export const step = (s: State, dt: number, random: Random) => {
  s.time = Math.max(0, s.time - dt);
  const hard = 1 - s.time / ROUND;
  for (const h of s.holes) {
    if (!h.kind) continue;
    if (h.bonk) {
      if ((h.bonk -= dt) <= 0) Object.assign(h, { kind: undefined, bonk: 0 });
    } else if ((h.t += dt) >= h.stay) {
      if (h.kind !== 'rabbit') {
        s.missed++;
        s.combo = 0;
      }
      h.kind = undefined;
    }
  }
  if ((s.next -= dt) > 0 || !s.time) return;
  s.next = 0.75 - hard * 0.4;
  const free = s.holes.filter((h) => !h.kind);
  if (!free.length) return;
  const roll = random();
  const kind: Kind = roll < 0.16 ? 'rabbit' : roll < 0.24 ? 'gold' : roll < 0.24 + hard * 0.28 ? 'helmet' : 'mole';
  Object.assign(pick(free, random), { kind, t: 0, hits: kind === 'helmet' ? 2 : 1, bonk: 0, stay: (kind === 'gold' ? 0.75 : 1.35) - hard * 0.4 });
};
export const whack = (s: State, i: number): { kind: Kind; points: number } | undefined => {
  const h = s.holes[i];
  if (!h?.kind || h.bonk || height(h) < 0.3) return undefined;
  const { kind } = h;
  if (kind === 'rabbit') {
    h.bonk = 0.3;
    s.combo = 0;
    s.score = Math.max(0, s.score - 30);
    return { kind, points: -30 };
  }
  if (--h.hits > 0) return { kind, points: 0 };
  h.bonk = 0.3;
  s.combo++;
  s.hit++;
  const points = (kind === 'gold' ? 50 : kind === 'helmet' ? 25 : 10) + Math.min(10, s.combo);
  s.score += points;
  return { kind, points };
};
