import { O } from '../../art/draw';
import { effects, inside, pen, type Button } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const { CX, TOP, STEP, N } = rules;
const ok: Button = { id: 'ok', label: '', x: 474, y: 404, w: 148, h: 54 };
const chip = (i: number) => ({ x: 478 + (i % 2) * 74, y: 176 + Math.floor(i / 2) * 70, w: 66, h: 62 });
const CLAY = '#d99a72';
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const { ctx } = kit;
  const fx = effects(p);
  let s = rules.create();
  let hand: { x: number; y: number } | undefined;
  let wait = 0;
  let clock = 0;
  let shelf: { r: number[]; color: string }[] = [];
  const hud = () => kit.hud(s.score, `第 ${s.pot + 1}／${rules.goals.length} 個　${rules.goals[s.pot]!.name}　${s.step === 'shape' ? `像 ${Math.round(rules.likeness(s) * 100)}%` : s.step === 'paint' ? '選一個釉色' : '出窯！'}`);
  const path = (r: number[]) => {
    ctx.beginPath();
    r.forEach((v, i) => (i ? ctx.lineTo(v, i * STEP) : ctx.moveTo(v, 0)));
    for (let i = N - 1; i >= 0; i--) ctx.lineTo(-r[i]!, i * STEP);
    ctx.closePath();
  };
  const pot = (r: number[], color: string, spin: boolean) => {
    path(r);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.save();
    ctx.clip();
    for (let i = 0; i < N; i += 2) p.oval(0, i * STEP, r[i]!, 9, '#00000010', 0);
    if (spin) for (let i = 0; i < 4; i++) p.line([Math.sin(clock * 9 + i * 1.6) * 100, -10, Math.sin(clock * 9 + i * 1.6) * 100, 300], '#ffffff26', 12);
    p.box(-r[8]! * 0.72, 6, 12, 270, 6, '#ffffff60', 0);
    ctx.restore();
    path(r);
    ctx.lineJoin = 'round';
    ctx.lineWidth = 5;
    ctx.strokeStyle = O;
    ctx.stroke();
    p.oval(0, 0, r[0]!, 13, '#8a5a44', 4);
  };
  const next = () => {
    if (wait) return;
    if (s.step === 'shape') {
      rules.finishShape(s);
      kit.sound(s.like > 84 ? 'great' : 'good');
      fx.say(CX, 60, s.like > 90 ? `${s.like}%，幾乎一樣！` : `${s.like}% 像`);
    } else {
      rules.bake(s);
      kit.sound('great');
      wait = 2;
      fx.say(CX, 60, '燒好了');
    }
    hud();
  };
  return {
    start() {
      s = rules.create();
      shelf = [];
      hand = undefined;
      wait = 0;
      fx.clear();
      hud();
    },
    update(dt) {
      clock += dt;
      fx.update(dt);
      if (hand && s.step === 'shape') {
        rules.press(s, hand.x, hand.y, dt);
        hud();
      }
      if (!wait || (wait -= dt) > 0) return;
      wait = 0;
      shelf.push({ r: [...s.r], color: rules.glazes[s.glaze]! });
      if (s.pot + 1 >= rules.goals.length) return kit.end(s.score, '三件都出窯了', '歪一點也沒關係，手做的才有這種歪。');
      s = rules.create(s.pot + 1, s.score);
      hud();
    },
    draw() {
      p.bg('#efe2d0');
      p.box(-10, 60, 100, 12, 4, '#b57a42', 3);
      p.box(-10, 412, 460, 90, 0, '#c9a27c', 4);
      shelf.forEach((x, i) => p.at(44, 100 + i * 110, () => pot(x.r, x.color, false), 0.24));
      /* 轉盤 */
      p.box(CX - 26, 390, 52, 80, 6, '#8a93b0', 5);
      p.oval(CX, TOP + (N - 1) * STEP + 14, 160, 26, '#7f86a8', 5);
      p.oval(CX, TOP + (N - 1) * STEP + 8, 150, 20, '#a9b0c9', 0);
      for (let i = 0; i < 3; i++) p.ball(CX + Math.cos(clock * 5 + i * 2.1) * 138, TOP + (N - 1) * STEP + 10 + Math.sin(clock * 5 + i * 2.1) * 14, 4, '#fff', 0);
      p.at(CX, TOP, () => {
        pot(s.r, s.step === 'shape' ? CLAY : rules.glazes[s.glaze]!, s.step === 'shape');
        if (s.step === 'done') p.face(0, 130, 2.6);
        if (s.step !== 'shape') return;
        ctx.setLineDash([9, 8]);
        path(rules.goals[s.pot]!.want);
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#ff3b5c';
        ctx.stroke();
        ctx.setLineDash([]);
      });
      if (hand && s.step === 'shape') for (const d of [-1, 1]) {
        const x = CX + d * Math.max(rules.MIN, Math.abs(hand.x - CX));
        p.oval(x + d * 20, hand.y, 24, 15, '#ffdcc2', 4, d * 0.2);
        p.oval(x + d * 6, hand.y - 8, 10, 6, '#ffdcc2', 3);
      }
      p.box(466, 14, 164, 150, 16, '#fffdf8', 4);
      p.text(rules.goals[s.pot]!.name, 548, 34, 18);
      p.at(548, 50, () => pot(rules.goals[s.pot]!.want, '#e9d5c0', false), 0.37);
      if (s.step === 'shape') {
        p.box(478, 186, 140, 22, 11, '#fff', 4);
        const like = rules.likeness(s);
        if (like > 0.06) p.box(482, 190, 132 * like, 14, 7, like > 0.84 ? '#6cc46a' : '#ffd23f', 0);
        p.text('按住泥土', 548, 246, 18);
        p.text('往裡推、往外拉', 548, 272, 18);
        p.text('越靠近虛線越好', 548, 298, 15, '#8a6a5a');
      } else rules.glazes.forEach((color, i) => {
        const b = chip(i);
        p.box(b.x, b.y, b.w, b.h, 14, color, s.glaze === i ? 6 : 3);
      });
      p.button({ ...ok, label: s.step === 'shape' ? '捏好了' : '送進窯裡' }, true, Boolean(wait));
      fx.draw();
    },
    down(at) {
      if (inside(ok, at, 4)) return next();
      if (s.step === 'paint') {
        const i = rules.glazes.findIndex((_, n) => inside(chip(n), at));
        if (i >= 0) {
          s.glaze = i;
          kit.sound('pop');
        }
        return;
      }
      if (at.x < 450) hand = { x: at.x, y: at.y };
    },
    move(at) {
      if (hand) hand = { x: at.x, y: at.y };
    },
    up: () => void (hand = undefined),
  };
};
export default create;
