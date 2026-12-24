import type { Cue } from '../../game-kit/quick';
import type { Random } from '../../game-kit/random';
import { cleaned, mask, rub, type Mask } from '../../game-kit/wipe';
import type { TrayRules } from '../../game-kit/tray';

/** 割草：割草機跟著手走，把整片院子割平。花不要割到，不會輸。 */
export const LAWNS = 4;
export const R = 27;
export interface Flower { x: number; y: number; color: number; cut: boolean }
export interface State { score: number; over: boolean; lawn: number; grass: Mask; full: Uint8Array; flowers: Flower[]; x: number; y: number; a: number; go: number; spent: number; rest: number; lost: number; clips: { x: number; y: number; t: number }[]; tick: number }
const deal = (lawn: number, random: Random) => {
  const flowers: Flower[] = [];
  while (flowers.length < 3 + lawn * 2) {
    const f = { x: 70 + random() * 340, y: 70 + random() * 340, color: flowers.length % 4, cut: false };
    if (Math.hypot(f.x - 40, f.y - 440) > 110 && flowers.every((g) => Math.hypot(g.x - f.x, g.y - f.y) > 88)) flowers.push(f);
  }
  /* 花旁邊留一圈不用割 */
  const grass = mask(480, 480, (x, y) => x > 18 && y > 18 && x < 462 && y < 462 && flowers.every((f) => Math.hypot(f.x - x, f.y - y) > 25), 12);
  return { lawn, flowers, grass, full: grass.dirty.slice(), x: 40, y: 440, a: 0, go: 0, spent: 0, rest: 0, clips: [], tick: 0 };
};
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, lost: 0, ...deal(0, random) }),
  step(s, dt, random, hand): Cue[] {
    s.clips = s.clips.filter((c) => (c.t -= dt) > 0);
    if (s.rest > 0) {
      if ((s.rest -= dt) > 0) return [];
      if (s.lawn + 1 >= LAWNS) s.over = true;
      else Object.assign(s, deal(s.lawn + 1, random));
      return [];
    }
    s.spent += dt;
    const [dx, dy] = hand.keys || hand.tilt ? [hand.keys * 60, hand.tilt * 60] : hand.hold ? [hand.x - s.x, hand.y - s.y] : [0, 0];
    const far = Math.hypot(dx, dy);
    s.go = far > 5 ? Math.min(330, far * 7) : 0;
    if (!hand.hold && !s.go) return [];
    const from = { x: s.x, y: s.y };
    if (s.go) s.a = Math.atan2(dy, dx);
    const v = Math.min(far, s.go * dt);
    s.x = Math.max(24, Math.min(456, s.x + Math.cos(s.a) * v));
    s.y = Math.max(24, Math.min(456, s.y + Math.sin(s.a) * v));
    const n = rub(s.grass, from, s, R);
    const out: Cue[] = [];
    if (n) {
      s.score += n * 0.2;
      s.tick += n;
      if (s.tick > 26) {
        s.tick = 0;
        s.clips.push({ x: s.x, y: s.y, t: 0.5 });
        out.push(['tap']);
      }
    }
    for (const f of s.flowers) if (!f.cut && Math.hypot(f.x - s.x, f.y - s.y) < 21) {
      f.cut = true;
      s.lost++;
      s.score = Math.max(0, s.score - 15);
      out.push(['bad', '花！−15', f.x, f.y - 20]);
    }
    if (cleaned(s.grass) < 0.985) return out;
    const whole = s.flowers.every((f) => !f.cut);
    const won = 50 + (whole ? 40 : 0) + Math.max(0, Math.round(40 - s.spent));
    s.score += won;
    s.rest = 1.8;
    return [...out, ['great', whole ? '一朵都沒割到！' : '割好了', 240, 200]];
  },
};
