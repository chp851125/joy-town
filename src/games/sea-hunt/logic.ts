import type { Random } from '../../game-kit/random';
import type { TrayRules } from '../../game-kit/tray';

/** 海戰棋：兩邊各藏五條魚，輪流往對方的海裡丟一顆。打中可以再丟。 */
export const N = 8;
export const SIZES = [5, 4, 3, 3, 2];
export interface Sea { fish: number[][]; shot: number[] }
export interface State { score: number; over: boolean; foe: Sea; me: Sea; turn: 'me' | 'foe'; wait: number; won: boolean; shots: number; view: 'foe' | 'me'; said: string }
export const place = (random: Random): Sea => {
  const used = new Set<number>();
  const fish = SIZES.map((size) => {
    for (;;) {
      const flat = random() < 0.5;
      const [x, y] = [Math.floor(random() * (flat ? N - size + 1 : N)), Math.floor(random() * (flat ? N : N - size + 1))];
      const cells = Array.from({ length: size }, (_, k) => (y + (flat ? 0 : k)) * N + x + (flat ? k : 0));
      if (cells.some((i) => used.has(i))) continue;
      cells.forEach((i) => used.add(i));
      return cells;
    }
  });
  return { fish, shot: [] };
};
export const caught = (sea: Sea, f: number[]) => f.every((i) => sea.shot.includes(i));
export const left = (sea: Sea) => sea.fish.filter((f) => !caught(sea, f)).length;
export const fire = (sea: Sea, i: number) => {
  sea.shot.push(i);
  const f = sea.fish.find((x) => x.includes(i));
  return !f ? 'miss' : caught(sea, f) ? 'caught' : 'hit';
};
/** 電腦只看得到自己丟過的結果：有打中還沒抓到的魚就往旁邊找，不然隔格亂丟 */
export const think = (sea: Sea, random: Random) => {
  const open = (i: number) => !sea.shot.includes(i);
  const hits = sea.shot.filter((i) => sea.fish.some((f) => f.includes(i) && !caught(sea, f)));
  const near = (i: number) => [[-1, 0], [1, 0], [0, -1], [0, 1]].flatMap(([dx, dy]) => {
    const [x, y] = [(i % N) + dx!, Math.floor(i / N) + dy!];
    return x < 0 || y < 0 || x >= N || y >= N ? [] : [y * N + x];
  });
  const lined = hits.flatMap((i) => near(i).filter((j) => open(j) && hits.includes(2 * i - j)));
  const next = hits.flatMap((i) => near(i).filter(open));
  const all = Array.from({ length: N * N }, (_, i) => i).filter(open);
  const odd = all.filter((i) => ((i % N) + Math.floor(i / N)) % 2);
  const list = lined.length ? lined : next.length ? next : odd.length ? odd : all;
  return list[Math.floor(random() * list.length)]!;
};
export const [X, Y, C] = [40, 60, 50];
export const cellAt = (x: number, y: number) => {
  const [cx, cy] = [Math.floor((x - X) / C), Math.floor((y - Y) / C)];
  return cx < 0 || cy < 0 || cx >= N || cy >= N ? -1 : cy * N + cx;
};
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, foe: place(random), me: place(random), turn: 'me', wait: 0, won: false, shots: 0, view: 'foe', said: '' }),
  down(s, at) {
    const i = cellAt(at.x, at.y);
    if (s.turn !== 'me' || s.wait > 0 || i < 0 || s.view !== 'foe') return [];
    if (s.foe.shot.includes(i)) return [['bad', '丟過了', at.x, at.y]];
    const result = fire(s.foe, i);
    s.shots++;
    if (result === 'miss') Object.assign(s, { turn: 'foe', wait: 1.1 });
    else s.score += result === 'caught' ? 50 : 20;
    if (!left(s.foe)) {
      Object.assign(s, { won: true, over: true });
      s.score += Math.max(0, 64 - s.shots) * 10;
    }
    return [[result === 'miss' ? 'splash' : result === 'hit' ? 'good' : 'great', result === 'miss' ? '只有水花' : result === 'hit' ? '碰到了！' : '抓到一條！', at.x, at.y]];
  },
  step(s, dt, random) {
    if (s.turn !== 'foe' || (s.wait -= dt) > 0) return [];
    if (s.view === 'foe') {
      Object.assign(s, { view: 'me', wait: 0.7 });
      return [];
    }
    if (s.said === 'done') {
      Object.assign(s, { view: 'foe', turn: 'me', wait: 0, said: '' });
      return [];
    }
    const i = think(s.me, random);
    const result = fire(s.me, i);
    s.wait = 0.9;
    if (result === 'miss') s.said = 'done';
    if (!left(s.me)) s.over = true;
    return [[result === 'miss' ? 'splash' : 'bad', result === 'miss' ? '沒中' : result === 'hit' ? '被碰到了' : '被抓走一條', X + ((i % N) + 0.5) * C, Y + (Math.floor(i / N) + 0.5) * C]];
  },
};
