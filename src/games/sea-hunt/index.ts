import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { tray } from '../../game-kit/tray';
import { C, N, X, Y, caught, left, rules, type Sea, type State } from './logic';

export const tall = true;
const colors = ['#ff9f6b', '#ffd23f', '#c9a0f5', '#7ddc9a', '#ff9fb8'];
/** 魚的身體跟著格子拉長 */
const fish = (p: Pen, cells: number[], color: string, sad: boolean) => {
  const [a, b] = [cells[0]!, cells.at(-1)!];
  const flat = b - a < N;
  const long = cells.length * C;
  const [x, y] = [X + ((a % N) + (b % N) + 1) * C / 2, Y + (Math.floor(a / N) + Math.floor(b / N) + 1) * C / 2];
  p.at(x, y, () => {
    p.poly([long / 2 - 20, 0, long / 2 - 4, -15, long / 2 - 4, 15], color, 3);
    p.oval(-6, 0, long / 2 - 12, 17, color, 3);
    p.arc(-long / 2 + 28, 0, 11, -1.1, 1.1, O, 2.5);
    p.ball(-long / 2 + 17, -4, 3, O, 0);
    if (sad) p.line([-long / 2 + 12, 7, -long / 2 + 19, 7], O, 2);
  }, 1, flat ? 0 : -Math.PI / 2);
};
const small = (p: Pen, sea: Sea, x: number, y: number) => sea.fish.forEach((f, i) => {
  const gone = caught(sea, f);
  f.forEach((_, k) => p.box(x + k * 12, y + i * 15, 11, 11, 3, gone ? '#d8ccd2' : colors[i]!, 2));
});
export default tray<State>(rules, {
  bg: '#8fd5f2',
  panel: '#d9f1fb',
  info: (s) => [['對方還有', `${left(s.foe)} 條`], ['你還有', `${left(s.me)} 條`]],
  status: (s) => (s.turn === 'me' ? '點一格丟下去，碰到魚可以再丟一次' : '換對方丟了'),
  end: (s) => (s.won ? ['全部抓到了', `丟了 ${s.shots} 次。魚說下次會躲好一點。`] : ['魚被抓光了', '對方的水桶很滿，你的水桶很空。']),
  extra(p, s) {
    p.text('對方', -38, -58, 17);
    small(p, s.foe, -68, -40);
    p.text('你', 40, -58, 17);
    small(p, s.me, 10, -40);
  },
  draw(p, s, hand, clock) {
    const mine = s.view === 'me';
    const sea = mine ? s.me : s.foe;
    p.label(mine ? '你的海' : '對方的海', 240, 30, 26);
    p.box(X - 8, Y - 8, N * C + 16, N * C + 16, 18, mine ? '#5bbf9f' : '#4fa8dc', 4);
    for (let i = 0; i < N * N; i++) p.box(X + (i % N) * C + 2, Y + Math.floor(i / N) * C + 2, C - 4, C - 4, 8, mine ? '#a5e6d0' : (i + Math.floor(i / N)) % 2 ? '#9fdcf7' : '#aee4fa', 0);
    sea.fish.forEach((f, i) => (mine || caught(sea, f) || s.over) && fish(p, f, colors[i]!, caught(sea, f)));
    for (const i of sea.shot) {
      const [x, y] = [X + ((i % N) + 0.5) * C, Y + (Math.floor(i / N) + 0.5) * C];
      if (sea.fish.some((f) => f.includes(i))) p.star(x, y, 13 + Math.sin(clock * 5 + i), '#ff5d73', 2.5);
      else p.arc(x, y, 9, 0, 7, '#fff', 4);
    }
    const [cx, cy] = [Math.floor((hand.x - X) / C), Math.floor((hand.y - Y) / C)];
    if (!mine && s.turn === 'me' && cx >= 0 && cy >= 0 && cx < N && cy < N) p.box(X + cx * C + 2, Y + cy * C + 2, C - 4, C - 4, 8, '#ffffff70', 3);
  },
});
