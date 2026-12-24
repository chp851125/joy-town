import { O } from '../../art/draw';
import { effects, inside, pen, type Button } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const colors = ['#ff6f86', '#5cb8f2', '#ffd23f', '#6cc46a', '#b98af0', '#ff9f4a', '#7de3d6', '#8a5a48', '#ffb3dc', '#5a5f8f'];
const [W, H, SLOT] = [50, 142, 31];
const tools: Button[] = [{ id: 'undo', label: '上一步', x: 70, y: 428, w: 150, h: 42 }, { id: 'again', label: '重來這關', x: 245, y: 428, w: 150, h: 42 }, { id: 'more', label: '借一個空瓶', x: 420, y: 428, w: 150, h: 42 }];
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  let s = rules.open(0, 0, Math.random);
  let picked = -1;
  let flow: { from: number; to: number; color: number; age: number } | undefined;
  let wait = 0;
  let clock = 0;
  const spot = (i: number) => {
    const n = s.tubes.length;
    const first = n > 6 ? Math.ceil(n / 2) : n;
    const [k, count, y] = i < first ? [i, first, n > 6 ? 58 : 140] : [i - first, n - first, 250];
    return { x: 320 + (k - (count - 1) / 2) * 84 - W / 2, y, w: W, h: H };
  };
  const hud = () => kit.hud(s.score, `第 ${s.level + 1}／${rules.levels.length} 關　倒了 ${s.moves} 次`);
  const act = (id: string) => {
    if (wait) return;
    picked = -1;
    if (id === 'again') rules.restart(s);
    const ok = id === 'undo' ? rules.undo(s) : id === 'more' ? rules.addTube(s) : true;
    kit.sound(ok ? 'tap' : 'bad');
    hud();
  };
  return {
    start() {
      s = rules.open(0, 0, Math.random);
      picked = -1;
      wait = 0;
      flow = undefined;
      fx.clear();
      hud();
    },
    update(dt) {
      clock += dt;
      fx.update(dt);
      if (flow && (flow.age += dt) > 0.32) flow = undefined;
      if (!wait || (wait -= dt) > 0) return;
      wait = 0;
      if (s.level + 1 >= rules.levels.length) return kit.end(s.score, '架上的藥水都分好了', '每一瓶都是純色。標籤還沒貼，所以沒人知道喝了會怎樣。');
      s = rules.open(s.level + 1, s.score, Math.random);
      hud();
    },
    draw() {
      p.bg('#5a4f86');
      for (let i = 0; i < 26; i++) p.ball((i * 97) % 640, (i * 61) % 410, 1.6 + Math.abs(Math.sin(clock + i)) * 1.6, '#ffe9a870', 0);
      const rows = s.tubes.length > 6 ? [58, 250] : [140];
      for (const y of rows) p.box(20, y + H - 4, 600, 16, 6, '#b57a42', 4);
      s.tubes.forEach((t, i) => {
        const b = spot(i);
        const y = b.y - (picked === i ? 22 : 0);
        const { ctx } = p;
        p.box(b.x, y, W, H, 20, '#ffffff30', 0);
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(b.x + 4, y, W - 8, H - 4, 17);
        ctx.clip();
        t.forEach((c, k) => {
          const up = y + H - 4 - (k + 1) * SLOT;
          p.box(b.x, up, W, SLOT + 1, 0, colors[c]!, 0);
          if (k === t.length - 1) p.oval(b.x + W / 2, up + 1, W / 2, 4 + Math.sin(clock * 3 + i), '#ffffff50', 0);
        });
        ctx.restore();
        p.box(b.x + 9, y + 14, 6, H - 40, 3, '#ffffff70', 0);
        p.box(b.x, y, W, H, 20, '', 4);
        p.box(b.x - 6, y - 6, W + 12, 13, 6, rules.isFull(t) ? '#ffd23f' : '#e6e0f2', 4);
        if (rules.isFull(t)) p.face(b.x + W / 2, y + H * 0.55, 1.5);
      });
      if (flow) {
        const [a, b] = [spot(flow.from), spot(flow.to)];
        const up = Math.min(a.y, b.y) - 24;
        p.line([a.x + W / 2, a.y, a.x + W / 2, up, b.x + W / 2, up, b.x + W / 2, b.y + H * 0.7], O, 15);
        p.line([a.x + W / 2, a.y, a.x + W / 2, up, b.x + W / 2, up, b.x + W / 2, b.y + H * 0.7], colors[flow.color]!, 9);
      }
      if (!wait && rules.isStuck(s)) p.label('倒不動了，退一步或借一個空瓶', 320, 24, 20, '#e0304a');
      tools.forEach((b) => p.button(b, false, b.id === 'more' ? s.extra : b.id === 'undo' && !s.past.length));
      fx.draw();
    },
    down(at) {
      if (wait) return;
      const b = tools.find((x) => inside(x, at, 3));
      if (b) return act(b.id);
      const i = s.tubes.findIndex((_, k) => inside(spot(k), at, 14));
      if (i < 0) return void (picked = -1);
      if (picked < 0) {
        if (s.tubes[i]!.length && !rules.isFull(s.tubes[i]!)) picked = i;
        return kit.sound('tap');
      }
      const [from, color] = [picked, s.tubes[picked]!.at(-1)!];
      picked = -1;
      if (!rules.move(s, from, i)) {
        /* 倒不過去就改拿這一瓶 */
        if (from !== i && s.tubes[i]!.length && !rules.isFull(s.tubes[i]!)) picked = i;
        return kit.sound('tap');
      }
      flow = { from, to: i, color, age: 0 };
      kit.sound('splash');
      if (rules.isFull(s.tubes[i]!)) {
        kit.sound('good');
        fx.pop(spot(i).x + W / 2, spot(i).y, colors[color]!, 10);
      }
      if (rules.isDone(s.tubes)) {
        wait = 1.6;
        kit.sound('great');
        fx.say(320, 220, `分好了 +${rules.finish(s)}`);
      }
      hud();
    },
    key(code) {
      if (code !== 'KeyZ' && code !== 'Backspace') return false;
      act('undo');
      return true;
    },
  };
};
export default create;
