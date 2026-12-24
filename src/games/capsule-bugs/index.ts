import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { steerTools } from '../../game-kit/stack';
import { tray } from '../../game-kit/tray';
import { BUG, CELL, HIGH, LEVELS, WIDE, bugs, cells, rules, type State } from './logic';

export const tall = true;
const colors = ['#ff7f96', '#ffd23f', '#6fc9f5'];
const dark = ['#e0506a', '#e0a41f', '#3f97cf'];
/** 半顆膠囊。link 是另一半的方向，那一邊畫成平的 */
const half = (p: Pen, x: number, y: number, color: number, link: number, size = CELL) => {
  const r = size / 2 - 1.5;
  const { ctx } = p;
  const round = [[r, r, r, r], [3, 3, r, r], [r, 3, 3, r], [r, r, 3, 3], [3, r, r, 3]][link]!;
  ctx.beginPath();
  ctx.roundRect(x - r, y - r, r * 2, r * 2, round);
  ctx.fillStyle = colors[color]!;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = O;
  ctx.stroke();
  p.oval(x - r * 0.35, y - r * 0.4, r * 0.28, r * 0.18, '#ffffffc0', 0);
};
const bug = (p: Pen, x: number, y: number, color: number, clock: number, k = 1) => p.at(x, y, () => {
  const w = Math.sin(clock * 7 + color * 2) * 2;
  p.line([-8, -8, -12, -14 + w], O, 2.5);
  p.line([8, -8, 12, -14 - w], O, 2.5);
  p.line([-9, 6, -14, 9 + w], O, 2.5);
  p.line([9, 6, 14, 9 - w], O, 2.5);
  p.oval(0, 0, 12, 11 + w * 0.3, dark[color]!, 2.5);
  p.ball(-4, -2, 3.6, '#fff', 0);
  p.ball(4, -2, 3.6, '#fff', 0);
  p.ball(-4, -1, 1.7, O, 0);
  p.ball(4, -1, 1.7, O, 0);
  p.line([-4, 5, -1, 4, 1, 6, 4, 5], O, 2);
}, k, w0(clock, color));
const w0 = (clock: number, color: number) => Math.sin(clock * 5 + color) * 0.08;
export default tray<State>(rules, {
  bg: '#8fd8c8',
  panel: '#c9efe4',
  tools: steerTools,
  info: (s) => [['第幾瓶', `${s.level + 1}／${LEVELS}`], ['蛀蟲', bugs(s)]],
  status: () => '四個同色連成一線就消掉',
  end: (s) => (s.won ? ['全部治好了', `八個瓶子都乾淨了，清掉 ${s.gone} 隻。`] : ['瓶子塞滿了', `清掉 ${s.gone} 隻蛀蟲，剩下的正在開慶功宴。`]),
  draw(p, s, _hand, clock) {
    for (let i = 0; i < 20; i++) p.ball(260 + ((i * 83) % 220), (i * 127) % 480, 4, '#ffffff50', 0);
    p.box(-8, -8, WIDE * CELL + 12, 494, 0, '#3f3a5f', 0);
    for (let i = 0; i < WIDE * HIGH; i++) if ((i + Math.floor(i / WIDE)) % 2) p.box((i % WIDE) * CELL, Math.floor(i / WIDE) * CELL, CELL, CELL, 0, '#474268', 0);
    s.stack.cells.forEach((c, i) => {
      if (c < 0) return;
      const [x, y] = [(i % WIDE) * CELL + 15, Math.floor(i / WIDE) * CELL + 15];
      if (s.popping.includes(i)) p.ball(x, y, 14 - s.wait * 36, '#fff', 2);
      else if (s.link[i] === BUG) bug(p, x, y, c, clock);
      else half(p, x, y, c, s.link[i]!);
    });
    if (s.mode === 'fall' && s.between <= 0) {
      let down = s.y;
      while (cells({ ...s, y: down + 1 }).every(([x, y]) => y < HIGH && (y < 0 || s.stack.cells[y * WIDE + x]! < 0))) down++;
      cells({ ...s, y: down }).forEach(([x, y]) => p.box(x * CELL + 3, y * CELL + 3, CELL - 6, CELL - 6, 9, '#ffffff30', 0));
      cells(s).forEach(([x, y], i) => half(p, x * CELL + 15, y * CELL + 15, s.now[i]!, s.flat ? (i ? 4 : 2) : i ? 3 : 1));
    }
    p.line([WIDE * CELL + 2, 0, WIDE * CELL + 2, 480], O, 4);
    p.box(276, 20, 170, 84, 18, '#fffdf8', 4);
    p.text('下一顆', 361, 40, 16);
    half(p, 341, 74, s.next[0], 2, 40);
    half(p, 380, 74, s.next[1], 4, 40);
    /* 放大鏡裡的蛀蟲，清掉一種就剩兩種在跳舞 */
    p.line([420, 340, 462, 430], O, 24);
    p.line([420, 340, 462, 430], '#d98a5a', 15);
    p.ball(361, 250, 104, '#e9fbff', 6);
    [0, 1, 2].forEach((c) => {
      const left = s.stack.cells.some((x, i) => x === c && s.link[i] === BUG);
      const a = clock * 0.7 + c * 2.1;
      const [x, y] = [361 + Math.cos(a) * 52, 250 + Math.sin(a) * 46];
      if (left) bug(p, x, y, c, clock * (s.popping.length ? 4 : 1), 2.3);
      else p.text('×', x, y, 34, dark[c]);
    });
    if (s.between > 0) p.box(20, 200, 200, 70, 20, '#fffdf8', 4), p.text(s.won ? '乾淨了！' : '塞滿了', 120, 236, 30);
  },
});
