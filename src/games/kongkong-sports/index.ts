import { kongkong } from '../../art/characters';
import { O } from '../../art/draw';
import { cheer, flat, run, tuck, type Act } from '../../game-kit/doll';
import type { Pen } from '../../game-kit/pen';
import { quick } from '../../game-kit/quick';
import * as rules from './logic';

const { events, tiles, handButtons } = rules;
const hand = (p: Pen, kind: number, x: number, y: number, s = 1, color = '#ffe3cc') => p.at(x, y, () => {
  if (kind === 0) for (const d of [-1, 1]) p.at(d * 9, -20, () => p.box(-7, -22, 14, 40, 7, color, 3.5), 1, d * 0.28);
  if (kind === 2) for (let i = 0; i < 4; i++) p.at((i - 1.5) * 12, -18, () => p.box(-6, -20, 12, 36, 6, color, 3.5), 1, (i - 1.5) * 0.12);
  p.ball(0, 6, kind === 1 ? 26 : 22, color, 3.5);
  if (kind === 1) for (let i = 0; i < 3; i++) p.line([-10 + i * 10, -14, -10 + i * 10, 0], O, 3);
}, s);
/** 拿在手上的旗子。side 是哪一隻手，放下時往外斜 */
const flag = (p: Pen, x: number, y: number, color: string, up: boolean, side: number) => p.at(x, y, () => {
  p.line([0, 8, 0, -50], O, 6);
  p.poly([0, -50, side * 38, -38, 0, -24], color, 4);
}, 1, up ? 0 : side * 1.9);
export default quick(rules, {
  cast: { me: kongkong(), foe: kongkong('#ffc4d6') },
  status: (s) => `第 ${s.event + 1}／6 項 ${events[s.event]!.name}　空空 ${s.score}：對手 ${s.foeScore}`,
  end: (s) => [s.score > s.foeScore ? '總冠軍！' : s.score === s.foeScore ? '同分收場' : '隔壁班贏了', `贏了 ${s.results.filter((x) => x > 0).length} 項，總分 ${s.score} 比 ${s.foeScore}。${s.score > s.foeScore ? '獎盃裡裝了養樂多。' : '空空以為自己贏了。'}`],
  draw(p, s, art, clock, input) {
    p.bg('#bfe6f7');
    p.oval(100, 120, 60, 20, '#fff', 0);
    p.oval(520, 90, 70, 22, '#fff', 0);
    for (let i = 0; i < 16; i++) p.poly([i * 42, 0, i * 42 + 38, 0, i * 42 + 19, 26], ['#ff7f96', '#ffd23f', '#7ddc9a', '#6fc9f5'][i % 4]!, 2.5);
    p.box(-10, 330, 660, 170, 0, '#a5dd8c', 4);
    const ev = s.event;
    const bob = (n: number) => Math.abs(Math.sin(clock * 12 + n)) * 6;
    if (ev === 0) {
      const now = s.phase === 'play' && s.turn > 0;
      for (const [x, who, ans] of [[170, 'me', s.answer], [470, 'foe', s.left < 0.5 || s.pause > 0 ? s.foeAnswer : 0]] as const) {
        const [red, white] = [ans === -1, ans === 1];
        art[who](x, 384, 1.2, {
          a: red ? [-34, -28] : [-34, 20], b: white ? [34, -28] : [34, 20], up: ans ? 5 : 0,
          hold: () => {
            flag(p, -34, red ? -28 : 20, '#ff5d5d', red, -1);
            flag(p, 34, white ? -28 : 20, '#fff', white, 1);
          },
        });
      }
      if (now) {
        p.box(110, 50, 420, 74, 20, '#fff', 5);
        p.text(rules.orders[s.ask]!.text, 320, 88, 32, s.pause > 0 ? '#b9a3ac' : O);
        p.box(110, 134, Math.max(0, 420 * Math.min(1, s.left / 1.9)), 10, 5, '#ffd23f', 0);
      }
      p.label(`${s.me}`, 170, 232, 34);
      p.label(`${s.foe}`, 470, 232, 34);
      p.box(30, 400, 280, 56, 16, '#ff7f7f', 4);
      p.box(330, 400, 280, 56, 16, '#fff', 4);
      p.text('紅旗', 170, 429, 26);
      p.text('白旗', 470, 429, 26);
    }
    if (ev === 1 || ev === 2) {
      for (const [y, v, who] of [[200, s.foe, 'foe'], [330, s.me, 'me']] as const) {
        p.box(-10, y, 660, 100, 0, '#e8a672', 4);
        p.line([0, y + 12, 640, y + 12], '#fff', 3);
        if (ev === 1) {
          p.box(576, y, 14, 100, 0, '#fff', 3);
          art[who](50 + v * 530, y + 84, 0.8, v ? { ...run(v * 100, 1.3), r: 0.12 } : { a: [-26, 26, 10], b: [26, 26, 10] });
          continue;
        }
        /* 障礙賽的畫面跟著自己走 */
        const ahead = (q: number) => 200 + (q - v) * 1900;
        const list = who === 'me' ? s.blocks : s.blocks.map((b) => ({ ...b, hit: false }));
        const x = 200;
        for (const b of list) {
          const bx = ahead(b.at);
          if (bx < -60 || bx > 700) continue;
          if (b.high) { p.box(bx - 9, y - 84, 18, 106, 6, b.hit ? '#c9bfae' : '#8a80b0', 4); p.text('↓', bx, y - 40, 18, '#fff'); }
          else p.box(bx - 15, y + 34, 30, 42, 6, b.hit ? '#c9bfae' : '#ff8f6b', 4);
        }
        if (ahead(1) < 700) p.box(ahead(1), y - 40, 14, 140, 0, '#fff', 3);
        const near = s.blocks.find((b) => Math.abs(b.at - v) < 0.02);
        const pose = who === 'me' ? s.pose : near ? (near.high ? 1 : -1) : 0;
        const jump = who === 'me' ? Math.sin((s.poseTime / 0.55) * Math.PI) : 1;
        const act: Act = who === 'me' && s.stun > 0 ? flat
          : pose === 1 ? { a: [-36, 20], b: [36, 20], c: [-26, 54, 10], d: [26, 54, 10], sy: 0.52, sx: 1.12 }
          : pose === -1 ? { ...tuck, a: [-36, -30], b: [36, -30], c: [-26, 46], d: [26, 42], up: jump * 66, r: 0.1 }
          : { ...run(clock * 16, 1.3), r: 0.12 };
        art[who](x, y + 84, 0.76, act);
      }
      if (ev === 2) for (const [y, v, c] of [[60, s.foe, '#ffc4d6'], [84, s.me, '#fffdf8']] as const) { p.box(140, y, 360, 12, 6, '#ffffff90', 2); p.ball(140 + v * 360, y + 6, 10, c, 3); }
      p.box(20, 442, 290, 34, 12, ev === 1 && s.last !== -1 ? '#ffd23f' : '#fff', 3);
      p.box(330, 442, 290, 34, 12, ev === 1 && s.last !== 1 ? '#ffd23f' : '#fff', 3);
      p.text(ev === 1 ? '左腳' : '跳', 165, 460, 19);
      p.text(ev === 1 ? '右腳' : '蹲', 475, 460, 19);
    }
    if (ev === 3) {
      const show = s.pause > 0;
      const shake = show ? 0 : Math.abs(Math.sin(clock * 9)) * 16;
      art.me(116, 382, 1.35, { a: [-27, 25, 14], b: [84, 6 - shake / 1.35], front: true });
      art.foe(524, 382, 1.35, { a: [-84, 6 - shake / 1.35], b: [27, 25, 14], front: true });
      hand(p, show ? s.mine : 1, 236, 290 - shake, 1.4);
      hand(p, show ? s.real : 1, 404, 290 - shake, 1.4, '#ffc4d6');
      if (!show && s.turn) {
        p.ball(470, 210, 8, '#fff', 3);
        p.ball(456, 190, 12, '#fff', 3);
        p.oval(400, 130, 74, 48, '#fff', 4);
        hand(p, s.hint, 400, 142, 0.9, '#ffc4d6');
        p.text(Math.ceil(s.left / 0.8), 320, 210, 46);
      }
      for (let i = 0; i < 3; i++) {
        p.star(60 + i * 40, 190, 15, i < s.me ? '#ffd23f' : '#ffffff90');
        p.star(500 + i * 40, 190, 15, i < s.foe ? '#ffd23f' : '#ffffff90');
      }
      handButtons.forEach((b, i) => {
        p.box(b.x, b.y, b.w, b.h, 16, s.mine === i ? '#ffd23f' : '#fff', 4);
        hand(p, i, b.x + 34, b.y + 40, 0.62);
        p.text(rules.hands[i]!, b.x + 88, b.y + 35, 22);
      });
    }
    if (ev === 4) {
      tiles.forEach((b, i) => {
        const on = s.lit.find((x) => x.tile === i);
        p.box(b.x, b.y, b.w, b.h, 14, on ? (on.trap ? '#d9a88a' : '#ffd23f') : '#fffdf8', 4);
        if (on?.trap) {
          for (let k = 0; k < 9; k++) p.line([b.x + 46, b.y + 50, b.x + 46 + Math.cos(Math.PI + k * 0.39) * 38, b.y + 50 + Math.sin(Math.PI + k * 0.39) * 36], O, 5);
          p.oval(b.x + 46, b.y + 56, 30, 22, '#b57a5a', 4);
          p.face(b.x + 46, b.y + 56, 1.2, 'flat');
        } else if (on) p.star(b.x + 46, b.y + 48, 24, '#fff');
      });
      /* 原地踏腳，準備踩下一格 */
      art.me(84, 372, 1.15, run(clock * 11, 1.1));
      art.foe(556, 372, 1.15, run(clock * 11 + 2, 1.1));
      p.label(s.me, 84, 210, 40);
      p.label(s.foe, 556, 210, 40);
      p.label(`剩 ${Math.max(0, Math.ceil(15 - s.time))} 秒`, 320, 100, 26);
    }
    if (ev === 5) {
      const bar = rules.bars[Math.min(s.bar, 5)]!;
      const y = (cm: number) => 380 - (cm - 60) * 2.6;
      p.box(396, 380, 170, 40, 14, '#6fc9f5', 4);
      for (const x of [380, 560]) p.box(x - 5, 110, 10, 300, 3, '#8a93b0', 3);
      p.line([380, y(bar), 560, y(bar)], O, 12);
      p.line([380, y(bar), 560, y(bar)], '#ff7f96', 6);
      p.label(`${bar} 公分`, 470, y(bar) - 26, 22);
      const t = 1 - s.air / 1.1;
      /* 蹲低蓄力、往後擺手，跳起來背對桿子翻過去 */
      if (s.air > 0) art.me(230 + t * 250, 372 - Math.sin(Math.min(1, t * 1.05) * Math.PI) * (s.height - 60) * 2.6, 0.92, { mid: true, r: -0.3 - Math.min(1, t * 1.3) * 1.5 + Math.max(0, t - 0.6) * 1.2, a: [-26, -44], b: [26, -44], c: [-14 - t * 6, 56 - t * 10], d: [14 + t * 4, 54 - t * 14] });
      else art.me(230, 432, 1, { a: [-34 - s.power * 6, 20 + s.power * 8], b: [34 + s.power * 6, 20 + s.power * 8], c: [-14, 56, s.power * 12], d: [14, 56, s.power * 12], sx: 1 + s.power * 0.12, sy: 1 - s.power * 0.28 });
      p.box(60, 140, 34, 250, 12, '#fff', 4);
      p.box(64, 144, 26, 242 * (1 - (bar - 88) / 80), 9, '#bff0ce', 0);
      if (s.power > 0.03) p.box(64, 386 - 242 * s.power, 26, 242 * s.power, 9, s.power > 0.9 ? '#ff7f5a' : '#ffd23f', 0);
      p.hearts(s.tries, 3, 130, 160);
      art.foe(600, 442, 0.7, cheer(clock * 7));
      p.label(`對手跳過 ${s.foe}`, 510, 458, 17);
    }
    if (s.phase === 'intro' || s.phase === 'result') {
      p.box(90, 150, 460, 150, 26, '#fffdf8', 5);
      if (s.phase === 'intro') {
        p.text(`第 ${ev + 1} 項　${events[ev]!.name}`, 320, 200, 38);
        p.text(events[ev]!.tip, 320, 254, 20);
      } else {
        const r = s.results.at(-1)!;
        p.text(r > 0 ? '空空贏了！' : r ? '對手贏了' : '平手', 320, 206, 40, r > 0 ? '#e0304a' : O);
        p.text(`${s.score}　比　${s.foeScore}`, 320, 262, 26);
      }
    }
    if (ev === 4 && s.phase === 'play' && input.hold) p.arc(input.x, input.y, 18, 0, 7, '#fff', 4);
  },
});
