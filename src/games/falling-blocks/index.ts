import { effects, inside, pen, type Button } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const [C, X, Y] = [23, 205, 10];
const colors = ['#5fd0ea', '#6b8ff0', '#ffa14f', '#ffd93f', '#74d680', '#b98af0', '#ff6b7d'];
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  let s = rules.create(Math.random);
  let repeat = 0;
  let over = 0;
  let drag: { x: number; y: number; t: number; moved: boolean } | undefined;
  const buttons: Button[] = [{ id: 'left', label: '←', x: 16, y: 240, w: 78, h: 62 }, { id: 'right', label: '→', x: 104, y: 240, w: 78, h: 62 }, { id: 'swap', label: '收起', x: 16, y: 314, w: 166, h: 56 }, { id: 'turn', label: '轉', x: 458, y: 322, w: 166, h: 62 }, { id: 'drop', label: '落下', x: 458, y: 396, w: 166, h: 66 }];
  const hud = () => kit.hud(s.score, `第 ${rules.levelOf(s)} 級，消掉 ${s.lines} 排`);
  const landed = (rows: rules.Cleared) => {
    if (!rows) return;
    kit.sound(rows.length === 4 ? 'great' : rows.length ? 'good' : 'tap');
    for (const y of rows) for (let x = 0; x < rules.W; x += 2) fx.pop(X + x * C + 12, Y + y * C + 12, '#fff', 4);
    if (rows.length) fx.say(X + (rules.W * C) / 2, Y + rows[0]! * C, ['', '一排', '兩排！', '三排！！', '四排！！！'][rows.length]!);
    hud();
  };
  const act = (id: string) => {
    if (id === 'left') rules.shift(s, -1);
    if (id === 'right') rules.shift(s, 1);
    if (id === 'turn') kit.sound(rules.rotate(s) ? 'tap' : 'bad');
    if (id === 'swap') kit.sound(rules.swap(s, Math.random) ? 'jump' : 'bad');
    if (id === 'drop') landed(rules.drop(s, Math.random));
  };
  const cell = (kind: number, x: number, y: number, size = C) => {
    p.box(x + 1, y + 1, size - 2, size - 2, 4, colors[kind]!, 2.5);
    p.line([x + 5, y + 6, x + size - 9, y + 6], '#ffffffa0', 3);
  };
  const preview = (kind: number, x: number, y: number, size = C) => {
    const list = rules.shapes[kind]!;
    const [w, h] = [Math.max(...list.map((q) => q[0])) + 1 + Math.min(...list.map((q) => q[0])), Math.max(...list.map((q) => q[1])) + 1 + Math.min(...list.map((q) => q[1]))];
    for (const [dx, dy] of list) cell(kind, x + (dx - w / 2) * size, y + (dy - h / 2) * size, size);
  };
  return {
    start() {
      s = rules.create(Math.random);
      over = repeat = 0;
      drag = undefined;
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      if (s.over) {
        if ((over += dt) > 0.9) kit.end(s.score, '疊到頂了', `消掉 ${s.lines} 排，撐到第 ${rules.levelOf(s)} 級。${s.lines > 40 ? '那根長條最後還是來了。' : '下一個一定是長條，每次都這麼想。'}`);
        return;
      }
      if (drag) drag.t += dt;
      const way = Number(kit.held.has('ArrowRight')) - Number(kit.held.has('ArrowLeft'));
      repeat = way ? repeat + dt : 0;
      if (repeat > 0.2) {
        repeat -= 0.045;
        rules.shift(s, way);
      }
      landed(rules.step(s, dt, kit.held.has('ArrowDown'), Math.random));
      hud();
    },
    draw() {
      p.bg('#c5d5ff');
      for (let i = 0; i < 10; i++) p.box((i * 151) % 640 - 20, (i * 89) % 480 - 20, 60, 60, 10, '#d3dfff', 0);
      p.box(X - 7, Y - 7, rules.W * C + 14, rules.H * C + 14, 10, '#3f3e63', 4);
      for (let i = 0; i < rules.W * rules.H; i++) {
        const [x, y] = [X + (i % rules.W) * C, Y + Math.floor(i / rules.W) * C];
        p.box(x + 1, y + 1, C - 2, C - 2, 3, '#4a4972', 0);
        if (s.grid[i]! >= 0) cell(s.grid[i]!, x, y);
      }
      if (!s.over) {
        const ghost = rules.landing(s);
        for (const [dx, dy] of ghost.cells) if (ghost.y + dy >= 0) p.box(X + (ghost.x + dx) * C + 3, Y + (ghost.y + dy) * C + 3, C - 6, C - 6, 4, '#ffffff38', 0);
        for (const [dx, dy] of s.now.cells) if (s.now.y + dy >= 0) cell(s.now.kind, X + (s.now.x + dx) * C, Y + (s.now.y + dy) * C);
      }
      p.box(16, 14, 166, 108, 16, '#fffdf8');
      p.text('收起來的', 99, 34, 17);
      if (s.hold >= 0) {
        kit.ctx.globalAlpha = s.held ? 0.4 : 1;
        preview(s.hold, 99, 78);
        kit.ctx.globalAlpha = 1;
      }
      p.text('← → 移動　↑ 轉', 99, 150, 15);
      p.text('↓ 加速　空白鍵 落下', 99, 174, 15);
      p.text('C 收起來', 99, 198, 15);
      p.box(458, 14, 166, 292, 16, '#fffdf8');
      p.text('接下來', 541, 34, 17);
      s.queue.slice(0, 4).forEach((kind, i) => preview(kind, 541, 82 + i * 62, i ? 19 : C));
      for (const b of buttons) p.button(b, b.id === 'drop', b.id === 'swap' && s.held);
      fx.draw();
    },
    down(at) {
      const b = buttons.find((q) => inside(q, at, 4));
      if (b) return act(b.id);
      drag = { x: at.x, y: at.y, t: 0, moved: false };
    },
    move(at) {
      if (!drag || s.over) return;
      while (Math.abs(at.x - drag.x) > C) {
        const way = Math.sign(at.x - drag.x);
        drag.x += way * C;
        drag.moved = true;
        rules.shift(s, way);
      }
      while (at.y - drag.y > C) {
        drag.y += C;
        drag.moved = true;
        if (rules.fits(s, { ...s.now, y: s.now.y + 1 })) s.now.y++;
      }
    },
    up() {
      if (drag && !drag.moved && drag.t < 0.3) act('turn');
      drag = undefined;
    },
    key(code) {
      const id = ({ ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'turn', KeyX: 'turn', Space: 'drop', KeyC: 'swap', ShiftLeft: 'swap', ShiftRight: 'swap' } as Record<string, string>)[code];
      if (id) act(id);
      else if (code === 'KeyZ') rules.rotate(s, -1);
      else return code === 'ArrowDown';
      return true;
    },
  };
};
export default create;
