import { hurt, type Basic, type Cue } from '../../game-kit/quick';
import { between, type Random } from '../../game-kit/random';

/** 丟咖哩。咖哩飛過去要半秒，算好提前量丟進客人的盤子；吃飽的不要丟。 */
export const [PLATE, FLY] = [330, 0.5] as const;
export interface Guest { x: number; v: number; full: boolean; served: boolean; color: number }
export interface State extends Basic { hearts: number; guests: Guest[]; shots: { t: number }[]; next: number; count: number; wait: number }
export const create = (_: Random): State => ({ score: 0, over: false, hearts: 3, guests: [], shots: [], next: 0.2, count: 0, wait: 0 });
export const press = (s: State): Cue[] => {
  if (s.wait) return [];
  s.wait = 0.3;
  s.shots.push({ t: 0 });
  return [['tap']];
};
export const step = (s: State, dt: number, random: Random): Cue[] => {
  const cues: Cue[] = [];
  s.wait = Math.max(0, s.wait - dt);
  if ((s.next -= dt) <= 0) {
    const v = Math.min(400, 135 + s.count * 4.5);
    s.guests.push({ x: 690, v, full: s.count > 5 && random() < 0.22, served: false, color: s.count % 5 });
    s.count++;
    s.next = between(140, 270, random) / v;
  }
  /* 前後的距離固定，速度跟最新的一樣 */
  const speed = s.guests.at(-1)?.v ?? 0;
  for (const g of s.guests) {
    const before = g.x;
    g.x -= speed * dt;
    if (!g.served && !g.full && before > PLATE - 60 && g.x <= PLATE - 60 && !s.shots.length) {
      g.served = true;
      hurt(s);
      cues.push(['bad', '沒吃到', PLATE - 60, 220]);
    }
  }
  s.shots = s.shots.filter((q) => {
    if ((q.t += dt / FLY) < 1) return true;
    const g = s.guests.filter((x) => !x.served && Math.abs(x.x - PLATE) < 40)[0];
    if (g?.full || !g) {
      if (g) g.served = true;
      hurt(s);
      cues.push(['bad', g ? '他吃飽了' : '倒在地上了', PLATE, 230]);
      return false;
    }
    g.served = true;
    const perfect = Math.abs(g.x - PLATE) < 12;
    s.score += perfect ? 2 : 1;
    cues.push([perfect ? 'great' : 'good', perfect ? '正中盤子 +2' : '+1', PLATE, 230]);
    return false;
  });
  s.guests = s.guests.filter((g) => g.x > -60);
  return cues;
};
