import { kongkong } from '../../art/characters';
import { O } from '../../art/draw';
import { quick } from '../../game-kit/quick';
import * as rules from './logic';

export default quick(rules, {
  cast: { me: kongkong() },
  status: (s) => (s.mode === 'pump' ? `灌氣 ${s.pumps}／${rules.MAX}，剩 ${Math.max(0, s.t).toFixed(1)} 秒` : `飛了 ${Math.floor(s.height / 20)} 公里`),
  end: (s) => [s.mode === 'pump' ? '還沒起飛就爆了' : '撞上隕石', s.mode === 'pump' ? '九下就好，第十下是多的。' : `飛了 ${Math.floor(s.height / 20)} 公里。${s.height > 16000 ? '這裡已經看不到漢堡店了。' : '隕石說它沒有要讓。'}`],
  draw(p, s, art, clock) {
    const high = Math.min(1, s.height / 9000);
    p.bg(`hsl(${215 + high * 35} ${70 - high * 32}% ${80 - high * 52}%)`);
    if (high > 0.2) for (let i = 0; i < 34; i++) p.ball((i * 97) % 640, (i * 71 + s.height * (0.1 + (i % 3) * 0.05)) % 500, 1.5 + (i % 3), '#ffffffb0', 0);
    const ground = 420 + s.height;
    if (ground < 700) {
      p.box(-10, ground, 660, 200, 0, '#a5df94', 4);
      p.box(230, ground - 14, 180, 24, 6, '#b9b3cc', 4);
    }
    for (const r of s.rocks) {
      if (r.star) p.star(r.x, r.y, 17);
      else {
        p.ball(r.x, r.y, r.r, '#b39a8c', 4);
        p.ball(r.x - r.r * 0.3, r.y - r.r * 0.25, r.r * 0.24, '#95796b', 0);
        p.ball(r.x + r.r * 0.35, r.y + r.r * 0.3, r.r * 0.16, '#95796b', 0);
      }
    }
    if (s.over) {
      for (let i = 0; i < 9; i++) p.ball(s.x + Math.cos(i * 0.7) * 44, 380 + Math.sin(i * 0.7) * 40, 24, i % 2 ? '#ffd23f' : '#ff9a4a', 3);
      return art.me(s.x, 380, 0.9, { mid: true, dizzy: true, r: Math.sin(clock * 9) * 0.5, a: [-40, -24], b: [40, -24], c: [-28, 52], d: [28, 52] });
    }
    const shake = s.mode === 'pump' ? Math.sin(clock * 50) * s.pumps * 0.35 : 0;
    p.at(s.x + shake, 372, () => {
      if (s.mode === 'fly') p.poly([-13, 46, 13, 46, 0, 78 + Math.sin(clock * 40) * 12], '#ffb02e', 3);
      p.poly([-22, 18, -42, 50, -20, 42], '#ff6f61', 4);
      p.poly([22, 18, 42, 50, 20, 42], '#ff6f61', 4);
      p.oval(0, 4, 27 + s.pumps * (s.mode === 'pump' ? 0.9 : 0), 48, '#fffdf8', 4);
      p.ball(0, -8, 19, '#a9dcf5', 3.5);
      /* 起飛後坐在窗戶裡揮手 */
      if (s.mode === 'fly') {
        p.ctx.save();
        p.ctx.beginPath();
        p.ctx.arc(0, -8, 17, 0, 7);
        p.ctx.clip();
        art.me(0, -4, 0.42, { mid: true, b: [32, -18 + Math.sin(clock * 9) * 8] });
        p.ctx.restore();
      }
      p.poly([-15, -36, 15, -36, 0, -64], '#ff6f61', 4);
    }, 1, s.vx / 1500);
    if (s.mode === 'fly') return;
    /* 起飛前站在旁邊拚命打氣 */
    const down = s.pumps % 2;
    const grip = 344 + down * 30;
    p.line([262, 408, 300, 400], O, 7);
    p.box(238, 372, 24, 42, 5, '#6fc9f5', 4);
    p.line([250, 372, 250, grip], O, 6);
    p.line([232, grip, 268, grip], O, 9);
    art.me(198, 424, 1, { a: [40, grip - 424 + 62], b: [64, grip - 424 + 62], front: true, r: down * 0.12, sy: 1 - down * 0.07 });
    p.box(190, 70, 260, 90, 20, '#fff', 4);
    p.text(`發射倒數 ${Math.ceil(s.t)}`, 320, 98, 26);
    for (let i = 0; i < rules.MAX; i++) p.ball(212 + i * 27, 136, 9, i < s.pumps ? (i > 6 ? '#ff5d73' : '#7ddc9a') : '#e4dce0', 2.5);
    p.label('連按灌氣，最多九下', 320, 200, 22, O);
  },
});
