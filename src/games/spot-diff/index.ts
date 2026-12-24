import { O } from '../../art/draw';
import { candy, effects, inside, pen, type Button, type Pen } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const [LX, RX, Y] = [12, 328, 14];
/** 都是左右不對稱的小東西，翻面才看得出來 */
const things: ((p: Pen, c: string) => void)[] = [
  (p, c) => { p.box(-20, -16, 32, 34, 8, c); p.arc(14, 0, 9, -1.4, 1.4, O, 4); p.line([-10, -24, -6, -30], '#fff', 3); },
  (p, c) => { p.oval(4, 4, 22, 14, c); p.poly([-14, 0, -28, -12, -26, 14], c); p.ball(14, 0, 2.5, O, 0); },
  (p, c) => { p.line([0, 6, 0, 28], '#5fb865', 5); p.oval(10, 20, 9, 4, '#7ddc9a', 2); for (let i = 0; i < 5; i++) p.ball(Math.cos(i * 1.26) * 11, -6 + Math.sin(i * 1.26) * 11, 8, c, 2.5); p.ball(0, -6, 6, '#fff1a8', 2); },
  (p, c) => { p.poly([-24, 22, -24, -4, 0, -26, 24, -4, 24, 22], c); p.box(-14, 2, 12, 20, 2, '#fff6e6', 2.5); p.box(6, 2, 11, 10, 2, '#c9efff', 2.5); },
  (p, c) => { p.poly([-26, 8, 26, 8, 16, 24, -16, 24], c); p.line([0, 8, 0, -28]); p.poly([2, -26, 22, -2, 2, -2], '#fff'); },
  (p, c) => { p.ball(-2, 2, 20, c); p.line([-2, -18, 4, -28], O, 4); p.oval(12, -24, 9, 5, '#7ddc9a', 2); p.face(-2, 1, 0.8, 'smile'); },
  (p, c) => { p.box(-26, -4, 52, 18, 7, c); p.box(-8, -18, 26, 15, 6, '#c9efff'); p.ball(-14, 15, 7, '#8a6f86'); p.ball(14, 15, 7, '#8a6f86'); },
  (p, c) => { p.poly([-4, -28, 18, 12, -26, 12], c); p.box(-18, 12, 36, 9, 4, '#fff'); p.ball(-4, -28, 5, '#fff', 2.5); p.ball(6, 2, 3.5, '#fff', 0); },
  (p, c) => { p.arc(6, -4, 18, 1, 5.6, O, 15); p.arc(6, -4, 18, 1, 5.6, c, 9); p.star(16, -4, 8, '#ffd23f', 2); },
  (p, c) => { p.box(-18, -24, 36, 48, 5, c); p.line([-10, -24, -10, 24], O, 2.5); p.line([-2, -12, 11, -12], '#fff', 3); p.line([-2, -3, 7, -3], '#fff', 3); },
];
const colors = candy.slice(0, 6);
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  let s = rules.create(Math.random);
  let clear = 0;
  let tip = { at: -1, t: 0 };
  let wrong: { x: number; y: number; t: number } | undefined;
  const help: Button = { id: 'help', label: '', x: 250, y: 400, w: 140, h: 44 };
  const hud = () => kit.hud(s.score, `第 ${s.level} 關　找到 ${s.found.length}／${rules.DIFFS}　剩 ${Math.ceil(s.time)} 秒`);
  const board = (items: rules.Item[], left: number) => {
    p.box(left, Y, rules.W, rules.H, 14, ['#c9efff', '#ffe3ec', '#fff1c9', '#e2f5cf', '#e6dcff'][s.level % 5]!, 4);
    p.oval(left + 150, Y + 330, 140, 22, '#ffffff70', 0);
    for (const x of items) if (!x.hidden) p.at(left + x.x, Y + x.y, () => {
      if (x.flip) kit.ctx.scale(-1, 1);
      things[x.kind]!(p, colors[x.color]!);
    }, x.size);
    for (const i of s.found) p.arc(left + s.left[i]!.x, Y + s.left[i]!.y, 34, 0, Math.PI * 2, '#ff5d73', 5);
    if (tip.t) p.arc(left + s.left[tip.at]!.x, Y + s.left[tip.at]!.y, 34 + Math.sin(tip.t * 12) * 6, 0, Math.PI * 2, '#ffb02e', 5);
  };
  return {
    start() {
      s = rules.create(Math.random);
      clear = 0;
      tip.t = 0;
      wrong = undefined;
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      tip.t = Math.max(0, tip.t - dt);
      if (wrong && (wrong.t -= dt) <= 0) wrong = undefined;
      if (clear) {
        if ((clear -= dt) > 0) return;
        clear = 0;
        s = rules.create(Math.random, s.level + 1, s.score + Math.ceil(s.time), Math.min(5, s.hints + 1));
      }
      s.time = Math.max(0, s.time - dt);
      hud();
      if (!s.time) kit.end(s.score, '時間到', `看到第 ${s.level} 關。剩下的不同，就當作各有特色。`);
    },
    draw() {
      p.bg('#8fd8c8');
      board(s.left, LX);
      board(s.right, RX);
      if (wrong) for (const d of [-1, 1]) p.line([wrong.x - 12, wrong.y - 12 * d, wrong.x + 12, wrong.y + 12 * d], '#ff5d73', 7);
      p.button({ ...help, label: `提示 ${s.hints}` }, false, !s.hints);
      p.text('兩張圖有五個地方不一樣，點錯會少五秒', 320, 462, 17);
      fx.draw();
    },
    down(at) {
      if (clear) return;
      if (inside(help, at, 4)) {
        const rest = s.diffs.filter((i) => !s.found.includes(i));
        if (!s.hints || !rest.length) return kit.sound('bad');
        s.hints--;
        tip = { at: rest[0]!, t: 1.5 };
        return kit.sound('tap');
      }
      const left = at.x < 320 ? LX : RX;
      if (!inside({ x: left, y: Y, w: rules.W, h: rules.H }, at)) return;
      const r = rules.guess(s, at.x - left, at.y - Y);
      if (r === -1) {
        wrong = { x: at.x, y: at.y, t: 0.6 };
        kit.sound('bad');
      } else if (r >= 0) {
        kit.sound('good');
        if (rules.isClear(s)) {
          clear = 1.4;
          kit.sound('great');
          fx.say(320, 200, '全部找到了！');
        }
      }
      hud();
    },
  };
};
export default create;
