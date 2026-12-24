import { mochi } from '../../art/characters';
import { effects, inside, pen, type Button } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const [C, X, Y] = [32, 176, 18];
const colors = ['#ffb3c8', '#fffdf8', '#b9e8a8', '#f3c27a', '#e79a5c', '#c9a0f5', '#ff8f7a', '#8fe3f0'];
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const hero = await kit.sprite(mochi(), 52, 1.3);
  let s = rules.create(Math.random);
  let repeat = 0;
  let over = 0;
  let drag: { x: number; y: number; t: number; moved: boolean; start: number } | undefined;
  const drop: Button = { id: 'drop', label: '落下', x: 484, y: 404, w: 136, h: 56 };
  const turn: Button = { id: 'turn', label: '轉', x: 484, y: 336, w: 136, h: 56 };
  const hud = () => kit.hud(s.score, `收走 ${s.lines} 層`);
  const landed = (rows: number[] | undefined) => {
    if (!rows) return;
    kit.sound(rows.length > 1 ? 'great' : rows.length ? 'good' : 'tap');
    for (const y of rows) for (let x = 0; x < rules.W; x += 2) fx.pop(X + x * C + 16, Y + y * C + 16, '#fff', 4);
    if (rows.length) fx.say(X + (rules.W * C) / 2, Y + rows[0]! * C, ['', '收一層', '兩層！', '三層！！', '四層！！！'][rows.length] ?? '哇');
    hud();
  };
  const cell = (kind: number, x: number, y: number, ghost = false) => {
    if (ghost) return p.box(x + 4, y + 4, C - 8, C - 8, 9, '#ffffff50', 2);
    p.box(x + 1, y + 1, C - 2, C - 2, kind === rules.JELLY ? 13 : 9, colors[kind]!, 2.5);
    if (kind === rules.JELLY) p.ball(x + 11, y + 11, 4, '#ffffffc0', 0);
    else if (kind === 1) p.box(x + 9, y + 17, 14, 12, 2, '#4f6b57', 0);
    else if (kind === 6) p.ball(x + 16, y + 16, 5, '#fff', 2);
    else p.face(x + 16, y + 13, 0.55, 'flat');
  };
  return {
    start() {
      s = rules.create(Math.random);
      over = 0;
      drag = undefined;
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      if (s.over) {
        if ((over += dt) > 0.9) kit.end(s.score, '點心堆滿了', `收走 ${s.lines} 層。${s.lines > 40 ? '麻糬吃不下了，雖然它本來就是點心。' : '剩下的打包帶走。'}`);
        return;
      }
      if (drag) drag.t += dt;
      const way = Number(kit.held.has('ArrowRight')) - Number(kit.held.has('ArrowLeft'));
      repeat = way ? repeat + dt : 0;
      if (repeat > 0.22) {
        repeat -= 0.055;
        rules.shift(s, way);
      }
      landed(rules.step(s, dt, kit.held.has('ArrowDown'), Math.random));
    },
    draw() {
      p.bg('#ffe0c9');
      for (let i = 0; i < 8; i++) p.ball((i * 190) % 640, (i * 97) % 480, 40, '#ffe8d6', 0);
      p.box(X - 7, Y - 7, rules.W * C + 14, rules.H * C + 14, 14, '#8a5f6e', 4);
      for (let i = 0; i < rules.W * rules.H; i++) {
        const [x, y] = [X + (i % rules.W) * C, Y + Math.floor(i / rules.W) * C];
        p.box(x + 1, y + 1, C - 2, C - 2, 6, '#7a5262', 0);
        if (s.grid[i]! >= 0) cell(s.grid[i]!, x, y);
      }
      if (!s.over) {
        const ghost = rules.landing(s);
        for (const [dx, dy] of ghost.cells) if (ghost.y + dy >= 0) cell(0, X + (ghost.x + dx) * C, Y + (ghost.y + dy) * C, true);
        for (const [dx, dy] of s.now.cells) if (s.now.y + dy >= 0) cell(s.now.kind, X + (s.now.x + dx) * C, Y + (s.now.y + dy) * C);
      }
      p.box(484, 18, 136, 150, 16, '#fffdf8');
      p.text('下一盤', 552, 40, 18);
      const list = rules.snacks[s.next]!.cells;
      const [ax, ay] = [Math.min(...list.map((q) => q[0])) + Math.max(...list.map((q) => q[0])) + 1, Math.min(...list.map((q) => q[1])) + Math.max(...list.map((q) => q[1])) + 1];
      for (const [dx, dy] of list) cell(s.next, 552 + (dx - ax / 2) * C, 96 + (dy - ay / 2) * C);
      p.text(rules.snacks[s.next]!.name, 552, 150, 18);
      p.button(turn);
      p.button(drop, true);
      hero(88, 240, 1.15);
      p.text('← → 移動', 88, 330, 16);
      p.text('↑ 轉　空白鍵落下', 88, 354, 16);
      p.text('手機：左右拖、點一下轉', 88, 392, 13);
      fx.draw();
    },
    down(at) {
      if (inside(turn, at, 3)) return kit.sound(rules.rotate(s) ? 'tap' : 'bad');
      if (inside(drop, at, 3)) return landed(rules.drop(s, Math.random));
      drag = { x: at.x, y: at.y, t: 0, moved: false, start: at.y };
    },
    move(at) {
      if (!drag) return;
      while (Math.abs(at.x - drag.x) > C) {
        const way = Math.sign(at.x - drag.x);
        drag.x += way * C;
        drag.moved = true;
        rules.shift(s, way);
      }
      while (at.y - drag.y > C) {
        drag.y += C;
        drag.moved = true;
        rules.shift(s, 0, 1);
      }
    },
    up() {
      if (drag && !drag.moved && drag.t < 0.3) kit.sound(rules.rotate(s) ? 'tap' : 'bad');
      drag = undefined;
    },
    key(code) {
      if (code === 'ArrowLeft') rules.shift(s, -1);
      else if (code === 'ArrowRight') rules.shift(s, 1);
      else if (code === 'ArrowUp') rules.rotate(s);
      else if (code === 'Space') landed(rules.drop(s, Math.random));
      else return code === 'ArrowDown';
      return true;
    },
  };
};
export default create;
