import type { Random } from '../../game-kit/random';
import { beats, bosses, COMBO, counter, HEART, heroes, turned, type Hero, type Trait } from './heroes';

/** 轉珠爬塔。拖著一顆珠子到處走，放開後三顆以上連成一線就會消掉。 */
export const [W, H, TOP, PART] = [6, 5, 100, 5];
export interface Orb { kind: number; plus: boolean; hidden: boolean; drop: number }
export interface Enemy { name: string; look: number; el: number; hp: number; max: number; atk: number; wait: number; every: number; traits: Trait[]; need: number; open: boolean; size: 'small' | 'mini' | 'big' }
export interface Team { members: number[]; friend: number }
export interface Group { kind: number; count: number; plus: number; cells: number[] }
export interface State {
  floor: number; team: Hero[]; cool: number[]; hp: number; max: number;
  orbs: Orb[]; enemies: Enemy[]; target: number;
  groups: Group[]; bonus: number; turn: number;
  /** 技能還剩幾回合：減傷、讓特性失效、中毒、多給時間 */
  guard: number; calm: number; poison: number; slow: number; boost: boolean;
}
export type Event =
  | { type: 'hit'; who: number; enemy: number; amount: number; el: number; weak: boolean }
  | { type: 'heal'; amount: number }
  | { type: 'hurt'; enemy: number; amount: number }
  | { type: 'say'; text: string };

const orb = (random: Random, drop = 0): Orb => ({ kind: Math.floor(random() * 6), plus: false, hidden: false, drop });
export const isBoss = (floor: number) => floor % PART === 0;
/** 這一段（五層）的頭目 */
export const bossOf = (floor: number) => bosses[Math.ceil(floor / PART) - 1]!;
const crowd = [['小老鼠', 0], ['小烏鴉', 2], ['小松鼠', 4], ['小刺蝟', 6], ['小臭鼬', 7]] as const;
/** 越高層血越厚、打越痛。隊伍不會變強，所以長得很慢。 */
const power = (floor: number) => 1 + (floor - 1) * 0.013;
export const enemiesOf = (floor: number, random: Random): Enemy[] => {
  const p = power(floor);
  if (isBoss(floor)) {
    const { name, look, el, traits, need } = bossOf(floor);
    const big = floor % 10 === 0;
    const hp = Math.round((big ? 24000 : 14000) * p);
    return [{ name, look, el, hp, max: hp, atk: Math.round((big ? 330 : 310) * (0.35 + p * 0.65)), wait: 3, every: 2, traits, need, open: false, size: big ? 'big' : 'mini' }];
  }
  const count = Math.min(3, 1 + Math.floor(random() * 2.2) + Number(floor % PART > 2));
  return Array.from({ length: count }, () => {
    const [name, look] = crowd[Math.floor(random() * crowd.length)]!;
    const hp = Math.round((5200 * p * (0.85 + random() * 0.3)) / (0.5 + count * 0.5));
    const every = 2 + Math.floor(random() * 2);
    return { name, look, el: Math.floor(random() * 5), hp, max: hp, atk: Math.round((every * 120 * (0.35 + p * 0.65)) / (0.6 + count * 0.4)), wait: 1 + Math.floor(random() * every), every, traits: [], need: 0, open: false, size: 'small' };
  });
};

/** 找出要消掉的珠子：橫或直連三顆以上，連在一起的同色算一組 */
export const findGroups = (orbs: Orb[]): Group[] => {
  const hit = new Set<number>();
  const line = (cells: number[]) => {
    for (let i = 0; i + 2 < cells.length; i++) {
      const three = cells.slice(i, i + 3);
      if (three.every((c) => orbs[c]!.kind === orbs[three[0]!]!.kind)) for (const c of three) hit.add(c);
    }
  };
  for (let y = 0; y < H; y++) line(Array.from({ length: W }, (_, x) => y * W + x));
  for (let x = 0; x < W; x++) line(Array.from({ length: H }, (_, y) => y * W + x));
  const groups: Group[] = [];
  const seen = new Set<number>();
  for (const start of hit) {
    if (seen.has(start)) continue;
    const { kind } = orbs[start]!;
    const cells = [start];
    seen.add(start);
    for (let i = 0; i < cells.length; i++) {
      const c = cells[i]!;
      const x = c % W;
      for (const next of [x ? c - 1 : -1, x < W - 1 ? c + 1 : -1, c - W, c + W])
        if (hit.has(next) && !seen.has(next) && orbs[next]!.kind === kind) {
          seen.add(next);
          cells.push(next);
        }
    }
    groups.push({ kind, count: cells.length, plus: cells.filter((c) => orbs[c]!.plus).length, cells });
  }
  return groups;
};
const freshBoard = (random: Random) => {
  const orbs = Array.from({ length: W * H }, () => orb(random));
  for (let g = findGroups(orbs); g.length; g = findGroups(orbs)) for (const c of g.flatMap((x) => x.cells)) orbs[c] = orb(random);
  return orbs;
};

