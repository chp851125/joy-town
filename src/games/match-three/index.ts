import { cellAt } from '../../game-kit/grid';
import { candy, effects, pen } from '../../game-kit/pen';
import { snacks } from '../../game-kit/snacks';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const [C, X, Y] = [55, 100, 20];
const look = [0, 3, 5, 8, 9, 10];
const tints = ['#ffe3e3', '#fff0f6', '#ffedd9', '#e5f8e0', '#e0f3ff', '#eee4fb'];
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  let s = rules.create(Math.random);
  let phase: 'idle' | 'gone' | 'fall' = 'idle';
  let wait = 0;
  let picked = -1;
  let from = -1;
  let idle = 0;
  let clock = 0;
  const mid = (i: number) => [X + (i % rules.N) * C + C / 2, Y + Math.floor(i / rules.N) * C + C / 2] as const;
  const hud = () => kit.hud(s.score, `剩 ${Math.ceil(s.time)} 秒，最高連鎖 ${s.best}`);
  const gone = (cells: number[]) => {
    for (const i of cells) fx.pop(...mid(i), candy[i % 6]!, 4);
    const [x, y] = mid(cells[Math.floor(cells.length / 2)]!);
    fx.say(x, y, `+${cells.length * 5 * s.chain}`);
    kit.sound(s.chain > 2 || cells.length > 6 ? 'great' : 'good');
    phase = 'gone';
    wait = 0.16;
    hud();
  };
  const swap = (a: number, b: number) => {
    picked = from = -1;
    idle = 0;
    const cells = rules.play(s, a, b);
    cells ? gone(cells) : kit.sound('bad');
  };
  return {
    start() {
      s = rules.create(Math.random);
      phase = 'idle';
      picked = from = -1;
      idle = 0;
      fx.clear();
      hud();
    },
    update(dt) {
      clock += dt;
      fx.update(dt);
      s.time = Math.max(0, s.time - dt);
      hud();
      for (const g of s.gems) if (g) g.drop = Math.max(0, g.drop - dt * 14);
      if (phase === 'gone' && (wait -= dt) <= 0) {
        rules.fall(s, Math.random);
        phase = 'fall';
      } else if (phase === 'fall' && s.gems.every((g) => !g?.drop)) {
        const cells = rules.clear(s);
        if (cells) gone(cells);
        else {
          phase = 'idle';
          if (!rules.moves(s).length) {
            fx.say(320, 230, '沒得換了，重新上菜');
            rules.remix(s, Math.random);
          }
        }
      } else if (phase === 'idle') {
        idle += dt;
        if (!s.time) kit.end(s.score, '時間到', `拿到 ${s.score} 分，最高 ${s.best} 連鎖。水果們排隊排得很累。`);
      }
    },
    draw() {
      p.bg('#ffb8c9');
      p.box(X - 9, Y - 9, C * rules.N + 18, C * rules.N + 18, 16, '#fff6f8', 4);
      const hint = phase === 'idle' && idle > 5 ? rules.moves(s)[0] : undefined;
      kit.ctx.save();
      kit.ctx.beginPath();
      kit.ctx.rect(X - 4, Y - 4, C * rules.N + 8, C * rules.N + 8);
      kit.ctx.clip();
      s.gems.forEach((g, i) => {
        if (!g) return;
        const [x, my] = mid(i);
        const y = my - g.drop * C;
        const hop = hint?.includes(i) ? Math.sin(clock * 9) * 3 : 0;
        p.box(x - 25, y - 25 + hop, 50, 50, 14, i === picked ? '#ffe27a' : tints[g.kind]!, i === picked ? 3 : 0);
        if (g.power === 'rainbow') candy.slice(0, 5).forEach((c, n) => p.ball(x, y + hop, 21 - n * 4, c, n ? 0 : 3));
        else p.at(x, y + hop, () => snacks[look[g.kind]!]!(p), 1);
        if (g.power === 'bomb') p.arc(x, y + hop, 22, clock * 3, clock * 3 + 4.6, '#ff5d73', 4);
      });
      kit.ctx.restore();
      p.box(30, 24, 26, 432, 13, '#fff');
      const h = 424 * (s.time / rules.ROUND);
      if (h > 8) p.box(34, 452 - h, 18, h, 9, s.time < 15 ? '#ff5d73' : '#7ddc9a', 0);
      fx.draw();
    },
    down(at) {
      const i = cellAt(at, X, Y, C, rules.N, rules.N);
      if (phase !== 'idle' || i < 0) return;
      if (picked >= 0 && rules.near(picked, i)) return swap(picked, i);
      picked = from = i;
      kit.sound('tap');
    },
    move(at) {
      const i = cellAt(at, X, Y, C, rules.N, rules.N);
      if (phase === 'idle' && from >= 0 && i >= 0 && rules.near(from, i)) swap(from, i);
    },
    up: () => void (from = -1),
  };
};
export default create;
