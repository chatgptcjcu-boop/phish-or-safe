# 釣魚網站鑑識官（Phish or Safe?）

一款純前端實作的資安意識訓練網頁遊戲。玩家扮演資安鑑識官，在 **60 秒** 限時內檢視模擬電子郵件與目標網址，快速分辨「安全信件」或「釣魚詐騙」。

## 檔案結構

- `./index.html`：遊戲畫面結構（開始畫面、HUD、鑑識區、暫停與結束畫面）
- `./style.css`：深色霓虹資安風格與響應式排版（支援桌機與手機）
- `./game.js`：遊戲狀態機、分級題庫、HTML5 Canvas 掃描儀動畫、Web Audio API 音效合成與 `localStorage` 最高分存取
- `./README.md`：遊戲說明與操作方式

## 遊戲規則與辨識技巧

1. **檢查寄件者與真實網域**：留意顯示名稱與 `<email>` 網域是否一致，警惕 `.xyz`、`.top`、`.club` 等可疑網域。
2. **識破拼字陷阱（Typosquatting）**：例如將 `l` 換成 `1`（`paypa1.com`）、`o` 換成 `0`（`g00gle`）、`m` 換成 `rn`（`arnazon`）。
3. **注意子網域偽裝**：網址主網域以最後一段為主，例如 `login.microsoftonline.com.auth-portal.net` 的真正主網域其實是 `auth-portal.net`。
4. **生命值與連擊**：初始擁有 **3 點護盾**，誤判或單題超時會扣 1 點，歸零即結束；連續答對可累積 Combo 倍率加分。

## 操作方式

| 操作 | 電腦鍵盤 | 滑鼠／手機觸控 |
| --- | --- | --- |
| 判定「安全 (SAFE)」 | `←` 或 `A` | 點擊綠色「安全 (SAFE)」按鈕 |
| 判定「詐騙 (PHISH)」 | `→` 或 `D` | 點擊紅色「詐騙 (PHISH)」按鈕 |
| 暫停 / 繼續 | `P` 或 `Esc` | 點擊右上角 `⏸` 按鈕 |
| 靜音 / 取消靜音 | `M` | 點擊右上角 `🔊 / 🔇` 按鈕 |

## 本機執行與部署

- **本機預覽**：在專案資料夾執行簡易靜態伺服器（例如 `python3 -m http.server 8080`），再以瀏覽器開啟 `http://localhost:8080`。
- **GitHub Pages**：所有資源皆使用相對路徑（`./`），可直接將檔案推送至 GitHub 儲存庫並啟用 GitHub Pages 即可遊玩。

## 每日自動更新 165 最新詐騙情資

- `./scripts/update_cases.py`：使用 Python 標準函式庫從政府資料開放平臺（[data.gov.tw #160055](https://data.gov.tw/dataset/160055) 內政部警政署 165 假投資／詐騙網站）抓取最新通報網域，輸出 `./cases-latest.json`。
- `./.github/workflows/update-cases.yml`：已設定每日台灣時間 09:00 自動執行更新並提交至儲存庫，GitHub Pages 會隨之自動更新。
- 遊戲啟動時會自動載入 `./cases-latest.json`（若離線則自動使用內建題庫），並於題目卡片標註「🔥 最新真實情資」。
