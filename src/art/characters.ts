import { O, at, blush, bx, c, ci, el, k, ln, n, r, sh, t } from './draw';

/* 每個角色都以臉的中心為原點，約 60 單位寬；空空例外，見下面。 */

/**
 * 空空和朋友：有手有腳的竹輪。身體、手腳分開，姿勢由四個點決定。
 * 遊戲裡用 src/game-kit/doll.ts 每一格重畫手腳，縮圖用下面的 kongkongArt 畫成一張圖。
 */
export type Point = readonly [x: number, y: number, bend?: number];
/** a、b 是左右手掌，c、d 是左右腳掌。第三個數字是手肘或膝蓋往外彎多少（手往下放時） */
export interface Pose { a: Point; b: Point; c: Point; d: Point }
export const stand: Pose = { a: [-31, 26], b: [31, 26], c: [-12, 56], d: [12, 56] };
/** 每個肢體從哪裡長出來、平常往哪邊彎、多粗 */
export const joints = {
  a: { from: [-20, 6], out: 1, bend: -8, width: 6 },
  b: { from: [20, 6], out: -1, bend: 8, width: 6 },
  c: { from: [-9, 33], out: 1, bend: 4, width: 7 },
  d: { from: [9, 33], out: -1, bend: -4, width: 7 },
} as const;
/** 肢體是一條彎線，回傳中間的控制點 */
export const elbow = (part: keyof Pose, to: Point): [x: number, y: number] => {
  const { from: [x, y], bend, out } = joints[part];
  const [dx, dy] = [to[0] - x, to[1] - y];
  const long = Math.hypot(dx, dy) || 1;
  const side = to[2] === undefined ? bend : out * to[2];
  return [x + dx / 2 - (dy / long) * side, y + dy / 2 + (dx / long) * side];
};
/** 圓筒身體的圖，原點在身體中間；dizzy 是頭昏的臉 */
export interface Look { skin: string; body: string; dizzy: string }
const PLAIN = '#fff3dc';
export const kongkong = (skin = PLAIN): Look => {
  const [band, rim] = skin === PLAIN ? ['#d99a55', '#ecc083'] : ['#5b3a4838', '#ffffff70'];
  const tube =
    sh('M-22-34V28Q-22 38 0 38T22 28V-34Z', skin) +
    `<path d="M-20.5-14H20.5V8H-20.5Z" fill="${band}"/><path d="M-20.5-14q10 5 20 0t21 0v-4h-41ZM-20.5 8q10-5 20 0t21 0v5h-41Z" fill="${rim}"/>` +
    ln('M-22-34V28M22-34V28') + el(0, -34, 22, 9, skin, k) + el(0, -34, 11, 4.2, '#8a5a48', k);
  const cheeks = el(-17, 3, 4.4, 2.8, '#ff9fb0') + el(17, 3, 4.4, 2.8, '#ff9fb0');
  return {
    skin,
    body: tube + el(-9, -3, 3, 3.4, O) + el(9, -3, 3, 3.4, O) + ln('M-4 5H4', O, 2.6) + cheeks,
    dizzy: tube + ln('M-13-7l7 7M-6-7l-7 7M6-7l7 7M13-7l-7 7', O, 2.6) + ln('M-5 6q2.5-3 5 0t5 0', O, 2.4) + cheeks,
  };
};
/** 縮圖用：擺好姿勢的一整隻，原點在身體中間，腳底在 y=62。hold 畫在手掌下面 */
export const kongkongArt = (pose: Partial<Pose> = {}, skin?: string, hold = '', dizzy = false) => {
  const look = kongkong(skin);
  const all = { ...stand, ...pose };
  const limb = (part: keyof Pose) => {
    const { from, width } = joints[part];
    const d = `M${from[0]} ${from[1]}Q${elbow(part, all[part]).map((v) => v.toFixed(1)).join(' ')} ${all[part][0]} ${all[part][1]}`;
    return ln(d, O, width + 6) + ln(d, look.skin, width);
  };
  const foot = (x: number, y: number) => el(x + Math.sign(x) * 3, y + 2, 8.5, 5, look.skin, k);
  return limb('c') + limb('d') + foot(all.c[0], all.c[1]) + foot(all.d[0], all.d[1]) + limb('a') + limb('b') + (dizzy ? look.dizzy : look.body) + hold + ci(all.a[0], all.a[1], 6, look.skin) + ci(all.b[0], all.b[1], 6, look.skin);
};
/** 別的口味的竹輪朋友：草莓、抹茶、花生、芋頭、檸檬 */
export const flavors = ['#ffc4d6', '#cfe8a9', '#e3bd93', '#d9c4f0', '#fff0a8'] as const;
export const friends = flavors.map((color) => kongkong(color));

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
