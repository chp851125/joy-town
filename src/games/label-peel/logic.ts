import type { Cue, Spot } from '../../game-kit/quick';
import type { TrayRules } from '../../game-kit/tray';

/** 撕標籤：從翹起來的角慢慢拉，拉太快會破。吹風機先加熱會比較好撕。 */
export interface Job { name: string; x: number; y: number; w: number; h: number; sticky: number; color: string }
export const jobs: Job[] = [
  { name: '果醬罐', x: 130, y: 170, w: 220, h: 150, sticky: 0.8, color: '#ffb3c8' }, { name: '蘋果', x: 170, y: 190, w: 140, h: 100, sticky: 0.9, color: '#fff1a8' },
  { name: '新盤子', x: 150, y: 180, w: 180, h: 110, sticky: 1.1, color: '#fffdf8' }, { name: '筆電', x: 120, y: 190, w: 240, h: 90, sticky: 1.2, color: '#a8dcf7' },
  { name: '醬油瓶', x: 150, y: 170, w: 180, h: 180, sticky: 1.35, color: '#ff9f7a' }, { name: '特價便當', x: 110, y: 190, w: 260, h: 110, sticky: 1.5, color: '#ffe27a' },
];
export interface State { score: number; over: boolean; job: number; peeled: number; tight: number; grab: Spot | undefined; heat: number; tool: number; torn: number; bits: { x: number; y: number }[]; rest: number; clean: number; tick: number }
const deal = (job: number) => ({ job, peeled: 0, tight: 0, grab: undefined, heat: 0, torn: 0, bits: [], rest: 0, tick: 0 });
/** 每秒最多可以撕多寬 */
export const limit = (s: State) => (150 / jobs[s.job]!.sticky) * (1 + s.heat * 0.9);
/** 翹起來的角現在在哪裡：撕開的部分反折過去 */
export const corner = (s: State) => { const j = jobs[s.job]!; return { x: j.x + Math.min(j.w, s.peeled) + Math.min(s.peeled, 90) + 12, y: j.y + j.h / 2 }; };
export const rules: TrayRules<State> = {
  create: () => ({ score: 0, over: false, tool: 0, clean: 0, ...deal(0) }),
  choose(s, tool) {
    s.tool = tool;
    s.grab = undefined;
    return [];
  },
  down(s, at) {
    const c = corner(s);
    if (s.rest > 0 || s.tool || Math.abs(at.x - c.x) > 58 || Math.abs(at.y - c.y) > jobs[s.job]!.h / 2 + 24) return [];
    s.grab = at;
    return [['tap']];
  },
  up(s) {
    s.grab = undefined;
    return [];
  },
  step(s, dt, _random, hand): Cue[] {
    const j = jobs[s.job]!;
    if (s.rest > 0) {
      if ((s.rest -= dt) > 0) return [];
      if (s.job + 1 >= jobs.length) s.over = true;
      else Object.assign(s, deal(s.job + 1));
      return [];
    }
    s.heat = Math.max(0, s.heat - dt * 0.05);
    if (s.tool) {
      if (hand.hold && hand.x > j.x - 20 && hand.x < j.x + j.w + 20 && hand.y > j.y - 20 && hand.y < j.y + j.h + 20) s.heat = Math.min(1, s.heat + dt * 0.5);
      return [];
    }
    if (!s.grab || !hand.hold) {
      s.tight = Math.max(0, s.tight - dt * 1.8);
      return [];
    }
    /* 標籤反折，手移動兩步才撕開一步 */
    const pull = Math.max(0, (hand.x - s.grab.x) / 2);
    s.grab = { x: Math.min(s.grab.x + pull * 2, hand.x), y: s.grab.y };
    if (hand.x < s.grab.x) s.grab.x = hand.x;
    const v = pull / dt;
    s.tight = Math.max(0, Math.min(1, s.tight + (v - limit(s)) * (v > limit(s) ? 0.012 : 0.008) * dt * 1.6));
    s.peeled += pull;
    s.tick += pull;
    const out: Cue[] = [];
    if (s.tight >= 1) {
      s.torn++;
      s.bits.push({ x: j.x + Math.min(j.w - 24, s.peeled), y: j.y + 26 + ((s.torn * 47) % Math.max(20, j.h - 50)) });
      Object.assign(s, { tight: 0, grab: undefined });
      return [['bad', '撕破了', j.x + s.peeled, j.y - 20]];
    }
    if (s.tick > 14) {
      s.tick = 0;
      out.push(['tap']);
    }
    if (s.peeled < j.w) return out;
    const won = Math.max(20, 100 - s.torn * 25);
    s.score += won;
    if (!s.torn) s.clean++;
    Object.assign(s, { rest: 1.7, grab: undefined });
    return [[s.torn ? 'good' : 'great', s.torn ? `留了一點 +${won}` : '完整一張！+100', 240, 130]];
  },
};
