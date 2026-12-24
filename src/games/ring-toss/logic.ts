/** 套圈圈。按住蓄力，放開丟出去；z 是距離，越遠分越高。 */
export const RINGS = 10;
export interface Peg { x: number; z: number; points: number; count: number; vx: number }
export interface Ring { x: number; z: number; from: number; power: number; t: number }
export interface State { pegs: Peg[]; left: number; score: number; charge: number; rising: boolean; holding: boolean; ring?: Ring; streak: number }
export const create = (): State => ({
  pegs: [{ x: -0.55, z: 0.32, points: 10, count: 0, vx: 0 }, { x: 0.5, z: 0.42, points: 10, count: 0, vx: 0 }, { x: -0.1, z: 0.62, points: 20, count: 0, vx: 0.14 }, { x: 0.45, z: 0.86, points: 40, count: 0, vx: -0.2 }],
  left: RINGS, score: 0, charge: 0, rising: true, holding: false, streak: 0,
});
/** 力道在 0 和 1 之間來回 */
export const update = (s: State, dt: number): { peg?: Peg; missed?: boolean; points: number } => {
  for (const peg of s.pegs) {
    peg.x += peg.vx * dt;
    if (Math.abs(peg.x) > 0.75) peg.vx = -Math.sign(peg.x) * Math.abs(peg.vx);
  }
  if (s.holding) {
    s.charge += (s.rising ? 1 : -1) * dt * 0.75;
    if (s.charge >= 1) s.rising = false;
    if (s.charge <= 0) s.rising = true;
    s.charge = Math.max(0, Math.min(1, s.charge));
  }
  if (!s.ring) return { points: 0 };
  s.ring.t += dt / 0.8;
  if (s.ring.t < 1) return { points: 0 };
  const { x, z } = s.ring;
  s.ring = undefined;
  const peg = s.pegs.find((q) => Math.hypot((q.x - x) * 1.1, (q.z - z) * 1.4) < 0.135);
  if (!peg) {
    s.streak = 0;
    return { missed: true, points: 0 };
  }
  s.streak++;
  peg.count++;
  const points = peg.points * Math.min(3, s.streak);
  s.score += points;
  return { peg, points };
};
export const distance = (power: number) => 0.18 + power * 0.85;
export const press = (s: State) => {
  if (s.ring || !s.left || s.holding) return false;
  s.holding = true;
  s.charge = 0;
  s.rising = true;
  return true;
};
export const release = (s: State, x: number) => {
  if (!s.holding) return false;
  s.holding = false;
  s.left--;
  s.ring = { x: Math.max(-0.95, Math.min(0.95, x)), z: distance(s.charge), from: 0, power: s.charge, t: 0 };
  return true;
};
export const isOver = (s: State) => !s.left && !s.ring && !s.holding;