const has = (s: State, role: number) => leaders(s).filter((x) => x.role === role).length;
/** 頭尾兩位都是隊長 */
export const leaders = (s: { team: Hero[] }) => [s.team[0]!, s.team[5]!];
export const create = (random: Random, team: Team, floor: number): State => {
  const list = [...team.members, team.friend].map((id) => heroes[id]!);
  const s: State = { floor, team: list, cool: list.map((x) => Math.ceil(x.cool / 2)), hp: 0, max: 0, orbs: freshBoard(random), enemies: enemiesOf(floor, random), target: -1, groups: [], bonus: 0, turn: 0, guard: 0, calm: 0, poison: 0, slow: 0, boost: false };
  s.max = Math.round(list.reduce((a, x) => a + x.hp, 0) * 1.4 ** has(s, 2));
  s.hp = s.max;
  return s;
};
const traitOn = (s: State, t: Trait) => s.calm <= 0 && s.enemies.some((e) => e.hp > 0 && e.traits.includes(t));
/** 這回合可以轉幾秒 */
export const seconds = (s: State) => 7 + (s.slow > 0 ? 4 : 0) - (traitOn(s, 'rush') ? 2 : 0);
export const swap = (s: State, a: number, b: number) => {
  [s.orbs[a], s.orbs[b]] = [s.orbs[b]!, s.orbs[a]!];
};
/** 珠子可以斜著走 */
export const isNear = (a: number, b: number) => a !== b && Math.abs((a % W) - (b % W)) < 2 && Math.abs(Math.floor(a / W) - Math.floor(b / W)) < 2;

