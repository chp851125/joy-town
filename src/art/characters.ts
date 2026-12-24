import { O, at, blush, bx, c, ci, el, k, ln, n, r, sh, t } from './draw';

/* 每個角色都以臉的中心為原點，約 60 單位寬。 */

/** 麻糬：永遠面無表情的糰子。color 用來畫其他口味的麻糬朋友 */
export const mochi = (feet = true, color = '#fffdf8')=>(feet?el(-11,24,7,5,color,k)+el(11,24,7,5,color,k):'')+sh('M-31 12C-34-12-17-27 0-27S34-12 31 12C29 25-29 25-31 12Z',color)+sh('M0-27C-5-40 8-45 19-40C16-29 8-26 0-27Z','#8fd07a')+c(-11,-2,3.4,O)+c(11,-2,3.4,O)+ln('M-5 8H5')+blush(21,6);

/** 麻糬失敗時攤平的樣子 */
export const mochiFlat = () =>
  sh('M-46 24C-44 8-24 4 0 4S44 8 46 24C44 31-44 31-46 24Z', '#fffdf8') +
  sh('M2 4C2-9 14-12 24-6C20 3 11 6 2 4Z', '#8fd07a') +
  ln('M-17 11l7 7M-10 11l-7 7M10 11l7 7M17 11l-7 7') +
  ln('M-4 22H4') +
  blush(28, 20);

const WOOL = '#fffdf8';
const FACE = '#ffdcc2';
const HORN = '#f0b45f';
const wl = (count: number, radius: number, bump: number, squash = 0.92) =>
  n(count, (i) => {
    const a = (i / count) * Math.PI * 2;
    return ci(+(Math.cos(a) * radius).toFixed(1), +(Math.sin(a) * radius * squash).toFixed(1), bump, WOOL);
  }) + el(0, 0, radius + 2, radius * squash + 2, WOOL);
const swirl = (x: number, y: number, scale: number) => {
  const d = Array.from({ length: 27 }, (_, i) => {
    const a = (i / 26) * 1.6 * Math.PI * 2;
    const q = 0.6 + (i / 26) * 7.4;
    return `${i ? 'L' : 'M'}${(Math.cos(a) * q).toFixed(1)} ${(Math.sin(a) * q).toFixed(1)}`;
  }).join('');
  return at(x, y, scale, ln(d, '#d9cbd0', 2));
};
const horn = () => {
  const d = Array.from({ length: 31 }, (_, i) => {
    const a = -1.9 + (i / 30) * 7.2;
    const q = 14 - (i / 30) * 10.5;
    return `${i ? 'L' : 'M'}${(Math.cos(a) * q).toFixed(1)} ${(Math.sin(a) * q).toFixed(1)}`;
  }).join('');
  return ln(d, O, 12) + ln(d, HORN, 6.5);
};
const ear = (side: 1 | -1) =>
  at(side * 24, 14, 1, el(0, 0, 11, 6, FACE, k) + el(side, 1, 5.5, 2.5, '#ffb3bd'), side * 30);

/** 捲捲的頭 */
export const curlyHead = () =>
  ear(-1) + ear(1) +
  el(0, 6, 22, 20, FACE, k) +
  at(0, -15, 1, wl(8, 13, 8, 0.55)) +
  swirl(0, -17, 0.8) +
  at(-25, -4, 0.95, `<g transform="scale(-1 1)">${horn()}</g>`) +
  at(25, -4, 0.95, horn()) +
  c(-9, 6, 3.4, O) + c(9, 6, 3.4, O) + c(-10, 4.8, 1.2, '#fff') + c(8, 4.8, 1.2, '#fff') +
  el(0, 13, 3.2, 2.2, O) + ln('M-4.5 17Q-2 20 0 17Q2 20 4.5 17', O, 2) +
  el(-15, 14, 4, 2.6, '#ff9fb0') + el(15, 14, 4, 2.6, '#ff9fb0');

/** 捲捲：捲毛捲角的小綿羊，outfit 畫在身體上、頭的後面 */
export const curly = (outfit = '') =>
  el(-11, 51, 7, 6, '#b98a6a', k) + el(11, 51, 7, 6, '#b98a6a', k) +
  at(0, 34, 1, wl(10, 16, 8)) + outfit + curlyHead();

/** 一大團還沒剪的羊毛 */
export const woolPile = (radius: number, bump: number) => wl(13, radius, bump);

const BLUE = '#5b7fc7';
/** 噗通的頭，towel 為 false 時頭頂是呆毛 */
export const plopHead = (towel = true) =>
  el(0,0,31,28,BLUE,k)+el(-10,4,14,16,'#fff')+el(10,4,14,16,'#fff')+el(0,11,19,13,'#fff')+c(-12,1,3.4,O)+c(12,1,3.4,O)+c(-13,0,1.2,'#fff')+c(11,0,1.2,'#fff')+sh('M-7 7Q0 2 7 7Q0 15-7 7Z','#ffb02e',2.5)+blush(18,10)+(towel?bx(-15,-37,30,12,5,'#fff')+ln('M-8-36V-26M8-36V-26','#ff8fa3',3):sh('M0-28Q-8-38-3-41Q0-37 1-34Q5-40 9-37Q8-31 0-28Z',BLUE));

/** 噗通：怕冷的企鵝，全身 */
export const plop = ()=>el(-13,75,11,5.5,'#ffb02e',k)+el(13,75,11,5.5,'#ffb02e',k)+sh('M-26 36Q-44 48-39 60Q-30 60-24 52Z',BLUE)+sh('M26 36Q44 48 39 60Q30 60 24 52Z',BLUE)+el(0,48,31,27,BLUE,k)+el(0,52,21,21,'#fff')+plopHead()+sh('M-23 23Q0 37 23 23L25 31Q0 45-25 31Z','#ff6f61')+sh('M10 35L20 32L23 49L13 51Z','#ff6f61');

/** 町長：身分保密，只有剪影 */
export const mayor=()=>el(0,52,34,28,'#4a3f55')+c(0,4,30,'#4a3f55')+r(-34,-20,68,8,'#4a3f55','rx="4"')+r(-21,-50,42,34,'#4a3f55','rx="6"')+t(0,17,'？','#ffd23f',34);

/** 其他口味的麻糬朋友：草莓、抹茶、花生、芋頭、檸檬 */
export const friends = ['#ffc4d6', '#cfe8a9', '#e3bd93', '#d9c4f0', '#fff0a8'].map((color) => mochi(true, color));
