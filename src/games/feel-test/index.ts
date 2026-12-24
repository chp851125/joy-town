import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { tray } from '../../game-kit/tray';
import { DIAL, LINE, PEEK, RIBBON, rules, tests, type State } from './logic';

export const tall = true;
const shade = (v: number) => `hsl(${330 + v * 40} ${88 - v * 14}% ${88 - v * 34}%)`;
const slider = (p: Pen, k: number, text: string, paint?: (v: number) => string) => {
  if (paint) for (let i = 0; i < 38; i++) p.box(50 + i * 10, 384, 10.5, 24, 0, paint(i / 37), 0);
  p.box(50, 384, 380, 24, 12, paint ? '' : '#fff', 4);
  p.ball(50 + k * 380, 396, 20, '#ffd23f', 4);
  if (text) p.label(text, 50 + k * 380, 352, 26);
};
const draws: Record<(typeof tests)[number]['kind'], (p: Pen, s: State, clock: number) => void> = {
  circle(p, s, clock) {
    if (s.path.length < 2) {
      for (let i = 0; i < 12; i++) p.arc(240, 240, 120, i * 0.5236 + clock * 0.3, i * 0.5236 + clock * 0.3 + 0.22, '#c9bcd0', 5);
      return;
    }
    const line = s.path.flatMap((q) => [q.x, q.y]);
    p.line(line, O, 11);
    p.line(line, '#ff8fab', 6);
    if (s.mode === 'do') return;
    const [cx, cy] = [s.path.reduce((a, q) => a + q.x, 0) / s.path.length, s.path.reduce((a, q) => a + q.y, 0) / s.path.length];
    p.arc(cx, cy, s.path.reduce((a, q) => a + Math.hypot(q.x - cx, q.y - cy), 0) / s.path.length, 0, 6.3, '#3f9f5f', 3);
  },
  timer(p, s, clock) {
    p.box(226, 92, 28, 24, 6, '#a9b8c9', 4);
    p.ball(240, 240, 128, '#fff', 6);
    p.ball(240, 240, 106, '#e8f3ff', 0);
    for (let i = 0; i < 12; i++) p.line([240 + Math.cos(i * 0.5236) * 96, 240 + Math.sin(i * 0.5236) * 96, 240 + Math.cos(i * 0.5236) * 108, 240 + Math.sin(i * 0.5236) * 108], O, 4);
    /* 前兩秒看得到，之後要自己數 */
    const seen = s.mode === 'show' || !s.running || s.clock < 2;
    p.text(`數 ${s.goal} 秒`, 240, 190, 26, '#8a6f86');
    p.text(seen ? s.clock.toFixed(2) : '？', 240, 244, 52);
    if (!s.running) p.text('按一下開始', 240, 296 + Math.sin(clock * 5) * 2, 20, '#d9506a');
  },
  centre(p, s) {
    const { x, y, w, h, turn } = s.box;
    p.at(x, y, () => {
      p.box(-w / 2, -h / 2, w, h, 4, '#a9dcf5', 5);
      if (s.mode === 'show') p.line([-w / 2, -h / 2, w / 2, h / 2], '#fff', 3), p.line([w / 2, -h / 2, -w / 2, h / 2], '#fff', 3), p.ball(0, 0, 7, '#7ddc9a', 3);
    }, 1, turn);
    const q = s.path[0];
    if (q) p.line([q.x - 10, q.y, q.x + 10, q.y], '#ff5d73', 4), p.line([q.x, q.y - 10, q.x, q.y + 10], '#ff5d73', 4);
  },
  angle(p, s) {
    p.arc(DIAL.x, DIAL.y, 176, Math.PI, 0, '#fff', 14);
    p.line([DIAL.x - 190, DIAL.y, DIAL.x + 190, DIAL.y], O, 6);
    p.label(`${s.goal}°`, 240, 370, 50);
    const hand = (deg: number, color: string, w: number) => p.line([DIAL.x, DIAL.y, DIAL.x + Math.cos((deg * Math.PI) / 180) * 166, DIAL.y - Math.sin((deg * Math.PI) / 180) * 166], color, w);
    if (s.mode === 'show') hand(s.goal, '#3f9f5f', 8);
    p.arc(DIAL.x, DIAL.y, 46, (-s.value * Math.PI) / 180, 0, '#ffb3c4', 7);
    hand(s.value, O, 13);
    hand(s.value, '#ff8fab', 7);
    p.ball(DIAL.x, DIAL.y, 13, '#ffd23f', 4);
  },
  line(p, s) {
    if (s.mode === 'show') p.line([LINE.from.x, LINE.from.y, LINE.to.x, LINE.to.y], '#7ddc9a', 9);
    if (s.path.length > 1) p.line(s.path.flatMap((q) => [q.x, q.y]), '#ff6f86', 5);
    p.ball(LINE.from.x, LINE.from.y, 15, '#ffd23f', 4);
    p.ball(LINE.to.x, LINE.to.y, 15, '#6fc9f5', 4);
  },
  length(p, s) {
    const half = s.goal / 2;
    /* 樣本是斜的，不能直接對齊 */
    p.at(270, 180, () => { p.box(-half, -17, half * 2, 34, 3, '#c9a0f5', 4); p.line([-half + 10, 0, half - 10, 0], '#e8d5ff', 5); }, 1, -0.62);
    p.box(RIBBON.x, RIBBON.y - 17, s.value, 34, 3, '#ff9fb0', 4);
    p.line([RIBBON.x + 8, RIBBON.y, RIBBON.x + s.value - 8, RIBBON.y], '#ffd3da', 5);
    p.at(RIBBON.x + s.value + 14, RIBBON.y, () => { p.line([-14, -9, 16, 10], O, 6); p.line([-14, 9, 16, -10], O, 6); p.ball(22, 13, 8, '#ffd23f', 3.5); p.ball(22, -13, 8, '#ffd23f', 3.5); });
    if (s.mode === 'show') p.line([RIBBON.x + s.goal, RIBBON.y - 34, RIBBON.x + s.goal, RIBBON.y + 34], '#3f9f5f', 5);
  },
  count(p, s) {
    if (s.clock < PEEK || s.mode === 'show') for (const [i, d] of s.dots.entries()) p.ball(d.x, d.y, 13, ['#ff8fab', '#ffd23f', '#7ddc9a', '#6fc9f5'][i % 4]!, 3.5);
    else p.label('剛剛有幾個？', 240, 200, 34);
    if (s.clock >= PEEK) slider(p, (s.value - 1) / 29, String(s.value));
  },
  shade(p, s) {
    p.box(60, 90, 180, 220, 24, shade(s.goal), 5);
    p.box(240, 90, 180, 220, 24, shade(s.value), 5);
    p.label('目標', 150, 124, 22);
    p.label('你的', 330, 124, 22);
    slider(p, s.value, '');
  },
};
export default tray<State>(rules, {
  bg: '#f3ecff',
  panel: '#ffe6ec',
  info: (s) => [['第幾題', `${Math.min(tests.length, s.at + 1)}／${tests.length}`], ['上一題', s.marks.at(-1) ?? '－']],
  status: (s) => tests[s.at]!.hint,
  end: (s) => {
    const best = tests[s.marks.indexOf(Math.max(...s.marks))]!.name;
    return [s.score >= 720 ? '人體測量儀' : s.score >= 560 ? '手感很好' : s.score >= 380 ? '普通人的手' : '今天手有點不聽話', `滿分 800，拿到 ${s.score} 分。最厲害的是「${best}」。`];
  },
  extra(p, s) {
    tests.forEach((_, i) => {
      const [x, y] = [-74 + (i % 2) * 76, -76 + Math.floor(i / 2) * 39];
      const m = s.marks[i];
      p.box(x, y, 72, 34, 9, i === s.at && s.mode === 'do' ? '#ffd23f' : '#fff', 2.5);
      p.text(m ?? i + 1, x + 36, y + 18, 19, m === undefined ? '#c0aab8' : m >= 80 ? '#3f9f5f' : m >= 50 ? O : '#d9506a');
    });
  },
  draw(p, s, _hand, clock) {
    for (let i = 1; i < 12; i++) p.line([0, i * 40, 480, i * 40], '#e6daf7', 2), p.line([i * 40, 0, i * 40, 480], '#e6daf7', 2);
    draws[tests[s.at]!.kind](p, s, clock);
    p.label(`${s.at + 1}. ${tests[s.at]!.name}`, 240, 40, 28);
    if (s.mode === 'do') return p.text(tests[s.at]!.hint, 240, 452, 19, '#8a6f86');
    p.box(120, 414, 240, 60, 18, '#fffdf8', 4);
    p.text(`${s.marks.at(-1)} 分`, 240, 434, 26, s.marks.at(-1)! >= 60 ? '#3f9f5f' : '#d9506a');
    p.text(s.note, 240, 460, 15, '#8a6f86');
  },
});
