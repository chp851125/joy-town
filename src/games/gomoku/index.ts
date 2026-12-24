import { versusGame } from '../../game-kit/versus';
import * as rules from './logic';

const [X, Y, C] = [110, 30, 35];
export default versusGame('#a5df94', ({ kit, p }) => {
  let s = rules.create();
  let past: string[] = [];
  let level = 0;
  let count = 0;
  const spot = (i: number) => [X + (i % rules.SIZE) * C, Y + Math.floor(i / rules.SIZE) * C] as const;
  return {
    start(i) {
      level = i;
      s = rules.create();
      past = [];
      count = 0;
    },
    mine: () => s.turn === 1,
    reply: (i) => void rules.play(s, rules.think(s, i, Math.random)),
    result() {
      if (s.line.length) return s.turn === -1 ? { score: Math.max(20, 200 - count * 2) + level * 100, title: '五子連線', text: '五顆麻糬手牽手，非常和諧。' } : { score: count, title: '被連成五顆了', text: '對面排得比較整齊。' };
      return rules.isFull(s) ? { score: 50, title: '下滿了，平手', text: '棋盤說它撐不下了。' } : undefined;
    },
    hud: () => [count, s.turn === 1 ? '輪到你（白色），連成五顆就贏' : '電腦思考中'],
    undo() {
      const back = past.pop();
      if (back) {
        s = JSON.parse(back) as rules.State;
        count--;
      }
      return Boolean(back);
    },
    draw(clock) {
      const end = (rules.SIZE - 1) * C;
      p.box(X - 24, Y - 24, end + 48, end + 48, 16, '#ffd9a0', 4);
      for (let i = 0; i < rules.SIZE; i++) {
        p.line([X, Y + i * C, X + end, Y + i * C], '#c98f74', 2);
        p.line([X + i * C, Y, X + i * C, Y + end], '#c98f74', 2);
      }
      s.board.forEach((x, i) => {
        if (!x) return;
        const [cx, cy] = spot(i);
        const hop = s.line.includes(i) ? Math.abs(Math.sin(clock * 6)) * 5 : 0;
        p.ball(cx, cy - hop, 15, x > 0 ? '#fffdf8' : '#6b5570');
        if (x > 0) p.face(cx, cy - hop - 2, 0.55, 'flat');
        if (i === s.last) p.ball(cx, cy - hop - 20, 3.5, '#ff6f86', 0);
      });
    },
    down(at) {
      const [x, y] = [Math.round((at.x - X) / C), Math.round((at.y - Y) / C)];
      if (x < 0 || y < 0 || x >= rules.SIZE || y >= rules.SIZE) return;
      const now = JSON.stringify(s);
      if (!rules.play(s, y * rules.SIZE + x)) return kit.sound('bad');
      past.push(now);
      count++;
      kit.sound('tap');
    },
  };
});
