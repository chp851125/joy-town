import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { tray } from '../../game-kit/tray';
import { GROUND, ME, rules, speed, type State } from './logic';

export const tall = true;
const rabbit = (p: Pen, s: State) => {
  const t = s.way / 17;
  const air = s.y > 0;
  const down = s.duck > 0 && !air;
  /* 腳底是原點 */
  const legs = air ? [[-20, -6], [-8, -4], [12, -8], [20, -10]] : [0, 1.4, 3.1, 4.5].map((q, i) => [[-16, -8, 10, 18][i]! + Math.cos(t + q) * 9, Math.max(-9, -Math.sin(t + q) * 9) - 1]);
  const top = down ? -20 : -28;
  legs.forEach(([x, y], i) => { p.line([i < 2 ? -10 : 12, top + 6, x!, Math.min(0, y!)], O, 11); p.line([i < 2 ? -10 : 12, top + 6, x!, Math.min(0, y!)], '#fff', 5.5); });
  p.ball(-27, top - 4, 8, '#fff', 3);
  p.oval(-2, top, 26, down ? 13 : 16, '#fff', 3.5);
  p.at(22, down ? -28 : -46, () => {
    const lay = down ? 1.25 : air ? 0.9 : 0.35 + Math.sin(t) * 0.12;
    for (const d of [-7, 3]) p.at(d, -8, () => { p.oval(0, -17, 6, 18, '#fff', 3); p.oval(0, -16, 2.4, 11, '#ffb3c8', 0); }, 1, -lay);
    p.ball(0, 0, 16, '#fff', 3.5);
    if (s.hit) p.line([3, -6, 11, 2], O, 2.5), p.line([11, -6, 3, 2], O, 2.5);
    else p.ball(7, -2, 2.6, O, 0);
    p.oval(3, 6, 4, 2.6, '#ff9fb0', 0);
    p.ball(15, 2, 2.4, '#ff7f96', 0);
  });
};
export default tray<State>(rules, {
  bg: '#4b5a9c',
  panel: '#dfe3ff',
  info: (s) => [['跑了', `${Math.floor(s.way / 40)} 公尺`], ['紅蘿蔔', `${s.carrots} 根`]],
  tools: () => [{ label: '跳', icon: (p) => p.poly([0, -17, 17, 8, -17, 8], '#ffd23f') }, { label: '趴下', icon: (p) => p.poly([0, 17, 17, -8, -17, -8], '#7ddc9a') }],
  status: (s) => (s.way < 2600 ? '跳過石頭和木頭' : '小鳥飛來要趴下'),
  end: (s) => ['跌倒了', `跑了 ${Math.floor(s.way / 40)} 公尺，撿到 ${s.carrots} 根紅蘿蔔。${s.score > 300 ? '月亮只等了一下下。' : '月亮說沒關係，明天也會在。'}`],
  draw(p, s, _hand, clock) {
    const move = (rate: number, gap: number, i: number, many: number) => ((((i * gap - s.way * rate) % (gap * many)) + gap * many) % (gap * many)) - gap;
    p.ball(364, 92, 44, '#ffe9a0', 0);
    p.ball(350, 82, 7, '#ffdc78', 0);
    p.ball(376, 104, 10, '#ffdc78', 0);
    for (let i = 0; i < 16; i++) p.ball((i * 131) % 480, (i * 67) % 230, 1.6 + Math.sin(clock * 2 + i) * 0.7, '#fff', 0);
    for (let i = 0; i < 5; i++) p.ball(move(0.12, 180, i, 5) + 60, 390, 118, '#5d6db3', 0);
    for (let i = 0; i < 7; i++) {
      const x = move(0.35, 110, i, 7);
      p.box(x - 5, GROUND - 40, 10, 44, 3, '#4d4a75', 0);
      p.poly([x - 34, GROUND - 26, x, GROUND - 112, x + 34, GROUND - 26], '#4f8f86', 0);
    }
    p.box(-10, GROUND, 500, 120, 0, '#7cc285', 4);
    for (let i = 0; i < 9; i++) p.line([move(1, 70, i, 9), GROUND + 24 + (i % 3) * 22, move(1, 70, i, 9) + 22, GROUND + 24 + (i % 3) * 22], '#5fa76c', 5);
    for (const t of s.list) {
      const y = GROUND - t.y;
      if (t.kind === 'rock') for (let i = 0; i < t.w / 32; i++) p.poly([t.x + i * 32 - 2, y + 2, t.x + i * 32 + 4, y - 20, t.x + i * 32 + 18, y - 29, t.x + i * 32 + 31, y - 16, t.x + i * 32 + 35, y + 2], '#a5a9c4', 3.5);
      else if (t.kind === 'log') {
        p.box(t.x, y - 46, 34, 48, 6, '#b57a4c', 4);
        p.oval(t.x + 17, y - 46, 17, 6, '#e8c08a', 3.5);
        p.line([t.x + 10, y - 30, t.x + 10, y - 12], '#8f5a36', 3);
      } else if (t.kind === 'bird') {
        const flap = Math.sin(clock * 18) * 12;
        p.oval(t.x + 21, y - 16, 21, 13, '#ff9f9f', 3.5);
        p.poly([t.x + 3, y - 19, t.x - 10, y - 14, t.x + 3, y - 10], '#ffd23f', 3);
        p.poly([t.x + 18, y - 18, t.x + 34, y - 18, t.x + 30, y - 32 - flap], '#ff7f86', 3);
        p.ball(t.x + 11, y - 19, 2.4, O, 0);
      } else {
        p.poly([t.x + 4, y - 24, t.x + 22, y - 24, t.x + 13, y + 2], '#ff9a4a', 3.5);
        p.line([t.x + 13, y - 25, t.x + 7, y - 36], '#7ddc9a', 5);
        p.line([t.x + 13, y - 25, t.x + 19, y - 36], '#7ddc9a', 5);
      }
    }
    p.oval(ME, GROUND + 5, 30 - s.y * 0.1, 5, '#5fa76c', 0);
    p.at(ME, GROUND - s.y, () => rabbit(p, s), 1, s.hit ? 0.5 : s.y ? -s.vy / 2600 : 0);
    if (speed(s) > 380) for (let i = 0; i < 3; i++) p.line([10, 300 - s.y + i * 20, 44 - i * 8, 300 - s.y + i * 20], '#ffffff90', 3);
  },
});
