import type { Random } from './random';
import { effects, inside, pen, directionOf, type Button, type Direction, type Pen } from './pen';
import type { Art, Basic, Cue, Side, Spot } from './quick';
import type { Mask } from './wipe';
import type { CreateGame } from './types';

/**
 * 480×480 的場地加一塊工具面板。電腦的面板在右邊（160×480），手機的在下面（480×240），
 * 規則和畫面都只用場地座標，不用管現在是哪一種螢幕。index.ts 要記得 export const tall = true。
 */
export const FIELD = 480;
export interface Hand extends Spot {
  /** 滑鼠、手指或空白鍵按住 */
  hold: boolean;
  /** 上一格的位置，擦東西時從這裡連到現在 */
  fromX: number;
  fromY: number;
  keys: Side;
  /** 上下方向鍵，上是 -1 */
  tilt: Side;
}
export interface TrayRules<S extends Basic> {
  create(random: Random): S;
  step(s: S, dt: number, random: Random, hand: Hand): Cue[];
  down?(s: S, at: Spot, random: Random): Cue[];
  /** 放開，at 是最後的位置 */
  up?(s: S, at: Spot, random: Random): Cue[];
  /** 按了第幾個工具，數字鍵也可以 */
  choose?(s: S, tool: number, random: Random): Cue[];
  /** 按了方向鍵 */
  turn?(s: S, direction: Direction, random: Random): Cue[];
  /** 空白鍵。沒寫的話等於按住畫面 */
  space?(s: S, random: Random): Cue[];
}
export interface Tool {
  label: string;
  /** 圖示，中心是原點，大約 40×40 */
  icon?: (p: Pen) => void;
  on?: boolean;
  off?: boolean;
}
export interface TrayLook<S, K extends string> {
  bg: string;
  panel: string;
  art?: Record<K, string>;
  half?: number;
  tools?(s: S): Tool[];
  /** 面板上的資料，最多三筆 */
  info(s: S): [label: string, value: string | number][];
  /** 面板上的進度條，0 到 1 */
  bar?(s: S): number;
  /** 面板空白處自己畫，座標是 160×160，中心是原點 */
  extra?(p: Pen, s: S, art: Art<K>): void;
  /** 飄字和特效畫在這層之前還是之後都一樣，直接畫場地就好 */
  draw(p: Pen, s: S, hand: Hand, clock: number, art: Art<K>): void;
  status(s: S): string;
  end(s: S): [title: string, message: string];
}

/** 工具按鈕的位置：電腦直的排一排（超過五個變兩排），手機橫的排 */
export const toolSpots = (count: number, tall: boolean, top: number, wide = 464): Button[] =>
  Array.from({ length: count }, (_, i) => {
    if (tall) {
      const cols = count > 5 ? Math.ceil(count / 2) : count;
      const rows = Math.ceil(count / cols);
      /* 按鈕太少時不要拉得太寬 */
      const [w, h] = [Math.min(220, (wide - (cols - 1) * 8) / cols), (704 - top - (rows - 1) * 8) / rows];
      const left = 8 + (wide - w * cols - (cols - 1) * 8) / 2;
      return { id: '', label: '', x: left + (i % cols) * (w + 8), y: top + Math.floor(i / cols) * (h + 8), w, h };
    }
    const cols = count > 5 ? 2 : 1;
    const rows = Math.ceil(count / cols);
    const [w, h] = [(144 - (cols - 1) * 6) / cols, Math.min(84, (472 - top - (rows - 1) * 6) / rows)];
    return { id: '', label: '', x: 488 + (i % cols) * (w + 6), y: top + Math.floor(i / cols) * (h + 6), w, h };
  });

