import type { Cue, Spot } from '../../game-kit/quick';
import type { TrayRules } from '../../game-kit/tray';
import { oval, scatter } from '../../game-kit/care';
import type { Random } from '../../game-kit/random';

/** 水果們來擠粉刺：先熱敷把毛孔打開，黑頭用拔的，白頭和大痘痘用壓的，最後冰敷退紅。 */
export type Kind = 'black' | 'white' | 'big';
export interface Pore extends Spot { kind: Kind; open: number; out: number; red: number; done: boolean }
export interface State {
  score: number; over: boolean; client: number; pores: Pore[]; tool: number; grab: number; rest: number; perfect: number; hint: number; tick: number; spent: number;
}
export const names = ['水蜜桃', '檸檬', '草莓', '芭樂'];
export const tools = ['熱毛巾', '拔粉刺夾', '粉刺棒', '冰敷包'];
/** 壓到這個範圍放開最漂亮，超過 BURST 會自己爆開 */
export const [GOOD, FULL, BURST] = [0.78, 1.12, 1.4];
const face = oval(240, 262, 168, 150);
const visit = (client: number, random: Random) => ({
  client,
  grab: -1,
  rest: 0,
  spent: 0,
  pores: scatter(random, (x, y) => face(x, y) && !oval(240, 252, 104, 46)(x, y), 8 + client * 2, 62).map((at, i): Pore => ({ ...at, kind: i % 4 === 3 ? 'big' : i % 4 === 1 ? 'white' : 'black', open: 0, out: 0, red: 0, done: false })),
});
const pop = (s: State, i: Pore, clean: boolean): Cue[] => {
  i.done = true;
  i.red = clean ? (i.kind === 'big' ? 0.7 : 0) : 1;
  s.grab = -1;
  s.score += clean ? 15 : 8;
  if (clean) s.perfect++;
  return [['pop'], clean ? ['great', '完整！', i.x, i.y - 20] : ['good', '有點紅', i.x, i.y - 20]];
};
const warn = (s: State, text: string, at: Spot): Cue[] => {
  if (s.hint > 0) return [];
  s.hint = 1;
  return [['bad', text, at.x, at.y - 20]];
};
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, tool: 0, perfect: 0, hint: 0, tick: 0, ...visit(0, random) }),
  choose(s, tool) {
    s.tool = tool;
    s.grab = -1;
    return [];
  },
  down(s, at) {
    if (s.rest > 0 || s.tool === 0 || s.tool === 3) return [];
    const near = s.pores.map((p, i) => ({ i, d: Math.hypot(p.x - at.x, p.y - at.y) })).filter((x) => !s.pores[x.i]!.done && x.d < 34).sort((a, b) => a.d - b.d)[0];
    if (!near) return [];
    const p = s.pores[near.i]!;
    if (s.tool === 1 && p.kind !== 'black') return warn(s, '這顆要用粉刺棒', p);
    if (s.tool === 2 && p.kind === 'black') return warn(s, '這顆要用夾子', p);
    s.grab = near.i;
    return [['tap']];
  },
  up(s) {
    const p = s.pores[s.grab];
    s.grab = -1;
    if (!p || p.done) return [];
    if (s.tool === 2 && p.out >= GOOD) return pop(s, p, p.out <= FULL);
    p.out *= s.tool === 2 ? 0.5 : 0;
    return [];
  },
  step(s, dt, random, hand) {
    s.hint -= dt;
    s.tick -= dt;
    if (s.rest > 0) {
      if ((s.rest -= dt) > 0) return [];
      if (s.client + 1 >= names.length) {
        s.over = true;
        return [['great']];
      }
      Object.assign(s, visit(s.client + 1, random));
      return [['pop']];
    }
    s.spent += dt;
    const cues: Cue[] = [];
    if (hand.hold && (s.tool === 0 || s.tool === 3)) {
      let used = false;
      for (const p of s.pores) {
        const d = Math.hypot(p.x - hand.x, p.y - hand.y);
        if (s.tool === 0 && d < 92 && p.open < 1 && !p.done) (p.open = Math.min(1, p.open + dt / 0.8)), (used = true);
        if (s.tool === 3 && d < 60 && p.red > 0) (p.red = Math.max(0, p.red - dt / 0.6)), (used = true);
      }
      if (used && s.tick <= 0) (s.tick = 0.25), cues.push(['splash']);
    }
    const p = s.pores[s.grab];
    if (p && hand.hold) {
      const d = Math.hypot(p.x - hand.x, p.y - hand.y);
      if (s.tool === 1) {
        p.out = d / 92;
        if (p.open < 1 && d > 26) {
          s.grab = -1;
          p.out = 0;
          cues.push(...warn(s, '毛孔還沒開', p));
        } else if (p.out >= 1) cues.push(...pop(s, p, true));
      } else if (p.open < 1) {
        s.grab = -1;
        cues.push(...warn(s, '先用熱毛巾', p));
      } else {
        p.out += dt / (p.kind === 'big' ? 1.7 : 1);
        if (s.tick <= 0) (s.tick = 0.14), cues.push(['tap']);
        if (p.out >= BURST) cues.push(...pop(s, p, false));
      }
    }
    if (s.pores.every((x) => x.done && x.red < 0.05)) {
      s.rest = 2;
      s.score += 20 + Math.round(Math.max(0, 60 - s.spent) / 2);
      cues.push(['great', '皮膚會呼吸了！']);
    }
    return cues;
  },
};
