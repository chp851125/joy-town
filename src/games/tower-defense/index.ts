import { O } from '../../art/draw';
import { tako } from '../../art/props';
import { cellAt } from '../../game-kit/grid';
import { effects, inside, menu, pen, type Button } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const { C, W, H } = rules;
const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const snack = await kit.sprite(tako(0, 0, 1, true), 20, 1.4);
  const choose = menu(p, '選一張地圖', rules.maps.map((m, i) => `${m.name}　${['簡單', '普通', '困難'][i]}`));
  let s = rules.create();
  let ready = false;
  let kind = 0;
  let picked: rules.Tower | undefined;
  let hover = -1;
  let clock = 0;
  let over = 0;
  const cards = rules.towers.map((t, i): Button => ({ id: String(i), label: t.name, x: 6 + i * 77, y: 410, w: 73, h: 62 }));
  const go: Button = { id: 'go', label: '', x: 396, y: 410, w: 236, h: 62 };
  const up: Button = { id: 'up', label: '', x: 396, y: 410, w: 116, h: 62 };
  const sell: Button = { id: 'sell', label: '', x: 518, y: 410, w: 114, h: 62 };
  const begin = (i: number) => {
    if (i < 0) return;
    s = rules.create(i);
    ready = true;
    kit.sound('good');
    hud();
  };
  const hud = () => !ready ? kit.hud(0, '選一張地圖') : kit.hud(s.score, `第 ${s.wave}／${rules.WAVES} 波　點心 ${Math.max(0, s.lives)}　金幣 ${s.gold}`);
  const tower = (k: number, level: number, x: number, y: number, angle: number) => {
    const { color } = rules.towers[k]!;
    p.box(x - 15, y - 3, 30, 18, 6, '#fff6e6', 2.5);
    p.line([x, y - 5, x + Math.cos(angle) * 17, y - 5 + Math.sin(angle) * 17], O, 9);
    p.ball(x, y - 5, 12, color, 2.5);
    p.face(x, y - 7, 0.55, 'flat');
    for (let i = 1; i < level; i++) p.star(x - 13 + i * 9, y + 12, 5, '#ffd23f', 1.5);
  };
  const wave = () => {
    if (rules.nextWave(s)) kit.sound('jump');
    hud();
  };
  return {
    start() {
      s = rules.create();
      ready = false;
      picked = undefined;
      hover = -1;
      over = 0;
      fx.clear();
      hud();
    },
    update(dt) {
      clock += dt;
      fx.update(dt);
      if (!ready) return;
      const won = rules.isWon(s);
      if (won || s.lives <= 0) {
        if ((over += dt) > 1) kit.end(s.score + (won ? (300 + s.lives * 30) * (1 + s.map * 0.5) : 0), won ? '點心保住了' : '點心被搬光了', won ? `還剩 ${s.lives} 份點心，剛好當下午茶。` : `守到第 ${s.wave} 波。螞蟻們留了一張謝卡。`);
        return;
      }
      for (const e of rules.step(s, dt)) {
        if (e.type === 'leak') kit.sound('bad');
        if (e.type === 'kill') {
          fx.pop(e.x, e.y, '#ffd23f', 6);
          kit.sound('tap');
        }
        if (e.type === 'clear') {
          kit.sound('great');
          fx.say(320, 200, `守住了！金幣 +${e.points}`);
        }
      }
      hud();
    },
    phone: () => (!ready ? choose.view : undefined),
    draw() {
      p.bg('#b7e8a8');
      for (let i = 0; i < W * H; i++) {
        const [x, y] = [(i % W) * C, Math.floor(i / W) * C];
        if (rules.maps[s.map]!.road.has(i)) p.box(x, y, C, C, 0, '#f3dcb0', 0);
        else if ((i + Math.floor(i / W)) % 2) p.box(x, y, C, C, 0, '#aee09d', 0);
      }
      snack(616, rules.maps[s.map]!.path.at(-1)!.y - 2, 1.4);
      if (!ready) return choose.draw();
      if (hover >= 0 && rules.canBuild(s, hover)) {
        const [x, y] = [(hover % W) * C + C / 2, Math.floor(hover / W) * C + C / 2];
        p.ball(x, y, rules.towers[kind]!.range, '#ffffff38', 0);
        p.box(x - 18, y - 18, 36, 36, 8, s.gold >= rules.towers[kind]!.cost ? '#ffffffa0' : '#ff7f9680', 0);
      }
      if (picked) p.ball(picked.x, picked.y, rules.rangeOf(picked), '#ffffff50', 2);
      for (const t of s.towers) {
        if (t.puff) p.ball(t.x, t.y, rules.rangeOf(t) * (1 - t.puff * 1.6), '#ff6f5a45', 0);
        tower(t.kind, t.level, t.x, t.y, t.angle);
      }
      for (const e of s.enemies) {
        const { r } = rules.enemies[e.kind]!;
        const hop = Math.abs(Math.sin(clock * 10 + e.far / 10)) * 3;
        p.oval(e.x, e.y - hop, r * 1.25, r, e.slow ? '#ffc27a' : ['#8a6f86', '#e8718a', '#5aa58a', '#e0483f', '#b5709c'][e.kind]!, 2.5);
        if (e.kind === 3) { p.line([e.x, e.y - hop - r, e.x, e.y - hop + r], O, 2.5); for (const d of [-1, 1]) p.ball(e.x + d * 7, e.y - hop - 2, 3, O, 0); }
        if (e.kind === 4) p.poly([e.x - 14, e.y - r - hop, e.x - 16, e.y - r - 16 - hop, e.x - 6, e.y - r - 8 - hop, e.x, e.y - r - 19 - hop, e.x + 6, e.y - r - 8 - hop, e.x + 16, e.y - r - 16 - hop, e.x + 14, e.y - r - hop], '#ffd23f', 2.5);
        p.line([e.x + r * 0.6, e.y - r - hop, e.x + r, e.y - r * 1.7 - hop], O, 2);
        p.ball(e.x + r * 0.5, e.y - 2 - hop, 2.2, '#fff', 0);
        p.box(e.x - 13, e.y - r - 13, 26, 5, 2, '#fff', 1);
        p.box(e.x - 13, e.y - r - 13, 26 * Math.max(0, e.hp / e.max), 5, 2, '#ff6f86', 0);
      }
      for (const x of s.shots) p.ball(x.x, x.y, x.tower.kind === 2 ? 8 : 5, rules.towers[x.tower.kind]!.color, 2);
      p.box(-6, 402, 652, 90, 0, '#fff6e6', 4);
      cards.forEach((b, i) => {
        const t = rules.towers[i]!;
        kit.ctx.globalAlpha = s.gold < t.cost ? 0.5 : 1;
        p.box(b.x, b.y, b.w, b.h, 12, kind === i && !picked ? '#ffe27a' : '#fff');
        tower(i, 1, b.x + 20, b.y + 26, -0.6);
        p.text(t.cost, b.x + 53, b.y + 22, 17);
        p.text(t.name, b.x + b.w / 2, b.y + 50, 15);
        kit.ctx.globalAlpha = 1;
      });
      if (picked) {
        p.button({ ...up, label: picked.level < 3 ? `升級 ${rules.upgradeCost(picked)}` : '最高級' }, true, picked.level > 2 || s.gold < rules.upgradeCost(picked));
        p.button({ ...sell, label: `賣掉 ${rules.sellPrice(picked)}` });
      } else p.button({ ...go, label: rules.isIdle(s) ? `開始第 ${s.wave + 1} 波` : '螞蟻來了！' }, true, !rules.isIdle(s));
      fx.draw();
    },
    down(at) {
      if (!ready) return begin(choose.pick(at));
      const card = cards.findIndex((b) => inside(b, at));
      if (card >= 0) {
        kind = card;
        picked = undefined;
        return kit.sound('tap');
      }
      if (picked && inside(up, at)) return kit.sound(rules.upgrade(s, picked) ? 'good' : 'bad');
      if (picked && inside(sell, at)) {
        rules.sell(s, picked);
        picked = undefined;
        return kit.sound('tap');
      }
      if (inside(go, at)) return wave();
      const i = cellAt(at, 0, 0, C, W, H);
      if (i < 0) return;
      const mine = s.towers.find((t) => t.at === i);
      if (mine || picked) picked = mine;
      else kit.sound(rules.build(s, kind, i) ? 'good' : 'bad');
      if (!at.touch) hover = i;
      hud();
    },
    move: (at) => void (hover = at.touch ? -1 : cellAt(at, 0, 0, C, W, H)),
    key(code) {
      if (!ready) return begin(choose.key(code)), true;
      const n = Number(/^Digit([1-5])$/.exec(code)?.[1] ?? 0);
      if (n) {
        kind = n - 1;
        picked = undefined;
      } else if (code === 'Space') wave();
      else return false;
      return true;
    },
  };
};
export default create;
