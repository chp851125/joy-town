import type { Cue, Side } from '../../game-kit/quick';
import type { Random } from '../../game-kit/random';
import type { TrayRules } from '../../game-kit/tray';

/** 砍竹子。每按一下移到那一邊砍掉最下面一節；上面一節掉下來，葉子打到頭就結束。 */
export const SHOWN = 7;
export interface State { score: number; over: boolean; side: -1 | 1; stalk: Side[]; time: number; swing: number; drop: number; fly: { side: number; t: number; leaf: Side }[]; hit: boolean; begun: boolean }
/** 左右兩邊的葉子中間一定隔一節空的，才來得及換邊 */
const grow = (stalk: Side[], random: Random) => {
  const last = stalk.at(-1) ?? 0;
  const roll = random();
  stalk.push(stalk.length < 3 ? 0 : last ? (roll < 0.45 ? last : 0) : roll < 0.38 ? -1 : roll < 0.76 ? 1 : 0);
};
export const drain = (score: number) => 0.13 + Math.min(0.3, score * 0.0016);
export const chop = (s: State, side: -1 | 1, random: Random): Cue[] => {
  if (s.over || s.hit) return [];
  s.begun = true;
  s.side = side;
  s.swing = 1;
  if (s.stalk[0] === side) {
    s.hit = true;
    return [['bad', '撞到葉子', 240, 300]];
  }
  s.fly.push({ side: -side, t: 0, leaf: s.stalk.shift()! });
  grow(s.stalk, random);
  s.drop = 1;
  if (s.stalk[0] === side) {
    s.hit = true;
    return [['bad', '葉子掉到頭上', 240, 300]];
  }
  s.score++;
  s.time = Math.min(1, s.time + 0.048);
  return [s.score % 50 ? ['tap'] : ['great', `${s.score} 節！`, 240, 160]];
};
export const rules: TrayRules<State> = {
  create(random) {
    const stalk: Side[] = [];
    while (stalk.length < SHOWN + 2) grow(stalk, random);
    return { score: 0, over: false, side: -1, stalk, time: 0.6, swing: 0, drop: 0, fly: [], hit: false, begun: false };
  },
  step(s, dt) {
    s.swing = Math.max(0, s.swing - dt * 7);
    s.drop = Math.max(0, s.drop - dt * 12);
    for (const f of s.fly) f.t += dt;
    s.fly = s.fly.filter((f) => f.t < 0.6);
    if (s.hit) s.over = true;
    else if (s.begun) s.time -= drain(s.score) * dt;
    if (s.time > 0) return [];
    [s.time, s.over] = [0, true];
    return [['bad', '太慢了', 240, 300]];
  },
  down: (s, at, random) => chop(s, at.x < 240 ? -1 : 1, random),
  choose: (s, tool, random) => chop(s, tool ? 1 : -1, random),
  turn: (s, d, random) => (d === 'left' ? chop(s, -1, random) : d === 'right' ? chop(s, 1, random) : []),
  space: () => [],
};
