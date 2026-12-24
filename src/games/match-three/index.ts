import { cellAt } from '../../game-kit/grid';
import { candy, effects, menu, pen } from '../../game-kit/pen';
import { snacks } from '../../game-kit/snacks';
import type { CreateGame } from '../../game-kit/types';
import { progress } from '../../lib/store';
import * as rules from './logic';

const [C, X, Y] = [55, 100, 20];
const look = [0, 3, 5, 8, 9, 10];
const tints = ['#ffe3e3', '#fff0f6', '#ffedd9', '#e5f8e0', '#e0f3ff', '#eee4fb'];
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const saved = () => {
    const value = progress.get('match-three');
    return typeof value === 'number' && Number.isInteger(value) && value > 0 && value < rules.levels.length ? value : 0;
  };
  let choose = menu(p, '選一種玩法', ['九十秒衝分', '過關模式']);
  let ready = false;
  let won = 0;
  let s = rules.create(Math.random);
  let phase: 'idle' | 'gone' | 'fall' = 'idle';
  let wait = 0;
  let picked = -1;
  let from = -1;
  let idle = 0;
  let clock = 0;
  const mid = (i: number) => [X + (i % rules.N) * C + C / 2, Y + Math.floor(i / rules.N) * C + C / 2] as const;
  const hud = () => !ready ? kit.hud(0, '選一種玩法') : s.goal ? kit.hud(s.score, `第 ${s.goal.level + 1}／${rules.levels.length} 關　還能換 ${s.goal.moves} 次`) : kit.hud(s.score, `剩 ${Math.ceil(s.time)} 秒，最高連鎖 ${s.best}`);
  const begin = (i: number) => {
    if (i < 0) return;
    s = i ? rules.openLevel(saved(), 0, Math.random) : rules.create(Math.random);
    ready = true;
    kit.sound('good');
    hud();
  };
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
      choose = menu(p, '選一種玩法', ['九十秒衝分', `過關模式（第 ${saved() + 1} 關）`]);
      ready = false;
      won = 0;
      phase = 'idle';
      picked = from = -1;
      idle = 0;
      fx.clear();
      hud();
    },
    update(dt) {
      clock += dt;
      fx.update(dt);
      if (!ready) return;
      if (!s.goal) s.time = Math.max(0, s.time - dt);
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
        if (won) {
          if ((won -= dt) > 0) return;
          won = 0;
          const next = s.goal!.level + 1;
          progress.set('match-three', next % rules.levels.length);
          if (next >= rules.levels.length) return kit.end(s.score, '全部過關', '水果都收進籃子裡了。冰箱終於關得起來。');
          s = rules.openLevel(next, s.score, Math.random);
          idle = 0;
        } else if (rules.isWon(s)) {
          const extra = 100 + s.goal!.moves * 20;
          s.score += extra;
          won = 1.6;
          kit.sound('great');
          fx.say(320, 230, `過關 +${extra}`);
        } else if (rules.isLost(s)) kit.end(s.score, `停在第 ${s.goal!.level + 1} 關`, '差一點點。進度有記住，下次從這一關開始。');
        else if (!s.time) kit.end(s.score, '時間到', `拿到 ${s.score} 分，最高 ${s.best} 連鎖。水果們排隊排得很累。`);
      }
    },
    draw() {
      p.bg('#ffb8c9');
      p.box(X - 9, Y - 9, C * rules.N + 18, C * rules.N + 18, 16, '#fff6f8', 4);
      if (!ready) return choose.draw();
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
        if (s.goal?.ice[i]) { p.box(x - 26, my - 26, 52, 52, 10, '#bfe9ff90', 2.5); p.line([x - 17, my - 8, x - 6, my - 19], '#fff', 4); }
        if (g.power === 'bomb') p.arc(x, y + hop, 22, clock * 3, clock * 3 + 4.6, '#ff5d73', 4);
      });
      kit.ctx.restore();
      if (s.goal) {
        p.box(552, 20, 82, 98, 16, '#fff', 4);
        p.text('還能換', 593, 42, 16);
        p.text(s.goal.moves, 593, 82, 40, s.goal.moves < 5 ? '#e0304a' : undefined);
        const ice = s.goal.ice.filter(Boolean).length;
        const { want } = rules.levels[s.goal.level]!;
        want.forEach(([kind], i) => {
          p.box(552, 132 + i * 74, 82, 66, 14, '#fff', 3);
          p.at(576, 165 + i * 74, () => snacks[look[kind]!]!(p), 0.8);
          p.text(s.goal!.want[kind] || '✓', 613, 166 + i * 74, 22);
        });
        if (rules.levels[s.goal.level]!.ice) {
          const y = 132 + want.length * 74;
          p.box(552, y, 82, 66, 14, '#fff', 3);
          p.box(561, y + 18, 30, 30, 7, '#bfe9ff', 3);
          p.text(ice || '✓', 613, y + 34, 22);
        }
      } else {
        p.box(30, 24, 26, 432, 13, '#fff');
        const h = 424 * (s.time / rules.ROUND);
        if (h > 8) p.box(34, 452 - h, 18, h, 9, s.time < 15 ? '#ff5d73' : '#7ddc9a', 0);
      }
      fx.draw();
    },
    down(at) {
      if (!ready) return begin(choose.pick(at));
      if (won) return;
      const i = cellAt(at, X, Y, C, rules.N, rules.N);
      if (phase !== 'idle' || i < 0) return;
      if (picked >= 0 && rules.near(picked, i)) return swap(picked, i);
      picked = from = i;
      kit.sound('tap');
    },
    move(at) {
      if (!ready) return;
      const i = cellAt(at, X, Y, C, rules.N, rules.N);
      if (phase === 'idle' && from >= 0 && i >= 0 && rules.near(from, i)) swap(from, i);
    },
    up: () => void (from = -1),
    key(code) {
      if (ready) return false;
      begin(choose.key(code));
      return true;
    },
  };
};
export default create;
