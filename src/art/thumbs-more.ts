import { heads } from '../games/flavor-tower/art';
import { at, bx, ci, ln, n, r } from './draw';

const bg = (color: string) => r(0, 0, 160, 120, color);
const orbTints = ['#ff6b6b', '#5cb8f2', '#74cc78', '#ffd23f', '#b98af0', '#ffb3cc'];

/** 夜市、療癒、麻糬運動會和益智第二批的縮圖 */
export const moreThumbs: Record<string, string> = {
  /* 轉珠爬塔 */
  'flavor-tower':
    bg('#8f86c9') + [0, 5, 10, 15, 20].map((id, i) => at(18 + i * 31, 20, 0.62, heads[id]!)).join('') + bx(20, 42, 120, 84, 8, '#6d5768') +
    n(10, (i) => ci(36 + (i % 5) * 22, 58 + Math.floor(i / 5) * 23, 9.5, orbTints[[0, 1, 2, 3, 4, 2, 5, 2, 0, 1][i]!]!)) + n(5, (i) => ci(36 + i * 22, 104, 9.5, orbTints[[3, 2, 2, 2, 5][i]!]!)) + ln('M58 58Q82 60 80 98', '#fff', 5) + ci(80, 100, 13, orbTints[2]!),
};
