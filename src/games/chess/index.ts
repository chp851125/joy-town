import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { versusGame } from '../../game-kit/versus';
import * as rules from './logic';

const [X, Y, C] = [96, 16, 56];
/** 棋子自己畫：圓滾滾的底座加上不同的頭 */
const piece = (p: Pen, kind: string, x: number, y: number, fill: string) =>
  p.at(x, y, () => {
    p.box(-17, 13, 34, 9, 4, fill);
    p.poly([-12, 14, -7, -4, 7, -4, 12, 14], fill);
    if (kind === 'p') p.ball(0, -8, 8, fill);
    if (kind === 'r') p.poly([-12, -4, -13, -20, -6, -20, -6, -15, -3, -15, -3, -20, 3, -20, 3, -15, 6, -15, 6, -20, 13, -20, 12, -4], fill);
    if (kind === 'n') p.poly([-9, -2, -10, -14, 0, -23, 9, -14, 13, -5, 6, -2, 2, -7, 3, 0], fill);
    if (kind === 'b') {
      p.oval(0, -11, 9, 11, fill);
      p.line([0, -15, 0, -7], O, 2.5);
      p.line([-3, -11, 3, -11], O, 2.5);
    }
    if (kind === 'q') p.poly([-10, -3, -15, -19, -6, -12, 0, -23, 6, -12, 15, -19, 10, -3], fill);
    if (kind === 'k') {
      p.box(-10, -16, 20, 14, 5, fill);
      p.line([0, -26, 0, -17]);
      p.line([-5, -22, 5, -22]);
    }
    p.ball(-4, 6, 1.7, O, 0);
    p.ball(4, 6, 1.7, O, 0);
  });

export default versusGame('#ffd9a0', ({ kit, p, fx }) => {
  let s = rules.create();
  let past: rules.State[] = [];
  let seen: string[] = [];
  let picked = -1;
  let last: rules.Move | undefined;
  let state: ReturnType<typeof rules.status> = 'play';
  let options: rules.Move[] = [];
  let level = 0;
  const refresh = () => {
    state = rules.status(s, seen);
    options = rules.moves(s);
  };
  const go = (m: rules.Move) => {
    if (s.board[m.to]) fx.pop(X + (m.to % 8) * C + C / 2, Y + (m.to >> 3) * C + C / 2, '#ff7f96');
    past.push(s);
    s = rules.play(s, m);
    seen.push(rules.keyOf(s));
    last = m;
    picked = -1;
    refresh();
    if (state === 'check') fx.say(320, 240, '將軍！');
  };
  return {
    start(i) {
      level = i;
      s = rules.create();
      past = [];
      seen = [rules.keyOf(s)];
      picked = -1;
      last = undefined;
      refresh();
    },
    mine: () => s.white,
    reply(i) {
      const m = rules.think(s, i, Math.random);
      if (m) go(m);
    },
    result() {
      if (state !== 'mate' && state !== 'draw') return undefined;
      const taken = rules.captured(s);
      if (state === 'draw') return { score: taken + 50, title: '和棋', text: '兩個國王決定改天再吵。' };
      return s.white ? { score: taken, title: '被將死了', text: '你的國王說，他需要靜一靜。' } : { score: taken + 100 * (level + 1), title: '將死！', text: '對面的國王默默收拾行李。' };
    },
    hud: () => [rules.captured(s), state === 'check' ? '將軍！' : s.white ? '輪到你（淺色）' : '電腦思考中'],
    undo() {
      if (past.length < 2) return false;
      past.pop();
      s = past.pop()!;
      seen.splice(-2);
      last = undefined;
      picked = -1;
      refresh();
      return true;
    },
    draw() {
      p.box(X - 8, Y - 8, C * 8 + 16, C * 8 + 16, 12, '#e0a468', 4);
      const targets = options.filter((m) => m.from === picked).map((m) => m.to);
      s.board.forEach((x, i) => {
        const [cx, cy] = [X + (i % 8) * C, Y + (i >> 3) * C];
        const hot = i === picked || last?.from === i || last?.to === i;
        p.box(cx, cy, C, C, 0, hot ? '#ffe27a' : (i + (i >> 3)) % 2 ? '#c98f74' : '#fff1dc', 0);
        if (x) piece(p, x.toLowerCase(), cx + C / 2, cy + C / 2 + 3, x < 'a' ? '#fffdf8' : '#8a6f9e');
        if (targets.includes(i)) x ? p.ball(cx + C / 2, cy + C / 2, C * 0.45, '', 4) : p.ball(cx + C / 2, cy + C / 2, 8, '#5fb865', 0);
      });
    },
    down(at) {
      const [x, y] = [Math.floor((at.x - X) / C), Math.floor((at.y - Y) / C)];
      if (x < 0 || x > 7 || y < 0 || y > 7) return;
      const i = y * 8 + x;
      const m = options.find((o) => o.from === picked && o.to === i);
      if (m) {
        go(m);
        kit.sound('good');
      } else {
        picked = options.some((o) => o.from === i) ? i : -1;
        kit.sound('tap');
      }
    },
  };
});
