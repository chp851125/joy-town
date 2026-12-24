import { hurt, type Basic, type Cue, type Side } from '../../game-kit/quick';
import { between, type Random } from '../../game-kit/random';

/** 擊劍。敵人從兩邊衝過來，進到劍的範圍才出手，揮空會站不穩。 */
export const REACH = 135;
export const NEAR = 46;
export interface Enemy { side: -1 | 1; d: number; v: number; kind: number; down: number; hits: number }
export interface State extends Basic { hearts: number; enemies: Enemy[]; next: number; swing: number; face: -1 | 1; stun: number; beaten: number }
export const create = (_: Random): State => ({ score: 0, over: false, hearts: 3, enemies: [], next: 0.6, swing: 0, face: 1, stun: 0, beaten: 0 });
export const press = (s: State, side: Side): Cue[] => {
  if (!side || s.stun) return [];
  s.face = side;
  s.swing = 0.16;
  const e = s.enemies.filter((q) => q.side === side && !q.down && q.d < REACH).sort((a, b) => a.d - b.d)[0];
  if (!e) {
    s.stun = 0.45;
    return [['bad', '揮空', 320 + side * 90, 250]];
  }
  if (--e.hits > 0) {
    e.d += 120;
    return [['tap', '擋住了', 320 + side * 110, 250]];
  }
  e.down = 0.5;
  s.beaten++;
  const points = e.d < 80 ? 2 : 1;
  s.score += points;
  return [[points > 1 ? 'great' : 'good', points > 1 ? '驚險 +2' : '+1', 320 + side * 110, 250]];
};
export const step = (s: State, dt: number, random: Random): Cue[] => {
  const cues: Cue[] = [];
  s.swing = Math.max(0, s.swing - dt);
  s.stun = Math.max(0, s.stun - dt);
  if ((s.next -= dt) <= 0) {
    const heavy = s.beaten > 12 && random() < 0.2;
    s.enemies.push({ side: random() < 0.5 ? -1 : 1, d: 380, v: (heavy ? 0.75 : 1) * between(150, 210, random) * Math.min(2, 1 + s.beaten * 0.013), kind: heavy ? 3 : Math.floor(random() * 3), down: 0, hits: heavy ? 2 : 1 });
    s.next = between(0.75, 1.35, random) / Math.min(2, 1 + s.beaten * 0.014);
  }
  s.enemies = s.enemies.filter((e) => {
    if (e.down) return (e.down -= dt) > 0;
    e.d -= e.v * dt;
    if (e.d > NEAR) return true;
    hurt(s);
    cues.push(['bad', '被戳到了', 320, 210]);
    return false;
  });
  return cues;
};
