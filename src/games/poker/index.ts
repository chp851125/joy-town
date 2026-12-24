import { cardPainter } from '../../game-kit/card-art';
import { inside, pen, type Button } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const art = await cardPainter(kit, p, 100, 138);
  let s = rules.create();
  const x = (i: number) => 38 + i * 116;
  const Y = 236;
  const go: Button = { id: 'go', label: '', x: 330, y: 414, w: 180, h: 50 };
  const tip: Button = { id: 'tip', label: '幫我選', x: 130, y: 414, w: 180, h: 50 };
  const hud = () => kit.hud(s.chips, `第 ${s.round}／${rules.ROUNDS} 局，每局 ${rules.BET} 個虛擬籌碼`);
  const press = () => {
    if (s.phase === 'hold') {
      rules.swap(s);
      kit.sound(s.rank < 0 ? 'bad' : s.rank < 7 ? 'great' : 'good');
    } else if (rules.isOver(s)) return kit.end(s.chips, s.chips < rules.BET ? '籌碼用完了' : '收桌了', `最後剩 ${s.chips} 個籌碼。${s.chips > rules.START ? '麻糬的撲克臉是天生的。' : '麻糬的表情完全沒變。'}`);
    else {
      if (s.phase === 'done') s.round++;
      rules.deal(s, Math.random);
      kit.sound('tap');
    }
    hud();
  };
  const toggle = (i: number) => {
    if (s.phase !== 'hold') return;
    s.kept[i] = !s.kept[i];
    kit.sound('tap');
  };
  return {
    start() {
      s = rules.create();
      hud();
    },
    update() {},
    draw() {
      p.bg('#b8a4e8');
      rules.hands.forEach((h, i) => {
        const [cx, cy] = [30 + (i % 3) * 196, 20 + Math.floor(i / 3) * 42];
        p.box(cx, cy, 188, 36, 10, s.rank === i ? '#ffd23f' : '#fffdf8', 2);
        p.text(h.name, cx + 10, cy + 19, 17, undefined, 'left');
        p.text(`×${h.pays}`, cx + 178, cy + 19, 17, undefined, 'right');
      });
      for (let i = 0; i < 5; i++) {
        const card = s.hand[i];
        if (!card) {
          art.back(x(i), Y);
          continue;
        }
        const kept = s.phase === 'hold' && s.kept[i];
        art.card(card, x(i), Y - (kept ? 12 : 0), kept ? '#fff1a8' : '');
        if (kept) p.label('留下', x(i) + 50, Y - 24, 20);
      }
      const message = s.phase === 'deal' ? '湊出越稀有的牌型，籌碼越多' : s.phase === 'hold' ? '點想留下的牌，其他會換掉' : s.rank < 0 ? '沒有湊到牌型' : `${rules.hands[s.rank]!.name} +${s.gain}`;
      p.label(message, 320, 176, 26);
      p.button({ ...go, label: s.phase === 'hold' ? '換牌' : rules.isOver(s) ? '看結果' : '發牌' }, true);
      p.button(tip, false, s.phase !== 'hold');
    },
    down(at) {
      if (inside(go, at, 4)) return press();
      if (inside(tip, at, 4) && s.phase === 'hold') {
        s.kept = rules.advise(s.hand);
        return kit.sound('tap');
      }
      const i = [0, 1, 2, 3, 4].find((n) => inside({ x: x(n), y: Y - 14, w: 100, h: 152 }, at));
      if (i !== undefined) toggle(i);
    },
    key(code) {
      const digit = Number(/^(?:Digit|Numpad)([1-5])$/.exec(code)?.[1] ?? 0);
      if (digit) toggle(digit - 1);
      else if (code === 'Space' || code === 'Enter') press();
      else return false;
      return true;
    },
  };
};
export default create;
