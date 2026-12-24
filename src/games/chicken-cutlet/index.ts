import { guests } from '../../art/guests';
import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { heartText, quick } from '../../game-kit/quick';
import * as rules from './logic';

const spiceColor = ['#6b5a50', '#ff5d4a', '#4fae5f', '#d9587a'];
const jar = (p: Pen, i: number) => {
  p.box(-11, -8, 22, 24, 5, '#fff', 2.5);
  p.box(-9, 0, 18, 14, 2, spiceColor[i]!, 0);
  p.box(-9, -17, 18, 9, 3, spiceColor[i]!, 2.5);
};
const shape = (p: Pen, r: number, color: string) => p.poly(Array.from({ length: 18 }, (_, i) => [Math.cos(i * 0.349) * r * (1 + Math.sin(i * 2.1) * 0.08), Math.sin(i * 0.349) * r * 0.82 * (1 + Math.cos(i * 1.7) * 0.07)]).flat(), color, 5);
export default quick(rules, {
  art: { g0: guests[2]!, g1: guests[0]!, g2: guests[4]!, g3: guests[1]!, g4: guests[3]! },
  status: (s) => `${heartText(s.hearts)}　剩 ${Math.ceil(s.time)} 秒，賣出 ${s.made} 塊`,
  end: (s) => [s.hearts > 0 ? '收攤囉' : '油鍋要休息了', `賣出 ${s.made} 塊雞排，賺到 ${s.score} 元。${s.made > 5 ? '隊伍排到隔壁飲料店了。' : '香味倒是傳得很遠。'}`],
  draw(p, s, art, clock) {
    p.bg('#ffcf6b');
    p.box(-10, 170, 420, 320, 0, '#f2a65a', 4);
    p.box(400, 170, 260, 320, 0, '#ffdf9a', 4);
    const { x, y } = rules.MEAT;
    const color = s.phase < 2 ? (s.phase === 1 ? '#ffc4b0' : '#ffb3a3') : s.fry < rules.FRY.from ? '#ffe0a0' : s.fry < rules.FRY.to ? '#e59a3a' : '#7a4a30';
    if (s.phase === 2) {
      p.oval(x, y + 10, 184, 150, '#7f86a8', 6);
      p.oval(x, y + 4, 162, 128, '#ffc95c', 4);
      for (let i = 0; i < 26; i++) p.ball(x + Math.cos(i * 2.4) * (100 + ((i * 13) % 50)), y + Math.sin(i * 2.4) * (80 + ((i * 7) % 36)), 3 + ((clock * 9 + i) % 5), '#fff3c0', 0);
    } else p.box(50, 150, 340, 230, 22, s.phase === 3 ? '#fffdf8' : '#d9a066', 5);
    p.at(x, y, () => {
      if (s.phase === 0) p.at(0, 0, () => shape(p, 62 + s.flat * 46, color), s.thump > 0 ? 1.05 : 1);
      else shape(p, 108, color);
      if (s.phase > 0) rules.crumbs.forEach((q, i) => { if (s.phase > 1 || s.coat.includes(i)) for (let k = 0; k < 3; k++) p.ball(q.x + Math.cos(k * 2 + i) * 11, q.y + Math.sin(k * 2 + i) * 9, 4.5, s.phase === 1 ? '#fff6dc' : s.fry < rules.FRY.from ? '#fff0c8' : s.fry < rules.FRY.to ? '#f7c069' : '#5a3524', 0); });
      if (s.phase === 0) p.face(0, 0, 1.6, s.thump > 0 ? 'wow' : 'flat');
      if (s.phase === 3) {
        for (const q of s.spice) for (let i = 0; i < 14; i++) p.ball(Math.cos(i * 2.4 + q) * (12 + i * 6), Math.sin(i * 2.4 + q) * (9 + i * 4.6), 2.6, spiceColor[q]!, 0);
        if (s.cut) for (const d of [-54, -18, 18, 54]) p.line([d, -78, d, 78], '#fffdf8', 7);
      }
    });
    if (s.phase === 0) p.at(x + 60, y - 70 + (s.thump > 0 ? 40 : 0), () => { p.line([20, -10, 80, -60], O, 18); p.line([20, -10, 80, -60], '#c98b4c', 10); p.box(-34, -24, 62, 44, 8, '#dfe6f0', 4); }, 1, s.thump > 0 ? -0.2 : 0);
    if (s.phase === 2) {
      p.box(70, 416, 300, 24, 12, '#fff', 4);
      const at = (v: number) => 74 + (292 * Math.min(8, v)) / 8;
      p.box(at(rules.FRY.from), 420, at(rules.FRY.to) - at(rules.FRY.from), 16, 0, '#bfeecb', 0);
      p.box(at(rules.FRY.best - 0.5), 420, at(rules.FRY.best + 0.5) - at(rules.FRY.best - 0.5), 16, 0, '#4fc07a', 0);
      p.line([at(s.fry), 408, at(s.fry), 448], '#ff5d73', 6);
    }
    p.label(['連點拍扁它', '按住抹一抹，裹滿粉', '綠色時點一下撈起來', '照客人說的調味'][s.phase]!, x, 462, 20);
    rules.steps.forEach((name, i) => {
      p.box(18 + i * 96, 14, 88, 34, 12, i === s.phase ? '#ff7f96' : i < s.phase ? '#7ddc9a' : '#fff');
      p.text(name, 62 + i * 96, 32, 17, i === s.phase ? '#fff' : O);
    });
    [art.g0, art.g1, art.g2, art.g3, art.g4][s.made % 5]!(452, 128, 1);
    p.box(496, 18, 132, 136, 16, '#fffdf8', 4);
    s.want.spice.forEach((q, i) => p.at(518 + i * 29, 48, () => jar(p, q), 0.95));
    p.text(s.want.spice.map((q) => rules.spices[q]!.slice(0, 2)).join('、').slice(0, 5) + (s.want.spice.length > 2 ? '…' : ''), 562, 82, 15);
    p.text(s.want.cut ? '要切' : '不要切', 562, 108, 20, s.want.cut ? '#c2410c' : '#2f7fb8');
    p.box(506, 130, 112, 10, 5, '#e4dce0', 0);
    if (s.left > 0.5) p.box(506, 130, (112 * s.left) / s.max, 10, 5, s.left < 7 ? '#ff5d73' : '#6cc46a', 0);
    p.ctx.globalAlpha = s.phase === 3 ? 1 : 0.4;
    rules.spices.forEach((name, i) => {
      const b = rules.spiceAt(i);
      p.box(b.x, b.y, b.w, b.h, 14, s.spice.includes(i) ? '#ffd23f' : '#fff', s.spice.includes(i) ? 5 : 3);
      p.at(b.x + 24, b.y + 36, () => jar(p, i));
      p.text(name, b.x + 64, b.y + 36, name.length > 2 ? 15 : 18);
    });
    p.box(rules.CUT.x, rules.CUT.y, 200, 44, 14, s.cut ? '#ffd23f' : '#fff', s.cut ? 5 : 3);
    p.text(s.cut ? '切好了' : '切一切', 520, 389, 20);
    p.button({ id: 'serve', label: '交給客人', ...rules.SERVE }, s.phase === 3);
    p.ctx.globalAlpha = 1;
  },
});
