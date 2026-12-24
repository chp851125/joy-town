/** 遊戲分類。順序就是側欄的順序，新增分類只要在這裡加一筆。 */
export const categories = [
  { slug: 'classic', name: '經典遊戲', icon: 'M7 8h10a5 5 0 0 1 5 5a4 4 0 0 1-7 2H9a4 4 0 0 1-7-2a5 5 0 0 1 5-5ZM7 10v4M5 12h4M16 12h.1' },
  { slug: 'windows', name: '復古 Windows', icon: 'M3 4h18v13H3ZM8 21h8M12 17v4M3 8h18' },
  { slug: 'cards', name: '棋牌', icon: 'M4 6l9-2 3 14-9 2ZM16 6l4 1-3 12' },
  { slug: 'puzzle', name: '益智解謎', icon: 'M9 18h6M10 21h4M8 15a7 7 0 1 1 8 0Z' },
  { slug: 'healing', name: '療癒系', icon: 'M12 3s7 7 7 12a7 7 0 0 1-14 0c0-5 7-12 7-12Z' },
  { slug: 'reflex', name: '反應快手', icon: 'M13 2L5 14h6l-1 8 9-12h-6Z' },
  { slug: 'shop', name: '經營', icon: 'M4 10v10h16V10M2 10l3-6h14l3 6ZM10 20v-6h4v6' },
  { slug: 'cooking', name: '料理', icon: 'M4 11h16v5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4ZM2 11h20M9 7V4M15 7V4' },
  { slug: 'dress-up', name: '換裝打扮', icon: 'M8 3L2 7l3 5 2-1v10h10V11l2 1 3-5-6-4a4 4 0 0 1-8 0Z' },
  { slug: 'shooting', name: '射擊', icon: 'M12 5a7 7 0 1 0 0 14a7 7 0 0 0 0-14ZM12 2v6M12 16v6M2 12h6M16 12h6' },
  { slug: 'action', name: '動作冒險', icon: 'M3 20h6v-5h6v-5h6V5' },
  { slug: 'sports', name: '運動賽車', icon: 'M5 21V4M5 4h14l-3 4 3 5H5' },
  { slug: 'mayor', name: '町長自製', icon: 'M8 9a4 4 0 0 1 8 0c0 3-4 3-4 6M12 19h.1' },
] as const;

export type CategorySlug = (typeof categories)[number]['slug'];
export const categorySlugs = categories.map((x) => x.slug) as [CategorySlug, ...CategorySlug[]];
export const categoryName = (slug: string) => categories.find((x) => x.slug === slug)?.name ?? slug;

/** 還沒有遊戲也要顯示的分類 */
export const alwaysShown: CategorySlug[] = ['mayor'];
