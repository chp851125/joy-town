import { shuffle, type Random } from '../../game-kit/random';

/** 換裝。沒有輸贏，照主題搭配會有比較多星星。 */
export type Tag = 'cute' | 'cool' | 'warm' | 'summer' | 'party' | 'work';
export interface Option { name: string; tags: Tag[] }
export const slots: { name: string; options: Option[] }[] = [
  { name: '衣服', options: [
    { name: '毛茸茸', tags: [] }, { name: '粉紅洋裝', tags: ['cute', 'party'] }, { name: '條紋毛衣', tags: ['warm', 'cute'] }, { name: '夏日背心', tags: ['summer', 'cool'] }, { name: '圍裙', tags: ['work', 'cute'] }, { name: '星空禮服', tags: ['party', 'cool'] }, { name: '雨衣', tags: ['work', 'cool'] }] },
  { name: '頭上', options: [
    { name: '沒有', tags: [] }, { name: '蝴蝶結', tags: ['cute', 'party'] }, { name: '草帽', tags: ['summer', 'work'] }, { name: '毛線帽', tags: ['warm', 'cool'] }, { name: '廚師帽', tags: ['work'] }, { name: '小皇冠', tags: ['party'] }, { name: '花圈', tags: ['summer', 'cute'] }] },
  { name: '臉上', options: [
    { name: '沒有', tags: [] }, { name: '圓眼鏡', tags: ['cute', 'work'] }, { name: '墨鏡', tags: ['cool', 'summer'] }, { name: '愛心貼紙', tags: ['cute', 'party'] }, { name: '口罩', tags: ['work', 'warm'] }] },
  { name: '脖子', options: [
    { name: '沒有', tags: [] }, { name: '鈴鐺', tags: ['cute'] }, { name: '紅圍巾', tags: ['warm'] }, { name: '珍珠項鍊', tags: ['party'] }, { name: '領結', tags: ['cool', 'work'] }, { name: '毛巾', tags: ['summer', 'work'] }] },
  { name: '背景', options: [
    { name: '房間', tags: ['cute'] }, { name: '海邊', tags: ['summer'] }, { name: '雪地', tags: ['warm'] }, { name: '舞台', tags: ['party', 'cool'] }, { name: '廚房', tags: ['work'] }] },
];
export const themes: { title: string; tags: [Tag, Tag] }[] = [
  { title: '去海邊玩一整天', tags: ['summer', 'cool'] }, { title: '朋友的生日派對', tags: ['party', 'cute'] }, { title: '寒流來了還要出門', tags: ['warm', 'cute'] },
  { title: '第一天去打工', tags: ['work', 'cute'] }, { title: '今晚我最帥', tags: ['cool', 'party'] }, { title: '颱風天去買菜', tags: ['work', 'cool'] }, { title: '夏日野餐', tags: ['summer', 'cute'] }, { title: '在雪地裡擺攤', tags: ['warm', 'work'] },
];
export const ROUNDS = 5;
export interface State { list: number[]; round: number; outfit: number[]; tab: number; score: number; stars: number[]; phase: 'dress' | 'show' }
export const create = (random: Random): State => ({ list: shuffle([...themes.keys()], random).slice(0, ROUNDS), round: 0, outfit: slots.map(() => 0), tab: 0, score: 0, stars: [], phase: 'dress' });
export const themeOf = (s: State) => themes[s.list[s.round]!]!;
/** 每個部位符合主題得一分，兩個標籤都符合多一分 */
export const rate = (outfit: number[], tags: readonly Tag[]) => outfit.reduce((sum, x, i) => sum + slots[i]!.options[x]!.tags.filter((t) => tags.includes(t)).length, 0);
export const starsOf = (points: number) => Math.min(5, 1 + Math.floor(points / 1.5));
export const wear = (s: State, option: number) => {
  if (s.phase !== 'dress' || !slots[s.tab]!.options[option]) return false;
  s.outfit[s.tab] = option;
  return true;
};
export const show = (s: State) => {
  if (s.phase !== 'dress') return 0;
  const stars = starsOf(rate(s.outfit, themeOf(s).tags));
  s.stars.push(stars);
  s.score += stars * 20;
  s.phase = 'show';
  return stars;
};
/** 還有下一個主題回傳 true */
export const next = (s: State) => {
  if (s.round + 1 >= ROUNDS) return false;
  s.round++;
  s.phase = 'dress';
  s.tab = 0;
  return true;
};
