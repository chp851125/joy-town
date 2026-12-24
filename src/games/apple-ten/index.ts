import { apple } from '../../art/props';
import { effects, inside, pen, type Button } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const [C, X, Y] = [36, 14, 62];
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const fruit = await kit.sprite(apple(0, 0), 18, 1.6);
  let s = rules.create(Math.random);
  let drag: rules.Area | undefined;
  let hint: rules.Area | undefined;
  let stuck = 0;
  const help: Button = { id: 'hint', label: '提示（−5 秒）', x: 474, y: 434, w: 152, h: 38 };
  const hud = () => kit.hud(s.score, `剩 ${Math.ceil(s.time)} 秒`);
  const cell = (at: { x: number; y: number }) => ({ x: Math.max(0, Math.min(rules.W - 1, Math.floor((at.x - X) / C))), y: Math.max(0, Math.min(rules.H - 1, Math.floor((at.y - Y) / C))) });
  const outline = (a: rules.Area, color: string, fill: string) => {
    const [x1, y1, x2, y2] = [Math.min(a.x1, a.x2), Math.min(a.y1, a.y2), Math.max(a.x1, a.x2), Math.max(a.y1, a.y2)];
    p.box(X + x1 * C, Y + y1 * C, (x2 - x1 + 1) * C, (y2 - y1 + 1) * C, 8, fill, 0);
    kit.ctx.lineWidth = 4;
    kit.ctx.strokeStyle = color;
    kit.ctx.stroke();
  };
  return {
    start() {
      s = rules.create(Math.random);
      while (!rules.find(s)) s = rules.create(Math.random);
      drag = hint = undefined;
      stuck = 0;
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      rules.step(s, dt);
      if (!s.hint) hint = undefined;
      hud();
      const clear = s.score === rules.W * rules.H;
      if (stuck || !s.time) stuck += dt;
      if (stuck > 1) kit.end(s.score, clear ? '全部清空！' : s.time ? '湊不出 10 了' : '時間到', clear ? '果園老闆站起來鼓掌。' : `吃掉 ${s.score} 顆，剩 ${rules.W * rules.H - s.score} 顆。${s.score > 100 ? '今天不用吃晚餐了。' : '剩下的可以做果醬。'}`);
    },
    draw() {
      p.bg('#dff5d0');
      p.box(X - 8, Y - 8, rules.W * C + 16, rules.H * C + 16, 14, '#fffdf0', 4);
      const total = drag ? rules.sum(s, drag) : 0;
      if (hint) outline(hint, '#6fc9f5', '#6fc9f540');
      if (drag) outline(drag, total === 10 ? '#ff5d73' : '#ffb02e', total === 10 ? '#ff5d7350' : '#ffd23f50');
      s.cells.forEach((value, i) => {
        if (!value) return;
        const [x, y] = [X + (i % rules.W) * C + C / 2, Y + Math.floor(i / rules.W) * C + C / 2];
        fruit(x, y + 1, 1.32);
        p.text(value, x, y + 4, 19, '#fff');
      });
      p.box(14, 14, 460, 26, 13, '#fff', 3);
      const left = s.time / rules.TIME;
      if (left > 0.03) p.box(18, 18, 452 * left, 18, 9, left < 0.2 ? '#ff5d73' : '#7ddc9a', 0);
      p.text(drag ? `總和 ${total}` : '框出 10', 556, 28, 24, total === 10 ? '#ff5d73' : undefined);
      p.text('拖曳框起蘋果，加起來剛好 10 就會消掉', 230, 454, 18);
      p.button(help);
      fx.draw();
    },
    down(at) {
      if (inside(help, at, 4)) {
        if (stuck) return;
        s.time = Math.max(0, s.time - 5);
        s.hint = 2.5;
        hint = rules.find(s);
        return kit.sound('tap');
      }
      const c = cell(at);
      drag = { x1: c.x, y1: c.y, x2: c.x, y2: c.y };
    },
    move(at) {
      if (!drag) return;
      const c = cell(at);
      drag.x2 = c.x;
      drag.y2 = c.y;
    },
    up() {
      if (!drag) return;
      const gone = rules.take(s, drag);
      drag = undefined;
      if (!gone.length) return;
      hint = undefined;
      kit.sound(gone.length > 3 ? 'great' : 'good');
      for (const i of gone) fx.pop(X + (i % rules.W) * C + C / 2, Y + Math.floor(i / rules.W) * C + C / 2, '#ff6262', 6);
      const last = gone.at(-1)!;
      fx.say(X + (last % rules.W) * C, Y + Math.floor(last / rules.W) * C, `+${gone.length}`);
      hud();
      if (!rules.find(s)) stuck = 0.01;
    },
  };
};
export default create;
