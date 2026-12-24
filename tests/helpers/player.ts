import { seeded } from '../../src/game-kit/random';

/** 每 1/60 秒跑一次，直到 stop 回傳 true 或時間到；回傳玩了幾秒 */
export const run = (seconds: number, frame: (dt: number, time: number) => boolean | void) => {
  const dt = 1 / 60;
  let time = 0;
  while (time < seconds) {
    if (frame(dt, time)) break;
    time += dt;
  }
  return time;
};
/** 普通玩家：每隔一段反應時間才看一次畫面，而且會有一點誤差 */
export const human = <T>(reaction: number, decide: (time: number) => T) => {
  let last = -1;
  let value: T;
  return (time: number) => {
    if (last < 0 || time - last >= reaction) {
      last = time;
      value = decide(time);
    }
    return value;
  };
};
/** 用好幾個種子各玩一次，回傳由小到大的結果 */
export const rounds = (count: number, play: (random: () => number, seed: number) => number) =>
  Array.from({ length: count }, (_, i) => play(seeded(i * 7919 + 13), i)).sort((a, b) => a - b);
export const median = (list: number[]) => list[Math.floor(list.length / 2)]!;
/** 常態分布的手抖 */
export const shake = (random: () => number, size: number) => (random() + random() + random() - 1.5) * size;
/** 測試時加 STATS=1 可以看到每款遊戲的數據，調難度用 */
export const stats = (name: string, list: number[]) => {
  const { process } = globalThis as unknown as { process: { env: Record<string, string>; stdout: { write(text: string): void } } };
  if (process.env.STATS) process.stdout.write(`${name}: 最低 ${list[0]!.toFixed(1)}　中間 ${median(list).toFixed(1)}　最高 ${list.at(-1)!.toFixed(1)}\n`);
  return list;
};
