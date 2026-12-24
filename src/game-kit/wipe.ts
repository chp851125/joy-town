import { pen, type Pen } from './pen';

/** 擦東西用的格子：記住哪裡擦過了，不碰畫面，可以拿來測試。 */
export interface Mask { w: number; h: number; cell: number; dirty: Uint8Array; total: number; left: number }
export const mask = (w: number, h: number, inside: (x: number, y: number) => boolean = () => true, cell = 8): Mask => {
  const [cols, rows] = [Math.ceil(w / cell), Math.ceil(h / cell)];
  const dirty = new Uint8Array(cols * rows);
  for (let i = 0; i < dirty.length; i++) dirty[i] = Number(inside(((i % cols) + 0.5) * cell, (Math.floor(i / cols) + 0.5) * cell));
  const total = dirty.reduce((a, b) => a + b, 0);
  return { w: cols, h: rows, cell, dirty, total, left: total };
};
export type Point = { x: number; y: number };
/** 從 a 擦到 b，回傳新擦掉幾格 */
export const rub = (m: Mask, a: Point, b: Point, r: number) => {
  let count = 0;
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const long = dx * dx + dy * dy || 1;
  const from = (v: number) => Math.max(0, Math.floor(v / m.cell));
  for (let y = from(Math.min(a.y, b.y) - r); y < Math.min(m.h, (Math.max(a.y, b.y) + r) / m.cell); y++)
    for (let x = from(Math.min(a.x, b.x) - r); x < Math.min(m.w, (Math.max(a.x, b.x) + r) / m.cell); x++) {
      if (!m.dirty[y * m.w + x]) continue;
      const [px, py] = [(x + 0.5) * m.cell, (y + 0.5) * m.cell];
      const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / long));
      if (Math.hypot(px - a.x - dx * t, py - a.y - dy * t) > r) continue;
      m.dirty[y * m.w + x] = 0;
      count++;
    }
  m.left -= count;
  return count;
};
export const cleaned = (m: Mask) => 1 - m.left / Math.max(1, m.total);

/** 疊在上面、可以擦掉的一層圖 */
export const layer = (w: number, h: number, paint: (p: Pen) => void) => {
  const canvas = document.createElement('canvas');
  canvas.width = w * 2;
  canvas.height = h * 2;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(2, 2);
  const redo = () => {
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, w, h);
    paint(pen(ctx));
  };
  const line = (a: Point, b: Point, r: number) => {
    ctx.lineCap = 'round';
    ctx.lineWidth = r * 2;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x + 0.01, b.y);
    ctx.stroke();
  };
  redo();
  return {
    ctx,
    redo,
    clear: () => ctx.clearRect(0, 0, w, h),
    erase(a: Point, b: Point, r: number) {
      ctx.globalCompositeOperation = 'destination-out';
      line(a, b, r);
      ctx.globalCompositeOperation = 'source-over';
    },
    draw: (to: CanvasRenderingContext2D, x = 0, y = 0) => to.drawImage(canvas, x, y, w, h),
  };
};
