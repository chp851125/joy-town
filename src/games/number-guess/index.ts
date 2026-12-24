import { O } from '../../art/draw';
import { tray } from '../../game-kit/tray';
import { chances, keys, memoAt, rules, type State } from './logic';

export const tall = true;
export default tray<State>(rules, {
  bg: '#f7dcb0',
  panel: '#cfe3ff',
  info: (s) => [['第幾題', `${s.round + 1}／${chances.length}`], ['還能猜', chances[s.round]! - s.list.length]],
  tools: (s) => [
    ...keys.map((d) => ({ label: String(d), off: s.typing.includes(d) || s.typing.length >= 4 || s.wait > 0 })),
    { label: '刪除', off: !s.typing.length },
    { label: '送出', on: s.typing.length === 4, off: s.typing.length < 4 },
  ],
  status: () => 'A 是數字和位置都對，B 是數字對但位置不對',
  end: (s) => (s.won ? ['讀心術', `五題全中，平均 ${(s.used.reduce((a, b) => a + b, 0) / s.used.length).toFixed(1)} 次就猜到。`] : ['差一點點', `猜中 ${s.used.length} 題。這題的答案是 ${s.answer.join('')}。`]),
  draw(p, s, _hand, clock) {
    /* 左邊的筆記本 */
    p.box(14, 14, 284, 452, 16, '#fffdf8', 4);
    p.line([50, 16, 50, 464], '#ffb3c0', 3);
    const rows = chances[s.round]!;
    const high = 440 / Math.max(rows, 8);
    for (let i = 0; i < rows; i++) {
      const y = 20 + high * (i + 0.5);
      if (i) p.line([18, y - high / 2, 294, y - high / 2], '#cfe3f2', 2);
      p.text(i + 1, 33, y, 16, '#b09aa8');
      const g = s.list[i];
      const now = i === s.list.length && s.wait <= 0;
      for (let k = 0; k < 4; k++) {
        const x = 78 + k * 34;
        const d = g ? g.digits[k] : now ? s.typing[k] : undefined;
        if (now) p.box(x - 15, y - 17, 30, 34, 7, k === s.typing.length ? '#ffe9a8' : '#fff', 2.5);
        if (d !== undefined) p.text(d, x, y + 1, 25);
        else if (now && k === s.typing.length && Math.sin(clock * 6) > 0) p.line([x, y - 9, x, y + 9], O, 2.5);
      }
      if (!g) continue;
      p.text(`${g.a}A`, 224, y + 1, 22, '#d9506a');
      p.text(`${g.b}B`, 264, y + 1, 22, '#4a86c9');
    }
    /* 右邊的筆記，點一下換記號 */
    p.box(306, 14, 164, 452, 16, '#ffe9c9', 4);
    p.text('筆記', 388, 44, 24);
    for (let d = 0; d < 10; d++) {
      const { x, y, w, h } = memoAt(d);
      const m = s.memo[d]!;
      p.box(x, y, w, h, 11, m === 1 ? '#e0d8dc' : m === 2 ? '#c9f0d0' : '#fff', 3);
      p.text(d, x + w / 2, y + h / 2 + 1, 27, m === 1 ? '#a89aa2' : O);
      if (m === 1) p.line([x + 15, y + 12, x + w - 15, y + h - 12], '#ff6f86', 5), p.line([x + w - 15, y + 12, x + 15, y + h - 12], '#ff6f86', 5);
      if (m === 2) p.arc(x + w / 2, y + h / 2, 22, 0, 6.3, '#3f9f5f', 4.5);
    }
    p.text('點一下：不要、要、清掉', 388, 410, 13, '#8a6f60');
    p.text('只是給自己記的', 388, 434, 13, '#8a6f60');
  },
});
