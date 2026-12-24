import type { Layout } from './arrange';

/** 電腦上的畫布是 640×480，畫面縮放由 stage 處理 */
export const W = 640;
export const H = 480;
/** 有直式畫面的遊戲（index.ts 有 export const tall = true）在手機上的畫布 */
export const TALL = { w: 480, h: 720 };

export interface Point {
  x: number;
  y: number;
  /** 手指操作時為 true，可以把東西畫在手指上方 */
  touch: boolean;
}
/** 畫一張預先處理好的圖。scale 是相對原圖的倍率，sx、sy 用來壓扁或拉長。 */
export type Sprite = (x: number, y: number, scale?: number, angle?: number, sx?: number, sy?: number) => void;
export type Sound = 'tap' | 'jump' | 'good' | 'great' | 'bad' | 'over' | 'pop' | 'splash';

export interface Kit {
  ctx: CanvasRenderingContext2D;
  /** 手機直拿，而且這款遊戲有直式畫面 */
  tall: boolean;
  /** 畫布大小：平常 640×480，tall 時是 480×720 */
  w: number;
  h: number;
  /**
   * 把 SVG 片段變成可以快速重畫的圖。
   * half 是原點到邊界的距離，scale 是遊戲裡最大會用到的倍率。
   */
  sprite(svg: string, half: number, scale: number): Promise<Sprite>;
  sound(name: Sound): void;
  /** 目前按住的按鍵（KeyboardEvent.code），適合需要按住移動的遊戲 */
  held: ReadonlySet<string>;
  /** 這款遊戲的最高分 */
  best(): number;
  /** 更新上方的分數和狀態文字 */
  hud(score: number, status: string): void;
  /** 結束這一局並顯示結果 */
  end(score: number, title: string, message: string): void;
}

export interface Game {
  /** 開新的一局 */
  start(): void;
  update(dt: number): void;
  draw(): void;
  down?(p: Point): void;
  move?(p: Point): void;
  up?(p: Point): void;
  /** 滑鼠右鍵 */
  alt?(p: Point): void;
  /** 目前按在畫面上的每根手指，需要左右手一起按的遊戲才要做 */
  fingers?(list: Point[]): void;
  /** 手機直拿時怎麼排，會隨畫面改變的遊戲才要做，其他寫在 src/lib/phone.ts */
  phone?(): Layout | undefined;
  /** key 是 KeyboardEvent.code；有處理就回傳 true */
  key?(code: string): boolean;
}
/** 每款遊戲的 src/games/<id>/index.ts 都 default export 這個函式 */
export type CreateGame = (kit: Kit) => Promise<Game>;
