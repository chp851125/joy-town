import { describe, expect, it } from 'vitest';
import { beats, bosses, counter, HEART, heroes, turned } from '../src/games/flavor-tower/heroes';
import * as t from '../src/games/flavor-tower/logic';
import { seeded } from '../src/game-kit/random';
import { median, rounds, stats } from './helpers/player';

const board = (rows: string[]) => rows.flatMap((x) => [...x].map((k) => ({ kind: Number(k), plus: false, hidden: false, drop: 0 })));
/** 普通玩家：拿一顆珠子走十幾步，挑幾條路裡最好的那條，沒有真的算到最佳解 */
const move = (s: t.State, el: number, random: () => number, tries: number) => {
  const rate = (groups: t.Group[]) => groups.reduce((a, g) => a + (g.kind === el || s.enemies.some((e) => e.need === g.kind && e.traits.includes('need') && !e.open) ? 3 : g.kind === HEART ? (s.hp < s.max * 0.6 ? 3 : 1.2) : 1), 0);
  let best = { v: -1, orbs: s.orbs };
  for (let i = 0; i < tries; i++) {
    const orbs = [...s.orbs];
    let at = Math.floor(random() * 30);
    let v = 0;
    for (let k = 0; k < 16; k++) {
      const near = Array.from({ length: 30 }, (_, c) => c).filter((c) => t.isNear(at, c));
      const options = near.map((c) => {
        const next = [...orbs];
        [next[at], next[c]] = [next[c]!, next[at]!];
        return { c, v: rate(t.findGroups(next)) + random() * 1.2 };
      });
      const go = options.reduce((a, b) => (b.v > a.v ? b : a));
      [orbs[at], orbs[go.c]] = [orbs[go.c]!, orbs[at]!];
      at = go.c;
      v = rate(t.findGroups(orbs));
      if (v > best.v) best = { v, orbs: [...orbs] };
    }
  }
  s.orbs = best.orbs;
};
const turn = (s: t.State, el: number, random: () => number, tries: number) => {
  if (t.isBoss(s.floor)) s.team.forEach((h, i) => (h.role !== 2 || s.hp < s.max * 0.5) && !(h.role === 3 && s.enemies.some((e) => e.need === turned(h.el) && !e.open)) && t.cast(s, i));
  else s.team.forEach((h, i) => h.role === 2 && s.hp < s.max * 0.4 && t.cast(s, i));
  if (t.isDown(s)) return 0;
  move(s, el, random, tries);
  for (let g = t.clear(s, random); g.length; g = t.clear(s, random)) t.fall(s, g.flatMap((x) => x.cells), random);
  const count = t.combos(s);
  t.attack(s);
  if (!t.isDown(s)) t.enemyTurn(s, random);
  else s.cool = s.cool.map((x) => Math.max(0, x - 1));
  s.groups = [];
  s.bonus = 0;
  s.boost = false;
  return count;
};
/** 打一段五層，回傳打到第幾層倒下（過了就是 5）、花幾回合 */
const part = (from: number, el: number, random: () => number, tries = 3) => {
  const s = t.create(random, t.auto(el, from), from);
  let turns = 0;
  let count = 0;
  while (s.hp > 0 && turns < 150) {
    count += turn(s, el, random, tries);
    turns++;
    if (!t.isDown(s)) continue;
    if (t.isBoss(s.floor)) return { pass: true, turns, combo: count / turns };
    t.climb(s, random);
  }
  return { pass: false, turns, combo: count / turns };
};

describe('百味塔', () => {
  it('二十五隻角色、每種口味五隻，二十個頭目', () => {
    expect(heroes).toHaveLength(25);
    expect(new Set(heroes.map((x) => x.name)).size).toBe(25);
    expect(bosses).toHaveLength(t.TOP / t.PART);
    for (let el = 0; el < 5; el++) expect(beats(counter(el), el)).toBe(true);
  });
  it('橫、直連三顆才會消，連在一起的算一組', () => {
    const g = t.findGroups(board(['000123', '012345', '043210', '123454', '234523']));
    expect(g).toHaveLength(1);
    expect(g[0]!.count).toBe(5);
    expect(t.findGroups(board(['001234', '112345', '223450', '334501', '445012']))).toHaveLength(0);
  });
  it('頭尾兩個隊長技都算', () => {
    const s = t.create(seeded(1), t.auto(0, 1), 1);
    s.groups = [{ kind: 0, count: 3, plus: 0, cells: [] }];
    expect(t.multiplier(s, 0)).toBeCloseTo(6.25);
    expect(t.multiplier(s, 1)).toBe(1);
  });
  it('主動技：心換成口味珠、要等冷卻', () => {
    const s = t.create(seeded(1), t.auto(0, 1), 1);
    expect(t.cast(s, 1)).toBeUndefined();
    s.cool[1] = 0;
    s.orbs[0]!.kind = HEART;
    expect(t.cast(s, 1)).toBeDefined();
    expect(s.orbs.some((o) => o.kind === HEART)).toBe(false);
    expect(s.cool[1]).toBe(7);
  });
  it('自動組隊會帶破防的角色，換位置不會重複', () => {
    const team = t.auto(0, 35);
    expect(team.members.map((x) => heroes[x]!.el)).toContain(3);
    const moved = t.place(team, 0, team.members[2]!);
    expect(new Set(moved.members).size).toBe(5);
    expect(t.isTeam(moved)).toBe(true);
    expect(t.isTeam({ members: [1, 1, 2, 3, 4], friend: 0 })).toBe(false);
  });
  it('普通玩家用自動組隊，每一段多試幾次都過得了', () => {
    for (let from = 1; from <= t.TOP; from += t.PART) {
      let pass = 0;
      const turns: number[] = [];
      let combo = 0;
      rounds(6, (random) => {
        const r = part(from, t.advice(from), random);
        pass += Number(r.pass);
        combo += r.combo / 8;
        turns.push(r.turns);
        return r.turns;
      });
      stats(`${from}-${from + 4} 過關 ${pass}/6 平均連消 ${combo.toFixed(1)} 回合`, turns.sort((a, b) => a - b));
      expect(pass, `第 ${from} 層起`).toBeGreaterThanOrEqual(from < 30 ? 5 : 1);
      expect(median(turns)).toBeLessThan(32);
    }
  }, 30000);
});
