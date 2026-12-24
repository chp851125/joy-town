import type { Random } from './random';
import type { Pen } from './pen';
import type { Basic, Cue, Spot } from './quick';
import { blobs, FIELD, type Tool, type TrayLook, type TrayRules } from './tray';
import { cleaned, mask, rub, type Mask } from './wipe';

/**
 * 清潔、修理類的療癒遊戲：每位客人有幾個步驟，選對工具照順序做完就好，不會輸。
 * 每款只要列出步驟和畫出客人，動作的手感都在這裡。
 */
export interface ThingSpec { x: number; y: number; r?: number; a?: number; look?: number }
export type Step = { tool: number; say: string } & (
  | {
      /** rub 是擦掉，cover 是塗上去 */
      kind: 'rub' | 'cover';
      color: string; edge?: string; r: number;
      shape: (x: number, y: number) => boolean;
      /** 輪到這一步才看得到，例如要沖掉的泡沫 */
      late?: boolean;
      /** cover 塗完以後留著 */
      stay?: boolean;
    }
  | {
      /** pull 拖出來、hold 按住、tap 連點、turn 繞圈轉 */
      kind: 'pull' | 'hold' | 'tap' | 'turn';
      things: ThingSpec[];
      /** pull 是拖多遠，hold 是幾秒，tap 是幾下，turn 是幾圈 */
      need: number;
      late?: boolean;
      stay?: boolean;
    });
export interface Thing { x: number; y: number; r: number; a: number; look: number; done: number; dx: number; dy: number }
export type Live = Step & { mask?: Mask; full?: Uint8Array; items: Thing[] };
export interface Care extends Basic {
  client: number; clients: number; steps: Live[]; step: number; tool: number;
  spent: number; seconds: number; grab: number; angle: number; tick: number; rest: number; hint: number;
}
export interface Plan { tools: string[]; clients: { name: string; steps: (random: Random) => Step[] }[]; bye: string }

const live = (steps: Step[]): Live[] =>
  steps.map((step) => {
    if ('things' in step) return { ...step, items: step.things.map((x) => ({ x: x.x, y: x.y, r: x.r ?? 18, a: x.a ?? 0, look: x.look ?? 0, done: 0, dx: 0, dy: 0 })) };
    const m = mask(FIELD, FIELD, step.shape);
    return { ...step, mask: m, full: m.dirty.slice(), items: [] };
  });
export const stepDone = (x: Live) => (x.mask ? cleaned(x.mask) : x.items.filter((i) => i.done >= 1).length / x.items.length);

