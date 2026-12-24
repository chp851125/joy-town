import { guests } from '../../art/guests';
import { cardPainter } from '../../game-kit/card-art';
import type { Card } from '../../game-kit/cards';
import { effects, inside, pen, type Button } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const names = ['你', '兔子', '黑熊', '青蛙'];
const seats = [[52, 316], [52, 150], [320, 40], [588, 150]] as const;
const spots = [[320, 250], [196, 158], [320, 92], [444, 158]] as const;
const [HAND_Y, CW, CH] = [386, 58, 82];
const buttons: Button[] = [{ id: 'play', label: '出牌', x: 330, y: 324, w: 104, h: 40 }, { id: 'pass', label: '不要', x: 444, y: 324, w: 84, h: 40 }, { id: 'hint', label: '提示', x: 538, y: 324, w: 84, h: 40 }];
const go: Button = { id: 'go', label: '下一局', x: 240, y: 300, w: 160, h: 42 };
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const [big, small, faces] = await Promise.all([cardPainter(kit, p, CW, CH), cardPainter(kit, p, 46, 65), Promise.all(guests.slice(0, 4).map((x) => kit.sprite(x, 54, 1)))]);
  let s = rules.create(Math.random);
  let chosen = new Set<number>();
  let tried = 0;
  let wait = 0.8;
  const handX = (i: number) => 320 - CW / 2 + (i - (s.hands[0]!.length - 1) / 2) * 45;
  const mine = () => s.phase === 'play' && s.turn === 0 && wait <= 0;
  const cards = () => s.hands[0]!.filter((c) => chosen.has(c.id));
  const hud = () => kit.hud(rules.finalScore(s), `第 ${s.round}／${rules.ROUNDS} 局　${s.phase !== 'play' ? '結算' : s.turn ? `${names[s.turn]}在想` : s.last ? `要壓過${rules.kindName[s.last.kind]}` : '隨便你出'}`);
  const act = (id: string) => {
    if (s.phase === 'round') {
      if (wait > 0) return;
      rules.nextRound(s, Math.random);
      chosen = new Set();
      wait = 0.8;
      kit.sound('good');
      return hud();
    }
    if (!mine()) return;
    if (id === 'hint') {
      /* 一直按會換下一種出法 */
      const list = rules.combos(s.hands[0]!).filter((c) => !rules.why(s, c));
      const auto = rules.think(s);
      if (!list.length) return fx.say(320, 300, '沒有壓得過的，按「不要」');
      const pick = !tried && auto ? auto : list[tried % list.length]!.cards;
      tried++;
      chosen = new Set(pick.map((c) => c.id));
      return kit.sound('tap');
    }
    if (id === 'pass') {
      if (!rules.pass(s)) return fx.say(320, 300, '你先出，不能說不要');
      kit.sound('tap');
    } else {
      const reason = rules.why(s, rules.read(cards()));
      if (reason) {
        kit.sound('bad');
        return fx.say(320, 300, reason);
      }
      rules.play(s, cards());
      kit.sound('good');
    }
    chosen = new Set();
    tried = 0;
    wait = 0.7;
    hud();
  };
  const fan = (list: Card[], x: number, y: number) => list.forEach((c, i) => small.card(c, x - 23 + (i - (list.length - 1) / 2) * 25, y - 32));
  return {
    start() {
      s = rules.create(Math.random);
      chosen = new Set();
      wait = 0.8;
      tried = 0;
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      wait -= dt;
      if (wait > 0) return;
      if (s.phase === 'over') {
        const place = rules.place(s);
        return kit.end(rules.finalScore(s), place === 1 ? '你是大老二' : `第 ${place} 名`, `三局下來 ${s.points[0]! > 0 ? '+' : ''}${s.points[0]} 分。${place === 1 ? '其他三位開始懷疑洗牌的人。' : '手上的 2 都還沒出完。'}`);
      }
      if (s.phase !== 'play' || !s.turn) return hud();
      const move = rules.think(s);
      if (move) rules.play(s, move);
      else rules.pass(s);
      kit.sound('tap');
      tried = 0;
      wait = s.phase === 'play' ? 0.75 : 1.6;
      hud();
    },
    draw() {
      p.bg('#7fbf9a');
      p.oval(320, 176, 238, 118, '#93cfab', 4);
      seats.forEach(([x, y], i) => {
        if (s.turn === i && s.phase === 'play') p.ball(x, y, 38, '#ffffff80', 0);
        faces[i]!(x, y, 0.74);
        const label = i ? `${names[i]} ${s.hands[i]!.length} 張` : names[0]!;
        if (i === 2) p.label(label, x + 88, y - 8, 17);
        else p.label(label, x, y + 42, 17);
        p.label(`${s.points[i]! > 0 ? '+' : ''}${s.points[i]}`, i === 2 ? x + 88 : x, i === 2 ? y + 14 : y + 62, 15, '#7a5a68');
      });
      s.shown.forEach((what, i) => {
        const [x, y] = spots[i]!;
        if (what === 'pass') p.label('不要', x, y, 20, '#a08a94');
        else if (what) fan(what.cards, x, y);
      });
      s.hands[0]!.forEach((c, i) => big.card(c, handX(i), HAND_Y - (chosen.has(c.id) ? 20 : 0), mine() || s.phase !== 'play' ? '' : '#efe4e8'));
      if (s.phase === 'round' || s.phase === 'over') {
        p.box(160, 96, 320, 260, 22, '#fffdf8', 5);
        p.text(`第 ${s.round} 局結算`, 320, 126, 24);
        names.forEach((x, i) => p.text(`${x}　${s.gains[i]! > 0 ? '+' : ''}${s.gains[i]}　共 ${s.points[i]}`, 320, 164 + i * 33, 20, s.gains[i]! > 0 ? '#e0304a' : undefined));
        if (s.phase === 'round') p.button(go, true);
      } else for (const b of buttons) p.button(b, b.id === 'play' && mine() && cards().length > 0 && !rules.why(s, rules.read(cards())), !mine() || (b.id === 'pass' && !s.last));
      fx.draw();
    },
    down(at) {
      if (s.phase === 'round') return inside(go, at, 6) ? act('go') : undefined;
      const b = buttons.find((x) => inside(x, at, 3));
      if (b) return act(b.id);
      const hand = s.hands[0]!;
      for (let i = hand.length - 1; i >= 0; i--) if (inside({ x: handX(i), y: HAND_Y - 20, w: CW, h: CH + 24 }, at)) {
        const { id } = hand[i]!;
        if (!chosen.delete(id)) chosen.add(id);
        return kit.sound('tap');
      }
    },
    key(code) {
      const id = ({ Enter: 'play', Space: 'play', KeyP: 'pass', KeyH: 'hint' } as Record<string, string>)[code];
      if (!id) return false;
      act(id);
      return true;
    },
  };
};
export default create;
