import { O, at, bx, c, ci, el, k, ln, n, r, sh, t } from './draw';
import { guests } from './guests';
import { cloud, star } from './props';

const bg = (color: string) => r(0, 0, 160, 120, color);
const face = (x: number, y: number, s = 1) => at(x, y, s, c(-7, 0, 2.4, O) + c(7, 0, 2.4, O) + ln('M-3 6H3', O, 2.2) + el(-13, 5, 3.4, 2.2, '#ff9fb0') + el(13, 5, 3.4, 2.2, '#ff9fb0'));
const pudding = (x: number, y: number, s: number, a = 0) => at(x, y, s, sh('M-17-12H17L24 17H-24Z', '#ffe27a') + bx(-20, -20, 40, 11, 5, '#b0713f') + face(0, 1, 0.9), a);
const die = (x: number, y: number, s: number, dots: number[][], a = 0, fill = '#fff') => at(x, y, s, bx(-16, -16, 32, 32, 8, fill) + dots.map(([i, j]) => c(i! * 8, j! * 8, 3, dots.length === 1 ? '#ff5d73' : O)).join(''), a);
const heart = (x: number, y: number, s: number) => at(x, y, s, sh('M0 9C-18-3-7-14 0-4C7-14 18-3 0 9Z', '#e8506a', 0));
const spade = (x: number, y: number, s: number) => at(x, y, s, sh('M0-11C18 3 7 12 1 5L4 12H-4L-1 5C-7 12-18 3 0-11Z', O, 0));
const playing = (x: number, y: number, a: number, name: string, red: boolean, s = 1) => at(x, y, s, bx(-18, -25, 36, 50, 6, '#fffdf8') + t(0, -4, name, red ? '#e8506a' : O, 22) + (red ? heart(0, 12, 0.8) : spade(0, 11, 0.75)), a);
const cup = (x: number, y: number, s: number, a = 0) => at(x, y, s, sh('M-17-26H17L25 24H-25Z', '#ff8fab') + bx(-13, -32, 26, 8, 3, '#ffb3c8') + face(0, -4, 0.9), a);
const melon = (x: number, y: number, s: number) => at(x, y, s, ci(0, 0, 18, '#5fb865') + ln('M-8-15Q-1 0-8 15M8-15Q1 0 8 15', '#2f7f45', 3) + ln('M0-17L7-26') + star(8, -27, 0.7, '#ffd23f'));

