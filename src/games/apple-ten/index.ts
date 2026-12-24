import { O, el, k, ln, sh } from '../../art/draw';
import { effects, FONT, inside, pen, type Button } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

export const tall = true;
/** 比一般的蘋果胖，中間不放反光，數字才看得清楚 */
const fatApple = sh('M0-12C-8-17-17-11-17 1C-17 11-9 17 0 15C9 17 17 11 17 1C17-11 8-17 0-12Z', '#e5454f', 2.5) + ln('M0-12Q0-16 3-18', O, 2.5) + el(7, -15, 4, 2.2, '#7ddc9a', k.replace('stroke-width="3"', 'stroke-width="2"'));
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p, kit.w, kit.h);
  const fruit = await kit.sprite(fatApple, 21, 1.3);
  /* 手機直拿時把盤面轉成直的，蘋果才夠大 */
  const { tall } = kit;
  const [C, X, Y] = tall ? [36, 60, 48] : [36, 14, 58];
  const [cols, rows] = tall ? [rules.H, rules.W] : [rules.W, rules.H];
  const place = (i: number) => {
    const [a, b] = [i % rules.W, Math.floor(i / rules.W)];
    const [x, y] = tall ? [b, a] : [a, b];
    return { x: X + (x + 0.5) * C, y: Y + (y + 0.5) * C };
  };
  let s = rules.create(Math.random);
  let drag: rules.Area | undefined;
  let hint: rules.Area | undefined;
  let stuck = 0;
  const help: Button = tall ? { id: 'hint', label: '提示（−5 秒）', x: 318, y: 676, w: 152, h: 36 } : { id: 'hint', label: '提示（−5 秒）', x: 474, y: 434, w: 152, h: 38 };
  const hud = () => kit.hud(s.score, `剩 ${Math.ceil(s.time)} 秒`);
  const cell = (at: { x: number; y: number }) => {
    const [x, y] = [Math.max(0, Math.min(cols - 1, Math.floor((at.x - X) / C))), Math.max(0, Math.min(rows - 1, Math.floor((at.y - Y) / C)))];
    return tall ? { x: y, y: x } : { x, y };
  };
  const outline = (a: rules.Area, color: string, fill: string) => {
    const [from, to] = [place(a.y1 * rules.W + a.x1), place(a.y2 * rules.W + a.x2)];
    p.box(Math.min(from.x, to.x) - C / 2, Math.min(from.y, to.y) - C / 2, Math.abs(from.x - to.x) + C, Math.abs(from.y - to.y) + C, 8, fill, 0);
    kit.ctx.lineWidth = 4;
    kit.ctx.strokeStyle = color;
    kit.ctx.stroke();
  };
  /** 白字加深色外框，在紅蘋果上最清楚 */
  const digit = (value: number, x: number, y: number) => {
    const { ctx } = kit;
    ctx.font = `700 26px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#4a1822';
    ctx.strokeText(String(value), x, y);
    ctx.fillStyle = '#fff';
    ctx.fillText(String(value), x, y);
    ctx.textBaseline = 'alphabetic';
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
      p.box(X - 8, Y - 6, cols * C + 16, rows * C + 12, 14, '#fffdf0', 4);
      const total = drag ? rules.sum(s, drag) : 0;
      if (hint) outline(hint, '#2f9fe0', '#6fc9f570');
      if (drag) outline(drag, total === 10 ? '#2f9f5a' : '#ffb02e', total === 10 ? '#7ddc9a90' : '#ffd23f80');
      s.cells.forEach((value, i) => {
        if (!value) return;
        const { x, y } = place(i);
        fruit(x, y + 1);
        digit(value, x, y + 3);
      });
      const wide = tall ? 330 : 460;
      p.box(14, 9, wide, 26, 13, '#fff', 3);
      const left = s.time / rules.TIME;
      if (left > 0.03) p.box(18, 13, (wide - 8) * left, 18, 9, left < 0.2 ? '#ff5d73' : '#7ddc9a', 0);
      p.text(drag ? `總和 ${total}` : '框出 10', tall ? 412 : 556, 23, 24, total === 10 ? '#1f7f45' : undefined);
      p.text(tall ? '框起來加總 10 就會消掉' : '拖曳框起蘋果，加起來剛好 10 就會消掉', tall ? 162 : 230, tall ? 695 : 454, 18);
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
      for (const i of gone) fx.pop(place(i).x, place(i).y, '#ff6262', 6);
      const last = place(gone.at(-1)!);
      fx.say(last.x, last.y, `+${gone.length}`);
      hud();
      if (!rules.find(s)) stuck = 0.01;
    },
  };
};
export default create;
