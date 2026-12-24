import { cardPainter } from './card-art';
import type { Card } from './cards';
import * as core from './patience';
import { effects, inside, menu, pen, type Button } from './pen';
import type { CreateGame, Point } from './types';

export interface Spot { x: number; y: number; /** 牌往下疊的間距 */ fan?: number; /** 往右攤開最後幾張 */ wide?: number; mark?: string }
export interface Table {
  /** 有難度可選時，先出現選單 */
  levels?: { label: string; rules: core.Rules }[];
  rules: core.Rules;
  spots: Spot[];
  color: string;
  cardWidth?: number;
  /** 收到一張幾分，全部收完另外加 500 */
  perCard?: number;
  won: string;
}

/** 接龍類共用畫面：拖曳、點一下自動搬、復原、提示 */
export const patienceGame = (table: Table): CreateGame => async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const w = table.cardWidth ?? 62;
  const art = await cardPainter(kit, p, w, Math.round(w * 1.36));
  const levels = table.levels && menu(p, '選難度', table.levels.map((x) => x.label));
  let rules = table.rules;
  let s = core.create(rules, Math.random);
  let choosing = Boolean(levels);
  let drag: { from: number; index: number; dx: number; dy: number; x: number; y: number; moved: boolean } | undefined;
  let tip: core.Move | undefined;
  let tipTime = 0;
  let done = 0;

  const names = [['undo', '復原'], ['tip', '提示'], ['quit', '結束']] as const;
  const buttons = names.map(([id, label], i): Button => ({ id, label, x: 430 + i * 68, y: 444, w: 62, h: 30 }));
  const score = () => core.collected(rules, s.piles) * (table.perCard ?? 10);
  const hud = () => kit.hud(score(), choosing ? '先選難度' : `已走 ${s.moves} 步`);

  /** 牌多的時候縮小間距，整欄才不會超出畫面 */
  const position = (pile: number, index: number) => {
    const spot = table.spots[pile]!;
    const cards = s.piles[pile]!;
    if (spot.wide) return { x: spot.x + Math.max(0, index - Math.max(0, cards.length - spot.wide)) * 18, y: spot.y };
    if (!spot.fan) return { x: spot.x, y: spot.y };
    const gaps = cards.slice(0, -1).map((c) => (c.up ? spot.fan! : spot.fan! * 0.45));
    const total = gaps.reduce((a, b) => a + b, 0);
    const squeeze = Math.min(1, (436 - spot.y - art.h) / Math.max(1, total));
    return { x: spot.x, y: spot.y + gaps.slice(0, index).reduce((a, b) => a + b, 0) * squeeze };
  };
  const find = (at: { x: number; y: number }) => {
    for (let pile = 0; pile < s.piles.length; pile++) {
      for (let i = s.piles[pile]!.length - 1; i >= 0; i--) if (inside({ ...position(pile, i), w: art.w, h: art.h }, at)) return { pile, index: i };
      if (inside({ ...table.spots[pile]!, w: art.w, h: art.h }, at)) return { pile, index: -1 };
    }
    return undefined;
  };
  const check = () => {
    hud();
    if (rules.isWon(s.piles) && !done) {
      done = 1.4;
      kit.sound('great');
    }
  };
  const act = (id: string) => {
    if (id === 'undo') kit.sound(core.undo(s) ? 'tap' : 'bad');
    if (id === 'tip') {
      tip = core.hint(rules, s.piles);
      tipTime = 1.6;
      if (!tip) fx.say(320, 240, '沒有好走的，試試發牌');
    }
    if (id === 'quit') return kit.end(score(), '先到這裡', `收了 ${core.collected(rules, s.piles)} 張牌。牌說下次再洗乾淨一點。`);
    hud();
  };
  const begin = (level: number) => {
    if (level < 0 || !table.levels) return;
    rules = table.levels[level]!.rules;
    s = core.create(rules, Math.random);
    choosing = false;
    hud();
  };
  const cardAt = (card: Card, x: number, y: number, hot: boolean) => art.card(card, x, y, hot ? '#fff1a8' : '');

  return {
    start() {
      s = core.create(rules, Math.random);
      choosing = Boolean(levels);
      drag = tip = undefined;
      done = 0;
      fx.clear();
      hud();
    },
    update(dt) {
      fx.update(dt);
      tipTime = Math.max(0, tipTime - dt);
      if (!done) return;
      if (Math.random() < 0.3) fx.pop(60 + Math.random() * 520, 60 + Math.random() * 300, '#ffd23f');
      done -= dt;
      if (done <= 0) kit.end(score() + 500 + Math.max(0, 300 - s.moves), '全部收完了', `用了 ${s.moves} 步。${table.won}`);
    },
    phone: () => (choosing ? levels!.view : undefined),
    draw() {
      p.bg(table.color);
      if (choosing) return levels!.draw();
      s.piles.forEach((cards, pile) => {
        const spot = table.spots[pile]!;
        art.slot(spot.x, spot.y, spot.mark);
        const from = spot.fan ? 0 : Math.max(0, cards.length - (spot.wide ?? 2) - 1);
        cards.forEach((card, i) => {
          if (i < from || (drag?.moved && drag.from === pile && i >= drag.index)) return;
          const at = position(pile, i);
          cardAt(card, at.x, at.y, tipTime > 0 && ((tip?.from === pile && i >= tip.index) || (tip?.to === pile && i === cards.length - 1)));
        });
        if (!spot.fan && !spot.wide && cards.length > 1 && !cards.at(-1)!.up) p.label(cards.length, spot.x + art.w / 2, spot.y + art.h - 14, 18);
      });
      for (const b of buttons) p.button(b);
      if (drag?.moved) {
        const { x, y } = drag;
        s.piles[drag.from]!.slice(drag.index).forEach((card, i) => cardAt(card, x, y + i * 24, false));
      }
      fx.draw();
    },
    down(at) {
      if (choosing) {
        const level = levels!.pick(at);
        if (level >= 0) kit.sound('tap');
        return begin(level);
      }
      if (done) return;
      const b = buttons.find((x) => inside(x, at, 3));
      if (b) return act(b.id);
      const hit = find(at);
      if (!hit) return;
      if (hit.index >= 0 && rules.canPick(s.piles, hit.pile, hit.index)) {
        const q = position(hit.pile, hit.index);
        drag = { from: hit.pile, index: hit.index, dx: at.x - q.x, dy: at.y - q.y, x: q.x, y: q.y, moved: false };
      } else if (core.tap(rules, s, hit.pile)) {
        kit.sound('tap');
        check();
      }
    },
    move(at: Point) {
      if (!drag) return;
      const [x, y] = [at.x - drag.dx, at.y - drag.dy];
      if (Math.hypot(x - drag.x, y - drag.y) > 6) drag.moved = true;
      if (drag.moved) Object.assign(drag, { x, y });
    },
    up() {
      if (!drag) return;
      const { from, index, moved, x, y } = drag;
      drag = undefined;
      let to = -1;
      if (moved) {
        /* 看牌壓到哪一疊最多，不用對得很準 */
        let most = 0;
        s.piles.forEach((cards, pile) => {
          if (!core.canMove(rules, s.piles, { from, index, to: pile })) return;
          const q = position(pile, Math.max(0, cards.length - 1));
          const area = Math.max(0, art.w - Math.abs(q.x - x)) * Math.max(0, art.h * 1.5 - Math.abs(q.y - y));
          if (area > most) [most, to] = [area, pile];
        });
      } else to = core.autoTarget(rules, s.piles, from, index);
      if (to >= 0 && core.move(rules, s, { from, index, to })) kit.sound(rules.goals.includes(to) ? 'good' : 'tap');
      else if (!moved && core.tap(rules, s, from)) kit.sound('tap');
      check();
    },
    key(code) {
      if (choosing) {
        begin(levels!.key(code));
        return true;
      }
      if (code === 'KeyZ' || code === 'KeyU') act('undo');
      else if (code === 'KeyH') act('tip');
      else return false;
      return true;
    },
  };
};
