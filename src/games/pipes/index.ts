import type { Layout } from '../../game-kit/arrange';
import { O } from '../../art/draw';
import { cellAt } from '../../game-kit/grid';
import { effects, pen } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

/** 手機直拿：格子少的關卡把兩邊空白裁掉 */
const [small, middle]: Layout[] = [[80, 0, 480, 480], [40, 0, 560, 480]];
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  let s = rules.create(Math.random);
  let spin = new Map<number, number>();
  let clear = 0;
  let clock = 0;
  const frame = () => {
    const C = Math.min(Math.floor(600 / s.w), Math.floor(430 / s.h), 92);
    return { C, X: (640 - C * s.w) / 2, Y: (480 - C * s.h) / 2 };
  };
  const hud = () => kit.hud(s.score, `第 ${s.level} 關　剩 ${Math.ceil(s.time)} 秒`);
  return {
    phone: () => (s.w < 6 ? small : s.w < 7 ? middle : undefined),
    start() {
      s = rules.create(Math.random);
      spin.clear();
      clear = 0;
      fx.clear();
      hud();
    },
    update(dt) {
      clock += dt;
      fx.update(dt);
      for (const [i, t] of spin) t - dt * 7 > 0 ? spin.set(i, t - dt * 7) : spin.delete(i);
      if (clear) {
        if ((clear -= dt) > 0) return;
        clear = 0;
        s = rules.create(Math.random, s.level + 1, s.score);
        spin = new Map();
      }
      s.time -= dt;
      hud();
      if (s.time <= 0) kit.end(s.score, '水來了', `修到第 ${s.level} 關。還沒接好的地方，現在是噴水池。`);
    },
    draw() {
      const { C, X, Y } = frame();
      const wet = rules.flow(s);
      p.bg('#bfe9f5');
      s.pipes.forEach((pipe, i) => {
        const [x, y] = [X + (i % s.w) * C + C / 2, Y + Math.floor(i / s.w) * C + C / 2];
        p.box(x - C / 2 + 2, y - C / 2 + 2, C - 4, C - 4, 10, '#fff6e6', 2);
        const water = wet.has(i);
        p.at(x, y, () => {
          for (const [width, color] of [[C * 0.38, O], [C * 0.27, water ? '#5ab9ef' : '#d9cfd3']] as const)
            for (let side = 0; side < 4; side++) {
              if (!(pipe & (1 << side))) continue;
              const [dx, dy] = [[0, -1], [1, 0], [0, 1], [-1, 0]][side]!;
              p.line([0, 0, dx! * (C / 2 - width / 2 - 2), dy! * (C / 2 - width / 2 - 2)], color, width);
            }
          if (water) p.ball(Math.sin(clock * 4 + i) * C * 0.06, 0, C * 0.05, '#ffffffc0', 0);
        }, 1, -(spin.get(i) ?? 0) * (Math.PI / 2));
        if (i === s.source) {
          p.ball(x, y, C * 0.25, '#ff7f96');
          p.text('水', x, y + 1, C * 0.24, '#fff');
        }
        if (s.drains.includes(i)) {
          p.ball(x, y, C * 0.25, water ? '#7ddc9a' : '#ffd23f');
          p.face(x, y - 2, C / 75, water ? 'smile' : 'sad');
        }
      });
      fx.draw();
    },
    down(at) {
      if (clear) return;
      const { C, X, Y } = frame();
      const i = cellAt(at, X, Y, C, s.w, s.h);
      if (i < 0) return;
      rules.turn(s, i);
      spin.set(i, 1);
      kit.sound('tap');
      if (!rules.isDone(s)) return;
      const points = rules.reward(s);
      s.score += points;
      clear = 1.6;
      kit.sound('great');
      fx.say(320, 230, `通了！+${points}`);
      hud();
    },
  };
};
export default create;
