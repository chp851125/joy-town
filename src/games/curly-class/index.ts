import { curlyHead } from '../../art/characters';
import { guests } from '../../art/guests';
import { O } from '../../art/draw';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

export default quick(rules, {
  art: { me: curlyHead(), teacher: guests[2]!, a: guests[1]!, b: guests[4]! },
  status: (s) => `${heartText(s.hearts)}　剩 ${Math.ceil(s.time)} 秒，吃了 ${s.bites} 口`,
  end: (s) => [s.hearts > 0 ? '下課了' : '去走廊罰站', `偷吃了 ${s.bites} 口餅乾。${s.bites > 130 ? '黑板上寫什麼，捲捲完全不知道。' : '碎屑還在課本裡。'}`],
  draw(p, s, art, clock) {
    p.bg('#fff0c9');
    p.box(60, 22, 520, 190, 10, '#4f7a62', 6);
    p.text('1 ＋ 1 ＝', 170, 74, 34, '#ffffffc0');
    p.text('今日值日生：你', 180, 124, 20, '#ffffff90');
    p.box(-10, 236, 660, 254, 0, '#f3cf97', 4);
    const looking = s.mode === 'look';
    const x = 430;
    /* 老師：寫字時背對，轉過來才看得到臉 */
    p.box(x - 36, 158, 72, 90, 22, '#6fc9f5', 4);
    if (looking) art.teacher(x, 126, 1.25);
    else {
      p.ball(x - 27, 102, 12, '#c99a6b', 4);
      p.ball(x + 27, 102, 12, '#c99a6b', 4);
      p.oval(x, 128, 37, 32, '#c99a6b', 4);
      const up = Math.sin(clock * 11) * 7;
      p.line([x - 32, 176, x - 62, 130 + up], O, 14);
      p.line([x - 32, 176, x - 62, 130 + up], '#c99a6b', 8);
      p.box(x - 70, 114 + up, 7, 17, 2, '#fff', 2);
    }
    if (s.mode === 'warn') p.label('！', x + 58, 90, 56, '#ff5d73');
    if (looking) p.label('盯…', x + 82, 100, 28, '#ff5d73');
    for (const [side, face] of [[100, art.a], [540, art.b]] as const) {
      face(side, 296, 1);
      p.box(side - 66, 322, 132, 90, 10, '#e0a468', 4);
    }
    const duck = s.eating ? 16 : 0;
    art.me(320, 318 + duck + (s.eating ? Math.sin(clock * 26) * 3 : 0), 1.6, s.caught ? Math.sin(clock * 30) * 0.08 : 0);
    p.box(216, 376, 208, 120, 12, '#e0a468', 4);
    /* 課本立起來擋著 */
    p.poly([252, 352, 320, 364, 388, 352, 388, 414, 320, 426, 252, 414], '#ff8fa3', 4);
    p.line([320, 364, 320, 426]);
    p.text('國語', 288, 390, 20, '#fff');
    if (s.eating) {
      p.at(376, 340, () => {
        p.ball(0, 0, 21, '#e0a468', 3.5);
        for (const [dx, dy] of [[-7, -5], [6, -7], [4, 7]]) p.ball(dx!, dy!, 3.5, '#7d4f35', 0);
      });
      for (let i = 0; i < 4; i++) p.ball(350 + i * 9, 350 + ((clock * 90 + i * 13) % 40), 3, '#c98a4b', 0);
    }
    p.label(looking ? '放開！' : '按住偷吃', 320, 456, 24, looking ? '#ff5d73' : O);
  },
});
