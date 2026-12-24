import { plopHead } from '../../art/characters';
import { O } from '../../art/draw';
import { guests } from '../../art/guests';
import { effects, inside, pen, type Rect } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const tints = ['#ffe27a', '#ff9f90', '#a5dcf7'];
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const [boss, ...faces] = await Promise.all([plopHead(), ...guests].map((x) => kit.sprite(x, 56, 1)));
  let s = rules.create();
  let clock = 0;
  let drag: { q: number; x: number; y: number; sx: number; sy: number; moved: boolean } | undefined;
  let picked = -1;
  const pools = [0, 1, 2].map((i): Rect => ({ x: 14 + i * 208, y: 40, w: 196, h: 236 }));
  const taps = pools.map((r) => [{ x: r.x + 8, y: r.y + 190, w: 86, h: 40 }, { x: r.x + 102, y: r.y + 190, w: 86, h: 40 }]);
  const seat = (i: number): Rect => ({ x: 116 + i * 130, y: 322, w: 124, h: 146 });
  const hud = () => kit.hud(s.score, `${'♥'.repeat(Math.max(0, s.hearts))}　剩 ${Math.ceil(s.time)} 秒，招待 ${s.served} 位`);
  const enter = (q: number, i: number) => {
    const guest = s.queue[q];
    if (!guest || i < 0) return;
    const ok = rules.enter(s, q, i);
    kit.sound(ok ? 'jump' : 'bad');
    if (!ok) fx.say(pools[i]!.x + 98, 140, '有人在泡');
    else if (!rules.fits(s.pools[i]!.heat, guest.want)) fx.say(pools[i]!.x + 98, 100, '水溫不太對');
  };
  return {
    start() {
      s = rules.create();
      drag = undefined;
      picked = -1;
      fx.clear();
      hud();
    },
    update(dt) {
      clock += dt;
      fx.update(dt);
      const chosen = s.queue[drag?.q ?? picked];
      for (const e of rules.step(s, dt, Math.random)) {
        if (e.type === 'done') {
          fx.say(pools[e.pool]!.x + 98, 90, `+${e.points}`);
          kit.sound(e.points > 40 ? 'great' : 'good');
        } else kit.sound(e.type === 'leave' ? 'bad' : 'tap');
      }
      /* 隊伍有人離開時，手上那位的編號會變 */
      const now = chosen ? s.queue.indexOf(chosen) : -1;
      if (drag) now < 0 ? (drag = undefined) : (drag.q = now);
      picked = now >= 0 && picked >= 0 ? now : -1;
      hud();
      if (rules.isOver(s)) kit.end(s.score, s.hearts > 0 ? '打烊了' : '客人都走光了', `招待了 ${s.served} 位客人。${s.hearts > 0 ? '噗通終於可以自己泡了。' : '噗通說水是熱的，心是涼的。'}`);
    },
    draw() {
      p.bg('#e2f7f3');
      for (let x = 0; x < 640; x += 40) p.line([x, 0, x, 300], '#c4ebe4', 2);
      for (let y = 20; y < 300; y += 40) p.line([0, y, 640, y], '#c4ebe4', 2);
      pools.forEach((r, i) => {
        const pool = s.pools[i]!;
        const kind = pool.heat >= 41 ? 1 : pool.heat >= 34 ? 0 : 2;
        const [x, y] = [r.x + 98, r.y + 96];
        if (pool.guest) faces[pool.guest.kind]!(x, y - 14 + Math.sin(clock * 2 + i) * 3, 0.98);
        p.box(r.x + 6, y + 4, r.w - 12, 66, 16, ['#8fdcc8', '#ffb09c', '#8fd0f2'][kind]!, 4);
        for (let n = 0; n < 3; n++) p.arc(r.x + 45 + n * 52, y + 24, 12, Math.PI + 0.3, -0.3, '#ffffffb0', 4);
        p.box(r.x, y + 50, r.w, 34, 8, '#e0a468', 4);
        if (pool.heat > 38) for (let n = 0; n < 3; n++) p.ball(r.x + 40 + n * 56, y - 10 - ((clock * 24 + n * 21) % 60), 8, '#ffffff90', 0);
        p.box(r.x + 48, r.y - 28, 100, 34, 12, tints[kind]!);
        p.text(`${Math.round(pool.heat)}°`, x, r.y - 10, 22);
        if (pool.guest) {
          const ok = rules.fits(pool.heat, pool.guest.want);
          p.label(ok ? '♪ 舒服' : rules.wants[pool.guest.want]!.low > pool.heat ? '好冷' : '好燙', x + 58, y - 54, 18);
          p.box(r.x + 20, y + 60, 156, 13, 6, '#fff', 2);
          p.box(r.x + 22, y + 62, 152 * Math.max(0.03, 1 - pool.soak / rules.SOAK), 9, 4, '#7ddc9a', 0);
        }
        p.box(taps[i]![0]!.x, taps[i]![0]!.y, 86, 40, 12, '#ff9f90');
        p.text('加熱水', taps[i]![0]!.x + 43, taps[i]![0]!.y + 21, 18);
        p.box(taps[i]![1]!.x, taps[i]![1]!.y, 86, 40, 12, '#a5dcf7');
        p.text('加冷水', taps[i]![1]!.x + 43, taps[i]![1]!.y + 21, 18);
      });
      p.box(-10, 308, 660, 190, 0, '#f3d6ae', 4);
      boss(56, 396, 0.95);
      s.queue.forEach((g, i) => {
        const r = seat(i);
        if (picked === i) p.box(r.x, r.y, r.w, r.h, 14, '#ffe27a');
        if (!(drag?.moved && drag.q === i)) faces[g.kind]!(r.x + 62, r.y + 72, 0.9);
        p.box(r.x + 16, r.y + 102, 92, 27, 10, tints[g.want]!, 2.5);
        p.text(rules.wants[g.want]!.name, r.x + 62, r.y + 116, 17);
        const left = Math.max(0, g.patience / g.full);
        p.box(r.x + 16, r.y + 133, 92, 10, 5, '#fff', 2);
        if (left > 0.05) p.box(r.x + 18, r.y + 135, 88 * left, 6, 3, left > 0.35 ? '#7ddc9a' : '#ff6f86', 0);
      });
      if (!s.queue.length) p.text('等客人上門…', 370, 396, 22, '#b08a66');
      else if (!s.served && !drag) p.text('把客人拖進適合的池子', 370, 330, 17, O);
      if (drag?.moved) faces[s.queue[drag.q]!.kind]!(drag.x, drag.y, 1);
      fx.draw();
    },
    down(at) {
      for (let i = 0; i < 3; i++) for (const hot of [0, 1]) if (inside(taps[i]![hot]!, at, 2)) {
        rules.pour(s, i, !hot);
        return kit.sound('tap');
      }
      const q = s.queue.findIndex((_, i) => inside(seat(i), at));
      if (q >= 0) drag = { q, x: at.x, y: at.y, sx: at.x, sy: at.y, moved: false };
      else if (picked >= 0) {
        enter(picked, pools.findIndex((r) => inside(r, at)));
        picked = -1;
      }
    },
    move(at) {
      if (!drag) return;
      if (Math.hypot(at.x - drag.sx, at.y - drag.sy) > 8) drag.moved = true;
      Object.assign(drag, { x: at.x, y: at.y });
    },
    up(at) {
      if (!drag) return;
      if (drag.moved) enter(drag.q, pools.findIndex((r) => inside(r, at)));
      else picked = picked === drag.q ? -1 : drag.q;
      drag = undefined;
    },
  };
};
export default create;
