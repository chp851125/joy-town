import type { Cue } from '../../game-kit/quick';
import type { TrayRules } from '../../game-kit/tray';
import type { Random } from '../../game-kit/random';

/** 按住蓄力、放開就跳，按多久就跳多遠。跳到正中央分數會加倍。 */
export const [FAR, FULL, GROUND] = [400, 1.15, 330];
export interface Block { x: number; w: number; kind: number; sway: number; phase: number; up: number }
export interface State {
  score: number; over: boolean; blocks: Block[]; x: number; from: number; to: number; charge: number; mode: 'stand' | 'hold' | 'fly' | 'drop'; t: number; long: number; jumps: number; combo: number; best: number; hearts: number; time: number; camera: number; land: number;
}
export const blockX = (b: Block, time: number) => b.x + Math.sin(time * 1.3 + b.phase) * b.sway;
const next = (from: Block, n: number, random: Random): Block => {
  const w = Math.max(44, 104 - n * 1.6) * (0.85 + random() * 0.35);
  const sway = n >= 14 && random() < 0.4 ? 16 + Math.min(24, n * 0.6) : 0;
  return { x: from.x + 118 + random() * Math.min(190, 70 + n * 7), w, kind: Math.floor(random() * 5), sway, phase: random() * 6, up: -random() * 34 };
};
export const reach = (charge: number) => 30 + Math.min(1, charge / FULL) * FAR;
export const holdFor = (distance: number) => (Math.max(0, distance - 30) / FAR) * FULL;
const stand = (s: State) => s.blocks[0]!;
export const rules: TrayRules<State> = {
  create(random) {
    const a: Block = { x: 110, w: 110, kind: 0, sway: 0, phase: 0, up: 0 };
    const blocks = [a, next(a, 0, random)];
    return { score: 0, over: false, blocks, x: 110, from: 110, to: 110, charge: 0, mode: 'stand', t: 0, long: 0.5, jumps: 0, combo: 0, best: 0, hearts: 3, time: 0, camera: 0, land: 0 };
  },
  down(s) {
    if (s.mode === 'stand') Object.assign(s, { mode: 'hold', charge: 0 });
    return [];
  },
  up(s) {
    if (s.mode !== 'hold') return [];
    const far = reach(s.charge);
    Object.assign(s, { mode: 'fly', from: s.x, to: s.x + far, t: 0, long: 0.42 + far / 1100 });
    return [['jump']];
  },
  step(s, dt, random) {
    s.time += dt;
    s.land = Math.max(0, s.land - dt);
    s.camera += (stand(s).x - 110 - s.camera) * Math.min(1, dt * 5);
    if (s.mode === 'hold') s.charge = Math.min(FULL, s.charge + dt);
    if (s.mode === 'stand' || s.mode === 'hold') {
      const b = stand(s);
      s.x += blockX(b, s.time) - blockX(b, s.time - dt);
      return [];
    }
    s.t += dt / s.long;
    if (s.mode === 'drop') {
      if (s.t < 1.6) return [];
      if (s.hearts <= 0) s.over = true;
      else Object.assign(s, { mode: 'stand', x: blockX(stand(s), s.time), charge: 0 });
      return [];
    }
    s.x = s.from + (s.to - s.from) * Math.min(1, s.t);
    if (s.t < 1) return [];
    const cues: Cue[] = [];
    const [here, there] = [stand(s), s.blocks[1]!];
    const off = Math.abs(s.x - blockX(there, s.time));
    if (off <= there.w / 2 + 4) {
      s.jumps++;
      s.land = 0.25;
      const middle = off < 9;
      s.combo = middle ? s.combo + 1 : 0;
      s.best = Math.max(s.best, s.combo);
      const won = middle ? 10 + Math.min(8, s.combo) * 10 : 10;
      s.score += won;
      s.blocks = [there, next(there, s.jumps, random)];
      s.mode = 'stand';
      cues.push(middle ? ['great', `正中央 +${won}`, s.x - s.camera, 190] : ['pop', `+${won}`, s.x - s.camera, 210]);
    } else if (Math.abs(s.x - blockX(here, s.time)) <= here.w / 2 + 4) {
      s.mode = 'stand';
      cues.push(['tap']);
    } else {
      Object.assign(s, { mode: 'drop', t: 0, long: 0.6, combo: 0 });
      s.hearts--;
      cues.push(['splash', s.x < blockX(there, s.time) ? '跳太近' : '跳太遠', s.x - s.camera, 250]);
    }
    return cues;
  },
};
