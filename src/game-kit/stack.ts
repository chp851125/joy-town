import type { Direction, Pen } from './pen';
import type { Cue, Spot } from './quick';
import type { Hand } from './tray';

/** 往下掉、堆起來、消掉的格子。cells 是顏色，-1 是空的；lift 是還要往下掉幾格，畫面用。 */
export interface Stack { w: number; h: number; cells: Int8Array; lift: Float32Array }
export const stack = (w: number, h: number): Stack => ({ w, h, cells: new Int8Array(w * h).fill(-1), lift: new Float32Array(w * h) });
/** 讓懸空的往下掉，回傳有沒有動 */
export const settle = (s: Stack): boolean => {
  let moved = false;
  for (let x = 0; x < s.w; x++) {
    let to = s.h - 1;
    for (let y = s.h - 1; y >= 0; y--) {
      const [from, at] = [y * s.w + x, to * s.w + x];
      if (s.cells[from]! < 0) continue;
      if (from !== at) {
        s.cells[at] = s.cells[from]!;
        s.lift[at] = s.lift[from]! + to - y;
        s.cells[from] = -1;
        s.lift[from] = 0;
        moved = true;
      }
      to--;
    }
  }
  return moved;
};
/** 推進掉落的動畫，還有東西在掉就回傳 true */
export const lower = (s: Stack, dt: number, speed = 20): boolean => {
  let busy = false;
  for (let i = 0; i < s.lift.length; i++) if (s.lift[i]! > 0) busy = (s.lift[i] = Math.max(0, s.lift[i]! - dt * speed)) > 0 || busy;
  return busy;
};
/** 同色連在一起的一整塊 */
export const group = (s: Stack, from: number): number[] => {
  const color = s.cells[from]!;
  if (color < 0) return [];
  const seen = new Set([from]);
  const queue = [from];
  while (queue.length) {
    const i = queue.pop()!;
    const x = i % s.w;
    for (const j of [x > 0 ? i - 1 : -1, x < s.w - 1 ? i + 1 : -1, i - s.w, i + s.w]) if (j >= 0 && j < s.cells.length && !seen.has(j) && s.cells[j] === color) (seen.add(j), queue.push(j));
  }
  return [...seen];
};
/** 直線上 min 個以上同色的格子。diagonal 連斜的也算 */
export const lines = (s: Stack, min: number, diagonal = false, same = (a: number, b: number) => a === b): Set<number> => {
  const out = new Set<number>();
  for (let i = 0; i < s.cells.length; i++) {
    if (s.cells[i]! < 0) continue;
    const [x, y] = [i % s.w, Math.floor(i / s.w)];
    for (const [dx, dy] of diagonal ? [[1, 0], [0, 1], [1, 1], [-1, 1]] : [[1, 0], [0, 1]]) {
      const run = [i];
      for (let k = 1; ; k++) {
        const [nx, ny] = [x + dx! * k, y + dy! * k];
        if (nx < 0 || nx >= s.w || ny >= s.h || !same(s.cells[ny * s.w + nx]!, s.cells[i]!)) break;
        run.push(ny * s.w + nx);
      }
      if (run.length >= min) for (const j of run) out.add(j);
    }
  }
  return out;
};

/** 控制往下掉的東西：方向鍵可以按住連續移動；手指左右拖、點一下轉、往下滑加速 */
export interface Steer { held: number; x: number; y: number; moved: boolean; soft: boolean; drag: boolean }
export const steer = (): Steer => ({ held: 0, x: 0, y: 0, moved: false, soft: false, drag: false });
export interface Moves { shift(way: -1 | 1): Cue[]; spin(way: -1 | 1): Cue[]; drop?(): Cue[] }
export const steerDown = (c: Steer, at: Spot) => Object.assign(c, { x: at.x, y: at.y, moved: false, drag: true });
export const steerUp = (c: Steer, at: Spot, middle: number, go: Moves): Cue[] => {
  const tapped = c.drag && !c.moved;
  Object.assign(c, { drag: false, soft: false });
  return tapped ? go.spin(at.x < middle ? -1 : 1) : [];
};
export const steerTurn = (c: Steer, d: Direction, go: Moves): Cue[] => {
  c.held = -0.17;
  return d === 'left' ? go.shift(-1) : d === 'right' ? go.shift(1) : d === 'up' ? go.spin(1) : [];
};
export const steerStep = (c: Steer, hand: Hand, dt: number, cell: number, go: Moves): Cue[] => {
  const cues: Cue[] = [];
  if (hand.keys) {
    if ((c.held += dt) > 0.05) {
      c.held = 0;
      cues.push(...go.shift(hand.keys));
    }
  }
  if (hand.tilt === 1) c.soft = true;
  else if (!c.drag) c.soft = false;
  if (c.drag && hand.hold) {
    while (Math.abs(hand.x - c.x) >= cell) {
      const way = hand.x > c.x ? 1 : -1;
      c.x += way * cell;
      c.moved = true;
      cues.push(...go.shift(way));
    }
    if (hand.y - c.y > cell * 1.1) c.soft = c.moved = true;
    else if (hand.y < c.y) c.y = hand.y;
  }
  return cues;
};
/** 手機面板上的四個操作鈕 */
export const steerTools = () => [
  { label: '左', icon: (p: Pen) => p.line([10, -12, -8, 0, 10, 12], undefined, 6) },
  { label: '轉', icon: (p: Pen) => (p.arc(0, 0, 12, -0.4, 4.2, undefined, 5), p.poly([16, -14, 17, 1, 5, -5], '#5b3a48', 0)) },
  { label: '右', icon: (p: Pen) => p.line([-10, -12, 8, 0, -10, 12], undefined, 6) },
  { label: '放下', icon: (p: Pen) => (p.line([0, -14, 0, 6], undefined, 6), p.line([-10, -2, 0, 9, 10, -2], undefined, 6), p.line([-13, 17, 13, 17], undefined, 5)) },
];
export const steerChoose = (tool: number, go: Moves): Cue[] => (tool === 0 ? go.shift(-1) : tool === 1 ? go.spin(1) : tool === 2 ? go.shift(1) : (go.drop?.() ?? []));
