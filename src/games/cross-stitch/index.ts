import { tray } from '../../game-kit/tray';
import { CELL, LEFT, SIZE, pattern, remain, rules, want, type State } from './logic';

export const tall = true;
export default tray<State>(rules, {
  bg: '#f3e6d8',
  panel: '#e3cdb8',
  tools: (s) => pattern(s).colors.map((color, i) => ({
    label: remain(s, i) ? `剩 ${remain(s, i)}` : '完成',
    on: s.tool === i,
    off: !remain(s, i),
    icon: (p) => {
      p.box(-15, -17, 30, 6, 3, '#d98a5a', 2.5);
      p.box(-15, 11, 30, 6, 3, '#d98a5a', 2.5);
      p.box(-12, -12, 24, 24, 5, color, 2.5);
      p.label(i + 1, 0, 1, 17);
    },
  })),
  info: (s) => [['圖案', pattern(s).name], ['第幾張', `${s.at + 1}／${s.order.length}`]],
  status: (s) => (s.rest > 0 ? '完成了，好可愛' : `繡 ${s.tool + 1} 號的格子，按住可以一路繡過去`),
  end: () => ['繡完兩張了', '背面的線頭沒有人看到。只要不翻過來，它就是完美的。'],
  draw(p, s, hand) {
    const { ctx } = p;
    p.box(LEFT - 8, LEFT - 8, SIZE * CELL + 16, SIZE * CELL + 16, 10, '#d98a5a', 4);
    ctx.fillStyle = '#fffaf2';
    ctx.fillRect(LEFT, LEFT, SIZE * CELL, SIZE * CELL);
    const { colors } = pattern(s);
    for (let i = 0; i < SIZE * SIZE; i++) {
      const [x, y, w] = [LEFT + (i % SIZE) * CELL, LEFT + Math.floor(i / SIZE) * CELL, want(s, i)];
      if (s.done[i]) {
        /* 完成後十字會連成一整片 */
        ctx.fillStyle = colors[w]! + (s.rest > 0 ? 'ff' : '90');
        ctx.fillRect(x, y, CELL, CELL);
        p.line([x + 4, y + 4, x + CELL - 4, y + CELL - 4], '#5b3a4830', 9);
        p.line([x + 4, y + 4, x + CELL - 4, y + CELL - 4], colors[w], 7);
        p.line([x + CELL - 4, y + 4, x + 4, y + CELL - 4], '#5b3a4830', 9);
        p.line([x + CELL - 4, y + 4, x + 4, y + CELL - 4], colors[w], 7);
        continue;
      }
      if (w === s.tool) {
        ctx.fillStyle = '#ffe9a8';
        ctx.fillRect(x, y, CELL, CELL);
      }
      p.text(w + 1, x + CELL / 2, y + CELL / 2 + 1, w === s.tool ? 17 : 13, w === s.tool ? '#5b3a48' : '#c9b5a5');
    }
    if (s.rest <= 0) {
      ctx.strokeStyle = '#d9c4b0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i <= SIZE; i++) ctx.moveTo(LEFT + i * CELL, LEFT), ctx.lineTo(LEFT + i * CELL, LEFT + SIZE * CELL), ctx.moveTo(LEFT, LEFT + i * CELL), ctx.lineTo(LEFT + SIZE * CELL, LEFT + i * CELL);
      ctx.stroke();
      p.line([hand.x, hand.y, hand.x + 30, hand.y + 38], undefined, 8);
      p.line([hand.x, hand.y, hand.x + 30, hand.y + 38], '#e6e9f5', 4);
      p.line([hand.x + 26, hand.y + 33, hand.x + 50, hand.y + 30, hand.x + 60, hand.y + 60], colors[s.tool], 4);
    }
  },
});
