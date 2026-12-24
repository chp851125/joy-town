import { kongkong } from '../../art/characters';
import { apple } from '../../art/props';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

export default quick(rules, {
  cast: { me: kongkong() },
  art: { apple: apple(0, 0, 1.6) },
  status: (s) => `${heartText(s.hearts)}　漂了 ${Math.floor(s.far / 25)} 公尺`,
  end: (s) => ['游泳圈沒氣了', `漂了 ${Math.floor(s.far / 25)} 公尺。${s.far > 15000 ? '前面好像就是大海了。' : '空空泡水之後大了一號。'}`],
  draw(p, s, art, clock) {
    p.bg('#a5df94');
    const edge = (side: number, wide: number) => s.banks.flatMap((b) => [b.mid + side * (b.half + wide), b.y]);
    const back = (list: number[]) => {
      const out: number[] = [];
      for (let i = list.length - 2; i >= 0; i -= 2) out.push(list[i]!, list[i + 1]!);
      return out;
    };
    p.poly([...edge(-1, 14), ...back(edge(1, 14))], '#e8d3a0', 3);
    p.poly([...edge(-1, 0), ...back(edge(1, 0))], '#6fc9f5', 0);
    for (let i = 0; i < 16; i++) {
      const y = (i * 67 + s.far) % 520;
      const { mid, half } = rules.bankAt(s, y);
      const x = mid + (((i * 89) % 200) / 100 - 1) * (half - 34);
      p.line([x - 9, y, x, y + 7, x + 9, y], '#ffffff90', 4);
    }
    for (const t of s.things) {
      if (t.kind === 'fruit') art.apple(t.x, t.y, 1);
      else if (t.kind === 'rock') {
        p.oval(t.x, t.y + 6, t.r + 7, t.r * 0.8, '#ffffff90', 0);
        p.oval(t.x, t.y, t.r, t.r * 0.82, '#b9b3cc', 4);
      } else {
        p.box(t.x - t.r - 6, t.y - 13, t.r * 2 + 12, 26, 12, '#c98f60', 4);
        p.oval(t.x + t.r, t.y, 7, 12, '#e8c08a', 3);
      }
    }
    if (!s.safe || Math.floor(s.safe * 10) % 2 === 0) p.at(s.x, rules.ME, () => {
      p.oval(0, 6, 40, 34, '#ffffff80', 0);
      p.ball(0, 0, 33, '#ff6f86', 4);
      for (let i = 0; i < 4; i++) p.arc(0, 0, 26, i * 1.57 + clock * 0.2, i * 1.57 + 0.6 + clock * 0.2, '#fff', 11);
      /* 躺在圈圈裡，用手划水、腳掛在外面 */
      const push = Math.max(-1, Math.min(1, s.vx / 160));
      const row = Math.sin(clock * 12) * 9;
      art.me(0, -6, 0.68, { mid: true, front: true, a: [-46, 12 + (push > 0.15 ? row : 0)], b: [46, 12 + (push < -0.15 ? row : 0)], c: [-20, 52 + Math.sin(clock * 5) * 3], d: [20, 52 - Math.sin(clock * 5) * 3] });
    }, 1, s.vx / 900);
    if (s.far < 600) p.label('按住左右划水，會滑，早點轉', 320, 450, 23);
  },
});
