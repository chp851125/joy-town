import type { Look as Figure } from '../art/characters';
import { dolls, type Doll } from './doll';
import type { Random } from './random';
import { clamp, effects, inside, pen, type Pen, type Rect } from './pen';
import type { CreateGame, Sound, Sprite } from './types';

/**
 * 一兩個按鍵就能玩的短遊戲共用的外殼。規則只要提供 create、step 和按下時的反應，
 * 畫面只要提供 draw、狀態文字和結束的話，其他（輸入、特效、結束）都在這裡。
 */
/** 發生了什麼：音效、要飄的字、位置 */
export type Cue = [sound: Sound, text?: string, x?: number, y?: number];
export type Side = -1 | 0 | 1;
export interface Spot { x: number; y: number }
export interface Input extends Spot {
  /** 滑鼠、手指或空白鍵按住 */
  hold: boolean;
  /** 方向鍵，或按住畫面左右半邊 */
  way: Side;
  /** 有用方向鍵時才有值，跟著滑鼠走的遊戲用 goal() */
  keys: Side;
}
export interface Basic { score: number; over: boolean }
export interface Rules<S extends Basic> {
  create(random: Random): S;
  step(s: S, dt: number, random: Random, input: Input): Cue[];
  /** 左鍵 -1、右鍵 1、空白鍵 0；點畫面時依左右半邊，並附上位置 */
  press?(s: S, side: Side, random: Random, at?: Spot): Cue[];
  /** 放開滑鼠或空白鍵 */
  release?(s: S, random: Random): Cue[];
  /** 數字鍵 1 到 9 */
  digit?(s: S, n: number, random: Random): Cue[];
}
export type Art<K extends string> = Record<K, Sprite>;
export interface Look<S, K extends string, D extends string> {
  /** 有手有腳的角色 */
  cast?: Record<D, Figure>;
  /** 每張圖的原點在中間，half 是原點到邊界的距離 */
  art?: Record<K, string>;
  half?: number;
  status(s: S): string;
  end(s: S): [title: string, message: string];
  draw(p: Pen, s: S, art: Art<K> & Record<D, Doll>, clock: number, input: Input): void;
}
/** 跟著滑鼠或方向鍵左右移動時的目標位置 */
export const goal = (x: number, input: Input, reach = 70) => (input.keys ? x + input.keys * reach : input.x);
export const toward = (from: number, to: number, most: number) => from + clamp(to - from, -most, most);
/** 少一顆心，沒有心就結束 */
export const hurt = (s: Basic & { hearts: number }) => {
  s.hearts--;
  if (s.hearts <= 0) s.over = true;
};
export const heartText = (count: number, total = 3) => '♥'.repeat(Math.max(0, count)) + '♡'.repeat(Math.max(0, total - Math.max(0, count)));

export const quick = <S extends Basic, K extends string = never, D extends string = never>(rules: Rules<S>, look: Look<S, K, D>): CreateGame => async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const names = Object.keys(look.art ?? {}) as K[];
  const [sprites, cast] = await Promise.all([
    Promise.all(names.map((name) => kit.sprite(look.art![name], look.half ?? 62, 1.5))),
    dolls(kit, look.cast ?? ({} as Record<D, Figure>)),
  ]);
  const art = { ...cast, ...(Object.fromEntries(names.map((name, i) => [name, sprites[i]!])) as Art<K>) };
  const input: Input = { x: 320, y: 240, hold: false, way: 0, keys: 0 };
  let s = rules.create(Math.random);
  let clock = 0;
  let over = 0;
  let pointer = false;
  let wasHeld = false;
  const show = (cues: Cue[] = []) => {
    for (const [sound, text, x = 320, y = 200] of cues) {
      kit.sound(sound);
      if (text) fx.say(x, y, text);
      if (sound === 'good' || sound === 'great') fx.pop(x, y, '#ffd23f', sound === 'great' ? 12 : 6);
    }
    kit.hud(Math.round(s.score), look.status(s));
  };
  const move = (at: Spot) => Object.assign(input, { x: at.x, y: at.y });
  const release = () => void (s.over || show(rules.release?.(s, Math.random)));
  return {
    start() {
      s = rules.create(Math.random);
      over = 0;
      pointer = wasHeld = false;
      Object.assign(input, { x: 320, hold: false, way: 0, keys: 0 });
      fx.clear();
      show();
    },
    update(dt) {
      clock += dt;
      fx.update(dt);
      const { held } = kit;
      input.keys = (Number(held.has('ArrowRight') || held.has('KeyD')) - Number(held.has('ArrowLeft') || held.has('KeyA'))) as Side;
      input.way = input.keys || (pointer ? (input.x < 320 ? -1 : 1) : 0);
      input.hold = pointer || held.has('Space');
      if (wasHeld && !held.has('Space')) release();
      wasHeld = held.has('Space');
      if (!s.over) return show(rules.step(s, dt, Math.random, input));
      if ((over += dt) > 1) kit.end(Math.round(s.score), ...look.end(s));
    },
    draw() {
      look.draw(p, s, art, clock, input);
      fx.draw();
    },
    down(at) {
      move(at);
      pointer = true;
      if (!s.over) show(rules.press?.(s, at.x < 320 ? -1 : 1, Math.random, at));
    },
    move,
    up() {
      if (pointer) release();
      pointer = false;
    },
    key(code) {
      const side = ({ ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1, Space: 0, ArrowUp: 0 } as Record<string, Side>)[code];
      const n = Number(/^(?:Digit|Numpad)([1-9])$/.exec(code)?.[1] ?? 0);
      if (side === undefined && !(n && rules.digit)) return false;
      if (!s.over) show(n ? rules.digit!(s, n, Math.random) : rules.press?.(s, side!, Math.random));
      return true;
    },
  };
};

/** 一排等寬的按鈕，點到第幾個用 hitAt 查（沒點到是 -1） */
export const row = (count: number, y: number, h: number, left = 20, right = 620, gap = 10): Rect[] => {
  const w = (right - left - gap * (count - 1)) / count;
  return Array.from({ length: count }, (_, i) => ({ x: left + i * (w + gap), y, w, h }));
};
export const hitAt = (list: Rect[], at?: Spot, pad = 4) => (at ? list.findIndex((b) => inside(b, at, pad)) : -1);
