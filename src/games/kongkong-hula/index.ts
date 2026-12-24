import { friends, kongkong } from '../../art/characters';
import { O } from '../../art/draw';
import { quick } from '../../game-kit/quick';
import * as rules from './logic';

export default quick(rules, {
  cast: { me: kongkong(), a: friends[0]!, b: friends[4]! },
  status: (s) => `轉了 ${s.laps} 圈，連續 ${s.combo} 圈`,
  end: (s) => ['呼拉圈掉了', `轉了 ${s.laps} 圈，最多連續 ${s.most} 圈。${s.laps > 50 ? '呼拉圈先頭暈了。' : '腰的位置還在找。'}`],
  draw(p, s, art, clock) {
    p.bg('#c9efff');
    p.ball(540, 80, 36, '#ffe27a', 0);
    p.poly([0, 330, 150, 220, 300, 310, 470, 210, 640, 310, 640, 350, 0, 350], '#b7e0a8', 0);
    p.box(-10, 330, 660, 160, 0, '#a5df94', 4);
    for (const [x, who, n] of [[110, art.a, 0], [530, art.b, 2]] as const) {
      const w = Math.sin(clock * 6 + n) * 8;
      who(x + w * 0.4, 400, 0.85, { a: [-40, -6], b: [40, -6] });
      p.oval(x + w * 1.4, 366, 48, 13, '', 6);
    }
    const turn = s.phase * Math.PI * 2;
    const sway = Math.sin(turn);
    /* 腳邊是 0，胸口是 1 */
    const y = 420 - Math.max(0, s.high) * 128;
    const [rx, ry] = [112, 32];
    const cx = 320 - sway * 16;
    const half = (from: number, to: number) => {
      for (const [color, w] of [[O, 15], ['#ff7f96', 9]] as const) {
        p.ctx.beginPath();
        p.ctx.ellipse(cx, y, rx, ry, 0, from, to);
        p.ctx.lineWidth = w;
        p.ctx.strokeStyle = color;
        p.ctx.stroke();
      }
    };
    const bead = () => p.star(cx + Math.sin(turn) * rx, y + Math.cos(turn) * ry, 21, '#ffd23f', 3.5);
    p.oval(320, 428, 72, 13, '#7fc470', 0);
    half(Math.PI, Math.PI * 2);
    if (Math.cos(turn) < 0) bead();
    art.me(320 + sway * 9 * (1 + s.kick), 424, 1.75, { a: [-42, -22], b: [42, -22], r: sway * 0.05, sx: 1 + s.kick * 0.06, sy: 1 - s.kick * 0.05 });
    half(0, Math.PI);
    /* 正前方的記號：這裡扭 */
    const near = Math.abs(s.phase - Math.round(s.phase)) < rules.GOOD && Math.round(s.phase) !== s.used;
    p.poly([320, y + ry + 16, 304, y + ry + 38, 336, y + ry + 38], near ? '#ffd23f' : '#fff', 3.5);
    if (Math.cos(turn) >= 0) bead();
    p.box(36, 100, 26, 230, 13, '#fff', 4);
    const h = Math.max(0, Math.min(1, s.high)) * 218;
    if (h > 14) p.box(40, 324 - h, 18, h, 9, s.high < 0.3 ? '#ff5d73' : '#7ddc9a', 0);
    p.label('高度', 49, 78, 19);
    p.label('星星轉到正前方時扭一下', 320, 40, 23);
  },
});
