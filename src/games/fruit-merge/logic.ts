import type { Cue } from '../../game-kit/quick';
import type { TrayRules } from '../../game-kit/tray';
import { int, type Random } from '../../game-kit/random';

/** 兩顆一樣的碰在一起就變成大一級，掉到滿出來為止。 */
export const [LEFT, RIGHT, FLOOR, LINE] = [82, 398, 466, 104];
export const fruits = [
  { name: '藍莓', r: 13 }, { name: '櫻桃', r: 18 }, { name: '草莓', r: 24 }, { name: '葡萄', r: 30 }, { name: '橘子', r: 37 }, { name: '蘋果', r: 45 },
  { name: '梨子', r: 53 }, { name: '桃子', r: 62 }, { name: '鳳梨', r: 72 }, { name: '哈密瓜', r: 83 }, { name: '大西瓜', r: 96 },
];
export interface Fruit { x: number; y: number; px: number; py: number; kind: number; age: number; a: number; grow: number }
export interface State { score: number; over: boolean; list: Fruit[]; now: number; next: number; x: number; wait: number; full: number; biggest: number; combo: number; since: number; spare: number }
const radius = (f: Fruit) => fruits[f.kind]!.r * Math.min(1, 0.6 + f.grow * 2.4);
const drop = (s: State, random: Random): Cue[] => {
  if (s.wait > 0) return [];
  const { r } = fruits[s.now]!;
  const x = Math.max(LEFT + r, Math.min(RIGHT - r, s.x)) + (random() - 0.5) * 0.6;
  s.list.push({ x, y: 62, px: x, py: 60, kind: s.now, age: 0, a: 0, grow: 1 });
  Object.assign(s, { now: s.next, next: int(0, 4, random), wait: 0.45 });
  return [['tap']];
};
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, list: [], now: int(0, 2, random), next: int(0, 3, random), x: 240, wait: 0, full: 0, biggest: 0, combo: 0, since: 9, spare: 0 }),
  up(s, at, random) {
    s.x = at.x;
    return drop(s, random);
  },
  space: drop,
  step(s, dt, _random, hand) {
    s.wait -= dt;
    s.since += dt;
    if (s.since > 1.2) s.combo = 0;
    if (hand.keys) s.x = Math.max(LEFT, Math.min(RIGHT, s.x + hand.keys * 260 * dt));
    else if (hand.x !== hand.fromX || hand.hold) s.x = hand.x;
    const cues: Cue[] = [];
    /* 固定每步 1/300 秒，不管螢幕更新率是多少，掉落的樣子都一樣 */
    const h = 1 / 300;
    const parts = Math.min(15, Math.floor((s.spare + dt) / h));
    s.spare = Math.min(h, s.spare + dt - parts * h);
    for (let n = 0; n < parts; n++) {
      for (const f of s.list) {
        /* 位置法：速度就是上一步移動了多少，堆起來才會穩 */
        const [vx, vy] = [(f.x - f.px) * 0.995, (f.y - f.py) * 0.998];
        [f.px, f.py] = [f.x, f.y];
        f.x += Math.max(-9, Math.min(9, vx));
        f.y += Math.max(-9, Math.min(9, vy)) + 1500 * h * h;
        f.age += h;
        f.grow = Math.min(1, f.grow + h);
        f.a += vx / fruits[f.kind]!.r;
      }
      for (let k = 0; k < 3; k++) {
        for (let i = 0; i < s.list.length; i++) for (let j = i + 1; j < s.list.length; j++) {
          const [a, b] = [s.list[i]!, s.list[j]!];
          const [ra, rb] = [radius(a), radius(b)];
          const [dx, dy] = [b.x - a.x, b.y - a.y];
          const d = Math.hypot(dx, dy) || 0.01;
          if (d >= ra + rb) continue;
          if (a.kind === b.kind && a.kind < fruits.length - 1) {
            const [x, y] = [(a.x + b.x) / 2, (a.y + b.y) / 2];
            const kind = a.kind + 1;
            s.list.splice(j, 1);
            Object.assign(a, { x, y, px: x, py: y + 0.4, kind, grow: 0, age: 0.5 });
            s.combo++;
            s.since = 0;
            s.biggest = Math.max(s.biggest, kind);
            const won = ((kind + 1) * (kind + 2)) / 2 * Math.min(4, s.combo);
            s.score += won;
            cues.push([kind > 6 ? 'great' : 'pop'], [kind > 4 ? 'great' : 'good', kind === fruits.length - 1 ? '大西瓜！' : s.combo > 2 ? `${s.combo} 連` : undefined, x, y]);
            j--;
            continue;
          }
          const [ma, mb] = [ra * ra, rb * rb];
          const push = ((ra + rb - d) / d / (ma + mb)) * 0.9;
          a.x -= dx * push * mb;
          a.y -= dy * push * mb;
          b.x += dx * push * ma;
          b.y += dy * push * ma;
          /* 互相摩擦，不要一直滾 */
          const slip = ((b.x - b.px - a.x + a.px) * -dy + (b.y - b.py - a.y + a.py) * dx) / d;
          const rub = slip * 0.06;
          a.px -= (-dy / d) * rub * 0.5;
          a.py -= (dx / d) * rub * 0.5;
          b.px += (-dy / d) * rub * 0.5;
          b.py += (dx / d) * rub * 0.5;
        }
        for (const f of s.list) {
          const r = radius(f);
          f.x = Math.max(LEFT + r, Math.min(RIGHT - r, f.x));
          if (f.y > FLOOR - r) {
            f.y = FLOOR - r;
            f.px += (f.x - f.px) * 0.15;
          }
        }
      }
    }
    const high = s.list.some((f) => f.age > 1 && f.y - radius(f) < LINE);
    s.full = high ? s.full + dt : 0;
    if (s.full > 1.8) (s.over = true), cues.push(['over', '滿出來了']);
    return cues;
  },
};