/** 放開後一組一組消；回傳這一波消掉的組，沒有就是空的 */
export const clear = (s: State, random: Random) => {
  const groups = findGroups(s.orbs);
  s.groups.push(...groups);
  for (const leader of leaders(s)) if (leader.role === 1) for (const _ of groups) if (random() < 0.3) s.bonus++;
  return groups;
};
export const fall = (s: State, gone: number[], random: Random) => {
  const out = new Set(gone);
  for (let x = 0; x < W; x++) {
    const keep: Orb[] = [];
    let empty = 0;
    for (let y = H - 1; y >= 0; y--) {
      const c = y * W + x;
      if (out.has(c)) empty++;
      else {
        s.orbs[c]!.drop = empty;
        keep.push(s.orbs[c]!);
      }
    }
    for (let i = 0; i < empty; i++) keep.push(orb(random, empty));
    keep.forEach((o, i) => (s.orbs[(H - 1 - i) * W + x] = o));
  }
};
export const combos = (s: State) => s.groups.length + s.bonus;
const weight = (g: Group) => (1 + (g.count - 3) * 0.25) * (1 + g.plus * 0.12);
/** 兩個隊長技乘起來 */
export const multiplier = (s: State, el: number) => {
  const kinds = new Set(s.groups.map((g) => g.kind).filter((x) => x !== HEART));
  const heart = s.groups.some((g) => g.kind === HEART);
  return leaders(s).reduce((m, x) => {
    if (x.role === 3) return m * (kinds.size > 2 ? 2.8 : 1);
    if (x.el !== el) return m;
    return m * [2.5, 2.2, 1.9, 1, heart ? 2.8 : 1.6][x.role]!;
  }, s.boost ? 1.4 : 1);
};
const alive = (s: State) => s.enemies.map((e, i) => ({ e, i })).filter((x) => x.e.hp > 0);
/** 消完以後隊伍一起出手 */
export const attack = (s: State): Event[] => {
  const events: Event[] = [];
  const chain = 1 + (combos(s) - 1) * 0.25;
  const kinds = new Set(s.groups.map((g) => g.kind).filter((x) => x !== HEART)).size;
  const hearts = s.groups.filter((g) => g.kind === HEART).reduce((a, g) => a + weight(g), 0);
  if (hearts) {
    const amount = Math.min(s.max - s.hp, Math.round(s.team.reduce((a, x) => a + x.heal, 0) * hearts * chain));
    s.hp += amount;
    events.push({ type: 'heal', amount });
  }
  const start = s.enemies.map((e) => e.hp);
  s.team.forEach((hero, who) => {
    const mine = s.groups.filter((g) => g.kind === hero.el);
    if (!mine.length) return;
    const base = hero.atk * mine.reduce((a, g) => a + weight(g), 0) * chain * multiplier(s, hero.el);
    const all = mine.some((g) => g.count > 4);
    const living = alive(s);
    const chosen = living.find((x) => x.i === s.target) ?? living.find((x) => beats(hero.el, x.e.el)) ?? living[0];
    for (const { e, i } of all ? living : chosen ? [chosen] : []) {
      const weak = beats(hero.el, e.el);
      let amount = base * (weak ? 1.5 : beats(e.el, hero.el) ? 0.6 : 1);
      if (s.calm <= 0) {
        if (e.traits.includes('need') && !e.open) {
          if (hero.el !== e.need) amount = 0;
          else {
            e.open = true;
            events.push({ type: 'say', text: '破防了！' });
          }
        }
        if (e.traits.includes('combo') && combos(s) < COMBO) amount *= 0.1;
        if (e.traits.includes('mix') && kinds < 3) amount *= 0.5;
        if (e.traits.includes('thick')) amount = Math.max(1, amount - 500);
      }
      amount = Math.round(amount);
      e.hp = Math.max(0, e.hp - amount);
      if (!e.hp && s.calm <= 0 && e.traits.includes('guts') && start[i]! > e.max / 2) e.hp = 1;
      events.push({ type: 'hit', who, enemy: i, amount, el: hero.el, weak });
    }
  });
  return events;
};
/** 換敵人。回傳敵人做了什麼，也順便算回合數。 */
export const enemyTurn = (s: State, random: Random): Event[] => {
  const events: Event[] = [];
  s.turn++;
  if (s.poison > 0) for (const { e, i } of alive(s)) {
    const amount = Math.round(Math.min(e.hp, 800 + e.max * 0.06));
    e.hp -= amount;
    events.push({ type: 'hit', who: -1, enemy: i, amount, el: 2, weak: false });
  }
  if (s.turn % 2 === 0 && traitOn(s, 'hide')) {
    for (let i = 0; i < 6; i++) s.orbs[Math.floor(random() * W * H)]!.hidden = true;
    events.push({ type: 'say', text: '珠子被蓋起來了' });
  }
  for (const { e, i } of alive(s)) {
    if (--e.wait > 0) continue;
    e.wait = e.every;
    const angry = s.calm <= 0 && e.traits.includes('rage') && e.hp < e.max * 0.3;
    const amount = Math.round(e.atk * (angry ? 1.5 : 1) * (s.guard > 0 ? 0.5 : 1));
    s.hp = Math.max(0, s.hp - amount);
    events.push({ type: 'hurt', enemy: i, amount });
  }
  for (const key of ['guard', 'calm', 'poison', 'slow'] as const) s[key] = Math.max(0, s[key] - 1);
  s.cool = s.cool.map((x) => Math.max(0, x - 1));
  s.groups = [];
  s.bonus = 0;
  s.boost = false;
  return events;
};
export const isDown = (s: State) => s.enemies.every((e) => e.hp <= 0);
/** 用主動技。沒準備好就回傳 undefined。 */
export const cast = (s: State, who: number): Event[] | undefined => {
  const hero = s.team[who];
  if (!hero || s.cool[who]! > 0) return undefined;
  s.cool[who] = hero.cool;
  const { el, role } = hero;
  const events: Event[] = [{ type: 'say', text: `${hero.name}：${hero.skill}` }];
  const change = (from: number) => s.orbs.forEach((o) => o.kind === from && (o.kind = el));
  if (role === 0) {
    s.orbs.forEach((o) => o.kind === el && (o.plus = true));
    s.boost = true;
  }
  if (role === 1) change(HEART);
  if (role === 2) {
    const amount = Math.min(s.max - s.hp, Math.round(s.max * 0.4));
    s.hp += amount;
    s.guard = 2;
    events.push({ type: 'heal', amount });
  }
  if (role === 3) change(turned(el));
  if (role === 4) {
    if (el === 0) for (const { e, i } of alive(s)) {
      const amount = Math.min(e.hp, 6000);
      e.hp -= amount;
      events.push({ type: 'hit', who, enemy: i, amount, el, weak: false });
    }
    if (el === 1) for (const { e } of alive(s)) e.wait += 2;
    if (el === 2) s.poison = 4;
    if (el === 3) s.calm = 3;
    if (el === 4) s.slow = 2;
  }
  return events;
};
/** 往上一層：血量補一些，技能冷卻接著算 */
export const climb = (s: State, random: Random) => {
  s.floor++;
  s.enemies = enemiesOf(s.floor, random);
  s.target = -1;
  s.hp = Math.min(s.max, Math.round(s.hp + s.max * (isBoss(s.floor) ? 0.5 : 0.25)));
};

/** 自動組隊：同一種口味五隻加同口味的隊長；頭目要特定口味才會受傷時，換一隻進來 */
export const auto = (el: number, floor: number): Team => {
  const members = [0, 1, 3, 4, 2].map((role) => el * 5 + role);
  const boss = bossOf(floor);
  if (boss.traits.includes('need') && boss.need !== el) members[4] = boss.need * 5;
  return { members, friend: el * 5 };
};
export const advice = (floor: number) => counter(bossOf(floor).el);
/** 把角色放進第 slot 格；已經在隊上就互換位置。第 6 格的隊長可以跟隊員重複。 */
export const place = (team: Team, slot: number, id: number): Team => {
  if (slot === 5) return { ...team, friend: id };
  const members = [...team.members];
  const old = members.indexOf(id);
  if (old >= 0) members[old] = members[slot]!;
  members[slot] = id;
  return { ...team, members };
};
export const isTeam = (x: unknown): x is Team => {
  const t = x as Team | undefined;
  const ok = (id: unknown) => Number.isInteger(id) && heroes[id as number] !== undefined;
  return Boolean(t && Array.isArray(t.members) && t.members.length === 5 && new Set(t.members).size === 5 && t.members.every(ok) && ok(t.friend));
};
