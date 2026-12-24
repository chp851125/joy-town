import { clamp } from '../../game-kit/pen';
import type { Cue } from '../../game-kit/quick';
import type { Random } from '../../game-kit/random';
import type { TrayRules } from '../../game-kit/tray';

/** 登月小艇：按住噴射，人偏哪邊就往哪邊飛，輕輕降落在平台上。油用完就只能掉下去。 */
export const SAFE = { vy: 62, vx: 34 };
export interface Pad { x: number; w: number; y: number; times: number }
export interface State {
  score: number; over: boolean; level: number; x: number; y: number; vx: number; vy: number; tilt: number; fuel: number; burn: boolean; ground: number[]; pads: Pad[]; mode: 'fly' | 'landed' | 'crash'; t: number; ships: number;
}
export const height = (ground: number[], x: number) => {
  const i = clamp(x / 24, 0, 19.999);
  const k = Math.floor(i);
  return ground[k]! + (ground[k + 1]! - ground[k]!) * (i - k);
};
export const pull = (level: number) => 34 + level * 4;
const deal = (level: number, random: Random) => {
  const ground = Array.from({ length: 21 }, () => 340 + random() * 110);
  const spots = [2 + Math.floor(random() * 4), 12 + Math.floor(random() * 5)];
  /* 寬的平台一倍，窄的三倍 */
  const pads = spots.map((k, i): Pad => {
    const wide = (i === level % 2 ? 4 : 2) - (level > 5 && i === level % 2 ? 1 : 0);
    const y = 370 + random() * 60;
    for (let j = 0; j <= wide; j++) ground[k + j] = y;
    return { x: k * 24, w: wide * 24, y, times: wide === 2 ? 3 : 1 };
  });
  return { level, ground, pads, x: 240, y: 50, vx: (random() - 0.5) * 60, vy: 0, tilt: 0, burn: false, mode: 'fly' as const, t: 0 };
};
export const rules: TrayRules<State> = {
  create: (random) => ({ score: 0, over: false, fuel: 100, ships: 3, ...deal(0, random) }),
  step(s, dt, random, hand): Cue[] {
    if (s.mode !== 'fly') {
      if ((s.t -= dt) > 0) return [];
      if (s.mode === 'crash' && --s.ships <= 0) s.over = true;
      else {
        const level = s.level + (s.mode === 'landed' ? 1 : 0);
        s.fuel = Math.min(100, s.fuel + (s.mode === 'landed' ? 45 : 60));
        Object.assign(s, deal(level, random));
      }
      return [];
    }
    const aim = hand.keys || (hand.hold ? clamp((hand.x - s.x) / 110, -1, 1) : 0);
    s.tilt += (aim * 0.55 - s.tilt) * Math.min(1, dt * 7);
    s.burn = (hand.hold || hand.tilt < 0) && s.fuel > 0;
    if (s.burn) {
      s.fuel = Math.max(0, s.fuel - dt * 11);
      s.vx += Math.sin(s.tilt) * 125 * dt;
      s.vy -= Math.cos(s.tilt) * 125 * dt;
    }
    s.vy += pull(s.level) * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (s.x < 16 || s.x > 464) {
      s.x = clamp(s.x, 16, 464);
      s.vx *= -0.4;
    }
    if (s.y < 20) {
      s.y = 20;
      s.vy = Math.max(0, s.vy);
    }
    const foot = s.y + 20;
    const pad = s.pads.find((p) => s.x - 11 >= p.x && s.x + 11 <= p.x + p.w);
    if (pad ? foot < pad.y : foot < Math.min(height(s.ground, s.x - 11), height(s.ground, s.x + 11), height(s.ground, s.x))) return [];
    if (pad && s.vy <= SAFE.vy && Math.abs(s.vx) <= SAFE.vx) {
      const soft = s.vy < 28;
      const won = Math.round((50 + s.level * 10 + (soft ? 30 : 0)) * pad.times);
      s.score += won;
      Object.assign(s, { mode: 'landed', t: 1.5, y: pad.y - 20, tilt: 0, burn: false });
      return [['great', `${soft ? '超輕！' : ''}+${won}`, s.x, s.y - 50]];
    }
    Object.assign(s, { mode: 'crash', t: 1.5, burn: false });
    return [['splash', pad ? (s.vy > SAFE.vy ? '太快了' : '橫著滑出去') : '不是平台', s.x, s.y - 50]];
  },
};
