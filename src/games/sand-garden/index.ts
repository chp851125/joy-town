import { O } from '../../art/draw';
import { effects, inside, pen, type Button } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import { cleaned, layer, type Point } from '../../game-kit/wipe';
import * as rules from './logic';

const { X, Y, W, H } = rules;
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  let s = rules.create();
  let last: Point | undefined;
  let hold: { kind: number; x: number; y: number } | undefined;
  let tool = { x: 260, y: 240 };
  let way = 0;
  const sand = layer(W, H, (q) => {
    q.box(0, 0, W, H, 0, '#f3e3c3', 0);
    for (let i = 0; i < 700; i++) q.ball((i * 131.3) % W, (i * 77.7) % H, 1.2, i % 2 ? '#e2cfa8' : '#fff3da', 0);
  });
  const buttons: Button[] = [{ id: 'small', label: '小耙子', x: 516, y: 24, w: 110, h: 40 }, { id: 'big', label: '大耙子', x: 516, y: 70, w: 110, h: 40 }, { id: 'flat', label: '抹平', x: 516, y: 364, w: 110, h: 40 }, { id: 'done', label: '收工', x: 516, y: 414, w: 110, h: 46 }];
  const shelf = rules.things.map((_, i) => ({ x: 516 + (i % 2) * 57, y: 132 + Math.floor(i / 2) * 104, w: 53, h: 92 }));
  const hud = () => kit.hud(rules.score(s), `耙好 ${Math.floor(cleaned(s.sand) * 100)}%，擺了 ${s.items.length} 樣`);
  const thing = (kind: number, x: number, y: number, k = 1) => p.at(x, y, () => {
    p.oval(0, 20, 28, 7, '#00000018', 0);
    if (kind === 0) {
      p.poly([-26, 18, -20, -8, -2, -20, 19, -9, 27, 18], '#a9a4b8');
      p.line([-10, -6, 2, -11], '#d3cfdf', 4);
      p.face(1, 5, 0.8, 'flat');
    } else if (kind === 1) {
      p.ball(-12, 8, 14, '#8fd07a');
      p.ball(12, 9, 13, '#8fd07a');
      p.ball(0, -2, 17, '#a5df94');
      for (const [a, b] of [[-5, -8], [6, -3], [-12, 6]]) p.ball(a!, b!, 2.5, '#fff', 0);
    } else if (kind === 2) {
      p.arc(0, 26, 30, Math.PI * 1.12, Math.PI * 1.88, O, 18);
      p.arc(0, 26, 30, Math.PI * 1.12, Math.PI * 1.88, '#ff7a68', 11);
      for (const a of [-16, 0, 16]) p.line([a, 2 + Math.abs(a) * 0.3, a, -14 + Math.abs(a) * 0.3], O, 4);
    } else {
      p.box(-6, 2, 12, 18, 2, '#c4bfd0');
      p.box(-14, -14, 28, 18, 4, '#ffe27a');
      p.poly([-22, -13, 0, -29, 22, -13], '#c4bfd0');
      p.box(-15, 16, 30, 7, 3, '#c4bfd0');
    }
  }, k);
  const comb = (a: Point, b: Point) => {
    if (Math.hypot(b.x - a.x, b.y - a.y) < 1) return;
    way = Math.atan2(b.y - a.y, b.x - a.x);
    const r = rules.rakes[s.rake]!;
    const c = sand.ctx;
    const [nx, ny] = [-Math.sin(way), Math.cos(way)];
    c.lineCap = 'round';
    const line = (d: number, width: number, color: string) => {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.beginPath();
      c.moveTo(a.x + nx * d, a.y + ny * d);
      c.lineTo(b.x + nx * d, b.y + ny * d);
      c.stroke();
    };
    line(0, r * 2, '#f0dfbb');
    for (let d = -r + 4; d <= r - 3; d += 7) {
      line(d, 3, '#cdb68a');
      line(d + 2.5, 1.5, '#fff7e3');
    }
  };
  return {
    start() {
      s = rules.create();
      sand.redo();
      last = hold = undefined;
      fx.clear();
      hud();
    },
    update: (dt) => fx.update(dt),
    draw() {
      p.bg('#a9d4b4');
      p.box(X - 14, Y - 14, W + 28, H + 28, 16, '#b57a42', 5);
      sand.draw(kit.ctx, X, Y);
      p.box(X, Y, W, H, 4, '', 4);
      for (const q of s.items) thing(q.kind, X + q.x, Y + q.y);
      for (const b of buttons) p.button(b, (b.id === 'small' && !s.rake) || (b.id === 'big' && s.rake === 1) || b.id === 'done');
      shelf.forEach((b, i) => {
        p.box(b.x, b.y, b.w, b.h, 12, '#fffdf8');
        thing(i, b.x + b.w / 2, b.y + 38, 0.72);
        p.text(rules.things[i], b.x + b.w / 2, b.y + 76, 14);
      });
      if (hold) thing(hold.kind, hold.x, hold.y, 1.15);
      else if (tool.x < X + W) p.at(tool.x, tool.y, () => {
        const r = rules.rakes[s.rake]!;
        p.line([-6, 0, -80, 0], O, 11);
        p.line([-6, 0, -80, 0], '#e0a468', 6);
        for (let d = -r + 4; d <= r - 3; d += 7) p.line([0, d, 9, d], O, 3.5);
        p.box(-9, -r, 12, r * 2, 5, '#e0a468', 3);
      }, 1, way);
      fx.draw();
    },
    down(at) {
      const b = buttons.find((q) => inside(q, at, 2));
      if (b) {
        kit.sound('tap');
        if (b.id === 'small') s.rake = 0;
        if (b.id === 'big') s.rake = 1;
        if (b.id === 'flat') {
          s = { ...rules.create(), items: s.items, rake: s.rake };
          sand.redo();
        }
        if (b.id === 'done') return kit.end(rules.score(s), '庭園完成', s.items.length > 9 ? '石頭有點多，但它們相處得很好。' : '看久了會覺得裡面有海。沒有海也沒關係。');
        return hud();
      }
      const i = shelf.findIndex((q) => inside(q, at));
      const local = { x: at.x - X, y: at.y - Y };
      if (i >= 0) hold = { kind: i, x: at.x, y: at.y };
      else {
        const item = rules.pickUp(s, local);
        if (item) hold = { kind: item.kind, x: at.x, y: at.y };
        else if (at.x < X + W) {
          last = local;
          rules.draw(s, local, local);
          s.strokes++;
        }
      }
      hud();
    },
    move(at) {
      tool = { x: at.x, y: at.y };
      if (hold) Object.assign(hold, tool);
      if (!last) return;
      const to = { x: at.x - X, y: at.y - Y };
      if (Math.hypot(to.x - last.x, to.y - last.y) < 3) return;
      comb(last, to);
      rules.draw(s, last, to);
      last = to;
      hud();
    },
    up() {
      if (hold) kit.sound(rules.place(s, hold.kind, { x: hold.x - X, y: hold.y - Y }) ? 'pop' : 'tap');
      last = hold = undefined;
      hud();
    },
  };
};
export default create;
