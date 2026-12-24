import { O } from '../../art/draw';
import { tray } from '../../game-kit/tray';
import { CELL, done, GAMES, LEFT, lines, N, NEED, rules, TOP, type State } from './logic';

export const tall = true;
export default tray<State>(rules, {
  bg: '#f6e3b4',
  panel: '#e3f0ff',
  info: (s) => [['第', `${s.game + 1}／${GAMES} 局`], ['你', `${done(s.mine, s.called).length} 線`], ['貓', `${done(s.cat, s.called).length} 線`]],
  tools: (s) => [{ label: '重新排', off: s.called.length > 0 }],
  extra(p, s) {
    /* 貓的卡：只看得到圈在哪裡，局末才翻開 */
    p.label('貓的卡', 0, -66, 17);
    const c = 25;
    s.cat.forEach((n, i) => {
      const [x, y] = [(i % N) * c - 62, Math.floor(i / N) * c - 52];
      const on = s.called.includes(n);
      p.box(x, y, c, c, 0, on ? '#ffd0a0' : '#fff', 2);
      if (on || s.result) p.text(n, x + c / 2, y + c / 2 + 1, 14, on ? O : '#b9a4ae');
    });
  },
  status: (s) => (s.result ? '這局結束' : s.turn ? '輪到貓喊' : `輪到你，點一個數字，先連滿 ${NEED} 線`),
  end: (s) => [s.wins[0] > s.wins[1] ? '賓果王' : s.wins[0] === s.wins[1] ? '平手' : '貓今天手氣好', `你贏 ${s.wins[0]} 局，貓贏 ${s.wins[1]} 局。${s.wins[0] > s.wins[1] ? '獎品是再玩一次。' : '貓把課本收走了。'}`],
  draw(p, s, hand) {
    p.box(12, 10, 456, 462, 12, '#fffdf4', 4);
    for (let i = 0; i < 9; i++) p.ball(44 + i * 49, 22, 6, '#f6e3b4', 2.5);
    const full = done(s.mine, s.called);
    s.mine.forEach((n, i) => {
      const [x, y] = [LEFT + (i % N) * CELL, TOP + Math.floor(i / N) * CELL];
      const on = s.called.includes(n);
      const over = !on && !s.turn && !s.wait && hand.x > x && hand.x < x + CELL && hand.y > y && hand.y < y + CELL;
      p.box(x, y, CELL, CELL, 0, full.some((l) => l.includes(i)) ? '#ffeaa0' : over ? '#eaf5ff' : '#fff', 3);
      p.text(n, x + CELL / 2, y + CELL / 2 + 2, 38, on ? '#8a6f86' : O);
      if (!on) return;
      const last = n === s.called.at(-1);
      p.oval(x + CELL / 2, y + CELL / 2, 34, 30, '', 0);
      p.ctx.lineWidth = last ? 6 : 4;
      p.ctx.strokeStyle = last ? '#ff5d73' : '#ff9aa8';
      p.ctx.stroke();
    });
    for (const l of lines) if (full.includes(l)) {
      const mid = (i: number) => [LEFT + ((i % N) + 0.5) * CELL, TOP + (Math.floor(i / N) + 0.5) * CELL];
      p.line([...mid(l[0]!), ...mid(l[N - 1]!)], '#e8304a90', 7);
    }
  },
});
