import { curlyHead } from '../../art/characters';
import { O } from '../../art/draw';
import { effects, inside, pen, type Button } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const [CX, CY, ZOOM] = [220, 238, 1.55];
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const face = await kit.sprite(curlyHead(), 48, 1.9);
  let s = rules.create(Math.random);
  let mouse = { x: 400, y: 200 };
  let down = false;
  let tufts: { x: number; y: number; vx: number; vy: number; r: number }[] = [];
  const grow: Button = { id: 'grow', label: '', x: 474, y: 330, w: 150, h: 46 };
  const go: Button = { id: 'go', label: '', x: 474, y: 390, w: 150, h: 56 };
  const dyes = rules.colors.map((_, i) => ({ x: 498 + (i % 3) * 51, y: 226 + Math.floor(i / 3) * 52 }));
  const hud = () => kit.hud(s.score, `第 ${s.round}／${rules.ROUNDS} 位：${rules.styles[s.style]!.name}，剩 ${Math.ceil(s.time)} 秒`);
  const outline = (list: number[], cx: number, cy: number, zoom: number) => list.flatMap((r, i) => [cx + Math.cos(rules.angleOf(i)) * r * zoom, cy + Math.sin(rules.angleOf(i)) * r * zoom]);
  const cutTo = (at: { x: number; y: number }) => {
    /* 滑太快時補中間的點，才不會漏剪 */
    const count = Math.max(1, Math.ceil(Math.hypot(at.x - mouse.x, at.y - mouse.y) / 8));
    for (let i = 1; i <= count; i++) {
      const [x, y] = [mouse.x + ((at.x - mouse.x) * i) / count, mouse.y + ((at.y - mouse.y) * i) / count];
      if (rules.cut(s, (x - CX) / ZOOM, (y - CY) / ZOOM) > 4 && tufts.length < 60) tufts.push({ x, y, vx: (x - CX) * 0.5, vy: -40, r: 9 });
    }
    mouse = { x: at.x, y: at.y };
  };
  const press = () => {
    if (s.phase === 'cut') {
      rules.finish(s);
      kit.sound(s.result > 80 ? 'great' : s.result > 50 ? 'good' : 'bad');
    } else if (!rules.next(s, Math.random)) return kit.end(s.score, '今天剪完了', `五位客人，拿到 ${s.score} 分。${s.score > 420 ? '預約已經排到明年春天。' : '頭髮會再長，沒關係。'}`);
    hud();
  };
  return {
    start() {
      s = rules.create(Math.random);
      tufts = [];
      down = false;
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      const before = s.phase;
      rules.step(s, dt);
      if (before !== s.phase) kit.sound('good');
      for (const t of tufts) {
        t.vy += 500 * dt;
        t.x += t.vx * dt;
        t.y += t.vy * dt;
      }
      tufts = tufts.filter((t) => t.y < 500);
      hud();
    },
    draw() {
      p.bg('#aeeedd');
      p.box(24, 14, 392, 452, 30, '#d9f7ef', 4);
      const wool = outline(s.hair, CX, CY, ZOOM);
      const color = rules.colors[s.color]!;
      p.poly(wool, color, 5);
      for (let i = 0; i < wool.length; i += 4) p.ball(CX + (wool[i]! - CX) * 0.93, CY + (wool[i + 1]! - CY) * 0.93, 11, color, 0);
      for (let i = 0; i < 26; i++) {
        const [a, q] = [i * 2.4, 62 + ((i * 17) % 50)];
        if (q * 1.12 < s.hair[Math.round((((a % (Math.PI * 2)) / (Math.PI * 2)) * rules.N)) % rules.N]!) p.arc(CX + Math.cos(a) * q * ZOOM, CY + Math.sin(a) * q * ZOOM, 7, a, a + 4, '#d9cbd0', 2.5);
      }
      if (s.phase === 'cut') {
        kit.ctx.setLineDash([10, 9]);
        p.line([...outline(s.goal, CX, CY, ZOOM), ...outline(s.goal, CX, CY, ZOOM).slice(0, 2)], '#ff5d73', 4);
        kit.ctx.setLineDash([]);
      }
      face(CX, CY + 6, 1.7);
      p.box(474, 14, 150, 164, 16, '#fffdf8');
      p.text(rules.styles[s.style]!.name, 549, 34, 20);
      p.poly(outline(s.goal, 549, 114, 0.66), rules.colors[s.wantColor]!, 3);
      face(549, 116, 0.72);
      p.text('染色', 549, 191, 14);
      dyes.forEach((d, i) => p.ball(d.x, d.y, 20, rules.colors[i]!, s.color === i ? 6 : 3));
      p.button({ ...grow, label: `生髮水 ${s.tonic}` }, false, !s.tonic || s.phase !== 'cut');
      p.button({ ...go, label: s.phase === 'cut' ? '剪好了' : s.round < rules.ROUNDS ? '下一位' : '看結果' }, true);
      for (const t of tufts) p.ball(t.x, t.y, t.r, color, 2.5);
      if (s.phase === 'show') p.label(`${s.result} 分　${s.result > 85 ? '超滿意' : s.result > 65 ? '很可愛' : s.result > 40 ? '很有個性' : '……戴帽子好了'}`, CX, 434, 28);
      else if (mouse.x < 430)
        p.at(mouse.x, mouse.y, () => {
          for (const d of [-1, 1]) {
            p.line([0, 0, d * (down ? 5 : 12), -26], O, 8);
            p.line([0, 0, d * (down ? 5 : 12), -26], '#fff', 3.5);
            p.ball(d * 9, 13, 8, '#ff6f86');
          }
        }, 1, 0.5);
      if (s.phase === 'cut' && s.time > 36) p.label('沿著紅色虛線，把外面的毛剪掉', CX, 446, 20);
      fx.draw();
    },
    down(at) {
      if (inside(go, at, 2)) return press();
      if (s.phase !== 'cut') return;
      if (inside(grow, at, 2)) return kit.sound(rules.grow(s) ? 'good' : 'bad');
      const dye = dyes.findIndex((d) => Math.hypot(d.x - at.x, d.y - at.y) < 25);
      if (dye >= 0) {
        s.color = dye;
        return kit.sound('tap');
      }
      down = true;
      mouse = { x: at.x, y: at.y };
      cutTo(at);
      kit.sound('tap');
    },
    move(at) {
      if (down) cutTo(at);
      else mouse = { x: at.x, y: at.y };
    },
    up: () => void (down = false),
    key(code) {
      if (code !== 'Enter' && code !== 'Space') return false;
      press();
      return true;
    },
  };
};
export default create;
