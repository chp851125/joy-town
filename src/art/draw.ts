/**
 * 站上所有插圖共用的 SVG 小積木，每個函式都回傳一段 SVG 字串。
 * 統一的莓色粗外框就在這裡，改 O 或 k 就會改到全站。
 */

/** 外框顏色 */
export const O = '#5b3a48';
/** 外框屬性，加在任何形狀後面 */
export const k = `stroke="${O}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;

/** 重複 count 次並串起來 */
export const n = (count: number, f: (i: number) => string) => Array.from({ length: count }, (_, i) => f(i)).join('');
/** 矩形（無外框） */
export const r = (x: number, y: number, w: number, h: number, fill: string, extra = '') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
/** 圓（無外框） */
export const c = (x: number, y: number, radius: number, fill: string, extra = '') =>
  `<circle cx="${x}" cy="${y}" r="${radius}" fill="${fill}" ${extra}/>`;
/** 橢圓（無外框，要外框就把 k 傳進 extra） */
export const el = (x: number, y: number, rx: number, ry: number, fill: string, extra = '') =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
/** 線條 */
export const ln = (d: string, color = O, width = 3) =>
  `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`;
/** 有外框的自由形狀 */
export const sh = (d: string, fill: string, width = 3) =>
  `<path d="${d}" fill="${fill}" ${k.replace('stroke-width="3"', `stroke-width="${width}"`)}/>`;
/** 有外框的圓角矩形 */
export const bx = (x: number, y: number, w: number, h: number, radius: number, fill: string) =>
  r(x, y, w, h, fill, `rx="${radius}" ${k}`);
/** 有外框的圓 */
export const ci = (x: number, y: number, radius: number, fill: string) => c(x, y, radius, fill, k);
/** 置中文字 */
export const t = (x: number, y: number, text: string, fill: string, size = 20) =>
  `<text x="${x}" y="${y}" fill="${fill}" font-size="${size}" text-anchor="middle" font-weight="700" font-family="sans-serif">${text}</text>`;
/** 移動、縮放、旋轉一組圖 */
export const at = (x: number, y: number, scale: number, content: string, angle = 0) =>
  `<g transform="translate(${x} ${y}) scale(${scale}) rotate(${angle})">${content}</g>`;
/** 兩側腮紅 */
export const blush = (x: number, y: number) => el(-x, y, 5, 3, '#ff9fb0') + el(x, y, 5, 3, '#ff9fb0');

/** 包成完整的 SVG 檔 */
export const svg = (width: number, height: number, content: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">${content}</svg>`;
