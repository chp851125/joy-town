import { O } from '../../art/draw';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

export default quick(rules, {
  status: (s) => `${heartText(s.hearts)}　第 ${s.nail}／${rules.NAILS} 根，敲了 ${s.hits}／${rules.HITS} 下`,
  end: (s) => [s.hearts > 0 ? '十根都敲完了' : '鎚子要休息了', `敲到第 ${s.nail} 根，拿到 ${s.score} 分。${s.score > 300 ? '老闆請你順便修一下攤子。' : '木頭說它沒什麼感覺。'}`],
  draw(p, s, _art, clock) {
    p.bg('#3f4a86');
    for (let i = 0; i < 9; i++) p.ball(36 + i * 71, 34 + (i % 2) * 10, 11, i % 2 ? '#ff7f96' : '#ffd23f');
    p.line([0, 16, 160, 26, 320, 16, 480, 26, 640, 16], '#ffffff70', 3);
    p.box(-10, 330, 660, 170, 0, '#ff8a7a');
    for (let i = 0; i < 6; i++) p.box(i * 116 - 20, 330, 58, 170, 0, '#ffb09f', 0);
    /* 木樁 */
    p.box(170, 300, 260, 130, 18, '#b57a42', 5);
    p.oval(300, 302, 130, 34, '#e8b06e', 5);
    p.oval(300, 302, 84, 21, '', 2.5);
    p.oval(300, 302, 40, 10, '', 2.5);
    const shake = s.swing > 0.12 ? Math.sin(clock * 90) * 3 : 0;
    const top = 296 - 96 * (1 - s.deep);
    p.poly([293 + shake, 302, 293 + shake, top, 307 + shake, top, 307 + shake, 302], '#c9d2e0', 4);
    p.oval(300 + shake, top, 22, 8, '#e6ebf3', 4);
    if (s.deep > 0.98) p.star(300, 270, 22 + Math.sin(clock * 12) * 4);
    /* 鎚子 */
    const angle = s.up ? -0.85 - Math.sin(clock * 5) * 0.05 : s.swing > 0 ? 0 : -0.35;
    p.at(470, top - 26, () => {
      p.line([0, 0, -150, 0], O, 22);
      p.line([0, 0, -150, 0], '#ffd23f', 13);
      p.box(-206, -40, 66, 80, 12, '#7f8bb0', 5);
      p.box(-212, 22, 78, 20, 8, '#a9b7cb', 4);
    }, 1, -angle);
    /* 力道條 */
    p.box(556, 74, 50, 340, 20, '#fff', 5);
    const y = (v: number) => 406 - v * 324;
    const w = rules.width(s);
    p.box(562, y(Math.min(1, s.zone + w * 2.4)), 38, y(s.zone - w * 2.4) - y(Math.min(1, s.zone + w * 2.4)), 8, '#bfeecb', 0);
    p.box(562, y(Math.min(1, s.zone + w)), 38, y(s.zone - w) - y(Math.min(1, s.zone + w)), 6, '#4fc07a', 0);
    p.poly([552, y(s.power), 530, y(s.power) - 13, 530, y(s.power) + 13], '#ff5d73', 4);
    p.line([558, y(s.power), 604, y(s.power)], '#ff5d73', 5);
    p.label(s.up ? '看準綠色放開' : '按住舉起鎚子', 300, 456, 24);
    for (let i = 0; i < rules.HITS; i++) p.ball(50, 200 + i * 40, 13, i < s.hits ? '#8a80b0' : '#ffd23f', 4);
  },
});
