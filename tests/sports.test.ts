import { describe, expect, it } from 'vitest';
import * as sports from '../src/games/kongkong-sports/logic';
import * as wall from '../src/games/wall-toss/logic';
import * as knock from '../src/games/cake-knock/logic';
import { seeded } from '../src/game-kit/random';
import { median, play, shake } from './helpers/player';

describe('空空運動會', () => {
  const player = (random: () => number, skill: number) => {
    let next = 0;
    let key = '';
    let act: (() => void) | undefined;
    const cap = 0.03 + (1 - skill) * 0.1;
    return (s: sports.State, input: { hold: boolean }, time: number) => {
      input.hold = false;
      if (s.phase !== 'play') return;
      const later = (id: string, delay: number, f: () => void) => {
        if (key === id) return;
        [key, next, act] = [id, time + Math.max(0.05, delay + shake(random, 0.08)), f];
      };
      if (s.event === 0 && s.turn && s.pause <= 0) later(`f${s.turn}`, 0.75, () => void sports.press(s, random() < skill ? sports.orders[s.ask]!.want : -1, random));
      if (s.event === 1) later(`r${s.me}`, 0.2, () => void sports.press(s, random() < cap ? s.last : s.last === 1 ? -1 : 1, random));
      if (s.event === 2) {
        const b = s.blocks.find((q) => q.at > s.me + 0.005 && q.at < s.me + 0.035);
        if (b) later(`b${b.at}`, 0.05, () => void sports.press(s, random() < skill ? (b.high ? 1 : -1) : 0, random));
      }
      if (s.event === 3 && s.turn && s.pause <= 0) later(`h${s.turn}`, 0.8, () => void sports.digit(s, ((s.hint + 1) % 3) + 1));
      if (s.event === 4) {
        const on = s.lit.find((x) => !x.trap);
        if (on) later(`t${on.tile}${Math.round(s.time + on.left)}`, 0.5, () => void sports.press(s, 0, random, { x: sports.tiles[on.tile]!.x + 40, y: sports.tiles[on.tile]!.y + 40 }));
      }
      if (s.event === 5 && s.air <= 0) {
        if (!s.charge) sports.press(s, 0, random);
        input.hold = true;
        const need = (sports.bars[s.bar]! - 88) / 80;
        const id = `j${s.bar}${s.tries}`;
        if (key !== id) [key, next, act] = [id, 0, undefined];
        const t = (s.charge / 0.85) % 2;
        if (t < 1 && t > Math.min(0.97, need + 0.09) + shake(random, 0.09)) sports.release(s);
      }
      if (act && time >= next) {
        act();
        act = undefined;
      }
    };
  };
  it('普通玩家大多會贏，但不是每項都贏', () => {
    const list = play('空空運動會', sports, 400, (random) => player(random, 0.88));
    expect(median(list)).toBeGreaterThan(330);
    expect(median(list)).toBeLessThan(600);
  });
  it('什麼都不做也會玩完，而且會輸', () => {
    const list = play('運動會不動', sports, 400, () => () => {});
    expect(median(list)).toBeLessThan(300);
  });
});

describe('隔牆丟西瓜', () => {
  it('不管風多大，都有打得到的力氣', () => {
    for (let wind = -8; wind <= 8; wind++) for (const who of [0, 1] as const) expect(Math.abs(wall.landing(who, wall.aim(who, wind), wind) - wall.X[who ? 0 : 1])).toBeLessThan(30);
  });
  it('普通玩家打得贏第一位，全部打贏要一點本事', () => {
    const foes: number[] = [];
    const list = play('隔牆丟西瓜', wall, 600, (random) => {
      let want = -1;
      return (s, input) => {
        input.hold = false;
        if (s.turn || s.melon || s.wait > 0) return void (want = -1);
        if (want < 0) {
          want = Math.max(0.1, Math.min(0.97, wall.aim(0, s.wind) + shake(random, 0.15)));
          if (s.hp[0] < 65) wall.useItem(s, 2);
          wall.useItem(s, 0);
          wall.useItem(s, 1);
          wall.press(s, 0, random);
        }
        input.hold = true;
        if (s.power >= want) wall.release(s);
      };
    }, (s) => (foes.push(s.foe), s.score));
    expect(median(list)).toBeGreaterThan(250);
    expect(foes.filter((x) => x > 0).length).toBeGreaterThan(10);
  });
});

describe('敲年糕塔', () => {
  it('同一層不會兩邊都有刺，而且敲得下去', () => {
    const s = knock.create(seeded(1));
    for (let i = 0; i < 300; i++) knock.press(s, s.layers[0]!.thorn === 1 ? -1 : 1, seeded(i));
    expect(s.over).toBe(false);
    expect(s.combo).toBeGreaterThan(200);
  });
  it('普通玩家敲得到幾十層以上', () => {
    const list = play('敲年糕塔', knock, 300, (random) => {
      let next = 0.4;
      return (s, _, time) => {
        if (time < next) return;
        next = time + 0.24 + random() * 0.1;
        const { thorn } = s.layers[0]!;
        knock.press(s, thorn && random() < 0.985 ? (-thorn as 1 | -1) : 1, random);
      };
    });
    expect(median(list)).toBeGreaterThan(40);
    expect(median(list)).toBeLessThan(400);
  });
});
