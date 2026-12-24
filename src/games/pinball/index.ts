import { O } from '../../art/draw';
import { effects, inside, pen, type Button } from '../../game-kit/pen';
import type { CreateGame, Point } from '../../game-kit/types';
import * as rules from './logic';

export const tall = true;
const levels = ['#6fc9f5', '#7ddc9a', '#ffd23f', '#ff7f96'];
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p, rules.WIDTH, rules.HEIGHT);
  /* 檯面放哪裡：電腦在左邊，手機在分數板下面 */
  const [scale, ox, oy] = kit.tall ? [0.985, 43, 88] : [0.74, 14, 3];
  const push: Button = kit.tall ? { id: 'push', label: '推一下', x: 392, y: 10, w: 80, h: 34 } : { id: 'push', label: '推一下檯子', x: 350, y: 420, w: 250, h: 44 };
  let s = rules.create(Math.random);
  let holding = false;
  let flash = [0, 0, 0];
  let news = '';
  let newsLeft = 0;
  let over = 0;
  let clock = 0;
  let touch: [boolean, boolean] = [false, false];
  let keys: [boolean, boolean, boolean] = [false, false, false];
  let trails: { x: number; y: number }[][] = [];
  const tell = (text: string, seconds = 2.2) => ([news, newsLeft] = [text, seconds]);
  const hud = () => kit.hud(s.score, s.mode === 'wait' ? '按住蓄力，放開發球' : s.tilted ? '犯規了，擋板不能動' : `剩 ${s.left} 顆，${rules.ranks[rules.rank(s)]}，×${rules.multipliers[s.times]}`);
  const shove = () => {
    const side = Math.random() < 0.5 ? -1 : 1;
    if (s.mode !== 'play') return;
    kit.sound('tap');
    if (rules.nudge(s, side)) {
      kit.sound('bad');
      tell('推太大力，犯規了', 3);
    }
  };
  /** 按鍵、滑鼠、手指合起來決定擋板有沒有抬起來 */
  const apply = () => {
    const any = touch[0] || touch[1] || keys.some(Boolean);
    if (s.mode === 'wait') {
      if (any) holding = true;
      else if (holding) {
        rules.launch(s);
        kit.sound('jump');
        holding = false;
      }
      s.press = [false, false];
      return;
    }
    if (holding) return void (holding = any);
    for (const i of [0, 1] as const) {
      const on = touch[i] || keys[i];
      if (on && !s.press[i]) {
        kit.sound('tap');
        rules.shift(s, i ? 1 : -1);
      }
      s.press[i] = on;
    }
  };
  const table = () => {
    const { ARCH } = rules;
    kit.ctx.beginPath();
    kit.ctx.moveTo(16, 640);
    kit.ctx.lineTo(16, ARCH.y);
    kit.ctx.ellipse(ARCH.x, ARCH.y, ARCH.rx, ARCH.ry, 0, Math.PI, Math.PI * 2);
    kit.ctx.lineTo(390, 640);
    kit.ctx.fillStyle = '#ffe3ec';
    kit.ctx.fill();
    /* 檯面上的圖案 */
    for (let i = 0; i < 26; i++) p.star(30 + ((i * 83) % 320), 60 + ((i * 131) % 480), 4 + (i % 3) * 2, '#ffd0de', 0);
    p.oval(189, 430, 62, 52, '#ffd0de', 0);
    p.box(362, 182, 28, 460, 0, '#ffd9b0', 0);
    /* 階級燈排成一圈 */
    rules.ranks.forEach((_, i) => {
      const a = -Math.PI / 2 + (i / rules.ranks.length) * Math.PI * 2;
      p.ball(189 + Math.cos(a) * 48, 430 + Math.sin(a) * 40, 6, i <= rules.rank(s) ? '#ffd23f' : '#fff', 2);
    });
    p.text(rules.ranks[rules.rank(s)]!, 189, 422, 16, '#c9567a');
    p.text(`×${rules.multipliers[s.times]}`, 189, 444, 22, '#c9567a');
    const blink = Math.sin(clock * 9) > 0;
    /* 指向坡道、風車道、標靶的箭頭 */
    const want = rules.missions[s.mission]?.goal;
    const arrow = (x: number, y: number, a: number, on: boolean, color: string) => p.at(x, y, () => p.poly([0, -11, 9, 8, -9, 8], on && blink ? '#fff' : on ? color : '#ffffff90', 2), 1, a);
    arrow(293, 372, 0.05, want === 'ramp' || s.multi === 'on', '#ffa95c');
    arrow(36, 420, 0, want === 'spin', '#6fc9f5');
    arrow(84, 342, -1.57, want === 'bank', '#c9a0f5');
    arrow(205, 370, 0, want === 'hole' || s.multi === 'ready', '#ff7f96');
    /* 滾道 */
    rules.lanes.forEach((lane, i) => {
      p.ball(lane.x, lane.y, 9, s.lit[i] ? '#ffd23f' : '#fff', 2.5);
      if (s.skill === i && s.mode !== 'count' && blink) p.star(lane.x, lane.y - 34, 9, '#ffd23f', 2);
    });
    /* 章魚洞 */
    p.ball(rules.hole.x, rules.hole.y, rules.hole.r + 5, '#ff9fb0', 3);
    p.ball(rules.hole.x, rules.hole.y, rules.hole.r - 2, '#5b3a48', 0);
    for (const i of [-1, 1]) p.ball(rules.hole.x + i * 14, rules.hole.y - 16, 4, '#fff', 2), p.ball(rules.hole.x + i * 14, rules.hole.y - 16, 1.5, O, 0);
    /* 彈弓和外道 */
    for (const m of [(x: number) => x, (x: number) => 378 - x]) {
      p.poly([m(78), 440, m(78), 495, m(112), 520], '#7ddc9a', 3);
      p.poly([m(39), 500, m(122), 560, m(122), 640, m(39), 640], '#c9a0f5', 0);
      p.ball(m(59), 470, 5, '#fff', 2);
    }
    arrow(28, 560, 0, s.kickback, '#7ddc9a');
    /* 風車 */
    p.line([16, 262, 52, 262], '#ffffffb0', 2);
    const turn = Math.cos(s.spin);
    p.box(20, 262 - 11 * Math.abs(turn), 28, Math.max(2, 22 * Math.abs(turn)), 3, turn > 0 ? '#6fc9f5' : '#ffd23f', 2.5);
    rules.drops.forEach((d, i) => p.box(d.x - 5, d.y - d.h / 2, s.down[i] ? 4 : 9, d.h, 3, s.down[i] ? '#d9c4d0' : '#c9a0f5', 2.5));
    rules.targets.forEach((d, i) => {
      p.box(d.x - 3, d.y - d.h / 2, 8, d.h, 3, s.mission < 0 && blink ? '#fff' : '#ffd23f', 2.5);
      p.ball(d.x - 18, d.y, 5, s.mission === s.offers[i] || s.mission < 0 ? '#ffd23f' : '#fff', 2);
    });
    for (const w of rules.walls) if (w.kind !== 'sling') p.line([w.x1, w.y1, w.x2, w.y2], w.kind === 'gate' ? '#ff9fb8' : O, w.kind === 'gate' ? 3 : 5);
    rules.bumpers.forEach((b, i) => {
      const r = b.r + (flash[i] ? 5 : 0);
      p.ball(b.x, b.y + 3, r + 3, '#e9a9bd', 0);
      p.ball(b.x, b.y, r, flash[i] ? '#fff' : levels[s.level]!, 4);
      p.face(b.x, b.y - 2, 0.95, flash[i] ? 'wow' : 'smile');
    });
    for (const i of [0, 1]) {
      const [a, b] = [rules.pivots[i]!, rules.tip(s, i)];
      p.line([a.x, a.y, b.x, b.y], O, 20);
      p.line([a.x, a.y, b.x, b.y], s.tilted ? '#b9a9b2' : '#ff6f86', 13);
      p.ball(a.x, a.y, 4, '#fff', 2);
    }
    if (s.saver > 0 && (s.saver > 4 || blink)) p.label('救球中', 189, 600, 15, '#3ba56a');
    const pull = holding ? s.charge * 18 : 0;
    p.box(367, 614 + pull, 18, 30, 4, '#ffa95c');
  };
  const drawBalls = (riding: boolean) =>
    s.balls.forEach((b, n) => {
      if (b.ride >= 0 !== riding) return;
      const y = b.y + (s.mode === 'wait' && holding ? s.charge * 18 : 0);
      trails[n]?.forEach((t, i) => p.ball(t.x, t.y, rules.RADIUS - 1 - i * 0.7, '#ffffff80', 0));
      p.ball(b.x, y, b.held > 0 ? 6 : rules.RADIUS, '#fffdf8', 2.5);
      p.ball(b.x - 2.5, y - 1, 1.2, O, 0);
      p.ball(b.x + 2.5, y - 1, 1.2, O, 0);
    });
  const rail = () => {
    const points = rules.track.flat() as number[];
    p.line(points, '#5b3a4850', 21);
    p.line(points, '#ffffff80', 16);
    p.line([276, 318, 310, 318], '#ffa95c', 6);
  };
  const task = () => {
    const m = rules.missions[s.mission];
    if (newsLeft > 0) return [news, ''];
    if (s.multi === 'on') return ['三球齊發', '衝上坡道就是大獎'];
    if (s.multi === 'ready') return ['多球準備好了', '打進章魚洞開始'];
    if (m) return [m.name, `${s.progress}／${m.need}`];
    return ['沒有任務', '打右邊的黃色標靶接任務'];
  };
  const count = () => `獎分 ${s.bonus} ×${rules.multipliers[s.times]}`;
  const board = () => {
    const [head, sub] = s.mode === 'count' ? [s.tilted ? '犯規，沒有獎分' : '這球結束', s.tilted ? '' : count()] : task();
    if (kit.tall) {
      p.box(8, 6, 376, 76, 14, '#4a3f7d', 3);
      p.text(head!, 196, sub ? 32 : 44, 24, '#ffd23f');
      if (sub) p.text(sub, 196, 60, 17, '#e4dcff');
      p.button(push);
      for (let i = 0; i < Math.min(4, s.left); i++) p.ball(402 + i * 20, 64, 7, '#fffdf8', 2.5);
      return;
    }
    p.box(330, 14, 292, 104, 18, '#4a3f7d', 3);
    p.text(head!, 476, sub ? 50 : 66, 26, '#ffd23f');
    if (sub) p.text(sub, 476, 86, 18, '#e4dcff');
    p.box(330, 132, 292, 128, 18, '#fffdf8', 3);
    p.text('階級', 352, 158, 17, '#8a6f86', 'left');
    p.text(rules.ranks[rules.rank(s)]!, 600, 158, 21, O, 'right');
    p.text('倍率', 352, 190, 17, '#8a6f86', 'left');
    p.text(`×${rules.multipliers[s.times]}`, 600, 190, 21, O, 'right');
    p.text('剩下的球', 352, 222, 17, '#8a6f86', 'left');
    for (let i = 0; i < Math.min(5, s.left); i++) p.ball(592 - i * 22, 222, 8, '#fffdf8', 2.5);
    const next = rules.EXTRA[s.extra];
    p.text(next ? `${next.toLocaleString()} 分多一顆球` : '多的球都拿完了', 476, 247, 14, '#8a6f86');
    p.box(330, 274, 292, 134, 18, '#ffffff30', 0);
    ['← → 或 Z / 控制擋板', '空白鍵或按住畫面，蓄力發球', '↑ 或 X 推檯子，推太多會犯規', '滾道加倍，倒牌讓泡泡升級'].forEach((x, i) => p.text(x, 476, 297 + i * 29, 16, '#fff'));
    p.button(push);
  };
  return {
    start() {
      s = rules.create(Math.random);
      holding = false;
      touch = [false, false];
      over = newsLeft = 0;
      trails = [];
      fx.clear();
      hud();
    },
    update(dt) {
      clock += dt;
      newsLeft -= dt;
      const has = (...list: string[]) => list.some((x) => kit.held.has(x));
      keys = [has('ArrowLeft', 'KeyZ', 'KeyA'), has('ArrowRight', 'Slash', 'KeyD'), has('Space', 'ArrowDown')];
      apply();
      if (holding && s.mode === 'wait') s.charge = Math.min(1, s.charge + dt * 0.9);
      flash = flash.map((x) => Math.max(0, x - dt));
      for (const e of rules.step(s, dt, Math.random)) {
        if (e.type === 'bumper') flash[rules.bumpers.findIndex((b) => b.x === e.x && b.y === e.y)] = 0.16;
        kit.sound(['mission', 'rank', 'multi', 'jackpot', 'extra', 'times', 'level', 'skill'].includes(e.type) ? 'great' : ['lit', 'ramp', 'hole', 'start', 'bank'].includes(e.type) ? 'good' : e.type === 'lost' ? 'bad' : e.type === 'bumper' ? 'pop' : 'tap');
        if (e.text) {
          tell(e.text);
          fx.say(e.x, e.y, e.text);
        } else if (e.points >= 500) fx.say(e.x, e.y, `+${e.points}`);
        if (e.type === 'bumper' || e.type === 'jackpot') fx.pop(e.x, e.y, '#ffd23f', e.type === 'bumper' ? 5 : 16);
      }
      trails = s.balls.map((b, i) => [{ x: b.x, y: b.y }, ...(trails[i] ?? [])].slice(0, 7));
      fx.update(dt);
      hud();
      if (s.mode === 'over' && (over += dt) > 0.8) kit.end(s.score, '球都掉光了', `升到${rules.ranks[rules.rank(s)]}，完成 ${s.done} 個任務。彈珠滾完全程，有點暈。`);
    },
    draw() {
      p.bg('#6f63b8');
      for (let i = 0; i < 24; i++) p.star((i * 97) % 640, (i * 151) % 720, 5, '#ffffff40', 0);
      const shake = s.tilt > 0.2 && s.mode === 'play' ? Math.sin(clock * 50) * Math.min(3, s.tilt) : 0;
      p.at(ox + shake, oy, () => {
        table();
        drawBalls(false);
        rail();
        drawBalls(true);
        fx.draw();
      }, scale);
      board();
    },
    down(at: Point) {
      if (inside(push, at)) shove();
    },
    fingers(list) {
      const used = list.filter((at) => !inside(push, at));
      touch = [used.some((at) => at.x < kit.w / 2), used.some((at) => at.x >= kit.w / 2)];
      apply();
    },
    key(code) {
      if (code === 'ArrowUp' || code === 'KeyX') shove();
      return ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyZ', 'KeyX', 'Slash', 'KeyA', 'KeyD', 'Space'].includes(code);
    },
  };
};
export default create;
