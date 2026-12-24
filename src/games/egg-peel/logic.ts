import type { Point } from '../../game-kit/wipe';

/** 剝茶葉蛋。先輕輕敲出裂痕，再一片一片剝下來。裂得越細，花紋越漂亮。 */
export const EGG = { x: 300, y: 236, rx: 128, ry: 164 };
export const EGGS = 3;
export const RINGS = [1, 7, 12, 16];
export interface Piece { ring: number; from: number; to: number; r0: number; r1: number; crack: boolean; off: boolean }
export interface State { egg: number; step: 'crack' | 'peel' | 'done'; pieces: Piece[]; taps: number; score: number }
const TAU = Math.PI * 2;
export const pieces = (seed: number): Piece[] =>
  RINGS.flatMap((count, ring) =>
    Array.from({ length: count }, (_, i) => {
      const wob = (n: number) => Math.sin((n % count) * 7.3 + ring * 3 + seed) * 0.16;
      const turn = ring * 0.4 + seed;
      return { ring, from: ((i + (count > 1 ? wob(i) : 0)) / count) * TAU + turn, to: ((i + 1 + (count > 1 ? wob(i + 1) : 0)) / count) * TAU + turn, r0: ring ? (ring - 0.42) / 3.42 : 0, r1: (ring + 0.58) / 3.58, crack: false, off: false };
    }),
  );
export const create = (egg = 0, score = 0): State => ({ egg, step: 'crack', pieces: pieces(egg * 1.7), taps: 0, score });
/** 片子中心，座標是畫面上的位置 */
export const center = (q: Piece): Point => {
  const [a, r] = [(q.from + q.to) / 2, q.ring ? (q.r0 + q.r1) / 2 : 0];
  return { x: EGG.x + Math.cos(a) * r * EGG.rx, y: EGG.y + Math.sin(a) * r * EGG.ry };
};
export const pieceAt = (s: State, at: Point) => {
  const [dx, dy] = [(at.x - EGG.x) / EGG.rx, (at.y - EGG.y) / EGG.ry];
  const r = Math.hypot(dx, dy);
  if (r > 1.08) return undefined;
  return s.pieces.find((q) => {
    if (r < q.r0 || (r >= q.r1 && q.ring < RINGS.length - 1)) return false;
    const a = ((((Math.atan2(dy, dx) - q.from) % TAU) + TAU) % TAU);
    return !q.ring || a <= q.to - q.from;
  });
};
/** 敲一下，附近的殼裂開；全部裂了才開始剝 */
export const crack = (s: State, at: Point) => {
  if (s.step !== 'crack' || Math.hypot((at.x - EGG.x) / EGG.rx, (at.y - EGG.y) / EGG.ry) > 1.08) return 0;
  s.taps++;
  const near = s.pieces.filter((q) => !q.crack && Math.hypot(center(q).x - at.x, center(q).y - at.y) < 62);
  for (const q of near) q.crack = true;
  if (s.pieces.filter((q) => !q.crack).length < 3) {
    for (const q of s.pieces) q.crack = true;
    s.step = 'peel';
  }
  return near.length;
};
export const peel = (s: State, q: Piece) => {
  if (s.step !== 'peel' || q.off) return false;
  q.off = true;
  s.score += 2;
  if (s.pieces.every((x) => x.off)) {
    s.step = 'done';
    s.score += 30;
  }
  return true;
};
export const left = (s: State) => s.pieces.filter((q) => !q.off).length;
