import { inside, type Button } from '../../game-kit/pen';
import { trickTable } from '../../game-kit/trick-table';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const names = ['你', '捲捲', '噗通', '小雞'];
const create: CreateGame = async (kit) => {
  const table = await trickTable(kit);
  const { p } = table;
  let s = rules.create(Math.random);
  let wait = 0;
  const go: Button = { id: 'go', label: '', x: 240, y: 330, w: 160, h: 38 };
  const hud = () => kit.hud(s.totals[0]! + s.points[0]!, s.phase === 'pass' ? '選三張傳給捲捲' : `第 ${s.rounds} 局，分數越低越好`);
  const press = () => {
    if (s.phase === 'pass' && rules.pass(s)) kit.sound('good');
    else if (s.phase === 'round') rules.nextRound(s, Math.random);
    else return;
    wait = 0.5;
    hud();
  };
  return {
    start() {
      s = rules.create(Math.random);
      wait = 0;
      hud();
    },
    update(dt) {
      wait -= dt;
      if (wait > 0) return;
      if (s.phase === 'over') {
        const place = rules.place(s);
        return kit.end(rules.finalScore(s), place === 1 ? '你贏了' : `第 ${place} 名`, `最後拿了 ${s.totals[0]} 分。${place === 1 ? '一點都不傷心。' : '紅心有點傷心。'}`);
      }
      if (s.phase !== 'play') return;
      if (s.trick.length === 4) {
        const { who, gain } = rules.collect(s);
        kit.sound(who === 0 && gain ? 'bad' : 'tap');
        wait = 0.35;
        hud();
      } else if (s.turn) {
        rules.play(s, rules.think(s, s.turn));
        kit.sound('tap');
        wait = s.trick.length === 4 ? 0.9 : 0.4;
      }
    },
    draw() {
      const mine = s.phase === 'play' && s.turn === 0 && s.trick.length < 4;
      const hand = s.hands[0]!;
      table.draw({
        color: '#f7a9c4', hand, trick: s.trick, chosen: s.chosen, turn: s.phase === 'play' ? s.turn : -1,
        legal: s.phase === 'pass' ? hand : mine ? rules.legal(s, 0) : [],
        tags: names.map((x, i) => `${x} ${s.totals[i]! + (s.phase === 'play' ? s.points[i]! : 0)}`), counts: s.hands.map((x) => x.length),
      });
      if (s.phase === 'pass') {
        p.label('選三張不想要的牌，傳給左邊的捲捲', 320, 210, 22);
        p.button({ ...go, label: `傳牌 ${s.chosen.length}／3` }, true, s.chosen.length !== 3);
      } else if (s.phase === 'round') {
        p.box(170, 116, 300, 200, 20, '#fffdf8');
        p.text('這一局結算', 320, 142, 24);
        names.forEach((x, i) => p.text(`${x}　+${s.points[i]}　共 ${s.totals[i]} 分`, 320, 176 + i * 32, 20));
        p.button({ ...go, label: '下一局' }, true);
      } else if (mine) p.label('輪到你', 320, 346, 20);
    },
    down(at) {
      if (inside(go, at, 4) && s.phase !== 'play') return press();
      const card = table.hit(s.hands[0]!, at);
      if (!card) return;
      if (s.phase === 'pass') {
        if (s.chosen.includes(card.id)) s.chosen = s.chosen.filter((x) => x !== card.id);
        else if (s.chosen.length < 3) s.chosen.push(card.id);
        kit.sound('tap');
      } else if (s.phase === 'play' && s.turn === 0) {
        const ok = rules.play(s, card);
        kit.sound(ok ? 'tap' : 'bad');
        if (ok) wait = s.trick.length === 4 ? 0.9 : 0.4;
      }
    },
    key(code) {
      if (code !== 'Space' && code !== 'Enter') return false;
      press();
      return true;
    },
  };
};
export default create;
