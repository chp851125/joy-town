import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { tray } from '../../game-kit/tray';
import { BONUS, SWINGS, chance, charm, cost, inGold, names, needle, rules, value, type State } from './logic';

export const tall = true;
/** 每五級換一種刀身顏色 */
const tiers = [['#c9a58f', '#8a5f45'], ['#dfe6ee', '#a9724f'], ['#a9e3ff', '#4a6fb5'], ['#ffd9f0', '#a05fc9'], ['#ffe27a', '#d9506a']];
const knife = (p: Pen, level: number, clock: number) => {
  const [blade, grip] = tiers[Math.min(4, Math.floor(level / 5))]!;
  if (level >= 10) for (let i = 0; i < 12; i++) p.at(0, 0, () => p.poly([-9, -80, 0, -128 - Math.sin(clock * 5 + i * 2) * 14, 9, -80], level >= 15 ? '#ffe9a0' : '#d9f2ff', 0), 1, (i * Math.PI) / 6 + clock * 0.25);
  p.at(0, 0, () => {
    p.box(66, -22, 86, 28, 12, grip!, 4.5);
    p.ball(88, -8, 4, '#fff6d6', 2);
    p.ball(124, -8, 4, '#fff6d6', 2);
    p.poly([-104, -34, 68, -34, 68, 12, 58, 46, -92, 46, -104, 30], blade!, 5);
    p.poly([-96, 30, 62, 30, 56, 42, -90, 42], '#ffffffa0', 0);
    p.line([-84, -18, -20, -18], '#fff', 6);
    if (level < 1) for (const [x, y, r] of [[-70, 0, 9], [-30, 12, 12], [20, -8, 10], [44, 16, 7], [-90, 24, 7]]) p.ball(x!, y!, r!, '#b8653f', 0);
    if (level >= 5) p.face(-20, 4, 1.4, level >= 10 ? 'smile' : 'flat');
    if (level >= 15) for (const x of [-70, 30]) p.star(x, -2, 11, '#ff8fab', 2.5);
  }, 1, -0.16);
};
export default tray<State>(rules, {
  bg: '#7a5a6f',
  panel: '#f2d9c0',
  info: (s) => [['還能敲', `${s.left} 下`], ['現金', s.gold], ['最高', `+${s.best}`]],
  bar: (s) => s.left / SWINGS,
  tools: (s) => [
    { label: `強化 ${cost(s.level)}`, off: s.mode === 'swing' || s.gold < cost(s.level), icon: (p) => { p.at(0, 0, () => { p.box(-4, -8, 8, 30, 3, '#c98f5a', 3); p.box(-17, -20, 34, 16, 5, '#a9b8c9', 3); }, 1, 0.5); } },
    { label: s.level ? `賣 ${value(s.level)}` : '賣掉', off: !s.level || s.mode === 'swing', icon: (p) => { p.ball(0, 0, 17, '#ffd23f', 3); p.text('$', 0, 1, 24); } },
    { label: `護身符 ${charm(s.level)}`, on: s.safe, off: s.mode === 'swing', icon: (p) => { p.box(-13, -14, 26, 34, 6, '#ff7f96', 3); p.line([-6, -14, 0, -23, 6, -14], O, 3); p.star(0, 4, 8, '#ffd23f', 0); } },
  ],
  status: (s) => (s.safe ? '護身符：這次失敗不會退也不會碎' : s.level >= 8 ? '再敲可能會碎，要收手嗎？' : '指針到金色再敲，成功率比較高'),
  end: (s) => [s.level >= 20 ? '傳說中的鐵匠' : '打烊了', `身價 ${s.score} 元，賣了 ${s.sold} 把、碎了 ${s.broken} 把，最高強化到 +${s.best}。`],
  draw(p, s, _hand, clock) {
    for (let i = 0; i < 5; i++) p.line([0, 40 + i * 70, 480, 40 + i * 70], '#6a4c60', 4);
    for (let i = 0; i < 12; i++) p.line([(i * 97) % 480, 40 + (i % 5) * 70, (i * 97) % 480, 110 + (i % 5) * 70], '#6a4c60', 4);
    p.box(-6, 330, 492, 160, 0, '#a97a5a', 4);
    /* 招牌 */
    p.box(60, 18, 360, 74, 16, '#fff6e0', 4);
    p.text(names[s.level]!, 240, 44, 26);
    p.text(s.level ? `+${s.level}，值 ${value(s.level)} 元` : '不值錢，但它很努力', 240, 75, 18, '#a06a50');
    /* 鐵砧 */
    p.poly([90, 262, 390, 262, 372, 296, 300, 306, 292, 344, 188, 344, 180, 306, 108, 296], '#8a93a8', 5);
    p.line([110, 272, 368, 272], '#c0c8d8', 5);
    const swing = s.mode === 'swing' ? 1 - s.t / 0.55 : 0;
    const hit = s.mode === 'swing' && s.t < 0.12;
    const fall = s.mode === 'show' && s.last === 'break';
    if (fall) {
      for (let i = 0; i < 8; i++) {
        const u = 1 - s.t;
        p.at(150 + i * 26 + (i - 3.5) * u * 50, 216 - Math.sin(u * 2.6) * 70 + u * u * 150, () => p.poly([-14, -10, 12, -14, 8, 14, -8, 10], '#dfe6ee', 3), 1, u * (i - 3) * 2);
      }
    } else p.at(240, 208 + (hit ? 5 : 0), () => knife(p, s.level, clock), s.mode === 'show' && s.last === 'up' ? 1 + s.t * 0.25 : 1);
    if (swing) {
      const a = swing < 0.6 ? 0.9 - swing * 1.2 : 0.18 - ((swing - 0.6) / 0.4) * 1.25;
      p.at(420, 250, () => { p.box(-150, -8, 160, 16, 6, '#c98f5a', 4); p.box(-176, -34, 44, 68, 9, '#a9b8c9', 4.5); }, 1, a + 0.35);
    }
    if (hit) for (let i = 0; i < 9; i++) p.line([240 + Math.cos(i * 0.7) * 66, 214 + Math.sin(i * 0.7) * 50, 240 + Math.cos(i * 0.7) * 104, 214 + Math.sin(i * 0.7) * 82], '#ffd23f', 6);
    if (s.safe) p.arc(240, 208, 128 + Math.sin(clock * 4) * 4, 0, 6.3, '#ff9fd0', 6);
    /* 力道條 */
    p.box(60, 366, 360, 30, 15, '#fff6e0', 4);
    p.box(240 - 32, 369, 64, 24, 4, '#ffd23f', 0);
    const x = 74 + needle(s) * 332;
    p.poly([x - 11, 356, x + 11, 356, x, 376], inGold(s) ? '#ff6f86' : '#fff', 3);
    p.line([x, 374, x, 394], O, 4);
    const odds = Math.round(Math.min(1, chance(s.level) + (inGold(s) ? BONUS : 0)) * 100);
    p.box(60, 412, 360, 50, 14, '#fff', 4);
    p.text(`成功 ${odds}%`, 150, 438, 23, '#3f9f5f');
    p.text(s.level < 5 ? '失敗沒事' : s.safe ? '失敗也沒事' : s.level < 8 ? '失敗退一級' : '失敗會退或碎', 320, 438, 20, s.level >= 8 && !s.safe ? '#d9506a' : '#8a6f86');
  },
});
