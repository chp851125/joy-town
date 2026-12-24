import { effects, inside, menu, pen, type Button } from './pen';
import type { CreateGame, Kit } from './types';

/** 跟電腦下棋的共用流程：選難度、輪流走、想一下再下、結束 */
export interface VersusView {
  start(level: number): void;
  /** 輪到玩家時是 true */
  mine(): boolean;
  /** 電腦走一步 */
  reply(level: number): void;
  /** 結束時回傳結果 */
  result(): { score: number; title: string; text: string } | undefined;
  draw(clock: number): void;
  down(at: { x: number; y: number }): void;
  hud(): [number, string];
  undo?(): boolean;
}
export type Tools = { kit: Kit; p: ReturnType<typeof pen>; fx: ReturnType<typeof effects> };
export const versusGame = (color: string, make: (tools: Tools) => Promise<VersusView> | VersusView): CreateGame => async (kit) => {
  const p = pen(kit.ctx);
  const fx = effects(p);
  const view = await make({ kit, p, fx });
  const levels = menu(p, '跟電腦下棋', ['簡單', '普通', '困難']);
  const undo: Button = { id: 'undo', label: '悔棋', x: 548, y: 428, w: 80, h: 38 };
  let level = -1;
  let think = 0;
  let clock = 0;
  let ending = 0;
  const hud = () => (level < 0 ? kit.hud(0, '先選難度') : kit.hud(...view.hud()));
  const begin = (i: number) => {
    if (i < 0) return;
    level = i;
    view.start(i);
    think = 0.6;
    kit.sound('tap');
    hud();
  };
  return {
    start() {
      level = -1;
      ending = clock = 0;
      fx.clear();
      hud();
    },
    update(dt) {
      clock += dt;
      fx.update(dt);
      if (level < 0) return;
      const result = view.result();
      if (result) {
        ending += dt;
        if (ending > 1.4) kit.end(result.score, result.title, result.text);
      } else if (view.mine()) think = 0.6;
      else if ((think -= dt) <= 0) {
        view.reply(level);
        think = 0.6;
        kit.sound('tap');
      }
      hud();
    },
    phone: () => (level < 0 ? levels.view : undefined),
    draw() {
      p.bg(color);
      if (level < 0) return levels.draw();
      view.draw(clock);
      if (view.undo) p.button(undo);
      if (!view.mine() && !view.result()) p.label('想…', 588, 400, 20);
      fx.draw();
    },
    down(at) {
      if (level < 0) return begin(levels.pick(at));
      if (view.result() || !view.mine()) return;
      if (view.undo && inside(undo, at, 4)) return kit.sound(view.undo() ? 'tap' : 'bad');
      view.down(at);
    },
    key(code) {
      if (level >= 0) return false;
      begin(levels.key(code));
      return true;
    },
  };
};