export const care = (plan: Plan): TrayRules<Care> => {
  const visit = (client: number, random: Random) => ({ client, steps: live(plan.clients[client]!.steps(random)), step: 0, spent: 0, grab: -1, rest: 0, hint: 0 });
  const near = (x: Live, at: Spot) => {
    let [best, far] = [-1, 1e9];
    x.items.forEach((i, n) => {
      const d = Math.hypot(at.x - i.x, at.y - i.y);
      if (i.done < 1 && d < i.r + 16 && d < far) [best, far] = [n, d];
    });
    return best;
  };
  const wrong = (s: Care): Cue[] => {
    if (s.hint > 0) return [];
    s.hint = 1.6;
    return [['bad', `先${s.steps[s.step]!.say}`, 240, 90]];
  };
  const finish = (s: Care, i: Thing): Cue[] => {
    i.done = 1;
    s.grab = -1;
    s.score += 2;
    return [['pop', undefined, i.x, i.y], ['good', undefined, i.x, i.y]];
  };
  return {
    create: (random) => ({ score: 0, over: false, clients: plan.clients.length, tool: 0, seconds: 0, angle: 0, tick: 0, ...visit(0, random) }),
    choose(s, tool) {
      s.tool = tool;
      s.grab = -1;
      return [];
    },
    down(s, at) {
      const now = s.steps[s.step];
      if (!now || s.rest > 0) return [];
      if (s.tool !== now.tool) return wrong(s);
      if (now.mask) return [];
      s.grab = near(now, at);
      const i = now.items[s.grab];
      if (!i) return [];
      s.angle = Math.atan2(at.y - i.y, at.x - i.x);
      if (now.kind !== 'tap') return [['tap']];
      i.done += 1 / (now as { need: number }).need;
      return i.done > 0.999 ? finish(s, i) : [['tap', undefined, i.x, i.y]];
    },
    up(s) {
      const i = s.steps[s.step]?.items[s.grab];
      /* 拉到一半放手會彈回去 */
      if (i && i.done < 1) i.dx = i.dy = 0;
      s.grab = -1;
      return [];
    },
    step(s, dt, random, hand) {
      s.seconds += dt;
      s.hint -= dt;
      if (s.rest > 0) {
        if ((s.rest -= dt) > 0) return [];
        if (s.client + 1 >= s.clients) s.over = true;
        else Object.assign(s, visit(s.client + 1, random));
        return s.over ? [['great']] : [['pop']];
      }
      s.spent += dt;
      s.tick -= dt;
      const now = s.steps[s.step]!;
      const cues: Cue[] = [];
      if (hand.hold && s.tool === now.tool) {
        if (now.mask && (now.kind === 'rub' || now.kind === 'cover')) {
          const count = rub(now.mask, { x: hand.fromX, y: hand.fromY }, hand, now.r);
          if (count && s.tick <= 0) {
            s.tick = 0.13;
            cues.push([now.color === '#e9fbff' ? 'splash' : 'tap']);
          }
          s.score += count * 0.01;
        } else if (s.grab >= 0) {
          const i = now.items[s.grab]!;
          const need = (now as { need: number }).need;
          const [dx, dy] = [hand.x - i.x, hand.y - i.y];
          if (now.kind === 'pull') {
            [i.dx, i.dy] = [dx, dy];
            if (Math.hypot(dx, dy) >= need) cues.push(...finish(s, i));
          } else if (now.kind === 'hold' && Math.hypot(dx, dy) < i.r + 22) {
            i.done += dt / need;
            if (s.tick <= 0) (s.tick = 0.12), cues.push(['tap']);
            if (i.done >= 1) cues.push(...finish(s, i));
          } else if (now.kind === 'turn' && Math.hypot(dx, dy) > 6) {
            const a = Math.atan2(dy, dx);
            const turn = Math.atan2(Math.sin(a - s.angle), Math.cos(a - s.angle));
            s.angle = a;
            i.a += turn;
            i.done += Math.abs(turn) / (Math.PI * 2 * need);
            if (s.tick <= 0 && turn) (s.tick = 0.15), cues.push(['tap']);
            if (i.done >= 1) cues.push(...finish(s, i));
          }
        }
      } else if (hand.hold && now.mask) cues.push(...wrong(s));
      if (stepDone(now) < (now.mask ? 0.965 : 1)) return cues;
      if (now.mask) {
        now.mask.dirty.fill(0);
        now.mask.left = 0;
      }
      s.step++;
      s.grab = -1;
      s.score += 10;
      if (s.step < s.steps.length) return [...cues, ['great', '乾淨溜溜']];
      /* 每一步抓 14 秒，比較快就多拿一點 */
      const quick = Math.round(Math.max(0, s.steps.length * 14 - s.spent));
      s.score += 20 + quick;
      s.rest = 2;
      return [...cues, ['great', plan.bye]];
    },
  };
};

