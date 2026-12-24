import { O } from '../art/draw';

/**
 * 畫布上的共用畫筆，和 src/art/draw.ts 同一個畫風：莓色粗外框、圓角、腮紅。
 * lw 是外框粗細，0 代表不要外框。
 */
export interface Rect { x: number; y: number; w: number; h: number }
export interface Button extends Rect { id: string; label: string }
export const inside = (r: Rect, p: { x: number; y: number }, pad = 0) =>
  p.x >= r.x - pad && p.x <= r.x + r.w + pad && p.y >= r.y - pad && p.y <= r.y + r.h + pad;
export const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
export const FONT = 'Huninn, "Microsoft JhengHei", sans-serif';
/** 可以放心互相搭配的粉嫩色 */
export const candy = ['#ff7f96', '#ffd23f', '#7ddc9a', '#6fc9f5', '#c9a0f5', '#ffa95c', '#fff6e6', '#8a6f86'];

export const pen = (ctx: CanvasRenderingContext2D) => {
  const finish = (fill: string, lw: number) => {
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (!lw) return;
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.lineWidth = lw;
    ctx.strokeStyle = O;
    ctx.stroke();
  };
  const trace = (points: number[]) => {
    ctx.beginPath();
    for (let i = 0; i < points.length; i += 2) i ? ctx.lineTo(points[i]!, points[i + 1]!) : ctx.moveTo(points[0]!, points[1]!);
  };
  const p = {
    ctx,
    bg(color: string) {
      ctx.fillStyle = color;
      /* 直式畫面比較高，一次塗滿 */
      ctx.fillRect(0, 0, 640, 720);
    },
    box(x: number, y: number, w: number, h: number, r: number, fill: string, lw = 3) {
      ctx.beginPath();
      ctx.roundRect(x, y, Math.max(0, w), Math.max(0, h), r);
      finish(fill, lw);
    },
    ball(x: number, y: number, r: number, fill: string, lw = 3) {
      ctx.beginPath();
      ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
      finish(fill, lw);
    },
    oval(x: number, y: number, rx: number, ry: number, fill: string, lw = 3, turn = 0) {
      ctx.beginPath();
      ctx.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), turn, 0, Math.PI * 2);
      finish(fill, lw);
    },
    /** points 是 x、y 輪流排的座標 */
    poly(points: number[], fill: string, lw = 3) {
      trace(points);
      ctx.closePath();
      finish(fill, lw);
    },
    line(points: number[], color = O, width = 3) {
      trace(points);
      ctx.lineJoin = ctx.lineCap = 'round';
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke();
    },
    arc(x: number, y: number, r: number, from: number, to: number, color = O, width = 3) {
      ctx.beginPath();
      ctx.arc(x, y, r, from, to);
      ctx.lineCap = 'round';
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke();
    },
    /** y 是文字的垂直中心 */
    text(text: string | number, x: number, y: number, size = 24, color = O, align: CanvasTextAlign = 'center') {
      ctx.font = `700 ${size}px ${FONT}`;
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      ctx.fillStyle = color;
      ctx.fillText(String(text), x, y);
      ctx.textBaseline = 'alphabetic';
    },
    /** 有白邊的字，放在花的背景上也看得清楚 */
    label(text: string | number, x: number, y: number, size = 24, color = O, align: CanvasTextAlign = 'center') {
      ctx.font = `700 ${size}px ${FONT}`;
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = size / 3.6;
      ctx.strokeStyle = '#fff';
      ctx.strokeText(String(text), x, y);
      ctx.fillStyle = color;
      ctx.fillText(String(text), x, y);
      ctx.textBaseline = 'alphabetic';
    },
    /** 小表情：眼睛、嘴巴和腮紅 */
    face(x: number, y: number, s = 1, mood: 'flat' | 'smile' | 'sad' | 'wow' = 'smile') {
      p.ball(x - 7 * s, y, 2.2 * s, O, 0);
      p.ball(x + 7 * s, y, 2.2 * s, O, 0);
      if (mood === 'flat') p.line([x - 3 * s, y + 5 * s, x + 3 * s, y + 5 * s], O, 2 * s);
      else if (mood === 'wow') p.ball(x, y + 6 * s, 2.6 * s, O, 0);
      else if (mood === 'smile') p.arc(x, y + 3 * s, 3.4 * s, 0.2, Math.PI - 0.2, O, 2 * s);
      else p.arc(x, y + 9 * s, 3.4 * s, Math.PI + 0.2, -0.2, O, 2 * s);
      p.oval(x - 12 * s, y + 4 * s, 3 * s, 2 * s, '#ff9fb0', 0);
      p.oval(x + 12 * s, y + 4 * s, 3 * s, 2 * s, '#ff9fb0', 0);
    },
    heart(x: number, y: number, s = 1, fill = '#ff6f86') {
      ctx.beginPath();
      ctx.moveTo(x, y + 9 * s);
      ctx.bezierCurveTo(x - 18 * s, y - 3 * s, x - 7 * s, y - 14 * s, x, y - 4 * s);
      ctx.bezierCurveTo(x + 7 * s, y - 14 * s, x + 18 * s, y - 3 * s, x, y + 9 * s);
      finish(fill, 2.5 * s);
    },
    star(x: number, y: number, r: number, fill = '#ffd23f', lw = 3) {
      const points: number[] = [];
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const q = i % 2 ? r * 0.48 : r;
        points.push(x + Math.cos(a) * q, y + Math.sin(a) * q);
      }
      p.poly(points, fill, lw);
    },
    button(b: Button, on = false, off = false) {
      ctx.globalAlpha = off ? 0.45 : 1;
      p.box(b.x, b.y, b.w, b.h, Math.min(14, b.h / 2), on ? '#ffd23f' : '#fff', 3);
      p.text(b.label, b.x + b.w / 2, b.y + b.h / 2 + 1, Math.min(20, b.h * 0.52));
      ctx.globalAlpha = 1;
    },
    /** 在 (x, y) 用自己的座標畫一組東西 */
    at(x: number, y: number, draw: () => void, scale = 1, angle = 0) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.scale(scale, scale);
      draw();
      ctx.restore();
    },
    /** 畫一排愛心當剩餘次數 */
    hearts(count: number, total: number, x: number, y: number) {
      for (let i = 0; i < total; i++) p.heart(x + i * 30, y, 1, i < count ? '#ff6f86' : '#ffffff80');
    },
  };
  return p;
};
export type Pen = ReturnType<typeof pen>;

