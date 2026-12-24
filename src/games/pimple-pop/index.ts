import { O } from '../../art/draw';
import { tray } from '../../game-kit/tray';
import { BURST, FULL, GOOD, names, rules, tools, type State } from './logic';

export const tall = true;
const skins = [['#ffc9b5', '#ffab9b'], ['#ffe78a', '#f5cf58'], ['#ff8f8f', '#f26d74'], ['#c9e89a', '#a9d072']];
export default tray<State>(rules, {
  bg: '#fff0f3',
  panel: '#ffd3de',
  tools: (s) => tools.map((label, i) => ({
    label,
    on: s.tool === i,
    icon: (p) => {
      if (i === 0) p.box(-17, -8, 34, 20, 6, '#fff', 2.5), p.line([-8, -14, -5, -19], '#ffa95c', 3), p.line([4, -14, 7, -19], '#ffa95c', 3), p.line([-11, 4, 11, 4], '#ffb0c4', 3);
      if (i === 1) p.line([0, 0, 18, 9], O, 8), p.line([0, 0, 9, 18], O, 8), p.line([0, 0, 18, 9], '#d9dfee', 4), p.line([0, 0, 9, 18], '#d9dfee', 4);
      if (i === 2) p.line([2, 2, 20, 20], O, 8), p.line([2, 2, 20, 20], '#e6e9f5', 4), p.arc(-4, -4, 8, 0, Math.PI * 2, O, 6), p.arc(-4, -4, 8, 0, Math.PI * 2, '#e6e9f5', 2.5);
      if (i === 3) p.box(-14, -12, 28, 26, 8, '#bfe6fa', 2.5), p.box(-6, -18, 12, 8, 3, '#6fc9f5', 2.5), p.star(0, 1, 7, '#fff', 0);
    },
  })),
  info: (s) => [['客人', names[s.client]!], ['剩下', `${s.pores.filter((x) => !x.done).length} 顆`]],
  bar: (s) => s.pores.filter((x) => x.done).length / s.pores.length,
  status: (s) => (s.rest > 0 ? `${names[s.client]}很滿意` : s.pores.some((x) => x.done && x.red > 0.05) ? '紅紅的地方記得冰敷' : '熱敷、夾出來、壓出來'),
  end: (s) => ['美容院打烊', `${s.perfect} 顆完整擠出。沒有人問水果為什麼會長粉刺。`],
  draw(p, s, hand, clock) {
    const [skin, dark] = skins[s.client]!;
    if (s.client === 1) p.oval(240, 262, 214, 176, skin!, 5), p.oval(446, 262, 22, 28, skin!, 5);
    else if (s.client === 2) p.poly([60, 170, 130, 96, 240, 80, 350, 96, 420, 170, 414, 300, 330, 410, 240, 456, 150, 410, 66, 300], skin!, 5);
    else p.oval(240, 268, 202, 186, skin!, 5);
    if (s.client === 0) p.arc(262, 80, 150, 1.6, 2.5, dark!, 6);
    if (s.client === 2) for (let i = 0; i < 26; i++) p.oval(90 + ((i * 71) % 300), 130 + ((i * 113) % 260), 3, 5, '#ffd98a', 0);
    p.line([240, 90, 246, 50], O, 11);
    p.line([240, 90, 246, 50], '#8a6a4a', 6);
    p.oval(286, 56, 40, 17, '#7ddc9a', 4, -0.25);
    /* 閉著眼睛享受 */
    const wince = s.grab >= 0 && s.pores[s.grab]!.out > 0.4;
    for (const x of [186, 294]) wince ? p.line([x - 13, 240, x + 13, 250], O, 5) : p.arc(x, 236, 14, 0.2, Math.PI - 0.2, O, 5);
    p.oval(150, 266, 22, 13, '#ff8fa390', 0);
    p.oval(330, 266, 22, 13, '#ff8fa390', 0);
    if (wince) p.ball(240, 272, 7, O, 0);
    else p.arc(240, 262, 13, 0.3, Math.PI - 0.3, O, 5);
    s.pores.forEach((i, n) => {
      if (i.red > 0.03) p.ball(i.x, i.y, 26, `rgba(240,70,90,${i.red * 0.5})`, 0);
      if (i.done) return;
      const held = n === s.grab;
      if (i.kind === 'black') {
        p.ball(i.x, i.y, 9 + i.open * 4, dark!, 0);
        p.ball(i.x, i.y, 6, O, 0);
        if (held) {
          p.line([i.x, i.y, (i.x + hand.x) / 2 + Math.sin(clock * 30) * 3, (i.y + hand.y) / 2, hand.x, hand.y], O, 11);
          p.line([i.x, i.y, (i.x + hand.x) / 2 + Math.sin(clock * 30) * 3, (i.y + hand.y) / 2, hand.x, hand.y], '#fff0c9', 7);
          p.ball(hand.x, hand.y, 6, O, 0);
        }
        return;
      }
      const big = i.kind === 'big';
      const r = big ? 21 : 14;
      p.ball(i.x, i.y, r + 5, big ? '#ff7f8a' : dark!, 0);
      p.ball(i.x, i.y, r, big ? '#ff9f9f' : skin!, 3);
      p.ball(i.x, i.y, r * (0.35 + Math.min(1, i.out) * 0.35), '#fffbe6', 2);
      if (i.out > 0.15) {
        /* 擠出來的一條捲捲的 */
        const worm: number[] = [];
        for (let k = 0; k <= 12 * Math.min(1.2, i.out); k++) worm.push(i.x + Math.sin(k * 0.9) * (3 + k * 0.7), i.y - k * (big ? 4.4 : 3));
        if (worm.length > 2) p.line(worm, O, big ? 14 : 10), p.line(worm, '#fffbe6', big ? 9 : 6);
      }
      if (held && s.tool === 2) {
        const a = (v: number) => -Math.PI / 2 + (v / BURST) * Math.PI * 2;
        p.arc(i.x, i.y, r + 17, 0, Math.PI * 2, '#ffffffc0', 9);
        p.arc(i.x, i.y, r + 17, a(GOOD), a(FULL), '#7ddc9a', 9);
        p.arc(i.x, i.y, r + 17, a(Math.max(0, i.out - 0.04)), a(i.out), O, 11);
      }
    });
    for (const i of s.pores) if (!i.done && i.open < 1 && i.open > 0) p.arc(i.x, i.y, 18, -1.57, -1.57 + i.open * 6.28, '#ffa95c', 4);
    if (s.tool === 0) {
      p.at(hand.x, hand.y, () => {
        p.box(-62, -38, 124, 76, 20, hand.hold ? '#ffffffb0' : '#ffffff70', hand.hold ? 4 : 2);
        for (const x of [-30, 0, 30]) p.line([x, -48, x + 6 * Math.sin(clock * 5 + x), -62, x, -76], '#ffb98a', 4);
      });
    } else if (s.tool === 3) p.box(hand.x - 32, hand.y - 30, 64, 60, 18, hand.hold ? '#bfe6fad0' : '#bfe6fa80', 3), p.star(hand.x, hand.y, 14, '#fff', 0);
    else if (s.tool === 1) p.line([hand.x, hand.y, hand.x + 44, hand.y + 22], O, 11), p.line([hand.x, hand.y, hand.x + 22, hand.y + 44], O, 11), p.line([hand.x, hand.y, hand.x + 44, hand.y + 22], '#d9dfee', 6), p.line([hand.x, hand.y, hand.x + 22, hand.y + 44], '#d9dfee', 6);
    else p.line([hand.x + 14, hand.y + 14, hand.x + 56, hand.y + 56], O, 11), p.line([hand.x + 14, hand.y + 14, hand.x + 56, hand.y + 56], '#e6e9f5', 6), p.arc(hand.x, hand.y, 17, 0, 6.3, O, 9), p.arc(hand.x, hand.y, 17, 0, 6.3, '#e6e9f5', 4);
  },
});
