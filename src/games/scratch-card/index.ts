import { O } from '../../art/draw';
import { effects, inside, pen, type Button } from '../../game-kit/pen';
import { snacks } from '../../game-kit/snacks';
import type { CreateGame } from '../../game-kit/types';
import { layer, type Point } from '../../game-kit/wipe';
import * as rules from './logic';

const { X, Y, SIZE } = rules;
const looks = [0, 14, 6, 2, 12, 3];
const papers = ['#ffb3c8', '#a5dcf7', '#ffe27a', '#b9efc4', '#d5bdf8'];
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  let s = rules.create(Math.random);
  let last: Point | undefined;
  let coin = { x: 540, y: 380 };
  let quiet = 0;
  const next: Button = { id: 'next', label: '下一張', x: 482, y: 210, w: 140, h: 56 };
  const cover = layer(SIZE * 3, SIZE * 3, (q) => {
    q.box(0, 0, SIZE * 3, SIZE * 3, 0, '#c4c9d6', 0);
    for (let i = -3; i < 12; i++) q.line([i * 34, 0, i * 34 + 90, SIZE * 3], '#d5d9e3', 9);
    for (let i = 0; i < 9; i++) q.text('？', (i % 3) * SIZE + 45, Math.floor(i / 3) * SIZE + 47, 34, '#9da4b8');
  });
  const hud = () => kit.hud(s.score, `第 ${s.card}／${rules.CARDS} 張，中了 ${s.wins} 張`);
  const go = (at: Point) => {
    quiet--;
    coin = { x: at.x, y: at.y };
    if (!last) return;
    const to = { x: at.x - X, y: at.y - Y };
    if (!s.open) {
      cover.erase(last, to, 20);
      if (quiet < 0) {
        quiet = 6;
        kit.sound('tap');
      }
      if (rules.scratch(s, last, to)) {
        cover.clear();
        kit.sound(s.win < 0 ? 'good' : 'great');
        fx.say(320, 100, s.win < 0 ? '沒中，安慰獎 +5' : `三個一樣！+${rules.prizes[s.win]}`);
        if (s.win >= 0) for (let i = 0; i < 9; i++) if (s.symbols[i] === s.win) fx.pop(X + (i % 3) * SIZE + 45, Y + Math.floor(i / 3) * SIZE + 45, '#ffd23f', 10);
        hud();
      }
    }
    last = to;
  };
  return {
    start() {
      s = rules.create(Math.random);
      cover.redo();
      last = undefined;
      fx.clear();
      hud();
    },
    update: (dt) => fx.update(dt),
    draw() {
      p.bg('#fff0d9');
      for (let i = 0; i < 8; i++) p.star(510 + ((i * 47) % 120), 30 + i * 58, 12, '#ffe3b0');
      p.box(155, 22, 330, 436, 22, papers[(s.card - 1) % 5]!, 5);
      p.text('刮刮小點心', 320, 60, 34);
      p.text('三個一樣就有獎', 320, 98, 18);
      p.box(X - 6, Y - 6, SIZE * 3 + 12, SIZE * 3 + 12, 10, '#fffdf8', 4);
      s.symbols.forEach((k, i) => {
        const [x, y] = [X + (i % 3) * SIZE + 45, Y + Math.floor(i / 3) * SIZE + 45];
        if (s.open && k === s.win) p.box(x - 41, y - 41, 82, 82, 12, '#fff1a8', 0);
        p.at(x, y, () => snacks[looks[k]!]!(p), 1.5);
      });
      cover.draw(kit.ctx, X, Y);
      p.text(`No. 00${s.card}`, 320, 430, 16);
      p.text('獎項', 78, 60, 20);
      rules.prizes.forEach((n, i) => {
        p.at(46, 104 + i * 52, () => snacks[looks[i]!]!(p), 0.85);
        p.text(`×3　${n} 分`, 104, 105 + i * 52, 16);
      });
      if (s.open) p.button({ ...next, label: s.card < rules.CARDS ? '下一張' : '看結果' }, true);
      else {
        p.ball(coin.x, coin.y, 22, '#ffd23f', 4);
        p.ball(coin.x, coin.y, 14, '#ffe27a', 2);
        p.text('町', coin.x, coin.y + 1, 15, O);
      }
      fx.draw();
    },
    down(at) {
      if (s.open && inside(next, at, 4)) {
        if (s.card >= rules.CARDS) return kit.end(s.score, '五張刮完了', s.wins ? `中了 ${s.wins} 張。指甲縫裡的銀粉是贈品。` : '一張都沒中，但刮得很乾淨。');
        s = rules.create(Math.random, s.card + 1, s.score, s.wins);
        cover.redo();
        kit.sound('tap');
        return hud();
      }
      last = { x: at.x - X, y: at.y - Y };
      go(at);
    },
    move: go,
    up: () => void (last = undefined),
    key(code) {
      return code === 'Space';
    },
  };
};
export default create;
