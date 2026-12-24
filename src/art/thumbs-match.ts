import { O, at, bx, c, ci, el, k, ln, n, r, sh, t } from './draw';
import { guests } from './guests';
import { star } from './props';

const bg = (fill: string) => r(0, 0, 160, 120, fill);
const pink = '#ff7f96', gold = '#ffd23f', mint = '#7ddc9a', sky = '#6fc9f5';
const eyes = (x: number, y: number, s = 1) => c(x - 5 * s, y, 2.2 * s, O) + c(x + 5 * s, y, 2.2 * s, O) + ln(`M${x - 3 * s} ${y + 4 * s}q${3 * s} ${3 * s} ${6 * s} 0`, O, 1.8 * s);
const jelly = (x: number, y: number, f: string) => ci(x, y, 12, f) + el(x - 4, y - 6, 3, 1.8, '#fff9') + eyes(x, y, 0.8);
const half = (x: number, y: number, f: string, d: string) => `<path d="${d}" transform="translate(${x} ${y})" fill="${f}" ${k}/>`;
const pill = (x: number, y: number, a: string, b: string, turn = 0) => at(x, y, 1, half(0, 0, a, 'M0-11H-10A11 11 0 0 0-10 11H0Z') + half(0, 0, b, 'M0-11H10A11 11 0 0 1 10 11H0Z') + ln('M-12-5H-6M5-5H11', '#fffb', 3), turn);
const bug = (x: number, y: number, f: string, s = 1) => at(x, y, s, ln('M-7-8L-11-16M7-8L11-16M-10 4L-17 8M10 4L17 8', O, 3) + el(0, 0, 13, 12, f, k) + c(-5, -2, 4, '#fff') + c(5, -2, 4, '#fff') + c(-5, -1, 2, O) + c(5, -1, 2, O) + ln('M-5 6l3-2l3 2l3-2', O, 2));
const cube = (x: number, y: number, f: string, inner: string) => bx(x + 1, y + 1, 26, 26, 6, f) + at(x + 14, y + 14, 0.62, inner);
const apple = ci(0, 2, 14, '#ff6262') + ln('M0-12L4-20') + el(9, -16, 6, 3.5, mint, k);
const onigiri = sh('M0-18L19 15H-19Z', '#fffdf8') + bx(-8, 3, 16, 13, 2, '#4f6b57');
const cookie = ci(0, 0, 17, '#e0a468') + c(-6, -5, 3, '#7d4f35') + c(5, -7, 3, '#7d4f35') + c(7, 5, 3, '#7d4f35') + c(-4, 7, 3, '#7d4f35');
const cup = ln('M14-6q8 0 6 8q-2 5-8 5', O, 4) + bx(-16, -11, 28, 25, 8, '#8fc7ff');
const pudding = sh('M-11-10H11L17 14H-17Z', '#ffe27a') + bx(-13, -16, 26, 10, 5, '#b0713f');

