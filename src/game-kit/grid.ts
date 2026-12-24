/** 格子類遊戲共用：座標和編號互換 */
export const neighbors = (at: number, w: number, h: number) => {
  const [x, y] = [at % w, Math.floor(at / w)];
  return [y > 0 ? at - w : -1, x < w - 1 ? at + 1 : -1, y < h - 1 ? at + w : -1, x > 0 ? at - 1 : -1];
};
export const cellAt = (p: { x: number; y: number }, left: number, top: number, size: number, w: number, h: number) => {
  const [x, y] = [Math.floor((p.x - left) / size), Math.floor((p.y - top) / size)];
  return x < 0 || y < 0 || x >= w || y >= h ? -1 : y * w + x;
};
/** 從 from 開始往外擴散，回傳所有走得到的格子 */
export const flood = (from: number[], w: number, h: number, pass: (at: number) => boolean) => {
  const seen = new Set(from);
  const queue = [...from];
  while (queue.length) for (const i of neighbors(queue.pop()!, w, h)) if (i >= 0 && !seen.has(i) && pass(i)) (seen.add(i), queue.push(i));
  return seen;
};
