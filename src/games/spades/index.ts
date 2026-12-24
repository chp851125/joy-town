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
  const go: Button = { id: 'go', label: '下一局', x: 240, y: 330, w: 160, h: 38 };
  const bids = Array.from({ length: 10 }, (_, i): Button => ({ id: String(i + 1), label: String(i + 1), x: 176 + (i % 5) * 60, y: 200 + Math.floor(i / 5) * 54, w: 48, h: 44 }));
  const hud = () => kit.hud(Math.max(0, s.totals[0]), `第 ${s.rounds} 局，我們 ${s.totals[0]}：他們 ${s.totals[1]}`);
  const next = () => {
    if (s.phase !== 'round') return;
    rules.nextRound(s, Math.random);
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
        const [us, them] = s.totals;
        return kit.end(Math.max(0, us + (us > them ? 100 : 0)), us > them ? '我們贏了' : us === them ? '平手' : '他們贏了', `最後 ${us} 比 ${them}。${us > them ? '噗通跟你擊了掌，有點濕。' : '噗通說沒關係，看起來有關係。'}`);
      }
      if (s.phase !== 'play') return;
      if (s.trick.length === 4) {
        kit.sound(rules.collect(s).who % 2 ? 'tap' : 'good');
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
        color: '#9db4e8', hand, trick: s.trick, chosen: [], turn: s.phase === 'play' ? s.turn : -1, legal: s.phase === 'bid' ? hand : mine ? rules.legal(s, 0) : [],
        tags: names.map((x, i) => (s.bids.length ? `${x} ${s.won[i]}／${s.bids[i]}` : x)), counts: s.hands.map((x) => x.length),
      });
      if (s.phase === 'bid') {
        p.box(150, 112, 340, 212, 20, '#fffdf8');
        p.text('你想吃幾墩？', 320, 144, 26);
        p.text(`看牌大概是 ${rules.estimate(hand)} 墩，黑桃最大`, 320, 176, 17);
        for (const b of bids) p.button(b);
      } else if (s.phase === 'round') {
        p.box(170, 130, 300, 180, 20, '#fffdf8');
        p.text('這一局結算', 320, 160, 24);
        p.text(`我們喊 ${s.bids[0]! + s.bids[2]!}，吃 ${s.won[0]! + s.won[2]!}`, 320, 204, 20);
        p.text(`他們喊 ${s.bids[1]! + s.bids[3]!}，吃 ${s.won[1]! + s.won[3]!}`, 320, 240, 20);
        p.text(`總分 ${s.totals[0]} 比 ${s.totals[1]}`, 320, 280, 22);
        p.button(go, true);
      } else if (mine) p.label('輪到你', 320, 346, 20);
    },
    down(at) {
      if (s.phase === 'round' && inside(go, at, 4)) return next();
      if (s.phase === 'bid') {
        const b = bids.find((x) => inside(x, at, 3));
        if (!b) return;
        rules.bid(s, Number(b.id));
        return kit.sound('good');
      }
      const card = table.hit(s.hands[0]!, at);
      if (!card || s.phase !== 'play' || s.turn) return;
      const ok = rules.play(s, card);
      kit.sound(ok ? 'tap' : 'bad');
      if (ok) wait = s.trick.length === 4 ? 0.9 : 0.4;
    },
    key(code) {
      if (code !== 'Space' && code !== 'Enter') return false;
      next();
      return true;
    },
  };
};
export default create;
