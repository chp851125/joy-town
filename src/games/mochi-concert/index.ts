import { friends, mochi } from '../../art/characters';
import { O } from '../../art/draw';
import { quick } from '../../game-kit/quick';
import * as rules from './logic';

const LINE = 200;
export default quick(rules, {
  art: { me: mochi(), a: friends[0]!, b: friends[1]!, c: friends[2]!, d: friends[3]! },
  status: (s) => `撐了 ${s.time.toFixed(1)} 秒`,
  end: (s) => ['觀眾衝上台了', `維持了 ${s.time.toFixed(1)} 秒的秩序。${s.time > 45 ? '歌手想請麻糬當保鑣。' : '安可變成大合唱。'}`],
  draw(p, s, art, clock) {
    const crowd = [art.a, art.b, art.c, art.d];
    p.bg('#3b3a70');
    p.box(-10, 118, 660, 380, 0, '#54529a', 4);
    p.box(-10, 60, 150, 430, 0, '#c98f60', 4);
    for (let i = 0; i < 4; i++) p.poly([30 + i * 180, 0, i * 180 - 60, 480, i * 180 + 70, 480], ['#ff8fab30', '#ffd23f30', '#6fc9f530', '#7ddc9a30'][i]!, 0);
    art.d(60, 96 - Math.abs(Math.sin(clock * 6)) * 12, 1);
    p.line([82, 100, 96, 84], O, 6);
    p.ball(98, 80, 8, '#dfe6f0', 3);
    for (let i = 0; i < 3; i++) p.text('♪', 130 + i * 40, 60 - ((clock * 30 + i * 20) % 50), 28, '#ffd23f');
    p.line([LINE, 118, LINE, 480], '#fff', 8);
    s.rows.forEach((r, i) => {
      const y = rules.rowY(i);
      const front = 600 - r.at * (600 - LINE - 28);
      const angry = r.at > 0.7;
      if (angry) p.box(LINE + 4, y - 30, 440, 62, 10, '#ff5d7340', 0);
      for (let n = 4; n >= 0; n--) crowd[(n + i) % 4]!(front + n * 44, y - Math.abs(Math.sin(clock * (angry ? 13 : 6) + n + i)) * 8, 0.78);
      p.text(i + 1, 158, y, 18, '#ffffffa0');
    });
    const row = s.rows[s.me]!;
    const front = 600 - row.at * (600 - LINE - 28);
    const there = Math.abs(s.y - rules.rowY(s.me)) < 6;
    const x = there ? Math.max(LINE + 4, front - 48) : LINE + 20;
    art.me(x, s.y, 1.05);
    p.box(x - 32, s.y + 5, 64, 14, 5, '#ffd23f', 3);
    p.text('場務', x, s.y + 12, 11);
    if (s.time < 4) p.label('點哪一排，麻糬就去推哪一排', 330, 30, 22);
  },
});
