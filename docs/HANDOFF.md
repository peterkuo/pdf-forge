# 專案交接（pdf-forge）

## 目標與使用情境
- 產品：**Local PDF Forge（本機 PDF 工作台）** — 專為合約、薪資單、證件、報價單等敏感文件打造的純前端零上傳 PDF 整理工具。
- 目標裝置：全裝置工具（行動裝置優先，同時完整支援桌面滑鼠拖曳、鍵盤快捷鍵 `Ctrl/⌘+Z`、`Ctrl/⌘+S`、`?`、`Esc` 與預覽 `←`/`→`）。
- 發布版本：`v002 · Beta`（依 `webapp-kit` `d6540e5` 完成 R2 規範升級、UI 打磨、舊版封存與 CI 補齊，維持 `Beta` 標記不擅自轉正）。

## 使用者已確認的偏好、專案例外及原因
- 使用者授權本輪全權依 Web App 與 UI 專業升級最新 `webapp-kit` 規範（`d6540e5`）、打磨 UI/互動、封存舊版 `v001`、補齊 GitHub Actions CI、提交並推送 `origin main`（發布 GitHub Pages），且維持 `Beta` 標記、`webApps` 公開清單由協調者統一批次同步（本輪不動 `webApps`）。
- **Beta 標記**：`version.js` 為 `const RELEASE = 'v002';`，頁首低調顯示 `v002 · Beta by TaiOne`。
- **Beta 語言範圍**：介面優先完整實作 `en` 與 `zh-TW`（其餘語言回退英文）；`tools/directory-names.json` 完整填入 18 語名稱。
- **R053 分享歸類**：純個人隱私工具，分享按鈕置於「？」說明頁頂端，僅分享公開首頁網址（絕不帶檔案或參數），複製降級顯示不擠動版面且 1.8 秒自動淡出之 Toast。
- **已捨棄功能（80/20 取捨）**：不提供假壓縮、PDF 轉 Word、OCR 與雲端同步，守住 100% 本機零上傳與零失真。
- **捷徑評估**：本工具以本機選檔／拖檔為主，不適合用網址帶入機密檔案；不新增 Siri 捷徑或設定 URL 參數。

## 檔案分工、資料保存、版本與快取機制
- `index.html` / `style.css` / `app.js` / `locales.js`：主應用介面與真實 PDF/圖片處理流程。
- `vendor/`：`pdf-lib@1.17.1`（MIT）與 `pdfjs-dist@3.11.174`（Apache-2.0）及兩份完整授權檔。
- `site.js` / `sw.js` / `download.js` / `versions.js` / `version.js`：遵循 `webapp-kit` 雙快取（瀏覽器自動更新 / 主畫面手動更新）與 GoatCounter `/pdf-forge/` 統計。
- `history/v001.html` / `history/index.json`：已自 `origin/main`（`5b903eb9ef18b6f709c0b53b31a5854abceb8881`）封存 `v001` 獨立離線歷史快照，含 CSP 與儲存前綴隔離。
- `.github/workflows/verify.yml` / `tools/smoke.mjs`：GitHub Actions 自動靜態檢查、Playwright 桌面/手機煙霧測試與 Pages 發布後探測。
- 資料保存：使用者匯入之 PDF / 圖片僅存於記憶體 `sourceStore`，重新整理即清除、絕不上傳；**絕不保存檔案、檔名或浮水印文字**至 `localStorage`。僅介面語言與頁碼版型偏好存於 `localStorage['pdf-forge.prefs']`（`schemaVersion: 1`，損毀 JSON 自動降級）並保留 `localStorage['pdf-forge.language']` 向下相容。
- 全域錯誤逃生出口：監聽 `window` `error` 與 `unhandledrejection`，顯示低調 `#fatalFallback`（提供「重新載入（`history.go(0)`）」、「重設設定（`removeItem`）」與「關閉」）。
- RAM 保護：縮圖限寬 `360px`（預覽限寬 `900px`），離開 `pages` 與 `history` 時即時釋放 `blob:` URL 與 PDF.js 文件物件。

## 單檔離線版產生與驗收、授權和素材來源
- `node tools/offline.mjs` 產生 `offline.html`（內嵌 CSS、JS、`pdf-lib`、`pdf.min.js`、`pdf.worker.min.js` 及 MIT / Apache-2.0 全文授權），無外部網路依賴，支援 `file://` 直接運作（透過 in-process `window.pdfjsWorker`）。
- 授權紀錄詳見 `docs/RIGHTS.md`。

## 本次更新的通用偏好與範本同步狀態
- 2026-12-25 依據 `webapp-kit` `d6540e5`（`2026-12-25 09:52`）完成 R2 升級：
  - `docs/KNOWLEDGE.md` 升級為四層結構（≤ 150 行）。
  - `index.html` 補齊 `og:type`、`og:title`、`og:description`（`web:head` 內含 `og:url`、`og:image`，不污染離線單檔）。
  - `style.css` 補齊共用 CSS Design Tokens（`--bg`、`--surface`、`--ink`、`--accent`、`--line`、`--radius`、`--tap-min: 44px`）、`@media (prefers-reduced-motion: reduce)`、WCAG AA 對比度修正、主要互動觸控目標 ≥ 44px、手機 2 欄卡片底部雙列排版打磨。
  - `app.js` 實作 `schemaVersion: 1` 防禦性偏好讀寫、全域錯誤逃生出口、`?` 開說明、`←`/`→` 預覽翻頁、`1.8s` `<dialog>` top-layer 分享 Toast、完成態點擊背景關閉匯出彈窗，並修復整批匯入 0 頁仍誤推 Undo 快照的 Bug。
  - 補齊 `.github/workflows/verify.yml`、`tools/smoke.mjs` 與 `tools/verify.mjs` R2 靜態固化規則。

