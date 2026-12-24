import type { Pen } from '../../game-kit/pen';
import { versusGame } from '../../game-kit/versus';
import * as rules from './logic';

const [X, Y, C] = [96, 16, 56];
const disc = (p: Pen, x: number, y: number, value: number) => {
  p.ball(x, y + 4, 21, value > 0 ? '#d94f66' : '#4f6db3');
  p.ball(x, y - 1, 21, value > 0 ? '#ff7f96' : '#7ea6ef');
  p.ball(x, y - 1, 11, '#ffffff45', 0);
  if (Math.abs(value) === 2) p.poly([x - 11, y - 15, x - 13, y - 27, x - 5, y - 21, x, y - 29, x + 5, y - 21, x + 13, y - 27, x + 11, y - 15], '#ffd23f', 2.5);
};
export default versusGame('#c9efff', ({ kit, p, fx }) => {
  let s = rules.create();
  let past: rules.State[] = [];
  let picked = -1;
  let level = 0;
  /** 太久沒有吃子就算和 */
  let quiet = 0;
  const go = (m: rules.Move) => {
    if (s.turn === 1 && s.chain < 0) past.push(s);
    quiet = m.take >= 0 ? 0 : quiet + 1;
    if (m.take >= 0) fx.pop(X + (m.take % 8) * C + C / 2, Y + (m.take >> 3) * C + C / 2, '#ffd23f');
    s = rules.play(s, m);
    picked = s.chain;
  };
  return {
    start(i) {
      level = i;
      s = rules.create();
      past = [];
      picked = -1;
      quiet = 0;
    },
    mine: () => s.turn === 1,
    reply(i) {
      const m = rules.think(s, i, Math.random);
      if (m) go(m);
    },
    result() {
      const taken = (12 - rules.count(s, -1)) * 5;
      if (quiet > 80) return { score: taken + 30, title: '和棋', text: '大家都不想動了，算平手。' };
      if (rules.moves(s).length) return undefined;
      return s.turn === 1 ? { score: taken, title: '輸了', text: '棋子們排隊回盒子裡。' } : { score: taken + 100 * (level + 1), title: '你贏了', text: '一路跳過去，沒有回頭。' };
    },
    hud: () => [(12 - rules.count(s, -1)) * 5, s.turn === 1 ? (rules.moves(s)[0]?.take! >= 0 ? '輪到你，有棋可以吃，一定要吃' : '輪到你（粉紅色）') : '電腦思考中'],
    undo() {
      const back = past.pop();
      if (back) s = back;
      picked = -1;
      return Boolean(back);
    },
    draw() {
      p.box(X - 8, Y - 8, C * 8 + 16, C * 8 + 16, 12, '#e0a468', 4);
      const options = s.turn === 1 ? rules.moves(s) : [];
      s.board.forEach((x, i) => {
        const [cx, cy] = [X + (i % 8) * C, Y + (i >> 3) * C];
        p.box(cx, cy, C, C, 0, (i + (i >> 3)) % 2 ? '#b98d6f' : '#fff1dc', 0);
        if (options.some((m) => m.from === i)) p.box(cx + 2, cy + 2, C - 4, C - 4, 10, i === picked ? '#ffe27a' : '#ffffff50', 0);
        if (x) disc(p, cx + C / 2, cy + C / 2, x);
        if (options.some((m) => m.from === picked && m.to === i)) p.ball(cx + C / 2, cy + C / 2, 9, '#7ddc9a');
      });
    },
    down(at) {
      const [x, y] = [Math.floor((at.x - X) / C), Math.floor((at.y - Y) / C)];
      if (x < 0 || x > 7 || y < 0 || y > 7) return;
      const i = y * 8 + x;
      const options = rules.moves(s);
      const m = options.find((o) => o.from === picked && o.to === i);
      if (m) {
        go(m);
        kit.sound(m.take >= 0 ? 'good' : 'tap');
      } else if (s.chain < 0) {
        picked = options.some((o) => o.from === i) ? i : -1;
        kit.sound('tap');
      }
    },
  };
});
