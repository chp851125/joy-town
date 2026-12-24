/** 遊戲分類。順序就是側欄的順序，新增分類只要在這裡加一筆。 */
export const categories = [
  { slug: 'classic', name: '經典遊戲', icon: 'M7 8h10a5 5 0 0 1 5 5a4 4 0 0 1-7 2H9a4 4 0 0 1-7-2a5 5 0 0 1 5-5ZM7 10v4M5 12h4M16 12h.1' },
  { slug: 'windows', name: '復古 Windows', icon: 'M3 4h18v13H3ZM8 21h8M12 17v4M3 8h18' },
  { slug: 'healing', name: '療癒系', icon: 'M12 3s7 7 7 12a7 7 0 0 1-14 0c0-5 7-12 7-12Z' },
  { slug: 'cards', name: '撲克牌', icon: 'M4 6l9-2 3 14-9 2ZM16 6l4 1-3 12' },
  { slug: 'board', name: '棋盤桌遊', icon: 'M3 3h18v18H3ZM3 9h18M3 15h18M9 3v18M15 3v18' },
  { slug: 'casino', name: '虛擬籌碼', icon: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18ZM12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8ZM12 3v5M12 16v5M3 12h5M16 12h5' },
  { slug: 'puzzle', name: '益智解謎', icon: 'M9 18h6M10 21h4M8 15a7 7 0 1 1 8 0Z' },
  { slug: 'match', name: '消除配對', icon: 'M4 4h7v7H4ZM13 13h7v7h-7ZM13 7.5a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M4 16.5a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0' },
  { slug: 'number', name: '數字邏輯', icon: 'M9 3L7 21M17 3l-2 18M4 9h17M3 15h17' },
  { slug: 'memory', name: '記憶觀察', icon: 'M2 12q10-14 20 0q-10 14-20 0ZM12 9a3 3 0 1 0 0 6a3 3 0 0 0 0-6Z' },
  { slug: 'reflex', name: '反應快手', icon: 'M13 2L5 14h6l-1 8 9-12h-6Z' },
  { slug: 'action', name: '動作冒險', icon: 'M3 20h6v-5h6v-5h6V5' },
  { slug: 'shooting', name: '射擊瞄準', icon: 'M12 5a7 7 0 1 0 0 14a7 7 0 0 0 0-14ZM12 2v6M12 16v6M2 12h6M16 12h6' },
  { slug: 'sports', name: '運動賽車', icon: 'M5 21V4M5 4h14l-3 4 3 5H5' },
  { slug: 'strategy', name: '策略對戰', icon: 'M5 21V9l-2-5 4 2 5-3 5 3 4-2-2 5v12ZM9 21v-6h6v6' },
  { slug: 'shop', name: '經營', icon: 'M4 10v10h16V10M2 10l3-6h14l3 6ZM10 20v-6h4v6' },
  { slug: 'cooking', name: '料理', icon: 'M4 11h16v5a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4ZM2 11h20M9 7V4M15 7V4' },
  { slug: 'dress-up', name: '換裝打扮', icon: 'M8 3L2 7l3 5 2-1v10h10V11l2 1 3-5-6-4a4 4 0 0 1-8 0Z' },
  { slug: 'mayor', name: '町長自製', icon: 'M8 9a4 4 0 0 1 8 0c0 3-4 3-4 6M12 19h.1' },
] as const;

export type CategorySlug = (typeof categories)[number]['slug'];
export const categorySlugs = categories.map((x) => x.slug) as [CategorySlug, ...CategorySlug[]];
export const categoryName = (slug: string) => categories.find((x) => x.slug === slug)?.name ?? slug;

/** 還沒有遊戲也要顯示的分類 */
export const alwaysShown: CategorySlug[] = ['mayor'];
