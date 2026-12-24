import { between, type Random } from '../../game-kit/random';

/** 小雞飛山洞。按住往上，放開往下，撞到牆就結束。 */
export const [X, R, SEG] = [150, 13, 40];
export interface State { y: number; vy: number; x: number; caves: { top: number; bottom: number }[]; first: number; drops: { x: number; y: number }[]; eaten: number; over: boolean }
export const create = (): State => ({ y: 240, vy: 0, x: 0, caves: Array.from({ length: 20 }, () => ({ top: 70, bottom: 410 })), first: 0, drops: [], eaten: 0, over: false });
export const speedOf = (x: number) => Math.min(330, 180 + x / 90);
export const widthOf = (x: number) => Math.max(140, 300 - x / 75);
export const wallAt = (s: State, x: number) => {
  const t = x / SEG - s.first;
  const i = Math.max(0, Math.min(s.caves.length - 2, Math.floor(t)));
  const [a, b, f] = [s.caves[i]!, s.caves[i + 1]!, t - i];
  return { top: a.top + (b.top - a.top) * f, bottom: a.bottom + (b.bottom - a.bottom) * f };
};
export const step = (s: State, dt: number, hold: boolean, random: Random): ('eat' | 'crash')[] => {
  if (s.over) return [];
  const events: ('eat' | 'crash')[] = [];
  s.vy = Math.max(-260, Math.min(280, s.vy + (hold ? -760 : 640) * dt));
  s.y += s.vy * dt;
  s.x += speedOf(s.x) * dt;
  while ((s.first + s.caves.length) * SEG < s.x + 760) {
    const last = s.caves.at(-1)!;
    const width = widthOf(s.x);
    const middle = Math.max(width / 2 + 24, Math.min(456 - width / 2, (last.top + last.bottom) / 2 + between(-34, 34, random)));
    s.caves.push({ top: middle - width / 2, bottom: middle + width / 2 });
    if (random() < 0.22) s.drops.push({ x: (s.first + s.caves.length - 1) * SEG, y: middle + between(-width / 4, width / 4, random) });
  }
  while ((s.first + 6) * SEG < s.x - X) {
    s.caves.shift();
    s.first++;
  }
  const eat = s.drops.findIndex((d) => Math.hypot(d.x - s.x, d.y - s.y) < 30);
  if (eat >= 0) {
    s.drops.splice(eat, 1);
    s.eaten++;
    events.push('eat');
  }
  s.drops = s.drops.filter((d) => d.x > s.x - 200);
  const wall = wallAt(s, s.x);
  if (s.y - R < wall.top || s.y + R > wall.bottom) {
    s.over = true;
    events.push('crash');
  }
  return events;
};
export const score = (s: State) => Math.floor(s.x / 40) + s.eaten * 10;