/** 第二批消除配對的縮圖 */
export const matchThumbs: Record<string, string> = {
  /* 果凍連鎖 */
  'jelly-chain':
    bg('#6f63b8') + r(0, 0, 104, 120, '#fff6e6') + ln('M104 0V120', O, 4) + ([[13, 107, pink], [39, 107, mint], [65, 107, sky], [91, 107, gold], [13, 82, pink], [39, 82, pink], [65, 82, mint], [91, 82, sky], [65, 57, mint], [91, 57, sky], [39, 32, pink], [39, 8, gold]] as const).map(([x, y, f]) => jelly(x, y, f)).join('') + at(132, 46, 0.56, guests[3]!) + ln('M118 78l8 8M146 78l-8 8', '#fff', 4) + t(132, 108, '連鎖', '#ffd23f', 18),
  /* 膠囊抓蛀蟲 */
  'capsule-bugs':
    bg('#8fd8c8') + sh('M34 18H92V28Q104 32 104 46V116H22V46Q22 32 34 28Z', '#3f3a5f') + bx(30, 6, 66, 14, 5, '#e6e9f5') + pill(63, 44, pink, gold) + bug(40, 100, '#e0506a', 0.86) + bug(66, 100, '#3f97cf', 0.86) + bug(90, 76, '#e0a41f', 0.76) + pill(40, 72, pink, pink, 90) + at(132, 62, 1.25, bug(0, 0, '#3f97cf')) + ln('M114 88L148 36', '#ff5d73', 5),
  /* 丸子串串掉 */
  'ball-pillar':
    bg('#ffd9a8') + bx(8, -8, 92, 124, 8, '#fff3dc') + ([[23, 101, pink], [50, 101, mint], [77, 101, sky], [23, 76, gold], [50, 76, pink], [77, 76, mint], [77, 51, pink]] as const).map(([x, y, f]) => ci(x, y, 12, f)).join('') + ln('M23 101L77 51', '#fff', 5) + ln('M130 4V112', O, 8) + ln('M130 4V112', '#e8c08a', 4) + ci(130, 30, 16, sky) + ci(130, 60, 16, pink) + ci(130, 90, 16, gold) + ln('M108 48q-6 12 0 24m-5-6l5 7l6-5', '#fff', 4),
  /* 推上來的點心 */
  'rising-snacks':
    bg('#5a4f86') + ([[8, 84, '#ffd3da', apple], [36, 84, '#cfe3ff', cup], [64, 84, '#cdeccf', onigiri], [92, 84, '#ffe6b8', cookie], [120, 84, '#ffd3da', apple], [8, 56, '#cdeccf', onigiri], [36, 56, '#ffe6b8', cookie], [64, 56, '#ffd3da', apple], [92, 56, '#cfe3ff', cup], [36, 28, '#ffe6b8', cookie]] as const).map(([x, y, f, i]) => cube(x, y, f, i)).join('') + `<rect x="62" y="54" width="60" height="32" rx="8" fill="none" ${k.replace('"3"', '"7"')}/><rect x="62" y="54" width="60" height="32" rx="8" fill="none" stroke="#fff" stroke-width="3.5"/>` + ln('M80 46h24m-6-6l7 6l-7 6', '#fff', 4) + ln('M142 74V22m-9 10l9-11l9 11', gold, 7) + r(0, 114, 160, 6, '#3f3768'),
  /* 水果合成 */
  'fruit-merge':
    bg('#ffe3c2') + ci(60, 76, 34, '#5fbf6a') + ln('M42 48q8 28 0 56M60 43q8 32 0 66M78 48q8 28 0 56', '#3f8a48', 5) + eyes(60, 76, 1.6) + ci(108, 88, 21, '#ff6262') + ln('M108 68l3-9', O, 4) + eyes(108, 88) + ci(110, 50, 15, '#ffa547') + ln('M110 36l2-6', O, 3) + ci(92, 18, 9, '#ff7f96') + ln('M20 20V112H138V20', O, 11) + ln('M20 20V112H138V20', '#8fdcec', 5) + star(128, 30, 0.9) + star(84, 40, 0.9),
  /* 疊牌三消 */
  'stack-match':
    bg('#b8dfa0') + ([[34, 40, 0, apple], [66, 34, 1, pudding], [98, 40, 1, onigiri], [50, 58, 1, cookie], [82, 58, 0, apple], [66, 46, 0, cup]] as const).map(([x, y, off, i]) => bx(x - 15, y - 14, 30, 34, 6, '#c9a878') + bx(x - 15, y - 18, 30, 34, 6, '#fffdf4') + at(x, y - 1, 0.62, i) + (off ? r(x - 15, y - 18, 30, 38, '#5b3a4866', 'rx="6"') : '')).join('') + bx(6, 84, 148, 32, 9, '#c98f5a') + n(4, (i) => r(11 + i * 35.5, 88, 32, 24, '#a87040', 'rx="5"')) + n(2, (i) => bx(13 + i * 35.5, 86, 28, 28, 6, '#fffdf4') + at(27 + i * 35.5, 100, 0.6, apple)) + ln('M128 48q18 12 -26 42m2-10l-4 11l11-1', '#fff', 5),
  /* 同色消泡泡 */
  'same-game':
    bg('#d9ecff') + n(24, (i) => { const [x, y] = [i % 6, Math.floor(i / 6)]; const f = [mint, pink, sky, gold, pink, sky, pink, pink, pink, gold, gold, mint, sky, pink, pink, pink, mint, gold, mint, gold, pink, sky, sky, mint][i]!; const on = f === pink && i > 5 && i < 21; return (on ? c(x * 27 + 13, y * 29 + 16, 15.5, '#fff') : '') + ci(x * 27 + 13, y * 29 + 16, on ? 12 : 11.5, f) + el(x * 27 + 9, y * 29 + 10, 3, 1.8, '#fffb'); }) + at(100, 84, 1.3, sh('M0 0V26L6 20L11 31L16 29L11 18H20Z', '#fff')),
  /* 貨架三消 */
  'shelf-sort':
    bg('#b9764a') + n(4, (i) => r(6 + (i % 2) * 76, 6 + Math.floor(i / 2) * 56, 72, 44, '#a66a43', `rx="5" ${k}`) + bx(4 + (i % 2) * 76, 48 + Math.floor(i / 2) * 56, 76, 9, 4, '#e0a468')) + [22, 42].map((x) => at(x, 34, 0.68, pudding)).join('') + at(98, 34, 0.66, onigiri) + at(140, 34, 0.66, cup) + at(24, 90, 0.66, cookie) + at(62, 90, 0.66, apple) + at(102, 90, 0.66, cup) + at(124, 90, 0.66, apple) + at(66, 28, 0.86, pudding, -10) + ln('M94 66Q82 56 74 46m1 9l-2-11l10 4', '#fff', 5),
  /* 便當盒拼拼看 */
  'bento-fit':
    bg('#c9efe4') + bx(8, 8, 108, 86, 16, '#d9475c') + n(12, (i) => r(17 + (i % 4) * 23, 17 + Math.floor(i / 4) * 23, 21, 21, '#8a6070', 'rx="4"')) + sh('M16 16H62V39H39V85H16Z', '#fffdf8') + c(28, 28, 2, '#cfc8b8') + c(48, 27, 2, '#cfc8b8') + r(22, 44, 11, 11, '#4a4358', 'rx="2"') + sh('M62 16H108V39H62Z', gold) + ln('M70 28q4-7 9 0t9 0t9 0', '#e8a91f', 3) + at(116, 78, 1, sh('M-23-23H0V0H23V23H-23Z', '#ff8f6b') + ln('M-17-13H-6M-17 9H16', '#fff3d6', 3.5), -8) + ln('M96 60L78 58m8-6l-9 6l8 7', '#fff', 4) + star(140, 24, 1.1),
};
