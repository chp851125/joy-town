import { type Basic, type Cue, type Input, type Side } from '../../game-kit/quick';
import { shake, type Random } from '../../game-kit/random';

/** 丟罐子。準星會晃，按住集力、放開丟出去。底下的罐子倒了，上面的也會跟著掉。 */
export const BAGS = 3;
export const [CW, CH] = [46, 58];
export const SHELF = 318;
export interface Can { x: number; y: number; row: number; col: number; gone: number; vx: number; a: number }
export interface State extends Basic { stage: number; bags: number; cans: Can[]; t: number; hold: boolean; power: number; x: number; y: number; fly?: { t: number; x: number; y: number; power: number } | undefined; wait: number; cleared: number }
/** 每一關底層幾罐；罐子越多越後面 */
export const stages = [3, 3, 4, 4, 5];
const build = (s: State) => {
  const base = stages[s.stage]!;
  s.cans = [];
  for (let row = 0; row < base; row++)
    for (let col = 0; col < base - row; col++) s.cans.push({ x: 320 + (col - (base - row - 1) / 2) * (CW + 4), y: SHELF - CH / 2 - row * CH, row, col, gone: 0, vx: 0, a: 0 });
  s.bags = BAGS + Number(base > 4);
};
export const create = (): State => {
  const s: State = { score: 0, over: false, stage: 0, bags: 0, cans: [], t: 0, hold: false, power: 0, x: 320, y: 240, wait: 0, cleared: 0 };
  build(s);
  return s;
};
/** 手會晃，越後面晃越大 */
export const sway = (s: State) => ({ x: Math.sin(s.t * 2.1) * (26 + s.stage * 8), y: Math.cos(s.t * 2.9) * (16 + s.stage * 5) });
export const press = (s: State, _side: Side): Cue[] => {
  if (s.fly || s.bags <= 0 || s.wait > 0) return [];
  s.hold = true;
  s.power = 0;
  return [['tap']];
};
export const release = (s: State, random: Random): Cue[] => {
  if (!s.hold) return [];
  s.hold = false;
  s.bags--;
  const w = sway(s);
  /* 力氣不夠沙包會往下掉 */
  s.fly = { t: 0, x: s.x + w.x + shake(random, 6), y: s.y + w.y + (1 - s.power) * 90, power: s.power };
  return [['jump']];
};
const drop = (c: Can, push: number) => {
  if (c.gone) return 0;
  c.gone = 0.001;
  c.vx = push;
  return 1;
};
const land = (s: State): Cue[] => {
  const f = s.fly!;
  s.fly = undefined;
  let count = 0;
  const reach = 24 + f.power * 20;
  for (const c of s.cans) if (Math.abs(c.x - f.x) < reach + CW * 0.25 && Math.abs(c.y - f.y) < CH / 2 + reach * 0.35) count += drop(c, (c.x - f.x) * 5);
  if (!count) return [['bad', f.y > SHELF ? '太小力了' : '沒中', f.x, Math.min(f.y, 380)]];
  /* 腳下兩罐少一罐就站不住 */
  for (let row = 1; row < 5; row++)
    for (const c of s.cans) {
      if (c.row !== row || c.gone) continue;
      const under = s.cans.filter((q) => q.row === row - 1 && (q.col === c.col || q.col === c.col + 1));
      if (under.some((q) => q.gone)) count += drop(c, under[0]!.gone ? -60 : 60);
    }
  s.score += count * 10;
  return [[count > 3 ? 'great' : 'good', `倒了 ${count} 罐`, f.x, f.y - 40]];
};
export const left = (s: State) => s.cans.filter((c) => !c.gone).length;
export const step = (s: State, dt: number, _random: Random, input: Input): Cue[] => {
  s.t += dt;
  s.x = input.x;
  s.y = input.y;
  if (s.hold) s.power = Math.min(1, s.power + dt * 1.6);
  for (const c of s.cans) if (c.gone) {
    c.gone += dt;
    c.x += c.vx * dt;
    c.y += (c.gone * 900 - 160) * dt;
    c.a += c.vx * dt * 0.05;
  }
  if (s.wait > 0) {
    if ((s.wait -= dt) > 0) return [];
    if (left(s) || s.stage + 1 >= stages.length) s.over = true;
    else {
      s.stage++;
      build(s);
    }
    return [];
  }
  if (!s.fly) return [];
  if ((s.fly.t += dt * 2.8) < 1) return [];
  const cues = land(s);
  if (!left(s)) {
    s.cleared++;
    const bonus = 30 + s.bags * 40;
    s.score += bonus;
    s.wait = 1.1;
    cues.push(['great', `清光了 +${bonus}`, 320, 90]);
  } else if (s.bags <= 0) {
    s.wait = 1;
    cues.push(['bad', `還有 ${left(s)} 罐`, 320, 90]);
  }
  return cues;
};
