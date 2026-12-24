# 童樂町

繁體中文的網頁小遊戲站。用繁體中文回覆，網站文案也是繁體中文（台灣用語）。

開始前先讀：
- `docs/roadmap.md`：做到哪、接下來做什麼、還沒確認的事
- `docs/design.md`：版面、畫風、角色、分類的已定案決定
- `README.md`：指令、資料夾、怎麼新增遊戲

## 工作方式

- **先討論再動工。** 新方向、版面、畫風、角色造型或名字的改動，先給圖或預覽，等站長明確說可以才做。`docs/roadmap.md` 裡標「已確認」的項目可以直接做。
- 流程是 branch → commit → push → PR → 等檢查通過 → **自己合併 → 刪掉分支**，整套做完，不要留給站長。不要直接推 `main`。
- 用 `gh`：`gh pr create`（要有 title 和 description）、`gh pr checks --watch`、`gh pr merge --merge --delete-branch`。檢查沒過就先修好，不要硬合併。
- 合併後回到 `main` 並 `git pull`，確認部署成功、網站打得開。
- 換電腦或開新工作前先 `git fetch`，從最新的 `origin/main` 開分支。電腦上沒有 `gh` 時，才改成給站長 PR 連結和可以貼上的 title、description。
- 每做完一批，更新 `docs/roadmap.md`；有新決定就寫進 `docs/design.md`。
- repo 是公開的，不要寫進個人資料、信箱或本機路徑。

## 遊戲的硬性要求

- **遊戲視窗大小只跟著瀏覽器視窗，不跟著內容。** 分數、狀態文字、結果視窗的字數變了，畫面都不能變大變小或移動。樣式在 `src/styles/play.css`。
- **遊戲視窗裡不能反白、不能拖曳、不跳右鍵選單**（手機長按也一樣）。由 `src/game-kit/stage.ts` 統一處理，新遊戲不用自己做。
- 每款遊戲都要能用滑鼠和觸控玩，適合的再加鍵盤。電腦為主、手機為輔。
- 對戰類一律跟電腦玩，不做雙人。
- 站內站外的遊戲都開新分頁。
- 可以參考經典遊戲的玩法，但名稱、角色、圖、音效、程式都要自己做，不用原版素材。
- 新角色只用動物或食物，不用人類。
- 縮圖要一眼看出遊戲在玩什麼。
- 只列出真的能玩的遊戲。

## 技術

- Astro + TypeScript，遊戲用 Canvas 2D。不用 React、遊戲引擎或 Tailwind；真的有很複雜的介面才單獨在那一頁加。
- TypeScript 停在 6.x，因為 `@astrojs/check` 還不支援 7。
- 規則寫在 `src/games/<id>/logic.ts`（不碰畫面，亂數用參數傳入），畫面寫在 `index.ts`。
- 每款遊戲的規則都要有測試，包括「普通玩家玩得下去」的模擬（工具在 `tests/helpers/player.ts`）。撈金魚第一版就是靠模擬才發現太難。
- 站內連結和資源一律用 `src/lib/html.ts` 的 `link()`，因為網站在 `/joy-town/` 底下。

## 送出前

```sh
npm run check
npm test
npm run build
```

再用 `npm run preview` 在瀏覽器實際玩過：1440px 和 375px 寬、深淺色、主控台沒有錯誤、玩一局前後遊戲視窗的位置和大小不變。
瀏覽器在背景時畫面更新會變慢，自動測試時不要靠計時，改成攔截 `requestAnimationFrame` 逐格推進。
