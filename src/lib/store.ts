/** 只記在這一頁的資料。不寫 localStorage、cookie 或任何瀏覽器儲存，重新整理或換頁就歸零。 */
const scores = new Map<string, number>();
export const best = {
  get: (id: string) => scores.get(id) ?? 0,
  set: (id: string, score: number) => void scores.set(id, score),
};

let isMuted = false;
export const muted = {
  get: () => isMuted,
  set: (value: boolean) => void (isMuted = value),
};

/** 以前存在玩家瀏覽器裡的資料全部清掉。同一個網址下還有站長的其他專案，只清自己的。 */
export const clearOldData = () => {
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith('joytown-')) localStorage.removeItem(key);
  } catch {
    /* 讀不到就算了 */
  }
};
