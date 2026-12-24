import { between, type Random } from '../../game-kit/random';

/** 噗通坐著木桶在夜空打瞌睡蟲。自動射擊，專心閃就好。 */
export type Kind = 'puff' | 'dart' | 'spin' | 'boss';
export interface Enemy { x: number; y: number; vx: number; vy: number; kind: Kind; hp: number; max: number; t: number; shoot: number; hit: number }
export interface Shot { x: number; y: number; vx: number; vy: number }
export interface State { x: number; y: number; hearts: number; safe: number; power: number; fire: number; shots: Shot[]; bullets: Shot[]; enemies: Enemy[]; stars: { x: number; y: number }[]; wave: number; queue: { kind: Kind; at: number; x: number }[]; t: number; score: number; downed: number }
export const sizes: Record<Kind, number> = { puff: 20, dart: 17, spin: 22, boss: 58 };
const make = (kind: Kind, x: number, wave: number): Enemy => {
  const hp = Math.round({ puff: 2, dart: 2, spin: 5, boss: 40 }[kind] * (1 + wave * 0.12));
  return { x, y: -50, vx: 0, vy: { puff: 80, dart: 190, spin: 60, boss: 60 }[kind], kind, hp, max: hp, t: 0, shoot: 1.2, hit: 0 };
};
export const waveOf = (wave: number, random: Random) => {
  if (wave % 5 === 0) return [{ kind: 'boss' as Kind, at: 0.5, x: 320 }];
  const count = 6 + wave * 2;
  const base = between(100, 540, random);
  return Array.from({ length: count }, (_, i) => {
    const roll = random();
    const kind: Kind = wave > 2 && roll < 0.2 ? 'spin' : wave > 1 && roll < 0.45 ? 'dart' : 'puff';
    return { kind, at: 0.6 + i * Math.max(0.35, 0.8 - wave * 0.03), x: i % 2 ? base + Math.sin(i) * 80 : between(50, 590, random) };
  });
};
export const create = (random: Random): State => ({ x: 320, y: 400, hearts: 3, safe: 0, power: 1, fire: 0, shots: [], bullets: [], enemies: [], stars: [], wave: 1, queue: waveOf(1, random), t: 0, score: 0, downed: 0 });
export type Event = { type: 'down' | 'hurt' | 'star' | 'wave' | 'boss'; x: number; y: number; points: number };
export const step = (s: State, dt: number, target: { x: number; y: number }, random: Random): Event[] => {
  const events: Event[] = [];
  s.t += dt;
  s.safe = Math.max(0, s.safe - dt);
  const d = Math.hypot(target.x - s.x, target.y - s.y);
  const move = Math.min(1, (620 * dt) / (d || 1));
  s.x = Math.max(24, Math.min(616, s.x + (target.x - s.x) * move));
  s.y = Math.max(60, Math.min(452, s.y + (target.y - s.y) * move));
  if ((s.fire -= dt) <= 0) {
    s.fire = 0.17;
    for (let i = 0; i < s.power; i++) s.shots.push({ x: s.x + (i - (s.power - 1) / 2) * 15, y: s.y - 26, vx: (i - (s.power - 1) / 2) * 34, vy: -560 });
  }
  while (s.queue.length && s.queue[0]!.at <= s.t) {
    const q = s.queue.shift()!;
    s.enemies.push(make(q.kind, Math.max(40, Math.min(600, q.x)), s.wave));
  }
  for (const list of [s.shots, s.bullets]) for (const b of list) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
  const shootAt = (e: Enemy, speed: number, turn = 0) => {
    const a = Math.atan2(s.y - e.y, s.x - e.x) + turn;
    s.bullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed });
  };
  for (const e of s.enemies) {
    e.t += dt;
    e.hit = Math.max(0, e.hit - dt);
    e.shoot -= dt;
    e.y += e.vy * dt;
    if (e.kind === 'puff') e.x += Math.sin(e.t * 2.4) * 80 * dt;
    if (e.kind === 'dart') e.x += Math.max(-60, Math.min(60, s.x - e.x)) * dt;
    if (e.kind === 'spin') {
      if (e.y > 130) e.vy = e.t > 9 ? 90 : 0;
      if (e.shoot <= 0 && e.y > 0) {
        e.shoot = 1.9;
        shootAt(e, 150);
      }
    }
    if (e.kind === 'boss') {
      if (e.y > 110) e.vy = 0;
      e.x = 320 + Math.sin(e.t * 0.8) * 200;
      if (e.shoot <= 0 && !e.vy) {
        e.shoot = 1.1;
        for (const turn of [-0.45, -0.15, 0.15, 0.45]) shootAt(e, 155, turn);
      }
    }
    for (const b of s.shots) {
      if (b.y < -20 || Math.hypot(b.x - e.x, b.y - e.y) > sizes[e.kind] + 6) continue;
      b.y = -99;
      e.hp--;
      e.hit = 0.08;
    }
    if (e.hp <= 0) {
      const points = { puff: 10, dart: 15, spin: 30, boss: 300 }[e.kind];
      s.score += points;
      s.downed++;
      events.push({ type: e.kind === 'boss' ? 'boss' : 'down', x: e.x, y: e.y, points });
      if (e.kind === 'boss' || random() < 0.17) for (let i = 0; i < (e.kind === 'boss' ? 3 : 1); i++) s.stars.push({ x: e.x + (i - 1) * 30 * Number(e.kind === 'boss'), y: e.y });
    }
  }
  const hurt = !s.safe && (s.bullets.some((b) => Math.hypot(b.x - s.x, b.y - s.y) < 18) || s.enemies.some((e) => e.hp > 0 && Math.hypot(e.x - s.x, e.y - s.y) < sizes[e.kind] + 11));
  if (hurt) {
    s.hearts--;
    s.safe = 2;
    s.power = Math.max(1, s.power - 1);
    s.bullets = [];
    events.push({ type: 'hurt', x: s.x, y: s.y, points: 0 });
  }
  for (const q of s.stars) {
    q.y += 100 * dt;
    if (Math.hypot(q.x - s.x, q.y - s.y) > 36) continue;
    q.y = 999;
    s.score += 20;
    if (s.power < 4) s.power++;
    events.push({ type: 'star', x: s.x, y: s.y, points: 20 });
  }
  s.shots = s.shots.filter((b) => b.y > -20);
  s.bullets = s.bullets.filter((b) => b.y < 500 && b.y > -20 && b.x > -20 && b.x < 660);
  s.enemies = s.enemies.filter((e) => e.hp > 0 && e.y < 530);
  s.stars = s.stars.filter((q) => q.y < 510);
  if (!s.queue.length && !s.enemies.length) {
    s.wave++;
    s.t = -1;
    s.queue = waveOf(s.wave, random);
    if (s.wave % 5 === 1) s.hearts = Math.min(5, s.hearts + 1);
    events.push({ type: 'wave', x: 320, y: 200, points: 0 });
  }
  return events;
};