/** 桌遊、記憶、懷舊動作和小療癒的縮圖，畫布 160×120 */
export const littleThumbs: Record<string, string> = {
  /* 大富翁 */
  'rich-town':
    bg('#a9dcb4') + n(4, (i) => bx(6 + i * 38, 80, 35, 34, 6, '#fffdf8') + bx(10 + i * 38, 84, 27, 8, 3, ['#ff9f9f', '#ffc46b', '#8fc8f7', '#b9a8f7'][i]!) + (i % 2 ? '' : sh(`M${14 + i * 38} 109V102L${23 + i * 38} 95L${32 + i * 38} 102V109Z`, '#ffb35c', 2))) + n(2, (i) => bx(120, 4 + i * 38, 35, 34, 6, '#fffdf8') + bx(124, 8 + i * 38, 27, 8, 3, ['#7fdcc4', '#ffe066'][i]!)) + t(137, 34, '？', '#f08a24', 18) + at(62, 60, 0.85, guests[0]!) + die(28, 30, 0.95, [[-1, -1], [1, 1], [0, 0]], -12) + at(94, 24, 1, ci(0, 0, 12, '#ffd23f') + t(0, 6, '$', O, 16)),
  /* 四子棋 */
  'four-line':
    bg('#bfe3ff') + bx(12, 26, 136, 90, 12, '#5b8fd9') + n(15, (i) => { const [x, y] = [28 + (i % 5) * 26, 42 + Math.floor(i / 5) * 28]; const v = '..y....yrr.yrry'[i]; return ci(x, y, 11, v === 'y' ? '#ffd23f' : v === 'r' ? '#ff7f96' : '#dff1ff'); }) + ci(106, 13, 11, '#ffd23f') + ln('M80 42L28 98', '#fff', 4),
  /* 圍格子 */
  'box-dots':
    bg('#ffe3b8') + bx(22, 4, 116, 112, 14, '#fffdf8') + r(38, 18, 42, 42, '#ffe0b8') + r(80, 60, 42, 42, '#d5efc8') + at(59, 40, 0.52, guests[0]!) + at(101, 82, 0.5, guests[3]!) + ln('M38 18H80V60H38ZM80 60H122V102H80Z', O, 8) + ln('M38 18H80V60H38Z', '#ffb35c', 4) + ln('M80 60H122V102H80Z', '#8fd07a', 4) + ln('M80 18H122M38 60V102', '#eadfd6', 4) + n(9, (i) => ci(38 + (i % 3) * 42, 18 + Math.floor(i / 3) * 42, 5, '#fff')),
  /* 海戰棋 */
  'sea-hunt':
    bg('#4fa8dc') + n(20, (i) => bx(6 + (i % 5) * 30, 2 + Math.floor(i / 5) * 29, 27, 26, 5, '#9fdcf7')) + at(82, 44, 1, sh('M34 0L48-12V12Z', '#ff9f6b') + el(0, 0, 38, 13, '#ff9f6b', k) + c(-24, -3, 3, O) + ln('M-14-9Q-8 0-14 9', O, 2)) + star(50, 45, 1.2, '#ff5d73') + star(80, 45, 1.2, '#ff5d73') + c(110, 102, 8, 'none', 'stroke="#fff" stroke-width="4"') + c(20, 74, 8, 'none', 'stroke="#fff" stroke-width="4"') + at(112, 74, 1, ci(0, 0, 15, '#ffffff90') + ln('M-22 0H22M0-22V22', '#ff5d73', 3)),
  /* 五顆骰子 */
  'dice-five':
    bg('#6fbf94') + die(34, 36, 1.1, [[-1, -1], [1, 1], [-1, 1], [1, -1]], -14, '#ffe27a') + die(80, 28, 1.1, [[-1, -1], [1, 1], [-1, 1], [1, -1]], 6, '#ffe27a') + die(126, 38, 1.1, [[-1, -1], [1, 1], [-1, 1], [1, -1]], 18, '#ffe27a') + die(54, 82, 1.2, [[0, 0]], 12) + die(106, 84, 1.2, [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]], -10) + ln('M14 104q6 8 16 8M146 102q-4 8-14 10', '#fff', 3),
  /* 撿紅點 */
  'red-point':
    bg('#5faf87') + playing(42, 48, -12, '4', false, 1.15) + playing(118, 48, 12, '6', true, 1.15) + t(80, 56, '＋', '#fff', 26) + bx(40, 84, 80, 32, 16, '#ffd23f') + t(80, 107, '＝10', O, 22),
  /* 排七 */
  sevens:
    bg('#6fb58d') + [[-2, '5', false, 22], [-1, '6', false, 22], [0, '7', false, 22], [1, '8', false, 22], [0, '7', true, 66], [1, '8', true, 66], [2, '9', true, 66]].map(([x, d, red, y]) => bx(66 + Number(x) * 30, Number(y) - 16, 28, 38, 5, d === '7' ? '#ffe27a' : '#fffdf8') + t(80 + Number(x) * 30, Number(y) + 3, String(d), red ? '#e8506a' : O, 17) + (red ? heart(80 + Number(x) * 30, Number(y) + 13, 0.55) : spade(80 + Number(x) * 30, Number(y) + 12, 0.5))).join('') + ln('M14 108H56M20 102L12 108L20 114M104 108H146M140 102L148 108L140 114', '#fff', 4),
  /* 翻牌配對 */
  'flip-pairs':
    bg('#cbb8f2') + n(8, (i) => { const [x, y] = [23 + (i % 4) * 38, 32 + Math.floor(i / 4) * 56]; const up = i === 1 || i === 6; return bx(x - 16, y - 24, 32, 48, 7, up ? '#fffdf8' : '#ff9fb8') + (up ? ci(x, y + 3, 11, '#ff6262') + ln(`M${x} ${y - 8}l3-7`) + el(x + 8, y - 11, 5, 3, '#7ddc9a', k) : star(x, y, 0.8, '#ffd23f')); }),
  /* 青蛙合唱團 */
  'frog-choir':
    bg('#4b6fa8') + el(80, 96, 90, 34, '#5f8fc4') + ([['#8fd07a', 34, 74], ['#ffd23f', 80, 60], ['#ff9fb8', 126, 74]] as const).map(([f, x, y], i) => at(x, y, i === 1 ? 1.12 : 0.9, el(0, 24, 30, 9, '#4f9f68', k) + ci(-11, -13, 9, f) + ci(11, -13, 9, f) + el(0, 5, 25, 19, f, k) + c(-11, -13, 3.4, O) + c(11, -13, 3.4, O) + (i === 1 ? el(0, 8, 9, 8, '#d9506a', k) + ci(-26, 9, 9, '#ffd9e4') + ci(26, 9, 9, '#ffd9e4') : ln('M-8 4Q0 9 8 4')))).join('') + t(116, 30, '呱！', '#fff', 22) + t(30, 38, '♪', '#ffe27a', 24) + star(14, 14, 0.7) + star(148, 48, 0.6),
  /* 三個杯子 */
  'three-cups':
    bg('#ffe6b0') + r(0, 78, 160, 42, '#c98f60') + pudding(80, 84, 0.95) + cup(80, 34, 0.95, 10) + cup(28, 78, 0.95) + cup(132, 78, 0.95) + ln('M44 110Q80 122 116 110M110 104L118 110L112 117', '#fff', 4),
  /* 找色差 */
  'odd-color':
    bg('#fff6ec') + n(12, (i) => r(10 + (i % 4) * 36, 6 + Math.floor(i / 4) * 37, 32, 33, i === 6 ? '#f7b3c6' : '#ee7f9d', 'rx="8"')) + at(110, 66, 1, c(0, 0, 25, 'none', `stroke="${O}" stroke-width="9"`) + c(0, 0, 25, 'none', 'stroke="#ffd23f" stroke-width="4"') + ln('M18 18L34 34', O, 13) + ln('M18 18L34 34', '#ffd23f', 7)),
  /* 數字快點 */
  'number-grid':
    bg('#bfe8df') + n(12, (i) => { const v = [7, 3, 11, 5, 9, 1, 4, 12, 2, 8, 6, 10][i]!; const off = v < 4; return bx(8 + (i % 4) * 37, 6 + Math.floor(i / 4) * 37, 33, 33, 8, off ? '#e4f5f0' : ['#ff7f96', '#ffd23f', '#7ddc9a', '#6fc9f5', '#c9a0f5', '#ffa95c'][v % 6]!) + t(24.5 + (i % 4) * 37, 29 + Math.floor(i / 4) * 37, String(v), off ? '#b8d6cd' : O, 18); }) + at(112, 74, 1, sh('M-7 26V-4Q-7-11 0-11Q7-11 7-4V8L20 12Q26 14 25 22L22 34H0Z', '#ffdcc2')),
  /* 隔山丟布丁 */
  'cannon-duel':
    bg('#bfe6ff') + cloud(30, 20, 0.7) + sh('M-4 100H44Q62 96 76 52Q84 38 92 54Q106 96 118 100H164V124H-4Z', '#b98a5f') + ln('M0 100H44Q62 96 76 52Q84 38 92 54Q106 96 118 100H160', '#7dcf6a', 6) + `<path d="M30 74Q76-34 128 66" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="3 9" stroke-linecap="round"/>` + pudding(80, 18, 0.62, 20) + at(24, 82, 0.55, guests[0]!) + at(136, 82, 0.55, guests[4]!),
  /* 登月小艇 */
  'moon-landing':
    bg('#3b3f6e') + n(10, (i) => c((i * 47 + 12) % 160, (i * 29 + 8) % 80, 2, '#fff')) + ci(134, 26, 16, '#8fc8f7') + el(130, 22, 7, 4, '#8fd07a') + sh('M-4 92L20 82L40 96H112L132 80L164 94V124H-4Z', '#cfcbe0') + bx(46, 92, 62, 9, 3, '#ffd23f') + at(76, 48, 1.15, sh('M-7 16L0 36L7 16Z', '#ffb02e') + ln('M-13 12L-20 26M13 12L20 26', O, 4) + ci(0, -8, 18, '#dff3ff') + at(0, -6, 0.42, guests[1]!) + bx(-18, 3, 36, 14, 6, '#ffd23f')),
  /* 西瓜炸彈 */
  'melon-bomb':
    bg('#b8dd94') + sh('M66-6H94V46H166V74H94V126H66V74H-6V46H66Z', '#ff8fa0', 0) + sh('M73-6H87V53H166V67H87V126H73V67H-6V53H73Z', '#ffd9c0', 0) + [[8, 6], [118, 82]].map(([x, y]) => bx(x!, y!, 34, 32, 8, '#9aa3ba') + bx(x! + 4, y! + 3, 26, 18, 6, '#b9c2d6')).join('') + [[118, 6]].map(([x, y]) => bx(x!, y!, 34, 32, 6, '#d9a066') + ln(`M${x! + 7} ${y! + 7}l20 18m0-18l-20 18`, '#b0713f', 4)).join('') + melon(80, 60, 1.25) + at(28, 98, 0.62, guests[2]!),
  /* 蓋郵戳 */
  'stamp-mark':
    bg('#cfe6d4') + r(0, 84, 160, 36, '#6b6480') + bx(18, 50, 124, 58, 6, '#fffdf8') + ln('M30 92H76M30 100H62', '#cbbfc6', 4) + bx(92, 58, 36, 40, 3, '#8fc8f7') + star(110, 78, 1, '#fff') + c(104, 82, 17, 'none', 'stroke="#d9506a" stroke-width="4"') + c(104, 82, 11, 'none', 'stroke="#d9506a" stroke-width="2.5"') + at(64, 30, 1.05, bx(-11, -34, 22, 34, 9, '#d98f5a') + bx(-21, 0, 42, 18, 6, '#d9506a') + face(0, -18, 0.7), -14) + ln('M92 34l8-9M106 42l12-5', '#fff', 4),
  /* 霜淇淋 */
  'soft-serve':
    bg('#c9ecf7') + n(5, (i) => r(i * 32, 0, 16, 14, '#ff9fb8')) + bx(66, 8, 44, 18, 7, '#dfe6f0') + sh('M78 26H98L94 36H82Z', '#a7b3c6') + sh('M58 82H102L80 122Z', '#e8b06a') + el(80, 78, 25, 9, '#ffb3c8', k) + el(83, 68, 21, 8.5, '#ffb3c8', k) + el(79, 58, 16, 8, '#ffb3c8', k) + sh('M70 51Q72 38 88 38Q84 42 91 52Q82 58 70 51Z', '#ffb3c8') + face(80, 91, 0.8) + at(26, 78, 0.68, guests[1]!) + bx(112, 48, 42, 30, 10, '#fff') + t(133, 69, '6層', '#d9506a', 17),
  /* 割草 */
  'lawn-mow':
    bg('#c4e89a') + r(0, 34, 104, 40, '#b2dd86') + r(104, 34, 60, 40, '#5fae5a') + r(0, 74, 160, 50, '#5fae5a') + n(34, (i) => { const [x, y] = i < 6 ? [112 + (i % 3) * 18, 50 + Math.floor(i / 3) * 18] : [8 + ((i - 6) % 10) * 16, 90 + Math.floor((i - 6) / 10) * 14]; return ln(`M${x} ${y}l-3-10M${x + 5} ${y}l2-11`, '#3f8f49', 2.5); }) + at(84, 54, 1.15, ln('M-20-9L-46-13V13L-20 9', O, 5) + n(4, (i) => bx(i % 2 ? 6 : -20, i < 2 ? -23 : 14, 13, 9, 3, '#5b5470')) + bx(-24, -18, 46, 36, 11, '#ff7f56') + bx(-10, -10, 20, 20, 6, '#ffd23f')) + at(136, 96, 1, n(5, (i) => at(0, 0, 1, ci(0, -9, 6.5, '#ff8fab'), i * 72)) + ci(0, 0, 5, '#ffe27a')) + at(28, 20, 0.8, n(5, (i) => at(0, 0, 1, ci(0, -9, 6.5, '#fff'), i * 72)) + ci(0, 0, 5, '#ffe27a')),
  /* 撕標籤 */
  'label-peel':
    bg('#f7dcc4') + bx(34, 22, 92, 104, 18, '#ff8f9f') + bx(38, 6, 84, 24, 7, '#ffd23f') + r(44, 42, 8, 66, '#ffffff70', 'rx="4"') + bx(56, 48, 62, 46, 4, '#fffdf8') + t(94, 78, '$39', O, 20) + r(50, 46, 26, 51, '#ff8f9f') + sh('M76 47L112 38Q118 66 108 98L76 95Z', '#f0e8de') + sh('M76 48L84 46V95L76 94Z', '#d8ccc0', 0) + at(122, 70, 0.9, sh('M-14-9Q-2-14 8-10L34-14V22L10 20Q-2 22-10 12Q-18 8-12 4Q-20-2-14-9Z', '#ffdcc2')),
  /* 搬鬆餅塔 */
  'pancake-tower':
    bg('#ffd9e2') + r(0, 98, 160, 22, '#e0a878') + ln('M0 98H160') + el(44, 98, 40, 7, '#fff', k) + el(126, 98, 30, 7, '#ffe27a', k) + [[70, 86], [54, 70]].map(([w, y]) => bx(44 - w! / 2, y! - 8, w!, 16, 8, '#c9803f') + r(47 - w! / 2, y! - 7, w! - 6, 7, '#f2bd72', 'rx="3.5"')).join('') + bx(37, 53, 14, 9, 3, '#ffe98a') + at(90, 34, 1, bx(-19, -9, 38, 18, 9, '#c9803f') + r(-16, -8, 32, 8, '#f2bd72', 'rx="4"') + face(0, 1, 0.7), 8) + ln('M54 36Q86-10 122 44M112 38L123 46L127 32', '#ff5d73', 4),
  /* 染成一色 */
  'color-flood':
    bg('#8a6f86') + n(48, (i) => { const [x, y] = [i % 8, Math.floor(i / 8)]; const mine = x + y < 5 || (y === 2 && x < 4); return r(x * 20, y * 20, 20.5, 20.5, mine ? '#6fc9f5' : ['#ff7f96', '#ffd23f', '#7ddc9a', '#c9a0f5', '#ffa95c'][(i * 7 + y * 3) % 5]!); }) + ln('M100 0V20H80V40H80V60H40V80H20V100H0', O, 4) + face(36, 30, 1.7) + ln('M72 74L96 92M97 80V93L84 94', '#fff', 5),
};
