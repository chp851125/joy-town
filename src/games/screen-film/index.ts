import { O } from '../../art/draw';
import { effects, pen, type Pen } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import { layer, type Point } from '../../game-kit/wipe';
import * as rules from './logic';

const { W, H, X, Y } = rules;
/** 三支手機的桌布 */
const walls: ((p: Pen, t: number) => void)[] = [
  (p) => {
    p.box(0, 0, W, H, 18, '#ffd9e6', 0);
    for (let i = 0; i < 12; i++) p.heart(30 + (i % 3) * 80 + (Math.floor(i / 3) % 2) * 26, 120 + Math.floor(i / 3) * 66, 1.3, i % 2 ? '#ff7f96' : '#fff');
  },
  (p, t) => {
    p.box(0, 0, W, H, 18, '#4b4a8f', 0);
    for (let i = 0; i < 30; i++) p.ball((i * 67) % W, (i * 41) % 260, 1.4 + Math.abs(Math.sin(t * 2 + i)) * 1.4, '#fff', 0);
    p.ball(150, 140, 34, '#ffe9a8', 0);
    p.poly([-10, 382, 80, 230, 170, 382], '#6a69b8', 0);
    p.poly([90, 382, 180, 262, 260, 382], '#7f7ecb', 0);
  },
  (p) => {
    p.box(0, 0, W, H, 18, '#aeeedd', 0);
    p.poly([48, 210, 44, 140, 92, 176], '#ffb35c', 4);
    p.poly([172, 210, 176, 140, 128, 176], '#ffb35c', 4);
    p.oval(110, 236, 78, 66, '#ffb35c', 4);
    p.face(110, 236, 3.2);
  },
];
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  let s = rules.create(Math.random);
  let last: Point | undefined;
  let hold: Point | undefined;
  let tool = { x: 520, y: 300 };
  let wait = 0;
  let clock = 0;
  let quiet = 0;
  const haze = layer(W, H, (q) => {
    q.box(0, 0, W, H, 18, '#c9c2b8c8', 0);
    for (let i = 0; i < 5; i++) for (let k = 1; k < 5; k++) q.arc(50 + (i * 61) % 150, 60 + ((i * 97) % 280), k * 7, 0, 7, '#a89f9490', 2);
    for (const x of s.specks) q.ball(x.x, x.y, 3, '#6b5f58', 0);
  });
  const names = { dust: '擦掉灰塵和指紋', align: '把膜拖過去對準螢幕', push: '用刮卡把氣泡推到邊邊', done: '完美！' };
  const hud = () => kit.hud(s.score, `第 ${s.phone + 1}／${rules.PHONES} 支　${s.step === 'push' ? `還有 ${s.bubbles.length} 個氣泡` : names[s.step]}`);
  const open = (phone: number, score: number) => {
    s = rules.create(Math.random, phone, score);
    haze.redo();
    last = hold = undefined;
    hud();
  };
  const go = (at: Point) => {
    tool = { x: at.x, y: at.y };
    if (hold) s.film = { x: at.x - hold.x, y: at.y - hold.y };
    if (!last) return;
    const to = { x: at.x - X, y: at.y - Y };
    if (quiet <= 0) {
      quiet = 0.2;
      kit.sound('tap');
    }
    if (s.step === 'dust') {
      haze.erase(last, to, 30);
      if (rules.wipe(s, last, to)) {
        haze.clear();
        kit.sound('good');
        fx.say(320, 220, '換貼膜');
        last = undefined;
        return hud();
      }
    } else if (s.step === 'push') {
      const gone = rules.push(s, last, to);
      if (gone) kit.sound('pop');
      if ((s.step as string) === 'done') {
        wait = 2;
        kit.sound('great');
        fx.say(320, 200, s.miss < 4 ? '一點都沒歪！' : '好透亮');
      }
    }
    last = to;
    hud();
  };
  return {
    start() {
      wait = 0;
      fx.clear();
      open(0, 0);
    },
    update(dt) {
      clock += dt;
      quiet -= dt;
      fx.update(dt);
      if (!wait || (wait -= dt) > 0) return;
      wait = 0;
      if (s.phone + 1 >= rules.PHONES) return kit.end(s.score, '三支都貼好了', '螢幕亮到可以照鏡子。接下來一整天都不敢放口袋。');
      open(s.phone + 1, s.score);
    },
    draw() {
      p.bg('#ffe3b8');
      for (let i = 0; i < 9; i++) for (let k = 0; k < 7; k++) p.ball(36 + i * 71, 34 + k * 70, 4, '#ffd08a', 0);
      p.box(X - 16, Y - 26, W + 32, H + 56, 34, '#4a4358', 5);
      p.at(X, Y, () => {
        walls[s.phone]!(p, clock);
        p.text(`${['09:41', '23:10', '16:20'][s.phone]}`, W / 2, 62, 46, s.phone === 1 ? '#fff' : O);
      });
      haze.draw(kit.ctx, X, Y);
      if (s.step === 'align' || s.step === 'push' || s.step === 'done') {
        const { x, y } = s.film;
        const lift = s.step === 'align' ? -6 : 0;
        p.box(X + x + lift, Y + y + lift, W, H, 18, s.step === 'done' ? '#ffffff10' : '#dff3ff55', s.step === 'align' ? 4 : 2);
        p.line([X + x + 26 + lift, Y + y + 60, X + x + 60 + lift, Y + y + 24], '#ffffffc0', 6);
        if (s.step === 'align') {
          p.poly([X + x + W - 44, Y + y - 6, X + x + W + 6, Y + y - 6, X + x + W + 6, Y + y + 40], '#ff7f96', 3);
          const near = Math.hypot(x, y) < 14;
          kit.ctx.setLineDash([10, 8]);
          p.box(X, Y, W, H, 18, '', 0);
          kit.ctx.beginPath();
          kit.ctx.roundRect(X, Y, W, H, 18);
          kit.ctx.lineWidth = 5;
          kit.ctx.strokeStyle = near ? '#2f9e5b' : '#ff5d73';
          kit.ctx.stroke();
          kit.ctx.setLineDash([]);
          if (near) p.label('放開！', 320, 470, 22, '#2f9e5b');
        }
      }
      if (s.step === 'push') for (const q of s.bubbles) {
        p.oval(X + q.x, Y + q.y, q.r * 1.15, q.r, '#ffffff90', 2);
        p.oval(X + q.x - q.r * 0.3, Y + q.y - q.r * 0.35, q.r * 0.3, q.r * 0.2, '#fff', 0);
      }
      if (s.step === 'done') for (let i = 0; i < 5; i++) p.star(X + 30 + ((i * 71) % 170), Y + 90 + i * 62, 9 + Math.sin(clock * 8 + i) * 4, '#fff', 0);
      const { x, y } = tool;
      if (s.step === 'dust') p.poly([x - 34, y - 26, x + 30, y - 32, x + 36, y + 22, x + 6, y + 32, x - 30, y + 24], '#8fd3ff', 4);
      if (s.step === 'push') p.at(x, y, () => { p.box(-36, -10, 72, 50, 8, '#ffd23f', 4); p.line([-30, -4, 30, -4], '#fff', 4); });
      (['dust', 'align', 'push'] as const).forEach((q, i) => {
        const done = ['dust', 'align', 'push', 'done'].indexOf(s.step) > i;
        p.box(18, 130 + i * 70, 144, 54, 14, s.step === q ? '#ffd23f' : done ? '#7ddc9a' : '#fff', s.step === q ? 5 : 3);
        p.text(['擦灰塵', '對準', '推氣泡'][i]!, 90, 158 + i * 70, 20);
      });
      p.label(names[s.step], 540, 60, 15);
      for (let i = 0; i < s.phone + Number(s.step === 'done'); i++) { p.box(500 + i * 42, 380, 34, 62, 8, '#4a4358', 3); p.box(504 + i * 42, 386, 26, 48, 3, ['#ffd9e6', '#6a69b8', '#aeeedd'][i]!, 0); }
      fx.draw();
    },
    down(at) {
      if (wait) return;
      if (s.step === 'align') {
        const [x, y] = [at.x - X - s.film.x, at.y - Y - s.film.y];
        if (x > -20 && x < W + 20 && y > -20 && y < H + 20) hold = { x: at.x - s.film.x, y: at.y - s.film.y };
        return;
      }
      last = { x: at.x - X, y: at.y - Y };
      go(at);
    },
    move: go,
    up() {
      last = undefined;
      if (!hold) return;
      hold = undefined;
      const off = rules.stick(s);
      if (off === undefined) return void fx.say(320, 220, '沒對準，再試一次');
      kit.sound('good');
      fx.say(320, 220, off < 4 ? '超準！' : '貼上了');
      hud();
    },
  };
};
export default create;
