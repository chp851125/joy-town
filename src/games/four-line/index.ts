import { versusGame } from '../../game-kit/versus';
import * as rules from './logic';

const [X, Y, C] = [84, 74, 64];
export default versusGame('#bfe3ff', ({ kit, p }) => {
  let s = rules.create();
  let past: string[] = [];
  let [level, count, drop, over] = [0, 0, 0, 3];
  const chip = (x: number, y: number, who: number) => {
    p.ball(x, y, 25, who > 0 ? '#ffd23f' : '#ff7f96', 3);
    p.face(x, y - 2, 0.95, who > 0 ? 'smile' : 'flat');
  };
  return {
    start(i) {
      level = i;
      s = rules.create();
      past = [];
      count = drop = 0;
    },
    mine: () => s.turn === 1,
    reply(i) {
      rules.play(s, rules.think(s, i, Math.random));
      drop = 1;
    },
    result() {
      if (s.line.length) return s.turn === -1 ? { score: Math.max(20, 120 - count * 3) + level * 100, title: '四顆排好了', text: '布丁們站成一排，等著拍照。' } : { score: count, title: '被連成四顆', text: '草莓那一排站得比較齊。' };
      return rules.isFull(s) ? { score: 40, title: '塞滿了，平手', text: '架子上再也放不下任何一顆。' } : undefined;
    },
    hud: () => [count, s.turn === 1 ? '輪到你，點一欄丟下去' : '電腦思考中'],
    undo() {
      const back = past.pop();
      if (back) {
        s = JSON.parse(back) as rules.State;
        count--;
      }
      return Boolean(back);
    },
    draw(clock) {
      drop = Math.max(0, drop - 0.05);
      if (s.turn === 1 && !s.line.length) p.at(X + over * C + 32, 38 + Math.sin(clock * 4) * 3, () => chip(0, 0, 1), 0.9);
      p.box(X - 8, Y - 8, C * 7 + 16, C * 6 + 16, 22, '#5b8fd9', 4);
      for (let i = 0; i < 42; i++) {
        const [x, y] = [X + (i % 7) * C + 32, Y + Math.floor(i / 7) * C + 32];
        p.ball(x, y, 26, '#dff1ff', 3);
        if (!s.board[i]) continue;
        const hop = s.line.includes(i) ? Math.abs(Math.sin(clock * 6)) * 6 : 0;
        const fall = i === s.last ? drop * drop * (y - 40) : 0;
        chip(x, y - hop - fall, s.board[i]!);
      }
    },
    down(at) {
      const x = Math.floor((at.x - X) / C);
      if (x < 0 || x > 6) return;
      over = x;
      const now = JSON.stringify(s);
      if (!rules.play(s, x)) return kit.sound('bad');
      past.push(now);
      count++;
      drop = 1;
      kit.sound('tap');
    },
  };
});
