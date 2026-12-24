import { mochi, mochiFlat } from '../../art/characters';
import { fish } from '../../art/props';
import { O } from '../../art/draw';
import { quick } from '../../game-kit/quick';
import * as rules from './logic';

export default quick(rules, {
  art: { me: mochi(), flat: mochiFlat(), fish: fish(0, 0, 1.2, '#ff9a4a') },
  status: (s) => `第 ${Math.min(rules.ROUNDS, s.round + 1)}／${rules.ROUNDS} 跳，高度 ${Math.round(s.height)} 公尺`,
  end: (s) => ['跳完五次了', `五次加起來 ${s.score} 分。${s.score > 380 ? '麻糬連瀏海都沒濕，因為沒有。' : s.score > 200 ? '繩子說它也很緊張。' : '這比較像跳水。'}`],
  draw(p, s, art, clock) {
    /* 一公尺 12 像素，鏡頭跟著麻糬 */
    const M = 12;
    const camera = Math.max(0, s.y * M - 130);
    const at = (metres: number) => 120 + metres * M - camera;
    p.bg('#bdeaff');
    for (let i = 0; i < 40; i++) {
      const y = at(i * 9);
      if (y < -90 || y > 560) continue;
      p.box(-14, y, 94 + (i % 3) * 16, 100, 18, i % 2 ? '#d9a878' : '#c9966a', 3);
      p.box(560 - (i % 2) * 18, y + 30, 120, 100, 18, i % 2 ? '#c9966a' : '#d9a878', 3);
    }
    const water = at(s.height) + 34;
    if (water < 560) {
      p.box(-10, water, 660, 700, 0, '#4fb0e0', 4);
      for (let i = 0; i < 7; i++) p.line([i * 100 + Math.sin(clock * 3 + i) * 8, water + 20 + (i % 3) * 18, i * 100 + 40 + Math.sin(clock * 3 + i) * 8, water + 20 + (i % 3) * 18], '#fff', 4);
      art.fish(420 + Math.sin(clock) * 60, water + 60, 1);
    }
    if (at(0) > -80) {
      p.box(-10, at(0) + 34, 300, 26, 6, '#8a5f6e', 4);
      p.box(268, at(0) - 60, 14, 100, 5, '#8a5f6e', 4);
    }
    const [x, y] = [s.mode === 'ready' ? 210 : 330, at(s.y)];
    const pull = s.mode === 'fall' && s.pulled && s.v > 0;
    if (s.mode !== 'ready') p.line([274, at(0) - 40, x, y - 24], pull ? '#ff5d73' : O, 5);
    const wet = s.mode === 'rest' && s.marks.at(-1) === 0;
    if (wet) art.flat(x, water, 1.2);
    else art.me(x, y, 1.2, s.mode === 'fall' ? Math.sin(clock * 9) * 0.12 : 0, 1, 1 + Math.min(0.25, s.v / 200));
    if (s.mode === 'fall') p.label(`離水面 ${Math.max(0, s.height - s.y).toFixed(0)} 公尺`, 470, 60, 26, s.height - s.y < 30 ? '#ff5d73' : O);
    if (s.mode === 'ready') p.label('按一下跳，再按住減速', 330, 420, 26);
    s.marks.forEach((m, i) => {
      p.box(18 + i * 62, 14, 56, 32, 10, '#fff', 3);
      p.text(m, 46 + i * 62, 31, 20);
    });
  },
});
