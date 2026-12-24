import { O } from '../../art/draw';
import { effects, inside, pen, type Button, type Pen } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import { layer, type Point } from '../../game-kit/wipe';
import * as rules from './logic';

const scenes: ((p: Pen) => void)[] = [
  (p) => {
    p.bg('#ffe9c9');
    for (let y = 0; y < 6; y++) for (let x = -1; x < 7; x++) p.box(x * 110 + (y % 2) * 55 + 4, y * 80 + 4, 102, 72, 12, ['#ffd0b3', '#ffc2a0', '#ffdcc4'][(x + y * 2 + 3) % 3]!, 3);
    p.box(220, 170, 200, 130, 24, '#6fc9f5', 5);
    p.text('歡迎泡湯', 320, 235, 40, '#fff');
  },
  (p) => {
    p.bg('#c9ecd4');
    for (const x of [180, 460]) { p.ball(x, 385, 48, '#5b4a66', 5); p.ball(x, 385, 20, '#fff6e6', 4); }
    p.box(90, 140, 460, 230, 22, '#ff8fab', 5);
    p.box(150, 190, 220, 110, 14, '#dff3ff', 5);
    for (let i = 0; i < 8; i++) p.box(60 + i * 65, 60, 65, 90, 14, i % 2 ? '#fff' : '#ffd23f', 4);
    p.star(460, 250, 48);
  },
  (p) => {
    p.bg('#bfe6fb');
    p.box(290, 380, 60, 120, 8, '#c98b4c', 5);
    p.oval(320, 230, 262, 172, '#ffd23f', 6);
    p.oval(320, 230, 228, 140, '#fffdf8', 4);
    p.text('童樂町', 320, 210, 92, '#ff6f86');
    p.face(320, 300, 2.4, 'smile');
  },
  (p) => {
    p.bg('#e4d7f7');
    p.oval(320, 415, 230, 26, '#00000018', 0);
    p.poly([105, 96, 535, 96, 485, 410, 155, 410], '#e8b06e', 6);
    for (let i = 1; i < 7; i++) p.line([105 + i * 61.4, 100, 155 + i * 47, 406], '#b57a42', 4);
    for (const [y, w] of [[170, 392], [330, 342]] as const) p.box(320 - w / 2 - 12, y, w + 24, 26, 8, '#8fd0f2', 5);
  },
];
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  let s = rules.create();
  let nozzle: rules.Nozzle = 'wide';
  let at: Point | undefined;
  let last: Point | undefined;
  let clear = 0;
  let clock = 0;
  let beep = 0;
  const shape = (q: Pen, color: string, alpha: number) => {
    q.ctx.globalAlpha = alpha;
    q.ctx.fillStyle = color;
    for (let y = 0; y < 480; y += 4) for (let x = 0; x < 640; x += 4) if (rules.inScene[s.scene]!(x + 2, y + 2)) q.ctx.fillRect(x, y, 4.3, 4.3);
    q.ctx.globalAlpha = 1;
  };
  const dust = layer(640, 480, (q) => {
    shape(q, '#8d7f6d', 0.86);
    for (let i = 0; i < 260; i++) {
      const [x, y] = [(i * 173.3) % 640, (i * 97.7) % 480];
      if (rules.inScene[s.scene]!(x, y)) q.ball(x, y, 3 + (i % 7), i % 2 ? '#7a6d5d50' : '#a3967f60', 0);
    }
  });
  const goo = layer(640, 480, (q) => {
    for (const g of rules.stains[s.scene]!) for (let i = 0; i < 9; i++) q.ball(g.x + Math.cos(i * 0.7) * (i ? 22 : 0), g.y + Math.sin(i * 0.7) * (i ? 22 : 0), 16, '#5d7a4a', 0);
  });
  const buttons: Button[] = [{ id: 'wide', label: '寬噴頭', x: 12, y: 426, w: 104, h: 44 }, { id: 'narrow', label: '窄噴頭', x: 124, y: 426, w: 104, h: 44 }];
  const hud = () => kit.hud(s.score + Math.floor(rules.progress(s) * 100), `${rules.SCENES[s.scene]}　洗好 ${Math.floor(rules.progress(s) * 100)}%`);
  const spray = (a: Point, b: Point) => {
    rules.spray(s, a, b, nozzle);
    dust.erase(a, b, rules.nozzles[nozzle]);
    if (nozzle === 'narrow') goo.erase(a, b, rules.nozzles.narrow);
    hud();
    if (clear || !rules.isClear(s)) return;
    clear = 2;
    dust.clear();
    goo.clear();
    kit.sound('great');
    fx.say(320, 230, '亮晶晶！');
    for (let i = 0; i < 8; i++) fx.pop(80 + i * 70, 120 + (i % 3) * 110, '#ffd23f', 6);
  };
  return {
    start() {
      s = rules.create();
      nozzle = 'wide';
      at = last = undefined;
      clear = 0;
      dust.redo();
      goo.redo();
      fx.clear();
      hud();
    },
    update(dt) {
      clock += dt;
      fx.update(dt);
      beep -= dt;
      if (at && last && !clear) {
        spray(last, at);
        last = at;
        if (beep < 0) {
          beep = 0.22;
          kit.sound('splash');
        }
      }
      if (!clear || (clear -= dt) > 0) return;
      clear = 0;
      if (!rules.next(s)) return kit.end(s.score, '全部洗乾淨了', '整條街亮到需要瞇著眼睛走路。水費單下個月才會寄來。');
      dust.redo();
      goo.redo();
      hud();
    },
    draw() {
      scenes[s.scene]!(p);
      dust.draw(kit.ctx);
      goo.draw(kit.ctx);
      if (at && !clear) {
        const r = rules.nozzles[nozzle];
        kit.ctx.globalAlpha = 0.65;
        p.poly([600, 500, at.x - r, at.y, at.x + r, at.y], '#dff6ff', 0);
        kit.ctx.globalAlpha = 1;
        for (let i = 0; i < 10; i++) p.ball(at.x + Math.cos(i * 2.4 + clock * 9) * r, at.y + Math.sin(i * 1.7 + clock * 11) * r * 0.8, 3 + (i % 3), '#fff', 0);
      }
      p.line([640, 500, 592, 466], O, 26);
      p.line([640, 500, 592, 466], '#ffd23f', 18);
      for (const b of buttons) p.button(b, b.id === nozzle);
      fx.draw();
    },
    down(q) {
      const b = buttons.find((x) => inside(x, q));
      if (b) {
        nozzle = b.id as rules.Nozzle;
        return kit.sound('tap');
      }
      at = last = { x: q.x, y: q.y };
    },
    move: (q) => void (at && (at = { x: q.x, y: q.y })),
    up: () => void (at = last = undefined),
    key(code) {
      if (code !== 'Space') return false;
      nozzle = nozzle === 'wide' ? 'narrow' : 'wide';
      return true;
    },
  };
};
export default create;
