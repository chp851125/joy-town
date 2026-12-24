import { curly, kongkongArt, mayor, plop } from '../art/characters';
import { at } from '../art/draw';

/** 角色系列。art 的畫布是 120×120。 */
export const series = [
  { slug: 'kongkong', name: '空空', intro: '中間是空的，腦袋也是。叫牠做什麼都說好，做完也不知道自己做了什麼。', bg: '#ffd3e2', art: at(60, 54, 0.92, kongkongArt({ a: [-34, -34], b: [28, 24, 14] })) },
  { slug: 'curly', name: '捲捲', intro: '毛長得特別快的小綿羊。愛煮、愛打扮，三天兩頭就要剪毛。', bg: '#ffe07d', art: at(60, 50, 1.12, curly()) },
  { slug: 'plop', name: '噗通', intro: '怕冷的企鵝，看到熱水就噗通跳進去，乾脆開了一間澡堂。', bg: '#c4f1ea', art: at(60, 48, 0.86, plop()) },
] as const;

export const seriesSlugs = ['kongkong', 'curly', 'plop'] as const;
export type SeriesSlug = (typeof seriesSlugs)[number];

/** 町長的身分保密，不是系列，只在首頁露個剪影 */
export const mystery = { name: '町長', intro: '還沒有人見過。', bg: '#cfc6e4', art: at(60, 58, 0.8, mayor()) };
