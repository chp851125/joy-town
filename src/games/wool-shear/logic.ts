import type { Point } from '../../game-kit/wipe';

/** 幫綿羊剃毛。一撮一撮的毛，剃刀碰到就掉。 */
export const guests = [{ name: '白綿羊', color: '#fffdf8', skin: '#ffd9c4' }, { name: '草莓綿羊', color: '#ffc4d6', skin: '#fff0e6' }, { name: '薄荷綿羊', color: '#bff0da', skin: '#ffe3cc' }, { name: '夜色綿羊', color: '#8a86c9', skin: '#e6d9f5' }, { name: '焦糖綿羊', color: '#d9a066', skin: '#ffe9cf' }, { name: '彩虹綿羊', color: '#fff0a8', skin: '#fff6ee' }];
/** 彩虹綿羊每撮毛都不同色 */
export const rainbow = ['#ffb3c8', '#ffe27a', '#b9efc4', '#a9dcf5', '#d5bdf8'];
export const colorOf = (guest: number, t: Tuft) => (guest === 5 ? rainbow[Math.abs(Math.round(t.x + t.y)) % 5]! : guests[guest]!.color);
/** 剃刀大小：大的快，小的剃得到邊邊 */
export const blades = [{ name: '大剃刀', r: 36 }, { name: '小剃刀', r: 24 }];
export interface Tuft { x: number; y: number; r: number; layer: number; off: boolean }
export interface State { guest: number; tufts: Tuft[]; score: number; total: number }
export const body = { x: 320, y: 275, rx: 175, ry: 120 };
export const tufts = (guest: number): Tuft[] => {
  const list: Tuft[] = [];
  for (let layer = 0; layer < 2; layer++)
    for (let i = 0; i < 70; i++) {
      /* 向日葵的排法，均勻鋪滿橢圓 */
      const a = i * 2.39996 + layer * 1.1 + guest;
      const d = Math.sqrt((i + 0.5) / 70);
      list.push({ x: body.x + Math.cos(a) * d * body.rx, y: body.y + Math.sin(a) * d * body.ry, r: 27 + ((i * 7) % 8), layer, off: false });
    }
  return list;
};
export const create = (): State => ({ guest: 0, tufts: tufts(0), score: 0, total: 0 });
export const BLADE = blades[1]!.r;
/** 外層剃掉才剃得到裡面那層 */
export const shave = (s: State, at: Point, blade = BLADE): Tuft[] => {
  const top = s.tufts.filter((t) => !t.off && t.layer === 1);
  const hit = (list: Tuft[]) => list.filter((t) => Math.hypot(t.x - at.x, t.y - at.y) < blade + 6);
  let cut = hit(top);
  if (!cut.length) cut = hit(s.tufts.filter((t) => !t.off && t.layer === 0));
  for (const t of cut) t.off = true;
  s.score += cut.length;
  s.total += cut.length;
  return cut;
};
export const left = (s: State) => s.tufts.filter((t) => !t.off).length;
export const next = (s: State) => {
  s.score += 50;
  if (s.guest + 1 >= guests.length) return false;
  s.guest++;
  s.tufts = tufts(s.guest);
  return true;
};
