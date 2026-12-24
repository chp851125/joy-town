import { person } from '../../art/props';
import { O } from '../../art/draw';
import { quick } from '../../game-kit/quick';
import * as rules from './logic';

const { GRID } = rules;
export default quick(rules, {
  art: { me: person('aim', '#3f5a9b') },
  status: (s) => `剩 ${s.balls} 顆球，連成 ${s.made} 條線`,
  end: (s) => [s.open.every(Boolean) ? '九格全清！' : '球投完了', `打掉 ${s.open.filter(Boolean).length} 格，連成 ${s.made} 條線。${s.made > 4 ? '老闆默默把獎品往後收。' : '手臂有點痠，但值得。'}`],
  draw(p, s, art, clock, input) {
    p.bg('#2f6f58');
    for (let i = 0; i < 11; i++) p.line([i * 64, 0, i * 64, 400], '#ffffff14', 2);
    for (let i = 0; i < 7; i++) p.line([0, i * 64, 640, i * 64], '#ffffff14', 2);
    p.box(-10, 392, 660, 100, 0, '#c98f5a');
    p.box(GRID.x - 20, GRID.y - 20, GRID.c * 3 + 40, GRID.c * 3 + 40, 18, '#8a5a3c', 5);
    p.box(GRID.x - 4, 356, 22, 50, 4, '#8a5a3c', 4);
    p.box(GRID.x + GRID.c * 3 - 18, 356, 22, 50, 4, '#8a5a3c', 4);
    s.open.forEach((open, i) => {
      const { x, y } = rules.cell(i);
      const win = open && rules.lines.some((l) => l.includes(i) && l.every((q) => s.open[q]));
      p.box(x - 42, y - 42, 84, 84, 10, open ? (win ? '#ffd23f' : '#4a3a34') : '#fffdf8', 4);
      if (win) p.star(x, y, 22, '#fff', 3);
      else if (!open) p.text(i + 1, x, y + 2, 46, ['#ff6f86', '#4a90d9', '#4faf6a'][i % 3]);
    });
    if (!s.fly && s.balls > 0) {
      const r = s.aim ? rules.spread(s) : 46;
      p.arc(input.x, s.y, r + 4, 0, 7, O, 6);
      p.arc(input.x, s.y, r + 4, 0, 7, s.aim && r < 42 ? '#7ddc9a' : '#ffd23f', 3);
      p.line([input.x - 8, s.y, input.x + 8, s.y], '#ff5d73', 3);
      p.line([input.x, s.y - 8, input.x, s.y + 8], '#ff5d73', 3);
    }
    art.me(320, 440, 1.35, s.aim ? Math.sin(clock * 8) * 0.05 : 0);
    if (s.fly) {
      const { t, x, y, fx } = s.fly;
      p.ball(fx + (x - fx) * t, 400 + (y - 400) * t - Math.sin(t * Math.PI) * 60, 22 - t * 10, '#fff');
      p.arc(fx + (x - fx) * t, 400 + (y - 400) * t - Math.sin(t * Math.PI) * 60, 12 - t * 5, clock * 20, clock * 20 + 1.5, '#ff5d73', 2.5);
    }
    for (let i = 0; i < s.balls; i++) p.ball(28 + (i % 6) * 27, 430 + Math.floor(i / 6) * 28, 11, '#fff', 3);
    p.label('按住瞄準，圈最小時放開', 520, 436, 17);
    p.label(`${s.streak > 1 ? `連中 ${s.streak} 球` : ''}`, 550, 60, 22, '#c2410c');
  },
});
