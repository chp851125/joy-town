import { mochi } from '../../art/characters';
import { candy, effects, inside, pen } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const hero = await kit.sprite(mochi(false), 48, 1);
  let s = rules.create(Math.random);
  let angle = -Math.PI / 2;
  let fly: { path: number[]; cell: number; far: number; total: number } | undefined;
  let over = 0;
  const { x: ox, y: oy } = rules.ORIGIN;
  const hud = () => kit.hud(s.score, `第 ${s.level} 關，再失手 ${Math.max(4, 7 - Math.floor(s.level / 2)) - s.misses} 次會往下壓`);
  const bubble = (color: number, x: number, y: number, r = rules.R) => {
    p.ball(x, y, r - 1, candy[color - 1]!, 2.5);
    p.ball(x - r * 0.35, y - r * 0.35, r * 0.2, '#ffffffc0', 0);
  };
  const aim = (at: { x: number; y: number }) => {
    if (at.y < oy + 10) angle = Math.max(-Math.PI + 0.18, Math.min(-0.18, Math.atan2(Math.min(-4, at.y - oy), at.x - ox)));
  };
  const shoot = () => {
    if (fly || over) return;
    const { path, cell } = rules.trace(s, angle);
    if (cell < 0) return;
    let total = 0;
    for (let i = 2; i < path.length; i += 2) total += Math.hypot(path[i]! - path[i - 2]!, path[i + 1]! - path[i - 1]!);
    fly = { path, cell, far: 0, total };
    kit.sound('jump');
  };
  const along = (path: number[], far: number) => {
    for (let i = 2; i < path.length; i += 2) {
      const [x1, y1, x2, y2] = path.slice(i - 2, i + 2) as [number, number, number, number];
      const d = Math.hypot(x2 - x1, y2 - y1);
      if (far <= d && d) return [x1 + ((x2 - x1) * far) / d, y1 + ((y2 - y1) * far) / d] as const;
      far -= d;
    }
    return [path.at(-2)!, path.at(-1)!] as const;
  };
  return {
    start() {
      s = rules.create(Math.random);
      fly = undefined;
      over = 0;
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      if (over) {
        if ((over += dt) > 1) kit.end(s.score, '泡泡滿出來了', `打到第 ${s.level} 關。麻糬被泡泡包圍，看起來還挺享受。`);
        return;
      }
      if (kit.held.has('ArrowLeft')) angle = Math.max(-Math.PI + 0.18, angle - dt * 1.5);
      if (kit.held.has('ArrowRight')) angle = Math.min(-0.18, angle + dt * 1.5);
      if (!fly || (fly.far += dt * 1100) < fly.total) return;
      const color = s.now;
      const spots = s.cells.map((_, i) => rules.position(s, i));
      const { popped, fell, pushed } = rules.land(s, fly.cell, Math.random);
      fly = undefined;
      for (const i of [...popped, ...fell]) fx.pop(spots[i]!.x, spots[i]!.y, candy[color - 1]!, 6);
      kit.sound(fell.length ? 'great' : popped.length ? 'good' : pushed ? 'bad' : 'tap');
      if (popped.length) fx.say(320, 250, `+${popped.length * 10 + fell.length * 20}`);
      if (rules.isClear(s)) {
        fx.say(320, 200, '清光了！');
        s = rules.create(Math.random, s.level + 1, s.score + 200);
      }
      if (rules.isLost(s)) over = 0.01;
      hud();
    },
    draw() {
      p.bg('#8494e8');
      const right = 640 - rules.LEFT;
      p.box(rules.LEFT - 6, 0, right - rules.LEFT + 12, 486, 0, '#c3cdff', 4);
      const limit = rules.TOP + rules.ROW_H * (rules.ROWS - 1);
      kit.ctx.setLineDash([8, 8]);
      p.line([rules.LEFT, limit, right, limit], '#ff7f96', 3);
      kit.ctx.setLineDash([]);
      s.cells.forEach((c, i) => c && bubble(c, rules.position(s, i).x, rules.position(s, i).y));
      if (!fly) {
        const { path } = rules.trace(s, angle);
        let total = 0;
        for (let i = 2; i < path.length; i += 2) total += Math.hypot(path[i]! - path[i - 2]!, path[i + 1]! - path[i - 1]!);
        for (let far = 34; far < total; far += 20) p.ball(...along(path, far), 3, '#ffffffd0', 0);
      }
      hero(ox - 74, oy + 6, 0.8);
      p.ball(ox, oy, rules.R + 7, '#fff');
      fly ? bubble(s.now, ...along(fly.path, fly.far)) : bubble(s.now, ox, oy);
      bubble(s.next, ox + 70, oy + 10, 13);
      p.text('換', ox + 100, oy + 11, 16);
      fx.draw();
    },
    down(at) {
      if (inside({ x: ox + 48, y: oy - 14, w: 70, h: 48 }, at)) {
        if (!fly) rules.swap(s);
        return kit.sound('tap');
      }
      aim(at);
    },
    move: aim,
    up(at) {
      if (at.y > oy + 10 || inside({ x: ox + 48, y: oy - 14, w: 70, h: 48 }, at)) return;
      aim(at);
      shoot();
    },
    key(code) {
      if (code === 'Space' || code === 'ArrowUp') shoot();
      else if (code === 'ArrowDown') !fly && rules.swap(s);
      else return code === 'ArrowLeft' || code === 'ArrowRight';
      return true;
    },
  };
};
export default create;
