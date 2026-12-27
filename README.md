# 童樂町

打開就能玩的網頁小遊戲站，不用安裝。所有遊戲的規則、角色、圖和音效都是自己做的。

網站位置：<https://chp851125.github.io/joy-town/>

## 開發

需要 Node.js 22.12 以上。

```sh
npm install
npm run dev      # 開發，http://localhost:4321/joy-town/
npm run check    # 型別檢查
npm test         # 遊戲規則、篩選和插圖的測試
npm run build    # 輸出到 dist/
```

用的是 [Astro](https://astro.build) 和 TypeScript。頁面在建置時就產生好，遊戲畫在 Canvas 上，沒有用 React 或遊戲引擎。

## 新增遊戲

### 站內遊戲

`<id>` 會變成網址，請用英文小寫加連字號，下面三個地方要一樣。

1. `src/content/games/<id>.json`：名稱、介紹、分類、操作方式、玩法。`categories` 可以填好幾個，第一次有遊戲的分類會自動出現在側欄。`aliases` 填別的叫法，搜尋時也找得到。
2. `src/games/<id>/index.ts`：遊戲本體，`export default` 一個 `CreateGame`（定義在 `src/game-kit/types.ts`）。分數、最高分（只留在這一頁，不存進瀏覽器）、暫停、音效、觸控和縮放都由 `game-kit` 處理。建議把規則放在旁邊的 `logic.ts`，並在 `tests/` 補測試。
3. `src/art/thumbs*.ts`：縮圖，畫布 160×120。牌類和棋類放 `thumbs-table.ts`，空空和捲捲系列放 `thumbs-series.ts`，之後新增的依類型放 `thumbs-healing.ts`（療癒）、`thumbs-match.ts`（消除）、`thumbs-arcade.ts`（經典和動作）、`thumbs-little.ts`（桌遊、記憶、小品）、`thumbs-more.ts`、`thumbs-mayor.ts`（町長自製和最新一批；`thumbs-play.ts` 是早一批的）。

少了任何一個，`npm run build` 會直接失敗並說明缺什麼。`tests/smoke.test.ts` 會自動把每款遊戲跑過一遍。

`src/game-kit/` 裡有現成的積木：

| 檔案 | 用途 |
|---|---|
| `pen` | 畫圖、按鈕、飄字、點心圖案 |
| `quick` | 一兩個按鍵就能玩的短遊戲外殼，只要寫規則和畫面 |
| `doll` | 有手有腳的角色（空空），手腳照姿勢每一格重畫，跑步、歡呼、坐下等常用動作都在裡面 |
| `tray` | 480×480 場地加一塊工具面板，電腦放右邊、手機放下面，自動支援直式。新遊戲優先用這個 |
| `care` | 清潔類：一樣一樣換工具，刷、噴、拔、按、轉 |
| `stack` | 往下掉、相連就消的格子和操控 |
| `random` | 可以重現的亂數、洗牌 |
| `grid`、`sides` | 格子、方向 |
| `cards`、`card-art` | 撲克牌和牌面 |
| `patience`、`patience-ui` | 接龍類 |
| `pick-cards`、`pick-cards-ui` | 金字塔、三峰、高爾夫 |
| `tricks`、`trick-table` | 四人吃墩的牌局 |
| `search`、`versus` | 棋類電腦的思考、選難度和悔棋 |
| `wipe` | 擦、洗、刮 |

難度用模擬調整：`tests/helpers/player.ts` 可以做出會失誤的普通玩家，加上環境變數 `STATS=1` 跑測試會印出數據。

### 放在其他網址的遊戲

例如自己另一個 GitHub Pages 專案，只要一個 JSON 和一張圖：

```json
{
  "title": "遊戲名稱",
  "description": "一句話介紹",
  "categories": ["mayor"],
  "controls": ["滑鼠"],
  "length": "慢慢玩",
  "added": "2026-12-24",
  "url": "https://example.github.io/my-game/",
  "image": "thumbs/my-game.svg"
}
```

`image` 寫成 `thumbs/<id>.svg` 就會用 `src/art/thumbs-mayor.ts` 裡畫的圖；要用圖檔就放在 `public/images/`，比例 4:3。`mayor` 是「町長自製」。

## 資料夾

| 位置 | 內容 |
|---|---|
| `src/content/games/` | 每款遊戲一個 JSON |
| `src/games/` | 遊戲程式 |
| `src/game-kit/` | 每款遊戲共用的外殼 |
| `src/art/` | 角色、道具、縮圖（用程式畫的 SVG） |
| `src/lib/` | 分類、角色系列、篩選、瀏覽器端的功能 |
| `src/styles/themes.css` | 佈景主題配色 |

## 部署

合併到 `main` 之後，`.github/workflows/deploy.yml` 會自動測試並部署到 GitHub Pages。

第一次要先到 GitHub 專案的 **Settings → Pages → Build and deployment**，把 **Source** 改成 **GitHub Actions**。