export const tray = <S extends Basic, K extends string = never>(rules: TrayRules<S>, look: TrayLook<S, K>): CreateGame => async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p, FIELD, FIELD);
  const names = Object.keys(look.art ?? {}) as K[];
  const sprites = await Promise.all(names.map((name) => kit.sprite(look.art![name], look.half ?? 62, 1.5)));
  const art = Object.fromEntries(names.map((name, i) => [name, sprites[i]!])) as Art<K>;
  const hand: Hand = { x: 240, y: 240, fromX: 240, fromY: 240, hold: false, keys: 0, tilt: 0 };
  let s = rules.create(Math.random);
  let [clock, over] = [0, 0];
  let [pointer, wasHeld] = [false, false];
  const show = (cues: Cue[] = []) => {
    for (const [sound, text, x = 240, y = 200] of cues) {
      kit.sound(sound);
      if (text) fx.say(x, y, text);
      if (sound === 'good' || sound === 'great') fx.pop(x, y, '#ffd23f', sound === 'great' ? 12 : 6);
    }
    kit.hud(Math.round(s.score), look.status(s));
  };
  const point = (at: Spot): Spot => ({ x: Math.max(0, Math.min(FIELD, at.x)), y: Math.max(0, Math.min(FIELD, at.y)) });
  const infoTop = kit.tall ? 488 : 10;
  const barTop = () => (kit.tall ? 526 : infoTop + 8 + look.info(s).length * 30);
  const toolTop = () => (look.bar ? barTop() + 24 : kit.tall ? 530 : barTop() + 8);
  const spots = () => toolSpots(look.tools?.(s).length ?? 0, kit.tall, toolTop(), look.extra ? 290 : 464);
  const choose = (i: number) => {
    const tool = look.tools?.(s)[i];
    if (!tool || tool.off || s.over) return false;
    kit.sound('tap');
    show(rules.choose?.(s, i, Math.random));
    return true;
  };
  const panel = () => {
    const info = look.info(s);
    if (kit.tall) {
      p.box(-4, 480, 488, 246, 0, look.panel, 0);
      p.line([0, 480, 480, 480], undefined, 4);
      info.forEach(([label, value], i) => {
        const x = (480 / info.length) * (i + 0.5);
        p.label(`${label} ${value}`, x, 506, 19);
      });
    } else {
      p.box(480, -4, 166, 488, 0, look.panel, 0);
      p.line([480, 0, 480, 480], undefined, 4);
      info.forEach(([label, value], i) => {
        p.label(label, 492, infoTop + 16 + i * 30, 16, '#8a6f86', 'left');
        p.label(value, 630, infoTop + 16 + i * 30, 19, undefined, 'right');
      });
    }
    if (look.bar) {
      const [x, y, w] = kit.tall ? [10, barTop(), 460] : [490, barTop(), 140];
      p.box(x, y, w, 14, 7, '#ffffff90', 2.5);
      const full = Math.max(0, Math.min(1, look.bar(s))) * w;
      if (full > 6) p.box(x, y, full, 14, 7, '#7ddc9a', 2.5);
    }
    const tools = look.tools?.(s) ?? [];
    spots().forEach((b, i) => {
      const { icon, label, on, off } = tools[i]!;
      kit.ctx.globalAlpha = off ? 0.4 : 1;
      p.box(b.x, b.y, b.w, b.h, 14, on ? '#ffd23f' : '#fff', 3);
      const [cx, cy] = [b.x + b.w / 2, b.y + b.h / 2];
      const size = Math.min(18, ((b.w - 10) / label.length) * 1.02);
      if (!icon) p.text(label, cx, cy + 1, size * 1.1);
      else if (b.h > 66) {
        p.at(cx, cy - 11, () => icon(p), Math.min(1.5, (b.h - 30) / 48, b.w / 52));
        p.text(label, cx, b.y + b.h - 15, size);
      } else {
        p.at(b.x + 26, cy, () => icon(p), Math.min(0.9, b.h / 50));
        p.text(label, b.x + 48 + (b.w - 52) / 2, cy + 1, Math.min(18, (b.w - 56) / label.length));
      }
      kit.ctx.globalAlpha = 1;
    });
    /* 有按鈕的時候，自己畫的那塊放在按鈕旁邊（手機）或下面（電腦） */
    const last = spots().at(-1);
    const free = !kit.tall && last ? last.y + last.h + 8 : toolTop();
    if (look.extra) p.at(kit.tall ? (last ? 388 : 240) : 560, kit.tall ? toolTop() + (712 - toolTop()) / 2 : free + (472 - free) / 2, () => look.extra!(p, s, art), kit.tall ? 1.05 : 0.95);
  };
  const place = (at: Spot) => Object.assign(hand, point(at));
  const release = () => void (s.over || show(rules.up?.(s, { x: hand.x, y: hand.y }, Math.random)));
  return {
    start() {
      s = rules.create(Math.random);
      over = 0;
      pointer = wasHeld = false;
      Object.assign(hand, { x: 240, y: 240, fromX: 240, fromY: 240, hold: false, keys: 0, tilt: 0 });
      fx.clear();
      show();
    },
    update(dt) {
      clock += dt;
      fx.update(dt);
      const { held } = kit;
      const way = (a: string, b: string, c: string, d: string) => (Number(held.has(c) || held.has(d)) - Number(held.has(a) || held.has(b))) as Side;
      hand.keys = way('ArrowLeft', 'KeyA', 'ArrowRight', 'KeyD');
      hand.tilt = way('ArrowUp', 'KeyW', 'ArrowDown', 'KeyS');
      const space = held.has('Space') && !rules.space;
      hand.hold = pointer || space;
      if (wasHeld && !space) release();
      wasHeld = space;
      if (!s.over) show(rules.step(s, dt, Math.random, hand));
      else if ((over += dt) > 1) kit.end(Math.round(s.score), ...look.end(s));
      hand.fromX = hand.x;
      hand.fromY = hand.y;
    },
    draw() {
      p.bg(look.bg);
      look.draw(p, s, hand, clock, art);
      fx.draw();
      panel();
    },
    down(at) {
      if (at.x > FIELD || at.y > FIELD) return void choose(spots().findIndex((b) => inside(b, at, 3)));
      place(at);
      Object.assign(hand, { fromX: hand.x, fromY: hand.y });
      pointer = true;
      if (!s.over) show(rules.down?.(s, { x: hand.x, y: hand.y }, Math.random));
    },
    move: (at) => void place(at),
    up() {
      if (pointer) release();
      pointer = false;
    },
    key(code) {
      const n = Number(/^(?:Digit|Numpad)([1-9])$/.exec(code)?.[1] ?? 0);
      if (n) return choose(n - 1);
      if (/0$/.test(code)) return choose(9);
      /* 有打字按鈕的遊戲：退格是倒數第二個、Enter 是最後一個 */
      const count = look.tools?.(s).length ?? 0;
      if (count > 9 && (code === 'Backspace' || code.endsWith('Enter'))) return choose(count - (code === 'Backspace' ? 2 : 1));
      if (code === 'Space') {
        if (!s.over) show(rules.space ? rules.space(s, Math.random) : rules.down?.(s, { x: hand.x, y: hand.y }, Math.random));
        return true;
      }
      const d = directionOf(code);
      if (!d) return false;
      if (rules.turn && !s.over) show(rules.turn(s, d, Math.random));
      return true;
    },
  };
};

/** 把還沒擦掉的格子畫成一團一團的，邊緣是圓的 */
export const blobs = (p: Pen, m: Mask, color: string, x = 0, y = 0, fat = 0.95, edge = 0, edgeColor?: string) => {
  const { ctx } = p;
  for (const [r, fill] of [[m.cell * fat + edge, edgeColor], [m.cell * fat, color]] as const) {
    if (!fill || (edge === 0 && fill === edgeColor)) continue;
    ctx.beginPath();
    for (let i = 0; i < m.dirty.length; i++) {
      if (!m.dirty[i]) continue;
      const [cx, cy] = [x + ((i % m.w) + 0.5) * m.cell, y + (Math.floor(i / m.w) + 0.5) * m.cell];
      ctx.moveTo(cx + r, cy);
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
    }
    ctx.fillStyle = fill;
    ctx.fill();
  }
};
