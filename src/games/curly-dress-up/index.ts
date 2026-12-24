import { curly } from '../../art/characters';
import { O, at as move, bx, c, ci, el, k, ln, n, sh } from '../../art/draw';
import { effects, inside, pen, type Button } from '../../game-kit/pen';
import type { CreateGame, Sprite } from '../../game-kit/types';
import * as rules from './logic';

/** 每個部位的圖，座標和 curly() 一樣，臉在原點 */
const art: string[][] = [
  ['',
    sh('M-15 22L-24 50Q0 58 24 50L15 22Z', '#ff9fb8') + ln('M-21 43Q0 51 21 43', '#fff', 3) + c(0, 34, 2.5, '#fff'),
    sh('M-22 22Q0 14 22 22L22 50Q0 56-22 50Z', '#6fc9f5') + ln('M-21 31Q0 37 21 31M-21 41Q0 47 21 41', '#fff', 4),
    sh('M-14 20L-18 49Q0 54 18 49L14 20Q0 30-14 20Z', '#ffd23f') + ci(0, 40, 5, '#ff9a4a'),
    sh('M-13 24H13L20 50Q0 56-20 50Z', '#fff') + bx(-8, 36, 16, 10, 3, '#ffd6e2') + ln('M-13 24Q-20 20-22 14M13 24Q20 20 22 14', O, 2.5),
    sh('M-15 21L-27 52Q0 60 27 52L15 21Z', '#5b5aa8') + n(6, (i) => c(-14 + i * 6, 32 + (i % 3) * 7, 1.8, '#ffe27a')),
    sh('M-20 20Q0 12 20 20L26 52H-26Z', '#ffe04d') + ln('M0 20V52', O, 2) + c(4, 32, 2, O) + c(4, 42, 2, O)],
  ['',
    sh('M0-34L-17-44V-24ZM0-34L17-44V-24Z', '#ff7f96') + ci(0, -34, 5, '#ff7f96'),
    el(0, -25, 37, 9, '#f3cf7a', k) + sh('M-20-27Q-18-46 0-46T20-27Z', '#f3cf7a') + ln('M-20-29Q0-24 20-29', '#ff6f61', 5),
    sh('M-26-18Q-26-46 0-46T26-18Z', '#7ddc9a') + bx(-28, -24, 56, 11, 5, '#fff') + ci(0, -48, 7, '#fff'),
    ci(-12, -46, 11, '#fff') + ci(12, -46, 11, '#fff') + ci(0, -51, 12, '#fff') + bx(-18, -42, 36, 18, 3, '#fff'),
    sh('M-17-24L-20-44L-8-34L0-48L8-34L20-44L17-24Z', '#ffd23f') + c(0, -31, 3, '#ff6f86'),
    n(7, (i) => ci(-26 + i * 8.7, -17 - Math.round(Math.sin((i / 6) * Math.PI) * 14), 6, ['#ff9fb8', '#fff', '#ffd23f'][i % 3]!))],
  ['',
    `<circle cx="-10" cy="6" r="9" fill="#ffffff70" ${k}/><circle cx="10" cy="6" r="9" fill="#ffffff70" ${k}/>` + ln('M-1 6H1'),
    bx(-20, 0, 17, 12, 5, '#4a3f55') + bx(3, 0, 17, 12, 5, '#4a3f55') + ln('M-4 4H4'),
    n(2, (i) => move(i ? 15 : -15, 14, 0.5, sh('M0 8C-14-2-6-12 0-4C6-12 14-2 0 8Z', '#ff5d73'))),
    bx(-14, 9, 28, 15, 6, '#dff3ff') + ln('M-14 13L-20 8M14 13L20 8', O, 2)],
  ['',
    ln('M-17 24Q0 32 17 24', '#ff6f61', 6) + ci(0, 31, 6, '#ffd23f') + ln('M0 31V35', O, 2),
    sh('M-22 21Q0 33 22 21L23 29Q0 42-23 29Z', '#ff6f61') + sh('M8 32L18 30L21 48L10 50Z', '#ff6f61'),
    n(8, (i) => ci(-17.5 + i * 5, 25 + Math.round(Math.sin((i / 7) * Math.PI) * 7), 3.4, '#fff')),
    sh('M0 28L-14 21V35ZM0 28L14 21V35Z', '#5b5aa8') + ci(0, 28, 4, '#5b5aa8'),
    sh('M-22 20Q0 30 22 20L22 27Q0 37-22 27Z', '#fff') + bx(-20, 27, 11, 20, 3, '#fff') + ln('M-20 41H-9', '#6fc9f5', 3)],
];
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const [body, ...rest] = await Promise.all([kit.sprite(curly(), 70, 2.6), ...art.map((list) => Promise.all(list.map((x) => kit.sprite(x || '<g></g>', 70, 2.6))))]);
  const wear = rest as Sprite[][];
  let s = rules.create(Math.random);
  let clock = 0;
  let wait = 0;
  const tabs = rules.slots.map((x, i): Button => ({ id: String(i), label: x.name, x: 336 + i * 59, y: 92, w: 55, h: 38 }));
  const go: Button = { id: 'go', label: '', x: 400, y: 420, w: 170, h: 48 };
  const cards = () => rules.slots[s.tab]!.options.map((_, i) => ({ x: 336 + (i % 4) * 73, y: 142 + Math.floor(i / 4) * 132, w: 69, h: 122 }));
  const hud = () => kit.hud(s.score, `第 ${s.round + 1}／${rules.ROUNDS} 個主題`);
  const scene = (i: number) => {
    const colors = ['#ffe3ec', '#c9efff', '#e6f2ff', '#5b5aa8', '#fff1c9'];
    p.box(12, 12, 308, 456, 18, colors[i]!, 4);
    kit.ctx.save();
    kit.ctx.beginPath();
    kit.ctx.roundRect(14, 14, 304, 452, 16);
    kit.ctx.clip();
    if (i === 0) { p.box(0, 380, 330, 100, 0, '#e0b58a'); p.box(40, 50, 90, 100, 10, '#c9efff'); p.line([85, 50, 85, 150]); p.line([40, 100, 130, 100]); }
    if (i === 1) { p.ball(262, 74, 30, '#ffd23f'); p.box(0, 270, 330, 120, 0, '#7bd3ee'); p.box(0, 370, 330, 110, 0, '#f7dfa8'); }
    if (i === 2) { p.box(0, 370, 330, 110, 0, '#fff'); for (let q = 0; q < 26; q++) p.ball(20 + ((q * 67) % 290), 20 + ((q * 91 + clock * 26) % 350), 4, '#fff', 0); }
    if (i === 3) { p.poly([90, 14, 20, 400, 310, 400, 240, 14], '#7a79c9', 0); p.oval(165, 410, 150, 34, '#ff7f96'); for (let q = 0; q < 8; q++) p.star(30 + q * 38, 40 + ((q * 47) % 80), 7, '#ffe27a', 0); }
    if (i === 4) { p.box(0, 340, 330, 140, 0, '#ff9f7a'); for (let q = 0; q < 5; q++) p.box(20 + q * 60, 50, 46, 46, 6, '#fff'); }
    kit.ctx.restore();
  };
  const doll = (outfit: number[], x: number, y: number, size: number) => {
    body(x, y, size);
    for (const i of [0, 3, 2, 1]) wear[i]![outfit[i]!]!(x, y, size);
  };
  const press = () => {
    if (s.phase === 'dress') {
      const stars = rules.show(s);
      kit.sound(stars > 3 ? 'great' : 'good');
      wait = 0;
      for (let i = 0; i < 5; i++) fx.pop(70 + i * 50, 100, '#ffd23f', 8);
    } else if (!rules.next(s)) {
      const sum = s.stars.reduce((a, b) => a + b, 0);
      return kit.end(s.score, '時裝秀結束', `總共 ${sum} 顆星。${sum > 19 ? '捲捲的衣櫃申請擴建。' : '捲捲說舒服最重要。'}`);
    } else kit.sound('tap');
    hud();
  };
  return {
    start() {
      s = rules.create(Math.random);
      fx.clear();
      hud();
    },
    update(dt) {
      clock += dt;
      wait += dt;
      fx.update(dt);
    },
    draw() {
      p.bg('#dcd0ff');
      scene(s.outfit[4]!);
      const hop = s.phase === 'show' ? Math.abs(Math.sin(clock * 5)) * 14 : Math.sin(clock * 2) * 2;
      p.oval(166, 408, 84, 15, '#00000018', 0);
      doll(s.outfit, 166, 258 - hop, 2.5);
      p.box(336, 14, 290, 68, 14, '#fffdf8');
      p.text('今天的主題', 481, 32, 15, '#a08a94');
      p.text(rules.themeOf(s).title, 481, 58, 23);
      if (s.phase === 'show') {
        const stars = s.stars.at(-1)!;
        for (let i = 0; i < 5; i++) if (wait > i * 0.15) p.star(371 + i * 55, 210, 25, i < stars ? '#ffd23f' : '#fff');
        p.label(['', '很有自己的想法', '還不錯', '滿搭的', '超級適合', '完美！大家都在拍照'][stars]!, 481, 290, 24);
      } else {
        tabs.forEach((b, i) => p.button({ ...b }, s.tab === i));
        cards().forEach((r, i) => {
          p.box(r.x, r.y, r.w, r.h, 12, s.outfit[s.tab] === i ? '#ffe27a' : '#fff');
          if (s.tab === 4) p.box(r.x + 10, r.y + 14, 49, 70, 8, ['#ffe3ec', '#7bd3ee', '#e6f2ff', '#5b5aa8', '#ff9f7a'][i]!);
          else if (i) wear[s.tab]![i]!(r.x + 34, r.y + [14, 86, 44, 22][s.tab]!, 1);
          else p.text('—', r.x + 34, r.y + 50, 26, '#cbb9c0');
          p.text(rules.slots[s.tab]!.options[i]!.name, r.x + 34, r.y + 107, 14);
        });
      }
      p.button({ ...go, label: s.phase === 'dress' ? '穿好了' : s.round + 1 < rules.ROUNDS ? '下一個主題' : '看結果' }, true);
      fx.draw();
    },
    down(at) {
      if (inside(go, at, 3)) return press();
      if (s.phase !== 'dress') return;
      const tab = tabs.findIndex((b) => inside(b, at, 2));
      if (tab >= 0) s.tab = tab;
      else if (!rules.wear(s, cards().findIndex((r) => inside(r, at)))) return;
      kit.sound('tap');
    },
    key(code) {
      const i = Number(/^(?:Digit|Numpad)([1-7])$/.exec(code)?.[1] ?? 0) - 1;
      if (i >= 0) rules.wear(s, i);
      else if (code === 'ArrowLeft') s.tab = (s.tab + 4) % 5;
      else if (code === 'ArrowRight') s.tab = (s.tab + 1) % 5;
      else if (code === 'Space' || code === 'Enter') press();
      else return false;
      return true;
    },
  };
};
export default create;
