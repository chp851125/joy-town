import { joints, elbow, stand, type Look, type Point, type Pose } from '../art/characters';
import { O } from '../art/draw';
import type { Kit } from './types';

export type { Point, Pose };

/**
 * 有手有腳的角色：身體是圖，手腳每一格照姿勢重畫，所以可以跑、跳、拿東西。
 * 姿勢的座標以身體中間為原點，腳底在 y=62，頭頂在 y=-43，肩膀在 y=6，沒縮放時約 105 高。
 */
export const FOOT = 62;
export interface Act extends Partial<Pose> {
  /** 離地多高 */
  up?: number;
  /** 傾斜：站著時繞腳底轉，mid 時繞身體中間轉 */
  r?: number;
  sx?: number;
  sy?: number;
  /** x、y 給的是身體中間，不是腳底。翻跟斗、飛和游泳用 */
  mid?: boolean;
  /** 手臂畫在身體前面，抱東西或伸手到正前方時用 */
  front?: boolean;
  dizzy?: boolean;
  /** 畫在身體後面、身體和手掌中間的東西，座標跟姿勢一樣 */
  back?: () => void;
  hold?: () => void;
}
/** y 是腳底，act.mid 時是身體中間 */
export type Doll = (x: number, y: number, scale?: number, act?: Act) => void;

const parts = ['c', 'd', 'a', 'b'] as const;
export const doll = async (kit: Pick<Kit, 'ctx' | 'sprite'>, look: Look, scale = 1.5): Promise<Doll> => {
  const { ctx } = kit;
  const [body, dizzy] = await Promise.all([kit.sprite(look.body, 48, scale), kit.sprite(look.dizzy, 48, scale)]);
  const shape = (fill: string) => {
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = O;
    ctx.stroke();
  };
  const limb = (part: keyof Pose, to: Point) => {
    const { from, width } = joints[part];
    ctx.beginPath();
    ctx.moveTo(from[0], from[1]);
    ctx.quadraticCurveTo(...elbow(part, to), to[0], to[1]);
    ctx.lineCap = 'round';
    ctx.lineWidth = width + 6;
    ctx.strokeStyle = O;
    ctx.stroke();
    ctx.lineWidth = width;
    ctx.strokeStyle = look.skin;
    ctx.stroke();
  };
  return (x, y, size = 1, act = {}) => {
    const pose = { ...stand, ...act };
    ctx.save();
    ctx.translate(x, y - (act.up ?? 0));
    ctx.rotate(act.r ?? 0);
    ctx.scale(size * (act.sx ?? 1), size * (act.sy ?? 1));
    if (!act.mid) ctx.translate(0, -FOOT);
    act.back?.();
    for (const part of parts) {
      if (act.front && (part === 'a' || part === 'b')) continue;
      limb(part, pose[part]);
      if (part !== 'd') continue;
      for (const [fx, fy] of [pose.c, pose.d]) {
        ctx.beginPath();
        ctx.ellipse(fx + Math.sign(fx) * 3, fy + 2, 8.5, 5, 0, 0, Math.PI * 2);
        shape(look.skin);
      }
    }
    (act.dizzy ? dizzy : body)(0, 0);
    act.hold?.();
    if (act.front) for (const part of ['a', 'b'] as const) limb(part, pose[part]);
    for (const [hx, hy] of [pose.a, pose.b]) {
      ctx.beginPath();
      ctx.arc(hx, hy, 6, 0, Math.PI * 2);
      shape(look.skin);
    }
    ctx.restore();
  };
};
export const dolls = async <K extends string>(kit: Pick<Kit, 'ctx' | 'sprite'>, looks: Record<K, Look>): Promise<Record<K, Doll>> => {
  const names = Object.keys(looks) as K[];
  const list = await Promise.all(names.map((name) => doll(kit, looks[name])));
  return Object.fromEntries(names.map((name, i) => [name, list[i]!])) as Record<K, Doll>;
};

/* 常用的動作。t 是相位，一圈 2π */
const { sin, cos, max, abs } = Math;
/** 跑步：手腳交替擺，身體一上一下 */
export const run = (t: number, size = 1): Act => ({
  a: [-30 + sin(t) * 8 * size, 16 - sin(t) * 18 * size],
  b: [30 + sin(t) * 8 * size, 16 + sin(t) * 18 * size],
  c: [-10 + cos(t) * 13 * size, 56 - max(0, sin(t)) * 15 * size],
  d: [10 - cos(t) * 13 * size, 56 - max(0, -sin(t)) * 15 * size],
  up: abs(cos(t)) * 4 * size,
});
/** 只要腳在走，手另外給 */
export const legs = (t: number, size = 1): Act => {
  const { c, d, up } = run(t, size);
  return { c, d, up };
};
/** 舉手歡呼 */
export const cheer = (t: number): Act => ({ a: [-32 + sin(t) * 6, -40], b: [32 + sin(t) * 6, -40], up: abs(sin(t)) * 6 });
/** 坐著，腳往前伸，t 讓腳晃 */
export const sit = (t = 0): Act => ({ c: [-16, 48 + sin(t) * 3], d: [16, 48 - sin(t) * 3] });
/** 縮起手腳，翻跟斗和跳到最高時用 */
export const tuck: Act = { a: [-26, 24, 12], b: [26, 24, 12], c: [-15, 44], d: [15, 44] };
/** 失敗了：壓扁、頭昏、手腳攤開 */
export const flat: Act = { a: [-42, 30], b: [42, 30], c: [-32, 54], d: [32, 54], sx: 1.12, sy: 0.6, dizzy: true };
export const mix = (from: Point, to: Point, q: number): Point => [from[0] + (to[0] - from[0]) * q, from[1] + (to[1] - from[1]) * q];
