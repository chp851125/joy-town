import type { Cue } from '../../game-kit/quick';
import type { TrayRules } from '../../game-kit/tray';
import type { Random } from '../../game-kit/random';

/** 吃比自己小的、躲比自己大的。長大到一個程度，鏡頭會拉遠，換一批更大的鄰居。 */
export interface Fish { x: number; y: number; vx: number; r: number; kind: number; wave: number }
export interface Extra { x: number; y: number; kind: 'jelly' | 'shrimp'; vy: number; t: number }
export interface State {
  score: number; over: boolean; x: number; y: number; r: number; face: 1 | -1; stage: number; fish: Fish[]; extras: Extra[]; hearts: number; safe: number; time: number; spawn: number; bonus: number; eaten: number; zoom: number; won: boolean; chew: number; chain: number; chainTime: number; stun: number;
}
export const stages = ['小水窪', '池塘', '湖', '近海', '大海'];
export const [SMALL, BIG] = [15, 44];
/** 判定比外表小一點，擦到邊不算 */
export const touch = (a: { x: number; y: number }, b: { x: number; y: number }, r: number) => Math.hypot((a.x - b.x) * 0.8, a.y - b.y) < r;
export const edible = (s: State, f: Fish) => f.r < s.r * 0.94;
const newFish = (s: State, random: Random): Fish => {
  const left = random() < 0.5;
  /* 一半是吃得下的，越後面大魚越多 */
  const small = random() < 0.7 - s.stage * 0.035;
  const r = small ? Math.max(7, s.r * (0.38 + random() * 0.48)) : s.r * (1.12 + random() * (0.55 + s.stage * 0.1));
  return { x: left ? -r * 2 : 480 + r * 2, y: 40 + random() * 400, vx: (left ? 1 : -1) * (38 + random() * (42 + s.stage * 14)), r: Math.min(92, r), kind: Math.floor(random() * 5), wave: random() * 6 };
};
export const rules: TrayRules<State> = {
  create: () => ({ score: 0, over: false, x: 240, y: 240, r: SMALL, face: 1, stage: 0, fish: [], extras: [], hearts: 3, safe: 2, time: 0, spawn: 0, bonus: 6, eaten: 0, zoom: 0, won: false, chew: 0, chain: 0, chainTime: 0, stun: 0 }),
  step(s, dt, random, hand) {
    const cues: Cue[] = [];
    s.time += dt;
    s.safe = Math.max(0, s.safe - dt);
    s.chew = Math.max(0, s.chew - dt);
    s.stun = Math.max(0, s.stun - dt);
    s.zoom = Math.max(0, s.zoom - dt);
    if ((s.chainTime -= dt) <= 0) s.chain = 0;
    const speed = 250 * (s.stun > 0 ? 0.25 : 1);
    let [dx, dy] = hand.keys || hand.tilt ? [hand.keys * 100, hand.tilt * 100] : [hand.x - s.x, hand.y - s.y];
    const d = Math.hypot(dx, dy);
    if (d > 4) {
      const k = (Math.min(speed, d * 6) * dt) / d;
      (dx *= k), (dy *= k);
      s.x = Math.max(s.r, Math.min(480 - s.r, s.x + dx));
      s.y = Math.max(s.r, Math.min(470 - s.r, s.y + dy));
      if (Math.abs(dx) > 0.4) s.face = dx > 0 ? 1 : -1;
    }
    if ((s.spawn -= dt) <= 0 && s.fish.length < 17) {
      s.spawn = 0.42 + random() * 0.35;
      s.fish.push(newFish(s, random));
      /* 至少要有兩條吃得下的 */
      if (s.fish.filter((f) => edible(s, f)).length < 2) s.fish.push({ ...newFish(s, random), r: s.r * 0.6 });
    }
    if ((s.bonus -= dt) <= 0) {
      s.bonus = 7 + random() * 6;
      const kind = random() < 0.4 + s.stage * 0.06 ? 'jelly' : 'shrimp';
      s.extras.push({ x: 50 + random() * 380, y: kind === 'jelly' ? 510 : -20, kind, vy: kind === 'jelly' ? -42 : 58, t: 0 });
    }
    for (const e of s.extras) {
      e.t += dt;
      e.y += e.vy * dt;
      e.x += Math.sin(e.t * 2) * 26 * dt;
      if (!touch(s, e, s.r * 0.8 + 13)) continue;
      if (e.kind === 'shrimp') {
        s.score += 25;
        s.r += 1.4;
        cues.push(['great', '金蝦 +25', e.x, e.y]);
      } else if (s.stun <= 0) {
        s.stun = 1.3;
        cues.push(['bad', '麻麻的', e.x, e.y]);
      } else continue;
      e.y = 9999;
    }
    s.extras = s.extras.filter((e) => e.y > -60 && e.y < 540);
    for (const f of s.fish) {
      f.x += f.vx * dt;
      f.y += Math.sin(s.time * 1.6 + f.wave) * 14 * dt;
      if (edible(s, f)) {
        if (!touch(s, f, s.r * 0.85 + f.r * 0.5)) continue;
        f.r = 0;
        s.eaten++;
        s.chain++;
        s.chainTime = 1.6;
        s.chew = 0.2;
        const won = 5 + s.stage * 3 + Math.min(10, s.chain - 1);
        s.score += won;
        s.r += 0.95 - s.stage * 0.04;
        cues.push(['pop', s.chain > 2 ? `連吃 ${s.chain}` : `+${won}`, f.x, f.y]);
      } else if (s.safe <= 0 && f.r > s.r * 1.04 && touch(s, f, s.r * 0.52 + f.r * 0.58)) {
        s.hearts--;
        s.safe = 2;
        s.chain = 0;
        cues.push(['bad', '被咬了', s.x, s.y]);
        if (s.hearts <= 0) {
          s.over = true;
          return cues;
        }
      }
    }
    s.fish = s.fish.filter((f) => f.r > 0 && f.x > -f.r * 3 && f.x < 480 + f.r * 3);
    if (s.r < BIG) return cues;
    s.score += 100;
    if (s.stage + 1 >= stages.length) {
      s.won = true;
      s.over = true;
      return [...cues, ['great', '海裡最大', s.x, s.y]];
    }
    /* 鏡頭拉遠：大家一起變小 */
    const k = SMALL / s.r;
    s.stage++;
    s.r = SMALL;
    s.fish = s.fish.map((f) => ({ ...f, r: f.r * k })).filter((f) => f.r > 6);
    s.safe = 2.5;
    s.zoom = 0.6;
    return [...cues, ['great', `游進${stages[s.stage]!}`, 240, 160]];
  },
};
