import { tray } from '../../game-kit/tray';
import { LEVELS, region, rules, type State } from './logic';

export const tall = true;
const colors = ['#ff7f96', '#ffd23f', '#7ddc9a', '#6fc9f5', '#c9a0f5', '#ffa95c'];
const names = ['草莓', '布丁', '抹茶', '蘇打', '芋頭', '橘子'];
export default tray<State>(rules, {
  bg: '#fff0e0',
  panel: '#e3dcf7',
  info: (s) => [['第幾桶', `${s.level + 1}／${LEVELS.length}`], ['還剩', `${s.left} 步`]],
  tools: (s) => colors.map((c, i) => ({ label: names[i]!, on: s.board[0] === i, icon: (p) => p.ball(0, 0, 15, c, 3) })),
  status: () => '從左上角開始，選一個顏色把旁邊的吃進來',
  end: (s) => [s.won ? '全部染成同一色' : '步數用完了', s.won ? '五桶都染好了，沒有人記得原本是什麼顏色。' : `染到第 ${s.level + 1} 桶，剩下的當作有設計感。`],
  draw(p, s, _hand, clock) {
    const { n } = LEVELS[s.level]!;
    const c = 448 / n;
    const mine = region(s.board, n);
    p.box(8, 8, 464, 464, 18, '#8a6f86', 4);
    s.board.forEach((k, i) => {
      const grow = mine.has(i) ? 0.6 : -1.5;
      p.box(16 + (i % n) * c - grow, 16 + Math.floor(i / n) * c - grow, c + grow * 2, c + grow * 2, mine.has(i) ? 0 : 6, colors[k]!, 0);
    });
    p.face(16 + c / 2, 14 + c / 2 + Math.sin(clock * 3), c / 36, s.left < 4 ? 'wow' : 'smile');
  },
});
