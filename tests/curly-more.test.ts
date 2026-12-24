import { describe, expect, it } from 'vitest';
import * as delivery from '../src/games/curly-delivery/logic';
import * as knit from '../src/games/curly-knit/logic';
import * as mail from '../src/games/curly-mail/logic';
import * as nails from '../src/games/curly-nails/logic';
import * as oden from '../src/games/curly-oden/logic';
import * as popsicle from '../src/games/curly-popsicle/logic';
import * as pottery from '../src/games/curly-pottery/logic';
import * as roses from '../src/games/curly-roses/logic';
import * as sandwich from '../src/games/curly-sandwich/logic';
import { median, play, shake } from './helpers/player';

/** 每隔一段時間做一件事 */
const every = (random: () => number, gap: number) => {
  let next = 0.5;
  return (time: number) => time >= next && Boolean((next = time + Math.max(0.08, gap + shake(random, gap * 0.4))));
};
const middle = (b: { x: number; y: number; w: number; h: number }) => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
/** 普通玩家玩一局的時間、完成幾份都要合理 */
const fair = (name: string, list: number[], low: number, high: number) => {
  expect(median(list), name).toBeGreaterThanOrEqual(low);
  expect(median(list), name).toBeLessThanOrEqual(high);
};

describe('捲捲第二批', () => {
  it('做冰棒', () => fair('做冰棒', play('捲捲做冰棒', popsicle, 120, (random) => {
    const ready = every(random, 0.9);
    let stop = 0;
    return (s, input, time) => {
      input.hold = s.held;
      if (s.stage === 'dip' && !s.held && ready(time)) {
        popsicle.press(s, 0, random);
        stop = s.want + shake(random, 0.09);
      } else if (s.held && s.depth >= stop) popsicle.release(s);
      else if (s.stage === 'top' && ready(time)) popsicle.digit(s, random() < 0.98 ? s.top + 1 : 1);
    };
  }, (s) => s.made), 8, 48));
  it('三明治', () => fair('三明治', play('捲捲三明治', sandwich, 120, (random) => {
    const ready = every(random, 0.7);
    return (s, _, time) => {
      if (s.look > 0 || s.wait > 0 || !ready(time)) return;
      const forget = s.got.length > 3 && random() < 0.12;
      if (forget && random() < 0.6) sandwich.press(s, 0, random);
      else sandwich.digit(s, forget ? 1 : s.want[s.got.length]! + 1);
    };
  }, (s) => s.made), 6, 25));
  it('織毛線', () => fair('織毛線', play('捲捲織毛線', knit, 100, (random) => {
    const ready = every(random, 0.27);
    return (s, _, time) => {
      if (s.wait <= 0 && ready(time)) knit.press(s, (random() < 0.96 ? 1 : -1) * knit.want(s) as 1 | -1);
    };
  }, (s) => s.made), 2, 9));
  it('彩繪陶器', () => fair('彩繪陶器', play('捲捲彩繪陶器', pottery, 120, (random) => {
    let off = 0;
    let last = 0;
    return (s, _, time) => {
      if (s.wait > 0 || time < last) return;
      const b = s.bands.find((q) => !q.done && Math.abs(q.at - s.brush + off) < 0.012);
      if (!b) return;
      pottery.digit(s, random() < 0.98 ? b.color + 1 : 1);
      [off, last] = [shake(random, 0.06), time + 0.35];
    };
  }, (s) => s.made), 6, 40));
  it('美甲', () => fair('美甲', play('捲捲美甲', nails, 130, (random) => {
    const ready = every(random, 0.62);
    return (s, _, time) => {
      if (s.wait > 0 || !ready(time)) return;
      const paint = s.want.findIndex((q, i) => q.color !== s.got[i]!.color);
      const i = paint >= 0 ? paint : s.want.findIndex((q, k) => q.gem !== s.got[k]!.gem);
      const tool = paint >= 0 ? s.want[i]!.color : 5 + s.want[i]!.gem;
      const same = s.want.findIndex((q, k) => (paint >= 0 ? q.color === s.tool && s.got[k]!.color !== q.color : q.gem === s.tool - 5 && s.got[k]!.gem !== q.gem));
      if (same >= 0) nails.press(s, 0, random, nails.nails[same]);
      else nails.digit(s, tool + 1);
    };
  }, (s) => s.made), 6, 20));
  it('關東煮', () => fair('關東煮', play('捲捲關東煮', oden, 120, (random) => {
    const ready = every(random, 0.85);
    return (s, _, time) => {
      if (s.wait > 0 || !ready(time)) return;
      const b = s.bits.find((q) => q.kind === s.want[s.got.length] && oden.isUp(q));
      if (b) oden.press(s, 0, random, { x: b.x + shake(random, 22), y: b.y + shake(random, 22) });
    };
  }, (s) => s.made), 8, 32));
  it('分信', () => fair('分信', play('捲捲分信', mail, 100, (random) => {
    const ready = every(random, 0.95);
    return (s, _, time) => {
      if (ready(time)) mail.digit(s, random() < 0.98 ? mail.right(s.now) + 1 : s.now.to + 1, random);
    };
  }, (s) => s.sent), 40, 100));
  it('外送：每間房子都走得到，照順序送也來得及', () => {
    for (const h of delivery.homes) expect(delivery.route(delivery.SHOP, h).at(-1)).toBe(h);
    fair('外送', play('捲捲外送', delivery, 130, (random) => {
      const ready = every(random, 0.4);
      return (s, _, time) => {
        if (s.path.length || !ready(time)) return;
        const hand = s.orders.filter((o) => o.taken).sort((a, b) => delivery.route(s.at, a.home).length - delivery.route(s.at, b.home).length);
        if (hand.length) delivery.goTo(s, hand[0]!.home);
        else if (s.at !== delivery.SHOP) delivery.goTo(s, delivery.SHOP);
      };
    }, (s) => s.made), 8, 30);
  });
  it('玫瑰農場', () => fair('玫瑰農場', play('捲捲玫瑰農場', roses, 150, (random) => {
    const ready = every(random, 0.55);
    return (s, _, time) => {
      if (!ready(time)) return;
      const go = (b: roses.Plot | undefined) => b && roses.press(s, 0, random, middle(roses.plots[s.plots.indexOf(b)]!));
      const give = s.guests.findIndex((_, i) => roses.canGive(s, i));
      if (give >= 0) return void roses.press(s, 0, random, middle(roses.guestsAt[give]!));
      const work = s.plots.find((q) => q.stage === 'bloom') ?? s.plots.find((q) => q.stage === 'dry') ?? s.plots.find((q) => q.stage === 'dead');
      if (work) return void go(work);
      const need = [0, 1, 2].map((k) => s.guests.reduce((a, g) => a + (g.wait > 0 ? 0 : g.want[k]!), 0) - s.stock[k]! - s.plots.filter((q) => q.stage !== 'empty' && q.color === k).length);
      const most = need.indexOf(Math.max(...need));
      if (s.seed !== most) roses.digit(s, most + 1);
      else go(s.plots.find((q) => q.stage === 'empty'));
    };
  }, (s) => s.made), 7, 25));
});
