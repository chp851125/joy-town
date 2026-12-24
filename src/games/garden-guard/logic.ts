import type { Cue, Spot } from '../../game-kit/quick';
import type { TrayRules } from '../../game-kit/tray';
import { shuffle, type Random } from '../../game-kit/random';

/** 菜園守衛戰：倉鼠會自己攻擊，玩家只管走位和挑升級。撐過五分鐘、打倒大甲蟲就贏。 */
export const [LAST, CAP, HEALTH] = [300, 80, 100];
export interface Bug extends Spot { kind: number; hp: number; hit: number; id: number; slow: number }
export interface Shot extends Spot { vx: number; vy: number; life: number; power: number; pierce: number; done: number[] }
export interface Boom extends Spot { t: number; r: number; power: number }
export interface Gem extends Spot { worth: number; pull: boolean }
export const bugs = [
  { name: '蚜蟲', hp: 9, speed: 52, hurt: 7, r: 11, gem: 1 },
  { name: '毛毛蟲', hp: 26, speed: 40, hurt: 10, r: 15, gem: 2 },
  { name: '蚊子', hp: 14, speed: 98, hurt: 7, r: 11, gem: 2 },
  { name: '蝸牛', hp: 95, speed: 27, hurt: 15, r: 19, gem: 5 },
  { name: '大甲蟲', hp: 1500, speed: 46, hurt: 26, r: 46, gem: 40 },
];
export const skills = [
  { id: 'seed', name: '瓜子飛彈', text: '射最近的蟲', max: 6 },
  { id: 'carrot', name: '迴旋蘿蔔', text: '繞著自己轉', max: 5 },
  { id: 'water', name: '灑水圈', text: '身邊的蟲變慢扣血', max: 5 },
  { id: 'pumpkin', name: '南瓜炸彈', text: '丟進蟲堆裡爆炸', max: 5 },
  { id: 'shoes', name: '小布鞋', text: '走路變快', max: 4 },
  { id: 'magnet', name: '大口袋', text: '遠遠就撿得到', max: 4 },
  { id: 'apron', name: '厚圍裙', text: '受傷變少', max: 4 },
  { id: 'snack', name: '點心時間', text: '馬上回復四成體力', max: 99 },
] as const;
export type Skill = (typeof skills)[number]['id'];
export interface State {
  score: number; over: boolean; won: boolean; time: number; x: number; y: number; vx: number; vy: number; face: 1 | -1; hp: number; hurt: number; bugs: Bug[]; shots: Shot[]; booms: Boom[]; gems: Gem[]; level: number; exp: number; kills: number; have: Record<Skill, number>; picks: number[]; spawn: number; fire: number; bomb: number; wet: number; nextId: number; bosses: number;
}
export const need = (level: number) => 5 + level * 4 + Math.floor(level * level * 0.45);
/** 升級選單上三張卡片的位置 */
export const cardAt = (i: number) => ({ x: 14 + i * 153, y: 150, w: 146, h: 200 });
export const carrots = (s: State) => Array.from({ length: s.have.carrot ? s.have.carrot + 1 : 0 }, (_, i, all = s.have.carrot + 1) => {
  const a = s.time * 2.7 + (i / all) * Math.PI * 2;
  return { x: s.x + Math.cos(a) * (62 + s.have.carrot * 5), y: s.y + Math.sin(a) * (62 + s.have.carrot * 5), a };
});
export const wetRange = (s: State) => (s.have.water ? 62 + s.have.water * 13 : 0);
const addBug = (s: State, kind: number, random: Random) => {
  const a = random() * Math.PI * 2;
  const tough = 1 + s.time / 210;
  s.bugs.push({ x: s.x + Math.cos(a) * 370, y: s.y + Math.sin(a) * 370, kind, hp: bugs[kind]!.hp * (kind === 4 ? 0.3 + s.bosses * 0.4 : tough), hit: 0, id: s.nextId++, slow: 0 });
};
const choices = (s: State, random: Random) => {
  const open = skills.map((_, i) => i).filter((i) => i < 7 && s.have[skills[i]!.id] < skills[i]!.max);
  const list = shuffle(open, random).slice(0, 3);
  /* 體力不夠或沒得升的時候會出現點心 */
  if (list.length < 3 || s.hp < 45) list[Math.min(2, list.length)] = 7;
  return list;
};
const strike = (s: State, b: Bug, power: number, cues: Cue[], random: Random) => {
  b.hp -= power;
  b.hit = 0.12;
  if (b.hp > 0) return;
  s.kills++;
  s.score += bugs[b.kind]!.gem * 2;
  const count = b.kind === 4 ? 12 : 1;
  for (let i = 0; i < count; i++) s.gems.push({ x: b.x + (count > 1 ? (random() - 0.5) * 90 : 0), y: b.y + (count > 1 ? (random() - 0.5) * 90 : 0), worth: bugs[b.kind]!.gem / count, pull: false });
  if (b.kind === 4) cues.push(['great', '打倒大甲蟲！', 240, 150]);
};
export const rules: TrayRules<State> = {
  create: () => ({ score: 0, over: false, won: false, time: 0, x: 0, y: 0, vx: 0, vy: 0, face: 1, hp: HEALTH, hurt: 0, bugs: [], shots: [], booms: [], gems: [], level: 1, exp: 0, kills: 0, have: { seed: 1, carrot: 0, water: 0, pumpkin: 0, shoes: 0, magnet: 0, apron: 0, snack: 0 }, picks: [], spawn: 0, fire: 0, bomb: 2, wet: 0, nextId: 0, bosses: 0 }),
  choose(s, i) {
    const skill = skills[s.picks[i] ?? -1];
    if (!skill) return [];
    s.picks = [];
    s.have[skill.id]++;
    if (skill.id === 'snack') s.hp = Math.min(HEALTH, s.hp + HEALTH * 0.4);
    return [['good']];
  },
  down(s, at, random) {
    const i = s.picks.findIndex((_, n) => { const c = cardAt(n); return at.x > c.x && at.x < c.x + c.w && at.y > c.y && at.y < c.y + c.h; });
    return i < 0 ? [] : rules.choose!(s, i, random);
  },
  step(s, dt, random, hand) {
    /* 挑升級的時候時間停住 */
    if (s.picks.length) return [];
    const cues: Cue[] = [];
    s.time += dt;
    s.hurt = Math.max(0, s.hurt - dt);
    const speed = 118 * (1 + s.have.shoes * 0.13);
    let [mx, my] = hand.keys || hand.tilt ? [hand.keys, hand.tilt] as number[] : hand.hold && Math.hypot(hand.x - 240, hand.y - 240) > 14 ? [hand.x - 240, hand.y - 240] : [0, 0];
    const m = Math.hypot(mx!, my!);
    if (m) (mx! /= m), (my! /= m);
    Object.assign(s, { vx: mx! * speed, vy: my! * speed });
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    if (Math.abs(s.vx) > 5) s.face = s.vx > 0 ? 1 : -1;
    /* 蟲越來越多，也越來越兇 */
    if ((s.spawn -= dt) <= 0) {
      s.spawn = Math.max(0.2, 0.95 - s.time * 0.0031);
      const minute = s.time / 60;
      const roll = random();
      if (s.bugs.length < CAP) addBug(s, minute > 2 && roll < 0.1 ? 3 : minute > 1.2 && roll < 0.28 ? 2 : minute > 0.5 && roll < 0.55 ? 1 : 0, random);
    }
    if (s.bosses < 1 && s.time > LAST / 2) s.bosses++, addBug(s, 4, random), cues.push(['bad', '大甲蟲來了', 240, 110]);
    if (s.bosses < 2 && s.time > LAST) s.bosses++, addBug(s, 4, random), cues.push(['bad', '最後的大甲蟲！', 240, 110]);
    const spin = carrots(s);
    const wet = wetRange(s);
    const splash = wet > 0 && (s.wet -= dt) <= 0;
    if (splash) s.wet = 0.5;
    for (const b of s.bugs) {
      const kind = bugs[b.kind]!;
      b.hit = Math.max(0, b.hit - dt);
      b.slow = Math.max(0, b.slow - dt);
      const [dx, dy] = [s.x - b.x, s.y - b.y];
      const d = Math.hypot(dx, dy) || 1;
      /* 最後的大甲蟲會越追越快，不能一直繞圈躲 */
      const rage = b.kind === 4 && s.time > LAST ? (s.time - LAST) * 0.9 : 0;
      const v = (kind.speed + rage) * (b.slow > 0 ? (b.kind === 4 ? 0.85 : 0.6) : 1) * (b.hit > 0 && b.kind < 3 ? -0.4 : 1);
      b.x += (dx / d) * v * dt;
      b.y += (dy / d) * v * dt;
      /* 走太遠的繞回前面來 */
      if (d > 460) Object.assign(b, { x: s.x + dx * 0.78, y: s.y + dy * 0.78 });
      if (d < kind.r + 13 && s.hurt <= 0) {
        s.hp -= kind.hurt * (1 - s.have.apron * 0.14);
        s.hurt = 0.55;
        cues.push(['bad']);
      }
      if (splash && d < wet + kind.r) (b.slow = 0.7), strike(s, b, 1.5 + s.have.water * 2, cues, random);
      if (b.hit <= 0 && spin.some((c) => Math.hypot(c.x - b.x, c.y - b.y) < kind.r + 13)) strike(s, b, 5 + s.have.carrot * 3.5, cues, random);
    }
    /* 蟲之間互相推開一點，不要全部疊在一起 */
    for (let i = 0; i < s.bugs.length; i++) {
      const [a, b] = [s.bugs[i]!, s.bugs[(i * 7 + Math.floor(s.time * 60)) % s.bugs.length]!];
      const [dx, dy] = [a.x - b.x, a.y - b.y];
      const d = Math.hypot(dx, dy);
      const gap = (bugs[a.kind]!.r + bugs[b.kind]!.r) * 0.9;
      if (d > 0 && d < gap && a.kind < 4) (a.x += (dx / d) * (gap - d) * 0.4), (a.y += (dy / d) * (gap - d) * 0.4);
    }
    if ((s.fire -= dt) <= 0) {
      const near = s.bugs.map((b) => ({ b, d: Math.hypot(b.x - s.x, b.y - s.y) })).filter((q) => q.d < 270).sort((a, b) => a.d - b.d);
      if (near.length) {
        s.fire = Math.max(0.24, 0.72 - s.have.seed * 0.06);
        const count = 1 + Math.floor(s.have.seed / 2);
        for (let i = 0; i < count; i++) {
          const to = near[i % near.length]!.b;
          const a = Math.atan2(to.y - s.y, to.x - s.x) + (i >= near.length ? 0.2 * i : 0);
          s.shots.push({ x: s.x, y: s.y, vx: Math.cos(a) * 330, vy: Math.sin(a) * 330, life: 1, power: 8 + s.have.seed * 2.4, pierce: s.have.seed >= 4 ? 2 : 1, done: [] });
        }
      }
    }
    for (const q of s.shots) {
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.life -= dt;
      for (const b of s.bugs) {
        if (q.pierce <= 0 || b.hp <= 0 || q.done.includes(b.id) || Math.hypot(b.x - q.x, b.y - q.y) > bugs[b.kind]!.r + 7) continue;
        q.pierce--;
        q.done.push(b.id);
        strike(s, b, q.power, cues, random);
      }
    }
    s.shots = s.shots.filter((q) => q.life > 0 && q.pierce > 0);
    if (s.have.pumpkin && (s.bomb -= dt) <= 0 && s.bugs.length) {
      s.bomb = 3.1 - s.have.pumpkin * 0.32;
      const seen = s.bugs.filter((b) => Math.hypot(b.x - s.x, b.y - s.y) < 230);
      const to = seen[Math.floor(random() * seen.length)];
      if (to) s.booms.push({ x: to.x, y: to.y, t: 0, r: 54 + s.have.pumpkin * 7, power: 16 + s.have.pumpkin * 9 });
    }
    for (const q of s.booms) {
      const before = q.t;
      q.t += dt;
      if (before < 0.5 && q.t >= 0.5) {
        for (const b of s.bugs) if (Math.hypot(b.x - q.x, b.y - q.y) < q.r + bugs[b.kind]!.r) strike(s, b, q.power, cues, random);
        cues.push(['pop']);
      }
    }
    s.booms = s.booms.filter((q) => q.t < 0.85);
    const bossGone = s.bosses >= 2 && !s.bugs.some((b) => b.kind === 4 && b.hp > 0);
    s.bugs = s.bugs.filter((b) => b.hp > 0);
    const range = 44 + s.have.magnet * 30;
    for (const g of s.gems) {
      const d = Math.hypot(s.x - g.x, s.y - g.y) || 1;
      if (d < range) g.pull = true;
      if (g.pull) (g.x += ((s.x - g.x) / d) * 330 * dt), (g.y += ((s.y - g.y) / d) * 330 * dt);
      if (d > 14) continue;
      s.exp += g.worth;
      s.score += g.worth;
      g.worth = 0;
    }
    s.gems = s.gems.filter((g) => g.worth > 0);
    if (s.gems.length > 160) s.gems.splice(0, s.gems.length - 160);
    if (s.hp <= 0 || bossGone) {
      s.over = true;
      s.won = s.hp > 0;
      s.score = Math.round(s.score + s.time + (s.won ? 500 : 0));
      return cues;
    }
    if (s.exp < need(s.level)) return cues.slice(0, 3);
    s.exp -= need(s.level);
    s.level++;
    s.picks = choices(s, random);
    return [...cues.slice(0, 2), ['great', '升級了', 240, 110]];
  },
};
