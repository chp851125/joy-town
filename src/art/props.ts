import { O, at, bx, c, ci, el, k, ln, sh, t } from './draw';

/** 金魚，頭朝左 */
export const fish = (x: number, y: number, s: number, f: string, a = 0) =>
  at(x,y,s,sh('M11 0Q24-12 25-3Q22 0 25 4Q24 12 11 0Z',f)+el(0,0,14,9.5,f,k)+c(-6,-2,2,O)+el(1,4,4,2,'#fff8'),a);
/** 蘋果 */
export const apple = (x: number, y: number, s = 1) =>
  at(x,y,s,sh('M0-6C-12-12-14 10 0 10S12-12 0-6Z','#ff6262')+ln('M0-7L3-13')+el(-4,-1,2,3,'#ffb3ae'));
/** 章魚燒，face 為 true 時有表情 */
export const tako = (x: number, y: number, s = 1, face = false) =>
  at(x,y,s,ci(0,0,15,'#f0ad58')+sh('M-12-7Q0-19 12-7Q9 1 5-3Q0 4-5-3Q-9 1-12-7Z','#9c4f34')+(face?c(-5,4,1.8,O)+c(5,4,1.8,O)+ln('M-2 7Q0 9 2 7',O,2):ln('M-6-9L-3-7M3-11L6-8','#8fd07a',2.5)));
/** 閃光 */
export const star = (x: number, y: number, s: number, f = '#fff') =>
  at(x,y,s,`<path d="M0-8Q1-1 8 0Q1 1 0 8Q-1 1-8 0Q-1-1 0-8Z" fill="${f}"/>`);
/** 燈籠 */
export const lamp = (x: number, y: number, f = '#ff6f61') =>
  ln(`M${x} ${y-14}V${y-9}`)+el(x,y,9,10,f,k)+ln(`M${x-8} ${y-3}H${x+8}M${x-8} ${y+3}H${x+8}`,'#fff8',1.5);
/** 雲 */
export const cloud = (x: number, y: number, s: number) =>
  at(x,y,s,`<path d="M-20 8a9 9 0 0 1 2-17a13 13 0 0 1 25-2a10 10 0 0 1 11 19Z" fill="#fff"/>`);
/** 小雞 */
export const chick = (x: number, y: number, s = 1) =>
  at(x,y,s,ci(0,0,13,'#ffdb58')+c(-4,-2,1.8,O)+c(4,-2,1.8,O)+sh('M-3 2H3L0 6Z','#ff9a4a',1.5));
/** 撲克牌 */
export const card = (x: number, y: number, s: string, f: string) =>
  bx(x,y,31,43,5,'#fff')+t(x+15.5,y+28,s,f,18);

const poses = {
  stand: 'M0-10L-13 6M0-10L13 6M0 8L-7 25M0 8L7 25',
  jump: 'M0-10L-16-20M0-10L16-20M0 8L-13 17M0 8L9 24',
  aim: 'M0-10L21-10M0-10L-14-9M0 8L-10 25M0 8L9 25',
  sit: 'M0-8L17-2M0-8L10 4M0 8L15 10L16 25',
  ski: 'M0-8L-15 2M0-8L15 2M0 8L-9 14L-8 24M0 8L9 14L8 24',
} as const;
/** 純色小人，沒有表情。不屬於任何角色系列的遊戲用這個當主角。 */
export const person = (pose: keyof typeof poses = 'stand', color = '#4a6fb5') =>
  c(0,-27,10.5,color)+ln('M0-9V7',color,15)+ln(poses[pose],color,8);
