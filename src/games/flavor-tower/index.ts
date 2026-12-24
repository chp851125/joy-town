import type { Layout } from '../../game-kit/arrange';
import { O } from '../../art/draw';
import { cellAt } from '../../game-kit/grid';
import { clamp, effects, inside, pen, wrap, type Button, type Rect } from '../../game-kit/pen';
import type { CreateGame } from '../../game-kit/types';
import { progress } from '../../lib/store';
import { hats, heads, thieves } from './art';
import { flavors, heroes, roles, traitText } from './heroes';
import * as rules from './logic';
import { paintOrb, tints } from './orbs';

const { W, H, PART, TOP } = rules;
const [C, BX, BY] = [50, 170, 226];
const card = (i: number): Rect => ({ x: 8 + i * 105, y: 150, w: 99, h: 52 });
const mid = (c: number) => [BX + (c % W) * C + C / 2, BY + Math.floor(c / W) * C + C / 2] as const;
/* 組隊畫面 */
const pickCell = (id: number): Rect => ({ x: 16 + (id % 5) * 58, y: 190 + Math.floor(id / 5) * 56, w: 54, h: 52 });
const slot = (i: number): Rect => ({ x: 16 + i * 102 + (i === 5 ? 6 : 0), y: 92, w: 92, h: 84 });
const autos = flavors.map((f, i): Button => ({ id: f, label: f, x: 324 + i * 61, y: 374, w: 55, h: 36 }));
const go: Button = { id: 'go', label: '出發！', x: 324, y: 420, w: 299, h: 50 };
const less: Button = { id: 'less', label: '◀', x: 16, y: 20, w: 40, h: 48 };
const more: Button = { id: 'more', label: '▶', x: 196, y: 20, w: 40, h: 48 };
/** 手機直拿的戰鬥畫面：上面戰鬥、中間轉珠盤、下面兩側 */
const battle: Layout = [[0, 0, 640, 222], [164, 220, 312, 260], [[0, 226, 164, 254], [476, 226, 164, 254]]];
const use: Button = { id: 'use', label: '使用', x: 488, y: 432, w: 136, h: 40 };