/** 組合髒的範圍 */
export type Shape = (x: number, y: number) => boolean;
export const oval = (cx: number, cy: number, rx: number, ry: number): Shape => (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1;
export const rect = (left: number, top: number, w: number, h: number): Shape => (x, y) => x > left && x < left + w && y > top && y < top + h;
export const either = (...list: Shape[]): Shape => (x, y) => list.some((f) => f(x, y));
/** 在範圍裡隨機放幾塊圓圓的髒汙 */
export const patches = (random: Random, within: Shape, count: number, low = 30, high = 55): Shape => {
  const list = scatter(random, within, count, low * 0.8).map((at) => oval(at.x, at.y, low + random() * (high - low), low + random() * (high - low)));
  const any = either(...list);
  return (x, y) => within(x, y) && any(x, y);
};
/** 在範圍裡找幾個互相不會太近的點 */
export const scatter = (random: Random, within: Shape, count: number, gap: number): Spot[] => {
  const out: Spot[] = [];
  for (let i = 0; out.length < count && i < 4000; i++) {
    const at = { x: 20 + random() * 440, y: 20 + random() * 440 };
    const near = gap * (1 - i / 4000);
    if (within(at.x, at.y) && out.every((o) => Math.hypot(o.x - at.x, o.y - at.y) > near)) out.push(at);
  }
  return out;
};

export interface CareArt {
  bg: string; panel: string;
  icons: ((p: Pen) => void)[];
  /** 客人本人，s.rest > 0 的時候是弄完很開心 */
  scene(p: Pen, s: Care, clock: number): void;
  /** 要處理的小東西，原點是它的位置；done 是進度 0 到 1 */
  thing(p: Pen, s: Care, step: number, i: Thing, clock: number): void;
  /** 蓋在髒東西上面的部分 */
  top?(p: Pen, s: Care, clock: number): void;
  end(s: Care): [string, string];
}
const shown = (s: Care, n: number, x: Live) => (n === s.step ? true : n < s.step ? x.kind === 'cover' && !!x.stay : !x.late && x.kind !== 'cover');
export const careLook = (plan: Plan, art: CareArt): TrayLook<Care, never> => ({
  bg: art.bg,
  panel: art.panel,
  tools: (s): Tool[] => plan.tools.map((label, i) => ({ label, icon: art.icons[i], on: s.tool === i })),
  info: (s) => [['客人', `${Math.min(s.client + 1, s.clients)}／${s.clients}`], ['步驟', `${Math.min(s.step + 1, s.steps.length)}／${s.steps.length}`]],
  bar: (s) => (s.step < s.steps.length ? (s.step + stepDone(s.steps[s.step]!)) / s.steps.length : 1),
  status: (s) => (s.rest > 0 ? plan.clients[s.client]!.name + '很滿意' : `用${plan.tools[s.steps[s.step]?.tool ?? 0]}${s.steps[s.step]?.say ?? ''}`),
  end: art.end,
  draw(p, s, hand, clock) {
    art.scene(p, s, clock);
    /* 後面的步驟在下面，現在這一步在最上面 */
    for (let n = s.steps.length - 1; n >= 0; n--) {
      const x = s.steps[n]!;
      if (!shown(s, n, x)) continue;
      if (x.mask && (x.kind === 'rub' || x.kind === 'cover')) {
        if (x.kind === 'rub') blobs(p, x.mask, x.color, 0, 0, 0.95, 3, x.edge);
        else blobs(p, { ...x.mask, dirty: x.full!.map((on, i) => Number(on && !x.mask!.dirty[i])) }, x.color, 0, 0, 0.95, 3, x.edge);
      }
      x.items.forEach((i, at) => {
        if (i.done >= 1 && x.kind !== 'tap') return;
        p.at(i.x + i.dx + (at === s.grab && x.kind === 'hold' ? Math.sin(clock * 60) * 1.5 : 0), i.y + i.dy, () => art.thing(p, s, n, i, clock));
      });
    }
    art.top?.(p, s, clock);
    if (s.rest > 0) {
      for (let i = 0; i < 7; i++) p.star(70 + i * 57, 70 + ((i * 97) % 300) + Math.sin(clock * 5 + i) * 6, 11, '#fff', 2.5);
      return;
    }
    p.at(hand.x, hand.y, () => art.icons[s.tool]!(p), hand.hold ? 1.75 : 1.6, hand.hold ? Math.sin(clock * 30) * 0.06 : 0);
  },
});
