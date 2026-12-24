import { guests } from '../../art/guests';
import { O } from '../../art/draw';
import { versusGame } from '../../game-kit/versus';
import * as rules from './logic';

const { N, HS } = rules;
const [X, Y, C] = [130, 60, 76];
const spot = (e: number) => {
  const flat = e < HS;
  const [x, y] = flat ? [e % N, Math.floor(e / N)] : [(e - HS) % (N + 1), Math.floor((e - HS) / (N + 1))];
  return { x1: X + x * C, y1: Y + y * C, x2: X + (x + (flat ? 1 : 0)) * C, y2: Y + (y + (flat ? 0 : 1)) * C };
};
export default versusGame('#ffe3b8', async ({ kit, p }) => {
  const [cat, frog] = await Promise.all([kit.sprite(guests[0]!, 46, 1), kit.sprite(guests[3]!, 46, 1)]);
  let s = rules.create();
  let level = 0;
  return {
    start(i) {
      level = i;
      s = rules.create();
    },
    mine: () => s.turn === 1,
    reply: (i) => void rules.play(s, rules.think(s, i, Math.random)),
    result() {
      if (!rules.isOver(s)) return;
      const [me, foe] = [rules.count(s, 1), rules.count(s, -1)];
      return me > foe ? { score: me * 10 + level * 100, title: `${me} 比 ${foe}，你贏了`, text: '貓的地比較大，但牠只睡其中一格。' } : { score: me * 5, title: `${me} 比 ${foe}，輸了`, text: '青蛙把地都圍走了，準備挖池塘。' };
    },
    hud: () => [rules.count(s, 1) * 10, s.turn === 1 ? '輪到你，畫一條邊；圍好一格可以再畫一次' : '電腦思考中'],
    draw(clock) {
      p.box(X - 40, Y - 40, N * C + 80, N * C + 80, 24, '#fffdf8', 4);
      s.boxes.forEach((b, i) => {
        if (!b) return;
        const [x, y] = [X + (i % N) * C, Y + Math.floor(i / N) * C];
        p.box(x + 5, y + 5, C - 10, C - 10, 10, b > 0 ? '#ffe0b8' : '#d5efc8', 0);
        (b > 0 ? cat : frog)(x + C / 2, y + C / 2 + 5 + Math.sin(clock * 3 + i) * 1.5, 0.68);
      });
      s.edges.forEach((e, i) => {
        const { x1, y1, x2, y2 } = spot(i);
        if (!e) return p.line([x1, y1, x2, y2], '#eadfd6', 4);
        p.line([x1, y1, x2, y2], O, 12);
        p.line([x1, y1, x2, y2], i === s.last ? '#ffd23f' : e > 0 ? '#ffb35c' : '#8fd07a', 7);
      });
      for (let i = 0; i < 36; i++) p.ball(X + (i % 6) * C, Y + Math.floor(i / 6) * C, 7, '#fff', 3);
    },
    down(at) {
      let [best, near] = [-1, 26];
      for (let e = 0; e < rules.EDGES; e++) {
        const { x1, y1, x2, y2 } = spot(e);
        const d = Math.hypot(at.x - (x1 + x2) / 2, at.y - (y1 + y2) / 2);
        const along = x1 === x2 ? Math.abs(at.x - x1) : Math.abs(at.y - y1);
        const v = d > C * 0.6 ? 99 : along;
        if (v < near) [best, near] = [e, v];
      }
      if (best < 0) return;
      const n = rules.play(s, best);
      kit.sound(n < 0 ? 'bad' : n ? 'good' : 'tap');
    },
  };
});
