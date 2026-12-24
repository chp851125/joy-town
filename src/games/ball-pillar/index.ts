import { O } from '../../art/draw';
import { candy, type Pen } from '../../game-kit/pen';
import { steerTools } from '../../game-kit/stack';
import { tray } from '../../game-kit/tray';
import { CELL, HIGH, RAINBOW, WIDE, level, rules, type State } from './logic';

export const tall = true;
const colors = [candy[0]!, candy[1]!, candy[2]!, candy[3]!, candy[4]!, candy[5]!];
const [LEFT, TOP] = [18, 6];
const dango = (p: Pen, x: number, y: number, r: number, color: number, clock: number, flash = false) => {
  p.ball(x, y, r, flash ? '#fff' : color === RAINBOW ? colors[Math.floor(clock * 9) % 6]! : colors[color]!, 3);
  if (flash) return;
  p.oval(x - r * 0.35, y - r * 0.4, r * 0.26, r * 0.15, '#ffffffc0', 0, -0.5);
  /* 每種顏色的花紋也不一樣，不用只靠顏色分 */
  if (color === 1) p.line([x - 6, y + 4, x, y + 8, x + 6, y + 4], '#b5780f', 2.5);
  else if (color === 2) p.ball(x, y + 3, 4, '#3f9a54', 0);
  else if (color === 3) p.line([x - 6, y + 3, x + 6, y + 3], '#2f7fb5', 3);
  else if (color === 4) p.star(x, y + 3, 7, '#8a5fc0', 0);
  else if (color === 5) p.line([x - 4, y - 1, x + 4, y + 7], '#b55f1f', 3), p.line([x + 4, y - 1, x - 4, y + 7], '#b55f1f', 3);
  else if (color === RAINBOW) p.star(x, y, 9, '#fff', 0);
  else p.ball(x - 4, y + 3, 2, O, 0), p.ball(x + 4, y + 3, 2, O, 0);
};
export default tray<State>(rules, {
  bg: '#ffd9a8',
  panel: '#ffe9c9',
  tools: steerTools,
  info: (s) => [['等級', level(s) + 1], ['吃掉', s.eaten], ['最多', `${s.best} 連`]],
  status: (s) => (s.now[0] === RAINBOW ? '七彩丸子！落在誰上面就吃光那一色' : '直的、橫的、斜的，三顆同色就吃掉'),
  end: (s) => ['丸子滿出來了', `吃了 ${s.eaten} 顆，最多 ${s.best} 連。晚餐可以不用煮了。`],
  draw(p, s, _hand, clock) {
    for (let i = 0; i < 7; i++) p.line([250, 40 + i * 70, 480, 40 + i * 70], '#f7c98f', 6);
    p.box(LEFT - 8, -10, WIDE * CELL + 16, HIGH * CELL + TOP + 18, 14, '#6b4a3a', 5);
    p.box(LEFT, -10, WIDE * CELL, HIGH * CELL + TOP + 10, 6, '#fff3dc', 0);
    for (let x = 1; x < WIDE; x += 2) p.box(LEFT + x * CELL, 0, CELL, HIGH * CELL + TOP, 0, '#fdeacb', 0);
    const spot = (x: number, y: number) => [LEFT + x * CELL + 18, TOP + y * CELL + 18] as const;
    s.stack.cells.forEach((c, i) => {
      if (c < 0) return;
      const [x, y] = spot(i % WIDE, Math.floor(i / WIDE) - s.stack.lift[i]!);
      const flash = s.mode === 'pop' && s.popping.includes(i);
      dango(p, x, y, flash ? 17 - s.wait * 30 : 16.5, c, clock, flash);
    });
    if (s.mode === 'fall') {
      const [x, y] = spot(s.x, s.y);
      p.line([x, y - CELL * 2 - 26, x, y + 24], O, 7);
      p.line([x, y - CELL * 2 - 26, x, y + 24], '#e8c08a', 3);
      s.now.forEach((c, i) => dango(p, x, y - (2 - i) * CELL, 16.5, c, clock));
    }
    /* 盤子上放著下一串 */
    p.oval(360, 330, 96, 30, '#fff', 5);
    p.oval(360, 326, 74, 20, '#ffe3e9', 0);
    p.at(360, 214, () => {
      p.line([0, -112, 0, 108], O, 11);
      p.line([0, -112, 0, 108], '#e8c08a', 5);
      s.next.forEach((c, i) => p.at(0, (i - 1) * 60, () => dango(p, 0, 0, 17, c, clock), 1.75));
    });
    p.label('下一串', 360, 66, 22);
    if (s.combo > 1) p.label(`${s.combo} 連！`, 360, 410, 40, '#e0506a');
  },
});
