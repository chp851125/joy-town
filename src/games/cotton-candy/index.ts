import { guests } from '../../art/guests';
import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { quick } from '../../game-kit/quick';
import * as rules from './logic';

const ear = (p: Pen, kind: number, r: number, color: string) => {
  for (const side of [-1, 1]) {
    if (kind === 0) { p.oval(side * r * 0.42, -r * 1.25, r * 0.2, r * 0.52, color, 4, side * 0.15); p.oval(side * r * 0.42, -r * 1.22, r * 0.09, r * 0.33, '#fff', 0, side * 0.15); }
    if (kind === 1) { p.ball(side * r * 0.66, -r * 0.82, r * 0.3, color, 4); p.ball(side * r * 0.66, -r * 0.82, r * 0.14, '#fff', 0); }
    if (kind === 2) p.poly([side * r * 0.92, -r * 0.42, side * r * 0.82, -r * 1.32, side * r * 0.2, -r * 0.9], color, 4);
  }
};
const moods = ['smile', 'flat', 'wow'] as const;
/** 一支棉花糖，中心在糖團中間 */
const candy = (p: Pen, size: number, color: string, earKind: number, faceKind: number, stick = true) => {
  const r = 28 + size * 62;
  if (stick) { p.line([0, r * 0.7, 0, r + 74], O, 12); p.line([0, r * 0.7, 0, r + 74], '#fff6e6', 6); }
  if (earKind >= 0) ear(p, earKind, r, color);
  for (let i = 0; i < 11; i++) p.ball(Math.cos(i * 0.571) * r * 0.72, Math.sin(i * 0.571) * r * 0.66, r * 0.32, color, 4);
  p.oval(0, 0, r * 0.9, r * 0.84, color, 0);
  p.arc(-r * 0.25, -r * 0.3, r * 0.3, 3.4, 5.2, '#ffffffb0', 5);
  p.arc(r * 0.3, r * 0.42, r * 0.28, 0.2, 1.8, '#ffffffb0', 5);
  if (faceKind >= 0) p.face(0, r * 0.05, r / 26, moods[faceKind]);
};
export default quick(rules, {
  art: { g0: guests[0]!, g1: guests[1]!, g2: guests[2]!, g3: guests[3]!, g4: guests[4]! },
  status: (s) => `第 ${s.guest}／${rules.GUESTS} 位　剩 ${Math.max(0, Math.ceil(s.time))} 秒`,
  end: (s) => ['糖都捲完了', `六位客人總共 ${s.score} 分，${s.stars} 位非常滿意。${s.stars > 3 ? '有人捨不得吃，已經開始融化了。' : '不管像不像，都是甜的。'}`],
  draw(p, s, art, clock) {
    p.bg('#ffdce8');
    for (let i = 0; i < 9; i++) p.box(i * 80, 0, 40, 480, 0, '#ffe6ef', 0);
    const { x, y } = rules.MACHINE;
    /* 機器 */
    p.box(x - 120, y + 62, 240, 70, 20, '#ff8fab', 5);
    p.oval(x, y + 58, 150, 44, '#dfe6f0', 5);
    p.oval(x, y + 58, 122, 32, '#b9c4d6', 4);
    p.ball(x, y + 52, 20, '#8a93b0', 4);
    const color = s.sugar >= 0 ? rules.sugars[s.sugar]![1] : '#fff';
    if (s.phase === 'spin') for (let i = 0; i < 5; i++) p.arc(x, y + 50, 34 + i * 17, clock * 9 + i, clock * 9 + i + 1.8, color, 5);
    if (s.phase !== 'sugar') p.at(x, y - 50 + Math.sin(clock * 9) * (s.phase === 'spin' ? 3 : 0), () => candy(p, s.size, color, s.ear, s.face), 1, s.phase === 'spin' ? Math.sin(clock * 5) * 0.05 : 0);
    if (s.phase === 'spin' || s.phase === 'sugar') {
      const r = (28 + s.goal * 62) * 1.0;
      p.ctx.setLineDash([9, 8]);
      p.arc(x, y - 50, r, 0, 7, '#ff3b5c', 4);
      p.ctx.setLineDash([]);
    }
    rules.sugars.forEach(([name, c], i) => {
      const b = rules.sugarAt(i);
      p.box(b.x, b.y, b.w, b.h, 14, s.sugar === i ? '#ffd23f' : '#fff', s.sugar === i ? 5 : 3);
      p.poly([b.x + 20, b.y + 14, b.x + 48, b.y + 14, b.x + 44, b.y + 42, b.x + 24, b.y + 42], c, 3);
      p.text(name, b.x + 34, b.y + 55, 15);
    });
    /* 客人和想要的樣子 */
    const mood = s.phase === 'show' && s.mark > 55 ? Math.abs(Math.sin(clock * 8)) * 8 : 0;
    [art.g0, art.g1, art.g2, art.g3, art.g4][s.guest % 5]!(400, 150 - mood, 1.15);
    p.box(462, 18, 158, 220, 22, '#fffdf8', 4);
    p.poly([466, 120, 446, 134, 466, 146], '#fffdf8', 3);
    p.at(541, 118, () => candy(p, 0.38, rules.sugars[s.want.sugar]![1], s.want.ear, s.want.face, true), 0.82);
    p.text(rules.sugars[s.want.sugar]![0], 541, 36, 16, '#a07b8a');
    [0, 1, 2, 3, 4, 5].forEach((i) => {
      const b = rules.partAt(i);
      const on = i < 3 ? s.ear === i : s.face === i - 3;
      p.ctx.globalAlpha = s.phase === 'deco' ? 1 : 0.4;
      p.box(b.x, b.y, b.w, b.h, 14, on ? '#ffd23f' : '#fff', on ? 5 : 3);
      p.at(b.x + 42, b.y + (i < 3 ? 60 : 30), () => (i < 3 ? ear(p, i, 34, '#ffc0d4') : p.face(0, 0, 1.7, moods[i - 3])));
      if (i < 3) p.box(b.x + 6, b.y + 49, b.w - 12, 11, 5, on ? '#ffd23f' : '#fff', 0);
      p.ctx.globalAlpha = 1;
    });
    p.button({ id: 'done', label: '交給客人', ...rules.DONE }, s.phase === 'deco' && s.ear >= 0 && s.face >= 0, s.phase !== 'deco');
    p.label(s.phase === 'sugar' ? (s.sugar < 0 ? '選一種糖' : '按住這裡開始捲') : s.phase === 'spin' ? '到紅線就放開' : s.phase === 'deco' ? '照客人要的樣子裝' : `${s.mark} 分`, x, 26, 22);
  },
});
