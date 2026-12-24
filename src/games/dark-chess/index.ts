import { O } from '../../art/draw';
import { versusGame } from '../../game-kit/versus';
import * as rules from './logic';

const [X, Y, C] = [36, 92, 71];
const words = [['', '兵', '炮', '傌', '俥', '相', '仕', '帥'], ['', '卒', '包', '馬', '車', '象', '士', '將']];
const RED = '#d93a52';
export default versusGame('#8fc7b0', ({ kit, p, fx }) => {
  let s = rules.create(Math.random);
  let picked = -1;
  let last: rules.Move | undefined;
  let level = 0;
  let state = rules.status(s);
  let taken: rules.Piece[] = [];
  let flip = { at: -1, age: 1 };
  let time = 0;
  const spot = (i: number) => [X + ((i % rules.W) + 0.5) * C, Y + (Math.floor(i / rules.W) + 0.5) * C] as const;
  const got = () => (s.mine < 0 ? 0 : 16 - rules.count(s, 1 - s.mine));
  const go = (m: rules.Move) => {
    const hit = m.from === m.to ? undefined : s.board[m.to];
    if (hit) {
      taken.push(hit);
      fx.pop(...spot(m.to), '#ff7f96');
    }
    const first = s.mine < 0;
    s = rules.play(s, m);
    if (m.from === m.to) flip = { at: m.from, age: 0 };
    if (first) fx.say(320, 60, s.mine ? '你是黑色' : '你是紅色');
    last = m;
    picked = -1;
    state = rules.status(s);
  };
  return {
    start(i) {
      level = i;
      s = rules.create(Math.random);
      picked = -1;
      last = undefined;
      taken = [];
      state = 'play';
    },
    mine: () => s.turn === 0,
    reply: (i) => go(rules.think(s, i, Math.random)),
    result() {
      if (state === 'play') return undefined;
      const score = got() * 10;
      if (state === 'draw') return { score: score + 50, title: '和棋', text: '追來追去五十步，兩邊都累了。' };
      return s.turn ? { score: score + 150 * (level + 1), title: '全部吃光！', text: '對面只剩下棋盤。' } : { score, title: '被吃光了', text: '翻到將帥的時候，旁邊剛好有一隻兵。' };
    },
    hud: () => [got() * 10, s.mine < 0 ? '隨便翻一顆，翻到什麼顏色就是哪一邊' : `你是${s.mine ? '黑' : '紅'}色　${s.turn ? '電腦思考中' : '輪到你'}`],
    draw(clock) {
      flip.age += clock - time;
      time = clock;
      p.box(X - 14, Y - 14, C * 8 + 28, C * 4 + 28, 16, '#e0a468', 4);
      const targets = picked < 0 ? [] : rules.walks(s).filter((m) => m.from === picked).map((m) => m.to);
      s.board.forEach((a, i) => {
        const [x, y] = spot(i);
        p.box(x - C / 2 + 1, y - C / 2 + 1, C - 2, C - 2, 6, last && (last.from === i || last.to === i) ? '#ffe27a' : '#ffe6bd', 2);
        if (a) {
          const turning = flip.at === i && flip.age < 0.24 ? Math.abs(Math.cos((flip.age / 0.24) * Math.PI)) : 1;
          const show = a.open && !(flip.at === i && flip.age < 0.12);
          p.at(x, y - (picked === i ? 6 : 0), () => {
            p.ctx.scale(turning, 1);
            p.ball(0, 3, 28, '#c98f5a', 0);
            p.ball(0, 0, 28, show ? (picked === i ? '#fff1b8' : '#fffaf0') : '#d9a86a', 4);
            if (show) {
              p.arc(0, 0, 22, 0, Math.PI * 2, a.side ? O : RED, 2);
              p.text(words[a.side]![a.rank]!, 0, 2, 31, a.side ? O : RED);
            } else p.star(0, 0, 13, '#e8bf86', 0);
          });
        }
        if (targets.includes(i)) a ? p.arc(x, y, 32, 0, Math.PI * 2, '#3f9e55', 5) : p.ball(x, y, 9, '#3f9e55', 0);
      });
      /* 被吃掉的棋 */
      for (const side of [0, 1]) taken.filter((a) => a.side === side).sort((a, b) => b.rank - a.rank).forEach((a, i) => {
        const [x, y] = [34 + i * 34, side ? 436 : 40];
        p.ball(x, y, 15, '#fffaf0', 2.5);
        p.text(words[side]![a.rank]!, x, y + 1, 17, side ? O : RED);
      });
    },
    down(at) {
      const [x, y] = [Math.floor((at.x - X) / C), Math.floor((at.y - Y) / C)];
      if (x < 0 || y < 0 || x >= rules.W || y >= rules.H) return;
      const i = y * rules.W + x;
      const a = s.board[i];
      if (a && !a.open) {
        go({ from: i, to: i });
        return kit.sound('pop');
      }
      const m = rules.walks(s).find((q) => q.from === picked && q.to === i);
      if (m) {
        go(m);
        return kit.sound('good');
      }
      picked = a?.open && a.side === s.mine && picked !== i ? i : -1;
      kit.sound('tap');
    },
  };
});
