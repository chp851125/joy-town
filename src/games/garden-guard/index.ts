import { O } from '../../art/draw';
import type { Pen } from '../../game-kit/pen';
import { tray } from '../../game-kit/tray';
import { HEALTH, LAST, bugs, cardAt, carrots, need, rules, skills, wetRange, type Skill, type State } from './logic';

export const tall = true;
const carrot = (p: Pen) => { p.poly([-14, -6, 14, 0, -14, 6], '#ff9f4a', 3); p.line([-14, 0, -21, -5], '#5fae5f', 4); p.line([-14, 0, -21, 5], '#5fae5f', 4); };
const pumpkin = (p: Pen) => { p.oval(0, 0, 16, 13, '#ff9f4a', 3); p.oval(0, 0, 7, 13, '', 2.5); p.line([0, -13, 3, -19], '#5fae5f', 5); };
const icons: Record<Skill, (p: Pen) => void> = {
  seed: (p) => { for (const [x, y] of [[-9, 6], [9, 2], [0, -11]]) p.oval(x!, y!, 5.5, 9, '#c98f5a', 3, 0.5); },
  carrot: (p) => { p.arc(0, 0, 18, 0.5, 5, '#ffd9b0', 5); p.at(0, 0, () => carrot(p), 1, -0.6); },
  water: (p) => { p.poly([0, -20, 13, 3, 9, 14, 0, 18, -9, 14, -13, 3], '#6fc9f5', 3); p.line([-5, 6, -1, 11], '#fff', 3.5); },
  pumpkin,
  shoes: (p) => { p.poly([-16, -10, -2, -10, 2, 0, 17, 4, 17, 13, -16, 13], '#ff7f96', 3); p.line([-16, 10, 17, 10], '#fff', 4); },
  magnet: (p) => { p.box(-15, -9, 30, 25, 8, '#a9b8ee', 3); p.arc(0, -9, 10, Math.PI, 0, O, 3); p.box(-8, 0, 16, 8, 3, '#fff', 2); },
  apron: (p) => { p.poly([-8, -17, 8, -17, 15, 0, 15, 17, -15, 17, -15, 0], '#7ddc9a', 3); p.box(-7, 3, 14, 9, 3, '#fff', 2); },
  snack: (p) => { p.ball(0, 0, 16, '#e0a468', 3); for (const [x, y] of [[-6, -5], [5, -6], [6, 5], [-4, 7]]) p.ball(x!, y!, 2.6, '#7d4f35', 0); },
};
const drawBug = (p: Pen, kind: number, clock: number, hit: boolean) => {
  const wag = Math.sin(clock * 8);
  const f = (color: string) => (hit ? '#fff' : color);
  if (kind === 0) {
    p.line([-5, -8, -9, -15], O, 2.5); p.line([5, -8, 9, -15], O, 2.5);
    for (const x of [-7, 0, 7]) p.line([x, 6, x + wag * 2, 13], O, 2.5);
    p.oval(0, 0, 12, 10, f('#a8dba0'), 3);
  } else if (kind === 1) {
    for (const i of [2, 1]) p.ball(-i * 11, 2 + Math.sin(clock * 8 + i) * 3, 9, f(i % 2 ? '#c9e07a' : '#ffe27a'), 3);
    p.ball(2, 0, 12, f('#a0c96a'), 3);
    p.line([0, -11, -3, -18], O, 2.5); p.line([6, -10, 10, -17], O, 2.5);
  } else if (kind === 2) {
    p.oval(-9, -9, 5, 11, '#e8f6ff', 2, -0.8 + wag * 0.3); p.oval(9, -9, 5, 11, '#e8f6ff', 2, 0.8 - wag * 0.3);
    p.line([0, 4, 0, 17], O, 2.5);
    p.ball(0, 0, 9, f('#9a8fb0'), 3);
  } else if (kind === 3) {
    p.box(-22, 6, 46, 12, 6, f('#ffe3c0'), 3);
    p.ball(-3, -3, 17, f('#d98a5a'), 3.5); p.arc(-3, -3, 9, 0, 5, O, 3);
    p.line([19, 8, 23, -7], O, 3);
    p.ball(23, -8, 3, '#fff', 2);
    p.ball(15, 9, 1.8, O, 0);
    return;
  } else {
    for (const y of [-14, 6, 24]) for (const x of [-1, 1]) p.line([x * 34, y, x * (52 + wag * 3), y + 8], O, 6);
    p.oval(0, 6, 42, 44, f('#7a5fc0'), 5); p.line([0, -26, 0, 48], O, 4);
    p.poly([-24, -28, 24, -28, 16, -44, -16, -44], f('#5a4590'), 5);
    p.line([0, -42, 0, -66], O, 9); p.line([-13, -74, 0, -64, 13, -74], O, 8);
    for (const x of [-11, 11]) p.ball(x, -32, 7, '#fff', 3), p.ball(x, -31, 3.4, O, 0);
    p.line([-20, -43, -6, -38], O, 4); p.line([20, -43, 6, -38], O, 4);
    return;
  }
  p.ball(-4, -1, 1.9, O, 0); p.ball(4, -1, 1.9, O, 0); p.line([-3, 5, 0, 3.5, 3, 5], O, 1.8);
};
const clockText = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export default tray<State>(rules, {
  bg: '#a8d98a',
  panel: '#ecdcc0',
  info: (s) => [['撐過', clockText(s.time)], ['等級', s.level], ['趕跑', s.kills]],
  bar: (s) => s.exp / need(s.level),
  status: (s) => (s.picks.length ? '挑一個升級' : s.time < LAST ? '按住往想去的方向走，攻擊是自動的' : '打倒最後的大甲蟲'),
  end: (s) => (s.won ? ['菜園保住了', `趕跑 ${s.kills} 隻蟲，升到 ${s.level} 級。今晚吃沙拉。`] : ['菜被吃光了', `撐了 ${clockText(s.time)}，趕跑 ${s.kills} 隻蟲。`]),
  extra(p, s) {
    skills.slice(0, 7).forEach((k, i) => {
      const [x, y] = [-52 + (i % 3) * 52, -52 + Math.floor(i / 3) * 52];
      const n = s.have[k.id];
      p.ctx.globalAlpha = n ? 1 : 0.3;
      p.box(x - 23, y - 23, 46, 46, 10, '#fffdf8', 2.5);
      p.at(x, y - 3, () => icons[k.id](p), 0.72);
      p.ctx.globalAlpha = 1;
      if (n) p.label(n, x + 15, y + 15, 15);
    });
  },
  draw(p, s, hand, clock) {
    const [ox, oy] = [240 - s.x, 240 - s.y];
    const mod = (v: number, n: number) => ((v % n) + n) % n;
    /* 菜園的地：一畦一畦，跟著鏡頭捲 */
    for (let y = -1; y < 5; y++) p.box(-5, y * 120 + mod(oy, 120), 490, 58, 0, '#c99b6a', 0);
    for (let y = -1; y < 5; y++) for (let x = -1; x < 7; x++) {
      const [cx, cy] = [x * 80 + mod(ox, 80) + 40, y * 120 + mod(oy, 120) + 29];
      const kind = mod(Math.round((cx - ox) / 80) * 3 + Math.round((cy - oy) / 120) * 5, 4);
      if (kind === 0) p.oval(cx, cy, 17, 14, '#8fd07a', 3), p.oval(cx, cy, 8, 7, '#c4ecaa', 0);
      else if (kind === 1) for (const a of [-0.6, 0, 0.6]) p.at(cx, cy + 9, () => p.oval(0, -12, 4.5, 11, '#5fae5f', 2.5), 1, a);
      else if (kind === 2) p.ball(cx, cy, 10, '#ff7f6f', 3), p.line([cx, cy - 10, cx + 4, cy - 15], '#5fae5f', 4);
    }
    const range = wetRange(s);
    if (range) {
      p.ball(240, 240, range, '#8fdcff48', 0);
      p.arc(240, 240, range * (0.55 + (0.5 - s.wet) * 0.9), 0, 6.3, '#ffffffa0', 4);
    }
    for (const g of s.gems) p.at(g.x + ox, g.y + oy, () => p.poly([0, -8, 6, 0, 0, 8, -6, 0], g.worth > 3 ? '#ff8fd0' : g.worth > 1 ? '#6fc9f5' : '#ffe27a', 2.2));
    for (const b of [...s.bugs].sort((a, c) => a.y - c.y)) {
      const [x, y] = [b.x + ox, b.y + oy];
      if (x < -60 || x > 540 || y < -60 || y > 540) continue;
      p.oval(x, y + bugs[b.kind]!.r * 0.95, bugs[b.kind]!.r, 5, '#5b3a4830', 0);
      p.at(x, y, () => { p.ctx.scale(b.x < s.x ? 1 : -1, 1); drawBug(p, b.kind, clock + b.id, b.hit > 0); });
      if (b.kind === 4) {
        const full = bugs[4]!.hp * (0.3 + s.bosses * 0.4);
        p.box(x - 46, y + 58, 92, 12, 6, '#fff', 3);
        p.box(x - 46, y + 58, 92 * Math.max(0.06, Math.min(1, b.hp / full)), 12, 6, '#ff6f86', 3);
      }
    }
    for (const q of s.shots) p.at(q.x + ox, q.y + oy, () => p.oval(0, 0, 9, 5, '#c98f5a', 2.5), 1, Math.atan2(q.vy, q.vx));
    for (const q of s.booms) {
      if (q.t < 0.5) {
        const u = q.t / 0.5;
        p.arc(q.x + ox, q.y + oy, q.r, 0, 6.3, '#ff9f4a90', 3);
        p.at(240 + (q.x + ox - 240) * u, 240 + (q.y + oy - 240) * u - Math.sin(u * Math.PI) * 90, () => pumpkin(p), 1, u * 6);
      } else p.ball(q.x + ox, q.y + oy, q.r * Math.min(1, (q.t - 0.5) * 6), `rgba(255,180,90,${(0.85 - q.t) * 2})`, 0);
    }
    for (const c of carrots(s)) p.at(c.x + ox, c.y + oy, () => carrot(p), 1, c.a + Math.PI / 2);
    /* 倉鼠戴草帽 */
    const walk = Math.hypot(s.vx, s.vy) > 5 ? Math.sin(clock * 13) : 0;
    p.oval(240, 258, 15, 5, '#5b3a4838', 0);
    if (s.hurt <= 0 || Math.sin(clock * 40) > 0) p.at(240, 240 - Math.abs(walk) * 3, () => {
      p.ctx.scale(s.face, 1);
      p.oval(-6, 16, 5, 4 + walk * 1.5, '#e8b98a', 2.5); p.oval(6, 16, 5, 4 - walk * 1.5, '#e8b98a', 2.5);
      p.oval(0, 2, 17, 16, '#f7cfa0', 3); p.oval(4, 8, 10, 7, '#fff3e0', 0);
      p.ball(0, 0, 2.3, O, 0); p.ball(10, 0, 2.3, O, 0); p.line([3, 5, 5, 7, 7, 5], O, 2);
      p.oval(-4, 5, 3.4, 2.4, '#ff9fb0', 0);
      p.oval(1, -10, 21, 5.5, '#ffe08a', 3); p.poly([-9, -11, -6, -22, 8, -22, 11, -11], '#ffe08a', 3); p.line([-8, -13, 10, -13], '#ff7f96', 4);
    }, 1, walk * 0.07);
    p.box(210, 268, 60, 10, 5, '#fff', 2.5);
    p.box(210, 268, 60 * Math.max(0.05, s.hp / HEALTH), 10, 5, s.hp > 35 ? '#7ddc9a' : '#ff6f86', 2.5);
    if (hand.hold && !s.picks.length && Math.hypot(hand.x - 240, hand.y - 240) > 14) p.arc(hand.x, hand.y, 17, 0, 6.3, '#ffffffb0', 5);
    if (!s.picks.length) return;
    p.box(-5, -5, 490, 490, 0, '#5b3a4880', 0);
    p.label('升級了，挑一個', 240, 116, 30);
    s.picks.forEach((k, i) => {
      const [c, skill] = [cardAt(i), skills[k]!];
      p.box(c.x, c.y, c.w, c.h, 18, '#fffdf8', 4);
      p.at(c.x + c.w / 2, c.y + 58, () => icons[skill.id](p), 1.9);
      p.text(skill.name, c.x + c.w / 2, c.y + 122, 22);
      p.text(skill.text, c.x + c.w / 2, c.y + 150, 14.5, '#8a6f86');
      p.text(skill.id === 'snack' ? '吃掉' : s.have[skill.id] ? `升到 ${s.have[skill.id] + 1} 級` : '新的！', c.x + c.w / 2, c.y + 178, 16, '#d9506a');
    });
  },
});
