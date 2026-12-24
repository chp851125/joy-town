import { plopHead } from '../../art/characters';
import { cardPainter } from '../../game-kit/card-art';
import type { Card } from '../../game-kit/cards';
import { inside, pen, type Button } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const words = { win: '你贏了', lose: '莊家贏', push: '平手', blackjack: '剛好 21 點！' };
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const [art, dealer] = await Promise.all([cardPainter(kit, p, 74, 102), kit.sprite(plopHead(), 48, 1)]);
  let s = rules.create();
  let wait = 0;
  const row = (labels: [string, string][]): Button[] => labels.map(([id, label], i) => ({ id, label, x: 320 - labels.length * 66 + i * 132 + 6, y: 418, w: 120, h: 48 }));
  const buttons = () =>
    s.phase === 'bet' ? row(rules.BETS.map((x) => [String(x), `押 ${x}`])) : s.phase === 'player' ? row([['hit', '再一張'], ['stand', '停牌'], ['double', '加倍']]) : s.phase === 'done' ? row([['next', rules.isOver(s) ? '看結果' : '下一局']]) : [];
  const off = (id: string) => (id === 'double' ? !rules.canDouble(s) : Number(id) > s.chips);
  const hud = () => kit.hud(s.chips, `第 ${s.round}／${rules.ROUNDS} 局，虛擬籌碼`);
  const finish = () => {
    if (s.phase !== 'done') return;
    kit.sound(s.gain > 0 ? 'great' : s.gain ? 'bad' : 'tap');
    hud();
  };
  const act = (id: string) => {
    if (off(id)) return kit.sound('bad');
    if (id === 'next') {
      if (rules.isOver(s)) return kit.end(s.chips, s.chips < rules.BETS[0]! ? '籌碼用完了' : '收桌了', `最後剩 ${s.chips} 個籌碼。${s.chips > rules.START ? '噗通默默把毛巾擰乾。' : '還好都是假的。'}`);
      rules.next(s);
    } else if (id === 'hit') rules.hit(s);
    else if (id === 'stand') rules.stand(s);
    else if (id === 'double') rules.double(s);
    else rules.deal(s, Number(id), Math.random);
    kit.sound('tap');
    wait = 0.6;
    finish();
  };
  const hand = (cards: Card[], y: number, hide: boolean) =>
    cards.forEach((card, i) => {
      const x = 320 - 37 + (i - (cards.length - 1) / 2) * Math.min(84, 420 / cards.length);
      hide && i ? art.back(x, y) : art.card(card, x, y);
    });
  return {
    start() {
      s = rules.create();
      hud();
    },
    update(dt) {
      wait -= dt;
      if (s.phase !== 'dealer' || wait > 0) return;
      rules.dealerStep(s);
      kit.sound('tap');
      wait = 0.6;
      finish();
    },
    draw() {
      p.bg('#6cb98a');
      p.oval(320, 40, 420, 380, '#7fcf9a', 0);
      dealer(70, 90, 1);
      const hide = s.phase === 'player';
      hand(s.dealer, 40, hide);
      hand(s.player, 268, false);
      if (s.player.length) {
        p.label(hide ? '莊家 ？' : `莊家 ${rules.total(s.dealer)}`, 70, 158, 22);
        p.label(`你 ${rules.total(s.player)}`, 70, 318, 26);
      } else p.label('這局要押多少？', 320, 210, 34);
      if (s.bet && s.player.length) {
        p.ball(580, 318, 30, '#ff7f96');
        p.text(s.bet, 580, 319, 22, '#fff');
      }
      if (s.result) p.label(`${words[s.result]}${s.gain ? ` ${s.gain > 0 ? '+' : ''}${s.gain}` : ''}`, 320, 206, 38);
      for (const b of buttons()) p.button(b, false, off(b.id));
    },
    down(at) {
      const b = buttons().find((x) => inside(x, at, 4));
      if (b) act(b.id);
    },
    key(code) {
      const i = Number(/\d$/.exec(code)?.[0] ?? (code === 'Space' ? 1 : 0)) - 1;
      const b = buttons()[i];
      if (b) act(b.id);
      return Boolean(b);
    },
  };
};
export default create;
