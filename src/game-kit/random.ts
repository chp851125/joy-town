/** 遊戲規則共用的亂數小工具。random 由外面傳入，測試才能重現。 */
export type Random = () => number;
export const pick = <T>(list: readonly T[], random: Random): T => list[Math.floor(random() * list.length)]!;
export const between = (low: number, high: number, random: Random) => low + random() * (high - low);
/** 含頭含尾的整數 */
export const int = (low: number, high: number, random: Random) => low + Math.floor(random() * (high - low + 1));
export const shuffle = <T>(list: readonly T[], random: Random): T[] => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
};
/** 測試用的固定亂數 */
export const seeded = (seed: number): Random => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
/** 手抖：中間機率高、兩邊機率低，最多偏 size 的 1.5 倍 */
export const shake = (random: Random, size: number) => (random() + random() + random() - 1.5) * size;