/** 往上飄的字和彈開的小點，每款遊戲都能用 */
export const effects = (p: Pen, w = 640, h = 480) => {
  let items: { x: number; y: number; vx: number; vy: number; age: number; life: number; text?: string; color: string; r: number }[] = [];
  return {
    say: (x: number, y: number, text: string, color = O) =>
      void items.push({ x: clamp(x, 50, w - 50), y: clamp(y, 50, h - 20), vx: 0, vy: -36, age: 0, life: 1, text, color, r: 26 }),
    pop(x: number, y: number, color: string, count = 8, speed = 120) {
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + 0.4;
        const v = speed * (0.6 + ((i * 7) % 5) / 8);
        items.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: 0.5, color, r: 5 });
      }
    },
    update(dt: number) {
      for (const x of items) {
        x.age += dt;
        x.x += x.vx * dt;
        x.y += x.vy * dt;
      }
      items = items.filter((x) => x.age < x.life);
    },
    draw() {
      for (const x of items) {
        if (x.text) p.label(x.text, x.x, x.y, x.r, x.color);
        else p.ball(x.x, x.y, x.r * (1 - x.age / x.life), x.color, 0);
      }
    },
    clear: () => void (items = []),
  };
};

/** 遊戲開始前選難度之類的選單 */
export const menu = (p: Pen, heading: string, labels: string[]) => {
  const width = 260;
  const buttons = labels.map((label, i): Button => ({ id: String(i), label, x: 320 - width / 2, y: 190 + i * 66, w: width, h: 52 }));
  return {
    /** 手機直拿時只看選單這一塊，遊戲的 phone() 在選單出現時回傳這個 */
    view: [130, 80, 380, 150 + labels.length * 66] as const,
    draw() {
      p.box(150, 100, 340, 110 + labels.length * 66, 24, '#fffdf8', 4);
      p.text(heading, 320, 146, 30);
      for (const b of buttons) p.button(b);
    },
    /** 沒點到回傳 -1 */
    pick: (at: { x: number; y: number }) => buttons.findIndex((b) => inside(b, at)),
    key: (code: string) => {
      const i = Number(/^(?:Digit|Numpad)(\d)$/.exec(code)?.[1] ?? 0) - 1;
      return i < labels.length ? i : -1;
    },
  };
};

export type Direction = 'up' | 'down' | 'left' | 'right';
export const directionOf = (code: string): Direction | undefined =>
  ({ ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' })[code] as Direction | undefined;
export const steps: Record<Direction, [number, number]> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

/** 滑動手勢：每滑過一段距離就送出一次方向，不用放開也能連續轉彎 */
export const swiper = (go: (direction: Direction) => void, tap?: (p: { x: number; y: number }) => void, distance = 34) => {
  let from: { x: number; y: number } | undefined;
  let moved = false;
  return {
    down(p: { x: number; y: number }) {
      from = { x: p.x, y: p.y };
      moved = false;
    },
    move(p: { x: number; y: number }) {
      if (!from) return;
      const [dx, dy] = [p.x - from.x, p.y - from.y];
      if (Math.max(Math.abs(dx), Math.abs(dy)) < distance) return;
      from = { x: p.x, y: p.y };
      moved = true;
      go(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up');
    },
    up(p: { x: number; y: number }) {
      if (from && !moved) tap?.(p);
      from = undefined;
    },
  };
};

/** 畫布上的長文字換行。size 是一行幾個全形字，英數算半個，標點不會單獨掉到下一行。 */
export const wrap = (text: string, size: number) => {
  const rows: string[] = [];
  let row = '';
  let used = 0;
  for (const c of text) {
    const w = c.charCodeAt(0) < 0x2000 ? 0.55 : 1;
    if (used + w > size && !'，。；、）！？ '.includes(c)) {
      rows.push(row);
      row = '';
      used = 0;
    }
    row += c;
    used += w;
  }
  return row ? [...rows, row] : rows;
};
