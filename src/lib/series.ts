import { curly, mayor, mochi, plop } from '../art/characters';
import { at } from '../art/draw';

/** 角色系列。art 的畫布是 120×120。 */
export const series = [
  { slug: 'mochi', name: '麻糬', intro: '永遠面無表情的糰子。什麼都願意試，但從不解釋。', bg: '#ffd3e2', art: at(60, 66, 1.45, mochi()) },
  { slug: 'curly', name: '捲捲', intro: '毛長得特別快的小綿羊。愛煮、愛打扮，三天兩頭就要剪毛。', bg: '#ffe07d', art: at(60, 50, 1.12, curly()) },
  { slug: 'plop', name: '噗通', intro: '怕冷的企鵝，看到熱水就噗通跳進去。白天顧澡堂，晚上擺夜市。', bg: '#c4f1ea', art: at(60, 48, 0.86, plop()) },
] as const;

export const seriesSlugs = ['mochi', 'curly', 'plop'] as const;
export type SeriesSlug = (typeof seriesSlugs)[number];

/** 町長的身分保密，不是系列，只在首頁露個剪影 */
export const mystery = { name: '町長', intro: '還沒有人見過。', bg: '#cfc6e4', art: at(60, 58, 0.8, mayor()) };
