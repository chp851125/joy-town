import type { Basic, Cue } from '../../game-kit/quick';
import { between, type Random } from '../../game-kit/random';

/** 送禮物。飛過屋頂時丟下禮物，要掉進亮著燈的那幾家煙囪。 */
export const ROUND = 60;
export const [ME, SKY, GRAVITY] = [170, 96, 620] as const;
export interface House { x: number; w: number; h: number; lit: boolean; done: boolean; color: number }
export interface Gift { x: number; y: number; vx: number; vy: number; color: number }
export interface State extends Basic { time: number; houses: House[]; gifts: Gift[]; speed: number; streak: number; sent: number; wait: number }
const house = (x: number, random: Random): House => ({ x, w: between(110, 150, random), h: between(90, 170, random), lit: random() < 0.68, done: false, color: Math.floor(random() * 4) });
export const chimney = (h: House) => ({ x: h.x + h.w * 0.72, y: 440 - h.h - 52 });
export const create = (random: Random): State => ({ score: 0, over: false, time: ROUND, houses: [420, 620, 830].map((x) => house(x, random)), gifts: [], speed: 130, streak: 0, sent: 0, wait: 0 });
export const press = (s: State): Cue[] => {
  if (s.wait) return [];
  s.wait = 0.35;
  s.gifts.push({ x: ME, y: SKY + 26, vx: 60, vy: 0, color: s.sent % 4 });
  return [['tap']];
};
export const step = (s: State, dt: number, random: Random): Cue[] => {
  const cues: Cue[] = [];
  s.time = Math.max(0, s.time - dt);
  s.wait = Math.max(0, s.wait - dt);
  if (!s.time) s.over = true;
  s.speed = 130 + (ROUND - s.time) * 1.9;
  for (const h of s.houses) h.x -= s.speed * dt;
  s.houses = s.houses.filter((h) => h.x + h.w > -30);
  const last = s.houses.at(-1)!;
  if (last.x < 640) s.houses.push(house(last.x + last.w + between(40, 110, random), random));
  s.gifts = s.gifts.filter((g) => {
    const before = g.y;
    g.vy += GRAVITY * dt;
    g.x += g.vx * dt;
    g.y += g.vy * dt;
    for (const h of s.houses) {
      const c = chimney(h);
      if (before <= c.y && g.y > c.y && Math.abs(g.x - c.x) < 27) {
        if (h.lit && !h.done) {
          h.done = true;
          s.sent++;
          s.streak++;
          const points = 10 + Math.min(10, s.streak * 2 - 2);
          s.score += points;
          cues.push([s.streak > 4 ? 'great' : 'good', `+${points}`, c.x, c.y - 20]);
        } else {
          s.streak = 0;
          cues.push(['bad', h.done ? '送過了' : '沒人在家', c.x, c.y - 20]);
        }
        return false;
      }
      if (g.x > h.x && g.x < h.x + h.w && g.y > 440 - h.h) {
        s.streak = 0;
        cues.push(['bad', '砸到屋頂', g.x, g.y - 20]);
        return false;
      }
    }
    if (g.y < 440) return true;
    s.streak = 0;
    cues.push(['tap']);
    return false;
  });
  return cues;
};
