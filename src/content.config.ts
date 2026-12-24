import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { categorySlugs } from './lib/categories';
import { seriesSlugs } from './lib/series';

/** 一款遊戲一個 JSON，檔名就是網址。欄位填錯時 build 會直接失敗。 */
const games = defineCollection({
  loader: glob({ pattern: '*.json', base: './src/content/games' }),
  schema: z
    .object({
      title: z.string().min(1),
      /** 只用來搜尋的其他叫法 */
      aliases: z.array(z.string()).optional(),
      description: z.string().min(1),
      categories: z.array(z.enum(categorySlugs)).min(1),
      controls: z.array(z.enum(['鍵盤', '滑鼠', '觸控'])).min(1),
      length: z.enum(['3 分鐘內', '5 到 10 分鐘', '慢慢玩']),
      added: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      series: z.enum(seriesSlugs).optional(),
      /** 遊戲頁上的玩法說明，一行一點 */
      howTo: z.array(z.string()).default([]),
      /** 站外遊戲（例如其他 GitHub Pages 專案）的網址 */
      url: z.string().regex(/^https:\/\//).optional(),
      /** 縮圖放在 public/ 底下的路徑，站外遊戲必填 */
      image: z.string().optional(),
    })
    .strict()
    .refine((x) => !x.url || x.image, { message: '有 url 的遊戲一定要附 image' }),
});

export const collections = { games };
