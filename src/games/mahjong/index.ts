import { O } from '../../art/draw';
import { effects, inside, pen, type Button, type Pen } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import * as rules from './logic';

const [W, H] = [48, 62];
const dots = [[[0, 0]], [[0, -1], [0, 1]], [[-1, -1], [0, 0], [1, 1]], [[-1, -1], [1, -1], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]], [[-1, -1], [0, -1], [1, -1], [0, 0], [-1, 1], [0, 1], [1, 1]], [[-1, -1.2], [1, -1.2], [-1, -0.4], [1, -0.4], [-1, 0.4], [1, 0.4], [-1, 1.2], [1, 1.2]], [[-1, -1], [0, -1], [1, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]] as [number, number][][];
const face = (p: Pen, kind: number, x: number, y: number) => {
  if (kind < 9) {
    p.text('一二三四五六七八九'[kind]!, x, y - 11, 21);
    p.text('萬', x, y + 13, 20, '#e8506a');
  } else if (kind < 18) for (const [dx, dy] of dots[kind - 9]!) p.ball(x + dx * 12, y + dy * 16, 5.5, (dx + dy) % 2 ? '#4a7de0' : '#ff7f96', 1.5);
  else if (kind < 27) for (const [dx, dy] of dots[kind - 18]!) p.box(x + dx * 12 - 3, y + dy * 16 - 7, 6, 13, 3, dx ? '#5fb865' : '#ff7f96', 1.5);
  else p.text('東南西北中發白'[kind - 27]!, x, y, 29, kind === 31 ? '#e8506a' : kind === 32 ? '#3f9a56' : kind === 33 ? '#8fc7ff' : O);
};

const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  let tiles = rules.create(Math.random);
  let picked: rules.Tile | undefined;
  let score = 0;
  let time = 0;
  let shuffles = 3;
  let tip = 0;
  let pair: rules.Tile[] = [];
  let done = 0;
  const at = (t: rules.Tile) => ({ x: 34 + t.x * 24 - t.z * 5, y: 26 + t.y * 31 - t.z * 6, w: W, h: H });
  const buttons: Button[] = [['tip', '提示'], ['mix', '重洗'], ['quit', '結束']].map(([id, label], i) => ({ id: id!, label: label!, x: 400 + i * 78, y: 436, w: 70, h: 34 }));
  const left = () => tiles.filter((x) => !x.gone).length;
  const hud = () => kit.hud(score, `剩 ${left()} 張，可拿 ${rules.pairs(tiles).length} 對，重洗 ${shuffles} 次`);
  const mix = () => {
    if (!shuffles) return kit.sound('bad');
    shuffles--;
    rules.reshuffle(tiles, Math.random);
    picked = undefined;
    kit.sound('jump');
    hud();
  };
  return {
    start() {
      tiles = rules.create(Math.random);
      picked = undefined;
      score = time = tip = done = 0;
      shuffles = 3;
      fx.clear();
      hud();
    },
    update(dt) {
      time += dt;
      tip = Math.max(0, tip - dt);
      fx.update(dt);
      const n = left();
      if (n && (rules.pairs(tiles).length || shuffles)) return;
      done += dt;
      if (done > 1) kit.end(score + (n ? 0 : 300 + Math.max(0, 600 - Math.floor(time))), n ? '沒有可以配的了' : '全部配完', n ? `還剩 ${n} 張，它們決定單身。` : '桌面乾乾淨淨，可以吃飯了。');
    },
    draw() {
      p.bg('#8fd8c8');
      for (const t of [...tiles].sort((a, b) => a.z - b.z || a.y - b.y || a.x - b.x)) {
        if (t.gone) continue;
        const { x, y } = at(t);
        const hot = t === picked || (tip > 0 && pair.includes(t));
        p.box(x + 4, y + 6, W, H, 7, '#e0a468', 2.5);
        p.box(x, y, W, H, 7, hot ? '#ffe27a' : rules.isFree(tiles, t) ? '#fffdf8' : '#d9cfd3', 2.5);
        face(p, t.kind, x + W / 2, y + H / 2);
      }
      for (const b of buttons) p.button(b, false, b.id === 'mix' && !shuffles);
      if (!rules.pairs(tiles).length && left() && shuffles) p.label('沒有能配的了，按「重洗」', 200, 454, 22);
      fx.draw();
    },
    down(q) {
      const b = buttons.find((x) => inside(x, q, 3));
      if (b?.id === 'mix') return mix();
      if (b?.id === 'quit') return kit.end(score, '先到這裡', `還剩 ${left()} 張，先蓋著。`);
      if (b) {
        pair = rules.pairs(tiles)[0] ?? [];
        tip = 1.5;
        return;
      }
      const hit = tiles.filter((t) => !t.gone && inside(at(t), q)).sort((a, c) => c.z - a.z || c.y - a.y)[0];
      if (!hit) return;
      if (!rules.isFree(tiles, hit)) return kit.sound('bad');
      if (picked && rules.take(tiles, picked, hit)) {
        score += 10;
        kit.sound('good');
        for (const t of [picked, hit]) fx.pop(at(t).x + W / 2, at(t).y + H / 2, '#ffd23f');
        picked = undefined;
      } else {
        picked = picked === hit ? undefined : hit;
        kit.sound('tap');
      }
      hud();
    },
  };
};
export default create;
