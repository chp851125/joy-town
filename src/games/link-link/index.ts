import { cellAt } from '../../game-kit/grid';
import { effects, inside, pen, type Button } from '../../game-kit/pen';
import { snacks } from '../../game-kit/snacks';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const [C, X, Y] = [45, 5, 12];
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  let s = rules.create(Math.random);
  let picked = -1;
  let lines: { path: number[]; t: number }[] = [];
  let tip: number[] = [];
  let tipTime = 0;
  let clear = 0;
  const buttons: Button[] = [{ id: 'tip', label: '', x: 400, y: 432, w: 110, h: 38 }, { id: 'mix', label: '', x: 520, y: 432, w: 110, h: 38 }];
  const mid = (i: number) => [X + (i % rules.W) * C + C / 2, Y + Math.floor(i / rules.W) * C + C / 2] as const;
  const hud = () => kit.hud(s.score, `第 ${s.level} 關，剩 ${Math.ceil(s.time)} 秒`);
  const act = (id: string) => {
    const ok = id === 'tip' ? s.hints > 0 : s.mixes > 0;
    kit.sound(ok ? 'tap' : 'bad');
    if (!ok) return;
    if (id === 'tip') {
      s.hints--;
      tip = rules.findPair(s) ?? [];
      tipTime = 2;
    } else {
      s.mixes--;
      do rules.mix(s, Math.random);
      while (!rules.isClear(s) && !rules.findPair(s));
    }
  };
  return {
    start() {
      s = rules.create(Math.random);
      picked = -1;
      lines = [];
      clear = tipTime = 0;
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      for (const x of lines) x.t -= dt;
      lines = lines.filter((x) => x.t > 0);
      tipTime = Math.max(0, tipTime - dt);
      if (clear) {
        if ((clear -= dt) > 0) return;
        clear = 0;
        s = rules.create(Math.random, s.level + 1, s.score + Math.ceil(s.time) * 2, Math.min(5, s.hints + 1), Math.min(4, s.mixes + 1));
      }
      s.since += dt;
      s.time = Math.max(0, s.time - dt);
      hud();
      if (!s.time) kit.end(s.score, '時間到', `連到第 ${s.level} 關。剩下的點心只好自己找伴。`);
    },
    draw() {
      p.bg('#a9d8c4');
      p.box(X + C - 8, Y + C - 8, C * (rules.W - 2) + 16, C * (rules.H - 2) + 16, 14, '#c2e8d8', 3);
      s.cells.forEach((kind, i) => {
        if (kind < 0) return;
        const [x, y] = mid(i);
        p.box(x - C / 2 + 2, y - C / 2 + 4, C - 4, C - 5, 9, '#e0a468', 2.5);
        p.box(x - C / 2 + 2, y - C / 2 + 1, C - 4, C - 5, 9, i === picked || (tipTime && tip.includes(i)) ? '#ffe27a' : '#fffdf8', 2.5);
        p.at(x, y - 2, () => snacks[kind]!(p), 0.8);
      });
      for (const { path } of lines) {
        const points = path.flatMap((i) => [...mid(i)]);
        p.line(points, '#fff', 11);
        p.line(points, '#ff6f86', 6);
      }
      p.button({ ...buttons[0]!, label: `提示 ${s.hints}` }, false, !s.hints);
      p.button({ ...buttons[1]!, label: `重排 ${s.mixes}` }, false, !s.mixes);
      p.text('兩個一樣、線最多轉兩個彎就能消', 160, 452, 16);
      fx.draw();
    },
    down(at) {
      if (clear) return;
      const b = buttons.find((x) => inside(x, at, 3));
      if (b) return act(b.id);
      const i = cellAt(at, X, Y, C, rules.W, rules.H);
      if (i < 0 || s.cells[i]! < 0) return;
      const path = picked >= 0 ? rules.link(s, picked, i, Math.random) : undefined;
      if (!path) {
        picked = picked === i ? -1 : i;
        return kit.sound('tap');
      }
      lines.push({ path, t: 0.3 });
      for (const q of [picked, i]) fx.pop(...mid(q), '#ffd23f', 6);
      if (s.combo > 1) fx.say(...mid(i), `連續 ${s.combo}`);
      picked = -1;
      tipTime = 0;
      kit.sound('good');
      if (rules.isClear(s)) {
        clear = 1.3;
        kit.sound('great');
        fx.say(320, 220, '全部連完！');
      }
      hud();
    },
  };
};
export default create;
