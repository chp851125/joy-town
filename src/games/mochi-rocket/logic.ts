import type { Basic, Cue, Input } from '../../game-kit/quick';
import { between, type Random } from '../../game-kit/random';

/** 坐火箭。起飛前灌氣，灌越多起步越快，超過九下會爆炸；飛上去後左右閃隕石。 */
export const MAX = 9;
export interface Rock { x: number; y: number; r: number; vx: number; star: boolean }
export interface State extends Basic { mode: 'pump' | 'fly'; pumps: number; t: number; x: number; vx: number; height: number; speed: number; rocks: Rock[]; next: number; stars: number }
export const create = (_: Random): State => ({ score: 0, over: false, mode: 'pump', pumps: 0, t: 3, x: 320, vx: 0, height: 0, speed: 0, rocks: [], next: 0.6, stars: 0 });
export const press = (s: State): Cue[] => {
  if (s.mode !== 'pump') return [];
  if (++s.pumps <= MAX) return [['tap', String(s.pumps), 380, 260]];
  s.over = true;
  return [['bad', '灌太多了！', 320, 200]];
};
export const step = (s: State, dt: number, random: Random, input: Input): Cue[] => {
  if (s.mode === 'pump') {
    if ((s.t -= dt) > 0) return [];
    s.mode = 'fly';
    s.speed = 170 + s.pumps * 16;
    return [['great', '發射！', 320, 180]];
  }
  const cues: Cue[] = [];
  s.speed += dt * 5;
  s.height += s.speed * dt;
  s.vx += (input.way * 340 - s.vx) * Math.min(1, dt * 9);
  s.x = Math.max(26, Math.min(614, s.x + s.vx * dt));
  if ((s.next -= dt) <= 0) {
    const star = random() < 0.2;
    s.rocks.push({ x: random() < 0.3 ? s.x + between(-40, 40, random) : between(20, 620, random), y: -40, r: star ? 14 : between(16, 34, random), vx: star ? 0 : between(-35, 35, random), star });
    s.next = between(110, 190, random) / s.speed;
  }
  for (const r of s.rocks) {
    r.y += s.speed * dt;
    r.x += r.vx * dt;
    if (Math.hypot(r.x - s.x, (r.y - 380) * 0.75) > r.r + (r.star ? 26 : 13)) continue;
    if (r.star) {
      s.stars++;
      r.y = 999;
      cues.push(['good', '+20', s.x, 330]);
    } else {
      s.over = true;
      return [['bad', '撞到了', s.x, 330]];
    }
  }
  s.rocks = s.rocks.filter((r) => r.y < 540);
  s.score = Math.floor(s.height / 20) + s.stars * 20;
  return cues;
};