## 共用 webApps.html 與 GitHub 公開 webApps 目錄各自的登記及驗收狀態
- **本輪不修改 `webApps` 公開清單**（由協調者統一批次同步至 `v002`）。
- 既有狀態：`webApps` 已於 `v117` 收錄本 App 為第 52 款（`app51`，`data-beta`）。

## 本機預覽、測試、建置及發布指令
- 產生圖示：`node tools/icons.mjs`
- 準備預覽與離線單檔（編版）：`node tools/prepare-preview.mjs`
- 封存已發布舊版：`node tools/history.mjs <40-char-commit-sha>`
- 自動化單元檢查：`node --test tools/verify.mjs`
- Playwright 煙霧測試（CI / 需安裝 playwright）：`node tools/smoke.mjs`
- 本機預覽：`node tools/preview.mjs 4173`
- 發布：`node tools/publish.mjs`（需乾淨 `main` 分支且獲授權；會同步呼叫 `public-directory.mjs`）

## GitHub 儲存庫、分支、Pages 來源、正式網址
- 儲存庫：`https://github.com/peterkuo/pdf-forge`（公開，分支 `main`，Pages 來源 `main` 根目錄）
- 正式網址：`https://peterkuo.github.io/pdf-forge/`

## 如何查核線上版本與本機待發布內容
- 正式站檢視 `https://peterkuo.github.io/pdf-forge/version.js` 與頁首 `v002 · Beta by TaiOne`。
- 本機以 `git status` 與 `git ls-remote origin refs/heads/main` 比對。

## 統計、搜尋驗證及索引狀態
- GoatCounter：`https://taione.goatcounter.com/count?p=/pdf-forge/`（僅於正式站連線可見時發送一次，排除本機、iframe、離線與下載檔）。
- `sitemap.xml` 已建置（en / zh-TW）；Search Console 未於本次更動。

## 已測項目與結果、實機待測項目
- **自動化單元測試（`node --test tools/verify.mjs`）**：**11/11 PASS**（2026-12-25），含新增 R2 baseline（OG、CSS tokens、reduced-motion、`schemaVersion`、`unhandledrejection`、1.8s toast、`?` 快捷鍵與 CI workflow）。
- **無頭瀏覽器端對端煙霧測試（系統 Edge Headless CDP，暫存腳本測完已刪）**：**15/15 PASS**（2026-12-25）：
  - 桌面 `1280×800`：0 水平溢位、`v002 · Beta by TaiOne`、OG meta、主要按鍵（`#help`、`#language`、`#trustBtn`、`#btnExportAll`、`#btnExportSelected`、`#btnUploadReal`、`#shareToolBtn`、`#offline`、`#close`）全部 ≥ 44px。
  - 核心編輯：全選 6 頁 → 批次旋轉 → 刪除剩 5 頁 → 復原回 6 頁。
  - 偏好保存與容錯：切換 `zh-TW` + 頁碼 `dash` + `right` 重整還原（`schemaVersion: 1`）；注入損毀 JSON `{corrupt-json` 重整安全降級不白屏。
  - 快捷鍵與分享：`?` 開說明頁 → `#shareToolBtn` 複製乾淨網址 → `#shareToast` 浮於 `<dialog>` 頂層並於 1.8s 後自動淡出 → `Esc` 關閉；預覽 `ArrowRight` / `ArrowLeft` / `Esc` 正常。
  - 匯出 6 頁範例 PDF（含中文斜向浮水印）：成功產生並顯示大小與頁數。
  - 全域錯誤逃生出口：`unhandledrejection` 成功觸發 `#fatalFallback` 並可關閉。
  - 歷史封存 `history/v001.html`：載入 `v001`、CSP 與 `window.pdfjsWorker` 隔離正常。
  - 手機 `390×844`：收合與展開抽屜皆 0 水平溢位、`#btnExportAll`/`#btnMobileInspector` ≥ 44px、卡片底部雙列 `‹`/`›` 高 ≥ 38px。
  - 離線單檔 `offline.html`（`file://`）：`v002`、`window.pdfjsWorker` 啟動、無 `#update`/`#offline`、有 `#shareToolBtn`、匯入真實 2 頁 PDF 成功渲染 2 張 JPEG 縮圖。
  - 全程 0 筆 `console.error`、0 筆 `pageerror`、0 筆 `HTTP>=400`。
- **語法檢查**：`node --check app.js`、`locales.js`、`tools/smoke.mjs` 全部通過。
- **實機待測**：iPhone / iPad Safari、Android Chrome 之觸控捲動、大檔 RAM 表現、主畫面安裝與下載體驗。

## 已知限制與下一步
- **未於本機實跑**：`tools/smoke.mjs` 需 `playwright` 套件，將於推送後由 GitHub Actions `verify.yml` 執行驗證。
- **實機待測**：iPhone / iPad Safari、Android Chrome 實機體驗與大檔記憶體上限。
- **下一步**：待協調者統一同步 `webApps` 公開清單版號至 `v002`；後續視試用回饋決定是否補齊 18 語介面或移除 `Beta` 標記轉正。
