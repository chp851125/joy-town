import { kongkong } from '../../art/characters';
import { legs } from '../../game-kit/doll';
import { quick } from '../../game-kit/quick';
import * as rules from './logic';

export default quick(rules, {
  cast: { me: kongkong() },
  status: (s) => `剩 ${Math.ceil(s.time)} 秒，雪球 ${rules.cm(s)} 公分`,
  end: (s) => ['量一下雪球', `直徑 ${rules.cm(s)} 公分，撞到 ${s.rocks} 次。${rules.cm(s) > 260 ? '現在沒有人知道怎麼把它搬走。' : '剛好可以當雪人的頭。'}`],
  draw(p, s, art) {
    p.bg('#eef7ff');
    for (let i = 0; i < 16; i++) p.oval((i * 173) % 640, ((i * 97 + s.went) % 560) - 40, 30, 7, '#d9eafa', 0);
    /* 雪球滾過的痕跡 */
    p.box(s.x - s.r * 0.7, rules.BALL_Y, s.r * 1.4, 200, 10, '#d3e5f6', 0);
    const things = [...s.things].sort((a, b) => a.y - b.y);
    const draw = (t: rules.Thing) => {
      if (t.kind === 'snow') {
        p.oval(t.x, t.y + 9, 27, 7, '#c6dcf0', 0);
        p.poly([t.x - 24, t.y + 10, t.x - 13, t.y - 7, t.x, t.y - 14, t.x + 14, t.y - 6, t.x + 24, t.y + 10], '#fff', 3.5);
      } else if (t.kind === 'big') {
        p.ball(t.x, t.y + 2, 21, '#fff', 3.5);
        p.ball(t.x, t.y - 21, 14, '#fff', 3.5);
        p.face(t.x, t.y - 23, 0.6);
      } else if (t.kind === 'rock') {
        p.poly([t.x - 25, t.y + 13, t.x - 18, t.y - 12, t.x + 3, t.y - 20, t.x + 22, t.y - 7, t.x + 26, t.y + 13], '#8f93ab', 4);
        p.line([t.x - 8, t.y - 7, t.x + 5, t.y - 11], '#c3c7da', 4);
      } else {
        p.box(t.x - 6, t.y, 12, 18, 3, '#9c6b52', 3.5);
        p.poly([t.x - 26, t.y + 4, t.x, t.y - 34, t.x + 26, t.y + 4], '#5fb87a', 4);
        p.poly([t.x - 19, t.y - 18, t.x, t.y - 52, t.x + 19, t.y - 18], '#5fb87a', 4);
      }
    };
    for (const t of things) if (t.y <= rules.BALL_Y) draw(t);
    /* 空空在雪球後面（畫面下方）推 */
    const shake = s.bump ? Math.sin(s.bump * 30) * 5 : 0;
    p.oval(s.x, rules.BALL_Y + s.r * 0.8, s.r, s.r * 0.25, '#b9d3ea', 0);
    p.ball(s.x + shake, rules.BALL_Y, s.r, '#fff', 4);
    p.ctx.save();
    p.ctx.beginPath();
    p.ctx.arc(s.x + shake, rules.BALL_Y, s.r - 2, 0, Math.PI * 2);
    p.ctx.clip();
    for (let i = 0; i < 6; i++) {
      const a = (s.roll + i * 1.05) % (Math.PI * 2);
      if (a < Math.PI) p.oval(s.x + shake + Math.sin(i * 2.4) * s.r * 0.6, rules.BALL_Y - Math.cos(a) * s.r, s.r * 0.22, s.r * 0.1 * Math.sin(a), '#d6e6f5', 0);
    }
    p.ctx.restore();
    const foot = rules.BALL_Y + s.r * 0.75 + 112;
    art.me(s.x, foot, 1, { ...legs(s.went / 26), a: [-22, -46], b: [22, -46], front: true });
    for (const t of things) if (t.y > rules.BALL_Y) draw(t);
  },
});
