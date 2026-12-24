import type { TrayRules } from '../../game-kit/tray';

/** 五顆骰子：每輪最多擲三次，擲完挑一格計分，十二格填完就結束。 */
export const slots = ['一點', '兩點', '三點', '四點', '五點', '六點', '三條', '四條', '葫蘆', '小順', '大順', '五條'];
export const total = (dice: number[]) => dice.reduce((a, b) => a + b, 0);
export const value = (dice: number[], slot: number) => {
  const counts = [1, 2, 3, 4, 5, 6].map((n) => dice.filter((d) => d === n).length);
  if (slot < 6) return counts[slot]! * (slot + 1);
  const most = Math.max(...counts);
  const run = Math.max(...counts.map((_, i) => { let n = 0; while (counts[i + n]) n++; return n; }));
  if (slot === 6) return most >= 3 ? total(dice) : 0;
  if (slot === 7) return most >= 4 ? total(dice) : 0;
  if (slot === 8) return (counts.includes(3) && counts.includes(2)) || most === 5 ? 25 : 0;
  if (slot === 9) return run >= 4 ? 30 : 0;
  if (slot === 10) return run >= 5 ? 40 : 0;
  return most === 5 ? 50 : 0;
};
export interface State { score: number; over: boolean; dice: number[]; keep: boolean[]; rolls: number; card: (number | undefined)[]; spin: number }
export const bonus = (card: State['card']) => (card.slice(0, 6).reduce<number>((a, b) => a + (b ?? 0), 0) >= 63 ? 35 : 0);
export const sum = (s: State) => s.card.reduce<number>((a, b) => a + (b ?? 0), 0) + bonus(s.card);
export const dieX = (i: number) => 60 + i * 90;
export const slotBox = (i: number) => ({ x: 14 + Math.floor(i / 6) * 230, y: 128 + (i % 6) * 56, w: 222, h: 50 });
export const rules: TrayRules<State> = {
  create: () => ({ score: 0, over: false, dice: [1, 2, 3, 4, 5], keep: Array<boolean>(5).fill(false), rolls: 3, card: Array<undefined>(12).fill(undefined), spin: 0 }),
  choose(s, _tool, random) {
    if (!s.rolls || s.spin > 0 || s.keep.every(Boolean)) return [['bad']];
    s.dice = s.dice.map((d, i) => (s.keep[i] ? d : 1 + Math.floor(random() * 6)));
    s.rolls--;
    s.spin = 0.5;
    return [['jump']];
  },
  space: (s, random) => rules.choose!(s, 0, random),
  down(s, at) {
    if (s.rolls === 3 || s.spin > 0) return [];
    if (at.y < 116) {
      const i = Math.round((at.x - 60) / 90);
      if (i >= 0 && i < 5 && s.rolls) s.keep[i] = !s.keep[i];
      return [['tap']];
    }
    const slot = s.card.findIndex((_, i) => { const b = slotBox(i); return at.x >= b.x && at.x <= b.x + b.w && at.y >= b.y && at.y <= b.y + b.h; });
    if (slot < 0 || s.card[slot] !== undefined) return [];
    const [won, before] = [value(s.dice, slot), bonus(s.card)];
    s.card[slot] = won;
    s.score = sum(s);
    Object.assign(s, { rolls: 3, keep: Array<boolean>(5).fill(false) });
    if (s.card.every((x) => x !== undefined)) s.over = true;
    return [[won >= 25 ? 'great' : won ? 'good' : 'bad', bonus(s.card) > before ? '上排加 35！' : `+${won}`, at.x, at.y]];
  },
  step(s, dt) {
    s.spin = Math.max(0, s.spin - dt);
    return [];
  },
};
