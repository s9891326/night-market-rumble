# 夜市大亂鬥

最多六人連線的瀏覽器亂鬥遊戲。名稱、角色、招式、場景和音樂都是原創。

## 執行

    npm start      # 開啟 http://localhost:8123
    npm test       # 戰鬥核心測試（需要 Node.js）

全部都是靜態檔案，不需要建置，可以直接放上 GitHub Pages。

## 操作

| 按鍵 | 動作 |
| --- | --- |
| WASD／方向鍵 | 移動，連按兩下左右可奔跑 |
| J（Z） | 攻擊、撿東西、丟塑膠椅 |
| K（X） | 跳 |
| L（C） | 防禦 |
| U、I、O（V、B、N） | 絕招，消耗香氣 |
| P（M） | 大招，香氣集滿才能使用 |
| Esc | 暫停或繼續，連線時全員同步 |

手機會顯示觸控按鍵，建議橫拿。

## 模式

- **闖關**：12 關、4 個章節，有輕鬆、普通、地獄三種難度。進度存在瀏覽器裡，以房主的進度決定能選哪些關卡。
- **大亂鬥**、**分隊戰**、**守攤合作**

關卡、難度和掉落物都在 `src/levels.js`。

## 連線方式

房主的瀏覽器負責計算戰鬥，其他玩家以 WebRTC 直接連到房主。PeerJS 的公用伺服器只用來讓玩家找到彼此。

- 房主關閉分頁，房間就會結束。
- 有些公司或學校網路會擋住直連。

## 換上 AGY 產的圖

    node tools/generate-art.mjs          # 產生所有還沒有的圖
    node tools/generate-art.mjs boba     # 只重產一張

需要 AGY 和 Python 的 Pillow。工具會產圖、去背、對齊腳底，並登記到 `assets/manifest.json`。沒有登記的角色和場景會使用內建的向量圖。

## 第三方套件

字體 Huninn（SIL OFL 1.1，授權文字在 `assets/fonts/OFL.txt`）。新增文字後，用 `tools/build-font.py` 重新打包會用到的字。

PeerJS 1.5.4（MIT，授權文字在 `vendor/peerjs.LICENSE`）。
