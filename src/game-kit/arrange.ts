/**
 * 手機直拿時的版面。遊戲照樣畫在 640×480 上，這裡把畫面裁成幾塊再重新堆成直的，
 * 所以盤面可以放到最大，按鈕移到大拇指按得到的下面。
 */
/** 畫面上的一塊：x、y、寬、高（遊戲座標） */
export type Piece = readonly [x: number, y: number, w: number, h: number];
/** 最外層由上往下排，裡面一層由左到右，再裡面又是由上往下，以此類推 */
export type Layout = Piece | readonly Layout[];
/** 一塊畫面實際放在哪裡：螢幕座標 = 起點 + (遊戲座標 - 裁切起點) × scale */
export interface Placed { piece: Piece; x: number; y: number; scale: number }

export const FULL: Piece = [0, 0, 640, 480];
const W = 480;
/** 按鈕之類的小東西最多放大到這個倍率，不然會大得很奇怪 */
const MOST = 1.6;
const isPiece = (x: Layout): x is Piece => typeof x[0] === 'number';

/** 寬高比 */
const ratio = (node: Layout, down: boolean): number =>
  isPiece(node) ? node[2] / node[3] : down ? 1 / node.reduce((sum, x) => sum + 1 / ratio(x, false), 0) : node.reduce((sum, x) => sum + ratio(x, true), 0);
const widest = (node: Layout): number =>
  isPiece(node) ? node[2] * MOST : Math.min(...node.map((x) => (isPiece(x) ? x[3] * MOST : Infinity))) * ratio(node, false);

const put = (node: Layout, down: boolean, x: number, y: number, w: number, out: Placed[]): number => {
  if (isPiece(node)) {
    const scale = w / node[2];
    out.push({ piece: node, x, y, scale });
    return node[3] * scale;
  }
  if (down) {
    let used = 0;
    for (const child of node) used += put(child, false, x, y + used, w, out);
    return used;
  }
  const h = w / ratio(node, false);
  let left = x;
  for (const child of node) {
    const wide = h * ratio(child, true);
    put(child, true, left, y, wide, out);
    left += wide;
  }
  return h;
};

/** 排進 width×height 的螢幕，盡量放大並置中 */
export const arrange = (layout: Layout, width: number, height: number): Placed[] => {
  const rows = isPiece(layout) ? [layout] : layout;
  const out: Placed[] = [];
  let y = 0;
  for (const row of rows) {
    const wide = rows.length > 1 ? Math.min(W, widest(row)) : W;
    y += put(row, false, (W - wide) / 2, y, wide, out);
  }
  const fit = Math.min(width / W, height / y);
  const [ox, oy] = [(width - W * fit) / 2, (height - y * fit) / 2];
  return out.map((p) => ({ piece: p.piece, x: ox + p.x * fit, y: oy + p.y * fit, scale: p.scale * fit }));
};

/** 螢幕上的一點對應到遊戲的哪裡；落在縫隙時算到最近的一塊 */
export const locate = (parts: Placed[], x: number, y: number) => {
  let best = { x: 0, y: 0, far: Infinity };
  for (const { piece: [px, py, w, h], x: left, y: top, scale } of parts) {
    const cx = Math.max(left, Math.min(left + w * scale, x));
    const cy = Math.max(top, Math.min(top + h * scale, y));
    const far = Math.hypot(cx - x, cy - y);
    if (far < best.far) best = { x: px + (cx - left) / scale, y: py + (cy - top) / scale, far };
  }
  return { x: best.x, y: best.y };
};
