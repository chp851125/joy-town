import { cellAt } from '../../game-kit/grid';
import { effects, inside, pen, type Button } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  let s = rules.create(Math.random);
  let clear = 0;
  let hints = 3;
  let tip = { at: -1, t: 0 };
  let glow = s.lit.map(Number);
  const buttons: Button[] = [{ id: 'tip', label: '', x: 500, y: 180, w: 120, h: 48 }, { id: 'reset', label: '重來', x: 500, y: 242, w: 120, h: 48 }];
  const C = () => 400 / s.n;
  const [X, Y] = [70, 40];
  const hud = () => kit.hud(s.score, `第 ${s.level}／${rules.LEVELS} 棟　按了 ${s.moves} 下，最少約 ${s.par} 下`);
  return {
    start() {
      s = rules.create(Math.random);
      glow = s.lit.map(Number);
      clear = 0;
      hints = 3;
      tip.t = 0;
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      tip.t = Math.max(0, tip.t - dt);
      glow = s.lit.map((x, i) => (glow[i] ?? 0) + (Number(x) - (glow[i] ?? 0)) * Math.min(1, dt * 14));
      if (!clear || (clear -= dt) > 0) return;
      clear = 0;
      if (s.level >= rules.LEVELS) return kit.end(s.score, '全鎮熄燈', '十棟樓都睡了，電費省下一大筆。');
      s = rules.create(Math.random, s.level + 1, s.score);
      glow = s.lit.map(Number);
      hud();
    },
    draw() {
      p.bg('#3f3e78');
      for (let i = 0; i < 26; i++) p.ball((i * 113) % 640, (i * 67) % 480, 2, '#ffffff90', 0);
      p.ball(572, 76, 34, '#ffe9a8', 0);
      p.ball(558, 68, 30, '#3f3e78', 0);
      p.box(X - 20, Y - 20, 440, 480, 16, '#c98b8b', 5);
      p.box(X + 170, 446, 60, 50, 6, '#8a5f6e');
      const c = C();
      s.lit.forEach((_, i) => {
        const [x, y] = [X + (i % s.n) * c, Y + Math.floor(i / s.n) * c];
        const g = glow[i]!;
        p.box(x + 7, y + 7, c - 14, c - 14, 12, '#5b5aa8', 4);
        kit.ctx.globalAlpha = g;
        p.box(x + 9, y + 9, c - 18, c - 18, 10, '#ffe27a', 0);
        kit.ctx.globalAlpha = 1;
        p.line([x + c / 2, y + 9, x + c / 2, y + c - 9], '#5b3a4860', 3);
        if (g > 0.5) p.face(x + c / 2, y + c / 2, c / 62, 'wow');
        else p.text('z', x + c / 2 + 8, y + c / 2 - 6, c * 0.22, '#a9a8e0');
        if (tip.t && tip.at === i) p.box(x + 2, y + 2, c - 4, c - 4, 14, '', 7);
      });
      p.button({ ...buttons[0]!, label: `提示 ${hints}` }, false, !hints);
      p.button(buttons[1]!);
      fx.draw();
    },
    down(at) {
      if (clear) return;
      const b = buttons.find((x) => inside(x, at, 3));
      if (b?.id === 'reset') {
        rules.reset(s);
        kit.sound('tap');
        return hud();
      }
      if (b) {
        if (!hints) return kit.sound('bad');
        hints--;
        tip = { at: rules.solution(s)[0] ?? -1, t: 2 };
        return kit.sound('tap');
      }
      const i = cellAt(at, X, Y, C(), s.n, s.n);
      if (i < 0) return;
      rules.tap(s, i);
      kit.sound('tap');
      if (rules.isDone(s)) {
        const points = rules.reward(s);
        s.score += points;
        clear = 1.4;
        kit.sound('great');
        fx.say(270, 220, `晚安 +${points}`);
      }
      hud();
    },
  };
};
export default create;
