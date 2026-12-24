/** 五種口味：辣剋苦、苦剋鹹、鹹剋辣，酸甜互剋。5 是愛心珠。 */
export const flavors = ['辣', '鹹', '苦', '酸', '甜'];
export const HEART = 5;
export const beats = (a: number, b: number) => (a < 3 ? (a + 2) % 3 === b : b >= 3 && a !== b);
/** 剋 el 的口味 */
export const counter = (el: number) => [0, 1, 2, 3, 4].find((x) => beats(x, el))!;

/** 每種口味都有這五種角色，差別只在口味，所以看過一種就全部看得懂 */
export const roles = ['強攻', '連消', '守護', '混搭', '奇招'];
const names = ['辣椒', '泡菜', '辣豆腐', '咖哩', '辣年糕', '飯糰', '海苔', '鹹蛋', '小魚乾', '洋芋片', '苦瓜', '抹茶', '青椒', '花椰菜', '可可', '檸檬', '鳳梨', '優格', '酸梅', '百香果', '葡萄', '芋圓', '布丁', '地瓜', '軟糖'];
const stats = [
  { hp: 190, atk: 118, heal: 22, cool: 8 },
  { hp: 200, atk: 108, heal: 28, cool: 7 },
  { hp: 290, atk: 82, heal: 46, cool: 9 },
  { hp: 210, atk: 108, heal: 26, cool: 8 },
  { hp: 215, atk: 102, heal: 28, cool: 9 },
];
/** 混搭型會把這種珠子變成自己的口味 */
export const turned = (el: number) => (el + 1) % 5;
const tricks = [
  ['大火快炒', '直接燙全部敵人一大下，不管特性'],
  ['再等一下', '敵人的出手倒數全部加 2 回合'],
  ['苦到心裡', '接下來 4 回合，敵人每回合掉一些血'],
  ['酸到發抖', '3 回合內，敵人的特性全部失效'],
  ['慢慢享用', '接下來 2 回合，轉珠時間多 4 秒'],
] as const;
export interface Hero { id: number; el: number; role: number; name: string; hp: number; atk: number; heal: number; cool: number; lead: string; skill: string; text: string }
export const heroes: Hero[] = names.map((name, id) => {
  const [el, role] = [Math.floor(id / 5), id % 5];
  const f = flavors[el]!;
  const lead = [
    `${f}味攻擊力 2.5 倍`,
    `${f}味攻擊力 2.2 倍，每消一組有機會多算一組連消`,
    `全隊血量 1.4 倍，${f}味攻擊力 1.9 倍`,
    '一回合消掉 3 種口味以上，全隊攻擊力 2.8 倍',
    `${f}味攻擊力 1.6 倍，有消到愛心時 2.8 倍`,
  ][role]!;
  const [skill, text] = [
    [`${f}味加料`, `場上的${f}珠全部變成加料珠，這回合攻擊力 1.4 倍`],
    ['真心換味道', `愛心珠全部變成${f}珠`],
    ['吃飽再打', '補 40% 血量，2 回合內受到的傷害減半'],
    ['換個口味', `${flavors[turned(el)]}珠全部變成${f}珠`],
    tricks[el]!,
  ][role]!;
  return { id, el, role, name, ...stats[role]!, lead, skill: skill!, text: text! };
});

export type Trait = 'combo' | 'need' | 'hide' | 'rush' | 'guts' | 'rage' | 'mix' | 'thick';
export interface Boss { name: string; look: number; el: number; traits: Trait[]; need: number }
/** 第 5、10、15……100 層的頭目。個位數是 5 的是小頭目，10 的倍數是大頭目。 */
const list: [string, number, number, Trait[], number?][] = [
  ['貪吃鼠隊長', 0, 2, []],
  ['浣熊大盜', 1, 0, ['rage']],
  ['烏鴉偵探', 2, 1, ['hide']],
  ['狐狸試吃員', 3, 3, ['combo']],
  ['松鼠倉管', 4, 0, ['rush']],
  ['水獺老闆', 5, 1, ['guts', 'rage']],
  ['刺蝟保全', 6, 2, ['need'], 3],
  ['臭鼬調香師', 7, 4, ['hide', 'combo']],
  ['獾先生', 8, 0, ['mix']],
  ['河馬評審', 9, 2, ['thick', 'rage']],
  ['夜班鼠隊長', 0, 4, ['combo', 'rush']],
  ['浣熊二當家', 1, 3, ['need', 'rage'], 0],
  ['烏鴉名偵探', 2, 2, ['hide', 'guts']],
  ['狐狸美食家', 3, 1, ['mix', 'combo']],
  ['松鼠董事長', 4, 0, ['need', 'guts'], 4],
  ['水獺總經理', 5, 4, ['combo', 'rush', 'rage']],
  ['刺蝟保全長', 6, 1, ['need', 'hide'], 2],
  ['臭鼬大師', 7, 3, ['mix', 'guts', 'rage']],
  ['獾老師傅', 8, 2, ['combo', 'hide', 'rush']],
  ['百味大王', 9, 4, ['combo', 'guts', 'rage', 'hide']],
];
export const bosses: Boss[] = list.map(([name, look, el, traits, need = 0]) => ({ name, look, el, traits, need }));
export const COMBO = 4;
export const traitText = (t: Trait, need = 0) =>
  ({
    combo: `連消不到 ${COMBO} 組，打不痛牠`,
    need: `要先被${flavors[need]}味打到，才會受傷`,
    hide: '每 2 回合把幾顆珠子蓋起來',
    rush: '轉珠時間少 2 秒',
    guts: '血量過半時，一次打不倒',
    rage: '血量剩三成時，攻擊力 1.5 倍',
    mix: '一回合沒消到 3 種口味，傷害減半',
    thick: '每次受到的傷害會先扣掉一截',
  })[t];
