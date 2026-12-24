import { O, c, el, ln, sh } from '../../art/draw';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

/** 蝦子，頭朝右 */
export const shrimp = sh('M30-6Q14-20-8-14Q-30-6-30 10L-40 18L-30 20L-34 28Q-18 22-16 10Q-8 2 6 6Q24 8 30-6Z', '#8fa6c9') + ln('M4-15Q-2-4 4 5M-10-13Q-10-2-6 5M-22-7Q-16 0-15 9', '#5f779c', 2.5) + ln('M28-8Q44-22 40-36M28-6Q50-14 52-26', '#c96a5a', 2.5) + c(20, -8, 3.4, O) + ln('M8 6L10 16M0 5L0 15M-7 7L-9 16', '#5f779c', 3) + el(12, -2, 4, 2.4, '#ff9fb0');
export default quick(rules, {
  art: { shrimp },
  status: (s) => `${heartText(s.hearts)}　剩 ${Math.ceil(s.time)} 秒，釣到 ${s.caught} 隻`,
  end: (s) => [s.hearts > 0 ? '收竿' : '線都斷了', `釣到 ${s.caught} 隻，拿到 ${s.score} 分。${s.caught > 7 ? '老闆說這桌不用再加時間了。' : '蝦子們正在開檢討會。'}`],
  draw(p, s, art, clock, input) {
    p.bg('#ffd9a8');
    p.box(-10, 80, 660, 420, 0, '#5fb3c9', 5);
    p.box(-10, 84, 660, 22, 0, '#8fd6e4', 0);
    for (let i = 0; i < 9; i++) p.line([(i * 90 + clock * 14) % 720 - 40, 118 + (i % 4) * 82, (i * 90 + clock * 14) % 720 - 8, 118 + (i % 4) * 82], '#ffffff50', 4);
    for (const q of s.list) {
      if (q === s.on) continue;
      art.shrimp(q.x, q.y, q.size, Math.sin(clock * 5 + q.y) * 0.06, q.vx < 0 ? -1 : 1);
      const tail = rules.tailOf(q);
      if (!s.on && Math.hypot(tail.x - s.x, tail.y - s.y) < 26) p.arc(tail.x, tail.y, 20, 0, 7, '#fff', 4);
    }
    const color = s.strain > 0.65 ? '#ff5d73' : s.strain > 0.3 ? '#ffd23f' : '#fff';
    p.line([s.x + 60, -6, s.x, 30], '#8a5a3c', 10);
    p.line([s.x, 30, s.x + (s.jerk > 0 ? Math.sin(clock * 50) * 4 : 0), s.y - 8], color, 3);
    p.arc(s.x - 5, s.y, 6, 0, Math.PI, O, 7);
    p.arc(s.x - 5, s.y, 6, 0, Math.PI, '#dfe6f0', 3);
    p.line([s.x + 1, s.y, s.x + 1, s.y - 9], O, 4);
    if (s.on) {
      const q = s.on;
      art.shrimp(q.x, q.y, q.size, s.jerk > 0 ? Math.sin(clock * 40) * 0.25 : 0, q.vx < 0 ? -1 : 1);
      p.box(s.x - 44, s.y - 40, 88, 13, 6, '#fff', 3);
      if (s.strain > 0.06) p.box(s.x - 42, s.y - 38, 84 * s.strain, 9, 4, color === '#fff' ? '#7ddc9a' : color, 0);
      p.label(s.jerk > 0 ? '停！別拉' : '慢慢往上', s.x, s.y - 60, 22, s.jerk > 0 ? '#e0304a' : O);
      if (Math.hypot(input.x - s.x, input.y - s.y) > 24) p.line([s.x, s.y, input.x, input.y], '#ffffff60', 3);
    }
    p.box(14, 14, 128, 54, 12, '#ff9fb8', 4);
    for (let i = 0; i < Math.min(4, s.caught); i++) art.shrimp(36 + i * 27, 44, 0.45, -0.4);
    p.label(`${s.caught} 隻`, 180, 42, 22);
  },
});
