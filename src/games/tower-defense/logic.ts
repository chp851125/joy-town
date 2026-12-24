/** 守住點心桌。螞蟻沿著路走，蓋塔把牠們趕走。 */
export const C = 40;
export const [W, H] = [16, 10];
/** 路線的轉角，單位是格子。越後面的路越短，螞蟻越快走到。 */
const layouts = [
  { name: '野餐墊', corners: [[-1, 2], [4, 2], [4, 7], [9, 7], [9, 1], [13, 1], [13, 6], [16, 6]] },
  { name: '廚房地板', corners: [[-1, 8], [3, 8], [3, 1], [7, 1], [7, 5], [11, 5], [11, 8], [16, 8]] },
  { name: '後院', corners: [[-1, 4], [6, 4], [6, 1], [10, 1], [10, 7], [16, 7]] },
] as const;
export const maps = layouts.map(({ name, corners }) => {
  const road = new Set<number>();
  for (let i = 1; i < corners.length; i++) {
    let [x, y]: number[] = [...corners[i - 1]!];
    const [tx, ty] = corners[i]!;
    for (;;) {
      if (x! >= 0 && x! < W) road.add(y! * W + x!);
      if (x === tx && y === ty) break;
      x! += Math.sign(tx - x!);
      y! += Math.sign(ty - y!);
    }
  }
  return { name, road, path: corners.map(([x, y]) => ({ x: x * C + C / 2, y: y * C + C / 2 })) };
});
export const towers = [
  { name: '噴泡泡', cost: 50, range: 100, wait: 0.5, damage: 9, slow: 0, blast: 0, color: '#6fc9f5' },
  { name: '黏糖漿', cost: 70, range: 92, wait: 0.9, damage: 5, slow: 1.6, blast: 0, color: '#ffb35c' },
  { name: '丟年糕', cost: 110, range: 132, wait: 1.6, damage: 26, slow: 0, blast: 46, color: '#ff9fb8' },
  { name: '撒辣粉', cost: 90, range: 74, wait: 0.8, damage: 8, slow: 0, blast: 0, color: '#ff6f5a' },
  { name: '長吸管', cost: 130, range: 215, wait: 2, damage: 58, slow: 0, blast: 0, color: '#b98af0' },
] as const;
export const enemies = [
  { name: '小螞蟻', hp: 26, speed: 58, gold: 7, r: 10, armor: 0 },
  { name: '快螞蟻', hp: 20, speed: 104, gold: 8, r: 9, armor: 0 },
  { name: '大甲蟲', hp: 130, speed: 36, gold: 20, r: 16, armor: 0 },
  { name: '硬殼瓢蟲', hp: 60, speed: 46, gold: 14, r: 13, armor: 6 },
  { name: '螞蟻女王', hp: 900, speed: 26, gold: 120, r: 24, armor: 2 },
] as const;
export const WAVES = 12;
export interface Enemy { kind: number; hp: number; max: number; far: number; x: number; y: number; slow: number }
export interface Tower { kind: number; level: number; at: number; x: number; y: number; wait: number; angle: number; /** 剛撒完粉 */ puff: number }
export interface Shot { x: number; y: number; target: Enemy; tower: Tower }
/** 打中會扣多少：硬殼會擋掉一部分，單次傷害高的塔比較划算 */
export const hurt = (kind: number, damage: number) => Math.max(damage * 0.3, damage - enemies[kind]!.armor);
export interface State { map: number; gold: number; lives: number; wave: number; queue: number[]; spawn: number; enemies: Enemy[]; towers: Tower[]; shots: Shot[]; score: number; rest: number }
export const create = (map = 0): State => ({ map, gold: 130, lives: 10, wave: 0, queue: [], spawn: 0, enemies: [], towers: [], shots: [], score: 0, rest: 0 });
export const waveOf = (n: number) => [
  ...Array<number>(5 + n * 2).fill(0),
  ...Array<number>(n > 2 ? n : 0).fill(1),
  ...Array<number>(n > 3 ? Math.floor(n / 2) : 0).fill(2),
  ...Array<number>(n > 5 ? n - 4 : 0).fill(3),
  ...Array<number>(n === 8 || n === 12 ? n / 4 - 1 : 0).fill(4),
];
export const isIdle = (s: State) => !s.queue.length && !s.enemies.length;
export const nextWave = (s: State) => {
  if (!isIdle(s) || s.wave >= WAVES || s.lives <= 0) return false;
  s.wave++;
  s.queue = waveOf(s.wave);
  s.spawn = 0;
  return true;
};
export const upgradeCost = (t: Tower) => Math.round(towers[t.kind]!.cost * (0.7 + t.level * 0.5));
export const power = (t: Tower) => towers[t.kind]!.damage * (1 + (t.level - 1) * 0.75);
export const rangeOf = (t: Tower) => towers[t.kind]!.range * (1 + (t.level - 1) * 0.1);
export const canBuild = (s: State, at: number) => at >= 0 && at < W * H && !maps[s.map]!.road.has(at) && !s.towers.some((t) => t.at === at);
export const build = (s: State, kind: number, at: number) => {
  const { cost } = towers[kind]!;
  if (!canBuild(s, at) || s.gold < cost) return false;
  s.gold -= cost;
  s.towers.push({ kind, level: 1, at, x: (at % W) * C + C / 2, y: Math.floor(at / W) * C + C / 2, wait: 0, angle: 0, puff: 0 });
  return true;
};
export const upgrade = (s: State, t: Tower) => {
  if (t.level >= 3 || s.gold < upgradeCost(t)) return false;
  s.gold -= upgradeCost(t);
  t.level++;
  return true;
};
export const sellPrice = (t: Tower) => Math.round(towers[t.kind]!.cost * 0.6 * t.level);
export const sell = (s: State, t: Tower) => {
  s.gold += sellPrice(t);
  s.towers.splice(s.towers.indexOf(t), 1);
};
const locate = (map: number, far: number) => {
  const { path } = maps[map]!;
  for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1]!, path[i]!];
    const d = Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
    if (far <= d) return { x: a.x + ((b.x - a.x) * far) / d, y: a.y + ((b.y - a.y) * far) / d };
    far -= d;
  }
  return undefined;
};
export type Event = { type: 'leak' | 'kill' | 'clear' | 'shot'; x: number; y: number; points: number };
const strike = (s: State, e: Enemy, tower: Tower, events: Event[]) => {
  if (e.hp <= 0) return;
  const { slow } = towers[tower.kind]!;
  e.hp -= hurt(e.kind, power(tower));
  if (slow) e.slow = slow + tower.level * 0.3;
  const i = s.enemies.indexOf(e);
  if (e.hp > 0 || i < 0) return;
  s.enemies.splice(i, 1);
  const { gold } = enemies[e.kind]!;
  s.gold += gold;
  s.score += gold;
  events.push({ type: 'kill', x: e.x, y: e.y, points: gold });
};
export const step = (s: State, dt: number): Event[] => {
  const events: Event[] = [];
  const busy = !isIdle(s);
  if (s.queue.length && (s.spawn -= dt) <= 0) {
    const kind = s.queue.shift()!;
    const hp = enemies[kind]!.hp * (1 + (s.wave - 1) * 0.2);
    s.enemies.push({ kind, hp, max: hp, far: 0, ...locate(s.map, 0)!, slow: 0 });
    s.spawn = kind === 1 ? 0.45 : 0.8;
  }
  for (const e of [...s.enemies]) {
    e.slow = Math.max(0, e.slow - dt);
    e.far += enemies[e.kind]!.speed * (e.slow ? 0.5 : 1) * dt;
    const at = locate(s.map, e.far);
    if (at) Object.assign(e, at);
    else {
      s.enemies.splice(s.enemies.indexOf(e), 1);
      s.lives -= [1, 1, 2, 1, 5][e.kind]!;
      events.push({ type: 'leak', x: 600, y: e.y, points: 0 });
    }
  }
  for (const t of s.towers) {
    t.wait -= dt;
    t.puff = Math.max(0, t.puff - dt);
    /* 打走最前面的那隻 */
    const target = s.enemies.filter((e) => Math.hypot(e.x - t.x, e.y - t.y) < rangeOf(t)).sort((a, b) => b.far - a.far)[0];
    if (!target) continue;
    t.angle = Math.atan2(target.y - t.y, target.x - t.x);
    if (t.wait > 0) continue;
    t.wait = towers[t.kind]!.wait;
    if (t.kind === 3) {
      /* 辣粉撒一圈，範圍內全部都打得到 */
      t.puff = 0.3;
      for (const e of s.enemies.filter((x) => Math.hypot(x.x - t.x, x.y - t.y) < rangeOf(t))) strike(s, e, t, events);
      continue;
    }
    s.shots.push({ x: t.x, y: t.y, target, tower: t });
    events.push({ type: 'shot', x: t.x, y: t.y, points: 0 });
  }
  for (const shot of [...s.shots]) {
    const { target, tower } = shot;
    const d = Math.hypot(target.x - shot.x, target.y - shot.y);
    if (d > 420 * dt + 6) {
      shot.x += ((target.x - shot.x) / d) * 420 * dt;
      shot.y += ((target.y - shot.y) / d) * 420 * dt;
      continue;
    }
    s.shots.splice(s.shots.indexOf(shot), 1);
    const kind = towers[tower.kind]!;
    for (const e of kind.blast ? s.enemies.filter((x) => Math.hypot(x.x - target.x, x.y - target.y) < kind.blast) : [target]) {
      strike(s, e, tower, events);
    }
  }
  if (busy && isIdle(s) && s.lives > 0) {
    s.gold += 25 + s.wave * 6;
    s.score += s.wave * 20;
    events.push({ type: 'clear', x: 320, y: 200, points: 25 + s.wave * 6 });
  }
  return events;
};
export const isWon = (s: State) => s.wave >= WAVES && isIdle(s) && s.lives > 0;