const create: CreateGame = async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const [food, thief] = await Promise.all([Promise.all(heads.map((x) => kit.sprite(x, 32, 1.4))), Promise.all(thieves.map((x) => kit.sprite(x, 78, 0.9)))]);
  const [chef, crown] = [await kit.sprite(hats.mini, 46, 1), await kit.sprite(hats.big, 46, 1)];

  let open = 1;
  let from = 1;
  let team = rules.auto(rules.advice(1), 1);
  let chosen = 0;
  let info = team.members[0]!;
  let s = rules.create(Math.random, team, 1);
  let phase: 'team' | 'aim' | 'drag' | 'pop' | 'fall' | 'strike' | 'enemy' | 'next' | 'lost' = 'team';
  let wait = 0;
  let clock = 0;
  let hold = -1;
  let moved = false;
  let left = 0;
  let finger = { x: 0, y: 0 };
  let queue: rules.Group[] = [];
  let gone = new Set<number>();
  let count = 0;
  let look = 0;
  let shown = { hp: 0, enemies: [0] };
  let bump: number[] = [];
  let events: rules.Event[] = [];

  const save = () => progress.set('flavor-tower', { open, team });
  const load = () => {
    const x = progress.get('flavor-tower') as { open?: unknown; team?: unknown } | undefined;
    if (Number.isInteger(x?.open)) open = clamp(x!.open as number, 1, TOP - PART + 1);
    if (rules.isTeam(x?.team)) team = x.team;
  };
  const seat = (i: number) => {
    const n = s.enemies.length;
    return [320 + (i - (n - 1) / 2) * 190, 62] as const;
  };
  const hud = () => kit.hud(phase === 'team' ? open - 1 : s.floor - 1, phase === 'team' ? '挑五隻隊員，再選一位隊長' : `第 ${s.floor}／${TOP} 層　血量 ${s.hp}／${s.max}`);
  const toTeam = () => {
    phase = 'team';
    chosen = 0;
    info = team.members[0]!;
    hud();
  };
  const depart = () => {
    s = rules.create(Math.random, team, from);
    phase = 'aim';
    look = 0;
    shown = { hp: s.hp, enemies: s.enemies.map((e) => e.hp) };
    bump = [];
    save();
    kit.sound('good');
    fx.say(320, 110, `第 ${s.floor} 層`);
    hud();
  };
  const play = (list: rules.Event[]) => {
    const rows: Record<number, number> = {};
    for (const e of list) {
      if (e.type === 'hit') {
        const [x, y] = seat(e.enemy);
        const row = (rows[e.enemy] = (rows[e.enemy] ?? -1) + 1);
        fx.say(x + ((row % 3) - 1) * 52, y - 12 + Math.floor(row / 3) * 26, String(e.amount), e.weak ? '#e0304a' : '#5b3a48');
        fx.pop(x, y, tints[e.el]!, 5);
        bump[e.enemy] = 0.3;
      } else if (e.type === 'heal') e.amount && fx.say(110, 196, `+${e.amount}`, '#2f9e5b');
      else if (e.type === 'hurt') {
        fx.say(530, 196, `-${e.amount}`, '#e0304a');
        bump[e.enemy] = -0.3;
      } else fx.say(320, 226, e.text);
    }
  };
  const release = () => {
    if (phase !== 'drag') return;
    hold = -1;
    if (!moved) return void (phase = 'aim');
    count = 0;
    pop();
  };
  const pop = () => {
    queue = rules.clear(s, Math.random);
    gone = new Set();
    if (queue.length) {
      phase = 'pop';
      wait = 0.12;
    } else {
      if (s.bonus) fx.say(320, 330, `多算 ${s.bonus} 組！`, '#c2410c');
      events = rules.attack(s);
      phase = 'strike';
      wait = s.bonus ? 0.6 : 0.3;
    }
  };
  const floorDone = () => {
    kit.sound('great');
    if (!rules.isBoss(s.floor)) {
      rules.climb(s, Math.random);
      shown.enemies = s.enemies.map((e) => e.hp);
      phase = 'aim';
      fx.say(320, 110, `第 ${s.floor} 層`);
      return;
    }
    if (s.floor >= TOP) return kit.end(TOP, '登上塔頂了', '一百層的點心都追回來了。百味大王說下次會先問過再吃。');
    from = s.floor + 1;
    open = Math.max(open, from);
    save();
    fx.say(320, 250, '過關！進度存好了');
    toTeam();
  };
  const cast = (who: number) => {
    if (phase !== 'aim') return;
    const list = rules.cast(s, who);
    if (!list) return kit.sound('bad');
    kit.sound('great');
    play(list);
    if (rules.isDown(s)) {
      phase = 'next';
      wait = 0.7;
    }
    hud();
  };
  const near = (n: number, to: number, speed: number, dt: number) => (Math.abs(to - n) < 1 ? to : n + (to - n) * Math.min(1, dt * speed));

  return {
    phone: () => (phase === 'team' ? undefined : battle),
    start() {
      load();
      from = open;
      fx.clear();
      toTeam();
    },
    update(dt) {
      clock += dt;
      fx.update(dt);
      if (phase === 'team') return;
      shown.hp = near(shown.hp, s.hp, 8, dt);
      shown.enemies = s.enemies.map((e, i) => near(shown.enemies[i] ?? e.hp, e.hp, 8, dt));
      bump = bump.map((x) => (x > 0 ? Math.max(0, x - dt) : Math.min(0, x + dt)));
      for (const o of s.orbs) o.drop = Math.max(0, o.drop - dt * 13);
      wait -= dt;
      if (phase === 'drag') {
        if (moved && (left -= dt) <= 0) release();
      } else if (phase === 'pop' && wait <= 0) {
        const group = queue.shift();
        if (group) {
          count++;
          for (const c of group.cells) {
            gone.add(c);
            fx.pop(...mid(c), tints[group.kind]!, 4);
          }
          fx.say(...mid(group.cells[Math.floor(group.cells.length / 2)]!), `連消 ${count}`);
          kit.sound(count > 4 ? 'great' : 'good');
          wait = 0.26;
        } else {
          rules.fall(s, [...gone], Math.random);
          gone = new Set();
          phase = 'fall';
        }
      } else if (phase === 'fall' && s.orbs.every((o) => !o.drop)) pop();
      else if (phase === 'strike' && wait <= 0) {
        if (events.length) {
          play(events);
          kit.sound('pop');
          events = [];
          wait = 0.75;
        } else if (rules.isDown(s)) {
          rules.enemyTurn(s, Math.random);
          phase = 'next';
          wait = 0.4;
        } else {
          const list = rules.enemyTurn(s, Math.random);
          play(list);
          if (list.some((e) => e.type === 'hurt')) kit.sound('bad');
          phase = 'enemy';
          wait = list.length ? 0.6 : 0.15;
        }
        hud();
      } else if (phase === 'enemy' && wait <= 0) {
        if (s.hp <= 0) {
          phase = 'lost';
          wait = 0.8;
          kit.sound('bad');
        } else if (rules.isDown(s)) {
          phase = 'next';
          wait = 0.4;
        } else phase = 'aim';
      } else if (phase === 'next' && wait <= 0) floorDone();
      else if (phase === 'lost' && wait <= 0) kit.end(s.floor - 1, '隊伍吃撐了', `打到第 ${s.floor} 層。下次從第 ${from} 層再出發，也可以換換隊員。`);
      if (phase !== 'lost') hud();
    },
    draw() {
      if (phase === 'team') {
        drawTeam();
        return fx.draw();
      }
      p.bg('#8f86c9');
      for (let i = 0; i < 18; i++) p.box((i % 6) * 112 - 30 + (Math.floor(i / 6) % 2) * 50, Math.floor(i / 6) * 46 + 6, 92, 34, 8, '#9d95d4', 0);
      p.box(-10, 118, 660, 34, 0, '#e0a468', 3);
      s.enemies.forEach((e, i) => {
        const [x, y] = seat(i);
        const hp = shown.enemies[i] ?? 0;
        if (e.hp <= 0 && hp <= 1) return;
        const b = bump[i] ?? 0;
        const scale = e.size === 'big' ? 0.86 : e.size === 'mini' ? 0.78 : 0.7;
        if (s.target === i) p.oval(x, 116, 58, 9, '#ffd23f');
        kit.ctx.globalAlpha = e.hp > 0 ? 1 : 0.4;
        thief[e.look]!(x + (b > 0 ? Math.sin(clock * 60) * 5 : 0), y + 6 + (b < 0 ? 14 : Math.sin(clock * 2 + i) * 2), scale);
        if (e.size !== 'small') (e.size === 'big' ? crown : chef)(x, y - 26 * scale, 0.7);
        kit.ctx.globalAlpha = 1;
        const w = e.size === 'small' ? 120 : 210;
        p.box(x - w / 2, 120, w, 13, 6, '#fff', 2.5);
        const inner = (w - 4) * clamp(hp / e.max, 0, 1);
        if (inner > 3) p.box(x - w / 2 + 2, 122, inner, 9, 4, tints[e.el]!, 0);
        p.at(x - w / 2 - 6, 126, () => paintOrb(p, e.el), 0.42);
        p.text(e.name, x, 142, 14);
        p.box(x + 46, 6, 56, 24, 9, e.wait < 2 ? '#ff7f96' : '#fff', 2.5);
        p.text(`${e.wait} 回合`, x + 74, 19, 14, e.wait < 2 ? '#fff' : O);
      });
      s.team.forEach((hero, i) => {
        const b = card(i);
        const ready = !s.cool[i];
        p.box(b.x, b.y, b.w, b.h, 11, look === i ? '#ffe27a' : ready ? '#fff6d0' : '#fff', look === i ? 4 : 3);
        food[hero.id]!(b.x + 27, b.y + 27 - (ready && phase === 'aim' ? Math.abs(Math.sin(clock * 4 + i)) * 3 : 0), 0.78);
        p.ball(b.x + 88, b.y + 11, 5.5, tints[hero.el]!, 2);
        if (i === 0 || i === 5) p.text('隊長', b.x + 67, b.y + 13, 13, '#c2410c');
        p.box(b.x + 50, b.y + 25, 44, 21, 8, ready ? '#ffd23f' : '#e4dce0', 2);
        p.text(ready ? '技能' : `再 ${s.cool[i]}`, b.x + 72, b.y + 36, 13);
      });
      p.box(8, 206, 624, 15, 7, '#fff');
      const hp = 620 * clamp(shown.hp / s.max, 0, 1);
      if (hp > 6) p.box(10, 208, hp, 11, 5, shown.hp < s.max * 0.3 ? '#ff5d73' : '#ff8fa3', 0);
      p.text(`${Math.round(shown.hp)} / ${s.max}`, 320, 214, 13);
      /* 珠盤 */
      p.box(BX - 4, BY - 3, C * W + 8, C * H + 7, 12, '#6d5768');
      for (let i = 0; i < W * H; i++) if ((i + Math.floor(i / W)) % 2) p.box(BX + (i % W) * C, BY + Math.floor(i / W) * C, C, C, 8, '#7d6778', 0);
      kit.ctx.save();
      kit.ctx.beginPath();
      kit.ctx.rect(BX, BY, C * W, C * H);
      kit.ctx.clip();
      s.orbs.forEach((o, i) => {
        if (gone.has(i)) return;
        const [x, y] = mid(i);
        kit.ctx.globalAlpha = i === hold ? 0.35 : phase === 'aim' || phase === 'drag' || phase === 'pop' || phase === 'fall' ? 1 : 0.6;
        p.at(x, y - o.drop * C, () => paintOrb(p, o.kind, o.plus, o.hidden), 0.88);
      });
      kit.ctx.globalAlpha = 1;
      kit.ctx.restore();
      if (hold >= 0) p.at(clamp(finger.x, BX, BX + C * W), clamp(finger.y - 12, BY - 16, BY + C * H), () => paintOrb(p, s.orbs[hold]!.kind, s.orbs[hold]!.plus), 1.08);
      drawSides();
      fx.draw();
    },
    down(at) {
      finger = { x: at.x, y: at.y };
      if (phase === 'team') return tapTeam(at);
      if (phase !== 'aim') return;
      const c = cellAt(at, BX, BY, C, W, H);
      if (c >= 0) {
        hold = c;
        moved = false;
        left = rules.seconds(s);
        phase = 'drag';
        return kit.sound('tap');
      }
      const i = s.team.findIndex((_, n) => inside(card(n), at));
      if (i >= 0) {
        look = i;
        return kit.sound('tap');
      }
      if (inside(use, at, 4)) return cast(look);
      const e = at.y < 148 ? s.enemies.findIndex((x, n) => x.hp > 0 && Math.abs(at.x - seat(n)[0]) < 70) : -1;
      if (e >= 0) {
        s.target = s.target === e ? -1 : e;
        kit.sound('tap');
      }
    },
    move(at) {
      finger = { x: at.x, y: at.y };
      if (phase !== 'drag') return;
      const goal = [clamp(Math.floor((at.x - BX) / C), 0, W - 1), clamp(Math.floor((at.y - BY) / C), 0, H - 1)] as const;
      while (hold % W !== goal[0] || Math.floor(hold / W) !== goal[1]) {
        const next = hold + Math.sign(goal[0] - (hold % W)) + Math.sign(goal[1] - Math.floor(hold / W)) * W;
        rules.swap(s, hold, next);
        /* 被蓋住的珠子碰過就會翻開 */
        s.orbs[hold]!.hidden = s.orbs[next]!.hidden = false;
        hold = next;
        moved = true;
        kit.sound('tap');
      }
    },
    up: release,
    key(code) {
      const n = Number(/^Digit([1-6])$/.exec(code)?.[1] ?? 0);
      if (phase === 'team') {
        if (code !== 'Enter' && code !== 'Space') return false;
        depart();
      } else if (n) {
        if (look === n - 1) cast(look);
        else look = n - 1;
      } else return false;
      return true;
    },
  };

  function drawSides() {
    p.box(8, BY - 3, 152, 257, 14, '#fffdf8');
    p.text(`第 ${s.floor} 層`, 84, 244, 22);
    const boss = s.enemies.find((e) => e.size !== 'small');
    let y = 270;
    const say = (text: string, color = O, size = 15) => {
      for (const row of wrap(text, 9)) {
        p.text(row, 18, y, size, color, 'left');
        y += 19;
      }
      y += 4;
    };
    if (boss?.traits.length) for (const t of boss.traits) say(t === 'need' && boss.open ? '已經破防，隨便打' : traitText(t, boss.need), s.calm > 0 ? '#b8a8b0' : O);
    else say(boss ? '沒有特性，放心打' : `再 ${PART - (s.floor % PART)} 層遇到${rules.bossOf(s.floor).name}`);
    const on = [s.guard && `減傷 ${s.guard}`, s.calm && `特性失效 ${s.calm}`, s.poison && `苦味 ${s.poison}`, s.slow && `加時 ${s.slow}`].filter(Boolean) as string[];
    if (on.length) say(on.join('　').slice(0, 27), '#2f8f55', 14);
    /* 相剋 */
    [0, 2, 1, 0].forEach((k, i) => {
      p.at(30 + i * 36, 442, () => paintOrb(p, k), 0.42);
      if (i < 3) p.text('›', 48 + i * 36, 441, 18);
    });
    p.at(48, 464, () => paintOrb(p, 3), 0.42);
    p.text('互剋', 84, 465, 14);
    p.at(120, 464, () => paintOrb(p, 4), 0.42);
    p.box(480, BY - 3, 152, 257, 14, '#fffdf8');
    if (phase === 'drag' && moved) {
      p.text('剩下', 556, 262, 18, '#a07b8a');
      p.text(left.toFixed(1), 556, 304, 46, left < 2 ? '#e0304a' : O);
      p.box(496, 340, 120, 16, 8, '#e4dce0', 2);
      p.box(498, 342, 116 * clamp(left / rules.seconds(s), 0, 1), 12, 6, '#6cc46a', 0);
      return;
    }
    if (phase !== 'aim' && phase !== 'drag') {
      p.text('連消', 556, 268, 20, '#a07b8a');
      p.text(count + s.bonus, 556, 318, 56);
      if (count) p.text(`傷害 ×${(1 + (count + s.bonus - 1) * 0.25).toFixed(2)}`, 556, 364, 16);
      return;
    }
    const hero = s.team[look]!;
    p.text(hero.name, 556, 244, 20);
    p.text(`${flavors[hero.el]}・${roles[hero.role]}`, 556, 264, 14, '#a07b8a');
    y = 288;
    const put = (text: string, color = O) => {
      for (const row of wrap(text, 9)) {
        p.text(row, 490, y, 14.5, color, 'left');
        y += 18;
      }
    };
    put(hero.skill, '#c2410c');
    put(hero.text);
    if (look === 0 || look === 5) {
      y += 3;
      put(hero.lead, '#7d5aa6');
    }
    p.button({ ...use, label: s.cool[look] ? `再 ${s.cool[look]} 回合` : '使用技能' }, !s.cool[look], Boolean(s.cool[look]));
  }
  function drawTeam() {
    p.bg('#ffe3ec');
    p.box(8, 8, 624, 72, 16, '#fffdf8');
    p.button(less, false, from <= 1);
    p.button(more, false, from >= open);
    p.text(`${from}–${from + PART - 1} 層`, 126, 45, 24);
    const boss = rules.bossOf(from);
    thief[boss.look]!(280, 47, 0.42);
    p.at(316, 28, () => paintOrb(p, boss.el), 0.5);
    p.text(`${(from + PART - 1) % 10 ? '小頭目' : '大頭目'}　${boss.name}`, 334, 28, 18, O, 'left');
    const text = boss.traits.length ? boss.traits.map((t) => traitText(t, boss.need)).join('；') : '沒有特性，放心打';
    wrap(text, 23).slice(0, 3).forEach((row, i) => p.text(row, 308, 48 + i * 13, 12.5, '#7a5a6a', 'left'));
    [...team.members, team.friend].forEach((id, i) => {
      const b = slot(i);
      p.box(b.x, b.y, b.w, b.h, 14, chosen === i ? '#ffe27a' : '#fff', chosen === i ? 5 : 3);
      food[id]!(b.x + b.w / 2, b.y + 36, 1);
      p.ball(b.x + 13, b.y + 13, 6, tints[heroes[id]!.el]!, 2);
      p.text(heroes[id]!.name, b.x + b.w / 2, b.y + 72, 14);
      if (i === 0 || i === 5) {
        p.box(b.x + 46, b.y - 8, 44, 20, 8, '#ff7f96', 2.5);
        p.text('隊長', b.x + 68, b.y + 3, 13, '#fff');
      }
    });
    heroes.forEach((hero) => {
      const b = pickCell(hero.id);
      const inTeam = team.members.includes(hero.id);
      p.box(b.x, b.y, b.w, b.h, 10, info === hero.id ? '#ffe27a' : `${tints[hero.el]!}55`, info === hero.id ? 4 : 2);
      food[hero.id]!(b.x + 27, b.y + 27, 0.74);
      if (inTeam) p.ball(b.x + 47, b.y + 8, 6, '#6cc46a', 2);
    });
    const hero = heroes[info]!;
    p.box(324, 190, 299, 162, 16, '#fffdf8');
    food[info]!(360, 226, 0.95);
    p.text(hero.name, 398, 214, 20, O, 'left');
    p.text(`${flavors[hero.el]}・${roles[hero.role]}　攻 ${hero.atk}　血 ${hero.hp}　補 ${hero.heal}`, 398, 238, 13, '#a07b8a', 'left');
    p.text('隊長技', 338, 270, 13, '#7d5aa6', 'left');
    wrap(hero.lead, 15).forEach((row, i) => p.text(row, 386, 270 + i * 17, 14.5, O, 'left'));
    p.text('主動技', 338, 310, 13, '#c2410c', 'left');
    wrap(`${hero.text}（${hero.cool} 回合）`, 15).forEach((row, i) => p.text(row, 386, 306 + i * 16, 14, O, 'left'));
    const best = rules.advice(from);
    p.text(`自動組隊　推薦${flavors[best]}味`, 324, 363, 14, '#7a5a6a', 'left');
    autos.forEach((b, i) => {
      p.box(b.x, b.y, b.w, b.h, 12, tints[i]!, i === best ? 5 : 3);
      p.text(b.label, b.x + b.w / 2, b.y + 19, 19);
    });
    p.button(go, true);
  }
  function tapTeam(at: { x: number; y: number }) {
    if (inside(go, at)) return depart();
    const step = inside(less, at) ? -PART : inside(more, at) ? PART : 0;
    if (step) {
      if (from + step < 1 || from + step > open) return kit.sound('bad');
      from += step;
      return kit.sound('tap');
    }
    const quick = autos.findIndex((b) => inside(b, at));
    if (quick >= 0) {
      team = rules.auto(quick, from);
      info = team.members[0]!;
      chosen = 0;
      return kit.sound('good');
    }
    const i = [0, 1, 2, 3, 4, 5].findIndex((n) => inside(slot(n), at));
    if (i >= 0) {
      chosen = i;
      info = [...team.members, team.friend][i]!;
      return kit.sound('tap');
    }
    const id = heroes.findIndex((h) => inside(pickCell(h.id), at));
    if (id < 0) return;
    /* 第一下看說明，再點一下放進選好的格子 */
    if (info !== id) info = id;
    else {
      team = rules.place(team, chosen, id);
      chosen = (chosen + 1) % 6;
      return kit.sound('good');
    }
    kit.sound('tap');
  }
};
export default create;
