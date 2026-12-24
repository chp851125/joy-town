import type { Spot } from '../../game-kit/quick';
import type { TrayRules } from '../../game-kit/tray';
import type { Random } from '../../game-kit/random';

/** 往上滑把紙團丟進垃圾桶，電風扇會把它吹歪。三次沒進就下班。 */
export const FROM = { x: 240, y: 424 };
export interface Bin { x: number; y: number; half: number; sway: number }
export interface State {
  score: number; over: boolean; bin: Bin; wind: number; pull: Spot | undefined; fly: { a: number; t: number; x: number; y: number; high: number; end: 'in' | 'rim' | 'miss'; decided: boolean; drift: number } | undefined; made: number; streak: number; best: number; hearts: number; time: number; item: number; litter: Spot[]; swing: number;
}
export const places = [{ name: '靠近', y: 268, half: 42 }, { name: '中間', y: 220, half: 33 }, { name: '很遠', y: 186, half: 26 }];
export const stage = (made: number) => Math.min(2, Math.floor(made / 5));
export const binX = (s: State) => s.bin.x + Math.sin(s.time * 1.1) * s.bin.sway;
/** 風把紙團吹歪多少（畫面上的距離） */
export const drift = (s: State) => s.wind * (FROM.y - s.bin.y) * 0.085;
const next = (made: number, random: Random) => {
  const far = made < 15 ? stage(made) : Math.floor(random() * 3);
  const { y, half } = places[far]!;
  return {
    bin: { x: 240 + (made < 3 ? 0 : (random() - 0.5) * 130), y, half, sway: made >= 20 ? 40 : 0 },
    wind: made < 1 ? 0 : Math.round((random() * 2 - 1) * Math.min(5.5, 1.5 + made * 0.25) * 10) / 10,
    item: Math.floor(random() * 4),
  };
};
export const toss = (s: State, a: number, random: Random) => {
  const far = FROM.y - s.bin.y;
  const x = FROM.x + Math.tan(a) * far + drift(s);
  s.fly = { a, t: 0, x, y: s.bin.y, high: 130, end: 'miss', decided: false, drift: drift(s) };
  s.swing = random();
};
/** 角度剛好會進的那個值，機器人和測試用 */
export const ideal = (s: State) => Math.atan((binX(s) - FROM.x - drift(s)) / (FROM.y - s.bin.y));
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, pull: undefined, fly: undefined, made: 0, streak: 0, best: 0, hearts: 3, time: 0, litter: [], swing: 0, ...next(0, random) }),
  down(s, at) {
    if (!s.fly) s.pull = at;
    return [];
  },
  up(s, at, random) {
    const from = s.pull;
    s.pull = undefined;
    if (!from || s.fly || from.y - at.y < 30) return [];
    toss(s, Math.max(-0.9, Math.min(0.9, Math.atan2(at.x - from.x, from.y - at.y))), random);
    return [['jump']];
  },
  step(s, dt, random) {
    s.time += dt;
    const f = s.fly;
    if (!f) return [];
    f.t += dt / 0.85;
    if (f.t >= 1 && !f.decided) {
      f.decided = true;
      const off = Math.abs(f.x - binX(s));
      f.end = off < s.bin.half * 0.78 ? 'in' : off < s.bin.half * 1.25 ? 'rim' : 'miss';
      /* 打到桶邊，靠裡面的比較容易彈進去 */
      if (f.end === 'rim' && s.swing < 1 - (off / s.bin.half - 0.78) / 0.47) f.end = 'in';
      if (f.end === 'in') {
        s.made++;
        s.streak++;
        s.best = Math.max(s.best, s.streak);
        const won = 10 + Math.min(10, s.streak - 1) * 2 + stage(s.made) * 5;
        s.score += won;
        return [[s.streak > 2 ? 'great' : 'good', s.streak > 1 ? `連進 ${s.streak}，+${won}` : `+${won}`, f.x, f.y - 60]];
      }
      s.hearts--;
      s.streak = 0;
      s.litter = [...s.litter, { x: f.x + (f.x < binX(s) ? -s.bin.half : s.bin.half) * 0.8, y: f.y + 30 }].slice(-8);
      return [['bad', f.end === 'rim' ? '彈出來了' : '沒進', f.x, f.y - 50]];
    }
    if (f.t < 1.75) return [];
    s.fly = undefined;
    if (s.hearts <= 0) s.over = true;
    else {
      const old = s.bin.y;
      Object.assign(s, next(s.made, random));
      if (s.bin.y !== old) s.litter = [];
    }
    return [];
  },
};
